import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const original = name => resolve(root, "art-source/warp-w01-guet", name);
const runtime = "public/game/warp/w01";
const destination = name => resolve(root, runtime, name);
const sourceSheet = "champion-source.png";
const sourceTower = "tour-source.png";
const frameWidth = 400;
const frameHeight = 304;
const floorY = 296;
const scale = 0.43;
const alphaThreshold = 32;
const poses = [
  { name: "ready", column: 0, row: 0, pivotX: 322 },
  { name: "guard", column: 1, row: 0, pivotX: 928 },
  { name: "lunge", column: 0, row: 1, pivotX: 410 },
  { name: "off-balance", column: 1, row: 1, pivotX: 1024 },
];
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

function opaqueBounds(pixels, width, height, channels) {
  let left = width, top = height, right = 0, bottom = 0, visible = 0;
  assert.equal(channels, 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * channels + 3] < alphaThreshold) continue;
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + 1);
    bottom = Math.max(bottom, y + 1);
    visible++;
  }
  assert.ok(visible > 30_000 && visible < width * height * 0.74,
    "Each original pose needs a visible figure and a transparent gutter");
  return { left, top, width: right - left, height: bottom - top };
}

function transparentCut(pixels, width, height, vertical) {
  const size = vertical ? width : height;
  const other = vertical ? height : width;
  const middle = Math.floor(size / 2);
  for (let offset = 0; offset <= Math.ceil(size / 20); offset++) {
    for (const line of new Set([middle + offset, middle - offset])) {
      let occupied = false;
      for (let step = 0; step < other; step++) {
        const x = vertical ? line : step, y = vertical ? step : line;
        if (pixels[(y * width + x) * 4 + 3] >= alphaThreshold) {
          occupied = true;
          break;
        }
      }
      if (!occupied) return line;
    }
  }
  throw Error("No transparent central gutter in the original champion sheet");
}

const [sheet, tower] = await Promise.all([readFile(original(sourceSheet)), readFile(original(sourceTower))]);
const [sheetInfo, towerInfo] = await Promise.all([sharp(sheet).metadata(), sharp(tower).metadata()]);
assert.equal(sheetInfo.width, 1254);
assert.equal(sheetInfo.height, 1254);
assert.equal(sheetInfo.hasAlpha, true);
assert.equal(towerInfo.width, 1536);
assert.equal(towerInfo.height, 1024);
await mkdir(destination("."), { recursive: true });

const pixels = await sharp(sheet).ensureAlpha().raw().toBuffer();
const columns = [0, transparentCut(pixels, sheetInfo.width, sheetInfo.height, true), sheetInfo.width];
const rows = [0, transparentCut(pixels, sheetInfo.width, sheetInfo.height, false), sheetInfo.height];
const assets = [];
for (const { name, column, row, pivotX } of poses) {
  const cell = await sharp(sheet).extract({
    left: columns[column], top: rows[row],
    width: columns[column + 1] - columns[column], height: rows[row + 1] - rows[row],
  }).png().toBuffer();
  const { data, info } = await sharp(cell).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bounds = opaqueBounds(data, info.width, info.height, info.channels);
  const width = Math.round(bounds.width * scale), height = Math.round(bounds.height * scale);
  const left = Math.round(frameWidth / 2 + (columns[column] + bounds.left - pivotX) * scale);
  const top = floorY - height;
  assert.ok(left > 0 && top > 0 && left + width < frameWidth && top + height < frameHeight, name);
  const ink = await sharp(cell).extract(bounds).resize(width, height, { fit: "fill" }).png().toBuffer();
  const frame = await sharp({ create: { width: frameWidth, height: frameHeight, channels: 4, background: "#00000000" } })
    .composite([{ input: ink, left, top }]).webp({ lossless: true }).toBuffer();
  const filename = "champion-" + name + ".webp";
  await writeFile(destination(filename), frame);
  assets.push({
    id: name, path: "/" + runtime.slice("public/".length) + "/" + filename,
    width: frameWidth, height: frameHeight, sha256: sha256(frame), bytes: frame.length,
    pivot: { x: frameWidth / 2, y: floorY }, alpha: true,
  });
}
const towerAsset = await sharp(tower).removeAlpha().resize({ width: 1440 }).webp({ quality: 84 }).toBuffer();
const towerFilename = "tour.webp";
await writeFile(destination(towerFilename), towerAsset);
assets.push({
  id: "tour", path: "/" + runtime.slice("public/".length) + "/" + towerFilename,
  width: 1440, height: 960, sha256: sha256(towerAsset), bytes: towerAsset.length, alpha: false,
});
const manifest = {
  version: 1, branch: "W-01", episode: "Le champion de la falaise",
  creation: "Illustrations originales ImageGen créées pour cette expédition",
  artReview: "contrôles techniques et intégration, validation artistique humaine à faire",
  originals: [
    { path: "art-source/warp-w01-guet/" + sourceSheet, sha256: sha256(sheet), bytes: sheet.length },
    { path: "art-source/warp-w01-guet/" + sourceTower, sha256: sha256(tower), bytes: tower.length },
  ],
  assets,
};
await writeFile(destination("manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
