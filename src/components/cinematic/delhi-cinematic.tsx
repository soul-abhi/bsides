"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import METRO_CHAPTERS from "@/content/metro-chapters.json";
import type { sampleMetroCinematic } from "@/lib/metro-cinematic";
import type { DelhiProgress } from "./delhi-scene";
import styles from "./delhi-cinematic.module.css";

const DelhiScene = dynamic(() => import("./delhi-scene"), { ssr: false });
gsap.registerPlugin(ScrollTrigger, useGSAP);

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function DelhiCinematic() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const progress = useRef<DelhiProgress>({ current: 0, invalidate: null });
  const trigger = useRef<ScrollTrigger | null>(null);
  const [mode, setMode] = useState<"loading" | "ready" | "static" | "failed">("loading");
  const [enabled, setEnabled] = useState(false);
  const [chapter, setChapter] = useState(0);
  const chapterRef = useRef(0);
  const ready = useCallback((invalidate: () => void) => { progress.current.invalidate = invalidate; setMode("ready"); }, []);
  const fail = useCallback(() => { progress.current.invalidate = null; setMode("failed"); setEnabled(false); }, []);
  const updateHud = useCallback(({ progress, eye, chapter }: ReturnType<typeof sampleMetroCinematic>) => {
    if (fill.current) fill.current.style.transform = `scaleX(${progress})`;
    if (readout.current) {
      const altitude = eye[1] >= 1000 ? `${(eye[1] / 1000).toFixed(1)} km` : `${Math.round(eye[1])} m`;
      const label = `${Math.round(progress * 100).toString().padStart(3, "0")}% / ${altitude}`;
      if (readout.current.textContent !== label) readout.current.textContent = label;
    }
    if (chapter !== chapterRef.current) { chapterRef.current = chapter; setChapter(chapter); }
  }, []);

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
    const update = () => state.invalidate?.();
    const context = gsap.context(() => {
      const tween = gsap.fromTo(state, { current: 0 }, { current: 1, ease: "none", onUpdate: update,
        scrollTrigger: { id: "delhi-cinematic", trigger: root.current, pin: stage.current,
          start: "top top", end: () => `+=${window.innerHeight * 9}`, scrub: 0.35, invalidateOnRefresh: true } });
      trigger.current = tween.scrollTrigger ?? null;
      update();
    }, root);
    ScrollTrigger.refresh();
    return () => { context.revert(); trigger.current = null; };
  }, { dependencies: [enabled, mode], scope: root, revertOnUpdate: true });

  const jump = (at: number) => {
    const controller = trigger.current;
    if (!controller) return;
    window.scrollTo({ top: Math.round(controller.start + at * (controller.end - controller.start)), behavior: "instant" });
  };
  const staticView = () => { progress.current.invalidate = null; setEnabled(false); setMode("static"); };
  const current = METRO_CHAPTERS[chapter];

  return (
    <main ref={root} className={styles.root} data-mode={mode} data-chapter={chapter}>
      <div ref={stage} className={styles.stage}>
        <div className={styles.fallback} aria-hidden={mode === "ready"}>
          <Image src="/media/delhi-street-map.webp" alt="Delhi road network rendered from OpenStreetMap geometry" fill sizes="100vw" priority className={styles.map} />
        </div>
        {enabled && <div className={styles.canvas} aria-hidden="true"><SceneBoundary onFailure={fail}><DelhiScene progress={progress} onReady={ready} onFailure={fail} onFrame={updateHud} /></SceneBoundary></div>}
        <header className={styles.header}>
          <Link href="/" className={styles.brand}>BSides Delhi<span> / THE METRO JOURNEY</span></Link>
          <a href="#cinematic-notes" className={styles.skip} onClick={event => {
            event.preventDefault();
            const notes = document.getElementById("cinematic-notes");
            notes?.focus({ preventScroll: true });
            notes?.scrollIntoView({ behavior: "instant" });
          }}>Skip journey</a>
        </header>
        <div className={styles.coordinates} aria-hidden="true"><span>SUPREME COURT → INDRAPRASTHA</span><span>DELHI, IN / EPSG:32643</span></div>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>DELHI / A SCROLL-CONTROLLED FILM</p>
          <h1>{mode === "ready" ? current.title : mode === "loading" ? "Delhi, connected." : "Coming soon."}</h1>
          <p className={styles.detail} aria-live="polite">{mode === "ready" ? current.detail : mode === "loading" ? "Preparing the geographic model…" : "BSides Delhi 2027 / date and venue TBA / static map"}</p>
          <noscript><p className={styles.detail}>JavaScript is disabled. The static Delhi map is available; the 3D journey requires JavaScript.</p></noscript>
        </div>
        <p className={styles.sceneCaption} aria-live="polite">{mode === "ready" ? `${String(chapter + 1).padStart(2, "0")} / ${current.detail}` : "Reference-based architecture / real OSM geography"}</p>
        <footer className={styles.hud}>
          <div className={styles.hudTop}>
            <span>{mode === "ready" ? "SCROLL TO TRAVEL / REVERSE TO RETURN" : mode === "failed" ? "3D UNAVAILABLE / STATIC MAP" : mode === "loading" ? "BUILDING THE METRO WORLD" : "MOTION DISABLED / STATIC MAP"}</span>
            {mode === "ready" && <button onClick={staticView}>Static view</button>}
            <output ref={readout} aria-label="Journey progress and camera altitude" aria-live="off">000% / 71.0 km</output>
          </div>
          <div className={styles.track} aria-hidden="true"><span ref={fill} /></div>
           {mode === "ready" && <nav className={styles.chapters} aria-label="Journey chapters">{METRO_CHAPTERS.map((item, index) => <button key={item.label} aria-current={chapter === index ? "step" : undefined} onClick={() => jump(item.at)}><span>{`0${index + 1}`}</span>{item.label}</button>)}</nav>}
          <a className={styles.attribution} href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors / ODbL</a>
        </footer>
      </div>
      <section className={styles.notes} id="cinematic-notes" tabIndex={-1}>
        <p className={styles.eyebrow}>READING THE MODEL</p>
        <h2>Real geography.<br />Honest limitations.</h2>
        <div className={styles.notesGrid}>
          <p>This cinematic follows the real elevated Blue Line alignment from Supreme Court to Indraprastha. Delhi’s boundary, roads, four Metro alignments, Yamuna segments and 785 corridor building footprints come from OpenStreetMap. Station positions are mapped; this is not a confirmed BSides route or venue. Event date and venue remain TBA. The announcement is part of a creative study, not a DMRC endorsement.</p>
          <p>Train, station architecture, interiors, platforms and entrances are procedural, reference-based approximations, not manufacturer CAD or surveyed reproductions. The viaduct uses a constant estimated 14 m rail height. Terrain is flat; building heights without reliable tags default to 10 m. Outer-Delhi road and building coverage is incomplete. Four routes are not the complete Metro network.</p>
          <p><a href="/media/delhi/corridor-sources.json">Corridor provenance and coverage</a><br /><a href="/media/delhi/corridor.json.gz">Download corridor geographic database / ODbL</a><br /><a href="/media/delhi/source-geometry.json.gz">Download overview geographic database / ODbL</a><br /><a href="/media/delhi/sources.json">Overview source provenance</a><br /><Link href="/">Return to BSides Delhi</Link></p>
        </div>
      </section>
    </main>
  );
}
