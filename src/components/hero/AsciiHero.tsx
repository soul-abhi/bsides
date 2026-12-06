"use client";

import { content } from "@/content/site";
import { IntroVideo } from "@/components/hero/intro-video";
import styles from "./AsciiHero.module.css";

export function AsciiHero() {
  return (
    <section className={`${styles.hero} signal-hero`} aria-labelledby="signal-title">
      <h1 id="signal-title" className={styles.visuallyHidden}>
        {content.wordmark.first} {content.wordmark.second}
      </h1>

      <div className={styles.stage}>
        <div className={styles.poster} />
      </div>

      <div className={styles.footer}>
        <div className={styles.actions}>
          <a
            href={content.ingress.cta.href}
            className="signal-button signal-button--filled"
            target="_blank"
            rel="noopener noreferrer"
          >
            {content.ingress.cta.label}<span aria-hidden="true"> [&gt;]</span>
          </a>
          <a href={content.ingress.secondary.href} className="signal-text-link">
            {content.ingress.secondary.label}<span aria-hidden="true"> [v]</span>
          </a>
          <IntroVideo />
        </div>
        <p className={styles.scope}>DATE + VENUE TBA / CTF PROGRAMME PROPOSED</p>
      </div>
    </section>
  );
}