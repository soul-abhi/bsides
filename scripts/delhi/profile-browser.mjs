// Local CDP benchmark. Use a dedicated Chrome profile; this script closes it.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.METRO_BASE_URL ?? "http://127.0.0.1:3015";
const cdp = process.env.METRO_CDP_URL ?? "http://127.0.0.1:9236";
const output = process.env.METRO_PROFILE_OUTPUT ?? "/tmp/opencode/metro-performance/profile.json";
const tabs = await fetch(`${cdp}/json/list`).then(response => response.json());
const ws = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener("open", resolve, { once: true }));
let sequence = 0;
const pending = new Map(), errors = [];
ws.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const request = pending.get(message.id); pending.delete(message.id);
    if (message.error) request.reject(new Error(JSON.stringify(message.error))); else request.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  pending.set(++sequence, { resolve, reject }); ws.send(JSON.stringify({ id: sequence, method, params }));
});
const evaluate = async expression => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
};
const wait = predicate => evaluate(`new Promise((resolve,reject)=>{const start=performance.now();function check(){if(${predicate})return resolve(true);if(performance.now()-start>90000)return reject(new Error('Timeout: '+${JSON.stringify(predicate)}));requestAnimationFrame(check)}check()})`);
const results = [];
try {
  await send("Runtime.enable"); await send("Page.enable");
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 });
    await send("Page.navigate", { url: `${base}/cinematic?profile=1` });
    await wait("document.querySelector('main')?.dataset.mode==='ready' && document.querySelector('.pin-spacer')");
    const renderer = await evaluate(`(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),timerQuery:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}})()`);
    const samples = [];
    for (const p of [.2, .35, .48, .55, .65, .84, 1]) {
      await evaluate(`scrollTo({top:Math.round(innerHeight*9*${p}),behavior:'instant'})`);
      await wait(`Math.abs(Number(document.querySelector('canvas')?.dataset.progress)-${p})<.00012`);
      samples.push(await evaluate("({...document.querySelector('canvas').dataset})"));
    }
    const timing = [];
    for (const [name, start, end] of [["station", .3, .41], ["exterior-1", .6, .69], ["exterior-2", .6, .69]]) {
      await evaluate(`scrollTo({top:innerHeight*9*${start},behavior:'instant'})`);
      await wait(`Math.abs(Number(document.querySelector('canvas')?.dataset.progress)-${start})<.00012`);
      timing.push(await evaluate(`new Promise(resolve=>{let last=performance.now(),i=0;const intervals=[],work=[];function frame(now){if(i>0){intervals.push(now-last);work.push({...document.querySelector('canvas').dataset})}last=now;scrollTo({top:innerHeight*9*(${start}+i/60*${end-start}),behavior:'instant'});if(++i<61)requestAnimationFrame(frame);else{const sorted=[...intervals].sort((a,b)=>a-b);resolve({name:${JSON.stringify(name)},meanIntervalMs:intervals.reduce((a,b)=>a+b,0)/intervals.length,p50IntervalMs:sorted[30],p95IntervalMs:sorted[57],frames:60,maxTriangles:Math.max(...work.map(s=>Number(s.triangles))),maxDrawCalls:Math.max(...work.map(s=>Number(s.drawCalls))),dpr:work.at(-1).dpr,gpuMs:work.at(-1).gpuMs})}}requestAnimationFrame(frame)})`));
    }
    const before = await evaluate("document.querySelector('canvas').dataset.renderedFrames ?? null");
    await evaluate("new Promise(resolve=>setTimeout(resolve,1000))");
    const after = await evaluate("document.querySelector('canvas').dataset.renderedFrames ?? null");
    results.push({ width, height, renderer, samples, timing, idleFrames: before === null ? "not instrumented" : Number(after) - Number(before) });
  }
  assert.deepEqual(errors, []);
  await mkdir(new URL(".", `file://${output}`).pathname, { recursive: true });
  await writeFile(output, JSON.stringify({ results, errors }, null, 2));
  console.log(JSON.stringify(results.map(({ width, renderer, timing, idleFrames }) => ({ width, renderer, timing, idleFrames })), null, 2));
} finally { await send("Browser.close"); ws.close(); }
