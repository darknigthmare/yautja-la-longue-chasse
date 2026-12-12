/** Native rectangular extraction only: no alpha cleanup, resampling or invented surfaces. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const id = "city-neca-short-mount-study-v261";
const referenceId = `${id}-reference`;
const src = `/assets/produced-arsenal/${id}.png`;
const path = resolve(root, "public", "." + src);
const output = resolve(root, "production/freeroam-continuation-v261/city-support");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const expected = "308db4fd3b4523666df7e7bfdeb8ec39dd8d817dcdb744f472a1abbea2d87b99";
await mkdir(dirname(path), { recursive: true });
await mkdir(output, { recursive: true });
if (process.argv[2]) {
  const input = resolve(process.argv[2]);
  assert.equal(sha(await readFile(input)), expected, "only the inspected generated master is accepted");
  await copyFile(input, path);
}
const source = await readFile(path);
assert.equal(sha(source), expected);
const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
assert.equal(info.width, 1536); assert.equal(info.height, 1024);
const alpha = Array(256).fill(0), bounds = { x: info.width, y: info.height, right: -1, bottom: -1 };
for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
  const a = data[(y * info.width + x) * 4 + 3]; alpha[a]++;
  if (a >= 24) { bounds.x = Math.min(bounds.x, x); bounds.y = Math.min(bounds.y, y);
    bounds.right = Math.max(bounds.right, x); bounds.bottom = Math.max(bounds.bottom, y); }
}
const partDefinitions = [
  { id: "mounting-foot", label: "Pied de montage court", parentId: null,
    rect: { left: 0, top: 744, width: 1536, height: 280 }, pivot: { x: 512, y: 802 }, role: "mount" },
  { id: "short-post", label: "Montant court nervuré", parentId: "mounting-foot",
    rect: { left: 0, top: 642, width: 1536, height: 102 }, pivot: { x: 512, y: 744 }, role: "support" },
  { id: "cannon", label: "Canon et raccord supérieur", parentId: "short-post",
    rect: { left: 0, top: 0, width: 1536, height: 642 }, pivot: { x: 512, y: 642 }, role: "barrel" },
];
const parts = [];
for (const [z, def] of partDefinitions.entries()) {
  const partSrc = `/assets/modular-weapons/${id}/${def.id}.png`;
  const partPath = resolve(root, "public", "." + partSrc);
  await mkdir(dirname(partPath), { recursive: true });
  const bytes = await sharp(source).extract(def.rect).png().toBuffer();
  await writeFile(partPath, bytes);
  const pixels = await sharp(bytes).ensureAlpha().raw().toBuffer();
  let visiblePixels = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) visiblePixels++;
  parts.push({ id: def.id, label: def.label, parentId: def.parentId, src: partSrc,
    sourceRect: { x: def.rect.left, y: def.rect.top, width: def.rect.width, height: def.rect.height },
    pivot: def.pivot, joint: { type: "fixed" }, z, role: def.role,
    sha256: sha(bytes), bytes: bytes.length, visiblePixels });
}
const sourceUrls = [
  "https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter",
  "https://store.necaonline.com/cdn/shop/files/Ultimate_City_Hunter18.jpg",
];
const asset = { id, src, width: info.width, height: info.height,
  bounds: { x: bounds.x, y: bounds.y, width: bounds.right - bounds.x + 1, height: bounds.bottom - bounds.y + 1 },
  pivot: { x: 512, y: 802 }, muzzle: { x: 1094, y: 529 },
  pivotStatus: "inspected-generated-master-pixel-registration-v261",
  registration: { anchor: "shoulder-cannon", rigPivot: { x: 161, y: 126 }, longSideRigPx: 95,
    rotationDegrees: 0, shoulderBone: "armFrontUpper", status: "working-placement" },
  sha256: expected, bytes: source.length, referenceIds: [referenceId], sourceUrls, revisionOf: null,
  artStatus: "generated-unvalidated", canonicalFidelity: "not-certified-1-to-1" };
const entry = { id, label: "City Hunter — étude du canon à support court", family: "plasma-caster",
  character: "City Hunter", binding: { kind: "weapon", id: "plasma-caster" },
  referenceIds: [referenceId], sourceUrls, defaultAssetId: id,
  visuals: [{ assetId: id, role: "main", state: "default" }],
  grouping: "Étude générée autonome ; pied, montant et canon conservent une échelle native commune.",
  note: "Adaptation du canon compact fourni et de l’attache courte visible sur la vue arrière NECA. Trois découpes rectangulaires natives à joints fixes, sans surface cachée ajoutée ni course mécanique inventée. Vue trois-quarts ; bouche mesurée au centre de l’ouverture visible. Le canon HCG historique reste distinct et inchangé. Proportions et fidélité 1:1 non certifiées.",
  artStatus: "generated-unvalidated", canonicalFidelity: "not-certified-1-to-1", balanceSource: "la-longue-chasse-game-design" };
const kit = { id, modelId: id, visualId: id, width: info.width, height: info.height, sourceScale: 1,
  masterSrc: src, masterSha256: expected, sourcePixelUnit: "native-pixel", includesMount: true, includesHousing: false,
  sourceView: "generated-three-quarter-city-neca-short-mount-study",
  hiddenSurfaceStatus: "not-reconstructed-fixed-joints-only", artStatus: "generated-unvalidated",
  canonicalFidelity: "not-certified-1-to-1", maxAlphaError: 0, maxVisibleChannelError: 0, parts };
// Reviewable records; this extraction script never rewrites the global catalogues.
await writeFile(resolve(output, "integration-records.json"), JSON.stringify({ asset, entry, kit }, null, 2) + "\n");
await writeFile(resolve(output, "native-extraction.json"), JSON.stringify({ version: 261, master: asset, kit,
  operation: "native-rectangle-extraction-no-resampling-no-alpha-change", alphaHistogram: alpha,
  registrationBasis: { foot: "bottom centre of visible mounting shoe", muzzle: "centre of large visible oblong opening",
    scale: "95 rig pixels along the alpha>=24 width; working game scale, not physical measurement" } }, null, 2) + "\n");
console.log(JSON.stringify({ id, masterSha256: expected, parts: parts.map(part => ({ id: part.id, sha256: part.sha256 })), bounds: asset.bounds }));
