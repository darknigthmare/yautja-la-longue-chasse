import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const I = qa.load('app/game/systems/endgameCaptureIntakeV1.ts');
const C = qa.load('app/game/systems/endgameCampaignV213.ts');
const owner = '2026-12-09T12:00:00.000Z';
const context = { owner, clanLeader: true, reserveCeded: true, honor: 25_000, longMemory: false, successor: false,
  huntedOrigins: ['Nivalis-K'], huntCompletions: { 'ice-cryostalker': 2 } };
const start = { type: 'hunt-capture', missionId: 'ice-cryostalker', intakeRules: 'reserve-v1' };
const originStart = { type: 'capture-start', captive: 'cryostalker', intakeRules: 'reserve-v1' };
const counter = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
const clone = value => JSON.parse(JSON.stringify(value));

function act(state, command, ctx = context) {
  const result = E.actEndgameV213(state, command, ctx);
  assert.equal(result.ok, true, result.message);
  const normalized = E.normalizeEndgameV213(clone(result.state), ctx.owner);
  assert.ok(normalized, 'each accepted frame round-trips');
  assert.deepEqual(normalized, result.state);
  return normalized;
}
function immobilize(state) {
  for (let guard = 0; guard < 32 && state.capture?.view.phase === 'duel'; guard++) {
    const view = state.capture.view;
    state = act(state, { type: 'capture', action: view.opening ? 'strike' : counter[H.currentHuntCue(E.RESERVE_CAPTIVES_V213.cryostalker.hunt, view).kind] });
  }
  assert.equal(state.capture?.view.phase, 'decision');
  return state;
}
function captured(command = start, initial) {
  return act(immobilize(act(initial, command)), { type: 'capture', action: 'spare' });
}
function admission(state, overrides = {}) {
  return { type: 'admit-capture', captureId: state.captureIntakeV1.pending.captureId,
    expectedSourceRevision: state.captureIntakeV1.revision, ownerCreatedAt: owner,
    expectedRevision: 0, commandId: 'source-intake-test-1', ...overrides };
}
function consume(state, command = admission(state)) {
  const result = E.consumeEndgameCaptureIntakeV1(state, command.captureId, command.expectedSourceRevision, command);
  assert.ok(result);
  assert.deepEqual(E.normalizeEndgameV213(clone(result), owner), result);
  return result;
}
/** Only the fields consumed by this pure campaign gate are fixtures. Full
 * writer/parser and acquisition coverage belongs to the integration recipe. */
function campaign(state, extra = {}) {
  return { createdAt: owner, profile: { honor: 25_000 }, appearance: { biomaskId: 'jungle' },
    clanLeaderV212: { leads: true, reserveCeded: true }, missionProgress: { 'ice-cryostalker': { completions: 2 } },
    ...(state ? { endgameV213: state } : {}), ...extra };
}

test('new Cryostalker source follows every actual gesture and retains one identifiable living capture', () => {
  let state = act(undefined, start);
  assert.equal(state.captureIntakeV1.revision, 1);
  assert.equal(state.captureIntakeV1.issuedSequence, 1);
  assert.equal(state.captureIntakeV1.closedThrough, 0);
  assert.deepEqual(state.captureIntakeV1.active.actions, []);
  assert.equal(state.captureIntakeV1.pending, null);
  assert.equal(state.captureIntakeV1.active.missionOrdinal, 1);
  assert.equal(E.actEndgameV213(state, { type: 'capture', action: 'spare' }, context).ok, false);
  assert.equal(E.actEndgameV213(state, { type: 'capture', action: 'finish' }, context).ok, false);
  state = immobilize(state);
  assert.equal(state.captureIntakeV1.pending, null, 'immobilization alone is not boarding');
  state = act(state, { type: 'capture', action: 'spare' });
  const receipt = state.captureIntakeV1.pending;
  assert.equal(receipt.captureId, `capture:endgame:${owner}:1`);
  assert.equal(receipt.captive, 'cryostalker');
  assert.equal(receipt.origin, 'Nivalis-K');
  assert.equal(receipt.method, 'net');
  assert.equal(receipt.outcome, 'captured');
  assert.deepEqual(receipt.actions, ['parry', 'strike', 'feint', 'strike', 'pursue', 'strike', 'parry', 'strike', 'spare']);
  assert.deepEqual(E.readEndgameCaptureReceiptV1(clone(receipt), owner), receipt);
  assert.equal(state.capture, null);
  assert.equal(state.captureIntakeV1.active, null);
  assert.equal(state.huntCaptures['ice-cryostalker'], 1);
  assert.deepEqual(state.hold, []);
  assert.deepEqual(state.reserve, []);
  assert.equal(E.actEndgameV213(state, start, context).ok, false, 'one transport remains pending until admission');
});

test('explicit origin captures require a known Nivalis-K source; other species and unknown rules cannot opt in', () => {
  assert.equal(E.actEndgameV213(undefined, originStart, { ...context, huntedOrigins: undefined }).ok, false);
  assert.equal(E.actEndgameV213(undefined, originStart, { ...context, huntedOrigins: ['Terre'] }).ok, false);
  for (const command of [
    { ...originStart, captive: 'civilian' }, { ...originStart, captive: 'mercenary' },
    { ...start, missionId: 'swamp-hydra' }, { ...start, intakeRules: 'reserve-v3' },
  ]) assert.equal(E.actEndgameV213(undefined, command, context).ok, false);
  for (const completed of [0, -1, 0.5, Number.NaN])
    assert.equal(E.actEndgameV213(undefined, start, { ...context, huntCompletions: { 'ice-cryostalker': completed } }).ok, false);
  const state = captured(originStart);
  assert.equal(state.captureIntakeV1.pending.missionOrdinal, undefined);
  assert.deepEqual(state.captureIntakeV1.pending.startCommand, originStart);
  assert.equal(state.huntCaptures, undefined);
});

test('old captures, old holds and releases stay distinct from the versioned living individual', () => {
  const old = captured({ type: 'hunt-capture', missionId: 'ice-cryostalker' });
  assert.equal(old.captureIntakeV1, undefined);
  assert.deepEqual(old.hold, ['cryostalker']);
  assert.equal(old.huntCaptures['ice-cryostalker'], 1);
  const state = captured(start, old);
  assert.equal(state.captureIntakeV1.pending.missionOrdinal, 2);
  assert.deepEqual(state.hold, ['cryostalker'], 'the new individual is not appended to the anonymous old hold');
  const released = act(state, { type: 'release', captive: 'cryostalker' });
  assert.deepEqual(released.hold, []);
  assert.deepEqual(released.reserve, ['cryostalker']);
  assert.deepEqual(released.captureIntakeV1, state.captureIntakeV1, 'releasing a legacy occurrence cannot consume the identified capture');
});

test('the mission entitlement is rechecked when boarding rather than borrowed from the start snapshot', () => {
  const ready = immobilize(act(undefined, start));
  assert.equal(E.actEndgameV213(ready, { type: 'capture', action: 'spare' }, {
    ...context, huntCompletions: { 'ice-cryostalker': 0 },
  }).ok, false);
  assert.equal(E.actEndgameV213(ready, { type: 'capture', action: 'spare' }, { ...context, owner: 'other' }).ok, false);
  assert.equal(ready.captureIntakeV1.pending, null);
});

test('failure and voluntary release close each attempt without spending a successful-capture entitlement', () => {
  let state = act(undefined, start);
  for (let i = 0; i < 3; i++) state = act(state, { type: 'capture', action: 'strike' });
  assert.equal(state.capture, null);
  assert.equal(state.captureIntakeV1.pending, null);
  assert.equal(state.captureIntakeV1.closedThrough, 1);
  assert.equal(state.huntCaptures, undefined);
  state = act(state, start);
  assert.equal(state.captureIntakeV1.active.captureId, `capture:endgame:${owner}:2`);
  state = act(immobilize(state), { type: 'capture-release' });
  assert.equal(state.captureIntakeV1.closedThrough, 2);
  assert.equal(state.captureIntakeV1.pending, null);
  assert.equal(state.huntCaptures, undefined);
  state = act(state, start);
  assert.equal(state.captureIntakeV1.active.sequence, 3);
  assert.equal(state.captureIntakeV1.active.missionOrdinal, 1);
});

test('a bounded gesture journal refuses further input without pruning and still permits retreat', () => {
  let state = act(undefined, start);
  for (let i = 0; i < I.ENDGAME_CAPTURE_MAX_ACTIONS_V1; i++) state = act(state, { type: 'capture', action: 'parry' });
  assert.equal(state.capture.view.phase, 'duel');
  const before = clone(state);
  const result = E.actEndgameV213(state, { type: 'capture', action: 'parry' }, context);
  assert.equal(result.ok, false);
  assert.match(result.message, /Abandonne/);
  assert.deepEqual(state, before);
  state = act(state, { type: 'capture-release' });
  assert.equal(state.capture, null);
  assert.equal(state.captureIntakeV1.closedThrough, 1);
  assert.equal(state.captureIntakeV1.active, null);
  assert.equal(state.captureIntakeV1.pending, null);
  const historical = act(undefined, { type: 'hunt-capture', missionId: 'ice-cryostalker' });
  assert.equal(E.actEndgameV213(historical, { type: 'capture-release' }, context).ok, false, 'legacy release keeps its decision requirement');
});

test('admission consumes only the exact pending identity and links the same Reserve transaction', () => {
  const state = captured(), command = admission(state);
  for (const forged of [
    { ...command, captureId: command.captureId + '-other' }, { ...command, ownerCreatedAt: 'other' },
    { ...command, expectedSourceRevision: command.expectedSourceRevision - 1 }, { ...command, commandId: '' },
  ]) assert.equal(E.consumeEndgameCaptureIntakeV1(state, forged.captureId, forged.expectedSourceRevision, forged), null);
  const consumed = consume(state, command);
  assert.equal(consumed.captureIntakeV1.closedThrough, 1);
  assert.equal(consumed.captureIntakeV1.issuedSequence, 1);
  assert.equal(consumed.captureIntakeV1.pending, null);
  assert.equal(consumed.captureIntakeV1.lastCommand.type, 'admit-reserve');
  assert.deepEqual(consumed.captureIntakeV1.lastCommand.reserveCommand, command);
  assert.equal(E.consumeEndgameCaptureIntakeV1(consumed, command.captureId, consumed.captureIntakeV1.revision, command), null);
  const next = act(consumed, start);
  assert.equal(next.captureIntakeV1.active.sequence, 2);
  assert.equal(next.captureIntakeV1.closedThrough, 1);
});

test('normalization replays the proof and rejects altered identity, view, completion and future formats', () => {
  const active = act(undefined, start), state = captured();
  for (const mutate of [
    value => { value.capture.view.targetHealth = 0; },
    value => { value.captureIntakeV1.active.actions.push('spare'); },
    value => { value.captureIntakeV1.active.missionOrdinal = 2; },
    value => { value.captureIntakeV1.active.captureId = 'borrowed'; },
    value => { value.captureIntakeV1.version = 3; },
    value => { value.captureIntakeV1.pending = clone(state.captureIntakeV1.pending); },
  ]) { const forged = clone(active); mutate(forged); assert.equal(E.normalizeEndgameV213(forged, owner), undefined); }
  for (const mutate of [
    value => { value.actions.pop(); }, value => { value.actions.push('spare'); },
    value => { value.actions[0] = 'finish'; }, value => { value.ownerCreatedAt = 'other'; },
    value => { value.origin = 'Iskhel'; }, value => { value.sequence += 1; },
    value => { value.startCommand.missionId = 'swamp-hydra'; }, value => { value.method = 'trophy'; },
  ]) { const forged = clone(state.captureIntakeV1.pending); mutate(forged); assert.equal(E.readEndgameCaptureReceiptV1(forged, owner), null); }
  const consumed = consume(state);
  consumed.captureIntakeV1.closedThrough = 0;
  assert.equal(E.normalizeEndgameV213(consumed, owner), undefined, 'a closed sequence cannot reopen without an active proof');
});

test('source counters match the consumer bounds and never issue a take which cannot be closed', () => {
  const closed = act(act(undefined, start), { type: 'capture-release' });
  const atLimit = clone(closed);
  atLimit.captureIntakeV1.issuedSequence = I.ENDGAME_CAPTURE_MAX_SEQUENCE_V1;
  atLimit.captureIntakeV1.closedThrough = I.ENDGAME_CAPTURE_MAX_SEQUENCE_V1;
  atLimit.captureIntakeV1.revision = I.ENDGAME_CAPTURE_MAX_SEQUENCE_V1 * 2;
  atLimit.captureIntakeV1.lastCommand.expectedRevision = atLimit.captureIntakeV1.revision - 1;
  assert.ok(E.normalizeEndgameV213(atLimit, owner));
  assert.equal(E.actEndgameV213(atLimit, start, context).ok, false);
  const nearRevisionLimit = clone(closed);
  nearRevisionLimit.captureIntakeV1.revision = I.ENDGAME_CAPTURE_MAX_REVISION_V1 - 1;
  nearRevisionLimit.captureIntakeV1.lastCommand.expectedRevision = I.ENDGAME_CAPTURE_MAX_REVISION_V1 - 2;
  assert.ok(E.normalizeEndgameV213(nearRevisionLimit, owner));
  assert.equal(E.actEndgameV213(nearRevisionLimit, start, context).ok, false);
  const receipt = clone(captured().captureIntakeV1.pending);
  receipt.sequence = I.ENDGAME_CAPTURE_MAX_SEQUENCE_V1 + 1;
  receipt.captureId = `capture:endgame:${owner}:${receipt.sequence}`;
  assert.equal(E.readEndgameCaptureReceiptV1(receipt, owner), null);
  const impossibleClosure = clone(closed);
  impossibleClosure.captureIntakeV1.lastCommand.command = { type: 'capture', action: 'spare' };
  assert.equal(E.normalizeEndgameV213(impossibleClosure, owner), undefined, 'boarding must leave a pending take or an admission');
});

test('the source writer gate replays individual inputs and rejects skips, edited views and unrelated bundled changes', () => {
  const previous = campaign(), first = act(undefined, start), after = campaign(first);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(previous, after), true);
  const one = act(first, { type: 'capture', action: 'parry' });
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(one)), true);
  const two = act(one, { type: 'capture', action: 'strike' });
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(two)), false, 'two gestures cannot masquerade as one write');
  const altered = clone(one); altered.dishonor += 1;
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(altered)), false, 'the complete Endgame result must match');
  const sameLedger = clone(first); sameLedger.capture.view.opening = true;
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(sameLedger)), false);
  const erased = clone(first); delete erased.captureIntakeV1;
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(erased)), false);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(after, campaign(first, { createdAt: 'other' })), false);
});

test('the admission gate requires the exact matching Reserve command and preserves unrelated legacy writes', () => {
  const state = captured(), command = admission(state), after = consume(state, command);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(after)), false);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(after, { reserveHuntV1: {
    lastCommand: { commandId: command.commandId, expectedRevision: command.expectedRevision, ownerCreatedAt: owner,
      expectedSourceRevision: command.expectedSourceRevision, captureId: command.captureId, type: command.type },
  } })), true, 'property order does not change the structural transaction');
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(after, { reserveHuntV1: {
    lastCommand: { ...command, commandId: 'different-reserve-write' },
  } })), false);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(after), campaign(state)), false, 'consumption cannot be rolled back');
  const legacyWrite = { ...state, wildReserve: ['other-campaign-animal'] };
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(legacyWrite)), true, 'the unchanged source register does not block unrelated legacy settlement');
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(), campaign(E.emptyEndgameV213(owner))), true);
});
