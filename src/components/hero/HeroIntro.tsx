"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getImageProps } from "next/image";
import { content } from "@/content/site";
import { siteReducesMotion, subscribeSiteMotion } from "@/lib/site-motion";
import { startParticles } from "./intro-particles";
import styles from "./HeroIntro.module.css";

const reducedBeforeHydration = () => true;

export function HeroIntro() {
  const overlay = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const reduced = useSyncExternalStore(subscribeSiteMotion, siteReducesMotion, reducedBeforeHydration);

  useLayoutEffect(() => {
    const root = overlay.current;
    const surface = canvas.current;
    const heading = title.current;
    if (!root || !surface || !heading || done) return;
    if (location.hash || window.scrollY > 0) {
      root.hidden = true;
      return;
    }
    if (reduced || siteReducesMotion()) return;

    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    const finish = () => setDone(true);
    for (const event of ["wheel", "pagehide"]) {
      window.addEventListener(event, finish, options);
    }
    window.addEventListener("scroll", () => { if (window.scrollY > 0) finish(); }, options);
    window.addEventListener("keydown", event => {
      if (event.key === "Escape" || event.key === "Tab") finish();
    }, options);
    const deadline = window.setTimeout(finish, 4300);
    const image = new Image();
    const { props } = getImageProps({
      src: "/media/delhi-heritage-skyline.png", width: 1200, height: 400, alt: "",
    });
    image.srcset = props.srcSet ?? "";
    image.src = props.src;
    root.hidden = false;
    root.dataset.playing = "";
    const stop = startParticles(surface, image, heading);

    return () => {
      delete root.dataset.playing;
      events.abort();
      clearTimeout(deadline);
      stop?.();
    };
  }, [done, reduced]);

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
      <div ref={title} className={styles.title} aria-hidden="true">
        <p>BSIDES DELHI</p>
        <span>{content.event.edition}</span>
      </div>
      <button className={styles.skip} type="button" onClick={() => setDone(true)}>Skip intro</button>
    </div>
  );
}
