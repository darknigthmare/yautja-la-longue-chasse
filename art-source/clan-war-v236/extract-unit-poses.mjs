import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// Exact geometric crops. No resizing, mirroring, recolouring or alpha reconstruction.
const root = "art-source/clan-war-v236";
const output = "public/game/clan-war/v236/units";
const configs = JSON.parse(await readFile(`${root}/unit-extraction-config.json`, "utf8"));
const sourceCommit = "063f4ae8b42c35e2388f4cdc2cd48e479b14c067";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const saturatedRedOpacity = bytes => {
  const result = { count: 0, maxAlpha: 0, alpha0: 0, alpha1to3: 0, alpha4to16: 0, alpha17to128: 0, alphaAbove128: 0 };
  for (let i = 0; i < bytes.length; i += 4) {
    if (bytes[i] <= 200 || bytes[i + 1] >= 45 || bytes[i + 2] >= 45) continue;
    const a = bytes[i + 3]; result.count++; result.maxAlpha = Math.max(result.maxAlpha, a);
    result[a === 0 ? "alpha0" : a <= 3 ? "alpha1to3" : a <= 16 ? "alpha4to16" : a <= 128 ? "alpha17to128" : "alphaAbove128"]++;
  }
  return result;
};
const manifest = { schema: "yautja.clan-war-unit-art.v236", sourceCommit,
  classification: "original-project-native-role-animations", humanArtValidated: false,
  canonCertified: false, mirrored: false, pixelProcessing: "geometric-crops-only", entries: [] };
const audit = { generatedOn: "2026-12-04", generator: "built-in image_gen.imagegen", sourceCommit,
  pixelProcessing: "geometric-crops-only", meaningfulAlphaThreshold: 16,
  saturatedRedCriterion: "unpremultiplied RGB: R > 200, G < 45, B < 45; no image alteration",
  pivotMethod: "median opaque x in lower torso band, maximum opaque foot y; not collision geometry",
  referenceBodyHeightMethod: "median meaningful-alpha silhouette height over eight generated poses; carried equipment is included when taller than the head",
  humanArtValidated: false, canonCertified: false,
  rejectedSources: configs.flatMap(c => (c.supersededSources ?? []).map(s => ({ unitId: c.unitId, ...s }))),
  sources: [], frames: [] };

for (const config of configs.filter(c => c.status === "retained")) {
  const source = `${root}/${config.source}`, bytes = await readFile(source);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
  let transparent = 0, maxAlpha = 0;
  for (let i = 3; i < data.length; i += 4) { if (!data[i]) transparent++; maxAlpha = Math.max(maxAlpha, data[i]); }
  assert(transparent > info.width * info.height * .2 && maxAlpha > 200, `${config.unitId}: invalid visible alpha`);
  const sourceRecord = { unitId: config.unitId, src: source, width: info.width, height: info.height,
    sha256: sha(bytes), fullyTransparentFraction: transparent / (info.width * info.height), maxAlpha,
    saturatedRedOpacity: saturatedRedOpacity(data),
    visualReview: config.visualReview, reference: config.reference };
  audit.sources.push(sourceRecord);
  const unitEntries = [], heights = [];
  for (const [rowIndex, facing] of ["right", "left"].entries()) {
    const y0 = Math.round(rowIndex * info.height / 2), y1 = Math.round((rowIndex + 1) * info.height / 2);
    const occupied = [];
    for (let x = 0; x < info.width; x++) {
      let n = 0; for (let y = y0; y < y1; y++) if (alpha(x, y) > 16) n++;
      if (n > 3) occupied.push(x);
    }
    assert(occupied.length, `${config.unitId}/${facing}: empty row`);
    const groups = []; let start = occupied[0], previous = start;
    for (const x of occupied.slice(1)) {
      if (x - previous > 6) { groups.push([start, previous + 1]); start = x; }
      previous = x;
    }
    groups.push([start, previous + 1]);
    assert.equal(groups.length, 4, `${config.unitId}/${facing}: expected four separated figures`);
    const entry = { unitId: config.unitId, label: config.label, facing, motion: "walk", fps: 8,
      referenceBodyHeight: 0, frames: [] };
    for (let index = 0; index < 4; index++) {
      const boundsLeft = index ? Math.floor((groups[index - 1][1] + groups[index][0]) / 2) : 0;
      const boundsRight = index < 3 ? Math.floor((groups[index][1] + groups[index + 1][0]) / 2) : info.width;
      let l = boundsRight, t = y1, r = boundsLeft, b = y0, foot = y0, visible = 0;
      for (let y = y0; y < y1; y++) for (let x = boundsLeft; x < boundsRight; x++) {
        const a = alpha(x, y); if (a > 128) foot = Math.max(foot, y);
        if (a <= 16) continue; visible++; l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + 1); b = Math.max(b, y + 1);
      }
      assert(visible && l > boundsLeft && r < boundsRight && t > y0 && b < y1, `${config.unitId}/${facing}/${index}: clipped figure`);
      heights.push(b - t);
      const x = Math.max(boundsLeft, l - 8), y = Math.max(y0, t - 8);
      const width = Math.min(boundsRight, r + 8) - x, height = Math.min(y1, b + 8) - y;
      const bodyXs = [];
      for (let yy = Math.round(t + (b - t) * .54); yy < Math.round(t + (b - t) * .65); yy++) {
        for (let xx = l; xx < r; xx++) if (alpha(xx, yy) > 128) bodyXs.push(xx);
      }
      assert(bodyXs.length); const pivot = [median(bodyXs) - x, foot - y];
      const directory = `${output}/${config.unitId.toLowerCase().replace("w3-", "")}/${facing}`;
      await mkdir(directory, { recursive: true });
      const file = `${directory}/walk-${String(index).padStart(2, "0")}.png`;
      const encodedCrop = await sharp(bytes).extract({ left: x, top: y, width, height }).png().toBuffer();
      let cropBytes;
      try {
        cropBytes = await readFile(file);
        assert(cropBytes.equals(encodedCrop), `${file}: refusing to overwrite an existing different PNG`);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        await writeFile(file, encodedCrop, { flag: "wx" });
        cropBytes = encodedCrop;
      }
      const cropped = await sharp(cropBytes).ensureAlpha().raw().toBuffer();
      let cropTransparent = 0, borderMaxAlpha = 0, pixelMismatches = 0;
      for (let yy = 0; yy < height; yy++) for (let xx = 0; xx < width; xx++) {
        const offset = (yy * width + xx) * 4, sourceOffset = ((y + yy) * info.width + x + xx) * 4;
        for (let c = 0; c < 4; c++) if (cropped[offset + c] !== data[sourceOffset + c]) pixelMismatches++;
        const a = cropped[offset + 3]; if (!a) cropTransparent++;
        if (!xx || !yy || xx === width - 1 || yy === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, a);
      }
      assert.equal(pixelMismatches, 0, `${file}: generated samples changed`);
      assert(cropTransparent > 0 && borderMaxAlpha <= 16, `${file}: missing transparency or edge clipping`);
      assert(pivot[0] >= 0 && pivot[0] <= width && pivot[1] >= 0 && pivot[1] <= height);
      entry.frames.push({ rect: [0, 0, width, height], pivot, src: `/${file.replace(/^public\//, "")}`, width, height });
      audit.frames.push({ unitId: config.unitId, facing, motion: "walk", frameIndex: index,
        source, sourceRect: [x, y, width, height], file, sha256: sha(cropBytes), rawPixelSha256: sha(cropped),
        width, height, pivot, meaningfulSilhouetteHeight: b - t, transparentPixels: cropTransparent,
        meaningfulPixels: visible, borderMaxAlpha, pixelMismatches, saturatedRedOpacity: saturatedRedOpacity(cropped) });
    }
    unitEntries.push(entry);
  }
  sourceRecord.referenceBodyHeight = median(heights);
  for (const e of unitEntries) { e.referenceBodyHeight = sourceRecord.referenceBodyHeight; manifest.entries.push(e); }
}
assert.equal(new Set(audit.frames.map(f => f.file)).size, audit.frames.length);
assert.equal(new Set(audit.frames.map(f => f.rawPixelSha256)).size, audit.frames.length, "identical raw poses");
await writeFile("app/game/data/clanWarUnitArtV236.json", JSON.stringify(manifest, null, 2) + "\n");
await writeFile(`${root}/unit-art-audit.json`, JSON.stringify(audit, null, 2) + "\n");
const catalogue = JSON.parse(await readFile(`${root}/unit-animation-catalogue.json`, "utf8"));
for (const unit of catalogue.units) {
  const additions = manifest.entries.filter(e => e.unitId === unit.unitId);
  unit.v236DeliveredFrames = additions.reduce((sum, e) => sum + e.frames.length, 0);
  unit.v236DeliveredSequences = additions.map(e => ({ facing: e.facing, motion: e.motion, frames: e.frames.length }));
  unit.currentMissingAnimatedSequences = unit.missingAnimatedSequences.filter(m => !additions.some(e => e.facing === m.facing && e.motion === m.motion));
}
catalogue.v236GeneratedFrames = audit.frames.length;
catalogue.currentWalkingCompleteUnits = catalogue.units.filter(u => !u.currentMissingAnimatedSequences.some(m => m.motion === "walk")).length;
catalogue.currentAnimatedSequenceCounts = Object.fromEntries(["walk", "idle", "attack"].map(motion => [motion,
  catalogue.units.reduce((sum, unit) => sum + unit.animatedSequences.filter(e => e.motion === motion).length
    + unit.v236DeliveredSequences.filter(e => e.motion === motion).length, 0)]));
catalogue.currentStaticOnlyUnits = catalogue.units.filter(u => !u.animatedSequences.length && !u.v236DeliveredSequences.length).map(u => u.unitId);
catalogue.separateFixedViews = "The 24 RTS directional stills in clanWarDirectionalArtV236.json are not walking animation frames and are excluded from these sequence counts.";
await writeFile(`${root}/unit-animation-catalogue.json`, JSON.stringify(catalogue, null, 2) + "\n");
console.log(JSON.stringify({ retainedOriginals: audit.sources.length, entries: manifest.entries.length,
  independentPoses: audit.frames.length, pixelPreservation: "all RGBA samples match source rectangles",
  unitIds: [...new Set(manifest.entries.map(e => e.unitId))] }, null, 2));
