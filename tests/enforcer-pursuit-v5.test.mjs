import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { enforcerEligibleCampaignV5, enforcerFixtureCanvasExportsV5 } from './helpers/enforcer-pursuit-v5-fixture.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = await nativeApprenticeQaV3({ canvas: true, canvasExports: [...enforcerFixtureCanvasExportsV5,
  'configureEnforcerPursuitV5', 'enforcerPursuitRuntimeV5', 'checkpointEnforcerPursuitV5', 'enforcerPursuitPayloadV5',
  'finishEnforcerPursuitV5', 'retryEnforcerPursuitV5', 'updateEnforcerPursuitV5', 'hurtPlayer', 'restoreCheckpoint', 'isRestorableEnforcerPursuitV5',
], modules: ['app/game/systems/enforcerPursuitV5.ts', 'app/game/EnforcerPursuitHuntV5.tsx',
  'app/game/systems/justice.ts', 'app/game/systems/planetArrival.ts', 'app/game/systems/spaceRoutesV159.ts',
  'app/game/systems/shipAcquisitionV89.ts', 'app/game/systems/shipReceiptV161.ts'] });
const h = qa.canvas, api = qa.load('app/game/systems/enforcerPursuitV5.ts');
const saves = qa.load('app/game/save.ts'), justice = qa.load('app/game/systems/justice.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts'), arrivals = qa.load('app/game/systems/planetArrival.ts');
const copy = value => JSON.parse(JSON.stringify(value));
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document'), originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
test.after(() => { for (const [key, descriptor] of [['document', originalDocument], ['navigator', originalNavigator]])
  if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; });
const eligible = enforcerEligibleCampaignV5(qa);
const destination = save => api.enforcerHuntDepartureV5(save, 'jungle-vey');
function command(save, input) {
  const before = JSON.stringify(save);
  const result = api.actEnforcerPursuitV5(save, { ...input, expectedRevision: save.enforcerPursuitV5?.revision ?? 0 });
  assert.equal(result.ok, true, result.message); assert.equal(JSON.stringify(save), before, 'immutable input');
  assert.equal(api.inspectEnforcerPursuitV5(result.save.enforcerPursuitV5, result.save.createdAt).status, 'valid');
  assert.equal(api.enforcerPursuitJusticeConsistentV5(result.save), true);
  if (input.type !== 'consume') assert.equal(api.enforcerPursuitSuccessorV5(save, result.save), true, input.type);
  return result.save;
}
function campaign(base = eligible, target = destination(base)) {
  let save = command(copy(base), { type: 'start', destination: target });
  save = command(save, { type: 'enter', runId: save.enforcerPursuitV5.active.runId });
  const run = save.enforcerPursuitV5.active, hunt = api.createEnforcerPursuitHuntV5();
  const config = { runId: run.runId, contextKey: run.contextKey, maxProtection: run.maxProtection };
  let state = h.makeGameState(hunt.mission, save.loadout, save.inventory, run.difficultyId, save.appearance,
    true, false, 1, undefined, undefined, undefined, undefined, hunt.level);
  h.configureEnforcerPursuitV5(state, config, run.difficultyId);
  let refuse = false; const writes = [], ordinary = [];
  const accept = input => {
    writes.push(copy(input)); if (refuse) return false;
    if (input.persistence) assert.equal(h.isRestorableEnforcerPursuitV5(input.persistence,
      { ...save.enforcerPursuitV5.active, result: input.result ?? null, persistence: input.persistence }), true, 'the full native reader validates every emitted candidate');
    save = command(save, input); return true;
  };
  const attach = () => h.enforcerPursuitRuntimeV5.set(state, {
    checkpoint: persistence => accept({ type: 'checkpoint', runId: run.runId, persistence }),
    finish: (result, persistence) => accept({ type: 'finish', runId: run.runId, result, persistence }), pending: null, finished: false,
  });
  attach(); assert.equal(h.checkpointEnforcerPursuitV5(state), true);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), previousGamepadButtons: [], activeGamepadIndex: null,
    gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const frame = (held = [], pressed = []) => {
    input.keyboardHeld = new Set(held); input.pressed = new Set(pressed);
    h.stepGame(state, hunt.mission, save.loadout, save.inventory, save.appearance, run.difficultyId, input, 1 / 60, result => ordinary.push(result));
    state.soundEvents.length = 0;
  };
  return { run, hunt, config, input, frame, writes, ordinary, accept,
    get save() { return save; }, get state() { return state; }, set refusal(value) { refuse = value; },
    settle() { save = command(save, { type: 'settle', runId: run.runId }); return save; },
    reload() {
      const current = save.enforcerPursuitV5.active.persistence, decoded = h.deserializeActiveHuntCheckpoint(current.snapshot, hunt.level);
      assert.ok(decoded, 'the complete native decoder accepts the saved interception');
      const fresh = h.makeGameState(hunt.mission, save.loadout, save.inventory, run.difficultyId, save.appearance, true, false, 1,
        undefined, undefined, undefined, undefined, hunt.level);
      h.configureEnforcerPursuitV5(fresh, config, run.difficultyId); state = h.restoreCheckpoint(fresh, decoded.checkpoint, 'resume'); attach(); return state;
    } };
}
function escape(f) {
  for (let frame = 0; frame < 3600 && !f.save.enforcerPursuitV5.active.result; frame++) {
    const dx = f.state.world.extraction.x - (f.state.player.x + f.state.player.width / 2);
    f.frame(dx > 75 ? ['right', ...(frame % 55 < 9 ? ['jump'] : [])] : [],
      frame % 55 === 0 && dx > 75 ? ['jump'] : dx <= 120 && frame % 10 === 0 ? ['interact'] : []);
  }
  assert.equal(f.save.enforcerPursuitV5.active.result?.outcome, 'escaped', `physical exit at ${f.state.player.x},${f.state.player.y}`);
}

test('the real V3 offence receives an applicable warrant; race, exile, false accusation and unrelated routes do not create an interception', () => {
  assert.deepEqual(api.createEnforcerPursuitHuntV5().errors, []);
  assert.equal(api.enforcerPursuitGateV5(eligible, destination(eligible)).kind, 'intercept');
  for (const choice of [null, 'rupture', 'investigator']) {
    const clean = saves.defaultSave('2026-12-10T13:00:00.000Z');
    if (choice) clean.justice = justice.applyJusticeAction(clean.justice, { type: 'choose-origin', choice }).progress;
    assert.equal(api.enforcerPursuitGateV5(clean, destination(clean)).kind, 'clear', String(choice));
  }
  const unsent = copy(eligible);
  for (const proof of unsent.justice.evidence) proof.transmittedTo = ['homeworld'];
  assert.equal(api.enforcerPursuitGateV5(unsent, destination(unsent)).kind, 'clear');
  for (const fake of ['invented-mission', '__proto__', 'constructor']) assert.equal(api.validEnforcerDestinationV5({ ...destination(eligible), missionId: fake }), false);
  const renamed = copy(eligible); renamed.appearance.bodyMorphId = 'feral'; renamed.profile.hunterName = 'Un autre nom';
  assert.equal(api.enforcerPursuitGateV5(renamed, destination(renamed)).kind, 'intercept', 'appearance and name neither erase nor create guilt');
  for (const systemId of ['system-vardos', 'system-acheron', 'system-pelagos', 'system-umbra', 'system-tempest', 'system-mycora']) {
    const remote = copy(eligible), state = routes.createSpaceRoutesV159(remote.createdAt);
    state.currentSystemId = systemId; state.location = { kind: 'system', systemId }; remote.spaceRoutesV159 = state;
    assert.equal(routes.inspectSpaceRoutesV159(state, remote.createdAt).status, 'valid', 'admitted physical V159 location');
    const next = destination(remote); assert.ok(next, 'the ordinary hunt still has a valid destination');
    assert.equal(api.enforcerPursuitGateV5(remote, next).kind, 'clear', 'no clan interceptor in ' + systemId);
  }
});

test('announced surrender opens the existing detention; normal conditional release keeps the resolved historic offence without blocking the next departure', () => {
  let save = command(copy(eligible), { type: 'start', destination: destination(eligible) });
  const id = save.enforcerPursuitV5.active.runId;
  assert.equal(save.enforcerPursuitV5.active.entered, false);
  assert.match(qa.render('app/game/EnforcerPursuitHuntV5.tsx', { save, onCommand: () => true }), /capture vivante/);
  save = command(save, { type: 'surrender', runId: id });
  assert.ok(save.justice.detention); assert.deepEqual(save.inventory, eligible.inventory);
  save = command(save, { type: 'settle', runId: id });
  const released = justice.applyJusticeAction(save.justice, { type: 'resolve-case', incidentId: 'predation-native01', method: 'conditional-release' });
  assert.equal(released.ok, true, released.message);
  const next = { ...save, justice: released.progress };
  assert.equal(api.enforcerPursuitJusticeConsistentV5(next), true);
  assert.equal(api.enforcerPursuitSuccessorV5(save, next), true);
  assert.equal(api.enforcerPursuitGateV5(next, destination(next)).kind, 'clear');
  assert.equal(next.justice.declaration, 'bad-blood', 'release does not rewrite the recorded crime');
  assert.equal(api.enforcerPursuitJusticeConsistentV5(saves.defaultSave('2026-12-11T13:00:00.000Z')), true);
});

test('native pursuit runs from its real spawn through the obstacles and permits a physical escape without mission, trophy or apprenticeship credit', () => {
  const f = campaign(), bossX = f.state.boss.x;
  for (let frame = 0; frame < 25; frame++) f.frame();
  assert.notEqual(f.state.boss.x, bossX, 'an actual native pursuer approaches the last perceived player');
  escape(f);
  assert.equal(f.ordinary.length, 0); assert.equal(f.state.kills, 0);
  assert.equal(f.save.justice.warrants.some(w => w.status === 'active'), true);
  const save = f.settle();
  assert.deepEqual(save.profile, eligible.profile); assert.deepEqual(save.missionProgress, eligible.missionProgress);
  assert.deepEqual(save.trophies, eligible.trophies); assert.deepEqual(save.apprenticeMentorshipV2, eligible.apprenticeMentorshipV2);
  assert.equal(api.enforcerPursuitGateV5(save, destination(save)).kind, 'clearance');
  assert.equal(save.enforcerPursuitV5.records[0].result.extracted, true);
});

test('finite capture protection breaks through the normal weapon resolver and the same surviving officer withdraws without a corpse or duplicate crime', () => {
  const f = campaign(); const initialCases = copy(f.save.justice.incidents);
  h.damageEnemy(f.state, f.hunt.mission, f.state.boss, f.run.maxProtection + 1, 'melee', 'player');
  assert.equal(f.state.enforcerPursuitV5.protection, 0); assert.equal(f.state.boss.alive, true);
  assert.equal(f.state.kills, 0); assert.equal(f.state.huntRites.corpses.length, 0);
  for (let frame = 0; frame < 95; frame++) f.frame();
  assert.equal(f.state.boss.active, false);
  escape(f); const save = f.settle();
  assert.deepEqual(save.justice.incidents, initialCases);
  assert.equal(save.enforcerPursuitV5.records[0].result.protection, 0);
});

test('a capture strike stops at one integrity, persists detention and cannot trigger Second Wind, a death screen or a Hardcore death', () => {
  const f = campaign(), medicine = f.state.player.medicomps;
  h.hurtPlayer(f.state, 99999, f.hunt.mission, f.state.boss.x);
  assert.equal(f.state.player.health, 1); assert.notEqual(f.state.phase, 'dead'); assert.equal(f.state.secondWindUsed, false);
  assert.equal(f.state.player.medicomps, medicine); assert.equal(f.save.enforcerPursuitV5.active.result.outcome, 'captured');
  assert.ok(f.save.justice.detention); assert.deepEqual(f.save.hardcoreV155, eligible.hardcoreV155);
  assert.equal(f.ordinary.length, 0); assert.deepEqual(f.save.inventory, eligible.inventory);
  const elapsed = f.state.elapsed; for (let frame = 0; frame < 60; frame++) f.frame(['right']);
  assert.equal(f.state.elapsed, elapsed); assert.equal(f.state.player.health, 1);
});

test('the native capteur actually telegraphs, strikes and captures a stationary hunter without a synthetic damage event', () => {
  const f = campaign(); let sawTelegraph = false;
  for (let frame = 0; frame < 3600 && !f.save.enforcerPursuitV5.active.result; frame++) {
    f.frame(); if (f.state.boss.telegraph > 0) sawTelegraph = true;
  }
  assert.equal(sawTelegraph, true); assert.ok(f.state.damageTaken > 0);
  assert.equal(f.save.enforcerPursuitV5.active.result?.outcome, 'captured');
  assert.equal(f.state.player.health, 1); assert.ok(f.save.enforcerPursuitV5.active.result.elapsedSeconds > 1);
  assert.equal(f.ordinary.length, 0);
});

test('failed terminal persistence freezes the exact native candidate; retry cannot turn a capture into an escape or rewind its timestamp', () => {
  const f = campaign(); for (let frame = 0; frame < 15; frame++) f.frame();
  f.refusal = true; h.hurtPlayer(f.state, 99999, f.hunt.mission, f.state.boss.x);
  assert.equal(f.state.enforcerPursuitBlockedV5, true); assert.equal(f.save.enforcerPursuitV5.active.result, null);
  const first = copy(f.writes.at(-1)), elapsed = f.state.elapsed;
  for (let frame = 0; frame < 120; frame++) f.frame(['right'], ['interact']);
  assert.equal(f.state.elapsed, elapsed); assert.equal(h.finishEnforcerPursuitV5(f.state, 'escaped'), false);
  assert.equal(h.retryEnforcerPursuitV5(f.state), false); assert.deepEqual(f.writes.at(-1), first);
  f.refusal = false; assert.equal(h.retryEnforcerPursuitV5(f.state), true); assert.deepEqual(f.writes.at(-1), first);
  assert.equal(f.save.enforcerPursuitV5.active.result.outcome, 'captured'); assert.equal(f.state.paused, true);
});

test('complete native checkpoints resume the same route, protection and body; foreign or earlier checkpoints and retry are rejected', () => {
  const f = campaign(), early = h.captureCheckpoint(f.state, 'resume');
  for (let frame = 0; frame < 12; frame++) f.frame();
  h.damageEnemy(f.state, f.hunt.mission, f.state.boss, 55, 'weapon', 'player');
  assert.equal(h.checkpointEnforcerPursuitV5(f.state), true);
  const prior = copy(f.state.enforcerPursuitV5), elapsed = f.state.elapsed;
  f.reload(); assert.deepEqual(f.state.enforcerPursuitV5, prior); assert.equal(f.state.elapsed, elapsed);
  assert.throws(() => h.restoreCheckpoint(f.state, early, 'resume'), /interception/);
  assert.throws(() => h.restoreCheckpoint(f.state, h.captureCheckpoint(f.state, 'resume'), 'retry'), /interception/);
  const foreign = h.captureCheckpoint(f.state, 'resume'); foreign.enforcerPursuitV5.runId += '-foreign';
  assert.throws(() => h.restoreCheckpoint(f.state, foreign, 'resume'), /interception/);
  const malformed = copy(f.save); malformed.enforcerPursuitV5.active.destination.missionId = 'unknown';
  assert.equal(api.inspectEnforcerPursuitV5(malformed.enforcerPursuitV5, malformed.createdAt).status, 'invalid-save');
});

test('escape needs physical proximity and two continuous seconds without perceived contact; pause and concealment cannot invent a remote exit', () => {
  const f = campaign();
  assert.equal(h.finishEnforcerPursuitV5(f.state, 'escaped'), false);
  // Targeted perception admission: both bodies are placed either side of the
  // existing solid counterfort. This is separate from the traversal test.
  Object.assign(f.state.boss, { x: 830, y: f.state.world.floorY - f.state.boss.height });
  Object.assign(f.state.player, { x: 1100, y: f.state.world.floorY - f.state.player.height });
  f.state.elapsed = 3;
  for (let step = 0; step < 25; step++) { f.state.elapsed += .1; h.updateEnforcerPursuitV5(f.state, f.hunt.mission, .1); }
  assert.ok(f.state.enforcerPursuitV5.contactLostSeconds >= 2);
  assert.equal(h.finishEnforcerPursuitV5(f.state, 'escaped'), false, 'loss of contact alone is not extraction');
  f.state.paused = true; const lost = f.state.enforcerPursuitV5.contactLostSeconds;
  h.updateEnforcerPursuitV5(f.state, f.hunt.mission, 1); assert.equal(f.state.enforcerPursuitV5.contactLostSeconds, lost);
  f.state.paused = false; Object.assign(f.state.boss, { x: 300, y: f.state.world.floorY - f.state.boss.height });
  Object.assign(f.state.player, { x: 470, y: f.state.world.floorY - f.state.player.height, cloaked: false });
  f.state.elapsed += .1; h.updateEnforcerPursuitV5(f.state, f.hunt.mission, .1);
  assert.equal(f.state.enforcerPursuitV5.contactLostSeconds, 0, 'real visual reacquisition resets the clock');
});

test('a flee receipt belongs to one exact departure; consumption is accepted only with the same newly-created campaign arrival', () => {
  const f = campaign(); escape(f); const save = f.settle(), dest = destination(save), id = 'enforcer-v5-real-arrival';
  const consumed = api.consumeEnforcerClearanceV5(save, dest, id); assert.equal(consumed.ok, true, consumed.message);
  assert.equal(api.enforcerPursuitSuccessorV5(save, consumed.save), false, 'a bare token write is not a departure');
  const arrival = arrivals.createPlanetArrival({ ownerCreatedAt: save.createdAt, runId: id, missionId: dest.missionId,
    encounterRun: dest.encounterRun, personalShipId: 'classic-predator-spaceship', hunterPresetId: save.appearance.presetId });
  assert.ok(arrival); const joined = { ...consumed.save, planetArrival: arrival };
  assert.equal(api.enforcerPursuitSuccessorV5(save, joined), true);
  assert.equal(api.enforcerPursuitSuccessorV5(save, { ...joined, planetArrival: { ...arrival, runId: 'different-departure' } }), false);
  assert.equal(api.enforcerPursuitSuccessorV5(joined, save), false, 'old campaign cannot restore a spent passage');
  const newerCrime = copy(save); newerCrime.justice = justice.recordYautjaPredationV2(newerCrime.justice, { caseId: 'predation-native02', context: 'unprovoked-ambush', result: 'attacked' });
  assert.notEqual(api.enforcerPursuitGateV5(newerCrime, destination(newerCrime)).kind, 'clearance');
  const elsewhere = copy(save); elsewhere.justice.intervention = { stage: 'summoned', jurisdictionId: 'homeworld', remainingBudget: 1, cooldownTicks: 0 };
  assert.equal(api.enforcerPursuitGateV5(elsewhere, destination(elsewhere)).kind, 'blocked', 'a passage does not release another existing procedure');
  const newAllegation = copy(save);
  for (const action of [{ type: 'choose-origin', choice: 'investigator' }, { type: 'transmit-evidence', evidenceId: 'forged-signature', jurisdictionId: 'homeworld' }]) {
    const changed = justice.applyJusticeAction(newAllegation.justice, action); assert.equal(changed.ok, true, changed.message); newAllegation.justice = changed.progress;
  }
  const warrant = newAllegation.justice.warrants.find(w => w.incidentId === 'falsified-mark-case'); assert.ok(warrant);
  newAllegation.justice = justice.applyJusticeAction(newAllegation.justice, { type: 'share-warrant', warrantId: warrant.id, jurisdictionId: 'clan-core' }).progress;
  assert.notEqual(api.enforcerPursuitGateV5(newAllegation, destination(newAllegation)).kind, 'clearance', 'a later allegation is not silently covered by the old passage');
});

test('clan route interception binds the actual ship receipt, endpoints and next trip; neutral and wild routes do not inherit clan warrants', () => {
  let save = playShipAcquisitionV161(qa, copy(eligible));
  save.spaceRoutesV159 = routes.createSpaceRoutesV159(save.createdAt);
  const dest = api.enforcerSpaceDepartureV5(save, 'route-oseris-nivalis');
  assert.ok(dest); assert.equal(dest.tripSequence, save.spaceRoutesV159.tripSequence + 1);
  assert.equal(api.enforcerPursuitGateV5(save, dest).kind, 'intercept');
  assert.equal(api.enforcerSpaceDepartureV5(save, 'route-oseris-cinder'), null);
  assert.equal(api.enforcerSpaceDepartureV5(save, 'route-nivalis-naraka'), null);
  assert.equal(api.enforcerPursuitGateV5(save, { ...dest, hullInstanceId: 'another-hull' }).kind, 'blocked');
  const f = campaign(save, dest); escape(f); save = f.settle();
  const engaged = routes.actSpaceRoutesV159(save.spaceRoutesV159, { kind: 'engage', routeId: dest.routeId }, { ownerCreatedAt: save.createdAt, ship: routes.spacePersonalShipV159(save) });
  assert.equal(engaged.accepted, true, engaged.message);
  const consumed = api.consumeEnforcerClearanceV5(save, dest, engaged.state.trip.tripId); assert.equal(consumed.ok, true, consumed.message);
  assert.equal(api.enforcerPursuitSuccessorV5(save, { ...consumed.save, spaceRoutesV159: engaged.state }), true);
});
