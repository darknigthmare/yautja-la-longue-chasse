import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2 } from './helpers/reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78();
const catalogue = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const capture = source.load('app/game/systems/huntCaptureV2.ts');
const expedition = source.load('app/game/systems/reserveCaptureExpeditionV2.ts');
const hunts = source.load('app/game/systems/homeworldHuntsV242.ts');
const availability = source.load('app/game/systems/reserveCaptureAvailabilityV3.ts');
const fixture = JSON.parse(fs.readFileSync('tests/fixtures/reserve-v242-capture-before-protection-v5.json', 'utf8'));
const owner = fixture.owner, clone = value => structuredClone(value);
const roles = ['boss', 'giant', 'world-boss'];
let prerequisites;
function campaign() {
  return prerequisites ??= reserveCaptureCampaignV2({ source, owner, key: 'v242-protection-v5' });
}
function historicalSave(stage) {
  const save = { ...clone(campaign().game.save), ...clone(fixture[stage]) };
  for (const key of ['reserveCaptureExpeditionV2', 'reserveCaptureIntakeV2', 'reserveHuntV1']) if (save[key] === null) delete save[key];
  return save;
}
function seedHistorical(stage) {
  const h = campaign(), save = historicalSave(stage);
  const parsed = h.saves.parseSaveImport(JSON.stringify(save));
  assert(parsed.save, stage + ': ' + parsed.failure);
  h.game.storage.values.set(h.game.key, JSON.stringify(parsed.save));
  const reopened = h.saves.loadSaveWithStatus(h.game.storage, h.game.key);
  assert(reopened.loaded); h.game.save = reopened.save;
  return h;
}
function commit(h, command) {
  const before = h.game.save, result = expedition.runReserveCaptureExpeditionCommandV2(before, command);
  assert(result.ok, result.message);
  const next = { ...before, ...result.update };
  assert.equal(expedition.reserveCaptureExpeditionSuccessorV2(before, next), true);
  const written = h.saves.writeSaveWithStatus(next, h.game.storage, h.game.key);
  assert(written.persisted, written.failure); h.game.save = written.save;
  return written.save;
}

test('all thirty protected V242 names belong to real defeat contracts and lifetime trophy identities', () => {
  let protectedCount = 0;
  for (const [region, names] of Object.entries(hunts.HUNT_REGIONAL_QUARRY_V242)) {
    const setup = { rankId: 'elite', expeditions: [], completedContracts: [] };
    const scene = { zoneId: 'elite-' + region, region, kind: 'elite', level: 0, width: 10000, height: 10000,
      spawn: { x: 650, y: 900 }, collision: () => false,
      enemySpawns: roles.map((role, index) => ({ id: `elite-${region}-${role}`, role, x: 2000 + index * 1000, y: 2000 })) };
    const state = hunts.stepHuntsV242(hunts.createHuntsV242(setup),
      { ...scene.spawn, heading: 0, health: 100, energy: 100 }, scene, {}, 0).hunts;
    const initial = hunts.huntContractViewsV242(state, region).find(row => row.id === 'elite-' + region + '-apex');
    assert(initial); assert(initial.steps.every(step => !step.done));
    for (const role of roles) {
      const profile = catalogue.reserveCaptureDefinitionV2('homeworld-hunt-v242', region + '-' + role);
      const actor = state.zones[scene.zoneId].enemies.find(enemy => enemy.role === role);
      assert.equal(actor.label, names[role === 'world-boss' ? 'worldBoss' : role]);
      assert.equal(profile.name, actor.label);
      assert.equal(profile.eligibility, 'excluded');
      assert.match(profile.eligibilityReason, /identité nommée à trophée unique.*contrat régional/);
      assert.equal(capture.createHuntCaptureConfigV2(owner, 1, profile.source, profile.definitionId), null);
      assert.equal(catalogue.reserveCaptureHistoricalNamedV242(profile.source, profile.definitionId), true);
      // This is a unit contract fixture, not a claim that combat was played.
      actor.hp = 0; actor.phase = 'down'; state.kills.push(actor.id); protectedCount++;
    }
    const defeated = hunts.huntContractViewsV242(state, region).find(row => row.id === initial.id);
    assert(defeated.steps.every(step => step.done), 'native contract requires those same three defeats');
    const first = hunts.settleHuntsV242(undefined, owner, 'first-v242-return', state, { health: 100, returned: true });
    assert.equal(first.trophies.length, 3);
    const repeated = hunts.settleHuntsV242(first.state, owner, 'second-v242-return', state, { health: 100, returned: true });
    assert.equal(repeated.trophies.length, 0, 'the source never mints another trophy for the same named identity');
  }
  assert.equal(protectedCount, 30);
  for (const invalid of ['ash-marches-guard', 'new-region-boss', 'ash-marches-future-role'])
    assert.equal(catalogue.reserveCaptureHistoricalNamedV242('homeworld-hunt-v242', invalid), false);
  assert.equal(catalogue.reserveCaptureHistoricalNamedV242('unknown-source', 'ash-marches-boss'), false);
});

test('generic V242 guards remain open while false occurrence flags cannot reopen protected names', () => {
  for (const region of Object.keys(hunts.HUNT_REGIONAL_QUARRY_V242)) {
    const guard = capture.createHuntCaptureConfigV2(owner, 1, 'homeworld-hunt-v242', region + '-guard');
    assert(guard); assert.equal(catalogue.evaluateReserveCaptureOccurrenceV2(capture.huntCaptureOccurrenceV2(guard, null)).admissible, true);
    assert.equal(catalogue.evaluateReserveCaptureOccurrenceV2({ ...capture.huntCaptureOccurrenceV2(guard, null), mandatoryDeath: true }).admissible, false);
    for (const role of roles) {
      const existing = { ...guard, profileDefinitionId: region + '-' + role };
      assert.deepEqual(capture.readHuntCaptureConfigV2(existing), existing, 'the previously published configuration remains readable');
      const occurrence = capture.huntCaptureOccurrenceV2(existing, null);
      for (const patch of [{}, { unique: false, mandatoryDeath: false, questBlocking: false }, { historical: true }, { eligibility: 'eligible' }]) {
        const verdict = catalogue.evaluateReserveCaptureOccurrenceV2({ ...occurrence, ...patch });
        assert.equal(verdict.admissible, false, region + '/' + role);
        assert.match(verdict.reason, /trophée unique/);
      }
    }
  }
});

test('the real start reducer, availability readout and campaign writer refuse a new named departure', () => {
  const h = campaign(), save = clone(h.game.save), readout = expedition.reserveCaptureExpeditionReadoutV2(save);
  for (const profile of catalogue.RESERVE_CAPTURE_PROFILES_V2.filter(row => row.source === 'homeworld-hunt-v242' && row.role !== 'guard')) {
    const result = expedition.createReserveCaptureExpeditionV2(save, profile.source, profile.definitionId);
    assert.equal(result.ok, false); assert.equal(result.message, profile.eligibilityReason);
    const row = readout.profiles.find(item => item.id === profile.id), view = availability.reserveCaptureAvailabilityV3(row);
    assert.equal(row.available, false); assert.equal(view.status, 'excluded'); assert.equal(view.launchable, false);
    assert.equal(view.reason, profile.eligibilityReason);
  }
  const forged = { ...save, ...clone(fixture.start) };
  delete forged.reserveCaptureIntakeV2; delete forged.reserveHuntV1;
  assert.equal(expedition.reserveCaptureExpeditionSuccessorV2(save, forged), false, 'a historical decoder cannot bypass fresh start replay');
  const before = h.game.storage.getItem(h.game.key);
  assert.equal(h.saves.writeSaveWithStatus(forged, h.game.storage, h.game.key).persisted, false);
  assert.equal(h.game.storage.getItem(h.game.key), before, 'failed departure does not alter campaign bytes');
});

test('actual c189 active, terminal, pending and admitted V242 captures still parse without changing their evidence', () => {
  assert.equal(fixture.sourceCommit, 'c1895947d6bd14afdb6126fe999bf6544f574d1d');
  assert.deepEqual(fixture.observed.boardPhases, ['approach', 'hover', 'boarding', 'departure', 'complete']);
  assert(fixture.inputCount > 0);
  const h = campaign();
  for (const stage of ['start', 'active', 'terminal', 'settled', 'admitted']) {
    const save = historicalSave(stage), parsed = h.saves.parseSaveImport(JSON.stringify(save));
    assert(parsed.save, stage + ': ' + parsed.failure);
    for (const key of ['reserveCaptureExpeditionV2', 'reserveCaptureIntakeV2', 'reserveHuntV1'])
      assert.deepEqual(parsed.save[key] ?? null, fixture[stage][key], stage + ': exact ' + key);
  }
  const delivery = fixture.terminal.reserveCaptureExpeditionV2.pendingDelivery;
  assert.deepEqual(capture.readHuntCaptureDeliveryV2(delivery), delivery);
  const forged = clone(delivery); forged.witness.net.targetHealth = 0;
  assert.equal(capture.readHuntCaptureDeliveryV2(forged), null, 'historical acceptance still requires the live physical witness');
});

test('a saved pre-protection departure can checkpoint and continue its frozen native capture', () => {
  const h = seedHistorical('start'), session = h.game.save.reserveCaptureExpeditionV2;
  const { state } = reserveCaptureNativeStateV2(h, h.game.save, session);
  const snapshot = h.runtime.serializeActiveHuntCheckpoint(h.runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
  assert(snapshot);
  commit(h, expedition.reserveCaptureCheckpointCommandV2(session, { snapshot, elapsed: 0 }));
  assert.deepEqual(h.game.save.reserveCaptureExpeditionV2.snapshot, snapshot);
  const oldDelivery = fixture.terminal.reserveCaptureExpeditionV2.pendingDelivery;
  const { board, secure, ...netted } = oldDelivery.witness;
  const secured = capture.secureHuntCaptureV2({ ...netted, secure: null }, secure);
  assert(secured, 'the old active configuration is not stranded by closing new starts');
  assert.deepEqual(capture.boardHuntCaptureV2(secured, board), oldDelivery);
});

test('a real historical return settles and admits once through the canonical writer, retaining its receipt after reload', () => {
  const h = seedHistorical('active'), oldTerminal = fixture.terminal.reserveCaptureExpeditionV2;
  commit(h, { ...oldTerminal.lastCommand, type: 'finish', outcome: oldTerminal.outcome,
    delivery: oldTerminal.pendingDelivery, returnReportV2: oldTerminal.returnReportV2 });
  assert.deepEqual(h.game.save.reserveCaptureExpeditionV2, oldTerminal);
  commit(h, { type: 'settle', expectedRevision: oldTerminal.revision, commandId: 'historical-v242-settle' });
  const receipt = clone(h.game.save.reserveCaptureIntakeV2.pending[0]);
  assert.deepEqual(receipt, fixture.settled.reserveCaptureIntakeV2.pending[0]);
  const admission = h.admissionProposal(); h.commit(admission);
  assert.equal(h.game.save.reserveCaptureIntakeV2.pending.length, 0);
  assert.equal(h.game.save.reserveHuntV1.captives.length, 1);
  assert.deepEqual(h.game.save.reserveHuntV1.captives[0].provenance.receipt, receipt);
  const loaded = h.saves.loadSaveWithStatus(h.game.storage, h.game.key);
  assert(loaded.loaded); assert.deepEqual(loaded.save.reserveHuntV1.captives[0].provenance.receipt, receipt);
  assert.equal(h.saves.writeSaveWithStatus(admission.candidate, h.game.storage, h.game.key).persisted, true, 'identical confirmed admission is idempotent');
  assert.equal(h.saves.loadSaveWithStatus(h.game.storage, h.game.key).save.reserveHuntV1.captives.length, 1);
  const refused = expedition.createReserveCaptureExpeditionV2(h.game.save, 'homeworld-hunt-v242', 'ash-marches-boss');
  assert.equal(refused.ok, false, 'retaining the old individual never unlocks a new duplicate');
});
