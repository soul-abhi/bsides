// Interactive Morse rain configuration. Tuning the effect only requires editing
// these values; the engine in components/AsciiHero/morseRainEngine.ts reads them.

export interface MorseToken {
  readonly letter: string;
  readonly morse: string;
}

// The only message the rain transmits. Order is significant: every packet must
// decode to HACKER, top to bottom.
export const MORSE_MESSAGE: readonly MorseToken[] = [
  { letter: "H", morse: "...." },
  { letter: "A", morse: ".-" },
  { letter: "C", morse: "-.-." },
  { letter: "K", morse: "-.-" },
  { letter: "E", morse: "." },
  { letter: "R", morse: ".-." },
] as const;

export interface MorseLayoutProfile {
  readonly minWidth: number;
  readonly columnSpacing: number;
  readonly lineHeight: number;
  readonly morseFontSize: number;
  readonly decodedFontSize: number;
  readonly interactionRadius: number;
  readonly maxColumns: number;
}

export const MORSE_RAIN_CONFIG = {
  palette: {
    inactive: "#242424",
    muted: "#454545",
    active: "#777777",
    decoded: "#D8D8D8",
    crimson: "#831F25",
    crimsonActive: "#B63840",
  },

  motion: {
    speedMin: 18, // pixels per second
    speedMax: 90,
    idleColumnRatio: 0.28, // share of columns allowed to pause now and then
    idleChance: 0.55,
    idleDurationMin: 0.8, // seconds
    idleDurationMax: 2.4,
    idleIntervalMin: 4,
    idleIntervalMax: 9,
  },

  interaction: {
    decodeTau: 0.085, // seconds; ~200ms to read as decoded
    reencodeTau: 0.16, // seconds; ~480ms back to Morse
    stagger: 0.035, // per-token delay so a packet resolves top to bottom
    minInfluence: 0.015,
  },

  rendering: {
    fadeInSeconds: 0.8,
    accentRatio: 0.12, // 8-15% crimson transmissions
    artMinimumOpacity: 0.08,
    mobileArtMinimumOpacity: 0.14,
    artFadeWidthFraction: 0.1,
    maxDpr: 2,
    mobileMaxDpr: 1.5,
    gapInLineHeights: 2.2,
    edgeFadeInLineHeights: 2.5,
  },

  // First profile whose minWidth is <= the hero width wins.
  profiles: [
    {
      minWidth: 1440,
      columnSpacing: 44,
      lineHeight: 24,
      morseFontSize: 12,
      decodedFontSize: 15,
      interactionRadius: 175,
      maxColumns: 140,
    },
    {
      minWidth: 1024,
      columnSpacing: 40,
      lineHeight: 23,
      morseFontSize: 12,
      decodedFontSize: 15,
      interactionRadius: 150,
      maxColumns: 120,
    },
    {
      minWidth: 600,
      columnSpacing: 34,
      lineHeight: 20,
      morseFontSize: 10,
      decodedFontSize: 13,
      interactionRadius: 105,
      maxColumns: 80,
    },
    {
      minWidth: 0,
      columnSpacing: 30,
      lineHeight: 19,
      morseFontSize: 10,
      decodedFontSize: 13,
      interactionRadius: 90,
      maxColumns: 60,
    },
  ] as const,
} as const;
