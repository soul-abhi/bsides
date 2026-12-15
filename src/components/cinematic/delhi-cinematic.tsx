"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { Component, type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import METRO_CHAPTERS from "@/content/metro-chapters.json";
import type { sampleMetroCinematic } from "@/lib/metro-cinematic";
import type { DelhiProgress } from "./delhi-scene";
import { BrandEmblem } from "@/components/hero/BrandEmblem";
import { siteReducesMotion, subscribeSiteMotion } from "@/lib/site-motion";
import { supportsMetroWebGL } from "@/lib/metro-webgl";
import { MotionToggle } from "@/components/ui/motion-toggle";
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
    if (readout.current) {
      const altitude = eye[1] >= 1000 ? `${(eye[1] / 1000).toFixed(1)} km` : `${Math.round(eye[1])} m`;
      const label = `${Math.round(progress * 100).toString().padStart(3, "0")}% / ${altitude}`;
      if (readout.current.textContent !== label) readout.current.textContent = label;
    }
    if (chapter !== chapterRef.current) { chapterRef.current = chapter; setChapter(chapter); }
  }, []);

  useEffect(() => {
    const update = () => {
      if (siteReducesMotion() || !supportsMetroWebGL()) { setEnabled(false); setMode("static"); return; }
      setMode("loading");
      setEnabled(true);
    };
    update();
    return subscribeSiteMotion(update);
  }, []);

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
  const skipJourney = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    event.preventDefault();
    if (mode === "loading") staticView();
    footer.focus({ preventScroll: true });
    footer.scrollIntoView({ behavior: "instant", block: "start" });
  };
  const current = METRO_CHAPTERS[chapter];
  const detail = mode === "ready" ? current.detail : mode === "loading" ? "Loading the Metro journey…" : undefined;

  return (
    <main ref={root} className={styles.root} data-mode={mode} data-chapter={chapter}>
      <div ref={stage} className={styles.stage}>
        <div className={styles.fallback} aria-hidden={mode === "ready"}>
          <Image src="/media/delhi-street-map.webp" alt="Delhi road network rendered from OpenStreetMap geometry" fill sizes="100vw" priority className={styles.map} />
        </div>
        {enabled && <div className={styles.canvas} aria-hidden="true"><SceneBoundary onFailure={fail}><DelhiScene progress={progress} onReady={ready} onFailure={fail} onFrame={updateHud} /></SceneBoundary></div>}
        <header className={styles.header}>
          <Link href="/" className={styles.brand} aria-label="BSides Delhi home">
            <BrandEmblem height={38} />
          </Link>
          <div className={styles.headerActions}>
            <MotionToggle />
            <a href="#site-footer" className={styles.skip} onClick={skipJourney}>Skip journey</a>
          </div>
        </header>
        <div className={styles.copy}>
          <h1>{mode === "ready" ? current.title : "The Metro journey"}</h1>
          {detail && <p className={styles.detail} aria-live="polite">{detail}</p>}
          <noscript><p className={styles.detail}>JavaScript is disabled. The static Delhi map is available; the 3D journey requires JavaScript.</p></noscript>
        </div>
        {mode === "ready" && chapter > 0 && current.detail && (
          <p className={styles.sceneCaption} aria-live="polite">{current.detail}</p>
        )}
        {mode === "ready" && (
          <div className={styles.hud}>
            <div className={styles.hudTop}>
              <button onClick={staticView}>Static view</button>
              <output ref={readout} aria-label="Journey progress and camera altitude" aria-live="off" />
            </div>
            <nav className={styles.chapters} aria-label="Journey chapters">
              {METRO_CHAPTERS.map((item, index) => (
                <button key={item.label} aria-current={chapter === index ? "step" : undefined}
                  onClick={() => jump(item.at)}>
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        )}
      </div>
    </main>
  );
}
