import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const D = loader.load('app/game/systems/homeworldHuntDiscoveryV243.ts');
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const C = loader.load('app/game/systems/homeworldRegionalCombatV243.ts');
const owner = '2026-12-04T20:00:00.000Z';
const clone = value => JSON.parse(JSON.stringify(value));
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function begin(region = 'ash-marches', saved) {
  const zone = E.eliteZoneV242('elite-' + region);
  const scene = { zoneId: zone.id, region, kind: 'elite', level: 0, width: zone.width, height: zone.height, spawn: zone.spawn,
    regionalCombatVersion: 243, collision: (p, r, from) => E.eliteCollisionV242(zone, p, r, from),
    enemySpawns: zone.encounters.flatMap(site => site.kind === 'patrol'
      ? [-1, 0, 1].map((n, i) => ({ id: `${site.id}-guard-${i + 1}`, role: 'guard', x: site.x + n * 100, y: site.y + n * 60 }))
      : [{ ...site, role: site.kind }]) };
  const initial = H.stepHuntsV242(H.createHuntsV242({ rankId: 'elite', expeditions: [], completedContracts: [] }),
    { ...zone.spawn, health: 100, energy: 100, heading: 0 }, scene, {}, 0);
  return { zone, scene, hunts: initial.hunts, content: D.createHuntContentV243(D.huntContentSetupFromCampaignV243(saved, owner)),
    player: { ...zone.spawn, health: 100, mode: 'foot', speed: 0 }, tick: 0, events: [] };
}
function step(run, input = {}, overrides = {}) {
  const context = { zoneId: run.zone.id, region: run.zone.region, player: run.player, hunts: run.hunts,
    input, tick: run.tick, collision: run.scene.collision, ...overrides };
  const result = D.stepHuntContentV243(run.content, context);
  run.content = result.content; run.player = context.player; run.hunts = context.hunts; run.tick++;
  run.events.push(...result.events);
  return result;
}
function hold(run, ticks = 90, input = { interact: true }, overrides = {}) {
  let result;
  for (let i = 0; i < ticks; i++) result = step(run, input, overrides);
  return result;
}
function examine(run, site) {
  run.player = { ...run.player, x: site.x, y: site.y, mode: 'foot', speed: 0 };
  step(run);
  return hold(run, 90);
}
function approach(run, site) {
  run.player = { ...run.player, x: site.x - 244, y: site.y, speed: 0, mode: 'foot' };
  step(run);
  for (let i = 0; i < 122; i++) { run.player = { ...run.player, x: run.player.x + 2 }; step(run); }
  assert.equal(run.content.footDistance, 240);
}
function huntStage(run) { return D.huntDiscoveryContractsV243().find(c => c.zoneId === run.zone.id).stages.find(stage => stage.kind === 'hunt'); }
function quarry(run, stage = huntStage(run)) {
  return run.hunts.zones[run.zone.id].enemies.filter(enemy => stage.role === 'guard' ? enemy.id.startsWith(stage.enemyPrefix) : enemy.id === stage.enemyPrefix);
}
// These are the combat runtime's existing receipts, consumed by the discovery system.
// Native attacks, damage and complete traversal replays have separate integration tests.
function defeatReceipt(run, enemies = quarry(run).slice(0, huntStage(run).count)) {
  const hunts = clone(run.hunts);
  for (const source of enemies) {
    const enemy = hunts.zones[run.zone.id].enemies.find(candidate => candidate.id === source.id);
    enemy.hp = 0; enemy.phase = 'down';
    if (!hunts.kills.includes(enemy.id)) hunts.kills.push(enemy.id);
  }
  return step(run, {}, { hunts });
}
function finishContract(run) {
  const contract = D.huntDiscoveryContractsV243().find(c => c.zoneId === run.zone.id);
  for (const stage of contract.stages) {
    if (run.content.setup.completedStages.includes(stage.id)) continue;
    if (stage.kind === 'hunt') defeatReceipt(run);
    else {
      const site = D.huntDiscoverySiteV243(stage.siteId);
      if (site.footApproach) approach(run, site);
      examine(run, site);
    }
    assert.ok(run.content.completedStages.includes(stage.id), stage.id);
  }
  return contract;
}

test('V243 thirty stable sites give ten regional contracts four distinct ordered progressions and precise quarry destinations', () => {
  const sites = D.huntDiscoverySitesV243(), contracts = D.huntDiscoveryContractsV243();
  assert.equal(sites.length, 30); assert.equal(contracts.length, 10);
  assert.equal(new Set(sites.map(site => site.id)).size, 30);
  assert.equal(new Set(contracts.map(contract => contract.pattern)).size, 4);
  assert.equal(new Set(sites.map(site => site.propRole)).size, 4);
  const state = D.createHuntContentV243({ owner, completedStages: [], completedContracts: [] });
  for (const contract of contracts) {
    assert.equal(D.huntDiscoverySitesV243(contract.zoneId).length, 3);
    assert.equal(contract.stages.length, 4);
    const seen = new Set();
    for (const stage of contract.stages) { assert.ok(stage.prerequisites.every(id => seen.has(id))); seen.add(stage.id); }
    const stage = D.huntContentContractViewsV243(state, contract.region)[0].steps.find(item => item.target);
    assert.equal(stage.target.zoneId, contract.zoneId); assert.ok(stage.target.label.length > 10);
    assert.match(stage.reason, /après les relevés/);
    const zone = E.eliteZoneV242(contract.zoneId);
    assert.ok(zone.encounters.some(encounter => encounter.x === stage.target.x && encounter.y === stage.target.y));
  }
  for (const site of sites) {
    assert.equal(D.huntDiscoverySiteV243(site.id), site);
    assert.ok(site.fragment.length > 80); assert.ok(site.description.length > 30);
    assert.equal(site.studyTicks, 90);
  }
  assert.equal(D.huntDiscoverySiteV243('unknown'), null);
  const ruins = contracts.find(c => c.region === 'first-city-ruins');
  assert.equal(ruins.stages.find(stage => stage.kind === 'hunt').role, 'giant');
  assert.match(ruins.description, /Colosse des Colonnes/);
});

test('V243 every fieldwork site and its return route use the unchanged physical roads outside hazards', () => {
  for (const site of D.huntDiscoverySitesV243()) {
    const zone = E.eliteZoneV242(site.zoneId);
    assert.equal(E.eliteCollisionV242(zone, site, 16), false, site.id);
    assert.equal(E.eliteRouteAccessV242(zone, site, 'foot', 16).blocked, false, site.id);
    assert.ok([...zone.features, ...zone.portals].every(feature => separation(site, feature) > 220), site.id);
    for (const tick of [0, 60, 120, 180, 240, 300]) assert.equal(E.eliteTerrainAtV242(zone, site, tick).damage, 0, site.id);
    for (const [from, to] of [[zone.spawn, site], [site, { ...zone.spawn, label: 'Retour' }]]) {
      const route = E.eliteNavigationV242(zone, from, to, 'foot', 12);
      assert.notEqual(route.status, 'blocked', site.id);
      assert.ok(separation(route.points[0], from) < .001);
      assert.ok(separation(route.points.at(-1), to) < .001);
      for (let i = 1; i < route.points.length; i++) {
        const a = route.points[i - 1], b = route.points[i];
        assert.equal(E.eliteCollisionV242(zone, b, 12, a), false, site.id);
        assert.equal(E.eliteRouteAccessV242(zone, b, 'foot', 12, a).blocked, false, site.id);
        const samples = Math.ceil(separation(a, b) / 80);
        for (let n = 0; n <= samples; n++) assert.equal(E.eliteTerrainAtV242(zone,
          { x: a.x + (b.x - a.x) * n / samples, y: a.y + (b.y - a.y) * n / samples }, 180).damage, 0, site.id);
      }
    }
  }
  // The longest entire contract, including all sites, quarry and return, fits
  // within thirteen minutes of nominal 130u/s walking, leaving time for combat.
  for (const contract of D.huntDiscoveryContractsV243()) {
    const zone = E.eliteZoneV242(contract.zoneId); let from = zone.spawn, length = 0;
    for (const stage of contract.stages) {
      const target = stage.target ?? D.huntDiscoverySiteV243(stage.siteId);
      const route = E.eliteNavigationV242(zone, from, target, 'foot', 12);
      assert.notEqual(route.status, 'blocked'); length += route.distance; from = target;
    }
    length += E.eliteNavigationV242(zone, from, { ...zone.spawn, label: 'Retour' }, 'foot', 12).distance;
    assert.ok(length / 130 < 13 * 60, contract.id + ' ' + length);
  }
});

test('V243 an examination requires ninety held simulation ticks and cannot repeat while E stays down', () => {
  const run = begin(), site = D.huntDiscoverySitesV243(run.zone.id)[0];
  run.player = { ...run.player, ...site };
  const snapshot = clone(run.content), reference = run.content;
  hold(run, 89); assert.equal(run.content.study.ticks, 89); assert.equal(run.content.completedStages.length, 0);
  assert.deepEqual(reference, snapshot, 'prior snapshots stay immutable');
  const done = step(run, { interact: true });
  assert.equal(done.consumed, true); assert.equal(run.content.study, null);
  assert.deepEqual(run.content.completedStages, [site.stageId]); assert.equal(done.events.at(-1).action, 'recorded');
  assert.equal(hold(run, 90).events.length, 0); assert.equal(run.events.filter(event => event.action === 'recorded').length, 1);
  step(run);
  const recall = step(run, { interact: true });
  assert.equal(recall.events[0].action, 'recalled'); assert.equal(recall.events[0].text, site.fragment);
  const view = D.huntDiscoverySiteViewV243(run.content, site);
  assert.equal(view.completed, true); assert.equal(view.reported, false);
});

test('V243 release, motion, damage, fighting, mobility, discontinuity and hazards interrupt the current examination', () => {
  const cases = [
    { name: 'release', input: {} },
    { name: 'motion', input: { interact: true }, player: { x: 8 } },
    { name: 'speed', input: { interact: true }, player: { speed: 4 } },
    { name: 'damage', input: { interact: true }, player: { health: 99 } },
    ...['melee', 'ranged', 'dodge', 'toggleMobility'].map(action => ({ name: action, input: { interact: true, [action]: true } })),
    { name: 'mount', input: { interact: true }, player: { mode: 'mount' } },
    { name: 'hazard', input: { interact: true }, context: { dangerous: true } },
    { name: 'terrain', input: { interact: true }, context: { hazardDamage: 9 } },
    { name: 'zone', input: { interact: true }, context: { zoneId: null, region: null } },
    { name: 'tick', input: { interact: true }, context: { tick: 900 } },
  ];
  for (const item of cases) {
    const run = begin(), site = D.huntDiscoverySitesV243(run.zone.id)[0]; run.player = { ...run.player, x: site.x, y: site.y };
    hold(run, 30);
    if (item.player) run.player = { ...run.player, ...item.player, x: site.x + (item.player.x ?? 0) };
    const result = step(run, item.input, item.context);
    assert.equal(run.content.study, null, item.name); assert.equal(run.content.completedStages.length, 0, item.name);
    assert.equal(result.events[0].action, 'interrupted', item.name);
  }
  const healed = begin(), site = D.huntDiscoverySitesV243(healed.zone.id)[0];
  healed.player = { ...healed.player, x: site.x, y: site.y, health: 80 }; hold(healed, 20);
  healed.player.health = 100; step(healed, { interact: true });
  healed.player.health = 99; step(healed, { interact: true }); assert.equal(healed.content.study, null, 'damage after healing also interrupts');
});

test('V243 nearby blocked, mounted, threatened, invalid or wrong-region actors cannot complete a field study', () => {
  const run = begin(), site = D.huntDiscoverySitesV243(run.zone.id)[0]; run.player = { ...run.player, x: site.x, y: site.y };
  const context = { zoneId: run.zone.id, region: run.zone.region, player: run.player, hunts: run.hunts, input: {}, tick: 0 };
  assert.equal(D.huntContentInteractionV243(run.content, context).ready, true);
  assert.equal(D.huntContentInteractionV243(run.content, { ...context, collision: () => true }).ready, false);
  for (const patch of [{ mode: 'mount' }, { mode: 'vehicle' }, { health: 0 }, { speed: 3 }])
    assert.equal(D.huntContentInteractionV243(run.content, { ...context, player: { ...run.player, ...patch } }).ready, false);
  for (const patch of [{ x: NaN }, { health: Infinity }, { speed: NaN }])
    assert.equal(D.huntContentInteractionV243(run.content, { ...context, player: { ...run.player, ...patch } }), null);
  assert.equal(D.huntContentInteractionV243(run.content, { ...context, region: 'cold-crown' }), null);
  const hunts = clone(run.hunts), enemy = hunts.zones[run.zone.id].enemies[0];
  Object.assign(enemy, { x: site.x + 100, y: site.y, phase: 'pursuit' });
  assert.match(D.huntContentInteractionV243(run.content, { ...context, hunts }).reason, /menaces/);
  assert.equal(D.huntContentInteractionV243(run.content, { ...context, player: { ...run.player, x: site.x + 500 } }), null);
});

test('V243 an announced or active residual regional hazard prevents examination after its enemy is dead', () => {
  const run = begin(), site = D.huntDiscoverySitesV243(run.zone.id)[0]; run.player = { ...run.player, x: site.x, y: site.y };
  const enemy = run.hunts.zones[run.zone.id].enemies.find(candidate => candidate.role === 'boss');
  Object.assign(enemy, { attack: 'slam', attackOrigin: { x: site.x, y: site.y }, target: { x: site.x, y: site.y }, attackRadius: 160 });
  const hazard = C.createRegionalHazardV243(enemy, H.huntAttackShapeV242(enemy), 1);
  assert.ok(hazard);
  Object.assign(enemy, { hp: 0, phase: 'down' });
  run.hunts.zones[run.zone.id].regionalCombatV243.hazards = [hazard];
  const danger = C.regionalHazardAtV243(run.hunts, run.zone.id, site, run.scene.collision);
  assert.ok(danger, 'the shared regional hazard query remains authoritative after defeat');
  hold(run, 95, { interact: true }, { dangerous: !!danger });
  assert.equal(run.content.study, null); assert.equal(run.content.completedStages.length, 0);
  hazard.phase = 'active'; hazard.remaining = hazard.activeTicks;
  const active = C.regionalHazardAtV243(run.hunts, run.zone.id, site, run.scene.collision);
  assert.ok(active); hold(run, 95, { interact: true }, { dangerous: !!active });
  assert.equal(run.content.completedStages.length, 0);
});

test('V243 all ten contracts finish through their own four-stage sequence, without awarding anything at the site', () => {
  for (const definition of D.huntDiscoveryContractsV243()) {
    const run = begin(definition.region), contract = finishContract(run);
    const view = D.huntContentContractViewsV243(run.content, definition.region)[0];
    assert.equal(view.status, 'ready', definition.id); assert.ok(view.steps.every(stage => stage.done));
    assert.equal(run.content.setup.completedContracts.length, 0);
    const settlement = D.settleHuntContentV243(undefined, owner, 'discovery-' + definition.region, run.content, { health: 100, returned: true });
    assert.ok(settlement); assert.deepEqual(settlement.state.completedContracts, [contract.id]);
    assert.equal(settlement.honorDelta, contract.reward.honor); assert.equal(settlement.marksDelta, contract.reward.marks);
    assert.deepEqual(settlement.materials, contract.reward.materials);
  }
});

test('V243 tracks refuse out-of-order examination and require two distinct kills from the designated patrol', () => {
  const run = begin('glass-desert'), sites = D.huntDiscoverySitesV243(run.zone.id);
  const refused = examine(run, sites[2]); assert.equal(refused.consumed, true); assert.equal(run.content.completedStages.length, 0);
  assert.equal(D.huntDiscoverySiteViewV243(run.content, sites[2]).status, 'locked');
  for (const site of sites) examine(run, site);
  const target = quarry(run), foreign = run.hunts.zones[run.zone.id].enemies.find(e => e.role === 'guard' && !target.some(q => q.id === e.id));
  defeatReceipt(run, [foreign]); assert.equal(run.content.completedStages.includes(huntStage(run).id), false);
  defeatReceipt(run, [target[0]]); assert.equal(run.content.completedStages.includes(huntStage(run).id), false);
  defeatReceipt(run, [target[0]]); assert.equal(run.content.creditedKills[huntStage(run).id].length, 1);
  defeatReceipt(run, [target[1]]); assert.equal(run.content.completedStages.includes(huntStage(run).id), true);
});

test('V243 a boss killed before its survey stays uncredited; safe return preserves the survey for a fresh hunt', () => {
  const run = begin(), sites = D.huntDiscoverySitesV243(run.zone.id), target = quarry(run);
  defeatReceipt(run, target); examine(run, sites[0]); examine(run, sites[1]);
  assert.equal(run.content.completedStages.includes(huntStage(run).id), false);
  assert.match(D.huntContentContractViewsV243(run.content, run.zone.region)[0].steps.find(stage => stage.target).reason, /nouvelle sortie/);
  const partial = D.settleHuntContentV243(undefined, owner, 'partial-before', run.content, { health: 100, returned: true });
  assert.equal(partial.honorDelta, 0); assert.deepEqual(partial.state.completedStages, [sites[0].stageId, sites[1].stageId]);
  const next = begin(run.zone.region, partial.state); finishContract(next);
  const settled = D.settleHuntContentV243(partial.state, owner, 'fresh-hunt-run', next.content, { health: 100, returned: true });
  assert.equal(settled.state.completedContracts.length, 1); assert.ok(settled.honorDelta > 0);
});

test('V243 safe approaches accumulate actual continuous foot motion and reset on transport, injury or discontinuity', () => {
  const run = begin('luminous-marshes'), sites = D.huntDiscoverySitesV243(run.zone.id);
  examine(run, sites[0]);
  const blocked = examine(run, sites[1]); assert.equal(blocked.consumed, true); assert.equal(run.content.study, null);
  approach(run, sites[1]); step(run, {}, { player: { ...run.player, mode: 'mount' } }); assert.equal(run.content.footDistance, 0);
  approach(run, sites[1]); step(run, {}, { player: { ...run.player, health: 99 } }); assert.equal(run.content.footDistance, 0);
  approach(run, sites[1]); step(run, {}, { tick: run.tick + 20 }); assert.equal(run.content.footDistance, 0);
  approach(run, sites[1]); examine(run, sites[1]); assert.ok(run.content.completedStages.includes(sites[1].stageId));
});

test('V243 recovery in the ruins accepts the neutralized automaton giant, never the organic boss', () => {
  const run = begin('first-city-ruins'), sites = D.huntDiscoverySitesV243(run.zone.id);
  examine(run, sites[0]);
  defeatReceipt(run, run.hunts.zones[run.zone.id].enemies.filter(enemy => enemy.role === 'boss'));
  examine(run, sites[1]); assert.equal(run.content.completedStages.includes(sites[1].stageId), false);
  defeatReceipt(run); examine(run, sites[1]); examine(run, sites[2]);
  assert.equal(D.huntContentContractViewsV243(run.content, run.zone.region)[0].status, 'ready');
});

test('V243 settlement is owner-bound, immutable, safe-return-only and deduplicated across runs and reloads', () => {
  const run = begin('cold-crown'), contract = finishContract(run), before = clone(run.content);
  for (const outcome of [{ health: 100, returned: false }, { health: 0, returned: true }]) {
    const rescued = D.settleHuntContentV243(undefined, owner, 'rescue-run-243', run.content, outcome);
    assert.equal(rescued.honorDelta, 0); assert.deepEqual(rescued.materials, {}); assert.equal(rescued.state.completedStages.length, 0);
    assert.equal(D.settleHuntContentV243(rescued.state, owner, 'rescue-run-243', run.content, { health: 100, returned: true }), null);
  }
  const paid = D.settleHuntContentV243(undefined, owner, 'physical-run-243', run.content, { health: 100, returned: true });
  assert.deepEqual(run.content, before); assert.equal(paid.honorDelta, contract.reward.honor);
  assert.equal(D.settleHuntContentV243(paid.state, owner, 'physical-run-243', run.content, { health: 100, returned: true }), null);
  const saved = clone(paid.state), next = begin(run.zone.region, saved), site = D.huntDiscoverySitesV243(run.zone.id)[0];
  assert.equal(D.huntDiscoverySiteViewV243(next.content, site).reported, true);
  assert.equal(D.huntContentContractViewsV243(next.content, run.zone.region)[0].status, 'claimed');
  examine(next, site); assert.equal(next.events.filter(event => event.action === 'recorded').length, 0);
  const again = D.settleHuntContentV243(saved, owner, 'second-run-243', next.content, { health: 100, returned: true });
  assert.equal(again.honorDelta, 0); assert.equal(again.marksDelta, 0); assert.deepEqual(again.materials, {}); assert.deepEqual(paid.state, saved);
  assert.equal(D.settleHuntContentV243(saved, 'foreign-owner', 'foreign-run-243', next.content, { health: 100, returned: true }), null);
});

test('V243 campaign/setup validation rejects missing prerequisites, unknown stages, foreign owners and malformed ledgers', () => {
  const first = D.huntDiscoverySitesV243('elite-ash-marches')[0], setup = { owner, completedStages: [], completedContracts: [] };
  assert.equal(D.validHuntContentSetupV243(setup), true);
  for (const invalid of [{}, { ...setup, owner: '' }, { ...setup, extra: true },
    { ...setup, completedStages: ['unknown'] }, { ...setup, completedStages: [first.id, first.id] },
    { ...setup, completedStages: ['discovery-ash-marches-site-2'] }, { ...setup, completedContracts: ['discovery-ash-marches'] }]) {
    assert.equal(D.validHuntContentSetupV243(invalid), false); assert.throws(() => D.createHuntContentV243(invalid));
  }
  const saved = { version: 243, owner, completedStages: [first.id], completedContracts: [], settledRuns: ['saved-run-243'] };
  assert.deepEqual(D.normalizeHuntContentCampaignV243(clone(saved), owner), saved);
  for (const invalid of [{ ...saved, version: 242 }, { ...saved, owner: 'someone-else' }, { ...saved, extra: true },
    { ...saved, settledRuns: ['short'] }, { ...saved, completedStages: [first.id, 'unknown'] }])
    assert.equal(D.normalizeHuntContentCampaignV243(invalid, owner), undefined);
  const forged = D.createHuntContentV243({ ...setup, completedStages: [first.id] });
  assert.equal(D.settleHuntContentV243(undefined, owner, 'forged-run-243', forged, { health: 100, returned: true }), null);
  assert.equal(D.settleHuntContentV243(undefined, owner, 'nan-run-243', D.createHuntContentV243(setup), { health: NaN, returned: true }), null);
});

test('V243 identical held inputs and serialized mid-examination snapshots produce identical evidence', () => {
  const first = begin(), second = begin(), site = D.huntDiscoverySitesV243(first.zone.id)[0];
  for (const run of [first, second]) { run.player = { ...run.player, x: site.x, y: site.y }; hold(run, 47); }
  second.content = clone(second.content); second.hunts = clone(second.hunts);
  hold(first, 43); hold(second, 43);
  assert.deepEqual(second.content, first.content); assert.deepEqual(second.events, first.events);
});
