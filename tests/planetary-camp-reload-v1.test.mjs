import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// The historical camp and gear ownership below are explicit fixtures. After
// departure, actual native inputs make the checkpoint and physical extraction.
// Only this in-memory bundle exposes private engine helpers.
const sourceUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, captureCheckpoint, persistencePayloadFor, resultFor,
  activateGearSlot, deserializeActiveHuntCheckpoint, restoreCheckpoint };
export { createTrackMark } from './systems/huntSystems';
export { defaultSave, normalizeSave, parseSaveImport, exportSave, writeSaveWithStatus, loadSaveWithStatus, reconcileSaveWrite } from './save';
export { MISSION_BY_ID } from './data';
export { campaignFieldSupplyStateV3 } from './fieldSupplyCampaignV3';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryExpeditionV3';
export * from './systems/planetaryRegionsV2';
export * from './systems/planetaryFaunaV3';
export * from './systems/planetaryCampCargoV1';
export * from './systems/planetaryPersistenceV1';
export * from './systems/fieldSupplyV3';
export { activeHuntSnapshotChecksum } from './systems/activeHuntSave';
`, resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(sourceUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.module.css': 'empty' },
  external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} }, seededMath = Object.create(Math);
let seed = 0x3111210;
seededMath.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
new Function('module', 'exports', 'require', 'document', 'navigator', 'Math', compiled.outputFiles[0].text)(
  mod, mod.exports, createRequire(import.meta.url), { hidden: false, hasFocus: () => true }, { getGamepads: () => [] }, seededMath);
const api = mod.exports;
const OWNER = '2026-12-11T09:00:00.000Z', BODY = 'planet-oseris-ii', REGION = BODY + '-region-1';
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const amounts = (s = 0, c = 0) => ({ [S]: s, [C]: c });
const copy = value => JSON.parse(JSON.stringify(value));

function historicalCamp(save) {
  const journal = api.emptyPlanetaryExpeditionsV3(save.createdAt);
  journal.bodies[BODY] = { bodyId: BODY, claimedCacheRegionIds: [REGION],
    regions: Object.fromEntries(api.planetaryRegionsV2(BODY).map(region =>
      [region.id, api.planetaryRegionProgressV3(undefined, region.id)])) };
  journal.bodies[BODY].regions[REGION] = { ...journal.bodies[BODY].regions[REGION],
    visited: true, campEstablished: true, visits: 1, extractions: 1, environmentSeconds: 30,
    lastOutcome: 'success', completedRouteIds: ['low'],
    discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => api.planetaryRegionSiteV2(REGION, suffix)) };
  assert.ok(api.normalizePlanetaryExpeditionsV3(journal, save.createdAt), 'declared historical camp must satisfy production normalization');
  return journal;
}
function initial({ stock = true, upgrade = 0, established = true } = {}) {
  let save = api.defaultSave(OWNER);
  save = { ...save, loadout: { ...save.loadout, gearIds: [S, C] }, inventory: { ...save.inventory,
    unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, S, C])],
    gearUpgrades: { ...save.inventory.gearUpgrades, [S]: upgrade, [C]: upgrade } } };
  if (stock) {
    const initialized = api.campaignFieldSupplyStateV3(save);
    assert.equal(initialized.ok, true, initialized.message);
    save.fieldSupplyV3 = initialized.state;
  }
  if (established) save.planetaryExpeditionsV1 = historicalCamp(save);
  return save;
}
function start(save, selection = amounts(), routeId = 'low') {
  const result = api.beginPlanetaryExpeditionV3(save.planetaryExpeditionsV1, save.createdAt,
    { bodyId: BODY, regionId: REGION, routeId,
      insertionSiteId: save.planetaryExpeditionsV1?.bodies[BODY]?.regions[REGION]?.campEstablished ? 'camp' : 'landing' });
  assert.equal(result.accepted, true, result.message);
  const cargo = api.preparePlanetaryCampCargoDepartureV1(save, result.state, selection);
  assert.equal(cargo.accepted, true, cargo.message);
  return cargo.save;
}
function memory() {
  const data = new Map(), key = 'planetary-camp-reload-v1';
  let fault = null, unreadable = false, writes = 0;
  return { data, get writes() { return writes; },
    fail(mode) { fault = mode; }, readable() { unreadable = false; },
    get length() { return data.size; }, key: index => [...data.keys()][index] ?? null,
    getItem(name) { if (name === key && unreadable) throw Error('unconfirmed primary readback'); return data.get(name) ?? null; },
    setItem(name, value) {
      if (name === key && fault === 'before-write') { fault = null; throw Error('refused before primary write'); }
      data.set(name, String(value));
      if (name === key) { writes++; if (fault === 'after-write') { fault = null; unreadable = true; } }
    },
    removeItem: name => data.delete(name), clear: () => data.clear(),
  };
}
const KEY = 'planetary-camp-reload-v1';
function campaign(seedSave) {
  const storage = memory(); let save;
  function write(candidate) {
    const result = api.writeSaveWithStatus(candidate, storage, KEY);
    assert.equal(result.persisted, true, `real writer: ${result.failure}`);
    assert.equal(result.failure, null); save = result.save;
    const loaded = api.loadSaveWithStatus(storage, KEY);
    assert.equal(loaded.loaded, true, loaded.failure);
    assert.deepEqual(loaded.save.planetaryCampCargoV1, save.planetaryCampCargoV1);
    assert.deepEqual(loaded.save.fieldSupplyV3, save.fieldSupplyV3);
    return save;
  }
  write(seedSave);
  return { storage, get save() { return save; }, write };
}
function command(save, direction = 'deposit', gearId = S, quantity = 1) {
  const cargo = save.planetaryCampCargoV1;
  return { runId: cargo.active.runId, expectedRevision: cargo.revision, direction, gearId, quantity };
}
function transferred(save, direction = 'deposit', gearId = S, quantity = 1) {
  const result = api.transferPlanetaryCampCargoV1(save, command(save, direction, gearId, quantity));
  assert.equal(result.accepted, true, result.message);
  return result.save;
}

function native(c, routeId = 'low', selection = amounts(3, 2)) {
  c.write(start(c.save, selection, routeId));
  const departure = c.save, identity = api.planetaryExpeditionIdentityV3(departure.planetaryExpeditionsV1.active);
  const level = api.buildPlanetaryExpeditionLevelV3(departure.planetaryExpeditionsV1.active);
  const mission = api.planetaryExpeditionMissionV3(departure.planetaryExpeditionsV1.active,
    api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  let game = api.makeGameState(mission, departure.loadout, departure.inventory, 'hunter', departure.appearance,
    false, false, 7, departure.exploration, undefined, identity.runId, undefined, level);
  game.planetarySceneV3 = identity;
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const results = [];
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  const frame = () => api.stepGame(game, mission, departure.loadout, departure.inventory, departure.appearance,
    'hunter', input, 1 / 60, result => results.push(result));
  const press = action => { input.pressed.add(action); frame(); };
  const wait = (seconds, predicate = () => false) => { neutral(); for (let i = 0; i < Math.ceil(seconds * 60) && !predicate(); i++) frame(); };
  function walk(target, floor = level.world.floorY) {
    neutral(); let stalled = 0;
    for (let i = 0; i < 1800; i++) {
      const d = target - game.player.x - game.player.width / 2;
      input.keyboardHeld.delete('left'); input.keyboardHeld.delete('right');
      if (Math.abs(d) > 6) input.keyboardHeld.add(d > 0 ? 'right' : 'left');
      if (stalled > 12 && game.player.grounded) { input.pressed.add('jump'); stalled = 0; }
      const x = game.player.x; frame();
      stalled = Math.abs(game.player.x - x) < .1 && Math.abs(d) > 6 ? stalled + 1 : 0;
      assert.ok(game.player.health > 0, 'native pilot stays alive');
      if (Math.abs(d) <= 6 && Math.abs(game.player.velocityX) < 6 && game.player.grounded &&
        Math.abs(game.player.y + game.player.height - floor) < 2) { neutral(); return; }
    }
    assert.fail(`unreached native camp path at ${target}: ${game.player.x},${game.player.y}`);
  }
  function checkpoint() {
    neutral(); if (!game.paused) press('pause');
    assert.equal(game.paused, true);
    const payload = api.persistencePayloadFor(game); assert.ok(payload, 'native V3 payload exists');
    const saved = api.checkpointPlanetaryExpeditionV3(c.save.planetaryExpeditionsV1, OWNER, identity.runId, payload);
    assert.equal(saved.accepted, true, saved.message);
    c.write({ ...c.save, planetaryExpeditionsV1: saved.state });
    return payload;
  }
  function toCamp() {
    walk(level.authoredScene.objectives[0].sites[0].x);
    const camp = level.authoredScene.objectives[1]; walk(camp.sites[0].x);
    wait(camp.sites[0].holdSeconds + 1, () => game.completedObjectives.has(camp.id));
    assert.equal(game.completedObjectives.has(camp.id), true); checkpoint();
  }
  function returnDraft(outcome = 'abandoned', result = api.resultFor(game, mission, 'hunter', outcome)) {
    const journal = api.settlePlanetaryExpeditionV3(c.save.planetaryExpeditionsV1, OWNER, identity.runId, result);
    assert.equal(journal.accepted, true, journal.message);
    const cargo = api.settlePlanetaryCampCargoV1(c.save, journal.state, result);
    assert.equal(cargo.accepted, true, cargo.message);
    return { result, journal: journal.state, cargo };
  }
  function extract() {
    if (game.paused) press('pause');
    for (const objective of level.authoredScene.objectives.slice(2)) {
      assert.equal(identity.routeId, 'low', 'this native extraction recipe is deliberately the low route');
      walk(objective.sites[0].x, objective.sites[0].y);
      if (objective.action === 'scan') { wait(8, () => game.player.scanCooldown <= 0); press('scan'); }
      else press('interact');
      assert.equal(game.completedObjectives.has(objective.id), true, objective.id);
    }
    assert.equal(game.phase, 'extraction'); walk(level.world.extraction.x);
    for (let i = 0; i < 1500 && !results.length; i++) { if (i % 60 === 0) input.pressed.add('interact'); frame(); }
    assert.equal(results.length, 1); assert.equal(results[0].outcome, 'success');
    assert.equal(game.dropShip.phase, 'complete');
    return returnDraft('success', results[0]);
  }
  function resumeConfirmed() {
    const snapshot = c.save.planetaryExpeditionsV1.active.checkpoint.snapshot;
    const decoded = api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, identity);
    assert.ok(decoded, 'the full native codec accepts the confirmed service checkpoint');
    const fresh = api.makeGameState(mission, departure.loadout, departure.inventory, 'hunter', departure.appearance,
      false, false, 7, departure.exploration, undefined, identity.runId, undefined, level);
    fresh.planetarySceneV3 = identity;
    game = api.restoreCheckpoint(fresh, decoded.checkpoint, 'resume');
    assert.equal(game.paused, true, 'the service resumes into the existing pause');
    return game;
  }
  return { c, get game() { return game; }, level, mission, identity, departure, input, frame, press, wait, walk,
    checkpoint, toCamp, returnDraft, extract, resumeConfirmed };
}

// These two historical footprint fixtures isolate service accounting. They
// are registered before the reload; the actual Wolf contact command, hold time,
// arsenal debit, checkpoint, writer and restored use are all production paths.
function track(n, suffix, offset = 30) {
  const game = n.game, owner = game.enemies[0];
  game.tracks.push({ ...api.createTrackMark({ id: `camp-wolf-trace-${suffix}`, sourceId: owner.id,
    position: { x: game.player.x + game.player.width / 2 + offset, y: game.world.floorY }, facing: 1,
    velocityX: 120, elapsedSeconds: game.elapsed,
    surface: { id: 'camp-wolf-track-bed', x: 0, y: game.world.floorY, width: game.world.width, height: 24,
      material: 'mud', footprintPersistenceSeconds: 100, scentRetention: 1, movementMultiplier: 1, baseNoise: .1, mudDepth: .4 },
    mud: { coating: .2, wetness: .3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }),
    ownerId: owner.id, ownerLabel: 'Piste historique locale de contrôle', ownerSpecies: 'beast', strideIndex: 1 });
}
function runNativeWolf(n, slotIndex = 0) {
  if (n.game.paused) n.press('pause');
  const previous = n.game.arsenal.slots[slotIndex].charges;
  api.activateGearSlot(n.game, slotIndex);
  assert.ok(n.game.fieldGadgetsV1?.operation, n.game.message);
  n.wait(3, () => !n.game.fieldGadgetsV1.operation);
  assert.equal(n.game.fieldGadgetsV1.operation, null);
  assert.equal(n.game.arsenal.slots[slotIndex].charges, previous - 1, 'real Wolf contact spends a native charge');
  n.wait(4); n.checkpoint();
}
let savedNativeCamp;
function atCamp() {
  if (!savedNativeCamp) {
    const c = campaign(initial()), n = native(c); n.toCamp();
    track(n, 'initial'); runNativeWolf(n);
    c.write(transferred(c.save, 'deposit', S, 2));
    c.write(transferred(c.save, 'deposit', C, 1));
    savedNativeCamp = copy(c.save);
  }
  return copy(savedNativeCamp);
}
function alteredPoint(save, mutate) {
  const changed = copy(save), snapshot = changed.planetaryExpeditionsV1.active.checkpoint.snapshot;
  mutate(snapshot.checkpoint);
  snapshot.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint));
  return changed;
}
function assertNoServiceEffect(before, after, gearId = S) {
  const expected = copy(before.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint);
  const slot = expected.arsenal.slots.find(slot => slot.gearId === gearId);
  slot.charges++;
  assert.deepEqual(after.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint, expected,
    'only one matching arsenal charge changes in the entire native checkpoint');
  assert.equal(after.planetaryExpeditionsV1.active.checkpoint.elapsed, before.planetaryExpeditionsV1.active.checkpoint.elapsed);
  assert.deepEqual(after.planetaryExpeditionsV1.bodies, before.planetaryExpeditionsV1.bodies);
  assert.deepEqual(after.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(after.inventory, before.inventory); assert.deepEqual(after.loadout, before.loadout);
  assert.deepEqual(after.planetaryCampCargoV1.active, before.planetaryCampCargoV1.active);
}

test('camp reload quotes the real worn native tools and never replenishes merely by reading', () => {
  const save = atCamp(), before = JSON.stringify(save), access = api.planetaryCampReloadAccessV1(save);
  assert.equal(access.allowed, true, access.reason);
  assert.deepEqual(access.charges, amounts(2, 2)); assert.deepEqual(access.maxCharges, amounts(3, 2));
  assert.deepEqual(access.reloadLimits, amounts(1)); assert.deepEqual(access.slotIndexes, { [S]: 0, [C]: 1 });
  assert.match(access.reasons[C], /toutes ses charges/);
  assert.equal(JSON.stringify(save), before);
  const empty = api.planetaryCampReloadAccessV1(initial());
  assert.equal(empty.allowed, false); assert.deepEqual(empty.reloadLimits, amounts());
});

test('one stored dose becomes one native tool charge in one exact confirmed save', () => {
  const before = atCamp(), original = copy(before), request = command(before, 'reload');
  const result = api.transferPlanetaryCampCargoV1(before, request);
  assert.equal(result.accepted, true, result.message); assert.deepEqual(before, original);
  const after = result.save;
  assertNoServiceEffect(before, after);
  assert.equal(after.planetaryCampCargoV1.camps[REGION].supplies[S], before.planetaryCampCargoV1.camps[REGION].supplies[S] - 1);
  assert.deepEqual(after.planetaryCampCargoV1.lastOperation.command, request);
  assert.equal(after.planetaryCampCargoV1.revision, before.planetaryCampCargoV1.revision + 1);
  assert.equal(api.keepsPlanetaryCampCargoV1(before, after), true);
  const c = campaign(before); c.write(after);
  const reloaded = api.loadSaveWithStatus(c.storage, KEY); assert.equal(reloaded.loaded, true);
  assertNoServiceEffect(before, reloaded.save);
  const parsed = api.parseSaveImport(api.exportSave(c.save)); assert.ok(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.planetaryCampCargoV1, after.planetaryCampCargoV1);
  const replay = api.transferPlanetaryCampCargoV1(c.save, request);
  assert.equal(replay.accepted, true); assert.equal(replay.repeated, true);
  assert.deepEqual(replay.save, c.save);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, command(c.save, 'reload')).accepted, false, 'a full tool takes no second dose');
});

test('dissolvant opens only its own stored dose and leaves the trace tool unchanged', () => {
  // Declared imported fixture: a native cleaner charge had been used before
  // this isolated writer session. The source checkpoint is fully decoded.
  const before = alteredPoint(atCamp(), point => { point.arsenal.slots[1].charges--; });
  const c = campaign(before), access = api.planetaryCampReloadAccessV1(c.save);
  assert.equal(access.reloadLimits[C], 1); assert.equal(access.slotIndexes[C], 1);
  c.write(transferred(c.save, 'reload', C));
  assertNoServiceEffect(before, c.save, C);
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[C], 0);
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[S], before.planetaryCampCargoV1.camps[REGION].supplies[S]);
});

test('reload refuses full, unequipped, locked, empty, stale, foreign and non-unit commands', () => {
  const save = atCamp();
  for (const patch of [{ quantity: 0 }, { quantity: 2 }, { quantity: .5 }, { quantity: NaN },
    { gearId: 'snare' }, { gearId: C }, { runId: 'foreign-run' }, { expectedRevision: 0 }, { extra: true }]) {
    const request = { ...command(save, 'reload'), ...patch };
    assert.equal(api.transferPlanetaryCampCargoV1(save, request).accepted, false, JSON.stringify(patch));
  }
  const unequipped = copy(save); unequipped.loadout.gearIds[0] = 'motion-sensor';
  assert.equal(api.planetaryCampReloadAccessV1(unequipped).reloadLimits[S], 0);
  assert.equal(api.transferPlanetaryCampCargoV1(unequipped, command(unequipped, 'reload')).accepted, false);
  const locked = copy(save); locked.inventory.unlockedGearIds = locked.inventory.unlockedGearIds.filter(id => id !== S);
  assert.equal(api.transferPlanetaryCampCargoV1(locked, command(locked, 'reload')).accepted, false);
  const empty = transferred(save, 'withdraw', S, 2);
  assert.equal(api.planetaryCampReloadAccessV1(empty).reloadLimits[S], 0);
  assert.equal(api.transferPlanetaryCampCargoV1(empty, command(empty, 'reload')).accepted, false,
    'carried sealed doses are not silently consumed when the camp is empty');
});

test('reload requires the actual camp support and free hands, preserving every refused candidate', () => {
  const save = atCamp();
  const mutations = [
    point => { point.player.x += 400; }, point => { point.player.y -= 200; },
    point => { point.player.grounded = false; }, point => { point.player.climbing = true; },
    point => { point.player.health = 0; }, point => { point.player.aiming = true; },
    point => { point.player.weaponChargeSeconds = .1; }, point => { point.player.weaponCooldown = .1; },
    point => { point.player.medicompTreatment = { phase: 'preparation', remainingSeconds: .1, interrupted: false }; },
    point => { point.arsenal.slots[0].cooldownRemainingSeconds = .1; },
  ];
  for (const mutate of mutations) {
    const blocked = alteredPoint(save, mutate), bytes = JSON.stringify(blocked);
    assert.equal(api.planetaryCampReloadAccessV1(blocked).reloadLimits[S], 0);
    assert.equal(api.transferPlanetaryCampCargoV1(blocked, command(blocked, 'reload')).accepted, false);
    assert.equal(JSON.stringify(blocked), bytes);
  }
});

test('a real Wolf manipulation paused at the camp blocks reload without cancelling or completing it', () => {
  const c = campaign(initial()), n = native(c); n.toCamp();
  c.write(transferred(c.save, 'deposit', S, 2));
  track(n, 'busy-hands'); n.press('pause');
  api.activateGearSlot(n.game, 0);
  assert.ok(n.game.fieldGadgetsV1.operation, n.game.message);
  n.checkpoint();
  const before = copy(c.save), operation = copy(n.game.fieldGadgetsV1.operation);
  assert.ok(before.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint.fieldGadgetsV1.operation);
  const access = api.planetaryCampReloadAccessV1(before);
  assert.equal(access.allowed, false); assert.match(access.reason, /Termine la manipulation/);
  assert.equal(api.transferPlanetaryCampCargoV1(before, command(before, 'reload')).accepted, false);
  assert.deepEqual(c.save, before); assert.deepEqual(n.game.fieldGadgetsV1.operation, operation);
});

test('the ordinary writer rejects a free recharge, wrong tool, excess debit and collateral native mutation', () => {
  const before = atCamp(), c = campaign(before), good = transferred(before, 'reload');
  const candidates = [
    alteredPoint(before, point => { point.arsenal.slots[0].charges++; }),
    alteredPoint(good, point => { point.arsenal.slots[0].charges--; point.arsenal.slots[1].charges--; }),
    alteredPoint(good, point => { point.player.energy = Math.max(0, point.player.energy - 1); }),
    copy(good), copy(good), copy(good), copy(good),
  ];
  candidates[3].planetaryCampCargoV1.camps[REGION].supplies[S]++;
  candidates[4].planetaryCampCargoV1.camps[REGION].supplies[S]--;
  candidates[5].planetaryCampCargoV1.active.carried[S]--;
  candidates[6].loadout.gearIds[0] = 'motion-sensor';
  for (const candidate of candidates) {
    assert.equal(api.keepsPlanetaryCampCargoV1(before, candidate), false);
    const bytes = c.storage.data.get(KEY), refused = api.writeSaveWithStatus(candidate, c.storage, KEY);
    assert.equal(refused.persisted, false); assert.equal(c.storage.data.get(KEY), bytes);
  }
  c.write(good);
  const later = transferred(c.save, 'withdraw', C);
  c.write(later);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, command(before, 'reload')).accepted, false,
    'a reload receipt cannot replay after another depot operation');
});

for (const mode of ['before-write', 'after-write']) test(`reload preserves its exact pending dose and native charge after ${mode}`, () => {
  const before = atCamp(), c = campaign(before), request = command(before, 'reload'), candidate = transferred(before, 'reload');
  const pending = { pending: null }, key = Object.values(request).join(':'), store = c.storage;
  const ports = { ownerCreatedAt: OWNER, write: next => api.writeSaveWithStatus(next, store, KEY),
    reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, store, KEY) };
  const bytesBefore = store.data.get(KEY), writesBefore = store.writes; store.fail(mode);
  const refused = api.commitPlanetaryWriteV1(pending, key, candidate, ports);
  assert.equal(refused.confirmed, false); assert.ok(pending.pending);
  assert.equal(store.data.get(KEY) === bytesBefore, mode === 'before-write');
  const held = pending.pending, heldBytes = JSON.stringify(held.candidate);
  assert.equal(api.commitPlanetaryWriteV1(pending, key + ':other', before, ports).confirmed, false);
  assert.equal(JSON.stringify(pending.pending.candidate), heldBytes);
  store.readable();
  const confirmed = api.commitPlanetaryWriteV1(pending, key, before, ports);
  assert.equal(confirmed.confirmed, true, confirmed.failure); assert.equal(pending.pending, null);
  assert.equal(store.writes, writesBefore + 1);
  assertNoServiceEffect(before, confirmed.save);
  assert.deepEqual(confirmed.save.planetaryCampCargoV1, candidate.planetaryCampCargoV1);
  const replay = api.transferPlanetaryCampCargoV1(confirmed.save, request);
  assert.equal(replay.repeated, true); assert.deepEqual(replay.save, confirmed.save);
});

test('a confirmed reload restores natively and its added charge is actually spent by a Wolf contact', () => {
  const c = campaign(initial()), n = native(c); n.toCamp();
  track(n, 'before-reload'); track(n, 'after-reload', 50);
  runNativeWolf(n);
  c.write(transferred(c.save, 'deposit', S, 2));
  const before = c.save, request = command(before, 'reload');
  c.write(transferred(c.save, 'reload')); assertNoServiceEffect(before, c.save);
  const sourcePoint = copy(c.save.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint);
  n.resumeConfirmed();
  assert.equal(n.game.arsenal.slots[0].charges, 3);
  assert.deepEqual(n.game.arsenal, sourcePoint.arsenal);
  assert.equal(n.game.elapsed, sourcePoint.elapsed);
  assert.equal(n.game.player.health, sourcePoint.player.health);
  const stored = c.save.planetaryCampCargoV1.camps[REGION].supplies[S];
  n.press('pause'); n.wait(46); // Let the previous calibration expire through the real clock.
  assert.equal(n.game.fieldGadgetsV1.sample, null);
  runNativeWolf(n);
  assert.equal(n.game.arsenal.slots[0].charges, 2);
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[S], stored);
  const replay = api.transferPlanetaryCampCargoV1(c.save, request);
  assert.equal(replay.repeated, true); assert.deepEqual(replay.save, c.save, 'receipt replay cannot refill a charge spent since then');
  n.resumeConfirmed(); assert.equal(n.game.arsenal.slots[0].charges, 2);
  const ending = n.returnDraft(); c.write(ending.cargo.save);
  assert.equal(c.save.planetaryCampCargoV1.active, null);
  assert.equal(c.save.planetaryCampCargoV1.camps[REGION].supplies[S], stored);
  assert.equal(c.save.fieldSupplyV3.supplies[S], 0, 'abandon grants no credit for opened or still-carried doses');
});
