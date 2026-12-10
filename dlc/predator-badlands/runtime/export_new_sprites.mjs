/* Preserve generated PNG originals; export smaller, alpha-preserving runtime images. */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const runtime = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(runtime, '../../..');
const manifestPath = path.join(runtime, 'new-sprites.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
await fs.mkdir(path.join(runtime, 'sprite-sheets'), {recursive: true});
for (const item of manifest.sprites) {
  const source = path.join(repo, 'public', item.path);
  const relative = `sprite-sheets/${item.id}.webp`;
  const target = path.join(runtime, relative);
  const info = await sharp(source).resize({width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true})
    .webp({quality: 90, alphaQuality: 100, effort: 6}).toFile(target);
  const content = await fs.readFile(target);
  item.runtime = {path: relative, width: info.width, height: info.height, bytes: content.length,
    sha256: crypto.createHash('sha256').update(content).digest('hex'),
    format: 'webp', export: {maxDimension: 1024, quality: 90, alphaQuality: 100}};
  if (item.frameRect) {
    const [x, y, width, height] = item.frameRect;
    const left = Math.floor(x * info.width / item.width), top = Math.floor(y * info.height / item.height);
    const right = Math.ceil((x + width) * info.width / item.width), bottom = Math.ceil((y + height) * info.height / item.height);
    item.runtime.frameRect = [left, top, right - left, bottom - top];
  }
}
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Exported ${manifest.sprites.length} sprites with transparent backgrounds; PNG originals unchanged.`);
