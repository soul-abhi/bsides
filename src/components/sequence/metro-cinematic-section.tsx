"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import METRO_CHAPTERS from "@/content/metro-chapters.json";
import type { DelhiProgress } from "@/components/cinematic/delhi-scene";
import { holdPageScroll } from "@/lib/scroll-lock";
import styles from "./metro-cinematic-section.module.css";

const DelhiScene = dynamic(() => import("@/components/cinematic/delhi-scene"), { ssr: false });
gsap.registerPlugin(ScrollTrigger, useGSAP);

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
  const releaseHold = useRef<(() => void) | null>(null);
  // Set only when the gate releases on purpose (timeout or skip link), so a
  // cancelled or superseded lock does not immediately re-engage.
  const gaveUp = useRef(false);
  const [mode, setMode] = useState<"idle" | "loading" | "ready" | "static" | "failed">("idle");
  const [held, setHeld] = useState(false);
  const enabled = mode === "loading" || mode === "ready";
  const holding = held && mode === "loading";
  const release = useCallback(() => {
    releaseHold.current?.();
    releaseHold.current = null;
    setHeld(false);
  }, []);
  const giveUp = useCallback(() => {
    gaveUp.current = true;
    release();
  }, [release]);
  const leaveJourney = (direction: "up" | "down") => {
    const target = direction === "up"
      ? document.querySelector<HTMLElement>(".landing-top")
      : document.getElementById("metro-cinematic-notes");
    if (!target) return;
    // Release the loading gate before jumping outside the pinned sequence.
    // An instant jump avoids scrubbing through the whole film on the way out.
    giveUp();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: "instant", block: "start" });
  };
  // Latch synchronously from the scroll handler so momentum, keyboard jumps and
  // in-page anchors cannot carry the visitor past the stage before the lock
  // effect would have run. Re-entrant calls are cheap no-ops while locked.
  const engageHold = useCallback((targetY: number) => {
    if (gaveUp.current || releaseHold.current) return;
    releaseHold.current = holdPageScroll(targetY);
    setHeld(true);
    setMode(current => current === "idle" ? "loading" : current);
  }, []);
  const ready = useCallback((invalidate: () => void) => {
    progress.current.invalidate = invalidate;
    release();
    setMode(current => current === "loading" ? "ready" : current);
  }, [release]);
  const fail = useCallback(() => {
    progress.current.invalidate = null;
    release();
    setMode(current => current === "loading" || current === "ready" ? "failed" : current);
  }, [release]);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      progress.current.invalidate = null;
      setMode(media.matches ? "static" : "idle");
    };
    const onChange = () => {
      // A lock held mid-load is released if the visitor switches to reduced motion.
      if (media.matches) release();
      apply();
    };
    if (media.matches) apply();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [release]);

  // Warm the journey as soon as the hero has settled so it is usually ready
  // before the visitor arrives. Scrolling early short-circuits the wait.
  useEffect(() => {
    if (mode !== "idle" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = () => setMode(current => current === "idle" ? "loading" : current);
    const onScroll = () => { if (window.scrollY > 24) start(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    let cancel = () => {};
    // Respect data-saver: only warm in the background when the visitor hasn't
    // asked the browser to conserve bandwidth.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (!saveData) {
      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(start, { timeout: 2400 });
        cancel = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(start, 1800);
        cancel = () => window.clearTimeout(id);
      }
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancel();
    };
  }, [mode]);

  // Gate the journey. While it is still loading, the visitor is stopped on the
  // section's first frame rather than being allowed to scroll through an empty
  // stage. The handler latches the moment the stage's start reaches the
  // viewport top, from either idle or loading. Scrolling back up, or scrolling
  // down from below the section, is never intercepted.
  useEffect(() => {
    if (mode !== "idle" && mode !== "loading") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = stage.current;
    if (!element) return;

    let lastY = window.scrollY;
    const check = () => {
      const y = window.scrollY;
      const movingDown = y >= lastY;
      lastY = y;
      if (!movingDown) return;
      const rect = element.getBoundingClientRect();
      // The stage must have reached the top of the viewport while some of it is
      // still on screen. That excludes positions below the notes, so a later
      // section never yanks a visitor back.
      if (rect.top > 0 || rect.bottom <= 0) return;
      engageHold(y + rect.top);
    };

    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [mode, engageHold]);

  // Never trap a visitor behind a stalled download.
  useEffect(() => {
    if (!held) return;
    const timer = window.setTimeout(giveUp, 12000);
    return () => window.clearTimeout(timer);
  }, [held, giveUp]);

  // Release the lock on unmount.
  useEffect(() => () => {
    releaseHold.current?.();
    releaseHold.current = null;
  }, []);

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

    // Arm the pin as soon as the film is ready unless the visitor has already
    // scrolled past the section. Waiting for IntersectionObserver left a window
    // where a fast scroll could clear the stage before the pin existed.
    const rect = element.getBoundingClientRect();
    if (rect.bottom > 0) {
      pin();
      return;
    }
    // The visitor is already below the section: arm the pin if they scroll back.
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
            giveUp();
            if (mode === "idle" || mode === "loading") setMode("static");
            notes.focus({ preventScroll: true });
            notes.scrollIntoView({ behavior: "instant" });
          }}>Skip journey</a>
        </header>
        {mode === "loading" && (
          <div className={styles.loadingBar} role="status" aria-label="Loading the 3D journey">
            <span />
          </div>
        )}
        <div className={styles.coordinates} aria-hidden="true">
          <span>SUPREME COURT → INDRAPRASTHA</span>
          <span>DELHI, IN / EPSG:32643</span>
        </div>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>DELHI / A SCROLL-CONTROLLED FILM</p>
          <h2 id="metro-cinematic-title">{METRO_CHAPTERS[0].title}</h2>
          <p className={styles.detail} aria-live="polite">{mode === "ready" ? METRO_CHAPTERS[0].detail : mode === "loading" ? holding ? "Loading the 3D journey. Scrolling unlocks as soon as it is ready." : "Preparing the 3D journey…" : "BSides Delhi 2027 / date and venue TBA"}</p>
          <a className={styles.attribution} href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors / ODbL</a>
        </div>
        <div className={styles.journeyNavigation} role="group" aria-label="Skip Metro journey">
          <button type="button" className={styles.journeyArrow}
            onClick={() => leaveJourney("up")} aria-label="Return to the hero" title="Return to the hero">
            <ArrowUp size={22} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <button type="button" className={styles.journeyArrow}
            onClick={() => leaveJourney("down")} aria-label="Skip Metro journey to Reading the model" title="Skip to Reading the model">
            <ArrowDown size={22} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className={styles.notes} id="metro-cinematic-notes" tabIndex={-1}>
        <p className={styles.eyebrow}>READING THE MODEL</p>
        <h2>Real geography.<br /><em>Honest limitations.</em></h2>
        <div className={styles.notesGrid}>
          <p>This cinematic follows the real elevated Blue Line alignment from Supreme Court to Indraprastha. Delhi&apos;s boundary, roads, four Metro alignments, Yamuna segments and 785 corridor building footprints come from OpenStreetMap. Station positions are mapped; this is not a confirmed BSides route or venue. Event date and venue remain TBA. The announcement is part of a creative study, not a DMRC endorsement.</p>
          <p>Train, station architecture, interiors, platforms and entrances are procedural, reference-based approximations, not manufacturer CAD or surveyed reproductions. The viaduct uses a constant estimated 14 m rail height. Terrain is flat; building heights without reliable tags default to 10 m. Outer-Delhi road and building coverage is incomplete. Four routes are not the complete Metro network.</p>
          <div className={styles.notesSources}>
            <p className={styles.notesSourcesLabel}>Sources / ODbL</p>
            <ul>
              <li><a href="/media/delhi/corridor-sources.json">Corridor provenance and coverage</a></li>
              <li><a href="/media/delhi/corridor.json.gz">Download corridor geographic database / ODbL</a></li>
              <li><a href="/media/delhi/source-geometry.json.gz">Download overview geographic database / ODbL</a></li>
              <li><a href="/media/delhi/sources.json">Overview source provenance</a></li>
              <li><Link href="/cinematic" prefetch={false}>Open the full Metro journey</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
