import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5 } from './helpers/apprentice-trial-v5-fixture.mjs';
import { enforcerEligibleCampaignV5, enforcerFixtureCanvasExportsV5 } from './helpers/enforcer-pursuit-v5-fixture.mjs';
import { lifeClientSessionV5, nativeLifeCallbackV5 } from './helpers/game-client-life-v5.mjs';

const modules = ['systems/enforcerPursuitV5', 'systems/lifeActivitiesV2', 'systems/galacticChronologyV1',
  'systems/mimicrySaveReferencesV276', 'systems/blackGodV162', 'systems/exileFinaleStateV1', 'systems/spaceRoutesV159', 'systems/progression',
  'systems/honorTribunalV147', 'systems/apprenticeFieldDossierV3',
  'systems/spaceRescuePresenceR1EF', 'systems/spaceRescuePresenceR1EE', 'systems/spaceRescueRecoveryPresenceR1EH'];
const qa = await apprenticeTrialQaV5({ canvas: true, canvasExports: enforcerFixtureCanvasExportsV5,
  modules: modules.map(file => `app/game/${file}.ts`) });
const saves = qa.load('app/game/save.ts'), enforcer = qa.load('app/game/systems/enforcerPursuitV5.ts');
const api = Object.assign({}, saves, qa.load('app/game/data.ts'), qa.load('app/game/systems/apprenticeMentorshipV2.ts'),
  qa.load('app/game/systems/planetInsertion.ts'), qa.load('app/game/systems/apprenticeTrialV5.ts'),
  qa.load('app/game/systems/companionResidence.ts'),
  ...modules.map(file => qa.load(`app/game/${file}.ts`)));
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document'), originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
test.after(() => { for (const [key, descriptor] of [['document', originalDocument], ['navigator', originalNavigator]])
  if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; });
const eligible = enforcerEligibleCampaignV5(qa);
const destination = save => enforcer.enforcerHuntDepartureV5(save, 'jungle-vey');
const clone = value => JSON.parse(JSON.stringify(value));

test('the actual departure callback publishes no scene or stale temporal consent until both warrant and interception are durable', () => {
  for (const fault of ['quota', 'readback']) {
    const h = lifeClientSessionV5(api, clone(eligible));
    h.scope.pendingTemporalRouteRefV1.current = { old: 'review' };
    h.scope.pendingTemporalProgressionRefV1.current = { old: 'rite' };
    h.storage.faults[fault] = true;
    assert.equal(h.scope.checkEnforcerDepartureV5(destination(h.save)), false);
    assert.equal(h.save.enforcerPursuitV5, undefined); assert.equal(h.trace.screens.length, 0);
    assert.deepEqual(h.scope.pendingTemporalRouteRefV1.current, { old: 'review' });
    h.storage.faults[fault] = false;
    const writes = h.storage.writes.length;
    assert.equal(h.scope.checkEnforcerDepartureV5(destination(h.save)), false);
    assert.equal(h.trace.screens.at(-1), 'enforcer-pursuit'); assert.ok(h.save.enforcerPursuitV5.active);
    assert.equal(h.scope.pendingTemporalRouteRefV1.current, null); assert.equal(h.scope.pendingTemporalProgressionRefV1.current, null);
    assert.deepEqual(h.save.missionProgress, eligible.missionProgress); assert.equal(h.save.planetArrival, undefined);
    assert.equal(h.save.enforcerPursuitV5.revision, 1);
    if (fault === 'readback') assert.equal(h.storage.writes.length, writes, 'acknowledge exact bytes without a second intervention');
    const imported = saves.parseSaveImport(saves.exportSave(h.save)); assert.ok(imported.save, imported.failure);
    assert.equal(enforcer.enforcerPursuitJusticeConsistentV5(imported.save), true);
  }
});

test('focus, owner, overlay and active hunt guards prevent a new interception and preserve its previous destination', () => {
  for (const mutate of [s => s.gameFocusedV89 = false, s => s.settingsOpen = true, s => s.archiveTransferBusy = true,
    s => s.campaignSaveBusy = true, s => s.pendingHuntResult = {}, s => s.activeHuntSessionRef.current = {},
    s => s.sessionAliveRef.current = false, s => s.entry.ownerCreatedAt = 'different-owner']) {
    const h = lifeClientSessionV5(api, clone(eligible)), before = h.storage.values.get(h.key); mutate(h.scope);
    assert.equal(h.scope.checkEnforcerDepartureV5(destination(h.save)), false);
    assert.equal(h.storage.values.get(h.key), before); assert.equal(h.trace.screens.length, 0);
  }
});

test('the actual mission launch is intercepted before it can create an arrival or deploy a companion', () => {
  const h = lifeClientSessionV5(api, clone(eligible));
  h.scope.save = h.save;
  h.scope.insertionPlan = api.DEFAULT_PLAN;
  h.scope.selectedMission = api.MISSION_BY_ID['jungle-vey'];
  h.scope.rescuePhysicalActivityRefusalR1EE = nativeLifeCallbackV5('rescuePhysicalActivityRefusalR1EE', h.scope);
  h.scope.launchMission = nativeLifeCallbackV5('launchMission', h.scope);
  h.scope.launchMission();
  assert.equal(h.trace.screens.at(-1), 'enforcer-pursuit');
  assert.equal(h.save.enforcerPursuitV5.active.destination.kind, 'hunt');
  assert.equal(h.save.enforcerPursuitV5.active.destination.missionId, 'jungle-vey');
  assert.equal(h.save.planetArrival, undefined); assert.equal(h.save.planetArrivalRun, undefined);
  assert.deepEqual(h.save.companionResidence, eligible.companionResidence);
  assert.deepEqual(h.save.missionProgress, eligible.missionProgress);
});

test('the actual field callback refuses portable start/clearance and settles surrender only after confirmed storage', () => {
  const h = lifeClientSessionV5(api, clone(eligible));
  h.scope.checkEnforcerDepartureV5(destination(h.save));
  const runId = h.save.enforcerPursuitV5.active.runId;
  for (const command of [{ type: 'start', destination: destination(h.save) },
    { type: 'consume', destination: destination(h.save), departureRunId: 'invented' }])
    assert.equal(h.scope.onEnforcerPursuitCommandV5({ ...command, expectedRevision: 1 }), false);
  assert.equal(h.scope.onEnforcerPursuitCommandV5({ type: 'surrender', runId, expectedRevision: 1 }), true);
  assert.ok(h.save.justice.detention); assert.equal(h.trace.screens.at(-1), 'enforcer-pursuit');
  const last = h.save, command = { type: 'settle', runId, expectedRevision: last.enforcerPursuitV5.revision };
  h.storage.faults.readback = true;
  assert.equal(h.scope.onEnforcerPursuitCommandV5(command), false);
  assert.equal(h.save, last); assert.equal(h.trace.screens.at(-1), 'enforcer-pursuit');
  const writes = h.storage.writes.length;
  assert.equal(h.scope.onEnforcerPursuitCommandV5(command), true);
  assert.equal(h.storage.writes.length, writes); assert.equal(h.save.enforcerPursuitV5.active, null);
  assert.equal(h.trace.screens.at(-1), 'justice'); assert.equal(h.trace.jurisdiction, 'clan-core');
  assert.deepEqual(h.save.inventory, eligible.inventory); assert.deepEqual(h.save.hardcoreV155, eligible.hardcoreV155);
  assert.equal(h.scope.onEnforcerPursuitCommandV5(command), false);
});

test('a tampered incident, foreign owner or missing warrant cannot turn the persistent interception into a cleared departure', () => {
  const h = lifeClientSessionV5(api, clone(eligible)); h.scope.checkEnforcerDepartureV5(destination(h.save));
  const bytes = h.storage.values.get(h.key);
  for (const mutate of [s => s.justice.warrants = [], s => s.justice.evidence = [],
    s => s.enforcerPursuitV5.ownerCreatedAt = '2020-01-01T00:00:00.000Z',
    s => s.enforcerPursuitV5.active.destination.encounterRun++]) {
    const forged = clone(h.save); mutate(forged);
    assert.equal(saves.writeSaveWithStatus(forged, h.storage, h.key).persisted, false);
    assert.equal(saves.parseSaveImport(JSON.stringify(forged)).save, null);
    assert.equal(h.storage.values.get(h.key), bytes);
  }
});

test('the portable mentor callback cannot assemble witnesses, mark Blooded or fabricate a return', () => {
  const h = lifeClientSessionV5(api, saves.defaultSave('2026-12-10T09:00:00.000Z'), { screen: 'clan-chronicle' });
  for (const type of ['trial-assemble', 'trial-recognize', 'trial-return'])
    assert.equal(h.scope.onApprenticeActionV2({ type, id: 'apprentice-kaira', expectedRevision: 0 }), false);
  assert.equal(h.scope.onApprenticeTrialActionV5({ type: 'trial-prepare', id: 'apprentice-kaira', expectedRevision: 0 }), false);
  assert.equal(h.scope.onApprenticeTrialActionV5({ type: 'trial-recognize', id: 'apprentice-kaira', expectedRevision: 0 }), false);
});

test('actual archive commands assemble both returned bodies and confirm Blooded only after a durable ceremony', () => {
  const f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), returned = f.returned(), ready = f.heal(returned.after);
  for (const fault of ['quota', 'readback']) {
    const h = lifeClientSessionV5(api, clone(ready), { screen: 'deck' });
    const host = { kind: 'personal', shipId: f.shipId }, observation = f.context(h.save).observation;
    const assemble = { type: 'trial-assemble', id: f.id, host, observation, expectedRevision: h.save.apprenticeMentorshipV2.revision };
    assert.equal(h.scope.onApprenticeTrialActionV5(assemble), true);
    const present = api.companionResidencePresence(h.save, host).filter(actor => f.plan.memberIds.includes(actor.id));
    assert.equal(present.length, 2);
    assert.ok(present.every(actor => actor.ceremonyActiveV5 && actor.avatarRoomId === 'clan-archives'));
    const command = { type: 'trial-recognize', id: f.id, host, observation, kind: 'quiet', expectedRevision: h.save.apprenticeMentorshipV2.revision };
    h.storage.faults[fault] = true;
    assert.equal(h.scope.onApprenticeTrialActionV5(command), false);
    assert.equal(api.apprenticeFieldDossierV3(h.save, f.id).rank, 'Unblooded');
    h.storage.faults[fault] = false;
    const writes = h.storage.writes.length;
    assert.equal(h.scope.onApprenticeTrialActionV5(command), true, h.trace.toast);
    if (fault === 'readback') assert.equal(h.storage.writes.length, writes, 'confirm exact persisted ceremony without repeating it');
    assert.equal(api.apprenticeFieldDossierV3(h.save, f.id).rank, 'Blooded');
    assert.equal(h.save.apprenticeMentorshipV2.activeId, null);
    assert.equal(api.companionResidencePresence(h.save, host).some(actor => actor.ceremonyActiveV5), false);
    assert.equal(h.scope.onApprenticeTrialActionV5(command), false, 'a stale command cannot grant a second mark');
    assert.ok(saves.parseSaveImport(h.storage.values.get(h.key)).save);
  }
});

test('the actual archive callback requires the owned present hull, real archive location and unobstructed campaign', () => {
  const f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), returned = f.returned(), ready = f.heal(returned.after);
  for (const alter of [h => h.scope.screen = 'clan-chronicle', h => h.scope.settingsOpen = true,
    h => h.scope.gameFocusedV89 = false, h => h.scope.pendingHuntResult = {},
    h => h.scope.activeHuntSessionRef.current = {}, h => h.scope.pendingTemporalRouteRefV1.current = {},
    h => h.scope.entry.ownerCreatedAt = 'different-owner']) {
    const h = lifeClientSessionV5(api, clone(ready), { screen: 'deck' }), bytes = h.storage.values.get(h.key);
    alter(h);
    assert.equal(h.scope.onApprenticeTrialActionV5({ type: 'trial-assemble', id: f.id,
      host: { kind: 'personal', shipId: f.shipId }, observation: f.context(h.save).observation,
      expectedRevision: h.save.apprenticeMentorshipV2.revision }), false);
    assert.equal(h.storage.values.get(h.key), bytes);
  }
  const h = lifeClientSessionV5(api, clone(ready), { screen: 'deck' }), bytes = h.storage.values.get(h.key);
  const base = { type: 'trial-assemble', id: f.id, host: { kind: 'personal', shipId: f.shipId },
    observation: f.context(h.save).observation, expectedRevision: h.save.apprenticeMentorshipV2.revision };
  assert.equal(h.scope.onApprenticeTrialActionV5({ ...base, observation: f.context(h.save, 'medical-bay').observation }), false);
  assert.equal(h.scope.onApprenticeTrialActionV5({ ...base, host: { kind: 'clan' } }), false);
  assert.equal(h.storage.values.get(h.key), bytes);
});
