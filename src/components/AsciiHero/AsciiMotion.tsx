"use client";

import { useEffect, useRef } from "react";
import { mountAsciiMotion } from "./asciiAnimation";

export function AsciiMotion() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const hero = marker.current?.closest<HTMLElement>(".ascii-hero");
    return hero ? mountAsciiMotion(hero) : undefined;
  }, []);
  return <span ref={marker} hidden />;
}
