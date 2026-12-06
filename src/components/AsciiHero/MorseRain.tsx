"use client";

import { useEffect, useRef } from "react";
import { createMorseRain } from "./morseRainEngine";

export function MorseRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hero = canvas.closest<HTMLElement>(".ascii-hero");
    if (!hero) return;

    const rain = createMorseRain(canvas, hero);
    rain.start();
    return () => rain.destroy();
  }, []);

  return (
    <div className="morse-rain" data-morse-rain aria-hidden="true">
      <canvas ref={canvasRef} className="morse-rain__canvas" />
    </div>
  );
}
