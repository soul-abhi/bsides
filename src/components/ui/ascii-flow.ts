export const CELL_WIDTH = 10;
export const CELL_HEIGHT = 16;

export type Point = { x: number; y: number };
export type Brush = "mouse" | "sweep" | "wander";

const MIN_BRUSH_RADIUS: Record<Brush, number> = {
  mouse: 10,
  sweep: 40,
  wander: 34,
};

function makeGrid(size: number) {
  return {
    ink: new Float32Array(size),
    velocityX: new Float32Array(size),
    velocityY: new Float32Array(size),
  };
}

function sample(values: Float32Array, top: number, bottom: number, x: number, y: number) {
  const upper = values[top] + (values[top + 1] - values[top]) * x;
  const lower = values[bottom] + (values[bottom + 1] - values[bottom]) * x;
  return upper + (lower - upper) * y;
}

// Store momentum and ink between frames, then backtrace through that field
// before drawing the next set of glyphs. Fast strokes throw ink past the
// cursor, while their cross-flow bends the wake into two curling edges.
export function createAsciiFlow(columns: number, rows: number) {
  let current = makeGrid(columns * rows);
  let next = makeGrid(columns * rows);

  function advance(dt: number, time: number) {
    const damping = Math.exp(-dt * 1.65);
    const fade = Math.exp(-dt * 1.25);
    for (let row = 0; row < rows; row++) {
      const driftX = Math.sin(row * 0.32 + time * 1.8) * 21;
      for (let column = 0; column < columns; column++) {
        const i = row * columns + column;
        const vx = current.velocityX[i];
        const vy = current.velocityY[i];
        const driftY = Math.cos(column * 0.23 - time * 1.5) * 22;
        const x = Math.max(0, Math.min(columns - 1.001, column - (vx + driftX) * dt / CELL_WIDTH));
        const y = Math.max(0, Math.min(rows - 1.001, row - (vy + driftY) * dt / CELL_HEIGHT));
        const left = Math.floor(x);
        const upper = Math.floor(y);
        const topIndex = upper * columns + left;
        const bottomIndex = topIndex + columns;
        next.ink[i] = sample(current.ink, topIndex, bottomIndex, x - left, y - upper) * fade;
        next.velocityX[i] = sample(current.velocityX, topIndex, bottomIndex, x - left, y - upper) * damping;
        next.velocityY[i] = sample(current.velocityY, topIndex, bottomIndex, x - left, y - upper) * damping;
      }
    }
    [current, next] = [next, current];
  }

  function paint(from: Point, to: Point, dt: number, brush: Brush) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (brush === "mouse" && length < 0.5) return;

    const directionX = length > 0 ? dx / length : 0;
    const directionY = length > 0 ? dy / length : 0;
    const speed = length / dt;
    const force = Math.min(speed, 2200) * (brush === "mouse" ? 0.28 : 0.12);
    // Match the reference's 90px-per-frame speed ramp at 60Hz, with a
    // one-cell minimum so slow strokes still show on the character grid.
    const radius = Math.max(MIN_BRUSH_RADIUS[brush], 70 * Math.min(speed / 5400, 1));
    const reach = radius * 1.65;
    const left = Math.max(0, Math.floor((Math.min(from.x, to.x) - reach) / CELL_WIDTH));
    const right = Math.min(columns - 1, Math.floor((Math.max(from.x, to.x) + reach) / CELL_WIDTH));
    const top = Math.max(0, Math.floor((Math.min(from.y, to.y) - reach) / CELL_HEIGHT));
    const bottom = Math.min(rows - 1, Math.floor((Math.max(from.y, to.y) + reach) / CELL_HEIGHT));

    for (let row = top; row <= bottom; row++) {
      const y = (row + 0.5) * CELL_HEIGHT - from.y;
      for (let column = left; column <= right; column++) {
        const x = (column + 0.5) * CELL_WIDTH - from.x;
        const along = x * directionX + y * directionY;
        const position = Math.max(0, Math.min(length, along));
        const offsetX = x - directionX * position;
        const offsetY = y - directionY * position;
        const distance = Math.hypot(offsetX, offsetY);
        if (distance >= reach) continue;

        const i = row * columns + column;
        const ink = Math.max(0, 1 - distance / radius);
        current.ink[i] = Math.max(current.ink[i], Math.min(1, ink * 1.35));
        if (force === 0) continue;

        const falloff = (1 - distance / reach) ** 1.5;
        const side = (offsetY * directionX - offsetX * directionY) / reach;
        const curl = side * force * 2.3;
        const push = force * (0.85 - Math.abs(side));
        const pull = falloff * 0.7;
        current.velocityX[i] += (directionX * push - directionY * curl - current.velocityX[i]) * pull;
        current.velocityY[i] += (directionY * push + directionX * curl - current.velocityY[i]) * pull;
      }
    }
  }

  return {
    advance,
    paint,
    get ink() { return current.ink; },
  };
}
