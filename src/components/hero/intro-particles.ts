// Original canvas implementation of Kedhareswer Naidu's particle-to-stage idea.
// https://21st.dev/@kedhareswer/components/stardust-stage-preloader
const TAU = 2 * Math.PI;
const SKYLINE_TOP = -268;
const SKYLINE_WIDTH = 1000;
const SKYLINE_HEIGHT = 333;
const MOON_X = -55;
const MOON_Y = -119;
const MOON_RADIUS = 139;

function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

function makeParticle() {
  // Sample the cusps of a four-pointed star, with a soft scatter at the tips.
  const angle = Math.random() * TAU;
  const radius = Math.sqrt(Math.random());
  const scatter = Math.random() ** 6 * 38;
  // If the skyline is still downloading, the star becomes a halo around the moon.
  const halo = MOON_RADIUS + 6 + scatter;
  return {
    x: 126 * radius * Math.cos(angle) ** 3 + scatter * (Math.random() - 0.5),
    y: 146 * radius * Math.sin(angle) ** 3 + scatter * (Math.random() - 0.5),
    targetX: MOON_X + halo * Math.cos(angle),
    targetY: MOON_Y + halo * Math.sin(angle),
    drift: Math.random() * 2 - 1,
    delay: Math.random(),
  };
}

type Particle = ReturnType<typeof makeParticle>;

// The first bright pixel in each column masks the moon behind the roofs.
// Use the artwork itself for both the particle destinations and the final lines.
function sampleSkyline(image: HTMLImageElement, particles: Particle[]) {
  const plate = document.createElement("canvas");
  plate.width = SKYLINE_WIDTH;
  plate.height = SKYLINE_HEIGHT;
  const ctx = plate.getContext("2d");
  if (!ctx) return;

  ctx.drawImage(image, 0, 0, plate.width, plate.height);
  const pixels = ctx.getImageData(0, 0, plate.width, plate.height).data;
  const sites: number[] = [];
  const roofs = new Path2D();
  roofs.moveTo(-500, -300);
  for (let x = 0; x < plate.width; x++) {
    let roof = plate.height;
    for (let y = 0; y < plate.height; y++) {
      const index = y * plate.width + x;
      const light = pixels[index * 4];
      if (light > 42 && y < roof) roof = y;
      if (light > 55) sites.push(index);
    }
    roofs.lineTo(x - 500, SKYLINE_TOP + roof);
  }
  roofs.lineTo(500, -300);
  roofs.closePath();
  if (!sites.length) return;

  for (const particle of particles) {
    const index = sites[Math.floor(Math.random() * sites.length)];
    particle.targetX = index % plate.width - 500;
    particle.targetY = SKYLINE_TOP + Math.floor(index / plate.width);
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

function orbit(ctx: CanvasRenderingContext2D, progress: number) {
  const start = -Math.PI / 2;
  const end = start + progress * TAU;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#ffffff35";
  ctx.beginPath();
  ctx.arc(0, -22, 179, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = "#f5e9e2";
  ctx.beginPath();
  ctx.arc(0, -22, 179, start, end);
  ctx.stroke();

  // Tapered orbit adapted from Kara's Comet loader (21st.dev/@my/components/loader).
  ctx.fillStyle = "#ff3442";
  for (let i = 0; i < 7; i++) {
    const angle = end - i * 0.073;
    ctx.beginPath();
    ctx.arc(179 * Math.cos(angle), -22 + 179 * Math.sin(angle), 5 * (1 - i * 0.14), 0, TAU);
    ctx.fill();
  }
}

export function startParticles(canvas: HTMLCanvasElement, image: HTMLImageElement, counter: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const particles = Array.from({ length: innerWidth < 650 ? 4800 : 8700 }, makeParticle);
  const moon = drawMoon();
  const stars = Array.from({ length: 560 }, () => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * TAU,
  }));
  let roofs: Path2D | undefined;
  let pointerX = Infinity;
  let pointerY = Infinity;
  let scale = 1;
  function resize() {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    scale = Math.min(innerWidth * (innerWidth < 720 ? 1.18 : 0.84), innerHeight * 1.38, 1210) / 1000;
    ctx?.setTransform(scale * density, 0, 0, scale * density, canvas.width / 2, canvas.height / 2);
  }
  resize();
  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("resize", resize, options);
  canvas.addEventListener("pointermove", event => {
    pointerX = (event.clientX - canvas.clientWidth / 2) / scale;
    pointerY = (event.clientY - canvas.clientHeight / 2) / scale;
  }, options);
  canvas.addEventListener("pointerleave", () => { pointerX = Infinity; }, options);

  const start = performance.now();
  const onLoad = () => {
    // Keep destinations fixed once the star starts breaking apart.
    if (performance.now() - start < 980) roofs = sampleSkyline(image, particles);
  };
  if (image.complete && image.naturalWidth) onLoad();
  else image.addEventListener("load", onLoad, options);

  let frame = 0;
  function render(context: CanvasRenderingContext2D, time: number) {
    const width = canvas.clientWidth / scale;
    const height = canvas.clientHeight / scale;
    const progress = ease(time / 1.08);
    const reveal = ease((time - 1.05) / 0.95);
    const settle = ease((time - 1.68) / 0.6);
    context.clearRect(-width / 2, -height / 2, width, height);
    context.fillStyle = "#fff";
    for (const star of stars) {
      const size = star.phase > 6 ? 2 : 1;
      context.globalAlpha = (0.24 + 0.19 * Math.sin(time * 2 + star.phase)) * (1 - star.y);
      context.fillRect((star.x - 0.5) * width, (star.y - 0.5) * height, size, size);
    }
    context.globalAlpha = 1 - ease((time - 1.08) / 0.34);
    if (context.globalAlpha > 0) orbit(context, progress);
    if (time < 1.45 || counter.style.opacity !== "0") {
      counter.textContent = Math.round(progress * 100) + "%";
      counter.style.opacity = String(context.globalAlpha);
    }

    if (reveal > 0) {
      context.save();
      if (roofs) context.clip(roofs);
      context.globalAlpha = reveal;
      const radius = MOON_RADIUS * (0.65 + 0.35 * reveal);
      const y = MOON_Y + (1 - reveal) * 130;
      context.drawImage(moon, MOON_X - radius, y - radius, radius * 2, radius * 2);
      context.restore();
    }

    if (roofs && settle > 0) {
      context.globalAlpha = settle;
      context.globalCompositeOperation = "screen";
      context.drawImage(image, -500, SKYLINE_TOP, SKYLINE_WIDTH, SKYLINE_HEIGHT);
      context.globalCompositeOperation = "source-over";
    }
    context.fillStyle = "#fff8ee";
    const rotation = (1 - progress) * -0.86;
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    const spread = 1 + 0.25 * (1 - progress);
    const size = Math.max(1.18, 0.85 / scale);
    const brightness = (0.28 + 0.72 * progress) * (1 - settle * 0.76);
    for (const particle of particles) {
      const t = ease((time - 0.98 - particle.delay * 0.38) / 0.83);
      const arc = 4 * t * (1 - t);
      const x = (particle.x * cosine - particle.y * sine) * spread;
      const y = (particle.x * sine + particle.y * cosine) * spread - 22;
      let px = x + (particle.targetX - x) * t + particle.drift * arc * 150;
      let py = y + (particle.targetY - y) * t - (particle.delay - 0.36) * arc * 350;
      const dx = px - pointerX;
      const dy = py - pointerY;
      const distance = dx * dx + dy * dy;
      if (distance < 4900) {
        const shift = 1.8 * (1 - distance / 4900) ** 2;
        px += dx * shift;
        py += dy * shift;
      }
      context.globalAlpha = (0.27 + 0.68 * particle.delay) * brightness;
      context.fillRect(px, py, size, size);
    }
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
