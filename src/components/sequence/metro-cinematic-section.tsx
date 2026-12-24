"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowUp } from "lucide-react";
import { Component, type MouseEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { DelhiProgress } from "@/components/cinematic/delhi-scene";
import { siteReducesMotion, subscribeSiteMotion } from "@/lib/site-motion";
import { holdPageScroll } from "@/lib/scroll-lock";
import { supportsMetroWebGL } from "@/lib/metro-webgl";
import styles from "./metro-cinematic-section.module.css";

const DelhiScene = dynamic(() => import("@/components/cinematic/delhi-scene"), { ssr: false });
gsap.registerPlugin(ScrollTrigger, useGSAP);

const SCROLL_SCREENS = { compact: 5, wide: 9 };
const SCRUB_SECONDS = 0.18;
// Upper bound on the load hold, so a stalled download cannot trap the visitor.
const HOLD_LIMIT_MS = 30000;
const HELD_HASHES = new Set(["", "#hero", "#main-content", "#metro-cinematic"]);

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
  const [mode, setMode] = useState<"checking" | "loading" | "ready" | "static" | "failed">("checking");
  const [held, setHeld] = useState(false);
  const enabled = mode === "loading" || mode === "ready";
  const holding = held && mode === "loading";
  const leaveJourney = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(event.currentTarget.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    // The hold must be gone before the page can move to the target.
    flushSync(() => {
      setHeld(false);
      setMode(current => current === "checking" || current === "loading" ? "static" : current);
    });
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: "instant", block: "start" });
  };
  const ready = useCallback((invalidate: () => void) => {
    progress.current.invalidate = invalidate;
    setMode(current => current === "loading" ? "ready" : current);
  }, []);
  const fail = useCallback(() => {
    progress.current.invalidate = null;
    setMode(current => current === "loading" || current === "ready" ? "failed" : current);
  }, []);

  useEffect(() => {
    const apply = () => {
      if (siteReducesMotion() || !supportsMetroWebGL()) {
        progress.current.invalidate = null;
        setMode("static");
        return;
      }
      // Hold unless the visitor deep-linked elsewhere or is already past the journey.
      const rect = stage.current?.getBoundingClientRect();
      setHeld(HELD_HASHES.has(window.location.hash) && rect !== undefined && rect.bottom > 0);
      setMode(current => current === "ready" ? current : "loading");
    };
    apply();
    return subscribeSiteMotion(apply);
  }, []);

  // Keep the visitor on the hero until the journey can be scrolled. A layout
  // effect, so the lock is released before the scroll pin is measured.
  useLayoutEffect(() => {
    if (!holding) return;
    const release = holdPageScroll(0);
    const timer = window.setTimeout(() => setMode(current => current === "loading" ? "static" : current), HOLD_LIMIT_MS);
    return () => {
      window.clearTimeout(timer);
      release();
    };
  }, [holding]);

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
    <section ref={root} id="metro-cinematic" className={styles.root} data-mode={mode} aria-label="Metro journey">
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
        <a className={styles.skip} href="#site-footer" onClick={leaveJourney}>Skip journey</a>
        {mode === "loading" && !holding && (
          <p className={styles.loading} role="status">Preparing the 3D journey…</p>
        )}
        <a className={styles.journeyArrow} href="#hero" onClick={leaveJourney} aria-label="Return to the hero">
          <ArrowUp size={22} strokeWidth={1.7} aria-hidden="true" />
        </a>
      </div>
      {/* Outside the stage: it is below the fold while the hero is held. */}
      {holding && (
        <p className={styles.hold} role="status">Loading the 3D journey. Scrolling resumes when it’s ready.</p>
      )}
    </section>
  );
}
