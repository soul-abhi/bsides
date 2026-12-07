import { stat } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "public/media/delhi-street-life-ink.png";
const TARGET = "public/media/delhi-street-life-ink.webp";
const MAX_WIDTH = 3840;

const before = await stat(SOURCE);
const image = sharp(SOURCE, { failOn: "error" });
const meta = await image.metadata();

const { width, height, size } = await image
  .flatten({ background: "#000000" })
  .resize({ width: MAX_WIDTH, withoutEnlargement: true })
  .webp({ quality: 95, effort: 6, smartSubsample: true })
  .toFile(TARGET);

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
console.log(`source ${meta.width}x${meta.height} ${mb(before.size)}`);
console.log(`output ${width}x${height} ${mb(size)}`);
