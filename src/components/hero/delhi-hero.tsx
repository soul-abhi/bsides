"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { content } from "@/content/site";

const HEADLINE = [
  ["Talks."],
  ["Workshops."],
  ["Capture"],
  ["The", "flag."],
] as const;

const prefersReduced = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const delay = (seconds: number) => ({ "--d": `${seconds.toFixed(2)}s` }) as CSSProperties;

export function DelhiHero() {
  const rootRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  // Eased pointer and scroll parallax. The photograph moves; the type holds.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReduced()) return;

    const photo = photoRef.current;
    const detail = detailRef.current;
    if (!photo || !detail) return;

    let raf = 0;
    let visible = true;
    let last = performance.now();
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0, scroll: 0 };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = root.getBoundingClientRect();
      target.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      target.y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
    };
    const reset = () => {
      target.x = 0;
      target.y = 0;
    };

    const frame = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const rect = root.getBoundingClientRect();
      const scrollTarget = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
      const ease = 1 - Math.pow(1 - 0.08, dt / 16.67);
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;
      current.scroll += (scrollTarget - current.scroll) * ease;

      photo.style.transform = `translate3d(${(-current.x * 7).toFixed(2)}px, ${(
        -current.y * 3 +
        current.scroll * 14
      ).toFixed(2)}px, 0) scale(1.03)`;
      detail.style.transform = `translate3d(${(-current.x * 2).toFixed(2)}px, ${(
        -current.y * 1 +
        current.scroll * 5
      ).toFixed(2)}px, 0)`;

      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
      else raf = 0;
    };

    const wake = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(root);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", wake);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  let wordIndex = 0;

  return (
    <section ref={rootRef} className="delhi-hero" aria-labelledby="delhi-hero-title">
      <div className="dh-stage" aria-hidden="true">
        <div ref={photoRef} className="dh-photo">
          <div className="dh-photo__img" />
        </div>
      </div>

      <div ref={detailRef} className="dh-detail" aria-hidden="true">
        <span className="dh-detail__grid" />
        <span className="dh-detail__scan" />
      </div>

      <div className="dh-copy">
        <span className="dh-year" aria-hidden="true">2027</span>

        <h1 id="delhi-hero-title" className="dh-title">
          {HEADLINE.map((line) => (
            <span className="dh-line" key={line.join(" ")}>
              {line.map((word, index) => {
                const current = 0.16 + wordIndex++ * 0.06;
                const accent = word.toLowerCase() === "flag.";
                return (
                  <Fragment key={word}>
                    <span
                      className={"dh-word" + (accent ? " dh-word--accent" : "")}
                      style={delay(current)}
                    >
                      {word}
                    </span>
                    {index < line.length - 1 ? " " : null}
                  </Fragment>
                );
              })}
            </span>
          ))}
        </h1>

        <div className="dh-lower">
          <p className="dh-blurb dh-fade" style={delay(0.62)}>
            {content.ingress.sub}
          </p>
          <div className="dh-actions dh-fade" style={delay(0.7)}>
            <a
              className="dh-cta"
              href={content.ingress.cta.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {content.ingress.cta.label}
              <span aria-hidden="true">↗</span>
            </a>
            <a className="dh-subcta" href={content.ingress.secondary.href}>
              {content.ingress.secondary.label}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className="dh-meta dh-fade" style={delay(0.78)}>
          <div>
            <span>Location</span>
            <strong>New Delhi / NCR</strong>
          </div>
          <div>
            <span>Date</span>
            <strong>To be announced</strong>
          </div>
          <div>
            <span>Programme</span>
            <strong>CTF proposed</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
