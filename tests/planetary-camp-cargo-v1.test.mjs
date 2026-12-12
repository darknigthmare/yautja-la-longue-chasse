import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import ts from 'typescript';

// The historical camp and gear ownership below are explicit fixtures. After
// departure, actual native inputs make the checkpoint and physical extraction.
// Only this in-memory bundle exposes private engine helpers.
const sourceUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, captureCheckpoint, persistencePayloadFor, resultFor };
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
// Invoke the campaign's actual transfer callback, with only its React state
// boundary supplied. The reducer, pending-candidate writer and readback are real.
const rootSource = ts.createSourceFile('GameClient.tsx',
  await readFile(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const rootTransfers = [];
function findRootTransfer(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(rootSource) === 'transferPlanetaryCampV1')
    rootTransfers.push(ts.transpileModule(`(${node.initializer.getText(rootSource)})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText);
  ts.forEachChild(node, findRootTransfer);
}
findRootTransfer(rootSource);
assert.equal(rootTransfers.length, 1, 'exactly one real campaign transfer callback must be exercised');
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
  save = { ...save, inventory: { ...save.inventory,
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
  const data = new Map(), key = 'planetary-camp-cargo-v1';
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
const KEY = 'planetary-camp-cargo-v1';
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
function rootTransfer(c) {
  const saveRef = { current: c.save }, state = { pending: null };
  const commits = [], outcomes = [], reducerCommands = [], messages = [];
  const env = {
    planetarySceneOpenV1: true, settingsOpen: false, archiveTransferBusy: false,
    archiveRecoveryIssue: null, campaignSaveBusy: false, temporalDecisionOpen: false,
    saveRef, planetaryWriteStateRefV1: { current: state }, setToast: message => messages.push(message),
    transferPlanetaryCampCargoV1: (save, request) => {
      reducerCommands.push(request); return api.transferPlanetaryCampCargoV1(save, request);
    },
    commitPlanetaryCampaignV1: (key, candidate) => {
      commits.push({ key, candidate });
      const outcome = api.commitPlanetaryWriteV1(state, key, candidate, {
        ownerCreatedAt: OWNER,
        write: next => api.writeSaveWithStatus(next, c.storage, KEY),
        reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, c.storage, KEY),
      });
      outcomes.push(outcome);
      if (!outcome.confirmed) return false;
      saveRef.current = outcome.save; return true;
    },
  };
  const transfer = new Function(...Object.keys(env), `return ${rootTransfers[0]}`)(...Object.values(env));
  return { transfer, state, commits, outcomes, reducerCommands, messages, get save() { return saveRef.current; } };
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
function owned(save) {
  const cargo = save.planetaryCampCargoV1;
  return Object.fromEntries([S, C].map(k => [k, (save.fieldSupplyV3?.supplies[k] ?? 0) + (cargo?.active?.carried[k] ?? 0)
    + Object.values(cargo?.camps ?? {}).reduce((sum, store) => sum + store.supplies[k], 0)]));
}

function native(c, routeId = 'low', selection = amounts(3, 2)) {
  c.write(start(c.save, selection, routeId));
  const departure = c.save, identity = api.planetaryExpeditionIdentityV3(departure.planetaryExpeditionsV1.active);
  const level = api.buildPlanetaryExpeditionLevelV3(departure.planetaryExpeditionsV1.active);
  const mission = api.planetaryExpeditionMissionV3(departure.planetaryExpeditionsV1.active,
    api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  const game = api.makeGameState(mission, departure.loadout, departure.inventory, 'hunter', departure.appearance,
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
  return { c, game, level, mission, identity, departure, input, frame, press, walk, checkpoint, toCamp, returnDraft, extract };
}

let savedNativeCamp;
function atCamp() {
  if (!savedNativeCamp) { const c = campaign(initial()); const n = native(c); n.toCamp(); savedNativeCamp = copy(c.save); }
  return copy(savedNativeCamp);
}
function alteredPlayer(save, patch) {
  const changed = copy(save), snapshot = changed.planetaryExpeditionsV1.active.checkpoint.snapshot;
  Object.assign(snapshot.checkpoint.player, patch);
  snapshot.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint));
  return changed;
}

test('cargo reader is strict, bounded and owner-bound; defensive save inspection never migrates stock', () => {
  const empty = api.readPlanetaryCampCargoV1(undefined, OWNER);
  assert.deepEqual(empty, { version: 1, ownerCreatedAt: OWNER, revision: 0, camps: {}, active: null, lastOperation: null });
  for (const raw of [null, {}, [], { ...empty, version: 2 }, { ...empty, ownerCreatedAt: 'foreign' },
    { ...empty, extra: true }, { ...empty, revision: -1 }, { ...empty, revision: 1 },
    { ...empty, camps: { unknown: { bodyId: BODY, regionId: 'unknown', supplies: amounts() } } },
    { ...empty, camps: Object.fromEntries(Array.from({ length: 121 }, (_, i) => [`camp-${i}`, {}])) }])
    assert.equal(api.readPlanetaryCampCargoV1(raw, OWNER), null);
  for (const raw of [null, [], 7, { planetaryCampCargoV1: empty },
    { createdAt: OWNER, planetaryCampCargoV1: empty }, { createdAt: OWNER, inventory: {}, settings: {}, planetaryCampCargoV1: empty }]) {
    assert.doesNotThrow(() => api.validatePlanetaryCampCargoSaveV1(raw));
    assert.equal(api.validatePlanetaryCampCargoSaveV1(raw), false);
  }
  const legacy = initial({ stock: false }), before = JSON.stringify(legacy);
  assert.equal(api.validatePlanetaryCampCargoSaveV1(legacy), true);
  api.planetaryCampCargoAccessV1(legacy);
  assert.equal(JSON.stringify(legacy), before); assert.equal(legacy.fieldSupplyV3, undefined);
});

test('zero cargo departs without a supply ledger; positive and partial requests cannot mint one', () => {
  const save = initial({ stock: false }), journal = api.beginPlanetaryExpeditionV3(save.planetaryExpeditionsV1, OWNER,
    { bodyId: BODY, regionId: REGION, routeId: 'low', insertionSiteId: 'camp' }).state;
  const empty = api.preparePlanetaryCampCargoDepartureV1(save, journal);
  assert.equal(empty.accepted, true, empty.message); assert.equal(empty.save.fieldSupplyV3, undefined);
  assert.deepEqual(empty.save.planetaryCampCargoV1.active.carried, amounts());
  for (const selection of [amounts(1), { [S]: 1 }, { [S]: 0 }, amounts(-1), amounts(1.5), amounts(6), null])
    assert.equal(api.preparePlanetaryCampCargoDepartureV1(save, journal, selection).accepted, false);
  assert.equal(save.planetaryCampCargoV1, undefined);
  const c = campaign(save); c.write(empty.save);
  assert.equal(api.loadSaveWithStatus(c.storage, KEY).save.fieldSupplyV3, undefined);
});

test('departure debits owned doses once and keeps native equipment and the V3 journal contract', () => {
  const original = initial(), before = copy(original), started = start(original, amounts(2, 1));
  assert.deepEqual(started.fieldSupplyV3.supplies, amounts(1, 1));
  assert.equal(started.fieldSupplyV3.revision, original.fieldSupplyV3.revision + 1);
  assert.deepEqual(started.planetaryCampCargoV1.active.carried, amounts(2, 1));
  assert.deepEqual(started.inventory, before.inventory); assert.deepEqual(started.loadout, before.loadout);
  assert.deepEqual(original, before); assert.equal(started.planetaryExpeditionsV1.version, 3);
  assert.deepEqual(owned(started), before.fieldSupplyV3.supplies);
  const repeat = api.preparePlanetaryCampCargoDepartureV1(started, started.planetaryExpeditionsV1, amounts(2, 1));
  assert.equal(repeat.accepted, true); assert.equal(repeat.repeated, true); assert.deepEqual(repeat.save, started);
  assert.equal(api.preparePlanetaryCampCargoDepartureV1(started, started.planetaryExpeditionsV1, amounts(1, 1)).accepted, false);
  const c = campaign(original); c.write(started);
  const parsed = api.parseSaveImport(api.exportSave(c.save)); assert.ok(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.planetaryCampCargoV1, started.planetaryCampCargoV1);
  for (const mutate of [s => { s.inventory.unlockedGearIds = s.inventory.unlockedGearIds.filter(k => k !== S); },
    s => { s.fieldSupplyV3.ownerCreatedAt = 'foreign'; }, s => { s.fieldSupplyV3.supplies[S] = 0; }]) {
    const bad = copy(original); mutate(bad);
    assert.equal(api.preparePlanetaryCampCargoDepartureV1(bad, started.planetaryExpeditionsV1, amounts(2, 1)).accepted, false);
  }
});

test('legacy regional runs and an already leased Wolf case cannot acquire cargo halfway', () => {
  const save = initial(), journal = api.beginPlanetaryExpeditionV3(save.planetaryExpeditionsV1, OWNER,
    { bodyId: BODY, regionId: REGION, routeId: 'low' }).state;
  const legacy = { ...save, planetaryExpeditionsV1: journal };
  assert.equal(api.preparePlanetaryCampCargoDepartureV1(legacy, journal).accepted, false);
  assert.equal(api.planetaryCampCargoAccessV1(legacy).allowed, false);
  const regular = api.startFieldSupplySortieV3(save.fieldSupplyV3, { ownerCreatedAt: OWNER, runId: 'regular-hunt',
    missionId: 'jungle-vey', expectedRevision: save.fieldSupplyV3.revision,
    slots: [{ slotIndex: 0, gearId: S, maxCharges: 3 }] });
  assert.equal(regular.ok, true, regular.message);
  assert.equal(api.preparePlanetaryCampCargoDepartureV1({ ...save, fieldSupplyV3: regular.state }, journal).accepted, false);
  assert.equal(api.keepsPlanetaryCampCargoV1(save, legacy), true, 'unchanged legacy schemas stay outside this extension');
});

test('a real grounded camp checkpoint grants access; stale position, height, air and unconfirmed camp do not', () => {
  const save = atCamp(), access = api.planetaryCampCargoAccessV1(save);
  assert.equal(access.allowed, true, access.reason); assert.deepEqual(access.position, { x: 790, y: 624 });
  assert.deepEqual(access.depositLimits, amounts(3, 2)); assert.deepEqual(access.withdrawLimits, amounts());
  for (const patch of [{ x: 900 }, { y: 420 }, { grounded: false }, { climbing: true }, { health: 0 }]) {
    const changed = alteredPlayer(save, patch);
    assert.equal(api.planetaryCampCargoAccessV1(changed).allowed, false, JSON.stringify(patch));
    assert.equal(api.transferPlanetaryCampCargoV1(changed, command(changed)).accepted, false);
  }
  const absent = copy(save); absent.planetaryExpeditionsV1.active.checkpoint = null;
  assert.equal(api.planetaryCampCargoAccessV1(absent).allowed, false);
  const bad = copy(save); bad.planetaryExpeditionsV1.bodies[BODY].regions[REGION].campEstablished = false;
  assert.equal(api.planetaryCampCargoAccessV1(bad).allowed, false);
  const nativePoint = save.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint;
  assert.equal(nativePoint.player.grounded, true); assert.ok(nativePoint.player.health > 0);
});

test('deposit and withdrawal conserve all doses, never change the native checkpoint and reject stale double clicks', () => {
  const before = atCamp(), request = command(before, 'deposit', S, 2);
  const result = api.transferPlanetaryCampCargoV1(before, request); assert.equal(result.accepted, true, result.message);
  const deposited = result.save;
  assert.deepEqual(deposited.planetaryCampCargoV1.camps[REGION].supplies, amounts(2));
  assert.deepEqual(deposited.planetaryCampCargoV1.active.carried, amounts(1, 2));
  assert.deepEqual(owned(deposited), owned(before)); assert.deepEqual(deposited.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(deposited.planetaryExpeditionsV1, before.planetaryExpeditionsV1);
  const repeated = api.transferPlanetaryCampCargoV1(deposited, copy(request));
  assert.equal(repeated.accepted, true); assert.equal(repeated.repeated, true); assert.deepEqual(repeated.save, deposited);
  for (const change of [{ quantity: 1 }, { direction: 'withdraw' }, { gearId: C }, { runId: 'foreign-run' },
    { expectedRevision: 0 }, { expectedRevision: deposited.planetaryCampCargoV1.revision + 1 }])
    assert.equal(api.transferPlanetaryCampCargoV1(deposited, { ...request, ...change }).accepted, false);
  const returned = transferred(deposited, 'withdraw', S, 1);
  assert.deepEqual(returned.planetaryCampCargoV1.active.carried, amounts(2, 2));
  assert.deepEqual(owned(returned), owned(before));
  const c = campaign(before); c.write(deposited); c.write(returned);
  assert.deepEqual(c.save.planetaryExpeditionsV1.active.checkpoint, before.planetaryExpeditionsV1.active.checkpoint);
  assert.equal(api.transferPlanetaryCampCargoV1(returned, request).accepted, false, 'an older receipt cannot replay after another operation');
});

test('camp total is six across both IDs, and carried doses retain the actual upgraded capacities', () => {
  const c = campaign(initial({ upgrade: 2 })), n = native(c, 'low', amounts(5, 4)); n.toCamp();
  c.write(transferred(c.save, 'deposit', S, 5)); c.write(transferred(c.save, 'deposit', C, 1));
  const access = api.planetaryCampCargoAccessV1(c.save);
  assert.deepEqual(access.stored, amounts(5, 1)); assert.deepEqual(access.depositLimits, amounts());
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, command(c.save, 'deposit', C)).accepted, false);
  c.write(transferred(c.save, 'withdraw', S, 5));
  assert.deepEqual(c.save.planetaryCampCargoV1.active.carried, amounts(5, 3));
  assert.deepEqual(owned(c.save), amounts(5, 4));
  const invalid = copy(c.save.planetaryCampCargoV1); invalid.camps[REGION].supplies = amounts(5, 2);
  assert.equal(api.readPlanetaryCampCargoV1(invalid, OWNER), null);
});

test('a camp survives abandon and is shared by the other approach; only carried doses are lost', () => {
  const c = campaign(initial()), low = native(c); low.toCamp();
  c.write(transferred(c.save, 'deposit', S, 2)); c.write(transferred(c.save, 'deposit', C, 1));
  const central = copy(c.save.fieldSupplyV3), ending = low.returnDraft(); c.write(ending.cargo.save);
  assert.equal(c.save.planetaryCampCargoV1.active, null);
  assert.deepEqual(c.save.planetaryCampCargoV1.camps[REGION].supplies, amounts(2, 1));
  assert.deepEqual(c.save.planetaryCampCargoV1.lastOperation.carried, amounts(1, 1));
  assert.equal(c.save.planetaryCampCargoV1.lastOperation.outcome, 'abandoned'); assert.deepEqual(c.save.fieldSupplyV3, central);
  const high = native(c, 'high', amounts()); high.toCamp();
  assert.deepEqual(api.planetaryCampCargoAccessV1(c.save).stored, amounts(2, 1));
  c.write(transferred(c.save, 'withdraw', S));
  assert.deepEqual(c.save.planetaryCampCargoV1.active.carried, amounts(1));
  const failed = high.returnDraft('failed'); c.write(failed.cargo.save);
  assert.deepEqual(c.save.planetaryCampCargoV1.camps[REGION].supplies, amounts(1, 1));
  assert.deepEqual(c.save.fieldSupplyV3, central); assert.equal(c.save.planetaryCampCargoV1.lastOperation.outcome, 'failed');
});

test('withdrawal reserves return space against the actual central case, unlocked gear and valid ledger', () => {
  const save = transferred(atCamp(), 'deposit', S, 2), enlarged = copy(save);
  // Deliberate import fixture: the central case now fills the remaining slots.
  enlarged.fieldSupplyV3.supplies[S] = 2;
  assert.equal(api.validatePlanetaryCampCargoSaveV1(enlarged), true);
  assert.equal(api.planetaryCampCargoAccessV1(enlarged).withdrawLimits[S], 0);
  assert.equal(api.transferPlanetaryCampCargoV1(enlarged, command(enlarged, 'withdraw')).accepted, false);
  for (const modify of [s => { delete s.fieldSupplyV3; }, s => { s.fieldSupplyV3.ownerCreatedAt = 'foreign'; },
    s => { s.inventory.unlockedGearIds = s.inventory.unlockedGearIds.filter(k => k !== S); },
    s => { s.inventory.gearUpgrades[S] = 7; }]) {
    const bad = copy(save); modify(bad);
    assert.equal(api.transferPlanetaryCampCargoV1(bad, command(save, 'withdraw')).accepted, false);
  }
});

test('real physical extraction returns sealed cargo exactly once and keeps the local deposit', () => {
  const c = campaign(initial()), n = native(c, 'low', amounts(2, 1)); n.toCamp();
  c.write(transferred(c.save, 'deposit', S));
  const before = copy(c.save), originalTotal = owned(before);
  const fake = api.resultFor(n.game, n.mission, 'hunter', 'success');
  assert.equal(api.settlePlanetaryExpeditionV3(before.planetaryExpeditionsV1, OWNER, n.identity.runId, fake).accepted, false,
    'camp objective alone cannot stand in for physical completion');
  const finished = n.extract();
  assert.deepEqual(finished.cargo.save.fieldSupplyV3.supplies, amounts(2, 2));
  assert.deepEqual(finished.cargo.save.planetaryCampCargoV1.camps[REGION].supplies, amounts(1));
  assert.deepEqual(owned(finished.cargo.save), originalTotal);
  c.write(finished.cargo.save);
  const repeated = api.settlePlanetaryCampCargoV1(c.save, finished.journal, finished.result);
  assert.equal(repeated.accepted, true); assert.equal(repeated.repeated, true); assert.deepEqual(repeated.save, c.save);
  c.write(repeated.save);
  assert.equal(c.save.fieldSupplyV3.revision, before.fieldSupplyV3.revision + 1);
  for (const result of [{ ...finished.result, outcome: 'abandoned' }, { ...finished.result, elapsedSeconds: 0 },
    { ...finished.result, missionId: 'foreign-mission' }])
    assert.equal(api.settlePlanetaryCampCargoV1(c.save, finished.journal, result).accepted, false);
  const getter = { ...finished.result };
  Object.defineProperty(getter, 'outcome', { get() { assert.fail('an untrusted result accessor must never run'); } });
  assert.equal(api.settlePlanetaryCampCargoV1(c.save, finished.journal, getter).accepted, false);
  const foreignRegion = copy(c.save); foreignRegion.planetaryCampCargoV1.lastOperation.regionId = BODY + '-region-2';
  assert.equal(api.validatePlanetaryCampCargoSaveV1(foreignRegion), false, 'terminal cargo receipt binds the journal region too');
});

test('bounded counters reserve a terminal receipt and never strand a carried dose at the central revision limit', () => {
  const max = 1_000_000_000, save = initial(); save.fieldSupplyV3.revision = max - 1;
  const journal = api.beginPlanetaryExpeditionV3(save.planetaryExpeditionsV1, OWNER,
    { bodyId: BODY, regionId: REGION, routeId: 'low', insertionSiteId: 'camp' }).state;
  assert.equal(api.preparePlanetaryCampCargoDepartureV1(save, journal, amounts(1)).accepted, false,
    'one debit must still leave a revision for its return credit');
  save.fieldSupplyV3.revision = max;
  const c = campaign(save), n = native(c, 'low', amounts()); n.toCamp();
  const closed = n.returnDraft(); c.write(closed.cargo.save);
  assert.equal(c.save.fieldSupplyV3.revision, max, 'empty departure and return need no central write');
  const capped = copy(atCamp()); capped.planetaryCampCargoV1.revision = max - 1;
  capped.planetaryCampCargoV1.lastOperation.revision = max - 1;
  assert.equal(api.validatePlanetaryCampCargoSaveV1(capped), true);
  assert.equal(api.transferPlanetaryCampCargoV1(capped, command(capped)).accepted, false,
    'the last cargo revision is reserved for its own terminal receipt');
  capped.planetaryCampCargoV1.revision = max;
  capped.planetaryCampCargoV1.lastOperation.revision = max;
  assert.equal(api.validatePlanetaryCampCargoSaveV1(capped), false);
});

test('ordinary writer replays the exact cargo and case delta and refuses deletion, rewinds and forged receipts', () => {
  const before = atCamp(), c = campaign(before), good = transferred(before, 'deposit', S);
  const missing = copy(before); delete missing.planetaryCampCargoV1;
  const mintCentral = copy(before); mintCentral.fieldSupplyV3.supplies[C]++; mintCentral.fieldSupplyV3.revision++;
  const forgeCamp = copy(good); forgeCamp.planetaryCampCargoV1.camps[REGION].supplies[S]++;
  const wrongDebit = copy(good); wrongDebit.fieldSupplyV3.supplies[S]++; wrongDebit.fieldSupplyV3.revision++;
  const skip = copy(good); skip.planetaryCampCargoV1.revision++; skip.planetaryCampCargoV1.lastOperation.revision++;
  const foreign = copy(good); foreign.createdAt = '2026-12-11T10:00:00.000Z';
  for (const candidate of [missing, mintCentral, forgeCamp, wrongDebit, skip, foreign]) {
    assert.equal(api.keepsPlanetaryCampCargoV1(before, candidate), false);
    const bytes = c.storage.data.get(KEY), result = api.writeSaveWithStatus(candidate, c.storage, KEY);
    assert.equal(result.persisted, false); assert.equal(c.storage.data.get(KEY), bytes);
  }
  c.write(good);
  const bytes = c.storage.data.get(KEY), rewind = api.writeSaveWithStatus(before, c.storage, KEY);
  assert.equal(rewind.persisted, false); assert.equal(rewind.failure, 'save-conflict'); assert.equal(c.storage.data.get(KEY), bytes);
  assert.deepEqual(api.loadSaveWithStatus(c.storage, KEY).save.planetaryCampCargoV1, good.planetaryCampCargoV1);
});

test('malformed, future and foreign cargo remains protected instead of loading an older empty backup', () => {
  const good = transferred(atCamp(), 'deposit', S);
  for (const cargo of [null, { ...good.planetaryCampCargoV1, version: 2 }, { ...good.planetaryCampCargoV1, version: 3 },
    { ...good.planetaryCampCargoV1, ownerCreatedAt: 'foreign' },
    { ...good.planetaryCampCargoV1, revision: 0 }]) {
    const c = campaign(atCamp()); c.write(good);
    const bad = { ...good, planetaryCampCargoV1: cargo }, serialized = JSON.stringify(bad);
    const parsed = api.parseSaveImport(serialized);
    assert.equal(parsed.save, null); assert.equal(parsed.protectedPlanetaryV1, true);
    if (cargo?.version === 3) assert.equal(parsed.failure, 'future-version');
    assert.throws(() => api.normalizeSave(bad));
    c.storage.data.set(KEY, serialized);
    const loaded = api.loadSaveWithStatus(c.storage, KEY);
    assert.equal(loaded.loaded, false); assert.notEqual(loaded.source, 'backup');
    const attempt = api.writeSaveWithStatus(good, c.storage, KEY);
    assert.equal(attempt.persisted, false); assert.equal(attempt.failure, 'protected-save');
    assert.equal(c.storage.data.get(KEY), serialized);
  }
});

for (const mode of ['before-write', 'after-write']) test(`the first transfer survives ${mode} failure without double movement or substituted command`, () => {
  const c = campaign(atCamp()), before = c.save, request = command(before), candidate = transferred(before);
  const pending = { pending: null }, key = Object.values(request).join(':'), store = c.storage;
  const ports = { ownerCreatedAt: OWNER, write: next => api.writeSaveWithStatus(next, store, KEY),
    reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, store, KEY) };
  const bytesBefore = store.data.get(KEY), writesBefore = store.writes; store.fail(mode);
  const refused = api.commitPlanetaryWriteV1(pending, key, candidate, ports);
  assert.equal(refused.confirmed, false); assert.equal(refused.failure, 'write-failed'); assert.ok(pending.pending);
  assert.deepEqual(pending.pending.candidate.planetaryCampCargoV1, candidate.planetaryCampCargoV1);
  assert.equal(store.data.get(KEY) === bytesBefore, mode === 'before-write');
  assert.equal(api.commitPlanetaryWriteV1(pending, key + ':other', before, ports).confirmed, false);
  store.readable();
  const confirmed = api.commitPlanetaryWriteV1(pending, key, before, ports);
  assert.equal(confirmed.confirmed, true, confirmed.failure); assert.equal(pending.pending, null);
  assert.deepEqual(confirmed.save.planetaryCampCargoV1, candidate.planetaryCampCargoV1);
  assert.deepEqual(owned(confirmed.save), owned(before));
  assert.equal(store.writes, writesBefore + 1, 'one primary writes the transfer even after ambiguous readback');
  const loaded = api.loadSaveWithStatus(store, KEY); assert.equal(loaded.loaded, true);
  const replay = api.transferPlanetaryCampCargoV1(loaded.save, request);
  assert.equal(replay.accepted, true); assert.equal(replay.repeated, true); assert.deepEqual(replay.save, loaded.save);
});

test('the actual root confirms a camp deposit and preserves its exact native checkpoint through readback', () => {
  const c = campaign(atCamp()), root = rootTransfer(c), before = root.save;
  const request = Object.freeze(command(before)), writesBefore = c.storage.writes;
  assert.equal(root.transfer(request), true);
  assert.equal(root.state.pending, null); assert.equal(root.outcomes[0].confirmed, true);
  assert.equal(root.commits.length, 1); assert.equal(root.reducerCommands.length, 1);
  assert.equal(c.storage.writes, writesBefore + 1);
  assert.equal(root.save.planetaryCampCargoV1.revision, before.planetaryCampCargoV1.revision + 1);
  assert.deepEqual(root.save.planetaryCampCargoV1.active.carried, amounts(2, 2));
  assert.deepEqual(root.save.planetaryCampCargoV1.camps[REGION].supplies, amounts(1));
  assert.deepEqual(root.save.planetaryCampCargoV1.lastOperation.command, request);
  assert.deepEqual(root.save.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(root.save.planetaryExpeditionsV1, before.planetaryExpeditionsV1);
  assert.deepEqual(root.save.inventory, before.inventory); assert.deepEqual(root.save.loadout, before.loadout);
  assert.deepEqual(owned(root.save), owned(before)); assert.deepEqual(root.messages, []);
  const loaded = api.loadSaveWithStatus(c.storage, KEY); assert.equal(loaded.loaded, true);
  assert.deepEqual(loaded.save.planetaryCampCargoV1, root.save.planetaryCampCargoV1);
  assert.deepEqual(loaded.save.planetaryExpeditionsV1.active.checkpoint, before.planetaryExpeditionsV1.active.checkpoint);
});

for (const mode of ['before-write', 'after-write']) test(`the actual root retains its ${mode} transfer, rejects another command and confirms the same retry once`, () => {
  const c = campaign(atCamp()), root = rootTransfer(c), before = root.save;
  const request = Object.freeze(command(before)), bytesBefore = c.storage.data.get(KEY), writesBefore = c.storage.writes;
  c.storage.fail(mode);
  assert.equal(root.transfer(request), false);
  assert.equal(root.outcomes[0].failure, 'write-failed'); assert.equal(root.save, before, 'unconfirmed stock never becomes the visible campaign');
  const held = root.state.pending; assert.ok(held);
  const candidateBytes = JSON.stringify(held.candidate), persistedAfterRefusal = c.storage.data.get(KEY);
  assert.equal(persistedAfterRefusal === bytesBefore, mode === 'before-write');
  assert.deepEqual(held.candidate.planetaryCampCargoV1.lastOperation.command, request);
  assert.equal(held.candidate.planetaryCampCargoV1.revision, before.planetaryCampCargoV1.revision + 1);
  assert.equal(root.transfer(Object.freeze({ ...request, gearId: C })), false, 'a different dose cannot replace the pending transfer');
  assert.equal(root.state.pending, held); assert.equal(JSON.stringify(held.candidate), candidateBytes);
  assert.equal(root.commits.length, 1, 'the other command never reaches the pending writer');
  assert.equal(root.reducerCommands.length, 1, 'the other command never recomputes a candidate');
  assert.equal(c.storage.data.get(KEY), persistedAfterRefusal); assert.equal(root.save, before);
  c.storage.readable();
  assert.equal(root.transfer(request), true);
  assert.equal(root.state.pending, null); assert.equal(root.commits.length, 2);
  assert.equal(root.commits[1].key, root.commits[0].key);
  assert.equal(root.commits[1].candidate, held.candidate, 'the actual root hands the writer the first retained candidate');
  assert.equal(root.reducerCommands.length, 1, 'retry confirms the retained candidate without rebuilding a transfer');
  assert.equal(c.storage.writes, writesBefore + 1, 'readback reconciliation never writes a deposited dose twice');
  assert.deepEqual(root.save.planetaryCampCargoV1, held.candidate.planetaryCampCargoV1);
  assert.deepEqual(root.save.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(root.save.planetaryExpeditionsV1, before.planetaryExpeditionsV1);
  assert.deepEqual(owned(root.save), owned(before)); assert.deepEqual(root.messages, []);
  const loaded = api.loadSaveWithStatus(c.storage, KEY); assert.equal(loaded.loaded, true);
  assert.deepEqual(loaded.save.planetaryCampCargoV1, root.save.planetaryCampCargoV1);
  assert.deepEqual(loaded.save.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(loaded.save.planetaryExpeditionsV1.active.checkpoint, before.planetaryExpeditionsV1.active.checkpoint);
});
