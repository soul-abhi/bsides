# BSides Delhi 2027 — colored ASCII reconstruction

- `bsides-delhi-website.html`: standalone responsive web artwork, real text and CSS colors, with manually restored readable labels. Open in a browser. No image, canvas, JS or external asset required.
- `bsides-delhi-ascii.html`: pure character grid with per-run hexadecimal colors.
- `bsides-delhi-ascii.json`: 209 columns × 125 rows. Each `lines` entry is an array of `[hexColor, text]` runs. Preserve spaces, line height and monospace metrics; useful in React/Three.js or custom terminal renderers.
- `bsides-delhi-ansi.txt`: truecolor ANSI terminal output, intended for a black background. Run `cat bsides-delhi-ansi.txt` in a truecolor terminal at least 209 columns wide. Zoom out if necessary.
- `bsides-delhi-ascii.txt`: plain uncolored ASCII.
- `*-preview.png`: previews rendered from generated text, not original artwork.

## Regenerate
`pip install pillow numpy`

`python generate_ascii.py /path/to/source.webp --out ascii-output`

The generator uses a local DejaVu Sans Mono font by default; use `--font` if installed elsewhere. The website overlay builder is specific to the reference composition. Copy it into the generated folder and run it there to re-create the labels. The original image is not included.

This is a visual reconstruction, not a recovery of the original character sequence. Colors are extracted by fitting glyphs to the source, quantized to 8-channel steps. Browser fonts may vary; DejaVu Sans Mono is preferred.
