import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const campaign = qa.load('app/game/systems/planetaryCampaignV1.ts');
const expeditions = qa.load('app/game/systems/planetaryExpeditionV1.ts');
const orbit = qa.load('app/game/systems/planetaryOrbitV1.ts');
const recon = qa.load('app/game/systems/spaceStationOpsV3.ts');
const catalogue = qa.load('app/game/shipCatalogue.ts');
const systems = qa.load('app/game/galaxyRegistry.ts').GALAXY_SYSTEM_REGISTRY;
const OWNER = '2026-12-10T12:00:00.000Z';
const BODY = 'planet-serekh-prime';
const SYSTEM = 'system-serekh';
// This is the real acquisition routine's minimal campaign host. Ownership is
// earned by walking, inspecting, repairing, receiving rights and entering.
const before = { createdAt: OWNER, profile: { honor: 250, rankId: 'blooded' } };
const owned = playShipAcquisitionV161(qa, before);
const ship = routes.spacePersonalShipV159(owned);
const system = systems.find(item => item.id === SYSTEM);
const body = system.bodies.find(item => item.id === BODY);
const TIME = body.orbitalMotion.periodGameMs / 2;
const position = orbit.planetaryPositionForBodyV1(system.bodies, BODY, TIME);
const approach = { position, aspect: 1, selectedShipId: ship.shipId, displayedSystemId: SYSTEM };
const context = { ownerCreatedAt: OWNER, ship, confirmedYear: 2204, elapsedGameMs: TIME };
function act(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, context);
  assert.equal(result.accepted, true, result.message);
  const reload = routes.inspectSpaceRoutesV159(JSON.parse(JSON.stringify(result.state)), OWNER);
  assert.equal(reload.status, 'valid');
  assert.deepEqual(reload.state, result.state);
  return reload.state;
}
function arrive() {
  let state = null;
  const itinerary = routes.planSpaceRouteV159('system-oseris', SYSTEM);
  assert.ok(itinerary.segments.length > 0);
  for (const segment of itinerary.segments) {
    state = act(state, { kind: 'engage', routeId: segment.route.id });
    let turns = 0;
    while (state.trip) {
      assert.ok(++turns < 12);
      state = act(state, routes.pendingSpaceIncidentV159(state) ? { kind: 'choose', option: 0 } : { kind: 'advance' });
    }
  }
  assert.equal(state.currentSystemId, SYSTEM);
  return state;
}
const arrived = arrive();
const scan = (state, id) => act(state, { kind: 'survey-pulse', systemId: SYSTEM,
  flightHull: ship.shipId, aspect: 1, position: orbit.planetaryPositionForBodyV1(system.bodies, id, TIME) });
const ready = { ...owned, spaceRoutesV159: scan(arrived, BODY) };
const access = (save = ready, at = approach, time = TIME, bodyId = BODY) =>
  campaign.planetaryExpeditionAccessV1(save, bodyId, at, time);

test('real acquisition, travelled arrival, scanner receipt and current approach authorize reconnaissance together', () => {
  assert.equal(ship.owned, true);
  assert.ok(arrived.arrivals.length >= 1, 'arrival receipts were produced by real V159 journeys');
  assert.ok(ready.spaceRoutesV159.galaxySurveys.find(item => item.systemId === SYSTEM).bodyIds.includes(BODY));
  assert.equal(access().allowed, true);
  assert.equal(access(JSON.parse(JSON.stringify(ready))).allowed, true, 'the same rights survive a serialized reload');
  assert.equal(access({ ...owned, spaceRoutesV159: arrived }).allowed, false, 'arrival alone cannot substitute for a scan');
});

test('a merely unlocked or selected hull, incomplete acquisition or foreign receipt cannot authorize landing', () => {
  const selectedButUnowned = { ...before, spaceRoutesV159: ready.spaceRoutesV159,
    missionProgress: {}, trophies: [] };
  assert.equal(catalogue.getShipAvailability(ship.shipId, selectedButUnowned, [ship.shipId]).available, true,
    'the actual fleet catalogue marks this hull as unlocked and selectable');
  assert.equal(access(selectedButUnowned).allowed, false);
  for (const stop of ['report', 'rights']) {
    const incomplete = playShipAcquisitionV161(qa, before, stop);
    assert.equal(access({ ...incomplete, spaceRoutesV159: ready.spaceRoutesV159 }).allowed, false, stop);
  }
  assert.equal(access({ ...ready, createdAt: '2026-12-10T12:01:00.000Z' }).allowed, false);
  assert.equal(access({ ...ready, clanShipDocking: { status: 'aboard' } }).allowed, false);
  assert.equal(access(ready, { ...approach, selectedShipId: 'invented-hull' }).allowed, false);
});

test('displaying a distant system and targeting an old orbital point cannot replace physical arrival and approach', () => {
  assert.equal(access({ ...owned, spaceRoutesV159: routes.createSpaceRoutesV159(OWNER) }).allowed, false);
  assert.equal(access(ready, { ...approach, displayedSystemId: 'system-oseris' }).allowed, false);
  assert.equal(access(ready, { ...approach, position: body.position }).allowed, false);
  assert.equal(access(ready, { ...approach, position }).allowed, true);
});

test('a real pending journey and a real station docking block reconnaissance until their own return', () => {
  const departure = act(ready.spaceRoutesV159, { kind: 'engage', routeId: routes.spaceRoutesFromV159(SYSTEM)[0].id });
  assert.ok(departure.trip);
  assert.equal(access({ ...ready, spaceRoutesV159: departure }).allowed, false);
  const stationId = 'station-pilgrim-relay';
  let state = ready.spaceRoutesV159;
  for (const step of recon.stationReconStepsV3(stationId, TIME)) {
    state = act(state, { kind: step.order, stationId, systemId: SYSTEM,
      flightHull: ship.shipId, position: step.position, aspect: 1 });
  }
  state = act(state, { kind: 'station-dock', stationId, flightHull: ship.shipId,
    position: recon.stationLocationV3(stationId, TIME).station.position, aspect: 1 });
  assert.equal(access({ ...ready, spaceRoutesV159: state }).allowed, false);
  state = act(state, { kind: 'station-undock', flightHull: ship.shipId });
  assert.equal(access({ ...ready, spaceRoutesV159: state }).allowed, true);
});

test('native space hunts and active planetary expeditions preserve their exclusive departure ownership', () => {
  let state = scan(ready.spaceRoutesV159, 'planet-serekh-9');
  state = act(state, { kind: 'space-hunt-start', siteId: 'sh-serekh-sand', flightHull: ship.shipId,
    position: orbit.planetaryPositionForBodyV1(system.bodies, 'planet-serekh-9', TIME), aspect: 1 });
  assert.ok(state.spaceHuntsV4.active);
  assert.equal(access({ ...ready, spaceRoutesV159: state }).allowed, false);
  const begun = expeditions.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low', undefined,
    { elapsedGameMsAtDeparture: TIME, surfaceConditionsAtDeparture: campaign.planetaryDepartureConditionsV1(BODY, TIME) });
  assert.equal(begun.accepted, true);
  assert.equal(access({ ...ready, planetaryExpeditionsV1: begun.state }).allowed, false);
  assert.equal(access({ ...ready, planetaryExpeditionsV1: { ...begun.state, ownerCreatedAt: 'foreign' } }).allowed, false);
});

test('invalid clocks, projected coordinates and non-reconnaissance bodies fail closed without throwing', () => {
  for (const time of [-1, NaN, Infinity, 1e20]) assert.equal(access(ready, approach, time).allowed, false);
  for (const aspect of [0, .1, -1, NaN, 11]) assert.equal(access(ready, { ...approach, aspect }).allowed, false);
  for (const invalid of [{ x: NaN, y: 50 }, { x: 101, y: 50 }, { x: 50, y: -1 }])
    assert.equal(access(ready, { ...approach, position: invalid }).allowed, false);
  for (const invalid of [null, {}, { ...approach, position: null }])
    assert.equal(access(ready, invalid).allowed, false);
  for (const id of ['planet-serekh-9', 'station-pilgrim-relay', 'unknown-body'])
    assert.equal(access(ready, approach, TIME, id).allowed, false);
  const corrupted = { ...ready.spaceRoutesV159, currentSystemId: 'invented-system' };
  assert.equal(access({ ...ready, spaceRoutesV159: corrupted }).allowed, false);
});

test('Le dossier du monde ne livre ni les lieux fermés ni une extraction après un repli', () => {
  const { PlanetaryDestinationDossierV1 } = qa.load('app/game/PlanetaryExpeditionV1.tsx');
  const { planetaryRegionsV2 } = qa.load('app/game/systems/planetaryRegionsV2.ts');
  const api = qa.load('app/game/systems/planetaryExpeditionV2.ts');
  const regions = planetaryRegionsV2(BODY);
  const escaped = value => renderToStaticMarkup(createElement('i', null, value)).slice(3, -4);
  function render(journal) {
    const save = { ...ready, inventory: { unlockedGearIds: [] }, planetaryExpeditionsV1: journal && JSON.parse(JSON.stringify(journal)) };
    const before = JSON.stringify(save);
    const html = renderToStaticMarkup(createElement(PlanetaryDestinationDossierV1,
      { body, save, approach, elapsedGameMs: TIME, suspended: false, onBegin: () => assert.fail('Unexpected departure') }));
    assert.equal(JSON.stringify(save), before);
    return html;
  }
  function visit(previous, index, routeId, outcome) {
    const departure = api.beginPlanetaryExpeditionV2(previous, OWNER, { bodyId: BODY, regionId: regions[index].id, routeId });
    assert.ok(departure.accepted, departure.message);
    const active = departure.state.active, level = api.buildPlanetaryExpeditionLevelV2(active);
    const scene = level.authoredScene;
    const change = api.settlePlanetaryExpeditionV2(departure.state, OWNER, active.runId, {
      missionId: level.world.missionId, outcome, elapsedSeconds: 120,
      completedObjectiveIds: [...scene.objectives.map(o => o.id), ...(outcome === 'success' ? [scene.extractionObjectiveId] : [])],
    });
    assert.ok(change.accepted, change.message);
    return change.state;
  }
  const initial = render();
  assert.match(initial, /Voies reconnues sur ce monde · 0 \/ 6/);
  assert.equal((initial.match(/Région non révélée/g) ?? []).length, 2);
  assert.ok(!initial.includes(escaped(regions[0].ecology)));
  for (const region of regions.slice(1)) assert.ok(!initial.includes(escaped(region.name)));
  const retreat = visit(undefined, 0, 'low', 'abandoned');
  const partial = render(retreat);
  assert.match(partial, /repli sans extraction/);
  assert.match(partial, /Voie déjà reconnue/);
  assert.doesNotMatch(partial, /Relevé rapporté/);
  assert.match(partial, /Régions avec retour par navette · 0 \/ 3/);
  assert.ok(partial.includes(escaped(regions[0].ecology)));
  const first = visit(retreat, 0, 'low', 'success');
  const next = render(first);
  assert.match(next, /Voies reconnues sur ce monde · 1 \/ 6/);
  assert.ok(next.includes(escaped(regions[1].name)));
  assert.ok(!next.includes(escaped(regions[2].name)));
  assert.ok(next.includes('data-planetary-resume-region-v2="' + regions[1].id + '"'));
  const all = visit(visit(first, 1, 'high', 'success'), 2, 'low', 'success');
  const complete = render(all);
  assert.match(complete, /Régions avec retour par navette · 3 \/ 3/);
  assert.match(complete, /Voies reconnues sur ce monde · 3 \/ 6/);
  assert.doesNotMatch(complete, /Région non révélée/);
  assert.match(render({ ...all, ownerCreatedAt: '2026-01-01T10:00:00.000Z' }), /Voies reconnues sur ce monde · 0 \/ 6/);
});
