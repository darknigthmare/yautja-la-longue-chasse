import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const scheme = "v19-centered-chroma-10pct-lossless";
const sha256 = buffer => createHash("sha256").update(buffer).digest("hex");

function canvasFor(width, height, chroma) {
  if (!["#00FF00", "#FF00FF"].includes(chroma)) throw new Error("Clé chroma V19 inconnue");
  // One eighth of the original size on each side is one tenth of the final canvas.
  const horizontal = Math.ceil(width / 8);
  const vertical = Math.ceil(height / 8);
  return { scheme, chroma, left: horizontal, right: horizontal, top: vertical, bottom: vertical };
}

async function rgb(source) {
  return sharp(source).toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
}

async function opaquePngMetadata(originalPng) {
  const image = sharp(originalPng);
  const meta = await image.metadata();
  if (meta.format !== "png") throw new Error("Source PNG originale requise");
  if (meta.hasAlpha) {
    const alpha = await image.extractChannel("alpha").raw().toBuffer();
    if (!alpha.every(value => value === 255)) throw new Error("Fond chroma opaque requis");
  }
  return meta;
}

/** The new master preserves the complete decoded artwork and adds only exact key-coloured pixels. */
export async function frameV19Master(originalPng, chroma) {
  const meta = await opaquePngMetadata(originalPng);
  const canvas = canvasFor(meta.width, meta.height, chroma);
  const { left, right, top, bottom } = canvas;
  const master = await sharp(originalPng).toColourspace("srgb").removeAlpha()
    .extend({ left, right, top, bottom, background: chroma })
    .webp({ lossless: true, effort: 2 }).toBuffer();
  return { master, canvas };
}

export async function verifyV19MasterCanvas(originalPng, masterWebp, chroma, record) {
  await opaquePngMetadata(originalPng);
  const [source, master] = await Promise.all([rgb(originalPng), rgb(masterWebp)]);
  const width = source.info.width;
  const height = source.info.height;
  const canvas = canvasFor(width, height, chroma);
  for (const [key, value] of Object.entries(canvas)) {
    if (record?.[key] !== value) throw new Error("Recette de cadre incorrecte : " + key);
  }
  const fullWidth = width + canvas.left + canvas.right;
  const fullHeight = height + canvas.top + canvas.bottom;
  if (master.info.width !== fullWidth || master.info.height !== fullHeight) {
    throw new Error("Dimensions du master incompatibles avec le cadre V19");
  }
  const stride = fullWidth * 3;
  const color = Buffer.from(chroma.slice(1), "hex");
  const backgroundRow = Buffer.alloc(stride, color);
  for (let y = 0; y < fullHeight; y++) {
    const row = master.data.subarray(y * stride, (y + 1) * stride);
    const sourceY = y - canvas.top;
    if (sourceY < 0 || sourceY >= height) {
      if (!row.equals(backgroundRow)) throw new Error("Bord horizontal chroma altéré");
      continue;
    }
    const start = canvas.left * 3;
    const end = start + width * 3;
    const original = source.data.subarray(sourceY * width * 3, (sourceY + 1) * width * 3);
    if (!row.subarray(start, end).equals(original)) throw new Error("Pixels de la source modifiés");
    if (!row.subarray(0, start).equals(backgroundRow.subarray(0, start)) ||
        !row.subarray(end).equals(backgroundRow.subarray(end))) {
      throw new Error("Bord vertical chroma altéré");
    }
  }
  return { width: fullWidth, height: fullHeight, sourceWidth: width, sourceHeight: height,
    sourceRgbSha256: sha256(source.data), masterRgbSha256: sha256(master.data) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, chroma, output] = process.argv.slice(2);
  if (!input || !chroma || !output) throw new Error("Usage : node scripts/frame-biome-decor-v19-master.mjs source.png '#00FF00' master.webp");
  const source = await readFile(input);
  const { master, canvas } = await frameV19Master(source, chroma);
  const check = await verifyV19MasterCanvas(source, master, chroma, canvas);
  await writeFile(output, master, { flag: "wx" });
  console.log(JSON.stringify({ canvas, check, sha256: sha256(master), bytes: master.length }));
}
