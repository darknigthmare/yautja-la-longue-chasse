import sharp from 'sharp';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Repository-root command. Raster operations are lossless rectangular crops.
// Anchors and standing-equivalent scales are metadata, never painted repairs.
const root = 'art-source/clan-war-v243', runtime = 'public/game/clan-war/v243';
const config = JSON.parse(await readFile(`${root}/extraction-config.json`, 'utf8'));
const generation = JSON.parse(await readFile(`${root}/generation-prompts.json`, 'utf8'));
const threshold = config.meaningfulAlphaThreshold, padding = config.cropPadding;
const hash = data => createHash('sha256').update(data).digest('hex');
const gitHash = data => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const common = { sourceCommit: config.sourceCommit, humanArtValidated: false, canonCertified: false, pixelProcessing: 'geometric-crops-only', mirrored: false };
const units = { schema: 'yautja.clan-war-unit-art.v243', ...common, classification: 'original-project-ice-support-and-single-carrier', entries: [] };
const props = { schema: 'yautja.clan-war-mission-art.v243', ...common, classification: 'original-project-ice-convoy-and-arsenal-props', terrain: [] };
const casualties = { schema: 'yautja.clan-war-casualty-art.v243', ...common, classification: 'existing-u19-source-patient-static-poses', entries: [] };
const frames = [], sources = [], propAnchors = new Map();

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
  const job = generation.jobs.find(entry => entry.id === spec.jobId);
  assert(job && job.toolOutput && job.sourceMatchesToolOutput, `Missing generation provenance for ${spec.jobId}`);
  const bytes = await readFile(job.source);
  assert.equal(hash(bytes), job.sourceSha256);
  try { assert(bytes.equals(await readFile(job.toolOutput)), 'Source differs from native tool output'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const metadata = await sharp(bytes).metadata();
  assert(metadata.hasAlpha && metadata.format === 'png');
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
  let referenceBodyHeight = spec.referenceBodyHeight ?? Math.max(...cells.map(cell => cell.bodyHeight));
  const shared = spec.referenceJobId && spec.referenceJobId !== job.id ? propAnchors.get(spec.referenceJobId) : null;
  if (shared) { assert.equal(info.width, shared.width); assert.equal(info.height, shared.height); referenceBodyHeight = shared.referenceBodyHeight; }
  const output = [];
  for (const [index, cell] of cells.entries()) {
    const sourcePivot = shared ? [...shared.pivot] : spec.sourcePivots?.[index] ?? [cell.col * info.width / spec.columns + info.width / (2 * spec.columns), cell.foot];
    if (spec.kind === 'prop') propAnchors.set(job.id, { width: info.width, height: info.height, referenceBodyHeight, pivot: sourcePivot });
    const [l, t, r, b] = cell.meaningfulBounds;
    const left = Math.max(cell.bounds[0], Math.min(l - padding, Math.floor(sourcePivot[0]) - padding));
    const top = Math.max(cell.bounds[1], Math.min(t - padding, Math.floor(sourcePivot[1]) - padding));
    const right = Math.min(cell.bounds[2], Math.max(r + padding, Math.ceil(sourcePivot[0]) + padding + 1));
    const bottom = Math.min(cell.bounds[3], Math.max(b + padding, Math.ceil(sourcePivot[1]) + padding + 1));
    const width = right - left, height = bottom - top, pivot = [sourcePivot[0] - left, sourcePivot[1] - top];
    const file = spec.kind === 'unit'
      ? `${runtime}/units/${job.unitId.replace('W3-', '').toLowerCase()}/${job.facing}/${job.motion}-${String(index).padStart(2, '0')}.png`
      : spec.kind === 'casualty' ? `${runtime}/casualties/u19/${job.facing}/${job.motion}.png`
      : `${runtime}/terrain/${job.propId}.png`;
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
    const anchors = {}, sourceAnchors = {};
    for (const name of ['Passenger', 'Support', 'Hitch']) {
      const point = spec[`source${name}Anchors`]?.[index];
      if (!point) continue;
      const key = name[0].toLowerCase() + name.slice(1) + 'Anchor';
      anchors[key] = [point[0] - left, point[1] - top]; sourceAnchors[`source${name}Anchor`] = point;
      assert(anchors[key][0] > 0 && anchors[key][0] < width && anchors[key][1] > 0 && anchors[key][1] < height, `${key} outside sprite`);
    }
    const frame = { ...(anchors.passengerAnchor ? { passengerAnchor: anchors.passengerAnchor } : {}), src: '/' + file.replace(/^public\//, ''), width, height, rect: [0, 0, width, height], pivot };
    output.push(frame);
    frames.push({ file, source: job.source, jobId: job.id, frameIndex: index, kind: spec.kind, unitId: job.unitId, facing: job.facing, motion: job.motion,
      id: job.propId, ...anchors, ...sourceAnchors, sourceRect: [left, top, width, height], sourceCell: cell.bounds, sourcePivot,
      meaningfulSourceBounds: cell.meaningfulBounds, width, height, pivot, referenceBodyHeight, meaningfulPixels: cell.visible,
      bytes: encoded.length, sha256: hash(encoded), gitBlobSha1: gitHash(encoded), rawPixelSha256: hash(decoded), fullyTransparentPixels, borderMaxAlpha, pixelMismatches });
    if (spec.kind === 'prop') props.terrain.push({ id: job.propId, label: job.label, src: frame.src, width, height, pivot,
      referenceHeight: referenceBodyHeight + padding * 2, scaleFamily: spec.scaleFamily, visibleBounds: [l - left, t - top, r - l, b - t],
      ...(anchors.hitchAnchor ? { hitchAnchor: anchors.hitchAnchor } : {}) });
    if (spec.kind === 'casualty') casualties.entries.push({ unitId: job.unitId, label: job.label, facing: job.facing, state: job.motion,
      referenceBodyHeight, frame, ...(anchors.supportAnchor ? { supportAnchor: anchors.supportAnchor } : {}), identityFamily: job.identityFamily, provenance: job.provenance,
      renderLayer: job.motion === 'carried' ? 'behind-carrier' : 'ground' });
  }
  if (spec.kind === 'unit') units.entries.push({ unitId: job.unitId, label: job.label, facing: job.facing, motion: job.motion,
    fps: spec.fps, loop: spec.loop, referenceBodyHeight, identityFamily: job.identityFamily, provenance: job.provenance, actionSemantic: job.actionSemantic, frames: output });
  sources.push({ file: job.source, jobId: job.id, bytes: bytes.length, sha256: hash(bytes), gitBlobSha1: gitHash(bytes), width: info.width, height: info.height,
    fullyTransparentPixels: transparent, sourceMatchesToolOutput: true, toolOutput: job.toolOutput,
    references: await Promise.all((job.references ?? []).map(async path => ({ path, sha256: hash(await readFile(path)) }))),
    referenceBodyHeight, scaleMethod: spec.scaleMethod, visualReview: spec.visualReview });
}

// Annotate existing hauling grips without altering V241 pixels or historical evidence.
const hauling = JSON.parse(await readFile('app/game/data/clanWarUnitArtV241.json', 'utf8')).entries.filter(entry => entry.unitId === 'W3-U19' && entry.motion === 'work');
const reusedFrames = [];
for (const entry of hauling) {
  const anchors = config.reusedHaulRopeAnchors[entry.facing];
  const annotated = { ...entry, provenance: 'generated-v241', metadataProvenance: 'annotated-v243', actionSemantic: 'cargo-haul', frames: entry.frames.map((frame, index) => ({ ...frame, ropeAnchor: anchors[index] })) };
  for (const frame of annotated.frames) {
    assert(frame.ropeAnchor[0] > 0 && frame.ropeAnchor[0] < frame.width && frame.ropeAnchor[1] > 0 && frame.ropeAnchor[1] < frame.height);
    reusedFrames.push({ file: 'public' + frame.src, sha256: hash(await readFile('public' + frame.src)), ropeAnchor: frame.ropeAnchor, facing: entry.facing });
  }
  units.entries.unshift(annotated);
}
assert.equal(new Set(frames.map(frame => frame.rawPixelSha256)).size, frames.length, 'Duplicate decoded sprites');
const audit = { schema: 'yautja.clan-war-art-audit.v243', ...common, generatedOn: '2026-12-05', generator: 'image_gen.imagegen built-in',
  meaningfulAlphaThreshold: threshold, cropPadding: padding, pivotMethod: 'Per-frame lowest opaque foot/contact; shared original-canvas anchor for physical prop states. Passenger support, shoulder and tow grips are inspected pixel coordinates.',
  scaleMethod: 'Standing-equivalent body heights preserve adult proportions in kneels, carrier poses and separate bent/grounded patient. Paired prop states share scale.',
  retainedOriginals: sources.length, runtimeFrames: frames.length, unitFrames: frames.filter(frame => frame.kind === 'unit').length,
  casualtyFrames: casualties.entries.length, missionProps: props.terrain.length, reusedHaulFrames: reusedFrames,
  pixelMismatches: frames.reduce((n, frame) => n + frame.pixelMismatches, 0), sources, frames,
  failedGenerations: generation.failedGenerations,
  rejectedGenerations: generation.jobs.filter(job => job.status.startsWith('rejected')).map(job => ({ id: job.id, source: job.source, sha256: job.sourceSha256, status: job.status, observedIssue: job.observedIssue })),
  limits: config.limits };
await writeFile('app/game/data/clanWarUnitArtV243.json', JSON.stringify(units, null, 2) + '\n');
await writeFile('app/game/data/clanWarMissionArtV243.json', JSON.stringify(props, null, 2) + '\n');
await writeFile('app/game/data/clanWarCasualtyArtV243.json', JSON.stringify(casualties, null, 2) + '\n');
await writeFile(`${root}/art-extraction-audit.json`, JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, runtimeFrames: frames.length, unitFrames: audit.unitFrames, casualtyFrames: audit.casualtyFrames,
  missionProps: audit.missionProps, pixelMismatches: audit.pixelMismatches, borderMaxAlpha: Math.max(...frames.map(frame => frame.borderMaxAlpha)) }));
