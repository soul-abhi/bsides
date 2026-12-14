const QUERY = "(prefers-reduced-motion: reduce)";
const KEY = "bsides-delhi:motion";
const CHANGE = "bsides:motion-change";
let override: boolean | undefined;
let mediaQuery: MediaQueryList | undefined;

function motionQuery() {
  return mediaQuery ??= window.matchMedia(QUERY);
}

export function systemReducesMotion() {
  return motionQuery().matches;
}

export function siteMotionEnabled() {
  if (override === undefined) {
    try {
      override = localStorage.getItem(KEY) === "enabled";
    } catch {
      override = false;
    }
  }
  return override;
}

export function siteReducesMotion() {
  return systemReducesMotion() && !siteMotionEnabled();
}

export function applySiteMotion() {
  if (siteMotionEnabled()) document.documentElement.dataset.siteMotion = "enabled";
  else delete document.documentElement.dataset.siteMotion;
}

export function setSiteMotionEnabled(enabled: boolean) {
  override = enabled;
  try {
    if (enabled) localStorage.setItem(KEY, "enabled");
    else localStorage.removeItem(KEY);
  } catch {
    // Keep the choice for the current page if storage is unavailable.
  }
  applySiteMotion();
  window.dispatchEvent(new Event(CHANGE));
}

export function subscribeSiteMotion(callback: () => void) {
  const media = motionQuery();
  media.addEventListener("change", callback);
  window.addEventListener(CHANGE, callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener(CHANGE, callback);
  };
}
