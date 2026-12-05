import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
const root = path.resolve(import.meta.dirname, '../..');
const sourceFile = 'art-source/clan-war-v236/tactical-fx-original.png';
const bytes = await fs.readFile(path.join(root, sourceFile));
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const specs = [
  { id: 'construction-dust', fps: 8, loop: true, anchor: 'ground' },
  { id: 'cover-break', fps: 8, loop: false, anchor: 'ground' },
  { id: 'brace-impact', fps: 12, loop: false, anchor: 'center' },
  { id: 'net-snare', fps: 8, loop: false, anchor: 'center' },
];
const manifest = { schema: 'yautja.clan-war-tactical-fx.v236', humanArtValidated: false, canonCertified: false, pixelProcessing: 'geometric-crops-only', effects: [] };
const audit = { sourceFile, sourceSha256: hash(bytes), files: [] };
for (let row = 0; row < 4; row++) {
  const spec = specs[row], frames = [];
  for (let column = 0; column < 4; column++) {
    const left = Math.floor(info.width * column / 4), top = Math.floor(info.height * row / 4);
    const width = Math.floor(info.width * (column + 1) / 4) - left, height = Math.floor(info.height * (row + 1) / 4) - top;
    let visiblePixels = 0, edgePixels = 0;
    for (let y = top; y < top + height; y++) for (let x = left; x < left + width; x++) if (data[(y * info.width + x) * 4 + 3] > 16) {
      visiblePixels++; if (x === left || x === left + width - 1 || y === top || y === top + height - 1) edgePixels++;
    }
    if (!visiblePixels || edgePixels) throw new Error(`Invalid silhouette ${spec.id}/${column}`);
    const png = await sharp(bytes).extract({ left, top, width, height }).png().toBuffer();
    const original = await sharp(bytes).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const extracted = await sharp(png).ensureAlpha().raw().toBuffer();
    if (!original.equals(extracted)) throw new Error('Pixels changed');
    const src = `/game/clan-war/v236/effects/${spec.id}/${column + 1}.png`;
    const destination = path.join(root, 'public', src); await fs.mkdir(path.dirname(destination), { recursive: true }); await fs.writeFile(destination, png);
    const pivot = [width / 2, spec.anchor === 'ground' ? Math.round(height * .92) : height / 2];
    frames.push({ src, width, height, rect: [0, 0, width, height], pivot });
    audit.files.push({ src, sourceRect: [left, top, width, height], width, height, visiblePixels, meaningfulEdgePixels: edgePixels,
      alphaUnchanged: true, originalPixelsPreserved: true, fileSha256: hash(png), pixelSha256: hash(extracted) });
  }
  manifest.effects.push({ id: spec.id, fps: spec.fps, loop: spec.loop, frames });
}
await fs.writeFile(path.join(root, 'app/game/data/clanWarTacticalEffectsV236.json'), JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile(path.join(root, 'art-source/clan-war-v236/tactical-fx-extraction-audit.json'), JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ effects: specs.length, independentFrames: audit.files.length, pixelsPreserved: true }));
