"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createAnimatable } from "animejs/animatable";
import { createScope } from "animejs/scope";

const ACTIONS = ".signal-button, .signal-text-link, .signal-stage, .signal-mission__controls button, .cicada-ascii__controls button, .signal-menu, .signal-drawer a, .signal-community__cities button";

export function TactileActions({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const scope = createScope({ root: element, mediaQueries: { reduced: "(prefers-reduced-motion: reduce)" } }).add(self => {
      if (self?.matches.reduced) return;
      const motions = new Map<HTMLElement, ReturnType<typeof createAnimatable>>();
      let hovered: HTMLElement | null = null;
      let focused: HTMLElement | null = null;
      let pressed: HTMLElement | null = null;
      const actionFor = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>(ACTIONS) : null;
      const update = (action: HTMLElement | null) => {
        if (!action) return;
        const glyph = action.querySelector<HTMLElement>(".signal-delhi__selector-glyph") ?? action.querySelector<HTMLElement>('[aria-hidden="true"], [data-tactile-label]');
        if (!glyph) return;
        let motion = motions.get(glyph);
        if (!motion) {
          motion = self!.execute(() => createAnimatable(glyph, { x: 260, y: 260, scale: 140, ease: "outCubic" }));
          motions.set(glyph, motion);
        }
        const enabled = !action.matches(":disabled");
        const engaged = enabled && (hovered === action || focused === action);
        const arrow = glyph.textContent?.trim();
        const x = engaged ? arrow === "←" ? -3 : arrow === "↗" || arrow === "→" ? 3 : 0 : 0;
        const y = engaged ? arrow === "↗" ? -3 : arrow === "↓" ? 3 : 0 : 0;
        motion.x(x).y(y).scale(enabled && pressed === action ? 0.88 : 1);
      };
      const over = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const next = actionFor(event.target);
        if (next === hovered) return;
        const previous = hovered;
        hovered = next;
        update(previous);
        update(next);
      };
      const out = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const next = actionFor(event.relatedTarget);
        if (next === hovered) return;
        const previous = hovered;
        hovered = next;
        update(previous);
        update(next);
      };
      const focus = (event: FocusEvent) => {
        const previous = focused;
        focused = event.type === "focusin" ? actionFor(event.target) : actionFor(event.relatedTarget);
        update(previous);
        update(focused);
      };
      const down = (event: PointerEvent | KeyboardEvent) => {
        if (event instanceof KeyboardEvent && !["Enter", " "].includes(event.key)) return;
        if (event instanceof PointerEvent && event.button !== 0) return;
        pressed = actionFor(event.target);
        update(pressed);
      };
      const release = () => {
        const previous = pressed;
        pressed = null;
        update(previous);
      };
      const reset = () => {
        hovered = focused = pressed = null;
        motions.forEach(motion => {
          motion.x(0, 0).y(0, 0).scale(1, 0);
          Object.values(motion.animations).forEach(animation => animation.complete());
        });
      };
      const hide = () => { if (document.hidden) reset(); };
      element.addEventListener("pointerover", over);
      element.addEventListener("pointerout", out);
      element.addEventListener("focusin", focus);
      element.addEventListener("focusout", focus);
      element.addEventListener("pointerdown", down);
      element.addEventListener("keydown", down);
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      window.addEventListener("keyup", release);
      window.addEventListener("blur", reset);
      document.addEventListener("visibilitychange", hide);
      return () => {
        element.removeEventListener("pointerover", over);
        element.removeEventListener("pointerout", out);
        element.removeEventListener("focusin", focus);
        element.removeEventListener("focusout", focus);
        element.removeEventListener("pointerdown", down);
        element.removeEventListener("keydown", down);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
        window.removeEventListener("keyup", release);
        window.removeEventListener("blur", reset);
        document.removeEventListener("visibilitychange", hide);
      };
    });
    return () => scope.revert();
  }, []);

  return <main ref={root} className="relative">{children}</main>;
}
