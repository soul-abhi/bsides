import type { AsciiVariant } from "./asciiTypes";

// CSS chooses the grid before hydration; motion reads that same choice after resizes.
export const asciiVariants: readonly AsciiVariant[] = ["master", "desktop", "tablet", "mobile"];

export function visibleAsciiScene(hero: HTMLElement) {
  return Array.from(hero.querySelectorAll<HTMLElement>("[data-ascii-scene]"))
    .find((scene) => scene.getClientRects().length > 0);
}
