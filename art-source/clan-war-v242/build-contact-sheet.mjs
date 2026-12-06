import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// Review composition only. Runtime sprites remain unchanged exact source crops.
const root = 'art-source/clan-war-v242';
const units = JSON.parse(await readFile('app/game/data/clanWarUnitArtV242.json', 'utf8')).entries.filter(entry => !entry.derivedStill);
const travelers = JSON.parse(await readFile('app/game/data/clanWarTravelerArtV242.json', 'utf8')).entries;
const props = JSON.parse(await readFile('app/game/data/clanWarMissionArtV242.json', 'utf8')).terrain;
const trap = props.find(item => item.id === 'mission-trap-folded');
const entries = [...units, ...travelers], width = 800, rowHeight = 178;
const height = (entries.length + 1) * rowHeight;
const layers = [], labels = [];
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
for (const [row, entry] of entries.entries()) {
  const baseline = row * rowHeight + 152;
  const bodyHeight = entry.unitId ? 88 : 72;
  const scale = bodyHeight / entry.referenceBodyHeight;
  labels.push(`<text x="12" y="${row * rowHeight + 20}" font-size="13" fill="#d9d4b8">${escape(`${entry.unitId ?? entry.id} · ${entry.facing} · ${entry.actionSemantic ?? entry.semantic} · corps ${bodyHeight}px`)}</text>`);
  labels.push(`<path d="M10 ${baseline}H790" stroke="#385448" stroke-width="1"/>`);
  for (const [index, frame] of entry.frames.entries()) {
    const anchorX = index * 200 + 100;
    const w = Math.max(1, Math.round(frame.width * scale)), h = Math.max(1, Math.round(frame.height * scale));
    const left = Math.round(anchorX - frame.pivot[0] * scale), top = Math.round(baseline - frame.pivot[1] * scale);
    layers.push({ input: await sharp('public' + frame.src).resize(w, h).toBuffer(), left, top });
    if (frame.cargoAnchor) {
      const bounds = trap.visibleBounds;
      const itemScale = (10 * bodyHeight / 68) / bounds[3];
      const tw = Math.round(trap.width * itemScale), th = Math.round(trap.height * itemScale);
      const cx = left + frame.cargoAnchor[0] * scale, cy = top + frame.cargoAnchor[1] * scale;
      layers.push({ input: await sharp('public' + trap.src).resize(tw, th).toBuffer(),
        left: Math.round(cx - (bounds[0] + bounds[2] / 2) * itemScale),
        top: Math.round(cy - (bounds[1] + bounds[3] / 2) * itemScale) });
    }
  }
}
const propTop = entries.length * rowHeight;
for (const [index, prop] of props.entries()) {
  labels.push(`<text x="${index * 200 + 8}" y="${propTop + 20}" font-size="12" fill="#d9d4b8">${escape(prop.id)}</text>`);
  const image = await sharp('public' + prop.src).resize(175, 130, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
  layers.push({ input: image.data, left: index * 200 + Math.round((200 - image.info.width) / 2), top: propTop + 32 });
}
const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#14251e"/><g font-family="sans-serif">${labels.join('')}</g></svg>`);
await mkdir(`${root}/qa`, { recursive: true });
await sharp(backdrop).composite(layers).png().toFile(`${root}/qa/contact-sheet.png`);
await writeFile(`${root}/qa/contact-sheet.json`, JSON.stringify({
  scope: 'Static composition of extracted assets; not browser, animation, collision or human artistic validation.',
  rows: entries.length, unitBodyHeight: 88, travelerBodyHeight: 72,
  carriedTrapHeightAtBody68: 10, exactRuntimePixelsPreserved: true,
  resizingOnlyInReviewComposition: true, humanArtValidated: false, canonCertified: false,
}, null, 2) + '\n');
console.log(`${root}/qa/contact-sheet.png`);
