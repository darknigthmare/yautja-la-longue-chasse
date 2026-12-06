import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';
import assert from 'node:assert/strict';

// Run from the repository root. This script extracts rectangles only.
// Alpha thresholds locate bounds; no source pixel or alpha value is repaired.
const root = 'art-source/clan-war-v239';
const runtime = 'public/game/clan-war/v239';
const config = JSON.parse(await readFile(root + '/extraction-config.json', 'utf8'));
const { sourceCommit, meaningfulAlphaThreshold: threshold, cropPadding: padding } = config;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const gitSha = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const promptFiles = ['unit-generation-prompts.json', 'mission-generation-prompts.json', 'fauna-generation-prompts.json'];
const prompts = new Map(await Promise.all(promptFiles.map(async file => [file, JSON.parse(await readFile(root + '/' + file, 'utf8'))])));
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

async function loadSource(spec, job) {
  assert(job && job.source && job.toolOutput && job.sourceMatchesToolOutput, spec.jobId + ': missing generator provenance');
  const bytes = await readFile(job.source);
  assert.equal(sha(bytes), job.sourceSha256, job.source + ': changed after original copy');
  let outputVerification = 'verified-at-copy';
  try {
    assert(bytes.equals(await readFile(job.toolOutput)), job.source + ': differs from tool output');
    outputVerification = 'rechecked-local-tool-output';
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const png = await sharp(bytes).metadata();
  assert.equal(png.format, 'png'); assert.equal(png.hasAlpha, true);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  let transparent = 0, minAlpha = 255, maxAlpha = 0;
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i]; if (!a) transparent++;
    minAlpha = Math.min(minAlpha, a); maxAlpha = Math.max(maxAlpha, a);
  }
  assert(transparent > info.width * info.height * .2 && maxAlpha > 200, job.source + ': invalid transparency');
  const references = await Promise.all((job.references ?? []).map(async path => ({
    path: path.startsWith('/') ? relative(process.cwd(), path) : path,
    sha256: sha(await readFile(path)),
  })));
  const record = {
    file: job.source, jobId: job.id, promptFile: root + '/' + spec.jobFile,
    width: info.width, height: info.height, bytes: bytes.length,
    sha256: sha(bytes), gitBlobSha1: gitSha(bytes), transparentPixels: transparent, minAlpha, maxAlpha,
    byteIdenticalToToolOutput: true, outputVerification, toolOutput: job.toolOutput,
    saturatedRedOpacity: redOpacity(data), references, sourceIds: job.sourceIds,
    provenance: job.provenance ?? 'generated-v239', identityFamily: job.identityFamily,
    unitId: job.unitId, facing: job.facing, motion: job.motion,
    actionSemantic: job.actionSemantic, semantic: job.semantic,
    visualReview: spec.review,
  };
  sources.push(record);
  return { bytes, data, info, record, alpha: (x, y) => data[(y * info.width + x) * 4 + 3] };
}

// Pick a real empty projection valley near the nominal split, preserving limbs
// that cross a nominal equal-size cell boundary. Disconnected prop fragments
// stay in their object cell; they are not split into separate runtime images.
function valley(projection, nominal, searchRadius) {
  const lo = Math.max(1, Math.floor(nominal - searchRadius));
  const hi = Math.min(projection.length - 1, Math.ceil(nominal + searchRadius));
  const runs = [];
  for (let i = lo; i < hi;) {
    if (projection[i]) { i++; continue; }
    const start = i; while (i < hi && !projection[i]) i++;
    runs.push({ start, end: i, length: i - start, distance: Math.abs((start + i) / 2 - nominal) });
  }
  runs.sort((a, b) => b.length - a.length || a.distance - b.distance);
  assert(runs[0]?.length >= 3, 'No empty alpha valley near nominal cell split');
  return { cut: Math.floor((runs[0].start + runs[0].end) / 2), emptyRun: [runs[0].start, runs[0].end] };
}

function cellsFor(source, spec) {
  const { width, height } = source.info;
  assert([1, 2].includes(spec.rows) && [1, 2].includes(spec.columns));
  let rowSplit = null;
  if (spec.rows === 2) {
    const projection = new Uint32Array(height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (source.alpha(x, y) > threshold) projection[y]++;
    rowSplit = valley(projection, height / 2, height * .13);
  }
  const rowBounds = spec.rows === 2 ? [0, rowSplit.cut, height] : [0, height];
  const cells = [], columnSplits = [];
  for (let row = 0; row < spec.rows; row++) {
    const top = rowBounds[row], bottom = rowBounds[row + 1];
    let split = null;
    if (spec.columns === 2) {
      const projection = new Uint32Array(width);
      for (let y = top; y < bottom; y++) for (let x = 0; x < width; x++) if (source.alpha(x, y) > threshold) projection[x]++;
      split = valley(projection, width / 2, width * .16);
    }
    columnSplits.push(split);
    const columns = spec.columns === 2 ? [0, split.cut, width] : [0, width];
    for (let col = 0; col < spec.columns; col++) cells.push({
      row, col, index: row * spec.columns + col,
      bounds: [columns[col], top, columns[col + 1], bottom],
      nominalOrigin: [col * width / spec.columns, row * height / spec.rows],
    });
  }
  source.record.adaptiveSplits = { row: rowSplit, columns: columnSplits };
  return cells;
}

function measure(source, cell) {
  const [x0, y0, x1, y1] = cell.bounds;
  let left = x1, top = y1, right = x0, bottom = y0, foot = y0, visible = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const a = source.alpha(x, y);
    if (a > 128) foot = Math.max(foot, y);
    if (a <= threshold) continue;
    visible++; left = Math.min(left, x); top = Math.min(top, y);
    right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
  }
  assert(visible && left > x0 && right < x1 && top > y0 && bottom < y1, source.record.file + ': empty/clipped meaningful silhouette');
  return { ...cell, meaningfulBounds: [left, top, right, bottom], foot, visible, bodyHeight: bottom - top };
}

async function extract(source, cell, file, metadata, sourcePivot) {
  const [x0, y0, x1, y1] = cell.bounds;
  const [l, t, r, b] = cell.meaningfulBounds;
  const left = Math.max(x0, Math.min(l - padding, Math.floor(sourcePivot[0]) - padding));
  const top = Math.max(y0, Math.min(t - padding, Math.floor(sourcePivot[1]) - padding));
  const right = Math.min(x1, Math.max(r + padding, Math.ceil(sourcePivot[0]) + padding + 1));
  const bottom = Math.min(y1, Math.max(b + padding, Math.ceil(sourcePivot[1]) + padding + 1));
  const width = right - left, height = bottom - top;
  const pivot = [sourcePivot[0] - left, sourcePivot[1] - top];
  assert(pivot[0] >= 0 && pivot[0] < width && pivot[1] >= 0 && pivot[1] < height, file + ': invalid pivot');
  const encoded = await sharp(source.bytes).extract({ left, top, width, height }).png().toBuffer();
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  let bytes;
  try { bytes = await readFile(file); assert(bytes.equals(encoded), file + ': refusing to replace a different PNG'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; await writeFile(file, encoded, { flag: 'wx' }); bytes = encoded; }
  const decoded = await sharp(bytes).ensureAlpha().raw().toBuffer();
  let pixelMismatches = 0, borderMaxAlpha = 0, transparent = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, j = ((y + top) * source.info.width + x + left) * 4;
    for (let c = 0; c < 4; c++) if (decoded[i + c] !== source.data[j + c]) pixelMismatches++;
    const a = decoded[i + 3]; if (!a) transparent++;
    if (!x || !y || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, a);
  }
  assert.equal(pixelMismatches, 0, file + ': pixel alteration');
  assert(transparent && borderMaxAlpha <= threshold, file + ': opaque border / no transparency');
  frames.push({ ...metadata, file, source: source.record.file,
    sourceRect: [left, top, width, height], sourceCell: cell.bounds,
    meaningfulSourceBounds: cell.meaningfulBounds, sourcePivot,
    bytes: bytes.length, sha256: sha(bytes), gitBlobSha1: gitSha(bytes), rawPixelSha256: sha(decoded),
    width, height, pivot, meaningfulSilhouetteHeight: cell.bodyHeight, meaningfulPixels: cell.visible,
    fullyTransparentPixels: transparent, borderMaxAlpha, pixelMismatches, saturatedRedOpacity: redOpacity(decoded) });
  return { src: '/' + file.replace(/^public\//, ''), width, height, rect: [0, 0, width, height], pivot };
}

const common = { sourceCommit, humanArtValidated: false, canonCertified: false, pixelProcessing: 'geometric-crops-only' };
const unitManifest = { schema: 'yautja.clan-war-unit-art.v239', ...common,
  classification: 'original-project-role-attack-animations', mirrored: false, entries: [] };
const missionManifest = { schema: 'yautja.clan-war-mission-art.v239', ...common,
  classification: 'original-project-mission-props', terrain: [] };
const faunaManifest = { schema: 'yautja.clan-war-fauna-art.v239', ...common,
  classification: 'original-unspecified-understory-prey', mirrored: false, entries: [] };
const familyHeights = new Map();

for (const spec of config.sources) {
  const job = prompts.get(spec.jobFile).jobs.find(item => item.id === spec.jobId);
  const source = await loadSource(spec, job);
  const cells = cellsFor(source, spec).map(cell => measure(source, cell));
  if (spec.kind === 'prop') {
    assert.equal(cells.length, spec.objects.length);
    for (const cell of cells) {
      const object = spec.objects[cell.index];
      const [l, , r] = cell.meaningfulBounds;
      const frame = await extract(source, cell, runtime + '/terrain/' + object.id + '.png',
        { id: object.id, label: object.label, scaleFamily: object.scaleFamily }, [(l + r) / 2, cell.foot]);
      const { rect, ...prop } = frame;
      missionManifest.terrain.push({ id: object.id, label: object.label, ...prop, scaleFamily: object.scaleFamily, referenceHeight: 0 });
      if (object.referenceState) familyHeights.set(object.scaleFamily, prop.height);
    }
  } else {
    assert.equal(cells.length, 4); assert.equal(spec.frames, 4);
    const baseline = median(cells.map(cell => cell.foot - cell.nominalOrigin[1]));
    const referenceBodyHeight = median(cells.map(cell => cell.bodyHeight));
    source.record.sharedNominalAnchor = { x: source.info.width / spec.columns / 2, groundY: baseline };
    source.record.referenceBodyHeight = referenceBodyHeight;
    const output = [];
    for (const cell of cells) {
      const id = spec.kind === 'unit' ? job.unitId.toLowerCase().replace('w3-', '') : job.idInManifest;
      const file = runtime + '/' + (spec.kind === 'unit' ? 'units' : 'fauna') + '/' + id + '/' + job.facing + '/' + job.motion + '-' + String(cell.index).padStart(2, '0') + '.png';
      output.push(await extract(source, cell, file, {
        unitId: job.unitId, id: job.idInManifest, facing: job.facing, motion: job.motion,
        actionSemantic: job.actionSemantic, semantic: job.semantic, frameIndex: cell.index,
        identityFamily: job.identityFamily, provenance: job.provenance,
      }, [cell.nominalOrigin[0] + source.info.width / spec.columns / 2, cell.nominalOrigin[1] + baseline]));
    }
    const entry = { label: job.label, facing: job.facing, motion: job.motion, provenance: job.provenance,
      fps: spec.fps, loop: spec.loop, referenceBodyHeight, frames: output };
    if (spec.kind === 'unit') unitManifest.entries.push({ unitId: job.unitId, ...entry, actionSemantic: job.actionSemantic, identityFamily: job.identityFamily });
    else faunaManifest.entries.push({ id: job.idInManifest, ...entry, semantic: job.semantic });
  }
  Object.assign(job, { status: 'retained-runtime', retainedForRuntime: true,
    sourceBytes: source.record.bytes, sourceWidth: source.record.width, sourceHeight: source.record.height });
}

for (const entry of missionManifest.terrain) {
  assert(familyHeights.has(entry.scaleFamily)); entry.referenceHeight = familyHeights.get(entry.scaleFamily);
  frames.find(frame => frame.id === entry.id).referenceHeight = entry.referenceHeight;
}
assert.equal(unitManifest.entries.length, 4); assert.equal(missionManifest.terrain.length, 7); assert.equal(faunaManifest.entries.length, 2);
assert.equal(sources.length, 10); assert.equal(frames.length, 31);
assert.equal(new Set(frames.map(frame => frame.file)).size, 31);
assert.equal(new Set(frames.map(frame => frame.rawPixelSha256)).size, 31, 'Duplicate decoded runtime frame');
const audit = {
  schema: 'yautja.clan-war-art-audit.v239', ...common, generatedOn: '2026-12-04',
  generator: 'built-in image_gen.imagegen', mirrored: false,
  meaningfulAlphaThreshold: threshold, cropPadding: padding,
  saturatedRedCriterion: 'Unpremultiplied R>200 G<45 B<45; all source colours and alpha values inside each rectangle are preserved.',
  splitMethod: 'Longest empty alpha>16 projection valley near nominal centre; row and column cuts recorded per source. Physical separated fragments remain together within their object cell.',
  pivotMethod: 'Unit/fauna: shared nominal-cell horizontal centre and median lowest alpha>128 foot baseline per four-frame sheet. Prop: meaningful bounding-box centre x and lowest alpha>128 bottom y. These are presentation anchors, not collision geometry.',
  referenceBodyHeightMethod: 'Upper median of meaningful silhouette height for the four poses of each facing sheet; no PNG resize.',
  referenceHeightMethod: 'States in one prop scaleFamily share the intact/idle PNG height; the platform uses its own PNG height.',
  runtimeFrames: 31, unitFrames: 16, attackFrames: 16, missionProps: 7, faunaFrames: 8,
  sources, frames, rejectedGenerations: [], supersededSources: [],
  reusedExistingAssets: ['mission-coastal-transport', 'mission-collapse-rubble', 'mission-lock-active', 'mission-lock-inactive', 'bridge', 'relay-active', 'relay-disabled'],
  guidesRead: [
    'e0/.system/imagegen', 'AGENTS.md', 'docs/yautja-visual-fidelity-rule.md', 'docs/GAMEDEV_AGENT_GUIDE.md',
    'node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/public-folder.md',
    'gamedev-skills/awesome-gamedev-agent-skills@19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9:skills/disciplines/create-game-assets/SKILL.md',
    'gamedev-skills/awesome-gamedev-agent-skills@19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9:skills/disciplines/create-game-assets/references/raster-pipeline.md',
    'gamedev-skills/awesome-gamedev-agent-skills@19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9:skills/disciplines/create-game-assets/references/provenance.md',
  ],
  limits: [
    'No human art approval, film-canon certification or perfect 1:1 design claim. The 1:1 guarantee is limited to decoded RGBA samples within each extracted rectangle.',
    'Independent opposite-side generations, without a raster mirror operation. Fine anatomy, armour overlap, texture and gait continuity remain subject to artistic review.',
    'U08 and U10 attack sheets reference the generated-v236 identity family; they do not supply other weapon actions or ranged attacks.',
    'Four phases per cycle are deliberately distinct; the exact contact timing and apparent foot sliding still require in-game review.',
    'Fauna is a new unnamed project adaptation: W3-RTS09 and W3-MAP05 define a prey event, not a species. The detailed paw/toe anatomy is not a Bible requirement or a certified biological model.',
    'The fauna views are slightly elevated lateral 2.5D profiles, not eight-direction turnarounds. The current mission uses the right-facing crossing; the left-facing cycle is available separately.',
    'Props use a single elevated camera and a common source scale per state pair; walkable strata, collision, breach availability and transported occupants remain engine data.',
    'Low-alpha colour fringes are retained exactly and measured, not silently removed. The alpha threshold only locates geometry.',
    'No U01 or U15 generation attempted. Death, injury, other missing attacks and support transitions are outside this batch.',
  ],
};
await writeFile('app/game/data/clanWarUnitArtV239.json', JSON.stringify(unitManifest, null, 2) + '\n');
await writeFile('app/game/data/clanWarMissionArtV239.json', JSON.stringify(missionManifest, null, 2) + '\n');
await writeFile('app/game/data/clanWarFaunaArtV239.json', JSON.stringify(faunaManifest, null, 2) + '\n');
await writeFile(root + '/art-extraction-audit.json', JSON.stringify(audit, null, 2) + '\n');
for (const [file, document] of prompts) await writeFile(root + '/' + file, JSON.stringify(document, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, runtimeFiles: frames.length, attackFrames: 16, missionProps: 7, faunaFrames: 8,
  pixelMismatches: frames.reduce((n, frame) => n + frame.pixelMismatches, 0), borderMaxAlpha: Math.max(...frames.map(frame => frame.borderMaxAlpha)),
  saturatedRedMaxAlpha: Math.max(...frames.map(frame => frame.saturatedRedOpacity.maxAlpha)),
  runtimeBytes: frames.reduce((n, frame) => n + frame.bytes, 0), sourceBytes: sources.reduce((n, source) => n + source.bytes, 0),
  bodies: [...unitManifest.entries, ...faunaManifest.entries].map(entry => ({ id: entry.unitId ?? entry.id, facing: entry.facing, referenceBodyHeight: entry.referenceBodyHeight })),
  props: missionManifest.terrain.map(entry => ({ id: entry.id, height: entry.height, referenceHeight: entry.referenceHeight })),
}, null, 2));
