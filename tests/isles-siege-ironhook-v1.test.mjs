import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: 'export * from "./' + file + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const G = await load('app/game/isles/islesSiegeIronhookV1');
const MI = await load('app/game/isles/islesMissionsV1');
const B = await load('app/game/isles/islesBossV1');
const RT = await load('app/game/isles/islesRealtimeV1');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const SIEGE = await json('app/game/data/islesSiegeIronhookV1.json');
const M = await json('app/game/data/islesMissionsV1.json');
const BOSSES = await json('app/game/data/islesBossesV1.json');
const A = await json('app/game/data/islesArchipelagoV1.json');
const LIVING = await json('app/game/data/islesLivingWorldV1.json');
const IRONHOOK = A.islets.find(i => i.id === 'ironhook');
const zoneAt = id => { const z = IRONHOOK.zones.find(item => item.id === id); return z ? {x: z.at[0] * 4000, z: z.at[1] * 4000} : null; };
const SEED = 4242;

test('the mission: the four zones of Ironhook in the decided order, then leave', () => {
  const m = SIEGE.mission;
  assert.equal(m.island, 'ironhook');
  assert.ok(m.id.length <= 32);
  assert.deepEqual(m.steps.map(s => s.kind + ':' + s.zone), ['reach:I.2', 'hold:I.4', 'clue:I.3', 'boss:I.1', 'leave:I.1']);
  for (const s of m.steps) assert.ok(zoneAt(s.zone), s.zone);
  for (const zone of Object.values(m.population)) for (const type of [...Object.keys(zone.day ?? {}), ...Object.keys(zone.night ?? {})]) assert.ok(LIVING.people.types[type], type);
  assert.equal(m.steps[3].boss, SIEGE.boss.id);
  assert.equal(SIEGE.alertFloor, 4);
});

test('the siege joins the missions once, after the Hale arc', async () => {
  const rules = G.islesSiegeMissionRulesV1(M, SIEGE);
  assert.equal(rules.list.length, M.list.length + 1);
  assert.equal(rules.list.at(-1).id, 'I-SG-01');
  assert.equal(G.islesSiegeMissionRulesV1(rules, SIEGE), rules);
  assert.equal(M.list.length, (await json('app/game/data/islesMissionsV1.json')).list.length);
});

test('solo: the mission plays to the end with the rules of the missions (reach, hold G, read G, the commander, leave)', () => {
  const rules = G.islesSiegeMissionRulesV1(M, SIEGE);
  let state = MI.createIslesMissionStateV1();
  const events = [];
  const ctx = (hunter, more = {}) => ({hunter: {...hunter, y: 0}, islandId: 'ironhook', night: true, interact: false, interactHeld: false, dt: 0.5, zoneAt,
    killed: [], civilianHurt: false, alert: 4, reported: false, ...more});
  const go = (hunter, more, n = 1) => { for (let i = 0; i < n; i++) { const out = MI.stepIslesMissionV1(rules, state, 10, {}, ctx(hunter, more)); state = out.state; events.push(...out.events); } };
  go(zoneAt('I.2'), {});
  assert.equal(state.id, 'I-SG-01');
  go(zoneAt('I.2'), {});
  assert.equal(state.step, 1);
  go(zoneAt('I.4'), {interactHeld: true}, 20);
  assert.equal(state.step, 2);
  go(zoneAt('I.3'), {interact: true});
  assert.equal(state.step, 3);
  assert.ok(events.some(e => e.type === 'read' && /Varenne/.test(e.text)));
  go(zoneAt('I.1'), {});
  assert.equal(state.step, 3);
  go(zoneAt('I.1'), {bossDefeated: ['varenne']});
  assert.equal(state.step, 4);
  const away = zoneAt('I.1');
  go({x: away.x + 1000, z: away.z}, {});
  const done = events.find(e => e.type === 'done');
  assert.ok(done && done.mission === 'I-SG-01' && done.honor >= SIEGE.mission.reward.honor);
});

test('the commander: original, three phases, a jammer to destroy, then she can be beaten', () => {
  const rules = G.islesSiegeBossRulesV1(BOSSES, SIEGE, 1);
  assert.ok(rules.bosses.kost && rules.bosses.hale && rules.bosses.varenne);
  assert.equal(rules.bosses.varenne.health, SIEGE.boss.health);
  const def = SIEGE.boss;
  assert.equal(def.phases.length, 3);
  assert.equal(def.phases[0].until.part, 'jammer');
  assert.ok(def.defeat && !def.choice);
  const origin = {x: 100, y: 0, z: 100};
  let state = B.createIslesBossV1(rules, 'varenne', origin, 7), events = [];
  const step = hits => { const out = B.stepIslesBossV1(rules, state, {hunter: {x: 160, y: 0, z: 100}, cloaked: true, moving: false, hits}, 0.25); state = out.state; events.push(...out.events); };
  // The body barely takes damage while the jammer stands, and never under its hold.
  for (let i = 0; i < 40; i++) step([{damage: 60, weapon: 'blade'}]);
  assert.equal(state.phase, 0);
  assert.ok(state.health >= def.health * def.phases[0].holdHealth - 1e-6);
  for (let i = 0; i < 3; i++) step([{damage: 60, weapon: 'plasma', target: 'jammer'}]);
  assert.ok(events.some(e => e.type === 'partDestroyed'));
  for (let i = 0; i < 200 && state.status === 'fighting'; i++) step([{damage: 60, weapon: 'blade'}]);
  assert.equal(state.status, 'defeated');
  assert.ok(events.some(e => e.type === 'defeated' && e.boss === 'varenne'));
  // The names are original: none of a film or a franchise.
  assert.doesNotMatch(JSON.stringify(SIEGE), /Dutch|Schaefer|Keyes|Harrigan|Royce|Isabelle|Traeger|Weyland|Yutani|OWLF/i);
});

test('co-op: the commander has more health for more hunters (alone and at most 4)', () => {
  const health = n => G.islesSiegeBossRulesV1(BOSSES, SIEGE, n).bosses.varenne.health;
  assert.equal(health(1), 700);
  assert.equal(health(2), Math.round(700 * 1.6));
  assert.equal(health(4), Math.round(700 * 2.8));
  assert.equal(health(9), health(4));
  assert.equal(health(0), 700);
  assert.ok(!G.islesSiegeCoopV1(SIEGE, 1) && G.islesSiegeCoopV1(SIEGE, 2));
});

test('the alert never falls under 4 during the siege on Ironhook, and only there', () => {
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-SG-01', islandId: 'ironhook', level: 0}), 4);
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-SG-01', islandId: 'ironhook', level: 3}), 4);
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-SG-01', islandId: 'ironhook', level: 4}), null);
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-SG-01', islandId: 'ironhook', level: 5}), null);
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-SG-01', islandId: 'calder', level: 0}), null);
  assert.equal(G.islesSiegeAlertFloorV1(SIEGE, {mission: 'I-MP-07', islandId: 'ironhook', level: 0}), null);
});

test('helicopter waves: alone too (tuned for one hunter); in a room more soldiers per hunter; the same for every hunter', () => {
  const centre = zoneAt('I.4'), W = SIEGE.waves;
  const due = (more) => G.islesSiegeWavesDueV1(SIEGE, {seed: SEED, step: 1, from: 0, to: 25, hunters: 2, centre, ...more});
  // Solo: a wave lands, two soldiers, and fewer waves per step than in a room.
  const solo = due({hunters: 1});
  assert.equal(solo.length, 1);
  assert.deepEqual(solo[0].people.map(p => p.type), ['militaire', 'militaire']);
  assert.match(solo[0].text, /2 soldats/);
  assert.ok(G.islesSiegeWavesDueV1(SIEGE, {seed: SEED, step: 3, from: 0, to: 25, hunters: 1, centre})[0].people.some(p => p.type === 'argos'));
  assert.ok(W.maxPerStep.solo >= 1 && W.maxPerStep.solo < W.maxPerStep.room);
  let soloAll = [];
  for (let t = 0; t < 1000; t += 0.5) soloAll.push(...due({hunters: 1, from: t, to: t + 0.5}));
  assert.equal(soloAll.length, W.maxPerStep.solo);
  assert.deepEqual(due({step: 0}), []);
  assert.deepEqual(due({centre: null}), []);
  // A room of two: three soldiers (co-op scaling kept), same ids and place on every client.
  const waves = due({});
  assert.equal(waves.length, 1);
  assert.equal(waves[0].id, 'siege:1:0');
  assert.deepEqual(waves[0].people.map(p => p.type), ['militaire', 'militaire', 'militaire']);
  assert.deepEqual(due({}), waves);
  assert.deepEqual(solo[0].at, waves[0].at);
  const d = Math.hypot(waves[0].at.x - centre.x, waves[0].at.z - centre.z);
  assert.ok(d >= W.dropMeters[0] - 1e-6 && d <= W.dropMeters[1] + 1e-6);
  assert.equal(new Set(waves[0].people.map(p => p.id)).size, 3);
  assert.match(waves[0].text, /3 soldats/);
  assert.equal(due({hunters: 4})[0].people.length, 5);
  assert.ok(G.islesSiegeWavesDueV1(SIEGE, {seed: SEED, step: 3, from: 0, to: 25, hunters: 2, centre})[0].people.some(p => p.type === 'argos'));
  assert.notDeepEqual(G.islesSiegeWavesDueV1(SIEGE, {seed: SEED + 1, step: 1, from: 0, to: 25, hunters: 2, centre})[0].at, waves[0].at);
  // Each wave comes once: steps of time that do not cross its time give nothing; at most `maxPerStep.room` per step.
  assert.deepEqual(due({from: 20, to: 40}), []);
  let all = [];
  for (let t = 0; t < 1000; t += 0.5) all.push(...due({from: t, to: t + 0.5}));
  assert.equal(all.length, W.maxPerStep.room);
  assert.equal(new Set(all.map(w => w.id)).size, all.length);
  for (const type of Object.keys(G.islesSiegeWaveTableV1(SIEGE, 3, 4))) assert.ok(LIVING.people.types[type], type);
  // The rest of the co-op is still for rooms only: the commander's health and the shared blows.
  assert.equal(G.islesSiegeCoopV1(SIEGE, 1), false);
});

test('blows of companions: only to the boss under way, from a hunter present, capped and rate-limited', () => {
  const hit = (more = {}) => ({from: 'b', boss: 'varenne', damage: 50, weapon: 'blade', ...more});
  const ctx = (more = {}) => ({boss: 'varenne', present: ['a', 'b'], now: 1000, log: {}, ...more});
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit()], ctx()).hits, [{damage: 50, weapon: 'blade'}]);
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit({damage: 9999, weapon: 'plasma', part: 'jammer'})], ctx()).hits, [{damage: 120, weapon: 'plasma', target: 'jammer'}]);
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit({boss: 'hale'})], ctx()).hits, []);
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit({from: 'z'})], ctx()).hits, []);
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit()], ctx({boss: null})).hits, []);
  assert.deepEqual(G.islesSiegeAcceptHitsV1(SIEGE, [hit({damage: -5})], ctx()).hits, []);
  const burst = G.islesSiegeAcceptHitsV1(SIEGE, Array.from({length: 10}, () => hit()), ctx());
  assert.equal(burst.hits.length, SIEGE.coop.hit.perSecond);
  assert.equal(G.islesSiegeAcceptHitsV1(SIEGE, [hit()], ctx({now: 1500, log: burst.log})).hits.length, 0);
  assert.equal(G.islesSiegeAcceptHitsV1(SIEGE, [hit()], ctx({now: 2100, log: burst.log})).hits.length, 1);
});

test('the room carries a blow to a shared boss, checked like every message; an older client ignores it', () => {
  assert.deepEqual(RT.islesRealtimeParseV1('bossHit', {from: 'a', boss: 'varenne', damage: 40, weapon: 'plasma', part: 'jammer'}),
    {type: 'bossHit', from: 'a', boss: 'varenne', damage: 40, weapon: 'plasma', part: 'jammer'});
  assert.deepEqual(RT.islesRealtimeParseV1('bossHit', {from: 'a', boss: 'varenne', damage: 40, weapon: 'blade'}), {type: 'bossHit', from: 'a', boss: 'varenne', damage: 40, weapon: 'blade'});
  for (const bad of [{boss: '', damage: 1, weapon: 'blade'}, {boss: 'v', damage: 0, weapon: 'blade'}, {boss: 'v', damage: 1e9, weapon: 'blade'},
    {boss: 'v', damage: 5, weapon: 'laser'}, {boss: 'v', damage: 5, weapon: 'blade', part: 7}, {boss: 'x'.repeat(33), damage: 5, weapon: 'blade'}]) {
    assert.equal(RT.islesRealtimeParseV1('bossHit', {from: 'a', ...bad}), null, JSON.stringify(bad));
  }
  // The room's mission accepts the siege like any mission it knows.
  const steps = {'I-SG-01': SIEGE.mission.steps.length};
  const out = RT.islesRoomMissionV1(RT.ISLES_ROOM_NO_MISSION_V1, [{type: 'mission', from: 'a', mission: 'I-SG-01', step: 2, status: 'step'}],
    {self: 'b', hunters: [{id: 'a', name: 'A', joinedAt: 1}, {id: 'b', name: 'B', joinedAt: 2}], steps});
  assert.deepEqual(out.mission, {mission: 'I-SG-01', step: 2, status: 'step'});
});
