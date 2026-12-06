import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// Reproducible geometric crops only. Generated RGB and alpha samples are retained.
const root = "art-source/clan-war-v235";
const output = "public/game/clan-war/v235/units";
const all = [0, 1, 2, 3];
const standardRows = second => [
  { index: 0, count: 4, selected: all, motion: "walk" },
  { index: 1, count: 4, selected: all, motion: second },
];
const configs = [
  { id: "u02-right", unitId: "W3-U02", label: "Éclaireur de crête", facing: "right", source: "u02-right-original.png", rows: standardRows("idle") },
  { id: "u02-left", unitId: "W3-U02", label: "Éclaireur de crête", facing: "left", source: "u02-left-original.png", rows: standardRows("idle") },
  { id: "u05-right", unitId: "W3-U05", label: "Guetteur des ombres", facing: "right", source: "u05-right-original.png", rows: standardRows("idle") },
  { id: "u05-left", unitId: "W3-U05", label: "Guetteur des ombres", facing: "left", source: "u05-left-original.png", rows: [
    { index: 0, count: 4, selected: all, motion: "walk" },
    { index: 1, count: 5, selected: [0, 2, 3, 4], motion: "idle" },
  ] },
  { id: "u09-right", unitId: "W3-U09", label: "Gardiens à disque", facing: "right", source: "u09-right-guard-original.png", rows: standardRows("idle") },
  { id: "u09-left", unitId: "W3-U09", label: "Gardiens à disque", facing: "left", source: "u09-left-original.png", rows: [{ index: 0, count: 4, selected: all, motion: "walk" }] },
  { id: "u09-left-attack", unitId: "W3-U09", label: "Gardiens à disque", facing: "left", source: "u09-left-attack-separated-original.png", rowCount: 1, referenceBodyHeight: 606, rows: [{ index: 0, count: 4, selected: all, motion: "attack" }] },
  { id: "u20-right", unitId: "W3-U20", label: "Artisans d’ancrage", facing: "right", source: "u20-right-original.png", rows: standardRows("idle") },
  { id: "u20-left", unitId: "W3-U20", label: "Artisans d’ancrage", facing: "left", source: "u20-left-carry-correction-original.png", rows: standardRows("idle") },
];

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const manifest = { schema: "yautja.clan-war-unit-art.v235", sourceCommit: "ef2484d",
  classification: "original-project-masked-variants", humanArtValidated: false,
  canonCertified: false, mirrored: false, pixelProcessing: "geometric-crops-only",
  entries: [] };
const audit = { generatedOn: "2026-12-04", generator: "built-in image_gen.imagegen",
  pixelProcessing: "geometric-crops-only", meaningfulAlphaThreshold: 16,
  pivotMethod: "median opaque x in lower torso band, max opaque foot y; not collision geometry",
  sources: [], frames: [], rejected: [
    { source: "u09-right-original.png", reason: "Bottom-row hand continuity uncertain: the disc transfers to the visible near arm. Not used in runtime." },
    { source: "u09-right-hand-correction-original.png", reason: "Correction did not resolve extended-arm anatomical ambiguity. Not used in runtime." },
    { source: "u09-left-original.png", region: "bottom row", reason: "Insufficient horizontal separation for clean geometric extraction of extended arms. Replaced with separately generated spaced poses." },
    { source: "u20-left-original.png", reason: "Duplicate reel and tool-hand inconsistencies in several frames. Replaced with a low-carrying-pose variant." },
    { source: "u05-left-original.png", region: "bottom row, second figure", reason: "Extra near-duplicate guard pose omitted; four meaningful guard states retained from five supplied." },
  ] };

for (const config of configs) {
  const source = `${root}/${config.source}`, bytes = await readFile(source);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
  let transparent = 0, maxAlpha = 0;
  for (let i = 3; i < data.length; i += 4) { if (!data[i]) transparent++; maxAlpha = Math.max(maxAlpha, data[i]); }
  assert(transparent > info.width * info.height * .2 && maxAlpha > 200, `${config.id}: missing visible alpha content`);
  audit.sources.push({ id: config.id, src: source, width: info.width, height: info.height,
    sha256: sha(bytes), fullyTransparentFraction: transparent / (info.width * info.height), maxAlpha });
  for (const row of config.rows) {
    const rowCount = config.rowCount ?? 2;
    const y0 = Math.round(row.index * info.height / rowCount), y1 = Math.round((row.index + 1) * info.height / rowCount);
    const xOccupied = [];
    for (let x = 0; x < info.width; x++) {
      let n = 0; for (let y = y0; y < y1; y++) if (alpha(x, y) > 16) n++;
      if (n > 3) xOccupied.push(x);
    }
    assert(xOccupied.length, `${config.id}: empty row`);
    const groups = []; let start = xOccupied[0], previous = start;
    for (const x of xOccupied.slice(1)) {
      if (x - previous > 6) { groups.push([start, previous + 1]); start = x; }
      previous = x;
    }
    groups.push([start, previous + 1]);
    assert.equal(groups.length, row.count, `${config.id}: expected separated row figures`);
    const entry = { unitId: config.unitId, label: config.label, facing: config.facing,
      motion: row.motion, fps: row.motion === "idle" ? 4 : 8,
      referenceBodyHeight: config.referenceBodyHeight ?? 470, frames: [] };
    for (const [frameIndex, sourceIndex] of row.selected.entries()) {
      const boundsLeft = sourceIndex ? Math.floor((groups[sourceIndex - 1][1] + groups[sourceIndex][0]) / 2) : 0;
      const boundsRight = sourceIndex + 1 < groups.length ? Math.floor((groups[sourceIndex][1] + groups[sourceIndex + 1][0]) / 2) : info.width;
      let l = boundsRight, t = y1, r = boundsLeft, b = y0, foot = y0, visible = 0;
      for (let y = y0; y < y1; y++) for (let x = boundsLeft; x < boundsRight; x++) {
        const a = alpha(x, y); if (a > 128) foot = Math.max(foot, y);
        if (a <= 16) continue; visible++; l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + 1); b = Math.max(b, y + 1);
      }
      assert(visible && l > boundsLeft && r < boundsRight && t > y0 && b < y1, `${config.id}/${row.motion}/${frameIndex}: clipped cell`);
      const x = Math.max(boundsLeft, l - 8), y = Math.max(y0, t - 8);
      const width = Math.min(boundsRight, r + 8) - x, height = Math.min(y1, b + 8) - y;
      const bodyXs = [];
      for (let yy = Math.round(t + (b - t) * .54); yy < Math.round(t + (b - t) * .65); yy++) {
        for (let xx = l; xx < r; xx++) if (alpha(xx, yy) > 128) bodyXs.push(xx);
      }
      bodyXs.sort((a, b) => a - b); assert(bodyXs.length);
      const pivot = [bodyXs[Math.floor(bodyXs.length / 2)] - x, foot - y];
      const directory = `${output}/${config.unitId.toLowerCase().replace("w3-", "")}/${config.facing}`;
      await mkdir(directory, { recursive: true });
      const file = `${directory}/${row.motion}-${String(frameIndex).padStart(2, "0")}.png`;
      await sharp(bytes).extract({ left: x, top: y, width, height }).png().toFile(file);
      const cropBytes = await readFile(file), cropped = await sharp(cropBytes).ensureAlpha().raw().toBuffer();
      let cropTransparent = 0, borderMaxAlpha = 0, pixelMismatches = 0;
      for (let yy = 0; yy < height; yy++) for (let xx = 0; xx < width; xx++) {
        const offset = (yy * width + xx) * 4, sourceOffset = ((y + yy) * info.width + x + xx) * 4;
        for (let c = 0; c < 4; c++) if (cropped[offset + c] !== data[sourceOffset + c]) pixelMismatches++;
        const a = cropped[offset + 3]; if (!a) cropTransparent++;
        if (!xx || !yy || xx === width - 1 || yy === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, a);
      }
      assert.equal(pixelMismatches, 0, `${file}: generated samples changed`);
      assert(cropTransparent > 0 && borderMaxAlpha <= 16, `${file}: missing transparency or meaningful clipping`);
      assert(pivot[0] >= 0 && pivot[0] <= width && pivot[1] >= 0 && pivot[1] <= height);
      entry.frames.push({ rect: [0, 0, width, height], pivot,
        src: `/${file.replace(/^public\//, "")}`, width, height });
      audit.frames.push({ unitId: config.unitId, facing: config.facing, motion: row.motion,
        frameIndex, source, sourceFigureIndex: sourceIndex, sourceRect: [x, y, width, height],
        file, sha256: sha(cropBytes), rawPixelSha256: sha(cropped), width, height, pivot,
        transparentPixels: cropTransparent, meaningfulPixels: visible, borderMaxAlpha, pixelMismatches });
    }
    manifest.entries.push(entry);
  }
}
assert.equal(manifest.entries.length, 16);
assert.equal(audit.frames.length, 64);
assert.equal(new Set(audit.frames.map(f => f.file)).size, 64);
assert.equal(new Set(audit.frames.map(f => f.rawPixelSha256)).size, 64);
await writeFile("app/game/data/clanWarUnitArtV235.json", JSON.stringify(manifest, null, 2) + "\n");
await writeFile(`${root}/unit-art-audit.json`, JSON.stringify(audit, null, 2) + "\n");
console.log(JSON.stringify({ retainedOriginals: audit.sources.length, entries: manifest.entries.length,
  independentPoses: audit.frames.length, pixelPreservation: "all RGBA samples match source rectangles",
  unitIds: [...new Set(manifest.entries.map(e => e.unitId))] }, null, 2));
