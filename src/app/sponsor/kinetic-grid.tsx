"use client";

import { useEffect, useRef } from "react";
import { siteReducesMotion, subscribeSiteMotion } from "@/lib/site-motion";

const CELL_SIZE = 55;
const DOT_SPACING = 28;
const INFLUENCE = 260;
const RIPPLE_DURATION = 830;
const RIPPLE_WIDTH = 55;
const TAU = 2 * Math.PI;

interface Point {
  x: number;
  y: number;
}

interface Node extends Point {
  proximity: number;
}

interface Ripple extends Point {
  born: number;
}

export function KineticGrid({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hero || !ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let pointer: Point | undefined;
    let target: Point | undefined;
    let presence = 0;
    let ripples: Ripple[] = [];

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      if (!width || !height) return;

      const waves = ripples.map(ripple => {
        const age = Math.max(0, now - ripple.born) / RIPPLE_DURATION;
        return { ...ripple, radius: age * 332, opacity: 1 - age };
      });

      ctx.fillStyle = "rgb(255 255 255 / 5%)";
      ctx.beginPath();
      for (let y = DOT_SPACING / 2; y < height; y += DOT_SPACING) {
        for (let x = DOT_SPACING / 2; x < width; x += DOT_SPACING) {
          ctx.moveTo(x + 0.7, y);
          ctx.arc(x, y, 0.7, 0, TAU);
        }
      }
      ctx.fill();

      const columns = Math.max(2, Math.ceil(width / CELL_SIZE));
      const rows = Math.max(2, Math.ceil(height / CELL_SIZE));
      const nodes = Array.from({ length: rows + 1 }, (_, row) =>
        Array.from({ length: columns + 1 }, (_, column): Node => {
          const x = column * width / columns;
          const y = row * height / rows;
          const pin = Math.min(column / 1.5, (columns - column) / 1.5, 1) ** 2
            * Math.min(row / 1.5, (rows - row) / 1.5, 1) ** 2;

          let dx = 0;
          let dy = 0;
          let proximity = 0;
          if (pointer && pin) {
            const px = x - pointer.x;
            const py = y - pointer.y;
            const distance = Math.hypot(px, py);
            const falloff = Math.max(0, 1 - distance / INFLUENCE);
            proximity = falloff * pin * presence;
            if (distance > 0 && falloff > 0) {
              const pull = falloff * proximity * 24 / Math.max(distance, 60);
              dx -= px * pull;
              dy -= py * pull;
            }
          }

          for (const wave of waves) {
            const wx = x - wave.x;
            const wy = y - wave.y;
            const distance = Math.hypot(wx, wy);
            const offset = distance - wave.radius;
            if (distance === 0 || Math.abs(offset) >= RIPPLE_WIDTH) continue;
            const push = (1 - Math.abs(offset) / RIPPLE_WIDTH) * wave.opacity * 18 * pin
              * (offset < 0 ? 1 : -1) / distance;
            dx += wx * push;
            dy += wy * push;
          }

          return { x: x + dx, y: y + dy, proximity };
        }),
      );

      const drawSegment = (a: Node, b: Node) => {
        const t = (a.proximity + b.proximity) / 2;
        const strength = t * t * (3 - 2 * t);
        ctx.strokeStyle = `rgb(255 255 255 / ${0.13 + strength * 0.72})`;
        ctx.lineWidth = 0.8 + strength * 0.7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      };

      nodes.forEach((line, row) => {
        line.forEach((node, column) => {
          if (column < columns) drawSegment(node, line[column + 1]);
          if (row < rows) drawSegment(node, nodes[row + 1][column]);
        });
      });

      for (const line of nodes) {
        for (const { x, y, proximity } of line) {
          const strength = proximity * proximity * (3 - 2 * proximity);
          ctx.fillStyle = `rgb(255 255 255 / ${0.2 + strength * 0.8})`;
          ctx.shadowColor = `rgb(255 255 255 / ${strength * 0.5})`;
          ctx.shadowBlur = strength > 0.3 ? 8 * strength : 0;
          ctx.beginPath();
          ctx.arc(x, y, 1.8 + strength * 1.4, 0, TAU);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;

      ctx.lineWidth = 1.5;
      for (const wave of waves) {
        ctx.strokeStyle = `rgb(255 255 255 / ${wave.opacity * 0.28})`;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      frame = 0;
      const desiredPresence = target ? 1 : 0;
      presence += (desiredPresence - presence) * 0.14;
      if (Math.abs(desiredPresence - presence) < 0.005) presence = desiredPresence;

      let moving = false;
      if (target && pointer) {
        moving = Math.hypot(target.x - pointer.x, target.y - pointer.y) > 0.5;
        pointer.x = moving ? pointer.x + (target.x - pointer.x) * 0.12 : target.x;
        pointer.y = moving ? pointer.y + (target.y - pointer.y) * 0.12 : target.y;
      }
      if (!presence) pointer = undefined;
      ripples = ripples.filter(ripple => now - ripple.born < RIPPLE_DURATION);
      draw(now);

      if (moving || presence !== desiredPresence || ripples.length) start();
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      width = clientWidth;
      height = clientHeight;
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      draw(performance.now());
    };

    const locate = (event: MouseEvent): Point => {
      const bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || siteReducesMotion()) return;
      target = locate(event);
      pointer ??= { ...target };
      start();
    };

    const leave = () => {
      if (!target) return;
      target = undefined;
      start();
    };

    const click = (event: MouseEvent) => {
      if (event.detail === 0 || siteReducesMotion()) return;
      ripples = [...ripples.slice(-7), { ...locate(event), born: performance.now() }];
      start();
    };

    const unsubscribe = subscribeSiteMotion(() => {
      if (!siteReducesMotion()) return;
      cancelAnimationFrame(frame);
      frame = 0;
      presence = 0;
      ripples = [];
      pointer = target = undefined;
      draw(performance.now());
    });

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("click", click);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      unsubscribe();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("click", click);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
