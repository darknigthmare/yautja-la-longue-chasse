import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Actual production modules and archive parsers; only the Storage boundary is
// in memory. No facility, stock, owner, lease or normalization function is mocked.
const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const facilities = qa.load('app/game/systems/huntSupportFacilitiesV2.ts');
const scouts = qa.load('app/game/systems/huntScoutV1.ts');
const archives = qa.load('app/game/systems/completeArchive.ts');
const cloud = qa.load('app/game/systems/cloudArchiveV71.ts');
const progression = qa.load('app/game/systems/progression.ts');
const owner = '2026-12-08T14:30:00.000Z';
const otherOwner = '2026-12-08T15:00:00.000Z';
const key = saves.SAVE_STORAGE_KEY;
const WITCH = 'witch-scout-drone-phg', FALCONER = 'falconer-drone', ANIMAL = 'clan-wing-scout-original';
const kinds = [FALCONER, WITCH, ANIMAL];
const anchor = { x: 200, y: 180, facing: 1 };
const world = { owner: anchor, ownerAlive: true, signalJammed: false, obstacles: [],
  targets: [{ id: 'real-visible-target', x: 350, y: 160, alive: true }],
  bounds: { minX: 0, minY: 0, maxX: 1200, maxY: 800 } };
const context = { ownerCreatedAt: owner, roomId: 'reconnaissance', kind: 'drone-bay',
  locationId: 'clan-ship:reconnaissance', ownerDistancePx: 20,
  active: true, accessible: true, paused: false, unlockedKinds: kinds };

function storage(entries = []) {
  const data = new Map(entries);
  return { data, full: false, failReadback: false, pendingReadback: false, writes: 0,
    get length() { return data.size; }, key(i) { return [...data.keys()][i] ?? null; },
    getItem(name) {
      if (name === key && this.pendingReadback) { this.pendingReadback = false; throw Error('Readback unavailable'); }
      return data.get(name) ?? null;
    },
    setItem(name, raw) {
      if (this.full) throw Error('Quota');
      this.writes++; data.set(name, raw);
      if (name === key && this.failReadback) { this.failReadback = false; this.pendingReadback = true; }
    },
    removeItem(name) { data.delete(name); },
  };
}
const ok = result => { assert.equal(result.ok, true, result.reason ?? result.message); return result; };
const registry = save => save.supportFacilitiesV2;

function legacyRegistry() {
  const falconer = scouts.createHuntScoutV1(FALCONER, anchor);
  falconer.health = 7; falconer.resource = 0.2;
  const animal = scouts.createHuntScoutV1(ANIMAL, anchor);
  animal.health = 0; animal.resource = 0.08;
  const witch = scouts.createHuntScoutV1(WITCH, anchor, { charges: 2 });
  return ok(facilities.initializeHuntSupportFacilitiesV2(undefined, { ownerCreatedAt: owner,
    unlockedKinds: kinds, preferredKind: WITCH,
    legacyScouts: { [FALCONER]: falconer, [ANIMAL]: animal, [WITCH]: witch } })).state;
}
function outgoing() {
  const state = legacyRegistry();
  return ok(facilities.startHuntSupportSortieV2(state, { ownerCreatedAt: owner,
    runId: 'hunt-support-save-v2:1', missionId: 'jungle-vey', expectedRevision: state.revision,
    kind: WITCH, anchor }));
}
function fixture() {
  const launch = outgoing();
  let scout = launch.scoutsV1[WITCH];
  for (let unit = 0; unit < 2; unit++) {
    let result = scouts.commandHuntScoutV1(scout, { type: 'deploy' }, world);
    assert.equal(result.accepted, true, result.reason); scout = result.state;
    result = scouts.commandHuntScoutV1(scout, { type: 'recall' }, world);
    assert.equal(result.accepted, true, result.reason); scout = result.state;
  }
  const settled = ok(facilities.settleHuntSupportSortieV2(launch.state,
    { lease: launch.lease, outcome: 'extracted', scout }));
  assert.equal(settled.state.machines[WITCH].charges, 0);
  const save = saves.defaultSave(owner);
  save.profile.clanMarks = 100;
  save.inventory.unlockedWeaponIds.push('recon-drone');
  save.supportFacilitiesV2 = settled.state;
  return save;
}
function pendingService(save = fixture()) {
  const result = ok(facilities.applyHuntSupportFacilityV2(registry(save),
    { type: 'recharge', kind: FALCONER, expectedRevision: registry(save).revision }, context, save.profile.clanMarks));
  return { ...save, profile: { ...save.profile, clanMarks: result.clanMarks }, supportFacilitiesV2: result.state };
}

test('absent legacy registries remain absent through normalizing, saving and portable import', () => {
  const old = saves.defaultSave(owner), store = storage();
  assert.equal(Object.hasOwn(old, 'supportFacilitiesV2'), false);
  assert.equal(Object.hasOwn(saves.normalizeSave(old), 'supportFacilitiesV2'), false);
  assert.equal(saves.writeSaveWithStatus(old, store, key).persisted, true);
  const loaded = saves.loadSaveWithStatus(store, key); assert(loaded.loaded, loaded.failure);
  const imported = saves.parseSaveImport(saves.exportSave(loaded.save)); assert(imported.save, imported.failure);
  assert.equal(Object.hasOwn(imported.save, 'supportFacilitiesV2'), false);
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...old, supportFacilitiesV2: null })).failure, 'invalid-save');
});

test('empty stocks, damaged machines and critical animals survive every campaign boundary without refill or inferred death', () => {
  const save = fixture(), expected = structuredClone(registry(save)), store = storage();
  const written = saves.writeSaveWithStatus(save, store, key); assert(written.persisted, written.failure);
  const before = [...store.data], writes = store.writes;
  const loaded = saves.loadSaveWithStatus(store, key); assert(loaded.loaded, loaded.failure);
  assert.deepEqual(registry(loaded.save), expected);
  assert.deepEqual([...store.data], before); assert.equal(store.writes, writes);
  assert.equal(registry(loaded.save).animals[ANIMAL].condition, 'critical');
  assert.equal(registry(loaded.save).animals[ANIMAL].health, 0);
  assert.equal(Object.hasOwn(registry(loaded.save).animals[ANIMAL], 'dead'), false);
  const portable = saves.exportSave(loaded.save), destination = storage();
  const imported = saves.importSaveWithStatus(portable, destination, key);
  assert(imported.persisted, imported.failure);
  assert.deepEqual(registry(saves.loadSaveWithStatus(destination, key).save), expected);
  const repeat = facilities.initializeHuntSupportFacilitiesV2(registry(imported.save),
    { ownerCreatedAt: owner, unlockedKinds: kinds });
  assert(repeat.ok, repeat.reason); assert.equal(repeat.migrated, false);
  assert.deepEqual(repeat.state, expected);
});

test('normalization detaches nested machine, animal, service and return data without advancing time', () => {
  const save = pendingService(), expected = structuredClone(registry(save));
  const copy = saves.normalizeSave(save);
  assert.deepEqual(registry(copy), expected);
  registry(copy).machines[FALCONER].health = 1;
  registry(copy).animals[ANIMAL].name = 'Different name';
  registry(copy).operation.remainingSeconds = 1;
  registry(copy).lastReturn.lease.runId = 'mutated-copy';
  assert.deepEqual(registry(save), expected);
  assert.deepEqual(registry(saves.normalizeSave(save)), expected);
});

test('an active sortie keeps its owner, run and dated observations in detached copies', () => {
  const launch = outgoing();
  const deployment = scouts.commandHuntScoutV1(launch.scoutsV1[WITCH], { type: 'deploy' }, world);
  assert(deployment.accepted, deployment.reason);
  let scout = deployment.state;
  for (let frame = 0; frame < 120; frame++) scout = scouts.tickHuntScoutV1(scout, 1 / 60, world).state;
  assert(scout.observations.length > 0);
  const recorded = ok(facilities.recordHuntSupportSortieV2(launch.state, launch.lease, scout));
  const save = { ...saves.defaultSave(owner), supportFacilitiesV2: recorded.state };
  const expected = structuredClone(registry(save)), copy = saves.normalizeSave(save);
  const active = registry(copy).activeSortie;
  assert.equal(active.lease.runId, launch.lease.runId);
  active.lease.runId = 'foreign-run'; active.initial.goal.x++;
  active.latest.goal.y++; active.latest.observations[0].x++;
  assert.deepEqual(registry(save), expected);
  const parsed = saves.parseSaveImport(saves.exportSave(save)); assert(parsed.save, parsed.failure);
  assert.deepEqual(registry(parsed.save), expected);
});

test('malformed, future and foreign reserves are refused without normalizing into absent or fresh stock', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const before = [...store.data];
  const cases = [
    ['future', s => { registry(s).version = 3; }, 'future-version'],
    ['future campaign and corrupt stock', s => { s.version = 99999; registry(s).machines[WITCH].charges = -1; }, 'future-version'],
    ['invalid campaign and corrupt stock', s => { s.version = 'invalid'; registry(s).machines[WITCH].charges = -1; }],
    ['string version', s => { registry(s).version = '2'; }],
    ['foreign owner', s => { registry(s).ownerCreatedAt = otherOwner; }],
    ['invalid owner date', s => { s.createdAt = 'invalid-date'; registry(s).ownerCreatedAt = 'invalid-date'; }],
    ['negative revision', s => { registry(s).revision = -1; }],
    ['excess stock', s => { registry(s).machines[WITCH].charges = 7; }],
    ['fractional stock', s => { registry(s).machines[WITCH].charges = 1.5; }],
    ['negative stock', s => { registry(s).machines[WITCH].charges = -1; }],
    ['battery overflow', s => { registry(s).machines[FALCONER].resource = 1.1; }],
    ['foreign animal', s => { registry(s).animals[ANIMAL].id = 'foreign-animal'; }],
    ['invalid animal condition', s => { registry(s).animals[ANIMAL].condition = 'dead'; }],
    ['critical with health', s => { registry(s).animals[ANIMAL].health = 1; }],
    ['foreign return lease', s => { registry(s).lastReturn.lease.ownerCreatedAt = otherOwner; }],
    ['missing counter', s => { delete registry(s).nextSortieSerial; }],
    ['explicit null', s => { s.supportFacilitiesV2 = null; }],
  ];
  for (const [label, change, expectedFailure = 'invalid-save'] of cases) {
    const bad = structuredClone(save); change(bad);
    const inspected = saves.parseSaveImport(JSON.stringify(bad));
    assert.equal(inspected.save, null, label); assert.equal(inspected.failure, expectedFailure, label);
    assert.equal(inspected.protectedSupportFacilitiesV2, true, label);
    assert.throws(() => saves.normalizeSave(bad), /invalid hunt support facilities/, label);
    assert.throws(() => saves.exportSave(bad), /invalid campaign save/, label);
    assert.equal(saves.writeSaveWithStatus(bad, store, key).persisted, false, label);
    assert.equal(saves.importSaveWithStatus(JSON.stringify(bad), store, key).failure, expectedFailure, label);
    assert.deepEqual([...store.data], before, label);
  }
});

test('an invalid or future primary does not load an older backup with replenished units', () => {
  const save = fixture(), older = { ...save, supportFacilitiesV2: legacyRegistry() };
  for (const change of [s => { registry(s).version = 3; }, s => { registry(s).machines[WITCH].charges = -1; }]) {
    const bad = structuredClone(save); change(bad);
    const store = storage([[key, JSON.stringify(bad)], [key + '.backup', JSON.stringify(older)]]);
    const before = [...store.data];
    const loaded = saves.loadSaveWithStatus(store, key);
    assert.equal(loaded.loaded, false); assert.equal(loaded.source, 'fresh');
    assert.notEqual(loaded.failure, null); assert.equal(Object.hasOwn(loaded.save, 'supportFacilitiesV2'), false);
    assert.equal(saves.writeSaveWithStatus(save, store, key).failure, 'protected-save');
    assert.deepEqual([...store.data], before); assert.equal(store.writes, 0);
  }
});

test('ordinary writes reject ledger removal, revision rollback and mutation at the same revision', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const before = [...store.data];
  for (const change of [s => { delete s.supportFacilitiesV2; },
    s => { registry(s).revision--; }, s => { registry(s).machines[WITCH].charges = 1; }]) {
    const stale = structuredClone(save); change(stale);
    assert.equal(saves.writeSaveWithStatus(stale, store, key).failure, 'save-conflict');
    assert.deepEqual([...store.data], before);
  }
  const unchanged = saves.writeSaveWithStatus(save, store, key); assert(unchanged.persisted, unchanged.failure);
  const service = pendingService(unchanged.save);
  assert(saves.writeSaveWithStatus(service, store, key).persisted);
  const progress = { ...service, supportFacilitiesV2: facilities.stepHuntSupportFacilityV2(registry(service), 0.25, context) };
  assert(registry(progress).revision > registry(service).revision);
  assert(saves.writeSaveWithStatus(progress, store, key).persisted);
  assert.equal(registry(saves.loadSaveWithStatus(store, key).save).operation.remainingSeconds, 5.75);
});

test('failed writes and uncertain readback conserve one service debit and the actual remaining duration', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const service = pendingService(save), before = [...store.data];
  store.full = true;
  assert.equal(saves.writeSaveWithStatus(service, store, key).persisted, false);
  assert.deepEqual([...store.data], before);
  store.full = false; store.failReadback = true;
  const pending = saves.writeSaveWithStatus(service, store, key); assert.equal(pending.persisted, false);
  const after = [...store.data], writes = store.writes;
  const confirmed = saves.reconcileSaveWrite(pending, owner, store, key);
  assert.equal(confirmed.status, 'confirmed', confirmed.failure);
  assert.equal(confirmed.save.profile.clanMarks, save.profile.clanMarks - 2);
  assert.deepEqual(registry(confirmed.save), registry(service));
  assert.deepEqual([...store.data], after); assert.equal(store.writes, writes);
  const duplicate = facilities.applyHuntSupportFacilityV2(registry(confirmed.save),
    { type: 'recharge', kind: FALCONER, expectedRevision: registry(save).revision }, context, confirmed.save.profile.clanMarks);
  assert.equal(duplicate.ok, false); assert.equal(duplicate.clanMarks, confirmed.save.profile.clanMarks);
});

test('complete and account archives retain real resources and reject incompatible nested registries', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const fleet = progression.createDefaultShipProgression(save, owner);
  store.setItem(progression.SHIP_PROGRESSION_STORAGE_KEY, JSON.stringify(fleet));
  const active = saves.loadSaveWithStatus(store, key).save, before = [...store.data];
  const complete = archives.createCompleteArchive(active, store, owner);
  const parsed = archives.parseCompleteArchive(complete.serialized); assert(parsed.archive, parsed.failure);
  assert.deepEqual(registry(parsed.archive.campaign), registry(save));
  const destination = storage();
  const plan = archives.prepareCompleteArchiveImport(parsed.archive, destination);
  archives.importCompleteArchive(plan, destination);
  assert.deepEqual(registry(saves.loadSaveWithStatus(destination, key).save), registry(save));
  const snapshot = cloud.captureCloudArchiveV71(store, owner);
  const parsedCloud = cloud.parseCloudArchiveV71(JSON.stringify(snapshot)); assert(parsedCloud.archive, parsedCloud.error);
  assert.deepEqual(JSON.parse(parsedCloud.archive.entries.find(entry => entry.key === key).raw).supportFacilitiesV2, registry(save));
  assert.deepEqual([...store.data], before);
  for (const mutate of [s => { registry(s).version = 3; }, s => { registry(s).machines[WITCH].charges = 99; }]) {
    const badComplete = JSON.parse(complete.serialized); mutate(badComplete.campaign);
    assert.equal(archives.parseCompleteArchive(JSON.stringify(badComplete)).archive, null);
    const badCloud = structuredClone(snapshot), main = badCloud.entries.find(entry => entry.key === key), bad = JSON.parse(main.raw);
    mutate(bad); main.raw = JSON.stringify(bad);
    assert.equal(cloud.parseCloudArchiveV71(JSON.stringify(badCloud)).archive, null);
    assert.deepEqual([...store.data], before);
  }
});

test('a new campaign never inherits the previous owner registry or stock', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const replacement = saves.defaultSave(otherOwner);
  assert.equal(saves.writeSaveWithStatus(replacement, store, key).failure, 'save-conflict');
  assert(saves.replaceSaveWithStatus(replacement, store, key).persisted);
  const loaded = saves.loadSaveWithStatus(store, key).save;
  assert.equal(loaded.createdAt, otherOwner); assert.equal(Object.hasOwn(loaded, 'supportFacilitiesV2'), false);
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...replacement, supportFacilitiesV2: registry(save) })).failure, 'invalid-save');
});
