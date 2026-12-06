import { readFileSync } from "node:fs";
import { join } from "node:path";
import palette from "../../../ASCII assets/bsides-delhi-ascii.json";
import styles from "./AsciiFallback.module.css";

const gridPath = join(process.cwd(), "ASCII assets", "bsides-delhi-ascii.txt");
const grid = readFileSync(gridPath, "utf8").replace(/\r?\n$/, "").split(/\r?\n/);

if (grid.length !== palette.rows || grid.some((row) => row.length > palette.columns || /[^ -~]/.test(row))) {
  throw new Error(`The hero artwork must have ${palette.rows} rows of up to ${palette.columns} ASCII characters.`);
}

/**
 * Server-rendered, per-character colored HTML grid.
 * Used before WebGL takes over and whenever JavaScript or WebGL is unavailable.
 */
export function AsciiFallback() {
  return (
    <pre className={styles.grid} aria-hidden="true">
      {grid.map((line, row) => {
        let column = 0;
        const padded = line.padEnd(palette.columns);
        return (
          <span className={styles.row} key={row}>
            {palette.lines[row].map(([color, originalRun]) => {
              const start = column;
              column += originalRun.length;
              const text = padded.slice(start, column);
              return text.trim() ? (
                <span key={start} style={{ color: color === palette.background ? undefined : color }}>{text}</span>
              ) : (
                text
              );
            })}
          </span>
        );
      })}
    </pre>
  );
}
