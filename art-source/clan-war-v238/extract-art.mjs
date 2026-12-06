import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Run from the repository root. Geometry only; every decoded RGBA sample is checked.
const root = 'art-source/clan-war-v238';
const runtime = 'public/game/clan-war/v238';
const sourceCommit = '47f2f37b5788bf85224c5b490851732c7072664a';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const gitSha = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const unitConfigs = JSON.parse(await readFile(root + '/support-extraction-config.json', 'utf8'));
const propConfigs = JSON.parse(await readFile(root + '/mission-extraction-config.json', 'utf8'));
const unitPrompts = JSON.parse(await readFile(root + '/unit-generation-prompts.json', 'utf8'));
const propPrompts = JSON.parse(await readFile(root + '/mission-generation-prompts.json', 'utf8'));
const jobs = [...unitPrompts.jobs, ...propPrompts.jobs];
const sources = [], frames = [];

function redOpacity(data) {
  const result = { total: 0, alpha0: 0, alpha1to3: 0, alpha4to16: 0, alpha17to128: 0, alphaAbove128: 0, maxAlpha: 0 };
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] <= 200 || data[i + 1] >= 45 || data[i + 2] >= 45) continue;
    const a = data[i + 3]; result.total++; result.maxAlpha = Math.max(result.maxAlpha, a);
    result[a === 0 ? 'alpha0' : a <= 3 ? 'alpha1to3' : a <= 16 ? 'alpha4to16' : a <= 128 ? 'alpha17to128' : 'alphaAbove128']++;
  }
  return result;
}

async function loadSource(config, metadata) {
  const file = root + '/' + config.source;
  const bytes = await readFile(file);
  const original = jobs.find(job => job.source === file);
  assert(original?.toolOutput, file + ': missing generator provenance');
  const toolBytes = await readFile(original.toolOutput);
  assert(bytes.equals(toolBytes), file + ': original differs from image_gen output');
  const png = await sharp(bytes).metadata();
  assert.equal(png.format, 'png'); assert.equal(png.hasAlpha, true);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  let transparent = 0, maxAlpha = 0;
  for (let i = 3; i < data.length; i += 4) { if (!data[i]) transparent++; maxAlpha = Math.max(maxAlpha, data[i]); }
  assert(transparent > info.width * info.height * .2 && maxAlpha > 200, file + ': invalid transparency');
  const references = await Promise.all(config.references.map(async path => ({ path, sha256: sha(await readFile(path)) })));
  const record = { file, width: info.width, height: info.height, bytes: bytes.length,
    sha256: sha(bytes), gitBlobSha1: gitSha(bytes), transparentPixels: transparent, maxAlpha,
    byteIdenticalToToolOutput: true, saturatedRedOpacity: redOpacity(data), references,
    sourceIds: config.sourceIds, visualReview: config.review, ...metadata };
  sources.push(record);
  return { bytes, data, info, record, alpha: (x, y) => data[(y * info.width + x) * 4 + 3] };
}

async function cropFrame(source, bounds, file, metadata, pivotKind) {
  const [x0, y0, x1, y1] = bounds;
  assert(bounds.every(Number.isInteger) && x0 >= 0 && y0 >= 0 && x1 <= source.info.width && y1 <= source.info.height);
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
  if (pivotKind === 'body' || pivotKind === 'formation') {
    const xs = [], [low, high] = pivotKind === 'formation' ? [.45, .58] : [.54, .65];
    for (let y = Math.round(t + (b - t) * low); y < Math.round(t + (b - t) * high); y++) {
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
    sourceCell: bounds, bytes: bytes.length, sha256: sha(bytes), gitBlobSha1: gitSha(bytes), rawPixelSha256: sha(decoded),
    width, height, pivot, meaningfulSilhouetteHeight: b - t, meaningfulPixels: visible,
    fullyTransparentPixels: transparent, borderMaxAlpha, pixelMismatches, saturatedRedOpacity: redOpacity(decoded) });
  return { frame: entry, bodyHeight: b - t };
}

const supportManifest = { schema: 'yautja.clan-war-support-art.v238', sourceCommit,
  classification: 'original-project-role-support-animations', humanArtValidated: false, canonCertified: false,
  mirrored: false, pixelProcessing: 'geometric-crops-only', entries: [] };
for (const config of unitConfigs) {
  const source = await loadSource(config, { unitId: config.unitId, motion: config.motion, actionSemantic: config.actionSemantic,
    identityFamily: config.identityFamily, provenance: 'generated-v238', presentation: config.presentation });
  const byFacing = new Map();
  for (const cell of config.cells) {
    const file = runtime + '/units/' + config.unitId.toLowerCase().replace('w3-', '') + '/' + cell.facing + '/' + config.motion + '-' + String(cell.index).padStart(2, '0') + '.png';
    const result = await cropFrame(source, cell.bounds, file, { unitId: config.unitId, facing: cell.facing,
      motion: config.motion, actionSemantic: config.actionSemantic, frameIndex: cell.index }, config.pivotKind);
    if (!byFacing.has(cell.facing)) byFacing.set(cell.facing, []);
    byFacing.get(cell.facing).push({ index: cell.index, ...result });
  }
  source.record.referenceBodyHeights = {};
  for (const [facing, values] of byFacing) {
    values.sort((a, b) => a.index - b.index);
    assert.equal(values.length, 4); assert.deepEqual(values.map(v => v.index), [0, 1, 2, 3]);
    const referenceBodyHeight = median(values.map(value => value.bodyHeight));
    source.record.referenceBodyHeights[facing] = referenceBodyHeight;
    supportManifest.entries.push({ unitId: config.unitId, label: config.label, facing, motion: config.motion,
      actionSemantic: config.actionSemantic, identityFamily: config.identityFamily, provenance: 'generated-v238',
      presentation: config.presentation, fps: config.fps, loop: config.loop, referenceBodyHeight,
      frames: values.map(value => value.frame) });
  }
}

const missionManifest = { schema: 'yautja.clan-war-mission-art.v238', sourceCommit,
  classification: 'original-project-mission-props', humanArtValidated: false, canonCertified: false,
  pixelProcessing: 'geometric-crops-only', terrain: [] };
const familyHeights = new Map();
for (const config of propConfigs) {
  const source = await loadSource(config, { provenance: 'generated-v238' });
  for (const cell of config.cells) {
    const result = await cropFrame(source, cell.bounds, runtime + '/terrain/' + cell.id + '.png',
      { id: cell.id, label: cell.label, scaleFamily: cell.scaleFamily }, 'object');
    const { rect, ...frame } = result.frame;
    missionManifest.terrain.push({ id: cell.id, label: cell.label, ...frame, scaleFamily: cell.scaleFamily, referenceHeight: 0 });
    if (cell.referenceState) familyHeights.set(cell.scaleFamily, frame.height);
  }
}
for (const entry of missionManifest.terrain) {
  assert(familyHeights.has(entry.scaleFamily));
  entry.referenceHeight = familyHeights.get(entry.scaleFamily);
  const frame = frames.find(item => item.id === entry.id); frame.referenceHeight = entry.referenceHeight;
}
assert.equal(supportManifest.entries.length, 4); assert.equal(missionManifest.terrain.length, 9);
assert.equal(sources.length, 7); assert.equal(frames.length, 25);
assert.equal(new Set(frames.map(f => f.file)).size, 25);
assert.equal(new Set(frames.map(f => f.rawPixelSha256)).size, 25, 'duplicate decoded frames');
assert(frames.every(frame => frame.file.startsWith(runtime + '/')));
assert(sources.every(source => source.file.startsWith(root + '/')));

const audit = { schema: 'yautja.clan-war-art-audit.v238', sourceCommit, generatedOn: '2026-12-04',
  generator: 'built-in image_gen.imagegen', humanArtValidated: false, canonCertified: false, mirrored: false,
  pixelProcessing: 'geometric-crops-only', meaningfulAlphaThreshold: 16,
  saturatedRedCriterion: 'unpremultiplied R>200 G<45 B<45; colour in transparent pixels is preserved, not repaired',
  pivotMethod: 'Unit: median opaque x in lower torso band. Two-porters formation: median opaque x in load/hip band. Both use lowest opaque foot y. Prop: visible centre x and opaque bottom y. Presentation anchors, not collision geometry.',
  referenceBodyHeightMethod: 'Median meaningful silhouette height of four poses in each facing sequence; no PNG resizing. The two-porters formation shares the adult body height, not its width.',
  referenceHeightMethod: 'Props in each mechanical pair share the intact/active PNG height; isolated props use their own PNG height. Render scale uses this common height to keep broken/open states in source scale.',
  runtimeFrames: 25, unitFrames: 16, supportFrames: 16, missionProps: 9, sources, frames,
  rejectedGenerations: [], supersededSources: [],
  reusedExistingAssets: ['beacon-active', 'beacon-disabled', 'relay-active', 'relay-disabled', 'bridge'],
  limits: [
    'No human art approval or film-canon certification.',
    'The covered carried patient is a generic presentation, not an assertion of the real member species, face, unit role or equipment; the game must show the actual identity separately.',
    'Carry animation is only for an actual loaded formation moving; stationary or blocked transport must hold a frame.',
    'Stabilize is assistance toward an off-sprite patient, not an attack, walking or a proof of healing. It follows the real paid support order.',
    'Exact gait continuity and final display scale still require in-game and human review.',
    'Single fixed isometric views for props and transport, not eight-direction animations.',
    'No U15 or U01 generation attempted this wave. Injury, death, support pickup/drop transitions and other missing combat actions remain absent.',
    'The pinned upstream create-game-assets guide remained inaccessible via web retrieval; local project rules, imagegen skill and installed Next static-file guide were read.'
  ] };
for (const document of [unitPrompts, propPrompts]) for (const job of document.jobs) {
  const record = sources.find(item => item.file === job.source); assert(record, job.id + ': unmatched generation');
  Object.assign(job, { status: 'retained-runtime', retainedForRuntime: true, sourceMatchesToolOutput: true,
    sourceSha256: record.sha256, sourceBytes: record.bytes, sourceWidth: record.width, sourceHeight: record.height });
}
await writeFile('app/game/data/clanWarSupportArtV238.json', JSON.stringify(supportManifest, null, 2) + '\n');
await writeFile('app/game/data/clanWarMissionArtV238.json', JSON.stringify(missionManifest, null, 2) + '\n');
await writeFile(root + '/art-extraction-audit.json', JSON.stringify(audit, null, 2) + '\n');
await writeFile(root + '/unit-generation-prompts.json', JSON.stringify(unitPrompts, null, 2) + '\n');
await writeFile(root + '/mission-generation-prompts.json', JSON.stringify(propPrompts, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, runtimeFiles: frames.length, supportFrames: 16, missionProps: 9,
  pixelMismatches: frames.reduce((n, f) => n + f.pixelMismatches, 0), borderMaxAlpha: Math.max(...frames.map(f => f.borderMaxAlpha)),
  runtimeBytes: frames.reduce((n, f) => n + f.bytes, 0), sourceBytes: sources.reduce((n, f) => n + f.bytes, 0),
  bodyHeights: supportManifest.entries.map(entry => ({ unitId: entry.unitId, facing: entry.facing, height: entry.referenceBodyHeight })),
  propHeights: missionManifest.terrain.map(entry => ({ id: entry.id, height: entry.height, referenceHeight: entry.referenceHeight })) }, null, 2));
