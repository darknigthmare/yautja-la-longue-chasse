import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const systems = qa.load('app/game/galaxyRegistry.ts').GALAXY_SYSTEM_REGISTRY;
const orbit = qa.load('app/game/systems/planetaryOrbitV1.ts');
const navigation = qa.load('app/game/galaxyNavigation.ts');
const radar = qa.load('app/game/systems/galaxyOperationalRadarV4.ts');
const survey = qa.load('app/game/systems/galaxySurveyV1.ts');
const recon = qa.load('app/game/systems/spaceStationOpsV3.ts');
const ports = qa.load('app/game/systems/spaceStationPortV6.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const hunts = qa.load('app/game/systems/spaceHuntSitesV4.ts');
const OWNER = '2026-12-10T12:00:00.000Z';
const HOUR = 3_600_000;
const owned = playShipAcquisitionV161(qa, { createdAt: OWNER, profile: { honor: 250, rankId: 'blooded' } });
const ship = routes.spacePersonalShipV159(owned);
const context = elapsedGameMs => ({ ownerCreatedAt: OWNER, ship, confirmedYear: 2204, elapsedGameMs });
const local = systemId => ({ ...routes.createSpaceRoutesV159(OWNER), currentSystemId: systemId,
  location: { kind: 'system', systemId } });
const accepted = (state, action, time) => {
  const result = routes.actSpaceRoutesV159(state, action, context(time));
  assert.equal(result.accepted, true, result.message);
  const reload = routes.inspectSpaceRoutesV159(JSON.parse(JSON.stringify(result.state)), OWNER);
  assert.equal(reload.status, 'valid', 'every live interaction preserves a reloadable native route journal');
  assert.deepEqual(reload.state, result.state);
  return reload.state;
};

test('all body markers, orbital rings and radar anchors agree on one active-time projection', () => {
  const original = JSON.stringify(navigation.GALAXY_NAVIGATION);
  assert.equal(systems.length, 18);
  for (const time of [0, 6 * HOUR, 168 * HOUR]) {
    const tree = navigation.projectGalaxyNavigationV1(navigation.GALAXY_NAVIGATION, time);
    assert.equal(tree.bodyCount, 92);
    assert.equal(tree.missionCount, 8);
    for (const system of systems) {
      const expected = orbit.projectPlanetarySystemV1(system.bodies, time);
      const displayed = tree.systems.find(item => item.id === system.id);
      for (const body of expected) {
        const node = displayed.bodies.find(item => item.id === body.id);
        assert.deepEqual(node.position, body.position, body.id);
        assert.deepEqual(node.orbitCenter, body.orbitCenter, body.id);
        assert.deepEqual(node.orbit, body.orbit, body.id);
        assert.deepEqual(orbit.planetaryPositionForBodyV1(system.bodies, body.id, time), node.position);
        assert.ok(node.position.x >= 0 && node.position.x <= 100, body.id);
        assert.ok(node.position.y >= 0 && node.position.y <= 100, body.id);
      }
      const live = radar.galaxyOperationalContactsV4({ systemId: system.id, confirmedYear: 2204, elapsedGameMs: time });
      const old = radar.galaxyOperationalContactsV4({ systemId: system.id, confirmedYear: 2204 });
      for (const contact of live) {
        assert.deepEqual(contact.position, contact.bodyId
          ? expected.find(body => body.id === contact.bodyId).position
          : old.find(item => item.id === contact.id).position, contact.id);
      }
      assert.deepEqual(displayed.planets.map(body => body.id), system.bodies.filter(body => body.type === 'planet').map(body => body.id));
    }
    assert.deepEqual(navigation.projectGalaxyNavigationV1(tree, time), tree, 'projecting a rendered tree does not accumulate movement');
  }
  assert.equal(JSON.stringify(navigation.GALAXY_NAVIGATION), original);
});

test('a survey pulse measures the current body position instead of its old chart coordinate', () => {
  const candidate = systems.flatMap(system => system.bodies.filter(body => body.type === 'planet').map(body => {
    const time = body.orbitalMotion.periodGameMs / 2;
    const position = orbit.planetaryPositionForBodyV1(system.bodies, body.id, time);
    return { system, body, time, position, distance: Math.hypot(position.x - body.position.x, position.y - body.position.y) };
  })).find(item => item.distance > survey.GALAXY_SURVEY_RADIUS_V1 + 1);
  assert.ok(candidate, 'the real catalogue contains a world that has moved outside scan range');
  const { system, body, time, position } = candidate;
  const pulse = at => ({ systemId: system.id, position: at, aspect: 1 });
  assert.ok(survey.scanGalaxySurveyV1([], pulse(position), 16, time).newBodyIds.includes(body.id));
  assert.ok(!survey.scanGalaxySurveyV1([], pulse(body.position), 16, time).newBodyIds.includes(body.id));
  assert.ok(survey.scanGalaxySurveyV1([], pulse(body.position), 16).newBodyIds.includes(body.id), 'the optional time preserves the old API');
  const state = accepted(local(system.id), { kind: 'survey-pulse', ...pulse(position), flightHull: ship.shipId }, time);
  assert.ok(state.galaxySurveys[0].bodyIds.includes(body.id), 'the V159 owner forwards its clock sample');
  assert.equal(survey.scanGalaxySurveyV1([], pulse(position), 16, NaN).accepted, false);
});

test('station observations retain their own orbital times through reload and lead to physical live docking', () => {
  const stationId = 'station-pilgrim-relay';
  const original = recon.stationLocationV3(stationId);
  const startTime = original.station.orbitalMotion.periodGameMs / 2;
  let state = local(original.systemId);
  for (let index = 0; index < 3; index += 1) {
    const time = startTime + index * 600_000;
    const step = recon.stationReconStepsV3(stationId, time)[index];
    state = accepted(state, { kind: step.order, systemId: original.systemId, stationId,
      flightHull: ship.shipId, position: step.position, aspect: 1 }, time);
    assert.equal(state.stationReconV3[0].observations[index].elapsedGameMs, time);
  }
  const lastTime = startTime + 1_200_000;
  const stripped = structuredClone(state.stationReconV3);
  for (const observation of stripped[0].observations) delete observation.elapsedGameMs;
  assert.equal(recon.readStationReconV3(stripped), null, 'moving observations must not be reinterpreted at the old chart origin');
  const badTime = structuredClone(state.stationReconV3);
  badTime[0].observations[0].elapsedGameMs = -1;
  assert.equal(recon.readStationReconV3(badTime), null);
  const dock = position => ({ kind: 'station-dock', stationId, flightHull: ship.shipId, position, aspect: 1 });
  assert.equal(routes.actSpaceRoutesV159(state, dock(original.station.position), context(lastTime)).accepted, false);
  const current = recon.stationLocationV3(stationId, lastTime).station.position;
  const docked = accepted(state, dock(current), lastTime);
  assert.equal(docked.stationPortV6.active.stationId, stationId);
  const left = accepted(docked, { kind: 'station-undock', flightHull: ship.shipId }, lastTime);
  assert.equal(left.stationPortV6.active, null);
  assert.equal(left.stationReconV3[0].stage, 3);
});

test('untimed historical station proofs still reload and cannot authorize one of the seven chart-only stations', () => {
  const operational = systems.flatMap(system => system.bodies).filter(body => body.type === 'station' && recon.stationProfileV3(body.id));
  const chartedOnly = systems.flatMap(system => system.bodies).filter(body => body.type === 'station' && !recon.stationProfileV3(body.id));
  assert.equal(operational.length, 6);
  assert.equal(chartedOnly.length, 7);
  assert.equal(ports.SPACE_STATION_PORTS_V6.length, 6);
  for (const station of operational) {
    const location = recon.stationLocationV3(station.id);
    let journal = [], partialLegacy;
    for (const step of recon.stationReconStepsV3(station.id)) {
      const result = recon.performStationReconV3(journal, { kind: step.order, stationId: station.id,
        systemId: location.systemId, flightHull: ship.shipId, position: step.position, aspect: 1 }, 2204);
      assert.equal(result.accepted, true, result.message);
      journal = result.journal;
      if (journal[0].stage === 1) partialLegacy = JSON.parse(JSON.stringify(journal));
    }
    assert.deepEqual(recon.readStationReconV3(JSON.parse(JSON.stringify(journal))), journal);
    assert.ok(journal[0].observations.every(observation => !Object.hasOwn(observation, 'elapsedGameMs')));
    let resumed = partialLegacy;
    for (let index = 1; index < 3; index += 1) {
      const time = location.station.orbitalMotion.periodGameMs / 2 + index * 600_000;
      const step = recon.stationReconStepsV3(station.id, time)[index];
      const result = recon.performStationReconV3(resumed, { kind: step.order, stationId: station.id,
        systemId: location.systemId, flightHull: ship.shipId, position: step.position, aspect: 1 }, 2204, time);
      assert.equal(result.accepted, true, result.message);
      resumed = result.journal;
      assert.deepEqual(recon.readStationReconV3(JSON.parse(JSON.stringify(resumed))), resumed,
        'an unfinished historical dossier accepts new timed observations without rewriting its old proof');
    }
    assert.ok(!Object.hasOwn(resumed[0].observations[0], 'elapsedGameMs'));
    assert.ok(resumed[0].observations.slice(1).every(observation => Object.hasOwn(observation, 'elapsedGameMs')));
  }
  for (const station of chartedOnly) {
    assert.equal(ports.stationPortSpecV6(station.id), null);
    assert.deepEqual(recon.stationReconStepsV3(station.id, HOUR), []);
    const location = recon.stationLocationV3(station.id, HOUR);
    assert.ok(location, 'the charted station has a real moving position');
    const result = routes.actSpaceRoutesV159(local(location.systemId), { kind: 'station-dock',
      stationId: station.id, flightHull: ship.shipId, position: location.station.position, aspect: 1 }, context(HOUR));
    assert.equal(result.accepted, false, station.id + ' has no authored accessible port');
  }
});

test('native space hunt departures require the live anchor after a real survey pulse', () => {
  const site = hunts.SPACE_HUNT_SITES_V4.find(item => item.kind === 'planet' && !item.requiredEra);
  assert.ok(site);
  const system = systems.find(item => item.id === site.systemId);
  const anchor = system.bodies.find(body => body.id === site.anchorBodyId);
  const time = anchor.orbitalMotion.periodGameMs / 2;
  const current = orbit.planetaryPositionForBodyV1(system.bodies, anchor.id, time);
  const state = accepted(local(system.id), { kind: 'survey-pulse', systemId: system.id,
    flightHull: ship.shipId, position: current, aspect: 1 }, time);
  const launch = position => ({ kind: 'space-hunt-start', siteId: site.id, flightHull: ship.shipId, position, aspect: 1 });
  assert.equal(routes.actSpaceRoutesV159(state, launch(anchor.position), context(time)).accepted, false);
  const started = accepted(state, launch(current), time);
  assert.equal(started.spaceHuntsV4.active.siteId, site.id);
});
