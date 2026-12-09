/** Copies authored PNG bytes unchanged and measures native display bounds. */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = process.cwd();
const inputs = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
const ids = ['wolf-cleaner-case-open', 'wolf-cleaner-case-closed'];
if (!Array.isArray(inputs) || inputs.length !== 2 || ids.some(id => inputs.filter(item => item.id === id).length !== 1)) throw new Error('Exactly two case states are required.');
const folder = path.join(root, 'public/assets/field-supply-v3');
await fs.mkdir(folder, { recursive: true });
const assets = [];
for (const id of ids) {
  const input = inputs.find(item => item.id === id), bytes = await fs.readFile(input.path);
  const metadata = await sharp(bytes).metadata();
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1, transparent = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha === 0) transparent++;
    if (alpha > 8) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  }
  if (metadata.format !== 'png' || maxX < minX || transparent < info.width * info.height * .1) throw new Error(`Missing visible native alpha art: ${id}`);
  const alphaBounds = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  const asset = { id, src: `/assets/field-supply-v3/${id}.png`, sourceWidth: info.width, sourceHeight: info.height,
    alphaBounds, pivot: { x: minX + alphaBounds.width / 2, y: maxY },
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length,
    status: 'generated-unvalidated', provenance: 'licensed-reference-adaptation',
    reference: 'https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/' };
  await fs.writeFile(path.join(folder, `${id}.png`), bytes); assets.push(asset);
}
await fs.writeFile(path.join(root, 'app/game/data/fieldSupplyArtV3.json'), JSON.stringify({ version: 3, assets }, null, 2) + '\n');
await fs.writeFile(path.join(root, 'docs/gameplay/field-supply-art-provenance-v3.json'), JSON.stringify({
  version: 3, date: '2026-12-08', method: 'built-in image generation; PNG bytes copied unchanged',
  fidelity: 'Wolf cleaner case adapted from licensed Hot Toys reference. Exact canonical fidelity and human artistic validation remain unconfirmed.',
  jobs: inputs.map(item => ({ id: item.id, prompt: item.prompt, generationFile: path.basename(item.path), transparentBackground: true,
    sha256: assets.find(asset => asset.id === item.id).sha256 })),
}, null, 2) + '\n');
console.log(JSON.stringify(assets.map(({ id, sourceWidth, sourceHeight, alphaBounds, bytes }) => ({ id, sourceWidth, sourceHeight, alphaBounds, bytes })), null, 2));
