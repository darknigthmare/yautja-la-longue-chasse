import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Reproduce from repository root. Geometry only; every decoded RGBA sample is checked.
const root = 'art-source/clan-war-v237';
const runtime = 'public/game/clan-war/v237';
const sourceCommit = 'f1cc311988636e1b923e1d47f80bdf977df32328';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const gitSha = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const configs = JSON.parse(await readFile(root + '/unit-extraction-config.json', 'utf8'));
const sources = [], frames = [];
const redOpacity = data => {
  const result = { total: 0, alpha0: 0, alpha1to3: 0, alpha4to16: 0, alpha17to128: 0, alphaAbove128: 0, maxAlpha: 0 };
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] <= 200 || data[i + 1] >= 45 || data[i + 2] >= 45) continue;
    const a = data[i + 3]; result.total++; result.maxAlpha = Math.max(result.maxAlpha, a);
    result[a === 0 ? 'alpha0' : a <= 3 ? 'alpha1to3' : a <= 16 ? 'alpha4to16' : a <= 128 ? 'alpha17to128' : 'alphaAbove128']++;
  }
  return result;
};
async function loadSource(file, metadata) {
  const bytes = await readFile(file);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  let transparent = 0, maxAlpha = 0;
  for (let i = 3; i < data.length; i += 4) { if (!data[i]) transparent++; maxAlpha = Math.max(maxAlpha, data[i]); }
  assert(transparent > info.width * info.height * .2 && maxAlpha > 200, file + ': invalid transparency');
  const record = { file, width: info.width, height: info.height, bytes: bytes.length,
    sha256: sha(bytes), gitBlobSha1: gitSha(bytes), transparentPixels: transparent, maxAlpha,
    saturatedRedOpacity: redOpacity(data), ...metadata };
  sources.push(record);
  return { bytes, data, info, record, alpha: (x, y) => data[(y * info.width + x) * 4 + 3] };
}
async function cropFrame(source, bounds, file, metadata, pivotKind) {
  const [x0, y0, x1, y1] = bounds;
  let l = x1, t = y1, r = x0, b = y0, foot = y0, visible = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const a = source.alpha(x, y); if (a > 128) foot = Math.max(foot, y);
    if (a <= 16) continue;
    visible++; l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + 1); b = Math.max(b, y + 1);
  }
  assert(visible && l > x0 && r < x1 && t > y0 && b < y1, file + ': clipped/empty figure');
  const left = Math.max(x0, l - 8), top = Math.max(y0, t - 8);
  const width = Math.min(x1, r + 8) - left, height = Math.min(y1, b + 8) - top;
  let axis = (l + r) / 2;
  if (pivotKind === 'body') {
    const xs = [];
    for (let y = Math.round(t + (b - t) * .54); y < Math.round(t + (b - t) * .65); y++) {
      for (let x = l; x < r; x++) if (source.alpha(x, y) > 128) xs.push(x);
    }
    assert(xs.length); axis = median(xs);
  }
  const pivot = [axis - left, foot - top];
  const encoded = await sharp(source.bytes).extract({ left, top, width, height }).png().toBuffer();
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  let bytes;
  try { bytes = await readFile(file); assert(bytes.equals(encoded), file + ': refusing to replace different PNG'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; await writeFile(file, encoded, { flag: 'wx' }); bytes = encoded; }
  const decoded = await sharp(bytes).ensureAlpha().raw().toBuffer();
  let pixelMismatches = 0, borderMaxAlpha = 0, transparent = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, j = ((y + top) * source.info.width + x + left) * 4;
    for (let c = 0; c < 4; c++) if (decoded[i + c] !== source.data[j + c]) pixelMismatches++;
    const a = decoded[i + 3]; if (!a) transparent++;
    if (!x || !y || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, a);
  }
  assert.equal(pixelMismatches, 0, file + ': changed pixel');
  assert(transparent > 0 && borderMaxAlpha <= 16, file + ': opaque border / no transparency');
  assert(pivot[0] >= 0 && pivot[0] < width && pivot[1] >= 0 && pivot[1] < height);
  const entry = { src: '/' + file.replace(/^public\//, ''), width, height, rect: [0, 0, width, height], pivot };
  frames.push({ ...metadata, file, source: source.record.file, sourceRect: [left, top, width, height],
    bytes: bytes.length, sha256: sha(bytes), gitBlobSha1: gitSha(bytes), rawPixelSha256: sha(decoded),
    width, height, pivot, meaningfulSilhouetteHeight: b - t, meaningfulPixels: visible,
    fullyTransparentPixels: transparent, borderMaxAlpha, pixelMismatches, saturatedRedOpacity: redOpacity(decoded) });
  return { frame: entry, bodyHeight: b - t };
}
const manifest = { schema: 'yautja.clan-war-unit-art.v237', sourceCommit,
  classification: 'original-project-role-action-animations', humanArtValidated: false, canonCertified: false,
  mirrored: false, pixelProcessing: 'geometric-crops-only', entries: [] };
for (const config of configs) {
  const refs = await Promise.all(config.references.map(async path => ({ path, sha256: sha(await readFile(path)) })));
  const source = await loadSource(root + '/' + config.source, { unitId: config.unitId, actionSemantic: config.actionSemantic,
    identityFamily: config.identityFamily, provenance: 'generated-v237', sourceIds: config.sourceIds,
    references: refs, visualReview: config.review });
  const entries = [], heights = [];
  for (const [row, facing] of ['right', 'left'].entries()) {
    const entry = { unitId: config.unitId, label: config.label, facing, motion: 'attack',
      actionSemantic: config.actionSemantic, identityFamily: config.identityFamily, provenance: 'generated-v237',
      fps: 8, referenceBodyHeight: 0, frames: [] };
    const edges = config.columnEdges ?? Array.from({ length: 5 }, (_, i) => Math.round(i * source.info.width / 4));
    for (let index = 0; index < 4; index++) {
      const bounds = [edges[index], Math.round(row * source.info.height / 2), edges[index + 1], Math.round((row + 1) * source.info.height / 2)];
      const file = runtime + '/units/' + config.unitId.toLowerCase().replace('w3-', '') + '/' + facing + '/attack-' + String(index).padStart(2, '0') + '.png';
      const result = await cropFrame(source, bounds, file, { unitId: config.unitId, facing, motion: 'attack',
        actionSemantic: config.actionSemantic, frameIndex: index }, 'body');
      entry.frames.push(result.frame); heights.push(result.bodyHeight);
    }
    entries.push(entry);
  }
  const referenceBodyHeight = median(heights); source.record.referenceBodyHeight = referenceBodyHeight;
  for (const entry of entries) { entry.referenceBodyHeight = referenceBodyHeight; manifest.entries.push(entry); }
}
const props = [
  ['mission-regulator', 'Régulateur portable'], ['mission-valve-closed', 'Vanne fermée'], ['mission-valve-open', 'Vanne ouverte'],
  ['mission-circuit-intact', 'Circuit et levier intacts'], ['mission-circuit-destroyed', 'Circuit et levier détruits'], ['mission-portable-beacon', 'Balise portable non identifiée'],
];
const missionManifest = { schema: 'yautja.clan-war-mission-art.v237', sourceCommit,
  classification: 'original-project-mission-props', humanArtValidated: false, canonCertified: false,
  pixelProcessing: 'geometric-crops-only', beaconAppearanceSharedBeforeIdentification: true, terrain: [] };
const propSource = await loadSource(root + '/mission-objects-original.png', { sourceIds: ['W3-RTS03:I8', 'W3-RTS03:L8', 'W3-RTS05:I10', 'W3-RTS05:L10'],
  visualReview: 'Six isolated original mechanisms; valve opening and lever damage differ physically, not just by colour. Real and decoy beacon share one pre-identification image.' });
for (const [index, [id, label]] of props.entries()) {
  const row = Math.floor(index / 3), col = index % 3;
  const bounds = [Math.round(col * propSource.info.width / 3), Math.round(row * propSource.info.height / 2),
    Math.round((col + 1) * propSource.info.width / 3), Math.round((row + 1) * propSource.info.height / 2)];
  const result = await cropFrame(propSource, bounds, runtime + '/terrain/' + id + '.png', { id, label }, 'object');
  const { rect, ...frame } = result.frame;
  missionManifest.terrain.push({ id, label, ...frame });
}
assert.equal(manifest.entries.length, 6); assert.equal(missionManifest.terrain.length, 6);
assert.equal(frames.length, 30); assert.equal(new Set(frames.map(f => f.file)).size, 30);
assert.equal(new Set(frames.map(f => f.rawPixelSha256)).size, 30, 'duplicate decoded frames');
const audit = { schema: 'yautja.clan-war-art-audit.v237', sourceCommit, generatedOn: '2026-12-04',
  generator: 'built-in image_gen.imagegen', humanArtValidated: false, canonCertified: false, mirrored: false,
  pixelProcessing: 'geometric-crops-only', meaningfulAlphaThreshold: 16,
  saturatedRedCriterion: 'unpremultiplied R>200 G<45 B<45; material colour is not automatically an edge defect',
  pivotMethod: 'Unit: median opaque x in lower torso band and lowest opaque foot y. Prop: visible centre x and opaque bottom y. Presentation anchors, not collision geometry.',
  referenceBodyHeightMethod: 'Median meaningful silhouette height of eight poses in the retained generated source; renderer scaling does not modify PNG pixels.',
  runtimeFrames: 30, unitFrames: 24, missionProps: 6, sources, frames,
  rejectedGeneration: { unitId: 'W3-U15', actionSemantic: 'net-launch', reason: 'image_gen output safety rejection', requestId: '6401ad33-d993-4c27-a714-ed0baca180d8', imageProduced: false, retried: false },
  supersededSources: [{ file: root + '/u07-attack-original.png', reason: 'Neighbouring bottom-row footprints overlap in x; rejected for rectangular extraction, replaced by imagegen spacing correction.' }],
  limits: ['No human art approval or film-canon certification.', 'No U15 net-launch frames produced.', 'U07 source is lower native resolution after a generator layout correction; review at actual display size remains necessary.', 'Disc frame includes its release; external effects must not imply a second disc.', 'Injury, death, support and eight-direction attack cycles remain absent.'] };
await writeFile('app/game/data/clanWarUnitArtV237.json', JSON.stringify(manifest, null, 2) + '\n');
await writeFile('app/game/data/clanWarMissionArtV237.json', JSON.stringify(missionManifest, null, 2) + '\n');
await writeFile(root + '/art-extraction-audit.json', JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, runtimeFiles: frames.length, unitFrames: 24, missionProps: 6,
  pixelMismatches: frames.reduce((n, f) => n + f.pixelMismatches, 0), bodyHeights: Object.fromEntries(sources.filter(s => s.unitId).map(s => [s.unitId, s.referenceBodyHeight])) }, null, 2));
