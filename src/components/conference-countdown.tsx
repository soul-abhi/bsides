"use client";

import { FluidType } from "@/components/ui/fluid-type";
import { content } from "@/content/site";
import styles from "./conference-countdown.module.css";

export function ConferenceCountdown() {
  return (
    <section id="countdown" className={styles.countdown} aria-labelledby="countdown-title">
      <FluidType aberration={50} spill={0.16} linger={1} swirl={1} outline="rgba(255,255,255,0)">
        <div className={styles.wrap}>
          <h2 id="countdown-title" className={styles.title}>{content.event.name}</h2>
          <p className={styles.details}>
            <time dateTime={content.event.dateISO}>{content.event.date}</time>
            <span>Venue: {content.event.venue}</span>
          </p>
        </div>
      </FluidType>
    </section>
  );
}
