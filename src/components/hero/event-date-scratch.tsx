"use client";

import { type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content } from "@/content/site";

const { date, dateISO } = content.event;
const STORAGE_KEY = "bsides-delhi:revealed-date";
const BRUSH_RADIUS = 10;
const COMPLETION_THRESHOLD = 0.35;
const COATING_LABEL = "Scratch to reveal";

type Point = { x: number; y: number };
type Surface = {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  keyboardY: number;
};

function readReveal() {
  try {
    return localStorage.getItem(STORAGE_KEY) === dateISO;
  } catch {
    return false;
  }
}

function subscribeReveal(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const hiddenOnServer = () => false;

function paintCoating(context: CanvasRenderingContext2D, width: number, height: number) {
  const metal = context.createLinearGradient(0, 0, width, height);
  metal.addColorStop(0, "#a5a5a5");
  metal.addColorStop(0.48, "#e2e2e2");
  metal.addColorStop(1, "#a5a5a5");
  context.fillStyle = metal;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "#fff6";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x < width + height; x += 4) {
    context.moveTo(x, 0);
    context.lineTo(x - height, height);
  }
  context.stroke();
  context.strokeStyle = "#e6e6e6";
  context.strokeRect(0.5, 0.5, width - 1, height - 1);

  context.fillStyle = "#151515";
  context.font = "700 10px monospace";
  context.letterSpacing = "0.7px";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(COATING_LABEL.toUpperCase(), width / 2, height / 2);

  context.globalCompositeOperation = "destination-out";
  context.lineWidth = BRUSH_RADIUS * 2;
  context.lineCap = "round";
  context.lineJoin = "round";
}

export function EventDateScratch() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surface = useRef<Surface | null>(null);
  const lastPoint = useRef<Point | null>(null);
  const frame = useRef(0);
  const [revealedHere, setRevealedHere] = useState(false);
  const storedReveal = useSyncExternalStore(subscribeReveal, readReveal, hiddenOnServer);
  const revealed = revealedHere || storedReveal;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    if (revealed || !canvas || !context) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      if (surface.current?.width === width && surface.current.height === height) return;

      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      context.scale(canvas.width / width, canvas.height / height);
      paintCoating(context, width, height);
      surface.current = { context, width, height, keyboardY: BRUSH_RADIUS };
      lastPoint.current = null;
      canvas.dataset.ready = "";
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      surface.current = null;
      lastPoint.current = null;
    };
  }, [revealed]);

  function reveal() {
    setRevealedHere(true);
    try {
      localStorage.setItem(STORAGE_KEY, dateISO);
    } catch {
      // The date stays revealed on this page when storage is unavailable.
    }
  }

  function scratch(to: Point, from: Point | null) {
    const current = surface.current;
    if (!current) return;
    const { context } = current;
    context.beginPath();
    if (from) {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    } else {
      context.arc(to.x, to.y, BRUSH_RADIUS, 0, Math.PI * 2);
      context.fill();
    }

    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const { width, height } = context.canvas;
      const pixels = context.getImageData(0, 0, width, height).data;
      let erased = 0;
      for (let alpha = 3; alpha < pixels.length; alpha += 4) erased += 255 - pixels[alpha];
      if (erased >= width * height * 255 * COMPLETION_THRESHOLD) reveal();
    });
  }

  function scratchPointer(pointer: PointerEvent<HTMLButtonElement>) {
    if (revealed || !surface.current) return;
    const bounds = pointer.currentTarget.getBoundingClientRect();
    const x = pointer.clientX - bounds.left;
    const y = pointer.clientY - bounds.top;
    if (x < 0 || y < 0 || x > bounds.width || y > bounds.height) {
      lastPoint.current = null;
      return;
    }

    const point = { x, y };
    scratch(point, lastPoint.current);
    lastPoint.current = point;
  }

  function scratchRow() {
    if (revealed) return;
    const current = surface.current;
    if (!current) return;
    const y = current.keyboardY;
    scratch({ x: current.width, y }, { x: 0, y });
    current.keyboardY = (y + BRUSH_RADIUS * 2) % current.height;
  }

  function clearPointer() {
    lastPoint.current = null;
  }

  return (
    <button
      type="button"
      className="dh-date"
      aria-label={revealed ? date : "Scratch to reveal the event date. Press Space to scratch with the keyboard."}
      aria-disabled={revealed || undefined}
      tabIndex={revealed ? -1 : undefined}
      data-revealed={revealed ? "" : undefined}
      data-fresh-reveal={revealedHere ? "" : undefined}
      onPointerEnter={pointer => {
        if (pointer.pointerType === "mouse") scratchPointer(pointer);
      }}
      onPointerDown={pointer => {
        if (revealed || !pointer.isPrimary || pointer.pointerType === "mouse") return;
        pointer.currentTarget.setPointerCapture(pointer.pointerId);
        scratchPointer(pointer);
      }}
      onPointerMove={pointer => {
        if (pointer.pointerType === "mouse" || pointer.currentTarget.hasPointerCapture(pointer.pointerId)) {
          scratchPointer(pointer);
        }
      }}
      onPointerLeave={clearPointer}
      onLostPointerCapture={clearPointer}
      onClick={click => {
        if (click.detail === 0) scratchRow();
      }}
    >
      <time dateTime={dateISO} aria-hidden={!revealed}>{date}</time>
      <span className="dh-date-coating" aria-hidden="true">{COATING_LABEL}</span>
      {!revealed && <canvas ref={canvasRef} className="dh-date-scratch" aria-hidden="true" />}
    </button>
  );
}
