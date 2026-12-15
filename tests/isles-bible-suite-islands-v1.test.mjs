import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

async function load(path) {
  const bundled = await build({stdin: {contents: `export * from "${path}";`, resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
}
const S = await load('./app/game/isles/islesBibleSuiteSiegeV1');
const I = await load('./app/game/isles/islesBibleSuiteIslandsV1');
const R = S.ISLES_SUITE_SIEGE_RULES_V1, IR = I.ISLES_SUITE_ISLANDS_RULES_V1;
const ZONES = {'I.1': {x: 0, z: 0}, 'I.2': {x: 300, z: 0}, 'I.3': {x: 0, z: 300}, 'I.4': {x: 300, z: 300}};
const centre = (zone, off) => (ZONES[zone] ? {x: ZONES[zone].x + off[0], z: ZONES[zone].z + off[1]} : null);
const step = (st, events = [], dt = 1) => S.stepIslesSuiteSiegeV1(R, st, {dt, seed: 1234, events, centre});

/** Plays the siege to the end with every bonus; returns every step output. */
function playSiege(hunters = 1, roles = {}, flags = []) {
  let st = S.createIslesSuiteSiegeV1(R, {hunters, roles, flags});
  const outs = [];
  const go = (events, dt = 1) => { const o = step(st, events, dt); st = o.state; outs.push(o); return o; };
  go([]);
  for (const id of R.stages[0].lights) go([{type: 'hold', target: id, seconds: 3, hunter: 'a'}]);
  for (let i = 0; i < S.islesSuiteSiegeGuardsV1(R, st); i++) go([{type: 'kill', personType: 'militaire'}]);
  assert.equal(R.stages[st.stage].id, 'base');
  const kills = S.islesSuiteSiegeBaseKillsV1(R, st);
  for (let i = 0; i < kills; i++) go([{type: 'kill', personType: 'militaire'}]);
  while (R.stages[st.stage].id === 'base') go([], 10);
  assert.equal(R.stages[st.stage].id, 'chantier');
  for (const b of R.stages[2].boats) go([{type: 'boatHit', boat: b.id, damage: 1000}]);
  assert.equal(R.stages[st.stage].id, 'piste');
  go([{type: 'helicopterHit', damage: 1000}]);
  assert.equal(R.stages[st.stage].id, 'labo');
  for (const r of R.stages[4].relics) go([{type: 'hold', target: r.id, seconds: 2}]);
  go([{type: 'bossDown', boss: 'varenne'}]);
  return {st, outs};
}

test('the siege plays its five stages in the Bible order', () => {
  assert.deepEqual(R.stages.map(s => s.id), ['digue', 'base', 'chantier', 'piste', 'labo']);
  const {st, outs} = playSiege();
  assert.equal(st.status, 'won');
  const reward = outs.find(o => o.reward)?.reward;
  assert.ok(reward);
  assert.equal(reward.items[0].id, 'arme-ancienne-ironhook');
  assert.ok(reward.flags.includes('caporal-awake') && reward.flags.includes('siege-ironhook-done'));
  assert.equal(reward.honor, R.reward.honor + 600 + 500 + 800);
  assert.equal(outs.filter(o => o.reward).length, 1);
  assert.equal(outs.find(o => o.startBoss)?.startBoss, 'varenne');
  assert.ok(outs.some(o => o.lines.some(l => l.speaker.includes('Haddad'))));
});

test('the base stage raises the alert to 3, and being seen on the causeway does too', () => {
  let st = S.createIslesSuiteSiegeV1(R, {hunters: 1});
  assert.equal(step(st).alertAtLeast, 0);
  const seen = step(st, [{type: 'spotted'}]);
  assert.equal(seen.alertAtLeast, 3);
  assert.equal(seen.state.spotted, true);
  st = seen.state;
  for (const id of R.stages[0].lights) st = step(st, [{type: 'hold', target: id, seconds: 3}]).state;
  let out;
  for (let i = 0; i < 6; i++) { out = step(st, [{type: 'kill', personType: 'militaire'}]); st = out.state; }
  assert.equal(R.stages[st.stage].id, 'base');
  assert.equal(out.alertAtLeast, 3);
});

test('boats escape on their timer and add waves at the airfield; Haddad hurt costs honor and a fault', () => {
  let st = S.createIslesSuiteSiegeV1(R, {hunters: 1});
  st = {...st, stage: 2, boats: {'vedette-1': {health: 160, state: 'moored'}, 'vedette-2': {health: 160, state: 'moored'}, 'vedette-3': {health: 200, state: 'moored'}}};
  const out = step(st, [], 200);
  assert.equal(R.stages[out.state.stage].id, 'piste');
  assert.ok(Object.values(out.state.boats).every(b => b.state === 'escaped'));
  const late = S.islesSuiteSiegeWavesDueV1(R, {...out.state, stageSeconds: 1000}, {seed: 1, centre: {x: 0, z: 0}});
  assert.equal(late.length, R.stages[3].waves.max.solo + 3);
  const rew = S.islesSuiteSiegeRewardV1(R, {...out.state, haddadHurt: true});
  assert.equal(rew.faults, 1);
  assert.equal(rew.medals.allBoats, false);
});

test('the helicopter takes off at its timer when not brought down', () => {
  let st = S.createIslesSuiteSiegeV1(R, {hunters: 1});
  st = {...st, stage: 3, helicopter: {health: 300, state: 'grounded'}};
  const out = step(st, [], R.stages[3].helicopter.takeoffSeconds + 1);
  assert.equal(R.stages[out.state.stage].id, 'labo');
  assert.equal(out.state.helicopter.state, 'airborne');
});

test('waves are deterministic, scale with hunters, and are never dropped twice', () => {
  const st = {...S.createIslesSuiteSiegeV1(R, {hunters: 4}), stage: 1, stageSeconds: 500};
  const a = S.islesSuiteSiegeWavesDueV1(R, st, {seed: 9, centre: {x: 0, z: 0}});
  const b = S.islesSuiteSiegeWavesDueV1(R, st, {seed: 9, centre: {x: 0, z: 0}});
  assert.deepEqual(a, b);
  assert.equal(a.length, R.stages[1].waves.max.room);
  assert.equal(a[0].people.length, 2 + 3);
  assert.equal(S.islesSuiteSiegeWavesDueV1(R, {...st, waves: a.map(w => w.id)}, {seed: 9, centre: {x: 0, z: 0}}).length, 0);
});

test('roles are suggestions; sabotage holds faster; intel eases the siege', () => {
  assert.deepEqual(S.islesSuiteSiegeSuggestedRolesV1(R, 4), ['eclaireur', 'sabotage', 'assaut', 'tireur']);
  assert.deepEqual(S.islesSuiteSiegeSuggestedRolesV1(R, 9), ['eclaireur', 'sabotage', 'assaut', 'tireur']);
  const st = S.createIslesSuiteSiegeV1(R, {hunters: 2, roles: {a: 'sabotage'}, flags: ['intel-mouettes']});
  assert.equal(S.islesSuiteSiegeGuardsV1(R, st), 4);
  assert.equal(step(st, [{type: 'hold', target: 'projecteur-1', seconds: 2, hunter: 'a'}]).state.lightsCut.length, 1);
  assert.equal(step(st, [{type: 'hold', target: 'projecteur-1', seconds: 2, hunter: 'b'}]).state.lightsCut.length, 0);
});

test('a wipe fails the stage, retry resumes it, save keeps the checkpoint, and the Caporal waits for night', () => {
  let st = {...S.createIslesSuiteSiegeV1(R, {hunters: 1}), stage: 2};
  st = step(st, [{type: 'wipe'}]).state;
  assert.equal(st.status, 'failed');
  st = S.islesSuiteSiegeRetryV1(R, st);
  assert.equal(st.status, 'running'); assert.equal(st.stage, 2); assert.equal(st.stageSeconds, 0);
  const saved = S.islesSuiteSiegeSaveV1(st);
  assert.equal(S.islesSuiteSiegeLoadV1(R, saved, {hunters: 1}).stage, 2);
  const ctx = {flags: ['caporal-awake'], taken: false, night: true, alert: 0, island: 'ironhook', zoneAt: z => ZONES[z] ?? null};
  assert.ok(S.islesSuiteCaporalSpawnV1(R, ctx));
  assert.equal(S.islesSuiteCaporalSpawnV1(R, {...ctx, night: false}), null);
  assert.equal(S.islesSuiteCaporalSpawnV1(R, {...ctx, flags: []}), null);
});

// ---------------- Islands ----------------
const ALL_OPEN = ['solana', 'highland', 'navigateur', 'brisants', 'mouettes', 'cendres', 'petite-ember'];
const NAMED = ['I-PNJ-07', 'I-PNJ-10', 'I-PNJ-11', 'I-PNJ-12', 'I-PNJ-13', 'I-PNJ-14', 'I-PNJ-17'];

test('every island of the suite has missions given by named people of the Bible, with lines and rewards', () => {
  for (const island of [...ALL_OPEN, 'nihon']) assert.ok(I.islesSuiteMissionsForIslandV1(IR, island).length > 0, island);
  const ids = new Set();
  for (const m of IR.missions) {
    assert.ok(!ids.has(m.id), m.id); ids.add(m.id);
    assert.ok(NAMED.includes(m.giver.id), m.id);
    assert.ok(m.lines.some(l => l.on === 'start') && m.lines.some(l => l.on === 'done'), m.id);
    assert.ok(m.reward.honor > 0, m.id);
    assert.ok(I.islesSuiteMissionStepsV1(m).length > 0, m.id);
    for (const o of m.objectives) for (const t of [...(o.targets ?? [])]) assert.ok(!IR.neverTargets.includes(t), m.id);
  }
  for (const giver of ['Barnes', 'Reyes', 'Petrov']) assert.ok(IR.missions.some(m => m.giver.name.includes(giver)), giver);
});

test('Nihon opens last: after the siege and every other island', () => {
  const nih = IR.missions.find(m => m.id === 'SU-NIH-01');
  const base = {done: {}, flags: [], night: true, reputation: 10, openIslands: ALL_OPEN};
  assert.equal(I.islesSuiteMissionAvailableV1(IR, nih, base), false);
  assert.equal(I.islesSuiteMissionAvailableV1(IR, nih, {...base, flags: ['siege-ironhook-done'], openIslands: ALL_OPEN.slice(1)}), false);
  assert.equal(I.islesSuiteMissionAvailableV1(IR, nih, {...base, flags: ['siege-ironhook-done']}), true);
  assert.equal(IR.order.at(-1), 'nihon');
});

test('a mission plays its objectives in order and fails when a spared person is hurt', () => {
  const m = IR.missions.find(x => x.id === 'SU-BRI-01');
  let {progress} = I.islesSuiteMissionStartV1(m);
  let out = I.islesSuiteMissionEventV1(IR, m, progress, [{type: 'kill', personType: 'mutin', armed: true, zone: 'brisants'}]);
  assert.equal(out.progress.step, 0, 'reach comes first');
  out = I.islesSuiteMissionEventV1(IR, m, out.progress, [{type: 'reach', zone: 'brisants', night: false}, {type: 'kill', personType: 'mutin', armed: true, zone: 'brisants'}]);
  assert.equal(out.progress.status, 'done');
  assert.equal(out.reward, m.reward);
  ({progress} = I.islesSuiteMissionStartV1(m));
  out = I.islesSuiteMissionEventV1(IR, m, progress, [{type: 'hurt', personType: 'detenu'}]);
  assert.equal(out.progress.status, 'failed');
  assert.ok(out.lines.some(l => l.speaker.includes('Reyes')));
});

test('a child hurt always fails a mission, and children never count as a kill', () => {
  const m = IR.missions.find(x => x.id === 'SU-PEM-01');
  const {progress} = I.islesSuiteMissionStartV1(m);
  assert.equal(I.islesSuiteMissionEventV1(IR, m, progress, [{type: 'hurt', personType: 'enfant'}]).progress.failedBy, 'child');
  assert.equal(I.islesSuiteTargetableV1(IR, 'lyceen'), false);
});

test('Lune-Fendue appears only on Nihon, at night, after the cordon stage; the bounty after the crossing', () => {
  const ctx = {island: 'nihon', night: true, done: {'SU-NIH-01': 'done', 'SU-NIH-02': 'done'}, taken: [], seed: 7, zoneAt: () => ({x: 100, z: 100})};
  const spawns = I.islesSuiteLegendarySpawnsV1(IR, ctx);
  assert.equal(spawns.length, 1); assert.equal(spawns[0].id, 'lune-fendue');
  assert.deepEqual(I.islesSuiteLegendarySpawnsV1(IR, ctx), spawns);
  assert.equal(I.islesSuiteLegendarySpawnsV1(IR, {...ctx, night: false}).length, 0);
  assert.equal(I.islesSuiteLegendarySpawnsV1(IR, {...ctx, done: {'SU-NIH-01': 'done'}}).length, 0);
  assert.equal(I.islesSuiteLegendarySpawnsV1(IR, {...ctx, taken: ['lune-fendue']}).length, 0);
  assert.equal(I.islesSuiteLegendaryTrophyV1(IR, 'lune-fendue').label, 'Le crâne de Lune-Fendue');
  assert.equal(I.islesSuiteBountiesOpenV1(IR, {island: 'nihon', night: true, done: {'SU-NIH-01': 'done'}, taken: []}).length, 1);
  assert.equal(I.islesSuiteBountiesOpenV1(IR, {island: 'nihon', night: false, done: {'SU-NIH-01': 'done'}, taken: []}).length, 0);
});

test('the islet intel feeds the siege flags', () => {
  const flags = IR.missions.flatMap(m => m.reward.flags ?? []);
  for (const f of Object.keys(R.intel)) assert.ok(flags.includes(f), f);
});

test('the islets of the suite resolve to the archipelago islets and the Bible zones; their lairs exist in the travel registry', async () => {
  const {readFile} = await import('node:fs/promises');
  const arch = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
  const bible = JSON.parse(await readFile('app/game/data/islesBibleWorldV1.json', 'utf8'));
  const travel = JSON.parse(await readFile('app/game/data/islesHunterTravelV1.json', 'utf8'));
  const zonesOf = obj => { const out = new Map(); (function walk(v) { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (x && typeof x === 'object' && x.role === 'islet') out.set(k, x); walk(x); } })(obj); return out; };
  const isletZones = zonesOf(bible);
  for (const key of ['navigateur', 'brisants', 'mouettes', 'cendres', 'petite-ember']) {
    const island = I.islesSuiteIslandIdV1(IR, key), zone = I.islesSuiteZoneIdV1(IR, key);
    assert.ok(arch.islets.some(islet => islet.id === island), key + ' → ' + island);
    assert.equal(isletZones.get(zone)?.island, island, key + ' → ' + zone);
    assert.equal(I.islesSuiteIslandKeyV1(IR, island), key);
    assert.ok(I.islesSuiteMissionsForIslandV1(IR, island).length >= 1, 'missions found by archipelago id ' + island);
  }
  // Open islands given with archipelago ids work as well as the suite keys.
  const archOpen = ['solana', 'highland', 'navigator', 'breakwater', 'gull-rock', 'cinder-rocks', 'little-ember'];
  assert.equal(I.islesSuiteNihonOpenV1(IR, {flags: ['siege-ironhook-done'], openIslands: archOpen}), true);
  // Events reported with the Bible zone and place ids advance the mission.
  const nav = IR.missions.find(m => m.id === 'SU-NAV-01');
  const {progress} = I.islesSuiteMissionStartV1(nav);
  const after = I.islesSuiteMissionEventV1(IR, nav, progress, [{type: 'reach', zone: 'NV.1', place: 'NV.1-statue', night: true}]);
  assert.equal(after.progress.step, 1);
  const legacy = I.islesSuiteMissionEventV1(IR, nav, progress, [{type: 'reach', zone: 'navigateur', place: 'navigateur-statue', night: true}]);
  assert.equal(legacy.progress.step, 1);
  // Every lair a mission opens is in the travel registry.
  for (const m of IR.missions) if (m.reward.lair) assert.ok(travel.lairs.some(l => l.id === m.reward.lair), m.reward.lair);
  assert.equal(travel.lairs.find(l => l.id === 'petite-ember-cratere').zone, 'PE.1');
  assert.equal(travel.lairs.find(l => l.id === 'nihon-poudriere').zone, '15.5');
});
