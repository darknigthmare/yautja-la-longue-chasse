import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPlanetaryNativeV4 } from './helpers/planetary-native-v4.mjs';

const api = await loadPlanetaryNativeV4();
const OWNER = '2026-12-11T18:00:00.000Z', BODY = 'planet-nivalis-c', REGION = BODY + '-region-1';
const OTHER_REGION = BODY + '-region-2', KEY = 'planetary-camp-medical-v1';
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const amounts = (s = 0, c = 0) => ({ [S]: s, [C]: c });
const clone = value => JSON.parse(JSON.stringify(value));
const pointOf = save => save.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint;
const chargesOf = save => pointOf(save).player.medicomps;
const medicalStored = (save, region = REGION) => save.planetaryCampCargoV1.camps[region]?.medicomps ?? 0;

// Previous camp establishment, equipment ownership and any specified injury
// are declared fixtures. Native inputs, treatment, checkpoint restoration and
// campaign writes after departure use the production implementations.
function initial({ stock = false, upgrade = 0, difficulty = 'hunter', regions = [REGION] } = {}) {
  let save = api.defaultSave(OWNER);
  save = { ...save, settings: { ...save.settings, difficultyId: difficulty },
    loadout: stock ? { ...save.loadout, gearIds: [S, C] } : save.loadout, inventory: { ...save.inventory,
      unlockedGearIds: stock ? [...new Set([...save.inventory.unlockedGearIds, S, C])] : save.inventory.unlockedGearIds,
      gearUpgrades: { ...save.inventory.gearUpgrades, [S]: upgrade, [C]: upgrade },
      armorUpgrades: { ...save.inventory.armorUpgrades, [save.loadout.armorId]: upgrade } } };
  if (stock) {
    const initialized = api.campaignFieldSupplyStateV3(save);
    assert.equal(initialized.ok, true, initialized.message); save.fieldSupplyV3 = initialized.state;
  }
  const journal = api.emptyPlanetaryExpeditionsV3(OWNER);
  journal.bodies[BODY] = { bodyId: BODY, claimedCacheRegionIds: [...regions],
    regions: Object.fromEntries(api.planetaryRegionsV2(BODY).map(region =>
      [region.id, api.planetaryRegionProgressV3(undefined, region.id)])) };
  for (const region of regions) journal.bodies[BODY].regions[region] = { ...journal.bodies[BODY].regions[region],
    visited: true, campEstablished: true, visits: 1, extractions: 1, environmentSeconds: 30,
    lastOutcome: 'success', completedRouteIds: ['low'],
    discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => api.planetaryRegionSiteV2(region, suffix)) };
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
    assert.equal(result.persisted, true, result.failure); assert.equal(result.failure, null); save = result.save;
    const loaded = api.loadSaveWithStatus(storage, KEY);
    assert.equal(loaded.loaded, true, loaded.failure);
    assert.deepEqual(loaded.save.planetaryExpeditionsV1, save.planetaryExpeditionsV1);
    assert.deepEqual(loaded.save.planetaryCampCargoV1, save.planetaryCampCargoV1);
    assert.deepEqual(loaded.save.fieldSupplyV3, save.fieldSupplyV3);
    return save;
  };
  write(seed); return { storage, write, get save() { return save; } };
}
function begin(save, { version = 4, selection = amounts(), routeId = 'low', regionId = REGION } = {}) {
  const started = (version === 4 ? api.beginPlanetaryExpeditionV4 : api.beginPlanetaryExpeditionV3)(
    save.planetaryExpeditionsV1, OWNER, { bodyId: BODY, regionId, routeId, insertionSiteId: 'camp' });
  assert.equal(started.accepted, true, started.message);
  const cargo = api.preparePlanetaryCampCargoDepartureV1(save, started.state, selection);
  assert.equal(cargo.accepted, true, cargo.message); return cargo.save;
}
function request(save, direction = 'deposit', gearId = 'medicomp', quantity = 1) {
  const cargo = save.planetaryCampCargoV1;
  return { runId: cargo.active.runId, expectedRevision: cargo.revision, direction, gearId, quantity };
}
function transfer(save, direction = 'deposit', gearId = 'medicomp', quantity = 1) {
  const changed = api.transferPlanetaryCampCargoV1(save, request(save, direction, gearId, quantity));
  assert.equal(changed.accepted, true, changed.message); return changed.save;
}
function native(c) {
  const departure = c.save, active = departure.planetaryExpeditionsV1.active, version = active.encounterVersion;
  const identity = (version === 4 ? api.planetaryExpeditionIdentityV4 : api.planetaryExpeditionIdentityV3)(active);
  const level = (version === 4 ? api.buildPlanetaryExpeditionLevelV4 : api.buildPlanetaryExpeditionLevelV3)(active);
  const mission = (version === 4 ? api.planetaryExpeditionMissionV4 : api.planetaryExpeditionMissionV3)(active,
    api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  const difficulty = departure.settings.difficultyId;
  const fresh = () => {
    const game = api.makeGameState(mission, departure.loadout, departure.inventory, difficulty, departure.appearance,
      false, false, 4, departure.exploration, undefined, identity.runId, undefined, level);
    game[version === 4 ? 'planetarySceneV4' : 'planetarySceneV3'] = identity; return game;
  };
  let game = fresh();
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  const frame = () => api.stepGame(game, mission, departure.loadout, departure.inventory, departure.appearance,
    difficulty, input, 1 / 60, () => {});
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
    const saved = (version === 4 ? api.checkpointPlanetaryExpeditionV4 : api.checkpointPlanetaryExpeditionV3)(
      c.save.planetaryExpeditionsV1, OWNER, identity.runId, payload);
    assert.equal(saved.accepted, true, saved.message);
    c.write({ ...c.save, planetaryExpeditionsV1: saved.state }); return payload;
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
    assert.ok(decoded, 'the full native codec accepts the medical transfer');
    game = api.restoreCheckpoint(fresh(), decoded.checkpoint, 'resume'); assert.equal(game.paused, true);
    return game;
  };
  const finish = (outcome = 'abandoned') => {
    const result = api.resultFor(game, mission, difficulty, outcome);
    const settled = (version === 4 ? api.settlePlanetaryExpeditionV4 : api.settlePlanetaryExpeditionV3)(
      c.save.planetaryExpeditionsV1, OWNER, identity.runId, result);
    assert.equal(settled.accepted, true, settled.message);
    const cargo = api.settlePlanetaryCampCargoV1(c.save, settled.state, result);
    assert.equal(cargo.accepted, true, cargo.message); c.write(cargo.save); return result;
  };
  return { get game() { return game; }, identity, mission, level, frame, press, wait, toCamp, checkpoint, restore, finish };
}
const camps = new Map();
function atCamp(options = {}) {
  const key = JSON.stringify(options);
  if (!camps.has(key)) {
    const c = campaign(initial(options)); c.write(begin(c.save, options));
    const n = native(c); n.toCamp(); camps.set(key, clone(c.save));
  }
  return clone(camps.get(key));
}
function alteredPoint(save, mutate) {
  const changed = clone(save), snapshot = changed.planetaryExpeditionsV1.active.checkpoint.snapshot;
  mutate(snapshot.checkpoint); snapshot.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint));
  return changed;
}
function assertOnlyMedicalTransfer(before, after, direction) {
  const expected = clone(pointOf(before)); expected.player.medicomps += direction === 'deposit' ? -1 : 1;
  assert.deepEqual(pointOf(after), expected, 'no healing, elapsed time, fauna, weapon or hand-operation change');
  assert.equal(after.planetaryExpeditionsV1.active.checkpoint.elapsed, before.planetaryExpeditionsV1.active.checkpoint.elapsed);
  assert.deepEqual(after.planetaryExpeditionsV1.bodies, before.planetaryExpeditionsV1.bodies);
  assert.deepEqual(after.planetaryCampCargoV1.active, before.planetaryCampCargoV1.active);
  assert.deepEqual(after.fieldSupplyV3, before.fieldSupplyV3);
  assert.deepEqual(after.inventory, before.inventory); assert.deepEqual(after.loadout, before.loadout);
}

test('medical quote reads real native capacity without migrating or supplying an untouched camp', () => {
  const save = atCamp(), before = JSON.stringify(save), quote = api.planetaryCampMedicalAccessV1(save);
  assert.equal(quote.allowed, true, quote.reason); assert.ok(quote.charges > 0);
  assert.equal(quote.charges, chargesOf(save)); assert.equal(quote.maxCharges, chargesOf(save));
  assert.equal(quote.stored, 0); assert.equal(quote.depositLimit, 1); assert.equal(quote.reloadLimit, 0);
  assert.equal(JSON.stringify(save), before); assert.equal(save.planetaryCampCargoV1.version, 1);
  assert.equal(save.fieldSupplyV3, undefined, 'medical reserve needs no central Wolf stock');
  assert.equal(save.inventory.unlockedGearIds.includes(S), false);
  assert.equal(save.inventory.unlockedGearIds.includes(C), false);
  assert.equal(api.planetaryCampMedicalAccessV1(initial()).allowed, false);
  for (const [direction, gearId, expected] of [['deposit', 'medicomp', true], ['reload', 'medicomp', true],
    ['deposit', S, false], ['withdraw', S, false], ['reload', S, true]])
    assert.equal(api.planetaryCampCommandChangesNativeV1(request(save, direction, gearId)), expected);
});

for (const version of [3, 4]) test(`V${version} transfers one real Medicomp charge, persists V2 and replays without a second transfer`, () => {
  const before = atCamp({ version }), original = clone(before), command = request(before);
  const deposited = transfer(before); assert.deepEqual(before, original);
  assert.equal(deposited.planetaryCampCargoV1.version, 2);
  assert.equal(medicalStored(deposited), 1); assertOnlyMedicalTransfer(before, deposited, 'deposit');
  assert.equal(api.keepsPlanetaryCampCargoV1(before, deposited), true);
  const c = campaign(before); c.write(deposited); const n = native(c); n.restore();
  assert.equal(n.game.player.medicomps, chargesOf(c.save)); assert.equal(n.game.player.health, pointOf(before).player.health);
  const replay = api.transferPlanetaryCampCargoV1(c.save, command);
  assert.equal(replay.accepted, true); assert.equal(replay.repeated, true); assert.deepEqual(replay.save, c.save);
  const reload = request(c.save, 'reload'), reloaded = transfer(c.save, 'reload');
  assertOnlyMedicalTransfer(c.save, reloaded, 'reload'); c.write(reloaded); n.restore();
  assert.equal(n.game.player.medicomps, chargesOf(before)); assert.equal(medicalStored(c.save), 0);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, reload).repeated, true);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, request(c.save, 'reload')).accepted, false);
  const archive = api.parseSaveImport(api.exportSave(c.save)); assert.ok(archive.save, archive.failure);
  assert.deepEqual(archive.save.planetaryCampCargoV1, c.save.planetaryCampCargoV1);
  assert.equal(archive.save.fieldSupplyV3, undefined);
});

test('capacity follows actual armour upgrades and difficulty in the native departure', () => {
  for (const difficulty of ['young-blood', 'hunter', 'elite', 'elder']) for (const upgrade of [0, 2]) {
    const save = atCamp({ difficulty, upgrade }), quote = api.planetaryCampMedicalAccessV1(save);
    assert.equal(quote.allowed, true, `${difficulty}/${upgrade}: ${quote.reason}`);
    assert.equal(quote.maxCharges, chargesOf(save)); assert.equal(quote.depositLimit, chargesOf(save) > 0 ? 1 : 0);
    const altered = clone(save); altered.inventory.armorUpgrades[altered.loadout.armorId] = upgrade === 0 ? 2 : 0;
    assert.equal(api.planetaryCampMedicalAccessV1(altered).allowed, false, 'changed armour does not redefine the departure');
  }
});

test('native Medicomp uses the recovered charge and preserves its paid application on reload', () => {
  // Isolated historical injury; all healing phases, costs and resumed progress
  // below are native. No combat-victory claim is made by this fixture.
  const injured = alteredPoint(atCamp(), point => { point.player.health = point.player.maxHealth * .25; });
  const c = campaign(injured), n = native(c); c.write(transfer(c.save)); n.restore();
  const afterDeposit = n.game.player.medicomps; assert.ok(afterDeposit > 0);
  n.press('pause'); n.press('heal');
  assert.equal(n.game.player.medicompTreatment.phase, 'preparation');
  n.wait(1, () => n.game.player.medicompTreatment?.phase === 'application');
  assert.equal(n.game.player.medicomps, afterDeposit - 1); n.checkpoint();
  const application = clone(n.game.player.medicompTreatment), health = n.game.player.health;
  assert.equal(api.planetaryCampMedicalAccessV1(c.save).allowed, false);
  n.restore(); assert.equal(n.game.player.medicompTreatment.interrupted, true);
  assert.equal(n.game.player.medicompTreatment.remainingSeconds, application.remainingSeconds);
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, request(c.save, 'reload')).accepted, false);
  n.press('pause'); n.press('heal'); n.wait(2, () => !n.game.player.medicompTreatment);
  assert.equal(n.game.player.medicomps, afterDeposit - 1);
  assert.equal(n.game.player.health, Math.min(n.game.player.maxHealth, health + n.game.player.maxHealth * .46));
  n.wait(2.1); n.checkpoint();
  const beforeReload = c.save, command = request(c.save, 'reload'); c.write(transfer(c.save, 'reload'));
  assertOnlyMedicalTransfer(beforeReload, c.save, 'reload'); n.restore();
  const recoveredCharges = n.game.player.medicomps; n.press('pause'); n.press('heal');
  n.wait(2.2, () => !n.game.player.medicompTreatment); n.checkpoint();
  assert.equal(n.game.player.medicomps, recoveredCharges - 1); assert.equal(medicalStored(c.save), 0);
  const replay = api.transferPlanetaryCampCargoV1(c.save, command);
  assert.equal(replay.repeated, true); assert.deepEqual(replay.save, c.save, 'old receipt never restores a spent charge');
});

test('medical commands refuse foreign, stale, malformed, non-unit and withdraw requests without mutation', () => {
  const save = atCamp(), before = JSON.stringify(save);
  for (const patch of [{ quantity: 0 }, { quantity: 2 }, { quantity: .5 }, { quantity: NaN },
    { direction: 'withdraw' }, { gearId: 'medical-kit' }, { expectedRevision: -1 }, { expectedRevision: 0 },
    { runId: 'foreign-run' }, { extra: true }])
    assert.equal(api.transferPlanetaryCampCargoV1(save, { ...request(save), ...patch }).accepted, false, JSON.stringify(patch));
  assert.equal(JSON.stringify(save), before);
});

test('medical access rejects remote support, occupied hands, cooldown and engaged or interrupted treatments', () => {
  const save = transfer(atCamp());
  const mutations = [point => { point.player.x += 400; }, point => { point.player.y -= 200; },
    point => { point.player.grounded = false; }, point => { point.player.climbing = true; },
    point => { point.player.health = 0; }, point => { point.player.aiming = true; },
    point => { point.player.weaponChargeSeconds = .1; }, point => { point.player.weaponCooldown = .1; },
    point => { point.player.healCooldown = .1; }, point => { point.player.medicomps = -.5; },
    point => { point.player.medicomps += 100; }, point => { point.player.medicomps = .5; },
    point => { point.trophyExtracting = true; }, point => { point.player.attackFlash = .1; },
    point => { point.player.meleeCooldown = .1; },
    ...['preparation', 'application'].flatMap(phase => [false, true].map(interrupted => point => {
      point.player.medicompTreatment = { phase, remainingSeconds: .1, interrupted };
    }))];
  for (const mutate of mutations) {
    const blocked = alteredPoint(save, mutate), bytes = JSON.stringify(blocked);
    const quote = api.planetaryCampMedicalAccessV1(blocked);
    assert.equal(quote.allowed, false); assert.equal(quote.depositLimit, 0); assert.equal(quote.reloadLimit, 0);
    for (const direction of ['deposit', 'reload'])
      assert.equal(api.transferPlanetaryCampCargoV1(blocked, request(blocked, direction)).accepted, false);
    assert.equal(JSON.stringify(blocked), bytes);
  }
  const empty = alteredPoint(save, point => { point.player.medicomps = 0; });
  assert.equal(api.planetaryCampMedicalAccessV1(empty).depositLimit, 0);
  assert.equal(api.planetaryCampMedicalAccessV1(empty).reloadLimit, 1);
  const noCamp = clone(save); noCamp.planetaryExpeditionsV1.bodies[BODY].regions[REGION].campEstablished = false;
  assert.equal(api.planetaryCampMedicalAccessV1(noCamp).allowed, false);
  const locked = clone(save); locked.inventory.unlockedArmorIds = [];
  assert.equal(api.planetaryCampMedicalAccessV1(locked).allowed, false);
});

test('Wolf doses and Medicomp share six places while all Wolf transfer directions preserve medical stock', () => {
  const seed = initial({ stock: true, upgrade: 2 }), selection = { ...seed.fieldSupplyV3.supplies };
  const c = campaign(seed); c.write(begin(c.save, { selection })); const n = native(c); n.toCamp();
  c.write(transfer(c.save, 'deposit', S, 3)); c.write(transfer(c.save, 'deposit', C, 2));
  const medicalBefore = c.save; c.write(transfer(c.save)); assertOnlyMedicalTransfer(medicalBefore, c.save, 'deposit');
  assert.equal(medicalStored(c.save), 1);
  assert.equal(api.planetaryCampMedicalAccessV1(c.save).depositLimit, 0);
  assert.deepEqual(api.planetaryCampCargoAccessV1(c.save).depositLimits, amounts());
  assert.equal(api.transferPlanetaryCampCargoV1(c.save, request(c.save, 'deposit', S)).accepted, false);
  c.write(transfer(c.save, 'withdraw', S)); assert.equal(medicalStored(c.save), 1);
  c.write(transfer(c.save, 'deposit', S)); assert.equal(medicalStored(c.save), 1);
  // A declared native-tool expenditure isolates coexistence with Wolf reload.
  c.write(alteredPoint(c.save, point => { point.arsenal.slots[0].charges--; }));
  c.write(transfer(c.save, 'reload', S)); assert.equal(medicalStored(c.save), 1);
  assert.equal(api.planetaryCampMedicalAccessV1(c.save).depositLimit, 1);
  assert.equal(c.save.planetaryCampCargoV1.version, 2);
});

test('V1 remains strict and the first medical transfer initializes other camps to zero only', () => {
  let save = atCamp({ stock: true, regions: [REGION, OTHER_REGION] });
  save.planetaryCampCargoV1.camps[OTHER_REGION] = { bodyId: BODY, regionId: OTHER_REGION, supplies: amounts(1) };
  assert.equal(api.validatePlanetaryCampCargoSaveV1(save), true);
  const badV1 = clone(save.planetaryCampCargoV1); badV1.camps[OTHER_REGION].medicomps = 0;
  assert.equal(api.readPlanetaryCampCargoV1(badV1, OWNER), null);
  const upgraded = transfer(save);
  assert.equal(upgraded.planetaryCampCargoV1.camps[OTHER_REGION].medicomps, 0);
  assert.deepEqual(upgraded.planetaryCampCargoV1.camps[OTHER_REGION].supplies, amounts(1));
  assert.equal(medicalStored(upgraded), 1);
  for (const alter of [cargo => { cargo.version = 3; }, cargo => { cargo.version = 1; },
    cargo => { delete cargo.camps[REGION].medicomps; }, cargo => { cargo.camps[REGION].medicomps = -1; },
    cargo => { cargo.camps[REGION].medicomps = .5; }, cargo => { cargo.camps[REGION].medicomps = 7; },
    cargo => { cargo.camps[REGION].medicomps = 6; cargo.camps[REGION].supplies[S] = 1; },
    cargo => { cargo.ownerCreatedAt = 'foreign'; }, cargo => { cargo.camps[REGION].extra = 1; }]) {
    const invalid = clone(upgraded.planetaryCampCargoV1); alter(invalid);
    assert.equal(api.readPlanetaryCampCargoV1(invalid, OWNER), null);
  }
  const illegalV1Command = clone(upgraded.planetaryCampCargoV1); illegalV1Command.version = 1;
  for (const store of Object.values(illegalV1Command.camps)) delete store.medicomps;
  assert.equal(api.readPlanetaryCampCargoV1(illegalV1Command, OWNER), null, 'V1 never accepts a medical receipt');
});

test('ordinary writer rejects free Medicomps, forged stock, collateral effects and an unearned version migration', () => {
  const before = atCamp(), c = campaign(before), good = transfer(before);
  const candidates = [alteredPoint(before, point => { point.player.medicomps++; }),
    alteredPoint(good, point => { point.player.medicomps++; }),
    alteredPoint(good, point => { point.player.health--; }),
    alteredPoint(good, point => { point.player.energy--; }), clone(good), clone(good), clone(good), clone(before)];
  candidates[4].planetaryCampCargoV1.camps[REGION].medicomps++;
  candidates[5].inventory.armorUpgrades[before.loadout.armorId] = 2;
  candidates[6].settings.difficultyId = 'young-blood';
  candidates[7].planetaryCampCargoV1.version = 2;
  for (const store of Object.values(candidates[7].planetaryCampCargoV1.camps)) store.medicomps = 0;
  assert.equal(api.validatePlanetaryCampCargoSaveV1(candidates[7]), true,
    'explicit archive shape may be valid, but an ordinary write cannot migrate without a real transfer');
  for (const candidate of candidates) {
    assert.equal(api.keepsPlanetaryCampCargoV1(before, candidate), false);
    const bytes = c.storage.values.get(KEY), refused = api.writeSaveWithStatus(candidate, c.storage, KEY);
    assert.equal(refused.persisted, false); assert.equal(c.storage.values.get(KEY), bytes);
  }
  c.write(good);
  const spent = alteredPoint(c.save, point => { point.player.medicomps--; }); c.write(spent);
  const restoredWithoutReceipt = alteredPoint(c.save, point => { point.player.medicomps++; });
  assert.equal(api.writeSaveWithStatus(restoredWithoutReceipt, c.storage, KEY).persisted, false);
  const reload = transfer(c.save, 'reload'); c.write(reload);
  assert.equal(medicalStored(c.save), 0);
});

test('first checkpoint bounds Medicomps by the previous departure while allowing spent charges and engaged care', () => {
  const c = campaign(); c.write(begin(c.save)); const before = clone(c.save), n = native(c);
  assert.equal(before.planetaryExpeditionsV1.active.checkpoint, null);
  const maximum = n.game.player.medicomps; assert.ok(maximum > 0);
  const payload = api.persistencePayloadFor(n.game); assert.ok(payload);
  const checked = api.checkpointPlanetaryExpeditionV4(before.planetaryExpeditionsV1, OWNER, n.identity.runId, payload);
  assert.equal(checked.accepted, true, checked.message);
  const first = { ...before, planetaryExpeditionsV1: checked.state };
  for (const charges of [maximum + 1, -1, .5]) {
    const invalid = alteredPoint(first, point => { point.player.medicomps = charges; });
    assert.equal(api.keepsPlanetaryCampCargoV1(before, invalid), false);
    const bytes = c.storage.values.get(KEY), writes = c.storage.primaryWrites;
    const refused = api.writeSaveWithStatus(invalid, c.storage, KEY);
    assert.equal(refused.persisted, false); assert.equal(refused.failure, 'save-conflict');
    assert.equal(c.storage.values.get(KEY), bytes); assert.equal(c.storage.primaryWrites, writes);
  }
  const changedEquipment = alteredPoint(first, point => { point.player.medicomps = maximum + 1; });
  changedEquipment.inventory = { ...changedEquipment.inventory,
    armorUpgrades: { ...changedEquipment.inventory.armorUpgrades, [changedEquipment.loadout.armorId]: 2 } };
  changedEquipment.settings = { ...changedEquipment.settings, difficultyId: 'young-blood' };
  assert.equal(api.keepsPlanetaryCampCargoV1(before, changedEquipment), false,
    'candidate equipment and difficulty cannot increase the previous native allocation');
  assert.equal(api.writeSaveWithStatus(changedEquipment, c.storage, KEY).persisted, false);
  for (const [charges, treatment] of [[maximum, null], [maximum - 1, null], [0, null],
    ...['preparation', 'application'].flatMap(phase => [false, true].map(interrupted =>
      [phase === 'application' ? maximum - 1 : maximum, { phase, remainingSeconds: .1, interrupted }]))]) {
    const accepted = alteredPoint(first, point => {
      point.player.medicomps = charges;
      if (treatment) point.player.medicompTreatment = treatment;
    });
    assert.equal(api.keepsPlanetaryCampCargoV1(before, accepted), true);
    const fresh = campaign(before); fresh.write(accepted);
    assert.equal(chargesOf(fresh.save), charges);
    assert.deepEqual(pointOf(fresh.save).player.medicompTreatment ?? null, treatment);
  }
  const missingUpgrade = clone(before); delete missingUpgrade.inventory.armorUpgrades[missingUpgrade.loadout.armorId];
  assert.equal(api.keepsPlanetaryCampCargoV1(missingUpgrade, first), true, 'native missing-upgrade fallback is zero');
  const legacyBefore = clone(before), legacyAfter = alteredPoint(first, point => { point.player.medicomps = maximum + 1; });
  delete legacyBefore.planetaryCampCargoV1; delete legacyAfter.planetaryCampCargoV1;
  assert.equal(api.keepsPlanetaryCampCargoV1(legacyBefore, legacyAfter), true, 'legacy sorties without a manifest keep their boundary');
  const legacy = campaign(legacyBefore); legacy.write(legacyAfter);
});

for (const direction of ['deposit', 'reload']) for (const mode of ['before-write', 'after-write'])
test(`medical ${direction} retains one candidate and performs one transfer after ${mode}`, () => {
  const before = direction === 'reload' ? transfer(atCamp()) : atCamp(), c = campaign(before);
  const command = request(before, direction), candidate = transfer(before, direction);
  const pending = { pending: null }, key = Object.values(command).join(':'), store = c.storage;
  const ports = { ownerCreatedAt: OWNER, write: next => api.writeSaveWithStatus(next, store, KEY),
    reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, store, KEY) };
  const bytes = store.values.get(KEY), writes = store.primaryWrites; store.fault = mode;
  const refused = api.commitPlanetaryWriteV1(pending, key, candidate, ports);
  assert.equal(refused.confirmed, false); assert.ok(pending.pending);
  assert.equal(store.values.get(KEY) === bytes, mode === 'before-write');
  const held = JSON.stringify(pending.pending.candidate);
  assert.equal(api.commitPlanetaryWriteV1(pending, key + ':other', before, ports).confirmed, false);
  assert.equal(JSON.stringify(pending.pending.candidate), held); store.unreadable = false;
  const confirmed = api.commitPlanetaryWriteV1(pending, key, before, ports);
  assert.equal(confirmed.confirmed, true, confirmed.failure); assert.equal(store.primaryWrites, writes + 1);
  assert.equal(pending.pending, null); assertOnlyMedicalTransfer(before, confirmed.save, direction);
  assert.deepEqual(confirmed.save.planetaryCampCargoV1, candidate.planetaryCampCargoV1);
  const replay = api.transferPlanetaryCampCargoV1(confirmed.save, command);
  assert.equal(replay.repeated, true); assert.deepEqual(replay.save, confirmed.save);
});

test('medical reserve survives abandonment, is shared by both routes and stays separate from another region', () => {
  const c = campaign(initial({ regions: [REGION, OTHER_REGION] }));
  c.write(begin(c.save, { version: 3 })); let n = native(c); n.toCamp();
  const initialCharges = chargesOf(c.save); c.write(transfer(c.save)); n.restore();
  n.finish(); assert.equal(c.save.planetaryCampCargoV1.active, null); assert.equal(medicalStored(c.save), 1);
  assert.equal(c.save.fieldSupplyV3, undefined);
  c.write(begin(c.save, { version: 4, routeId: 'high' })); n = native(c); n.toCamp();
  assert.equal(medicalStored(c.save), 1); assert.equal(chargesOf(c.save), initialCharges,
    'existing armour allocation is renewed at departure; this is not a finite ship medical economy');
  c.write(transfer(c.save)); n.restore(); assert.equal(medicalStored(c.save), 2); n.finish();
  c.write(begin(c.save, { version: 4, regionId: OTHER_REGION })); n = native(c); n.toCamp();
  assert.equal(api.planetaryCampMedicalAccessV1(c.save).stored, 0);
  c.write(transfer(c.save)); n.restore();
  assert.equal(medicalStored(c.save, OTHER_REGION), 1); assert.equal(medicalStored(c.save), 2);
  n.finish(); assert.equal(c.save.planetaryCampCargoV1.version, 2);
});
