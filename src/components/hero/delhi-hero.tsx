"use client";

import localFont from "next/font/local";
import Image from "next/image";
import { Fragment, useCallback, useState } from "react";
import { preload } from "react-dom";
import { content } from "@/content/site";
import { AsciiField } from "@/components/ui/ascii-field";
import { EventDateScratch } from "./event-date-scratch";
import HalftoneReveal from "./HalftoneReveal";
import { HeroIntro } from "./HeroIntro";

const SKULL = "/media/crimson-binary-skull.webp";
const { event, wordmark } = content;

const chakraPetch = localFont({
  src: [
    { path: "../../fonts/ChakraPetch-Regular.woff2", weight: "400" },
    { path: "../../fonts/ChakraPetch-Bold.woff2", weight: "700" },
  ],
  variable: "--font-chakra-petch",
  display: "swap",
});

export function DelhiHero() {
  const [skullReady, setSkullReady] = useState(false);
  const [organiserRevealed, setOrganiserRevealed] = useState(false);
  const markSkullReady = useCallback(() => setSkullReady(true), []);

  preload(SKULL, { as: "image", crossOrigin: "anonymous" });

  return (
    <section id="hero" className={`delhi-hero ${chakraPetch.variable}`} aria-labelledby="hero-title">
      <HeroIntro />
      <AsciiField className="dh-ascii-field" />
      <div className="dh-main">
        <div className="dh-grid">
          <div className="dh-copy">
            <h1 id="hero-title" className="dh-title" aria-label={event.name}>
              {`${wordmark.first} ${wordmark.second} ${event.edition}`}
            </h1>

            <p className="dh-introduction">
              {event.organiser.before}{" "}
              <button
                type="button"
                className="dh-organiser-word"
                aria-label={`Reveal ${event.organiser.keyword}`}
                aria-pressed={organiserRevealed}
                onClick={() => setOrganiserRevealed(revealed => !revealed)}
              >
                <span className="dh-organiser-mask" aria-hidden="true">******</span>
                <span className="dh-organiser-keyword" aria-hidden="true">{event.organiser.keyword}</span>
              </button>{" "}
              {event.organiser.after}
            </p>

            <dl className="dh-meta">
              <div>
                <dt>Date</dt>
                <dd><EventDateScratch /></dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{event.venue}</dd>
              </div>
            </dl>
            <div className="dh-programme">
              <h2>Programme</h2>
              <p>
                {event.programme.map((item, index) => (
                  <Fragment key={item}>
                    {index > 0 && ", "}<span>{item}</span>
                  </Fragment>
                ))}{" "}<span>and much more.</span>
              </p>
            </div>
          </div>

          <div className="dh-stage" data-skull-ready={skullReady}>
            <div className="dh-stage-inner">
              <Image
                className="dh-skull-fallback"
                src={SKULL}
                alt=""
                fill
                sizes="(max-width: 520px) 100vw, 480px"
                unoptimized
                crossOrigin="anonymous"
                hidden={skullReady}
              />
              <HalftoneReveal
                src={SKULL}
                mode="mono"
                shape="dot"
                cellSize={6}
                angle={45}
                inkColor="#ffffff"
                transparentPaper
                revealRadius={160}
                dotScale={1}
                contrast={1.1}
                brightness={0}
                invert={false}
                roughness={0}
                misregistration={0}
                fit="contain"
                softness={0.6}
                linger={1.2}
                reverse={false}
                wander={false}
                clickBurst
                intro
                onReady={markSkullReady}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="dh-bottom">
        <a href="#metro-cinematic">Discover the community <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
