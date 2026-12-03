import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { processHunterSpriteTransparency } from "../app/game/hunterSpriteAtlas.ts";

const catalogue = JSON.parse(await readFile("app/game/systems/pitDlcCatalogue.generated.json", "utf8"));
const { fighterIds } = JSON.parse(await readFile("app/game/data/pitBaseRoster.json", "utf8"));
const baseIds = new Set(fighterIds);
const packs = [...catalogue.packs].sort((a, b) => a.fighterId < b.fighterId ? -1 : a.fighterId > b.fighterId ? 1 : 0);
const cellWidth = 128, cellHeight = 176, columns = 16;
const rows = Math.ceil(packs.length / columns);
const layers = [];

async function readPose(pack) {
  const directory = path.join(baseIds.has(pack.fighterId) ? "public/game/the-pit/base" : "public/game/dlc/the-pit", pack.id);
  const manifest = JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8"));
  const files = manifest.files.map(file => file.path);
  const portrait = files.find(file => file === "assets/roster-icon.webp")
    ?? files.find(file => file.endsWith(`/film-plates/${pack.fighterId}.png`));
  if (portrait) {
    return sharp(path.join(directory, portrait)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  }

  // Machiko and Theta use their authored first idle frame and the game's colour key.
  const animations = JSON.parse(await readFile(path.join(directory, "assets/data/animations.json"), "utf8"));
  for (const { atlas } of animations) {
    const idle = atlas.clips.find(clip => clip.id === "idle" && clip.facing === "right" && clip.status === "validated");
    if (!idle) continue;
    const frame = idle.frames[0];
    const page = atlas.pages.find(entry => entry.id === frame.pageId && entry.status === "validated");
    if (!page) continue;
    const [left, top, width, height] = frame.rect;
    const { data, info } = await sharp(path.join(directory, "assets", page.src))
      .extract({ left, top, width, height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const prepared = processHunterSpriteTransparency(new Uint8ClampedArray(data), width, height, page.transparency);
    return { data: Buffer.from(prepared.pixels), info };
  }
  throw new Error(`No validated portrait or idle pose for ${pack.fighterId}`);
}

async function createCell(pack) {
  const { data, info: { width, height } } = await readPose(pack);
  let left = width, top = height, right = -1, bottom = -1, transparent = 0;
  for (let pixel = 0; pixel < width * height; pixel++) {
    const offset = pixel * 4;
    // Core artwork contains the silhouette only: discard all source RGB.
    data.fill(0, offset, offset + 3);
    if (data[offset + 3] < 8) {
      transparent++;
      data[offset + 3] = 0;
      continue;
    }
    const x = pixel % width, y = Math.floor(pixel / width);
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  if (right < left || transparent < width * height * 0.02 || transparent > width * height * 0.99) {
    throw new Error(`No usable silhouette in ${pack.fighterId}`);
  }
  const silhouette = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize(cellWidth - 8, cellHeight - 8, { fit: "contain", background: "#0000" })
    .extend({ top: 4, bottom: 4, left: 4, right: 4, background: "#0000" })
    .raw().toBuffer();
  // Eight coverage levels keep the antialiased outline legible on small roster tiles.
  for (let offset = 3; offset < silhouette.length; offset += 4) {
    silhouette[offset] = Math.round(Math.round(silhouette[offset] * 7 / 255) * 255 / 7);
  }
  return sharp(silhouette, { raw: { width: cellWidth, height: cellHeight, channels: 4 } }).png().toBuffer();
}

for (const [index, pack] of packs.entries()) {
  layers.push({ input: await createCell(pack), left: index % columns * cellWidth, top: Math.floor(index / columns) * cellHeight });
}
const destination = "public/game/interface/the-pit";
await mkdir(destination, { recursive: true });
await sharp({ create: { width: cellWidth * columns, height: cellHeight * rows, channels: 4, background: "#0000" } })
  .composite(layers).webp({ lossless: true, effort: 6 }).toFile(path.join(destination, "silhouettes.webp"));
await writeFile("app/game/data/pitDlcSilhouetteAtlas.json",
  JSON.stringify({ cellWidth, cellHeight, columns, rows, fighters: packs.map(pack => pack.fighterId) }, null, 2) + "\n");
console.log(`Built ${packs.length} fighter silhouettes on a ${columns * cellWidth} × ${rows * cellHeight} atlas.`);
