"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { METRO_CHAPTERS } from "@/lib/metro-cinematic";
import type { DelhiProgress } from "@/components/cinematic/delhi-scene";
import styles from "./metro-cinematic-section.module.css";

const DelhiScene = dynamic(() => import("@/components/cinematic/delhi-scene"), { ssr: false });
gsap.registerPlugin(ScrollTrigger, useGSAP);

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
  const trigger = useRef<ScrollTrigger | null>(null);
  const [mode, setMode] = useState<"loading" | "ready" | "static" | "failed">("loading");
  const [enabled, setEnabled] = useState(false);
  const ready = useCallback((invalidate: () => void) => { progress.current.invalidate = invalidate; setMode("ready"); }, []);
  const fail = useCallback(() => { progress.current.invalidate = null; setMode("failed"); setEnabled(false); }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (media.matches) { setEnabled(false); setMode("static"); return; }
      const probe = document.createElement("canvas");
      const context = probe.getContext("webgl2");
      if (!context) { fail(); return; }
      context.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("loading");
      setEnabled(true);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [fail]);

  useGSAP(() => {
    if (!enabled || mode !== "ready" || !root.current || !stage.current) return;
    const state = progress.current;
    const update = () => {
      state.invalidate?.();
      if (root.current) root.current.dataset.progress = state.current.toFixed(5);
    };
    const context = gsap.context(() => {
      const tween = gsap.fromTo(state, { current: 0 }, { current: 1, ease: "none", onUpdate: update,
        scrollTrigger: { id: "metro-cinematic-section", trigger: root.current, pin: stage.current,
          start: "top top", end: () => `+=${window.innerHeight * 9}`, scrub: 0.35, invalidateOnRefresh: true } });
      trigger.current = tween.scrollTrigger ?? null;
      update();
    }, root);
    ScrollTrigger.refresh();
    return () => { context.revert(); trigger.current = null; };
  }, { dependencies: [enabled, mode], scope: root, revertOnUpdate: true });

  return (
    <section ref={root} id="metro-cinematic" className={styles.root} data-mode={mode} aria-labelledby="metro-cinematic-title">
      <div ref={stage} className={styles.stage}>
        <div className={styles.fallback} aria-hidden={mode === "ready"}>
          <div className={styles.map} aria-hidden="true" />
        </div>
        {enabled && (
          <div className={styles.canvas} aria-hidden="true">
            <SceneBoundary onFailure={fail}>
              <DelhiScene progress={progress} onReady={ready} onFailure={fail} />
            </SceneBoundary>
          </div>
        )}
        <header className={styles.header}>
          <span className={styles.brand}>BSides Delhi<span> / THE METRO JOURNEY</span></span>
          <button className={styles.skip} onClick={() => {
            const announcement = document.getElementById("delhi-announcement");
            announcement?.focus({ preventScroll: true });
            announcement?.scrollIntoView({ behavior: "instant" });
          }}>Skip journey</button>
        </header>
        <div className={styles.coordinates} aria-hidden="true">
          <span>SUPREME COURT → INDRAPRASTHA</span>
          <span>DELHI, IN / EPSG:32643</span>
        </div>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>DELHI / A SCROLL-CONTROLLED FILM</p>
          <h1 id="metro-cinematic-title">{mode === "ready" ? METRO_CHAPTERS[0].title : mode === "loading" ? "Delhi, connected." : "Coming soon."}</h1>
          <p className={styles.detail} aria-live="polite">{mode === "ready" ? METRO_CHAPTERS[0].detail : mode === "loading" ? "Preparing the geographic model…" : "BSides Delhi 2027 / date and venue TBA / static map"}</p>
          <noscript><p className={styles.detail}>JavaScript is disabled. The static Delhi map is available; the 3D journey requires JavaScript.</p></noscript>
        </div>
      </div>
      <div className={styles.notes} id="cinematic-notes" tabIndex={-1}>
        <p className={styles.eyebrow}>READING THE MODEL</p>
        <h2>Real geography.<br />Honest limitations.</h2>
        <div className={styles.notesGrid}>
          <p>This cinematic follows the real elevated Blue Line alignment from Supreme Court to Indraprastha. Delhi&apos;s boundary, roads, four Metro alignments, Yamuna segments and 785 corridor building footprints come from OpenStreetMap. Station positions are mapped; this is not a confirmed BSides route or venue. Event date and venue remain TBA. The announcement is part of a creative study, not a DMRC endorsement.</p>
          <p>Train, station architecture, interiors, platforms and entrances are procedural, reference-based approximations, not manufacturer CAD or surveyed reproductions. The viaduct uses a constant estimated 14 m rail height. Terrain is flat; building heights without reliable tags default to 10 m. Outer-Delhi road and building coverage is incomplete. Four routes are not the complete Metro network.</p>
          <p><a href="/media/delhi/corridor-sources.json">Corridor provenance and coverage</a><br /><a href="/media/delhi/corridor.json.gz">Download corridor geographic database / ODbL</a><br /><a href="/media/delhi/source-geometry.json.gz">Download overview geographic database / ODbL</a><br /><a href="/media/delhi/sources.json">Overview source provenance</a><br /><Link href="/">Return to BSides Delhi</Link></p>
        </div>
      </div>
    </section>
  );
}