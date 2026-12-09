import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const core = qa.load('app/game/systems/huntSupportFacilitiesV2.ts');
const spatial = qa.load('app/game/systems/clanShipInterior.ts');
const panel = qa.load('app/game/HuntSupportFacilityPanelV2.tsx');
const scene = qa.load('app/game/HuntSupportFacilitySceneV2.tsx');
const { defaultSave } = qa.load('app/game/save.ts');
const ownerCreatedAt = '2026-12-08T12:00:00.000Z';
const unlockedKinds = ['falconer-drone', 'witch-scout-drone-phg', 'clan-wing-scout-original'];
const observation = roomId => spatial.observeClanShipSupportFacilityV2(roomId,
  spatial.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint, ownerCreatedAt, true);
const context = roomId => ({ ...observation(roomId), paused: false, unlockedKinds });
function owned() {
  let state = core.createHuntSupportFacilitiesV2(ownerCreatedAt), clanMarks = 200;
  for (const kind of unlockedKinds) {
    const result = core.applyHuntSupportFacilityV2(state, { type: 'obtain', kind, expectedRevision: state.revision },
      context(kind === 'clan-wing-scout-original' ? 'voliere' : 'reconnaissance'), clanMarks);
    assert.equal(result.ok, true); state = result.state; clanMarks = result.clanMarks;
  }
  return { state, clanMarks };
}

test('facility UI submits a real quote only from a freshly active and reachable service observation', () => {
  const { state, clanMarks } = owned(); state.machines['falconer-drone'].resource = 0.2;
  const before = JSON.stringify(state), calls = [];
  const controlled = { state, clanMarks, unlockedKinds, onAction: (command, at) => {
    calls.push({ command, at }); return { ok: true, message: 'Enregistré.' };
  } };
  const command = { type: 'recharge', kind: 'falconer-drone', expectedRevision: state.revision };
  const at = observation('reconnaissance');
  for (const missing of [null, { ...at, ownerDistancePx: 65 }, { ...at, active: false }, { ...at, accessible: false }]) {
    assert.equal(panel.submitHuntSupportFacilityV2(controlled, command, missing, false).ok, false);
  }
  assert.equal(panel.submitHuntSupportFacilityV2(controlled, command, at, true).ok, false);
  assert.equal(calls.length, 0);
  assert.equal(panel.submitHuntSupportFacilityV2(controlled, command, at, false).ok, true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], { command, at });
  assert.equal(JSON.stringify(state), before, 'the UI never substitutes an optimistic charged registry');
});

test('wrong owner, stale revision, wrong facility and a rejected campaign write preserve the displayed registry', () => {
  const { state, clanMarks } = owned(); state.machines['falconer-drone'].resource = 0.2;
  const before = JSON.stringify(state); let writes = 0;
  const controlled = { state, clanMarks, unlockedKinds, onAction: () => { writes++; return { ok: false, message: 'Écriture refusée.' }; } };
  const command = { type: 'recharge', kind: 'falconer-drone', expectedRevision: state.revision };
  const at = observation('reconnaissance');
  assert.equal(panel.submitHuntSupportFacilityV2(controlled, command, { ...at, ownerCreatedAt: 'foreign' }, false).ok, false);
  assert.equal(panel.submitHuntSupportFacilityV2(controlled, { ...command, expectedRevision: 0 }, at, false).ok, false);
  assert.equal(panel.submitHuntSupportFacilityV2(controlled, command, observation('voliere'), false).ok, false);
  assert.equal(writes, 0);
  assert.deepEqual(panel.submitHuntSupportFacilityV2(controlled, command, at, false), { ok: false, message: 'Écriture refusée.' });
  assert.equal(writes, 1); assert.equal(JSON.stringify(state), before);
});

test('occupants come from campaign identities and vanish from the facility while missing, lost or committed to a hunt', () => {
  const empty = core.createHuntSupportFacilitiesV2(ownerCreatedAt);
  assert.deepEqual(scene.huntSupportFacilityOccupantsV2(empty, 'voliere'), []);
  assert.deepEqual(scene.huntSupportFacilityOccupantsV2(empty, 'reconnaissance'), []);
  const { state } = owned();
  assert.equal(scene.huntSupportFacilityOccupantsV2(state, 'voliere').length, 1);
  assert.equal(scene.huntSupportFacilityOccupantsV2(state, 'reconnaissance').length, 2);
  const prepared = core.applyHuntSupportFacilityV2(state, { type: 'assign', kind: 'clan-wing-scout-original', expectedRevision: state.revision }, context('voliere'), 100);
  assert.equal(prepared.ok, true);
  const departed = core.startHuntSupportSortieV2(prepared.state, { ownerCreatedAt, runId: 'native-facility-qa', missionId: 'jungle-vey',
    expectedRevision: prepared.state.revision, kind: 'clan-wing-scout-original', anchor: { x: 100, y: 100, facing: 1 } });
  assert.equal(departed.ok, true);
  assert.deepEqual(scene.huntSupportFacilityOccupantsV2(departed.state, 'voliere'), []);
  assert.equal(scene.huntSupportFacilityOccupantsV2(departed.state, 'reconnaissance').length, 2);
  state.animals['clan-wing-scout-original'].condition = 'missing';
  state.machines['falconer-drone'].condition = 'lost';
  state.machines['witch-scout-drone-phg'].charges = 0;
  assert.deepEqual(scene.huntSupportFacilityOccupantsV2(state, 'voliere'), []);
  assert.deepEqual(scene.huntSupportFacilityOccupantsV2(state, 'reconnaissance'), []);
});

test('a recovered critical animal uses the real care station without inventing death or healing', () => {
  const { state } = owned(), animal = state.animals['clan-wing-scout-original'];
  const healthy = scene.huntSupportFacilityOccupantsV2(state, 'voliere')[0];
  animal.health = 0; animal.condition = 'critical';
  const before = JSON.stringify(state);
  const critical = scene.huntSupportFacilityOccupantsV2(state, 'voliere')[0];
  assert.equal(critical.kind, healthy.kind); assert.equal(critical.name, healthy.name);
  assert.equal(critical.spriteId, 'clan-wing-scout-perched-right');
  assert.match(critical.status, /Soins nécessaires/);
  assert.notEqual(critical.x, healthy.x); assert.notEqual(critical.y, healthy.y);
  assert.equal(JSON.stringify(state), before);
});

test('both native rooms render their own backgrounds, fixtures and controlled service panel', () => {
  const { state, clanMarks } = owned();
  const save = defaultSave(ownerCreatedAt);
  const controlled = { state, clanMarks, unlockedKinds, onAction: () => ({ ok: false, message: 'Read-only SSR.' }) };
  for (const roomId of ['voliere', 'reconnaissance']) {
    const html = qa.render('app/game/ClanShipInterior.tsx', { roomId, save, suspended: false,
      onRoomChange: () => false, onService: () => {}, onReturnToPersonal: () => {}, supportFacilities: controlled });
    assert.match(html, new RegExp(`data-interior-room="${roomId}"`));
    assert.match(html, new RegExp(`/assets/hunt-support-facilities-v2/${roomId === 'voliere' ? 'aviary-room' : 'drone-bay-room'}\\.png`));
    assert.match(html, /data-hunt-support-facility-panel/);
    assert.match(html, /data-support-facility-occupant/);
    assert.match(html, /data-interior-move="left"/);
    assert.match(html, /data-interior-move="right"/);
    assert.match(html, /data-interior-door-target="hangar"/);
    assert.doesNotMatch(html, new RegExp(`/game/clan-ship/interiors/${roomId}-v1`));
  }
});
