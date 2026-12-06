import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const N = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
const WorldNavigation = loader.load('app/game/systems/homeworldTraversalNavigationV237.ts');
const Assemblies = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const Y = loader.load('app/game/systems/homeworldWildsV229.ts');
const S = loader.load('app/game/save.ts');
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const owner = '2026-12-04T18:00:00.000Z';
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clone = value => JSON.parse(JSON.stringify(value));
const capital = I.instanceEntranceV241('capital-clan-heart');
function atEntrance(entry = capital, modelId = 'foot', extra = {}) {
  return { ...W.createOpenWorldV225(modelId, { ...versions, isMount: modelId === 'kha_rha' }),
    x: entry.x, y: entry.y, elevation: R.sampleRoadTerrainV237(entry).elevation, enemies: {}, patrols: {}, ...extra };
}
function enter(entry = capital, extra = {}) {
  const before = atEntrance(entry, 'foot', extra), result = W.stepOpenWorldV225(before, { ...idle, interact: true });
  assert.equal(result.state.instancesV241.activeZoneId, entry.zoneId);
  return { before, ...result };
}
function actAt(state, point) {
  const ready = W.stepOpenWorldV225({ ...state, x: point.x, y: point.y, speed: 0 }, idle).state;
  return W.stepOpenWorldV225(ready, { ...idle, interact: true });
}
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }
function recordedRun(baseline) {
  let state = W.createOpenWorldV225(baseline.modelId, { ...baseline.setup, isMount: baseline.isMount, energy: baseline.energy, condition: baseline.condition,
    convoy: baseline.setup.convoy ?? undefined, expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
  const segments = [];
  return { get state() { return state; }, segments, step(input = idle, ticks = 1) {
    let result;
    for (let i = 0; i < ticks; i++) { assert.equal(W.recordTravelInputV231(segments, input, state.tick).recorded, true);
      result = W.stepOpenWorldV225(state, input, baseline.levels); state = result.state; }
    return result;
  } };
}
function walkRecordedPoints(run, points) {
  for (const point of points) {
    let remaining = 12000;
    while (distance(run.state, point) > 65 && remaining-- > 0) {
      const desired = Math.atan2(point.y - run.state.y, point.x - run.state.x);
      const error = Math.atan2(Math.sin(desired - run.state.heading), Math.cos(desired - run.state.heading));
      const aligned = Math.abs(error) < .16;
      run.step({ ...idle, throttle: aligned ? 1 : 0, steer: Math.abs(error) > .035 ? Math.sign(error) : 0, brake: !aligned });
    }
    assert.ok(remaining > 0, 'physical walk reached path point ' + JSON.stringify(point));
    run.step({ ...idle, brake: true }, 45);
    assert.ok(distance(run.state, point) < 70);
  }
}

test('V241 catalogue has 21 safe entrances and 31 independently addressable levels in the ten existing regions', () => {
  const entries = I.instanceEntrancesV241(), metadata = I.instanceZoneMetadataV241();
  assert.equal(entries.length, 21); assert.equal(metadata.length, 31);
  assert.equal(new Set(entries.map(e => e.id)).size, 21); assert.equal(new Set(metadata.map(z => z.id)).size, 31);
  assert.equal(new Set(entries.filter(e => e.region).map(e => e.region)).size, 10);
  for (const entry of entries) {
    assert.equal(R.roadNetworkCollisionV237(entry, 20, 'foot'), false, entry.id);
    assert.equal(R.sampleRoadTerrainV237(entry).damage, 0, entry.id);
    assert.equal(T.terrainRegionV231(entry), entry.region, entry.id);
    assert.equal(I.instanceZoneV241(entry.zoneId).complexId, entry.id);
    assert.ok(Object.isFrozen(entry));
  }
  for (const meta of metadata) {
    const zone = I.instanceZoneV241(meta.id);
    for (const point of [zone.spawn, ...zone.portals, ...zone.features]) assert.equal(I.instanceCollisionV241(zone, point, 12), false, meta.id);
    for (const portal of zone.portals.filter(p => p.targetZoneId)) {
      const target = I.instanceZoneV241(portal.targetZoneId);
      assert.equal(target.complexId, zone.complexId); assert.equal(I.instanceCollisionV241(target, portal.spawn, 12), false);
    }
  }
  assert.equal(I.instanceZoneV241('__proto__'), null);
  assert.ok(I.instanceGeometryCacheSizeV241() <= I.INSTANCE_GEOMETRY_CACHE_LIMIT_V241);
  assert.equal(new Set(metadata.filter(z => z.kind === 'cave').map(z => JSON.stringify(I.instanceZoneV241(z.id).floors))).size, 4);
});

test('V241 every entrance accepts E, preserves its exterior point, and returns to that exact point without visiting lower floors', () => {
  for (const entry of I.instanceEntrancesV241()) {
    const { before, state, events } = enter(entry);
    assert.ok(events.some(e => e.type === 'instance' && e.action === 'entered'));
    assert.deepEqual(state.instancesV241.visitedZones, [entry.zoneId]);
    assert.ok(state.discovered.includes('instance-' + entry.zoneId));
    assert.equal(before.instancesV241.activeZoneId, null, 'input state is immutable');
    const zone = I.activeInstanceZoneV241(state), exit = zone.portals.find(p => p.kind === 'exit');
    const result = actAt(state, exit);
    assert.equal(result.state.instancesV241.activeZoneId, null);
    assert.equal(result.state.instancesV241.returnPoint, null);
    assert.equal(result.state.x, state.instancesV241.returnPoint.x); assert.equal(result.state.y, state.instancesV241.returnPoint.y);
    assert.ok(distance(result.state, entry) <= 1);
    assert.equal(result.events.filter(e => e.type === 'gate' || e.type === 'capital').length, 0);
  }
});

test('V241 regional routes and the short natural approaches reach every real threshold without crossing assembled walls', () => {
  for (const entrance of I.instanceEntrancesV241()) {
    const gate = entrance.region ? T.REGION_GATES_V231[entrance.region] : T.OPEN_WORLD_V231.capital;
    for (const [from, to] of [[gate, entrance.approach], [entrance.approach, gate]]) {
      const route = WorldNavigation.planTraversalRouteV237(from, to, { mode: 'foot' });
      assert.ok(['ready', 'arrived'].includes(route.status), entrance.id + ': ' + route.message);
      for (let i = 1; i < route.points.length; i++)
        assert.equal(Assemblies.homeworldLandmarkCollisionV241(route.points[i], 10, route.points[i - 1]), false, entrance.id);
    }
    assert.equal(Assemblies.homeworldLandmarkCollisionV241(entrance, 10, entrance.approach), false, entrance.id);
    assert.equal(R.roadNetworkCollisionV237(entrance, 10, 'foot', entrance.approach), false, entrance.id);
  }
});

test('V241 transitions descend and ascend real local maps, retain original return point and suppress a held E', () => {
  const entry = I.instanceEntrancesV241().find(e => e.kind === 'cave');
  const first = enter(entry).state, upper = I.activeInstanceZoneV241(first), descent = upper.portals.find(p => p.kind === 'stairs-down');
  const down = actAt(first, descent);
  assert.equal(I.activeInstanceZoneV241(down.state).level, -2);
  assert.deepEqual(down.state.instancesV241.returnPoint, first.instancesV241.returnPoint);
  assert.equal(down.state.instancesV241.visitedZones.length, 2);
  assert.notDeepEqual(I.activeInstanceZoneV241(down.state).floors, upper.floors);
  const lower = I.activeInstanceZoneV241(down.state), ascent = lower.portals.find(p => p.kind === 'stairs-up');
  let held = { ...down.state, x: ascent.x, y: ascent.y };
  for (let i = 0; i < 10; i++) held = W.stepOpenWorldV225(held, { ...idle, interact: true }).state;
  assert.equal(held.instancesV241.activeZoneId, lower.id, 'held key cannot rebound through a new portal');
  const up = actAt(held, ascent).state;
  assert.equal(up.instancesV241.activeZoneId, upper.id); assert.deepEqual(up.instancesV241.returnPoint, first.instancesV241.returnPoint);
  assert.equal(up.instancesV241.visitedZones.length, 2, 'revisits are deduplicated');
});

test('V241 entrances refuse mounted, moving, threatened, distant and terminal hunters; F retains priority', () => {
  for (const modelId of ['clan_hoverbike', 'kha_rha']) {
    const before = atEntrance(capital, modelId);
    assert.equal(I.instanceInteractionV241(before).ready, false);
    assert.equal(W.stepOpenWorldV225(before, { ...idle, interact: true }).state.instancesV241.activeZoneId, null);
    let both = W.stepOpenWorldV225(before, { ...idle, interact: true, toggleMobility: true }).state;
    assert.equal(both.mode, 'foot'); assert.equal(both.instancesV241.activeZoneId, null);
    for (let i = 0; i < 8; i++) both = W.stepOpenWorldV225(both, { ...idle, interact: true, toggleMobility: true }).state;
    assert.equal(both.instancesV241.activeZoneId, null, 'held F+E cannot enter on the following tick');
  }
  for (const extra of [{ speed: 20 }, { health: 0 }, { x: capital.x + 200 },
    { enemies: { threat: { x: capital.x + 200, y: capital.y, phase: 'warning', hp: 100, cool: 0, t: 1 } } }])
    assert.equal(I.instanceInteractionV241(atEntrance(capital, 'foot', extra)).ready, false);
});

test('V241 local simulation freezes exterior actors and transport resources, never mutates the previous state', () => {
  const before = atEntrance(capital, 'clan_hoverbike');
  const foot = W.stepOpenWorldV225(before, { ...idle, toggleMobility: true }).state;
  const entered = W.stepOpenWorldV225(W.stepOpenWorldV225(foot, idle).state, { ...idle, interact: true }).state;
  assert.equal(entered.instancesV241.activeZoneId, capital.zoneId);
  const original = JSON.stringify(entered), exterior = clone({ enemies: entered.enemies, patrols: entered.patrols, companions: entered.companions,
    hound: entered.hound, parked: entered.mobilityV238.parked, transportDistance: entered.mobilityV238.transportDistance });
  let state = entered;
  for (let i = 0; i < 180; i++) state = W.stepOpenWorldV225(state, { ...idle, throttle: i < 60 ? 1 : 0 }).state;
  assert.equal(JSON.stringify(entered), original);
  assert.deepEqual({ enemies: state.enemies, patrols: state.patrols, companions: state.companions, hound: state.hound,
    parked: state.mobilityV238.parked, transportDistance: state.mobilityV238.transportDistance }, exterior);
  assert.ok(state.distance > entered.distance); assert.equal(W.traversalMobilityActionV238(state).available, false);
});

test('V241 swept local collision blocks walls, voids and teleport segments while preserving connected routes', () => {
  const zone = I.instanceZoneV241(I.instanceEntrancesV241().find(e => e.kind === 'cave').zoneId);
  assert.equal(I.instanceCollisionV241(zone, { x: 0, y: 0 }), true);
  assert.equal(I.instanceCollisionV241(zone, { x: NaN, y: 500 }), true);
  assert.equal(I.instanceCollisionV241(zone, { x: 4160, y: 700 }, 10, zone.spawn), true, 'straight line crosses rock or void');
  const boundary = { ...enter(I.instanceEntranceV241(zone.complexId)).state, x: 180, y: 2000, heading: Math.PI, speed: 130 };
  let state = boundary;
  for (let i = 0; i < 60; i++) state = W.stepOpenWorldV225(state, { ...idle, throttle: 1 }).state;
  assert.ok(state.x >= 170); assert.equal(I.instanceCollisionV241(zone, state), false);
  for (const point of [...zone.portals, ...zone.features]) {
    const route = N.planInstanceRouteV241(zone.id, zone.spawn, { ...point, label: point.label });
    assert.notEqual(route.status, 'blocked', point.id);
    for (let i = 1; i < route.points.length; i++) assert.equal(I.instanceCollisionV241(zone, route.points[i], 12, route.points[i - 1]), false);
  }
});

test('V241 marks and sheltered rests are once per outing, survive a level revisit, and grant no invented loot or honour', () => {
  const { state: fresh } = enter(capital, { health: 60, energy: 40, heat: 60 });
  const zone = I.activeInstanceZoneV241(fresh), rest = zone.features.find(f => f.kind === 'rest'), record = zone.features.find(f => f.kind === 'record');
  const first = actAt(fresh, rest).state;
  assert.equal(first.health, 85); assert.deepEqual(first.instancesV241.restedZones, [zone.id]);
  const again = actAt(first, rest).state;
  assert.equal(again.health, 85); assert.equal(again.instancesV241.restedZones.length, 1);
  const inspected = actAt(again, record).state;
  assert.deepEqual(inspected.looted, []); assert.deepEqual(inspected.prayed, []);
  const settlement = Y.settleWildsV229(undefined, owner, 'instance-run-241', inspected, { reserveCeded: false });
  assert.equal(settlement.honorDelta, 0); assert.deepEqual(settlement.state.materials, {});
  assert.ok(settlement.state.discovered.includes('instance-' + record.id));
  const exit = zone.portals.find(p => p.kind === 'exit'), outside = actAt(inspected, exit).state;
  const reopened = W.stepOpenWorldV225(W.stepOpenWorldV225(outside, idle).state, { ...idle, interact: true }).state;
  assert.equal(actAt(reopened, rest).state.health, 85);
});

test('V241 old village approach points cannot refill or repair the waiting vehicle', () => {
  for (const entry of I.instanceEntrancesV241().filter(e => e.kind === 'clan-hall')) {
    const oldPoint = W.lifePoiPositionV227(entry.sourceId, { worldVersion: 231 });
    const state = atEntrance(entry, 'clan_hoverbike', { ...oldPoint, energy: 40, condition: 70, health: 60 });
    const result = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
    assert.equal(result.energy, 40, entry.id);
    assert.equal(result.health, 60, entry.id);
    assert.ok(result.condition <= 70, entry.id);
  }
});

test('V241 hall service doors restore the exterior before emitting real village or capital events', () => {
  for (const entry of I.instanceEntrancesV241().filter(e => e.kind !== 'cave')) {
    const { state } = enter(entry), zone = I.activeInstanceZoneV241(state);
    const portal = zone.portals.find(p => p.kind === 'village' || p.kind === 'capital'), result = actAt(state, portal);
    assert.equal(result.state.instancesV241.activeZoneId, null);
    assert.equal(result.state.x, state.instancesV241.returnPoint.x);
    assert.ok(result.events.some(e => entry.region ? e.type === 'gate' && e.regionId === entry.region : e.type === 'capital'));
    assert.equal(result.events.filter(e => e.type === 'instance' && e.action === 'exited').length, 1);
  }
});

test('V241 recorded commands reproduce an entered interior exactly across checkpoint persistence and keep local guidance separate', () => {
  const save = S.defaultSave(owner), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false });
  assert.equal(baseline.setup.instancesVersion, 241);
  const run = recordedRun(baseline);
  const approachRoute = WorldNavigation.planTraversalRouteV237(run.state, capital.approach, { mode: 'foot' });
  assert.equal(approachRoute.status, 'ready');
  walkRecordedPoints(run, [...approachRoute.points.slice(1), capital]);
  assert.ok(distance(run.state, capital) < 110, JSON.stringify({ x: run.state.x, y: run.state.y }));
  run.step({ ...idle, interact: true }); run.step(idle, 15);
  assert.equal(run.state.instancesV241.activeZoneId, capital.zoneId);
  const zone = I.activeInstanceZoneV241(run.state), target = zone.features.find(f => f.kind === 'record');
  const cp = C.newTraversalCheckpointV236(baseline, 'run-instance-241', 'lease-instance-241', owner), db = memory();
  assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, true);
  const saved = { ...cp, sequence: 1, segments: clone(run.segments), navigationV241: { zoneId: zone.id, target: { x: target.x, y: target.y, label: target.label } } };
  assert.equal(C.writeTraversalCheckpointV236(saved, cp, db).persisted, true);
  const loaded = C.readTraversalCheckpointV236(db).checkpoint;
  assert.equal(C.traversalBaselineMatchesV236(loaded, save), true);
  const resumed = C.resumeTraversalCheckpointV236(loaded);
  assert.deepEqual(resumed.state, run.state); assert.deepEqual(resumed.navigationV241, saved.navigationV241);
  const foreign = { ...loaded, navigationV241: { zoneId: I.instanceEntrancesV241()[0].zoneId, target: null } };
  assert.equal(C.validTraversalCheckpointV236(foreign), true);
  assert.equal(C.resumeTraversalCheckpointV236(foreign).navigationV241, undefined, 'foreign-level guidance cannot survive replay');
  assert.equal(C.validTraversalCheckpointV236({ ...saved, navigationV241: { zoneId: zone.id, target: { x: 0, y: 0, label: 'void' } } }), false);
  assert.equal(C.validTraversalCheckpointV236({ ...saved, navigationV241: { zoneId: 'unknown-level', target: null } }), false);
  // Continue the same real command stream back to the physical exit, without
  // assigning coordinates or accepting a synthetic checkpoint state.
  const exit = zone.portals.find(p => p.kind === 'exit');
  for (let i = 0; i < 400; i++) {
    const angle = Math.atan2(exit.y - run.state.y, exit.x - run.state.x);
    const error = Math.atan2(Math.sin(angle - run.state.heading), Math.cos(angle - run.state.heading));
    if (Math.abs(error) < .02) break;
    run.step({ ...idle, steer: Math.sign(error) });
  }
  for (let i = 0; i < 400 && distance(run.state, exit) > 80; i++) run.step({ ...idle, throttle: 1 });
  run.step({ ...idle, brake: true }, 50);
  assert.ok(distance(run.state, exit) < 110, 'walked through the real entrance chamber to its return portal');
  run.step({ ...idle, interact: true }, 12);
  assert.equal(run.state.instancesV241.activeZoneId, null, 'held E does not immediately re-enter after returning');
  assert.deepEqual(W.replayOpenTravelV227(baseline.modelId, baseline, baseline.setup, run.segments, baseline.levels), run.state);
  const returnedCheckpoint = { ...saved, sequence: 2, segments: clone(run.segments) };
  assert.equal(C.writeTraversalCheckpointV236(returnedCheckpoint, saved, db).persisted, true);
  assert.equal(C.resumeTraversalCheckpointV236(returnedCheckpoint).navigationV241, undefined, 'local guidance is discarded when replay ends outside');
  const settled = C.planTraversalReturnV236(save, returnedCheckpoint);
  assert.equal(settled.accepted, true, settled.lines.join('\n'));
  assert.equal(settled.update.profile.honor, save.profile.honor);
  assert.deepEqual(settled.update.homeworldWildsV229.materials, {});
  assert.deepEqual(settled.update.homeworldWildsV229.trophies, []);
  assert.ok(settled.update.homeworldWildsV229.discovered.includes('instance-' + zone.id));
  const repeated = C.planTraversalReturnV236({ ...save, ...settled.update }, returnedCheckpoint);
  assert.equal(repeated.accepted, true); assert.equal(repeated.update, null, 'the same replay cannot settle twice');
});

test('V241 opt-in validates complete versions and preserves old departure/checkpoint semantics', () => {
  const save = S.defaultSave(owner), legacy = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { roadNetworkVersion: 237, traversalMobilityVersion: 238 });
  assert.equal(legacy.setup.instancesVersion, undefined);
  const cp = C.newTraversalCheckpointV236(legacy, 'legacy-run-241', 'legacy-lease-241', owner);
  assert.equal(C.traversalBaselineMatchesV236(cp, save), true);
  assert.equal(C.resumeTraversalCheckpointV236(cp).state.instancesV241, undefined);
  const setup = { ...versions, companions: [], convoy: null, expeditions: [] };
  assert.equal(W.validTravelSetupV227(setup), true);
  for (const patch of [{ instancesVersion: 240 }, { instancesVersion: '241' }, { instancesVersion: null }, { worldVersion: 225 },
    { explorationVersion: undefined }, { roadNetworkVersion: undefined }, { traversalMobilityVersion: undefined }])
    assert.equal(W.validTravelSetupV227({ ...setup, ...patch }), false, JSON.stringify(patch));
  assert.equal(C.validTraversalCheckpointV236({ ...cp, navigationV241: { zoneId: capital.zoneId, target: null } }), false);
});
