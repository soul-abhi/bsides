import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import colors from "@/assets/ascii/hero-colors.json";
import regions from "@/assets/ascii/hero-regions.json";
import metadata from "@/assets/ascii/hero-metadata.json";
import { textRuns } from "./asciiPalette";
import { asciiVariants } from "./asciiResponsive";
import type { AsciiRun, AsciiVariant } from "./asciiTypes";

const artworks = {
  master: () => readFileSync(join(process.cwd(), "src/assets/ascii/hero-master.txt"), "ascii"),
  desktop: () => readFileSync(join(process.cwd(), "src/assets/ascii/hero-desktop.txt"), "ascii"),
  tablet: () => readFileSync(join(process.cwd(), "src/assets/ascii/hero-tablet.txt"), "ascii"),
  mobile: () => readFileSync(join(process.cwd(), "src/assets/ascii/hero-mobile.txt"), "ascii"),
} satisfies Record<AsciiVariant, () => string>;

type YearBox = { left: number; top: number; width: number; height: number };

// The handwritten year sits in the artwork; overlay readable red type in the
// same box so it stays crisp at every scene size.
function yearBox(variant: AsciiVariant): YearBox {
  const regionRows = regions.variants[variant] as unknown as [number, number, string][][];
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = -1;
  let maxY = -1;
  regionRows.forEach((runs, y) => {
    for (const [start, length, region] of runs) {
      if (region !== "year") continue;
      minX = Math.min(minX, start);
      maxX = Math.max(maxX, start + length - 1);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  });
  const metrics = metadata.variants[variant];
  return {
    left: minX / metrics.columns,
    top: minY / metrics.rows,
    width: (maxX - minX + 1) / metrics.columns,
    height: (maxY - minY + 1) / metrics.rows,
  };
}

export function AsciiRenderer({ motion }: { motion: boolean }) {
  const palette: Record<string, string> = colors.palette;

  return asciiVariants.map((name) => {
    const { columns, rows, boundaryOrder } = metadata.variants[name];
    const lines = artworks[name]().split("\n").slice(0, rows);
    const colorRows = colors.variants[name] as unknown as AsciiRun[][];
    const year = yearBox(name);
    const scale = {
      "--ascii-columns": columns,
      "--ascii-rows": rows,
      "--ascii-advance": metadata.advance,
      "--ascii-pitch": metadata.pitch,
    } as CSSProperties;

    return (
      <div className="ascii-hero__scene" key={name} data-ascii-scene={name} style={scale}
        data-ascii-regions={motion ? JSON.stringify(regions.variants[name]) : undefined}
        data-ascii-boundary={motion ? boundaryOrder.join(",") : undefined}>
        <pre className="ascii-hero__grid ascii-hero__source" aria-hidden="true">
          <span data-ascii-text="">{lines.flatMap((line, y) => {
            const runs = colorRows[y].map(([x, length, key]) => ({ x, char: line.slice(x, x + length), color: palette[key] }));
            const rendered = textRuns(columns, runs).map(({ text, color }, i) => (
              color ? <span key={`${y}:${i}`} style={{ color }}>{text}</span> : text
            ));
            return y < rows - 1 ? [...rendered, "\n"] : rendered;
          })}</span>
        </pre>
        {!motion && (
          <span
            className="ascii-hero__year ascii-hero__year--traced"
            aria-hidden="true"
            style={{
              left: `${year.left * 100}%`,
              top: `${year.top * 100}%`,
              width: `${year.width * 100}%`,
              height: `${year.height * 100}%`,
              gap: "0.08em",
              fontSize: "3.2em",
            }}
          >
            <span>[</span><span>2</span><span>0</span><span>2</span><span>7</span><span>]</span>
          </span>
        )}
      </div>
    );
  });
}
