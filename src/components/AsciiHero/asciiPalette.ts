export const equalDensityGlyph: Readonly<Record<string, string>> = {
  "@": "#", "#": "%", "8": "O", O: "0", x: "X", "+": "*", ":": ";", ".": ",",
};

// Runs of the same color can share a span even across a gap of real spaces.
export function textRuns(width: number, cells: Iterable<{ x: number; char: string; color: string }>) {
  const runs: { text: string; color?: string }[] = [];
  let end = 0;
  for (const { x, char, color } of cells) {
    const gap = " ".repeat(x - end);
    const last = runs.at(-1);
    if (last?.color === color) {
      last.text += gap + char;
    } else {
      if (gap) runs.push({ text: gap });
      runs.push({ text: char, color });
    }
    end = x + char.length;
  }
  if (end < width) runs.push({ text: " ".repeat(width - end) });
  return runs;
}
