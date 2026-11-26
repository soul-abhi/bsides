"use client";

import { type CSSProperties } from "react";
import { SKULL_COLUMNS, SKULL_HINGE, SKULL_ROWS, renderSkull, splitSkull } from "@/lib/skull-ascii";

const STILL = splitSkull(renderSkull());
const CHARACTER_WIDTH = 8.4;
const ROW_HEIGHT = 15.8;
const ART_WIDTH = SKULL_COLUMNS * CHARACTER_WIDTH;
const ART_HEIGHT = SKULL_ROWS * ROW_HEIGHT;
const SPECIMEN_STYLE = {
  "--skull-hinge-x": `${SKULL_HINGE.x}%`,
  "--skull-hinge-y": `${SKULL_HINGE.y}%`,
} as CSSProperties;

function textRows(layer: string) {
  return layer.split("\n").map((row, index) => (
    <tspan key={index} x="0" y={16 + index * ROW_HEIGHT} textLength={ART_WIDTH} lengthAdjust="spacingAndGlyphs">
      {row}
    </tspan>
  ));
}

export function SkullSigil({ compact = false }: { compact?: boolean }) {
  return (
    <div style={SPECIMEN_STYLE} className={`skull-sigil${compact ? " skull-sigil--compact" : ""}`}>
      <svg className="skull-ascii__viewport" viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`} width={ART_WIDTH} height={ART_HEIGHT} role="img" aria-label="ASCII skull - BSides Delhi 2027">
        <defs>
          <filter id="skull-glow-filter">
            <feGaussianBlur stdDeviation="1.5" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <text className="skull-ascii__layer skull-ascii__screen" aria-hidden="true" filter="url(#skull-glow-filter)">{textRows(STILL.body)}</text>
      </svg>
      <noscript><style>{`.skull-ascii__controls{display:none}`}</style></noscript>
    </div>
  );
}