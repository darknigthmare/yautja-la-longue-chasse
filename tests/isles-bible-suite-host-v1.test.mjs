import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteHostV1";'
  + ' export {islesSuiteGrayhavenGameDayOfV1, ISLES_SUITE_GRAYHAVEN_RULES_V1} from "./app/game/isles/islesBibleSuiteGrayhavenV1";'
  + ' export {ISLES_SUITE_TRIALS_V1} from "./app/game/isles/islesBibleSuiteTrialsV1";'
  + ' export {ISLES_SUITE_EVENTS_V1} from "./app/game/isles/islesBibleSuiteEventsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const H = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

// A fake archipelago: every zone id resolves to a point far from the others (deterministic from the id).
const zoneAt = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return {x: (h % 997) * 400, z: ((h >> 10) % 997) * 400}; };
const ISLANDS = ['saltmarsh', 'shallows', 'verdant', 'solana', 'hollowpine', 'redmesa', 'tallgrass', 'highland', 'frost-isle', 'calder', 'ironhook', 'grayhaven'];
const ZONES = ISLANDS.flatMap((island, i) => [0, 1].map(k => ({id: island + '.' + k, island, x: i * 10000 + k * 300, z: 0, radius: 80})));
const CHILDREN = ['lyceen', 'enfant'];

/** An input where nothing happens; `more` overrides fields. */
const input = (more = {}) => ({dt: 1, nowSeconds: 1000, worldHours: 12, hour: 12, night: false, weather: 'clair', alertOf: () => 0, island: 'verdant', zoneAt,
  hunter: {x: -50000, y: 0, z: -50000, grounded: true, cloaked: false, health: 1}, honor: 0, badBlood: false, reputation: 1, visited: ['verdant'],
  discoveredLairs: [], openIslands: ['verdant'], missionsDone: {}, storyFlags: [], ...more});
const fresh = (seed = 7, more = {}) => H.createIslesBibleSuiteV1(undefined, {worldSeed: seed, zones: ZONES, ...more});

test('a fresh suite saves as {v: 1} and a missing field of a new hunter is not a veteran', () => {
  const s = fresh();
  assert.deepEqual(H.islesBibleSuiteSaveV1(s), {v: 1});
  assert.equal(s.onboarding.guided.status, 'pending');
  assert.equal(s.siege, null);
  assert.deepEqual(s.rewards.materials, {bone: 0, leather: 0, components: 0, fragments: 0});
  assert.ok(s.rivals.rivals.length >= 2, 'rivals created from the seed');
  // Garbage in: still a fresh suite.
  assert.deepEqual(H.islesBibleSuiteSaveV1(H.createIslesBibleSuiteV1({v: 1, rewards: 'x', trials: 3, siege: [], flags: [1]}, {worldSeed: 7, zones: ZONES})), {v: 1});
});

test('save round-trip: what is saved reloads to the same save', () => {
  let s = fresh();
  let r = H.stepIslesBibleSuiteV1(s, input({kills: [{id: 'a1', kind: 'animal', type: 'alligator', armed: false, blade: true, fault: false, x: 0, z: 0}],
    effects: {fragments: 2, components: 1, lairs: [], trials: ['passes-des-shallows'], revealMap: ['verdant']}}));
  s = r.state;
  for (let i = 0; i < 20; i++) s = H.stepIslesBibleSuiteV1(s, input({dt: 0.5, nowSeconds: 1001 + i})).state;
  const saved = JSON.parse(JSON.stringify(H.islesBibleSuiteSaveV1(s)));
  assert.ok(saved.rewards && saved.trials, 'materials and trials kept');
  assert.ok(saved.trials.unlocked.includes('passes-des-shallows'));
  const back = H.createIslesBibleSuiteV1(saved, {worldSeed: 7, zones: ZONES});
  assert.deepEqual(H.islesBibleSuiteSaveV1(back), saved);
});

test('a kill gives materials (and a child kill gives nothing)', () => {
  const r = H.stepIslesBibleSuiteV1(fresh(), input({kills: [{id: 'a1', kind: 'animal', type: 'alligator', armed: false, blade: false, fault: false, x: 0, z: 0},
    {id: 'p1', kind: 'person', type: 'braconnier', armed: true, blade: false, fault: false, x: 0, z: 0}]}));
  const m = r.state.rewards.materials;
  assert.ok(m.bone + m.leather > 0, 'bone or leather from the alligator');
  assert.ok(m.components > 0, 'components from the armed man');
  assert.ok(r.out.notes.some(n => n.startsWith('Os + ')));
  const child = H.stepIslesBibleSuiteV1(fresh(), input({kills: [{id: 'c1', kind: 'person', type: 'lyceen', armed: false, blade: false, fault: true, x: 0, z: 0}]}));
  assert.deepEqual(child.state.rewards.materials, {bone: 0, leather: 0, components: 0, fragments: 0});
});

test('a trial run: start with G at the first ring, pass the rings, gold medal and honour', () => {
  const trial = H.ISLES_SUITE_TRIALS_V1.trials.find(t => t.id === 'toits-de-calder');
  const a = zoneAt(trial.zone), rings = trial.rings.map(r => ({x: a.x + r.at[0], y: r.h, z: a.z + r.at[1]}));
  const at = (p, more = {}) => input({island: 'calder', visited: ['calder'], hour: 22, night: true, hunter: {x: p.x, y: p.y, z: p.z, grounded: false, cloaked: false, health: 1}, ...more});
  let s = fresh(), t = 5000;
  let r = H.stepIslesBibleSuiteV1(s, at(rings[0], {nowSeconds: t}));
  assert.match(r.out.hud.hint ?? '', /Les toits de Calder/);
  r = H.stepIslesBibleSuiteV1(r.state, at(rings[0], {nowSeconds: ++t, interact: true}));
  assert.equal(r.state.run.phase, 'running');
  let honor = 0;
  for (const ring of rings) { r = H.stepIslesBibleSuiteV1(r.state, at(ring, {nowSeconds: t += 2})); honor += r.out.honor; }
  assert.equal(r.state.run.phase, 'finished');
  assert.equal(r.state.run.medal, 'or');
  assert.equal(honor, 150);
  const list = H.islesBibleSuiteTrialListV1(r.state, {visited: ['calder'], reputation: 1, hour: 22, weather: 'clair'});
  const row = list.find(x => x.id === 'toits-de-calder');
  assert.deepEqual(row.medals, ['or']);
  assert.equal(row.best, (rings.length - 1) * 2);
});

test('rivals and Thar-Kesh step the same for the same seed', () => {
  const run = seed => {
    let s = fresh(seed);
    const outs = [];
    for (let i = 0; i < 120; i++) {
      const r = H.stepIslesBibleSuiteV1(s, input({dt: 0.25, nowSeconds: 1000 + i / 4, worldHours: 100 + i / 4, openIslands: ISLANDS.slice(0, 8), island: 'saltmarsh',
        hunter: {x: 10, y: 0, z: 10, grounded: true, cloaked: false, health: 1},
        prey: [{id: 'croc', species: 'alligator', island: 'saltmarsh', x: 50, z: 0, alive: true}, {id: 'kid', species: 'alligator', island: 'saltmarsh', x: 40, z: 0, alive: true, child: true}]}));
      s = r.state; outs.push(r.out);
    }
    return {s, outs};
  };
  const a = run(11), b = run(11);
  assert.deepEqual(H.islesBibleSuiteSaveV1(a.s), H.islesBibleSuiteSaveV1(b.s));
  assert.deepEqual(a.outs.map(o => o.render.rivals), b.outs.map(o => o.render.rivals));
  assert.equal(a.s.thar.status, 'roaming', 'Thar-Kesh appears once enough islands are open');
  assert.ok(a.outs.some(o => o.notes.length), 'his arrival is told');
  assert.ok(a.outs.every(o => !o.preyTaken.some(p => p.id === 'kid')), 'a child is never taken');
  assert.ok(H.islesBibleSuiteSaveV1(a.s).thar, 'Thar-Kesh is saved once awake');
});

test('Grayhaven: the harbour festival forbids combat', () => {
  const R = H.ISLES_SUITE_GRAYHAVEN_RULES_V1, h = H.islesSuiteGrayhavenGameDayOfV1(R, 8, 14) * 24 + 21, c = zoneAt(R.feast.spot.zone);
  const square = {x: c.x + R.feast.spot.offset[0], y: 0, z: c.z + R.feast.spot.offset[1], grounded: true, cloaked: true, health: 1};
  const r = H.stepIslesBibleSuiteV1(fresh(), input({island: 'grayhaven', worldHours: h, hour: 21, night: true, hunter: square, missionsDone: {'I-GH-01': 'done'}}));
  assert.equal(r.out.combatForbidden, true);
  assert.match(r.out.hud.combatForbidden, /fête du port/);
  const noon = H.stepIslesBibleSuiteV1(fresh(), input({island: 'grayhaven', worldHours: 12, hunter: square, missionsDone: {'I-GH-01': 'done'}}));
  assert.equal(noon.out.combatForbidden, false);
});

test('onboarding: an older save of a veteran skips the guided hunt; a new one does not', () => {
  assert.equal(fresh(7, {legacy: {reputation: 3, missionsDone: {}}}).onboarding.guided.status, 'done');
  assert.equal(fresh(7, {legacy: {reputation: 1, missionsDone: {'I-MP-01': 'done'}}}).onboarding.guided.status, 'done');
  assert.equal(fresh(7, {legacy: {reputation: 1, missionsDone: {}}}).onboarding.guided.status, 'pending');
  // The field exists: the legacy rule no longer applies.
  assert.equal(H.createIslesBibleSuiteV1({v: 1}, {worldSeed: 7, zones: ZONES, legacy: {reputation: 9, missionsDone: {}}}).onboarding.guided.status, 'pending');
  // A veteran's skip is kept by the save.
  const vet = fresh(7, {legacy: {reputation: 3, missionsDone: {}}});
  assert.equal(H.createIslesBibleSuiteV1(JSON.parse(JSON.stringify(H.islesBibleSuiteSaveV1(vet))), {worldSeed: 7, zones: ZONES}).onboarding.guided.status, 'done');
});

test('children are never spawned as targets (events over many days, siege, Grayhaven)', () => {
  assert.equal(H.islesBibleSuiteTargetableV1('lyceen'), false);
  assert.equal(H.islesBibleSuiteTargetableV1('enfant'), false);
  let s = H.startIslesBibleSuiteSiegeV1(fresh(3), {hunters: 2});
  const spawns = [];
  const islands = [...new Set(H.ISLES_SUITE_EVENTS_V1.list.map(e => e.island))];
  for (let hour = 0; hour < 24 * 30; hour++) {
    const island = islands[hour % islands.length];
    const r = H.stepIslesBibleSuiteV1(s, input({dt: 1, nowSeconds: hour * 3600, worldHours: hour, hour: hour % 24, night: hour % 24 >= 20 || hour % 24 < 5,
      island, visited: islands, openIslands: islands, hurt: ['lyceen']}));
    s = r.state; spawns.push(...r.out.spawns);
  }
  for (let i = 0; i < 30; i++) { const r = H.stepIslesBibleSuiteV1(s, input({island: 'ironhook', nowSeconds: 9e6 + i})); s = r.state; spawns.push(...r.out.spawns); }
  assert.ok(spawns.some(sp => sp.source === 'event'), 'events placed their participants');
  assert.ok(spawns.every(sp => !CHILDREN.includes(sp.type)), 'no child spawned');
  assert.ok(spawns.filter(sp => sp.targetable).every(sp => !CHILDREN.includes(sp.type)));
});

test('the old siege is replaced: I-SG-01 done in an older save becomes the siege won', () => {
  assert.equal(H.islesBibleSuiteSuppressOldSiegeV1(), true);
  assert.deepEqual(H.islesBibleSuiteFilterOldSiegeV1([{id: 'I-SG-01'}, {id: 'I-MP-01'}]), [{id: 'I-MP-01'}]);
  const s = fresh(7, {legacy: {reputation: 5, missionsDone: {'I-SG-01': 'done'}}});
  assert.equal(H.islesBibleSuiteSiegeWonV1(s), true);
  for (const flag of ['siege-ironhook-done', 'caporal-awake', 'ironhook-relics-all']) assert.ok(s.islands.flags.includes(flag), flag);
  const saved = JSON.parse(JSON.stringify(H.islesBibleSuiteSaveV1(s)));
  assert.equal(saved.siege.won, true);
  const back = H.createIslesBibleSuiteV1(saved, {worldSeed: 7, zones: ZONES});
  assert.equal(H.islesBibleSuiteSiegeWonV1(back), true);
  assert.equal(H.startIslesBibleSuiteSiegeV1(back, {hunters: 1}), back, 'a won siege never restarts');
  // Without the old mission done, no siege until it is started.
  assert.equal(fresh(7, {legacy: {reputation: 5, missionsDone: {}}}).siege, null);
  // Le Caporal can now appear on Ironhook at night with a low alert.
  const r = H.stepIslesBibleSuiteV1(back, input({island: 'ironhook', night: true, hour: 23}));
  assert.ok(r.out.spawns.some(sp => sp.source === 'caporal' && sp.targetable));
});

test('lair panel, upgrade and ship destinations use the rewards', () => {
  let s = fresh();
  s = {...s, rewards: {...s.rewards, materials: {bone: 999, leather: 999, components: 999, fragments: 0}}};
  const lair = 'verdant-chutes';
  const panel = H.islesBibleSuiteLairPanelV1(s, lair, [lair]);
  assert.equal(panel.level, 0);
  assert.ok(panel.upgrade.ok);
  const r = H.stepIslesBibleSuiteV1(s, input({discoveredLairs: [lair]}));
  assert.ok(r.out.shipDestinations.some(l => l.id === lair));
  assert.ok(r.out.openLairs.includes(lair));
  assert.equal(H.useIslesBibleSuiteLairServiceV1(s, lair, 'heal', [lair]).ok, false, 'heal needs level 1');
  const up = H.upgradeIslesBibleSuiteLairV1(s, lair, [lair]);
  assert.equal(up.upgraded, true);
  assert.equal(H.islesBibleSuiteLairPanelV1(up.state, lair, [lair]).level, 1);
  assert.equal(H.useIslesBibleSuiteLairServiceV1(up.state, lair, 'heal', [lair]).heal, 1);
});

test('recette R4: the siege is spotted only by a real detection after it starts, never by the ambient alert of Ironhook', () => {
  // The feed: a report or a shot at the hunter is a detection; a shot at a secondary target, a panic or reinforcements are not.
  assert.equal(H.islesBibleSuiteSpottedV1([]), false);
  assert.equal(H.islesBibleSuiteSpottedV1([{type: 'panic'}, {type: 'reinforcements'}, {type: 'shot', targetId: 'drone'}]), false);
  assert.equal(H.islesBibleSuiteSpottedV1([{type: 'report'}]), true);
  assert.equal(H.islesBibleSuiteSpottedV1([{type: 'shot'}]), true);
  // Arrival on Ironhook under the cordon's alert: running siege, not spotted.
  let s = H.startIslesBibleSuiteSiegeV1(fresh(11), {hunters: 1});
  const at = {island: 'ironhook', visited: ['ironhook'], openIslands: ['ironhook'], alertOf: () => 5};
  for (let i = 0; i < 5; i++) s = H.stepIslesBibleSuiteV1(s, input({...at, dt: 0.5, nowSeconds: 1000 + i, spotted: false})).state;
  assert.equal(s.siege.status, 'running');
  assert.equal(s.siege.spotted, false);
  // A real detection at the digue then counts.
  s = H.stepIslesBibleSuiteV1(s, input({...at, dt: 0.5, nowSeconds: 1010, spotted: true})).state;
  assert.equal(s.siege.spotted, true);
});
