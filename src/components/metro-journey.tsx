"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "@/content/site";
import { JOURNEY_STAGES, sampleMetroJourney } from "@/lib/metro-journey";
import { observeMotionVisibility } from "@/lib/motion-visibility";
import type { MetroScene } from "@/lib/metro-scene";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type JourneyMode = "static" | "loading" | "ready" | "failed";

export function MetroJourney({ children, mapImage }: { children: ReactNode; mapImage: string }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const scene = useRef<MetroScene | null>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const progress = useRef({ value: 0 });
  const [mode, setMode] = useState<JourneyMode>("static");
  const [disabled, setDisabled] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const enhanced = mode === "ready" && !disabled;

  useEffect(() => {
    const element = root.current;
    const surface = canvas.current;
    if (!element || !surface || disabled) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let near = false;
    let loading = false;
    let generation = 0;

    const load = async () => {
      if (cancelled || motion.matches || loading || scene.current || !near) return;
      loading = true;
      const request = ++generation;
      setMode("loading");
      try {
        const { createMetroScene } = await import("@/lib/metro-scene");
        if (cancelled || request !== generation) return;
        const nextScene = await createMetroScene(surface, mapImage);
        if (cancelled || request !== generation || motion.matches) {
          nextScene.dispose();
          return;
        }
        scene.current = nextScene;
        progress.current.value = 0;
        setActiveStage(0);
        setMode("ready");
      } catch {
        if (!cancelled && request === generation) setMode("failed");
      } finally {
        if (request === generation) loading = false;
      }
    };

    const onPreference = () => {
      if (motion.matches) {
        generation++;
        loading = false;
        scene.current?.dispose();
        scene.current = null;
        setMode("static");
      } else {
        void load();
      }
    };
    const onContextLoss = (event: Event) => {
      event.preventDefault();
      generation++;
      loading = false;
      scene.current?.dispose();
      scene.current = null;
      setMode("failed");
    };
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) void load();
    }, { rootMargin: "600px" });
    observer.observe(element);
    motion.addEventListener("change", onPreference);
    surface.addEventListener("webglcontextlost", onContextLoss);

    return () => {
      cancelled = true;
      generation++;
      observer.disconnect();
      motion.removeEventListener("change", onPreference);
      surface.removeEventListener("webglcontextlost", onContextLoss);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [disabled, mapImage]);

  useGSAP(() => {
    const element = root.current;
    const viewport = stage.current;
    const notice = board.current;
    if (!enhanced || !element || !viewport || !notice || !scene.current) return;
    let visible = false;
    let frame = 0;
    let lastStage = -1;
    let stopped = false;

    const draw = () => {
      frame = 0;
      if (stopped || !visible || !scene.current) return;
      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      if (!width || !height) return;
      const value = progress.current.value;
      const sample = sampleMetroJourney(value);
      const result = scene.current.render(value, width, height);
      element.style.setProperty("--journey-progress", String(value));
      element.dataset.progress = value.toFixed(4);
      notice.style.left = `${result.board.x}px`;
      notice.style.top = `${result.board.y}px`;
      notice.style.width = `${result.board.width}px`;
      notice.style.height = `${result.board.height}px`;
      notice.style.opacity = result.board.visible ? String(sample.boardOpacity) : "0";
      if (lastStage !== sample.stage) {
        lastStage = sample.stage;
        setActiveStage(sample.stage);
      }
    };
    const requestDraw = () => {
      if (visible && !frame && !stopped) frame = requestAnimationFrame(draw);
    };

    const visibilityCleanup = observeMotionVisibility(viewport, next => {
      visible = next;
      if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (visible) {
        requestDraw();
      }
    });
    const resize = new ResizeObserver(() => requestDraw());
    resize.observe(viewport);

    const tween = gsap.to(progress.current, {
      value: 1,
      duration: 1,
      ease: "none",
      onUpdate: requestDraw,
      scrollTrigger: {
        id: "delhi-metro-journey",
        trigger: element,
        start: () => `top ${parseFloat(getComputedStyle(viewport).top) || 24}px`,
        end: () => `+=${Math.max(1, element.offsetHeight - viewport.offsetHeight)}`,
        scrub: 0.35,
        invalidateOnRefresh: true,
        onRefresh: requestDraw,
      },
    });
    trigger.current = tween.scrollTrigger ?? null;
    ScrollTrigger.refresh();
    requestDraw();

    return () => {
      stopped = true;
      visibilityCleanup();
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
      trigger.current = null;
      element.style.removeProperty("--journey-progress");
      delete element.dataset.progress;
    };
  }, { scope: root, dependencies: [enhanced], revertOnUpdate: true });

  const goToStage = (value: number) => {
    const current = trigger.current;
    if (!current) return;
    // Scroll positions round to pixels; land just inside the stop rather than before its boundary.
    const position = current.start + (current.end - current.start) * value;
    const top = value > 0 ? Math.min(current.end, Math.ceil(position) + 1) : current.start;
    window.scrollTo({ top, behavior: "instant" });
  };

  const skipJourney = () => {
    const announcement = document.getElementById("delhi-announcement");
    announcement?.focus({ preventScroll: true });
    announcement?.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const showStaticMap = () => {
    setDisabled(true);
    setMode("static");
    requestAnimationFrame(() => {
      root.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };

  return (
    <div ref={root} className="metro-journey" tabIndex={-1} data-enhanced={enhanced} data-mode={mode}>
      <div className="metro-journey__fallback">{children}</div>
      {!enhanced && <p className="metro-journey__fallback-note" role="status">{disabled ? "Static view selected." : mode === "loading" ? "Preparing the metro journey. The event details remain available below." : mode === "failed" ? "The 3D journey is unavailable on this device. The static map and event details are shown instead." : "Delhi → metro entrance → train → platform. Scroll journey available with motion enabled."}{disabled && <button type="button" className="metro-journey__replay" onClick={() => { setMode("static"); setDisabled(false); }}>Replay 3D journey</button>}</p>}
      <div ref={stage} className="metro-journey__stage" aria-label="Scroll-controlled Delhi metro illustration">
        <canvas ref={canvas} className="metro-journey__canvas" aria-hidden="true" />
        <div className="metro-journey__toolbar">
          <span>BSIDES DELHI / THE JOURNEY</span>
          <div>
            <button type="button" onClick={showStaticMap}>View static map</button>
            <a href="#delhi-announcement" onClick={event => { event.preventDefault(); skipJourney(); }}>Skip journey <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div ref={board} className="metro-journey__board" aria-hidden="true">
          <span>THE NEXT GATHERING</span>
          <strong>{content.event.name}</strong>
          <em><time dateTime={content.event.dateISO}>{content.event.date}</time></em>
          <span>Venue: {content.event.venue}</span>
        </div>
        <div className="metro-journey__caption">
          <div className="metro-journey__story">
            <span className="signal-eyebrow">{String(activeStage + 1).padStart(2, "0")} / {JOURNEY_STAGES[activeStage].label}</span>
            <h3>{JOURNEY_STAGES[activeStage].title}</h3>
            <p>{JOURNEY_STAGES[activeStage].description}</p>
          </div>
          <nav className="metro-journey__route" aria-label="Metro journey scenes">
            <ol>{JOURNEY_STAGES.map((item, index) => <li key={item.id}><button type="button" aria-current={index === activeStage ? "step" : undefined} onClick={() => goToStage(item.progress)}><span className="metro-journey__stop" aria-hidden="true" /><span>{item.label}</span></button></li>)}</ol>
          </nav>
        </div>
      </div>
    </div>
  );
}
