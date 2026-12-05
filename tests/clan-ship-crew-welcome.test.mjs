import test from 'node:test';
import assert from 'node:assert/strict';
// Welcomes of the crew after an operation (Bible yautja, voices of the ship). Kept apart from
// clan-ship-crew-dialogue.test.mjs, whose bytes are pinned by the qualification packs.
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const dialogue = qa.load('app/game/systems/clanShipCrewDialogue.ts');
const operations = qa.load('app/game/systems/clanShipOperations.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const interior = qa.load('app/game/systems/clanShipInterior.ts');
const saves = qa.load('app/game/save.ts');
const { MISSION_BY_ID } = qa.load('app/game/data.ts');
const OWNER = '2026-11-09T09:00:00.000Z';
const OTHER = '2026-11-09T10:00:00.000Z';
const SHIP = 'classic-predator-spaceship';

function initial() {
  let berth = docking.createClanShipDockingState(OWNER, SHIP);
  for (const type of ['approach', 'dock', 'board']) berth = docking.actClanShipDocking(berth, { type }, { ownerCreatedAt: OWNER, personalShipId: SHIP }).state;
  return { ...saves.defaultSave(OWNER), clanShipDocking: berth, clanShipOperations: operations.createClanShipOperations(OWNER) };
}
function at(save, roomId) {
  if (save.clanShipDocking.roomId === roomId) return save;
  const result = docking.actClanShipDocking(save.clanShipDocking, { type: 'move-room', roomId }, { ownerCreatedAt: OWNER, personalShipId: SHIP });
  assert.equal(result.accepted, true, result.message);
  return { ...save, clanShipDocking: result.state };
}
function act(save, type, values = {}, roomId = 'conseil') {
  save = at(save, roomId);
  const result = operations.actClanShipOperations(save.clanShipOperations,
    { type, expectedRevision: save.clanShipOperations.revision, ...values }, { ownerCreatedAt: OWNER, docking: save.clanShipDocking, campaign: save });
  assert.equal(result.accepted, true, `${type}: ${result.reason}: ${result.message}`);
  return { ...save, clanShipOperations: result.state, profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
}
function ready() {
  let save = initial();
  for (const step of operations.CLAN_SHIP_ONBOARDING_STEPS) save = act(save, 'onboard-step', { stepId: step.id }, step.roomId);
  return act(save, 'accept-mandate');
}
function completeInterior(save, id) {
  save = act(save, 'accept-contract', { contractId: id });
  for (const step of operations.clanShipContract(id).steps) save = act(save, 'interior-step', { stepId: step.id }, step.roomId);
  return save;
}
function completeField(save, contractId) {
  save = act(save, 'accept-contract', { contractId });
  const missionId = operations.clanShipContract(contractId).missionId, mission = MISSION_BY_ID[missionId];
  const encounterRun = save.missionProgress[missionId].attempts;
  const bound = operations.bindClanShipMission(save.clanShipOperations, { ownerCreatedAt: OWNER, missionId, encounterRun, expectedRevision: save.clanShipOperations.revision });
  assert.equal(bound.accepted, true);
  save = { ...save, clanShipOperations: bound.state };
  const result = { missionId, difficultyId: 'hunter', outcome: 'success', score: 80, scans: 3, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${missionId}-crew-dialogue-proof`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
    kills: 3, secondWindUsed: false, completedAt: '2026-11-09T11:00:00.000Z' };
  const progressed = saves.applyMissionResult(save, result);
  const settled = operations.settleClanShipMission(save.clanShipOperations, save, progressed, result, { ownerSaveCreatedAt: OWNER, missionId, encounterRun });
  assert.equal(settled.accepted, true, settled.message);
  return { ...progressed, clanShipOperations: settled.state, profile: { ...progressed.profile, clanMarks: progressed.profile.clanMarks + settled.clanMarksReward } };
}
function proven() {
  let save = ready();
  for (const id of ['ship-training-circuit', 'ship-armory-audit', 'ship-triage-route', 'ship-seal-check']) save = completeInterior(save, id);
  for (const id of ['field-jungle-survey', 'field-ice-route']) save = completeField(save, id);
  assert.equal(operations.evaluateClanShipOperationsCampaign(save.clanShipOperations, save).allowed, true);
  return save;
}
function recruited() {
  let save = proven();
  // Historic appointments are deliberately exercised without inventing a
  // residence ledger. Modern refits below use the real residence reducer.
  for (const npc of operations.CLAN_SHIP_RECRUITS) save = act(save, 'recruit', { npcId: npc.id }, npc.roomId);
  return save;
}
function terminal(save, status = 'victory') {
  save = act(save, 'accept-contract', { contractId: 'space-screening' });
  const order = type => { save = act(save, 'space-command', { command: { type, expectedTurn: save.clanShipOperations.spaceEncounter.turn } }); };
  if (status === 'withdrawn') order('withdraw');
  else if (status === 'defeat') while (save.clanShipOperations.spaceEncounter.status === 'active') order(save.clanShipOperations.spaceEncounter.energy < 4 ? 'recharge' : 'manoeuvre');
  else for (const type of ['scan', 'manoeuvre', 'brace', 'brace', 'extract']) order(type);
  assert.equal(save.clanShipOperations.spaceEncounter.status, status);
  return save;
}
function select(save, id, contact = {}) {
  const npc = operations.clanShipRecruit(id), roomId = contact.roomId ?? npc.roomId;
  return dialogue.selectClanShipCrewDialogue(at(save, roomId), id, { roomId, focusedNpcId: id, ...contact });
}
function frozen(value) {
  if (value && typeof value === 'object') { Object.freeze(value); for (const child of Object.values(value)) frozen(child); }
  return value;
}
function refit(save, id, host) {
  save = at(save, 'hangar');
  for (const type of ['plan-refit', 'fund-refit', 'complete-refit']) {
    const result = residence.actCompanionResidence({ type, id, ...(type === 'plan-refit' ? { host } : {}), ownerCreatedAt: OWNER,
      expectedRevision: save.companionResidence?.revision ?? 0 }, { save, selectedShipId: SHIP, ownedShipIds: [SHIP], active: true, site: 'clan',
      observation: { site: 'clan', roomId: 'hangar', ...interior.CLAN_SHIP_INTERIOR_ROOMS.hangar.servicePoint } });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, companionResidence: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
  }
  return save;
}
function residenceAction(save, id, type) {
  save = at(save, 'hangar');
  const result = residence.actCompanionResidence({ type, id, ownerCreatedAt: OWNER, expectedRevision: save.companionResidence?.revision ?? 0 },
    { save, selectedShipId: SHIP, ownedShipIds: [SHIP], active: true, site: 'clan',
      observation: { site: 'clan', roomId: 'hangar', ...interior.CLAN_SHIP_INTERIOR_ROOMS.hangar.servicePoint } });
  assert.equal(result.accepted, true, result.message);
  return { ...save, companionResidence: result.state };
}

const fixtures = {
  'missing-proof': ready(), 'recent-proof': proven(), agreement: recruited(),
};
fixtures['operation-return'] = terminal(fixtures.agreement);
fixtures['circle-confirmed'] = act(fixtures['operation-return'], 'confirm-circle');

for (const context of dialogue.CLAN_SHIP_CREW_DIALOGUE_CONTEXTS) {
  for (const npc of operations.CLAN_SHIP_RECRUITS) test(`${context}: ${npc.name} speaks only from the current facts`, () => {
    const save = frozen(at(structuredClone(fixtures[context]), npc.roomId)), before = JSON.stringify(save);
    const view = dialogue.selectClanShipCrewDialogue(save, npc.id, { roomId: npc.roomId, focusedNpcId: npc.id });
    assert.equal(view.status, 'spoken'); assert.equal(view.context, context);
    assert.equal(view.speakerId, npc.id); assert.equal(view.speakerName, npc.name);
    assert.equal(view.targetRoomId, npc.roomId); assert.ok(view.line.length > 35);
    assert.equal(JSON.stringify(save), before, 'no rank, recruitment, reward, progress, revision or residence write');
    assert.deepEqual(dialogue.selectClanShipCrewDialogue(save, npc.id, { roomId: npc.roomId, focusedNpcId: npc.id }), view, 'repeat reading is deterministic');
  });
}

test('Suture Noire prepares a different welcome for victory, defeat and withdrawal', () => {
  for (const [status, concern] of [
    ['victory', /marcher à côté/],
    ['defeat', /as-tu pu joindre/i],
    ['withdrawn', /dès l’amarrage/],
  ]) {
    const save = status === 'victory' ? fixtures['operation-return'] : terminal(fixtures.agreement, status);
    const view = select(save, 'black-suture');
    assert.equal(view.context, 'operation-return');
    assert.match(view.line, concern, status);
  }
});
