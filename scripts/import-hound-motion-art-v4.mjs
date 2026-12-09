/** Byte-preserved import of the six separately generated V4 hound drawings.
 * Usage: node scripts/import-hound-motion-art-v4.mjs /absolute/selection.json
 * Input: {selected:[{id,path,referenceHeight,collar:{x,y},groundPivot?}],prompts?:[]}
 * PNGs are read for dimensions/alpha and copied without any raster transform.
 */
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const input = JSON.parse(await fs.readFile(process.argv[2], "utf8"));
const manifestPath = path.join(root, "app/game/data/huntSupportArtV1.json");
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
const prefixes = ["tracker-hound-2010", "assassin-hound-2018"];
const accepted = new Set(prefixes.flatMap(prefix => ["sniff", "alert", "down"].map(pose => `${prefix}-${pose}-right`)));
const provenancePath = path.join(root, "docs/gameplay/hound-motion-art-provenance-v4.json");
let previous = { assets: [], prompts: [] };
try { previous = JSON.parse(await fs.readFile(provenancePath, "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const imported = [];
for (const spec of input.selected) {
  if (!accepted.has(spec.id)) throw new Error(`Not a V4 hound drawing: ${spec.id}`);
  if (!Number.isFinite(spec.referenceHeight) || spec.referenceHeight <= 0) throw new Error(`Missing reference height: ${spec.id}`);
  const bytes = await fs.readFile(spec.path);
  const metadata = await sharp(bytes).metadata();
  if (metadata.format !== "png" || !metadata.hasAlpha) throw new Error(`Expected a transparent source PNG: ${spec.id}`);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1, transparentPixels = 0, visiblePixels = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha === 0) transparentPixels++;
    if (alpha <= 8) continue;
    visiblePixels++;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  if (!transparentPixels || !visiblePixels) throw new Error(`Missing visible or transparent pixels: ${spec.id}`);
  const bounds = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  const groundPivot = spec.groundPivot ?? { x: Math.round(left + bounds.width / 2), y: bottom + 1 };
  for (const point of [groundPivot, spec.collar]) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.x > info.width || point.y < 0 || point.y > info.height) {
      throw new Error(`Invalid measured point: ${spec.id}`);
    }
  }
  if (spec.collarRotation !== undefined && (!Number.isFinite(spec.collarRotation) || Math.abs(spec.collarRotation) > Math.PI)) {
    throw new Error(`Invalid collar rotation: ${spec.id}`);
  }
  const prefix = prefixes.find(value => spec.id.startsWith(`${value}-`));
  const idle = manifest.assets.find(asset => asset.id === `${prefix}-idle-right`);
  if (!idle) throw new Error(`Missing same-identity reference: ${spec.id}`);
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  const src = `/assets/hunt-support-v1/${spec.id}.png`;
  await fs.copyFile(spec.path, path.join(root, "public", src));
  const asset = { id: spec.id, src, width: info.width, height: info.height, bounds,
    pivot: groundPivot, nativeFacing: "right", artStatus: "generated-unvalidated",
    canonicalFidelity: "not-certified-1-to-1", sourceUrls: [...idle.sourceUrls],
    sha256, bytes: bytes.length, transparentPixels, visiblePixels, boundsAlphaThreshold: 8,
    generatedSource: path.basename(spec.path), houndFrameV4: { referenceHeight: spec.referenceHeight, groundPivot, collar: spec.collar,
      ...(spec.collarRotation !== undefined ? { collarRotation: spec.collarRotation } : {}) } };
  manifest.assets = manifest.assets.filter(entry => entry.id !== spec.id); manifest.assets.push(asset);
  imported.push({ id: spec.id, src, sha256, bytes: bytes.length, generatedSource: asset.generatedSource,
    referenceAssetId: idle.id, referenceAssetSha256: idle.sha256, sourceUrls: asset.sourceUrls,
    width: info.width, height: info.height, bounds, houndFrameV4: asset.houndFrameV4,
    edgeContact: { left: left === 0, top: top === 0, right: right === info.width - 1, bottom: bottom === info.height - 1 } });
}
manifest.assets.sort((a, b) => a.id.localeCompare(b.id));
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
const byId = new Map(previous.assets.map(asset => [asset.id, asset]));
for (const asset of imported) byId.set(asset.id, asset);
const promptById = new Map(previous.prompts.map(prompt => [prompt.id, prompt]));
for (const prompt of input.prompts ?? []) promptById.set(prompt.id, prompt);
const provenance = { date: "2026-12-08", generator: "image_gen", rasterEdits: false,
  review: "Technical integration and working geometric registration. Generated drawings remain unvalidated artistically and not certified canonically 1:1.",
  registration: "Alpha bounds measured at alpha > 8; ground contact derived from visible feet; neck sockets placed by inspection in source pixels. The anatomical scale is inherited only from the same identity's idle drawing, adjusted for source resolution. Working sockets still require in-game artistic review.",
  nativeFacing: "right", leftPresentation: "runtime mirror, not a separately authored drawing",
  authoredPoses: "sniff, alert and down: one discrete native drawing per identity and pose; no interpolation or synthetic intermediate frame",
  assets: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)),
  prompts: [...promptById.values()].sort((a, b) => a.id.localeCompare(b.id)) };
await fs.writeFile(provenancePath, JSON.stringify(provenance, null, 2) + "\n");
console.log(JSON.stringify({ imported: imported.map(asset => ({ id: asset.id, width: asset.width, height: asset.height,
  bounds: asset.bounds, houndFrameV4: asset.houndFrameV4, edgeContact: asset.edgeContact })), totalV4Drawings: byId.size }));
