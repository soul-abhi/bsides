export function observeMotionVisibility(element: Element, onChange: (visible: boolean) => void) {
  let inView = false;
  const sync = () => onChange(inView && !document.hidden);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", sync);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    onChange(false);
  };
}
