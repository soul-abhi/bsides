"use client";

import { FluidType } from "@/components/ui/fluid-type";
import styles from "./conference-countdown.module.css";

export function ConferenceCountdown() {
  return (
    <section id="countdown" className={styles.countdown} aria-labelledby="countdown-title">
      <FluidType aberration={50} spill={0.16} linger={1} swirl={1} outline="rgba(255,255,255,0)">
        <div className={styles.wrap}>
          <div className={styles.intro}>
            <p className={styles.kicker}>Coming soon</p>
            <h2 id="countdown-title" className={styles.title}>BSides Delhi 2027</h2>
            <p className={styles.details}><span>Date to be announced</span><span>Venue to be announced</span></p>
          </div>
          <div className={styles.clock} role="group" aria-label="Countdown pending. Conference date and venue coming soon.">
            {(["days", "hours", "minutes", "seconds"] as const).map(unit => {
              return (
                <div key={unit} className={styles.unit} aria-hidden="true">
                  {unit !== "days" && <span className={styles.separator} aria-hidden="true">:</span>}
                  <b className={styles.value}><span className={styles.digit}>∞</span></b>
                  <span className={styles.unitLabel}>{unit}</span>
                </div>
              );
            })}
          </div>
        </div>
      </FluidType>
    </section>
  );
}
