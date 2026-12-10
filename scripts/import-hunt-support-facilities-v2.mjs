import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = process.cwd();
const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/import-hunt-support-facilities-v2.mjs <generated-art-inputs.json>');
const jobs = JSON.parse(await fs.readFile(input, 'utf8'));
const expected = ['aviary-room', 'drone-bay-room', 'aviary-perch', 'aviary-care-station', 'drone-workbench', 'drone-charge-cradle'];
if (!Array.isArray(jobs) || jobs.length !== expected.length || expected.some(id => jobs.filter(job => job.id === id).length !== 1)) {
  throw new Error('Six distinct facility images are required.');
}
const folder = path.join(root, 'public/assets/hunt-support-facilities-v2');
await fs.mkdir(folder, { recursive: true });
const assets = [];
for (const id of expected) {
  const job = jobs.find(item => item.id === id);
  const bytes = await fs.readFile(job.path);
  const metadata = await sharp(bytes).metadata();
  if (metadata.format !== 'png' || !metadata.width || !metadata.height) throw new Error(`Not a PNG: ${id}`);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1, transparentPixels = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha === 0) transparentPixels++;
    if (alpha > 8) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  }
  if (maxX < minX || maxY < minY || (job.transparent && transparentPixels < info.width * info.height * 0.1)) {
    throw new Error(`Missing visible artwork or real transparency: ${id}`);
  }
  const alphaBounds = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  await fs.writeFile(path.join(folder, `${id}.png`), bytes);
  assets.push({ id, src: `/assets/hunt-support-facilities-v2/${id}.png`, kind: id.endsWith('-room') ? 'background' : 'prop',
    sourceWidth: metadata.width, sourceHeight: metadata.height, alphaBounds,
    pivot: { x: minX + alphaBounds.width / 2, y: maxY }, sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length, transparent: Boolean(job.transparent), status: 'generated-unvalidated',
    provenance: 'original-clan-adaptation', reference: id.startsWith('aviary') ? '/game/clan-ship/interiors/soins-v1.webp' : '/game/clan-ship/interiors/armurerie-v1.webp' });
}
await fs.writeFile(path.join(root, 'app/game/data/huntSupportFacilitiesArtV2.json'), JSON.stringify({ version: 2, assets }, null, 2) + '\n');
await fs.writeFile(path.join(root, 'docs/gameplay/hunt-support-facilities-art-provenance-v2.json'), JSON.stringify({
  version: 2, generatedOn: '2026-12-08', method: 'image-generation from existing project interior references; PNG bytes copied unchanged',
  fidelity: 'Original clan interiors and props; no claim of an exact canonical room reproduction or human artistic validation.',
  jobs: jobs.map(job => ({ id: job.id, prompt: job.prompt, generationFile: path.basename(job.path),
    transparentBackground: job.transparent, sourceSha256: assets.find(asset => asset.id === job.id).sha256 })),
}, null, 2) + '\n');
console.log(JSON.stringify({ imported: assets.length, bytes: assets.reduce((sum, asset) => sum + asset.bytes, 0), assets }, null, 2));
