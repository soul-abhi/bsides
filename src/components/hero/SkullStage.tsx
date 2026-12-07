"use client";

import { useEffect, useRef } from "react";
import grid from "./binary-skull.json";

const ROWS = grid.length;
const COLS = grid[0].c.length;
const ROW_RATIO = 1.8833; // source line-height (1.13) / mono advance (0.6)
const LEVELS = 36; // base36 level alphabet: 0–9, a–z (0 = empty, 1–35 visible)
const FONT_STACK =
  '500 %spx "JetBrains Mono","IBM Plex Mono","DejaVu Sans Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

const HACKER = "HACKER".split("");
const HACKER_LEN = HACKER.length;

/* Flatten the grid once. Cells with level 0 are empty — skipped, exactly like
   the reference prototype. Only 0/1 glyphs remain. */
const CELLS: { c: number; r: number; level: number; ch: number }[] = [];
for (let r = 0; r < ROWS; r++) {
  const row = grid[r];
  for (let c = 0; c < COLS; c++) {
    const level = parseInt(row.l[c], 36);
    if (!level) continue;
    CELLS.push({ c, r, level, ch: row.c[c] === "1" ? 1 : 0 });
  }
}
const N = CELLS.length;

/* Pre-allocated pools (module scope, refilled on every build) */
const hx = new Float32Array(N);
const hy = new Float32Array(N);
const ox = new Float32Array(N);
const oy = new Float32Array(N);
const lv = new Uint8Array(N);
const bChar = new Uint8Array(N);
const flip = new Uint8Array(N);
const glowArr = new Float32Array(N);
const hActive = new Uint8Array(N);
const hProg = new Float32Array(N);
const hTarget = new Uint8Array(N);

const movedIdx = new Int32Array(N);
const glowingIdx = new Int32Array(N);
const hackerIdx = new Int32Array(N);

/* Spark pool */
const MAX_SPARKS = 80;
const sX = new Float32Array(MAX_SPARKS);
const sY = new Float32Array(MAX_SPARKS);
const sVX = new Float32Array(MAX_SPARKS);
const sVY = new Float32Array(MAX_SPARKS);
const sLife = new Float32Array(MAX_SPARKS);
const sMax = new Float32Array(MAX_SPARKS);
const sSize = new Float32Array(MAX_SPARKS);
let sparkCount = 0;

export function SkullStage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current as HTMLDivElement;
    const inner = innerRef.current as HTMLDivElement;
    const canvas = canvasRef.current as HTMLCanvasElement;
    if (!stage || !inner || !canvas) return;

    const maybeCtx = canvas.getContext("2d", { alpha: true });
    if (!maybeCtx) return;
    const ctx = maybeCtx;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touchOnly = window.matchMedia("(hover: none)").matches;
    let reduced = motionQuery.matches;

    let W = 0;
    let H = 0;
    let cw = 0;
    let ch = 0;
    let dpr = 1;
    let radius = 0;
    let pushMax = 0;
    let halfW = 0;
    let halfH = 0;
    let hackerR2 = 0;
    let sprites: HTMLCanvasElement[][] = [];
    let hackerSprites: HTMLCanvasElement[] = [];
    let base: HTMLCanvasElement | null = null;
    let baseCtx: CanvasRenderingContext2D | null = null;
    let glowGrad: CanvasGradient | null = null;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, seen: false, active: false, last: 0 };
    let running = false;
    let raf = 0;
    let lastT = 0;
    let time = 0;
    let inView = true;
    let autoDrift = false;

    function build() {
      const availW = inner.clientWidth;
      const availH = inner.clientHeight;
      if (!availW || !availH) return;

      const aspect = (ROWS * ROW_RATIO) / COLS;
      W = Math.min(availW, availH / aspect);
      H = W * aspect;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cw = W / COLS;
      ch = H / ROWS;
      halfW = cw / 2;
      halfH = ch / 2;

      /* Measure the real advance width of the chosen mono face. */
      ctx.font = FONT_STACK.replace("%s", "100");
      const advance = ctx.measureText("0").width / 100 || 0.6;
      const fontSize = cw / advance;

      /* Sprite atlas: 35 opacity levels x (0,1), alpha baked per level —
         exactly like the reference prototype. */
      sprites = new Array(LEVELS);
      for (let level = 1; level < LEVELS; level++) {
        sprites[level] = new Array(2);
        for (let k = 0; k < 2; k++) {
          const s = document.createElement("canvas");
          s.width = Math.max(1, Math.round(cw * dpr));
          s.height = Math.max(1, Math.round(ch * dpr));
          const g = s.getContext("2d")!;
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.font = FONT_STACK.replace("%s", String(fontSize));
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillStyle = "#fff";
          g.globalAlpha = level / (LEVELS - 1);
          g.fillText(k ? "1" : "0", cw / 2, ch / 2);
          sprites[level][k] = s;
        }
      }

      /* HACKER letter sprites at full opacity, same cell footprint. */
      hackerSprites = new Array(HACKER_LEN);
      for (let h = 0; h < HACKER_LEN; h++) {
        const s = document.createElement("canvas");
        s.width = Math.max(1, Math.round(cw * dpr));
        s.height = Math.max(1, Math.round(ch * dpr));
        const g = s.getContext("2d")!;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.font = FONT_STACK.replace("%s", String(fontSize));
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = "#fff";
        g.fillText(HACKER[h], cw / 2, ch / 2);
        hackerSprites[h] = s;
      }

      radius = Math.max(cw * 9, W * 0.2);
      pushMax = cw * 2.9;
      hackerR2 = radius * 1.5 * (radius * 1.5);

      /* Re-fill pools on every build — no stale positions after resize/HMR. */
      for (let i = 0; i < N; i++) {
        const cell = CELLS[i];
        hx[i] = (cell.c + 0.5) * cw;
        hy[i] = (cell.r + 0.5) * ch;
        ox[i] = 0;
        oy[i] = 0;
        lv[i] = cell.level;
        bChar[i] = cell.ch;
        flip[i] = 0;
        glowArr[i] = 0;
        hActive[i] = 0;
        hProg[i] = 0;
        hTarget[i] = 255;
      }

      /* Resting skull painted once into an offscreen layer. */
      if (!base) {
        base = document.createElement("canvas");
        baseCtx = base.getContext("2d");
      }
      base!.width = canvas.width;
      base!.height = canvas.height;
      baseCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseCtx!.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) {
        const idx = flip[i] ? 1 - bChar[i] : bChar[i];
        baseCtx!.drawImage(sprites[lv[i]][idx], hx[i] - halfW, hy[i] - halfH, cw, ch);
      }

      glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.9);
      glowGrad.addColorStop(0, "rgba(255,255,255,0.075)");
      glowGrad.addColorStop(0.45, "rgba(255,255,255,0.028)");
      glowGrad.addColorStop(1, "rgba(255,255,255,0)");

      if (reduced) drawStatic();
    }

    function drawStatic() {
      if (!base) return;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);
    }

    function spawnSparks(x: number, y: number, count: number, power: number) {
      for (let i = 0; i < count && sparkCount < MAX_SPARKS; i++) {
        const idx = sparkCount++;
        const a = Math.random() * Math.PI * 2;
        const v = (0.4 + Math.random() * 1.6) * power;
        sX[idx] = x;
        sY[idx] = y;
        sVX[idx] = Math.cos(a) * v;
        sVY[idx] = Math.sin(a) * v;
        sLife[idx] = 380 + Math.random() * 520;
        sMax[idx] = 900;
        sSize[idx] = Math.random() < 0.35 ? 1.6 : 1;
      }
    }

    function drawFrame(now: number) {
      if (!running) return;
      raf = requestAnimationFrame(drawFrame);

      if (!lastT) lastT = now;
      const dt = Math.min(64, now - lastT);
      lastT = now;
      time += dt / 1000;
      const k = dt / 16.667;

      /* Ghost pointer on touch from the start; on mouse after idling. */
      autoDrift = pointer.seen ? now - pointer.last > 6000 : touchOnly;
      if (autoDrift) {
        const drift = pointer.seen ? 0.5 : 1;
        pointer.tx = W * 0.5 + Math.cos(time * 0.42) * W * 0.24 * drift;
        pointer.ty = H * 0.52 + Math.sin(time * 0.31 + 1.1) * H * 0.2 * drift;
        if (pointer.x < -1000) {
          pointer.x = pointer.tx;
          pointer.y = pointer.ty;
        }
      }

      const easeP = 1 - Math.pow(0.84, k);
      pointer.x += (pointer.tx - pointer.x) * easeP;
      pointer.y += (pointer.ty - pointer.y) * easeP;

      /* Opaque black so the stage halo never washes out the skull's voids. */
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);

      const R2 = radius * radius;
      const ease = 1 - Math.pow(0.82, k);
      const glowEase = Math.min(1, 0.24 * k);
      let movedCount = 0;
      let glowingCount = 0;
      let hackerCount = 0;
      const hackerZoneOn = pointer.seen && (!autoDrift || touchOnly);

      for (let i = 0; i < N; i++) {
        const dx = hx[i] - pointer.x;
        const dy = hy[i] - pointer.y;
        const d2 = dx * dx + dy * dy;

        let tx = 0;
        let ty = 0;
        let glow = 0;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 0.0001;
          const f = 1 - d / radius;
          const nx = dx / d;
          const ny = dy / d;
          const push = f * f * pushMax * (autoDrift ? 0.48 : 1);
          /* Radial push plus a slight clockwise swirl. */
          tx = nx * push - ny * push * 0.52;
          ty = ny * push + nx * push * 0.52;
          glow = f * (autoDrift ? 0.55 : 1);
        }

        ox[i] += (tx - ox[i]) * ease;
        oy[i] += (ty - oy[i]) * ease;
        glowArr[i] += (glow - glowArr[i]) * glowEase;

        if (ox[i] > 0.15 || ox[i] < -0.15 || oy[i] > 0.15 || oy[i] < -0.15) {
          movedIdx[movedCount++] = i;
        }
        if (glowArr[i] > 0.06) {
          glowingIdx[glowingCount++] = i;
        }

        /* HACKER blend: layer-wise crossfade inside the hover zone. */
        if (hackerZoneOn && d2 < hackerR2) {
          if (!hActive[i]) {
            hActive[i] = 1;
            hTarget[i] = (Math.random() * HACKER_LEN) | 0;
            hProg[i] = 0;
          }
          hProg[i] += dt * 0.0033;
          if (hProg[i] > 1) hProg[i] = 1;
          hackerIdx[hackerCount++] = i;
        } else if (hActive[i]) {
          hProg[i] -= dt * 0.0022;
          if (hProg[i] <= 0) {
            hProg[i] = 0;
            hActive[i] = 0;
            hTarget[i] = 255;
          } else {
            hackerIdx[hackerCount++] = i;
          }
        }
      }

      /* Binary shimmer: flip a couple of resting characters in the base layer. */
      if (!reduced && baseCtx) {
        for (let n = 0; n < 2; n++) {
          const i = (Math.random() * N) | 0;
          if (hActive[i]) continue;
          flip[i] = flip[i] ? 0 : 1;
          const idx = flip[i] ? 1 - bChar[i] : bChar[i];
          baseCtx.clearRect(hx[i] - halfW, hy[i] - halfH, cw, ch);
          baseCtx.drawImage(sprites[lv[i]][idx], hx[i] - halfW, hy[i] - halfH, cw, ch);
        }
      }

      /* One blit for the resting field, then only the disturbed glyphs. */
      if (base) ctx.drawImage(base, 0, 0, W, H);

      for (let m = 0; m < movedCount; m++) {
        const i = movedIdx[m];
        ctx.fillRect(hx[i] - halfW - 0.5, hy[i] - halfH - 0.5, cw + 1, ch + 1);
      }

      /* Soft light following the pointer, over the resting field. */
      if (glowGrad) {
        ctx.save();
        ctx.translate(pointer.x, pointer.y);
        ctx.fillStyle = glowGrad;
        ctx.fillRect(-radius * 1.9, -radius * 1.9, radius * 3.8, radius * 3.8);
        ctx.restore();
      }

      for (let m = 0; m < movedCount; m++) {
        const i = movedIdx[m];
        if (hActive[i]) continue; // hacker pass owns these cells
        const idx = flip[i] ? 1 - bChar[i] : bChar[i];
        ctx.drawImage(sprites[lv[i]][idx], hx[i] + ox[i] - halfW, hy[i] + oy[i] - halfH, cw, ch);
      }

      /* Highlight the glyphs close to the pointer. */
      for (let m = 0; m < glowingCount; m++) {
        const i = glowingIdx[m];
        if (hActive[i]) continue;
        const idx = flip[i] ? 1 - bChar[i] : bChar[i];
        ctx.globalAlpha = Math.min(0.75, glowArr[i] * 0.85);
        ctx.drawImage(sprites[LEVELS - 1][idx], hx[i] + ox[i] - halfW, hy[i] + oy[i] - halfH, cw, ch);
      }
      if (glowingCount) ctx.globalAlpha = 1;

      /* HACKER crossfade pass — same cell size, same displaced position. */
      for (let m = 0; m < hackerCount; m++) {
        const i = hackerIdx[m];
        const idx = flip[i] ? 1 - bChar[i] : bChar[i];
        const px = hx[i] + ox[i] - halfW;
        const py = hy[i] + oy[i] - halfH;
        ctx.fillStyle = "#000";
        ctx.fillRect(hx[i] - halfW - 0.5, hy[i] - halfH - 0.5, cw + 1, ch + 1);
        const prog = hProg[i];
        if (prog < 1) {
          ctx.globalAlpha = (1 - prog) * (lv[i] / (LEVELS - 1));
          ctx.drawImage(sprites[lv[i]][idx], px, py, cw, ch);
        }
        ctx.globalAlpha = prog * 0.95;
        ctx.drawImage(hackerSprites[hTarget[i]], px, py, cw, ch);
        ctx.globalAlpha = 1;
      }

      /* Sparks. */
      if (sparkCount) {
        ctx.fillStyle = "#fff";
        for (let i = sparkCount - 1; i >= 0; i--) {
          sLife[i] -= dt;
          if (sLife[i] <= 0) {
            sparkCount--;
            if (i !== sparkCount) {
              sX[i] = sX[sparkCount];
              sY[i] = sY[sparkCount];
              sVX[i] = sVX[sparkCount];
              sVY[i] = sVY[sparkCount];
              sLife[i] = sLife[sparkCount];
              sMax[i] = sMax[sparkCount];
              sSize[i] = sSize[sparkCount];
            }
            continue;
          }
          sX[i] += sVX[i] * k;
          sY[i] += sVY[i] * k;
          const drag = Math.pow(0.94, k);
          sVX[i] *= drag;
          sVY[i] *= drag;
          ctx.globalAlpha = (sLife[i] / sMax[i]) * 0.85;
          ctx.fillRect(sX[i], sY[i], sSize[i], sSize[i]);
        }
        ctx.globalAlpha = 1;
      }

      /* Reticle, briefly, right where the pointer is. */
      if (pointer.seen && now - pointer.last < 2600) {
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(pointer.x - 0.5, pointer.y - 0.5, 1, 1);
      }

      /* Slow scan band: multiply keeps the empty black areas untouched. */
      const band = ((time * 0.1) % 1.7 - 0.35) * H;
      const scanH = H * 0.14;
      const grad = ctx.createLinearGradient(0, band - scanH / 2, 0, band + scanH / 2);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#b4b4b4");
      grad.addColorStop(1, "#ffffff");
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = grad;
      ctx.fillRect(0, band - scanH / 2, W, scanH);
      ctx.restore();
    }

    function start() {
      if (running || reduced) return;
      running = true;
      lastT = 0;
      raf = requestAnimationFrame(drawFrame);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function updatePointer(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = ((event.clientX - rect.left) / rect.width) * W;
      const y = ((event.clientY - rect.top) / rect.height) * H;
      if (!pointer.active) {
        /* Re-entering: start the light where the pointer is. */
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
      }
      pointer.tx = x;
      pointer.ty = y;
      pointer.seen = true;
      pointer.last = performance.now();

      /* Parallax the whole skull a few pixels against the pointer. */
      const sr = stage.getBoundingClientRect();
      const nx = (event.clientX - sr.left) / sr.width - 0.5;
      const ny = (event.clientY - sr.top) / sr.height - 0.5;
      stage.style.setProperty("--px", (-nx * 10).toFixed(1) + "px");
      stage.style.setProperty("--py", (-ny * 8).toFixed(1) + "px");

      const inside =
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (inside) {
        spawnSparks(x, y, event.pointerType === "touch" ? 2 : 1, 1);
      }
    }

    function onPointerDown(event: PointerEvent) {
      updatePointer(event);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const x = ((event.clientX - rect.left) / rect.width) * W;
      const y = ((event.clientY - rect.top) / rect.height) * H;
      spawnSparks(x, y, 14, 2.4);
    }

    function onPointerLeave() {
      pointer.last = performance.now();
      pointer.active = false;
      pointer.x = pointer.tx = pointer.y = pointer.ty = -9999;
      stage.style.setProperty("--px", "0px");
      stage.style.setProperty("--py", "0px");
    }

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(build);
    });
    ro.observe(inner);

    let fontRaf = 0;
    const onFonts = () => {
      cancelAnimationFrame(fontRaf);
      fontRaf = requestAnimationFrame(build);
    };
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(onFonts).catch(() => {});
      document.fonts.addEventListener?.("loadingdone", onFonts);
    }

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView && !reduced && !document.hidden) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    io.observe(stage);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (inView && !reduced) start();
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reduced = event.matches;
      if (reduced) {
        stop();
        drawStatic();
      } else if (inView) {
        start();
      }
    };

    stage.addEventListener("pointermove", updatePointer, { passive: true });
    stage.addEventListener("pointerdown", onPointerDown, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener?.("change", onMotionChange);

    build();
    if (reduced) drawStatic();
    else start();

    return () => {
      stop();
      cancelAnimationFrame(resizeRaf);
      cancelAnimationFrame(fontRaf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener?.("change", onMotionChange);
      document.fonts.removeEventListener?.("loadingdone", onFonts);
      stage.removeEventListener("pointermove", updatePointer);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div className="dh-stage" ref={stageRef}>
      <div className="dh-stage-inner" ref={innerRef}>
        <canvas
          className="dh-canvas"
          ref={canvasRef}
          role="img"
          aria-label="A skull rendered in binary ASCII. Move the pointer across it to scatter the characters and reveal HACKER."
        />
      </div>
    </div>
  );
}