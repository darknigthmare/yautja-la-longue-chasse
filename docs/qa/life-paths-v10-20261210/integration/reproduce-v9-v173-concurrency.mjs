import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  warpPrototypeQaV9 as qa, prototypeSaveApiV9 as saves,
  prototypeReadyCampaignV9, prototypeSessionV9, prototypeRequestV9,
} from '/workspace/scratch/9a95cd89e836/yautja-la-longue-chasse/tests/helpers/warp-prototype-campaign-v9.mjs';

const voyage = qa.load('app/game/systems/firstInterstellarV173.ts');
const ships = qa.load('app/game/systems/shipReceiptV161.ts');
const preparation = qa.load('app/game/systems/shipPreparationV88.ts');
const progression = qa.load('app/game/systems/progression.ts');
const { SHIP_LEVEL_STATIONS } = qa.load('app/game/systems/shipLevelLayout.ts');

const session = prototypeSessionV9(prototypeReadyCampaignV9());
let current = session.save;
assert.equal(current.firstInterstellarV173, undefined);
const owned = ships.shipReceiptV161(current).receipt;
assert.ok(owned);
const preparationContext = {
  save: current, shipId: owned.shipId, selectedMissionId: 'R2-M023',
  fleet: progression.createDefaultShipProgression(current, current.createdAt),
  active: true, focused: true, suspended: false,
};
let preparationState;
const stations = [...SHIP_LEVEL_STATIONS.filter(s => s.id !== 'launch-airlock'),
  SHIP_LEVEL_STATIONS.find(s => s.id === 'launch-airlock')];
for (const { id, x, y } of stations) {
  const result = preparation.inspectShipPreparationV88(preparationState,
    { stationId: id, x, y }, preparationContext);
  assert.ok(result.accepted, result.message);
  preparationState = result.state;
}
const ready = preparation.evaluateShipPreparationV88(preparationState, preparationContext).ready;
assert.equal(ready, true);
const actions = [{ kind: 'plan', route: 'direct' },
  ...Array.from({ length: 4 }, () => ({ kind: 'walk', direction: 1 })),
  { kind: 'launch' }];
for (const action of actions) {
  const access = voyage.firstInterstellarAccessV173(current, owned.shipId, ready, current.firstInterstellarV173);
  assert.ok(access.allowed, access.reason);
  const result = voyage.commitFirstInterstellarV173(current.firstInterstellarV173, action, access);
  assert.ok(result.accepted, result.message);
  const write = saves.writeSaveWithStatus({ ...current, firstInterstellarV173: result.state }, session.storage);
  assert.ok(write.persisted, write.failure);
  current = write.save;
  assert.ok(saves.parseSaveImport(JSON.stringify(current)).save);
}
assert.equal(voyage.firstInterstellarInFlightV173(current.firstInterstellarV173, current.createdAt), true);
const beforeVoyage = JSON.stringify(current.firstInterstellarV173);
const request = prototypeRequestV9(current, session.storage, { type: 'start', expectedRevision: 0 });
const write = request.requested ? saves.writeSaveWithStatus(request.requested, session.storage) : null;
const after = write?.save;
const result = {
  date: '2026-12-10',
  baseline: '768d181085e2994785bda3c1940d8f994da8e996',
  fixture: 'prototypeReadyCampaignV9 with its disclosed historical mission and honor admissions; native temple, ship and Adjutant commands retained',
  preflight: { nativeStationInspections: stations.length, ready, uiPlaythrough: false },
  voyage: { nativeActions: actions, everyActionPersistedAndImportable: true,
    phase: voyage.inspectFirstInterstellarV173(current.firstInterstellarV173, current.createdAt).view.phase,
    inFlight: true },
  prototype: { accepted: request.update.accepted, changed: request.update.changed,
    message: request.update.message, persisted: write?.persisted ?? false,
    failure: write?.failure ?? null, revision: after?.warpEpochsV165?.prototypeLeadV9?.revision ?? 0 },
  voyagePreserved: after ? JSON.stringify(after.firstInterstellarV173) === beforeVoyage : true,
  finalSaveImportable: after ? !!saves.parseSaveImport(JSON.stringify(after)).save : false,
  reproduced: !!write?.persisted && after?.warpEpochsV165?.prototypeLeadV9?.revision === 1,
};
writeFileSync('/tmp/v10-integration/v9-v173-concurrency.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
