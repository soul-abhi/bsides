import {
  MORSE_MESSAGE,
  MORSE_RAIN_CONFIG,
  type MorseLayoutProfile,
} from "@/config/morse-rain.config";
import { observeMotionVisibility } from "@/lib/motion-visibility";

type Rgb = readonly [number, number, number];

interface Packet {
  y: number;
  decode: number;
  influence: number;
}

interface Column {
  x: number;
  speed: number;
  opacity: number;
  accent: boolean;
  canIdle: boolean;
  idleUntil: number;
  nextIdleCheck: number;
  packets: Packet[];
}

interface ArtRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface MorseRainController {
  start(): void;
  destroy(): void;
}

const RAMP_STEPS = 16;
const TOKEN_COUNT = MORSE_MESSAGE.length;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(value: number) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function hash(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function buildRamp(from: Rgb, to: Rgb) {
  return Array.from({ length: RAMP_STEPS }, (_, index) => {
    const t = index / (RAMP_STEPS - 1);
    const r = Math.round(from[0] + (to[0] - from[0]) * t);
    const g = Math.round(from[1] + (to[1] - from[1]) * t);
    const b = Math.round(from[2] + (to[2] - from[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  });
}

function rampLevel(value: number) {
  return Math.round(clamp(value, 0, 1) * (RAMP_STEPS - 1));
}

function pickProfile(width: number): MorseLayoutProfile {
  for (const profile of MORSE_RAIN_CONFIG.profiles) {
    if (width >= profile.minWidth) return profile;
  }
  return MORSE_RAIN_CONFIG.profiles[MORSE_RAIN_CONFIG.profiles.length - 1];
}

const NOOP_CONTROLLER: MorseRainController = { start() {}, destroy() {} };

class MorseRain {
  private readonly ctx: CanvasRenderingContext2D;

  private width = 1;
  private height = 1;
  private dpr = 1;
  private profile: MorseLayoutProfile = pickProfile(1024);

  private lineHeight = 20;
  private packetHeight = 120;
  private spacer = 160;
  private artMargin = 120;
  private artMinOpacity = 0.08;
  private fontFamily = "monospace";
  private morseFont = "";
  private decodedFont = "";

  private readonly encodedRamp: string[];
  private readonly accentEncodedRamp: string[];
  private readonly decodedRamp: string[];
  private readonly accentDecodedRamp: string[];
  private readonly flickerGlyphs = MORSE_MESSAGE.map((token) =>
    token.morse.replaceAll(".", "·"),
  );

  private columns: Column[] = [];
  private art: ArtRect | null = null;
  private pointer = { x: 0, y: 0, active: false };

  private clock = 0;
  private fade = 0;
  private visible = false;
  private started = false;
  private destroyed = false;
  private loopId = 0;
  private lastFrameTime = 0;

  private resizeObserver: ResizeObserver | null = null;
  private stopVisibility: (() => void) | null = null;
  private readonly reducedMotionQuery: MediaQueryList;
  private reducedMotion: boolean;

  private readonly handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" && event.buttons === 0) {
      this.pointer.active = false;
      return;
    }
    const rect = this.hero.getBoundingClientRect();
    this.pointer.x = event.clientX - rect.left;
    this.pointer.y = event.clientY - rect.top;
    this.pointer.active = true;
  };

  private readonly handlePointerLeave = () => {
    this.pointer.active = false;
  };

  private readonly handlePointerUp = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") this.pointer.active = false;
  };

  private readonly handleReducedMotionChange = () => {
    this.reducedMotion = this.reducedMotionQuery.matches;
    this.fade = 1;
    this.syncLoop();
  };

  private readonly frame = (timestamp: number) => {
    this.loopId = 0;
    if (this.destroyed || !this.visible || this.reducedMotion) return;

    const delta = this.lastFrameTime === 0 ? 0 : Math.min((timestamp - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = timestamp;
    this.update(delta);
    this.render();
    this.loopId = requestAnimationFrame(this.frame);
  };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly hero: HTMLElement,
    ctx: CanvasRenderingContext2D,
  ) {
    this.ctx = ctx;
    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotion = this.reducedMotionQuery.matches;

    const palette = MORSE_RAIN_CONFIG.palette;
    const muted = hexToRgb(palette.muted);
    const active = hexToRgb(palette.active);
    const crimson = hexToRgb(palette.crimson);
    const crimsonActive = hexToRgb(palette.crimsonActive);

    this.encodedRamp = buildRamp(muted, active);
    this.accentEncodedRamp = buildRamp(crimson, crimsonActive);
    this.decodedRamp = buildRamp(hexToRgb("#8f8f8f"), hexToRgb(palette.decoded));
    this.accentDecodedRamp = buildRamp(hexToRgb("#7a1a20"), crimsonActive);
  }

  start() {
    if (this.started || this.destroyed) return;
    this.started = true;

    this.fontFamily = getComputedStyle(this.canvas).fontFamily || "monospace";
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.hero);

    this.hero.addEventListener("pointermove", this.handlePointerMove, { passive: true });
    this.hero.addEventListener("pointerleave", this.handlePointerLeave);
    this.hero.addEventListener("pointerup", this.handlePointerUp);
    this.hero.addEventListener("pointercancel", this.handlePointerLeave);
    window.addEventListener("blur", this.handlePointerLeave);

    this.reducedMotionQuery.addEventListener("change", this.handleReducedMotionChange);

    this.stopVisibility = observeMotionVisibility(this.hero, (visible) => {
      this.visible = visible;
      this.syncLoop();
    });

    document.fonts.ready.then(() => {
      if (!this.destroyed) this.refreshArtRect();
    });
  }

  destroy() {
    this.destroyed = true;
    this.stopLoop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.stopVisibility?.();
    this.stopVisibility = null;

    this.hero.removeEventListener("pointermove", this.handlePointerMove);
    this.hero.removeEventListener("pointerleave", this.handlePointerLeave);
    this.hero.removeEventListener("pointerup", this.handlePointerUp);
    this.hero.removeEventListener("pointercancel", this.handlePointerLeave);
    window.removeEventListener("blur", this.handlePointerLeave);
    this.reducedMotionQuery.removeEventListener("change", this.handleReducedMotionChange);

    this.columns = [];
  }

  private syncLoop() {
    if (this.reducedMotion) {
      this.stopLoop();
      if (this.visible) this.drawStatic();
      return;
    }
    if (this.visible) this.startLoop();
    else this.stopLoop();
  }

  private startLoop() {
    if (this.loopId || this.destroyed) return;
    this.lastFrameTime = 0;
    this.loopId = requestAnimationFrame(this.frame);
  }

  private stopLoop() {
    if (this.loopId) cancelAnimationFrame(this.loopId);
    this.loopId = 0;
    this.lastFrameTime = 0;
  }

  private resize() {
    const rect = this.hero.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.profile = pickProfile(this.width);
    const rendering = MORSE_RAIN_CONFIG.rendering;
    this.dpr = Math.min(
      window.devicePixelRatio || 1,
      this.width < 600 ? rendering.mobileMaxDpr : rendering.maxDpr,
    );

    this.canvas.width = Math.max(1, Math.round(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";

    this.lineHeight = this.profile.lineHeight;
    this.packetHeight = TOKEN_COUNT * this.lineHeight;
    this.spacer = this.packetHeight + this.lineHeight * rendering.gapInLineHeights;
    this.morseFont = `400 ${this.profile.morseFontSize}px ${this.fontFamily}`;
    this.decodedFont = `500 ${this.profile.decodedFontSize}px ${this.fontFamily}`;
    this.artMargin = Math.min(170, Math.max(90, this.width * rendering.artFadeWidthFraction));
    this.artMinOpacity =
      this.width < 600 ? rendering.mobileArtMinimumOpacity : rendering.artMinimumOpacity;

    this.refreshArtRect();
    this.buildColumns();

    if (this.reducedMotion && this.visible) this.drawStatic();
  }

  private refreshArtRect() {
    // `.ascii-hero__hd` is a stretched grid cell; the poster is the artwork box.
    const element = this.hero.querySelector<HTMLElement>(".ascii-hero__poster, .ascii-hero__field");
    if (!element) {
      this.art = null;
      return;
    }
    const heroRect = this.hero.getBoundingClientRect();
    const artRect = element.getBoundingClientRect();
    if (artRect.width <= 0 || artRect.height <= 0) {
      this.art = null;
      return;
    }
    this.art = {
      left: artRect.left - heroRect.left,
      top: artRect.top - heroRect.top,
      right: artRect.right - heroRect.left,
      bottom: artRect.bottom - heroRect.top,
    };
  }

  private buildColumns() {
    const { motion, rendering } = MORSE_RAIN_CONFIG;
    const count = clamp(
      Math.round(this.width / this.profile.columnSpacing),
      6,
      this.profile.maxColumns,
    );
    const packetCount = Math.ceil((this.height + this.spacer * 2) / this.spacer) + 1;

    this.columns = Array.from({ length: count }, (_, index) => {
      const seed = index + 1;
      const phase = hash(seed * 4.19);

      return {
        x: ((index + 0.5) * this.width) / count,
        speed:
          motion.speedMin +
          (motion.speedMax - motion.speedMin) * Math.pow(hash(seed * 3.73), 1.35),
        opacity: 0.65 + hash(seed * 2.11) * 0.35,
        accent: hash(seed * 1.37) < rendering.accentRatio,
        canIdle: hash(seed * 5.41) < motion.idleColumnRatio,
        idleUntil: 0,
        nextIdleCheck: hash(seed * 6.17) * motion.idleIntervalMax,
        packets: Array.from({ length: packetCount }, (_, packetIndex) => ({
          y: -this.spacer + packetIndex * this.spacer + phase * this.spacer,
          decode: 0,
          influence: 0,
        })),
      };
    });
  }

  private influence(x: number, centerY: number) {
    const radius = this.profile.interactionRadius;
    const distance = Math.hypot(this.pointer.x - x, this.pointer.y - centerY);
    const raw = 1 - distance / radius;
    const min = MORSE_RAIN_CONFIG.interaction.minInfluence;
    if (raw <= min) return 0;
    return smoothstep((raw - min) / (1 - min));
  }

  private update(delta: number) {
    const { motion, interaction, rendering } = MORSE_RAIN_CONFIG;
    this.clock += delta;
    this.fade = Math.min(1, this.fade + delta / rendering.fadeInSeconds);

    for (const column of this.columns) {
      let moving = true;
      if (column.canIdle) {
        if (this.clock < column.idleUntil) {
          moving = false;
        } else if (this.clock >= column.nextIdleCheck) {
          column.nextIdleCheck =
            this.clock +
            motion.idleIntervalMin +
            Math.random() * (motion.idleIntervalMax - motion.idleIntervalMin);
          if (Math.random() < motion.idleChance) {
            column.idleUntil =
              this.clock +
              motion.idleDurationMin +
              Math.random() * (motion.idleDurationMax - motion.idleDurationMin);
            moving = false;
          }
        }
      }

      const shift = moving ? column.speed * delta : 0;

      for (const packet of column.packets) {
        packet.influence = this.pointer.active
          ? this.influence(column.x, packet.y + this.packetHeight / 2)
          : 0;

        const tau =
          packet.influence > packet.decode ? interaction.decodeTau : interaction.reencodeTau;
        packet.decode += (packet.influence - packet.decode) * (1 - Math.exp(-delta / tau));

        packet.y += shift;
        if (packet.y > this.height + this.lineHeight) {
          packet.y -= this.spacer * column.packets.length;
          packet.decode = 0;
        }
      }
    }
  }

  private attenuation(x: number, y: number) {
    const art = this.art;
    if (!art) return 1;

    const dx = Math.max(art.left - x, 0, x - art.right);
    const dy = Math.max(art.top - y, 0, y - art.bottom);
    if (dx === 0 && dy === 0) return this.artMinOpacity;

    const t = clamp(Math.hypot(dx, dy) / this.artMargin, 0, 1);
    return this.artMinOpacity + (1 - this.artMinOpacity) * smoothstep(t);
  }

  private edgeFade(y: number) {
    const span = this.lineHeight * MORSE_RAIN_CONFIG.rendering.edgeFadeInLineHeights;
    return clamp(y / span, 0, 1) * clamp((this.height - y) / span, 0, 1);
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    let currentFont = "";

    this.columns.forEach((column, columnIndex) => {
      for (const packet of column.packets) {
        if (
          packet.y > this.height + this.lineHeight ||
          packet.y + this.packetHeight < -this.lineHeight
        ) {
          continue;
        }

        for (let tokenIndex = 0; tokenIndex < TOKEN_COUNT; tokenIndex++) {
          const centerY = packet.y + tokenIndex * this.lineHeight + this.lineHeight / 2;
          if (centerY < -this.lineHeight || centerY > this.height + this.lineHeight) continue;

          const edge = this.edgeFade(centerY);
          if (edge <= 0.01) continue;

          const attenuation = this.attenuation(column.x, centerY);
          if (attenuation <= 0.01) continue;

          // Stagger tokens slightly so a packet resolves from H toward R.
          const shift = tokenIndex * MORSE_RAIN_CONFIG.interaction.stagger;
          const local = clamp(
            (packet.decode - shift) / (1 - shift * (TOKEN_COUNT - 1)),
            0,
            1,
          );

          const dip = 1 - 0.35 * clamp(1 - Math.abs(local - 0.5) / 0.18, 0, 1);
          const alpha = column.opacity * edge * attenuation * this.fade * dip;
          if (alpha <= 0.01) continue;

          const trail = 0.35 + 0.65 * (tokenIndex / (TOKEN_COUNT - 1));
          ctx.globalAlpha = alpha;

          if (local < 0.5) {
            const brightness = clamp(packet.influence * 0.6 + trail, 0, 1);
            const ramp = column.accent ? this.accentEncodedRamp : this.encodedRamp;
            ctx.fillStyle = ramp[rampLevel(brightness)];
            if (currentFont !== this.morseFont) {
              ctx.font = this.morseFont;
              currentFont = this.morseFont;
            }
            const flickering = local > 0.3 && local < 0.5;
            const text =
              flickering && Math.floor(this.clock * 26 + tokenIndex + columnIndex) % 2 === 0
                ? this.flickerGlyphs[tokenIndex]
                : MORSE_MESSAGE[tokenIndex].morse;
            ctx.fillText(text, column.x, centerY);
          } else {
            const ramp = column.accent ? this.accentDecodedRamp : this.decodedRamp;
            ctx.fillStyle = ramp[rampLevel((local - 0.5) / 0.5)];
            if (currentFont !== this.decodedFont) {
              ctx.font = this.decodedFont;
              currentFont = this.decodedFont;
            }
            ctx.fillText(MORSE_MESSAGE[tokenIndex].letter, column.x, centerY);
          }
        }
      }
    });

    ctx.globalAlpha = 1;
  }

  private drawStatic() {
    this.fade = 1;
    this.pointer.active = false;
    for (const column of this.columns) {
      for (const packet of column.packets) {
        packet.decode = 0;
        packet.influence = 0;
      }
    }
    this.render();
  }
}

export function createMorseRain(
  canvas: HTMLCanvasElement,
  hero: HTMLElement,
): MorseRainController {
  const ctx = canvas.getContext("2d");
  if (!ctx) return NOOP_CONTROLLER;
  return new MorseRain(canvas, hero, ctx);
}
