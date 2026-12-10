#!/usr/bin/env node
/** Reconcile the V181–V186 biomask CSV with the actual workshop, without art admission. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

export const INVENTORY_PATH = 'docs/customisation-yautja-v181-source-inventory.csv';
export const REPORT_PATH = 'production/biomasks-editions/inventory-reconciliation-20261207.json';
export const FIDELITY_PATH = 'production/biomasks-editions/inventory-fidelity-notes-20261207.json';
export const INVENTORY_COLUMNS = Object.freeze([
  'variant_id', 'part_slot', 'label', 'medium', 'origin', 'source_url', 'source_level',
  'integration', 'existing_illustration', 'visual_certified_1to1', 'needs_new_art',
  'material_or_native_id', 'notes', 'continuity_v183', 'morphology_ref_v185',
]);
const sourceFiles = Object.freeze([
  'scripts/reconcile-biomask-inventory-20261207.mjs',
  'app/game/hunterOfficialVariantsV181.ts',
  ...[182, 183, 184, 185, 186].map(version => `app/game/hunterOfficialAdditionsV${version}.ts`),
  'app/game/biomaskEditions.ts', 'app/game/biomaskCatalogueV62.ts', 'app/game/hunterVisuals.ts',
  'app/game/data/biomaskEditions.json', 'app/game/data/biomaskEditionsArchives.json',
  FIDELITY_PATH,
]);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const stringify = value => JSON.stringify(value, null, 2) + '\n';
const quote = value => '"' + value.replaceAll('"', '""') + '"';
const publicURL = file => {
  assert.equal(typeof file, 'string');
  assert.match(file, /^public\/game\//);
  return file.slice('public'.length);
};

/** Preserve every original record verbatim, including quoted multiline notes and CRLF. */
export function parseInventoryCSV(text) {
  assert.equal(typeof text, 'string');
  assert.ok(!text.includes('\0'), 'CSV must not contain NUL bytes.');
  const parsed = [];
  let start = 0, cell = '', values = [], quoted = false, closedQuote = false;
  const endCell = () => { values.push(cell); cell = ''; closedQuote = false; };
  const endRow = (end, newline) => {
    endCell();
    parsed.push({ values, raw: text.slice(start, end), newline });
    values = []; start = end;
  };
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character !== '"') cell += character;
      else if (text[index + 1] === '"') { cell += '"'; index += 1; }
      else { quoted = false; closedQuote = true; }
      continue;
    }
    if (character === '"') {
      assert.ok(cell === '' && !closedQuote, 'Unexpected quote in CSV cell.');
      quoted = true;
    } else if (character === ',') endCell();
    else if (character === '\n' || character === '\r') {
      const newline = character === '\r' && text[index + 1] === '\n' ? '\r\n' : character;
      if (newline.length === 2) index += 1;
      endRow(index + 1, newline);
    } else {
      assert.ok(!closedQuote, 'Unexpected characters after a quoted CSV cell.');
      cell += character;
    }
  }
  assert.equal(quoted, false, 'Unterminated quoted CSV cell.');
  if (start < text.length) endRow(text.length, '');
  assert.ok(parsed.length > 1, 'Inventory must contain a header and records.');
  const header = parsed.shift();
  assert.deepEqual(header.values, INVENTORY_COLUMNS, 'Preserve the existing 15-column contract.');
  const records = parsed.map(record => {
    assert.equal(record.values.length, INVENTORY_COLUMNS.length, 'Every inventory row needs 15 columns.');
    return { ...record, data: Object.fromEntries(INVENTORY_COLUMNS.map((column, index) => [column, record.values[index]])) };
  });
  const ids = records.map(record => record.data.variant_id);
  assert.ok(ids.every(Boolean));
  assert.equal(new Set(ids).size, ids.length, 'Duplicate inventory variant_id.');
  return { header, records };
}

/** Bundle production modules as the existing V181 behavioural tests do. */
export async function loadBiomaskRuntime(repositoryRoot) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { HUNTER_OFFICIAL_VARIANTS_V181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 }
          from './app/game/hunterOfficialVariantsV181.ts';
        export { BIOMASK_EDITIONS } from './app/game/biomaskEditions.ts';
        export { REFERENCE_BIOMASKS_V62 } from './app/game/biomaskCatalogueV62.ts';
        export { hunterMaskRigPath, hunterMaskThumbnailPath, hunterMaskRigPlacement }
          from './app/game/hunterVisuals.ts';
      `,
      resolveDir: repositoryRoot, loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
    loader: { '.json': 'json' }, logLevel: 'silent',
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
}

function validPlacement(placement, identity) {
  assert.ok(isRecord(placement), `Missing placement: ${identity}`);
  for (const dimension of ['x', 'y', 'width', 'height']) assert.ok(Number.isFinite(placement[dimension]), `${identity}: ${dimension}`);
  assert.ok(placement.width > 0 && placement.height > 0, `Invalid placement size: ${identity}`);
  return { x: placement.x, y: placement.y, width: placement.width, height: placement.height };
}

/** Verify actual, decodable files; a manifest path or a transparent empty image is insufficient. */
export async function inspectBiomaskImage(repositoryRoot, url) {
  assert.equal(typeof url, 'string');
  assert.match(url, /^\/game\/[A-Za-z0-9._/-]+\.(?:png|webp|jpg|jpeg)$/);
  assert.ok(url.slice(1).split('/').every(part => part && part !== '.' && part !== '..'), `Unsafe image path: ${url}`);
  return inspectLocalImage(repositoryRoot, 'public' + url, url);
}

/** Official reference photographs stay separate from the runtime image count. */
async function inspectBiomaskReference(repositoryRoot, relative) {
  assert.equal(typeof relative, 'string');
  assert.match(relative, /^production\/biomasks-editions\/references\/phg-official-20261207\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:jpg|jpeg|png|webp)$/);
  return inspectLocalImage(repositoryRoot, relative);
}

async function inspectLocalImage(repositoryRoot, relative, url = null) {
  const root = await fs.realpath(repositoryRoot), absolute = path.join(root, relative);
  const info = await fs.lstat(absolute);
  assert.ok(info.isFile() && !info.isSymbolicLink(), `Not a regular image: ${relative}`);
  assert.equal(await fs.realpath(absolute), absolute, `Image path traverses a symlink: ${relative}`);
  const bytes = await fs.readFile(absolute);
  assert.ok(bytes.length > 0 && bytes.length <= 64 * 1024 * 1024, `Image byte budget: ${relative}`);
  const image = sharp(bytes, { limitInputPixels: 16_777_216 });
  const metadata = await image.metadata();
  assert.ok(['png', 'webp', 'jpeg'].includes(metadata.format), `Undecodable image format: ${relative}`);
  assert.ok(metadata.width > 0 && metadata.height > 0, `Empty image dimensions: ${relative}`);
  let alpha = null;
  if (metadata.hasAlpha) {
    const channel = await image.extractChannel('alpha').raw().toBuffer();
    let min = 255, max = 0, transparentPixels = 0, visiblePixels = 0;
    for (const value of channel) {
      min = Math.min(min, value); max = Math.max(max, value);
      if (value === 0) transparentPixels += 1;
      else visiblePixels += 1;
    }
    assert.ok(visiblePixels > 0, `Fully transparent image: ${relative}`);
    alpha = { sha256: sha256(channel), min, max, transparentPixels, visiblePixels };
  } else {
    await image.stats(); // Decode opaque inspection views too, without requiring runtime transparency.
  }
  return {
    path: relative, ...(url ? { url } : {}), bytes: bytes.length, sha256: sha256(bytes),
    format: metadata.format, width: metadata.width, height: metadata.height,
    hasAlpha: Boolean(metadata.hasAlpha), alpha,
  };
}

function parseFidelityNotes(config, biomaskIds) {
  assert.ok(isRecord(config) && config.schemaVersion === 1 && Array.isArray(config.entries), 'Invalid fidelity notes.');
  const byId = new Map();
  for (const entry of config.entries) {
    assert.ok(isRecord(entry) && biomaskIds.has(entry.variantId), 'Unknown fidelity-note variant.');
    assert.ok(!byId.has(entry.variantId), `Duplicate fidelity-note variant: ${entry.variantId}`);
    assert.ok(['not-certified', 'source-confirmation-required', 'revision-required'].includes(entry.fidelityStatus));
    assert.equal(typeof entry.artRevisionRequired, 'boolean');
    assert.equal(entry.visualCertified1to1, false, 'Reconciliation cannot certify art.');
    assert.ok(typeof entry.notes === 'string' && entry.notes.length > 0);
    if (entry.primaryReferenceRetrieved) {
      assert.ok(isRecord(entry.primaryReference), 'A retrieved primary reference needs its byte evidence.');
      assert.equal(entry.primaryVisualReferenceRequired, false);
    }
    byId.set(entry.variantId, entry);
  }
  return byId;
}

/** Build the complete result before either output is written. Options allow corruption tests. */
export async function planBiomaskReconciliation(repositoryRoot, options = {}) {
  const root = await fs.realpath(repositoryRoot);
  const inputCSV = options.csv ?? await fs.readFile(path.join(root, INVENTORY_PATH), 'utf8');
  const parsed = parseInventoryCSV(inputCSV);
  const runtime = options.runtime ?? await loadBiomaskRuntime(root);
  const source = runtime.HUNTER_OFFICIAL_VARIANTS_V181;
  const workshop = runtime.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181;
  const editions = runtime.BIOMASK_EDITIONS;
  for (const records of [source, workshop]) assert.equal(new Set(records.map(item => item.id)).size, records.length, 'Duplicate runtime id.');
  assert.equal(new Set(editions.map(item => item.key)).size, editions.length, 'Duplicate edition key.');
  const originals = new Map(source.map(item => [item.id, item]));
  const resolved = new Map(workshop.map(item => [item.id, item]));
  assert.deepEqual([...originals.keys()].sort(), parsed.records.map(record => record.data.variant_id).sort(), 'CSV/runtime identities diverged.');
  const masks = source.filter(record => record.slot === 'biomask');
  assert.equal(masks.length, 60, 'This reconciliation is scoped to the 60 V181–V186 biomask references.');
  assert.equal(masks.filter(record => record.integration === 'reference-a-illustrer').length, 46, 'The historical 46-entry baseline changed.');
  const fidelityNotes = options.fidelityNotes ?? JSON.parse(await fs.readFile(path.join(root, FIDELITY_PATH), 'utf8'));
  const fidelityById = parseFidelityNotes(fidelityNotes, new Set(masks.map(record => record.id)));
  const imageCache = new Map();
  const image = async url => {
    if (!imageCache.has(url)) imageCache.set(url, await inspectBiomaskImage(root, url));
    return imageCache.get(url);
  };
  const reportRows = [], modifiedVariantIds = [], renderedRows = [];
  for (const csvRecord of parsed.records) {
    const row = csvRecord.data, original = originals.get(row.variant_id);
    assert.equal(row.part_slot, original.slot, `Incorrect slot: ${row.variant_id}`);
    if (row.part_slot !== 'biomask') { renderedRows.push(csvRecord.raw); continue; }
    for (const [column, field] of [['label', 'label'], ['medium', 'media'], ['origin', 'sourceTitle'], ['source_url', 'sourceUrl'], ['source_level', 'sourceLevel']]) {
      assert.equal(row[column], original[field], `Source provenance diverged: ${row.variant_id}/${column}`);
    }
    const current = resolved.get(row.variant_id);
    assert.equal(current?.integration, 'reuse-module', `Unresolved mask: ${row.variant_id}`);
    assert.equal(current.native?.field, 'biomaskId', `Missing native mask binding: ${row.variant_id}`);
    const nativeId = current.native.value;
    const declaredMappings = editions.filter(edition =>
      ['jeu', 'archive-b'].includes(edition.edition) && edition.officialIds?.includes(row.variant_id));
    let associated = [];
    if (original.native) {
      assert.equal(original.native.field, 'biomaskId');
      assert.equal(nativeId, original.native.value, `Existing V62 mask was substituted: ${row.variant_id}`);
      assert.equal(runtime.REFERENCE_BIOMASKS_V62.filter(mask => mask.id === nativeId).length, 1);
      assert.equal(declaredMappings.length, 0, `Ambiguous V62 replacement: ${row.variant_id}`);
    } else {
      assert.equal(declaredMappings.length, 1, `Ambiguous or absent officialIds mapping: ${row.variant_id}`);
      const selected = declaredMappings[0];
      assert.equal(selected.key, nativeId, `Workshop uses a different edition: ${row.variant_id}`);
      assert.ok(selected.face && selected.placement, `Unwearable edition: ${nativeId}`);
      associated = editions.filter(edition => edition.id === selected.id);
      const config = fidelityById.get(row.variant_id);
      if (config?.modelId) assert.equal(selected.id, config.modelId, `Fidelity review belongs to another model: ${row.variant_id}`);
    }
    const rigPath = runtime.hunterMaskRigPath(nativeId);
    const thumbnailPath = runtime.hunterMaskThumbnailPath(nativeId);
    const rig = await image(rigPath), thumbnail = await image(thumbnailPath);
    assert.ok(rig.hasAlpha && rig.alpha.min === 0 && rig.alpha.max > 0, `Equipped rig needs real visible alpha: ${nativeId}`);
    const placement = validPlacement(runtime.hunterMaskRigPlacement(nativeId), nativeId);
    if (!original.native) {
      assert.equal(rigPath, declaredMappings[0].face);
      assert.deepEqual(placement, validPlacement(declaredMappings[0].placement, nativeId));
    }
    const associations = [];
    for (const edition of associated) {
      assert.ok(edition.source && Array.isArray(edition.views) && edition.views.length > 0, `Missing edition provenance: ${edition.key}`);
      const views = [];
      for (const view of edition.views) views.push({ ...view, asset: await image(view.file) });
      associations.push({
        id: edition.id, key: edition.key, edition: edition.edition, editionLabel: edition.editionLabel,
        label: edition.label, work: edition.work, source: edition.source,
        references: edition.references ?? [], referenceCaption: edition.referenceCaption ?? null,
        officialIds: edition.officialIds ?? [], placement: edition.placement,
        rig: edition.rig ? await image(edition.rig) : null, views,
      });
    }
    const review = fidelityById.get(row.variant_id) ?? null;
    const resolvedNote = review?.notes ?? current.note;
    assert.equal(row.visual_certified_1to1, 'false', `Unsupported certification in CSV: ${row.variant_id}`);
    const updated = { ...row,
      integration: current.integration, existing_illustration: 'local-existing',
      needs_new_art: 'false', material_or_native_id: nativeId, notes: resolvedNote,
    };
    const changed = INVENTORY_COLUMNS.some(column => updated[column] !== row[column]);
    if (changed) modifiedVariantIds.push(row.variant_id);
    renderedRows.push(changed
      ? INVENTORY_COLUMNS.map(column => quote(updated[column])).join(',') + csvRecord.newline
      : csvRecord.raw);
    reportRows.push({
      variantId: row.variant_id, label: row.label,
      provenance: { medium: row.medium, origin: row.origin, sourceUrl: row.source_url, sourceLevel: row.source_level,
        continuityV183: row.continuity_v183, morphologyRefV185: row.morphology_ref_v185 },
      baseline: { integration: original.integration, needsNewArt: original.integration === 'reference-a-illustrer',
        nativeId: original.native?.value ?? null, note: original.note },
      current: { integration: current.integration, nativeId, existingIllustration: 'local-existing',
        needsNewArt: false, visualCertified1to1: false, note: resolvedNote, runtimeNote: current.note,
        placement, rig, thumbnail },
      fidelityStatus: review?.fidelityStatus ?? 'not-certified',
      artRevisionRequired: review?.artRevisionRequired ?? null,
      fidelityReview: review, associations,
    });
  }
  const firstByNative = new Map(), aliases = [];
  for (const row of reportRows) {
    const first = firstByNative.get(row.current.nativeId);
    row.aliasOf = first ?? null;
    if (first) aliases.push({ variantId: row.variantId, aliasOf: first, nativeId: row.current.nativeId });
    else firstByNative.set(row.current.nativeId, row.variantId);
  }
  assert.equal(reportRows.length, 60);
  assert.equal(firstByNative.size, 59, 'Do not count the Serpent/Alien alias as another mask.');
  assert.deepEqual(aliases.map(alias => alias.variantId), ['v182-avp2010-biomask-serpent-predator-masque-exclusif-de-precommande-avp-2010']);
  const primaryReferences = [];
  for (const review of fidelityById.values()) {
    if (review.primaryReference) {
      const expected = review.primaryReference;
      const verified = await inspectBiomaskReference(root, expected.path);
      assert.equal(verified.sha256, expected.sha256, `Primary reference has changed: ${review.variantId}`);
      assert.deepEqual([verified.width, verified.height], [expected.width, expected.height], `Primary reference dimensions: ${review.variantId}`);
      assert.match(expected.sourceUrl, /^https:\/\//);
      assert.match(expected.publisherPageUrl, /^https:\/\//);
      primaryReferences.push({ variantId: review.variantId, ...verified,
        sourceUrl: expected.sourceUrl, publisherPageUrl: expected.publisherPageUrl });
    }
    if (review.inspectionMaster) {
      const master = await image(publicURL(review.inspectionMaster.path));
      assert.equal(master.sha256, review.inspectionMaster.sha256, `Fidelity note master has changed: ${review.variantId}`);
    }
    if (review.equippedRigs) {
      const expected = review.equippedRigs;
      const a = await image(publicURL(expected.aPath)), b = await image(publicURL(expected.bPath));
      assert.equal(a.sha256, expected.aSha256); assert.equal(b.sha256, expected.bSha256);
      for (const rig of [a, b]) assert.deepEqual([rig.width, rig.height], [expected.width, expected.height]);
      if (expected.alphaIdentical) assert.equal(a.alpha?.sha256, b.alpha?.sha256, 'Recalibrated rig alpha mismatch.');
    }
  }
  const csv = parsed.header.raw + renderedRows.join('');
  const outputParsed = parseInventoryCSV(csv);
  assert.deepEqual(outputParsed.records.filter(record => record.data.part_slot !== 'biomask').map(record => record.raw),
    parsed.records.filter(record => record.data.part_slot !== 'biomask').map(record => record.raw), 'Non-biomask rows must remain byte-identical.');
  const inputs = [];
  for (const file of sourceFiles) {
    const bytes = await fs.readFile(path.join(root, file));
    inputs.push({ path: file, bytes: bytes.length, sha256: sha256(bytes) });
  }
  const assets = [...imageCache.values()].sort((a, b) => a.path.localeCompare(b.path, 'en'));
  const report = {
    schema: 'yautja.biomask-inventory-reconciliation.v1', asOf: '2026-12-07',
    sourceBaselineCommit: fidelityNotes.sourceCommit,
    scope: 'Current V181–V186 CSV and workshop bindings. Historical November 13 canonical requirements remain separate and unchanged.',
    inventory: { path: INVENTORY_PATH, sha256: sha256(csv), columns: INVENTORY_COLUMNS, entries: parsed.records.length },
    counts: {
      sourceEntries: parsed.records.length, biomaskReferences: reportRows.length, distinctNativeMasks: firstByNative.size,
      historicalMissingFlagsReconciled: reportRows.filter(row => row.baseline.needsNewArt).length,
      currentMissingImageReferences: 0, currentMissingBindings: 0, aliasReferences: aliases.length,
      unchangedNonBiomaskRows: parsed.records.length - reportRows.length,
      remainingNonBiomaskArtReferences: outputParsed.records.filter(record => record.data.part_slot !== 'biomask' && record.data.needs_new_art === 'true').length,
      uniqueInspectedImages: assets.length, visualCertified1to1: 0,
      notArtisticallyCertifiedReferences: reportRows.filter(row => !row.current.visualCertified1to1).length,
      sourceConfirmationRequired: reportRows.filter(row => row.fidelityStatus === 'source-confirmation-required').length,
      primaryVisualReferencesRequired: reportRows.filter(row => row.fidelityReview?.primaryVisualReferenceRequired).length,
      inspectedPrimaryReferenceFiles: primaryReferences.length,
      artRevisionRequired: reportRows.filter(row => row.artRevisionRequired).length,
    },
    visualCertified1to1: false, humanArtValidated: false, pixelsModified: false, historicalEvidenceRewritten: false,
    missingFlagMeaning: 'needs_new_art=false means an existing illustration is bound and verified; it does not close fidelity, source confirmation or art revision.',
    inputs, aliases, entries: reportRows, assets, primaryReferences,
  };
  return { csv, report, reportJSON: stringify(report), modifiedVariantIds };
}

async function runCLI() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 1 && ['--check', '--write'].includes(args[0]), 'Usage: node scripts/reconcile-biomask-inventory-20261207.mjs --check|--write');
  const root = fileURLToPath(new URL('../', import.meta.url));
  const result = await planBiomaskReconciliation(root);
  for (const [file, expected] of [[INVENTORY_PATH, result.csv], [REPORT_PATH, result.reportJSON]]) {
    const current = await fs.readFile(path.join(root, file), 'utf8').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (args[0] === '--check') assert.ok(current === expected, `Stale or missing ${file}; run --write after reviewing the sources.`);
    else if (current !== expected) await fs.writeFile(path.join(root, file), expected);
  }
  process.stdout.write(stringify({ mode: args[0].slice(2), status: 'pass', changedCSVRows: result.modifiedVariantIds.length,
    counts: result.report.counts, inventory: INVENTORY_PATH, report: REPORT_PATH }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCLI().catch(error => { process.stderr.write(error.message + '\n'); process.exitCode = 1; });
}
