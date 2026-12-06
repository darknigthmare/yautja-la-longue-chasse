import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
const root = path.resolve(import.meta.dirname, '../..');
const sourceFile = 'art-source/clan-war-v236/structure-states-original.png';
const bytes = await fs.readFile(path.join(root, sourceFile));
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const ids = ['W3-S01', 'W3-S06', 'W3-S07'];
// The generated ruin in the last column starts before the equal third: use the
// inspected empty gutters shared by both rows, preserving every pixel.
const columns = [0, 480, 984, info.width];
const manifest = { schema: 'yautja.clan-war-structures-art.v236', humanArtValidated: false, canonCertified: false, pixelProcessing: 'geometric-crops-only', terrain: [] };
const audit = { sourceFile, sourceSha256: hash(bytes), files: [] };
for (let row = 0; row < 2; row++) for (let column = 0; column < 3; column++) {
  const left = columns[column], top = Math.floor(info.height * row / 2);
  const width = columns[column + 1] - left, height = Math.floor(info.height * (row + 1) / 2) - top;
  let visiblePixels = 0, minx = width, miny = height, maxx = 0, maxy = 0;
  for (let y = top; y < top + height; y++) for (let x = left; x < left + width; x++) if (data[(y * info.width + x) * 4 + 3] > 16) {
    visiblePixels++; minx = Math.min(minx, x - left); miny = Math.min(miny, y - top); maxx = Math.max(maxx, x - left); maxy = Math.max(maxy, y - top);
  }
  if (!visiblePixels || minx < 1 || miny < 1 || maxx >= width - 1 || maxy >= height - 1) throw new Error(`Invalid silhouette ${row}/${column}`);
  const png = await sharp(bytes).extract({ left, top, width, height }).png().toBuffer();
  const original = await sharp(bytes).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
  const extracted = await sharp(png).ensureAlpha().raw().toBuffer();
  if (!original.equals(extracted)) throw new Error('Pixels changed');
  const id = `${ids[column]}-${row ? 'destroyed' : 'ready'}`;
  const src = `/game/clan-war/v236/terrain/${id.toLowerCase()}.png`;
  const destination = path.join(root, 'public', src); await fs.mkdir(path.dirname(destination), { recursive: true }); await fs.writeFile(destination, png);
  const pivot = [(minx + maxx) / 2, maxy], visibleBounds = [minx, miny, maxx, maxy];
  manifest.terrain.push({ id, src, width, height, pivot, visibleBounds, classification: 'reference-derived-original-project-structure', state: row ? 'destroyed' : 'ready' });
  audit.files.push({ src, sourceRect: [left, top, width, height], width, height, pivot, visibleBounds, visiblePixels,
    alphaUnchanged: true, originalPixelsPreserved: true, fileSha256: hash(png), pixelSha256: hash(extracted) });
}
await fs.writeFile(path.join(root, 'app/game/data/clanWarStructureArtV236.json'), JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile(path.join(root, 'art-source/clan-war-v236/structure-extraction-audit.json'), JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ structures: ids.length, independentFrames: audit.files.length, pixelsPreserved: true }));
