import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// Review rendering only: the source PNGs and runtime PNGs remain untouched.
// Each sequence keeps one scale and ground pivot across all four frames.
const root = 'art-source/clan-war-v244';
const [lateral, directional, lateralAudit, directionalAudit] = await Promise.all([
  'app/game/data/clanWarUnitArtV244.json',
  'app/game/data/clanWarDirectionalMotionV244.json',
  `${root}/art-extraction-audit.json`,
  `${root}/directional-extraction-audit.json`,
].map(async file => JSON.parse(await readFile(file, 'utf8'))));
const entries = [...lateral.entries, ...directional.entries];
const frames = entries.flatMap(entry => entry.frames);
assert.equal(entries.length, 32, 'Finish the 16 lateral and 16 directional sequences before the final review sheet');
assert.equal(frames.length, 128);
assert.equal(new Set(frames.map(frame => frame.src)).size, 128);
assert.equal(lateralAudit.pixelMismatches + directionalAudit.pixelMismatches, 0);

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
const actionLabels = { 'spear-thrust': 'Combistick', 'ranged-shot': 'Speargun', 'net-launch': 'Lance-filet', 'wrist-slash': 'Lames de poignet' };
const columns = 4, cellWidth = 160, cellHeight = 166, groupWidth = cellWidth * 4 + 16, groupHeight = 210;
const width = columns * groupWidth + 32, height = Math.ceil(entries.length / columns) * groupHeight + 164;
const parts = [`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}">
  <defs><pattern id="alpha" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#182022"/><path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#1c2526"/></pattern></defs>
  <rect width="100%" height="100%" fill="#101718"/>
  <g font-family="DejaVu Sans, sans-serif" fill="#edf2ed">
  <text x="24" y="42" font-size="30" font-weight="bold">ClanWars · LateralWave / RTS 2 — V244</text>
  <text x="24" y="72" font-size="19">128 PNG indépendants · 32 gestes en quatre poses · profils et orientations dessinés séparément</text>`];

for (let index = 0; index < entries.length; index++) {
  const entry = entries[index], gx = 16 + index % columns * groupWidth, gy = 98 + Math.floor(index / columns) * groupHeight;
  const direction = entry.direction ?? (entry.facing === 'left' ? 'Gauche' : 'Droite');
  const action = entry.motion === 'idle' ? 'Garde' : entry.motion === 'walk' ? 'Marche RTS' : actionLabels[entry.actionSemantic] ?? entry.actionSemantic;
  const title = `${entry.unitId} · ${action} · ${direction}`;
  const positions = entry.frames.map(frame => {
    const scale = 100 / (frame.referenceBodyHeight ?? entry.referenceBodyHeight);
    return { x: -frame.pivot[0] * scale, y: -frame.pivot[1] * scale, width: frame.width * scale, height: frame.height * scale };
  });
  const left = Math.min(...positions.map(frame => frame.x)), top = Math.min(...positions.map(frame => frame.y));
  const right = Math.max(...positions.map(frame => frame.x + frame.width)), bottom = Math.max(...positions.map(frame => frame.y + frame.height));
  const scale = Math.min(1.2, (cellWidth - 14) / (right - left), (cellHeight - 22) / (bottom - top));
  const originX = (cellWidth - (right - left) * scale) / 2 - left * scale;
  const originY = 7 - top * scale;
  parts.push(`<rect x="${gx}" y="${gy}" width="${groupWidth - 10}" height="${groupHeight - 10}" rx="7" fill="#263133"/>
    <text x="${gx + 9}" y="${gy + 22}" font-size="16" font-weight="bold">${escape(title)}</text>`);
  for (let frameIndex = 0; frameIndex < entry.frames.length; frameIndex++) {
    const frame = entry.frames[frameIndex], position = positions[frameIndex];
    const fx = gx + 4 + frameIndex * cellWidth, fy = gy + 30;
    const png = await readFile('public' + frame.src);
    parts.push(`<rect x="${fx}" y="${fy}" width="${cellWidth - 2}" height="${cellHeight}" fill="url(#alpha)"/>
      <path d="M${fx + 5} ${fy + originY}h${cellWidth - 12}" stroke="#627572" stroke-width="0.7"/>
      <image x="${fx + originX + position.x * scale}" y="${fy + originY + position.y * scale}" width="${position.width * scale}" height="${position.height * scale}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>
      <text x="${fx + 7}" y="${fy + cellHeight - 5}" font-size="11" fill="#c4d2cc">${String(frameIndex + 1).padStart(2, '0')}</text>`);
  }
}
parts.push(`<text x="24" y="${height - 31}" font-size="17" fill="#bdcbc4">Aperçu de contrôle : échelle commune et appuis fixes par séquence. Le PNG récapitulatif est réduit ; les fichiers de jeu conservent leurs pixels et leur alpha d’origine.</text>
  <text x="24" y="${height - 9}" font-size="15" fill="#9caca4">0 écart RGBA dans les 128 extractions. Aucun miroir automatique. Cette planche ne certifie pas une fidélité canonique ni une validation artistique humaine.</text></g></svg>`);
await mkdir(`${root}/review`, { recursive: true });
const output = `${root}/review/clanwars-v244-contact-sheet.png`;
await sharp(Buffer.from(parts.join('\n'))).png().toFile(output);
console.log(JSON.stringify({ output, width, height, sequences: entries.length, sprites: frames.length }));
