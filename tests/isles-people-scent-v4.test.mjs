// Story ISLES-FINITIONS-IA-HUD (IA, point 3): adult people react to the smell of the hunter carried by the wind by their role.
// A hunter or a guard (armed) goes up the wind to look; a civilian worries, then walks away; a child or a minor never reacts,
// is never a target and is never wounded. Tuning in app/game/data/islesActorMotionV2.json (`people.scent`). Deterministic.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesActorSensesV2";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const motion2 = JSON.parse(await readFile('app/game/data/islesActorMotionV2.json', 'utf8'));
const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');
const P = motion2.people.scent;

const W = 200, TILE = 2;
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'nowhere', island: 'nowhere', zone: null})};
const NOON = {hour: 12, day: 0};
/** The wind blows toward +z: from a hunter standing behind (−z) to the person, who faces +z and does not see him. */
const DOWNWIND = {x: 0, z: 1, speed: 6, weather: 'clair'}, UPWIND = {x: 0, z: -1, speed: 6, weather: 'clair'};
const base = {...living.people, islands: {}};
const rules = F.islesPeopleWithScentV2(F.islesPeopleWithReactionsV2(base));
const types = living.people.types;
const HUNTER_TYPE = 'chasseur', GUARD_TYPE = 'garde-forestier', CIVIL_TYPE = 'randonneur';
const CHILDREN = Object.entries(types).filter(([, t]) => t.child || t.minor).map(([id]) => id);

function person(id, type, x, z) {
  const kind = types[type];
  return {id, group: 'test', type, label: kind.label, model: type, role: kind.armed ? 'armed' : 'civil', armed: !!kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: 'idle', dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 30, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null};
}
/** The hunter stands still, cloaked, 12 m behind the person: only the smell can reach it. */
function run(type, {wind = DOWNWIND, seconds = 6, r = rules, behind = 12} = {}) {
  const hunter = {x: 100, y: 0, z: 100 - behind, cloaked: true, moving: false};
  let s = {...F.createIslesPeopleV1(7), settled: true, scanTimer: 1e9, scanCell: Math.floor(100 / 64) + ':' + Math.floor(hunter.z / 64), people: [person('p', type, 100, 100)]};
  const frames = [], events = [];
  for (let i = 1; i <= Math.round(seconds * 10); i++) {
    const out = F.stepIslesPeopleV1({...s, scanTimer: 1e9}, r, world, hunter, NOON, {humanSight: 1, noiseCover: 0, wind}, 0.1);
    s = out.state; events.push(...out.events);
    const p = s.people[0], view = F.islesPeopleViewV1(s, {poses: true})[0];
    frames.push({t: +(i / 10).toFixed(1), alert: s.alert.level, state: p.state, act: p.scentAct ?? null, react: p.react ?? null, x: p.x, z: p.z, yaw: p.yaw, seeing: p.seeing, pose: view.pose});
  }
  return {frames, events, state: s, alert: s.alert.level};
}

test('the reaction of people is tuned in the data, by role; children are kept out by the code', () => {
  assert.deepEqual(F.ISLES_PEOPLE_SCENT_V2, P);
  assert.equal(P.roles.armed, 'investigate'); assert.equal(P.roles.civil, 'worry');
  assert.ok(P.smellMeters > 0 && P.smellMeters < motion2.fauna.smellMeters, 'a human nose is shorter than an animal one');
  assert.equal(F.islesPeopleScentRoleV2(P, HUNTER_TYPE, types[HUNTER_TYPE], true), 'investigate');
  assert.equal(F.islesPeopleScentRoleV2(P, GUARD_TYPE, types[GUARD_TYPE], true), 'investigate');
  assert.equal(F.islesPeopleScentRoleV2(P, CIVIL_TYPE, types[CIVIL_TYPE], false), 'worry');
  assert.ok(CHILDREN.length >= 2);
  for (const child of CHILDREN) {
    assert.equal(F.islesPeopleScentRoleV2(P, child, types[child], false), 'none', child);
    // Even data that would ask a child to investigate cannot.
    assert.equal(F.islesPeopleScentRoleV2({...P, types: {[child]: 'investigate'}}, child, types[child], true), 'none', child + ' forced');
  }
  for (const role of ['investigate', 'worry']) assert.match(P.notes[role], /^Le vent porte votre odeur : \{person\}/);
});

test('a hunter (chasseur) smells the hunter on the wind and goes up the wind to look, without raising the alert', () => {
  const r = run(HUNTER_TYPE, {seconds: 6});
  const first = r.frames.find(f => f.act === 'investigate');
  assert.ok(first, 'it investigates');
  assert.equal(first.seeing, false, 'on the smell alone, not by sight');
  const blind = r.frames.slice(0, Math.max(1, r.frames.findIndex(f => f.seeing)));
  assert.ok(blind.every(f => f.alert === 0), 'no alarm as long as it has not seen him');
  assert.equal(first.state, 'search');
  assert.deepEqual(r.events.filter(e => e.type === 'scented'), [{type: 'scented', by: 'p', role: 'investigate'}]);
  const last = r.frames[r.frames.length - 1];
  assert.ok(last.z < 99, 'it walks toward where the smell comes from (up the wind, −z): ' + last.z);
  assert.ok(r.frames.filter(f => f.act === 'investigate').every(f => f.react === 'investigate' || f.react === 'scan'));
  assert.equal(first.pose.lean, P.poses.investigate.lean, 'the pose of the reaction');
});

test('a guard investigates too; upwind of them nothing happens', () => {
  assert.ok(run(GUARD_TYPE).frames.some(f => f.act === 'investigate'));
  const up = run(HUNTER_TYPE, {wind: UPWIND});
  assert.ok(up.frames.every(f => f.act === null && f.state === 'idle'));
  assert.equal(up.events.filter(e => e.type === 'scented').length, 0);
});

test('a civilian worries, facing the wind, then walks away from the smell at a walk, without panic', () => {
  const r = run(CIVIL_TYPE, {seconds: P.worrySeconds + 4});
  const worry = r.frames.filter(f => f.act === 'worry');
  assert.ok(worry.length >= Math.floor(P.worrySeconds * 10) - 1, 'it stops, worried: ' + worry.length);
  assert.ok(worry.every(f => f.state === 'alert' && f.x === 100 && f.z === 100));
  assert.ok(Math.abs(Math.abs(worry[0].yaw) - Math.PI) < 1e-9, 'it faces into the wind, where the smell comes from');
  assert.equal(worry[0].pose.guard, P.poses.worry.guard);
  const away = r.frames.filter(f => f.act === 'away');
  assert.ok(away.length > 5, 'then it walks away');
  assert.ok(away.every(f => f.state === 'walk'));
  assert.ok(r.frames[r.frames.length - 1].z > 101, 'away from the smell (+z)');
  assert.ok(!r.events.some(e => e.type === 'panic' || e.type === 'report'), 'no panic, no alarm');
  assert.deepEqual(r.events.filter(e => e.type === 'scented').map(e => e.role), ['worry']);
});

test('a person remembers the smell: no second reaction within memorySeconds', () => {
  const r = run(CIVIL_TYPE, {seconds: Math.min(P.memorySeconds - 1, 30)});
  assert.equal(r.events.filter(e => e.type === 'scented').length, 1);
});

test('children and minors never react to the smell, are never targets and are never wounded', () => {
  for (const child of CHILDREN) {
    const r = run(child, {seconds: 6});
    assert.ok(r.frames.every(f => f.act === null && f.react !== 'investigate' && f.react !== 'worry' && f.react !== 'away'), child);
    assert.equal(r.events.filter(e => e.type === 'scented').length, 0, child);
    const hit = F.damageIslesPeopleV1(r.state, rules, 'p', 999);
    assert.equal(hit.killed, false, child + ' never killed'); assert.equal(hit.state.people[0].health, types[child].health, child + ' never wounded');
    assert.equal(F.islesPeopleChildV1(rules, child) || !!types[child].minor, true);
  }
});

test('without scentV2 people do not smell: older rules behave as before', () => {
  const plain = F.islesPeopleWithReactionsV2(base);
  const r = run(HUNTER_TYPE, {r: plain});
  assert.ok(r.frames.every(f => f.act === null));
  assert.equal(r.events.filter(e => e.type === 'scented').length, 0);
});

test('the journal line and the wiring of the free hunt', () => {
  assert.equal(F.islesPeopleScentNoteV2(P, 'chasseur de gros gibier', 'investigate'), P.notes.investigate.replace('{person}', 'chasseur de gros gibier'));
  assert.equal(F.islesPeopleScentNoteV2(P, 'enfant', 'none'), null);
  assert.match(mode, /const peopleRules = islesPeopleWithReactionsV2\(islesPeopleWithScentV2\(islesStoryPeopleRulesV2\(/, 'free hunt people smell');
  assert.match(mode, /thermalContrast: w\.thermalContrast\*fieldcraft\.mud\.thermalVisibility, wind: scentAir\}/, 'the same wind as the fauna');
  assert.match(mode, /event\.type === "scented" && seconds - peopleScentNoteAt >= ISLES_PEOPLE_SCENT_V2\.noteSeconds/);
});

test('same air, same reaction: two runs are identical', () => {
  const a = run(CIVIL_TYPE, {seconds: 5}), b = run(CIVIL_TYPE, {seconds: 5});
  assert.deepEqual(a.frames, b.frames); assert.deepEqual(a.events, b.events);
});
