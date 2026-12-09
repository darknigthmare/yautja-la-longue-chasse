import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const HC = loader.load('app/game/systems/homeworldHuntCampaignV242.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const N = loader.load('app/game/systems/homeworldTraversalNavigationV237.ts');
const L = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
const S = loader.load('app/game/save.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const owner = '2026-12-04T20:00:00.000Z';
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const clone = value => JSON.parse(JSON.stringify(value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }
function campaign() { const save = S.defaultSave(owner); save.profile.rankId = 'elite'; save.profile.acquiredRankIdV166 = 'elite'; save.profile.honor = 1000; return save; }
function stream(baseline) {
  let state = W.createOpenWorldV225(baseline.modelId, { ...baseline.setup, isMount: baseline.isMount, energy: baseline.energy, condition: baseline.condition,
    convoy: baseline.setup.convoy ?? undefined, expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
  const segments = [];
  return { get state() { return state; }, segments, step(input = idle, ticks = 1) {
    for (let i = 0; i < ticks; i++) {
      assert.equal(W.recordTravelInputV231(segments, input, state.tick).recorded, true);
      state = W.stepOpenWorldV225(state, input, baseline.levels).state;
      assert.ok(state.health > 0, `hunter survives physical test at ${state.x},${state.y}: ${state.log}`);
    }
  } };
}
function clearNearQuarry(run, radius = 680) {
  const zoneId = run.state.instancesV241?.activeZoneId;
  if (!zoneId || !run.state.huntsV242?.zones[zoneId]) return;
  let timeout = 4000;
  while (timeout-- > 0) {
    const enemy = run.state.huntsV242.zones[zoneId].enemies.filter(e => e.hp > 0 && e.phase !== 'sealed' && distance(e, run.state) < radius)
      .sort((a, b) => distance(a, run.state) - distance(b, run.state))[0];
    if (!enemy) return;
    const wanted = Math.atan2(enemy.y - run.state.y, enemy.x - run.state.x);
    const error = Math.atan2(Math.sin(wanted - run.state.heading), Math.cos(wanted - run.state.heading));
    run.step({ ...idle, brake: true, steer: Math.abs(error) > .035 ? Math.sign(error) : 0,
      melee: Math.abs(error) < .4, ranged: Math.abs(error) < .2 });
  }
  assert.fail('nearby quarry can be defeated with recorded combat inputs');
}
function walk(run, points, combat = false) {
  for (const target of points) {
    let remaining = 12000;
    while (distance(run.state, target) > 48 && remaining-- > 0) {
      if (combat && run.state.tick % 60 === 0) clearNearQuarry(run);
      const desired = Math.atan2(target.y - run.state.y, target.x - run.state.x);
      const error = Math.atan2(Math.sin(desired - run.state.heading), Math.cos(desired - run.state.heading));
      const aligned = Math.abs(error) < .11;
      run.step({ ...idle, throttle: aligned ? 1 : 0, steer: Math.abs(error) > .025 ? Math.sign(error) : 0, brake: !aligned,
        boost: aligned && distance(run.state, target) > 200 });
    }
    assert.ok(remaining > 0, 'physical route reaches ' + JSON.stringify(target) + ' from ' + JSON.stringify({ x: run.state.x, y: run.state.y, heading: run.state.heading, log: run.state.log }));
    run.step({ ...idle, brake: true }, 50);
  }
}
let recordedCaveRun;
function realCaveRun() {
  if (recordedCaveRun) return recordedCaveRun;
  const save = campaign(), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false });
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-real-hunt-242', 'lease-real-hunt-242', owner);
  const run = stream(baseline), entry = I.instanceEntranceV241('cave-first-city-ruins');
  const outbound = N.planTraversalRouteV237(run.state, entry.approach, { mode: 'foot' });
  assert.equal(outbound.status, 'ready'); walk(run, [...outbound.points.slice(1), entry]);
  run.step({ ...idle, interact: true }); run.step(idle);
  assert.equal(run.state.instancesV241.activeZoneId, entry.zoneId);
  clearNearQuarry(run);
  const zone = I.instanceZoneV241(entry.zoneId), feature = zone.features.find(f => f.kind === 'record');
  const route = L.planInstanceRouteV241(zone.id, run.state, feature);
  assert.equal(route.status, 'ready'); walk(run, route.points.slice(1), true); clearNearQuarry(run);
  run.step({ ...idle, interact: true }); run.step(idle);
  assert.equal(H.huntContractViewsV242(run.state.huntsV242, 'first-city-ruins')[0].status, 'ready');
  const inside = { ...checkpoint, sequence: 1, segments: clone(run.segments) }, insideState = clone(run.state);
  const exit = zone.portals.find(p => p.kind === 'exit'), back = L.planInstanceRouteV241(zone.id, run.state, exit);
  assert.equal(back.status, 'ready'); walk(run, back.points.slice(1), true);
  run.step({ ...idle, interact: true }); run.step(idle);
  assert.equal(run.state.instancesV241.activeZoneId, null);
  walk(run, [entry.approach]);
  const hall = I.instanceEntrancesV241().find(e => e.kind === 'clan-hall' && e.region === 'first-city-ruins');
  const home = N.planTraversalRouteV237(run.state, hall.approach, { mode: 'foot' });
  assert.equal(home.status, 'ready'); walk(run, [...home.points.slice(1), hall]);
  assert.equal(HC.huntReturnSecuredV242(run.state), true);
  const returned = { ...checkpoint, sequence: 2, segments: clone(run.segments) };
  recordedCaveRun = { save, baseline, inside, insideState, returned, returnedState: clone(run.state) };
  return recordedCaveRun;
}

test('V242 old V241 cave visits stay peaceful and additional combat inputs cannot alter their historical state', () => {
  const entry = I.instanceEntranceV241('cave-ash-marches');
  const initial = { ...W.createOpenWorldV225('foot', versions), x: entry.x, y: entry.y, elevation: R.sampleRoadTerrainV237(entry).elevation, enemies: {} };
  let control = W.stepOpenWorldV225(initial, { ...idle, interact: true }).state, extra = clone(control);
  for (let tick = 0; tick < 240; tick++) {
    control = W.stepOpenWorldV225(control, idle).state;
    extra = W.stepOpenWorldV225(extra, { ...idle, melee: true, ranged: true, dodge: true }).state;
  }
  assert.deepEqual(extra, control); assert.equal(control.huntsV242, undefined); assert.equal(control.health, 100);
});

test('V242 setup and command versions reject incomplete upgrades, unknown bits and forged progression against campaign authority', () => {
  const save = campaign(), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false });
  assert.equal(baseline.setup.huntsVersion, 242); assert.equal(W.validTravelSetupV227(baseline.setup), true);
  const old = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 });
  assert.equal(old.setup.huntsVersion, undefined);
  for (const broken of [{ ...baseline.setup, instancesVersion: undefined }, { ...baseline.setup, huntsSetupV242: undefined },
    { ...old.setup, huntsSetupV242: baseline.setup.huntsSetupV242 }, { ...baseline.setup, huntsSetupV242: { ...baseline.setup.huntsSetupV242, rankId: 'king' } }])
    assert.equal(W.validTravelSetupV227(broken), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 896, 1]], baseline.setup), true);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 896, 1]], old.setup), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 1024, 1]], baseline.setup), false);
  const cp = C.newTraversalCheckpointV236(baseline, 'run-forge-242', 'lease-forge-242', owner);
  const forged = clone(cp); forged.baseline.setup.huntsSetupV242.completedContracts.push('cave-ash-marches-guardian');
  assert.equal(C.traversalBaselineMatchesV236(forged, save), false);
  assert.equal(C.planTraversalReturnV236(save, { ...forged, segments: [[0, 0, 0, 1]] }).accepted, false);
  assert.equal(C.validTraversalCheckpointV236({ ...cp, huntsV242: { kills: ['invented-boss'] } }), false);
});

test('V242 real cave combat, record and return reconstruct exactly from the persisted command stream', () => {
  const { inside, insideState, returned, returnedState } = realCaveRun();
  assert.ok(inside.segments.some(segment => segment[2] & 128)); assert.ok(inside.segments.some(segment => segment[2] & 256));
  assert.ok(insideState.huntsV242.kills.length >= 2);
  const db = memory(), empty = { ...inside, sequence: 0, segments: [] };
  assert.equal(C.writeTraversalCheckpointV236(empty, null, db).persisted, true);
  assert.equal(C.writeTraversalCheckpointV236(inside, empty, db).persisted, true);
  const restored = C.readTraversalCheckpointV236(db).checkpoint;
  assert.deepEqual(C.resumeTraversalCheckpointV236(restored).state, insideState);
  assert.deepEqual(C.resumeTraversalCheckpointV236(returned).state, returnedState);
});

test('V242 a pause return inside the cave forfeits unsecured loot while the physical clan return commits it once', () => {
  const { save, inside, insideState, returned } = realCaveRun();
  assert.equal(HC.huntReturnSecuredV242(insideState), false);
  const unsafe = C.planTraversalReturnV236(save, inside); assert.equal(unsafe.accepted, true);
  assert.deepEqual(unsafe.update.homeworldHuntsV242.completedContracts, []);
  assert.equal(unsafe.update.profile.clanMarks, save.profile.clanMarks);
  assert.deepEqual(unsafe.update.homeworldWildsV229.materials, {});
  const settled = C.planTraversalReturnV236(save, returned); assert.equal(settled.accepted, true, settled.lines.join('\n'));
  assert.ok(settled.update.homeworldHuntsV242.completedContracts.includes('cave-first-city-ruins-survey'));
  assert.ok(settled.update.profile.clanMarks > save.profile.clanMarks);
  assert.ok(settled.update.homeworldWildsV229.materials['crêtes minéralisées'] > 0);
  const combined = { ...save, ...settled.update };
  assert.equal(C.planTraversalReturnV236(combined, returned).update, null);
  const db = memory(); assert.equal(S.writeSaveWithStatus(combined, db).persisted, true);
  const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldHuntsV242, combined.homeworldHuntsV242);
  assert.equal(C.planTraversalReturnV236(loaded, returned).update, null);
});

test('V242 secure-return rules reject death, a disabled transport, caves and elite wilderness; accept the actual clan rooms', () => {
  const baseline = C.createTraversalBaselineV236(campaign(), { modelId: 'foot', isMount: false }), base = stream(baseline).state;
  assert.equal(HC.huntReturnSecuredV242({ ...base, health: 0 }), false);
  assert.equal(HC.huntReturnSecuredV242({ ...base, mode: 'vehicle', condition: 0 }), false);
  for (const id of ['cave-first-city-ruins-upper', 'elite-first-city-ruins'])
    assert.equal(HC.huntReturnSecuredV242({ ...base, instancesV241: { ...base.instancesV241, activeZoneId: id } }), false);
  for (const entry of I.instanceEntrancesV241().filter(e => e.kind === 'clan-hall' || e.kind === 'capital'))
    assert.equal(HC.huntReturnSecuredV242({ ...base, x: entry.x, y: entry.y }), true, entry.id);
  assert.equal(HC.huntReturnSecuredV242({ ...base, instancesV241: { ...base.instancesV241, activeZoneId: 'capital-clan-heart-hall' } }), true);
});

test('V242 campaign normalization preserves valid receipts and discards a foreign or malformed hunt ledger', () => {
  const save = campaign(), progress = H.emptyHuntsCampaignV242(owner);
  progress.settledRuns.push('run-save-242'); progress.completedContracts.push('cave-first-city-ruins-guardian'); progress.claimedRewards.push('cave-first-city-ruins-guardian');
  const normalized = S.normalizeSave({ ...save, homeworldHuntsV242: progress });
  assert.deepEqual(normalized.homeworldHuntsV242, progress);
  for (const broken of [{ ...progress, owner: '2025-01-01T00:00:00.000Z' }, { ...progress, completedContracts: ['invented-contract'] },
    { ...progress, version: 243 }, { ...progress, settledRuns: ['!invalid'] }])
    assert.equal(S.normalizeSave({ ...save, homeworldHuntsV242: broken }).homeworldHuntsV242, undefined);
});

test('V242 all ten regions have a real unlock path through their delivered survey and deep-hunt contracts', () => {
  const regions = loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
  for (const region of regions) {
    const save = campaign(), progress = H.emptyHuntsCampaignV242(owner);
    progress.completedContracts = [`cave-${region}-survey`, `cave-${region}-guardian`];
    progress.claimedRewards = [...progress.completedContracts];
    save.homeworldHuntsV242 = progress;
    const normalized = S.normalizeSave(save), setup = HC.huntsSetupFromSaveV242(normalized);
    assert.ok(setup.expeditions.includes(region), region + ' has a delivered regional survey');
    assert.equal(H.eliteAccessV242(setup, region).allowed, true, region);
    const notReturned = { ...save, homeworldHuntsV242: H.emptyHuntsCampaignV242(owner) };
    assert.equal(H.eliteAccessV242(HC.huntsSetupFromSaveV242(notReturned), region).allowed, false);
  }
});
