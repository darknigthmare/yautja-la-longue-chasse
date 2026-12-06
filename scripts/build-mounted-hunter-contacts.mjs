/** Measure existing opaque foot pixels in their authored bind frame; never repaints or resizes an asset. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterVariants.json'), 'utf8'));
const native = {}, parts = {};
const binds = { footBack: { x: 70, y: 346 }, footFront: { x: 175, y: 344 } };
const bytes = path => {
  try { return readFileSync(resolve(root, path)); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // Sparse development checkouts can still measure the exact tracked bytes without changing checkout rules.
    return execFileSync('git', ['show', `HEAD:${path}`], { cwd: root, maxBuffer: 20 * 1024 * 1024, timeout: 5000, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } });
  }
};
async function sole(path, placement, bind) {
  const { data, info } = await sharp(bytes(path)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let row = info.height - 1, xs = [];
  while (row >= 0) {
    xs = [];
    for (let x = 0; x < info.width; x++) if (data[(row * info.width + x) * 4 + 3] > 64) xs.push(x);
    if (xs.length) break;
    row--;
  }
  if (row < 0) throw new Error(`Empty foot source: ${path}`);
  const x = xs[Math.floor(xs.length / 2)] + .5;
  const rounded = value => Math.round(value * 1e6) / 1e6;
  return { x: rounded(placement.x + x / info.width * placement.width - bind.x),
    y: rounded(placement.y + (row + .5) / info.height * placement.height - bind.y) };
}
for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
  native[morph] = {};
  for (const side of ['back', 'front']) {
    const bone = side === 'front' ? 'footFront' : 'footBack';
    native[morph][bone] = await sole(`public/game/assets/v3/actors/yautja/hunter/body/${morph}/parts/foot-${side}.webp`,
      { x: 0, y: 0, width: 256, height: 384 }, binds[bone]);
  }
}
for (const part of catalogue.parts.filter(part => part.bone === 'footBack' || part.bone === 'footFront')) {
  const variant = catalogue.variants.find(variant => variant.id === part.variantId);
  const bind = variant?.bindPoints?.[part.bone] ?? binds[part.bone];
  parts[part.id] = await sole('public' + part.src, part.placement, bind);
}
const output = resolve(root, 'app/game/data/mountedHunterContactOffsets.json');
const content = JSON.stringify({ schemaVersion: 1, status: 'pixel-derived-unvalidated',
  method: 'Median opaque pixel of the last alpha>64 source row, mapped through the exact authored placement and source bind.',
  native, parts }, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== content) throw new Error('Mounted foot contacts differ from current source pixels');
} else writeFileSync(output, content);
console.log(JSON.stringify({ nativeBodies: Object.keys(native).length, modularFeet: Object.keys(parts).length,
  status: process.argv.includes('--check') ? 'reproducible' : 'written', output }));
