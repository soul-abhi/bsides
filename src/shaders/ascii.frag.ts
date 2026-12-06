// Instanced ASCII character fragment shader.
export const asciiFrag = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uCols;
  uniform float uRows;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vOpacity;
  varying float vBright;
  varying float vChar;

  void main() {
    float col = mod(vChar, uCols);
    float row = floor(vChar / uCols);

    // The atlas stores white glyphs on black, so the red channel is coverage.
    vec2 uv = vec2((col + vUv.x) / uCols, (row + (1.0 - vUv.y)) / uRows);
    // Gain compensates for minifying the atlas glyph to roughly 3 device pixels.
    float coverage = min(1.0, texture2D(uAtlas, uv).r * 1.22);

    if (coverage < 0.02) discard;

    vec3 color = vColor * (1.0 + vBright);
    gl_FragColor = vec4(color, coverage * vOpacity);

    #include <colorspace_fragment>
  }
`;
