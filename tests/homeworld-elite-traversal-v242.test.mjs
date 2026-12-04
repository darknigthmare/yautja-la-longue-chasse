import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242 };
const regions = E.eliteZonesV242().map(zone => zone.region);
const unlocked = { rankId: 'elite', expeditions: [...regions], completedContracts: regions.map(region => `cave-${region}-guardian`) };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const clone = value => JSON.parse(JSON.stringify(value));
function atEntrance(entry = E.eliteEntrancesV242()[0], modelId = 'foot', extra = {}, setup = unlocked) {
  return { ...W.createOpenWorldV225(modelId, { ...versions, huntsSetupV242: setup, isMount: modelId === 'kha_rha', energy: 68, condition: 74 }),
    x: entry.x, y: entry.y, elevation: R.sampleRoadTerrainV237(entry).elevation, heading: .72, enemies: {}, patrols: {}, ...extra };
}
function enter(entry = E.eliteEntrancesV242()[0], modelId = 'foot', extra = {}) {
  const before = atEntrance(entry, modelId, extra), result = W.stepOpenWorldV225(before, { ...idle, interact: true });
  assert.equal(result.state.instancesV241.activeZoneId, entry.zoneId, entry.id + ': ' + result.state.log); return { before, ...result };
}
function actAt(state, point) {
  const ready = W.stepOpenWorldV225({ ...state, x: point.x, y: point.y, speed: 0 }, idle).state;
  return W.stepOpenWorldV225(ready, { ...idle, interact: true });
}

test('V242 elite entrances enforce rank, regional expedition and a returned cave contract independently', () => {
  for (const entry of E.eliteEntrancesV242()) {
    for (const setup of [
      { ...unlocked, rankId: 'blooded' },
      { ...unlocked, expeditions: unlocked.expeditions.filter(id => id !== entry.region) },
      { ...unlocked, completedContracts: unlocked.completedContracts.filter(id => id !== `cave-${entry.region}-guardian`) },
    ]) {
      const before = atEntrance(entry, 'foot', {}, setup), interaction = I.instanceInteractionV241(before);
      assert.equal(interaction.ready, false, entry.id); assert.ok(interaction.reason);
      const result = W.stepOpenWorldV225(before, { ...idle, interact: true });
      assert.equal(result.state.instancesV241.activeZoneId, null); assert.equal(before.instancesV241.activeZoneId, null);
    }
    assert.equal(H.eliteAccessV242(unlocked, entry.region).allowed, true);
  }
  assert.equal(I.instanceEntrancesV241().length, 21, 'historical V241 catalogue');
  assert.equal(I.instanceZoneMetadataV241().length, 31);
  assert.equal(I.instanceEntrancesV241({ huntsVersion: 242 }).length, 31);
  assert.equal(I.instanceZoneMetadataV241({ huntsVersion: 242 }).length, 41);
});

test('V242 every regional threshold accepts all three travel modes and restores the exact exterior point, direction and mode', () => {
  for (const entry of E.eliteEntrancesV242()) for (const modelId of ['foot', 'clan_hoverbike', 'kha_rha']) {
    const { before, state } = enter(entry, modelId), zone = I.activeInstanceZoneV241(state);
    assert.equal(zone.kind, 'elite-wilds'); assert.equal(state.mode, before.mode);
    assert.equal(state.instancesV241.returnPoint.transportEntered, modelId !== 'foot');
    assert.deepEqual({ x: state.x, y: state.y }, zone.spawn);
    const result = actAt(state, zone.portals[0]);
    assert.equal(result.state.instancesV241.activeZoneId, null, modelId + ': ' + result.state.log);
    assert.equal(result.state.x, state.instancesV241.returnPoint.x); assert.equal(result.state.y, state.instancesV241.returnPoint.y);
    assert.equal(result.state.heading, state.instancesV241.returnPoint.heading); assert.equal(result.state.elevation, state.instancesV241.returnPoint.elevation);
    assert.equal(result.state.mode, before.mode); assert.equal(result.state.mobilityV238.parked, null);
    assert.equal(result.state.huntsV242.zones[zone.id].enemies.length, 27, '24 guards and three major quarry');
    assert.equal(result.state.health, state.health, 'nothing attacks the safe return camp after entry');
  }
});

test('V242 entrance and interior held actions preserve F priority, require a stop and never bounce through a portal', () => {
  const entry = E.eliteEntrancesV242()[0];
  const moving = atEntrance(entry, 'foot', { speed: 20 });
  assert.equal(I.instanceInteractionV241(moving).ready, false);
  const before = atEntrance(entry, 'clan_hoverbike');
  let state = W.stepOpenWorldV225(before, { ...idle, interact: true, toggleMobility: true }).state;
  assert.equal(state.mode, 'foot'); assert.equal(state.instancesV241.activeZoneId, null);
  for (let i = 0; i < 10; i++) state = W.stepOpenWorldV225(state, { ...idle, interact: true, toggleMobility: true }).state;
  assert.equal(state.instancesV241.activeZoneId, null);
  state = W.stepOpenWorldV225(state, idle).state;
  state = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
  assert.equal(state.instancesV241.activeZoneId, entry.zoneId);
  const zone = E.eliteZoneV242(entry.zoneId);
  let atReturn = { ...state, x: zone.portals[0].x, y: zone.portals[0].y };
  for (let i = 0; i < 8; i++) atReturn = W.stepOpenWorldV225(atReturn, { ...idle, interact: true }).state;
  assert.equal(atReturn.instancesV241.activeZoneId, zone.id, 'release E before exiting');
  assert.equal(actAt(atReturn, zone.portals[0]).state.instancesV241.activeZoneId, null);
});

test('V242 a parked exterior transport never teleports into the elite zone or loses its own reserves during a foot visit', () => {
  const entry = E.eliteEntrancesV242()[0], before = atEntrance(entry, 'clan_hoverbike');
  const dismounted = W.stepOpenWorldV225(before, { ...idle, toggleMobility: true }).state;
  const ready = W.stepOpenWorldV225(dismounted, idle).state;
  let state = W.stepOpenWorldV225(ready, { ...idle, interact: true }).state;
  const parked = clone(state.mobilityV238.parked), transportDistance = state.mobilityV238.transportDistance;
  assert.equal(state.instancesV241.returnPoint.transportEntered, false);
  assert.equal(W.traversalMobilityActionV238(state).available, false);
  const entered = state, original = JSON.stringify(state);
  state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
  assert.equal(state.mode, 'foot'); assert.equal(JSON.stringify(ready.mobilityV238.parked), JSON.stringify(parked));
  for (let i = 0; i < 120; i++) state = W.stepOpenWorldV225(state, { ...idle, throttle: i < 35 ? 1 : 0, brake: i >= 35 }).state;
  assert.deepEqual(state.mobilityV238.parked, parked); assert.equal(state.mobilityV238.transportDistance, transportDistance);
  assert.equal(JSON.stringify(entered), original, 'the entered state remains immutable');
  const result = actAt(state, E.eliteZoneV242(entry.zoneId).portals[0]);
  assert.equal(result.state.instancesV241.activeZoneId, null); assert.deepEqual(result.state.mobilityV238.parked, parked);
});

test('V242 local dismount/remount keeps resources on the transport and requires taking it back through the exit', () => {
  for (const model of ['clan_hoverbike', 'kha_rha']) {
    let state = enter(E.eliteEntrancesV242()[0], model, { heat: 30 }).state;
    state = W.stepOpenWorldV225(state, idle).state;
    const before = clone(state), original = JSON.stringify(state);
    const dismounted = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true, interact: true });
    assert.equal(JSON.stringify(state), original, 'previous state immutable');
    state = dismounted.state; assert.equal(state.mode, 'foot'); assert.ok(state.mobilityV238.parked);
    assert.equal(state.instancesV241.activeZoneId, before.instancesV241.activeZoneId);
    const parked = clone(state.mobilityV238.parked);
    const deniedExit = actAt(state, E.eliteZoneV242(state.instancesV241.activeZoneId).portals[0]);
    assert.equal(deniedExit.state.instancesV241.activeZoneId, state.instancesV241.activeZoneId);
    assert.match(deniedExit.state.log, /transport/i);
    state = { ...state, x: parked.approach.x, y: parked.approach.y, energy: 21, speed: 0 };
    state = W.stepOpenWorldV225(state, idle).state;
    assert.equal(W.traversalMobilityActionV238(state).available, true);
    state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    assert.equal(state.mode, model === 'kha_rha' ? 'mount' : 'vehicle'); assert.equal(state.mobilityV238.parked, null);
    assert.equal(state.x, parked.x); assert.equal(state.y, parked.y);
    assert.equal(state.condition, parked.condition); assert.ok(Math.abs(state.energy - parked.energy) < .02);
    assert.ok(state.heat <= parked.heat); assert.ok(state.mobilityV238.footEnergy < 22);
    const after = actAt(state, E.eliteZoneV242(state.instancesV241.activeZoneId).portals[0]).state;
    assert.equal(after.instancesV241.activeZoneId, null); assert.equal(after.mode, state.mode);
  }
});

test('V242 local movement denies the wrong shortcut and applies real periodic terrain damage', () => {
  let state = enter(E.eliteEntrancesV242()[0], 'clan_hoverbike').state;
  const zone = E.eliteZoneV242(state.instancesV241.activeZoneId), foot = zone.routes.find(r => r.kind === 'foot-trail').points[1];
  state = { ...state, x: foot.x, y: foot.y, speed: 40 };
  const blocked = W.stepOpenWorldV225(state, { ...idle, throttle: 1 }).state;
  assert.equal(blocked.x, state.x); assert.equal(blocked.y, state.y); assert.equal(blocked.speed, 0); assert.match(blocked.roadAccessBlock, /pied/);
  const thermalEntry = E.eliteEntrancesV242().find(e => e.region === 'thermal-caves');
  state = enter(thermalEntry).state;
  const thermal = E.eliteZoneV242(thermalEntry.zoneId), hazard = thermal.hazards[1];
  const point = { x: hazard.x + hazard.width / 2, y: hazard.y + hazard.height / 2 };
  let tick = 0; while (!E.eliteTerrainAtV242(thermal, point, tick).hazardActive) tick++;
  const exposed = { ...state, ...point, speed: 0, tick }, damaged = W.stepOpenWorldV225(exposed, idle).state;
  assert.ok(damaged.health < exposed.health); assert.equal(I.instanceCollisionV241(thermal, point, 10), false, 'steam is damage, not a wall');
  const coldTick = tick + 300, safe = W.stepOpenWorldV225({ ...exposed, tick: coldTick }, idle).state;
  assert.equal(safe.health, exposed.health);
});

test('V242 the return camp and forward shelter each grant one rest, never a repeated healing loop', () => {
  let state = enter().state;
  state = W.stepOpenWorldV225(state, idle).state;
  const zone = E.eliteZoneV242(state.instancesV241.activeZoneId), camps = zone.features.filter(feature => feature.kind === 'rest');
  // Isolate rest accounting after the local patrols have been defeated. Combat
  // and reward provenance have their own replay/settlement tests.
  state = { ...state, health: 40, huntsV242: { ...state.huntsV242, zones: { ...state.huntsV242.zones,
    [zone.id]: { ...state.huntsV242.zones[zone.id], enemies: state.huntsV242.zones[zone.id].enemies.map(enemy => ({ ...enemy, hp: 0, phase: 'down' })) } } } };
  state = actAt(state, camps[0]).state; assert.equal(state.health, 65);
  state = actAt(state, camps[0]).state; assert.equal(state.health, 65);
  state = actAt(state, camps[1]).state; assert.equal(state.health, 90);
  state = actAt(state, camps[1]).state; assert.equal(state.health, 90);
  assert.deepEqual(state.instancesV241.restedZones, camps.map(camp => camp.id));
});

test('V242 hierarchical guidance respects the active travel mode and safe wide return circuit', () => {
  for (const zone of E.eliteZonesV242()) for (const mode of ['foot', 'mount', 'vehicle']) {
    const target = { ...zone.districts[5], label: zone.districts[5].label }, radius = mode === 'foot' ? 12 : 20;
    const route = E.eliteNavigationV242(zone, zone.spawn, target, mode, radius);
    assert.notEqual(route.status, 'blocked', zone.id + ': ' + mode);
    for (let i = 1; i < route.points.length; i++) {
      assert.equal(E.eliteRouteAccessV242(zone, route.points[i], mode, radius, route.points[i - 1]).blocked, false);
      assert.equal(E.eliteCollisionV242(zone, route.points[i], radius, route.points[i - 1]), false);
    }
  }
});
