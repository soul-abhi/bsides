"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./fluid-type.module.css";

type Props = {
  lines?: string[];
  /** Apply one continuous glass trail to the actual text layout of these children. */
  children?: ReactNode;
  colors?: string[];
  spill?: number;
  linger?: number;
  swirl?: number;
  aberration?: number;
  mark?: { paths: string[]; cut?: string; cutWidth?: number };
  outline?: string;
  /** Preserve a monochrome brand even in the shader's highlights and fringes. */
  monochrome?: boolean;
  className?: string;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`;
const COPY = `${HEAD}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`;
const BLUR = `${HEAD}
uniform sampler2D uTexture;
uniform vec2 uDelta;
void main() {
  vec4 c = texture(uTexture, vUv) * 0.1633;
  vec2 d = uDelta;
  c += (texture(uTexture, vUv-d)+texture(uTexture, vUv+d))*0.1531; d += uDelta;
  c += (texture(uTexture, vUv-d)+texture(uTexture, vUv+d))*0.12245; d += uDelta;
  c += (texture(uTexture, vUv-d)+texture(uTexture, vUv+d))*0.0918; d += uDelta;
  c += (texture(uTexture, vUv-d)+texture(uTexture, vUv+d))*0.051;
  o = c;
}`;
const PAINT = `${HEAD}
uniform sampler2D uLow, uPrev;
uniform vec2 uTexel, uVel;
uniform vec4 uFrom, uTo;
uniform float uPush;
uniform vec3 uFade;
void main() {
  vec2 pa=gl_FragCoord.xy-uFrom.xy, ba=uTo.xy-uFrom.xy;
  float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.0,1.0);
  vec2 rw=mix(uFrom.zw,uTo.zw,h);
  float d=(1.0-smoothstep(-0.01,max(rw.x,1e-4),length(pa-ba*h)))*step(1e-4,rw.x);
  vec2 push=(0.5-texture(uLow,vUv).xy)*uPush;
  vec4 data=texture(uPrev,vUv+push*uTexel); data.xy-=0.5;
  vec4 delta=(uFade.xxyz-1.0)*data+vec4(uVel*d,rw.yy*d);
  delta.zw=sign(delta.zw)*max(vec2(0.004),abs(delta.zw));
  data+=delta; data.xy+=0.5; o=clamp(data,0.0,1.0);
}`;
const DISPLAY = `${HEAD}
uniform sampler2D uPaint, uMask, uLow;
uniform vec2 uPaintTexel, uMaskTexel;
uniform float uDisp, uSeed, uTime, spill, still, monochrome;
uniform vec3 outline, c0, c1, c2, c3;
vec3 ramp(vec3 deep,vec3 light,float x) {
  vec3 c=mix(vec3(0.0),deep,smoothstep(0.08,0.42,x));
  c=mix(c,light,smoothstep(0.42,0.78,x));
  return mix(c,vec3(1.0),smoothstep(0.93,1.0,x));
}
vec4 paint(vec2 uv) { if(still>0.5) return vec4(0.5,0.5,0.0,0.0); return texture(uPaint,uv); }
float weightAt(vec2 p) { vec4 d=paint(p); return (d.z+d.w)*0.5; }
vec3 scene(vec2 p) {
  vec2 q=p*vec2(4.2,2.6);
  q+=0.5*sin(q.yx*1.1+vec2(uTime*0.16,-uTime*0.12));
  q+=0.22*sin(q.yx*2.7-uTime*0.1);
  float phase=q.x*2.6+1.7*sin(q.y*1.3+q.x*0.4);
  float v=0.5+0.5*sin(phase);
  float warm=mod(floor((phase-1.5708)/6.2832+0.5),2.0);
  return mix(ramp(c0,c1,pow(v,2.4)),ramp(c2,c3,pow(v,2.4)),warm);
}
float hash(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float edgeAt(vec2 p) {
  vec2 t=uMaskTexel*1.5;
  float ex=texture(uMask,p+vec2(t.x,0.0)).r-texture(uMask,p-vec2(t.x,0.0)).r;
  float ey=texture(uMask,p+vec2(0.0,t.y)).r-texture(uMask,p-vec2(0.0,t.y)).r;
  return smoothstep(0.15,0.8,length(vec2(ex,ey)));
}
void main() {
  float inside=texture(uMask,vUv).r;
  float ex=texture(uMask,vUv+vec2(uMaskTexel.x,0.0)).r-texture(uMask,vUv-vec2(uMaskTexel.x,0.0)).r;
  float ey=texture(uMask,vUv+vec2(0.0,uMaskTexel.y)).r-texture(uMask,vUv-vec2(0.0,uMaskTexel.y)).r;
  float edge=smoothstep(0.2,0.8,length(vec2(ex,ey)));
  vec4 data=paint(vUv);
  float weight=(data.z+data.w)*0.5;
  vec3 rgb=vec3(0.0),rim=vec3(0.0);
  float a=0.0,cover=smoothstep(0.004,0.12,weight);
  if(weight>0.004) {
    vec2 vel=(0.5-data.xy-0.001)*2.0*weight;
    float bn=hash(gl_FragCoord.xy+uSeed);
    vec2 e=uPaintTexel*2.5;
    vec2 g=vec2(weightAt(vUv+vec2(e.x,0.0))-weightAt(vUv-vec2(e.x,0.0)),weightAt(vUv+vec2(0.0,e.y))-weightAt(vUv-vec2(0.0,e.y)));
    vec3 n=normalize(vec3(-g*10.0,1.0));
    float body=smoothstep(0.0,0.5,weight);
    vec2 refr=n.xy*0.09*body;
    vec4 soft=texture(uLow,vUv);
    float softWeight=(soft.z+soft.w)*0.5,age=clamp(soft.z-soft.w,0.0,1.0);
    vec2 look=vUv*0.3+n.xy*0.6*body+(0.5-soft.xy)*2.2+vec2(0.9,-0.5)*softWeight+vec2(age*1.8,age*0.45);
    vec2 velocity=vel*6.0*uPaintTexel,p=look+bn*velocity;
    vec2 disp=(refr*uDisp*4.0+velocity*uDisp*2.0+n.xy*uDisp*0.04)*mix(0.2,1.0,body);
    vec3 col=vec3(0.0);
    for(int i=0;i<9;i++) {
      vec2 q=p+velocity*2.0*float(i);
      col.r+=scene(q+disp).r; col.g+=scene(q).g; col.b+=scene(q-disp).b;
    }
    col/=9.0;
    float fres=pow(1.0-n.z,1.2);
    col*=0.42+fres*2.2;
    col+=vec3(0.13,0.15,0.18)*body*(0.7+fres)*(1.0-min(1.0,max(col.r,max(col.g,col.b))));
    col+=sin(vec3(vel.x+vel.y)*40.0+vec3(0.0,2.0,4.0)*0.5+bn*0.6)*(1.0-smoothstep(-0.9,0.4,weight))*max(abs(vel.x),abs(vel.y))*0.6;
    float spec=pow(max(dot(n,normalize(vec3(-0.45,0.6,0.9))),0.0),28.0);
    col=max(col+vec3(1.0,0.98,0.95)*spec*body,0.0);
    vec2 rq=vUv-n.xy*uMaskTexel*3.0;
    vec2 rd=(n.xy*2.0+normalize(vel+1e-5)*1.5)*uMaskTexel*(0.5+uDisp*10.0)*mix(0.3,1.0,body);
    vec3 rgbRim=vec3(edgeAt(rq+rd),edgeAt(rq),edgeAt(rq-rd));
    rim=mix(vec3(dot(rgbRim,vec3(0.333))),rgbRim,0.6)*smoothstep(0.03,0.3,weight)*(0.5+fres);
    float show=mix(spill*smoothstep(0.02,0.45,weight),1.0,inside);
    col=mix(mix(vec3(dot(col,vec3(0.3,0.59,0.11))),col,0.45)*0.7,col,inside);
    rgb=col*cover*show;
    a=clamp(max(max(rgb.r,rgb.g),rgb.b)+cover*0.3*show,0.0,1.0);
  }
  float w=fract((vUv.x+uTime*0.25)/1.5);
  float sweep=smoothstep(0.0,0.14,w)*(1.0-smoothstep(0.44,0.6,w));
  vec3 tint=mix(vec3(1.0,0.8,0.74),vec3(1.0),sweep);
  // Keep this compact event title readable between liquid strokes.
  float lineK=mix(mix(0.1,0.65,monochrome),1.0,sweep);
  vec3 line=outline*tint*lineK;
  rgb+=line*edge*(1.0-cover)+rim*0.85;
  float fill=(1.0-sweep)*0.004*inside*(1.0-cover);
  rgb+=vec3(fill);
  a=max(a,max(max(line.r,line.g),line.b)*edge);
  a=max(max(a,fill),max(rim.r,max(rim.g,rim.b))*0.85);
  rgb=mix(rgb,vec3(dot(rgb,vec3(0.299,0.587,0.114))),monochrome);
  o=vec4(rgb,a);
}`;

const hex = (value: string) => {
  const v = parseInt(value.replace("#", ""), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

/** The supplied fluid-glass renderer, with readable HTML and GPU fallbacks. */
export function FluidType({ lines = [], children, colors = ["#0a45ff", "#22d3ee", "#e8321f", "#ff8a1f"], spill = 0.16, linger = 1, swirl = 1, aberration = 50, mark, outline = "rgba(255,255,255,0.2)", monochrome = false, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const contentMode = children != null;
  const settings = useRef({ colors, spill, linger, swirl, aberration, outline, monochrome });
  useEffect(() => { settings.current = { colors, spill, linger, swirl, aberration, outline, monochrome }; });
  const text = lines.join("\n");
  const markKey = mark ? JSON.stringify(mark) : "";

  useEffect(() => {
    const box = host.current!;
    const el = canvas.current!;
    // Reduced motion retains the readable HTML title without allocating a GPU context.
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let disposeRenderer: (() => void) | undefined;

    const initialize = () => {
      disposeRenderer = undefined;
      delete box.dataset.rendered;
      if (media.matches || (!contentMode && !text.trim())) return;
      const gl = el.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return;
      if (!gl.getExtension("EXT_color_buffer_float")) return;
      const words = text.split("\n");
      const logo = markKey ? JSON.parse(markKey) as NonNullable<Props["mark"]> : null;
      const shaders: WebGLShader[] = [];
      const programs: WebGLProgram[] = [];
      type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
      const targets: Target[] = [];
      let disposed = false, raf = 0, timer = 0, running = false, visible = false;
      let vao: WebGLVertexArrayObject | null = null, vbo: WebGLBuffer | null = null;
      let mask: WebGLTexture | null = null;
      const freeTargets = () => {
        for (const t of targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
        targets.length = 0;
      };
      const release = () => {
        disposed = true; cancelAnimationFrame(raf); clearTimeout(timer);
        freeTargets(); shaders.forEach(s => gl.deleteShader(s)); programs.forEach(p => gl.deleteProgram(p));
        gl.deleteTexture(mask); gl.deleteBuffer(vbo); gl.deleteVertexArray(vao);
        delete box.dataset.rendered;
      };
      try {
        const compile = (type: number, source: string) => {
          const shader = gl.createShader(type)!;
          shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader compilation failed");
          return shader;
        };
        const vertex = compile(gl.VERTEX_SHADER, VERT);
        const program = (source: string) => {
          const p = gl.createProgram()!; programs.push(p);
          gl.attachShader(p, vertex); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, source));
          gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "Shader link failed");
          const u: Record<string, WebGLUniformLocation | null> = {};
          for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
            const name = gl.getActiveUniform(p, i)!.name; u[name] = gl.getUniformLocation(p, name);
          }
          return { p, u };
        };
        const P = { copy: program(COPY), blur: program(BLUR), paint: program(PAINT), display: program(DISPLAY) };
        vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        mask = gl.createTexture()!;
        const target = (w: number, h: number) => {
          const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
          const t = { tex, fbo, w, h }; targets.push(t);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Float framebuffer unavailable");
          gl.viewport(0, 0, w, h); gl.clearColor(0.5, 0.5, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          return t;
        };
        let W = 0, H = 0;
        let curr: Target, prev: Target, low: Target, lowTmp: Target;
        const draw = (destination: Target | null) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, destination?.fbo ?? null);
          gl.viewport(0, 0, destination?.w ?? el.width, destination?.h ?? el.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const bind = (unit: number, t: Target) => {
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); return unit;
        };
        const paintMask = () => {
          const c = document.createElement("canvas"); c.width = el.width; c.height = el.height;
          const g = c.getContext("2d")!;
          if (contentMode && content.current) {
            // Measure the real glyphs rather than approximating this responsive grid.
            // Timer changes repaint only the mask; they do not recreate the GPU renderer.
            const bounds = box.getBoundingClientRect();
            g.scale(el.width / Math.max(1, bounds.width), el.height / Math.max(1, bounds.height));
            g.fillStyle = "rgb(255,0,0)";
            const walker = document.createTreeWalker(content.current, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            let node: Node | null;
            while ((node = walker.nextNode())) {
              const value = node.textContent ?? "";
              const parent = node.parentElement;
              if (!parent || !value.trim()) continue;
              const style = getComputedStyle(parent);
              if (style.display === "none" || style.visibility === "hidden") continue;
              g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
              g.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
              g.textAlign = "left";
              const metrics = g.measureText("Hg");
              const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
              const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
              range.selectNodeContents(node);
              const drawText = (characters: string, rect: DOMRect) => {
                const baseline = rect.top - bounds.top + (rect.height - ascent - descent) / 2 + ascent;
                g.fillText(characters, rect.left - bounds.left, baseline);
              };
              if (range.getClientRects().length === 1) {
                drawText(value, range.getBoundingClientRect());
                continue;
              }
              for (let index = 0; index < value.length; index++) {
                if (!value[index].trim()) continue;
                range.setStart(node, index); range.setEnd(node, index + 1);
                const rect = range.getBoundingClientRect();
                drawText(value[index], rect);
              }
            }
          } else {
            const cs = getComputedStyle(box);
            const track = parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize) || 0;
            const font = (px: number) => { g.font = `${cs.fontWeight} ${px}px ${cs.fontFamily}`; g.letterSpacing = `${track * px}px`; };
            const widthAt = (px: number, i: number) => {
              font(px); return g.measureText(words[i]).width + (logo && i === 0 ? g.measureText("H").actualBoundingBoxAscent * 1.08 + px * 0.2 : 0);
            };
            const widest = Math.max(...words.map((_, i) => widthAt(100, i)));
            const size = Math.min(c.width * 0.92 * 100 / Math.max(1, widest), c.height * 0.86 / (words.length * 0.86));
            font(size);
            const cap = g.measureText("H").actualBoundingBoxAscent;
            const lead = size * 0.86, top = c.height / 2 - lead * (words.length - 1) / 2;
            g.fillStyle = "rgb(255,0,0)";
            words.forEach((word, i) => {
              let x = c.width / 2 - widthAt(size, i) / 2;
              const mid = top + i * lead;
              font(size);
              if (logo && i === 0) {
                const m = cap * 1.08;
                g.save(); g.translate(x + m / 2, mid); g.scale(m / 100, m / 100);
                logo.paths.forEach(path => g.fill(new Path2D(path)));
                if (logo.cut) {
                  g.globalCompositeOperation = "destination-out"; g.lineWidth = logo.cutWidth ?? 2.6;
                  g.stroke(new Path2D(logo.cut)); g.globalCompositeOperation = "source-over"; g.fill(new Path2D(logo.cut));
                }
                g.restore(); x += m + size * 0.2;
              }
              g.fillText(word, x, mid + cap / 2);
            });
          }
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        const mouse = { x: 0, y: 0 }, previousMouse = { x: 0, y: 0 };
        let seen = false, fresh = true, idle = 0, pointing = false;
        const from = [0, 0, 0, 0], to = [0, 0, 0, 0], velocity = [0, 0];
        const step = (dt: number) => {
          const f = dt * 60, moved = Math.hypot(mouse.x - previousMouse.x, mouse.y - previousMouse.y);
          idle = moved > 0.5 ? 0 : idle + dt;
          const radius = seen ? 70 * Math.min(moved / 90, 1) / Math.max(1, H) * curr.h : 0;
          const fade = Math.min(Math.max((idle - 0.25) * 2, 0), 1), keep = 1 / Math.max(0.2, settings.current.linger);
          from.splice(0, 4, ...to);
          to.splice(0, 4, mouse.x / Math.max(1, W) * curr.w, (1 - mouse.y / Math.max(1, H)) * curr.h, radius, 1);
          if (fresh && seen) { from.splice(0, 4, ...to); fresh = false; }
          const damp = Math.pow(0.8, f);
          velocity[0] = velocity[0] * damp + (to[0] - from[0]) * dt * 0.8;
          velocity[1] = velocity[1] * damp + (to[1] - from[1]) * dt * 0.8;
          previousMouse.x = mouse.x; previousMouse.y = mouse.y;
          [curr, prev] = [prev, curr];
          gl.useProgram(P.paint.p);
          const u = P.paint.u;
          gl.uniform1i(u.uPrev, bind(0, prev)); gl.uniform1i(u.uLow, bind(1, low));
          gl.uniform2f(u.uTexel, 1 / curr.w, 1 / curr.h);
          gl.uniform4f(u.uFrom, from[0], from[1], from[2], from[3]); gl.uniform4f(u.uTo, to[0], to[1], to[2], to[3]);
          gl.uniform1f(u.uPush, 22 * settings.current.swirl);
          gl.uniform3f(u.uFade, Math.pow(0.96 - fade * 0.06, f), Math.pow(0.92 - fade * 0.1, f * keep), Math.pow(0.75 - fade * 0.1, f * keep));
          gl.uniform2f(u.uVel, velocity[0], velocity[1]); draw(curr);
          gl.useProgram(P.copy.p); gl.uniform1i(P.copy.u.uTexture, bind(0, curr)); draw(low);
          gl.useProgram(P.blur.p);
          for (let i = 0; i < 2; i++) {
            gl.uniform1i(P.blur.u.uTexture, bind(0, low)); gl.uniform2f(P.blur.u.uDelta, 1 / low.w, 0); draw(lowTmp);
            gl.uniform1i(P.blur.u.uTexture, bind(0, lowTmp)); gl.uniform2f(P.blur.u.uDelta, 0, 1 / low.h); draw(low);
          }
        };
        const probe = document.createElement("canvas").getContext("2d")!;
        const parsed = new Map<string, number[]>();
        const parseColor = (color: string) => {
          if (parsed.has(color)) return parsed.get(color)!;
          probe.clearRect(0, 0, 1, 1); probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
          const data = probe.getImageData(0, 0, 1, 1).data;
          const value = Array.from(data, channel => channel / 255); parsed.set(color, value); return value;
        };
        const born = performance.now();
        const show = () => {
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, el.width, el.height);
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(P.display.p);
          const u = P.display.u, options = settings.current;
          gl.uniform1i(u.uPaint, bind(0, curr)); gl.uniform1i(u.uLow, bind(3, low));
          gl.uniform2f(u.uPaintTexel, 1 / curr.w, 1 / curr.h);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform1i(u.uMask, 1);
          gl.uniform2f(u.uMaskTexel, 1 / el.width, 1 / el.height);
          gl.uniform1f(u.spill, Math.min(1, Math.max(0, options.spill)));
          gl.uniform1f(u.uDisp, options.aberration / 100 * 0.2); gl.uniform1f(u.uSeed, Math.random() * 100);
          gl.uniform1f(u.still, 0); gl.uniform1f(u.monochrome, options.monochrome ? 1 : 0);
          gl.uniform1f(u.uTime, (performance.now() - born) / 1000);
          const color = parseColor(options.outline);
          gl.uniform3f(u.outline, color[0] * color[3], color[1] * color[3], color[2] * color[3]);
          const palette = (options.colors.length ? options.colors : ["#ffffff"]).map(hex);
          [u.c0, u.c1, u.c2, u.c3].forEach((location, i) => gl.uniform3fv(location, palette[i % palette.length]));
          draw(null); gl.disable(gl.BLEND);
          box.dataset.rendered = "true";
        };
        let then = performance.now(), busyUntil = 0, intro = -1;
        const frame = (now: number) => {
          if (disposed || gl.isContextLost()) return;
          if (contentMode && visible && now - then < 1000 / 30) {
            raf = requestAnimationFrame(frame);
            return;
          }
          const dt = Math.min(1 / 20, Math.max(1 / 240, (now - then) / 1000)); then = now;
          if (intro >= 0 && !pointing) {
            const t = (now - intro) / 2600;
            if (t <= 1) {
              mouse.x = W * (0.14 + 0.72 * t); mouse.y = H * (0.5 + Math.sin(t * Math.PI * 2.5) * (contentMode ? 0.3 : 0.12));
              if (!seen) { previousMouse.x = mouse.x; previousMouse.y = mouse.y; seen = true; fresh = true; }
              busyUntil = now + 3000;
            } else { intro = -2; seen = false; }
          }
          if (now < busyUntil) step(dt);
          show();
          if (visible && !document.hidden) raf = requestAnimationFrame(frame); else running = false;
        };
        const wake = (redraw = false) => {
          if (disposed || gl.isContextLost() || running || document.hidden || (!visible && !redraw)) return;
          running = true; then = performance.now(); raf = requestAnimationFrame(frame);
        };
        const layout = () => {
          W = Math.max(1, box.clientWidth); H = Math.max(1, box.clientHeight);
          const dpr = Math.min(contentMode ? 1 : 1.5, devicePixelRatio || 1);
          el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
          freeTargets();
          curr = target(Math.max(16, Math.round(W / 4)), Math.max(16, Math.round(H / 4)));
          prev = target(curr.w, curr.h);
          low = target(Math.max(8, Math.round(W / 8)), Math.max(8, Math.round(H / 8)));
          lowTmp = target(low.w, low.h);
          velocity.fill(0); fresh = true; paintMask(); wake(true);
        };
        const io = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible && intro === -1) intro = performance.now();
          wake();
        }, { threshold: 0.25 });
        const onMove = (event: PointerEvent) => {
          const bounds = box.getBoundingClientRect(); mouse.x = event.clientX - bounds.left; mouse.y = event.clientY - bounds.top;
          if (!seen || !pointing) { previousMouse.x = mouse.x; previousMouse.y = mouse.y; seen = true; fresh = true; }
          pointing = true; busyUntil = performance.now() + 3000; wake();
        };
        const onLeave = () => { pointing = false; seen = false; };
        const onVisibility = () => { if (!document.hidden) wake(); };
        const onLost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(raf); running = false; visible = false; delete box.dataset.rendered; };
        const onRestore = () => { disposeRenderer?.(); initialize(); };
        const ro = new ResizeObserver(() => {
          clearTimeout(timer);
          timer = window.setTimeout(() => { if (!disposed) layout(); }, 100);
        });
        const mutations = new MutationObserver(() => {
          if (!disposed && !gl.isContextLost()) { paintMask(); wake(true); }
        });
        // Register cleanup before allocation, so a framebuffer failure also removes observers.
        disposeRenderer = () => {
          io.disconnect(); ro.disconnect(); mutations.disconnect();
          box.removeEventListener("pointermove", onMove); box.removeEventListener("pointerleave", onLeave);
          document.removeEventListener("visibilitychange", onVisibility);
          el.removeEventListener("webglcontextlost", onLost); el.removeEventListener("webglcontextrestored", onRestore);
          release();
        };
        io.observe(box); ro.observe(box);
        if (contentMode && content.current) mutations.observe(content.current, { childList: true, characterData: true, subtree: true });
        box.addEventListener("pointermove", onMove); box.addEventListener("pointerleave", onLeave);
        document.addEventListener("visibilitychange", onVisibility);
        el.addEventListener("webglcontextlost", onLost); el.addEventListener("webglcontextrestored", onRestore);
        layout();
        document.fonts.ready.then(() => { if (!disposed && !gl.isContextLost()) { paintMask(); wake(true); } });
      } catch {
        if (disposeRenderer) disposeRenderer(); else release();
      }
    };
    const onMotion = () => { disposeRenderer?.(); disposeRenderer = undefined; initialize(); };
    media.addEventListener("change", onMotion); initialize();
    return () => { media.removeEventListener("change", onMotion); disposeRenderer?.(); };
  }, [text, markKey, contentMode]);

  return (
    <div ref={host} className={`${styles.host} ${contentMode ? styles.content : ""} ${className}`}>
      <canvas ref={canvas} aria-hidden="true" className={styles.canvas} />
      {contentMode ? <div ref={content}>{children}</div> : <h2 className={styles.fallback} style={{ fontSize: `${Math.min(14, 110 / Math.max(1, ...lines.map(line => line.length)))}cqw` }}>
        {lines.map((line, i) => <span key={i}>{line}</span>)}
      </h2>}
    </div>
  );
}

export default FluidType;
