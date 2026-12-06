import { cursorOverrides, type AsciiEffects } from "./asciiInteraction";
import { equalDensityGlyph, textRuns } from "./asciiPalette";
import { visibleAsciiScene } from "./asciiResponsive";
import type { AsciiCell, AsciiEffect, AsciiOverride, AsciiRun } from "./asciiTypes";

const INTRO_DURATION = 3200;
const AMBIENT_INTERVAL = 160;
const INTRO: Readonly<Record<string, [start: number, duration: number, axis: "x" | "y" | "center"]>> = {
  targeting_frame: [410, 1210, "center"],
  domed_monument: [960, 1000, "y"], india_gate: [900, 1040, "y"], qutub_minar: [1030, 970, "y"],
  river: [1330, 970, "y"],
  skull_forehead: [1300, 490, "y"], skull_silhouette: [1510, 1040, "y"], skull_shading: [1510, 1050, "y"],
  eye_sockets: [1580, 470, "y"], cheekbones: [1790, 490, "y"], nasal_cavity: [1910, 450, "y"],
  jaw: [2160, 460, "y"], teeth: [2470, 235, "y"],
  crosshair: [490, 1160, "center"],
  bsides: [2100, 840, "x"], signature_s: [2260, 640, "y"], delhi: [2800, 235, "x"], year: [3000, 200, "x"],
};

function readScene(scene: HTMLElement, effects: AsciiEffects) {
  const columns = Number(scene.style.getPropertyValue("--ascii-columns"));
  const rows = Number(scene.style.getPropertyValue("--ascii-rows"));
  const regionRows: AsciiRun[][] = JSON.parse(scene.dataset.asciiRegions ?? "[]");
  const boundaryOrder = scene.dataset.asciiBoundary?.split(",").map(Number) ?? [];
  const defaultRegion = scene.dataset.asciiDefaultRegion ?? "";
  const labels = new Map<number, string>();
  regionRows.forEach((runs, y) => {
    for (const [start, length, region] of runs) {
      for (let x = start; x < start + length; x++) labels.set(y * columns + x, region);
    }
  });

  const cells = new Map<number, Readonly<AsciiCell>>();
  const source = scene.querySelector("[data-ascii-text]");
  let x = 0;
  let y = 0;
  for (const node of source?.childNodes ?? []) {
    // React can leave comment delimiters between adjacent server-rendered text nodes.
    if (node.nodeType !== Node.TEXT_NODE && !(node instanceof HTMLElement)) continue;
    const text = node.textContent ?? "";
    const color = node instanceof HTMLElement ? node.style.color : "#fff";
    for (const char of text) {
      if (char === "\n") { x = 0; y++; continue; }
      if (char !== " ") {
        const offset = y * columns + x;
        const region = labels.get(offset) ?? defaultRegion;
        cells.set(offset, { x, y, char, color, region, animatable: Boolean(effects[region]), brightness: 1 });
      }
      x++;
    }
  }
  return { columns, rows, boundaryOrder, cells };
}

type Scene = ReturnType<typeof readScene>;

function makeTimeline({ cells, boundaryOrder, columns, rows }: Scene) {
  const bounds = new Map<string, { left: number; right: number; top: number; bottom: number }>();
  for (const { region, x, y } of cells.values()) {
    const area = bounds.get(region) ?? { left: x, right: x, top: y, bottom: y };
    area.left = Math.min(area.left, x);
    area.right = Math.max(area.right, x);
    area.top = Math.min(area.top, y);
    area.bottom = Math.max(area.bottom, y);
    bounds.set(region, area);
  }
  const contour = new Map(boundaryOrder.map((offset, i) => [offset, i / Math.max(1, boundaryOrder.length - 1)]));
  return Array.from(cells, ([offset, cell]) => {
    const { region, x, y, char } = cell;
    const position = contour.get(offset);
    if (position !== undefined) return { cell, at: 400 + position * 1100 };
    const [start, duration, axis] = INTRO[region] ?? [0, INTRO_DURATION, "y"];
    const area = bounds.get(region)!;
    const fromCenter = Math.hypot((x + 0.5) / columns - 0.5, (y + 0.5) / rows - 0.39);
    if (region === "crosshair" && char === "+") return { cell, at: 170 };
    const progress = axis === "x" ? (x - area.left) / Math.max(1, area.right - area.left)
      : axis === "y" ? (y - area.top) / Math.max(1, area.bottom - area.top)
        : Math.min(1, fromCenter * (region === "crosshair" ? 6 : 1.7));
    return { cell, at: start + progress * duration };
  }).sort((a, b) => a.at - b.at);
}

function introRenderer(scene: HTMLElement, data: Scene) {
  const pre = document.createElement("pre");
  pre.className = "ascii-hero__grid ascii-hero__intro";
  pre.setAttribute("aria-hidden", "true");
  const rows = Array.from({ length: data.rows }, (_, y) => {
    const row = document.createElement("span");
    pre.append(row);
    if (y < data.rows - 1) pre.append("\n");
    return row;
  });
  scene.append(pre);
  scene.dataset.asciiPlaying = "";
  const timeline = makeTimeline(data);
  const revealed = Array.from({ length: data.rows }, () => new Map<number, Readonly<AsciiCell>>());
  let index = 0;
  let lead: Readonly<AsciiCell> | undefined;

  return {
    draw(elapsed: number) {
      const dirty = new Set<number>();
      while (index < timeline.length && timeline[index].at <= elapsed) {
        const { cell } = timeline[index++];
        revealed[cell.y].set(cell.x, cell);
        dirty.add(cell.y);
        if (cell.region === "delhi_boundary") {
          if (lead) dirty.add(lead.y);
          lead = cell;
        }
      }
      if (elapsed >= 1500 && lead) { dirty.add(lead.y); lead = undefined; }
      for (const y of dirty) {
        const cells = Array.from(revealed[y].values()).sort((a, b) => a.x - b.x)
          .map((cell) => cell === lead ? { ...cell, color: "#ff4545" } : cell);
        const nodes = textRuns(data.columns, cells).map(({ text, color }) => {
          if (!color) return document.createTextNode(text);
          const span = document.createElement("span");
          span.style.color = color;
          span.textContent = text;
          return span;
        });
        rows[y].replaceChildren(...nodes);
      }
    },
    dispose() {
      pre.remove();
      delete scene.dataset.asciiPlaying;
    },
  };
}

function overrideRenderer(scene: HTMLElement, columns: number) {
  const layer = document.createElement("div");
  layer.className = "ascii-hero__overrides";
  layer.setAttribute("aria-hidden", "true");
  scene.append(layer);
  const nodes = new Map<number, HTMLSpanElement>();
  return {
    draw(overrides: AsciiOverride[]) {
      const next = new Set<number>();
      for (const override of overrides) {
        const { cell, char, brightness } = override;
        const offset = cell.y * columns + cell.x;
        next.add(offset);
        let span = nodes.get(offset);
        if (!span) {
          span = document.createElement("span");
          span.style.left = `${cell.x}ch`;
          span.style.top = `calc(${cell.y}em * var(--ascii-pitch))`;
          span.style.color = cell.color;
          layer.append(span);
          nodes.set(offset, span);
        }
        const glyph = char ?? cell.char;
        if (span.textContent !== glyph) span.textContent = glyph;
        span.style.filter = `brightness(${(brightness * cell.brightness).toFixed(2)})`;
      }
      for (const [id, span] of nodes) {
        if (!next.has(id)) { span.remove(); nodes.delete(id); }
      }
    },
    dispose() { layer.remove(); },
  };
}

function ambientPools(data: Scene, effects: AsciiEffects) {
  const pools = new Map<AsciiEffect, Readonly<AsciiCell>[]>();
  for (const cell of data.cells.values()) {
    const effect = effects[cell.region];
    if (!effect || effect === "contour") continue;
    const pool = pools.get(effect) ?? [];
    if (effect !== "pulse" || cell.char === "+") pool.push(cell);
    pools.set(effect, pool);
  }
  pools.set("contour", data.boundaryOrder.flatMap((offset) => {
    const cell = data.cells.get(offset);
    return cell && cell.char === "#" ? [cell] : [];
  }));
  return pools;
}

function ambientOverrides(pools: ReturnType<typeof ambientPools>, now: number): AsciiOverride[] {
  const tick = Math.floor(now / AMBIENT_INTERVAL);
  const wave = (1 + Math.sin(now / 670)) * 0.5;
  const effects: AsciiOverride[] = [];
  for (const [effect, cells] of pools) {
    if (!cells.length) continue;
    const count = effect === "contour" ? 4 : effect === "pulse" ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const start = effect === "texture" || effect === "highlight" ? Math.floor(tick / 5) * 31 : tick;
      const cell = cells[(start + (effect === "contour" ? i : i * 7)) % cells.length];
      effects.push({ cell, brightness: 1.04 + wave * .27,
        char: effect === "texture" && tick % 5 === 2 ? equalDensityGlyph[cell.char] : undefined });
    }
  }
  return effects;
}

export function mountAsciiMotion(hero: HTMLElement) {
  const effects: AsciiEffects = JSON.parse(hero.dataset.asciiEffects ?? "{}");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  let scene: HTMLElement | undefined;
  let data: Scene | undefined;
  let intro: ReturnType<typeof introRenderer> | undefined;
  let overlay: ReturnType<typeof overrideRenderer> | undefined;
  let pools: ReturnType<typeof ambientPools> | undefined;
  let point: { x: number; y: number; at: number } | undefined;
  let frame = 0;
  let timer = 0;
  let intersecting = hero.getBoundingClientRect().bottom > 0 && hero.getBoundingClientRect().top < innerHeight;
  let startedAt: number | undefined;
  let complete = false;

  const finishIntro = () => {
    complete = true;
    intro?.dispose();
    intro = undefined;
    hero.dataset.asciiMotion = "settled";
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = timer = 0;
    point = undefined;
    overlay?.dispose();
    overlay = undefined;
    if (intro) finishIntro();
  };

  const available = () => intersecting && !document.hidden && !reduce.matches;

  const requestPaint = () => {
    if (!frame && available()) frame = requestAnimationFrame(paint);
  };

  function paint(now: number) {
    frame = 0;
    if (!scene || !data || !pools || !available()) return;
    if (!complete) {
      startedAt ??= now;
      if (now - startedAt < INTRO_DURATION) {
        intro?.draw(now - startedAt);
        requestPaint();
        return;
      }
      finishIntro();
    }
    overlay ??= overrideRenderer(scene, data.columns);
    const budget = Math.max(1, Math.floor(data.cells.size * .018));
    const ambient = ambientOverrides(pools, now).slice(0, budget);
    const local = point && mouse.matches && now - point.at < 290
      ? cursorOverrides(scene, data.cells, data.columns, data.rows, point, effects, budget - ambient.length) : [];
    overlay.draw([...ambient, ...local]);
    if (!timer) timer = window.setTimeout(() => { timer = 0; requestPaint(); }, AMBIENT_INTERVAL);
  }

  const sync = () => {
    if (!available()) {
      stop();
      if (!complete) finishIntro();
      return;
    }
    const next = visibleAsciiScene(hero);
    if (next !== scene) {
      intro?.dispose();
      intro = undefined;
      overlay?.dispose();
      overlay = undefined;
      point = undefined;
      scene = next;
      data = next && readScene(next, effects);
      pools = data && ambientPools(data, effects);
      if (!complete && next && data) {
        intro = introRenderer(next, data);
        hero.dataset.asciiMotion = "playing";
      }
    }
    requestPaint();
  };

  const onPointer = (event: PointerEvent) => {
    if (!complete || !available() || !mouse.matches || event.pointerType !== "mouse") return;
    point = { x: event.clientX, y: event.clientY, at: performance.now() };
    requestPaint();
  };
  const clearPointer = () => { point = undefined; requestPaint(); };
  const visibility = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; sync(); });
  const resize = new ResizeObserver(sync);
  visibility.observe(hero);
  resize.observe(hero);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", sync);
  hero.addEventListener("pointermove", onPointer, { passive: true });
  hero.addEventListener("pointerleave", clearPointer);
  sync();

  return () => {
    stop();
    hero.dataset.asciiMotion = "pending";
    visibility.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", sync);
    reduce.removeEventListener("change", sync);
    hero.removeEventListener("pointermove", onPointer);
    hero.removeEventListener("pointerleave", clearPointer);
  };
}
