import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const baseline = read('production/dlc-recovery-20261205/baseline.json');
const decisions = read('app/game/data/archiveRecoveredCustomisationPr257Lot12.json').existingRecordsToArchive;
const historicalPacks = new Set(baseline.packIds);
const archived = new Map(decisions.map(record => [record.id, record]));

/** Historical receipts remain frozen. Undo only the fourteen explicit LOT12
 * selection decisions when comparing them; assert those live decisions first.
 * Pixel metadata, ordering, identity, notes and every other field still have to
 * match their original full-record digest. New packs are checked separately. */
export function selectionBefore20261205(asset) {
  const decision = archived.get(asset.id);
  if (!decision) return asset;
  assert.equal(asset.preferredVersion, false, asset.id);
  assert.equal(asset.archiveSelectionReason, decision.reason, asset.id);
  assert.equal(asset.archiveSelectionCommit, decision.sourceCommit, asset.id);
  const previous = { ...asset, preferredVersion: true };
  delete previous.archiveSelectionReason;
  delete previous.archiveSelectionCommit;
  return previous;
}

export const recordsBefore20261205 = records => records
  .filter(asset => historicalPacks.has(asset.packId)).map(selectionBefore20261205);
export const packsBefore20261205 = packs => packs.filter(pack => historicalPacks.has(pack.id));
export const codexBefore20261205 = records => records
  .filter(record => historicalPacks.has(record.source.packId))
  .map(record => ({ ...record, source: selectionBefore20261205(record.source) }));
