"use client";

import { useEffect } from "react";
import { holdPageScroll } from "@/lib/scroll-lock";

const HOLD_MS = 2000;

// Keep the page still for two seconds after a load so the hero and the scene
// just below it can settle before the visitor starts scrolling. Applies only
// when the page opens at the top; deep links and restored positions are left
// alone.
export function InitialScrollLock() {
  useEffect(() => {
    if (window.location.hash || window.scrollY >= window.innerHeight * 0.75) return;
    const release = holdPageScroll();
    const timer = window.setTimeout(release, HOLD_MS);
    return () => {
      window.clearTimeout(timer);
      release();
    };
  }, []);
  return null;
}
