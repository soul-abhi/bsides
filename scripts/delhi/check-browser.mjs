// Run against a local Chrome CDP instance; no browser automation dependency needed.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.METRO_BASE_URL ?? "http://127.0.0.1:3015";
const cdp = process.env.METRO_CDP_URL ?? "http://127.0.0.1:9235";
const output = process.env.METRO_QA_OUTPUT ?? "/tmp/opencode/metro-cinematic-qa";
await mkdir(output, { recursive: true });
const tabs = await fetch(`${cdp}/json/list`).then(response => response.json());
const ws = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener("open", resolve, { once: true }));
let sequence = 0;
const pending = new Map(), errors = [], consoleErrors = [];
ws.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const promise = pending.get(message.id); pending.delete(message.id);
    if (message.error) promise.reject(new Error(JSON.stringify(message.error))); else promise.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map(arg => arg.value ?? arg.description).join(" "));
});
const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++sequence, { resolve, reject }); ws.send(JSON.stringify({ id: sequence, method, params })); });
const evaluate = async expression => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
};
const wait = predicate => evaluate(`new Promise((resolve,reject)=>{const start=performance.now();function check(){if(${predicate})return resolve(true);if(performance.now()-start>90000)return reject(new Error('Timeout: '+${JSON.stringify(predicate)}));requestAnimationFrame(check)}check()})`);
const progress = [0, .12, .2, .27, .35, .42, .48, .55, .65, .75, .84, .9, 1];
const results = [];
try {
  await send("Runtime.enable"); await send("Page.enable");
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 });
    await send("Page.navigate", { url: `${base}/cinematic?qa=1` });
    await wait(`document.querySelector('main')?.dataset.mode==='ready'`);
    await wait(`document.querySelectorAll('nav[aria-label="Journey chapters"] button').length===7 && document.querySelector('.pin-spacer')`);
    await evaluate("document.fonts.ready.then(()=>true)");
    await evaluate("window.testCanvas=document.querySelector('canvas');true");
    const clearance = await evaluate("JSON.parse(document.querySelector('canvas').dataset.clearance)");
    await writeFile(`${output}/${width}-clearance.json`, JSON.stringify(clearance, null, 2));
    assert.deepEqual(clearance.intersections, [], "Camera path intersects model geometry");
    const samples = [];
    for (const p of progress) {
      await evaluate(`scrollTo({top:Math.round(innerHeight*9*${p}),behavior:'instant'})`);
      await wait(`Math.abs(Number(document.querySelector('canvas')?.dataset.progress)-${p})<.00012`);
      assert.equal(await evaluate("document.querySelector('canvas')===window.testCanvas"), true);
      await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
      samples.push(await evaluate("({...document.querySelector('canvas').dataset})"));
      const screenshot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      await writeFile(`${output}/${width}-${String(Math.round(p * 100)).padStart(3, "0")}.png`, Buffer.from(screenshot.data, "base64"));
    }
    for (const p of [...progress].reverse()) {
      await evaluate(`scrollTo({top:Math.round(innerHeight*9*${p}),behavior:'instant'})`);
      await wait(`Math.abs(Number(document.querySelector('canvas')?.dataset.progress)-${p})<.00012`);
      assert.equal(await evaluate("document.querySelector('canvas')===window.testCanvas"), true);
    }
    const timing = await evaluate(`new Promise(resolve=>{let last=performance.now(),i=0;const intervals=[];function frame(now){if(i>0)intervals.push(now-last);last=now;scrollTo({top:innerHeight*9*(.6+i*.0015),behavior:'instant'});if(++i<61)requestAnimationFrame(frame);else resolve({meanIntervalMs:intervals.reduce((a,b)=>a+b,0)/intervals.length,p95IntervalMs:[...intervals].sort((a,b)=>a-b)[Math.floor(intervals.length*.95)],frames:intervals.length})}requestAnimationFrame(frame)})`);
    await send("Emulation.setDeviceMetricsOverride", { width: width > 640 ? 1024 : 320, height, deviceScaleFactor: 1, mobile: width < 640 });
    await wait(`Number(document.querySelector('canvas')?.dataset.viewport.split('×')[0])<=${width > 640 ? 1024 : 320} && document.documentElement.scrollWidth<=innerWidth`);
    await wait(`Math.abs(document.querySelector('.pin-spacer').getBoundingClientRect().height/innerHeight-10)<.2`);
    assert.equal(await evaluate("document.querySelector('canvas')===window.testCanvas"), true);
    assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth"));
    const pin = await evaluate("document.querySelector('.pin-spacer').getBoundingClientRect().height/innerHeight");
    assert.ok(pin > 9.8 && pin < 10.2, `pin span ${pin}`);
    await evaluate("document.querySelector('nav').parentElement.querySelector('button').click()");
    await wait(`document.querySelector('main')?.dataset.mode==='static' && !document.querySelector('canvas') && !document.querySelector('.pin-spacer')`);
    await send("Page.reload"); await wait(`document.querySelector('main')?.dataset.mode==='ready'`);
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await wait(`document.querySelector('main')?.dataset.mode==='static' && !document.querySelector('canvas') && !document.querySelector('.pin-spacer')`);
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await wait(`document.querySelector('main')?.dataset.mode==='ready'`);
    await evaluate("document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))");
    await wait(`document.querySelector('main')?.dataset.mode==='failed' && !document.querySelector('canvas') && !document.querySelector('.pin-spacer')`);
    results.push({ width, height, persistentCanvas: true, reverse: true, resize: true, timing, clearance, pin, static: true, reducedMotion: true, contextLoss: true, samples });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(consoleErrors, []);
  await send("Emulation.setScriptExecutionDisabled", { value: true });
  await send("Page.navigate", { url: `${base}/cinematic` });
  await wait(`document.querySelector('noscript') && document.querySelector('img')?.complete`);
  assert.equal(await evaluate("!!document.querySelector('canvas')"), false);
  await send("Emulation.setScriptExecutionDisabled", { value: false });
  const injected = await send("Page.addScriptToEvaluateOnNewDocument", { source: "const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return type==='webgl2'?null:original.call(this,type,...rest)}" });
  await send("Page.navigate", { url: `${base}/cinematic` });
  await wait(`document.querySelector('main')?.dataset.mode==='failed' && !document.querySelector('canvas')`);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: injected.identifier });
  await send("Network.enable"); await send("Network.setBlockedURLs", { urls: ["*corridor.json"] });
  await send("Page.navigate", { url: `${base}/cinematic` });
  await wait(`document.querySelector('main')?.dataset.mode==='failed' && !document.querySelector('canvas') && !document.querySelector('.pin-spacer')`);
  await send("Network.setBlockedURLs", { urls: [] });
  const report = { results, errors, expectedFailureConsole: consoleErrors, extraChecks: ["JavaScript disabled", "WebGL unavailable", "corridor fetch failure"], renderer: "Chrome software WebGL / SwiftShader; not a real-device GPU benchmark" };
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error({ errors, consoleErrors, state: await evaluate("({mode:document.querySelector('main')?.dataset.mode,text:document.body.innerText.slice(0,1500),innerWidth,scrollWidth:document.documentElement.scrollWidth,canvas:document.querySelector('canvas')?.dataset,overflow:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(e=>({tag:e.tagName,className:e.className,width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right}))})") });
  throw error;
} finally { await send("Browser.close"); ws.close(); }
