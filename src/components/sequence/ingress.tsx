"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "@/content/site";
import { SkullSigil } from "@/components/skull-sigil";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SIGNAL = "BSIDES.DELHI / 28.61 N 77.21 E / COMMUNITY SIGNAL";

export function Ingress({ opened }: { opened: boolean }) {
  const root = useRef<HTMLElement | null>(null);

  useGSAP(() => {
    if (!opened) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".signal-hero__reveal", { y: 18, duration: 1.1, stagger: 0.1, ease: "power3.out" });
      gsap.to(".signal-hero__sigil", {
        y: -38, ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1 },
      });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [opened], revertOnUpdate: true });

  return (
    <section ref={root} id="main-content" className="signal-hero" aria-labelledby="signal-title">
      <div className="signal-hero__texture" aria-hidden="true" />
      <div className="signal-hero__coordinates" aria-hidden="true"><span>TRANSMISSION / DEL</span><span>SECURITY BSIDES</span></div>
      <div className="signal-hero__core">
        <h1 id="signal-title" className="signal-hero__title signal-hero__reveal">{content.wordmark.first} <span>{content.wordmark.second}</span></h1>
        <p className="signal-hero__transmission signal-hero__reveal">{content.ingress.transmission}<span className="signal-cursor" aria-hidden="true" /></p>
        <p className="signal-hero__binary" aria-hidden="true">{SIGNAL}</p>
        <div className="signal-hero__sigil signal-hero__reveal"><SkullSigil /></div>
        <div className="signal-hero__message signal-hero__reveal">
          <h2>{content.ingress.headline}</h2>
          <p>{content.ingress.sub}</p>
        </div>
        <div className="signal-hero__actions signal-hero__reveal">
          <a href={content.ingress.cta.href} className="signal-button signal-button--filled" target="_blank" rel="noopener noreferrer">{content.ingress.cta.label}<span aria-hidden="true">↗</span></a>
          <a href={content.ingress.secondary.href} className="signal-text-link">{content.ingress.secondary.label}<span aria-hidden="true">↓</span></a>
        </div>
        <p className="signal-hero__scope">DATE + VENUE TBA / CTF PROGRAMME PROPOSED</p>
      </div>
      <dl className="signal-readout">
        <div><dt>Next gathering</dt><dd>{content.event.date}<span>Follow official updates</span></dd></div>
        <div><dt>Location / India</dt><dd>{content.event.location}<span>Exact venue TBA</span></dd></div>
        <div className="signal-readout__organiser"><dt>Community-run / non-profit</dt><dd>{content.ingress.organiser}</dd></div>
      </dl>
    </section>
  );
}
