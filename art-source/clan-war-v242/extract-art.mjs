import sharp from 'sharp';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Repository-root command. Only extract() changes raster dimensions; it copies
// decoded source samples exactly and never repairs colour, alpha or anatomy.
const root = 'art-source/clan-war-v242';
const runtime = 'public/game/clan-war/v242';
const config = JSON.parse(await readFile(`${root}/extraction-config.json`, 'utf8'));
const threshold = config.meaningfulAlphaThreshold;
const padding = config.cropPadding;
const hash = data => createHash('sha256').update(data).digest('hex');
const gitHash = data => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const documents = new Map(await Promise.all(['generation-prompts.json'].map(async name => [name, JSON.parse(await readFile(`${root}/${name}`, 'utf8'))])));
const common = { sourceCommit: config.sourceCommit, humanArtValidated: false, canonCertified: false, pixelProcessing: 'geometric-crops-only' };
const units = { schema: 'yautja.clan-war-unit-art.v242', ...common, classification: 'original-project-tracking-and-trap-animation', mirrored: false, entries: [] };
const props = { schema: 'yautja.clan-war-mission-art.v242', ...common, classification: 'original-project-passage-traces-and-trap-props', terrain: [] };
const travelers = { schema: 'yautja.clan-war-traveler-art.v242', ...common, classification: 'original-adult-human-civilians', mirrored: false, entries: [] };
const sources = [], frames = [];
const propAnchors = new Map();

function valley(projection, nominal, range) {
  const runs = [];
  for (let i = Math.max(1, Math.floor(nominal - range)); i < Math.min(projection.length - 1, nominal + range);) {
    if (projection[i]) { i++; continue; }
    const start = i;
    while (i < Math.min(projection.length - 1, nominal + range) && !projection[i]) i++;
    runs.push({ start, end: i, distance: Math.abs((i + start) / 2 - nominal) });
  }
  runs.sort((a, b) => b.end - b.start - (a.end - a.start) || a.distance - b.distance);
  assert(runs[0] && runs[0].end - runs[0].start >= 3, 'No empty separator between sprites');
  return Math.floor((runs[0].start + runs[0].end) / 2);
}

for (const spec of config.sources) {
  const job = documents.get(spec.jobFile).jobs.find(entry => entry.id === spec.jobId);
  assert(job && job.toolOutput && job.sourceMatchesToolOutput, `Missing generation provenance for ${spec.jobId}`);
  const bytes = await readFile(job.source);
  assert.equal(hash(bytes), job.sourceSha256);
  try { assert(bytes.equals(await readFile(job.toolOutput)), 'Source differs from native tool output'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const meta = await sharp(bytes).metadata();
  assert(meta.hasAlpha && meta.format === 'png');
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (!data[i]) transparent++;
  assert(transparent > info.width * info.height * .2, 'Source lacks meaningful empty transparency');
  const rows = [0];
  if (spec.rows === 2) {
    const projection = new Uint32Array(info.height);
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (alpha(x, y) > threshold) projection[y]++;
    rows.push(valley(projection, info.height / 2, info.height * .12));
  }
  rows.push(info.height);
  const cells = [];
  for (let row = 0; row < spec.rows; row++) {
    const projection = new Uint32Array(info.width);
    for (let y = rows[row]; y < rows[row + 1]; y++) for (let x = 0; x < info.width; x++) if (alpha(x, y) > threshold) projection[x]++;
    const columns = spec.columns === 1 ? [0, info.width] : [0, valley(projection, info.width / 2, info.width * .15), info.width];
    for (let col = 0; col < spec.columns; col++) {
      const bounds = [columns[col], rows[row], columns[col + 1], rows[row + 1]];
      let left = bounds[2], top = bounds[3], right = bounds[0], bottom = bounds[1], foot = bounds[1], visible = 0;
      for (let y = bounds[1]; y < bounds[3]; y++) for (let x = bounds[0]; x < bounds[2]; x++) {
        const a = alpha(x, y);
        if (a > 128) foot = Math.max(foot, y);
        if (a <= threshold) continue;
        left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1); visible++;
      }
      assert(visible && left > bounds[0] && top > bounds[1] && right < bounds[2] && bottom < bounds[3], `${job.id}: empty or clipped sprite`);
      cells.push({ row, col, bounds, visible, meaningfulBounds: [left, top, right, bottom], foot, bodyHeight: bottom - top });
    }
  }
  const baseline = median(cells.map(cell => cell.foot - cell.row * info.height / spec.rows));
  let referenceBodyHeight = spec.referenceBodyHeight ?? Math.max(...cells.map(cell => cell.bodyHeight));
  const propAnchor = spec.referenceJobId && spec.referenceJobId !== job.id ? propAnchors.get(spec.referenceJobId) : null;
  if (propAnchor) { assert.equal(info.width, propAnchor.width); assert.equal(info.height, propAnchor.height); referenceBodyHeight = propAnchor.referenceBodyHeight; }
  const output = [];
  for (const [index, cell] of cells.entries()) {
    const sourcePivot = propAnchor ? [...propAnchor.pivot] : [cell.col * info.width / spec.columns + info.width / (2 * spec.columns), cell.foot];
    if (spec.kind === 'prop') propAnchors.set(job.id, { width: info.width, height: info.height, referenceBodyHeight, pivot: sourcePivot });
    const [l, t, r, b] = cell.meaningfulBounds;
    const left = Math.max(cell.bounds[0], Math.min(l - padding, Math.floor(sourcePivot[0]) - padding));
    const top = Math.max(cell.bounds[1], Math.min(t - padding, Math.floor(sourcePivot[1]) - padding));
    const right = Math.min(cell.bounds[2], Math.max(r + padding, Math.ceil(sourcePivot[0]) + padding + 1));
    const bottom = Math.min(cell.bounds[3], Math.max(b + padding, Math.ceil(sourcePivot[1]) + padding + 1));
    const width = right - left, height = bottom - top;
    const pivot = [sourcePivot[0] - left, sourcePivot[1] - top];
    const object = spec.objects?.[index];
    const file = spec.kind === 'unit'
      ? `${runtime}/units/${job.unitId.replace('W3-', '').toLowerCase()}/${job.facing}/${job.motion}-${String(index).padStart(2, '0')}.png`
      : spec.kind === 'traveler' ? `${runtime}/travelers/${job.travelerId}/${job.facing}/walk-${String(index).padStart(2, '0')}.png`
      : `${runtime}/terrain/${object.id}.png`;
    await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
    const encoded = await sharp(bytes).extract({ left, top, width, height }).png().toBuffer();
    try { assert((await readFile(file)).equals(encoded), `${file}: refusing to overwrite different pixels`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; await writeFile(file, encoded, { flag: 'wx' }); }
    const decoded = await sharp(encoded).ensureAlpha().raw().toBuffer();
    let pixelMismatches = 0, borderMaxAlpha = 0, fullyTransparentPixels = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const a = (y * width + x) * 4, s = ((y + top) * info.width + x + left) * 4;
      for (let c = 0; c < 4; c++) if (decoded[a + c] !== data[s + c]) pixelMismatches++;
      if (!decoded[a + 3]) fullyTransparentPixels++;
      if (!x || !y || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, decoded[a + 3]);
    }
    assert.equal(pixelMismatches, 0); assert(fullyTransparentPixels && borderMaxAlpha <= threshold);
    const cargoAnchor = spec.sourceCargoAnchors?.[index] ? [spec.sourceCargoAnchors[index][0] - left, spec.sourceCargoAnchors[index][1] - top] : null;
    if (cargoAnchor) assert(cargoAnchor[0] > 0 && cargoAnchor[0] < width && cargoAnchor[1] > 0 && cargoAnchor[1] < height, 'Cargo anchor outside sprite');
    const frame = { ...(cargoAnchor ? { cargoAnchor } : {}), src: '/' + file.replace(/^public\//, ''), width, height, rect: [0, 0, width, height], pivot };
    output.push(frame);
    frames.push({ file, source: job.source, jobId: job.id, frameIndex: index, unitId: job.unitId, facing: job.facing, motion: job.motion,
      id: object?.id, travelerId: job.travelerId, ...(cargoAnchor ? { cargoAnchor, sourceCargoAnchor: spec.sourceCargoAnchors[index] } : {}), sourceRect: [left, top, width, height], sourceCell: cell.bounds, sourcePivot,
      meaningfulSourceBounds: cell.meaningfulBounds, width, height, pivot, referenceBodyHeight,
      meaningfulPixels: cell.visible,
      bytes: encoded.length, sha256: hash(encoded), gitBlobSha1: gitHash(encoded), rawPixelSha256: hash(decoded),
      fullyTransparentPixels, borderMaxAlpha, pixelMismatches });
    if (object) {
      const prop = { src: frame.src, width: frame.width, height: frame.height, pivot: frame.pivot };
      props.terrain.push({ id: object.id, label: object.label, ...prop, referenceHeight: referenceBodyHeight + padding * 2, scaleFamily: spec.scaleFamily, visibleBounds: [l - left, t - top, r - l, b - t], ...(spec.scaleFamily === "compact-ring-trap" ? { suggestedCarryHeight: 10 } : {}) });
    }
  }
  if (spec.kind === 'unit') units.entries.push({ unitId: job.unitId, label: job.label, facing: job.facing, motion: job.motion,
    fps: spec.fps, loop: spec.loop, referenceBodyHeight, identityFamily: job.identityFamily, provenance: job.provenance,
    actionSemantic: job.actionSemantic, frames: output });
  if (spec.kind === 'traveler') travelers.entries.push({ id: job.travelerId, label: job.label, facing: job.facing, motion: 'walk', semantic: 'independent-travel', fps: spec.fps, referenceBodyHeight, identityFamily: job.identityFamily, provenance: job.provenance, frames: output });
  sources.push({ file: job.source, jobId: job.id, bytes: bytes.length, sha256: hash(bytes), gitBlobSha1: gitHash(bytes),
    width: info.width, height: info.height, fullyTransparentPixels: transparent, sourceMatchesToolOutput: true,
    toolOutput: job.toolOutput, references: await Promise.all((job.references ?? []).map(async path => ({ path, sha256: hash(await readFile(path)) }))),
    referenceBodyHeight, nominalAnchor: { x: info.width / (2 * spec.columns), medianGroundY: baseline }, perFrameGroundAnchors: true, scaleMethod: spec.scaleMethod ?? 'Largest silhouette height within each walking sheet.', visualReview: spec.visualReview });
  job.status = 'retained-runtime'; job.retainedForRuntime = true;
}

assert.equal(new Set(frames.map(frame => frame.rawPixelSha256)).size, frames.length, 'Duplicate decoded sprites');
const allJobs = [...documents.values()].flatMap(doc => doc.jobs);
const audit = { schema: 'yautja.clan-war-art-audit.v242', ...common, generatedOn: '2026-12-05', generator: 'image_gen.imagegen built-in',
  mirrored: false, meaningfulAlphaThreshold: threshold, cropPadding: padding,
  pivotMethod: 'Nominal cell horizontal centre; the lowest opaque foot/contact pixel anchors each pose to the same ground point. Both trap states share the folded source canvas anchor; cargo anchors are manually inspected empty-hand centres. Raster samples unchanged.',
  scaleMethod: 'Walking sheets use their largest silhouette; crouched work uses a calibrated standing-equivalent height. Both trap states share folded-source scale.',
  retainedOriginals: sources.length, runtimeFrames: frames.length, unitFrames: units.entries.reduce((n, entry) => n + entry.frames.length, 0), travelerFrames: travelers.entries.reduce((n, entry) => n + entry.frames.length, 0), missionProps: props.terrain.length,
  pixelMismatches: frames.reduce((n, frame) => n + frame.pixelMismatches, 0), sources, frames,
  rejectedGenerations: allJobs.filter(job => job.status.startsWith('rejected')).map(job => ({ id: job.id, status: job.status, source: job.toolOutput ? job.source : null, rejection: job.rejection, observedIssue: job.observedIssue })),
  unselectedGenerations: allJobs.filter(job => job.toolOutput && job.status !== 'retained-runtime' && !job.status.startsWith('rejected')).map(job => ({ id: job.id, status: job.status, source: job.source, observedIssue: job.observedIssue })),
  limits: config.limits };
// A true one-frame idle reuses unladen pixels; it is not counted as another image or animation.
for (const entry of [...units.entries].filter(entry => entry.unitId === 'W3-U16' && entry.motion === 'walk')) units.entries.push({ ...entry, motion: 'idle', fps: 1, loop: false, derivedStill: true, actionSemantic: 'unladen-idle', frames: [entry.frames[0]] });
await writeFile('app/game/data/clanWarTravelerArtV242.json', JSON.stringify(travelers, null, 2) + '\n');
await writeFile('app/game/data/clanWarUnitArtV242.json', JSON.stringify(units, null, 2) + '\n');
await writeFile('app/game/data/clanWarMissionArtV242.json', JSON.stringify(props, null, 2) + '\n');
await writeFile(`${root}/art-extraction-audit.json`, JSON.stringify(audit, null, 2) + '\n');
for (const [name, doc] of documents) await writeFile(`${root}/${name}`, JSON.stringify(doc, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, runtimeFrames: frames.length, unitFrames: audit.unitFrames, missionProps: audit.missionProps,
  pixelMismatches: audit.pixelMismatches, borderMaxAlpha: Math.max(...frames.map(frame => frame.borderMaxAlpha)), rejected: audit.rejectedGenerations.length, unselected: audit.unselectedGenerations.length }));
