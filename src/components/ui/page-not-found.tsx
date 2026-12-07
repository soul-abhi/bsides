"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";
import styles from "./page-not-found.module.css";

export default function NotFoundPage() {
  return (
    <main className={styles.page} aria-labelledby="not-found-title">
      <CircleAnimation />
      <CharactersAnimation />
      <MessageDisplay />
    </main>
  );
}

function MessageDisplay() {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1200);
    return () => window.clearTimeout(timer);
  }, []);
  const goBack = () => {
    // A direct visit may have no useful history, or may have come from another site.
    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (window.history.length > 1 && referrer?.origin === window.location.origin) router.back();
    else router.replace("/");
  };

  return (
    <div className={styles.message}>
      <div className={`${styles.content} ${isVisible ? styles.visible : ""}`} inert={!isVisible}>
      <p className={styles.label}>Page Not Found</p>
      <h1 id="not-found-title" className={styles.code}>404</h1>
      <p className={styles.description}>
        The page you are looking for might have been removed, had its name changed,
        or is temporarily unavailable.
      </p>
      <div className={styles.actions}>
        <button type="button" onClick={goBack} className={styles.back}>
          <ArrowLeft size={20} aria-hidden="true" /> Go Back
        </button>
        <Link href="/" className={styles.home}>
          <Home size={20} aria-hidden="true" /> Go Home
        </Link>
      </div>
      </div>
    </div>
  );
}

const FIGURES = [
  { src: "character-running", top: "0%", duration: 1500, rotation: -90 },
  { src: "character-tumbling", top: "10%", duration: 3000, spin: 2000 },
  { src: "character-falling", top: "20%", duration: 5000, spin: 1000 },
  { src: "character-running", top: "25%", duration: 2500, spin: 1500 },
  { src: "character-running", top: "35%", duration: 2000, spin: 300 },
  { src: "character-resting", top: "77%", duration: 0 },
];

function CharactersAnimation() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animations: Animation[] = [];
    const cancel = () => { animations.forEach(animation => animation.cancel()); animations = []; };
    const visibility = () => animations.forEach(animation => {
      if (document.hidden) animation.pause();
      else if (animation.playState === "paused") animation.play();
    });
    const start = () => {
      cancel();
      if (media.matches) return;
      Array.from(element.children).forEach((node, index) => {
        const figure = FIGURES[index];
        if (!figure.duration) return;
        // Viewport units adapt to resizing without destroying the characters.
        const travel = node.animate([
          { transform: "translateX(99vw)" },
          { transform: "translateX(-19.8vw)" },
        ], { duration: figure.duration, easing: "linear", fill: "forwards" });
        animations.push(travel);
        const image = node.firstElementChild;
        if (figure.spin && image) {
          animations.push(image.animate([
            { transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" },
          ], { duration: figure.spin, iterations: Math.ceil(figure.duration / figure.spin), easing: "linear" }));
        }
      });
      visibility();
    };
    start();
    media.addEventListener("change", start);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancel();
      media.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <div ref={container} className={styles.characters} aria-hidden="true">
      {FIGURES.map((figure, index) => (
        <div key={index} className={figure.duration ? styles.moving : styles.resting} style={{ top: figure.top }}>
          {/* Local decorative SVGs preserve the supplied component's character artwork. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/media/404/${figure.src}.svg`} alt="" width={180} height={180}
            style={figure.rotation ? { transform: `rotate(${figure.rotation}deg)` } : undefined} />
        </div>
      ))}
    </div>
  );
}

function CircleAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let elapsed = 0;
    let previous = 0;
    let width = 1;
    let height = 1;
    let settled = false;
    let circles: { x: number; y: number; radius: number }[] = [];
    const duration = 500 * (1000 / 60);

    const paintWhite = () => {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, width, height);
    };
    const draw = (now: number) => {
      frame = 0;
      elapsed += previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      if (media.matches) {
        settled = true;
        paintWhite();
        return;
      }
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#fff";
      // Preserve the supplied 500-frame, two-stage sweep at any refresh rate.
      const tick = Math.min(elapsed / (1000 / 60), 500);
      const fast = Math.min(tick, 64);
      const slow = Math.max(0, tick - 65);
      circles.forEach(circle => {
        context.beginPath();
        context.arc(circle.x - (width / 80) * (fast + slow * .02), circle.y,
          circle.radius + (width / 1000) * (fast + slow * .2), 0, Math.PI * 2);
        context.fill();
      });
      if (elapsed >= duration) settled = true;
      else frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      cancelAnimationFrame(frame);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      circles = Array.from({ length: 300 }, () => ({
        x: width * (1.2 + Math.random() * 1.8),
        y: height * (-.2 + Math.random() * 1.2),
        radius: width / 1000,
      }));
      previous = 0;
      if (media.matches) { settled = true; paintWhite(); }
      else if (settled) { elapsed = duration; draw(performance.now()); }
      else if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    const visibility = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!document.hidden && !settled) frame = requestAnimationFrame(draw);
    };
    const motion = () => { if (media.matches) { settled = true; resize(); } };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      media.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
