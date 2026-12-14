"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { applySiteMotion, setSiteMotionEnabled, siteMotionEnabled, subscribeSiteMotion, systemReducesMotion } from "@/lib/site-motion";
import styles from "./motion-toggle.module.css";

const initiallyOff = () => false;

export function MotionToggle() {
  const enabled = useSyncExternalStore(subscribeSiteMotion, siteMotionEnabled, initiallyOff);
  const systemReduced = useSyncExternalStore(subscribeSiteMotion, systemReducesMotion, initiallyOff);

  useLayoutEffect(applySiteMotion, []);

  if (!enabled && !systemReduced) return null;

  return (
    <button className={styles.toggle} type="button" data-motion-toggle onClick={() => setSiteMotionEnabled(!enabled)}>
      {enabled ? "Use system motion setting" : "Enable animations"}
    </button>
  );
}
