// Story ISLES-IA-ANIM-V3: the readable reaction to the smell of the hunter. An animal that smells him out of sight stops dead
// (head up, ears pricked), sniffs facing where the smell comes from (the wind, not the hunter), then by its species or temper
// runs (prey), works up the wind toward the smell (predator) or stands its ground (charge-when-hurt). Tuning in
// app/game/data/islesActorMotionV2.json (`fauna.scentReaction`). Deterministic: no random, no wall clock.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesActorSensesV2";
export * from "./app/game/isles/islesActorPoseV1";
export * from "./app/game/isles/islesPoseRigV1";
export {Group, Mesh, BoxGeometry} from "three";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const motion2 = JSON.parse(await readFile('app/game/data/islesActorMotionV2.json', 'utf8'));
const S = motion2.fauna, R = S.scentReaction;

const W = 200, TILE = 2;
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'nowhere'}), tileAt: (tx, tz) => ({kind: map.kinds[tz * W + tx] ?? 'water', height: map.heights[tz * W + tx] ?? -1, base: 0})};
const NOON = {hour: 12, day: 0};
const rules = (senses = S) => ({species: living.species, islands: {}, sensesV2: senses});
const pick = (temper, armed = true) => Object.entries(living.species).find(([, s]) => s.temper === temper && (!armed || s.damage > 0))[0];
function animal(species, x, z) {
  const s = living.species[species];
  return {id: 'a', group: 'a', species, label: s.label, honor: s.honor, damage: s.damage, speed: s.speed, temper: s.temper, active: 'jour et nuit',
    swims: false, waterOnly: false, flies: false, x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, health: s.health, maxHealth: s.health,
    state: 'idle', airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 5, alarm: 0, attackTimer: 0, turn: 1, prey: null};
}
/** The hunter stands still out of sight (no steps heard): only the smell reaches the animal. Returns a frame every step. */
function run(species, {hunterAt = {x: 200, z: 236}, wind = {x: 0, z: -1, speed: 6, weather: 'clair'}, seconds = 3, senses = S, from = {x: 200, z: 200}} = {}) {
  const player = {...hunterAt, y: 0, cloaked: false, moving: false};
  let s = {...F.createIslesFaunaV1(3), animals: [animal(species, from.x, from.z)], scanTimer: 1e9, scanCell: '0:0'};
  const frames = [], events = [];
  for (let t = 0.1; t < seconds + 1e-9; t += 0.1) {
    const out = F.stepIslesFaunaV1({...s, scanTimer: 1e9, scanCell: Math.floor(player.x / 128) + ':' + Math.floor(player.z / 128)}, rules(senses), world, player, NOON,
      {humanSight: 1, noiseCover: 0, wind}, 0.1);
    s = out.state; events.push(...out.events);
    const a = s.animals[0], view = F.islesFaunaViewV1(s, {poses: true})[0];
    frames.push({t: +t.toFixed(1), state: a.state, act: a.act ?? null, x: a.x, z: a.z, yaw: a.yaw, alarm: a.alarm, pose: view.pose});
  }
  return {frames, events, at: t => frames.find(f => Math.abs(f.t - t) < 1e-6)};
}

test('the reaction is tuned in the data: freeze inside the sniff, outcomes by temper, a pose for every phase', () => {
  assert.deepEqual(F.ISLES_FAUNA_SENSES_V2.scentReaction, R);
  assert.ok(R.freezeSeconds > 0 && R.freezeSeconds < R.sniffSeconds);
  assert.ok(R.approachFactor > 0 && R.approachFactor < 1, 'a cautious approach, slower than its run');
  for (const phase of ['freeze', 'sniff', 'approach', 'stand']) assert.ok(R.poses[phase], phase);
  assert.ok(R.poses.freeze.lean < 0 && R.poses.sniff.lean < 0, 'head raised into the wind');
  assert.equal(R.poses.freeze.ears, 1);
  assert.equal(F.islesScentOutcomeV2(R, 'x', 'flee'), 'flee');
  for (const temper of ['hunter', 'pack', 'tracker']) assert.equal(F.islesScentOutcomeV2(R, 'x', temper), 'approach');
  assert.equal(F.islesScentOutcomeV2(R, 'x', 'charge-when-hurt'), 'stand');
  assert.equal(F.islesScentOutcomeV2(R, 'x', 'unknown-temper'), 'flee', 'a temper not listed runs');
  assert.equal(F.islesScentOutcomeV2({...R, species: {loup: 'stand'}}, 'loup', 'pack'), 'stand', 'the species wins over the temper');
});

test('a prey stops dead, ears pricked, then sniffs with its nose pumping, then runs away from the smell', () => {
  const prey = pick('flee', false), r = run(prey, {seconds: R.sniffSeconds + 1.5});
  const early = r.at(0.3);
  assert.equal(early.act, 'sniff'); assert.equal(early.state, 'alert');
  assert.equal(early.pose.stride, 0); assert.equal(early.pose.ears, R.poses.freeze.ears); assert.equal(early.pose.lean, R.poses.freeze.lean);
  assert.equal(early.x, 200); assert.equal(early.z, 200, 'stopped dead');
  assert.ok(Math.abs(early.yaw) < 1e-9, 'it faces into the wind, the side the smell comes from');
  const sniffing = r.frames.filter(f => f.act === 'sniff' && f.state === 'alert' && f.t > R.freezeSeconds + 0.05);
  assert.ok(sniffing.length >= 5);
  const leans = sniffing.map(f => f.pose.lean);
  assert.ok(Math.max(...leans) - Math.min(...leans) > R.bobLean, 'the nose nods while it sniffs');
  assert.ok(leans.every(l => Math.abs(l - R.poses.sniff.lean) <= R.bobLean + 1e-9));
  assert.ok(sniffing.every(f => f.x === 200 && f.z === 200), 'still while it sniffs');
  const last = r.frames[r.frames.length - 1];
  assert.equal(last.state, 'flee'); assert.ok(last.z < 199, 'it runs away from the hunter: ' + last.z);
  assert.equal(r.events.filter(e => e.type === 'scented').length, 1);
});

test('a predator works up the wind toward the smell, slow and nose up, then hunts', () => {
  const wolf = pick('hunter'), r = run(wolf, {hunterAt: {x: 200, z: 242}, seconds: R.sniffSeconds + R.approachSeconds + 1});
  const approach = r.frames.filter(f => f.act === 'approach');
  assert.ok(approach.length >= R.approachSeconds * 10 - 2, 'approach lasts its seconds: ' + approach.length);
  assert.ok(approach.every(f => f.state === 'wander'));
  const first = approach[0], end = approach[approach.length - 1], meters = end.z - first.z, seconds = end.t - first.t;
  assert.ok(meters > 0, 'toward the hunter, up the wind');
  const speed = living.species[wolf].speed;
  assert.ok(meters / seconds <= speed * R.approachFactor + 1e-6, 'no faster than its cautious pace: ' + (meters / seconds));
  assert.equal(first.pose.ears, R.poses.approach.ears); assert.equal(first.pose.crouch, R.poses.approach.crouch);
  const walk = F.islesAnimalPoseV1({state: 'wander', dead: false, airborne: false});
  assert.ok(first.pose.stride < walk.stride && first.pose.stride > 0, 'a slow stride');
  const after = r.frames[r.frames.length - 1];
  assert.notEqual(after.act, 'approach');
  assert.equal(after.state, 'hunt', 'the alarm still on, it commits');
});

test('across the wind a predator heads into the wind, not straight at the hunter: the nose does not see', () => {
  // Wind toward +x; the hunter upwind and a little to the side, inside the downwind lobe of the smell.
  const wolf = pick('hunter'), r = run(wolf, {hunterAt: {x: 175, z: 215}, wind: {x: 1, z: 0, speed: 6, weather: 'clair'}, seconds: R.sniffSeconds + 2});
  const approach = r.frames.filter(f => f.act === 'approach');
  assert.ok(approach.length > 5);
  const a = approach[0], b = approach[approach.length - 1];
  assert.ok(b.x < a.x - 0.5, 'it goes up the wind');
  assert.ok(Math.abs(b.z - a.z) < 1e-6, 'along the wind only');
  assert.ok(Math.abs(a.yaw + Math.PI / 2) < 1e-9);
});

test('a beast that charges when hurt stands its ground facing the smell, then settles', () => {
  const boar = pick('charge-when-hurt'), r = run(boar, {seconds: R.sniffSeconds + R.standSeconds + 1});
  const stand = r.frames.filter(f => f.act === 'stand');
  assert.ok(stand.length >= R.standSeconds * 10 - 2);
  assert.ok(stand.every(f => f.state === 'alert' && f.x === 200 && f.z === 200 && Math.abs(f.yaw) < 1e-9));
  assert.equal(stand[0].pose.lean, R.poses.stand.lean); assert.equal(stand[0].pose.ears, R.poses.stand.ears);
  const last = r.frames[r.frames.length - 1];
  assert.notEqual(last.act, 'stand'); assert.notEqual(last.state, 'alert', 'it goes back to grazing: ' + last.state);
});

test('upwind of the animal nothing happens; the same air gives the same reaction', () => {
  const prey = pick('flee', false);
  const up = run(prey, {wind: {x: 0, z: 1, speed: 6, weather: 'clair'}});
  assert.ok(up.frames.every(f => f.act !== 'sniff' && f.alarm === 0));
  const a = run(pick('hunter')), b = run(pick('hunter'));
  assert.deepEqual(a.frames, b.frames); assert.deepEqual(a.events, b.events);
});

test('without scentReaction the sniff of the second pass is kept (toward the hunter, its own seconds, then flight)', () => {
  const {scentReaction, ...older} = S;
  assert.ok(scentReaction);
  const r = run(pick('hunter'), {senses: older, hunterAt: {x: 175, z: 215}, wind: {x: 1, z: 0, speed: 6, weather: 'clair'}, seconds: S.sniffSeconds + 0.5});
  const sniff = r.frames.filter(f => f.act === 'sniff' && f.state === 'alert');
  assert.ok(Math.abs(sniff[0].yaw - Math.atan2(175 - 200, 215 - 200)) < 1e-9, 'it faced the hunter');
  assert.ok(sniff.length <= Math.round(S.sniffSeconds * 10) + 1);
  assert.ok(r.frames.every(f => f.act !== 'approach'));
});

test('the ears are a pose channel: blended, and the rig pricks the named ears and lets them back', () => {
  const blended = F.islesBlendPoseV1({...F.ISLES_NEUTRAL_POSE_V1}, {...F.ISLES_NEUTRAL_POSE_V1, ears: 1}, 8, 0.1);
  assert.ok(blended.ears > 0 && blended.ears < 1);
  assert.equal(F.islesBlendPoseV1(undefined, F.ISLES_NEUTRAL_POSE_V1, 8, 0.1).ears, undefined, 'older poses unchanged');
  const body = new F.Group(), ear = new F.Mesh(new F.BoxGeometry(0.1, 0.2, 0.05));
  ear.name = 'earL'; ear.rotation.x = 0.1; body.add(ear);
  F.applyIslesBodyPoseV1(body, {...F.ISLES_NEUTRAL_POSE_V1, ears: 1}, 0, 'side', 0.4);
  assert.ok(ear.scale.y > 1.2 && ear.rotation.x > 0.1);
  F.applyIslesBodyPoseV1(body, {...F.ISLES_NEUTRAL_POSE_V1}, 0, 'side', 0.4);
  assert.equal(ear.scale.y, 1); assert.ok(Math.abs(ear.rotation.x - 0.1) < 1e-12, 'back to how it was built');
});
