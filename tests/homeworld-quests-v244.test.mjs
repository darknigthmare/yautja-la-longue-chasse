import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const Q = loader.load('app/game/systems/homeworldQuestsV244.ts');
const { HOMEWORLD_QUESTS_V244: catalogue, regionalQuestByIdV244: byId, regionalQuestsForV244: forRegion } = loader.load('app/game/systems/homeworldQuestCatalogueV244.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const HC = loader.load('app/game/systems/homeworldHuntCampaignV242.ts');
const D = loader.load('app/game/systems/homeworldHuntDiscoveryV243.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const L = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const S = loader.load('app/game/save.ts');
const { HOMEWORLD_REGION_IDS_V68: regions } = loader.load('app/game/systems/homeworldRegionsV68.ts');
const owner = '2026-12-05T13:44:00.000Z';
const revisions = { roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242, huntContentVersion: 243, questVersion: 244 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const hold = { ...idle, interact: true };
const clone = value => JSON.parse(JSON.stringify(value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const first = () => byId('ash-marches-q01');
const setup = (progress = {}, completed = []) => ({ owner, progress, completed });
const ticksFor = activity => ({ inspect: 90, observe: 180, recover: 120, return: 60 })[activity];
function progressTo(quest, stage, choice = 0) {
  return { stage, choices: Object.fromEntries(quest.stages.slice(0, stage).filter(act => act.activity === 'choose').map(act => [act.id, act.choices[choice].id])) };
}
function prerequisitesFor(quest, progress = {}) {
  for (const id of quest.prerequisites) { const prior = byId(id); prerequisitesFor(prior, progress); progress[id] = progressTo(prior, prior.stages.length); }
  return progress;
}
function campaign() {
  const save = S.defaultSave(owner);
  save.profile.rankId = save.profile.acquiredRankIdV166 = 'elite'; save.profile.honor = 1000;
  save.homeworldHuntsV242 = H.emptyHuntsCampaignV242(owner);
  save.homeworldHuntsV242.completedContracts = regions.flatMap(region => [`cave-${region}-survey`, `cave-${region}-guardian`]);
  save.homeworldHuntsV242.claimedRewards = [...save.homeworldHuntsV242.completedContracts];
  return save;
}
function world(questSetup = setup()) {
  const baseline = C.createTraversalBaselineV236(campaign(), { modelId: 'foot', isMount: false }, revisions);
  return W.createOpenWorldV225('foot', { ...baseline.setup, questSetupV244: questSetup, expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
}
/** Local fixtures position the hunter at a known, native point. The separate
 * expedition below proves the full path and command replay from departure. */
function atSite(state, site) {
  const next = clone(state);
  next.x = site.x; next.y = site.y; next.speed = 0; next.elevation = 0;
  next.instancesV241.activeZoneId = site.zoneId;
  const entrance = site.zoneId && I.instanceEntrancesV241({ huntsVersion: 242 }).find(item => item.zoneId === site.zoneId
    || item.kind === 'cave' && item.region === site.regionId);
  next.instancesV241.returnPoint = entrance ? { x: entrance.x, y: entrance.y, heading: 0, elevation: 0, entranceId: entrance.id } : null;
  return next;
}
function act(state, input = idle, ticks = 1) {
  let current = state;
  for (let tick = 0; tick < ticks; tick++) current = W.stepOpenWorldV225(current, input).state;
  return current;
}
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }

test('V244 supplies twenty distinct stories per region, with real acts, exclusive decisions and valid chapter dependencies', () => {
  assert.equal(catalogue.length, 200);
  assert.equal(new Set(catalogue.map(q => q.id)).size, catalogue.length);
  for (const region of regions) {
    const quests = forRegion(region); assert.equal(quests.length, 20, region);
    assert.deepEqual(quests.map(q => q.number), Array.from({ length: 20 }, (_, i) => i + 1));
    for (const quest of quests) {
      assert.equal(quest.id, region + '-q' + String(quest.number).padStart(2, '0'));
      assert.ok(quest.stages.length >= 5 && quest.stages.length <= 8, quest.id);
      assert.ok(['inspect', 'observe', 'recover'].includes(quest.stages[0].activity), quest.id);
      assert.equal(quest.stages.at(-1).activity, 'return'); assert.equal(quest.stages.at(-1).location, 'hall');
      assert.ok(Number.isInteger(quest.reward.marks) && quest.reward.marks >= 25 && quest.reward.marks <= 90, quest.id);
      assert.equal(quest.culture.status, 'original-compatible');
      assert.equal(new Set(quest.stages.map(stage => stage.id)).size, quest.stages.length);
      const choices = quest.stages.filter(stage => stage.activity === 'choose'); assert.ok(choices.length, quest.id);
      for (const [index, stage] of quest.stages.entries()) {
        assert.ok(stage.title.trim() && stage.objective.trim() && stage.revelation.trim(), quest.id + ':' + stage.id);
        assert.ok(['inspect', 'observe', 'recover', 'hunt', 'choose', 'return'].includes(stage.activity), quest.id);
        assert.ok(['surface', 'upper', 'deep', 'elite', 'hall'].includes(stage.location), quest.id);
        if (stage.activity === 'hunt') assert.ok(['upper', 'deep', 'elite'].includes(stage.location), quest.id);
        if (stage.activity !== 'choose') continue;
        assert.equal(stage.choices.length, 2, quest.id); assert.equal(new Set(stage.choices.map(c => c.id)).size, 2);
        assert.ok(index + 1 < quest.stages.length - 1 && quest.stages[index + 1].activity !== 'choose', quest.id);
        assert.equal(new Set(stage.choices.map(c => c.nextActivity)).size, 2, quest.id);
        for (const choice of stage.choices) {
          assert.ok(choice.flag && choice.nextObjective && choice.consequence, quest.id);
          assert.ok(['inspect', 'observe', 'recover', 'hunt'].includes(choice.nextActivity), quest.id);
          if (choice.nextActivity === 'hunt') assert.ok(['upper', 'deep', 'elite'].includes(quest.stages[index + 1].location), quest.id);
        }
      }
      const ancestors = new Set();
      const visit = q => { for (const id of q.prerequisites) {
        assert.ok(!ancestors.has(id), 'cycle in ' + quest.id); ancestors.add(id);
        const prior = byId(id); assert.ok(prior && prior.regionId === region && prior.number < quest.number, quest.id); visit(prior);
      } };
      visit(quest);
    }
  }
});

test('V244 every act has a supported physical destination, all initial sites are distinct, and twenty hall returns fit clear of portals', () => {
  const localSites = new Map(), surfaceSites = new Map(), surfaceWorld = world();
  for (const region of regions) {
    const initial = forRegion(region).map(quest => Q.questStageSiteV244(quest));
    for (const [i, site] of initial.entries()) for (const other of initial.slice(i + 1))
      if (site.zoneId === other.zoneId) assert.ok(distance(site, other) >= 210, site.questId + ' overlaps ' + other.questId);
    for (const quest of forRegion(region)) for (let index = 0; index < quest.stages.length; index++) {
      const progress = progressTo(quest, index), site = Q.questStageSiteV244(quest, progress);
      assert.equal(site.questId, quest.id); assert.equal(site.stageId, quest.stages[index].id); assert.equal(site.regionId, region);
      if (site.zoneId) {
        const zone = I.instanceZoneV241(site.zoneId); assert.ok(zone, site.id);
        assert.equal(I.instanceCollisionV241(zone, site, 45), false, site.id);
        assert.ok([...zone.portals, ...zone.features].every(feature => distance(site, feature) >= 240), site.id);
        const list = localSites.get(zone.id) ?? new Map(); list.set(`${site.x},${site.y}`, site); localSites.set(zone.id, list);
        if (zone.kind === 'elite-wilds') {
          const elite = E.eliteZoneV242(zone.id); assert.equal(E.eliteRouteAccessV242(elite, site, 'foot', 45).blocked, false);
          assert.equal(E.eliteTerrainAtV242(elite, site, 0).damage, 0);
        }
      } else {
        assert.equal(T.terrainRegionV231(site), region); assert.equal(R.roadNetworkCollisionV237(site, 45, 'foot'), false);
        assert.equal(W.openCollisionV225(site, 45, surfaceWorld), false, site.id + ' clears the assembled exterior buildings');
        surfaceSites.set(`${site.x},${site.y}`, site);
        for (let turn = 0; turn < 8; turn++) assert.equal(T.terrainRegionV231({ x: site.x + Math.cos(turn * Math.PI / 4) * 105,
          y: site.y + Math.sin(turn * Math.PI / 4) * 105 }), region, site.id + ' keeps its interaction radius inside the region');
        assert.equal(R.sampleRoadTerrainV237(site).damage, 0);
        assert.ok(I.instanceEntrancesV241({ huntsVersion: 242 }).every(entry => distance(entry, site) >= 340 && distance(entry.approach, site) >= 250));
      }
    }
    // Independent of the authored number of acts, the twenty actual returns
    // keep their separate reception points without covering the entrance.
    const hallPoints = forRegion(region).map(quest => Q.questStageSiteV244(quest, progressTo(quest, quest.stages.length - 1)));
    assert.equal(new Set(hallPoints.map(site => `${site.x},${site.y}`)).size, 20, region);
  }
  for (const [zoneId, sites] of localSites) {
    const zone = I.instanceZoneV241(zoneId);
    for (const site of sites.values()) {
      const path = L.planInstanceRouteV241(zoneId, zone.spawn, site);
      assert.ok(path.status === 'ready' || path.status === 'arrived', site.id + ': ' + path.message);
      for (let i = 1; i < path.points.length; i++) assert.equal(I.instanceCollisionV241(zone, path.points[i], 10, path.points[i - 1]), false, site.id);
    }
  }
  for (const site of surfaceSites.values()) {
    const path = N.planInstanceAwareTraversalV242(surfaceWorld, site);
    assert.ok(path.status === 'ready' || path.status === 'arrived', site.id + ': ' + path.message);
  }
});

test('V244 starts only new opted-in outings and rejects malformed, foreign or historically incompatible inputs', () => {
  const save = campaign(), old = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { ...revisions, questVersion: undefined });
  const current = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  assert.equal(old.setup.questVersion, undefined); assert.equal(current.setup.questVersion, 244);
  assert.deepEqual(current.setup.questSetupV244, setup()); assert.equal(W.validTravelSetupV227(current.setup), true);
  assert.equal(C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { ...revisions, huntsVersion: undefined }), null);
  for (const broken of [{ ...current.setup, huntsVersion: undefined }, { ...current.setup, questSetupV244: undefined },
    { ...old.setup, questSetupV244: setup() }, { ...current.setup, questVersion: 245 }]) assert.equal(W.validTravelSetupV227(broken), false);
  const choiceOne = W.encodeTravelInputV227([], { ...idle, questChoice: 1 }), choiceTwo = W.encodeTravelInputV227([], { ...idle, questChoice: 2 });
  assert.equal(choiceOne[0][2], 1024); assert.equal(choiceTwo[0][2], 2048);
  assert.equal(W.validTravelSegmentsV227(choiceOne, old.setup), false); assert.equal(W.validTravelSegmentsV227(choiceTwo, old.setup), false);
  assert.equal(W.validTravelSegmentsV227(choiceOne, current.setup), true); assert.equal(W.validTravelSegmentsV227(choiceTwo, current.setup), true);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 3072, 1]], current.setup), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 56, 1]], current.setup), false);
  const oldCheckpoint = C.newTraversalCheckpointV236(old, 'run-old-story-244', 'lease-old-story-244', owner);
  oldCheckpoint.segments = [[0, 0, 0, 1]];
  assert.equal(C.traversalBaselineMatchesV236(oldCheckpoint, save), true);
  assert.equal(C.resumeTraversalCheckpointV236(oldCheckpoint).state.questsV244, undefined);
  assert.deepEqual(Q.questJournalV244(C.resumeTraversalCheckpointV236(oldCheckpoint).state), []);
  const forged = C.newTraversalCheckpointV236(current, 'run-forged-story-244', 'lease-forged-story-244', owner);
  forged.segments = [[0, 0, 0, 1]]; forged.baseline.setup.questSetupV244.progress[first().id] = progressTo(first(), 1);
  assert.equal(C.traversalBaselineMatchesV236(forged, save), false);
  assert.equal(C.planTraversalReturnV236(save, forged).accepted, false);
});

test('V244 discovery requires a stationary held action and a release prevents one E from consuming subsequent acts', () => {
  const quest = first(), site = Q.questStageSiteV244(quest);
  let state = atSite(world(), site);
  assert.deepEqual(Q.questJournalV244(state), []);
  state = act(state, idle, 5); assert.deepEqual(state.questsV244.progress, {});
  state = act(state, hold, 30); assert.equal(state.questsV244.progress[quest.id].stage, 0);
  assert.equal(state.questsV244.study.ticks, 30); assert.equal(Q.questJournalV244(state).length, 1);
  state = act(state, idle); assert.equal(state.questsV244.study, null);
  state = act(state, { ...hold, throttle: 1 }, 5); assert.equal(state.questsV244.study, null);
  state = atSite(state, site); state = act(state, hold, 89); assert.equal(state.questsV244.progress[quest.id].stage, 0);
  state = act(state, hold); assert.equal(state.questsV244.progress[quest.id].stage, 1);
  const nextSite = Q.questStageSiteV244(quest, state.questsV244.progress[quest.id]);
  state = atSite(state, nextSite); state = act(state, hold, 200);
  assert.equal(state.questsV244.progress[quest.id].stage, 1); assert.equal(state.questsV244.study, null);
  state = act(state, idle); assert.equal(state.questsV244.releaseRequired, false);
  // Every earlier target stops authorizing the next act after its progression.
  state = atSite(state, site); state = act(state, hold, 200); assert.equal(state.questsV244.progress[quest.id].stage, 1);
});

test('V244 danger, movement, damage and an unavailable elite authorization cannot validate field work', () => {
  const quest = first(), site = Q.questStageSiteV244(quest);
  let state = atSite(world(), site); state = act(state, hold, 20);
  state.x += 5; state = act(state, hold); assert.equal(state.questsV244.study, null);
  state = atSite(state, site); state = act(state, hold, 20);
  state.health -= 1; state = act(state, hold); assert.equal(state.questsV244.study, null);
  const enemy = Object.values(state.enemies)[0]; enemy.x = state.x + 150; enemy.y = state.y; enemy.phase = 'attack'; enemy.hp = 100;
  assert.equal(Q.questInteractionForWorldV244(state).ready, false);
  assert.match(Q.questInteractionForWorldV244(state).reason, /menace/);
  Q.stepQuestsForWorldV244(state, hold, []); assert.equal(state.questsV244.study, null); assert.equal(state.questsV244.progress[quest.id].stage, 0);
  state.health = 0; Q.stepQuestsForWorldV244(state, hold, []); assert.equal(state.questsV244.progress[quest.id].stage, 0);
  const elite = catalogue.find(q => q.tier === 'elite'), eliteSite = Q.questStageSiteV244(elite);
  state = atSite(world(setup(prerequisitesFor(elite))), eliteSite);
  assert.ok(Q.questSitesForWorldV244(state).some(s => s.questId === elite.id));
  state.huntsV242.progression = { rankId: 'young-blood', expeditions: [], completedContracts: [] };
  assert.equal(Q.questSitesForWorldV244(state).some(s => s.questId === elite.id), false);
});

test('V244 an E hold that completed a story act cannot also open a portal or validate a V243 clue', () => {
  const quest = first(), origin = Q.questStageSiteV244(quest);
  let state = act(atSite(world(), origin), hold, 90);
  assert.equal(state.questsV244.progress[quest.id].stage, 1); assert.equal(state.questsV244.releaseRequired, true);
  const entry = I.instanceEntrancesV241({ huntsVersion: 242 }).find(item => item.kind === 'cave' && item.region === quest.regionId);
  state.x = entry.x; state.y = entry.y; state.speed = 0;
  // Even a fresh portal edge must not take a hold still owned by the story.
  state.instancesV241.interactHeld = false;
  state = act(state, hold, 30); assert.equal(state.instancesV241.activeZoneId, null);
  assert.equal(state.questsV244.progress[quest.id].stage, 1);
  state = act(state, idle); state = act(state, hold); assert.equal(state.instancesV241.activeZoneId, entry.zoneId);
  const eliteSite = D.huntDiscoverySitesV243('elite-glass-desert')[0];
  state = atSite(state, { ...eliteSite, zoneId: 'elite-glass-desert', regionId: 'glass-desert' });
  state.questsV244.releaseRequired = true;
  state = act(state, hold, 120);
  assert.equal(state.huntContentV243.completedStages.includes(eliteSite.stageId), false);
  assert.equal(state.huntContentV243.study, null);
  state = act(state, idle); state = act(state, hold, 90);
  assert.ok(state.huntContentV243.completedStages.includes(eliteSite.stageId));
});

test('V244 each choice requires its local act, changes exactly the next action and persists a mutually exclusive flag', () => {
  for (const quest of catalogue) {
    for (const [index, stage] of quest.stages.entries()) {
      if (stage.activity !== 'choose') continue;
      for (let selection = 0; selection < stage.choices.length; selection++) {
        const prior = progressTo(quest, index), progress = { ...prerequisitesFor(quest), [quest.id]: prior };
        let state = world(setup(progress));
        const site = Q.questStageSiteV244(quest, prior);
        state = atSite(state, site); state.x += 130;
        Q.stepQuestsForWorldV244(state, { ...idle, questChoice: selection + 1 }, []);
        assert.equal(state.questsV244.progress[quest.id].stage, index, quest.id);
        state = atSite(state, site); Q.stepQuestsForWorldV244(state, idle, []);
        assert.equal(Q.questInteractionForWorldV244(state).ready, true, quest.id);
        Q.stepQuestsForWorldV244(state, { ...idle, questChoice: selection + 1 }, []);
        const advanced = state.questsV244.progress[quest.id], chosen = stage.choices[selection];
        assert.equal(advanced.stage, index + 1); assert.equal(advanced.choices[stage.id], chosen.id);
        const next = Q.effectiveQuestStageV244(quest, advanced);
        assert.equal(next.activity, chosen.nextActivity); assert.equal(next.objective, chosen.nextObjective);
        const nextSite = Q.questStageSiteV244(quest, advanced); assert.equal(nextSite.activity, chosen.nextActivity);
        if (next.activity === 'hunt') {
          const local = I.instanceZoneV241(nextSite.zoneId);
          assert.ok(local && ['cave', 'elite-wilds'].includes(local.kind), quest.id);
          assert.equal(I.instanceCollisionV241(local, nextSite, 25), false, quest.id);
          assert.ok(distance(local.spawn, nextSite) >= 325, quest.id);
          const combatState = act(atSite(state, nextSite), idle);
          const quarry = combatState.huntsV242.zones[local.id].enemies.find(enemy => enemy.id === Q.questEnemyIdV244(nextSite));
          assert.ok(quarry && quarry.hp > 0 && quarry.role === 'guard', quest.id);
          assert.equal(combatState.questsV244.progress[quest.id].stage, index + 1, quest.id);
        }
        assert.ok(Q.questFlagsV244(quest, advanced).includes(chosen.flag));
        assert.equal(Q.questFlagsV244(quest, advanced).includes(stage.choices[1 - selection].flag), false);
        assert.deepEqual(Q.effectiveQuestStageV244(quest, { ...advanced, stage: index + 2 }), quest.stages[index + 2]);
        assert.deepEqual(Q.effectiveQuestStageV244(quest, { ...advanced, stage: quest.stages.length - 1 }), quest.stages.at(-1));
        assert.equal(Q.validQuestSetupV244({ ...state.questsV244.setup, progress: state.questsV244.progress }), true, quest.id);
      }
    }
  }
});

test('V244 unfinished chapters stay hidden, while a field-completed chapter opens its sequel during the same outing', () => {
  const firstQuest = first(), sequel = byId('ash-marches-q02'), sequelSite = Q.questStageSiteV244(sequel);
  let state = atSite(world(), sequelSite);
  assert.equal(Q.questSitesForWorldV244(state).some(site => site.questId === sequel.id), false);
  assert.deepEqual(Q.questJournalV244(state), []);
  const prior = progressTo(firstQuest, firstQuest.stages.length - 1);
  state = atSite(world(), Q.questStageSiteV244(firstQuest, prior));
  state.questsV244.progress = { [firstQuest.id]: prior };
  state = act(state, hold, 60); assert.equal(state.questsV244.progress[firstQuest.id].stage, firstQuest.stages.length);
  assert.deepEqual(state.questsV244.setup.completed, []);
  state = atSite(state, sequelSite); state = act(state, idle);
  assert.ok(Q.questSitesForWorldV244(state).some(site => site.questId === sequel.id));
  state = act(state, hold, ticksFor(sequel.stages[0].activity));
  assert.equal(state.questsV244.progress[sequel.id].stage, 1);
  const returned = Q.settleQuestsV244(undefined, owner, 'run-same-outing-chapters', state.questsV244, { health: 100, returned: true });
  assert.ok(returned); assert.deepEqual(returned.state.completed, [firstQuest.id]);
  assert.equal(returned.state.progress[sequel.id].stage, 1); assert.equal(returned.marksDelta, firstQuest.reward.marks);
});

test('V244 normalization and settlement preserve partial choices, award once, and discard unreported death/rescue progress', () => {
  const quest = first(), choiceIndex = quest.stages.findIndex(stage => stage.activity === 'choose');
  const initial = Q.createQuestsV244(setup()); initial.progress = { [quest.id]: progressTo(quest, choiceIndex + 1, 1) };
  const partial = Q.settleQuestsV244(undefined, owner, 'run-partial-story-244', initial, { health: 72, returned: true });
  assert.ok(partial); assert.equal(partial.marksDelta, 0);
  assert.deepEqual(partial.state.progress, initial.progress); assert.deepEqual(partial.state.completed, []);
  const save = { ...campaign(), homeworldQuestsV244: partial.state }, db = memory();
  assert.equal(S.writeSaveWithStatus(save, db).persisted, true);
  const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldQuestsV244, partial.state);
  assert.deepEqual(Q.questSetupFromSaveV244(loaded), { owner, progress: initial.progress, completed: [] });
  const resumed = Q.createQuestsV244(Q.questSetupFromSaveV244(loaded)); resumed.progress[quest.id] = progressTo(quest, quest.stages.length, 1);
  for (const outcome of [{ health: 0, returned: true }, { health: 100, returned: false }]) {
    const rescued = Q.settleQuestsV244(partial.state, owner, 'run-rescue-story-244', resumed, outcome);
    assert.equal(rescued.marksDelta, 0); assert.deepEqual(rescued.state.progress, partial.state.progress); assert.deepEqual(rescued.state.completed, []);
  }
  const complete = Q.settleQuestsV244(partial.state, owner, 'run-complete-story-244', resumed, { health: 81, returned: true });
  assert.equal(complete.marksDelta, quest.reward.marks); assert.deepEqual(complete.state.completed, [quest.id]);
  const duplicate = Q.settleQuestsV244(complete.state, owner, 'run-complete-story-244', resumed, { health: 81, returned: true });
  assert.equal(duplicate.marksDelta, 0); assert.deepEqual(duplicate.state, complete.state);
  for (const invalid of [{ ...partial.state, owner: 'foreign' }, { ...partial.state, version: 243 }, { ...partial.state, settledRuns: ['!bad'] },
    { ...partial.state, progress: { unknown: { stage: 0, choices: {} } } }, { ...partial.state, completed: [quest.id] },
    { ...partial.state, progress: { [quest.id]: { stage: 1, choices: { [quest.stages[choiceIndex].id]: 'b' } } } },
    { ...partial.state, progress: { [quest.id]: { stage: choiceIndex + 1, choices: {} } } },
    { ...partial.state, progress: { 'ash-marches-q02': { stage: 0, choices: {} } } }])
    assert.equal(S.normalizeSave({ ...save, homeworldQuestsV244: invalid }).homeworldQuestsV244, undefined);
  assert.equal(Q.settleQuestsV244(partial.state, owner, 'run-wrong-baseline-244', initial, { health: 100, returned: true }), null);
});

function stream(baseline, restored) {
  let state = restored?.state ?? W.createOpenWorldV225(baseline.modelId, { ...baseline.setup, isMount: baseline.isMount,
    energy: baseline.energy, condition: baseline.condition, convoy: baseline.setup.convoy ?? undefined,
    expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
  const segments = clone(restored?.segments ?? []), events = [];
  return { get state() { return state; }, segments, events, step(input = idle, ticks = 1) {
    for (let tick = 0; tick < ticks; tick++) {
      assert.equal(W.recordTravelInputV231(segments, input, state.tick).recorded, true);
      const result = W.stepOpenWorldV225(state, input, baseline.levels); state = result.state; events.push(...result.events);
      assert.ok(state.health > 0, `physical V244 outing survives: ${state.log}`);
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
function localWalk(run, target) {
  const path = L.planInstanceRouteV241(run.state.instancesV241.activeZoneId, run.state, target);
  assert.ok(path.status === 'ready' || path.status === 'arrived', path.message); walk(run, path.points.slice(1), true);
}
function crossPortal(run, portal) {
  localWalk(run, portal); clearNearQuarry(run); run.step(idle);
  assert.equal(I.instanceInteractionV241(run.state)?.ready, true, I.instanceInteractionV241(run.state)?.reason);
  run.step(hold); run.step(idle);
}
function travelTo(run, site) {
  for (let transitions = 0; transitions < 8; transitions++) {
    const zone = I.activeInstanceZoneV241(run.state);
    if ((zone?.id ?? null) === site.zoneId) {
      if (zone) localWalk(run, site);
      else { const path = N.planInstanceAwareTraversalV242(run.state, site); assert.ok(['ready', 'arrived'].includes(path.status), path.message); walk(run, path.points.slice(1)); }
      return;
    }
    if (zone) {
      const portal = zone.portals.find(item => item.targetZoneId === site.zoneId)
        ?? zone.portals.find(item => item.kind === 'exit') ?? zone.portals.find(item => item.targetZoneId?.endsWith('-upper'));
      assert.ok(portal, 'return connection for ' + zone.id); crossPortal(run, portal); continue;
    }
    const entry = I.instanceEntrancesV241({ huntsVersion: 242 }).find(item => item.zoneId === site.zoneId)
      ?? I.instanceEntrancesV241({ huntsVersion: 242 }).find(item => item.kind === 'cave' && item.region === site.regionId);
    assert.ok(entry, 'entry for ' + site.zoneId);
    const path = N.planInstanceAwareTraversalV242(run.state, entry); assert.ok(['ready', 'arrived'].includes(path.status), path.message);
    walk(run, path.points.slice(1)); run.step(idle);
    assert.equal(I.instanceInteractionV241(run.state)?.ready, true, I.instanceInteractionV241(run.state)?.reason);
    run.step(hold); run.step(idle); assert.equal(run.state.instancesV241.activeZoneId, entry.zoneId);
  }
  assert.fail('quest destination can be reached through native thresholds');
}

test('V244 a fresh native quarry is required for a hunt, even after ordinary enemies died, and its kill does not pay an old contract', () => {
  const quest = catalogue.find(q => q.stages.some((stage, index) => stage.activity === 'choose'
    && stage.choices.some(c => c.nextActivity === 'hunt') && ['upper', 'deep'].includes(q.stages[index + 1].location)));
  const choiceIndex = quest.stages.findIndex(stage => stage.activity === 'choose' && stage.choices.some(c => c.nextActivity === 'hunt'));
  const choice = quest.stages[choiceIndex].choices.findIndex(c => c.nextActivity === 'hunt'), stage = choiceIndex + 1;
  const prior = progressTo(quest, stage, choice), progress = { ...prerequisitesFor(quest), [quest.id]: prior };
  let state = world(setup(progress)); const site = Q.questStageSiteV244(quest, prior);
  state = atSite(state, site); state.x -= 100; state = act(state, idle);
  const id = Q.questEnemyIdV244(site), zone = state.huntsV242.zones[site.zoneId], enemy = zone.enemies.find(item => item.id === id);
  assert.ok(enemy && enemy.hp > 0); assert.equal(enemy.role, 'guard');
  assert.equal(enemy.artId, quest.regionId + '-guard'); assert.equal(state.questsV244.progress[quest.id].stage, stage);
  // This fixture represents pre-existing deaths before a new objective starts.
  // Only the designated new enemy is then fought through the actual commands.
  for (const normal of zone.enemies.filter(item => !item.id.includes('-quest-'))) {
    normal.hp = 0; normal.phase = 'down'; state.huntsV242.kills.push(normal.id);
  }
  state = act(state, idle); assert.equal(state.questsV244.progress[quest.id].stage, stage);
  const baseline = C.createTraversalBaselineV236(campaign(), { modelId: 'foot', isMount: false }, revisions), run = stream(baseline, { state });
  const before = H.settleHuntsV242(undefined, owner, 'run-before-quarry-244', run.state.huntsV242, { health: 100, returned: true });
  clearNearQuarry(run, 900);
  assert.ok(run.state.huntsV242.kills.includes(id)); assert.equal(run.state.questsV244.progress[quest.id].stage, stage + 1);
  const after = H.settleHuntsV242(undefined, owner, 'run-after-quarry-244', run.state.huntsV242, { health: 100, returned: true });
  assert.equal(after.honorDelta, before.honorDelta); assert.equal(after.marksDelta, before.marksDelta);
  assert.deepEqual(after.materials, before.materials); assert.equal(run.state.takes.length, 0);
  run.step(idle); assert.equal(run.state.huntsV242.zones[site.zoneId].enemies.some(item => item.id === id), false, 'completed quarry is retired without respawning');
  assert.equal(Q.questEnemySpawnsForWorldV244(run.state).some(item => item.id === id), false);
});

let recorded;
function physicalRun() {
  if (recorded) return recorded;
  const save = campaign(), quest = first(), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-real-story-244', 'lease-real-story-244', owner), run = stream(baseline);
  let examining, examiningState, chosen, chosenState, inside;
  for (let index = 0; index < quest.stages.length; index++) {
    const current = run.state.questsV244.progress[quest.id], stage = Q.effectiveQuestStageV244(quest, current), site = Q.questStageSiteV244(quest, current);
    travelTo(run, site); clearNearQuarry(run); run.step(idle);
    const interaction = Q.questInteractionForWorldV244(run.state);
    assert.equal(interaction?.site.questId, quest.id, JSON.stringify({ index, site, position: { x: run.state.x, y: run.state.y },
      zone: run.state.instancesV241.activeZoneId, region: T.terrainRegionV231(run.state), progress: run.state.questsV244.progress, log: run.state.log }));
    assert.equal(interaction.ready, true, interaction.reason);
    if (index === 0) {
      run.step(hold, 30); examining = { ...checkpoint, sequence: 1, segments: clone(run.segments) }; examiningState = clone(run.state);
      assert.equal(examiningState.questsV244.study.ticks, 30); run.step(idle); assert.equal(run.state.questsV244.study, null);
    }
    if (stage.activity === 'choose') {
      run.step({ ...idle, questChoice: 2 }); run.step(idle);
      chosen = { ...checkpoint, sequence: 2, segments: clone(run.segments) }; chosenState = clone(run.state);
    } else run.step(hold, ticksFor(stage.activity));
    run.step(idle); assert.equal(run.state.questsV244.progress[quest.id].stage, index + 1, quest.id + ':' + stage.id);
    if (index === quest.stages.length - 2) inside = { ...checkpoint, sequence: 3, segments: clone(run.segments) };
  }
  assert.equal(HC.huntReturnSecuredV242(run.state), true);
  const returned = { ...checkpoint, sequence: 4, segments: clone(run.segments) }, returnedState = clone(run.state);
  recorded = { save, quest, baseline, examining, examiningState, chosen, chosenState, inside, returned, returnedState };
  return recorded;
}

test('V244 a full quest walks native roads, both cave levels and the hall, while recording its local decision', context => {
  const { quest, returned, returnedState } = physicalRun();
  assert.equal(returnedState.questsV244.progress[quest.id].stage, quest.stages.length);
  assert.ok(returned.segments.some(segment => segment[2] & 2048));
  assert.ok(returnedState.instancesV241.visitedZones.includes('cave-ash-marches-upper'));
  assert.ok(returnedState.instancesV241.visitedZones.includes('cave-ash-marches-lower'));
  assert.equal(I.activeInstanceZoneV241(returnedState).kind, 'clan-hall');
  assert.equal(Q.questJournalV244(returnedState)[0].status, 'ready');
  context.diagnostic(JSON.stringify({ nativeQuest: quest.title, acts: quest.stages.length, ticks: returnedState.tick,
    seconds: returnedState.tick / 60, distance: returnedState.distance, health: returnedState.health,
    choices: returnedState.questsV244.progress[quest.id].choices, visited: returnedState.instancesV241.visitedZones }));
});

test('V244 the saved command stream restores an unfinished hold, the selected branch and exact final state', () => {
  const { examining, examiningState, chosen, chosenState, returned, returnedState } = physicalRun();
  const db = memory(), empty = { ...examining, sequence: 0, segments: [] };
  assert.equal(C.writeTraversalCheckpointV236(empty, null, db).persisted, true);
  assert.equal(C.writeTraversalCheckpointV236(examining, empty, db).persisted, true);
  assert.deepEqual(C.resumeTraversalCheckpointV236(C.readTraversalCheckpointV236(db).checkpoint).state, examiningState);
  assert.deepEqual(C.resumeTraversalCheckpointV236(chosen).state, chosenState);
  assert.deepEqual(C.resumeTraversalCheckpointV236(returned).state, returnedState);
});

test('V244 only the physical hall return commits a completed quest, and saving/reloading cannot award it again', () => {
  const { save, quest, inside, returned } = physicalRun();
  const rescued = C.planTraversalReturnV236(save, inside); assert.equal(rescued.accepted, true, rescued.lines.join('\n'));
  assert.deepEqual(rescued.update.homeworldQuestsV244.progress, {}); assert.deepEqual(rescued.update.homeworldQuestsV244.completed, []);
  const settled = C.planTraversalReturnV236(save, returned); assert.equal(settled.accepted, true, settled.lines.join('\n'));
  assert.deepEqual(settled.update.homeworldQuestsV244.completed, [quest.id]);
  assert.equal(settled.update.profile.clanMarks - save.profile.clanMarks, quest.reward.marks);
  const combined = { ...save, ...settled.update }, db = memory();
  assert.equal(C.planTraversalReturnV236(combined, returned).update, null);
  assert.equal(S.writeSaveWithStatus(combined, db).persisted, true);
  const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldQuestsV244, combined.homeworldQuestsV244);
  assert.equal(C.planTraversalReturnV236(loaded, returned).update, null);
});
