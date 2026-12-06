"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ASCII_LAYERS, type AsciiCharacter, type AsciiLayer, type AsciiLayerFile } from "@/types/ascii.types";
import { isAscii, parseLayerFile } from "@/utils/asciiParser";
import { download, GRID, toAnsi, toLayerFile, toPlainText } from "@/utils/asciiExporter";
import styles from "./AsciiEditor.module.css";

const COLS = GRID.columns;
const ROWS = GRID.rows;
const CELL_W = GRID.cellWidth;
const CELL_H = GRID.cellHeight;
const ART_W = COLS * CELL_W;
const ART_H = ROWS * CELL_H;
const HALF_W = ART_W / 2;
const HALF_H = ART_H / 2;
const MAX_HISTORY = 60;

const BRUSH_PALETTE = ["@", "#", "%", "&", "H", "A", "X", "8", "0", "O", "/", "\\", "|", ":", ".", "+", "-", "*", "=", "~"];

type Tool = "select" | "brush" | "eraser" | "eyedropper";
type Patch = { removed: AsciiCharacter[]; added: AsciiCharacter[] };
type Marquee = { r0: number; c0: number; r1: number; c1: number };

const cellKey = (row: number, col: number) => `${row}:${col}`;
const cellX = (col: number) => (col + 0.5 - COLS / 2) * CELL_W;
const cellY = (row: number) => (ROWS / 2 - row - 0.5) * CELL_H;

function applyPatch(records: AsciiCharacter[], patch: Patch, direction: "undo" | "redo") {
  const remove = direction === "redo" ? patch.removed : patch.added;
  const add = direction === "redo" ? patch.added : patch.removed;
  const removedIds = new Set(remove.map((c) => c.id));
  const map = new Map<number, AsciiCharacter>();
  for (const c of records) if (!removedIds.has(c.id)) map.set(c.id, c);
  for (const c of add) map.set(c.id, c);
  return [...map.values()];
}

function paintArtwork(
  ctx: CanvasRenderingContext2D,
  records: AsciiCharacter[],
  layers: Record<string, boolean>,
  scale: number,
  family: string,
) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, ART_W, ART_H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const c of records) {
    if (!c.visible || layers[c.layer] === false) continue;
    ctx.globalAlpha = c.opacity;
    ctx.fillStyle = c.color;
    ctx.font = `${CELL_H * c.scale}px ${family}`;
    const x = c.x + HALF_W;
    const y = HALF_H - c.y;
    if (c.rotation === 0) {
      ctx.fillText(c.char, x, y);
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((c.rotation * Math.PI) / 180);
      ctx.fillText(c.char, 0, 0);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function fontFamily() {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
  return `${value || "monospace"}, monospace`;
}

export function AsciiEditor() {
  const [records, setRecords] = useState<AsciiCharacter[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("Loading character data…");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [layerVisible, setLayerVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ASCII_LAYERS.map((layer) => [layer, true])),
  );
  const [tool, setTool] = useState<Tool>("select");
  const [brushChar, setBrushChar] = useState("@");
  const [color, setColor] = useState("#ff1818");
  const [zoom, setZoom] = useState(0.6);
  const [grid, setGrid] = useState(true);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);
  const [history, setHistory] = useState({ undo: 0, redo: 0 });
  const [dirty, setDirty] = useState(false);

  const recordsRef = useRef<AsciiCharacter[]>([]);
  const mapRef = useRef(new Map<string, AsciiCharacter>());
  const nextIdRef = useRef(1);
  const undoRef = useRef<Patch[]>([]);
  const redoRef = useRef<Patch[]>([]);
  const dragPatchRef = useRef<Patch | null>(null);
  const dragStartRef = useRef<{ row: number; col: number; shift: boolean } | null>(null);
  const lastPaintRef = useRef<{ row: number; col: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  const sync = useCallback((next: AsciiCharacter[], markDirty = true) => {
    recordsRef.current = next;
    const map = new Map<string, AsciiCharacter>();
    for (const c of next) map.set(cellKey(c.row, c.col), c);
    mapRef.current = map;
    setRecords(next);
    if (markDirty) setDirty(true);
  }, []);

  const commit = useCallback((patch: Patch) => {
    if (patch.removed.length === 0 && patch.added.length === 0) return;
    undoRef.current.push(patch);
    if (undoRef.current.length > MAX_HISTORY) undoRef.current.shift();
    redoRef.current = [];
    setHistory({ undo: undoRef.current.length, redo: redoRef.current.length });
    setDirty(true);
  }, []);

  // Load the layered dataset produced by scripts/build-ascii-data.mjs.
  useEffect(() => {
    let cancelled = false;
    fetch("/data/ascii-layers.json")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: AsciiLayerFile) => {
        if (cancelled) return;
        const parsed = parseLayerFile(data);
        nextIdRef.current = parsed.characters.reduce((max, c) => Math.max(max, c.id), 0) + 1;
        recordsRef.current = parsed.characters;
        const map = new Map<string, AsciiCharacter>();
        for (const c of parsed.characters) map.set(cellKey(c.row, c.col), c);
        mapRef.current = map;
        setRecords(parsed.characters);
        setStatus("ready");
        setMessage(`${parsed.characters.length.toLocaleString()} characters · ${ASCII_LAYERS.length} layers`);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(`Could not load /data/ascii-layers.json — ${error instanceof Error ? error.message : "unknown error"}`);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const renderScale = Math.min(zoom * dpr, 4096 / ART_W);

  // Paint the artwork whenever content, layer visibility or scale changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || status !== "ready") return;
    canvas.width = Math.round(ART_W * renderScale);
    canvas.height = Math.round(ART_H * renderScale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    paintArtwork(ctx, records, layerVisible, renderScale, fontFamily());
  }, [records, layerVisible, renderScale, status]);

  // Selection, grid and marquee live on a separate overlay canvas.
  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas || status !== "ready") return;
    canvas.width = Math.round(ART_W * renderScale);
    canvas.height = Math.round(ART_H * renderScale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    ctx.clearRect(0, 0, ART_W, ART_H);

    if (grid && zoom >= 1.4) {
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1 / renderScale;
      ctx.beginPath();
      for (let col = 1; col < COLS; col++) {
        ctx.moveTo(col * CELL_W, 0);
        ctx.lineTo(col * CELL_W, ART_H);
      }
      for (let row = 1; row < ROWS; row++) {
        ctx.moveTo(0, row * CELL_H);
        ctx.lineTo(ART_W, row * CELL_H);
      }
      ctx.stroke();
    }

    if (selected.size > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = Math.max(1, 1.4 / renderScale);
      ctx.beginPath();
      for (const c of records) {
        if (!selected.has(c.id)) continue;
        const x = c.x + HALF_W - CELL_W / 2;
        const y = HALF_H - c.y - CELL_H / 2;
        ctx.rect(x, y, CELL_W, CELL_H);
      }
      ctx.stroke();
    }

    if (marquee) {
      const c0 = Math.min(marquee.c0, marquee.c1);
      const c1 = Math.max(marquee.c0, marquee.c1);
      const r0 = Math.min(marquee.r0, marquee.r1);
      const r1 = Math.max(marquee.r0, marquee.r1);
      ctx.fillStyle = "rgba(255,24,24,0.12)";
      ctx.fillRect(c0 * CELL_W, r0 * CELL_H, (c1 - c0 + 1) * CELL_W, (r1 - r0 + 1) * CELL_H);
      ctx.strokeStyle = "#ff1818";
      ctx.lineWidth = Math.max(1, 1.5 / renderScale);
      ctx.strokeRect(c0 * CELL_W, r0 * CELL_H, (c1 - c0 + 1) * CELL_W, (r1 - r0 + 1) * CELL_H);
    }

    if (hover) {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = Math.max(1, 1 / renderScale);
      ctx.strokeRect(hover.col * CELL_W, hover.row * CELL_H, CELL_W, CELL_H);
    }
  }, [records, selected, marquee, hover, grid, zoom, renderScale, status]);

  const paintCell = useCallback(
    (row: number, col: number, kind: "brush" | "eraser") => {
      if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
      const current = mapRef.current.get(cellKey(row, col)) ?? null;

      if (kind === "eraser") {
        if (!current) return;
        const next = recordsRef.current.filter((c) => c !== current);
        sync(next);
        dragPatchRef.current?.removed.push(current);
        return;
      }

      if (current && current.char === brushChar && current.color === color) return;
      const updated: AsciiCharacter = {
        id: current?.id ?? nextIdRef.current++,
        row,
        col,
        x: cellX(col),
        y: cellY(row),
        char: brushChar,
        color,
        opacity: current?.opacity ?? 1,
        scale: current?.scale ?? 1,
        rotation: current?.rotation ?? 0,
        layer: current?.layer ?? "hud_decorations",
        visible: true,
      };
      const next = current ? recordsRef.current.map((c) => (c === current ? updated : c)) : [...recordsRef.current, updated];
      sync(next);
      if (current) dragPatchRef.current?.removed.push(current);
      dragPatchRef.current?.added.push(updated);
    },
    [brushChar, color, sync],
  );

  const cellFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * ART_W;
    const py = ((event.clientY - rect.top) / rect.height) * ART_H;
    return {
      row: Math.max(0, Math.min(ROWS - 1, Math.floor(py / CELL_H))),
      col: Math.max(0, Math.min(COLS - 1, Math.floor(px / CELL_W))),
    };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { row, col } = cellFromEvent(event);
    setHover({ row, col });

    if (tool === "select") {
      dragStartRef.current = { row, col, shift: event.shiftKey };
      setMarquee({ r0: row, c0: col, r1: row, c1: col });
      const hit = mapRef.current.get(cellKey(row, col));
      if (event.shiftKey) {
        if (hit) setSelected((prev) => new Set(prev).add(hit.id));
      } else {
        setSelected(hit ? new Set([hit.id]) : new Set());
      }
      return;
    }

    if (tool === "eyedropper") {
      const hit = mapRef.current.get(cellKey(row, col));
      if (hit) {
        setBrushChar(hit.char);
        setColor(hit.color);
        setSelected(new Set([hit.id]));
      }
      return;
    }

    dragPatchRef.current = { removed: [], added: [] };
    lastPaintRef.current = { row, col };
    paintCell(row, col, tool);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const { row, col } = cellFromEvent(event);
    if (!hover || hover.row !== row || hover.col !== col) setHover({ row, col });

    if (dragStartRef.current) {
      setMarquee({ r0: dragStartRef.current.row, c0: dragStartRef.current.col, r1: row, c1: col });
      return;
    }

    if ((tool === "brush" || tool === "eraser") && dragPatchRef.current) {
      if (lastPaintRef.current?.row === row && lastPaintRef.current?.col === col) return;
      lastPaintRef.current = { row, col };
      paintCell(row, col, tool);
    }
  };

  const finishStroke = () => {
    if (dragStartRef.current) {
      const start = dragStartRef.current;
      dragStartRef.current = null;
      const marks = marquee;
      if (marks) {
        const c0 = Math.min(marks.c0, marks.c1);
        const c1 = Math.max(marks.c0, marks.c1);
        const r0 = Math.min(marks.r0, marks.r1);
        const r1 = Math.max(marks.r0, marks.r1);
        const ids = new Set<number>();
        for (const c of recordsRef.current) {
          if (c.row >= r0 && c.row <= r1 && c.col >= c0 && c.col <= c1) ids.add(c.id);
        }
        if (start.shift) {
          setSelected((prev) => {
            const next = new Set(prev);
            for (const id of ids) next.add(id);
            return next;
          });
        } else if (ids.size > 0) {
          setSelected(ids);
        }
      }
      setMarquee(null);
      return;
    }

    if (dragPatchRef.current) {
      commit(dragPatchRef.current);
      dragPatchRef.current = null;
      lastPaintRef.current = null;
    }
  };

  const undo = useCallback(() => {
    const patch = undoRef.current.pop();
    if (!patch) return;
    redoRef.current.push(patch);
    sync(applyPatch(recordsRef.current, patch, "undo"));
    setHistory({ undo: undoRef.current.length, redo: redoRef.current.length });
    setSelected(new Set());
  }, [sync]);

  const redo = useCallback(() => {
    const patch = redoRef.current.pop();
    if (!patch) return;
    undoRef.current.push(patch);
    sync(applyPatch(recordsRef.current, patch, "redo"));
    setHistory({ undo: undoRef.current.length, redo: redoRef.current.length });
    setSelected(new Set());
  }, [sync]);

  const applyToSelection = useCallback(
    (mutate: (c: AsciiCharacter) => AsciiCharacter) => {
      if (selected.size === 0) return;
      const before: AsciiCharacter[] = [];
      const after: AsciiCharacter[] = [];
      const next = recordsRef.current.map((c) => {
        if (!selected.has(c.id)) return c;
        const updated = mutate(c);
        before.push(c);
        after.push(updated);
        return updated;
      });
      if (before.length === 0) return;
      sync(next);
      commit({ removed: before, added: after });
    },
    [selected, sync, commit],
  );

  const nudge = useCallback(
    (dRow: number, dCol: number) => {
      if (selected.size === 0) return;
      const before: AsciiCharacter[] = [];
      const after: AsciiCharacter[] = [];
      const next = recordsRef.current.map((c) => {
        if (!selected.has(c.id)) return c;
        const row = Math.max(0, Math.min(ROWS - 1, c.row + dRow));
        const col = Math.max(0, Math.min(COLS - 1, c.col + dCol));
        const updated = { ...c, row, col, x: cellX(col), y: cellY(row) };
        before.push(c);
        after.push(updated);
        return updated;
      });
      sync(next);
      commit({ removed: before, added: after });
      setSelected(new Set(after.map((c) => c.id)));
    },
    [selected, sync, commit],
  );

  const removeSelected = useCallback(() => {
    if (selected.size === 0) return;
    const removed = recordsRef.current.filter((c) => selected.has(c.id));
    if (removed.length === 0) return;
    sync(recordsRef.current.filter((c) => !selected.has(c.id)));
    commit({ removed, added: [] });
    setSelected(new Set());
  }, [selected, sync, commit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeSelected();
        return;
      }
      if (event.key === "ArrowLeft") { event.preventDefault(); nudge(0, -1); }
      else if (event.key === "ArrowRight") { event.preventDefault(); nudge(0, 1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); nudge(-1, 0); }
      else if (event.key === "ArrowDown") { event.preventDefault(); nudge(1, 0); }
      else if (event.key === "v") setTool("select");
      else if (event.key === "b") setTool("brush");
      else if (event.key === "e") setTool("eraser");
      else if (event.key === "i") setTool("eyedropper");
      else if (event.key === "g") setGrid((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, removeSelected, nudge]);

  const selectedChars = useMemo(() => records.filter((c) => selected.has(c.id)), [records, selected]);
  const first = selectedChars[0];

  const exportJson = () => {
    download("bsides-ascii-layers.json", JSON.stringify(toLayerFile(records)));
  };

  const exportText = () => {
    download("bsides-delhi-ascii.txt", toPlainText(records), "text/plain");
  };

  const exportAnsi = () => {
    download("bsides-delhi-ascii.ans", toAnsi(records), "text/plain");
  };

  const exportPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = ART_W;
    canvas.height = ART_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    paintArtwork(ctx, records, layerVisible, 1, fontFamily());
    canvas.toBlob((blob) => {
      if (blob) download("bsides-delhi-ascii-preview.png", blob, "image/png");
    }, "image/png");
  };

  const importFile = async (file: File) => {
    try {
      const parsed = parseLayerFile(JSON.parse(await file.text()));
      nextIdRef.current = parsed.characters.reduce((max, c) => Math.max(max, c.id), 0) + 1;
      sync(parsed.characters);
      undoRef.current = [];
      redoRef.current = [];
      setHistory({ undo: undoRef.current.length, redo: redoRef.current.length });
      setSelected(new Set());
      setStatus("ready");
      setMessage(`Imported ${parsed.characters.length.toLocaleString()} characters`);
    } catch (error) {
      setMessage(`Import failed — ${error instanceof Error ? error.message : "invalid file"}`);
    }
  };

  const reset = () => {
    if (!window.confirm("Discard local edits and reload the saved dataset?")) return;
    window.location.reload();
  };

  const fit = () => {
    const el = viewportRef.current;
    if (!el) return;
    const next = Math.max(0.25, Math.min(2.5, (el.clientWidth - 48) / ART_W));
    setZoom(next);
  };

  const setLayer = (layer: AsciiLayer, value: boolean) => {
    setLayerVisible((prev) => ({ ...prev, [layer]: value }));
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = Object.fromEntries(ASCII_LAYERS.map((layer) => [layer, 0]));
    for (const c of records) map[c.layer] = (map[c.layer] ?? 0) + 1;
    return map;
  }, [records]);

  return (
    <main className={styles.studio}>
      <header className={styles.header}>
        <div className={styles.title}>
          <span className={styles.badge}>DEV</span>
          <h1>ASCII Studio</h1>
          <span className={styles.sub}>BSides Delhi 2027 · character-level editor</span>
        </div>
        <div className={styles.headerActions}>
          <span className={`${styles.status} ${dirty ? styles.dirty : ""}`}>{message}</span>
          <Link className={styles.ghost} href="/">← Hero</Link>
        </div>
      </header>

      <div className={styles.layout}>
        <aside className={styles.panel}>
          <section>
            <h2>Tools</h2>
            <div className={styles.toolGrid}>
              {([
                ["select", "Select", "V"],
                ["brush", "Brush", "B"],
                ["eraser", "Eraser", "E"],
                ["eyedropper", "Pick", "I"],
              ] as const).map(([id, label, key]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.tool} ${tool === id ? styles.active : ""}`}
                  onClick={() => setTool(id)}
                >
                  {label}<small>{key}</small>
                </button>
              ))}
            </div>
            <div className={styles.row}>
              <button type="button" className={styles.ghost} onClick={undo} disabled={history.undo === 0}>
                Undo
              </button>
              <button type="button" className={styles.ghost} onClick={redo} disabled={history.redo === 0}>
                Redo
              </button>
              <span className={styles.muted}>
                {history.undo}/{history.redo}
              </span>
            </div>
          </section>

          <section>
            <h2>Brush</h2>
            <div className={styles.chars}>
              {BRUSH_PALETTE.map((char) => (
                <button
                  key={char}
                  type="button"
                  className={`${styles.char} ${brushChar === char ? styles.active : ""}`}
                  onClick={() => setBrushChar(char)}
                >
                  {char}
                </button>
              ))}
            </div>
            <div className={styles.row}>
              <input
                className={styles.text}
                maxLength={1}
                value={brushChar}
                aria-label="Brush character"
                onChange={(event) => {
                  const char = event.target.value.slice(-1);
                  if (isAscii(char)) setBrushChar(char);
                }}
              />
              <input
                className={styles.color}
                type="color"
                value={color}
                aria-label="Brush colour"
                onChange={(event) => setColor(event.target.value)}
              />
              <code>{color}</code>
            </div>
          </section>

          <section>
            <h2>Layers</h2>
            <ul className={styles.layers}>
              {ASCII_LAYERS.map((layer) => (
                <li key={layer}>
                  <label>
                    <input
                      type="checkbox"
                      checked={layerVisible[layer] !== false}
                      onChange={(event) => setLayer(layer, event.target.checked)}
                    />
                    <span>{layer.replaceAll("_", " ")}</span>
                    <small>{counts[layer]}</small>
                  </label>
                </li>
              ))}
            </ul>
            <div className={styles.row}>
              <button type="button" className={styles.ghost} onClick={() => setLayerVisible(Object.fromEntries(ASCII_LAYERS.map((l) => [l, true])))}>
                All
              </button>
              <button type="button" className={styles.ghost} onClick={() => setLayerVisible(Object.fromEntries(ASCII_LAYERS.map((l) => [l, false])))}>
                None
              </button>
            </div>
          </section>
        </aside>

        <section className={styles.stage}>
          <div className={styles.stageBar}>
            <div className={styles.row}>
              <button type="button" className={styles.ghost} onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.15).toFixed(2)))}>−</button>
              <span className={styles.zoom}>{Math.round(zoom * 100)}%</span>
              <button type="button" className={styles.ghost} onClick={() => setZoom((z) => Math.min(4, +(z + 0.15).toFixed(2)))}>+</button>
              <button type="button" className={styles.ghost} onClick={fit}>Fit</button>
              <button type="button" className={`${styles.ghost} ${grid ? styles.active : ""}`} onClick={() => setGrid((v) => !v)}>Grid</button>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>
                {hover ? `r${hover.row} c${hover.col}` : "—"} · {records.length.toLocaleString()} chars · {selectedChars.length} selected
              </span>
            </div>
          </div>

          <div className={styles.canvasViewport} ref={viewportRef}>
            {status === "loading" && <p className={styles.loading}>Loading…</p>}
            {status === "error" && <p className={styles.loading}>{message}</p>}
            {status === "ready" && (
              <div className={styles.canvasHolder} style={{ width: ART_W * zoom, height: ART_H * zoom }}>
                <canvas
                  ref={canvasRef}
                  className={styles.canvas}
                  style={{ width: ART_W * zoom, height: ART_H * zoom }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onPointerLeave={() => setHover(null)}
                />
                <canvas
                  ref={overlayRef}
                  className={styles.overlay}
                  style={{ width: ART_W * zoom, height: ART_H * zoom }}
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        </section>

        <aside className={styles.panel}>
          <section>
            <h2>Inspector</h2>
            {selectionKey(selectedChars) === null ? (
              <p className={styles.muted}>Select characters on the canvas to edit their glyph, colour, layer and placement.</p>
            ) : (
              <div className={styles.fields} key={selectionKey(selectedChars)}>
                <label>
                  <span>Glyph</span>
                  <input
                    className={styles.text}
                    maxLength={1}
                    defaultValue={first?.char ?? ""}
                    onChange={(event) => {
                      const char = event.target.value.slice(-1);
                      if (isAscii(char)) applyToSelection((c) => ({ ...c, char }));
                    }}
                  />
                </label>
                <label>
                  <span>Colour</span>
                  <input
                    className={styles.color}
                    type="color"
                    defaultValue={first?.color ?? "#ffffff"}
                    onChange={(event) => {
                      const value = event.target.value;
                      applyToSelection((c) => ({ ...c, color: value }));
                    }}
                  />
                </label>
                <label>
                  <span>Opacity</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    defaultValue={first?.opacity ?? 1}
                    onChange={(event) => {
                      const opacity = Number(event.target.value);
                      applyToSelection((c) => ({ ...c, opacity }));
                    }}
                  />
                </label>
                <label>
                  <span>Scale</span>
                  <input
                    className={styles.number}
                    type="number"
                    step={0.1}
                    min={0.2}
                    max={3}
                    defaultValue={first?.scale ?? 1}
                    onChange={(event) => {
                      const scale = Number(event.target.value);
                      if (Number.isFinite(scale)) applyToSelection((c) => ({ ...c, scale }));
                    }}
                  />
                </label>
                <label>
                  <span>Rotation</span>
                  <input
                    className={styles.number}
                    type="number"
                    step={15}
                    defaultValue={first?.rotation ?? 0}
                    onChange={(event) => {
                      const rotation = Number(event.target.value);
                      if (Number.isFinite(rotation)) applyToSelection((c) => ({ ...c, rotation }));
                    }}
                  />
                </label>
                <label>
                  <span>Layer</span>
                  <select
                    className={styles.select}
                    defaultValue={first?.layer ?? "hud_decorations"}
                    onChange={(event) => {
                      const layer = event.target.value as AsciiLayer;
                      applyToSelection((c) => ({ ...c, layer }));
                    }}
                  >
                    {ASCII_LAYERS.map((layer) => (
                      <option key={layer} value={layer}>{layer}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    defaultChecked={first?.visible ?? true}
                    onChange={(event) => {
                      const visible = event.target.checked;
                      applyToSelection((c) => ({ ...c, visible }));
                    }}
                  />
                  <span>Visible</span>
                </label>

                <div className={styles.nudge}>
                  <button type="button" className={styles.ghost} onClick={() => nudge(-1, 0)}>↑</button>
                  <button type="button" className={styles.ghost} onClick={() => nudge(1, 0)}>↓</button>
                  <button type="button" className={styles.ghost} onClick={() => nudge(0, -1)}>←</button>
                  <button type="button" className={styles.ghost} onClick={() => nudge(0, 1)}>→</button>
                  <button type="button" className={styles.danger} onClick={removeSelected}>Delete</button>
                </div>
              </div>
            )}
          </section>

          <section>
            <h2>Export</h2>
            <div className={styles.stack}>
              <button type="button" className={styles.ghost} onClick={exportJson}>Layered JSON</button>
              <button type="button" className={styles.ghost} onClick={exportText}>Plain ASCII text</button>
              <button type="button" className={styles.ghost} onClick={exportAnsi}>ANSI terminal text</button>
              <button type="button" className={styles.ghost} onClick={exportPng}>Preview PNG</button>
              <button type="button" className={styles.ghost} onClick={() => fileInputRef.current?.click()}>Import JSON…</button>
              <button type="button" className={styles.danger} onClick={reset}>Discard edits</button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importFile(file);
                event.target.value = "";
              }}
            />
            <p className={styles.note}>
              PNG is a preview only. To update the WebGL hero, export the layered JSON and run
              <code>node scripts/build-ascii-data.mjs --from &lt;file&gt;</code>.
            </p>
          </section>

          <section>
            <h2>Shortcuts</h2>
            <ul className={styles.keys}>
              <li><kbd>V</kbd> select <kbd>B</kbd> brush <kbd>E</kbd> erase <kbd>I</kbd> pick</li>
              <li><kbd>G</kbd> grid · <kbd>↑↓←→</kbd> nudge</li>
              <li><kbd>⌘/Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>⇧</kbd> redo</li>
              <li><kbd>Del</kbd> delete selection</li>
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}

function selectionKey(chars: AsciiCharacter[]): string | null {
  if (chars.length === 0) return null;
  return `${chars.length}:${chars[0].id}:${chars[0].char}:${chars[0].color}:${chars[0].layer}:${chars[0].opacity}:${chars[0].scale}:${chars[0].rotation}:${chars[0].visible}`;
}
