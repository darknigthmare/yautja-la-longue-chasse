import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const HC = loader.load('app/game/systems/homeworldHuntCampaignV242.ts');
const D = loader.load('app/game/systems/homeworldHuntDiscoveryV243.ts');
const DI = loader.load('app/game/systems/homeworldHuntContentIntegrationV243.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const L = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
const S = loader.load('app/game/save.ts');
const owner = '2026-12-04T22:43:00.000Z';
const revisions = { roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242, huntContentVersion: 243 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const clone = value => JSON.parse(JSON.stringify(value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }
function campaign(region = 'glass-desert') {
  const save = S.defaultSave(owner);
  save.profile.rankId = save.profile.acquiredRankIdV166 = 'elite'; save.profile.honor = 1000;
  const hunts = H.emptyHuntsCampaignV242(owner);
  hunts.completedContracts = [`cave-${region}-survey`, `cave-${region}-guardian`]; hunts.claimedRewards = [...hunts.completedContracts];
  save.homeworldHuntsV242 = hunts;
  return save;
}
function stream(baseline, restored) {
  let state = restored?.state ?? W.createOpenWorldV225(baseline.modelId, { ...baseline.setup, isMount: baseline.isMount,
    energy: baseline.energy, condition: baseline.condition, convoy: baseline.setup.convoy ?? undefined,
    expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
  const segments = clone(restored?.segments ?? []), events = [];
  return { get state() { return state; }, segments, events, step(input = idle, ticks = 1) {
    for (let tick = 0; tick < ticks; tick++) {
      assert.equal(W.recordTravelInputV231(segments, input, state.tick).recorded, true);
      const result = W.stepOpenWorldV225(state, input, baseline.levels); state = result.state; events.push(...result.events);
      assert.ok(state.health > 0, `physical V243 outing survives: ${state.log}`);
    }
  } };
}
function clearNearQuarry(run, radius = 680) {
  const zoneId = run.state.instancesV241?.activeZoneId;
  if (!zoneId || !run.state.huntsV242?.zones[zoneId]) return;
  for (let remaining = 6000; remaining > 0; remaining--) {
    const foes = run.state.huntsV242.zones[zoneId].enemies.filter(enemy => enemy.hp > 0 && enemy.phase !== 'sealed' && distance(enemy, run.state) < radius)
      .sort((a, b) => distance(a, run.state) - distance(b, run.state));
    if (!foes.length) return;
    const enemy = foes[0], gap = distance(run.state, enemy), angle = Math.atan2(enemy.y - run.state.y, enemy.x - run.state.x);
    const error = Math.atan2(Math.sin(angle - run.state.heading), Math.cos(angle - run.state.heading));
    const closing = gap > enemy.radius + 75 && Math.abs(error) < .2, escaping = gap < enemy.radius + 25;
    const threat = foes.some(foe => foe.phase === 'windup' && foe.phaseTicks <= 6 && H.huntShapeContainsV242(H.huntAttackShapeV242(foe), run.state));
    run.step({ ...idle, throttle: escaping ? -1 : closing ? 1 : 0, steer: Math.abs(error) > .025 ? Math.sign(error) : 0,
      brake: !(closing || escaping), melee: Math.abs(error) < .35, ranged: Math.abs(error) < .2 && run.state.energy >= 76,
      dodge: threat && run.state.huntsV242.dodgeCooldown === 0 && run.state.energy >= 20 });
  }
  assert.fail('native commands defeat the nearby quarry');
}
function walk(run, points, combat = false) {
  for (const target of points) {
    let remaining = 15000;
    while (distance(run.state, target) > 46 && remaining-- > 0) {
      if (combat && run.state.tick % 60 === 0) clearNearQuarry(run);
      const desired = Math.atan2(target.y - run.state.y, target.x - run.state.x);
      const error = Math.atan2(Math.sin(desired - run.state.heading), Math.cos(desired - run.state.heading));
      const aligned = Math.abs(error) < .1;
      run.step({ ...idle, throttle: aligned ? 1 : 0, steer: Math.abs(error) > .025 ? Math.sign(error) : 0,
        brake: !aligned, boost: aligned && distance(run.state, target) > 200 });
    }
    assert.ok(remaining > 0, 'physical route reaches ' + JSON.stringify(target) + ' from ' + JSON.stringify({ x: run.state.x, y: run.state.y, log: run.state.log }));
    run.step({ ...idle, brake: true }, 50);
  }
}
function localWalk(run, target, combat = false) {
  const path = L.planInstanceRouteV241(run.state.instancesV241.activeZoneId, run.state, target);
  assert.ok(path.status === 'ready' || path.status === 'arrived', path.message);
  walk(run, path.points.slice(1), combat);
}
function returnToClan(run, entry) {
  const zone = I.instanceZoneV241(entry.zoneId), exit = zone.portals.find(portal => portal.kind === 'exit');
  const camp = zone.features.find(feature => feature.kind === 'rest');
  localWalk(run, camp, true); run.step({ ...idle, interact: true }); run.step(idle);
  assert.ok(run.state.instancesV241.restedZones.includes(camp.id), 'the hunter uses the native return camp');
  localWalk(run, exit, true); run.step({ ...idle, interact: true }); run.step(idle);
  assert.equal(run.state.instancesV241.activeZoneId, null);
  const hall = I.instanceEntrancesV241().find(item => item.kind === 'clan-hall' && item.region === entry.region);
  const home = N.planInstanceAwareTraversalV242(run.state, hall);
  assert.equal(home.status, 'ready', home.message); walk(run, home.points.slice(1));
  assert.equal(HC.huntReturnSecuredV242(run.state), true);
}
let recorded;
function physicalRun() {
  if (recorded) return recorded;
  const save = campaign(), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-real-discovery-243', 'lease-real-discovery-243', owner);
  const run = stream(baseline), entry = I.instanceEntranceV241('elite-glass-desert');
  const outbound = N.planInstanceAwareTraversalV242(run.state, entry);
  assert.equal(outbound.status, 'ready', outbound.message); walk(run, outbound.points.slice(1));
  run.step({ ...idle, interact: true }); run.step(idle);
  assert.equal(run.state.instancesV241.activeZoneId, entry.zoneId);
  const sites = D.huntDiscoverySitesV243(entry.zoneId);
  localWalk(run, sites[0]);
  run.step({ ...idle, interact: true }, 30);
  const examining = { ...checkpoint, sequence: 1, segments: clone(run.segments) }, examiningState = clone(run.state);
  assert.equal(examiningState.huntContentV243.study.ticks, 30);
  run.step(idle);
  assert.equal(run.state.huntContentV243.study, null);
  assert.deepEqual(run.state.huntContentV243.completedStages, []);
  run.step({ ...idle, interact: true }, 90); run.step(idle);
  const partial = { ...checkpoint, sequence: 2, segments: clone(run.segments) }, partialState = clone(run.state);
  assert.deepEqual(partialState.huntContentV243.completedStages, [sites[0].stageId]);
  // A separate physical return branch proves that partial evidence can be saved.
  const early = stream(baseline, { state: clone(run.state), segments: run.segments });
  returnToClan(early, entry);
  const partialReturned = { ...checkpoint, sequence: 3, segments: clone(early.segments) };
  for (const site of sites.slice(1)) {
    localWalk(run, site, true); clearNearQuarry(run);
    assert.equal(DI.huntContentInteractionForWorldV243(run.state)?.ready, true, JSON.stringify({ site: site.id,
      hint: DI.huntContentInteractionForWorldV243(run.state)?.reason, log: run.state.log,
      near: run.state.huntsV242.zones[entry.zoneId].enemies.filter(enemy => enemy.hp > 0 && distance(enemy, run.state) < 1500)
        .map(enemy => ({ id: enemy.id, phase: enemy.phase, gap: distance(enemy, run.state), home: enemy.home })) }));
    run.step({ ...idle, interact: true }, 90); run.step(idle);
    assert.ok(run.state.huntContentV243.completedStages.includes(site.stageId), site.label);
  }
  const contract = D.huntDiscoveryContractsV243().find(item => item.region === entry.region), target = contract.stages.find(stage => stage.kind === 'hunt').target;
  // Stop before the bodies, then use the real attack/dodge/movement inputs.
  const approach = { x: target.x - 400, y: target.y };
  localWalk(run, approach, true); clearNearQuarry(run, 900);
  assert.equal(D.huntContentContractViewsV243(run.state.huntContentV243, entry.region)[0].status, 'ready');
  const completeInside = { ...checkpoint, sequence: 4, segments: clone(run.segments) };
  returnToClan(run, entry);
  const returned = { ...checkpoint, sequence: 5, segments: clone(run.segments) };
  recorded = { save, baseline, examining, examiningState, partial, partialState, partialReturned, completeInside, returned, returnedState: clone(run.state), contract };
  return recorded;
}

test('V243 opt-in captures authoritative discovery progress while historical V242 outings keep their exact revision', () => {
  const save = campaign(), old = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false });
  const current = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  assert.equal(old.setup.huntsVersion, 242); assert.equal(old.setup.huntContentVersion, undefined);
  assert.equal(current.setup.huntContentVersion, 243); assert.equal(W.validTravelSetupV227(current.setup), true);
  assert.deepEqual(current.setup.huntContentSetupV243, { owner, completedStages: [], completedContracts: [] });
  assert.equal(C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { ...revisions, huntsVersion: undefined }), null);
  for (const broken of [{ ...current.setup, huntsVersion: undefined }, { ...current.setup, huntContentSetupV243: undefined },
    { ...old.setup, huntContentSetupV243: current.setup.huntContentSetupV243 }, { ...current.setup, huntContentVersion: 244 }])
    assert.equal(W.validTravelSetupV227(broken), false);
  const oldCp = C.newTraversalCheckpointV236(old, 'run-legacy-v242', 'lease-legacy-v242', owner);
  assert.equal(C.traversalBaselineMatchesV236(oldCp, save), true);
  assert.equal(C.resumeTraversalCheckpointV236(oldCp).state.huntContentV243, undefined);
  const forged = C.newTraversalCheckpointV236(current, 'run-forged-v243', 'lease-forged-v243', owner);
  forged.baseline.setup.huntContentSetupV243.completedStages.push('discovery-glass-desert-site-1');
  assert.equal(C.traversalBaselineMatchesV236(forged, save), false);
  assert.equal(C.planTraversalReturnV236(save, { ...forged, segments: [[0, 0, 0, 1]] }).accepted, false);
});

test('V243 a real expedition examines three clues, defeats its designated patrol and physically returns to the clan', context => {
  const { returnedState, contract, returned } = physicalRun();
  assert.ok(contract.stages.every(stage => returnedState.huntContentV243.completedStages.includes(stage.id)));
  assert.ok(returnedState.huntsV242.kills.filter(id => id.startsWith('elite-glass-desert-patrol-1-guard-')).length >= 2);
  assert.ok(returned.segments.some(segment => segment[2] & 128));
  assert.equal(returnedState.huntContentVersion, 243); assert.equal(HC.huntReturnSecuredV242(returnedState), true);
  context.diagnostic(JSON.stringify({ nativeExpedition: 'Forges → Désert de Verre → trois indices → patrouille → camp → clan',
    ticks: returnedState.tick, seconds: returnedState.tick / 60, distance: returnedState.distance, health: returnedState.health,
    kills: returnedState.huntsV242.kills, stages: returnedState.huntContentV243.completedStages, rested: returnedState.instancesV241.restedZones }));
});

test('V243 serialized checkpoints resume the exact examination, discoveries, enemies and physical return', () => {
  const { examining, examiningState, partial, partialState, returned, returnedState } = physicalRun();
  const db = memory(), empty = { ...examining, sequence: 0, segments: [] };
  assert.equal(C.writeTraversalCheckpointV236(empty, null, db).persisted, true);
  assert.equal(C.writeTraversalCheckpointV236(examining, empty, db).persisted, true);
  assert.deepEqual(C.resumeTraversalCheckpointV236(C.readTraversalCheckpointV236(db).checkpoint).state, examiningState);
  assert.deepEqual(C.resumeTraversalCheckpointV236(partial).state, partialState);
  assert.deepEqual(C.resumeTraversalCheckpointV236(returned).state, returnedState);
});

test('V243 a safe partial return preserves the clue without awarding the unfinished contract', () => {
  const { save, partialReturned, contract } = physicalRun(), settled = C.planTraversalReturnV236(save, partialReturned);
  assert.equal(settled.accepted, true, settled.lines.join('\n'));
  assert.deepEqual(settled.update.homeworldHuntContentV243.completedStages, [contract.stages[0].id]);
  assert.deepEqual(settled.update.homeworldHuntContentV243.completedContracts, []);
  assert.equal(settled.update.profile.clanMarks, save.profile.clanMarks);
  const next = C.createTraversalBaselineV236({ ...save, ...settled.update }, { modelId: 'foot', isMount: false }, revisions);
  const known = D.huntDiscoverySiteViewV243(stream(next).state.huntContentV243, D.huntDiscoverySiteV243(contract.stages[0].siteId));
  assert.equal(known.reported, true); assert.equal(known.completed, true);
});

test('V243 extraction inside the territory forfeits discoveries; the physical return rewards a completed contract once', () => {
  const { save, partial, completeInside, returned, contract } = physicalRun();
  for (const inside of [partial, completeInside]) {
    const rescue = C.planTraversalReturnV236(save, inside); assert.equal(rescue.accepted, true);
    assert.deepEqual(rescue.update.homeworldHuntContentV243.completedStages, []);
    assert.deepEqual(rescue.update.homeworldHuntContentV243.completedContracts, []);
    assert.equal(rescue.update.profile.clanMarks, save.profile.clanMarks);
  }
  const settled = C.planTraversalReturnV236(save, returned); assert.equal(settled.accepted, true, settled.lines.join('\n'));
  assert.deepEqual(settled.update.homeworldHuntContentV243.completedContracts, [contract.id]);
  assert.equal(settled.update.profile.clanMarks - save.profile.clanMarks, contract.reward.marks);
  for (const [material, amount] of Object.entries(contract.reward.materials)) assert.ok(settled.update.homeworldWildsV229.materials[material] >= amount);
  const combined = { ...save, ...settled.update }, db = memory();
  assert.equal(C.planTraversalReturnV236(combined, returned).update, null);
  assert.equal(S.writeSaveWithStatus(combined, db).persisted, true);
  const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldHuntContentV243, combined.homeworldHuntContentV243);
  assert.equal(C.planTraversalReturnV236(loaded, returned).update, null);
});

test('V243 campaign normalization refuses foreign, invented and out-of-order discovery evidence', () => {
  const save = campaign(), progress = { version: 243, owner, settledRuns: ['run-normalize-243'], completedStages: ['discovery-glass-desert-site-1'], completedContracts: [] };
  assert.deepEqual(S.normalizeSave({ ...save, homeworldHuntContentV243: progress }).homeworldHuntContentV243, progress);
  for (const broken of [{ ...progress, owner: 'another-campaign' }, { ...progress, version: 242 },
    { ...progress, completedStages: ['invented'] }, { ...progress, completedStages: ['discovery-glass-desert-site-3'] },
    { ...progress, completedContracts: ['discovery-glass-desert'] }, { ...progress, settledRuns: ['!bad'] }])
    assert.equal(S.normalizeSave({ ...save, homeworldHuntContentV243: broken }).homeworldHuntContentV243, undefined);
});

function localFixture(region = 'first-city-ruins') {
  const baseline = C.createTraversalBaselineV236(campaign(region), { modelId: 'foot', isMount: false }, revisions);
  let state = stream(baseline).state;
  const entry = I.instanceEntranceV241('elite-' + region);
  state = { ...state, x: entry.x, y: entry.y, elevation: 0 };
  state = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
  state = W.stepOpenWorldV225(state, idle).state;
  assert.equal(state.instancesV241.activeZoneId, entry.zoneId);
  return state;
}

test('V243 the HUD advertises the same nearby interaction that E actually performs', () => {
  let state = localFixture();
  const zone = I.instanceZoneV241(state.instancesV241.activeZoneId), site = D.huntDiscoverySitesV243(zone.id)[1];
  const feature = zone.features.find(item => item.id === zone.id + '-record-4');
  const gap = distance(feature, site), offset = 60;
  state = { ...state, x: feature.x + (site.x - feature.x) / gap * offset, y: feature.y + (site.y - feature.y) / gap * offset, speed: 0 };
  assert.ok(distance(state, site) > 120 && distance(state, site) < 240);
  assert.ok(DI.huntContentInteractionForWorldV243(state));
  assert.equal(I.instanceInteractionV241(state)?.feature?.id, feature.id);
  assert.equal(DI.huntContentHintForWorldV243(state), null, 'the distant clue cannot cover the feature HUD');
  state = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
  assert.ok(state.instancesV241.recordedFeatures.includes(feature.id));
  assert.deepEqual(state.huntContentV243.completedStages, []);
});

test('V243 native E examination is interrupted by F and attacks, and consumes no old feature action', () => {
  let state = localFixture('glass-desert');
  const site = D.huntDiscoverySitesV243(state.instancesV241.activeZoneId)[0];
  state = { ...state, x: site.x - 42, y: site.y, speed: 0 };
  for (let tick = 0; tick < 10; tick++) state = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
  assert.equal(state.huntContentV243.study.ticks, 10);
  state = W.stepOpenWorldV225(state, { ...idle, interact: true, toggleMobility: true }).state;
  assert.equal(state.huntContentV243.study, null);
  state = W.stepOpenWorldV225(state, idle).state;
  state = W.stepOpenWorldV225(state, { ...idle, interact: true }).state;
  assert.equal(state.huntContentV243.study.ticks, 1);
  state = W.stepOpenWorldV225(state, { ...idle, interact: true, melee: true }).state;
  assert.equal(state.huntContentV243.study, null);
  assert.deepEqual(state.huntContentV243.completedStages, []);
  assert.deepEqual(state.instancesV241.recordedFeatures, []);
});

test('V243 parked cover agrees for combat hazards, field examinations and old rest interactions', () => {
  const state = localFixture('glass-desert'), zoneId = state.instancesV241.activeZoneId;
  const rest = I.instanceZoneV241(zoneId).features.find(feature => feature.kind === 'rest');
  state.x = rest.x; state.y = rest.y;
  const origin = { x: state.x - 140, y: state.y }, zone = state.huntsV242.zones[zoneId];
  zone.regionalCombatV243.hazards = [{ id: 'cover-test', enemyId: 'cover-source', zoneId, label: 'Danger de recette', kind: 'pool',
    shape: { kind: 'disc', center: { x: state.x, y: state.y }, radius: 300 }, origin, phase: 'warning', remaining: 90, total: 180,
    warningTicks: 90, activeTicks: 90, damage: 5, pulseEvery: 30, pulseIn: 0, hit: false }];
  state.instancesV241.returnPoint.transportEntered = true;
  state.mobilityV238.parked = { x: state.x - 70, y: state.y, heading: 0, approach: { x: state.x, y: state.y },
    energy: 100, heat: 0, condition: 100, overheated: false, hitCooldown: 0 };
  assert.equal(DI.huntContentContextV243(state).dangerous, false);
  assert.equal(I.instanceInteractionV241(state)?.ready, true);
  state.mobilityV238.parked = null;
  assert.equal(DI.huntContentContextV243(state).dangerous, true);
  assert.match(I.instanceInteractionV241(state).reason, /attaque annoncée/);
});
