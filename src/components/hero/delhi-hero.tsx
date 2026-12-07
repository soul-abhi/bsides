"use client";

import type { CSSProperties } from "react";
import { content } from "@/content/site";
import HalftoneReveal from "./HalftoneReveal";

const HEADLINE = [
  ["Talks."],
  ["Workshops."],
  ["Capture"],
  ["The", "flag."],
] as const;

const lineDelay = (seconds: number) => ({ "--d": `${seconds.toFixed(2)}s` }) as CSSProperties;

export function DelhiHero() {
  return (
    <section className="delhi-hero" aria-labelledby="hero-title">
      <div className="dh-main">
        <div className="dh-grid">
          <section className="dh-copy" aria-labelledby="hero-title">
            <p className="dh-eyebrow">
              <span className="dh-blink" aria-hidden="true" />
              <span className="dh-tag">Transmission // 2027</span>
              <span className="dh-rule" aria-hidden="true" />
              <span>New Delhi / NCR</span>
            </p>

            <h1 id="hero-title" className="dh-title">
              {HEADLINE.map((line, lineNumber) => (
                <span
                  className="dh-line"
                  key={line.join(" ")}
                  style={lineDelay(0.06 + lineNumber * 0.07)}
                >
                  {line.map((word, index) => {
                    const accent = word.toLowerCase() === "flag.";
                    return (
                      <span key={word} className={"dh-word" + (accent ? " dh-word--stroke" : "")}>
                        {word}
                        {index < line.length - 1 ? " " : null}
                      </span>
                    );
                  })}
                  {lineNumber === HEADLINE.length - 1 ? (
                    <span className="dh-caret" aria-hidden="true" />
                  ) : null}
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
              <a className="dh-btn dh-btn--ghost" href={content.ingress.secondary.href}>
                {content.ingress.secondary.label}
                <span className="dh-arrow" aria-hidden="true">→</span>
              </a>
            </div>

            <dl className="dh-meta">
              <div>
                <dt>Date</dt>
                <dd>To be announced</dd>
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
          </section>

          <div className="dh-stage">
            <div className="dh-stage-inner">
              <HalftoneReveal
                src="/media/crimson-binary-skull.webp"
                mode="mono"
                shape="dot"
                cellSize={6}
                angle={45}
                inkColor="#f4f1ea"
                paperColor="#000000"
                revealRadius={160}
                dotScale={1}
                contrast={1.1}
                brightness={0}
                invert={false}
                roughness={0}
                misregistration={0}
                fit="contain"
                accentColor="#ff4f2a"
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
    </section>
  );
}