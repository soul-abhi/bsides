"use client";

import { useEffect, useRef, useState } from "react";
import { createAnimatable } from "animejs/animatable";
import { createScope } from "animejs/scope";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { missionStages } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";
import { MISSION_POINTS as POINTS, MISSION_PATH, MISSION_DISTANCES, pointOnMissionRoute } from "@/lib/mission-motion";
import { observeMotionVisibility } from "@/lib/motion-visibility";

export function MissionRoute() {
  const [active, setActive] = useState(0);
  const detail = useRef<HTMLDivElement | null>(null);
  const workspace = useRef<HTMLDivElement | null>(null);
  const map = useRef<HTMLDivElement | null>(null);
  const packet = useRef<SVGCircleElement | null>(null);
  const selected = useRef(0);
  const travel = useRef<((index: number) => void) | null>(null);
  const stage = missionStages[active];

  useEffect(() => {
    const element = map.current;
    const dot = packet.current;
    if (!element || !dot) return;
    const scope = createScope({ root: element, mediaQueries: { reduced: "(prefers-reduced-motion: reduce)" } }).add(self => {
      const cursor = { distance: MISSION_DISTANCES[selected.current] };
      const paint = () => {
        const point = pointOnMissionRoute(cursor.distance);
        dot.setAttribute("cx", String(point.x));
        dot.setAttribute("cy", String(point.y));
      };
      element.dataset.travelling = "false";
      paint();
      if (self?.matches.reduced) {
        travel.current = index => { cursor.distance = MISSION_DISTANCES[index]; paint(); };
        return () => { travel.current = null; };
      }
      let visible = false;
      const motion = createAnimatable(cursor, { distance: 600, ease: "linear" });
      const journey = motion.animations.distance;
      journey.onRender = paint;
      const complete = journey.onComplete;
      journey.onComplete = animation => {
        complete(animation);
        element.dataset.travelling = "false";
        paint();
      };
      travel.current = index => {
        const destination = MISSION_DISTANCES[index];
        if (!visible) {
          motion.distance(destination, 0);
          journey.complete();
          return;
        }
        const duration = Math.min(1800, Math.max(380, Math.abs(destination - cursor.distance) * 1.7));
        element.dataset.travelling = "true";
        motion.distance(destination, duration);
      };
      const stopObserving = observeMotionVisibility(element, inView => {
        visible = inView;
        if (visible && !journey.completed && element.dataset.travelling === "true") journey.resume();
        else if (!visible) journey.pause();
      });

      

      return () => {
        stopObserving();
        element.dataset.travelling = "false";
        travel.current = null;
      };
    });
    return () => scope.revert();
  }, []);

  useEffect(() => {
    selected.current = active;
    travel.current?.(active);
  }, [active]);

  useGSAP(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.from(detail.current, { y: 10, duration: 0.45, ease: "power3.out" });
    }
  }, { scope: detail, dependencies: [active], revertOnUpdate: true });

  const select = (index: number, showDetail = false) => {
    setActive(index);
    if (showDetail && window.matchMedia("(max-width: 640px)").matches) {
      requestAnimationFrame(() => workspace.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      }));
    }
  };

  return (
    <SectionReveal id="mission" className="signal-section signal-mission" labelledBy="mission-title">
      <div className="signal-section__label">
        <span>03 / NETWORK ROUTE</span>
        <span>EXTERNAL → OT</span>
      </div>
      <div className="signal-section__intro" data-reveal>
        <h2 id="mission-title" className="signal-heading">The route <em>to the control room.</em></h2>
        <p>From the external perimeter to the final control room.<br />Select a stage to read its objective.</p>
      </div>
      <div className="signal-mission__grid" data-reveal>
        <ol className="signal-stage-list" aria-label="Mission stages">
          {missionStages.map((item, i) => (
            <li key={item.name}>
              <button
                type="button"
                className={`signal-stage${active === i ? " is-active" : ""}`}
                aria-pressed={active === i}
                aria-controls="mission-detail"
                onClick={() => select(i, true)}
              >
                <span className="signal-stage__number">{String(i + 1).padStart(2, "0")}</span>
                <span>{item.name}</span>
                <span className="signal-stage__arrow" aria-hidden="true">↗</span>
              </button>
            </li>
          ))}
        </ol>
        <div ref={workspace} className="signal-mission__workspace">
          <div ref={map} className="signal-map" data-travelling="false" aria-hidden="true">
            <div className="signal-map__meta">
              <span>RANGE TOPOLOGY / SCHEMATIC</span>
              <span>{String(active + 1).padStart(2, "0")} / 09</span>
            </div>
            <svg viewBox="0 0 510 260" fill="none">
              <path className="signal-map__route" d={MISSION_PATH} />
              {POINTS.slice(1).map((point, i) => (
                <path
                  key={i}
                  pathLength={1}
                  className={`signal-map__segment${i < active ? " is-reached" : ""}`}
                  d={`M${POINTS[i].x} ${POINTS[i].y} L${point.x} ${point.y}`}
                />
              ))}
              {POINTS.map((point, i) => (
                <g key={i} className={`signal-map__node${i <= active ? " is-reached" : ""}${i === active ? " is-current" : ""}`}>
                  <rect x={point.x - 14} y={point.y - 14} width="28" height="28" />
                  <text x={point.x} y={point.y + 4} textAnchor="middle">{String(i + 1).padStart(2, "0")}</text>
                  <text className="signal-map__node-label" x={point.x} y={point.y + 35} textAnchor="middle">{missionStages[i].short.toUpperCase()}</text>
                </g>
              ))}
              <circle ref={packet} className="signal-map__packet" cx={POINTS[0].x} cy={POINTS[0].y} r="3.2" />
            </svg>
          </div>
          <div ref={detail} id="mission-detail" className="signal-stage-detail" aria-live="polite" aria-atomic="true">
            <span className="signal-stage-detail__ghost" aria-hidden="true">{String(active + 1).padStart(2, "0")}</span>
            <p className="signal-eyebrow">STAGE {String(active + 1).padStart(2, "0")} / {stage.area}</p>
            <h3>{stage.name}</h3>
            <p className="signal-stage-detail__objective">{stage.objective}</p>
            <p className="signal-stage-detail__description">{stage.description}</p>
            <ul className="signal-system-list">{stage.systems.map((system) => <li key={system}>{system}</li>)}</ul>
          </div>
          <div className="signal-mission__progress" aria-hidden="true">
            <span style={{ width: `${((active + 1) / missionStages.length) * 100}%` }} />
          </div>
          <div className="signal-mission__controls">
            <button type="button" disabled={active === 0} onClick={() => select(active - 1)}><span aria-hidden="true">←</span> Previous</button>
            <span>{String(active + 1).padStart(2, "0")} / 09</span>
            <button type="button" disabled={active === 8} onClick={() => select(active + 1)}>Next stage <span aria-hidden="true">→</span></button>
          </div>
        </div>
      </div>
      <noscript><ol className="signal-static-stages">{missionStages.map((item) => <li key={item.name}><h3>{item.name}</h3><p>{item.description}</p></li>)}</ol></noscript>
      <p className="signal-footnote">Mission names describe the fictional scenario. All activity is limited to designated targets in the isolated range.</p>
    </SectionReveal>
  );
}
