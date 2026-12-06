// Central palette. Initial values from the BSides Delhi 2027 reference.
export const COLORS = {
  background: "#000000",
  primaryCrimson: "#D00000",
  brightRed: "#FF1818",
  darkRed: "#B50000",
  deepShadowRed: "#650000",
  primaryWhite: "#FFFFFF",
  secondaryWhite: "#E4E4E4",
  metallicGrey: "#989898",
  darkGrey: "#202020",
  binaryBackground: "#101010",
} as const;

export type ColorKey = keyof typeof COLORS;
