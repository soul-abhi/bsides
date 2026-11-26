"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function SectionReveal({ children, className = "", id, labelledBy }: { children: ReactNode; className?: string; id?: string; labelledBy?: string }) {
  const root = useRef<HTMLElement | null>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const elements = root.current?.querySelectorAll("[data-reveal]");
      if (!elements) return;
      for (const element of elements) {
        gsap.from(element, {
          y: 22,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 94%", once: true },
        });
      }
    });
    return () => mm.revert();
  }, { scope: root });

  return <section ref={root} id={id} aria-labelledby={labelledBy} className={className}>{children}</section>;
}
