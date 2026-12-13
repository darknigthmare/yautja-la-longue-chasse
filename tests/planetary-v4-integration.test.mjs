import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPlanetaryNativeV4 } from './helpers/planetary-native-v4.mjs';

const api = await loadPlanetaryNativeV4();
const OWNER = '2026-12-11T15:00:00.000Z', BODY = 'planet-nivalis-c', REGION = BODY + '-region-1';
const KEY = 'planetary-v4-integration', S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const amounts = (s = 0, c = 0) => ({ [S]: s, [C]: c });
const clone = value => JSON.parse(JSON.stringify(value));

// Existing ownership, a previously established camp and its cache are declared
// historical fixtures. Walking, the native Wolf contact, checkpoints and all
// writes after departure use the production functions.
function initial() {
  let save = api.defaultSave(OWNER);
  save = { ...save, loadout: { ...save.loadout, gearIds: [S, C] }, inventory: { ...save.inventory,
    unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, S, C])] } };
  const supply = api.campaignFieldSupplyStateV3(save);
  assert.equal(supply.ok, true, supply.message); save.fieldSupplyV3 = supply.state;
  const journal = api.emptyPlanetaryExpeditionsV3(OWNER);
  journal.bodies[BODY] = { bodyId: BODY, claimedCacheRegionIds: [REGION],
    regions: Object.fromEntries(api.planetaryRegionsV2(BODY).map(region =>
      [region.id, api.planetaryRegionProgressV3(undefined, region.id)])) };
  journal.bodies[BODY].regions[REGION] = { ...journal.bodies[BODY].regions[REGION],
    visited: true, campEstablished: true, visits: 1, extractions: 1, environmentSeconds: 30,
    lastOutcome: 'success', completedRouteIds: ['low'],
    discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => api.planetaryRegionSiteV2(REGION, suffix)) };
  assert.ok(api.normalizePlanetaryExpeditionsV3(journal, OWNER));
  return { ...save, planetaryExpeditionsV1: journal };
}
class MemoryStorage {
  values = new Map(); primaryWrites = 0; fault = null; unreadable = false;
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { if (key === KEY && this.unreadable) throw Error('unconfirmed primary readback'); return this.values.get(key) ?? null; }
  setItem(key, value) {
    if (key === KEY && this.fault === 'before-write') { this.fault = null; throw Error('refused primary write'); }
    this.values.set(key, String(value));
    if (key === KEY) {
      this.primaryWrites++;
      if (this.fault === 'after-write') { this.fault = null; this.unreadable = true; }
    }
  }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
function campaign(seed = initial()) {
  const storage = new MemoryStorage(); let save;
  const write = candidate => {
    const result = api.writeSaveWithStatus(candidate, storage, KEY);
    assert.equal(result.persisted, true, result.failure); assert.equal(result.failure, null);
    save = result.save;
    const loaded = api.loadSaveWithStatus(storage, KEY);
    assert.equal(loaded.loaded, true, loaded.failure);
    assert.deepEqual(loaded.save.planetaryExpeditionsV1, save.planetaryExpeditionsV1);
    assert.deepEqual(loaded.save.planetaryCampCargoV1, save.planetaryCampCargoV1);
    return save;
  };
  write(seed);
  return { storage, write, get save() { return save; } };
}
function begin(save, version = 4, selection = amounts(2, 1)) {
  const change = (version === 4 ? api.beginPlanetaryExpeditionV4 : api.beginPlanetaryExpeditionV3)(
    save.planetaryExpeditionsV1, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'low', insertionSiteId: 'camp' });
  assert.equal(change.accepted, true, change.message);
  const cargo = api.preparePlanetaryCampCargoDepartureV1(save, change.state, selection);
  assert.equal(cargo.accepted, true, cargo.message);
  return cargo.save;
}
const request = (save, direction, gearId = S, quantity = 1) => ({ runId: save.planetaryCampCargoV1.active.runId,
  expectedRevision: save.planetaryCampCargoV1.revision, direction, gearId, quantity });
function transfer(save, direction, gearId = S, quantity = 1) {
  const change = api.transferPlanetaryCampCargoV1(save, request(save, direction, gearId, quantity));
  assert.equal(change.accepted, true, change.message); return change.save;
}
function native(c) {
  const departure = c.save, active = departure.planetaryExpeditionsV1.active, version = active.encounterVersion;
  const identity = (version === 4 ? api.planetaryExpeditionIdentityV4 : api.planetaryExpeditionIdentityV3)(active);
  const level = (version === 4 ? api.buildPlanetaryExpeditionLevelV4 : api.buildPlanetaryExpeditionLevelV3)(active);
  const mission = (version === 4 ? api.planetaryExpeditionMissionV4 : api.planetaryExpeditionMissionV3)(active,
    api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  const fresh = () => {
    const game = api.makeGameState(mission, departure.loadout, departure.inventory, 'hunter', departure.appearance,
      false, false, 4, departure.exploration, undefined, identity.runId, undefined, level);
    game[version === 4 ? 'planetarySceneV4' : 'planetarySceneV3'] = identity; return game;
  };
  let game = fresh();
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  const frame = () => api.stepGame(game, mission, departure.loadout, departure.inventory, departure.appearance,
    'hunter', input, 1 / 60, () => {});
  const press = action => { input.pressed.add(action); frame(); };
  const wait = (seconds, until = () => false) => { neutral(); for (let i = 0; i < Math.ceil(seconds * 60) && !until(); i++) frame(); };
  const walk = centerX => {
    neutral();
    for (let i = 0; i < 1200; i++) {
      const gap = centerX - game.player.x - game.player.width / 2;
      input.keyboardHeld.clear(); if (Math.abs(gap) > 5) input.keyboardHeld.add(gap > 0 ? 'right' : 'left');
      frame(); assert.ok(game.player.health > 0);
      if (Math.abs(gap) <= 5 && Math.abs(game.player.velocityX) < 6 && game.player.grounded) { neutral(); return; }
    }
    assert.fail('native camp waypoint not reached');
  };
  const checkpoint = () => {
    neutral(); if (!game.paused) press('pause');
    const payload = api.persistencePayloadFor(game); assert.ok(payload);
    const change = (version === 4 ? api.checkpointPlanetaryExpeditionV4 : api.checkpointPlanetaryExpeditionV3)(
      c.save.planetaryExpeditionsV1, OWNER, identity.runId, payload);
    assert.equal(change.accepted, true, change.message);
    c.write({ ...c.save, planetaryExpeditionsV1: change.state }); return payload;
  };
  const toCamp = () => {
    walk(level.authoredScene.objectives[0].sites[0].x);
    const camp = level.authoredScene.objectives.find(objective => objective.id.endsWith('-camp'));
    walk(camp.sites[0].x); wait(camp.sites[0].holdSeconds + 1, () => game.completedObjectives.has(camp.id));
    assert.equal(game.completedObjectives.has(camp.id), true); checkpoint();
  };
  const restore = () => {
    const snapshot = c.save.planetaryExpeditionsV1.active.checkpoint.snapshot;
    const decoded = version === 4 ? api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, undefined, identity)
      : api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, identity);
    assert.ok(decoded, 'the original native codec restores the confirmed checkpoint');
    game = api.restoreCheckpoint(fresh(), decoded.checkpoint, 'resume'); assert.equal(game.paused, true);
  };
  return { get game() { return game; }, identity, mission, level, frame, press, wait, toCamp, checkpoint, restore };
}
function wolfContact(n, suffix, slotIndex = 0) {
  const game = n.game, owner = game.enemies[0];
  // Declared footprint geometry isolates Wolf accounting; its ownership is a
  // real local individual. The hold, event and charge consumption stay native.
  game.tracks.push({ ...api.createTrackMark({ id: 'v4-wolf-trace-' + suffix, sourceId: owner.id,
    position: { x: game.player.x + game.player.width / 2 + 30, y: game.world.floorY }, facing: 1,
    velocityX: 120, elapsedSeconds: game.elapsed,
    surface: { id: 'v4-wolf-track-bed', x: 0, y: game.world.floorY, width: game.world.width, height: 24,
      material: 'mud', footprintPersistenceSeconds: 100, scentRetention: 1, movementMultiplier: 1, baseNoise: .1, mudDepth: .4 },
    mud: { coating: .2, wetness: .3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }),
    ownerId: owner.id, ownerLabel: 'Piste locale de contrôle', ownerSpecies: 'beast', strideIndex: 1 });
  if (game.paused) n.press('pause');
  const charges = game.arsenal.slots[slotIndex].charges;
  api.activateGearSlot(game, slotIndex); assert.ok(game.fieldGadgetsV1.operation, game.message);
  n.wait(3, () => !game.fieldGadgetsV1.operation);
  assert.equal(game.arsenal.slots[slotIndex].charges, charges - 1);
  n.wait(4); n.checkpoint();
}
let cachedCamp;
function atCamp() {
  if (!cachedCamp) {
    const c = campaign(); c.write(begin(c.save));
    const n = native(c); n.toCamp(); wolfContact(n, 'before-reload');
    c.write(transfer(c.save, 'deposit', S, 2)); c.write(transfer(c.save, 'deposit', C, 1));
    cachedCamp = clone(c.save);
  }
  return clone(cachedCamp);
}

test('real save/import dispatch preserves active V1, V2 and V3 byte for byte and rejects migration before return', () => {
  for (const version of [1, 2, 3]) {
    const started = version === 1 ? api.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low')
      : (version === 2 ? api.beginPlanetaryExpeditionV2 : api.beginPlanetaryExpeditionV3)(undefined, OWNER,
        { bodyId: BODY, regionId: REGION, routeId: 'low' });
    assert.equal(started.accepted, true);
    const c = campaign({ ...api.defaultSave(OWNER), planetaryExpeditionsV1: started.state });
    assert.deepEqual(api.normalizePlanetaryExpeditionJournalV2(c.save.planetaryExpeditionsV1, OWNER), started.state);
    const imported = api.parseSaveImport(api.exportSave(c.save)); assert.equal(imported.failure, null);
    assert.equal(JSON.stringify(imported.save.planetaryExpeditionsV1), JSON.stringify(started.state));
    assert.equal(api.normalizePlanetaryExpeditionsV4(started.state, OWNER), null);
    assert.equal(api.beginPlanetaryExpeditionV4(started.state, OWNER, { bodyId: BODY, regionId: REGION, routeId: 'high' }).accepted, false);
  }
});

test('a closed V3 cargo receipt and depot survive the V4 migration before the next departure', () => {
  const c = campaign(); c.write(begin(c.save, 3));
  const n = native(c); n.toCamp(); c.write(transfer(c.save, 'deposit', S, 1));
  const result = api.resultFor(n.game, n.mission, 'hunter', 'abandoned');
  const settled = api.settlePlanetaryExpeditionV3(c.save.planetaryExpeditionsV1, OWNER, n.identity.runId, result);
  assert.equal(settled.accepted, true, settled.message);
  const cargo = api.settlePlanetaryCampCargoV1(c.save, settled.state, result); assert.equal(cargo.accepted, true, cargo.message);
  c.write(cargo.save);
  const previous = clone(c.save), migrated = api.normalizePlanetaryExpeditionsV4(previous.planetaryExpeditionsV1, OWNER);
  assert.ok(migrated); assert.deepEqual(migrated.lastReturn, previous.planetaryExpeditionsV1.lastReturn);
  c.write({ ...c.save, planetaryExpeditionsV1: migrated });
  assert.deepEqual(c.save.planetaryCampCargoV1, previous.planetaryCampCargoV1);
  assert.deepEqual(c.save.fieldSupplyV3, previous.fieldSupplyV3);
  assert.equal(api.validatePlanetaryCampCargoSaveV1(c.save), true);
  c.write(begin(c.save, 4, amounts()));
  assert.equal(c.save.planetaryExpeditionsV1.active.encounterVersion, 4);
  assert.deepEqual(c.save.planetaryCampCargoV1.camps, previous.planetaryCampCargoV1.camps);
  const legacy = previous.planetaryExpeditionsV1.bodies[BODY].regions[REGION].fauna;
  assert.deepEqual(c.save.planetaryExpeditionsV1.bodies[BODY].regions[REGION].contacts[0], legacy);
});

test('V4 native checkpoint, real writer and import retain every local contact and the exact joint Wolf recharge', () => {
  const before = atCamp(), c = campaign(before), command = request(c.save, 'reload');
  const changed = api.transferPlanetaryCampCargoV1(c.save, command); assert.equal(changed.accepted, true, changed.message);
  const expected = clone(before.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint);
  expected.arsenal.slots[0].charges++;
  c.write(changed.save);
  const point = c.save.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint;
  assert.deepEqual(point, expected, 'no other native state changes during camp service');
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[S], before.planetaryCampCargoV1.camps[REGION].supplies[S] - 1);
  assert.equal(c.save.planetaryExpeditionsV1.version, 4);
  assert.equal(point.enemies.length, c.save.planetaryExpeditionsV1.active.encountersAtDeparture.length);
  const imported = api.parseSaveImport(api.exportSave(c.save)); assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.planetaryExpeditionsV1, c.save.planetaryExpeditionsV1);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, command).repeated, true);
  const n = native(c); n.restore(); n.press('pause'); n.wait(46);
  assert.equal(n.game.fieldGadgetsV1.sample, null, 'the previous calibration expires on the native clock');
  wolfContact(n, 'after-reload');
  assert.equal(n.game.arsenal.slots[0].charges, before.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint.arsenal.slots[0].charges);
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[S], 1, 'using the returned native charge does not debit the depot again');
});

for (const mode of ['before-write', 'after-write']) test(`V4 recharge retains one exact candidate after ${mode} and blocks a competing command`, () => {
  const c = campaign(atCamp()), command = request(c.save, 'reload'), changed = api.transferPlanetaryCampCargoV1(c.save, command);
  assert.equal(changed.accepted, true, changed.message);
  const pending = { pending: null }, key = 'camp:' + command.runId + ':' + command.expectedRevision + ':reload:' + S + ':1';
  const ports = { ownerCreatedAt: OWNER, write: candidate => api.writeSaveWithStatus(candidate, c.storage, KEY),
    reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, c.storage, KEY) };
  c.storage.fault = mode;
  const attempted = api.commitPlanetaryWriteV1(pending, key, changed.save, ports);
  assert.equal(attempted.confirmed, false); const retained = pending.pending.candidate, writes = c.storage.primaryWrites;
  assert.equal(api.commitPlanetaryWriteV1(pending, 'another-camp-command', c.save, ports).confirmed, false);
  assert.equal(pending.pending.candidate, retained);
  c.storage.unreadable = false;
  const retry = api.commitPlanetaryWriteV1(pending, key, c.save, ports);
  assert.equal(retry.confirmed, true, retry.failure); assert.equal(pending.pending, null);
  assert.equal(c.storage.primaryWrites, writes + (mode === 'before-write' ? 1 : 0));
  assert.deepEqual(retry.save.planetaryExpeditionsV1, retained.planetaryExpeditionsV1);
  assert.deepEqual(retry.save.planetaryCampCargoV1, retained.planetaryCampCargoV1);
});

test('V4 refuses free Wolf charges, dropped contacts and downgrade through ordinary writes or imports', () => {
  const before = atCamp(), c = campaign(before);
  const free = clone(before), snapshot = free.planetaryExpeditionsV1.active.checkpoint.snapshot;
  snapshot.checkpoint.arsenal.slots[0].charges++;
  snapshot.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint));
  assert.equal(api.writeSaveWithStatus(free, c.storage, KEY).failure, 'save-conflict');
  const dropped = clone(before), point = dropped.planetaryExpeditionsV1.active.checkpoint.snapshot;
  point.checkpoint.enemies.pop(); point.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(point.checkpoint));
  assert.equal(api.parseSaveImport(JSON.stringify(dropped)).save, null);
  const downgrade = clone(before); downgrade.planetaryExpeditionsV1.version = 3;
  assert.equal(api.parseSaveImport(JSON.stringify(downgrade)).save, null);
  assert.equal(api.writeSaveWithStatus({ ...before, planetaryExpeditionsV1: undefined }, c.storage, KEY).failure, 'invalid-save');
  assert.deepEqual(api.loadSaveWithStatus(c.storage, KEY).save.planetaryExpeditionsV1, before.planetaryExpeditionsV1);
});

test('V4 abandoned return preserves the depot and exact contact receipt, loses carried doses once, then revisits the same individuals', () => {
  const c = campaign(atCamp()); c.write(transfer(c.save, 'withdraw', C, 1));
  const before = clone(c.save), n = native(c); n.restore();
  const result = api.resultFor(n.game, n.mission, 'hunter', 'abandoned');
  const settled = api.settlePlanetaryExpeditionV4(before.planetaryExpeditionsV1, OWNER, n.identity.runId, result);
  assert.equal(settled.accepted, true, settled.message);
  const cargo = api.settlePlanetaryCampCargoV1(before, settled.state, result);
  assert.equal(cargo.accepted, true, cargo.message); c.write(cargo.save);
  const closed = clone(c.save), replay = api.settlePlanetaryCampCargoV1(closed, closed.planetaryExpeditionsV1, result);
  assert.equal(replay.accepted, true); assert.equal(replay.repeated, true);
  assert.deepEqual(closed.planetaryCampCargoV1.camps, before.planetaryCampCargoV1.camps);
  assert.deepEqual(closed.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(closed.planetaryExpeditionsV1.lastReturn.planetaryEncounterReportV4, result.planetaryEncounterReportV4);
  c.write(begin(closed, 4, amounts()));
  assert.deepEqual(c.save.planetaryExpeditionsV1.active.encountersAtDeparture.map(contact => contact.actorId),
    before.planetaryExpeditionsV1.active.encountersAtDeparture.map(contact => contact.actorId));
  assert.deepEqual(c.save.planetaryCampCargoV1.camps, closed.planetaryCampCargoV1.camps);
});
