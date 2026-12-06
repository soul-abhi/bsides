import localFont from "next/font/local";
import type { CSSProperties } from "react";
import poster from "@/assets/ascii/hero-clean.json";

const posterFont = localFont({
  src: "../../fonts/DejaVuSansMono-ASCII.woff",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
});

const rows = poster.rows as [color: number, text: string][][];
const sizing = {
  "--hd-width-in-em": poster.columns * (1233 / 2048),
  "--hd-height-in-em": rows.length * 1.125,
} as CSSProperties;

const sceneMetrics = {
  "--ascii-columns": poster.columns,
  "--ascii-rows": rows.length,
} as CSSProperties;

export function AsciiHdRenderer({ motion }: { motion: boolean }) {
  return (
    <div className="ascii-hero__hd" style={sizing}>
      <div className={`ascii-hero__poster ${posterFont.className}`} aria-hidden="true"
        data-ascii-scene={motion ? "hd" : undefined} data-ascii-default-region={motion ? "poster" : undefined}
        style={motion ? sceneMetrics : undefined}>
        <pre className="ascii-hero__grid ascii-hero__source">
          <span data-ascii-text="">{rows.flatMap((runs, row) => {
            let length = 0;
            const content = runs.map(([color, text], run) => {
              length += text.length;
              return <span key={`${row}:${run}`} style={{ color: poster.palette[color] }}>{text}</span>;
            });
            const padding = " ".repeat(poster.columns - length);
            return [...content, row < rows.length - 1 ? `${padding}\n` : padding];
          })}</span><span className="ascii-hero__year"><span>2</span><span>0</span><span>2</span><span>7</span></span>
        </pre>
      </div>
    </div>
  );
}
