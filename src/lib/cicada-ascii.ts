export const CICADA_ART = `.........                                                            ...
      .-=====------==+**++=-:.               :=++*#*=:               ..-=+++++====---===-++=:
     ...:-=.  :++-:.  ..::::::+**+:.       :+*+:...:-+-.       .:-===---... ...:-=-:.=+. ..:+=:
      .:::: . :-:  ...::--:.-=+**++*#+=:.  .-+-.-. .:.    .:===-::--=-. ...::--:.   .==..==-:.
     :-::--::...:-:...:---:.::=+=-=+*#%#*+--+*+++-=+:::-=+++=----::::::::--:--:...  :*#**=*+:
     .:==-:-==::=-. ..:-:...--::::-=**+=::=*#*+=:...:-++-::==----::-=+=-.:::....  :=*+*#*=:.
         .--.-+-:.  :=+-..-==+++=-:..:.. -++-. .-  :-:...::...:---==+=--=+**=. .:=##+::.
           :=-:-=-.:-+-.-.:-:..::.       .:++::=+.-*-.  .:.   .-.  :-==::-=...:+#%%#+.
            .-++--+=:..---*==-.           -*#=::..::.              =*#+-==::..=+*+-.
                ..    .:==-:::.           :++:..:...               -*+:-++-:.
                    .-*-: .=*+-           .=+:..  ..               =*-  .=#*=.
                    -*=:-===:             .=+. .. ..              .==..-+*#+.
                    .=#*-:=-.             .=+.  .  -.             :=-. :*%#=.
                      :+*=-=:..:.          =+:  .                :*#=:-**-.
                        .:=-. .:.::.       -*- .:             .:-====-:.
                                           .==  .
                                            :==..
                                             :+-
                                             .-+:
                                               :+:`;

const source = CICADA_ART.split("\n");
const PADDING_X = 3;
const PADDING_Y = 1;
export const CICADA_COLUMNS = Math.max(...source.map(row => row.length)) + PADDING_X * 2;
export const CICADA_ROWS = source.length + PADDING_Y * 2;
export const CICADA_HINGE = {
  x: (45 + PADDING_X) / CICADA_COLUMNS * 100,
  y: (5 + PADDING_Y) / CICADA_ROWS * 100,
};

const empty = " ".repeat(CICADA_COLUMNS);
const original = [empty, ...source.map(row => " ".repeat(PADDING_X) + row.padEnd(CICADA_COLUMNS - PADDING_X)), empty].join("\n");
const shades = ".:-=+*#%@";

// Keep the pasted glyphs and spacing intact; only the two outer wings move.
const cells = Array.from(original, (glyph, index) => {
  const row = Math.floor(index / (CICADA_COLUMNS + 1));
  const column = index % (CICADA_COLUMNS + 1);
  const wing = row <= 10 + PADDING_Y && (column < 40 + PADDING_X || column > 53 + PADDING_X);
  return { glyph, shade: shades.indexOf(glyph), row, column, part: wing ? column < 45 + PADDING_X ? "leftWing" : "rightWing" : "body" };
});

export type CicadaFrame = {
  time?: number;
  pulse?: number;
  pointer?: { x: number; y: number } | null;
  code?: boolean;
};

export function renderCicada({ time = 0, pulse = 0, pointer = null, code = false }: CicadaFrame = {}): string {
  if (!time && !pulse && !pointer && !code) return original;
  const scanColumn = time * 10 % (CICADA_COLUMNS + 16) - 8;
  const pulseLight = Math.round(Math.min(1, Math.max(0, pulse)) * 2);

  return cells.map(({ glyph, shade, row, column }) => {
    if (shade < 0) return glyph;
    const seed = (column * 7 + row * 13) % 17;
    if (code) return (seed + Math.floor(time * 2)) % 3 === 0 ? ":" : (seed + Math.floor(time)) % 2 ? "1" : "0";
    const scan = time > 0 && Math.abs(column - scanColumn) < 3;
    const distance = pointer ? Math.hypot(column / CICADA_COLUMNS - pointer.x, (row / CICADA_ROWS - pointer.y) * 0.5) : 1;
    const light = (scan ? 1 : 0) + (distance < 0.13 ? 1 : 0) + pulseLight;
    return shades[Math.min(shades.length - 1, shade + light)];
  }).join("");
}

export function splitCicada(frame: string) {
  const layers = { body: "", leftWing: "", rightWing: "" };
  for (const [index, cell] of cells.entries()) {
    const glyph = frame[index];
    layers.body += glyph === "\n" || cell.part === "body" ? glyph : " ";
    layers.leftWing += glyph === "\n" || cell.part === "leftWing" ? glyph : " ";
    layers.rightWing += glyph === "\n" || cell.part === "rightWing" ? glyph : " ";
  }
  return layers;
}
