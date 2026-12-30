"use client";

import { useEffect, useRef } from "react";
import { siteReducesMotion, subscribeSiteMotion } from "@/lib/site-motion";

const COLUMNS = 42;
const ROWS = 31;
const MARGIN = 4;
const FOLD = 5;
const LINE_RATIO = 1.75;
const REVEAL_RADIUS = 5.5;
const SWEEP_SECONDS = 2.4;
const LINGER_SECONDS = 1.5;
const MAX_HEAT = 1.3;
const NOISE = "x*#%+@";

// Uppercase lines are the sheet's headings and stay brighter while encoded.
const SHEET = [
  "BSIDES DELHI 2027",
  "CALL FOR PAPERS",
  "",
  "",
  "TITLE",
  "Name the thing you found, built",
  "or broke.",
  "",
  "ABSTRACT",
  "What was the problem? What did",
  "you try? What happened next?",
  "Keep the parts that failed.",
  "",
  "TAKEAWAYS",
  "What can someone do on Monday",
  "that they could not do before?",
  "",
  "SPEAKER",
  "Who are you, and how did you",
  "end up working on this?",
  "",
  "",
  "STATUS",
  "Unsent.",
];
const FIRST_ROW = 4;

type Cell = { column: number; row: number; plain: string; bit: string; color: string; threshold: number };

function buildCells() {
  const cells: Cell[] = [];
  for (let row = 1; row < ROWS - 1; row++) {
    const line = SHEET[row - FIRST_ROW] ?? "";
    const heading = line !== "" && line === line.toUpperCase();
    for (let column = 1; column < COLUMNS - 1; column++) {
      const plain = line[column - MARGIN] ?? " ";
      cells.push({
        column,
        row,
        plain,
        bit: Math.random() < 0.5 ? "0" : "1",
        color: plain === " " ? "#2b2b2b" : heading ? "#e2e2e2" : "#8f8f8f",
        threshold: 0.12 + Math.random() * 0.4,
      });
    }
  }
  return cells;
}

export function CipherPage({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const cells = buildCells();
    const heat = new Float32Array(cells.length);
    const family = getComputedStyle(canvas).fontFamily;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let sweep: number | undefined;
    let visible = false;
    let pointer: { x: number; y: number } | undefined;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (!width || !height) return;
      const cellWidth = width / COLUMNS;
      const cellHeight = height / ROWS;
      const foldX = width - FOLD * 2 * cellWidth;
      const foldY = FOLD * 2 * cellWidth;

      ctx.beginPath();
      ctx.moveTo(0.5, 0.5);
      ctx.lineTo(foldX, 0.5);
      ctx.lineTo(width - 0.5, foldY);
      ctx.lineTo(width - 0.5, height - 0.5);
      ctx.lineTo(0.5, height - 0.5);
      ctx.closePath();
      ctx.fillStyle = "#000";
      ctx.fill();
      ctx.strokeStyle = "#5a5a5a";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(foldX, 0.5);
      ctx.lineTo(foldX, foldY);
      ctx.lineTo(width - 0.5, foldY);
      ctx.closePath();
      ctx.fillStyle = "#161616";
      ctx.fill();
      ctx.stroke();

      ctx.font = `500 ${cellWidth * 1.52}px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const still = siteReducesMotion();
      cells.forEach((cell, index) => {
        const x = (cell.column + 0.5) * cellWidth;
        const y = (cell.row + 0.5) * cellHeight;
        // Leave the folded corner clear of characters.
        if (x > foldX - cellWidth && y < foldY + cellHeight / 2) return;
        let glyph = cell.bit;
        let color = cell.color;
        if (still || heat[index] > cell.threshold) {
          glyph = cell.plain;
          color = "#fff";
        } else if (heat[index] > 0) {
          glyph = NOISE[Math.floor(Math.random() * NOISE.length)];
        }
        if (glyph === " ") return;
        ctx.fillStyle = color;
        ctx.fillText(glyph, x, y);
      });
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (sweep !== undefined) sweep += dt / SWEEP_SECONDS;

      let warm = false;
      cells.forEach((cell, index) => {
        heat[index] = Math.max(0, heat[index] - dt / LINGER_SECONDS);
        if (sweep !== undefined && Math.abs(cell.row - sweep * ROWS) < 1) heat[index] = MAX_HEAT;
        if (pointer) {
          const distance = Math.hypot(
            cell.column + 0.5 - pointer.x,
            (cell.row + 0.5 - pointer.y) * LINE_RATIO,
          );
          if (distance < REVEAL_RADIUS * 1.6) {
            heat[index] = Math.max(heat[index], MAX_HEAT * Math.min(1, 1.6 - distance / REVEAL_RADIUS));
          }
        }
        warm ||= heat[index] > 0;
      });
      if (sweep !== undefined && sweep > 1) sweep = undefined;
      draw();
      if (warm || pointer || sweep !== undefined) start();
    };

    const start = () => {
      if (frame || !visible || siteReducesMotion()) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = undefined;
    };

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      width = clientWidth;
      height = clientHeight;
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      draw();
    };

    // offsetX/offsetY already account for the sheet's CSS rotation.
    const move = (event: PointerEvent) => {
      if (!width || !height) return;
      pointer = { x: event.offsetX / width * COLUMNS, y: event.offsetY / height * ROWS };
      start();
    };

    const leave = () => { pointer = undefined; };

    let introduced = false;
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return stop();
      if (!introduced) {
        introduced = true;
        sweep = 0;
      }
      start();
    }, { threshold: 0.25 });

    const unsubscribe = subscribeSiteMotion(() => {
      stop();
      sweep = undefined;
      heat.fill(0);
      draw();
    });

    const size = new ResizeObserver(resize);
    size.observe(canvas);
    intersection.observe(canvas);
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
    resize();
    void document.fonts.ready.then(draw);

    return () => {
      stop();
      size.disconnect();
      intersection.disconnect();
      unsubscribe();
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
