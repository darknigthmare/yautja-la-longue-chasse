import assert from 'node:assert/strict';
import { lifeStorageV5, nativeLifeCallbackV5 } from './game-client-life-v5.mjs';
import { playShipAcquisitionV161 } from './ship-receipt-v161.mjs';
import { attachGameClientPlanetaryWriteV1 } from './game-client-planetary-write-v1.mjs';

export const CHRONOLOGY_OWNER_V8 = '2026-12-10T12:00:00.000Z';
export const CHRONOLOGY_HERO_V8 = 'pred-jungle-pre1987';
const modules = ['galacticChronologyV1', 'chronologyArrivalClockV8', 'spaceRoutesV159',
  'temporalDepartureWarningV1', 'historicalDepartureV1', 'companionResidence', 'planetInsertion',
  'archiveTransferGuard', 'hardcoreV155', 'firstInterstellarV173', 'spaceRescuePresenceR1EE',
  'spaceRescueRecoveryPresenceR1EH', 'spaceTravelBoardingV1', 'spaceRouteIncidentBattleV1',
  'spaceRescueCrewProofR1E', 'enforcerPursuitV5', 'honorTribunalV147', 'mimicrySaveReferencesV276', 'arsenal'];

export function chronologyCampaignApiV8(qa) {
  return Object.assign({}, qa.load('app/game/save.ts'),
    ...modules.map(name => qa.load(`app/game/systems/${name}.ts`)));
}

/** An explicitly admitted pre-film companion and berth. The ship is obtained
 * through the real yard commands; subsequent navigation, consent and writes
 * all execute production callbacks. This is not a recruitment playthrough. */
export function chronologyCampaignInitialV8(qa, api, { hero = CHRONOLOGY_HERO_V8 } = {}) {
  const initial = api.defaultSave(CHRONOLOGY_OWNER_V8);
  initial.profile.honor = 250;
  initial.profile.rankId = 'blooded';
  const owned = playShipAcquisitionV161(qa, initial);
  const shipId = api.spacePersonalShipV159(owned).shipId;
  assert.ok(shipId);
  const definition = api.companionRecruitmentDefinition(hero);
  owned.missionProgress[definition.missionId] = { ...owned.missionProgress[definition.missionId],
    status: 'completed', attempts: 2, completions: 1,
    bestScore: Math.max(80, definition.minimumScore) };
  owned.spaceRoutesV159 = api.createSpaceRoutesV159(owned.createdAt);
  owned.companionResidence = { ...api.createCompanionResidence(owned.createdAt), revision: 3,
    contacts: [{ id: hero, stage: 'recruited', step: definition.steps.length,
      baselineAttempts: 0, baselineCompletions: 0, encounterRun: null,
      proof: { missionId: definition.missionId, encounterRun: 1, completedAt: owned.createdAt,
        score: Math.max(80, definition.minimumScore), scans: Math.max(4, definition.minimumScans) } }],
    members: [{ id: hero, assignment: { kind: 'personal', shipId },
      installation: { host: { kind: 'personal', shipId }, module: 'hunterAlcove', berth: 0, completedRevision: 1 },
      refit: null, relation: 'active', legacyClanPost: false, deployment: null }],
  };
  owned.expeditionRoster = { version: api.EXPEDITION_ROSTER_VERSION, ownerCreatedAt: owned.createdAt,
    settledRunIds: [], members: [{ id: hero, assignedShipId: shipId, availability: 'ready' }] };
  const parsed = api.parseSaveImport(JSON.stringify(owned));
  assert.ok(parsed.save, `admitted campaign: ${parsed.failure}`);
  return parsed.save;
}

/** Rehydrate without an extra campaign write. Only browser storage and React
 * state are supplied; route, warning, retry and persistence code is extracted
 * from the current GameClient source, with missing dependencies left fatal. */
export function chronologyCampaignSessionV8(api, initial, { storage = lifeStorageV5(), resume = false } = {}) {
  const key = api.SAVE_STORAGE_KEY;
  const loaded = resume ? api.loadSaveWithStatus(storage, key) : api.writeSaveWithStatus(initial, storage, key);
  assert.equal(resume ? loaded.loaded : loaded.persisted, true, loaded.failure);
  const trace = { rendered: loaded.save, failure: null, toast: '', temporalRoute: null, temporalProgression: null };
  const scope = { ...api, window: { localStorage: storage }, saveRef: { current: loaded.save },
    entry: { ownerCreatedAt: loaded.save.createdAt }, sessionAliveRef: { current: true },
    screen: 'map', hubLocation: 'deck', selectedShipId: api.spacePersonalShipV159(loaded.save).shipId,
    gameFocusedV89: true, settingsOpen: false, archiveTransferBusy: false, archiveRecoveryIssue: null,
    campaignSaveBusy: false, trophyWorkshop: null, resumableHunt: null, pendingHuntResult: null,
    spaceTravelBoardingV1: null, spaceRouteIncidentBattleV1: null, spaceTravelFightingV1: false,
    activeHuntSessionRef: { current: null }, campaignOperationRef: { current: null },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    pendingSocialWriteRef: { current: null }, mimicryWriteAttemptRefV276: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null },
    pendingTemporalRouteRefV1: { current: null }, pendingTemporalProgressionRefV1: { current: null },
    setSave(value) { trace.rendered = value; }, setSaveFailure(value) { trace.failure = value; },
    setToast(value) { trace.toast = value; }, setScreen(value) { scope.screen = value; },
    setHubLocation(value) { scope.hubLocation = value; }, setNewGamePhase() {}, setReserveCaptureWritePendingV1() {},
    setPendingTemporalRouteV1(value) { trace.temporalRoute = value; },
    setPendingTemporalProgressionV1(value) { trace.temporalProgression = value; },
    writeSaveWithStatus: next => api.writeSaveWithStatus(next, storage, key),
    reconcileSaveWrite: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, key),
  };
  attachGameClientPlanetaryWriteV1(scope);
  for (const name of ['reserveIntakeStateChangedV1', 'trackReserveCaptureWriteV1', 'reconcileMimicryAttemptV276',
    'writeCampaignAfterMimicryV276', 'persistSocialProgress', 'checkEnforcerDepartureV5',
    'rescueRecoveryOwnsSceneR1EH', 'rescueRecoveryArrivalContextR1EH', 'spaceRouteRefusalV159',
    'onSpaceRouteActionV159', 'cancelTemporalDepartureV1', 'confirmTemporalDepartureV1']) {
    scope[name] = nativeLifeCallbackV5(name, scope);
  }
  return { api, scope, trace, storage, key,
    get save() { return scope.saveRef.current; },
    act(action) { return scope.onSpaceRouteActionV159(action); },
    bytes() { return storage.values.get(key); },
    primaryWrites() { return storage.writes.filter(([writtenKey]) => writtenKey === key); },
  };
}

/** Choose an existing adjacent route whose deterministic contact does not
 * require a boarding combat. This keeps this recipe about route ownership;
 * it neither edits the encounter nor substitutes a settlement or arrival. */
export function chronologyNextRouteV8(session) {
  const { api, save } = session, state = save.spaceRoutesV159;
  const tripId = api.spaceTripIdV159(state.tripSequence + 1);
  const route = api.spaceRoutesFromV159(state.currentSystemId).find(candidate =>
    api.drawSpaceTravelContactV1(save.createdAt, tripId, candidate.id)?.stance !== 'hostile');
  assert.ok(route, `an adjacent route without mandatory combat for ${tripId}`);
  return { kind: 'engage', routeId: route.id };
}

export function chronologyActV8(session, action) {
  const before = JSON.stringify(session.save), result = session.act(action);
  assert.equal(result.accepted, true, `${action.kind}: ${result.message}; ${session.trace.toast}`);
  assert.equal(result.changed, true);
  assert.equal(JSON.stringify(session.trace.rendered), JSON.stringify(session.save));
  assert.notEqual(JSON.stringify(session.save), before);
  return result;
}

export function chronologySailV8(session, { beforeArrival = false } = {}) {
  const { api } = session;
  for (let steps = 0; steps < 24 && session.save.spaceRoutesV159.trip; steps++) {
    const state = session.save.spaceRoutesV159;
    const action = api.pendingSpaceIncidentV159(state) ? { kind: 'choose', option: 0 } : { kind: 'advance' };
    const preview = api.actSpaceRoutesV159(state, action, { ownerCreatedAt: session.save.createdAt,
      ship: api.spacePersonalShipV159(session.save), confirmedYear: api.confirmedMainlineYearV1(session.save) });
    assert.equal(preview.accepted, true, preview.message);
    if (beforeArrival && preview.arrivedAt) return action;
    chronologyActV8(session, action);
  }
  assert.equal(session.save.spaceRoutesV159.trip, null, 'the real route reached its destination');
  return null;
}
