import assert from 'node:assert/strict';
import { qa } from './blooded-temple-fixture-v174.mjs';
import { playedWarpContractAdmission20261203 } from './warp-contract-admission-20261203.mjs';

export { qa as warpPrototypeQaV9 };
export const prototypeSaveApiV9 = qa.load('app/game/save.ts');
export const prototypeWarpApiV9 = qa.load('app/game/systems/warpEpochsV165.ts');
export const prototypeDomainApiV9 = qa.load('app/game/systems/warpPrototypeLeadV9.ts');
export const prototypeCampaignApiV9 = qa.load('app/game/systems/warpPrototypeLeadCampaignV9.ts');
const menus = qa.load('app/game/systems/mainMenuModesV81.ts');
const tantalus = qa.load('app/game/systems/tantalusV164.ts');

let cachedBeforeWarp;
/** Reuses the existing importable native temple/yard/appointment recipe.
 * Its career-honor and old main-mission prerequisites remain admitted fixtures.
 * Removing only the later common-Warp register and its chronicle evidence
 * reconstructs the earlier appointment boundary, then the real importer
 * validates it. This is not a second complete campaign playthrough. */
export function prototypeReadyCampaignV9({ withWarp = false } = {}) {
  if (withWarp) return playedWarpContractAdmission20261203().save;
  if (!cachedBeforeWarp) {
    const save = playedWarpContractAdmission20261203().save;
    delete save.warpEpochsV165;
    save.prologue.chronicle.evidence = save.prologue.chronicle.evidence.filter(row => row.id !== 'warp-module-quest');
    const imported = prototypeSaveApiV9.parseSaveImport(JSON.stringify(save));
    assert.ok(imported.save, `pre-Warp appointment boundary: ${imported.failure}`);
    assert.equal(imported.save.warpEpochsV165, undefined);
    cachedBeforeWarp = imported.save;
  }
  return structuredClone(cachedBeforeWarp);
}

/** Storage is the sole simulated boundary. Faults target the primary write or
 * its immediate readback, not a backup or an unrelated key. */
export function prototypeStorageV9() {
  const key = prototypeSaveApiV9.SAVE_STORAGE_KEY;
  const values = new Map(), writes = [], faults = { quota: false, readback: false, nextRead: false };
  return {
    values, writes, faults,
    getItem(name) {
      if (name === key && faults.nextRead) { faults.nextRead = false; throw Error('V9 primary readback failed'); }
      return values.get(name) ?? null;
    },
    setItem(name, text) {
      if (name === key && faults.quota) throw new DOMException('Full', 'QuotaExceededError');
      values.set(name, text); writes.push([name, text]);
      if (name === key && faults.readback) { faults.readback = false; faults.nextRead = true; }
    },
    removeItem(name) { values.delete(name); },
  };
}

export function prototypeContextV9(save, storage) {
  return prototypeCampaignApiV9.warpPrototypeLeadContextV9(save, menus.mainMenuShipContextV81(save, storage));
}

/** Uses the same native state projection/reducer and V167 legacy composition as
 * the Warp panel. Tests call the real save service separately; this helper does
 * not claim to mount GameClient or replay its React callbacks. */
export function prototypeRequestV9(save, storage, command) {
  const merged = tantalus.mergeLegacyTantalusV167(save.warpEpochsV165, save.tantalusV164, save.createdAt);
  const state = merged.state ?? prototypeWarpApiV9.createWarpEpochsV165(save.createdAt);
  const context = prototypeContextV9(save, storage);
  const update = prototypeWarpApiV9.advanceWarpPrototypeLeadV9(state, context, context.hullInstanceId,
    command, context.blockedReason);
  return { update, requested: update.accepted ? { ...save, warpEpochsV165: update.state,
    ...(merged.importedLegacy ? { tantalusV164: null } : {}) } : null };
}

export function prototypeSessionV9(initial = prototypeReadyCampaignV9(), storage = prototypeStorageV9()) {
  const seeded = prototypeSaveApiV9.replaceSaveWithStatus(initial, storage);
  assert.ok(seeded.persisted, `initial valid campaign: ${seeded.failure}`);
  let save = seeded.save;
  return {
    storage,
    get save() { return save; },
    get context() { return prototypeContextV9(save, storage); },
    get record() { return save.warpEpochsV165?.prototypeLeadV9; },
    bytes() { return storage.values.get(prototypeSaveApiV9.SAVE_STORAGE_KEY); },
    primaryWrites() { return storage.writes.filter(([key]) => key === prototypeSaveApiV9.SAVE_STORAGE_KEY); },
    request(command) { return prototypeRequestV9(save, storage, command); },
    reload() {
      const loaded = prototypeSaveApiV9.loadSaveWithStatus(storage);
      assert.ok(loaded.loaded, loaded.failure); save = loaded.save; return save;
    },
    act(command) {
      const requestedCommand = { expectedRevision: save.warpEpochsV165?.prototypeLeadV9?.revision ?? 0, ...command };
      const result = prototypeRequestV9(save, storage, requestedCommand);
      assert.ok(result.update.accepted && result.update.changed, result.update.message);
      const stored = prototypeSaveApiV9.writeSaveWithStatus(result.requested, storage);
      assert.ok(stored.persisted, `${requestedCommand.type}: ${stored.failure}`);
      save = stored.save; return save;
    },
  };
}

export function playPrototypeToReportV9(session) {
  session.act({ type: 'start' });
  for (const post of prototypeDomainApiV9.WARP_PROTOTYPE_LEAD_POSTS_V9) {
    while (session.record.position < post.position) session.act({ type: 'walk', direction: 1 });
    session.act({ type: 'observe', postId: post.id });
  }
  while (session.record.position > 0) session.act({ type: 'walk', direction: -1 });
  return session.save;
}
