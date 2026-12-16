import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const G = loader.load('app/game/systems/homeworldSurfaceGuidanceV245.ts');
const Q = loader.load('app/game/systems/homeworldQuestsV245.ts');
const Q244 = loader.load('app/game/systems/homeworldQuestsV244.ts');
const K244 = loader.load('app/game/systems/homeworldQuestCatalogueV244.ts');
const { HOMEWORLD_QUESTS_V245: catalogue, regionalQuestByIdV245: byId, regionalQuestsForV245: forRegion } = loader.load('app/game/systems/homeworldQuestCatalogueV245.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const Elite = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const HI = loader.load('app/game/systems/homeworldHuntIntegrationV242.ts');
const HC = loader.load('app/game/systems/homeworldHuntCampaignV242.ts');
const D = loader.load('app/game/systems/homeworldHuntDiscoveryV243.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const L = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const S = loader.load('app/game/save.ts');
const { HOMEWORLD_REGION_IDS_V68: regions } = loader.load('app/game/systems/homeworldRegionsV68.ts');
const owner = '2026-12-05T13:44:00.000Z';
const revisions = { roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242, huntContentVersion: 243, questVersion: 245 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const hold = { ...idle, interact: true };
const clone = value => JSON.parse(JSON.stringify(value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const first = () => byId('ash-marches-q01');
const setup = (progress = {}, completed = [], legacyCompleted = []) => ({ owner, progress, completed, legacyCompleted });
const ticksFor = activity => ({ inspect: 90, observe: 180, recover: 120, return: 60 })[activity];
function progressTo(quest, stage, choice = 0) {
  return { stage, choices: Object.fromEntries(quest.stages.slice(0, stage).filter(act => act.activity === 'choose').map(act => [act.id, act.choices[choice].id])), encounterKills: [], dialogueLine: 0 };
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
  return W.createOpenWorldV225('foot', { ...baseline.setup, questSetupV245: questSetup, expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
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


function stream(baseline, restored) {
  let state = restored?.state ?? W.createOpenWorldV225(baseline.modelId, { ...baseline.setup, isMount: baseline.isMount,
    energy: baseline.energy, condition: baseline.condition, convoy: baseline.setup.convoy ?? undefined,
    expeditions: Object.fromEntries(baseline.setup.expeditions.map(id => [id, true])) });
  const segments = clone(restored?.segments ?? []), events = [], alerted = new Set();
  return { get state() { return state; }, segments, events, step(input = idle, ticks = 1) {
    for (let tick = 0; tick < ticks; tick++) {
      // Surface encounters use the normal contextual action. Never hold E
      // between contacts or across a threshold. Record precisely what is sent.
      let command = input;
      if (this.surfacePilot && !state.instancesV241.activeZoneId && !input.interact) {
        for (const id of alerted) {
          const enemy = state.enemies[id];
          if (!enemy || !['warning', 'attack'].includes(enemy.phase)) { alerted.delete(id); continue; }
          if (distance(state, enemy) < 66 && E.footMeleePriorityV232(state, enemy, 1 / 60)) {
            command = { ...input, interact: true };
            break;
          }
        }
      }
      const recorded = W.recordTravelInputV231(segments, command, state.tick);
      if (!recorded.recorded) assert.fail(JSON.stringify({ limit: recorded.limit, tick: state.tick, segments: segments.length,
        at: { x: state.x, y: state.y }, quests: state.questsV245?.progress, log: state.log }));
      const result = W.stepOpenWorldV225(state, command, baseline.levels);
      if (this.surfacePilot) for (const event of result.events) if (event.type === 'threat') alerted.add(event.enemy);
      state = result.state; events.push(...result.events); this.watch?.(state, segments);
      assert.ok(state.health > 0, `physical V245 outing survives: ${state.log}`);
    }
  } };
}
function localRoute(run, target, margin = 40) {
  const state = run.state, zone = I.activeInstanceZoneV241(state);
  const route = L.planLocalJourneyV245(zone.id, state, target, margin);
  if (!['ready', 'arrived'].includes(route.status)) {
    const point = p => ({ x: p.x, y: p.y, blocked: I.instanceCollisionV241(zone, p, 10) });
    assert.fail(JSON.stringify({ reason: route.message, zone: zone.id, from: point(state), to: point(target) }));
  }
  return route.points.slice(1);
}
function clearNearQuarry(run, radius = 680) {
  const zoneId = run.state.instancesV241?.activeZoneId;
  if (!zoneId || !run.state.huntsV242?.zones[zoneId]) return;
  const zone = I.instanceZoneV241(zoneId); let pursuit = null;
  for (let remaining = 6000; remaining > 0; remaining--) {
    const foes = run.state.huntsV242.zones[zoneId].enemies.filter(enemy => enemy.hp > 0 && enemy.phase !== 'sealed' && distance(enemy, run.state) < radius)
      .sort((a, b) => distance(a, run.state) - distance(b, run.state));
    if (!foes.length) return;
    const enemy = foes[0], gap = distance(run.state, enemy);
    // The test hunter follows native passages too. A nearby body on the other
    // side of a wall must not make an autopilot alternate left/right forever.
    const blocked = I.instanceCollisionV241(zone, enemy, 4, run.state);
    let target = enemy;
    if (blocked) {
      if (!pursuit || pursuit.id !== enemy.id || !pursuit.points.length) {
        pursuit = { id: enemy.id, points: localRoute(run, { x: enemy.x, y: enemy.y, label: enemy.label }, 30) };
      }
      while (pursuit.points.length > 1 && distance(run.state, pursuit.points[0]) < 12) pursuit.points.shift();
      target = pursuit.points[0] ?? enemy;
    } else pursuit = null;
    const angle = Math.atan2(target.y - run.state.y, target.x - run.state.x);
    const error = Math.atan2(Math.sin(angle - run.state.heading), Math.cos(angle - run.state.heading));
    // Slow the approach when several patrol members converge. Reserve
    // energy for a dodge and let the whole strike fit its protected window.
    const regroup = run.shelterPilot && !blocked && foes.length > 1 && enemy.role === 'guard'
      && enemy.phase === 'pursuit' && gap < 380 && Math.abs(error) < .2;
    const closing = !regroup && (blocked || gap > enemy.radius + 65) && Math.abs(error) < .22;
    const escaping = regroup || !blocked && gap < enemy.radius + 20;
    const shards = run.shelterPilot && run.state.huntsV242.zones[zoneId].regionalCombatV243?.hazards
      .some(h => h.kind === 'shards' && h.phase === 'active' && !h.hit && H.huntShapeContainsV242(h.shape, run.state));
    const threat = shards || foes.some(foe => (run.shelterPilot ? foe.phase === 'strike' && !foe.strikeHit : foe.phase === 'windup' && foe.phaseTicks <= 6) && H.huntShapeContainsV242(H.huntAttackShapeV242(foe), run.state));
    run.step({ ...idle, throttle: escaping ? -1 : closing ? 1 : 0, steer: Math.abs(error) > .06 ? Math.sign(error) : 0,
      brake: !(closing || escaping), melee: !blocked && Math.abs(error) < .35 && (!run.shelterPilot || gap <= enemy.radius + 108),
      ranged: !blocked && Math.abs(error) < .2 && run.state.energy >= (run.shelterPilot ? 54 : 76),
      dodge: threat && run.state.huntsV242.dodgeCooldown === 0 && run.state.energy >= 20 });
  }
  assert.fail('native commands defeat the nearby quarry');
}
// A 10-unit swept path can graze an inside corner. Turn in place and
// walk a short checked leg into open floor before trying that bend again.
// No movement command here can put the traveller on the other side of a wall.
function stepClearOfCorner(run, target) {
  const from = run.state, zone = I.activeInstanceZoneV241(from);
  const bearing = Math.atan2(target.y - from.y, target.x - from.x);
  for (const turn of [1, -1, 2, -2, 3, -3, 4]) {
    const heading = bearing + turn * Math.PI / 4;
    const point = { x: from.x + Math.cos(heading) * 90, y: from.y + Math.sin(heading) * 90 };
    if (I.instanceCollisionV241(zone, point, 20) || I.instanceCollisionV241(zone, point, 10, from)
      || H.huntBodyCollisionV242(from.huntsV242, zone.id, point, 10, from)) continue;
    for (let i = 0; i < 140; i++) {
      const delta = heading - run.state.heading, error = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(error) < .02) break;
      run.step({ ...idle, brake: true, steer: Math.sign(error) });
    }
    for (let i = 0; i < 50 && distance(run.state, from) < 45; i++) {
      run.step({ ...idle, throttle: 1 });
      if (run.state.speed === 0) break;
    }
    run.step({ ...idle, brake: true }, 35);
    if (distance(run.state, from) > 16) return true;
    if (distance(run.state, from) > 0) return false;
  }
  return false;
}
// Late in a long outing use the regular dodge on open, straight elite
// stretches, just after the check for nearby quarry. Preserve energy for contact.
function canStride(run, target, error) {
  const state = run.state, h = state.huntsV242;
  if (!run.shelterPilot || state.tick < 48000 || state.tick % 180 !== 0 || state.mode !== 'foot'
    || Math.abs(error) > .06 || distance(state, target) < 500 || state.energy < 98 || h.dodgeCooldown || h.dodgeHeld) return false;
  const zone = I.activeInstanceZoneV241(state);
  if (zone?.kind !== 'elite-wilds' || H.hasHuntThreatV242(h, zone.id, state)) return false;
  const end = { x: state.x + 154 * Math.cos(state.heading), y: state.y + 154 * Math.sin(state.heading) };
  return !Elite.eliteRouteAccessV242(zone, end, 'foot', 10, state).blocked
    && !I.instanceCollisionV241(zone, end, 10, state) && !H.huntBodyCollisionV242(h, zone.id, end, 10, state);
}
function walk(run, points, combat = false) {
  for (const target of points) {
    let remaining = 15000, stalled = 0, corrections = 0;
    const exact = run.surfacePilot && !combat;
    const origin = run.state, span = distance(origin, target);
    const follow = run.shelterPilot && combat && span > 1200 && I.activeInstanceZoneV241(origin)?.kind === 'elite-wilds';
    // Close local waypoints before changing direction at a corridor corner.
    // Exterior road markers tolerate the wider arrival radius.
    while (distance(run.state, target) > (combat ? 12 : exact ? 9 : 46) && remaining-- > 0) {
      if (combat && run.state.tick % 60 === 0) {
        const before = { x: run.state.x, y: run.state.y }; clearNearQuarry(run);
        if (distance(before, run.state) > 30) {
          walk(run, localRoute(run, target), combat); continue;
        }
      }
      // Follow each long segment up close so a small heading error cannot
      // carry the walker hundreds of units off the checked path.
      const t = follow ? Math.min(1, (distance(origin, run.state) + 360) / span) : 1;
      const desired = Math.atan2(target.y + (origin.y - target.y) * (1 - t) - run.state.y,
        target.x + (origin.x - target.x) * (1 - t) - run.state.x);
      const error = Math.atan2(Math.sin(desired - run.state.heading), Math.cos(desired - run.state.heading));
      const stopping = exact && distance(run.state, target) <= 5 + run.state.speed ** 2 / (2 * 240);
      const aligned = Math.abs(error) < .15 && !stopping;
      // One moving turn is about .07 rad. A smaller deadband would alternate
      // steering every tick and exhaust the command budget unnaturally.
      run.step({ ...idle, throttle: aligned ? 1 : 0, steer: Math.abs(error) > .06 ? Math.sign(error) : 0,
        brake: !aligned, boost: aligned && distance(run.state, target) > 200, dodge: combat && aligned && canStride(run, target, error) });
      stalled = aligned && run.state.speed === 0 ? stalled + 1 : 0;
      if (stalled > 30 && combat && run.surfacePilot && corrections < 2) {
        corrections++;
        if (stepClearOfCorner(run, target)) { stalled = 0; continue; }
      }
      if (stalled > 60) {
        const zoneId = run.state.instancesV241?.activeZoneId, zone = zoneId && I.instanceZoneV241(zoneId);
        const next = { x: run.state.x + Math.cos(run.state.heading) * .1, y: run.state.y + Math.sin(run.state.heading) * .1 };
        assert.fail(JSON.stringify({ reason: 'native walking obstruction', at: { x: run.state.x, y: run.state.y, heading: run.state.heading }, target, zoneId,
          static: zone && I.instanceCollisionV241(zone, next, 10, run.state), bodies: zoneId && H.huntBodyCollisionV242(run.state.huntsV242, zoneId, next, 10, run.state),
          foes: zoneId && run.state.huntsV242.zones[zoneId]?.enemies.map(e => ({ id: e.id, x: e.x, y: e.y, hp: e.hp, phase: e.phase })) }));
      }
    }
    assert.ok(remaining > 0, 'physical route reaches ' + JSON.stringify(target) + ' from ' + JSON.stringify({ x: run.state.x, y: run.state.y, log: run.state.log }));
    run.step({ ...idle, brake: true }, 50);
  }
}
function localWalk(run, target) {
  walk(run, localRoute(run, target), true);
}
// Follow the same shelter marker offered by the journal. This optional
// pilot still has to reach the feature and earn the ordinary E interaction.
function restAtCamp(run) {
  const zone = I.activeInstanceZoneV241(run.state);
  const base = zone?.kind === 'elite-wilds';
  if (!base && zone?.kind !== 'cave' || run.state.health > (base ? 95 : 75)) return;
  const shelter = zone.features.find(feature => feature.kind === 'rest' && (!base || distance(run.state, feature) < 500)
    && !run.state.instancesV241.restedZones.includes(base ? feature.id : zone.id));
  if (!shelter) return;
  localWalk(run, shelter); clearNearQuarry(run); run.step(idle);
  const action = I.instanceInteractionV241(run.state);
  assert.equal(action?.feature?.id, shelter.id);
  assert.equal(action.ready, true, action.reason);
  const before = run.state.health;
  run.step(hold); run.step(idle);
  assert.equal(run.state.health, Math.min(100, before + 25));
  assert.ok(run.state.instancesV241.restedZones.includes(base ? shelter.id : zone.id));
}
function crossPortal(run, portal) {
  if (run.shelterPilot && portal.kind === 'exit') restAtCamp(run);
  localWalk(run, portal); clearNearQuarry(run); run.step(idle);
  assert.equal(I.instanceInteractionV241(run.state)?.ready, true, I.instanceInteractionV241(run.state)?.reason);
  run.step(hold); run.step(idle);
}
// At road junctions, closing the last few metres matters. The transport
// planner's centre line can cross a later V241 structure. Use the actual
// surface guidance, then check connectors on foot. Never alter position,
// enemy state or time. These probes select waypoints only. stepOpenWorldV225
// remains the authority for every transition, collision and loss of health.
function outdoorWaypoints(state, target) {
  let path = N.planInstanceAwareTraversalV242(state, target);
  if (path.status === 'unreachable' && path.message.startsWith('Un obstacle coupe ce raccord.')) {
    // Use the road network only as bearings when its last connector was
    // rejected. Validate the actual exterior legs below, including the door.
    const roads = loader.load('app/game/systems/homeworldTraversalMultimodalV239.ts');
    const approach = target.approach ?? target;
    path = roads.planTraversalMultimodalV239(state, approach);
    assert.ok(['ready', 'arrived'].includes(path.status), path.message);
    return [...G.guideSurfaceV245(path, state).points.slice(1), ...(approach !== target ? [target] : [])];
  }
  assert.ok(['ready', 'arrived'].includes(path.status), path.message);
  return path.points.slice(1);
}

function localBypass(state, destination) {
  const heading = Math.atan2(destination.y - state.y, destination.x - state.x);
  const length = distance(state, destination);
  const point = (along, offset = 0) => ({
    x: state.x + along * Math.cos(heading) - offset * Math.sin(heading),
    y: state.y + along * Math.sin(heading) + offset * Math.cos(heading),
  });
  function obstruction(a, b) {
    const span = distance(a, b);
    const steps = Math.max(1, Math.ceil(span / 20));
    let from = a;
    for (let i = 1; i <= steps; i++) {
      const p = { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps };
      // Keep an extra margin except right at an already narrow threshold.
      const radius = distance(p, state) < 55 || distance(p, destination) < 55 ? 10 : 18;
      if (W.openCollisionV225(p, radius, state, from) || R.sampleRoadTerrainV237(p).damage > 0)
        return { along: span * i / steps };
      from = p;
    }
    return null;
  }
  const blocked = obstruction(state, destination);
  if (!blocked) return [];
  // Check a bounded dogleg around the first obstruction. Replan after the
  // detour so the rest of the road need not be clear in a single sweep.
  for (const width of [64, 128, 256, 480, 820, 1300]) {
    const before = Math.max(0, blocked.along - width - 100);
    const after = Math.min(length, blocked.along + width + 100);
    for (const side of [1, -1]) {
      const offset = width * side;
      const corner = point(before, offset);
      const end = point(after);
      for (const middle of [[point((before + after) / 2, offset)], [corner, point(after, offset)]]) {
        const legs = [state, ...(before > 60 ? [point(before)] : []), ...middle, end];
        if (legs.every((p, i) => !i || !obstruction(legs[i - 1], p))) return legs.slice(1);
      }
    }
  }
  return [];
}

function travelOutdoors(run, target) {
  const points = outdoorWaypoints(run.state, target);
  for (const point of points) {
    for (let attempts = 0; attempts < 5 && distance(run.state, point) > 12; attempts++) {
      const detour = localBypass(run.state, point);
      if (!detour.length) break;
      walk(run, detour);
    }
    walk(run, [point]);
  }
}

function travelTo(run, site) {
  for (let transitions = 0; transitions < 8; transitions++) {
    const zone = I.activeInstanceZoneV241(run.state);
    if ((zone?.id ?? null) === site.zoneId) {
      if (zone) localWalk(run, site);
      else if (run.surfacePilot) travelOutdoors(run, site);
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
    if (run.surfacePilot) travelOutdoors(run, entry);
    else {
      const path = N.planInstanceAwareTraversalV242(run.state, entry); assert.ok(['ready', 'arrived'].includes(path.status), path.message);
      walk(run, path.points.slice(1));
    }
    run.step(idle);
    assert.equal(I.instanceInteractionV241(run.state)?.ready, true, I.instanceInteractionV241(run.state)?.reason);
    run.step(hold); run.step(idle); assert.equal(run.state.instancesV241.activeZoneId, entry.zoneId);
    if (run.shelterPilot && entry.kind === 'elite-wilds') restAtCamp(run);
  }
  assert.fail('quest destination can be reached through native thresholds');
}

function pathsFor(quest) {
  let variants = [{}];
  for (const stage of quest.stages.filter(s => s.activity === 'choose')) variants = variants.flatMap(choices => stage.choices.map(choice => ({ ...choices, [stage.id]: choice.id })));
  return variants.map(choices => quest.stages.map((_, stage) => Q.effectiveQuestStageV245(quest, { stage, choices, encounterKills: [], dialogueLine: 0 })));
}
function localProgressWorld(quest, stage, choice = 0) {
  const prior = progressTo(quest, stage, choice), state = world(setup({ ...prerequisitesFor(quest), [quest.id]: prior }));
  return atSite(state, Q.questStageSiteV245(quest, prior));
}
function sayAll(state, quest, index) {
  let current = state;
  for (let line = 0; line < quest.stages[index].dialogue.length; line++) { current = act(current, idle); current = act(current, hold); }
  return current;
}

test('V245 authors twenty stories per region, at least sixteen mandatory hunts, and every branch has two fights and three real quarry', () => {
  assert.equal(catalogue.length, 200); assert.equal(new Set(catalogue.map(q => q.id)).size, 200);
  const visualRoles = ['hunter', 'guard', 'instructor', 'artisan', 'healer', 'archivist', 'porter', 'guide'];
  for (const region of regions) {
    const quests = forRegion(region); assert.equal(quests.length, 20); assert.ok(quests.filter(q => q.actionProfile === 'hunt').length >= 16, region);
    const identities = new Map();
    for (const quest of quests) {
      assert.equal(quest.id, region + '-q' + String(quest.number).padStart(2, '0'));
      assert.ok(quest.stages.length >= 6 && quest.stages.length <= 12, quest.id);
      assert.equal(quest.contact.name, quest.giver.name); assert.ok(visualRoles.includes(quest.contact.visualRole));
      if (identities.has(quest.contact.name)) assert.deepEqual(quest.contact, identities.get(quest.contact.name), quest.id);
      identities.set(quest.contact.name, quest.contact);
      assert.ok(['talk', 'inspect', 'observe', 'recover'].includes(quest.stages[0].activity), quest.id);
      assert.equal(quest.stages.at(-1).activity, 'return'); assert.equal(quest.stages.at(-1).location, 'hall');
      assert.ok(Number.isInteger(quest.reward.marks) && quest.reward.marks >= 25 && quest.reward.marks <= 90);
      assert.equal(quest.culture.status, 'original-compatible'); assert.equal(new Set(quest.stages.map(s => s.id)).size, quest.stages.length);
      assert.ok(quest.stages.some(s => s.activity === 'choose'), quest.id);
      for (const [index, stage] of quest.stages.entries()) {
        assert.ok(stage.commentary?.trim() && stage.objective?.trim() && stage.revelation?.trim(), quest.id + ':' + stage.id);
        if (stage.activity === 'talk' || stage.activity === 'return') {
          assert.equal(stage.location, 'hall'); assert.ok(stage.dialogue?.length >= 3 && stage.dialogue.length <= 6, quest.id + ':' + stage.id);
          assert.ok(stage.dialogue.every(line => ['hunter', 'contact'].includes(line.speaker) && line.text.trim()));
          assert.ok(stage.dialogue.some(line => line.speaker === 'contact')); assert.ok(stage.dialogue.some(line => line.speaker === 'hunter'));
        } else assert.equal(stage.dialogue, undefined, quest.id + ':' + stage.id);
        if (stage.activity === 'hunt') {
          assert.ok(['upper', 'deep', 'elite'].includes(stage.location)); assert.equal(stage.encounter?.role, 'guard');
          assert.ok([1, 2, 3].includes(stage.encounter?.count));
        } else assert.equal(stage.encounter, undefined, quest.id + ':' + stage.id);
        if (stage.activity === 'choose') {
          assert.equal(stage.choices.length, 2); assert.equal(new Set(stage.choices.map(c => c.id)).size, 2);
          assert.ok(index + 1 < quest.stages.length - 1); assert.ok(!['choose', 'talk', 'return'].includes(quest.stages[index + 1].activity));
          for (const choice of stage.choices) {
            assert.ok(['inspect', 'observe', 'recover', 'hunt'].includes(choice.nextActivity));
            assert.ok(choice.flag && choice.nextObjective && choice.consequence);
            if (choice.nextActivity === 'hunt') { assert.equal(choice.nextEncounter?.role, 'guard'); assert.ok([1, 2, 3].includes(choice.nextEncounter?.count)); }
            else assert.equal(choice.nextEncounter, undefined);
          }
        }
      }
      for (const path of pathsFor(quest)) {
        assert.deepEqual(path.at(-1), quest.stages.at(-1));
        const hunts = path.filter(stage => stage.activity === 'hunt');
        assert.ok(hunts.every(stage => ['upper', 'deep', 'elite'].includes(stage.location) && stage.encounter?.role === 'guard'));
        if (quest.actionProfile === 'hunt') { assert.ok(hunts.length >= 2, quest.id); assert.ok(hunts.reduce((sum, stage) => sum + stage.encounter.count, 0) >= 3, quest.id); }
      }
      const visited = new Set();
      const parents = q => { for (const id of q.prerequisites) { assert.ok(!visited.has(id), quest.id); visited.add(id); const prior = byId(id); assert.ok(prior && prior.regionId === region && prior.number < quest.number); parents(prior); } };
      parents(quest);
    }
  }
});

test('V245 every action and branch has a reachable site, separated native quarry and a stable physically present hall contact', () => {
  const localSites = new Map(), exteriorSites = new Map(), surface = world();
  for (const quest of catalogue) {
    let hallPoint; const checked = new Set();
    for (const path of pathsFor(quest)) for (const [index, effective] of path.entries()) {
      const key = `${index}:${effective.activity}:${effective.encounter?.count ?? 0}:${effective.objective}`;
      if (checked.has(key)) continue; checked.add(key);
      const original = quest.stages[index], choiceStage = quest.stages[index - 1];
      const chosen = choiceStage?.choices?.findIndex(c => c.nextActivity === effective.activity && c.nextObjective === effective.objective) ?? 0;
      const prior = progressTo(quest, index, Math.max(0, chosen)), site = Q.questStageSiteV245(quest, prior);
      if (site.zoneId) {
        const zone = I.instanceZoneV241(site.zoneId); assert.equal(I.instanceCollisionV241(zone, site, 45), false, site.id);
        assert.ok([...zone.portals, ...zone.features].every(p => distance(p, site) >= 240), site.id);
        const points = localSites.get(zone.id) ?? new Map(); points.set(`${site.x},${site.y}`, site); localSites.set(zone.id, points);
      } else {
        assert.equal(T.terrainRegionV231(site), quest.regionId); assert.equal(W.openCollisionV225(site, 45, surface), false);
        assert.equal(R.sampleRoadTerrainV237(site).damage, 0); exteriorSites.set(`${site.x},${site.y}`, site);
      }
      if (effective.activity === 'talk' || effective.activity === 'return') {
        const point = [site.zoneId, site.x, site.y]; if (hallPoint) assert.deepEqual(point, hallPoint, quest.id); hallPoint = point;
        const state = localProgressWorld(quest, index, Math.max(0, chosen));
        const contact = Q.questContactsForWorldV245(state).find(c => c.questIds.includes(quest.id));
        assert.ok(contact, site.id); assert.equal(contact.name, quest.contact.name); assert.equal(contact.zoneId, site.zoneId);
        assert.equal(distance(contact, site), 0);
        state.instancesV241.activeZoneId = null; assert.deepEqual(Q.questContactsForWorldV245(state), []);
      }
      if (effective.activity === 'hunt') {
        const state = localProgressWorld(quest, index, Math.max(0, chosen)), ids = Q.questEncounterEnemyIdsV245(quest, effective), zone = I.instanceZoneV241(site.zoneId);
        // All catalogue placements use the actual native constructor. Running
        // every AI here would duplicate the separate real-combat/travel tests.
        state.huntsV242 = H.withQuestEnemiesV245(state.huntsV242, { zoneId: zone.id, region: zone.region,
          kind: zone.kind === 'elite-wilds' ? 'elite' : 'cave', level: zone.level, width: zone.width, height: zone.height, spawn: zone.spawn,
          ...(zone.kind === 'elite-wilds' ? { enemySpawns: HI.eliteHuntSpawnsV242(zone.id) } : {}),
          collision: (p, radius, from) => I.instanceCollisionV241(zone, p, radius, from) },
        Q.questEnemySpawnsForWorldV245(state), Q.activeQuestEnemyIdsV245(state), state.tick);
        const enemies = state.huntsV242.zones[site.zoneId].enemies.filter(enemy => ids.includes(enemy.id));
        assert.equal(enemies.length, effective.encounter.count, site.id);
        assert.deepEqual(Q.questEnemySpawnsForWorldV245(state), [], site.id + ' never relocates or respawns an existing roster');
        for (const [i, enemy] of enemies.entries()) {
          assert.equal(enemy.role, 'guard'); assert.equal(enemy.artId, quest.regionId + '-guard'); assert.ok(enemy.hp > 0);
          for (const other of enemies.slice(i + 1)) assert.ok(distance(enemy, other) >= enemy.radius + other.radius + 16, site.id);
          assert.equal(I.instanceCollisionV241(I.instanceZoneV241(site.zoneId), enemy, enemy.radius), false, site.id);
        }
        assert.equal(state.questsV245.progress[quest.id].stage, index, original.id);
      }
    }
  }
  for (const [zoneId, points] of localSites) for (const site of points.values()) {
    const route = L.planInstanceRouteV241(zoneId, I.instanceZoneV241(zoneId).spawn, site);
    assert.ok(['ready', 'arrived'].includes(route.status), site.id + ': ' + route.message);
  }
  for (const site of exteriorSites.values()) assert.ok(['ready', 'arrived'].includes(N.planInstanceAwareTraversalV242(surface, site).status), site.id);
});

test('V245 opt-in, command bits and baseline validation preserve V244 outings exactly and reject mixed revisions', () => {
  const save = campaign(), current = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  const old = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { ...revisions, questVersion: 244 });
  assert.equal(current.setup.questVersion, 245); assert.deepEqual(current.setup.questSetupV245, setup());
  assert.equal(current.setup.questSetupV244, undefined); assert.equal(old.setup.questSetupV245, undefined);
  for (const broken of [{ ...current.setup, questSetupV244: Q244.questSetupFromSaveV244(save) }, { ...old.setup, questSetupV245: setup() },
    { ...current.setup, huntsVersion: undefined }, { ...current.setup, questSetupV245: undefined }, { ...current.setup, questVersion: undefined }]) assert.equal(W.validTravelSetupV227(broken), false);
  const inputs = [idle, { ...idle, questChoice: 1 }, idle, { ...idle, questChoice: 2 }], segments = inputs.reduce((rows, input) => W.encodeTravelInputV227(rows, input), []);
  assert.equal(W.validTravelSegmentsV227(segments, current.setup), true); assert.equal(W.validTravelSegmentsV227(segments, old.setup), true);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 3072, 1]], current.setup), false);
  const checkpoint = C.newTraversalCheckpointV236(old, 'run-old-compatible-245', 'lease-old-compatible-245', owner); checkpoint.segments = segments;
  const before = C.resumeTraversalCheckpointV236(checkpoint).state;
  save.homeworldQuestsV245 = Q.emptyQuestCampaignV245(owner);
  assert.equal(C.traversalBaselineMatchesV236(checkpoint, save), true);
  assert.deepEqual(C.resumeTraversalCheckpointV236(checkpoint).state, before); assert.equal(before.questVersion, 244); assert.equal(before.questsV245, undefined);
  const forged = C.newTraversalCheckpointV236(current, 'run-forged-story-245', 'lease-forged-story-245', owner); forged.segments = [[0, 0, 0, 1]];
  forged.baseline.setup.questSetupV245.progress[first().id] = progressTo(first(), 1);
  assert.equal(C.planTraversalReturnV236(save, forged).accepted, false);
});

test('V245 hall dialogue uses one native E per release, retains its last line, and journals only words actually spoken', () => {
  const quest = catalogue.find(q => q.stages.some(s => s.activity === 'talk')), index = quest.stages.findIndex(s => s.activity === 'talk'), stage = quest.stages[index];
  let state = localProgressWorld(quest, index), contact = Q.questContactsForWorldV245(state).find(c => c.questIds.includes(quest.id));
  assert.ok(contact); assert.equal(Q.questInteractionForWorldV245(state).ready, true);
  assert.equal(Q.questJournalV245(state).find(e => e.quest.id === quest.id).history.some(h => h.stageId === stage.id), false);
  state = act(state, hold, 180);
  assert.equal(state.questsV245.progress[quest.id].stage, index); assert.equal(state.questsV245.progress[quest.id].dialogueLine, 1);
  assert.equal(state.questsV245.lastSpeech.text, stage.dialogue[0].text);
  assert.deepEqual(Q.questJournalV245(state).find(e => e.quest.id === quest.id).history.at(-1).dialogue, stage.dialogue.slice(0, 1));
  state = act(state, { ...idle, questChoice: 1 }); assert.equal(state.questsV245.progress[quest.id].dialogueLine, 1);
  state = act(state, idle);
  state.x += 130; state = act(state, hold); assert.equal(state.questsV245.progress[quest.id].dialogueLine, 1);
  state = atSite(state, Q.questStageSiteV245(quest, state.questsV245.progress[quest.id])); state = act(state, idle);
  for (let line = 1; line < stage.dialogue.length; line++) { state = act(state, hold); if (line + 1 < stage.dialogue.length) state = act(state, idle); }
  assert.equal(state.questsV245.progress[quest.id].stage, index + 1); assert.equal(state.questsV245.lastSpeech.text, stage.dialogue.at(-1).text);
  assert.equal(state.questsV245.lastSpeech.stageId, stage.id); assert.equal(state.questsV245.lastCommentary.text, stage.commentary);
  assert.deepEqual(Q.questJournalV245(state).find(e => e.quest.id === quest.id).history.find(h => h.stageId === stage.id).dialogue, stage.dialogue);
  const portal = I.activeInstanceZoneV241(state).portals.find(p => p.kind === 'exit'), zoneId = state.instancesV241.activeZoneId;
  state.x = portal.x; state.y = portal.y; state.speed = 0; state.instancesV241.interactHeld = false;
  state = act(state, hold, 30); assert.equal(state.instancesV241.activeZoneId, zoneId);
  state = act(state, idle); state = act(state, hold); assert.equal(state.instancesV241.activeZoneId, null);
});

test('V245 every local decision changes only the next activity, encounter and reaction and keeps the final hand-in intact', () => {
  for (const quest of catalogue) for (const [index, stage] of quest.stages.entries()) if (stage.activity === 'choose') {
    for (const [selection, choice] of stage.choices.entries()) {
      let state = localProgressWorld(quest, index); state.x += 130;
      Q.stepQuestsForWorldV245(state, { ...idle, questChoice: selection + 1 }, []); assert.equal(state.questsV245.progress[quest.id].stage, index);
      state = atSite(state, Q.questStageSiteV245(quest, state.questsV245.progress[quest.id])); Q.stepQuestsForWorldV245(state, idle, []);
      assert.equal(Q.questInteractionForWorldV245(state).ready, true, quest.id);
      Q.stepQuestsForWorldV245(state, { ...idle, questChoice: selection + 1 }, []);
      const progress = state.questsV245.progress[quest.id], next = Q.effectiveQuestStageV245(quest, progress);
      assert.equal(progress.stage, index + 1); assert.equal(next.activity, choice.nextActivity); assert.equal(next.objective, choice.nextObjective);
      assert.equal(next.commentary, choice.nextCommentary ?? quest.stages[index + 1].commentary);
      assert.deepEqual(next.encounter, choice.nextActivity === 'hunt' ? choice.nextEncounter : undefined);
      assert.ok(Q.questFlagsV245(quest, progress).includes(choice.flag));
      assert.deepEqual(Q.effectiveQuestStageV245(quest, { ...progress, stage: index + 2 }), quest.stages[index + 2]);
      assert.deepEqual(Q.effectiveQuestStageV245(quest, { ...progress, stage: quest.stages.length - 1 }), quest.stages.at(-1));
      assert.equal(Q.validQuestSetupV245({ ...state.questsV245.setup, progress: state.questsV245.progress }), true, quest.id);
    }
  }
});

test('V245 movement, harm and local danger interrupt a field act, and its held E cannot also consume a V243 clue', () => {
  const quest = catalogue.find(q => q.stages.some((s, i) => ['inspect', 'observe', 'recover'].includes(s.activity) && q.stages[i - 1]?.activity !== 'choose'));
  const index = quest.stages.findIndex((s, i) => ['inspect', 'observe', 'recover'].includes(s.activity) && quest.stages[i - 1]?.activity !== 'choose');
  const site = Q.questStageSiteV245(quest, progressTo(quest, index)); let state = localProgressWorld(quest, index);
  Q.stepQuestsForWorldV245(state, hold, []); assert.equal(state.questsV245.study.ticks, 1);
  state.x += 5; Q.stepQuestsForWorldV245(state, hold, []); assert.equal(state.questsV245.study, null);
  state = atSite(state, site); Q.stepQuestsForWorldV245(state, hold, []); state.health -= 1;
  Q.stepQuestsForWorldV245(state, hold, []); assert.equal(state.questsV245.study, null);
  state.speed = 3; Q.stepQuestsForWorldV245(state, hold, []); assert.equal(state.questsV245.study, null); state.speed = 0;
  Q.stepQuestsForWorldV245(state, hold, [{ type: 'hit', text: 'Interruption physique.' }]); assert.equal(state.questsV245.study, null);
  if (!site.zoneId) {
    const enemy = Object.values(state.enemies)[0]; enemy.x = state.x + 150; enemy.y = state.y; enemy.phase = 'attack'; enemy.hp = 100;
    assert.equal(Q.questInteractionForWorldV245(state).ready, false);
  }
  assert.equal(state.questsV245.progress[quest.id].stage, index);
  const clue = D.huntDiscoverySitesV243('elite-glass-desert')[0];
  state = atSite(world(), { ...clue, zoneId: 'elite-glass-desert', regionId: 'glass-desert' }); state.questsV245.releaseRequired = true;
  state = act(state, hold, 120); assert.equal(state.huntContentV243.completedStages.includes(clue.stageId), false); assert.equal(state.huntContentV243.study, null);
  state = act(state, idle); state = act(state, hold, 90); assert.ok(state.huntContentV243.completedStages.includes(clue.stageId));
  const elite = catalogue.find(q => q.tier === 'elite'), locked = localProgressWorld(elite, 0); locked.huntsV242.progression.rankId = 'young-blood';
  assert.equal(Q.questSitesForWorldV245(locked).some(s => s.questId === elite.id), false);
});

test('V245 finishing one chapter opens its sequel during the same outing without a held hand-in skipping its conversation', () => {
  const quest = first(), sequel = catalogue.find(q => q.prerequisites.length === 1 && q.prerequisites[0] === quest.id); assert.ok(sequel);
  const index = quest.stages.length - 1; let state = localProgressWorld(quest, index);
  const original = { version: 245, ...clone(state.questsV245.setup), settledRuns: [] };
  state = sayAll(state, quest, index); assert.equal(state.questsV245.progress[quest.id].stage, quest.stages.length);
  state = atSite(state, Q.questStageSiteV245(sequel));
  assert.ok(Q.questSitesForWorldV245(state).some(s => s.questId === sequel.id));
  state = act(state, hold, 20); assert.equal(state.questsV245.progress[sequel.id], undefined);
  state = act(state, idle); state = act(state, hold);
  assert.ok(state.questsV245.progress[sequel.id]);
  const returned = Q.settleQuestsV245(original, owner, 'run-next-chapter-245', state.questsV245, { health: 100, returned: true });
  assert.ok(returned); assert.deepEqual(returned.state.completed, [quest.id]); assert.equal(returned.marksDelta, quest.reward.marks);
  assert.ok(returned.state.progress[sequel.id]);
});

test('V245 actual native combat credits each specified quarry, resumes a partial roster and excludes old-contract rewards', () => {
  const quest = catalogue.find(q => q.stages.some((s, index) => s.activity === 'hunt' && s.encounter?.count >= 2 && s.location !== 'elite' && q.stages[index - 1]?.activity !== 'choose'));
  assert.ok(quest); const index = quest.stages.findIndex((s, i) => s.activity === 'hunt' && s.encounter?.count >= 2 && s.location !== 'elite' && quest.stages[i - 1]?.activity !== 'choose');
  let state = act(localProgressWorld(quest, index), idle), stage = quest.stages[index], site = Q.questStageSiteV245(quest, state.questsV245.progress[quest.id]);
  const ids = Q.questEncounterEnemyIdsV245(quest, stage), zone = state.huntsV242.zones[site.zoneId], total = stage.encounter.count;
  for (const normal of zone.enemies.filter(e => !e.id.includes('-quest-'))) { normal.hp = 0; normal.phase = 'down'; state.huntsV242.kills.push(normal.id); }
  state = act(state, idle); assert.equal(state.questsV245.progress[quest.id].stage, index);
  const base = C.createTraversalBaselineV236(campaign(), { modelId: 'foot', isMount: false }, revisions), run = stream(base, { state });
  let partial;
  run.watch = current => { const p = current.questsV245.progress[quest.id]; if (!partial && p.encounterKills.length > 0 && p.encounterKills.length < total) partial = clone(current); };
  const before = H.settleHuntsV242(undefined, owner, 'run-before-roster-245', state.huntsV242, { health: 100, returned: true });
  clearNearQuarry(run, 900); assert.ok(partial, 'a real kill is observed before the full roster finishes');
  assert.equal(run.state.questsV245.progress[quest.id].stage, index + 1); assert.ok(ids.every(id => run.state.huntsV242.kills.includes(id)));
  const after = H.settleHuntsV242(undefined, owner, 'run-after-roster-245', run.state.huntsV242, { health: 100, returned: true });
  assert.equal(after.honorDelta, before.honorDelta); assert.equal(after.marksDelta, before.marksDelta); assert.deepEqual(after.materials, before.materials);
  const priorCampaign = { version: 245, ...partial.questsV245.setup, settledRuns: [] };
  const returned = Q.settleQuestsV245(priorCampaign, owner, 'run-partial-roster-245', partial.questsV245, { health: partial.health, returned: true });
  assert.ok(returned); assert.equal(returned.marksDelta, 0); assert.deepEqual(returned.state.progress[quest.id].encounterKills, partial.questsV245.progress[quest.id].encounterKills);
  const saved = { ...campaign(), homeworldQuestsV245: returned.state }, nextSetup = Q.questSetupFromSaveV245(saved);
  const fresh = act(atSite(world(nextSetup), site), idle);
  const living = fresh.huntsV242.zones[site.zoneId].enemies.filter(e => ids.includes(e.id));
  assert.equal(living.length, total - partial.questsV245.progress[quest.id].encounterKills.length);
  assert.ok(living.every(e => !partial.questsV245.progress[quest.id].encounterKills.includes(e.id)));
  assert.equal(fresh.huntsV242.kills.some(id => ids.includes(id)), false, 'reported quarry remains a quest receipt, not a forged native kill');
  assert.equal(Q.questEncounterForWorldV245(fresh).kills, partial.questsV245.progress[quest.id].encounterKills.length);
  run.step(idle); assert.ok(!run.state.huntsV242.zones[site.zoneId].enemies.some(e => ids.includes(e.id)));
});

test('V245 safe return retains partial dialogue and choices, while death/rescue and duplicate settlements cannot fabricate progress or rewards', () => {
  const quest = first(), index = quest.stages.findIndex(s => s.dialogue?.length); assert.ok(index >= 0);
  const current = Q.createQuestsV245(setup()); current.progress = { [quest.id]: progressTo(quest, index) };
  current.progress[quest.id].dialogueLine = 1;
  const partial = Q.settleQuestsV245(undefined, owner, 'run-partial-speech-245', current, { health: 90, returned: true }); assert.ok(partial); assert.equal(partial.marksDelta, 0);
  const save = { ...campaign(), homeworldQuestsV245: partial.state }, db = memory();
  assert.equal(S.writeSaveWithStatus(save, db).persisted, true); const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldQuestsV245, partial.state);
  const resumed = Q.createQuestsV245(Q.questSetupFromSaveV245(loaded)); resumed.progress[quest.id] = progressTo(quest, quest.stages.length, 1);
  for (const outcome of [{ health: 0, returned: true }, { health: 100, returned: false }]) {
    const failed = Q.settleQuestsV245(partial.state, owner, 'run-failed-story-245', resumed, outcome);
    assert.equal(failed.marksDelta, 0); assert.deepEqual(failed.state.progress, partial.state.progress);
  }
  const completed = Q.settleQuestsV245(partial.state, owner, 'run-complete-story-245', resumed, { health: 100, returned: true });
  assert.equal(completed.marksDelta, quest.reward.marks); assert.deepEqual(completed.state.completed, [quest.id]);
  const duplicate = Q.settleQuestsV245(completed.state, owner, 'run-complete-story-245', resumed, { health: 100, returned: true });
  assert.equal(duplicate.marksDelta, 0); assert.deepEqual(duplicate.state, completed.state);
  for (const invalid of [{ ...partial.state, owner: 'foreign' }, { ...partial.state, legacyCompleted: ['unknown'] },
    { ...partial.state, progress: { [quest.id]: { ...progressTo(quest, 0), dialogueLine: 999 } } },
    { ...partial.state, progress: { [quest.id]: { ...progressTo(quest, 0), encounterKills: ['forged-native-kill'] } } },
    { ...partial.state, completed: [quest.id] }]) assert.equal(S.normalizeSave({ ...save, homeworldQuestsV245: invalid }).homeworldQuestsV245, undefined);
});

test('V245 keeps V244 recognition as a separate legacy ledger without inventing rewritten acts, choices or another award', () => {
  const quest = first(), oldQuest = K244.regionalQuestByIdV244(quest.id), save = campaign();
  save.homeworldQuestsV244 = { ...Q244.emptyQuestCampaignV244(owner), completed: [quest.id], progress: { [quest.id]: {
    stage: oldQuest.stages.length, choices: Object.fromEntries(oldQuest.stages.filter(s => s.activity === 'choose').map(s => [s.id, s.choices[0].id])) } } };
  const legacy = Q.questSetupFromSaveV245(save); assert.deepEqual(legacy.legacyCompleted, [quest.id]); assert.deepEqual(legacy.progress, {}); assert.deepEqual(legacy.completed, []);
  const legacyWorld = world(legacy), journal = Q.questJournalV245(legacyWorld).find(e => e.quest.id === quest.id);
  assert.equal(journal.status, 'legacy'); assert.equal(journal.completedActs, 0); assert.deepEqual(journal.history, []); assert.deepEqual(journal.choices, {});
  assert.equal(Q.questSitesForWorldV245(atSite(legacyWorld, Q.questStageSiteV245(quest))).some(site => site.questId === quest.id), false);
  const hall = atSite(legacyWorld, Q.questStageSiteV245(quest, progressTo(quest, quest.stages.length - 1)));
  assert.equal(Q.questContactsForWorldV245(hall).some(contact => contact.questIds.includes(quest.id)), false);
  const complete = Q.createQuestsV245(legacy); complete.progress[quest.id] = progressTo(quest, quest.stages.length);
  const settled = Q.settleQuestsV245(undefined, owner, 'run-legacy-story-245', complete, { health: 100, returned: true, legacyCompleted: [quest.id] });
  assert.ok(settled); assert.equal(settled.marksDelta, 0); assert.deepEqual(settled.state.completed, [quest.id]);
  assert.deepEqual(save.homeworldQuestsV244.completed, [quest.id]);
  const sequel = catalogue.find(q => q.prerequisites.includes(quest.id));
  if (sequel && sequel.prerequisites.length === 1) {
    const here = atSite(legacyWorld, Q.questStageSiteV245(sequel)); assert.ok(Q.questSitesForWorldV245(here).some(site => site.questId === sequel.id));
  }
});

function playNativeStory(run, quest, choice, completedStage) {
  for (let index = 0; index < quest.stages.length; index++) {
    const progress = run.state.questsV245.progress[quest.id], stage = Q.effectiveQuestStageV245(quest, progress), site = Q.questStageSiteV245(quest, progress);
    assert.equal(progress?.stage ?? 0, index); travelTo(run, site); clearNearQuarry(run); run.step(idle);
    if (stage.activity === 'hunt') { clearNearQuarry(run, 900); assert.equal(run.state.questsV245.progress[quest.id].stage, index + 1); }
    else {
      // The final encounter can displace the traveller after the last
      // waypoint. Walk back to the actual site before interacting.
      if (run.surfacePilot && site.zoneId && distance(run.state, site) > 40) {
        localWalk(run, site); run.step({ ...idle, brake: true }, 50);
      }
      let interaction = Q.questInteractionForWorldV245(run.state);
      // One witness can offer several stories. Hear earlier introductions in
      // the actual order offered, without counting them as completed quests.
      while (run.surfacePilot && index === 0 && stage.activity === 'talk' && interaction?.ready
        && interaction.quest.id !== quest.id && interaction.stage.activity === 'talk'
        && !interaction.site.discovered && interaction.site.label === site.label && distance(interaction.site, site) === 0) {
        const prior = interaction.quest.id;
        assert.ok(!run.introductions?.includes(prior), 'A prior introduction must release its witness');
        for (let line = 0; line < interaction.stage.dialogue.length; line++) { run.step(hold); run.step(idle); }
        assert.equal(run.state.questsV245.progress[prior]?.stage, 1);
        (run.introductions ??= []).push(prior);
        interaction = Q.questInteractionForWorldV245(run.state);
      }
      assert.equal(interaction?.site.questId, quest.id, JSON.stringify({ site, index, interaction: interaction?.site, log: run.state.log }));
      assert.equal(interaction.ready, true, interaction.reason);
      if (stage.activity === 'choose') { run.step({ ...idle, questChoice: choice }); run.step(idle); }
      else if (stage.activity === 'talk' || stage.activity === 'return') for (let line = 0; line < stage.dialogue.length; line++) { run.step(hold); run.step(idle); }
      else run.step(hold, ticksFor(stage.activity));
    }
    run.step(idle); assert.equal(run.state.questsV245.progress[quest.id].stage, index + 1, quest.id + ':' + stage.id);
    completedStage(index, stage);
  }
  assert.equal(HC.huntReturnSecuredV242(run.state), true);
}

let recorded;
function physicalRun() {
  if (recorded) return recorded;
  const save = campaign(), quest = first(), baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-real-story-245', 'lease-real-story-245', owner), run = stream(baseline);
  const checkpoints = {};
  run.watch = (state, segments) => {
    const progress = state.questsV245.progress[quest.id]; if (!progress) return;
    const kind = progress.dialogueLine === 1 ? 'speech' : progress.encounterKills.length > 0 ? 'quarry' : null;
    if (kind && !checkpoints[kind]) checkpoints[kind] = { checkpoint: { ...checkpoint, sequence: kind === 'speech' ? 1 : 2, segments: clone(segments) }, state: clone(state) };
  };
  let inside;
  playNativeStory(run, quest, 2, index => {
    if (index === quest.stages.length - 2) inside = { ...checkpoint, sequence: 3, segments: clone(run.segments) };
  });
  recorded = { save, quest, baseline, checkpoints, inside, returned: { ...checkpoint, sequence: 4, segments: clone(run.segments) }, returnedState: clone(run.state) };
  return recorded;
}

test('V245 a full native outing travels, fights multiple distinct quarry, chooses and speaks to its visible hall contact', context => {
  const { quest, returned, returnedState: state, checkpoints } = physicalRun();
  assert.equal(state.questsV245.progress[quest.id].stage, quest.stages.length); assert.ok(returned.segments.some(segment => segment[2] & 2048));
  assert.ok(state.huntsV242.kills.filter(id => id.includes('-quest-v245-' + quest.id + '-')).length >= 3);
  assert.ok(checkpoints.speech); assert.ok(checkpoints.quarry); assert.equal(I.activeInstanceZoneV241(state).kind, 'clan-hall');
  assert.equal(Q.questJournalV245(state).find(e => e.quest.id === quest.id).status, 'ready');
  context.diagnostic(JSON.stringify({ nativeQuest: quest.title, acts: quest.stages.length, ticks: state.tick, seconds: state.tick / 60,
    distance: state.distance, health: state.health, quarry: state.huntsV242.kills.filter(id => id.includes('-quest-v245-')).length,
    choices: state.questsV245.progress[quest.id].choices, visited: state.instancesV241.visitedZones }));
});

test('V245 recorded commands restore exact partial conversations, partial combat and the complete final state', () => {
  const { checkpoints, returned, returnedState } = physicalRun(), db = memory();
  const speech = checkpoints.speech.checkpoint, empty = { ...speech, sequence: 0, segments: [] };
  assert.equal(C.writeTraversalCheckpointV236(empty, null, db).persisted, true); assert.equal(C.writeTraversalCheckpointV236(speech, empty, db).persisted, true);
  assert.deepEqual(C.resumeTraversalCheckpointV236(C.readTraversalCheckpointV236(db).checkpoint).state, checkpoints.speech.state);
  assert.deepEqual(C.resumeTraversalCheckpointV236(checkpoints.quarry.checkpoint).state, checkpoints.quarry.state);
  assert.deepEqual(C.resumeTraversalCheckpointV236(returned).state, returnedState);
});

test('V245 only secured native return commits the story once, and campaign saving preserves the transcript and both ledgers', () => {
  const { save, quest, inside, returned } = physicalRun();
  const rejected = C.planTraversalReturnV236(save, inside); assert.equal(rejected.accepted, true, rejected.lines.join('\n'));
  assert.deepEqual(rejected.update.homeworldQuestsV245.completed, []);
  const secured = C.planTraversalReturnV236(save, returned); assert.equal(secured.accepted, true, secured.lines.join('\n'));
  assert.deepEqual(secured.update.homeworldQuestsV245.completed, [quest.id]); assert.ok(secured.update.profile.clanMarks - save.profile.clanMarks >= quest.reward.marks);
  const combined = { ...save, ...secured.update }, db = memory(); assert.equal(C.planTraversalReturnV236(combined, returned).update, null);
  assert.equal(S.writeSaveWithStatus(combined, db).persisted, true); const loaded = S.loadSaveWithStatus(db).save;
  assert.deepEqual(loaded.homeworldQuestsV245, combined.homeworldQuestsV245); assert.equal(C.planTraversalReturnV236(loaded, returned).update, null);
  const resumed = world(Q.questSetupFromSaveV245(loaded)), transcript = Q.questJournalV245(resumed).find(e => e.quest.id === quest.id).history;
  assert.deepEqual(transcript.find(h => h.stageId === quest.stages.at(-1).id).dialogue, quest.stages.at(-1).dialogue);
});

// Additional end-to-end coverage is opt-in. Example from the repository root:
// HOMEWORLD_V245_ROUTES=regions node --test --test-name-pattern='V245 pilot' tests/homeworld-quests-v245.test.mjs
// Also supports first8 (q01–q08 per region), hunts, respite, standalone, all or comma-separated quest IDs.
// Set HOMEWORLD_V245_REGION to narrow a batch, HOMEWORLD_V245_CHOICE=1 for
// the other branch. HOMEWORLD_V245_PILOT=detour inspects the outdoor path
// before walking. The shelter pilot also uses available cave and elite camp
// rests and times dodges for strikes. Counts are by quest ID.
function regionalSample(profile) {
  return regions.map(region => {
    const candidates = forRegion(region).filter(q => q.actionProfile === profile && !q.prerequisites.length
      && q.tier === 'surface' && q.id !== first().id);
    const cost = q => q.stages.length * 10 +
      q.stages.filter(s => s.location === 'deep').length + Number(q.stages[0].activity === 'talk');
    const quest = candidates.sort((a, b) => cost(a) - cost(b) || a.number - b.number)[0];
    assert.ok(quest, 'Missing independent ' + profile + ' quest in ' + region);
    return quest;
  });
}

function nativeSelection(value) {
  let selected;
  if (value === 'regions') selected = regionalSample('respite');
  else if (value === 'first8') {
    selected = catalogue.filter(q => q.number >= 1 && q.number <= 8);
    assert.equal(selected.length, 80);
    for (const id of regions) assert.equal(selected.filter(q => q.regionId === id).length, 8);
  }
  else if (value === 'hunts') selected = regionalSample('hunt');
  else if (value === 'standalone') selected = catalogue.filter(q => !q.prerequisites.length);
  else if (value === 'respite') selected = catalogue.filter(q => q.actionProfile === 'respite');
  else if (value === 'all') selected = catalogue;
  else selected = value.split(',').map(id => {
    const quest = byId(id.trim());
    assert.ok(quest, 'Unknown V245 quest ' + id);
    return quest;
  });
  assert.equal(new Set(selected.map(q => q.id)).size, selected.length, 'Repeated V245 quest');
  const region = process.env.HOMEWORLD_V245_REGION;
  const rows = region ? selected.filter(q => q.regionId === region) : selected;
  assert.ok(rows.length, 'No matching V245 quests');
  return rows;
}

function verifyPilot(quest, choice, result) {
  // As in the original V245 expedition, campaign rank and cave access are
  // prepared. When testing a sequel only its ancestors receive fixture data.
  const save = campaign(), progress = prerequisitesFor(quest);
  const ancestors = Object.keys(progress);
  result.preparedPrerequisites = ancestors;
  if (ancestors.length) save.homeworldQuestsV245 = { ...Q.emptyQuestCampaignV245(owner), progress, completed: ancestors };
  const baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, revisions);
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'v245-run-' + quest.id, 'v245-lease-' + quest.id, owner);
  const run = stream(baseline);
  assert.equal(run.state.questsV245.progress[quest.id], undefined);
  assert.ok(!run.state.questsV245.setup.completed.includes(quest.id));
  assert.deepEqual(new Set(run.state.questsV245.setup.completed), new Set(ancestors));
  const db = memory();
  assert.equal(C.writeTraversalCheckpointV236(checkpoint, null, db).persisted, true);
  run.shelterPilot = process.env.HOMEWORLD_V245_PILOT === 'shelter';
  run.surfacePilot = run.shelterPilot || process.env.HOMEWORLD_V245_PILOT === 'detour';
  run.watch = state => {
    result.ticks = state.tick;
    if (state.health <= 0) result.lastPosition = { x: state.x, y: state.y,
      zone: state.instancesV241.activeZoneId, terrain: R.sampleRoadTerrainV237(state).surface,
      threats: Object.entries(state.enemies).filter(([, enemy]) => enemy.phase === 'attack'
        && distance(state, enemy) < 500).map(([id]) => id) };
  };
  playNativeStory(run, quest, choice, (index, stage) => {
    result.acts = index + 1;
    if (stage.activity === 'hunt') {
      const ids = Q.questEncounterEnemyIdsV245(quest, stage);
      assert.ok(ids.length > 0 && ids.every(id => run.state.huntsV242.kills.includes(id)));
      result.quarry += ids.length;
    }
  });
  if (run.shelterPilot) result.restedZones = run.state.instancesV241.restedZones.slice();
  if (run.introductions) result.introductions = run.introductions;
  result.alerts = run.events.filter(e => e.type === 'threat').map(e => e.enemy);
  result.contacts = run.events.filter(e => e.type === 'hit').length;
  const state = run.state, completed = state.questsV245.progress[quest.id];
  assert.equal(result.acts, quest.stages.length);
  assert.equal(completed.stage, quest.stages.length);
  for (const act of quest.stages.filter(s => s.activity === 'choose')) {
    assert.equal(completed.choices[act.id], act.choices[choice - 1].id);
  }
  assert.ok(state.distance > 0 && state.health > 0);
  assert.equal(I.activeInstanceZoneV241(state)?.kind, 'clan-hall');
  assert.equal(Q.questJournalV245(state).find(e => e.quest.id === quest.id)?.status, 'ready');
  const recorded = { ...checkpoint, sequence: 1, segments: run.segments };
  assert.equal(C.writeTraversalCheckpointV236(recorded, checkpoint, db).persisted, true);
  const restored = C.readTraversalCheckpointV236(db).checkpoint;
  assert.deepEqual(restored, recorded);
  // This transaction replays every recorded input and checks the baseline.
  // A route that merely reached the final actor earns no receipt.
  const settlement = C.planTraversalReturnV236(save, restored);
  assert.equal(settlement.accepted, true, settlement.lines.join('\n'));
  const next = { ...save, ...settlement.update };
  assert.ok(next.profile.clanMarks - save.profile.clanMarks >= quest.reward.marks);
  assert.deepEqual(next.homeworldQuestsV245.completed, [...ancestors, quest.id]);
  assert.deepEqual(next.homeworldQuestsV245.progress[quest.id], completed);
  const storage = memory();
  assert.equal(S.writeSaveWithStatus(next, storage).persisted, true);
  const loaded = S.loadSaveWithStatus(storage);
  assert.equal(loaded.loaded, true);
  assert.deepEqual(loaded.save.homeworldQuestsV245, next.homeworldQuestsV245);
  assert.equal(C.planTraversalReturnV236(loaded.save, restored).update, null);
  const reopened = world(Q.questSetupFromSaveV245(loaded.save));
  const history = Q.questJournalV245(reopened).find(e => e.quest.id === quest.id).history;
  assert.equal(history.length, quest.stages.length);
  for (const stage of quest.stages.filter(s => s.dialogue?.length)) {
    assert.deepEqual(history.find(h => h.stageId === stage.id).dialogue, stage.dialogue);
  }
  Object.assign(result, { success: true, choices: completed.choices, distance: state.distance, health: state.health,
    segments: run.segments.length, visited: state.instancesV241.visitedZones, saved: true, duplicateRefused: true });
}

if (process.env.HOMEWORLD_V245_ROUTES) {
  const pilot = process.env.HOMEWORLD_V245_PILOT ?? 'direct';
  assert.ok(['direct', 'detour', 'shelter'].includes(pilot));
  const choice = Number(process.env.HOMEWORLD_V245_CHOICE ?? 2);
  assert.ok(choice === 1 || choice === 2);
  for (const quest of nativeSelection(process.env.HOMEWORLD_V245_ROUTES)) {
    test('V245 pilot ' + quest.id + ' · native journey, hall and saved return', () => {
      const result = { id: quest.id, region: quest.regionId, profile: quest.actionProfile, choice, pilot,
        success: false, acts: 0, expectedActs: quest.stages.length, ticks: 0, quarry: 0 };
      try { verifyPilot(quest, choice, result); }
      catch (error) { result.error = String(error.message).slice(0, 300); throw error; }
      finally { console.log('HOMEWORLD_V245_ROUTE:' + JSON.stringify(result)); }
    });
  }
}
