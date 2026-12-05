import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Repository-root command. Raster operations are rectangular PNG crops only.
// Nothing is resized, recoloured, mirrored, repainted or removed from alpha.
const root = 'art-source/clan-war-v244';
const configPath = process.argv[2] ?? `${root}/extraction-config.json`;
const config = JSON.parse(await readFile(configPath, 'utf8'));
const auditPath = config.outputAudit ?? `${root}/art-extraction-audit.json`;
let previousAudit = null;
try { previousAudit = JSON.parse(await readFile(auditPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const threshold = config.meaningfulAlphaThreshold ?? 16;
const padding = config.cropPadding ?? 8;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const gitHash = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const common = {
  sourceCommit: config.sourceCommit,
  humanArtValidated: false,
  canonCertified: false,
  mirrored: false,
  pixelProcessing: 'geometric-crops-only',
};
const manifest = { schema: config.schema, ...common, classification: config.classification,
  ...(config.camera ? { camera: config.camera, directionSpace: 'screen-clockwise', animation: true } : {}), entries: [] };
const records = [], sources = [];

function separator(projection, nominal, range) {
  const runs = [];
  const start = Math.max(1, Math.floor(nominal - range));
  const end = Math.min(projection.length - 1, Math.ceil(nominal + range));
  for (let at = start; at < end;) {
    if (projection[at]) { at++; continue; }
    const first = at;
    while (at < end && !projection[at]) at++;
    if (at - first >= 3) runs.push({ first, last: at, distance: Math.abs((first + at) / 2 - nominal) });
  }
  runs.sort((a, b) => b.last - b.first - (a.last - a.first) || a.distance - b.distance);
  assert(runs.length, 'No transparent separation between the generated figures');
  return Math.floor((runs[0].first + runs[0].last) / 2);
}

for (const spec of config.sources) {
  assert(Number.isFinite(spec.referenceBodyHeight) && spec.referenceBodyHeight > 0, `${spec.id}: inspect standing-equivalent scale before extraction`);
  assert(spec.sourcePivots?.length === 4, `${spec.id}: four inspected foot pivots are required`);
  const bytes = await readFile(spec.source);
  if (spec.sourceSha256) assert.equal(hash(bytes), spec.sourceSha256, `${spec.id}: source changed`);
  let sourceMatchesToolOutput = null;
  if (spec.toolOutput) {
    try { sourceMatchesToolOutput = bytes.equals(await readFile(spec.toolOutput)); assert(sourceMatchesToolOutput, `${spec.id}: source differs from tool output`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  const metadata = await sharp(bytes).metadata();
  assert.equal(metadata.format, 'png'); assert(metadata.hasAlpha, `${spec.id}: source has no alpha`);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
  let fullyTransparentSourcePixels = 0;
  for (let at = 3; at < data.length; at += 4) if (!data[at]) fullyTransparentSourcePixels++;
  assert(fullyTransparentSourcePixels > info.width * info.height * .2, `${spec.id}: insufficient empty transparent area`);
  const rowProjection = new Uint32Array(info.height);
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (alpha(x, y) > threshold) rowProjection[y]++;
  const rows = [0, spec.rowSeparator ?? separator(rowProjection, info.height / 2, info.height * .16), info.height];
  const frames = [];
  for (let row = 0; row < 2; row++) {
    const colProjection = new Uint32Array(info.width);
    for (let y = rows[row]; y < rows[row + 1]; y++) for (let x = 0; x < info.width; x++) if (alpha(x, y) > threshold) colProjection[x]++;
    const columns = [0, spec.columnSeparators?.[row] ?? separator(colProjection, info.width / 2, info.width * .16), info.width];
    for (let col = 0; col < 2; col++) {
      const index = row * 2 + col;
      const override = spec.frameOverrides?.[String(index)];
      let frameBytes = bytes, frameData = data, frameInfo = info, frameAlpha = alpha, frameSource = spec.source;
      let frameReferenceBodyHeight = spec.referenceBodyHeight;
      let cell = [columns[col], rows[row], columns[col + 1], rows[row + 1]];
      if (override) {
        assert(Number.isFinite(override.referenceBodyHeight) && override.referenceBodyHeight > 0, `${spec.id}/${index}: inspect the separate source's body scale`);
        assert(override.sourcePivot?.length === 2, `${spec.id}/${index}: inspect the separate source's foot pivot`);
        frameSource = override.source;
        frameBytes = await readFile(frameSource);
        assert.equal(hash(frameBytes), override.sourceSha256, `${spec.id}/${index}: standalone source changed`);
        const overrideMetadata = await sharp(frameBytes).metadata();
        assert.equal(overrideMetadata.format, 'png'); assert(overrideMetadata.hasAlpha, `${spec.id}/${index}: standalone source has no alpha`);
        const decoded = await sharp(frameBytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        frameData = decoded.data; frameInfo = decoded.info;
        assert.equal(frameInfo.channels, 4);
        frameAlpha = (x, y) => frameData[(y * frameInfo.width + x) * 4 + 3];
        frameReferenceBodyHeight = override.referenceBodyHeight;
        let fullyTransparentSourcePixels = 0;
        for (let at = 3; at < frameData.length; at += 4) if (!frameData[at]) fullyTransparentSourcePixels++;
        assert(fullyTransparentSourcePixels > frameInfo.width * frameInfo.height * .2, `${spec.id}/${index}: insufficient standalone transparency`);
        let sourceMatchesToolOutput = null;
        if (override.toolOutput) {
          try { sourceMatchesToolOutput = frameBytes.equals(await readFile(override.toolOutput)); assert(sourceMatchesToolOutput, `${spec.id}/${index}: standalone source differs from tool output`); }
          catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        const region = override.sourceRegion ?? [0, 0, frameInfo.width, frameInfo.height];
        assert(region.length === 4 && region.every(Number.isInteger) && region[0] >= 0 && region[1] >= 0 && region[2] > 0 && region[3] > 0);
        assert(region[0] + region[2] <= frameInfo.width && region[1] + region[3] <= frameInfo.height);
        cell = [region[0], region[1], region[0] + region[2], region[1] + region[3]];
        sources.push({ id: `${spec.id}-frame${String(index).padStart(2, '0')}`, sequenceId: spec.id, frameIndex: index,
          source: frameSource, bytes: frameBytes.length, sha256: hash(frameBytes), gitBlobSha1: gitHash(frameBytes),
          width: frameInfo.width, height: frameInfo.height, fullyTransparentSourcePixels,
          toolOutput: override.toolOutput ?? null, sourceMatchesToolOutput, generationReceipt: override.generationReceipt ?? null,
          referenceBodyHeight: frameReferenceBodyHeight, scaleMethod: override.scaleMethod, visualReview: override.visualReview ?? null,
          supersedesSourceSha256: override.supersedesSourceSha256 ?? null, revisionReason: override.revisionReason ?? null });
      }
      let left = cell[2], top = cell[3], right = cell[0], bottom = cell[1], meaningfulPixels = 0;
      for (let y = cell[1]; y < cell[3]; y++) for (let x = cell[0]; x < cell[2]; x++) if (frameAlpha(x, y) > threshold) {
        left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1); meaningfulPixels++;
      }
      assert(meaningfulPixels > 100, `${spec.id}/${index}: empty figure`);
      assert(left > cell[0] && top > cell[1] && right < cell[2] && bottom < cell[3], `${spec.id}/${index}: visible figure touches a cell boundary`);
      const meaningfulSourceBounds = [left, top, right, bottom];
      const sourcePivot = override?.sourcePivot ?? spec.sourcePivots[index];
      assert(sourcePivot.every(Number.isFinite));
      assert(sourcePivot[0] > cell[0] && sourcePivot[0] < cell[2] && sourcePivot[1] > cell[1] && sourcePivot[1] < cell[3]);
      left = Math.max(cell[0], Math.min(left - padding, Math.floor(sourcePivot[0]) - padding));
      top = Math.max(cell[1], Math.min(top - padding, Math.floor(sourcePivot[1]) - padding));
      right = Math.min(cell[2], Math.max(right + padding, Math.ceil(sourcePivot[0]) + padding + 1));
      bottom = Math.min(cell[3], Math.max(bottom + padding, Math.ceil(sourcePivot[1]) + padding + 1));
      const width = right - left, height = bottom - top;
      const pivot = [sourcePivot[0] - left, sourcePivot[1] - top];
      const file = `${spec.outputDirectory}/${spec.motion}-${String(index).padStart(2, '0')}.png`;
      const encoded = await sharp(frameBytes).extract({ left, top, width, height }).png().toBuffer();
      await mkdir(path.dirname(file), { recursive: true });
      try {
        const existing = await readFile(file);
        if (!existing.equals(encoded)) {
          const previousFrame = previousAudit?.frames.find(frame => frame.file === file && frame.id === spec.id);
          const previousSource = previousAudit?.sources.find(source => source.source === previousFrame?.source);
          const supersedesSourceSha256 = override?.supersedesSourceSha256 ?? spec.supersedesSourceSha256;
          assert(supersedesSourceSha256, `${file}: refusing to overwrite without an explicitly superseded source`);
          assert.equal(previousSource?.sha256, supersedesSourceSha256, `${spec.id}: previous source SHA does not match approval`);
          assert.notEqual(hash(frameBytes), previousSource.sha256, `${spec.id}: replacement must be a new generated source`);
          assert.equal(hash(existing), previousFrame?.sha256, `${file}: existing crop differs from the previous extraction audit`);
          const historyPath = `${root}/review/history/${spec.id}-frame${String(index).padStart(2, '0')}-${previousSource.sha256.slice(0, 12)}.json`;
          const history = { schema: 'yautja.clan-war-superseded-extraction.v244', supersededOn: '2026-12-05',
            reason: override?.revisionReason ?? spec.revisionReason ?? 'Replacement generated after visual review', replacementSource: frameSource,
            replacementSourceSha256: hash(frameBytes), previousSource, previousFrames: [previousFrame] };
          await mkdir(path.dirname(historyPath), { recursive: true });
          try { await writeFile(historyPath, JSON.stringify(history, null, 2) + '\n', { flag: 'wx' }); }
          catch (error) { if (error.code !== 'EEXIST') throw error; }
          await writeFile(file, encoded);
        }
      }
      catch (error) { if (error.code !== 'ENOENT') throw error; await writeFile(file, encoded, { flag: 'wx' }); }
      const decoded = await sharp(encoded).ensureAlpha().raw().toBuffer();
      let pixelMismatches = 0, borderMaxAlpha = 0, fullyTransparentPixels = 0;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const outputAt = (y * width + x) * 4, sourceAt = ((y + top) * frameInfo.width + x + left) * 4;
        for (let c = 0; c < 4; c++) if (decoded[outputAt + c] !== frameData[sourceAt + c]) pixelMismatches++;
        const opacity = decoded[outputAt + 3];
        if (!opacity) fullyTransparentPixels++;
        if (!x || !y || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, opacity);
      }
      assert.equal(pixelMismatches, 0); assert(fullyTransparentPixels > 0); assert(borderMaxAlpha <= threshold, `${file}: visible pixels at crop edge`);
      const frame = { src: '/' + file.replace(/^public\//, ''), width, height, rect: [0, 0, width, height], pivot,
        ...(override ? { referenceBodyHeight: frameReferenceBodyHeight } : {}) };
      frames.push(frame);
      records.push({ file, source: frameSource, id: spec.id, unitId: spec.unitId, facing: spec.facing, direction: spec.direction,
        motion: spec.motion, actionSemantic: spec.actionSemantic, frameIndex: index, sourceRect: [left, top, width, height], sourceCell: cell,
        sourcePivot, meaningfulSourceBounds, pivot, width, height, referenceBodyHeight: frameReferenceBodyHeight, meaningfulPixels,
        standaloneSourceOverride: !!override,
        bytes: encoded.length, sha256: hash(encoded), gitBlobSha1: gitHash(encoded), rawPixelSha256: hash(decoded), fullyTransparentPixels,
        borderMaxAlpha, pixelMismatches });
    }
  }
  manifest.entries.push({ unitId: spec.unitId, label: spec.label, ...(spec.direction ? { direction: spec.direction } : { facing: spec.facing }),
    motion: spec.motion, fps: spec.fps ?? 8, loop: spec.motion === 'walk' || spec.motion === 'idle', referenceBodyHeight: spec.referenceBodyHeight,
    identityFamily: spec.identityFamily, provenance: 'generated-v244', ...(spec.strideWorld ? { strideWorld: spec.strideWorld } : {}),
    ...(spec.actionSemantic ? { actionSemantic: spec.actionSemantic } : {}), frames });
  sources.push({ id: spec.id, source: spec.source, bytes: bytes.length, sha256: hash(bytes), gitBlobSha1: gitHash(bytes),
    width: info.width, height: info.height, fullyTransparentSourcePixels, toolOutput: spec.toolOutput ?? null, sourceMatchesToolOutput,
    generationReceipt: spec.generationReceipt ?? null, referenceBodyHeight: spec.referenceBodyHeight, scaleMethod: spec.scaleMethod,
    visualReview: spec.visualReview ?? null, supersedesSourceSha256: spec.supersedesSourceSha256 ?? null,
    revisionReason: spec.revisionReason ?? null });
}
assert.equal(new Set(records.map(frame => frame.rawPixelSha256)).size, records.length, 'Duplicate decoded sprites');
const audit = { schema: 'yautja.clan-war-art-extraction-audit.v244', ...common, configuration: configPath,
  generatedOn: '2026-12-05', generator: 'image_gen.imagegen built-in', meaningfulAlphaThreshold: threshold, cropPadding: padding,
  retainedOriginals: sources.length, runtimeFrames: records.length, pixelMismatches: records.reduce((n, item) => n + item.pixelMismatches, 0),
  borderMaxAlpha: Math.max(0, ...records.map(item => item.borderMaxAlpha)), sources, frames: records,
  limits: ['Exact RGBA extraction does not establish canonical or human-approved artistic fidelity.', 'Four-frame generated cycles retain their source details and require visual review for continuity.'] };
await mkdir(path.dirname(config.outputManifest), { recursive: true });
await writeFile(config.outputManifest, JSON.stringify(manifest, null, 2) + '\n');
await writeFile(auditPath, JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ retainedOriginals: sources.length, frames: records.length, pixelMismatches: audit.pixelMismatches, borderMaxAlpha: audit.borderMaxAlpha, manifest: config.outputManifest }));
