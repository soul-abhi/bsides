"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { mountAsciiMotion } from "./asciiAnimation";

export function AsciiMotion() {
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const hero = marker.current?.closest<HTMLElement>(".ascii-hero");
    const poster = hero?.querySelector<HTMLElement>(".ascii-hero__poster");
    if (!hero || !poster) return;

    const fontSize = 32;
    const styles = getComputedStyle(poster);
    const width = parseFloat(styles.getPropertyValue("--hd-width-in-em")) * fontSize;
    const height = parseFloat(styles.getPropertyValue("--hd-height-in-em")) * fontSize;
    poster.style.setProperty("--hd-grid-font-size", `${fontSize}px`);
    const fit = () => {
      const zoom = parseFloat(styles.getPropertyValue("--hd-zoom"));
      const scale = Math.min(hero.clientWidth / width, hero.clientHeight * zoom / height);
      poster.style.setProperty("--hd-scale", String(scale));
      poster.dataset.asciiFitted = "";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(hero);
    return () => {
      observer.disconnect();
      delete poster.dataset.asciiFitted;
      poster.style.removeProperty("--hd-grid-font-size");
      poster.style.removeProperty("--hd-scale");
    };
  }, []);

  useEffect(() => {
    const hero = marker.current?.closest<HTMLElement>(".ascii-hero");
    return hero ? mountAsciiMotion(hero) : undefined;
  }, []);
  return <span ref={marker} hidden />;
}
