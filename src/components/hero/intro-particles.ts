// Original canvas implementation of Kedhareswer Naidu's particle-to-stage idea.
// https://21st.dev/@kedhareswer/components/stardust-stage-preloader
const TAU = 2 * Math.PI;
const SKYLINE_TOP = -268;
const SKYLINE_WIDTH = 1000;
const SKYLINE_HEIGHT = 333;
const MOON_X = -55;
const MOON_Y = -119;
const MOON_RADIUS = 139;
const ARRIVAL = 2;
const OVERSCAN = 0.58;
const TARGET_DEADLINE = 1250; // ms, before the first particles settle

function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

function makeParticle() {
  const angle = Math.random() * TAU;
  const radius = MOON_RADIUS * Math.sqrt(Math.random());
  return {
    // Scatter in viewport units so the field also fills tall phone screens.
    x: (Math.random() + Math.random() - 1) * 0.8,
    y: (Math.random() + Math.random() - 1) * 0.85,
    depth: Math.random() ** 3,
    phase: Math.random() * TAU,
    delay: Math.random(),
    // If the skyline is unavailable its particles join the moon instead.
    targetX: MOON_X + radius * Math.cos(angle),
    targetY: MOON_Y + radius * Math.sin(angle),
  };
}

type Particle = ReturnType<typeof makeParticle>;

function spreadAt(p: Particle, time: number) {
  return 1 - ease((time - p.delay * 0.38) / (ARRIVAL - 0.18 - p.depth * 0.26));
}

// Sample the real lettering at the same scale as the skyline, so the dust
// can settle into the type before the DOM text takes over.
function sampleTitle(title: HTMLElement, particles: Particle[], scale: number) {
  const plate = document.createElement("canvas");
  plate.width = SKYLINE_WIDTH;
  plate.height = Math.ceil(title.offsetHeight / scale);
  const ctx = plate.getContext("2d");
  if (!ctx || !plate.height) return;
  ctx.textAlign = "center";
  ctx.fillStyle = "white";
  for (const line of title.querySelectorAll<HTMLElement>("p, span")) {
    const style = getComputedStyle(line);
    const text = line.textContent ?? "";
    const spacing = parseFloat(style.letterSpacing) / scale;
    ctx.font = `${style.fontWeight} ${parseFloat(style.fontSize) / scale}px ${style.fontFamily}`;
    ctx.letterSpacing = spacing + "px";
    const metrics = ctx.measureText(text);
    const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    const middle = (line.offsetTop + line.clientHeight / 2) / scale;
    ctx.fillText(text, plate.width / 2 + spacing / 2, middle + baseline);
  }
  const data = ctx.getImageData(0, 0, plate.width, plate.height).data;
  const sites: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 96) sites.push(i / 4);
  }
  if (!sites.length) return;
  const top = (title.offsetTop - innerHeight / 2) / scale;
  for (const particle of particles) {
    const index = sites[Math.floor(Math.random() * sites.length)];
    particle.targetX = index % plate.width - plate.width / 2;
    particle.targetY = top + Math.floor(index / plate.width);
  }
}

// The first bright pixel in each column masks the moon behind the roofs.
// Use the artwork itself for both the particle destinations and the final lines.
function sampleSkyline(image: HTMLImageElement, particles: Particle[], lunar: Particle[]) {
  const plate = document.createElement("canvas");
  plate.width = SKYLINE_WIDTH;
  plate.height = SKYLINE_HEIGHT;
  const ctx = plate.getContext("2d");
  if (!ctx) return;

  ctx.drawImage(image, 0, 0, plate.width, plate.height);
  const pixels = ctx.getImageData(0, 0, plate.width, plate.height).data;
  const sites: number[] = [];
  const roofs = new Path2D();
  const heights = new Float32Array(plate.width);
  roofs.moveTo(-500, -300);
  for (let x = 0; x < plate.width; x++) {
    let roof = plate.height;
    for (let y = 0; y < plate.height; y++) {
      const index = y * plate.width + x;
      const light = pixels[index * 4];
      if (light > 42 && y < roof) roof = y;
      if (light > 55) sites.push(index);
    }
    heights[x] = SKYLINE_TOP + roof;
    roofs.lineTo(x - 500, heights[x]);
  }
  roofs.lineTo(500, -300);
  roofs.closePath();
  if (!sites.length) return;

  for (const particle of particles) {
    const index = sites[Math.floor(Math.random() * sites.length)];
    particle.targetX = index % plate.width - 500;
    particle.targetY = SKYLINE_TOP + Math.floor(index / plate.width);
  }
  // Keep red particles behind the monuments as the moon comes into focus.
  for (const particle of lunar) {
    const roof = heights[Math.floor(particle.targetX + 500)];
    if (particle.targetY > roof) particle.targetY = 2 * MOON_Y - particle.targetY;
  }
  return roofs;
}

function drawMoon() {
  const moon = document.createElement("canvas");
  moon.width = moon.height = 560;
  const ctx = moon.getContext("2d");
  if (!ctx) return moon;
  const surface = ctx.createImageData(560, 560);
  for (let y = 0; y < 560; y++) {
    for (let x = 0; x < 560; x++) {
      const dx = (x - 280) / 280;
      const dy = (y - 280) / 280;
      const depth = 1 - dx * dx - dy * dy;
      if (depth < 0) continue;
      const light = Math.max(0, Math.sqrt(depth) * 0.7 - 0.36 * dx - 0.7 * dy);
      const grain = Math.random();
      const brightness = 0.28 + light * (grain < light ? 0.72 : 0.3) + grain * 0.13;
      const index = (y * 560 + x) * 4;
      surface.data[index] = 232 * brightness;
      surface.data[index + 1] = 23 * brightness;
      surface.data[index + 2] = 32 * brightness;
      surface.data[index + 3] = 255;
    }
  }
  ctx.putImageData(surface, 0, 0);
  return moon;
}

// A small number of nearby motes cast a soft halo.
function glow(color: string) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.18, color + "97");
  gradient.addColorStop(0.48, color + "36");
  gradient.addColorStop(1, color + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return sprite;
}

export function startParticles(canvas: HTMLCanvasElement, image: HTMLImageElement, title: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const compact = innerWidth < 650;
  const skyline = Array.from({ length: compact ? 4200 : 8400 }, makeParticle);
  const letters = Array.from({ length: compact ? 2400 : 5200 }, makeParticle);
  const lunar = Array.from({ length: compact ? 1500 : 3200 }, makeParticle);
  const layers = [
    { particles: lunar, color: "#ff3444" },
    { particles: skyline, color: "#dae3ff" },
    { particles: letters, color: "#fff1d9" },
  ].map(layer => ({ ...layer, halo: glow(layer.color) }));
  const moon = drawMoon();
  const stars = Array.from({ length: compact ? 650 : 1600 }, () => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * TAU,
  }));
  let roofs: Path2D | undefined;
  let pointerX = Infinity;
  let pointerY = Infinity;
  let scale = 1;
  const events = new AbortController();
  const options = { signal: events.signal };
  function resize() {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    scale = Math.min(innerWidth * (innerWidth < 720 ? 1.18 : 0.84), innerHeight * 1.38, 1210) / 1000;
    ctx?.setTransform(scale * density, 0, 0, scale * density, canvas.width / 2, canvas.height / 2);
    sampleTitle(title, letters, scale);
  }
  resize();
  window.addEventListener("resize", resize, options);
  canvas.addEventListener("pointermove", event => {
    pointerX = (event.clientX - canvas.clientWidth / 2) / scale;
    pointerY = (event.clientY - canvas.clientHeight / 2) / scale;
  }, options);
  canvas.addEventListener("pointerleave", () => { pointerX = Infinity; }, options);

  const start = performance.now();
  // Preserve positions if an asset finishes loading mid-flight.
  function retarget(particles: Particle[], assign: () => void) {
    const time = (performance.now() - start) / 1000;
    if (time < 0.1) {
      assign();
      return;
    }
    const previous = particles.map(p => [p.targetX, p.targetY]);
    assign();
    const width = canvas.clientWidth / scale;
    const height = canvas.clientHeight / scale;
    particles.forEach((p, i) => {
      const spread = spreadAt(p, time);
      p.x += (previous[i][0] - p.targetX) * (1 / spread + OVERSCAN) / width;
      p.y += (previous[i][1] - p.targetY) * (1 / spread + OVERSCAN) / height;
    });
  }
  const onLoad = () => {
    if (performance.now() - start > TARGET_DEADLINE) {
      // A late image can still supply the final artwork and moon mask.
      roofs = sampleSkyline(image, [], []);
      return;
    }
    retarget([...skyline, ...lunar], () => {
      roofs = sampleSkyline(image, skyline, lunar);
    });
  };
  if (image.complete && image.naturalWidth) onLoad();
  else image.addEventListener("load", onLoad, options);
  document.fonts.ready.then(() => {
    if (!events.signal.aborted && performance.now() - start < TARGET_DEADLINE) {
      retarget(letters, () => sampleTitle(title, letters, scale));
    }
  });

  let frame = 0;
  function render(context: CanvasRenderingContext2D, time: number) {
    const width = canvas.clientWidth / scale;
    const height = canvas.clientHeight / scale;
    const settle = ease((time - ARRIVAL) / 0.55);
    context.globalAlpha = 1;
    context.fillStyle = "#000";
    context.fillRect(-width / 2, -height / 2, width, height);
    context.fillStyle = "#e1e7ff";
    for (const star of stars) {
      const size = (star.phase > 6 ? 1.6 : 0.9) / scale;
      context.globalAlpha = (0.26 + 0.18 * Math.sin(time * 2 + star.phase)) * (1 - 0.7 * settle);
      context.fillRect((star.x - 0.5) * width, (star.y - 0.5) * height, size, size);
    }

    if (settle > 0) {
      context.save();
      if (roofs) context.clip(roofs);
      context.globalAlpha = settle;
      context.drawImage(moon, MOON_X - MOON_RADIUS, MOON_Y - MOON_RADIUS, MOON_RADIUS * 2, MOON_RADIUS * 2);
      context.restore();
    }

    if (roofs && settle > 0) {
      context.globalAlpha = settle;
      context.globalCompositeOperation = "screen";
      context.drawImage(image, -500, SKYLINE_TOP, SKYLINE_WIDTH, SKYLINE_HEIGHT);
      context.globalCompositeOperation = "source-over";
    }
    if (settle === 1) return;

    context.globalCompositeOperation = "lighter";
    const size = Math.max(1.2, 0.85 / scale);
    for (const { particles, color, halo } of layers) {
      context.fillStyle = color;
      context.strokeStyle = color;
      for (const p of particles) {
        // Every particle contracts toward its own pixel, without passing
        // through a common centre. Nearer particles travel a little faster.
        const spread = spreadAt(p, time);
        const phase = p.phase + time * 0.85;
        const dx = p.x * width + p.targetX * OVERSCAN + Math.cos(phase) * 38;
        const dy = p.y * height + p.targetY * OVERSCAN + Math.sin(phase) * 38;
        let x = p.targetX + dx * spread;
        let y = p.targetY + dy * spread;
        const mx = x - pointerX;
        const my = y - pointerY;
        const distance = mx * mx + my * my;
        if (distance < 4900) {
          const shift = 1.4 * (1 - distance / 4900) ** 2 * spread;
          x += mx * shift;
          y += my * shift;
        }
        const point = size * (0.85 + p.depth * (0.5 + 0.69 * spread));
        const light = 0.32 + 0.55 * p.depth + 0.12 * Math.sin(phase * 3);
        context.globalAlpha = light * (1 - settle);
        context.fillRect(x - point / 2, y - point / 2, point, point);
        if (p.depth > 0.93 && spread > 0) {
          const r = point * 4;
          context.globalAlpha = 0.34 * spread;
          context.drawImage(halo, x - r, y - r, r * 2, r * 2);
          // The brightest grains leave short tails while moving fastest.
          const length = 0.06 * (1 - spread) * spread;
          context.lineWidth = point * 0.68;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + dx * length, y + dy * length);
          context.stroke();
        }
      }
    }
    context.globalCompositeOperation = "source-over";
  }
  function tick(now: number) {
    const elapsed = (now - start) / 1000;
    if (ctx) render(ctx, elapsed);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
  };
}
