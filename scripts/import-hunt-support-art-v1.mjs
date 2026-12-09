/** Import the actual imagegen outputs without raster editing or synthetic frames.
 * Usage: node scripts/import-hunt-support-art-v1.mjs /absolute/outputs.json
 * Input: { selected:[{id,path}], prompts:[{id,prompt,ref?}] }.
 * Source images remain untouched; dimensions, alpha bounds and hashes are read.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const input = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
const arsenalBindings = JSON.parse(await fs.readFile(path.join(root, 'production/hunt-support-v1/arsenal-bindings.json'), 'utf8'));
if (arsenalBindings.schemaVersion !== 1 || arsenalBindings.sourceBoundsAlphaThreshold !== 8 || arsenalBindings.boundsAlphaMinimum !== 9)
  throw new Error('Unsupported hunt-support arsenal bounds contract');
const target = path.join(root, 'public/assets/hunt-support-v1');
await fs.mkdir(target, { recursive: true });
const sources = {
  falconer: ['https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure'],
  witch: ['https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352'],
  tracker: ['https://propstore.com/product/predators/sfx-predator-hell-hound-puppet/'],
  assassin: ['https://www.prime1studio.com/tpr-predator-hound/PMTPR-03.html'],
  leash: ['https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303'],
  wolf: ['https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/'],
};
const sourceFor = id => id.startsWith('tracker-') ? sources.tracker : id.startsWith('assassin-') ? sources.assassin :
  id.startsWith('wolf-') ? sources.wolf : id.startsWith('chain-') || id === 'hound-collar' ? sources.leash : [];
async function inspect(id, src, status, sourceUrls, pivot) {
  const file = path.join(root, 'public', src);
  const bytes = await fs.readFile(file);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1, transparent = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha === 0) transparent++;
    // Ignore near-invisible decoder noise when registering the visible body.
    // This changes only the runtime source rectangle; PNG bytes stay intact.
    if (alpha <= 8) continue;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  if (right < 0 || !transparent) throw new Error(`Missing visible or transparent pixels: ${id}`);
  const bounds = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  return { id, src, width: info.width, height: info.height, bounds,
    pivot: pivot ?? { x: Math.round(left + bounds.width * (id === 'hound-collar' ? .86 : id === 'wolf-trace-syringe' ? .28 : .5)),
      y: Math.round(top + bounds.height * (id === 'hound-collar' ? .60 : id === 'wolf-cleaner' ? .62 : .5)) },
    nativeFacing: id.endsWith('-left') ? 'left' : id.startsWith('chain-') || id === 'wolf-cleaner' ? 'neutral' : 'right',
    artStatus: status, canonicalFidelity: 'not-certified-1-to-1', sourceUrls,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length,
    transparentPixels: transparent, boundsAlphaThreshold: 8 };
}
const assets = [];
for (const output of input.selected) {
  if (!output.path) continue;
  if (!/^[a-z0-9-]+$/.test(output.id)) throw new Error('Invalid asset ID');
  const src = `/assets/hunt-support-v1/${output.id}.png`;
  await fs.copyFile(output.path, path.join(target, `${output.id}.png`));
  const asset = await inspect(output.id, src, 'generated-unvalidated', sourceFor(output.id));
  assets.push({ ...asset, generatedSource: path.basename(output.path) });
}
const falconer = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/pitFalconerDroneArtV58.json'), 'utf8'));
for (const record of falconer.records) {
  const asset = await inspect(`falconer-flight-${record.facing === 1 ? 'right' : 'left'}`, record.src,
    'existing-unvalidated', sources.falconer, { x: record.frames[0].pivot[0], y: record.frames[0].pivot[1] });
  if (asset.sha256 !== record.sha256) throw new Error('Existing Falconer source differs from the pinned base');
  assets.push({ ...asset, generatedSource: record.generatedSource });
}
assets.push(await inspect('witch-scout-drone-phg', '/assets/produced-arsenal/witch-scout-drone-phg.png', 'existing-unvalidated', sources.witch));
assets.sort((a, b) => a.id.localeCompare(b.id));
await fs.writeFile(path.join(root, 'app/game/data/huntSupportArtV1.json'), JSON.stringify({ schemaVersion: 1,
  productionDate: '2026-12-08', reviewStatus: 'technical-integration-only-artistic-approval-pending',
  presentation: 'Actual discrete drawings. Native Falconer left/right reused. Other left views are runtime mirrors. No interpolated image is counted as a new frame.',
  assets }, null, 2) + '\n');

// These aliases are byte-identical inventory thumbnails/carried props, not new
// artwork. The shared source bindings and image receipt own all catalogue values.
// Bounds keep the importer's strict alpha > 8 rule; the compiler records its
// equivalent minimum alpha 9, without moving a pivot or rewriting a PNG.
for (const spec of arsenalBindings.entries) {
  const source = assets.find(asset => asset.id === spec.sourceAssetId);
  if (!source) throw new Error(`Missing required image: ${spec.sourceAssetId}`);
  if (!/^[a-z0-9-]+$/.test(spec.id)) throw new Error('Invalid support arsenal ID');
  await fs.copyFile(path.join(root, 'public', source.src), path.join(root, 'public/assets/produced-arsenal', `${spec.id}.png`));
}
const compiled = spawnSync('python3', [path.join(root, 'scripts/build-produced-arsenal-manifest.py')], {
  cwd: root, encoding: 'utf8',
});
if (compiled.error || compiled.status !== 0)
  throw new Error(`Support catalogue composition failed: ${compiled.error ?? compiled.stderr}`);
const arsenal = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/producedArsenal.json'), 'utf8'));
const prompts = input.prompts.map(job => ({ id: job.id, prompt: job.prompt,
  referenceImages: (job.refs ?? job.referenced_image_paths ?? (job.ref ? [job.ref] : [])).map(value => path.basename(value)),
  selectedGeneratedSource: assets.find(asset => asset.id === job.id)?.generatedSource ?? null }));
await fs.mkdir(path.join(root, 'docs/gameplay'), { recursive: true });
await fs.writeFile(path.join(root, 'docs/gameplay/hunt-support-art-provenance-v1.json'), JSON.stringify({
  date: '2026-12-08', generator: 'image_gen', rasterEdits: false, assets: assets.map(({ id, src, sha256, generatedSource, sourceUrls }) =>
    ({ id, src, sha256, generatedSource, sourceUrls })),
  falconerGeneration: 'New attempt unavailable; the two existing V58 native views are reused byte-for-byte.',
  review: 'Technical metadata only. Generated drawings are not certified 1:1, and multi-pose anatomical consistency requires artistic review.',
  prompts,
}, null, 2) + '\n');
console.log(JSON.stringify({ integratedAssets: assets.length, newDrawings: assets.filter(asset => asset.artStatus === 'generated-unvalidated').length,
  reusedDrawings: assets.filter(asset => asset.artStatus === 'existing-unvalidated').length, arsenalEntries: arsenal.entries.length }));
