import assert from 'node:assert/strict';
import {
  warpPrototypeQaV9 as qa, prototypeSaveApiV9 as saves,
  prototypeWarpApiV9 as warp, prototypeStorageV9,
  prototypeReadyCampaignV9, prototypeSessionV9, playPrototypeToReportV9,
} from './warp-prototype-campaign-v9.mjs';

export { qa as prototypeSearchQaV10, saves as prototypeSearchSaveApiV10,
  warp as prototypeSearchWarpApiV10, prototypeStorageV9 as prototypeSearchStorageV10 };
export const prototypeSearchDomainApiV10 = qa.load('app/game/systems/warpPrototypeSearchV10.ts');
export const prototypeSearchCampaignApiV10 = qa.load('app/game/systems/warpPrototypeSearchCampaignV10.ts');
const menus = qa.load('app/game/systems/mainMenuModesV81.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const tantalus = qa.load('app/game/systems/tantalusV164.ts');

let reportedFoundation;
/** Extends the disclosed V9 admission with the complete OR-7 command sequence.
 * Initializing the native V159 register attests its ordinary initial Oseris
 * location; it does not fabricate an arrival, a voyage or a calendar advance. */
export function prototypeSearchReadyCampaignV10() {
  if (!reportedFoundation) {
    const session = prototypeSessionV9(prototypeReadyCampaignV9());
    playPrototypeToReportV9(session);
    session.act({ type: 'report', conclusion: 'trace-prototype' });
    const save = session.save;
    const stored = saves.writeSaveWithStatus({ ...save,
      spaceRoutesV159: save.spaceRoutesV159 ?? routes.createSpaceRoutesV159(save.createdAt),
    }, session.storage);
    assert.ok(stored.persisted, `native initial route register: ${stored.failure}`);
    const imported = saves.parseSaveImport(saves.exportSave(stored.save));
    assert.ok(imported.save, imported.failure);
    assert.equal(imported.save.warpEpochsV165.prototypeLeadV9.status, 'reported');
    assert.equal(imported.save.warpEpochsV165.prototypeSearchV10, undefined);
    assert.equal(imported.save.spaceRoutesV159.currentSystemId, 'system-oseris');
    assert.equal(imported.save.spaceRoutesV159.location.kind, 'system');
    reportedFoundation = imported.save;
  }
  return structuredClone(reportedFoundation);
}

export function prototypeSearchContextV10(save, storage) {
  return prototypeSearchCampaignApiV10.warpPrototypeSearchContextV10(save,
    menus.mainMenuShipContextV81(save, storage));
}

/** Same production wrapper and supported legacy merge as the Warp panel.
 * Tests use the real save service separately and do not claim GameClient UI. */
export function prototypeSearchRequestV10(save, storage, command) {
  const merged = tantalus.mergeLegacyTantalusV167(save.warpEpochsV165, save.tantalusV164, save.createdAt);
  const state = merged.state ?? warp.createWarpEpochsV165(save.createdAt);
  const update = warp.advanceWarpPrototypeSearchV10(state, command, prototypeSearchContextV10(save, storage));
  return { update, requested: update.accepted ? { ...save, warpEpochsV165: update.state,
    ...(merged.importedLegacy ? { tantalusV164: null } : {}) } : null };
}

export function prototypeSearchSessionV10(initial = prototypeSearchReadyCampaignV10(), storage = prototypeStorageV9()) {
  const seeded = saves.replaceSaveWithStatus(initial, storage);
  assert.ok(seeded.persisted, `initial importable campaign: ${seeded.failure}`);
  let save = seeded.save;
  const playedCommands = [];
  return {
    storage, playedCommands,
    get save() { return save; },
    get record() { return save.warpEpochsV165?.prototypeSearchV10; },
    get view() { return prototypeSearchDomainApiV10.warpPrototypeSearchViewV10(save.warpEpochsV165?.prototypeSearchV10 ?? null); },
    get context() { return prototypeSearchContextV10(save, storage); },
    bytes() { return storage.values.get(saves.SAVE_STORAGE_KEY); },
    primaryWrites() { return storage.writes.filter(([key]) => key === saves.SAVE_STORAGE_KEY); },
    request(command) { return prototypeSearchRequestV10(save, storage,
      { expectedRevision: save.warpEpochsV165?.prototypeSearchV10?.revision ?? 0, ...command }); },
    persist(requested) {
      const result = saves.writeSaveWithStatus(requested, storage);
      if (result.persisted) save = result.save;
      return result;
    },
    reload() {
      const loaded = saves.loadSaveWithStatus(storage);
      assert.ok(loaded.loaded, loaded.failure); save = loaded.save; return save;
    },
    roundtrip() {
      const parsed = saves.parseSaveImport(saves.exportSave(save));
      assert.ok(parsed.save, parsed.failure);
      assert.deepEqual(parsed.save.warpEpochsV165, save.warpEpochsV165);
      return parsed.save;
    },
    act(command) {
      const requestedCommand = { expectedRevision: save.warpEpochsV165?.prototypeSearchV10?.revision ?? 0, ...command };
      const result = prototypeSearchRequestV10(save, storage, requestedCommand);
      assert.ok(result.update.accepted && result.update.changed, `${JSON.stringify(requestedCommand)}: ${result.update.message}`);
      const stored = saves.writeSaveWithStatus(result.requested, storage);
      assert.ok(stored.persisted, `${JSON.stringify(requestedCommand)}: ${stored.failure}`);
      save = stored.save; playedCommands.push(requestedCommand);
      return save;
    },
  };
}

/** Bounded autopilot ticks only; the native flight engine derives positions. */
export function flyPrototypeSearchUntilV10(session, predicate, label, limit = 600) {
  for (let step = 0; step < limit; step++) {
    if (predicate(session.view)) return;
    session.act({ type: 'fly', x: 0, y: 0, ticks: 1 });
  }
  assert.fail(`native flight did not reach ${label}: ${JSON.stringify(session.view)}`);
}

/** Leaves a complete, physically returned search immediately before report. */
export function playPrototypeSearchToReportV10(session, intent = 'council') {
  session.act({ type: 'start', intent });
  session.act({ type: 'plot', target: 'echo' });
  flyPrototypeSearchUntilV10(session, view => view.canInspectEcho, 'false echo');
  session.act({ type: 'inspect-echo' }); session.reload(); session.roundtrip();
  session.act({ type: 'plot', target: 'beacon' });
  flyPrototypeSearchUntilV10(session, view => view.canRecoverBeacon, 'beacon');
  session.act({ type: 'recover-beacon' }); session.reload(); session.roundtrip();
  session.act({ type: 'plot', target: 'source' });
  while (session.view.sourceSampleCount < session.view.samplesRequired) {
    flyPrototypeSearchUntilV10(session, view => view.canSampleSource, 'next real source sample');
    session.act({ type: 'sample-source' }); session.reload(); session.roundtrip();
  }
  assert.equal(session.view.sourceIdentified, true);
  flyPrototypeSearchUntilV10(session, view => view.canHoldApproach, 'matched source approach');
  session.act({ type: 'hold-approach' });
  flyPrototypeSearchUntilV10(session, view => view.approachHeld, 'stable approach');
  session.act({ type: 'return' });
  flyPrototypeSearchUntilV10(session, view => view.canReport, 'physical return');
  session.reload(); session.roundtrip();
  assert.equal(session.view.atBase, true);
  assert.equal(session.view.phase, 'returning');
  return session.save;
}

/** The eight preflight inspections and every V173 order are native. They use
 * the fixture's acquired hull; the test does not inject a travel-state flag. */
export function playFirstInterstellarTravelV10(initial, storage = prototypeStorageV9()) {
  const voyage = qa.load('app/game/systems/firstInterstellarV173.ts');
  const ships = qa.load('app/game/systems/shipReceiptV161.ts');
  const preparation = qa.load('app/game/systems/shipPreparationV88.ts');
  const progression = qa.load('app/game/systems/progression.ts');
  const { SHIP_LEVEL_STATIONS } = qa.load('app/game/systems/shipLevelLayout.ts');
  const seeded = saves.replaceSaveWithStatus(initial, storage);
  assert.ok(seeded.persisted, seeded.failure);
  let save = seeded.save;
  assert.equal(save.firstInterstellarV173, undefined);
  const owned = ships.shipReceiptV161(save).receipt;
  assert.ok(owned);
  const context = { save, shipId: owned.shipId, selectedMissionId: 'R2-M023',
    fleet: progression.createDefaultShipProgression(save, save.createdAt), active: true, focused: true, suspended: false };
  let prepared;
  const stations = [...SHIP_LEVEL_STATIONS.filter(station => station.id !== 'launch-airlock'),
    SHIP_LEVEL_STATIONS.find(station => station.id === 'launch-airlock')];
  for (const { id, x, y } of stations) {
    const result = preparation.inspectShipPreparationV88(prepared, { stationId: id, x, y }, context);
    assert.ok(result.accepted, result.message); prepared = result.state;
  }
  const ready = preparation.evaluateShipPreparationV88(prepared, context).ready;
  assert.equal(ready, true);
  for (const action of [{ kind: 'plan', route: 'direct' },
    ...Array.from({ length: 4 }, () => ({ kind: 'walk', direction: 1 })), { kind: 'launch' }]) {
    const access = voyage.firstInterstellarAccessV173(save, owned.shipId, ready, save.firstInterstellarV173);
    assert.ok(access.allowed, access.reason);
    const result = voyage.commitFirstInterstellarV173(save.firstInterstellarV173, action, access);
    assert.ok(result.accepted, result.message);
    const stored = saves.writeSaveWithStatus({ ...save, firstInterstellarV173: result.state }, storage);
    assert.ok(stored.persisted, stored.failure); save = stored.save;
    assert.ok(saves.parseSaveImport(JSON.stringify(save)).save);
  }
  assert.equal(voyage.firstInterstellarInFlightV173(save.firstInterstellarV173, save.createdAt), true);
  return { save, storage };
}
