// Instanced ASCII character vertex shader.
// Each instance owns its glyph, color, opacity, layer and entrance start time.
export const asciiVert = /* glsl */ `
  attribute vec3 aPos;
  attribute float aChar;
  attribute vec3 aColor;
  attribute float aSeed;
  attribute float aLayer;
  attribute float aStart;

  uniform float uProgress;
  uniform float uScroll;
  uniform float uHiddenLayer;
  uniform vec2 uMouse;
  uniform float uMouseStrength;
  uniform float uMouseRadius;
  uniform float uMousePush;
  uniform float uRadarAngle;
  uniform float uRadarWidth;
  uniform float uGlitch;
  uniform float uGlitchAmount;
  uniform float uCellW;
  uniform float uCellH;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vOpacity;
  varying float vBright;
  varying float vChar;

  float rand(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

  void main() {
    vUv = uv;
    vChar = aChar;

    // Entrance: each glyph fades/scales in inside its layer window.
    float appear = smoothstep(aStart, aStart + 0.16, uProgress);

    // Scattered start position, collapses to exact coordinates at rest.
    float angle = rand(aSeed * 6.2831) * 6.2831853;
    float radius = 12.0 + rand(aSeed * 78.233) * 46.0;
    vec2 scatter = vec2(cos(angle), sin(angle)) * (1.0 - appear) * radius;

    // Subtle mouse displacement with smooth return.
    vec2 d = aPos.xy - uMouse;
    float dist = length(d);
    float falloff = smoothstep(uMouseRadius, 0.0, dist) * uMouseStrength;
    vec2 push = normalize(d + 0.0001) * falloff * uMousePush;

    // Localized glitch for a small deterministic subset.
    float group = step(0.965, rand(aSeed * 3.17));
    float gx = (rand(aSeed * 9.1) - 0.5) * uGlitchAmount * group * uGlitch;

    // Scroll depth separation.
    float zOffset = aLayer * uScroll * 7.0;

    // The readable label layer is rendered as real DOM text instead.
    float hidden = step(uHiddenLayer - 0.5, aLayer) * step(aLayer, uHiddenLayer + 0.5);

    vec3 local = vec3(position.x * uCellW * mix(0.4, 1.0, appear),
                      position.y * uCellH * mix(0.4, 1.0, appear),
                      0.0) * (1.0 - hidden);

    vec3 world = vec3(aPos.x + scatter.x + push.x + gx, aPos.y + scatter.y + push.y, aPos.z + zOffset);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(world + local, 1.0);

    // Brightness: mouse proximity + rotating radar sweep.
    float radar = 0.0;
    if (uRadarWidth > 0.0) {
      float ang = atan(aPos.y, aPos.x);
      float diff = abs(mod(ang - uRadarAngle + 3.14159265, 6.2831853) - 3.14159265);
      radar = smoothstep(uRadarWidth, 0.0, diff) * 0.85;
    }

    vBright = falloff * 0.9 + radar + appear * 0.05;
    vColor = aColor;

    // Peripheral layers fade as the hero scrolls away.
    float fade = 1.0 - uScroll * clamp(aLayer * 0.09, 0.0, 0.85);
    vOpacity = appear * fade * (1.0 - hidden);
  }
`;
