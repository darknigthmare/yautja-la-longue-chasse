import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initializeBiomaskCampaignV2, registerBiomaskPieceV2, restoreBiomaskCampaignV2,
  isBiomaskCampaignV2, isBiomaskFlightV2, sameBiomaskFlightV2, cloneBiomaskFlightV2,
  startBiomaskSortieV2, attestBiomaskFlightV2, biomaskCampaignPieceV2,
  biomaskCheckpointFromRuntimeV2, biomaskReturnFromRuntimeV2, recordBiomaskCheckpointV2,
  settleBiomaskSortieV2, abandonBiomaskSortieV2, quoteBiomaskWorkshopV2, applyBiomaskWorkshopV2,
  isBiomaskCampaignSuccessorV2, biomaskNewWorkshopCostV2,
  importLegacyBiomaskReturnV2,
} from '../app/game/systems/biomaskCampaignV2.ts';
import { createBiomaskLifecycleV1, damageBiomaskV1, commandBiomaskV1, stepBiomaskV1,
  biomaskOnlineV1 } from '../app/game/systems/biomaskLifecycleV1.ts';

const OWNER = '2026-12-10T12:00:00.000Z';
const actor = { x: 120, y: 440, alive: true, grounded: true, dropPosition: { x: 145, y: 440 } };
const workshop = { ownerCreatedAt: OWNER, kind: 'ship-armory', inInteractionRange: true,
  huntActive: false, active: true, accessible: true, paused: false };
const empty = () => initializeBiomaskCampaignV2(undefined, OWNER).state;
function begin(state = empty(), maskId = 'jungle', runId = 'sortie:1', extra = {}) {
  const result = startBiomaskSortieV2(state, { ownerCreatedAt: OWNER, runId, missionId: 'jungle-vey',
    expectedRevision: state.revision, maskId, ...extra });
  assert(result.ok, result.message); assert(result.flight);
  assert(isBiomaskCampaignV2(result.state, OWNER));
  return result;
}
const damaged = (runtime, amount = 63) => damageBiomaskV1(runtime, { amount, hit: 'head' }, actor).state;
function drop(runtime) {
  return stepBiomaskV1(commandBiomaskV1(runtime, { type: 'drop' }, actor).state, 5, actor).state;
}
function returned({ lost = false, amount = 63, outcome = 'extracted', maskId = 'jungle' } = {}) {
  const start = begin(empty(), maskId);
  let runtime = damaged(start.flight.seed, amount);
  if (lost) runtime = runtime.operation?.forced ? stepBiomaskV1(runtime, 5, actor).state : drop(runtime);
  const report = biomaskReturnFromRuntimeV2(start.flight, runtime, 1, outcome);
  const result = settleBiomaskSortieV2(start.state, report);
  assert(result.ok, result.message);
  return { ...result, report, flight: start.flight, runtime, departure: start.state };
}
const command = (state, type, maskId = 'jungle') => ({ type, maskId, expectedRevision: state.revision });
function roundtrip(state) {
  const restored = restoreBiomaskCampaignV2(JSON.parse(JSON.stringify(state)), OWNER);
  assert.deepEqual(restored, state); return restored;
}

test('only an absent legacy field initializes; invalid, future and foreign data never reset ownership', () => {
  const legacy = initializeBiomaskCampaignV2(undefined, OWNER);
  assert(legacy.ok); assert(legacy.migrated); assert.deepEqual(legacy.state.pieces, []);
  for (const raw of [null, {}, [], { ...empty(), version: 3 }, { ...empty(), ownerCreatedAt: 'foreign' }]) {
    const result = initializeBiomaskCampaignV2(raw, OWNER);
    assert.equal(result.ok, false); assert.equal(result.state, null); assert.equal(result.migrated, false);
  }
  const state = returned().state;
  assert.deepEqual(initializeBiomaskCampaignV2(state, OWNER).state, state);
});

test('registering the selected piece twice neither duplicates it nor repairs damage or loss', () => {
  const initial = empty();
  const first = registerBiomaskPieceV2(initial, { ownerCreatedAt: OWNER, maskId: 'jungle', expectedRevision: 0 });
  assert(first.ok); assert.equal(first.state.pieces.length, 1); assert.equal(initial.pieces.length, 0);
  for (const state of [first.state, returned().state, returned({ lost: true }).state]) {
    const before = structuredClone(state);
    const repeated = registerBiomaskPieceV2(state, { ownerCreatedAt: OWNER, maskId: 'jungle', expectedRevision: 0 });
    assert(repeated.ok); assert(repeated.repeated); assert.deepEqual(repeated.state, before);
  }
});

test('fresh departures carry the exact damaged piece into the following mission', () => {
  const first = returned();
  assert.equal(first.state.pieces[0].condition, 37);
  const next = begin(roundtrip(first.state), 'jungle', 'sortie:2');
  assert.equal(next.flight.seed.condition, 37); assert.equal(next.flight.seed.location, 'worn');
  assert.equal(biomaskOnlineV1(next.flight.seed), true);
  assert.equal(next.flight.lease.serial, 2);
  assert(isBiomaskCampaignSuccessorV2(first.state, next.state, OWNER));
});

test('failure and voluntary abandonment preserve a carried mask instead of inventing extra punishment', () => {
  for (const outcome of ['failed', 'abandoned', 'extracted']) {
    const result = returned({ outcome });
    assert.deepEqual(result.state.pieces[0], { maskId: 'jungle', condition: 37, disposition: 'carried' });
  }
});

test('a mask actually left on the ground is lost at every terminal outcome and cannot respawn on departure', () => {
  for (const outcome of ['failed', 'abandoned', 'extracted']) {
    const result = returned({ outcome, lost: true });
    assert.equal(result.state.pieces[0].disposition, 'lost');
    const next = begin(result.state, 'jungle', 'sortie:2');
    assert.equal(next.flight.seed, null); assert.equal(next.flight.maskId, 'jungle');
    assert.equal(next.state.pieces.length, 1); assert.equal(next.state.pieces[0].condition, 37);
  }
});

test('suspending on the ground preserves coordinates, damage and pickup progress without closing ownership', () => {
  const start = begin();
  const grounded = drop(damaged(start.flight.seed));
  const pickup = stepBiomaskV1(commandBiomaskV1(grounded, { type: 'recover' }, actor).state, .2, actor).state;
  const report = biomaskCheckpointFromRuntimeV2(start.flight, pickup, 7);
  const recorded = recordBiomaskCheckpointV2(start.state, report);
  assert(recorded.ok);
  const state = roundtrip(recorded.state);
  assert.deepEqual(state.activeSortie.latest.runtime, pickup);
  assert.equal(state.pieces[0].disposition, 'carried');
  assert.equal(state.pieces[0].condition, 37);
  assert.equal(state.activeSortie.latest.sequence, 7);
  assert.deepEqual(state.activeSortie.latest.runtime.operation.ground, actor.dropPosition);
  assert.equal(quoteBiomaskWorkshopV2(state, command(state, 'repair'), workshop, 100).reason, 'sortie-active');
});

test('actual field recovery returns one damaged object and allows normal settlement', () => {
  const start = begin();
  const grounded = drop(damaged(start.flight.seed));
  const recorded = recordBiomaskCheckpointV2(start.state, biomaskCheckpointFromRuntimeV2(start.flight, grounded, 3));
  const recovered = stepBiomaskV1(commandBiomaskV1(grounded, { type: 'recover' }, actor).state, 2, actor).state;
  const result = settleBiomaskSortieV2(recorded.state, biomaskReturnFromRuntimeV2(start.flight, recovered, 4, 'extracted'));
  assert(result.ok); assert.equal(result.state.pieces.length, 1);
  assert.equal(result.state.pieces[0].disposition, 'carried'); assert.equal(result.state.pieces[0].condition, 37);
});

test('a recovered broken shell remains unusable across missions until an explicit workshop repair', () => {
  const start = begin();
  const broken = stepBiomaskV1(damaged(start.flight.seed, 100), 5, actor).state;
  const recovered = stepBiomaskV1(commandBiomaskV1(broken, { type: 'recover' }, actor).state, 2, actor).state;
  const result = settleBiomaskSortieV2(start.state, biomaskReturnFromRuntimeV2(start.flight, recovered, 1, 'extracted'));
  const next = begin(roundtrip(result.state), 'jungle', 'sortie:2');
  assert.equal(next.flight.seed.condition, 0); assert.equal(next.flight.seed.location, 'stowed');
  assert.equal(biomaskOnlineV1(next.flight.seed), false);
});

test('legacy checkpoint adoption preserves partial removal, actual damage and fixed ground targets', () => {
  let old = damaged(createBiomaskLifecycleV1('jungle'), 42);
  old = stepBiomaskV1(commandBiomaskV1(old, { type: 'drop' }, actor).state, .7, actor).state;
  const start = begin(empty(), 'jungle', 'legacy:1', { legacyRuntime: old });
  assert.deepEqual(start.flight.seed, old); assert.equal(start.state.pieces[0].condition, 58);
  assert.deepEqual(roundtrip(start.state).activeSortie.latest.runtime, old);
  old.condition = 1;
  assert.equal(start.state.pieces[0].condition, 58);
});

test('explicit legacy absence never grants a replacement; a foreign or healthier legacy item is refused', () => {
  const absent = begin(empty(), 'jungle', 'legacy:null', { legacyRuntime: null });
  assert.equal(absent.flight.seed, null); assert.equal(absent.state.pieces[0].disposition, 'lost');
  const state = returned().state;
  for (const legacyRuntime of [createBiomaskLifecycleV1('feral'), createBiomaskLifecycleV1('jungle'), null, { nope: true }]) {
    const result = startBiomaskSortieV2(state, { ownerCreatedAt: OWNER, runId: 'legacy:invalid', missionId: 'jungle-vey',
      expectedRevision: state.revision, maskId: 'jungle', legacyRuntime });
    assert.equal(result.ok, false); assert.equal(result.reason, 'invalid-report');
    assert.deepEqual(result.state, state);
  }
});

test('a terminal V1 report imports actual wear and loss in one revision, then replays without a second settlement', () => {
  const state = empty(), runtime = drop(damaged(createBiomaskLifecycleV1('jungle')));
  const request = { ownerCreatedAt: OWNER, runId: 'legacy:terminal', missionId: 'jungle-vey', expectedRevision: 0,
    maskId: 'jungle', runtime, sequence: 14, outcome: 'abandoned' };
  const imported = importLegacyBiomaskReturnV2(state, request);
  assert(imported.ok, imported.message); assert.equal(imported.state.revision, 1);
  assert.equal(imported.state.activeSortie, null); assert.equal(imported.state.lastReturn.legacy, true);
  assert.deepEqual(imported.state.pieces, [{ maskId: 'jungle', condition: 37, disposition: 'lost' }]);
  assert(isBiomaskCampaignSuccessorV2(state, imported.state, OWNER));
  const replay = importLegacyBiomaskReturnV2(roundtrip(imported.state), request);
  assert(replay.ok); assert(replay.repeated); assert.deepEqual(replay.state, imported.state);
});

test('legacy terminal adoption can reduce prior wear but cannot heal, revive loss or consume an active lease', () => {
  const state = returned().state;
  const request = { ownerCreatedAt: OWNER, runId: 'legacy:terminal', missionId: 'jungle-vey', expectedRevision: state.revision,
    maskId: 'jungle', runtime: damaged(createBiomaskLifecycleV1('jungle'), 80), sequence: 14, outcome: 'extracted' };
  const imported = importLegacyBiomaskReturnV2(state, request);
  assert(imported.ok); assert.equal(imported.state.pieces[0].condition, 20);
  assert(isBiomaskCampaignSuccessorV2(state, imported.state, OWNER));
  assert.equal(importLegacyBiomaskReturnV2(state, { ...request, runtime: createBiomaskLifecycleV1('jungle') }).reason, 'invalid-report');
  const lost = returned({ lost: true }).state;
  assert.equal(importLegacyBiomaskReturnV2(lost, { ...request, expectedRevision: lost.revision }).reason, 'invalid-report');
  const active = begin(state, 'jungle', 'legacy:terminal');
  assert.equal(importLegacyBiomaskReturnV2(active.state, { ...request, expectedRevision: active.state.revision }).reason, 'sortie-active');
});

test('sidecar reports are monotone, owner-bound and unable to heal or swap identity', () => {
  const start = begin();
  const runtime = damaged(start.flight.seed);
  const report = biomaskCheckpointFromRuntimeV2(start.flight, runtime, 5);
  const recorded = recordBiomaskCheckpointV2(start.state, report);
  const repeated = recordBiomaskCheckpointV2(recorded.state, report);
  assert(repeated.ok); assert(repeated.repeated); assert.deepEqual(repeated.state, recorded.state);
  for (const [candidate, expected] of [
    [{ ...report, sequence: 4 }, 'stale-report'],
    [{ ...report, runtime: damaged(runtime, 1) }, 'stale-report'],
    [{ ...report, sequence: 6, runtime: start.flight.seed }, 'invalid-report'],
    [{ ...report, sequence: 6, runtime: createBiomaskLifecycleV1('feral') }, 'invalid-report'],
    [{ ...report, sequence: 6, runtime: null }, 'invalid-report'],
    [{ ...report, lease: { ...report.lease, runId: 'other' } }, 'foreign-sortie'],
    [{ ...report, lease: { ...report.lease, ownerCreatedAt: 'other' } }, 'invalid-report'],
  ]) {
    const result = recordBiomaskCheckpointV2(recorded.state, candidate);
    assert.equal(result.reason, expected); assert.strictEqual(result.state, recorded.state);
  }
});

test('departure and terminal callbacks are idempotent and a settled run cannot reopen', () => {
  const start = begin();
  const again = begin(start.state);
  assert(again.repeated); assert.deepEqual(again.state, start.state);
  const report = biomaskReturnFromRuntimeV2(start.flight, damaged(start.flight.seed), 1, 'extracted');
  const settled = settleBiomaskSortieV2(start.state, report);
  const repeat = settleBiomaskSortieV2(settled.state, report);
  assert(repeat.ok); assert(repeat.repeated); assert.deepEqual(repeat.state, settled.state);
  assert.equal(startBiomaskSortieV2(settled.state, { ownerCreatedAt: OWNER, runId: 'sortie:1', missionId: 'jungle-vey',
    expectedRevision: settled.state.revision, maskId: 'jungle' }).reason, 'foreign-sortie');
});

test('unreadable-sidecar abandonment uses only the last confirmed state and is repeat-safe', () => {
  const start = begin();
  const grounded = drop(damaged(start.flight.seed));
  const state = recordBiomaskCheckpointV2(start.state, biomaskCheckpointFromRuntimeV2(start.flight, grounded, 8)).state;
  const request = { lease: start.flight.lease, expectedRevision: state.revision };
  const abandoned = abandonBiomaskSortieV2(state, request);
  assert(abandoned.ok); assert.equal(abandoned.state.pieces[0].condition, 37);
  assert.equal(abandoned.state.pieces[0].disposition, 'lost'); assert(abandoned.state.lastReturn.forfeited);
  const repeated = abandonBiomaskSortieV2(abandoned.state, request);
  assert(repeated.ok); assert(repeated.repeated); assert.deepEqual(repeated.state, abandoned.state);
  const worn = abandonBiomaskSortieV2(start.state, { lease: start.flight.lease, expectedRevision: start.state.revision });
  assert.equal(worn.state.pieces[0].condition, 100); assert.equal(worn.state.pieces[0].disposition, 'carried');
});

test('selecting another exact piece preserves the previous loss and supports user-created piece ids', () => {
  const lost = returned({ lost: true }).state;
  const customId = 'user-variant:obsidian-mask:part-17';
  const start = begin(lost, customId, 'sortie:custom');
  assert.equal(start.flight.seed.maskId, customId); assert.equal(start.state.pieces.length, 2);
  assert.deepEqual(biomaskCampaignPieceV2(start.state, 'jungle'), lost.pieces[0]);
  const finished = settleBiomaskSortieV2(start.state, biomaskReturnFromRuntimeV2(start.flight, start.flight.seed, 1, 'abandoned'));
  assert.equal(begin(finished.state, 'jungle', 'sortie:old').flight.seed, null);
});

test('a deliberately unmasked departure has no physical piece and cannot invent one through a report', () => {
  const start = begin(empty(), null);
  assert.equal(start.flight.seed, null); assert.deepEqual(start.state.pieces, []);
  assert.equal(biomaskCheckpointFromRuntimeV2(start.flight, createBiomaskLifecycleV1('jungle'), 1), null);
  assert.equal(biomaskCheckpointFromRuntimeV2(start.flight, undefined, 1), null);
  const result = settleBiomaskSortieV2(start.state, biomaskReturnFromRuntimeV2(start.flight, null, 1, 'extracted'));
  assert(result.ok); assert.deepEqual(result.state.pieces, []);
});

test('flight attestation compares seed, selection, owner, mission and lease without sharing nested state', () => {
  const start = begin();
  assert(isBiomaskFlightV2(start.flight, OWNER, 'jungle-vey'));
  assert.equal(isBiomaskFlightV2(start.flight, OWNER, 'other'), false);
  const copy = cloneBiomaskFlightV2(start.flight);
  assert(sameBiomaskFlightV2(copy, start.flight));
  assert(attestBiomaskFlightV2(start.state, copy).ok);
  copy.seed.condition = 90;
  assert.equal(sameBiomaskFlightV2(copy, start.flight), false);
  assert.equal(attestBiomaskFlightV2(start.state, copy).ok, false);
  assert.equal(start.flight.seed.condition, 100);
});

test('workshop quotes show actual fractional-damage costs and insufficient funds cannot alter the piece', () => {
  const state = returned({ amount: .25 }).state;
  const cmd = command(state, 'repair');
  const quote = quoteBiomaskWorkshopV2(state, cmd, workshop, 0);
  assert.equal(quote.ok, false); assert.equal(quote.reason, 'insufficient-clan-marks');
  assert.equal(quote.cost, 1); assert.equal(quote.conditionBefore, 99.75); assert.equal(quote.conditionAfter, 100);
  const result = applyBiomaskWorkshopV2(state, cmd, workshop, 0);
  assert.strictEqual(result.state, state); assert.equal(result.clanMarks, 0);
});

test('full repair debits the real balance once, keeps identity and rejects a repeated charge', () => {
  const state = returned().state;
  const cmd = command(state, 'repair');
  const result = applyBiomaskWorkshopV2(state, cmd, workshop, 10);
  assert(result.ok); assert.equal(result.cost, 7); assert.equal(result.clanMarks, 3);
  assert.deepEqual(result.state.pieces, [{ maskId: 'jungle', condition: 100, disposition: 'carried' }]);
  assert.equal(state.pieces[0].condition, 37);
  const replay = applyBiomaskWorkshopV2(roundtrip(result.state), cmd, workshop, result.clanMarks);
  assert(replay.ok); assert(replay.repeated); assert.equal(replay.cost, 0); assert.equal(replay.clanMarks, 3);
  assert(isBiomaskCampaignSuccessorV2(state, result.state, OWNER));
  assert.equal(biomaskNewWorkshopCostV2(state, result.state, OWNER), 7);
  assert.equal(biomaskNewWorkshopCostV2(result.state, replay.state, OWNER), null);
});

test('paid restoration makes a lost piece available without healing it or duplicating the ground object', () => {
  const state = returned({ amount: 100, lost: true }).state;
  assert.equal(quoteBiomaskWorkshopV2(state, command(state, 'repair'), workshop, 100).reason, 'mask-lost');
  const restored = applyBiomaskWorkshopV2(state, command(state, 'restore'), workshop, 20);
  assert(restored.ok); assert.equal(restored.clanMarks, 14); assert.equal(restored.cost, 6);
  assert.deepEqual(restored.state.pieces, [{ maskId: 'jungle', condition: 0, disposition: 'carried' }]);
  assert.equal(restored.state.activeSortie, null);
  const repaired = applyBiomaskWorkshopV2(restored.state, command(restored.state, 'repair'),
    { ...workshop, kind: 'homeworld-forge' }, restored.clanMarks);
  assert(repaired.ok); assert.equal(repaired.clanMarks, 4); assert.equal(repaired.cost, 10);
  assert.equal(repaired.state.pieces[0].condition, 100);
});

test('remote, suspended, occupied and stale workshop contexts cannot perform a transaction', () => {
  const state = returned().state, cmd = command(state, 'repair');
  for (const [patch, reason] of [
    [{ kind: 'remote' }, 'not-at-workshop'], [{ kind: 'unknown' }, 'not-at-workshop'],
    [{ inInteractionRange: false }, 'too-far'], [{ active: false }, 'suspended'],
    [{ accessible: false }, 'suspended'], [{ paused: true }, 'suspended'],
    [{ huntActive: true }, 'sortie-active'], [{ ownerCreatedAt: 'other' }, 'foreign-owner'],
  ]) {
    const result = applyBiomaskWorkshopV2(state, cmd, { ...workshop, ...patch }, 100);
    assert.equal(result.reason, reason); assert.strictEqual(result.state, state); assert.equal(result.clanMarks, 100);
  }
  assert.equal(applyBiomaskWorkshopV2(state, { ...cmd, expectedRevision: cmd.expectedRevision - 1 }, workshop, 100).reason, 'stale-command');
  for (const balance of [NaN, Infinity, -1, 1.5]) assert.equal(quoteBiomaskWorkshopV2(state, cmd, workshop, balance).reason, 'invalid-balance');
});

test('a late duplicate return after repair cannot reapply damage or replace the workshop receipt', () => {
  const returnedMask = returned();
  const repaired = applyBiomaskWorkshopV2(returnedMask.state, command(returnedMask.state, 'repair'), workshop, 100);
  const again = settleBiomaskSortieV2(repaired.state, returnedMask.report);
  assert(again.ok); assert(again.repeated); assert.deepEqual(again.state, repaired.state);
});

test('campaign parsing rejects duplicate pieces, impossible clocks, malformed runtimes and accessor input', () => {
  const state = begin().state;
  const duplicate = structuredClone(state); duplicate.pieces.push({ ...duplicate.pieces[0] });
  const wrongRuntime = structuredClone(state); wrongRuntime.activeSortie.latest.runtime.condition = 101;
  const lostActive = structuredClone(state); lostActive.pieces[0].disposition = 'lost';
  const wrongCounter = structuredClone(state); wrongCounter.nextSortieSerial = 1;
  const sparse = structuredClone(state); sparse.pieces = new Array(1);
  for (const value of [duplicate, wrongRuntime, lostActive, wrongCounter, sparse]) {
    assert.equal(isBiomaskCampaignV2(value), false); assert.equal(restoreBiomaskCampaignV2(value, OWNER), null);
  }
  let accessed = 0;
  const malicious = { ...state };
  Object.defineProperty(malicious, 'pieces', { enumerable: true, get() { accessed++; return []; } });
  assert.equal(restoreBiomaskCampaignV2(malicious, OWNER), null); assert.equal(accessed, 0);
});

test('successor validation rejects silent healing, revived loss, removal and arbitrary higher revisions', () => {
  const state = returned({ lost: true }).state;
  for (const change of [
    next => { next.pieces[0].condition = 100; },
    next => { next.pieces[0].disposition = 'carried'; },
    next => { next.pieces = []; },
    next => { next.revision += 5; },
  ]) {
    const candidate = structuredClone(state); candidate.revision++; change(candidate);
    assert.equal(isBiomaskCampaignSuccessorV2(state, candidate, OWNER), false);
  }
  assert.equal(isBiomaskCampaignSuccessorV2(state, undefined, OWNER), false);
  assert(isBiomaskCampaignSuccessorV2(state, roundtrip(state), OWNER));
  const registered = registerBiomaskPieceV2(state, { ownerCreatedAt: OWNER, expectedRevision: state.revision, maskId: 'feral' });
  assert(registered.ok); assert(isBiomaskCampaignSuccessorV2(state, registered.state, OWNER));
});
