import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { build, stop } from 'esbuild';
import { approachCanopyForCarryV262, walkCanopyActorV262, idleCanopyInputV262 as idle } from './helpers/canopy-carry-route-v262.mjs';

const baselineCommit = 'd64af65411c8f13e2387e2b73c522072e3abfc6f';
const oldCache = execFileSync('git', ['show', `${baselineCommit}:app/game/systems/homeworldNavigationCacheV263.ts`], { encoding: 'utf8' });
const bundle = await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as G from './app/game/systems/homeworldCanopyNavigationV266';
export * as N from './app/game/systems/homeworldNavigationCacheV263';
export * as OLD from 'canopy-v265-cache-fixture';
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as P from './app/game/systems/homeworldTraversalNavigationV237';
export * as R from './app/game/systems/homeworldRoadNetworkV237';
export * as I from './app/game/systems/homeworldInstancesV241';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, minify: true, logLevel: 'silent',
  plugins: [{ name: 'immutable-v265-cache', setup(builder) {
    builder.onResolve({ filter: /^canopy-v265-cache-fixture$/ }, () => ({ path: 'v265-cache', namespace: 'baseline' }));
    builder.onLoad({ filter: /.*/, namespace: 'baseline' }, () => ({ contents: oldCache, loader: 'ts',
      resolveDir: resolve('app/game/systems') }));
  } }] });
stop();
const loaded = { exports: {} };
new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const { G, N, OLD, W, C, P, R, I } = loaded.exports;
const setup = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  canopyCarryVersion: 262, canopyFlightVersion: 264, canopyEquipmentVersionV265: 265,
  canopyCarryBackBlockedV262: false, instancesVersion: 241,
  companions: [], convoy: null, expeditions: [], rulesVersion: 2, companionMotionVersion: 246 };
const start = { energy: 67, condition: 83 };
function carriedRecord() {
  const record = approachCanopyForCarryV262(W, C, setup, start);
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 75);
  assert.equal(C.canopyIsCarriedV262(record.state), true);
  return record;
}
const originRecord = carriedRecord(), base = originRecord.state;
const wideTarget = { x: base.x + 300, y: base.y, label: 'Voie large de contrôle' };
const plan = (state = base, target = wideTarget) => N.advanceNavigationCacheV263(N.EMPTY_NAVIGATION_CACHE_V263, state, target, false, 265, 266);
function frozen(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value); for (const child of Object.values(value)) frozen(child);
  }
  return value;
}
// Dedicated geometric fixtures in authored terrain. These positions are not a
// claim that a campaign journey from the capital to those fixtures was replayed.
function stormFixture() {
  const road = R.roadNetworkRoutesV237().find(road => road.id === 'v237-foot-trail-storm-chain');
  const a = road.points[0], b = road.points[1];
  const origin = { x: a.x + (b.x - a.x) * .2, y: a.y + (b.y - a.y) * .2 };
  const target = { x: a.x + (b.x - a.x) * .8, y: a.y + (b.y - a.y) * .8, label: road.label };
  return { state: { ...base, ...origin, heading: Math.atan2(target.y - origin.y, target.x - origin.x) }, target, roadId: road.id };
}
function turnFixture() {
  const entry = I.instanceEntrancesV241().find(entry => entry.id === 'capital-clan-heart');
  const state = { ...base, x: entry.x - 76, y: entry.y - 220, heading: 0 };
  return { state, target: { x: state.x - 12, y: state.y } };
}

test('a real recorded pickup obtains a checked wide route without mutating actor or pedestrian source', () => {
  const state = frozen(structuredClone(base)), pedestrian = P.planTraversalRouteV237(state, wideTarget, { mode: 'foot', radius: 10 });
  frozen(pedestrian); const before = JSON.stringify({ state, pedestrian });
  const checked = G.checkCanopyNavigationRouteV266(state, pedestrian);
  assert.equal(checked.diagnostic.status, 'clear'); assert.equal(checked.route.status, 'ready');
  assert.deepEqual(checked.route.points, pedestrian.points);
  assert.ok(checked.diagnostic.checkedSweeps > 0);
  assert.equal(JSON.stringify({ state, pedestrian }), before);
});

test('a real pedestrian trail accepted in V265 is rejected with the same carried footprint used by movement', t => {
  const { state, target, roadId } = stormFixture();
  assert.equal(C.canopyCarryClearanceV262(state, state), true, 'the fixture starts with a clear carried body');
  const old = OLD.advanceNavigationCacheV263(OLD.EMPTY_NAVIGATION_CACHE_V263, state, target, false, 265);
  assert.equal(old.route.status, 'ready');
  const checked = plan(state, target);
  assert.equal(checked.canopyRouteV266.status, 'blocked'); assert.equal(checked.canopyRouteV266.reason, 'passage');
  assert.ok(checked.canopyRouteV266.checkedSweeps > 1, 'refusal is ahead, not an already invalid spawn');
  assert.equal(checked.route.points.length, 0); assert.equal(checked.route.next, null);
  assert.deepEqual(checked.route.target, old.route.target);
  t.diagnostic(JSON.stringify({ roadId, origin: { x: state.x, y: state.y }, target, diagnostic: checked.canopyRouteV266 }));
});

test('unchanged native movement actually refuses the warned trail while an unladen pedestrian continues', t => {
  const { state, target, roadId } = stormFixture();
  let carried = structuredClone(state), foot = { ...W.createOpenWorldV225('foot', { ...setup, convoy: undefined, expeditions: {} }),
    x: state.x, y: state.y, heading: state.heading };
  let refusal = null;
  for (let tick = 1; tick <= 1500; tick++) {
    carried = W.stepOpenWorldV225(carried, { ...idle, throttle: 1 }).state;
    foot = W.stepOpenWorldV225(foot, { ...idle, throttle: 1 }).state;
    if (carried.roadAccessBlock?.includes('harnais')) { refusal = { tick, x: carried.x, y: carried.y }; break; }
  }
  assert.ok(refusal, 'native simulation must reproduce the predicted carry refusal');
  assert.ok(Math.hypot(foot.x - state.x, foot.y - state.y) > Math.hypot(carried.x - state.x, carried.y - state.y));
  const diagnostic = plan(state, target).canopyRouteV266;
  assert.ok(Math.hypot(refusal.x - diagnostic.point.x, refusal.y - diagnostic.point.y) <= G.CANOPY_NAVIGATION_LIMITS_V266.segmentLength);
  t.diagnostic(JSON.stringify({ roadId, nativeRefusal: refusal, pedestrianBeyondRefusal: { x: foot.x, y: foot.y }, source: 'dedicated authored-terrain fixture' }));
});

test('standing side changes are swept, including the offset body crossing a real building corner', () => {
  const { state, target } = turnFixture();
  assert.equal(W.openCollisionV225(state, 10, state, state), false);
  assert.equal(C.canopyCarryClearanceV262(state, state), true);
  assert.equal(C.canopyCarryClearanceV262(state, { ...state, heading: Math.PI }, state), false);
  const result = G.diagnoseCanopyRouteV266(state, [state, target]);
  assert.equal(result.status, 'blocked'); assert.equal(result.reason, 'turn');
  assert.deepEqual(result.point, { x: state.x, y: state.y });
});

test('a long verification budget is reported as unverified, not as a physical obstacle', () => {
  const points = [base];
  for (let i = 0; i < 180; i++) points.push(i % 2 ? base : wideTarget);
  const result = G.diagnoseCanopyRouteV266(base, points);
  assert.equal(result.status, 'unverified'); assert.equal(result.reason, 'budget');
  assert.equal(result.checkedSweeps, G.CANOPY_NAVIGATION_LIMITS_V266.sweepsPerQuery);
  assert.match(result.message, /intermédiaire/);
});

test('invalid lines and distant empty arrivals are never certified; nearby zero/one-point arrivals remain valid', () => {
  for (const points of [[], [base], [base, { x: NaN, y: base.y }], Array(2049).fill(base)])
    assert.equal(G.diagnoseCanopyRouteV266(base, points).status, 'unverified');
  const source = plan().route;
  for (const points of [[], [{ ...source.points[0] }]]) {
    const nearby = { ...source, status: 'arrived', target: { x: base.x + 12, y: base.y }, points };
    assert.equal(G.checkCanopyNavigationRouteV266(base, nearby).diagnostic.status, 'clear');
    const distant = { ...nearby, target: { x: base.x + 300, y: base.y } };
    assert.equal(G.checkCanopyNavigationRouteV266(base, distant).diagnostic.status, 'unverified');
  }
});

test('the current arrow first rejoins the checked line and looks ahead no farther than 128 units', () => {
  const cache = plan(), deviated = { ...base, y: base.y + 48 };
  const progress = N.navigationProgressV263(cache.route, deviated, cache.canopyRouteV266);
  assert.equal(progress.status, 'ready'); assert.ok(progress.next);
  assert.equal(progress.next.y, base.y); assert.equal(progress.next.x, base.x);
  assert.match(progress.nextLabel, /Rejoindre le tracé/);
  const onLine = N.navigationProgressV263(cache.route, base, cache.canopyRouteV266);
  assert.ok(Math.hypot(onLine.next.x - base.x, onLine.next.y - base.y) <= G.CANOPY_NAVIGATION_LIMITS_V266.progressLookAhead);
  const slight = { ...base, y: base.y + 3 };
  const near = N.navigationProgressV263(cache.route, slight, cache.canopyRouteV266);
  assert.equal(near.status, 'ready');
  assert.ok(Math.hypot(near.next.x - slight.x, near.next.y - slight.y) <= G.CANOPY_NAVIGATION_LIMITS_V266.progressLookAhead);
  assert.equal(G.diagnoseCanopyRouteV266(slight, [slight, near.next]).status, 'clear');
  assert.equal(N.navigationProgressV263(cache.route, { ...base, y: base.y + 120 }, cache.canopyRouteV266).status, 'off-network');
});

test('a blocked live connector returns no arrow even when old pedestrian progress remains ready', () => {
  const { state, target } = turnFixture();
  const route = { ...plan().route, points: [
    { ...plan().route.points[0], x: state.x - 12, y: state.y },
    { ...plan().route.points[1], x: state.x - 100, y: state.y },
  ], target };
  const pedestrianProgress = OLD.navigationProgressV263(route, state);
  assert.equal(pedestrianProgress.status, 'ready', 'the real historical connector is clear for an unladen pedestrian');
  const result = G.advanceCanopyNavigationV266(state, route, pedestrianProgress, plan().canopyRouteV266);
  assert.equal(result.status, 'off-network'); assert.equal(result.next, null); assert.match(result.nextLabel, /Canopy/);
});

test('legacy four/five-argument cache and progress results match the immutable published V265 source', () => {
  const states = [base, approachCanopyForCarryV262(W, C, setup, start).state,
    W.createOpenWorldV225('canopy_glider', { ...setup, convoy: undefined, expeditions: {} }), stormFixture().state];
  for (const state of states) for (const policy of [undefined, 265]) {
    const target = { x: state.x + 150, y: state.y, label: 'Historical destination' };
    const current = N.advanceNavigationCacheV263(N.EMPTY_NAVIGATION_CACHE_V263, state, target, false, policy);
    const previous = OLD.advanceNavigationCacheV263(OLD.EMPTY_NAVIGATION_CACHE_V263, state, target, false, policy);
    assert.deepEqual(current, previous);
    assert.equal(Object.hasOwn(current, 'canopyRouteV266'), false);
    if (current.route) assert.deepEqual(N.navigationProgressV263(current.route, state), OLD.navigationProgressV263(previous.route, state));
  }
  assert.deepEqual(N.advanceNavigationCacheV263(N.EMPTY_NAVIGATION_CACHE_V263, base, wideTarget, false, undefined, 266),
    OLD.advanceNavigationCacheV263(OLD.EMPTY_NAVIGATION_CACHE_V263, base, wideTarget, false));
});

test('the volatile cache is reused until a meaningful facing, movement or ownership change', () => {
  const cache = plan();
  assert.equal(N.advanceNavigationCacheV263(cache, base, wideTarget, false, 265, 266), cache);
  assert.equal(N.advanceNavigationCacheV263(cache, { ...base, tick: base.tick + 120 }, wideTarget, false, 265, 266), cache);
  const facing = N.advanceNavigationCacheV263(cache, { ...base, heading: Math.PI }, wideTarget, false, 265, 266);
  assert.notEqual(facing, cache); assert.equal(facing.canopyRouteV266.status, 'clear');
  const { state, target } = stormFixture(), blocked = plan(state, target);
  assert.equal(N.advanceNavigationCacheV263(blocked, { ...state, x: state.x + 17, tick: state.tick + 29 }, target, false, 265, 266), blocked);
  assert.notEqual(N.advanceNavigationCacheV263(blocked, { ...state, x: state.x + 17, tick: state.tick + 30 }, target, false, 265, 266), blocked);
  assert.equal(N.advanceNavigationCacheV263(cache, base, null, false, 265, 266), N.EMPTY_NAVIGATION_CACHE_V263);
  assert.equal(N.advanceNavigationCacheV263(cache, base, wideTarget, true, 265, 266), N.EMPTY_NAVIGATION_CACHE_V263);
});

test('actual walking and placement invalidate the diagnosis while recorded physical replay remains exact', t => {
  const record = carriedRecord(), target = { x: record.state.x + 300, y: record.state.y, label: 'Marche enregistrée V266' };
  let cache = plan(record.state, target), calls = 0;
  const originalStep = record.step;
  record.step = (input = idle, count = 1) => {
    for (let i = 0; i < count; i++) {
      originalStep(input);
      const before = JSON.stringify(record.state);
      cache = N.advanceNavigationCacheV263(cache, record.state, target, false, 265, 266);
      if (cache.route?.status === 'ready' || cache.route?.status === 'arrived')
        N.navigationProgressV263(cache.route, record.state, cache.canopyRouteV266);
      assert.equal(JSON.stringify(record.state), before);
      assert.equal(Number(record.state.mode === 'vehicle') + Number(!!record.state.mobilityV238.parked) + Number(!!record.state.canopyCarryV262.carried), 1);
      calls++;
    }
  };
  walkCanopyActorV262(record, target);
  assert.ok(Math.hypot(record.state.x - target.x, record.state.y - target.y) < 4);
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  assert.equal(C.canopyIsCarriedV262(record.state), false); assert.ok(record.state.mobilityV238.parked);
  assert.equal(Object.hasOwn(cache, 'canopyRouteV266'), false);
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', start, setup, JSON.parse(JSON.stringify(record.segments))), record.state);
  const historical = { ...setup }; delete historical.canopyEquipmentVersionV265;
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', start, historical, record.segments), record.state);
  assert.equal(Object.hasOwn(record.state, 'canopyRouteV266'), false);
  t.diagnostic(JSON.stringify({ observedTicks: calls, finalTick: record.state.tick, recordedSegments: record.segments.length,
    replayExact: true, legacyPhysicalStateExact: true, oneOwnerThroughout: true }));
});

test('an exterior threshold is marked for placement using the actual entrance, without entering or placing', () => {
  const entry = I.instanceEntrancesV241().find(entry => entry.id === 'capital-clan-heart');
  const state = { ...base, x: entry.x, y: entry.y, heading: Math.PI };
  const near = { ...plan().route, status: 'arrived', target: { x: entry.x, y: entry.y }, points: [] };
  const before = JSON.stringify(state), checked = G.checkCanopyNavigationRouteV266(state, near);
  assert.equal(checked.diagnostic.requiresPlacementAtTarget, true);
  assert.equal(JSON.stringify(state), before);
  assert.equal(state.instancesV241.activeZoneId, null);
});

test('current-route checks have bounded lookahead and measured local cost, with no full-route replan', t => {
  const cache = plan(), actor = { ...base, y: base.y + 48 }, iterations = 200;
  for (let i = 0; i < 10; i++) N.navigationProgressV263(cache.route, actor, cache.canopyRouteV266);
  const started = performance.now();
  for (let i = 0; i < iterations; i++) {
    const result = N.navigationProgressV263(cache.route, actor, cache.canopyRouteV266);
    assert.equal(result.status, 'ready');
    assert.ok(Math.hypot(result.next.x - actor.x, result.next.y - actor.y) <= G.CANOPY_NAVIGATION_LIMITS_V266.progressLookAhead);
  }
  t.diagnostic(JSON.stringify({ iterations, elapsedMs: performance.now() - started,
    maxNativeSweepsPerLocalCheck: G.CANOPY_NAVIGATION_LIMITS_V266.progressSweeps,
    lookAheadWorld: G.CANOPY_NAVIGATION_LIMITS_V266.progressLookAhead,
    scope: 'local advisory helper in this Node process; not a game FPS benchmark' }));
});
