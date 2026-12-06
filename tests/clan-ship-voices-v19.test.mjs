import test from 'node:test';
import assert from 'node:assert/strict';
import {
  qa, ops, saves, fixture, completeInterior, aboard, recruit, refit, residenceAct, incidents, hearing, clone, SHIP,
} from './helpers/clan-ship-trophy-hearing-fixture.mjs';

const { clanShipDialogue: dialogue, CLAN_SHIP_DIALOGUE_TOPICS: topics } = qa.load('app/game/systems/clanShipDialogue.ts');
const { selectClanShipCrewDialogue: crewDialogue } = qa.load('app/game/systems/clanShipCrewDialogue.ts');
const { createClanChronicle } = qa.load('app/game/systems/clanChronicle.ts');
const base = ['ship-seal-check', 'ship-armory-audit'].reduce(completeInterior, fixture({ evidence: false, ruins: false }));
const cases = [['sealed-lot', 'threshold-guard'], ['relay-fault', 'iron-claw']];

function actAt(save, id, type, target = incidents.clanShipIncidentTarget(id, type, save)) {
  const located = aboard(save, target.roomId), before = JSON.stringify(located);
  const result = incidents.actClanShipIncident({ type, incidentId: id, ownerCreatedAt: save.createdAt,
    expectedRevision: save.clanShipIncidents?.revision ?? 0 }, {
    save: located, active: true, observation: { roomId: target.roomId, x: target.x, y: target.y },
  });
  assert.equal(JSON.stringify(located), before, 'reading and deciding preserve the source campaign');
  return { result, save: result.changed ? { ...located, clanShipIncidents: result.state,
    profile: { ...located.profile, clanMarks: located.profile.clanMarks + result.clanMarksReward } } : located };
}

test('maintenance conversations follow the actual officer while the repaired objects stay in place', () => {
  for (const [id, npcId] of cases) {
    const housed = refit(recruit(clone(base), npcId), npcId);
    const old = incidents.clanShipIncidentTarget(id, 'accept');
    const current = incidents.clanShipIncidentTarget(id, 'accept', housed);
    assert.equal(current.roomId, hearing.clanShipTrophyWitnessPost(housed, npcId));
    assert.notEqual(current.roomId, old.roomId, 'fixture puts the officer in another room');
    assert.equal(incidents.evaluateClanShipIncidentOffer(housed, id).allowed, true);
    const denied = actAt(housed, id, 'accept', old).result;
    assert.equal(denied.accepted, false, 'a vacated post cannot hold a new conversation');
    assert.equal(denied.changed, false); assert.equal(denied.clanMarksReward, 0);

    const accepted = actAt(housed, id, 'accept');
    assert.equal(accepted.result.accepted, true, accepted.result.message);
    assert.equal(accepted.result.clanMarksReward, 0);
    const recorded = accepted.save.clanShipIncidents.incidents[0].events[0];
    assert.equal(recorded.interlocutor, npcId); assert.equal(recorded.observation.roomId, current.roomId);
    assert.equal(incidents.inspectClanShipIncidents(accepted.result.state, housed.createdAt).status, 'valid');
    const next = incidents.clanShipIncidentNext(incidents.clanShipIncidentView(accepted.result.state, id), accepted.save);
    assert.equal(next.target.roomId, id === 'sealed-lot' ? 'hangar' : 'conseil');

    const departed = refit(accepted.save, npcId, { kind: 'personal', shipId: SHIP });
    assert.equal(hearing.clanShipTrophyWitnessPost(departed, npcId), null);
    const imported = saves.parseSaveImport(saves.exportSave(departed));
    assert.equal(imported.failure, null); assert.ok(imported.save);
    assert.deepEqual(imported.save.clanShipIncidents, departed.clanShipIncidents, 'later travel does not rewrite who was heard and where');
    const inspection = actAt(imported.save, id, 'inspect-witness');
    assert.equal(inspection.result.accepted, true, inspection.result.message);
    assert.equal(inspection.result.state.incidents[0].events.at(-1).interlocutor, undefined, 'an instrument reading invents no attending officer');
  }
});

test('a suspended or transferred officer cannot start a maintenance conversation at any former post', () => {
  for (const [id, npcId] of cases) {
    const housed = refit(recruit(clone(base), npcId), npcId);
    const priorPost = incidents.clanShipIncidentTarget(id, 'accept', housed);
    for (const absent of [residenceAct(housed, { type: 'suspend', id: npcId }, 'hangar'),
      refit(housed, npcId, { kind: 'personal', shipId: SHIP })]) {
      assert.equal(incidents.evaluateClanShipIncidentOffer(absent, id).allowed, false);
      assert.equal(actAt(absent, id, 'accept', priorPost).result.accepted, false);
      assert.equal(actAt(absent, id, 'accept').result.accepted, false);
    }
  }
});

test('older maintenance archives keep their original location without acquiring a named witness', () => {
  for (const [id, npcId] of cases) for (const version of [1, 2]) {
    const moved = refit(recruit(clone(base), npcId), npcId), old = incidents.clanShipIncidentTarget(id, 'accept');
    const legacy = { version, ownerCreatedAt: moved.createdAt, revision: 1, incidents: [{ id, events: [{ revision: 1,
      type: 'accept', observation: { roomId: old.roomId, x: old.x, y: old.y } }] }] };
    const source = { ...moved, clanShipIncidents: legacy };
    assert.deepEqual(incidents.inspectClanShipIncidents(legacy, moved.createdAt).state, legacy);
    const imported = saves.parseSaveImport(saves.exportSave(source));
    assert.equal(imported.failure, null); assert.deepEqual(imported.save.clanShipIncidents, legacy);
    const continued = actAt(imported.save, id, 'inspect-witness');
    assert.equal(continued.result.accepted, true, continued.result.message);
    assert.equal(continued.result.state.version, 2);
    assert.deepEqual(continued.result.state.incidents[0].events[0], legacy.incidents[0].events[0]);

    const movedWithoutSpeaker = clone(legacy), current = incidents.clanShipIncidentTarget(id, 'accept', moved);
    movedWithoutSpeaker.incidents[0].events[0].observation = { roomId: current.roomId, x: current.x, y: current.y };
    assert.equal(incidents.inspectClanShipIncidents(movedWithoutSpeaker, moved.createdAt).status, 'invalid-save');
    const wrongSpeaker = clone(legacy); wrongSpeaker.incidents[0].events[0].interlocutor = 'cold-trace';
    assert.equal(incidents.inspectClanShipIncidents(wrongSpeaker, moved.createdAt).status, 'invalid-save');
  }
});

test('optional conversation refuses field claims rejected by the campaign and the main crew reader', () => {
  for (const patch of [{ status: 'locked' }, { attempts: 0 }, { completions: 0 }]) {
    const bad = clone(base); Object.assign(bad.missionProgress['jungle-vey'], patch);
    const located = aboard(bad, 'archives'), before = JSON.stringify(located);
    assert.equal(ops.inspectClanShipOperations(located.clanShipOperations, located.createdAt).status, 'valid');
    assert.equal(ops.evaluateClanShipOperationsCampaign(located.clanShipOperations, located).allowed, false);
    assert.equal(crewDialogue(located, 'cold-trace', { roomId: 'archives', focusedNpcId: 'cold-trace' }).status, 'invalid-save');
    for (const topic of topics) {
      const view = dialogue(located, 'cold-trace', 'archives', topic.id);
      assert.equal(view.present, false); assert.equal(view.line, null); assert.equal(view.phase, null);
    }
    assert.equal(JSON.stringify(located), before, 'refusal preserves the questionable record for recovery');
  }
});

test('an optional greeting cannot bypass the Blooded or supported docking requirements', () => {
  const located = aboard(clone(base), 'armurerie');
  const noRite = { ...located, prologue: { ...located.prologue, chronicle: createClanChronicle() } };
  const futureDocking = { ...located, clanShipDocking: { ...located.clanShipDocking, version: 999 } };
  assert.equal(ops.evaluateClanShipAccess(noRite).allowed, false);
  for (const source of [noRite, futureDocking]) {
    const before = JSON.stringify(source);
    assert.equal(dialogue(source, 'iron-claw', 'armurerie').line, null);
    assert.equal(qa.render('app/game/ClanShipCrewDialogue.tsx', { save: source, npcId: 'iron-claw', roomId: 'armurerie', suspended: false }), '');
    assert.equal(JSON.stringify(source), before);
  }
});
