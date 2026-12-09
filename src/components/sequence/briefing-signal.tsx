"use client";

import { useRef } from "react";
import { Fingerprint } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./statement.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function BriefingSignal() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      // The signal resolves as the briefing enters, then follows reading progress.
      gsap.from("[data-signal-node]", {
        scale: 0.3,
        duration: 0.7,
        stagger: 0.045,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 92%", once: true },
      });
      gsap.to("[data-signal-orbit]", {
        rotation: 45,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.8,
        },
      });
    });
    return () => media.revert();
  }, { scope: root });

  return (
    <div ref={root} className={styles.signal} aria-hidden="true">
      <div className={styles.signalTicks} />
      <div className={styles.signalOrbit} data-signal-orbit>
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index} className={styles.signalNode} style={{ rotate: `${index * 40}deg` }}>
            <i data-signal-node />
          </span>
        ))}
      </div>
      <div className={styles.signalInner} />
      <div className={styles.signalCore}><Fingerprint size={62} strokeWidth={1} /></div>
      <span className={styles.signalLead} />
      <span className={styles.signalTail} />
    </div>
  );
}
