/** Encode the 30 original functional site sprites; never paint or replace their generated alpha. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'art-source/homeworld-traversal-v236');
const publicDir = path.join(root, 'public/game/homeworld/traversal-v236');
const prompts = JSON.parse(await readFile(path.join(sourceDir, 'prompts.json'), 'utf8'));
const generation = JSON.parse(await readFile(path.join(sourceDir, 'generation-receipt.json'), 'utf8'));
const runtimeArt = JSON.parse(await readFile(path.join(root, 'app/game/data/homeworldTraversalSiteArtV236.json'), 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');
const assets = [];
await mkdir(publicDir, { recursive: true });
for (const spec of prompts.assets) {
  const relativeSource = 'art-source/homeworld-traversal-v236/originals/' + spec.id + '.png';
  const original = await readFile(path.join(root, relativeSource));
  const metadata = await sharp(original).metadata();
  const { data, info } = await sharp(original).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0, visible = 0, translucent = 0, solidEdge = 0;
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * info.channels + info.channels - 1];
    if (alpha === 0) transparent++;
    else if (alpha < 200) translucent++;
    if (alpha > 200) visible++;
    if (alpha > 32) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
    if ((x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) && alpha > 192) solidEdge++;
  }
  if (!metadata.hasAlpha || transparent < info.width * info.height * .15 || visible < info.width * info.height * .04)
    throw new Error('Empty image or inadequate real transparency: ' + spec.id);
  if (solidEdge > 0) throw new Error('Opaque pixels meet image edge: ' + spec.id + ' (' + solidEdge + ')');
  const publicWebp = path.join(publicDir, spec.id + '.webp');
  await sharp(original).resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(publicWebp);
  const runtime = await readFile(publicWebp), runtimeMetadata = await sharp(runtime).metadata();
  if (Math.max(runtimeMetadata.width, runtimeMetadata.height) > 1024 || !runtimeMetadata.hasAlpha) throw new Error('Invalid runtime image: ' + spec.id);
  const art = runtimeArt.assets[spec.id];
  assets.push({
    id: spec.id, region: spec.region, kind: spec.kind, type: 'independent-functional-site-sprite',
    original: relativeSource, webp: art.src,
    width: metadata.width, height: metadata.height,
    runtimeWidth: runtimeMetadata.width, runtimeHeight: runtimeMetadata.height,
    pivotNormalized: [0.5, art.pivotY], recommendedDrawWidthWorld: art.drawWidthWorld,
    opaqueBoundsAlphaAbove32: { left, top, right, bottom },
    alpha: { hasAlpha: true, transparentPixels: transparent, translucentPixels: translucent,
      visiblePixelsAbove200: visible, solidEdgePixelsAbove192: solidEdge, totalPixels: info.width * info.height },
    pngBytes: original.length, webpBytes: runtime.length,
    pngSha256: hash(original), webpSha256: hash(runtime), promptSha256: hash(spec.prompt),
    generation: generation.assets.find(asset => asset.id === spec.id),
    promptSource: 'art-source/homeworld-traversal-v236/prompts.json',
    artisticStatus: 'generated-awaiting-human-review', canon1to1Validated: false,
    loreStatus: 'game-original-yautja-inspired', animation: 'static-single-pose',
    verification: 'technical-alpha-bounds-encoding-and-model-visual-review'
  });
}
if (assets.length !== 30 || new Set(assets.map(a => a.region)).size !== 10 ||
    ['vista', 'cache', 'archive'].some(kind => assets.filter(a => a.kind === kind).length !== 10))
  throw new Error('Expected three independent functional sprites for each of ten regions');
const manifest = {
  schema: 'yautja.traversal-functional-sites-inventory.v236', date: '2026-12-04',
  generationMode: 'builtin-imagegen', spriteCount: assets.length,
  pngBytes: assets.reduce((sum, a) => sum + a.pngBytes, 0),
  runtimeWebpBytes: assets.reduce((sum, a) => sum + a.webpBytes, 0),
  policy: { sourcePngUnmodified: true, encodingOnly: true, imageEditingByCode: false,
    regionalOriginalsNotCanonicalLocations: true, humanArtisticValidation: false,
    sourceDuplicationAvoided: 'Independent PNG originals are stored once under art-source; runtime serves WebP.' },
  assets
};
await writeFile(path.join(sourceDir, 'catalogue.json'), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(path.join(publicDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ sprites: manifest.spriteCount, pngBytes: manifest.pngBytes,
  runtimeWebpBytes: manifest.runtimeWebpBytes, transparentAndUnclipped: assets.every(a => a.alpha.transparentPixels > 0 && a.alpha.solidEdgePixelsAbove192 === 0) }, null, 2));
