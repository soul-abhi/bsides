"use client";

import { useEffect, useRef } from "react";
import styles from "./ascii-field.module.css";
import { CELL_HEIGHT, CELL_WIDTH, createAsciiFlow, type Brush, type Point } from "./ascii-flow";

const GLYPHS = " .:-+x*#%@";
const SWEEP_DURATION = 2.4;
const IDLE_DELAY = 1800;
const INK = ["#343434", "#737373", "#bfbfbf"];

function makeGlyphs() {
  const strip = document.createElement("canvas");
  strip.width = GLYPHS.length * CELL_WIDTH * 2;
  strip.height = INK.length * CELL_HEIGHT * 2;
  const ctx = strip.getContext("2d");
  if (!ctx) return strip;
  ctx.scale(2, 2);
  ctx.font = "500 13px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  INK.forEach((color, row) => {
    ctx.fillStyle = color;
    for (let i = 1; i < GLYPHS.length; i++) {
      ctx.fillText(GLYPHS[i], (i + 0.5) * CELL_WIDTH, (row + 0.5) * CELL_HEIGHT);
    }
  });
  return strip;
}

export function AsciiField({ className = "", sweep = true }: { className?: string; sweep?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = ref.current;
    const context = surface?.getContext("2d");
    if (!surface || !context) return;
    const canvas: HTMLCanvasElement = surface;
    const ctx: CanvasRenderingContext2D = context;

    const glyphs = makeGlyphs();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let flow: ReturnType<typeof createAsciiFlow> | undefined;
    let seeds = new Float32Array(0);
    let columns = 0;
    let rows = 0;
    let width = 0;
    let height = 0;
    let visible = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let pointer: Point | undefined;
    let previous: Point | undefined;
    let source: Brush | undefined;
    let lastMove = -Infinity;

    function resize() {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight || (clientWidth === width && clientHeight === height)) return;
      width = clientWidth;
      height = clientHeight;
      const density = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      columns = Math.max(2, Math.ceil(width / CELL_WIDTH));
      rows = Math.max(2, Math.ceil(height / CELL_HEIGHT));
      flow = createAsciiFlow(columns, rows);
      seeds = Float32Array.from(flow.ink, () => Math.random());
      previous = undefined;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !visible) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (x < 0 || y < 0 || x > bounds.width || y > bounds.height) {
        pointer = undefined;
        if (source === "mouse") previous = undefined;
        return;
      }
      pointer = { x, y };
      lastMove = performance.now();
    }

    function stamp(point: Point, nextSource: Brush, dt: number) {
      const from = nextSource === source && previous ? previous : point;
      flow?.paint(from, point, dt, nextSource);
      previous = point;
      source = nextSource;
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      // A 30 Hz paint update is sufficient for the slowly drifting characters.
      if (now - last < 31 || !flow) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      flow.advance(dt, time);

      if (pointer && now - lastMove < IDLE_DELAY) {
        if (now - lastMove < 110) stamp(pointer, "mouse", dt);
      } else if (sweep && time < SWEEP_DURATION) {
        const progress = time / SWEEP_DURATION;
        stamp({
          x: width * (-0.08 + 1.16 * (1 - (1 - progress) ** 2)),
          y: height * (0.42 + 0.09 * Math.sin(progress * Math.PI * 2)),
        }, "sweep", dt);
      } else {
        stamp({
          x: width * (0.5 + 0.42 * Math.sin(time * 0.49) * Math.cos(time * 0.12)),
          y: height * (0.48 + 0.35 * Math.sin(time * 0.63 + 1.3)),
        }, "wander", dt);
      }

      const field = flow.ink;
      ctx.clearRect(0, 0, width, height);
      for (let index = 0; index < field.length; index++) {
        const weight = field[index];
        if (weight < 0.035 || seeds[index] < 0.12) continue;
        const column = index % columns;
        const row = Math.floor(index / columns);
        const ripple = Math.sin(column * 0.24 + time * 2.2 + Math.sin(row * 0.55 - time * 1.4) * 1.8);
        const shimmer = 0.5 + 0.5 * Math.cos(row * 0.5 - time * 1.8 + ripple * 2);
        const intensity = Math.min(0.999, weight * (0.55 + shimmer * 0.36) + seeds[index] * 0.2);
        const character = Math.floor(intensity * GLYPHS.length);
        if (character === 0) continue;
        ctx.globalAlpha = Math.min(1, weight * (1.05 + shimmer * 0.62));
        ctx.drawImage(
          glyphs,
          character * CELL_WIDTH * 2,
          Math.floor(intensity * INK.length) * CELL_HEIGHT * 2,
          CELL_WIDTH * 2, CELL_HEIGHT * 2,
          column * CELL_WIDTH, row * CELL_HEIGHT, CELL_WIDTH, CELL_HEIGHT,
        );
      }
    }

    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !motion.matches && !document.hidden) {
        resize();
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        previous = undefined;
        pointer = undefined;
      }
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(resize);
    intersection.observe(canvas);
    size.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);

    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      size.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, [sweep]);

  return <canvas ref={ref} className={`${styles.canvas} ${className}`} aria-hidden="true" />;
}
