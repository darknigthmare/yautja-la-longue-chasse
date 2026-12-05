import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '../..');
const sourceRoot = path.join(root, 'art-source/clan-war-v236');
const outputRoot = path.join(root, 'public/game/clan-war/v236/directions');
const directions = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const specs = [
  { role: 'u02', label: 'Éclaireur de crête', bodyHeight: 470 },
  { role: 'u07', label: 'Garde à combistick', bodyHeight: 390, splitY: 430 },
  { role: 'u14', label: 'Porteur de plasma', bodyHeight: 405 },
];
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const manifest = { schema: 'yautja.clan-war-directional-art.v236', humanArtValidated: false, canonCertified: false, mirrored: false,
  classification: 'reference-derived-original-project-views', pixelProcessing: 'geometric-crops-only',
  camera: 'elevated-orthographic-approximately-30-degrees', directionSpace: 'screen-clockwise',
  animation: false, entries: [] };
const audit = { schema: 'yautja.directional-art-audit.v236', generatedSources: 3, independentFrames: 0, files: [] };
for (const spec of specs) {
  const file = `${spec.role}-directions-original.png`, input = await fs.readFile(path.join(sourceRoot, file));
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const split = spec.splitY ?? Math.floor(info.height / 2);
  const sourceSha256 = hash(input);
  for (let index = 0; index < 8; index++) {
    const column = index % 4, row = Math.floor(index / 4);
    const x0 = Math.floor(column * info.width / 4), x1 = Math.floor((column + 1) * info.width / 4);
    const y0 = row ? split : 0, y1 = row ? info.height : split;
    let left = x1, top = y1, right = x0, bottom = y0;
    let visibleLeft = x1, visibleRight = x0, visibleTop = y1, visibleBottom = y0, visiblePixels = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (alpha > 0) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
      if (alpha > 16) { visibleLeft = Math.min(visibleLeft, x); visibleRight = Math.max(visibleRight, x); visibleTop = Math.min(visibleTop, y); visibleBottom = Math.max(visibleBottom, y); visiblePixels++; }
    }
    if (!visiblePixels || visibleLeft <= x0 || visibleRight >= x1 - 1 || visibleTop <= y0 || visibleBottom >= y1 - 1) throw new Error(`Silhouette touches cell edge: ${spec.role}/${directions[index]}`);
    left = Math.max(x0, left - 8); top = Math.max(y0, top - 8); right = Math.min(x1 - 1, right + 8); bottom = Math.min(y1 - 1, bottom + 8);
    const rect = { left, top, width: right - left + 1, height: bottom - top + 1 };
    let weight = 0, footX = 0;
    for (let y = Math.max(visibleTop, visibleBottom - 15); y <= visibleBottom; y++) for (let x = visibleLeft; x <= visibleRight; x++) {
      const a = data[(y * info.width + x) * 4 + 3]; if (a > 16) { footX += x * a; weight += a; }
    }
    const pivot = [Math.round((weight ? footX / weight : (visibleLeft + visibleRight) / 2) - left), visibleBottom - top];
    const destination = path.join(outputRoot, spec.role, `${directions[index].toLowerCase()}.png`);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const png = await sharp(input).extract(rect).png().toBuffer(); await fs.writeFile(destination, png);
    const expected = await sharp(input).extract(rect).ensureAlpha().raw().toBuffer();
    const actual = await sharp(png).ensureAlpha().raw().toBuffer();
    if (!expected.equals(actual)) throw new Error(`Pixels changed: ${destination}`);
    const src = `/game/clan-war/v236/directions/${spec.role}/${directions[index].toLowerCase()}.png`;
    manifest.entries.push({ unitId: `W3-${spec.role.toUpperCase()}`, label: spec.label, direction: directions[index], motion: 'idle', fps: 1,
      referenceBodyHeight: spec.bodyHeight, provenance: 'generated-directional-v236',
      frames: [{ src, width: rect.width, height: rect.height, rect: [0, 0, rect.width, rect.height], pivot }] });
    audit.files.push({ src, source: file, sourceSha256, sourceRect: [left, top, rect.width, rect.height], width: rect.width, height: rect.height,
      pivot, visibleBounds: [visibleLeft - left, visibleTop - top, visibleRight - left, visibleBottom - top], visiblePixels,
      pixelSha256: hash(actual), fileSha256: hash(png), originalPixelsPreserved: true });
  }
}
audit.independentFrames = manifest.entries.length;
await fs.writeFile(path.join(root, 'app/game/data/clanWarDirectionalArtV236.json'), JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile(path.join(sourceRoot, 'directional-extraction-audit.json'), JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ directionalViews: audit.independentFrames, roles: specs.length, originalPixelsPreserved: true }));
