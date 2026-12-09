import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { mobilityExtensionQaGuidance } from '../scripts/mobility-qa-driver.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const base = qa.load('app/game/systems/badlandsBaseIntegrationV1.ts');
const progress = qa.load('app/game/systems/badlandsNativeProgressV1.ts');
const native = qa.load('app/game/systems/badlandsNativeHuntV1.ts');
const regions = qa.load('app/game/systems/homeworldRegionsV68.ts');
const world = qa.load('app/game/systems/homeworldWorldV77.ts');
const arsenal = qa.load('app/game/producedArsenal.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const skiff = qa.load('app/game/systems/mobility/badlandsCoastalSkiffV1.ts');
const mobility = qa.load('app/game/systems/mobility/ledger.ts');
const course = qa.load('app/game/systems/mobility/course.ts');
const { MobilityDriveController } = qa.load('app/game/systems/mobility/controller.ts');
const OWNER = '2026-12-09T08:00:00.000Z';
const AT = '2026-12-09T09:00:00.000Z';
const MODEL = skiff.BADLANDS_COASTAL_SKIFF_V1.modelId;
const ROUTE = skiff.BADLANDS_COASTAL_SKIFF_V1.route;
const START = { type: 'start', modelId: MODEL, loaned: false, route: ROUTE };

function timeline(sequence) {
  const initial = routes.createSpaceRoutesV159(OWNER);
  const route = routes.SPACE_ROUTES_V159[0];
  return { ...initial, tripSequence: sequence,
    location: { kind: 'system', systemId: route.systems[1] }, currentSystemId: route.systems[1],
    arrivals: [{ tripId: `voyage-v159-${sequence}`, routeId: route.id,
      fromSystemId: route.systems[0], toSystemId: route.systems[1], legs: route.legs }] };
}
function campaign(future = false) {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, clanMarks: 500, honor: 300, rankId: 'blooded', acquiredRankIdV166: 'blooded' };
  save.mobilityV1 = { ...mobility.createMobilityLedger(OWNER), circulationPermit: true };
  if (future) save.spaceRoutesV159 = timeline(220);
  return save;
}
function command(save, order, accepted = true) {
  const before = JSON.stringify(save);
  const result = mobility.actMobility(save, { ...order, ownerCreatedAt: OWNER,
    expectedRevision: order.expectedRevision ?? save.mobilityV1.revision });
  assert.equal(result.accepted, accepted, result.message);
  assert.equal(JSON.stringify(save), before, 'writer is pure before acknowledgement');
  if (!accepted) return save;
  return { ...save, mobilityV1: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
}
function buy(save) { return command(save, { type: 'buy', modelId: MODEL, expectedCost: 420 }); }
function report(patch = {}) {
  return { missionId: 'desert-sandmaw', outcome: 'success', scans: 3, kills: 7,
    elapsedSeconds: 127.125, completedAt: AT,
    completedObjectiveIds: ['scan', 'hunt', 'boss', 'extract'].map(id => `desert-sandmaw-${id}`),
    discoveredEnemyIds: ['badlands--prime-beetle', 'badlands--prime-serpent', 'unknown-film-hero'],
    ...patch };
}

test('coastal trail uses the existing desert and a real owner-bound exterior threshold', () => {
  assert.equal(regions.HOMEWORLD_REGION_IDS_V68.length, 10);
  assert(regions.HOMEWORLD_REGION_IDS_V68.includes(base.BADLANDS_HOMEWORLD_TRAIL_V1.parentRegionId));
  const save = campaign();
  const point = world.HOMEWORLD_POINTS_V77.find(p => p.regionId === 'glass-desert');
  assert(point);
  assert.equal(base.atBadlandsDesertThresholdV1(save), false);
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: OWNER,
    levelId: point.levelId, exterior: { x: point.x, y: point.y }, interiorId: null, local: null };
  assert.equal(base.atBadlandsDesertThresholdV1(save), true);
  for (const patch of [{ ownerCreatedAt: '2026-12-08T08:00:00.000Z' },
    { interiorId: 'forge-interior', local: { x: 100, y: 100 } },
    { exterior: { x: point.x + 1000, y: point.y + 1000 } }]) {
    assert.equal(base.atBadlandsDesertThresholdV1({ ...save, homeworld: {
      ...save.homeworld, locationV77: { ...save.homeworld.locationV77, ...patch },
    } }), false);
  }
  const refusal = base.badlandsBaseDepartureRefusalV1(save);
  assert.equal(refusal, null, refusal);
  assert.match(base.badlandsBaseDepartureRefusalV1({ ...save,
    homeworldPassageV67: { status: 'outbound' } }), /passage/);
  assert.match(base.badlandsBaseDepartureRefusalV1({ ...save,
    mobilityV1: { ...save.mobilityV1, active: {} } }), /véhicule|monture/);
  assert.match(base.badlandsBaseDepartureRefusalV1({ ...save,
    spaceRoutesV159: { trip: {} } }), /trajet spatial/);
  assert.match(base.badlandsBaseDepartureRefusalV1({ ...save,
    clanShipDocking: { status: 'aboard' } }), /désamarre/);
});

test('future gear and coastal skiff depend on confirmed chronology, never wall-clock date', () => {
  for (const save of [campaign(), { ...campaign(), spaceRoutesV159: timeline(219) },
    { ...campaign(), spaceRoutesV159: { ...timeline(219), tripSequence: 220 } }]) {
    assert.equal(base.badlandsEquipmentEraV1(save).available, false);
    assert(skiff.badlandsCoastalSkiffRefusalV1(save));
  }
  const future = campaign(true);
  assert.equal(base.badlandsEquipmentEraV1(future).available, true);
  assert.equal(skiff.badlandsCoastalSkiffRefusalV1(future), null);
  assert.equal(skiff.badlandsCoastalSkiffRefusalV1({ ...future, spaceRoutesV159: {
    ...future.spaceRoutesV159, ownerCreatedAt: 'someone-else',
  } }) !== null, true);
});

test('all seven Badlands choices bind to existing usable inventory, without granting a family', () => {
  assert.equal(base.BADLANDS_NATIVE_ARSENAL_IDS_V1.length, 7);
  for (const id of base.BADLANDS_NATIVE_ARSENAL_IDS_V1) {
    const entry = arsenal.producedArsenalById(id);
    assert(entry, id);
    const save = campaign(true);
    const key = entry.binding.kind === 'weapon' ? 'unlockedWeaponIds' : 'unlockedGearIds';
    save.inventory[key] = save.inventory[key].filter(value => value !== entry.binding.id);
    assert.equal(arsenal.equipProducedArsenal(save, id).failure, 'locked', id);
    save.inventory[key].push(entry.binding.id);
    save.inventory.armorUpgrades[save.loadout.armorId] = 100;
    const selected = arsenal.equipProducedArsenal(save, id);
    assert.equal(selected.ok, true, id);
    assert.deepEqual(selected.save.inventory, save.inventory, id);
    assert.equal(selected.save.appearance.producedArsenalSelections[entry.binding.id], id);
  }
});

test('the general armory writer shares the era gate and preserves old saved selections', () => {
  const early = campaign();
  const before = JSON.stringify(early);
  const rejected = arsenal.equipProducedArsenal(early, 'dek-training-wrist-blades');
  assert.equal(rejected.failure, 'era-unavailable');
  assert.strictEqual(rejected.save, early);
  assert.equal(JSON.stringify(early), before);
  assert.equal(arsenal.equipProducedArsenal(campaign(true), 'dek-training-wrist-blades').ok, true);
  const legacy = { ...early, appearance: { ...early.appearance,
    producedArsenalSelections: { wristblades: 'dek-training-wrist-blades' } } };
  const imported = saves.parseSaveImport(saves.exportSave(legacy));
  assert.equal(imported.failure, null);
  assert.equal(imported.save.appearance.producedArsenalSelections.wristblades, 'dek-training-wrist-blades');
  assert.equal(arsenal.equipProducedArsenal(imported.save, 'dek-training-wrist-blades').failure, 'era-unavailable');
});

test('native authored hunt validates its coast, actual fauna roster and zero campaign reward', () => {
  const hunt = native.createBadlandsNativeHuntV1();
  assert.deepEqual(hunt.errors, []);
  assert.equal(hunt.level.id, base.BADLANDS_HOMEWORLD_TRAIL_V1.id);
  assert.equal(hunt.mission.planetName, 'Yautja Prime');
  assert.equal(hunt.mission.enemyWaves.reduce((n, wave) => n + wave.count, 0), 6);
  assert.equal(new Set(Object.values(hunt.level.roster.waveSpecies)).size, 3);
  assert.equal(hunt.level.roster.bossSpecies, 'badlands--prime-serpent');
  assert.deepEqual(hunt.mission.baseRewards, { honor: 0, clanMarks: 0 });
  assert.equal(hunt.level.terrain.waters.length, 1);
  assert(hunt.level.world.climbables.length > 0);
});

test('terminal report merges known fauna into the bestiary once and survives export/import', () => {
  const save = campaign();
  const patch = progress.badlandsNativeReportSavePatchV1(save, report());
  assert(patch);
  assert.equal(patch.badlandsNativeV1.attempts, 1);
  assert.equal(patch.badlandsNativeV1.victories, 1);
  assert.deepEqual(patch.badlandsNativeV1.observedSpecies, ['badlands--prime-beetle', 'badlands--prime-serpent']);
  assert(!patch.codex.discoveredEnemyIds.includes('unknown-film-hero'));
  const next = { ...save, ...patch };
  assert.deepEqual(progress.badlandsNativeReportSavePatchV1(next, report()), patch);
  const parsed = saves.parseSaveImport(saves.exportSave(next));
  assert.equal(parsed.failure, null);
  assert.deepEqual(parsed.save.badlandsNativeV1, patch.badlandsNativeV1);
  assert(parsed.save.codex.discoveredEnemyIds.includes('badlands--prime-serpent'));
  assert.deepEqual(parsed.save.inventory, saves.parseSaveImport(saves.exportSave(save)).save.inventory);
  assert.deepEqual(parsed.save.missionProgress, save.missionProgress);
  assert.equal(parsed.save.profile.clanMarks, save.profile.clanMarks);
});

test('invalid terminal reports fail closed without throwing or registering victory', () => {
  for (const value of [null, {}, report({ completedObjectiveIds: null }),
    report({ outcome: 'won' }), report({ completedAt: 'yesterday' }),
    report({ elapsedSeconds: Number.NaN }), report({ discoveredEnemyIds: {} }),
    report({ completedObjectiveIds: ['desert-sandmaw-boss'] }), report({ missionId: 'jungle-recon' })]) {
    assert.equal(progress.recordBadlandsNativeReportV1(undefined, OWNER, value), null);
  }
  assert.equal(progress.recordBadlandsNativeReportV1(undefined, OWNER,
    report({ outcome: 'abandoned', completedObjectiveIds: [], kills: 0, scans: 0 })).victories, 0);
});

test('briefing exposes the route, source contact and seven gated native selections', () => {
  const html = qa.render('app/game/BadlandsNativeHuntV1.tsx', {
    save: campaign(), onReport: () => true, onExit: () => {}, onEquip: () => true,
    returnLabel: 'au seuil du Désert de Verre',
  });
  assert.match(html, /Littoral des Strates/);
  assert.match(html, /Vek’shan/);
  assert.match(html, /au seuil du Désert de Verre/);
  assert.equal((html.match(/data-badlands-model=/g) ?? []).length, 7);
  for (const button of html.matchAll(/<button[^>]*data-badlands-model=[^>]+>/g)) assert.match(button[0], /disabled/);
  assert.match(html, /data-badlands-native-start/);
});

test('skiff departure requires future era, personal ownership, permit and a valid current receipt', () => {
  command(campaign(true), START, false);
  command(buy(campaign()), START, false);
  const bought = buy(campaign(true));
  command(bought, { ...START, loaned: true }, false);
  command(bought, { ...START, modelId: 'scout_grav_sled', loaned: true }, false);
  command(bought, { ...START, expectedRevision: 0 }, false);
  command({ ...bought, mobilityV1: { ...bought.mobilityV1, circulationPermit: false } }, START, false);
  const started = command(bought, START);
  assert.equal(started.mobilityV1.owned.length, 1);
  assert.equal(started.profile.clanMarks, bought.profile.clanMarks);
  assert.equal(started.mobilityV1.active.route, ROUTE);
  assert.equal(mobility.inspectMobilityLedger(started.mobilityV1, OWNER).status, 'valid');
});

test('full native skiff patrol drives, loads, cold-reloads and returns without granting another vehicle or reward', () => {
  let save = command(buy(campaign(true)), START);
  let controller = new MobilityDriveController(save.mobilityV1);
  const runId = save.mobilityV1.active.id;
  const write = order => {
    save = command(save, order);
    return { accepted: true, message: 'Confirmed', state: save.mobilityV1 };
  };
  let stage = 0, reloaded = false;
  for (let ticks = 0; ticks < 12000 && !course.mobilityCoursePassed(controller.predicted); ticks++) {
    const at = controller.predicted;
    const { throttle, steer, brake, boost, interact, advance } = mobilityExtensionQaGuidance(at, 'dunes-crossing', stage);
    if (advance && stage !== 5 && (stage !== 1 || at.cargoKg === 25)) stage++;
    assert(controller.step({ throttle, steer, brake, boost, interact }));
    if (controller.pending.length === 30) assert(controller.flush(write), controller.message);
    if (!reloaded && controller.predicted.cargoKg === 25) {
      assert(controller.flush(write), controller.message);
      const imported = saves.parseSaveImport(saves.exportSave(save));
      assert.equal(imported.failure, null);
      assert.deepEqual(imported.save.mobilityV1, save.mobilityV1);
      save = imported.save;
      controller = new MobilityDriveController(save.mobilityV1);
      reloaded = true;
    }
  }
  assert(controller.flush(write), controller.message);
  assert(reloaded);
  assert(course.mobilityCoursePassed(controller.predicted), JSON.stringify(controller.predicted));
  const beforeReturn = save.mobilityV1.owned[0];
  assert(beforeReturn.distance > 1800);
  assert(beforeReturn.energy < 100);
  const final = command(save, { type: 'return', runId });
  assert.equal(final.mobilityV1.lastReport.route, ROUTE);
  assert.equal(final.mobilityV1.lastReport.result, 'passed');
  assert.deepEqual(final.mobilityV1.owned, [beforeReturn]);
  assert.deepEqual(final.profile, save.profile);
  assert.equal(final.mobilityV1.forgeDelivery, undefined);
  command(final, { type: 'return', runId }, false);
  const imported = saves.parseSaveImport(saves.exportSave(final));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.mobilityV1, final.mobilityV1);
});
