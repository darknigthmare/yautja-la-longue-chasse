import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const registry = qa.load('app/game/galaxyRegistry.ts').GALAXY_SYSTEM_REGISTRY;
const owner = '2026-12-10T12:00:00.000Z';
const historic = [
  ['oseris', 'nivalis', 'clan'], ['nivalis', 'cinder', 'clan'], ['oseris', 'cinder', 'humaine'],
  ['oseris', 'kaail', 'clan'], ['kaail', 'acheron', 'humaine'], ['kaail', 'vardos', 'humaine'],
  ['acheron', 'vardos', 'humaine'], ['naraka', 'serekh', 'clan'], ['nivalis', 'naraka', 'sauvage'],
  ['cinder', 'pelagos', 'sauvage'], ['pelagos', 'mycora', 'sauvage'], ['mycora', 'naraka', 'sauvage'],
  ['vardos', 'umbra', 'interdite'], ['umbra', 'tempest', 'interdite'], ['pelagos', 'tempest', 'interdite'],
];
const frontierIds = ['eryndor', 'sequoia', 'khar-sul', 'aruun', 'velsith', 'thren'].map(id => 'system-' + id);
const ids = registry.map(system => system.id);

function shipFixture() {
  // The actual ship-acquisition API takes only this campaign host contract.
  // Blooded is the declared initial fixture; all ownership evidence is then
  // earned through the unchanged V89/V161 inspection, repair and entry actions.
  const before = { createdAt: owner, profile: { honor: 250, rankId: 'blooded' } };
  const owned = playShipAcquisitionV161(qa, before);
  return { before, owned, context: { ownerCreatedAt: owner, ship: routes.spacePersonalShipV159(owned) } };
}

test('all eighteen systems are connected through twenty-four distinct real links and return paths', () => {
  assert.equal(ids.length, 18);
  assert.equal(routes.SPACE_ROUTES_V159.length, 24);
  assert.equal(new Set(routes.SPACE_ROUTES_V159.map(route => route.id)).size, 24);
  assert.deepEqual(new Set(routes.SPACE_ROUTE_DESTINATIONS_V159), new Set(ids));
  for (const route of routes.SPACE_ROUTES_V159) {
    assert.ok(route.systems.every(id => ids.includes(id)), route.id);
    assert.notEqual(route.systems[0], route.systems[1]);
  }
  for (const to of ids) {
    for (const [from, destination] of [['system-oseris', to], [to, 'system-oseris']]) {
      const path = routes.planSpaceRouteV159(from, destination);
      assert.ok(path, `${from} -> ${destination}`);
      let cursor = from;
      for (const segment of path.segments) {
        assert.equal(segment.fromSystemId, cursor);
        assert.ok(routes.spaceRouteV159(segment.route.id));
        cursor = segment.toSystemId;
      }
      assert.equal(cursor, destination);
    }
  }
  for (const id of frontierIds) assert.ok(routes.spaceRoutesFromV159(id).length >= 2, id + ' has a frontier return alternative');
});

test('historical route identities, costs and shortest travel distances are unchanged', () => {
  const expected = historic.map(([a, b, type]) => ({ id: `route-${a}-${b}`, type,
    systems: ['system-' + a, 'system-' + b], legs: { clan: 2, humaine: 3, sauvage: 3, interdite: 4 }[type] }));
  assert.deepEqual(routes.SPACE_ROUTES_V159.slice(0, 15), expected);
  assert.deepEqual(routes.drawSpaceIncidentV159('voyage-v159-1', 'route-oseris-nivalis'), { incidentId: 'SPACE-E33', atLeg: 2 });
  // Independent all-pairs distances from the frozen historical graph.
  const historicalIds = [...new Set(expected.flatMap(route => route.systems))];
  const distance = Object.fromEntries(historicalIds.map(a => [a,
    Object.fromEntries(historicalIds.map(b => [b, a === b ? 0 : Infinity]))]));
  for (const route of expected) distance[route.systems[0]][route.systems[1]] = distance[route.systems[1]][route.systems[0]] = route.legs;
  for (const via of historicalIds) for (const from of historicalIds) for (const to of historicalIds)
    distance[from][to] = Math.min(distance[from][to], distance[from][via] + distance[via][to]);
  for (const from of historicalIds) for (const to of historicalIds)
    assert.equal(routes.planSpaceRouteV159(from, to).legs, distance[from][to], `${from} -> ${to}`);
});

test('native journeys reach every system and return to Oseris with reloaded manifests at every step', () => {
  const { owned, context } = shipFixture();
  const originalOwner = JSON.stringify(owned);
  for (const destination of ids.filter(id => id !== 'system-oseris')) {
    let state = null;
    const act = action => {
      const result = routes.actSpaceRoutesV159(state, action, context);
      assert.equal(result.accepted, true, `${destination}: ${result.message}`);
      const inspected = routes.inspectSpaceRoutesV159(JSON.parse(JSON.stringify(result.state)), owner);
      assert.equal(inspected.status, 'valid', destination + ': journal survives a serialized reload');
      assert.deepEqual(inspected.state, result.state);
      state = inspected.state;
    };
    for (const target of [destination, 'system-oseris']) {
      const itinerary = routes.planSpaceRouteV159(state?.currentSystemId ?? 'system-oseris', target);
      for (const segment of itinerary.segments) {
        act({ kind: 'engage', routeId: segment.route.id });
        assert.equal(state.trip.manifest.shipId, context.ship.shipId);
        let steps = 0;
        while (state.trip) {
          assert.ok(++steps < 12, 'each journey must terminate');
          act(routes.pendingSpaceIncidentV159(state) ? { kind: 'choose', option: 0 } : { kind: 'advance' });
        }
        assert.equal(state.currentSystemId, segment.toSystemId);
      }
      assert.equal(state.currentSystemId, target);
    }
    assert.equal(new Set(state.arrivals.map(receipt => receipt.tripId)).size, state.arrivals.length);
  }
  assert.equal(JSON.stringify(owned), originalOwner, 'navigation does not create honor, possessions or modify the source save');
});

test('frontier routes preserve acquisition, presence, owner and active-trip guards', () => {
  const { before, owned, context } = shipFixture();
  const first = { kind: 'engage', routeId: 'route-oseris-eryndor' };
  const withoutReceipt = routes.actSpaceRoutesV159(null, first,
    { ...context, ship: routes.spacePersonalShipV159(before) });
  assert.equal(withoutReceipt.accepted, false);
  assert.match(withoutReceipt.message, /Une coque vraiment acquise/);
  const wrongOrigin = routes.actSpaceRoutesV159(null, { kind: 'engage', routeId: 'route-velsith-thren' }, context);
  assert.equal(wrongOrigin.accepted, false);
  const started = routes.actSpaceRoutesV159(null, first, context);
  assert.equal(started.accepted, true);
  const active = started.state;
  assert.equal(routes.actSpaceRoutesV159(active, first, context).accepted, false);
  assert.equal(routes.inspectSpaceRoutesV159(active, 'foreign-owner').status, 'invalid-save');
  const docked = routes.spacePersonalShipV159({ ...owned, clanShipDocking: { status: 'aboard' } });
  assert.equal(routes.actSpaceRoutesV159(null, first, { ...context, ship: docked }).accepted, false);
  assert.equal(active.trip.legsDone, 0, 'denied operations preserve the exact pending departure');
});
