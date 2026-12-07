"use client";

import type { CSSProperties, MouseEvent } from "react";
import { content } from "@/content/site";
import HalftoneReveal from "./HalftoneReveal";

const HEADLINE = [
  ["Talks."],
  ["Workshops."],
  ["Capture"],
  ["the", "flag."],
] as const;

const lineDelay = (seconds: number) => ({ "--d": `${seconds.toFixed(2)}s` }) as CSSProperties;

// Jump directly past the scroll-controlled film so its loading gate cannot
// intercept the CTA's journey to the mission briefing.
function navigateToSection(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const hash = event.currentTarget.hash;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  event.preventDefault();
  window.history.pushState(null, "", hash);
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: "instant", block: "start" });
}

export function DelhiHero() {
  return (
    <section className="delhi-hero" aria-labelledby="hero-title">
      <div className="dh-main">
        <div className="dh-grid">
          <div className="dh-copy">
            <p className="dh-eyebrow">
              <span className="dh-blink" aria-hidden="true" />
              <span className="dh-tag">Independent by design</span>
              <span className="dh-rule" aria-hidden="true" />
              <span>New Delhi / NCR</span>
            </p>

            <h1 id="hero-title" className="dh-title" aria-label={content.ingress.headline}>
              {HEADLINE.map((line, lineNumber) => (
                <span
                  className="dh-line"
                  key={line.join(" ")}
                  style={lineDelay(0.06 + lineNumber * 0.07)}
                  aria-hidden="true"
                >
                  {line.map((word, index) => {
                    const accent = lineNumber >= 2;
                    return (
                      <span key={word} className={"dh-word" + (accent ? " dh-word--accent" : "")}>
                        {word}
                        {index < line.length - 1 ? " " : null}
                      </span>
                    );
                  })}
                </span>
              ))}
            </h1>

            <p className="dh-sub">{content.ingress.sub}</p>

            <div className="dh-actions">
              <a
                className="dh-btn dh-btn--primary"
                href={content.ingress.cta.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {content.ingress.cta.label}
                <span className="dh-arrow" aria-hidden="true">↗</span>
              </a>
              <a className="dh-btn dh-btn--ghost" href={content.ingress.secondary.href} onClick={navigateToSection}>
                {content.ingress.secondary.label}
                <span className="dh-arrow" aria-hidden="true">↓</span>
              </a>
            </div>

            <dl className="dh-meta">
              <div>
                <dt>Date</dt>
                <dd>{content.event.date}</dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>New Delhi / NCR</dd>
              </div>
              <div>
                <dt>Format</dt>
                <dd>Talks · Workshops · CTF</dd>
              </div>
            </dl>
          </div>

          <div className="dh-stage">
            <div className="dh-stage-inner">
              <HalftoneReveal
                src="/media/crimson-binary-skull.webp"
                mode="mono"
                shape="dot"
                cellSize={6}
                angle={45}
                inkColor="#ffffff"
                paperColor="#000000"
                revealRadius={160}
                dotScale={1}
                contrast={1.1}
                brightness={0}
                invert={false}
                roughness={0}
                misregistration={0}
                fit="contain"
                accentColor="#ffffff"
                softness={0.6}
                linger={1.2}
                reverse={false}
                wander={false}
                clickBurst
                intro
              />
            </div>
          </div>
        </div>
      </div>
      <div className="dh-bottom">
        <span>Community-run. Curiosity-driven.</span>
        <a href="#metro-cinematic">Discover the community <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
