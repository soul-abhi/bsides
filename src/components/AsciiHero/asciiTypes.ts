export interface AsciiCell {
  x: number;
  y: number;
  char: string;
  color: string;
  region: string;
  brightness: number;
  animatable: boolean;
}

export type AsciiRun = readonly [start: number, length: number, key: string];
export type AsciiEffect = "orbit" | "contour" | "highlight" | "texture" | "pulse";
export type AsciiVariant = "master" | "desktop" | "tablet" | "mobile";

export interface AsciiOverride {
  cell: Readonly<AsciiCell>;
  char?: string;
  brightness: number;
}
