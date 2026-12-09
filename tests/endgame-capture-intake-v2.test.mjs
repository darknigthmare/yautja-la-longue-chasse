import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const I = qa.load('app/game/systems/endgameCaptureIntakeV1.ts');
const P = qa.load('app/game/systems/endgameCaptureSourcesV2.ts');
const C = qa.load('app/game/systems/endgameCampaignV213.ts');
const owner = '2026-12-09T14:00:00.000Z';
const sources = [
  ['cryostalker', 'Nivalis-K', 'alien', 'nivalis-cryostalker'],
  ['dune-burrower', 'Serekh-9', 'alien', 'serekh-dune-burrower'],
  ['mercenary', 'Terre', 'human', 'earth-armed-mercenary'],
  ['canopy-prowler', 'Oseris-IV', 'alien', 'oseris-canopy-prowler'],
  ['ash-salamander', 'Cinder-12', 'alien', 'cinder-ash-salamander'],
  ['mire-hydra-young', 'Naraka-Delta', 'alien', 'naraka-mire-hydra-young'],
  ['reef-stalker', 'Pelagos-M', 'alien', 'pelagos-reef-stalker'],
  ['spore-bearer', 'Mycora-V', 'alien', 'mycora-spore-bearer'],
  ['obsidian-sentry', 'Acheron-Sigma', 'alien', 'acheron-obsidian-sentry'],
];
const missions = {
  'jungle-vey': 'canopy-prowler', 'ice-cryostalker': 'cryostalker', 'volcano-bad-blood': 'ash-salamander',
  'swamp-hydra': 'mire-hydra-young', 'desert-sandmaw': 'dune-burrower', 'ocean-leviathan': 'reef-stalker',
  'fungal-hivemind': 'spore-bearer', 'ruins-ancient-guardian': 'obsidian-sentry',
};
const context = { owner, clanLeader: true, reserveCeded: true, honor: 25_000, longMemory: false, successor: false,
  huntedOrigins: sources.map(([, origin]) => origin), huntCompletions: Object.fromEntries(Object.keys(missions).map(id => [id, 2])) };
const counter = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
const clone = value => JSON.parse(JSON.stringify(value));
const start = captive => ({ type: 'capture-start', captive, intakeRules: 'reserve-v2' });
const missionStart = missionId => ({ type: 'hunt-capture', missionId, intakeRules: 'reserve-v2' });
const v1Start = { type: 'hunt-capture', missionId: 'ice-cryostalker', intakeRules: 'reserve-v1' };
const campaign = state => ({ createdAt: owner, profile: { honor: 25_000 }, appearance: { biomaskId: 'jungle' },
  clanLeaderV212: { leads: true, reserveCeded: true }, earthV171: {},
  missionProgress: Object.fromEntries(Object.keys(missions).map(id => [id, { completions: 2 }])),
  ...(state ? { endgameV213: state } : {}) });

function act(state, command, ctx = context) {
  const result = E.actEndgameV213(state, command, ctx);
  assert.equal(result.ok, true, result.message);
  assert.deepEqual(E.normalizeEndgameV213(clone(result.state), ctx.owner), result.state);
  if (ctx === context) assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(result.state)), true, 'each gesture replays at the campaign boundary');
  return result.state;
}
function immobilize(state) {
  for (let guard = 0; guard < 32 && state.capture?.view.phase === 'duel'; guard++) {
    const view = state.capture.view, hunt = E.RESERVE_CAPTIVES_V213[state.capture.captive].hunt;
    state = act(state, { type: 'capture', action: view.opening ? 'strike' : counter[H.currentHuntCue(hunt, view).kind] });
  }
  assert.equal(state.capture?.view.phase, 'decision');
  return state;
}
const captured = (command, initial) => act(immobilize(act(initial, command)), { type: 'capture', action: 'spare' });
const admission = state => ({ type: 'admit-capture', captureId: state.captureIntakeV1.pending.captureId,
  expectedSourceRevision: state.captureIntakeV1.revision, ownerCreatedAt: owner, expectedRevision: 0,
  commandId: `source-v2-admit-${state.captureIntakeV1.issuedSequence}` });
function consume(state) {
  const command = admission(state), result = E.consumeEndgameCaptureIntakeV1(state, command.captureId, command.expectedSourceRevision, command);
  assert.ok(result);
  assert.deepEqual(E.normalizeEndgameV213(clone(result), owner), result);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), { ...campaign(result), reserveHuntV1: { lastCommand: command } }), true);
  return result;
}

test('Endgame policy covers each actual captive and explicitly excludes noncombatants and unsupported occurrences', () => {
  assert.deepEqual(Object.keys(P.ENDGAME_CAPTURE_SOURCES_V2).sort(), Object.keys(E.RESERVE_CAPTIVES_V213).sort());
  for (const [captive, origin, species, definitionId] of sources) {
    const source = P.endgameCaptureSourceV2(captive);
    assert.equal(source.admissible, true);
    assert.equal(source.repeatable, true);
    for (const flag of ['unique', 'questBlocking', 'mandatoryDeath', 'rescueSubject', 'noncombatant']) assert.equal(source[flag], false);
    assert.equal(source.origin, origin);
    assert.equal(source.species, species);
    assert.equal(source.reserveDefinitionId, definitionId);
    assert.equal(E.RESERVE_CAPTIVES_V213[captive].origin, origin);
    assert.equal(E.RESERVE_CAPTIVES_V213[captive].hunt.captureMethod, 'net');
  }
  assert.equal(P.endgameCaptureSourceV2('civilian').admissible, false);
  assert.equal(P.endgameCaptureSourceV2('civilian').noncombatant, true);
  assert.equal(P.endgameCaptureEligibleSourceV2('civilian'), null);
  for (const id of ['Bad Blood', 'queen-mother', 'ancient-guardian', 'rescue-subject', 'toString', '__proto__', null])
    assert.equal(P.endgameCaptureSourceV2(id), null);
  assert.deepEqual(P.ENDGAME_MISSION_CAPTURE_SOURCES_V2, missions);
  assert.deepEqual(E.HUNT_CAPTIVES_V221, missions, 'legacy and opted-in routes refer to the same fresh endemic encounter');
});

test('all nine V2 sources require their actual world and produce a fully played individual proof with canonical provenance', () => {
  for (const [captive, origin, species, definitionId] of sources) {
    for (const huntedOrigins of [undefined, [], ['not-the-source-world']])
      assert.equal(E.actEndgameV213(undefined, start(captive), { ...context, huntedOrigins }).ok, false);
    const state = captured(start(captive)), receipt = state.captureIntakeV1.pending;
    assert.equal(state.captureIntakeV1.version, 2);
    assert.equal(receipt.version, 2);
    assert.equal(receipt.captive, captive);
    assert.equal(receipt.origin, origin);
    assert.equal(receipt.species, species);
    assert.equal(receipt.reserveDefinitionId, definitionId);
    assert.equal(receipt.method, 'net');
    assert.equal(receipt.actions.at(-1), 'spare');
    assert.equal(receipt.missionOrdinal, undefined);
    assert.equal(state.capture, null);
    assert.deepEqual(state.hold, []);
    assert.deepEqual(state.reserve, []);
    assert.deepEqual(E.readEndgameCaptureReceiptV2(clone(receipt), owner), receipt);
    assert.equal(E.readEndgameCaptureReceiptV1(receipt, owner), null, 'the strict historical reader is not silently widened');
    assert.equal(E.actEndgameV213(state, start('cryostalker'), context).ok, false, 'pending transport survives until admission');
    assert.equal(consume(state).captureIntakeV1.closedThrough, 1);
  }
});

test('each completed mission opens a new encounter, spends one real ordinal only at living embarkation, and checks its own entitlement', () => {
  for (const [missionId, captive] of Object.entries(missions)) {
    const command = missionStart(missionId);
    for (const completions of [0, -1, 0.5, Number.NaN]) assert.equal(E.actEndgameV213(undefined, command,
      { ...context, huntCompletions: { ...context.huntCompletions, [missionId]: completions } }).ok, false);
    const begun = E.actEndgameV213(undefined, command, context);
    assert.equal(begun.ok, true);
    assert.match(begun.message, /nouvelle rencontre/);
    const ready = immobilize(act(undefined, command));
    assert.equal(ready.capture.captive, captive);
    assert.equal(ready.huntCaptures, undefined);
    assert.equal(ready.captureIntakeV1.pending, null);
    assert.equal(E.actEndgameV213(ready, { type: 'capture', action: 'spare' },
      { ...context, huntCompletions: { ...context.huntCompletions, [missionId]: 0 } }).ok, false);
    const pending = act(ready, { type: 'capture', action: 'spare' });
    assert.equal(pending.captureIntakeV1.pending.missionOrdinal, 1);
    assert.equal(pending.huntCaptures[missionId], 1);
    const second = captured(command, consume(pending));
    assert.equal(second.captureIntakeV1.pending.missionOrdinal, 2);
    assert.equal(second.huntCaptures[missionId], 2);
    assert.equal(E.actEndgameV213(consume(second), command, context).ok, false, 'another capture requires another actual mission completion');
  }
});

test('the opt-in contract refuses civilians, unique/quest subjects, legacy stock and non-capture routes explicitly', () => {
  for (const command of [
    start('civilian'), start('Bad Blood'), start('queen-mother'), start('rescue-subject'),
    { ...start('mercenary'), unique: true }, { ...missionStart('volcano-bad-blood'), captive: 'Bad Blood' },
    missionStart('queen-mother'), missionStart('__proto__'),
    { type: 'release', captive: 'mercenary', intakeRules: 'reserve-v2' },
    { type: 'defend-start', territory: 'roche-voilee', intakeRules: 'reserve-v2' },
    { type: 'defend', action: 'spare', intakeRules: 'reserve-v2' },
    { type: 'arena-start', captive: 'mercenary', intakeRules: 'reserve-v2' },
    { type: 'hive', hiveId: 'xp-z11-voute', action: 'descend', revision: 0, intakeRules: 'reserve-v2' },
    { type: 'qm-front', action: 'spare', intakeRules: 'reserve-v2' },
    { type: 'qm-descent', action: 'descend', revision: 0, intakeRules: 'reserve-v2' },
  ]) assert.equal(E.actEndgameV213(undefined, command, context).ok, false, JSON.stringify(command));
  const legacyCivil = act(undefined, { type: 'capture-start', captive: 'civilian' });
  assert.equal(legacyCivil.capture.view.phase, 'decision');
  assert.equal(legacyCivil.captureIntakeV1, undefined);
  const legacy = captured({ type: 'capture-start', captive: 'mercenary' });
  assert.deepEqual(legacy.hold, ['mercenary']);
  assert.equal(legacy.captureIntakeV1, undefined);
  assert.equal(E.readEndgameCaptureReceiptV2(legacy.hold[0], owner), null);
});

test('V1 active and pending proofs resume unchanged, then upgrade without resetting or downgrading the permanent identity sequence', () => {
  const historical = act(undefined, v1Start);
  assert.equal(historical.captureIntakeV1.version, 1);
  assert.deepEqual(E.normalizeEndgameV213(clone(historical), owner), historical);
  const oldPending = act(immobilize(historical), { type: 'capture', action: 'spare' });
  const oldProof = clone(oldPending.captureIntakeV1.pending);
  assert.deepEqual(E.readEndgameCaptureReceiptV2(oldProof, owner), oldProof);
  assert.equal(E.actEndgameV213(oldPending, start('mercenary'), context).ok, false);
  const upgraded = captured(start('mercenary'), consume(oldPending));
  assert.equal(upgraded.captureIntakeV1.version, 2);
  assert.equal(upgraded.captureIntakeV1.pending.sequence, 2);
  assert.equal(upgraded.captureIntakeV1.closedThrough, 1);
  const laterV1 = captured(v1Start, consume(upgraded));
  assert.equal(laterV1.captureIntakeV1.version, 2);
  assert.equal(laterV1.captureIntakeV1.pending.version, 1);
  assert.equal(laterV1.captureIntakeV1.pending.sequence, 3);
  assert.equal(laterV1.captureIntakeV1.pending.missionOrdinal, 2);
  assert.deepEqual(E.readEndgameCaptureReceiptV1(laterV1.captureIntakeV1.pending, owner), laterV1.captureIntakeV1.pending);
  const closed = consume(laterV1), downgraded = clone(closed);
  downgraded.captureIntakeV1.version = 1;
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(closed), campaign(downgraded)), false);
  assert.deepEqual(oldPending.captureIntakeV1.pending, oldProof);
});

test('V2 loss, release and a full journal close attempts monotonically without creating a captive or spending a mission entitlement', () => {
  let state = act(undefined, missionStart('volcano-bad-blood'));
  for (let i = 0; i < 3; i++) state = act(state, { type: 'capture', action: 'strike' });
  assert.equal(state.captureIntakeV1.closedThrough, 1);
  assert.equal(state.captureIntakeV1.pending, null);
  assert.equal(state.huntCaptures, undefined);
  state = act(immobilize(act(state, missionStart('volcano-bad-blood'))), { type: 'capture-release' });
  assert.equal(state.captureIntakeV1.closedThrough, 2);
  state = act(state, start('mercenary'));
  for (let i = 0; i < I.ENDGAME_CAPTURE_MAX_ACTIONS_V1; i++) state = act(state, { type: 'capture', action: 'parry' });
  const before = clone(state);
  assert.equal(E.actEndgameV213(state, { type: 'capture', action: 'parry' }, context).ok, false);
  assert.deepEqual(state, before);
  state = act(state, { type: 'capture-release' });
  assert.equal(state.captureIntakeV1.closedThrough, 3);
  assert.equal(state.captureIntakeV1.active, null);
  assert.equal(state.captureIntakeV1.pending, null);
  assert.deepEqual(state.hold, []);
  assert.equal(act(state, missionStart('volcano-bad-blood')).captureIntakeV1.active.missionOrdinal, 1);
});

test('V2 normalization rejects edited source metadata, skipped gestures, mixed species and future formats', () => {
  const state = captured(missionStart('volcano-bad-blood'));
  for (const mutate of [
    value => { value.version = 3; }, value => { value.species = 'human'; }, value => { value.origin = 'Terre'; },
    value => { value.reserveDefinitionId = 'earth-armed-mercenary'; }, value => { value.captive = 'civilian'; },
    value => { value.startCommand.missionId = 'swamp-hydra'; }, value => { value.startCommand.intakeRules = 'reserve-v1'; },
    value => { value.actions.pop(); }, value => { value.actions.push('spare'); }, value => { value.actions[0] = 'finish'; },
    value => { value.method = 'stun'; }, value => { value.questBlocking = false; },
  ]) { const forged = clone(state.captureIntakeV1.pending); mutate(forged); assert.equal(E.readEndgameCaptureReceiptV2(forged, owner), null); }
  const initial = act(undefined, start('mercenary'));
  for (const mutate of [
    value => { value.capture.captive = 'dune-burrower'; }, value => { value.capture.view.opening = true; },
    value => { value.captureIntakeV1.active.actions.push('spare'); }, value => { value.captureIntakeV1.version = 1; },
  ]) { const forged = clone(initial); mutate(forged); assert.equal(E.normalizeEndgameV213(forged, owner), undefined); }
  const one = act(initial, { type: 'capture', action: 'parry' });
  const two = act(one, { type: 'capture', action: 'strike' });
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(initial), campaign(two)), false);
});

test('V2 consumption requires the exact held identity and one matching Reserve admission, and cannot be replayed as a second transfer', () => {
  const state = captured(start('reef-stalker')), command = admission(state);
  for (const changed of [
    { ...command, captureId: command.captureId + '-other' }, { ...command, ownerCreatedAt: 'other' },
    { ...command, expectedSourceRevision: command.expectedSourceRevision - 1 },
  ]) assert.equal(E.consumeEndgameCaptureIntakeV1(state, changed.captureId, changed.expectedSourceRevision, changed), null);
  const after = consume(state);
  assert.equal(after.captureIntakeV1.pending, null);
  assert.equal(after.captureIntakeV1.closedThrough, 1);
  assert.equal(E.consumeEndgameCaptureIntakeV1(after, command.captureId, command.expectedSourceRevision, command), null);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), campaign(after)), false);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(state), { ...campaign(after), reserveHuntV1: {
    lastCommand: { ...command, commandId: 'other-admission' },
  } }), false);
  assert.equal(C.endgameCaptureIntakeSuccessorV1(campaign(after), campaign(state)), false);
});
