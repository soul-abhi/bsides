"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import METRO_CHAPTERS from "@/content/metro-chapters.json";
import type { DelhiProgress } from "@/components/cinematic/delhi-scene";
import styles from "./metro-cinematic-section.module.css";

const DelhiScene = dynamic(() => import("@/components/cinematic/delhi-scene"), { ssr: false });
gsap.registerPlugin(ScrollTrigger, useGSAP);

const LOAD_MARGIN = "0px 0px 240px";
const SCROLL_SCREENS = { compact: 5, wide: 9 };
const SCRUB_SECONDS = 0.18;

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function MetroCinematicSection() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef<DelhiProgress>({ current: 0, invalidate: null });
  const [mode, setMode] = useState<"idle" | "loading" | "ready" | "static" | "failed">("idle");
  const enabled = mode === "loading" || mode === "ready";
  const ready = useCallback((invalidate: () => void) => {
    progress.current.invalidate = invalidate;
    setMode(current => current === "loading" ? "ready" : current);
  }, []);
  const fail = useCallback(() => {
    progress.current.invalidate = null;
    setMode(current => current === "loading" || current === "ready" ? "failed" : current);
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      progress.current.invalidate = null;
      setMode(media.matches ? "static" : "idle");
    };
    if (media.matches) update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = stage.current;
    if (mode !== "idle" || !element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setMode(current => current === "idle" ? "loading" : current);
    }, { rootMargin: LOAD_MARGIN });
    observer.observe(element);
    return () => observer.disconnect();
  }, [mode]);

  useGSAP((_context, contextSafe) => {
    const section = root.current;
    const element = stage.current;
    if (mode !== "ready" || !section || !element || !contextSafe) return;
    const state = progress.current;
    const compact = matchMedia("(max-width: 640px)");
    const pin = contextSafe(() => {
      gsap.fromTo(state, { current: 0 }, {
        current: 1,
        ease: "none",
        onUpdate: () => state.invalidate?.(),
        scrollTrigger: {
          id: "metro-cinematic-section",
          trigger: section,
          pin: element,
          start: "top top",
          end: () => `+=${window.innerHeight * (compact.matches ? SCROLL_SCREENS.compact : SCROLL_SCREENS.wide)}`,
          scrub: SCRUB_SECONDS,
          refreshPriority: 1,
        },
      });
      ScrollTrigger.refresh();
      state.invalidate?.();
    });

    // Add the pin on entry so slow downloads don't shift content under visitors who already scrolled past.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      pin();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, { dependencies: [mode], scope: root, revertOnUpdate: true });

  return (
    <section ref={root} id="metro-cinematic" className={styles.root} data-mode={mode} aria-labelledby="metro-cinematic-title">
      <div ref={stage} className={styles.stage}>
        <div className={styles.fallback} aria-hidden="true">
          <Image src="/media/delhi-street-map.webp" alt="" fill sizes="100vw" className={styles.map} />
        </div>
        {enabled && (
          <div className={styles.canvas} aria-hidden="true">
            <SceneBoundary onFailure={fail}>
              <DelhiScene progress={progress} onReady={ready} onFailure={fail} maxDpr={1} />
            </SceneBoundary>
          </div>
        )}
        <header className={styles.header}>
          <span className={styles.brand}>BSides Delhi<span> / THE METRO JOURNEY</span></span>
          <a className={styles.skip} href="#metro-cinematic-notes" onClick={event => {
            const notes = document.getElementById("metro-cinematic-notes");
            if (!notes) return;
            event.preventDefault();
            if (mode === "idle" || mode === "loading") setMode("static");
            notes.focus({ preventScroll: true });
            notes.scrollIntoView({ behavior: "instant" });
          }}>Skip journey</a>
        </header>
        <div className={styles.coordinates} aria-hidden="true">
          <span>SUPREME COURT → INDRAPRASTHA</span>
          <span>DELHI, IN / EPSG:32643</span>
        </div>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>DELHI / A SCROLL-CONTROLLED FILM</p>
          <h2 id="metro-cinematic-title">{METRO_CHAPTERS[0].title}</h2>
          <p className={styles.detail} aria-live="polite">{mode === "ready" ? METRO_CHAPTERS[0].detail : mode === "loading" ? "Preparing the 3D journey…" : "BSides Delhi 2027 / date and venue TBA"}</p>
          <a className={styles.attribution} href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors / ODbL</a>
        </div>
      </div>
      <div className={styles.notes} id="metro-cinematic-notes" tabIndex={-1}>
        <p className={styles.eyebrow}>READING THE MODEL</p>
        <h2>Real geography.<br />Honest limitations.</h2>
        <div className={styles.notesGrid}>
          <p>This cinematic follows the real elevated Blue Line alignment from Supreme Court to Indraprastha. Delhi&apos;s boundary, roads, four Metro alignments, Yamuna segments and 785 corridor building footprints come from OpenStreetMap. Station positions are mapped; this is not a confirmed BSides route or venue. Event date and venue remain TBA. The announcement is part of a creative study, not a DMRC endorsement.</p>
          <p>Train, station architecture, interiors, platforms and entrances are procedural, reference-based approximations, not manufacturer CAD or surveyed reproductions. The viaduct uses a constant estimated 14 m rail height. Terrain is flat; building heights without reliable tags default to 10 m. Outer-Delhi road and building coverage is incomplete. Four routes are not the complete Metro network.</p>
          <p><a href="/media/delhi/corridor-sources.json">Corridor provenance and coverage</a><br /><a href="/media/delhi/corridor.json.gz">Download corridor geographic database / ODbL</a><br /><a href="/media/delhi/source-geometry.json.gz">Download overview geographic database / ODbL</a><br /><a href="/media/delhi/sources.json">Overview source provenance</a><br /><Link href="/cinematic" prefetch={false}>Open the full Metro journey</Link></p>
        </div>
      </div>
    </section>
  );
}
