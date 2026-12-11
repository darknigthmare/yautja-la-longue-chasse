import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  INVENTORY_PATH, FIDELITY_PATH, INVENTORY_COLUMNS,
  loadBiomaskRuntime, parseInventoryCSV, planBiomaskReconciliation, inspectBiomaskImage,
} from '../scripts/reconcile-biomask-inventory-20261207.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = await loadBiomaskRuntime(root);
const csv = await fs.readFile(path.join(root, INVENTORY_PATH), 'utf8');
const fidelityNotes = JSON.parse(await fs.readFile(path.join(root, FIDELITY_PATH), 'utf8'));
const result = await planBiomaskReconciliation(root, { runtime, csv, fidelityNotes });
const quote = value => '"' + value.replaceAll('"', '""') + '"';
const render = (data, newline = '\n') => INVENTORY_COLUMNS.map(column => quote(data[column])).join(',') + newline;

test('all 60 CSV references resolve to the actual workshop, with 59 distinct masks and no invented certification', () => {
  const parsed = parseInventoryCSV(result.csv);
  const masks = parsed.records.filter(record => record.data.part_slot === 'biomask');
  assert.equal(parsed.records.length, 407);
  assert.equal(masks.length, 60);
  const actual = new Map(runtime.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.map(record => [record.id, record]));
  for (const { data: row } of masks) {
    const binding = actual.get(row.variant_id);
    assert.equal(binding.integration, 'reuse-module');
    assert.equal(binding.native.field, 'biomaskId');
    assert.equal(row.material_or_native_id, binding.native.value);
    assert.equal(row.integration, binding.integration);
    assert.equal(row.needs_new_art, 'false');
    assert.equal(row.visual_certified_1to1, 'false');
  }
  assert.equal(new Set(masks.map(record => record.data.material_or_native_id)).size, 59);
  assert.equal(result.report.counts.historicalMissingFlagsReconciled, 46);
  assert.equal(result.report.counts.currentMissingImageReferences, 0);
  assert.equal(result.report.counts.remainingNonBiomaskArtReferences, 312);
  assert.equal(result.report.visualCertified1to1, false);
  assert.equal(result.report.humanArtValidated, false);
  assert.equal(result.report.historicalEvidenceRewritten, false);
  const withoutTargetedReview = result.report.entries.filter(entry => entry.fidelityReview === null);
  assert.equal(withoutTargetedReview.length, 57);
  for (const entry of withoutTargetedReview) {
    assert.equal(entry.artRevisionRequired, null, 'Without a targeted review, art revision need is unknown.');
    assert.equal(entry.current.visualCertified1to1, false);
  }
  assert.equal(result.report.counts.notArtisticallyCertifiedReferences, 60);
  assert.ok(result.report.inputs.some(input => input.path === 'scripts/reconcile-biomask-inventory-20261207.mjs' && /^[a-f0-9]{64}$/.test(input.sha256)));
});

test('Serpent/Alien remains two traceable source records sharing one mask, distinct from Snake', () => {
  const alias = result.report.aliases;
  assert.equal(alias.length, 1);
  assert.equal(alias[0].variantId, 'v182-avp2010-biomask-serpent-predator-masque-exclusif-de-precommande-avp-2010');
  assert.equal(alias[0].aliasOf, 'biomask-avp2010-serpent-alien-avp-2010-precommande');
  const records = result.report.entries.filter(entry => entry.current.nativeId === alias[0].nativeId);
  assert.equal(records.length, 2);
  assert.notEqual(records[0].provenance.sourceUrl, records[1].provenance.sourceUrl);
  assert.ok(result.report.entries.some(entry => entry.current.nativeId === 'snake'));
  assert.notEqual(alias[0].nativeId, 'snake');
});

test('reconciliation fixes exactly the stale 46 flags and preserves all other raw CSV records', async () => {
  const parsed = parseInventoryCSV(result.csv);
  const originalById = new Map(runtime.HUNTER_OFFICIAL_VARIANTS_V181.map(entry => [entry.id, entry]));
  const untouched = parsed.records.find(record => record.data.part_slot !== 'biomask');
  const uniqueNote = 'Note conservée, avec "guillemets".\r\nDeuxième ligne.';
  const stale = parsed.header.raw + parsed.records.map(record => {
    if (record === untouched) return render({ ...record.data, notes: uniqueNote }, '\r\n');
    const original = originalById.get(record.data.variant_id);
    if (original.slot !== 'biomask' || original.integration !== 'reference-a-illustrer') return record.raw;
    return render({ ...record.data, integration: 'reference-a-illustrer', existing_illustration: 'not-illustrated',
      needs_new_art: 'true', material_or_native_id: '', notes: original.note }, record.newline);
  }).join('');
  const fixed = await planBiomaskReconciliation(root, { runtime, csv: stale, fidelityNotes });
  assert.equal(fixed.modifiedVariantIds.length, 46);
  const before = parseInventoryCSV(stale), after = parseInventoryCSV(fixed.csv);
  assert.deepEqual(after.records.filter(record => record.data.part_slot !== 'biomask').map(record => record.raw),
    before.records.filter(record => record.data.part_slot !== 'biomask').map(record => record.raw));
  assert.equal(after.records.find(record => record.data.variant_id === untouched.data.variant_id).data.notes, uniqueNote);
  assert.equal(after.records.filter(record => record.data.part_slot !== 'biomask').length, 347);
  const repeated = await planBiomaskReconciliation(root, { runtime, csv: fixed.csv, fidelityNotes });
  assert.deepEqual(repeated.modifiedVariantIds, []);
  assert.equal(repeated.csv, fixed.csv);
  assert.equal(repeated.reportJSON, fixed.reportJSON);
});

test('the three official references confirm identities while artistic revisions remain open independently of equipped rig placement', () => {
  const byId = new Map(result.report.entries.map(entry => [entry.variantId, entry]));
  for (const name of ['abyss', 'cyclone']) {
    const row = byId.get(`v184-masks-biomask-${name}-biomask-phg`);
    assert.equal(row.fidelityStatus, 'revision-required');
    assert.equal(row.artRevisionRequired, true);
    assert.equal(row.fidelityReview.primaryVisualReferenceRequired, false);
    assert.equal(row.fidelityReview.primaryReferenceRetrieved, true);
    assert.equal(row.current.needsNewArt, false);
    assert.ok(row.fidelityReview.primaryReference.sourceUrl);
  }
  const vapor = byId.get('v184-masks-biomask-vapor-biomask-phg');
  assert.equal(vapor.artRevisionRequired, true);
  assert.equal(vapor.fidelityStatus, 'revision-required');
  assert.equal(vapor.fidelityReview.revisionScope, 'inspection-master-b');
  assert.equal(vapor.fidelityReview.inspectionMaster.historicalRejectedForFaithfulRelease, true);
  assert.equal(vapor.fidelityReview.equippedRigs.alphaIdentical, true);
  assert.deepEqual([vapor.current.rig.width, vapor.current.rig.height], [155, 192]);
  const [a, b] = vapor.associations.filter(edition => ['archive-a', 'archive-b'].includes(edition.edition));
  assert.equal(a.rig.alpha.sha256, b.rig.alpha.sha256);
  assert.equal(vapor.current.visualCertified1to1, false);
  assert.equal(vapor.current.note, fidelityNotes.entries.find(entry => entry.variantId === vapor.variantId).notes);
  assert.equal(result.report.counts.artRevisionRequired, 3);
  assert.equal(result.report.counts.inspectedPrimaryReferenceFiles, 3);
  for (const reference of result.report.primaryReferences) {
    assert.match(reference.sha256, /^[a-f0-9]{64}$/);
    assert.ok(reference.width > 0 && reference.height > 0);
    assert.ok(!result.report.assets.some(asset => asset.path === reference.path));
  }
});

test('a second eligible officialIds mapping is rejected instead of silently choosing its first edition', async () => {
  const candidate = runtime.BIOMASK_EDITIONS.find(edition => edition.edition === 'jeu' &&
    edition.officialIds?.includes('biomask-phg10-default-phg'));
  assert.ok(candidate);
  const ambiguous = { ...runtime, BIOMASK_EDITIONS: [...runtime.BIOMASK_EDITIONS,
    { ...candidate, id: 'test-duplicate-default', key: 'mask-edition-test-duplicate-default-jeu' }] };
  await assert.rejects(planBiomaskReconciliation(root, { runtime: ambiguous, csv, fidelityNotes }), /Ambiguous or absent officialIds mapping/);
});

test('an absent officialIds mapping and a false certification fail the reconciliation', async () => {
  const missing = { ...runtime, BIOMASK_EDITIONS: runtime.BIOMASK_EDITIONS.filter(edition =>
    !(edition.edition === 'jeu' && edition.officialIds?.includes('biomask-phg10-default-phg'))) };
  await assert.rejects(planBiomaskReconciliation(root, { runtime: missing, csv, fidelityNotes }), /Ambiguous or absent officialIds mapping/);
  const parsed = parseInventoryCSV(csv), first = parsed.records[0];
  const certified = parsed.header.raw + render({ ...first.data, visual_certified_1to1: 'true' }, first.newline) +
    parsed.records.slice(1).map(record => record.raw).join('');
  await assert.rejects(planBiomaskReconciliation(root, { runtime, csv: certified, fidelityNotes }), /Unsupported certification/);
});

test('removing a real image, an empty alpha image, symlinks and path traversal all fail verification', async () => {
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-biomask-inventory-'));
  try {
    const directory = path.join(temporary, 'public/game/test');
    await fs.mkdir(directory, { recursive: true });
    const file = path.join(directory, 'mask.png');
    await fs.copyFile(path.join(root, result.report.entries[0].current.rig.path), file);
    const inspected = await inspectBiomaskImage(temporary, '/game/test/mask.png');
    assert.equal(inspected.sha256, result.report.entries[0].current.rig.sha256);
    await fs.unlink(file);
    await assert.rejects(inspectBiomaskImage(temporary, '/game/test/mask.png'), { code: 'ENOENT' });
    await sharp({ create: { width: 2, height: 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toFile(file);
    await assert.rejects(inspectBiomaskImage(temporary, '/game/test/mask.png'), /Fully transparent image/);
    await fs.unlink(file);
    await fs.symlink(path.join(root, result.report.entries[0].current.rig.path), file);
    await assert.rejects(inspectBiomaskImage(temporary, '/game/test/mask.png'), /Not a regular image/);
    await assert.rejects(inspectBiomaskImage(temporary, '/game/../outside.png'), /Unsafe image path/);
  } finally { await fs.rm(temporary, { recursive: true, force: true }); }
});

test('report retains all associated editions, reference notes and byte evidence without admitting art', () => {
  assert.equal(result.report.assets.length, 270);
  const aliases = new Set(result.report.aliases.map(alias => alias.variantId));
  const bound = result.report.entries.filter(entry => entry.baseline.needsNewArt && !aliases.has(entry.variantId));
  assert.equal(bound.length, 45);
  for (const entry of bound) {
    assert.ok(entry.associations.length >= 1);
    assert.ok(entry.associations.some(edition => ['jeu', 'archive-b'].includes(edition.edition)));
    for (const edition of entry.associations) {
      assert.match(edition.source, /^https:\/\//);
      for (const view of edition.views) {
        assert.ok(view.notes && view.asset.bytes > 0);
        assert.match(view.asset.sha256, /^[a-f0-9]{64}$/);
        assert.equal(view.asset.url, view.file);
      }
    }
    assert.equal(entry.current.visualCertified1to1, false);
  }
});
