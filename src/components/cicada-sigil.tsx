"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { animate } from "animejs/animation";
import { createAnimatable } from "animejs/animatable";
import { createScope } from "animejs/scope";
import { createTimeline } from "animejs/timeline";
import { CICADA_COLUMNS, CICADA_HINGE, CICADA_ROWS, renderCicada, splitCicada } from "@/lib/cicada-ascii";
import { observeMotionVisibility } from "@/lib/motion-visibility";

const STILL = splitCicada(renderCicada());
const CHARACTER_WIDTH = 9.6;
const ROW_HEIGHT = 17.6;
const ART_WIDTH = CICADA_COLUMNS * CHARACTER_WIDTH;
const ART_HEIGHT = CICADA_ROWS * ROW_HEIGHT;
const SPECIMEN_STYLE = {
  "--cicada-hinge-x": `${CICADA_HINGE.x}%`,
  "--cicada-hinge-y": `${CICADA_HINGE.y}%`,
} as CSSProperties;
const TRANSMISSIONS = [
  { x: 145, y: 95, width: 19, at: 0 }, { x: 955, y: 160, width: 13, at: 3100 },
  { x: 225, y: 345, width: 15, at: 7200 }, { x: 925, y: 400, width: 21, at: 9900 },
  { x: 355, y: 42, width: 12, at: 13500 }, { x: 825, y: 448, width: 16, at: 1700 },
];
type CicadaControls = { sync: () => void; pulse: () => void };

// SVG text lengths fit the complete grid, even when a browser enforces a minimum font size.
function textRows(layer: string) {
  return layer.split("\n").map((row, index) => (
    <tspan key={index} x="0" y={16 + index * ROW_HEIGHT} textLength={ART_WIDTH} lengthAdjust="spacingAndGlyphs">
      {row}
    </tspan>
  ));
}

function writeLayer(element: SVGTextElement, layer: string) {
  layer.split("\n").forEach((row, index) => {
    if (element.children[index].textContent !== row) element.children[index].textContent = row;
  });
}

export function CicadaSigil({ compact = false }: { compact?: boolean }) {
  const host = useRef<HTMLDivElement | null>(null);
  const surface = useRef<SVGSVGElement | null>(null);
  const screen = useRef<SVGTextElement | null>(null);
  const leftWing = useRef<SVGTextElement | null>(null);
  const rightWing = useRef<SVGTextElement | null>(null);
  const controls = useRef<CicadaControls | null>(null);
  const settings = useRef({ paused: false, code: false });
  const [paused, setPaused] = useState(false);
  const [code, setCode] = useState(false);

  useEffect(() => {
    const el = host.current;
    const output = screen.current;
    const left = leftWing.current;
    const right = rightWing.current;
    const viewport = surface.current;
    if (!el || !output || !left || !right || !viewport) return;
    const write = (layers: ReturnType<typeof splitCicada>) => {
      writeLayer(output, layers.body);
      writeLayer(left, layers.leftWing);
      writeLayer(right, layers.rightWing);
    };
    const still = () => {
      write(splitCicada(renderCicada({ code: settings.current.code })));
      el.style.setProperty("--cicada-left-angle", "0deg");
      el.style.setProperty("--cicada-right-angle", "0deg");
      el.style.setProperty("--cicada-lift", "0px");
      el.style.setProperty("--cicada-glow", "8px");
      el.dataset.motionActive = "false";
    };
    const scope = createScope({ root: el, mediaQueries: { reduced: "(prefers-reduced-motion: reduce)" } }).add(self => {
      still();
      if (compact || self?.matches.reduced) {
        controls.current = { sync: still, pulse: () => {} };
        return () => { controls.current = null; };
      }
      let visible = false;
      let lastPaint = 0;
      const clock = { time: 0 };
      const pose = { left: 0, right: 0, lift: 0 };
      const pulse = { value: 0 };
      const pointer = { x: 0.5, y: 0.5, strength: 0 };
      const canAnimate = () => visible && !settings.current.paused;
      const draw = (force = false) => {
        if (!force && (!canAnimate() || performance.now() - lastPaint < 1000 / 18)) return;
        lastPaint = performance.now();
        write(splitCicada(renderCicada({
          time: clock.time, pulse: pulse.value, code: settings.current.code,
          pointer: pointer.strength > 0.1 ? { x: pointer.x, y: pointer.y } : null,
        })));
        const response = (pointer.x - 0.5) * pointer.strength * 0.7;
        el.style.setProperty("--cicada-left-angle", `${pose.left - pulse.value * 1.2 + response}deg`);
        el.style.setProperty("--cicada-right-angle", `${pose.right + pulse.value * 1.2 + response}deg`);
        el.style.setProperty("--cicada-lift", `${pose.lift}px`);
        el.style.setProperty("--cicada-glow", `${8 + pulse.value * 10}px`);
      };
      const life = createTimeline({ autoplay: false, loop: true, frameRate: 24, defaults: { ease: "inOutSine" }, onRender: () => draw() });
      life.add(clock, { time: { from: 0, to: 20 }, duration: 20000, ease: "linear" }, 0);
      life.add(pose, {
        lift: [{ to: -2.1, duration: 4800 }, { to: 0.7, duration: 5400 }, { to: -1.6, duration: 4600 }, { to: 0, duration: 5200 }],
        left: [{ to: -1.1, duration: 4500 }, { to: -0.4, duration: 2500 }, { to: -0.95, duration: 280 }, { to: -0.25, duration: 420 }, { to: 0.85, duration: 4100 }, { to: 0.2, duration: 3100 }, { to: -0.6, duration: 3000 }, { to: 0, duration: 2100 }],
        right: [{ to: 0.7, duration: 5200 }, { to: -0.3, duration: 3900 }, { to: 1.05, duration: 320 }, { to: 0.3, duration: 480 }, { to: -0.7, duration: 4500 }, { to: 0.65, duration: 3600 }, { to: 0, duration: 2000 }],
      }, 0);
      el.querySelectorAll<SVGPathElement>(".cicada-ascii__transmission").forEach((path, index) => {
        life.add(path, {
          x: { from: -10, to: 14, duration: 6500, ease: "linear" },
          opacity: [{ from: 0, to: 0.18, duration: 1300 }, { to: 0.18, duration: 2200 }, { to: 0, duration: 2000 }, { to: 0, duration: 1000 }],
        }, TRANSMISSIONS[index].at);
      });
      const cursor = createAnimatable(pointer, { x: 360, y: 360, strength: 450, ease: "outCubic" });
      const pulseMotion = animate(pulse, { value: [{ from: 0, to: 1, duration: 80 }, { to: 0, duration: 1600 }], autoplay: false, ease: "outCubic", onRender: () => draw() });
      const animations = [life, pulseMotion, ...Object.values(cursor.animations)];
      const suspended = new Set<(typeof animations)[number]>();
      const sync = () => {
        el.dataset.motionActive = String(canAnimate());
        if (canAnimate()) {
          life.resume();
          suspended.forEach(animation => { if (!animation.completed) animation.resume(); });
          suspended.clear();
        } else {
          animations.forEach(animation => {
            if (!animation.paused && !animation.completed) suspended.add(animation);
            animation.pause();
          });
        }
      };
      controls.current = { sync: () => { sync(); draw(true); }, pulse: () => { if (canAnimate()) pulseMotion.restart(); } };
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" || !canAnimate()) return;
        const bounds = viewport.getBoundingClientRect();
        cursor.x(Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)))
          .y(Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))).strength(1);
      };
      const leave = () => { if (canAnimate()) cursor.x(0.5, 650).y(0.5, 650).strength(0, 650); };
      const stopObserving = observeMotionVisibility(el, active => { visible = active; sync(); });
      viewport.addEventListener("pointermove", move, { passive: true });
      viewport.addEventListener("pointerleave", leave);
      return () => {
        stopObserving();
        viewport.removeEventListener("pointermove", move);
        viewport.removeEventListener("pointerleave", leave);
        controls.current = null;
      };
    });
    return () => scope.revert();
  }, [compact]);

  useEffect(() => {
    settings.current = { paused, code };
    controls.current?.sync();
  }, [paused, code]);

  return (
    <div ref={host} style={SPECIMEN_STYLE} data-motion-active="false" className={`cicada-sigil${compact ? " cicada-sigil--compact" : ""}`}>
      {!compact && <svg className="cicada-ascii__field" viewBox="0 0 1100 500" aria-hidden="true">
        {TRANSMISSIONS.map(({ x, y, width }, index) => <path key={index} className="cicada-ascii__transmission" d={`M${x} ${y}h${width}`} />)}
      </svg>}
      <svg ref={surface} className="cicada-ascii__viewport" viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`} width={ART_WIDTH} height={ART_HEIGHT} role="img" aria-label="ASCII cicada with outstretched wings, made from the supplied character artwork">
        <text ref={screen} className="cicada-ascii__layer cicada-ascii__screen" aria-hidden="true">{textRows(STILL.body)}</text>
        <text ref={leftWing} className="cicada-ascii__layer cicada-ascii__wing cicada-ascii__wing--left" aria-hidden="true">{textRows(STILL.leftWing)}</text>
        <text ref={rightWing} className="cicada-ascii__layer cicada-ascii__wing cicada-ascii__wing--right" aria-hidden="true">{textRows(STILL.rightWing)}</text>
      </svg>
      {!compact && <div className="cicada-ascii__controls">
        <button type="button" disabled={paused} onClick={() => controls.current?.pulse()} className="cicada-ascii__pulse" aria-label="Send a pulse through the ASCII cicada"><span data-tactile-label>Send pulse</span></button>
        <div>
          <button type="button" aria-pressed={code} onClick={() => setCode(!code)} aria-label="Toggle binary ASCII characters"><span data-tactile-label>{code ? "01" : "Aa"}</span></button>
          <button type="button" className="cicada-ascii__motion" aria-pressed={paused} onClick={() => setPaused(!paused)} aria-label={paused ? "Resume hero animation" : "Pause hero animation"}><span data-tactile-label>{paused ? "Play" : "Pause"}</span></button>
        </div>
      </div>}
      <noscript><style>{`.cicada-ascii__controls{display:none}`}</style></noscript>
    </div>
  );
}
