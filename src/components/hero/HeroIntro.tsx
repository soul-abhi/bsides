"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import localFont from "next/font/local";
import gsap from "gsap";
import styles from "./HeroIntro.module.css";

const display = localFont({ src: "../../fonts/Anton-Regular.ttf", display: "swap" });
const HOLD_AT = 1.94;

function revealHero(sequence: gsap.core.Timeline) {
  sequence.removePause(HOLD_AT);
  if (sequence.paused() && sequence.time() > 0) sequence.resume();
}

export function HeroIntro({ ready }: { ready: boolean }) {
  const overlay = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    const root = overlay.current;
    if (!root || done) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || location.hash || window.scrollY > 0 || !root.clientWidth || getComputedStyle(root).visibility === "hidden") {
      root.hidden = true;
      return;
    }

    const finish = () => setDone(true);
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    for (const event of ["keydown", "pointerdown", "wheel", "scroll", "pagehide"]) {
      window.addEventListener(event, finish, options);
    }
    motion.addEventListener("change", finish, options);

    const select = gsap.utils.selector(root);
    const poster = select("[data-poster]");
    const art = select("[data-art]");
    const type = select("[data-type]");
    const flares = select("[data-flare]");
    const image = root.querySelector("img");
    const sequence = gsap.timeline({ paused: true, onComplete: finish });
    timeline.current = sequence;
    sequence
      // The foreground lettering travels faster than the word behind the skull.
      .fromTo(poster, { rotation: -13 }, { rotation: -5, duration: 1.14, ease: "power3.out" }, 0)
      .fromTo(art, { scale: 3.1, rotation: 9 }, {
        scale: 1, rotation: 0, duration: 1.12, ease: "expo.out",
      }, 0)
      .fromTo(type, { xPercent: index => index ? 145 : -128 }, {
        xPercent: 0, stagger: 0.1, duration: 1.08, ease: "expo.out",
      }, 0.04)
      .fromTo(select("[data-shine]"), { xPercent: -100 }, {
        xPercent: 100, duration: 1.04, ease: "power2.inOut",
      }, 0.35)
      .fromTo(flares, { scale: 0, rotation: -35 }, {
        scale: 1, rotation: 15, duration: 0.24, stagger: 0.26, ease: "power2.out",
      }, 0.76)
      .to(flares, { scale: 0, rotation: 66, duration: 0.44, stagger: 0.26, ease: "power2.in" }, 1)
      .set(select("[data-reflection]"), { display: "none" }, 1.4)
      .to(poster, { rotation: -2, scale: 1.04, duration: 1.15, ease: "sine.inOut" }, 1.14)
      .to(art, { yPercent: -3, duration: 1.1, ease: "sine.inOut" }, 1.1)
      .addPause(HOLD_AT)
      .to(type, {
        xPercent: index => index ? -160 : 140, stagger: 0.055,
        duration: 0.57, ease: "power4.in",
      }, HOLD_AT)
      // The pivot tracks the dark eye socket as the camera pushes in.
      .to(art, { scale: 10, rotation: 7, duration: 0.8, ease: "expo.in" }, 2.12)
      .to(root, { opacity: 0, duration: 0.38, ease: "power2.inOut" }, 2.78);

    // Wait briefly for the poster before starting. Keep a hard deadline even
    // if the art, WebGL or the animation clock stalls.
    const start = () => {
      if (sequence.time() === 0) sequence.play();
    };
    if (image && !image.complete) {
      image.addEventListener("load", start, options);
      image.addEventListener("error", start, options);
    } else {
      start();
    }
    const startFallback = window.setTimeout(start, 350);
    const release = window.setTimeout(() => revealHero(sequence), 2320);
    const timeout = window.setTimeout(finish, 3700);
    return () => {
      events.abort();
      clearTimeout(startFallback);
      clearTimeout(release);
      clearTimeout(timeout);
      sequence.revert();
      timeline.current = null;
    };
  }, [done]);

  useLayoutEffect(() => {
    if (ready && timeline.current) revealHero(timeline.current);
  }, [ready]);

  if (done) return null;
  return (
    <div className={`${styles.intro} ${display.className}`} ref={overlay} aria-hidden="true">
      <div className={styles.poster} data-poster="">
        <div className={styles.back}>
          <span data-type="" data-word="BSides">BSides</span>
        </div>
        <div className={styles.art} data-art="">
          <Image src="/media/bsides-chrome.webp" width={1536} height={1024} alt="" unoptimized preload />
          <div className={styles.reflection} data-reflection=""><i data-shine="" /></div>
          <i className={styles.crown} data-flare="" />
          <i className={styles.cheek} data-flare="" />
        </div>
        <div className={styles.front}>
          <span data-type="" data-word="Delhi">Delhi<small>2027</small></span>
        </div>
      </div>
    </div>
  );
}
