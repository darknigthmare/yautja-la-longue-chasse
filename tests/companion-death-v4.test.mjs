import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { apprenticeNativeFixtureV3 } from './fixtures/apprentice-native-v3/campaign.mjs';

const qa = await nativeApprenticeQaV3({ canvas: true, canvasExports: ['restoreCheckpoint', 'persistencePayloadFor',
  'attachCompanionDeathLifecycleV4', 'checkpointCompanionDeathsV4', 'readCompanionDeathsV4', 'restoreConfirmedCompanionDeathsV4'],
  modules: ['app/game/systems/companionDeathV4.ts', 'app/game/systems/planetArrival.ts', 'app/game/InsertionPlanPanel.tsx'] });
const { load, canvas: runtime } = qa;
const death = load('app/game/systems/companionDeathV4.ts');
const insertion = load('app/game/systems/huntInsertion.ts');
const triad = load('app/game/systems/planetInsertion.ts');
const worlds = load('app/game/systems/worldBlueprints.ts');
const native = load('app/game/systems/apprenticeNativeV3.ts');
const residence = load('app/game/systems/companionResidence.ts');
const departures = load('app/game/systems/companionDepartureV29.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const saves = load('app/game/save.ts');
const arrival = load('app/game/systems/planetArrival.ts');
const { MISSION_BY_ID } = load('app/game/data.ts');
const clone = value => JSON.parse(JSON.stringify(value));

const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const previousNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
test.after(() => {
  for (const [key, descriptor] of [['document', previousDocument], ['navigator', previousNavigator]]) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  }
});

/** Scenario admission: an ally is physically placed in the existing western
 * lava pool, then a native damage event downs them. The real simulation owns
 * every subsequent second, death, checkpoint and extraction result. This is
 * not a full traversal of the volcano or a browser/animation proof. */
function danger(id = 'apprentice-narek', { legacy = false, elapsedStart = 2 } = {}) {
  const world = worlds.worldBlueprintFor('volcano-bad-blood');
  const lava = world.hazards.find(hazard => hazard.kind === 'lava');
  assert.ok(lava);
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] };
  const state = insertion.createHuntInsertion(plan, 'volcano-bad-blood:7', world);
  const actor = state.companions[1];
  Object.assign(actor, { x: lava.x + 100, y: world.floorY - actor.height, order: 'hold' });
  assert.equal(insertion.hurtHuntCompanion(actor, actor.maxHealth + 1), true);
  if (!legacy) state.mortalityV4 = death.createCompanionMortalityV4('companion-terminal-v4-run', world.missionId, 7);
  let elapsed = elapsedStart;
  const player = { x: 950, y: world.floorY - 112, width: 64, height: 112, facing: 1, grounded: true, medicomps: 4 };
  const step = (dt = .1, currentWorld = world) => {
    elapsed += dt;
    insertion.stepHuntCompanions(state, { delta: dt, elapsed, world: currentWorld, player, enemies: [], extracting: false });
  };
  return { world, lava, plan, state, actor, player, step, elapsed: () => elapsed };
}

test('all twenty apprentices: zero health is downed; twelve native lava seconds create a distinct, restorable death', () => {
  for (const id of ['cadet-sable', 'cadet-cendre', ...native.NATIVE_APPRENTICE_IDS_V3]) {
    const t = danger(id);
    for (let frame = 0; frame < 119; frame++) t.step();
    assert.equal(t.actor.status, 'downed', id);
    assert.equal(t.state.mortalityV4.deaths.length, 0);
    assert.ok(t.state.mortalityV4.exposures[0].seconds > 11.89);
    t.step();
    assert.equal(t.actor.status, 'dead', id);
    assert.equal(t.state.mortalityV4.deaths.length, 1);
    assert.equal(t.state.mortalityV4.deaths[0].hazardId, t.lava.id);
    assert.equal(death.validCompanionDeathReceiptV4(t.state.mortalityV4.deaths[0]), true);
    const restored = insertion.restoreHuntInsertion(clone(t.state), t.state.runId, t.world);
    assert.ok(restored, id);
    assert.deepEqual(restored.mortalityV4, t.state.mortalityV4);
    for (let frame = 0; frame < 20; frame++) t.step();
    assert.equal(t.state.mortalityV4.deaths.length, 1);
  }
});

test('exposure from the first simulated instant produces a readable receipt at the floating point threshold', () => {
  const t = danger('apprentice-narek', { elapsedStart: 0 });
  for (let frame = 0; frame < 120; frame++) t.step();
  assert.equal(t.actor.status, 'dead');
  const receipt = t.state.mortalityV4.deaths[0];
  assert.ok(Math.abs(receipt.atSeconds - 12) < 1e-8);
  assert.equal(death.validCompanionDeathReceiptV4(receipt), true);
  assert.ok(insertion.restoreHuntInsertion(clone(t.state), t.state.runId, t.world));
  assert.equal(death.validCompanionDeathReceiptV4({ ...receipt, atSeconds: 11.99 }), false);
});

test('rescue, interrupted contact and inactive lava restart the continuous exposure; the old insertion never gains this rule', () => {
  const t = danger();
  for (let frame = 0; frame < 70; frame++) t.step();
  const seconds = t.state.mortalityV4.exposures[0].seconds;
  t.step(0); assert.equal(t.state.mortalityV4.exposures[0].seconds, seconds, 'zero simulation delta cannot advance death');
  t.actor.x = t.lava.x + t.lava.width + 80; t.step(); assert.equal(t.state.mortalityV4.exposures.length, 0);
  t.actor.x = t.lava.x + 100; t.step(); assert.ok(t.state.mortalityV4.exposures[0].seconds <= .1);
  const inactive = { ...t.world, hazards: t.world.hazards.map(h => h.id === t.lava.id
    ? { ...h, cycle: { periodSeconds: 1000, activeSeconds: 1, phaseSeconds: 0 } } : h) };
  t.step(.1, inactive); assert.equal(t.state.mortalityV4.exposures.length, 0);
  t.step();
  t.player.x = t.actor.x - 70;
  assert.equal(insertion.aidHuntCompanion(t.actor, t.player, t.world, [], t.state.mortalityV4), true);
  assert.equal(t.actor.status, 'active'); assert.equal(t.state.mortalityV4.exposures.length, 0);
  assert.equal(t.player.medicomps, 3);
  const legacy = danger('apprentice-narek', { legacy: true });
  for (let frame = 0; frame < 500; frame++) legacy.step();
  assert.equal(legacy.actor.status, 'downed'); assert.equal(legacy.state.mortalityV4, undefined);
  assert.ok(insertion.restoreHuntInsertion(clone(legacy.state), legacy.state.runId, legacy.world));
  const ordinary = danger(); ordinary.actor.x = 700;
  for (let frame = 0; frame < 500; frame++) ordinary.step();
  assert.equal(ordinary.actor.status, 'downed'); assert.deepEqual(ordinary.state.mortalityV4.deaths, []);
});

test('a dead ally cannot receive aid, block evacuation, be extracted or be classified as missing', () => {
  const t = danger(); for (let frame = 0; frame < 120; frame++) t.step();
  t.player.x = t.actor.x - 70;
  const charges = t.player.medicomps;
  assert.equal(insertion.aidHuntCompanion(t.actor, t.player, t.world, [], t.state.mortalityV4), false);
  assert.equal(t.player.medicomps, charges);
  const survivor = t.state.companions[0];
  survivor.x = t.world.extraction.x - survivor.width / 2; survivor.grounded = true;
  assert.deepEqual(insertion.missingHuntCompanions(t.state, t.world), []);
  assert.equal(insertion.beginHuntCompanionBoarding(t.state, t.world), true);
  insertion.completeHuntCompanionBoarding(t.state);
  const result = insertion.huntInsertionOutcome(t.state, t.state.mortalityV4.runId);
  assert.equal(result.members.find(row => row.id === t.actor.id).status, 'dead');
  assert.deepEqual(result.extracted, ['karhek']); assert.deepEqual(result.leftBehind, []); assert.deepEqual(result.injured, []);
});

test('native decoder rejects foreign receipts, future rules, invented terminal status and missing receipt', () => {
  const t = danger(); for (let frame = 0; frame < 120; frame++) t.step();
  for (const modify of [
    state => { delete state.mortalityV4; },
    state => { state.mortalityV4.version = 2; },
    state => { state.mortalityV4.deaths[0].hazardId = 'v-steam-center'; },
    state => { state.mortalityV4.deaths[0].memberId = 'karhek'; },
    state => { state.mortalityV4.deaths[0].exposureSeconds = 1; },
    state => { state.mortalityV4.deaths[0].runId = 'another-run'; },
    state => { state.companions[1].status = 'active'; state.companions[1].health = 1; },
  ]) {
    const changed = clone(t.state); modify(changed);
    assert.equal(insertion.restoreHuntInsertion(changed, t.state.runId, t.world), null);
  }
});

function nativeDanger() {
  const base = saves.defaultSave('2026-12-01T10:00:00.000Z');
  const mission = MISSION_BY_ID['volcano-bad-blood'];
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', 'apprentice-narek'] };
  const state = runtime.makeGameState(mission, base.loadout, base.inventory, 'hunter', base.appearance,
    true, false, 7, base.exploration, plan, 'native-death-v4-7', 'classic-predator-spaceship');
  state.insertion.mortalityV4 = death.createCompanionMortalityV4(state.insertionRunId, mission.id, 7);
  const actor = state.insertion.companions[1];
  const lava = state.world.hazards.find(hazard => hazard.kind === 'lava');
  Object.assign(actor, { x: lava.x + 100, y: state.world.floorY - actor.height, order: 'hold' });
  insertion.hurtHuntCompanion(actor, actor.maxHealth + 1);
  state.elapsed = 2;
  const tick = () => { state.elapsed += .1; runtime.updateHuntInsertionCompanions(state, mission, .1); };
  return { base, mission, plan, state, actor, tick };
}

test('real HuntCanvas freezes a failed death write, retries the identical checkpoint and preserves the death over an older checkpoint', () => {
  const t = nativeDanger(), old = runtime.captureCheckpoint(t.state, 'retry');
  let permit = false;
  const writes = [];
  runtime.attachCompanionDeathLifecycleV4(t.state, payload => { writes.push(JSON.stringify(payload)); return permit; });
  for (let frame = 0; frame < 120; frame++) t.tick();
  assert.equal(t.actor.status, 'dead'); assert.equal(t.state.paused, true); assert.equal(t.state.companionDeathBlockedV4, true);
  assert.equal(writes.length, 1);
  const candidate = JSON.parse(writes[0]);
  const receipts = runtime.readCompanionDeathsV4(candidate, { runId: t.state.insertionRunId,
    missionId: t.mission.id, encounterRun: 7, plan: t.plan });
  assert.equal(receipts?.length, 1, 'full native decoder admits the produced death checkpoint');
  assert.equal(runtime.readCompanionDeathsV4(candidate, { runId: 'foreign', missionId: t.mission.id, encounterRun: 7, plan: t.plan }), null);
  assert.equal(runtime.restoreCheckpoint(t.state, old, 'retry'), t.state, 'blocked write prevents rewind');
  assert.equal(runtime.commandHuntCompanion(t.state, t.actor.id, 'aid'), false);
  assert.equal(runtime.checkpointCompanionDeathsV4(t.state, true), false);
  assert.equal(writes[1], writes[0]);
  permit = true;
  assert.equal(runtime.checkpointCompanionDeathsV4(t.state, true), true);
  assert.equal(writes[2], writes[0]); assert.equal(t.state.companionDeathBlockedV4, false);
  delete old.insertion.mortalityV4; // An even older retry must not erase the confirmed receipt.
  const restored = runtime.restoreCheckpoint(t.state, old, 'retry');
  assert.equal(restored.insertion.companions[1].status, 'dead');
  assert.deepEqual(restored.insertion.mortalityV4.deaths, receipts);
  assert.ok(restored.elapsed >= receipts[0].atSeconds);
  assert.ok(runtime.readCompanionDeathsV4(runtime.persistencePayloadFor(restored), { runId: t.state.insertionRunId,
    missionId: t.mission.id, encounterRun: 7, plan: t.plan }));
});

test('the durable reader admits an older own retry but rejects another mission, attempt, plan or run', () => {
  const t = nativeDanger(), old = runtime.persistencePayloadFor(t.state);
  for (let frame = 0; frame < 120; frame++) t.tick();
  const payload = runtime.persistencePayloadFor(t.state);
  const expected = { runId: t.state.insertionRunId, missionId: t.mission.id, encounterRun: 7, plan: t.plan };
  assert.ok(runtime.readCompanionDeathsV4({ ...payload, retryCheckpoint: old.snapshot }, expected));
  const legacy = nativeDanger(); delete legacy.state.insertion.mortalityV4;
  assert.ok(runtime.readCompanionDeathsV4({ ...payload, retryCheckpoint: runtime.persistencePayloadFor(legacy.state).snapshot }, expected));
  for (const options of [
    { missionId: 'jungle-vey' }, { encounterRun: 8 },
    { plan: { version: 1, method: 'ship', team: 'solo' } }, { runId: 'other-outer-run' },
  ]) {
    const mission = MISSION_BY_ID[options.missionId ?? t.mission.id], attempt = options.encounterRun ?? 7;
    const donor = runtime.makeGameState(mission, t.base.loadout, t.base.inventory, 'hunter', t.base.appearance,
      true, false, attempt, t.base.exploration, options.plan ?? t.plan, options.runId ?? t.state.insertionRunId,
      'classic-predator-spaceship');
    donor.insertion.mortalityV4 = death.createCompanionMortalityV4(donor.insertionRunId, mission.id, attempt);
    const retry = runtime.persistencePayloadFor(donor);
    assert.ok(runtime.readCompanionDeathsV4(retry, { runId: donor.insertionRunId, missionId: mission.id,
      encounterRun: attempt, plan: donor.insertion.plan }), 'donor checkpoint is independently valid');
    assert.equal(runtime.readCompanionDeathsV4({ ...payload, retryCheckpoint: retry.snapshot }, expected), null);
  }
});

test('a same-tick player death follows the confirmed companion receipt; a refused receipt freezes before that damage', () => {
  for (const permit of [true, false]) {
    const t = nativeDanger(), writes = [];
    for (let frame = 0; frame < 119; frame++) t.tick();
    const lava = t.state.world.hazards.find(hazard => hazard.kind === 'lava');
    Object.assign(t.state.player, { x: lava.x + 100, y: t.state.world.floorY - t.state.player.height,
      health: 1, medicomps: 0, invulnerability: 0, grounded: true });
    // Scenario admission: the target arena is already open. The tracking gate
    // otherwise moves the player back before they can touch this lava pool.
    t.state.phase = 'target'; t.state.boss.active = true;
    runtime.attachCompanionDeathLifecycleV4(t.state, payload => {
      assert.ok(t.state.player.health > 0, 'receipt is produced before the lethal environmental damage');
      const receipts = runtime.readCompanionDeathsV4(payload, { runId: t.state.insertionRunId,
        missionId: t.mission.id, encounterRun: 7, plan: t.plan });
      assert.equal(receipts?.length, 1); writes.push(payload); return permit;
    });
    const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
      previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
    runtime.stepGame(t.state, t.mission, t.base.loadout, t.base.inventory, t.base.appearance, 'hunter', input, .1,
      () => assert.fail('failure confirmation belongs to the existing host flow'));
    assert.equal(t.actor.status, 'dead'); assert.equal(writes.length, 1);
    if (permit) {
      assert.equal(t.state.phase, 'dead', JSON.stringify({ player: { x: t.state.player.x, y: t.state.player.y,
        health: t.state.player.health, invulnerability: t.state.player.invulnerability }, lava,
        environmentDamage: t.state.environmentDamage, paused: t.state.paused }));
      assert.equal(t.state.player.health, 0);
      assert.equal(runtime.persistencePayloadFor(t.state), null, 'the terminal player phase does not request another death write');
      const result = runtime.resultFor(t.state, t.mission, 'hunter', 'failed');
      assert.equal(result.insertionOutcome.members.find(row => row.id === t.actor.id).status, 'dead');
      assert.equal(result.insertionOutcome.extracted.includes(t.actor.id), false);
      runtime.updateHuntInsertionCompanions(t.state, t.mission, .1); assert.equal(writes.length, 1);
    } else {
      assert.equal(t.state.player.health, 1); assert.equal(t.state.companionDeathBlockedV4, true);
      assert.equal(t.state.paused, true);
    }
  }
});

test('campaign-confirmed death overlays an older living sidecar without a mortality extension', () => {
  const t = nativeDanger();
  for (let frame = 0; frame < 120; frame++) t.tick();
  const receipts = clone(t.state.insertion.mortalityV4.deaths);
  const old = nativeDanger(); delete old.state.insertion.mortalityV4;
  old.actor.health = old.actor.maxHealth; old.actor.status = 'active'; old.actor.x = 800;
  assert.equal(runtime.restoreConfirmedCompanionDeathsV4(old.state, receipts, 7), true);
  assert.equal(old.actor.status, 'dead'); assert.equal(old.actor.health, 0);
  assert.deepEqual(old.state.insertion.mortalityV4.deaths, receipts);
  assert.ok(old.state.elapsed >= receipts[0].atSeconds);
  const payload = runtime.persistencePayloadFor(old.state);
  assert.deepEqual(runtime.readCompanionDeathsV4(payload, { runId: old.state.insertionRunId,
    missionId: old.mission.id, encounterRun: 7, plan: old.plan }), receipts);
  const foreign = nativeDanger(); delete foreign.state.insertion.mortalityV4;
  assert.equal(runtime.restoreConfirmedCompanionDeathsV4(foreign.state, [{ ...receipts[0], encounterRun: 8 }], 7), false);
});

test('abandon alone invents no death; a body still in lava continues its already visible physical exposure', () => {
  const scene = nativeDanger(); scene.tick();
  Object.assign(scene.state.player, { grounded: true, x: scene.state.world.extraction.x - scene.state.player.width / 2 });
  scene.state.phase = 'extraction';
  assert.equal(runtime.commandHuntCompanion(scene.state, scene.actor.id, 'leave'), true);
  assert.match(scene.state.message, /danger continue/);
  assert.doesNotMatch(scene.state.message, /rapatriement devra/);
  const t = danger(); for (let frame = 0; frame < 50; frame++) t.step();
  t.actor.status = 'left-behind';
  assert.equal(t.state.mortalityV4.deaths.length, 0);
  for (let frame = 0; frame < 69; frame++) t.step();
  assert.equal(t.actor.status, 'left-behind');
  t.step(); assert.equal(t.actor.status, 'dead');
  const alive = danger(); alive.actor.x = 700; alive.actor.status = 'left-behind';
  for (let frame = 0; frame < 200; frame++) alive.step();
  assert.equal(alive.actor.status, 'left-behind'); assert.equal(alive.state.mortalityV4.deaths.length, 0);
});

test('native pause does not consume rescue time and the HUD names the rescue window', () => {
  const t = nativeDanger(); t.tick();
  const critical = clone(t.state.insertion.mortalityV4.exposures);
  t.state.paused = true;
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  for (let frame = 0; frame < 800; frame++) runtime.stepGame(t.state, t.mission, t.base.loadout, t.base.inventory,
    t.base.appearance, 'hunter', input, .1, () => assert.fail('paused simulation cannot finish'));
  assert.deepEqual(t.state.insertion.mortalityV4.exposures, critical);
  const ui = runtime.snapshot(t.state, t.mission);
  assert.ok(ui.insertion.members[1].lavaRescueSecondsV4 > 11.8 && ui.insertion.members[1].lavaRescueSecondsV4 < 12);
});

test('permanent roster survives export/import, rejects care and new boarding, and gives no field XP to the dead apprentice', () => {
  const f = apprenticeNativeFixtureV3(load, { id: 'apprentice-narek' }), ready = f.ready();
  const missionId = f.profile.missionId, encounterRun = ready.missionProgress[missionId].attempts, runId = 'native-death-campaign-v4';
  const binding = { ownerCreatedAt: f.owner, missionId, encounterRun, shipId: f.shipId, insertion: f.plan };
  const bound = residence.bindCompanionResidenceMission(ready, binding);
  assert.equal(bound.accepted, true, bound.message);
  const t = danger(f.id);
  t.state.mortalityV4 = death.createCompanionMortalityV4(runId, missionId, encounterRun);
  for (let frame = 0; frame < 120; frame++) t.step();
  const receipts = t.state.mortalityV4.deaths;
  const committed = triad.recordExpeditionDeathsV4(ready.expeditionRoster, f.owner, runId, f.plan, f.shipId, receipts);
  assert.ok(committed);
  const arrivalState = arrival.completePlanetArrivalHandoff(arrival.requestPlanetArrivalHandoff(arrival.createPlanetArrival({
    ...binding, runId, personalShipId: f.shipId, hunterPresetId: ready.appearance.presetId })));
  const current = { ...ready, companionResidence: bound.state, expeditionRoster: committed, planetArrival: arrivalState };
  assert.equal(residence.evaluateCompanionResidenceCampaign(current.companionResidence, current).allowed, true);
  assert.equal(triad.expeditionTrioReady(committed, f.owner, f.shipId, f.plan), false);
  assert.equal(triad.expeditionInsertionContinuityV4(committed, f.owner, f.shipId, f.plan, arrivalState), true);
  for (const override of [{ status: 'prepared' }, { runId: 'other' }, { encounterRun: encounterRun + 1 }])
    assert.equal(triad.expeditionInsertionContinuityV4(committed, f.owner, f.shipId, f.plan, { ...arrivalState, ...override }), false);
  assert.match(residence.expeditionBoardingIssue(current, f.id, f.shipId), /décédé/);
  assert.equal(triad.careForExpeditionMember(committed, f.owner, f.id, 1000, 'missing'), null);
  assert.equal(triad.careForExpeditionMember(committed, f.owner, f.id, 1000, 'recovering'), null);
  assert.equal(residence.companionCareOfferV28(f.context(current, 'medical-bay'), f.id), null);
  assert.equal(triad.expeditionDeathsPreservedV4(committed, ready.expeditionRoster, f.owner), false);
  assert.equal(triad.expeditionDeathsPreservedV4(committed, clone(committed), f.owner), true);
  const bad = clone(committed); bad.members.find(row => row.id === f.id).deathV4.version = 2;
  assert.equal(triad.inspectExpeditionRoster(bad, f.owner).status, 'future-version');
  const survivor = t.state.companions[0]; survivor.x = t.world.extraction.x - survivor.width / 2; survivor.grounded = true;
  insertion.beginHuntCompanionBoarding(t.state, t.world); insertion.completeHuntCompanionBoarding(t.state);
  const outcome = insertion.huntInsertionOutcome(t.state, runId);
  const settledRoster = triad.settleExpeditionOutcome(committed, f.owner, runId, f.plan, f.shipId, outcome);
  assert.ok(settledRoster);
  const inventedSurvivor = clone(outcome); inventedSurvivor.members[1].status = 'extracted'; inventedSurvivor.members[1].health = 1;
  delete inventedSurvivor.members[1].deathV4; inventedSurvivor.extracted.push(f.id); inventedSurvivor.injured.push(f.id);
  assert.equal(triad.settleExpeditionOutcome(committed, f.owner, runId, f.plan, f.shipId, inventedSurvivor), null);
  // Prepared mission success is admitted only to test the real settlement;
  // the terminal body and native extraction outcome above are not fabricated.
  const result = f.rawResult(missionId, { insertionOutcome: outcome });
  const progressed = { ...saves.applyMissionResult(current, result), expeditionRoster: settledRoster, planetArrival: null, planetArrivalRun: null };
  const settled = residence.settleCompanionResidenceMission(current, progressed, result,
    { ownerSaveCreatedAt: f.owner, missionId, encounterRun, runId });
  assert.equal(settled.accepted, true, settled.message);
  const finalSave = { ...progressed, companionResidence: settled.state };
  const imported = saves.parseSaveImport(saves.exportSave(finalSave));
  assert.ok(imported.save, imported.failure);
  assert.equal(imported.save.planetArrival, null, 'the completed hunt no longer provides an arrival mission guard');
  for (const missionId of ['unknown-companion-death-mission', '__proto__', 'constructor']) {
    const archive = JSON.parse(saves.exportSave(finalSave));
    archive.save.expeditionRoster.members.find(row => row.id === f.id).deathV4.missionId = missionId;
    const rejected = saves.parseSaveImport(JSON.stringify(archive));
    assert.equal(rejected.failure, 'invalid-save', `closed campaign must refuse unknown receipt mission ${missionId}`);
    assert.equal(rejected.save, null);
    assert.throws(() => saves.exportSave(archive.save), /invalid campaign save/);
  }
  const view = dossier.apprenticeFieldDossierV3(imported.save, f.id);
  assert.equal(view.availability, 'dead'); assert.equal(view.mastery.xp, 0); assert.equal(view.receipts.length, 0);
  assert.deepEqual(triad.getExpeditionDeathsV4(imported.save.expeditionRoster, f.owner), receipts);
  assert.equal(residence.companionResidencePresence(imported.save, f.host).find(row => row.id === f.id).avatarVisible, false);
  const freed = f.perform(imported.save, { type: 'reserve', id: f.id }, 'launch-airlock');
  assert.deepEqual(triad.getExpeditionDeathsV4(freed.expeditionRoster, f.owner), receipts);
  const offer = departures.companionDepartureOfferV29(f.context(freed), f.id);
  assert.equal(offer.ready, false); assert.equal(offer.nextAction, null); assert.equal(offer.legacy.canAssign, false);
  assert.match(offer.reason, /décédé/);
  for (const departureFor of [undefined, id => departures.companionDepartureOfferV29(f.context(freed), id)]) {
    const markup = qa.render('app/game/InsertionPlanPanel.tsx', { plan: f.plan, missionId, shipId: f.shipId,
      ownerCreatedAt: f.owner, roster: freed.expeditionRoster, clanMarks: freed.profile.clanMarks,
      campaignAccess: { allowed: true, reason: '' }, busy: false, departureFor,
      boardingIssue: id => residence.expeditionBoardingIssue(freed, id, f.shipId),
      onRecharge() {}, onChange() {}, onRecruit() {}, onAssign() {}, onReserve() {}, onCare() {},
    });
    const article = markup.match(new RegExp(`<article[^>]*data-expedition-member="${f.id}"[\\s\\S]*?</article>`))?.[0];
    assert.ok(article); assert.match(article, /[Dd]écédé/);
    assert.doesNotMatch(article, /undefined marques|Rejoindre les soins|Affecter au vaisseau|Préparer son quartier|Prêt à embarquer/);
  }
});
