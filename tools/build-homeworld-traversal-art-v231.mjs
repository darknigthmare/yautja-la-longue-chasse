/** Rebuild the public inventory and technical receipt from the actual independent images. */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.join(root, 'public/game/homeworld/traversal-v231');
const sourceDirectory = path.join(root, 'art-source/homeworld-traversal-v231');
const ids = (await readdir(directory)).filter(name => name.endsWith('.png')).map(name => name.slice(0, -4)).sort();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifests = ['manifest-primary12.json', 'manifest-secondary8.json', 'manifest-transport2.json', 'manifest-materials10.json'];
const provenance = new Map();
for (const name of manifests) {
  const manifest = JSON.parse(await readFile(path.join(sourceDirectory, name), 'utf8'));
  for (const asset of manifest.assets) provenance.set(asset.id, name);
}
const assets = [];
for (const id of ids) {
  const material = id.startsWith('ground-') || id.startsWith('surface-');
  const png = await readFile(path.join(directory, id + '.png'));
  const webp = await readFile(path.join(directory, id + '.webp'));
  const info = await sharp(png).metadata(), runtime = await sharp(webp).metadata();
  const { data, info: raw } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0, visible = 0, solidEdge = 0;
  for (let y = 0; y < raw.height; y++) for (let x = 0; x < raw.width; x++) {
    const alpha = data[(y * raw.width + x) * raw.channels + raw.channels - 1];
    if (alpha === 0) transparent++;
    if (alpha > 200) visible++;
    if ((x === 0 || y === 0 || x === raw.width - 1 || y === raw.height - 1) && alpha > 192) solidEdge++;
  }
  if (!provenance.has(id)) throw new Error('Missing provenance for ' + id);
  if (!visible || (!material && (!info.hasAlpha || !transparent))) throw new Error('Invalid independent image ' + id);
  if (Math.max(runtime.width, runtime.height) > 1024) throw new Error('Oversize runtime ' + id);
  assets.push({ id, type: material ? 'surface-texture' : 'independent-sprite',
    png: '/game/homeworld/traversal-v231/' + id + '.png', webp: '/game/homeworld/traversal-v231/' + id + '.webp',
    width: info.width, height: info.height, runtimeWidth: runtime.width, runtimeHeight: runtime.height,
    pngBytes: png.length, webpBytes: webp.length, pngSha256: hash(png), webpSha256: hash(webp),
    hasAlpha: !!info.hasAlpha, transparentPixels: transparent, solidPixelsAbove200: visible,
    solidEdgePixelsAbove192: solidEdge, totalPixels: raw.width * raw.height,
    provenanceManifest: 'art-source/homeworld-traversal-v231/' + provenance.get(id),
    artisticStatus: 'generated-awaiting-human-review', canon1to1Validated: false });
}
if (assets.length !== 32) throw new Error('Expected 22 independent sprites and 10 materials; found ' + assets.length);
const inventory = { schema: 'yautja.traversal-art-inventory.v231', date: '2026-12-04',
  spriteCount: assets.filter(asset => asset.type === 'independent-sprite').length,
  materialCount: assets.filter(asset => asset.type === 'surface-texture').length,
  pngBytes: assets.reduce((sum, asset) => sum + asset.pngBytes, 0),
  runtimeWebpBytes: assets.reduce((sum, asset) => sum + asset.webpBytes, 0),
  sourceManifests: manifests.map(name => 'art-source/homeworld-traversal-v231/' + name), assets };
await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(inventory, null, 2) + '\n');
await writeFile(path.join(sourceDirectory, 'catalogue.json'), JSON.stringify(inventory, null, 2) + '\n');
console.log(JSON.stringify({ sprites: inventory.spriteCount, materials: inventory.materialCount,
  runtimeWebpBytes: inventory.runtimeWebpBytes, pngBytes: inventory.pngBytes }, null, 2));
