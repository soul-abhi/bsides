const SCROLL_KEYS = new Set([" ", "Spacebar", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

type SavedStyles = {
  htmlOverflow: string;
  htmlPadding: string;
  htmlOverscroll: string;
  bodyOverflow: string;
};

// Holds can overlap (the initial load freeze and the metro gate, for example),
// so styles are applied on the first hold and restored only after the last one
// releases. Without this an outer release would unlock the page under an inner
// hold and leave stale inline styles behind.
let activeLocks = 0;
let savedStyles: SavedStyles | null = null;

function acquireStyles() {
  if (activeLocks === 0) {
    const html = document.documentElement;
    const body = document.body;
    const gutter = window.innerWidth - html.clientWidth;
    savedStyles = {
      htmlOverflow: html.style.overflow,
      htmlPadding: html.style.paddingRight,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    if (gutter > 0) html.style.paddingRight = `${gutter}px`;
  }
  activeLocks += 1;
}

function releaseStyles() {
  activeLocks = Math.max(0, activeLocks - 1);
  if (activeLocks > 0 || !savedStyles) return;
  const html = document.documentElement;
  const body = document.body;
  html.style.overflow = savedStyles.htmlOverflow;
  html.style.paddingRight = savedStyles.htmlPadding;
  html.style.overscrollBehavior = savedStyles.htmlOverscroll;
  body.style.overflow = savedStyles.bodyOverflow;
  savedStyles = null;
}

/**
 * Freeze page scrolling and return a function that restores it. Wheel, touch
 * and keyboard scrolling are blocked; when `targetY` is supplied the page is
 * also snapped there on lock and restore, which keeps a locked section aligned
 * through browser momentum and smooth scrolling.
 */
export function holdPageScroll(targetY?: number) {
  acquireStyles();
  // Global stylesheet enables smooth scrolling; the lock must snap.
  if (targetY !== undefined) window.scrollTo({ top: targetY, behavior: "instant" });

  const block = (event: Event) => event.preventDefault();
  const blockKeys = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    // Space activates a focused button rather than scrolling.
    if (event.key === " " && target?.closest("button, summary")) return;
    if (SCROLL_KEYS.has(event.key)) event.preventDefault();
  };
  window.addEventListener("wheel", block, { passive: false });
  window.addEventListener("touchmove", block, { passive: false });
  window.addEventListener("keydown", blockKeys);
  // Anchor links, focus moves and scroll restoration ignore overflow: hidden.
  const stay = () => {
    if (targetY !== undefined && Math.abs(window.scrollY - targetY) > 1) window.scrollTo({ top: targetY, behavior: "instant" });
  };
  window.addEventListener("scroll", stay, { passive: true });
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    window.removeEventListener("wheel", block);
    window.removeEventListener("touchmove", block);
    window.removeEventListener("keydown", blockKeys);
    window.removeEventListener("scroll", stay);
    releaseStyles();
    if (targetY !== undefined) window.scrollTo({ top: targetY, behavior: "instant" });
  };
}
