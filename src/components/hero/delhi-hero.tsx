"use client";

import { type CSSProperties, useCallback, useState } from "react";
import { preload } from "react-dom";
import { content } from "@/content/site";
import HalftoneReveal from "./HalftoneReveal";
import { HeroIntro } from "./HeroIntro";

const SKULL = "/media/crimson-binary-skull.webp";

const HEADLINE = [
  ["Talks."],
  ["Workshops."],
  ["Capture"],
  ["the", "flag."],
] as const;

const lineDelay = (seconds: number) => ({ "--d": `${seconds.toFixed(2)}s` }) as CSSProperties;

export function DelhiHero() {
  preload(SKULL, { as: "image", crossOrigin: "anonymous" });
  const [ready, setReady] = useState(false);
  const showHero = useCallback(() => setReady(true), []);

  return (
    <section id="hero" className="delhi-hero" aria-labelledby="hero-title">
      <HeroIntro ready={ready} />
      <div className="dh-main">
        <div className="dh-grid">
          <div className="dh-copy">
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
                src={SKULL}
                onReady={showHero}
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
