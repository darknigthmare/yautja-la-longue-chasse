import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const G = loader.load('app/game/systems/homeworldSurfaceGuidanceV245.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const owner = '2026-12-05T13:44:00.000Z';
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function world() {
  const state = W.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237,
    traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242,
    huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] },
    questVersion: 245, questSetupV245: { owner, progress: {}, completed: [], legacyCompleted: [] } });
  assert.equal(state.questVersion, 245);
  return state;
}

function assertSafeRoute(start, plan, enemy, reach) {
  let length = 0;
  for (let i = 1; i < plan.points.length; i++) {
    const a = plan.points[i - 1], b = plan.points[i], count = Math.ceil(distance(a, b) / 8);
    length += distance(a, b);
    let previous = a;
    for (let j = 1; j <= count; j++) {
      const p = { x: a.x + (b.x - a.x) * j / count, y: a.y + (b.y - a.y) * j / count };
      assert.equal(W.openCollisionV225(p, 10, start, previous), false);
      assert.equal(R.sampleRoadTerrainV237(p).damage, 0);
      const range = reach * (W.onRoadV225(p, start.openTrails, start) === 'route' ? .3 : 1);
      assert.ok(distance(p, enemy) > range);
      previous = p;
    }
  }
  assert.ok(Math.abs(plan.distance - length) < .001);
}

// These are local geometry and simulation checks. The opt-in V245 pilot tests
// start at the forge, play the whole quest and require a saved return.
test('V245 foot guidance avoids the escaped specimen in both directions across a junction', () => {
  const base = world(), enemy = base.enemies['reserve-echappe'];
  assert.equal(enemy.phase, 'dormant');
  const definition = W.enemyDefV227('reserve-echappe', base);
  const habitat = W.surfaceTerritoriesV245().find(p => distance(p, enemy) < 1);
  assert.equal(habitat.reach, definition.aggro);
  assert.ok(Object.isFrozen(habitat) && Object.isFrozen(W.surfaceTerritoriesV245()));
  for (const sign of [-1, 1]) {
    const start = { ...base, x: enemy.x - sign * 1700, y: enemy.y };
    const target = { x: enemy.x + sign * 1700, y: enemy.y };
    const before = JSON.stringify(start);
    const plan = N.planInstanceAwareTraversalV242(start, target);
    assert.equal(plan.status, 'ready', plan.message);
    assert.equal(distance(plan.points[0], start), 0);
    assert.equal(distance(plan.points.at(-1), target), 0);
    assert.ok(plan.distance > distance(start, target), 'the road centre crosses the territory');
    assert.deepEqual(plan.next, plan.points[1]);
    assert.equal(plan.nextLabel, plan.next.label);
    assert.deepEqual(N.planInstanceAwareTraversalV242(start, target), plan);
    const hidden = { ...start, enemies: {} };
    assert.deepEqual(N.planInstanceAwareTraversalV242(hidden, target), plan, 'guidance describes habitat, independent of live actors');
    assert.equal(JSON.stringify(start), before);
    assertSafeRoute(start, plan, enemy, definition.aggro);
  }
});

test('V245 foot guidance respects the narrower frontier shoulder in both directions', () => {
  const base = world(), id = 'nomme-ysk-aru', enemy = base.enemies[id];
  const road = R.roadNetworkRoutesV237().find(r => r.role === 'frontier' && r.regions.includes('cold-crown')
    && r.regions.includes('leviathan-coast'));
  assert.equal(road.width, 240);
  const a = road.points[0], b = road.points[1], length = distance(a, b);
  const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
  const centre = dx * (enemy.x - a.x) + dy * (enemy.y - a.y);
  const onAxis = offset => ({ x: a.x + dx * (centre + offset), y: a.y + dy * (centre + offset) });
  const reach = W.enemyDefV227(id, base).aggro;
  for (const sign of [-1, 1]) {
    const start = { ...base, ...onAxis(-sign * 1700) }, target = onAxis(sign * 1700);
    const plan = N.planInstanceAwareTraversalV242(start, target);
    assert.equal(plan.status, 'ready', plan.message);
    assert.equal(distance(plan.points.at(-1), target), 0);
    assert.ok(plan.distance > 3400);
    assertSafeRoute(start, plan, enemy, reach);
  }
});

test('V245 a threatened destination keeps its real position and the native alert still fires', () => {
  const state = world(), id = 'orages-planeur#0', enemy = state.enemies[id];
  const target = { x: enemy.x, y: enemy.y };
  const start = { ...state, x: target.x - 400, y: target.y + 400 };
  const route = N.planInstanceAwareTraversalV242(start, target);
  assert.equal(route.status, 'ready');
  assert.match(route.message, /zone de chasse/);
  assert.equal(distance(route.points.at(-1), target), 0);
  assert.equal(state.enemies[id].phase, 'dormant');
  const step = W.stepOpenWorldV225({ ...state, ...target }, { throttle: 0, steer: 0, brake: true, boost: false, interact: false });
  assert.ok(step.events.some(event => event.type === 'threat' && event.enemy === id));
  assert.equal(step.state.enemies[id].phase, 'warning');
  assert.equal(step.state.questsV245.progress['storm-chain-q05'], undefined);
});

test('V245 surface guidance leaves older outings, local spaces, transport and denied routes untouched', () => {
  const base = world(), enemy = base.enemies['reserve-echappe'];
  const start = { ...base, x: enemy.x - 1000, y: enemy.y };
  const target = { x: enemy.x + 1000, y: enemy.y };
  const old = { ...start, questVersion: 244 };
  const route = N.planInstanceAwareTraversalV242(old, target);
  assert.equal(route.status, 'ready');
  for (const source of [old, { ...start, mode: 'mount' }, { ...start, instancesV241: { ...start.instancesV241, activeZoneId: 'cave-forbidden-reserve-upper' } }]) {
    assert.equal(G.guideSurfaceV245(route, source), route);
  }
  const denied = { ...route, status: 'denied', points: [], next: null };
  assert.equal(G.guideSurfaceV245(denied, start), denied);
});

test('V245 a pedestrian close to a gallery wall can resume at the native radius without clipping it', () => {
  const L = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
  const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
  const zone = I.instanceZoneV241('cave-first-city-ruins-upper');
  const start = { x: 171, y: 2100, mode: 'foot', questVersion: 245 };
  const target = { ...zone.spawn, label: 'Galerie' };
  assert.equal(I.instanceCollisionV241(zone, start, 10), false);
  assert.equal(I.instanceCollisionV241(zone, start, 12), true);
  assert.equal(L.planInstanceRouteV241(zone.id, start, target, 12).status, 'blocked');
  const plan = L.planLocalJourneyV245(zone.id, start, target, 40);
  assert.equal(plan.status, 'ready');
  assert.equal(distance(plan.points[0], start), 0);
  assert.equal(distance(plan.points.at(-1), target), 0);
  for (let i = 1; i < plan.points.length; i++) {
    assert.equal(I.instanceCollisionV241(zone, plan.points[i], 10, plan.points[i - 1]), false);
  }
  for (const invalid of [{ x: 169 }, { mode: 'mount' }, { questVersion: 244 }]) {
    assert.equal(L.planLocalJourneyV245(zone.id, { ...start, ...invalid }, target).status, 'blocked');
  }
});
