"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import { startParticles } from "./intro-particles";
import styles from "./HeroIntro.module.css";

export function HeroIntro() {
  const overlay = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    const root = overlay.current;
    if (!root || done) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || location.hash || window.scrollY > 0 || getComputedStyle(root).display === "none") {
      root.hidden = true;
      return;
    }

    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    const finish = () => setDone(true);
    for (const event of ["wheel", "scroll", "pagehide"]) {
      window.addEventListener(event, finish, options);
    }
    window.addEventListener("keydown", event => {
      if (event.key === "Escape" || event.key === "Tab") finish();
    }, options);
    motion.addEventListener("change", finish, options);
    const deadline = window.setTimeout(finish, 4100);
    const image = new Image();
    const { props } = getImageProps({
      src: "/media/delhi-heritage-skyline.png", width: 1200, height: 400, alt: "",
    });
    image.srcset = props.srcSet ?? "";
    image.src = props.src;
    const stop = startParticles(canvas.current!, image, counter.current!);
    root.dataset.playing = "";

    return () => {
      events.abort();
      clearTimeout(deadline);
      stop?.();
    };
  }, [done]);

  if (done) return null;

  return (
    <div
      className={styles.intro}
      ref={overlay}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setDone(true);
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <span className={styles.counter} aria-hidden="true" ref={counter}>0%</span>
      <div className={styles.title} aria-hidden="true">
        <p>BSIDES DELHI</p>
        <span>2027</span>
      </div>
      <button className={styles.skip} type="button" onClick={() => setDone(true)}>Skip intro</button>
    </div>
  );
}
