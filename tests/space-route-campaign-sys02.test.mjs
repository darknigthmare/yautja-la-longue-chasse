import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { createSpaceRescueCampaignFixtureR1E } from './helpers/space-rescue-intervention-fixture-r1ef.mjs';
import { createSpaceRescueTransportFixtureR1EG } from './helpers/space-rescue-transport-fixture-r1eg.mjs';
import { nativeLifeCallbackV5 } from './helpers/game-client-life-v5.mjs';
import {
  chronologyCampaignApiV8, chronologyCampaignInitialV8, chronologyCampaignSessionV8,
  chronologyActV8, chronologyNextRouteV8, chronologySailV8,
} from './helpers/chronology-campaign-v8.mjs';
import { createRescuePlayerJourneyR1EE } from './helpers/space-rescue-player-campaign-r1ee.mjs';

const qa = homeworldSceneSsrV78();
const system = name => qa.load('app/game/systems/' + name + '.ts');
const api = Object.assign(chronologyCampaignApiV8(qa),
  ...['spaceRescuePresenceR1EF', 'spaceRescueContinuityR1E', 'clanShipDocking', 'lifeActivitiesV2',
    'mainMenuModesV81', 'progression'].map(system));
const initial = chronologyCampaignInitialV8(qa, api);
const journey = createRescuePlayerJourneyR1EE(qa, { hullLeft: 12 });
const act = chronologyActV8;
const session = save => chronologyCampaignSessionV8(api, structuredClone(save));
const resume = pilot => chronologyCampaignSessionV8(api, null, { storage: pilot.storage, resume: true });
const hull = save => api.spaceHullForPersonalShipV159(save.spaceRoutesV159, api.spacePersonalShipV159(save));

function reject(pilot, action) {
  const snapshot = pilot.bytes();
  const result = pilot.act(action);
  assert.equal(result.accepted, false, action.kind);
  assert.equal(result.changed, false, action.kind);
  assert.equal(pilot.bytes(), snapshot);
  return result.message;
}

test('SYS02-R1-QA-002 · Le retour à bord ne libère pas les attaches du Clan Ship', () => {
  const pilot = session(initial);
  const scope = pilot.scope;
  scope.setSelectedShipId = id => { scope.selectedShipId = id; };
  const visit = nativeLifeCallbackV5('commitClanShipAction', scope);
  const route = chronologyNextRouteV8(pilot);
  for (const [type, status] of [['approach', 'approach'], ['dock', 'docked'], ['board', 'aboard'],
    ['return-to-personal', 'docked'], ['undock', 'free-flight']]) {
    scope.screen = 'clan-ship';
    assert.equal(visit({ type }), true, pilot.trace.toast);
    assert.equal(pilot.save.clanShipDocking.status, status);
    if (type !== 'undock') {
      assert.match(reject(pilot, route), /amarré/);
      assert.equal(resume(pilot).save.spaceRoutesV159.trip, null);
    }
  }
  const launched = resume(pilot);
  act(launched, route);
  const destination = launched.save.spaceRoutesV159.trip.toSystemId;
  chronologySailV8(launched);
  assert.equal(resume(launched).save.spaceRoutesV159.currentSystemId, destination);
});

test('SYS02-R1-QA-005 · Une monture remise au sas reste au même dépôt pendant la liaison', () => {
  const mounts = system('mobility/mountsV153');
  const riding = system('mobility/mountRidingV156');
  const mountId = 'kha_rha', trialId = 'trial-kha-rha';
  const base = structuredClone(initial);
  Object.assign(base.profile, { rankId: 'blooded', acquiredRankIdV166: 'blooded' }); // Mount trials require Blooded.
  const order = command => {
    const result = mounts.actMountsV153(base, {
      ownerCreatedAt: base.createdAt, expectedRevision: base.mountsV153?.revision ?? 0, ...command,
    });
    assert.ok(result.accepted, result.message);
    base.mountsV153 = result.state;
    base.profile.clanMarks = result.clanMarks;
  };
  order({ type: 'begin-trial', mountId });
  for (const [index, stage] of mounts.KHA_RHA_TRUST_EXERCISES_V153.entries()) {
    order({ type: 'trust-exercise', trialId, exerciseId: stage.id,
      optionId: stage.options.find(option => option.ok).id, eventId: 'space-trial-' + index });
  }
  order({ type: 'recruit', mountId, trialId });
  base.mountsV153.mounts[0].bond = 50; // Fixture for an already trained mount.
  const ride = (save, command) => {
    const result = riding.actMountRideV156(save, { ownerCreatedAt: save.createdAt,
      expectedRevision: save.mountRidesV156?.revision ?? 0, ...command });
    assert.ok(result.accepted, result.message);
    return result;
  };
  const start = ride(base, { type: 'mount', mountId }).rides;
  const pilot = session({ ...base, mountRidesV156: start });
  const route = chronologyNextRouteV8(pilot);
  assert.match(reject(pilot, route), /monture/);
  const parked = ride(pilot.save, { type: 'return', rideId: start.active.id });
  assert.equal(parked.rides.lastReport.result, 'returned');
  assert.equal(pilot.scope.persistSocialProgress({ mountRidesV156: parked.rides,
    mountsV153: parked.mounts ?? pilot.save.mountsV153 }), true);
  const before = structuredClone(pilot.save.mountsV153);
  act(pilot, route);
  assert.equal(pilot.save.mountRidesV156.active, null);
  assert.deepEqual(pilot.save.mountsV153, before);
  chronologySailV8(pilot);
  const restored = resume(pilot).save;
  assert.deepEqual(restored.mountsV153, before);
  assert.deepEqual(restored.mountRidesV156, parked.rides);
  // A parked mount has a depot, not a free-world coordinate in its save.
  // Read its actual spawn at that depot on the next visit.
  const after = ride(restored, { type: 'mount', mountId }).rides.active;
  assert.equal(after.mountId, start.active.mountId);
  assert.equal(after.arena, start.active.arena);
  assert.equal(after.course.x, start.active.course.x);
  assert.equal(after.course.y, start.active.course.y);
});

function startReturn(pilot) {
  act(pilot, chronologyNextRouteV8(pilot));
  act(pilot, { kind: 'advance' });
  if (api.pendingSpaceIncidentV159(pilot.save.spaceRoutesV159)) act(pilot, { kind: 'choose', option: 0 });
  assert.equal(pilot.save.spaceRoutesV159.trip.legsDone, 1);
}

function returnOneLeg(pilot, tooFast = false) {
  act(pilot, { kind: 'return-steer', direction: -1 });
  act(pilot, { kind: 'return-align' });
  act(pilot, { kind: 'return-throttle', direction: 1 });
  if (tooFast) act(pilot, { kind: 'return-throttle', direction: 1 });
  act(pilot, { kind: 'return-burn' });
  if (tooFast) return;
  act(pilot, { kind: 'return-throttle', direction: -1 });
  act(pilot, { kind: 'return-dock' });
}

test('SYS02-R1-QA-022 · Après un recul, le propulseur latéral conserve la correction vers la balise', () => {
  const pilot = session(initial);
  startReturn(pilot);
  act(pilot, { kind: 'begin-return' });
  act(pilot, { kind: 'return-steer', direction: 1 });
  act(pilot, { kind: 'return-steer', direction: -1 });
  returnOneLeg(pilot, true);
  const damaged = resume(pilot);
  const state = damaged.save.spaceRoutesV159;
  assert.equal(state.trip.returnV1.setbacks, 1);
  assert.equal(state.trip.returnV1.legsRecovered, 0);
  assert.match(reject(damaged, { kind: 'return-steer', direction: 1 }), /Propulseur latéral/);
  const panel = qa.render('app/game/SpaceRoutesPanelV159.tsx', {
    ownerCreatedAt: initial.createdAt, ship: api.spacePersonalShipV159(initial), state, onAction: assert.fail,
  });
  assert.match(panel, /Propulseur latéral endommagé/);
  assert.match(panel, /<button[^>]*disabled[^>]*>Corriger à droite/);
  assert.doesNotMatch(panel, /<button[^>]*disabled[^>]*>Corriger à gauche/);
  returnOneLeg(damaged);
  const home = resume(damaged).save.spaceRoutesV159;
  assert.equal(home.trip, null);
  assert.equal(home.retreatLogV1.at(-1).setbacks, 1);
  assert.equal(home.retreatLogV1.at(-1).legsRecovered, 1);
  assert.deepEqual(home.arrivals, []);
});

test('SYS02-R1-QA-025 · Déroutement volontaire vers le relais neutre après un SOS acquitté', () => {
  const rescue = createSpaceRescueCampaignFixtureR1E(qa, { stage: 'reserved', hullLeft: 12 });
  const pilot = session(rescue.campaign);
  const stationId = 'station-pilgrim-relay', aspect = 16 / 9;
  const stations = system('spaceStationOpsV3');
  const { station, systemId } = stations.stationLocationV3(stationId, 0);
  assert.equal(stations.stationProfileV3(stationId).type, 'neutral');
  const flightHull = rescue.ship.shipId;
  const dock = { kind: 'station-dock', stationId, flightHull, position: station.position, aspect };
  const sos = structuredClone(pilot.save.spaceRoutesV159.distressLogR1C);
  assert.equal(sos.at(-1).status, 'relay-acknowledged');
  reject(pilot, dock);
  act(pilot, journey.order('recall'));
  reject(pilot, { kind: 'advance' });
  act(pilot, { kind: 'hull-diagnose' });
  act(pilot, { kind: 'hull-stabilize' });
  chronologySailV8(pilot);
  const target = api.planSpaceRouteV159(pilot.save.spaceRoutesV159.currentSystemId, systemId);
  assert.ok(target.segments.length > 0);
  for (const { route } of target.segments) {
    act(pilot, { kind: 'engage', routeId: route.id });
    chronologySailV8(pilot);
  }
  assert.equal(pilot.save.spaceRoutesV159.currentSystemId, systemId);
  assert.match(reject(pilot, dock), /reconnaissance/);
  for (const { order, position } of stations.stationReconStepsV3(stationId, 0)) {
    act(pilot, { kind: order, stationId, flightHull, position, systemId, aspect });
  }
  assert.match(reject(pilot, { ...dock, position: { x: 0, y: 0 } }), /physiquement/);
  act(pilot, dock);
  const restored = resume(pilot).save;
  const log = restored.spaceRoutesV159;
  assert.equal(log.stationPortV6.active.roomId, 'airlock');
  assert.equal(log.stationPortV6.active.stationId, stationId);
  assert.deepEqual(log.distressLogR1C, sos);
  assert.equal(log.rescueSortieLogR1EB.length, 1);
  assert.equal(log.rescueSortieLogR1EB[0].feeMarks, 180);
  assert.equal(restored.profile.clanMarks, rescue.campaign.profile.clanMarks);
  assert.equal(hull(restored).integrityPercent, 12);
});

test('SYS02-R1-QA-043 · La navigatrice du cotre libère le conseil et reprend son poste après la rotation', () => {
  const count = save => {
    const id = 'star-watch';
    const council = api.clanResidenceCrewPostRooms(save)[id] === 'conseil';
    const deployed = api.activeSpaceRescuePresenceR1EF(save)?.crewIds.filter(item => item === id).length ?? 0;
    assert.equal(Number(council) + deployed, 1);
    assert.equal(api.companionUsesLegacyClanPost(save, id), council);
    assert.equal(api.availableClanResidenceCrew(save).includes(id), council);
    return deployed;
  };
  const pilot = session(journey.acknowledged);
  assert.equal(count(pilot.save), 0);
  act(pilot, journey.order('reserve'));
  assert.equal(count(pilot.save), 1);
  act(pilot, journey.order('configure-pilot'));
  act(pilot, journey.order('launch'));
  assert.equal(count(resume(pilot).save), 1);
  assert.equal(api.spaceRescueCrewProofR1E(pilot.save), null);
  const passage = session(journey.inbound);
  assert.equal(count(passage.save), 1);
  const received = session(journey.reception1);
  assert.equal(count(received.save), 1);
  act(received, journey.order('player-reception-step', { observation: journey.observe('reception', 2) }));
  assert.equal(count(resume(received).save), 0);
});

test('SYS02-R1-QA-063 · La réservation échoue sans débit, puis passe une seule fois après reprise', () => {
  const pilot = session(journey.acknowledged);
  const order = journey.order('reserve');
  const original = pilot.bytes();
  const wallet = pilot.save.profile.clanMarks;
  pilot.storage.faults.quota = true;
  assert.match(reject(pilot, order), /sauvegarde/);
  assert.equal(pilot.trace.failure, 'write-failed');
  assert.equal(pilot.bytes(), original);
  assert.equal(pilot.save.profile.clanMarks, wallet);
  assert.equal(pilot.trace.rendered.profile.clanMarks, wallet);
  assert.equal(api.currentSpaceRescueMissionR1EF(pilot.save), null);
  pilot.storage.faults.quota = false;
  const recovered = resume(pilot);
  assert.equal(api.currentSpaceRescueMissionR1EF(recovered.save), null);
  act(recovered, order);
  reject(recovered, order);
  const paid = resume(recovered).save;
  assert.equal(paid.profile.clanMarks, wallet - 180);
  assert.equal(paid.spaceRoutesV159.rescueSortieLogR1EB.length, 1);
  assert.equal(api.currentSpaceRescueMissionR1EF(paid).readout.phase, 'prepared');
});

test('SYS02-R1-QA-064 · Un changement de rang ou un saut d’époque ne peut pas écraser la sortie', () => {
  const continuity = system('spaceRescueTransportContinuityR1EG');
  const future = session(initial);
  for (let i = 0; i < 4; i++) {
    const route = chronologyNextRouteV8(future);
    if (i === 3) {
      reject(future, route);
      future.scope.confirmTemporalDepartureV1();
    } else act(future, route);
    chronologySailV8(future);
  }
  // Project only the calendar delta. No authored rank rite changes the year.
  for (const save of [journey.prepared, journey.open, journey.inbound]) {
    const pilot = session(save);
    const before = pilot.bytes();
    // An unearned rank is dropped on write; only an acquired one exercises the guard.
    const profile = { ...pilot.save.profile, rankId: 'elder', acquiredRankIdV166: 'elder' };
    const next = { ...pilot.save, profile };
    assert.equal(continuity.spaceRescueTransportSuccessorR1EG(pilot.save, next), false);
    assert.equal(api.writeSaveWithStatus(next, pilot.storage, pilot.key).persisted, false);
    assert.equal(pilot.scope.persistSocialProgress({ profile }), false);
    assert.match(pilot.trace.toast, /sortie de secours/);
    const projected = { ...pilot.save.spaceRoutesV159, arrivalClockV8: future.save.spaceRoutesV159.arrivalClockV8 };
    assert.equal(pilot.scope.persistSocialProgress({ profile, spaceRoutesV159: projected }), false);
    assert.equal(pilot.bytes(), before);
    assert.deepEqual(resume(pilot).save.spaceRoutesV159, pilot.save.spaceRoutesV159);
  }
  assert.equal(api.rescueRankChangeRefusalR1EF(journey.received, 'blooded', 'elder'), null);
});

test('SYS02-R1-QA-094 · Les gestes sur la coque attendent le retrait du soigneur', () => {
  const pilot = session(journey.open);
  const route = structuredClone(pilot.save.spaceRoutesV159.trip);
  act(pilot, journey.order('intervention-start'));
  const current = resume(pilot);
  assert.equal(api.activeSpaceRescuePresenceR1EF(current.save).interventionActive, true);
  for (const kind of ['advance', 'hull-diagnose', 'begin-return', 'cancel-before-movement']) {
    assert.match(reject(current, { kind }), /intervention intérieure/);
  }
  reject(current, journey.order('dock-close'));
  for (let count = 0; api.activeSpaceRescuePresenceR1EF(current.save); count++) {
    assert.ok(count < 40, 'retour au hangar');
    act(current, journey.order('safe-return-step'));
    assert.deepEqual(current.save.spaceRoutesV159.trip, route);
  }
  assert.equal(journey.read(current.save).phase, 'closed-no-extraction');
  act(current, { kind: 'hull-diagnose' });
  assert.equal(hull(current.save).diagnosed, true);
  assert.deepEqual(resume(current).save.spaceRoutesV159.trip, route);
});

test('SYS02-R1-QA-108 · Les deux accès directs restent bloqués pendant le passage et après l’accueil', () => {
  const transport = createSpaceRescueTransportFixtureR1EG(qa);
  transport.actSortie('transport-confirm');
  assert.equal(transport.readout.transport.phase, 'to-clan');
  assert.equal(api.mainMenuModeAccessV81(journey.base)['the-pit'], true);
  for (const save of [transport.campaign, journey.transfer[4], journey.inbound, journey.received]) {
    const pilot = session(save);
    const { scope } = pilot;
    scope.rescuePhysicalActivityRefusalR1EE = nativeLifeCallbackV5('rescuePhysicalActivityRefusalR1EE', scope);
    assert.deepEqual(api.mainMenuModeAccessV81(pilot.save), { 'the-pit': false, 'game-reserve': false });
    const before = pilot.bytes();
    nativeLifeCallbackV5('openPit', scope)();
    assert.match(pilot.trace.toast, /secours|cotre/);
    pilot.trace.toast = '';
    assert.equal(nativeLifeCallbackV5('openGameReserveV66', scope)(), false);
    assert.match(pilot.trace.toast, /secours|cotre/);
    assert.equal(scope.screen, 'map');
    assert.equal(pilot.bytes(), before);
  }
});

const orbitalOnly = 'avp-predator-mothership';
const masked = { version: 1, method: 'ship', team: 'solo', shipCloak: true };

function briefing(selected) {
  const pilot = session(initial);
  const scope = Object.assign(pilot.scope,
    ...['blackGodV162', 'planetArrival', 'planetArrivalRun', 'clanShipOperations',
      'huntAccessibilityV112', 'hunterCustomizationV146', 'hunterAppearanceIdentityV3', 'huntGauntletIdentityV142',
      'apprenticeTrialV5', 'tribunalReparationSaveV147', 'shipInsertionEnergy'].map(system),
    ...['biomaskCampaignBridgeV2', 'fieldSupplyCampaignV3', 'huntSupportCampaignV2']
      .map(name => qa.load('app/game/' + name + '.ts')), {
      selectedMission: qa.load('app/game/data.ts').MISSION_BY_ID['jungle-vey'],
      screen: 'briefing', save: pilot.save, insertionPlan: masked, hunterGauntlet: {},
      arrivalStartupRef: {}, missionSettlementRef: {}, activeHuntWriteFailureRef: {},
      clearActiveHuntSave: () => ({ cleared: true, failure: null }),
      loadActiveHuntSave: () => ({ save: null, failure: null }),
      setPendingHuntResult() {}, setSelectedShipId() {}, setLastResult() {}, setLastRewardSummary() {},
      setResumableHunt() {}, setHuntResumePayload() {}, setHuntRuntimeSave() {}, playSound() {},
    });
  if (selected) scope.loadShipProgression = () => ({ selectedShipId: selected });
  for (const name of ['campaignAppearanceV146', 'createHuntRunId', 'huntConfiguration',
    'rescuePhysicalActivityRefusalR1EE', 'launchMission', 'finishPlanetArrival']) {
    scope[name] = nativeLifeCallbackV5(name, scope);
  }
  return pilot;
}

test('SYS02-R1-QA-014 · Un transport limité à l’orbite ne peut pas commencer ou reprendre la descente', () => {
  const pilot = briefing(orbitalOnly);
  const before = pilot.bytes();
  pilot.scope.launchMission();
  assert.match(pilot.trace.toast, /reste en orbite/);
  assert.equal(pilot.scope.screen, 'briefing');
  assert.equal(pilot.bytes(), before);
  const options = { ownerCreatedAt: initial.createdAt, runId: 'entry-orbit-only', missionId: 'jungle-vey',
    encounterRun: initial.missionProgress['jungle-vey'].attempts,
    hunterPresetId: initial.appearance.presetId, personalShipId: orbitalOnly, insertion: masked };
  const arrival = system('planetArrival');
  assert.throws(() => arrival.createPlanetArrival(options), TypeError);
  const prepared = arrival.createPlanetArrival({ ...options, personalShipId: 'classic-predator-spaceship' });
  let active = arrival.startPlanetArrival(prepared);
  for (let frame = 0; frame < 420; frame++) active = arrival.advancePlanetArrival(active, 100);
  assert.equal(arrival.planetArrivalShotAt(active.elapsedMs).id, 'atmosphere');
  assert.equal(arrival.inspectPlanetArrival(active).status, 'valid');
  assert.equal(arrival.inspectPlanetArrival({ ...active, personalShipId: orbitalOnly }).status, 'invalid-save');
});

test('SYS02-R1-QA-021 · Une insertion camouflée sans témoin ne crée aucun mandat à la reprise', () => {
  const pilot = briefing();
  const { scope } = pilot;
  const before = structuredClone(pilot.save.justice);
  const handed = [];
  scope.mountArrivalHunt = (arrival, run) => { handed.push({ arrival, run }); return true; };
  scope.launchMission();
  assert.equal(scope.screen, 'planet-arrival', pilot.trace.toast);
  const state = pilot.save.planetArrival;
  assert.equal(state.insertion.shipCloak, true);
  assert.equal(scope.shipInsertionCharge(pilot.save.shipInsertionEnergy, initial.createdAt, state.personalShipId), 70);
  assert.equal(scope.finishPlanetArrival(scope.requestPlanetArrivalHandoff(state)), true);
  assert.equal(handed.length, 1);
  assert.equal(handed[0].run.configuration.insertionEnergyRunId, state.runId);
  const restored = resume(pilot).save;
  const plan = restored.planetArrival.insertion;
  assert.ok(api.planetInsertionPressure(plan).initialSuspicion <
    api.planetInsertionPressure({ ...plan, shipCloak: false }).initialSuspicion);
  assert.deepEqual(restored.justice, before);
  const destination = api.enforcerSpaceDepartureV5(restored, 'route-oseris-nivalis');
  assert.ok(destination);
  assert.equal(api.enforcerPursuitGateV5(restored, destination).kind, 'clear');
  assert.equal(restored.enforcerPursuitV5?.active ?? null, null);
});
