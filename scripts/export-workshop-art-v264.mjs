/** Mechanical export of the generated workshop sprites. No retouching, palette
 * replacement or artistic approval is performed by this script. */
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = process.cwd();
const input = resolve(process.argv[2] ?? 'production/workshop-v264/generated');
const assetRoot = resolve(root, 'public/assets/produced-bodies');
mkdirSync(assetRoot, { recursive: true });
const base = 'a7fc0084ca74bf8974ec9629da40019b8034bb28';
const records = [
  ['classic', 'classic', [], 'Classique', 'exec-2fbe9973-218a-455d-b707-371409c2cb87.png'],
  ['super', 'super', [], 'Super Predator', 'exec-d503a925-7d6d-442f-87dd-e22bcac47b46.png'],
  ['feral', 'feral', [], 'Feral', 'exec-73de0b65-5d7f-4aaa-8f6e-0837eff29310.png'],
  ['huntress', 'huntress', [], 'Chasseresse', 'exec-479fc77c-0c73-4c58-aeba-c5700565b2d4.png'],
  ['elder', 'elder', [], 'Ancien', 'exec-642a63f0-c296-4ee7-b300-68533b4b85ec.png'],
  ['young', 'young', [], 'Jeune sang adulte', 'exec-5f66e084-bb8d-4763-9a98-71b45a4395db.png'],
  ['hornhead', 'classic', ['hornhead-life-and-death'], 'Hornhead', 'exec-89bb8d86-5792-4a13-b2fd-632470fc5657.png'],
  ['spiked', 'classic', ['spiked-tail-kenner'], 'Spiked', 'exec-b1f4a734-1f8f-44f2-8f7a-a29f4466385f.png'],
  ['upgraded', 'super', ['assassin-upgrade-screen'], 'Assassin / Upgraded', 'exec-26227492-cd6a-4fa2-bb05-bf787600a297.png'],
];
const sources = {
  hornhead: 'https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1',
  spiked: 'https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute',
  upgraded: 'https://store.necaonline.com/products/predator-2018-deluxe-ultimate-assassin-predator-unarmored-12-inch-action-figure',
};
const manifestPath = resolve(root, 'app/game/data/producedBodyStudies.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const receipts = [];
async function recordStudy(key, morph, profiles, label, source, view) {
  const id = `${key}-balanced-workshop-${view}-v264`;
  const dst = resolve(assetRoot, `${id}.png`);
  copyFileSync(resolve(input, source), dst);
  const bytes = readFileSync(dst), hash = createHash('sha256').update(bytes).digest('hex');
  const metadata = await sharp(dst).metadata();
  const { data, info } = await sharp(dst).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let visible = 0, transparent = 0, border = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha > 32) visible++;
    if (alpha === 0) transparent++;
    if ((x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) && alpha > 32) border++;
  }
  if (!metadata.hasAlpha || !visible || transparent < info.width * info.height * .12) throw new Error(`Invalid cutout ${id}`);
  const src = `/assets/produced-bodies/${id}.png`;
  const entry = { id, studyId: `${key}-balanced-workshop-v264`, label: `${label} · inspection anatomique`,
    bodyMorphId: morph, buildId: 'balanced', profileIds: profiles, matchWithoutProfile: profiles.length === 0,
    bodyRole: 'neutral-working-template', view, src, width: metadata.width, height: metadata.height,
    sha256: hash, sourceUrls: [sources[key] ?? `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${base}/public/game/assets/v3/actors/yautja/hunter/body/${morph}/full.webp`],
    note: view === 'rear'
      ? 'Vue de dos créée pour l’inspection du gabarit du jeu à partir de son visuel de face. Surface arrière reconstruite, tenue de bassin conservée ; ni scan officiel ni équipement ou animation de dos. Proportions et teinte du gabarit de référence, sans certification franchise 1:1.'
      : 'Corps Assassin / Upgrade propre à la référence NECA 2018 sans exopeau protectrice. Sprite généré puis articulations de figurine corrigées ; surfaces non montrées reconstruites. Le kit jouable utilise des découpes mesurées de cette même source, sans corps Super substitué.',
    artStatus: 'generated-unvalidated', canonicalFidelity: 'not-certified-1-to-1' };
  const index = manifest.assets.findIndex(value => value.id === id);
  if (index < 0) manifest.assets.push(entry); else manifest.assets[index] = entry;
  receipts.push({ id, src, originalGeneratedFile: source, sha256: hash, width: metadata.width, height: metadata.height,
    alpha: { visiblePixels: visible, fullyTransparentPixels: transparent, occupiedBorderPixels: border } });
}
for (const [key, morph, profiles, label, source] of records) await recordStudy(key, morph, profiles, label, source, 'rear');
await recordStudy('upgraded', 'super', ['assassin-upgrade-screen'], 'Assassin / Upgraded', 'exec-652b2ff7-8cfd-4a63-a5ea-0af3e96d51d7.png', 'front');
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const adornmentRoot = resolve(root, 'public/assets/workshop-v264');
mkdirSync(adornmentRoot, { recursive: true });
const atlas = resolve(input, 'exec-484c6e33-4138-45b7-9009-4515466cf7ea.png');
copyFileSync(atlas, resolve(adornmentRoot, 'dread-adornments.png'));
const atlasMeta = await sharp(atlas).metadata();
const cellWidth = Math.floor(atlasMeta.width / 2), cellHeight = Math.floor(atlasMeta.height / 2);
for (const [i, name] of ['ring-bronze', 'ring-bone', 'clan-wrap', 'tooth-charm'].entries()) {
  const output = resolve(adornmentRoot, `${name}.png`);
  const cell = await sharp(atlas).extract({ left: (i % 2) * cellWidth, top: Math.floor(i / 2) * cellHeight,
    width: cellWidth, height: cellHeight }).png().toBuffer();
  await sharp(cell).trim().png().toFile(output);
  const bytes = readFileSync(output), metadata = await sharp(output).metadata();
  receipts.push({ id: name, src: `/assets/workshop-v264/${name}.png`,
    originalGeneratedFile: 'exec-484c6e33-4138-45b7-9009-4515466cf7ea.png',
    sha256: createHash('sha256').update(bytes).digest('hex'), width: metadata.width, height: metadata.height,
    operation: 'Mechanical extraction of one authored atlas cell, no painted replacement.' });
}
const out = resolve(root, 'production/workshop-v264');
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'art-export.json'), JSON.stringify({ schemaVersion: 1, generatedBy: 'built-in-imagegen',
  date: '2026-12-11', artStatus: 'generated-unvalidated', canonicalFidelity: 'not-certified-1-to-1', receipts }, null, 2) + '\n');
console.log(JSON.stringify({ exported: receipts.length, assets: receipts.map(r => r.src) }, null, 2));
