"use client";

import localFont from "next/font/local";
import Image from "next/image";
import { useCallback, useState } from "react";
import { preload } from "react-dom";
import { content } from "@/content/site";
import { AsciiField } from "@/components/ui/ascii-field";
import HalftoneReveal from "./HalftoneReveal";
import { HeroIntro } from "./HeroIntro";

const SKULL = "/media/crimson-binary-skull.webp";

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
  const markSkullReady = useCallback(() => setSkullReady(true), []);
  preload(SKULL, { as: "image", crossOrigin: "anonymous" });

  return (
    <section id="hero" className={`delhi-hero ${chakraPetch.variable}`} aria-labelledby="hero-title">
      <HeroIntro />
      <AsciiField className="dh-ascii-field" />
      <div className="dh-main">
        <div className="dh-grid">
          <div className="dh-copy">
            <h1 id="hero-title" className="dh-title">{content.ingress.headline}</h1>

            <div className="dh-introduction">
              <p>{content.ingress.sub} {content.ingress.invitation}</p>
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
                <dd className="dh-meta-format">Talks · Workshops · CTF</dd>
              </div>
            </dl>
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
