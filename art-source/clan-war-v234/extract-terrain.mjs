import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const source = "art-source/clan-war-v234/terrain-kit-original.png";
const output = "public/game/clan-war/v234/terrain";
const ids = ["boulder", "spire", "fern", "stump", "cliff", "bridge", "fallen-log", "bioluminescent"];
const bytes = await readFile(source);
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const entries = [];
await mkdir(output, { recursive: true });
for (const [index, id] of ids.entries()) {
  const column = index % 4, row = Math.floor(index / 4);
  const cell = [Math.floor(column * info.width / 4), Math.floor(row * info.height / 2),
    Math.floor((column + 1) * info.width / 4), Math.floor((row + 1) * info.height / 2)];
  let left = cell[2], top = cell[3], right = cell[0], bottom = cell[1], meaningful = 0;
  for (let y = cell[1]; y < cell[3]; y++) for (let x = cell[0]; x < cell[2]; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= 16) continue;
    meaningful++; left = Math.min(left, x); right = Math.max(right, x + 1);
    top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  if (!meaningful || left <= cell[0] || top <= cell[1] || right >= cell[2] || bottom >= cell[3]) {
    throw new Error(`Sprite ${id} is empty or touches a source cell boundary.`);
  }
  const x = Math.max(cell[0], left - 8), y = Math.max(cell[1], top - 8);
  const width = Math.min(cell[2], right + 8) - x, height = Math.min(cell[3], bottom + 8) - y;
  const file = `${output}/${id}.png`;
  // A geometric crop only: the generated RGB and alpha samples are retained.
  await sharp(bytes).extract({ left: x, top: y, width, height }).png().toFile(file);
  const cut = await sharp(file).ensureAlpha().raw().toBuffer();
  let transparent = 0, borderMaxAlpha = 0;
  for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) {
    const alpha = cut[(py * width + px) * 4 + 3];
    if (alpha === 0) transparent++;
    if (px === 0 || py === 0 || px === width - 1 || py === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, alpha);
  }
  if (borderMaxAlpha > 16 || transparent === 0) throw new Error(`${id}: meaningful content clipped or transparency missing.`);
  const cropped = await readFile(file);
  entries.push({
    id, src: `/${file.replace(/^public\//, "")}`, width, height,
    pivot: [Math.round(width / 2), bottom - y],
    sourceRect: [x, y, width, height],
    sourceCell: [cell[0], cell[1], cell[2] - cell[0], cell[3] - cell[1]],
    visibleBounds: [left - x, top - y, right - x, bottom - y],
    sha256: createHash("sha256").update(cropped).digest("hex"),
    alphaAudit: { hasAlpha: true, transparentPixels: transparent, meaningfulPixels: meaningful, borderMaxAlpha, meaningfulClipping: false },
  });
}
const manifest = {
  schema: "yautja.clan-war-terrain-art.v234", sourceAtlas: source,
  sourceSize: [info.width, info.height], sourceSha256: createHash("sha256").update(bytes).digest("hex"),
  projection: "oblique-2.5d", classification: "original-project-environment",
  pixelProcessing: "geometric-crops-only", humanArtValidated: false, canonCertified: false,
  alphaNotes: "Generated low-alpha noise at 1–16/255 is preserved; crop edges contain no meaningful alpha above 16/255.",
  entries,
};
await writeFile("app/game/data/clanWarTerrainArtV234.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify(entries.map(({ id, width, height, pivot, alphaAudit }) => ({ id, width, height, pivot, alphaAudit })), null, 2));
