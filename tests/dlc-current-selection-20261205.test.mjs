import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { recordsBefore20261205, packsBefore20261205, codexBefore20261205 } from './helpers/source-selection-before-20261205.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const baseline = read('production/dlc-recovery-20261205/baseline.json');
const customisation = read('app/game/data/archiveRecoveredCustomisationPr257Lot12.json');
const rts = read('app/game/data/rtsV239V241SourceRecovery20261205.json');
const qa = homeworldSceneSsrV78();
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = qa.load('app/game/systems/recentSpriteCodexV85.ts');

test('all 2976 historical records, 70 packs and complete codex constraints remain exact behind the documented selection decisions', () => {
  assert.equal(baseline.commit, 'aa40d5039fa6d96a8cece63963ddfe8d84945886');
  const records = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85);
  const packs = packsBefore20261205(library.RECENT_SPRITE_LIBRARY_V85.packs);
  const previousCodex = codexBefore20261205(codex.RECENT_SPRITE_CODEX_V85);
  assert.equal(records.length, 2976);
  assert.equal(packs.length, 70);
  assert.equal(previousCodex.length, 2976);
  assert.equal(digest(records), baseline.fullOrderedRecordsSha256);
  assert.equal(digest(packs), baseline.fullOrderedPacksSha256);
  assert.equal(digest(previousCodex), baseline.fullOrderedCodexSha256);
});

test('exactly fourteen prior body views are archived by the current producer, retaining identity, original selection evidence and historical access', () => {
  const decisions = customisation.existingRecordsToArchive;
  const archived = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.archiveSelectionReason);
  assert.equal(decisions.length, 14);
  assert.deepEqual(archived.map(asset => asset.id).sort(), decisions.map(record => record.id).sort());
  for (const decision of decisions) {
    const asset = library.recentSpriteByIdV85(decision.id);
    const original = read(decision.sourceCatalogue).assets.find(row => row.id === decision.id);
    assert.equal(original.preferredVersion, true, 'historical source record remains frozen');
    assert.equal(asset.preferredVersion, false);
    assert.equal(asset.sha256, decision.sha256);
    assert.equal(asset.src, decision.src);
    assert.equal(asset.archiveSelectionReason, decision.reason);
    assert.equal(asset.archiveSelectionCommit, customisation.sourceDelivery.commit);
    assert(!library.RECENT_SPRITE_PREFERRED_V85.some(row => row.id === asset.id));
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).filter(row => row.id === asset.id).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
  }
  assert.equal(library.recentSpritePreferredCountV85('customisation-lot08-pr257-sources'), 4);
  assert.equal(library.recentSpritePreferredCountV85('customisation-lot09-pr257-sources'), 3);
  assert.equal(library.recentSpritePreferredCountV85('customisation-lot10-pr257-sources'), 2);
});

test('all 109 current deliveries are reachable once with their original PNG identities and complete provenance', () => {
  const expected = [...customisation.assets, ...rts.assets];
  assert.equal(expected.length, 109);
  const packs = new Set([...customisation.packs, ...rts.packs].map(pack => pack.id));
  assert.equal(packs.size, 4);
  assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(asset => packs.has(asset.packId)).length, 109);
  for (const asset of expected) {
    assert.deepEqual(library.recentSpriteByIdV85(asset.id), asset);
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(row => row.id === asset.id).length, 1);
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(row => row.sha256 === asset.sha256).length, 1);
    assert(library.RECENT_SPRITE_PREFERRED_V85.some(row => row.id === asset.id));
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    const record = codex.RECENT_SPRITE_CODEX_V85.find(row => row.source.id === asset.id);
    assert(record);
    assert(record.constraints.includes(asset.sourceNote));
    for (const limit of asset.sourceLimits ?? []) assert(record.constraints.includes(limit));
  }
});

test('the gallery renders current counters and separate shortcuts with historical selection notices', () => {
  const html = qa.render('app/game/RecentSpriteLibraryV85.tsx', { onClose() {} });
  for (const shortcut of ['customisation-pr257-lot12', 'rts-v239-sources', 'rts-v240-sources', 'rts-v241-sources']) {
    assert(html.includes('data-recovered-pack="' + shortcut + '"'));
  }
  for (const label of ['Customisation · LOT08 · 4 sources courantes', 'Customisation · LOT09 · 3 sources courantes', 'Customisation · LOT10 · 2 équipements courants', 'RTS V239 · 10 originaux / 31 images', 'RTS V240 · 6 originaux / 20 images', 'RTS V241 · 11 originaux / 29 images']) assert(html.includes(label), label);
  assert(html.includes('Inclure les anciennes versions et sources provisoires'));
  assert(html.includes('Greyback / canon Assassin'));
});
