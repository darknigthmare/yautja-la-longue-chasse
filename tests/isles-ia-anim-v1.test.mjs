// Story ISLES-IA-ANIM: reactions of the humans, behaviour of the animals, tactics of the bosses, motion of the hunter, poses.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesBossV1";
export * from "./app/game/isles/islesActorPoseV1";
export * from "./app/game/isles/islesPeopleTacticsV1";
export * from "./app/game/isles/islesFaunaTacticsV1";
export * from "./app/game/isles/islesBossTacticsV1";
export * from "./app/game/isles/islesHunterMotionV1";
export * from "./app/game/isles/islesSessionSubjectsV268";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const motion = JSON.parse(await readFile('app/game/data/islesActorMotionV1.json', 'utf8'));
const bosses = JSON.parse(await readFile('app/game/data/islesBossesV1.json', 'utf8'));

// A flat meadow of 400 m with a low wall (1.6 m) along x = 100..120 at z = 160: enough to test perception, cover and flight.
const W = 200, TILE = 2;
function meadow() {
  const kinds = new Array(W * W).fill('grass'), heights = new Float32Array(W * W);
  for (let tx = 50; tx < 60; tx++) { kinds[80 * W + tx] = 'wall'; heights[80 * W + tx] = 1.6; }
  return {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds, heights, markers: {}};
}
const map = meadow();
const peopleWorld = {map, sites: [], placeAt: () => ({islandId: 'nowhere', island: 'nowhere', zone: null})};
const faunaWorld = {map, sites: [], placeAt: () => ({islandId: 'nowhere'}), tileAt: (tx, tz) => ({kind: map.kinds[tz * W + tx] ?? 'water', height: map.heights[tz * W + tx] ?? -1, base: 0})};
const NOON = {hour: 12, day: 0}, CLEAR = {humanSight: 1, noiseCover: 0};
const plain = {...living.people, islands: {}};
const reacting = F.islesPeopleWithReactionsV1(plain);
const hunter = (x, z, more = {}) => ({x, y: 0, z, cloaked: false, moving: false, ...more});

/** A person of a type at a place, calm (no cell: it never despawns while the hunter is near). */
function person(id, type, x, z, more = {}) {
  const kind = living.people.types[type];
  return {id, group: 'test', type, label: kind.label, model: type, role: kind.armed ? 'armed' : 'civil', armed: kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: 'idle', dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 5, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}
function crowd(people) { return {...F.createIslesPeopleV1(7), settled: true, people}; }
function runPeople(rules, state, seconds, player, hook) {
  let s = state; const events = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.1) {
    if (hook) s = hook(s, t);
    const out = F.stepIslesPeopleV1(s, rules, peopleWorld, player, NOON, CLEAR, 0.1);
    s = out.state; events.push(...out.events);
  }
  return {state: s, events};
}
const byId = (state, id) => state.people.find(p => p.id === id);

test('a minor is never wounded, never a subject, never armed — with or without the reactions', () => {
  assert.equal(living.people.types.lyceen.minor, true);
  const state = crowd([person('pupil', 'lyceen', 100, 100), person('clerk', 'employe', 160, 100)]);
  for (const rules of [plain, reacting]) {
    const hit = F.damageIslesPeopleV1(state, rules, 'pupil', 999, {blade: true});
    assert.equal(hit.killed, false); assert.equal(hit.fault, false); assert.equal(hit.state, state, 'the state is left untouched');
    assert.equal(byId(hit.state, 'pupil').health, 60);
  }
  const subjects = F.collectIslesSubjectsV268({map, reverseRules: {}, freeRules: {}, people: state, peopleRules: plain});
  assert.deepEqual(subjects.map(s => s.id), ['person:clerk']);
  const view = F.islesPeopleViewV1(state, {rules: plain});
  assert.equal(view.find(p => p.id === 'pupil').minor, true);
  // A minor who sees the hunter runs at once (reactions), from much further than the panic range of the adults.
  const far = runPeople(reacting, state, 1, hunter(100, 120));
  assert.equal(byId(far.state, 'pupil').state, 'flee');
  assert.notEqual(byId(far.state, 'clerk').state, 'flee');
});

test('a cry of fear: a struck civilian runs and cries out, a neighbour who saw nothing runs too (reactions only)', () => {
  // The hunter is 34 m away: out of the 24 m of daylight sight of both.
  const start = crowd([person('a', 'employe', 100, 100, {yaw: Math.PI}), person('b', 'ouvrier', 110, 100, {yaw: Math.PI})]);
  const strike = (s, t) => t === 0 ? F.damageIslesPeopleV1(s, plain, 'a', 10).state : s;
  const player = hunter(100, 134);
  const quiet = runPeople(plain, start, 2, player, strike);
  assert.equal(byId(quiet.state, 'a').state, 'flee');
  assert.notEqual(byId(quiet.state, 'b').state, 'flee', 'without the reactions the neighbour heard nothing');
  const loud = runPeople(reacting, start, 2, player, strike);
  assert.equal(byId(loud.state, 'a').state, 'flee');
  assert.equal(byId(loud.state, 'b').state, 'flee', 'the neighbour runs from the cry');
  assert.ok(Math.hypot(byId(loud.state, 'b').x - 110, byId(loud.state, 'b').z - 100) > 3, 'and moves away');
  assert.ok(!loud.events.some(e => e.type === 'report' && e.by === 'b'), 'it did not see the hunter: it reports nothing');
  // Hit reaction: the struck civilian reels before it runs.
  const reel = runPeople(reacting, start, 0.3, player, strike);
  assert.equal(byId(reel.state, 'a').react, 'flinch');
  assert.equal(F.islesPeopleViewV1(reel.state, {poses: true}).find(p => p.id === 'a').pose.kick, 1);
});

test('a civilian who glimpses the shimmer of a cloaked hunter backs away facing it', () => {
  const start = crowd([person('c', 'employe', 100, 100, {yaw: 0})]);
  const out = runPeople(reacting, start, 1, hunter(100, 108, {cloaked: true, moving: true}));
  const c = byId(out.state, 'c');
  assert.equal(c.react, 'spooked');
  assert.ok(c.z < 99.5, 'it stepped back: z ' + c.z.toFixed(2));
  assert.ok(Math.abs(c.yaw) < 0.05, 'still facing the hunter');
});

test('an armed person under fire takes cover behind the wall and fires from it', () => {
  // A police officer at (110, 150): the wall (z 160..162, x 100..120) is between its cover and a hunter at (110, 178).
  const start = crowd([person('cop', 'policier', 124, 156, {yaw: 0})]);
  const out = runPeople(reacting, start, 4, hunter(112, 174), (s, t) => t === 0 ? F.damageIslesPeopleV1(s, plain, 'cop', 5).state : s);
  const cop = byId(out.state, 'cop');
  assert.equal(cop.state, 'combat');
  assert.ok(cop.coverX !== undefined, 'it found cover');
  // The line from the hunter to the cover crosses the wall (x 100..120 at z 160..162).
  const k = (174 - 161) / (174 - cop.coverZ), crossX = 112 + (cop.coverX - 112) * k;
  assert.ok(cop.coverZ < 160 && crossX >= 100 && crossX <= 120, 'behind the wall: ' + cop.coverX.toFixed(1) + ', ' + cop.coverZ.toFixed(1));
  assert.ok(['cover', 'peek', 'hide'].includes(cop.react), 'react ' + cop.react);
  // Without the reactions it stands where it was and fires.
  const old = byId(runPeople(plain, start, 4, hunter(112, 174), (s, t) => t === 0 ? F.damageIslesPeopleV1(s, plain, 'cop', 5).state : s).state, 'cop');
  assert.equal(old.coverX, undefined);
});

test('a rival Yautja strafes in a fight and jumps aside when the hunter fires near it', () => {
  const start = crowd([person('rival', 'bad-blood', 60, 60, {state: 'combat', seen: 3, seeing: true, fireTimer: 1, yaw: 0})]);
  const strafe = runPeople(reacting, start, 0.5, hunter(60, 75));
  const r = byId(strafe.state, 'rival');
  assert.equal(r.react, 'strafe'); assert.ok(Math.abs(r.x - 60) > 0.5, 'moved sideways');
  const dodge = runPeople(reacting, start, 0.2, hunter(60, 75, {noise: 40}));
  assert.equal(byId(dodge.state, 'rival').react, 'dodge');
  assert.ok(Math.abs(byId(dodge.state, 'rival').x - 60) > 1, 'jumped aside');
});

test('tactics helpers: cover, search lead, cries', () => {
  const wallAt = (x, z) => z > 4 && z < 6;
  const see = (fx, fy, fz, tx, ty, tz) => !(Math.min(fz, tz) < 5 && Math.max(fz, tz) > 5 && Math.min(fy, ty) < 1.6);
  const spot = F.islesFindCoverV1({x: 0, z: 0, threat: {x: 0, y: 0, z: 20}, meters: 9, tries: 12, coverHeight: 0.9, groundAt: () => 0, standsAt: (x, z) => !wallAt(x, z), see});
  assert.ok(spot && spot.z < 5, 'cover on the near side of the wall');
  assert.equal(F.islesFindCoverV1({x: 0, z: 0, threat: {x: 0, y: 0, z: 20}, meters: 9, tries: 12, coverHeight: 0.9, groundAt: () => 0, standsAt: () => true, see: () => true}), null);
  const lead = F.islesSearchLeadV1(10, 10, 20, 0, 2.5, 14);
  assert.deepEqual(lead, {x: 24, z: 10}, 'the lead is capped');
  assert.deepEqual(F.islesSearchLeadV1(10, 10, NaN, 0, 2.5, 14), {x: 10, z: 10});
  const shouts = [{by: 'a', x: 0, z: 0, fromX: 5, fromZ: 5, ttl: 1}];
  assert.equal(F.islesShoutHeardV1(shouts, 'a', 0, 0, 10), null, 'nobody hears its own cry');
  assert.equal(F.islesShoutHeardV1(shouts, 'b', 3, 0, 10).by, 'a');
  assert.equal(F.islesShoutHeardV1(shouts, 'b', 30, 0, 10), null);
});

// ——— Fauna ———
const faunaRules = (behaviour) => ({species: living.species, islands: {}, ...(behaviour ? {behaviourV1: motion.fauna} : {})});
function animal(id, species, x, z, more = {}) {
  const s = living.species[species];
  return {id, group: more.group ?? id, species, label: s.label, honor: s.honor, damage: s.damage, speed: s.speed, temper: s.temper, active: 'jour et nuit',
    swims: false, waterOnly: false, flies: false, x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, health: s.health, maxHealth: s.health,
    state: 'idle', airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 5, alarm: 0, attackTimer: 0, turn: 1, prey: null, ...more};
}
function runFauna(rules, animals, seconds, player) {
  let s = {...F.createIslesFaunaV1(3), animals, scanTimer: 1e9, scanCell: '50:50'};
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.1) {
    const out = F.stepIslesFaunaV1({...s, scanTimer: 1e9, scanCell: Math.floor(player.x / 128) + ':' + Math.floor(player.z / 128)}, rules, faunaWorld, player, NOON, CLEAR, 0.1);
    s = out.state; events.push(...out.events);
  }
  return {state: s, events};
}
const speciesWith = temper => Object.entries(living.species).find(([, s]) => s.temper === temper && s.damage > 0 && /jour/.test(s.active))?.[0];

test('a lone predator threatens, creeps while far, then rushes and pounces; past its territory it gives up', () => {
  const id = speciesWith('hunter');
  assert.ok(id, 'a hunting species');
  const player = hunter(200, 225);
  const threat = runFauna(faunaRules(true), [animal('p', id, 200, 200)], 0.5, player).state.animals[0];
  assert.equal(threat.act, 'threat'); assert.equal(threat.state, 'alert');
  const stalk = runFauna(faunaRules(true), [animal('p', id, 200, 200, {threatened: true})], 1, player).state.animals[0];
  assert.equal(stalk.act, 'stalk');
  const crept = 200 + 1 * living.species[id].speed * motion.fauna.stalkFactor;
  assert.ok(stalk.z > 200.2 && stalk.z <= crept + 0.2, 'creeps slowly: ' + stalk.z.toFixed(2));
  const close = runFauna(faunaRules(true), [animal('p', id, 200, 220, {threatened: true})], 0.2, player).state.animals[0];
  assert.equal(close.act, 'pounce');
  const view = F.islesFaunaViewV1(runFauna(faunaRules(true), [animal('p', id, 200, 220, {threatened: true})], 0.2, player).state, {poses: true})[0];
  assert.equal(view.pose.lunge, 1);
  // Far from home: the chase is given up and it walks back.
  const leash = runFauna(faunaRules(true), [animal('p', id, 200, 200, {threatened: true, homeX: 200, homeZ: 80})], 0.3, player).state.animals[0];
  assert.equal(leash.act, 'return'); assert.ok(leash.calm > 0);
  // Without the behaviour it charges at once.
  assert.equal(runFauna(faunaRules(false), [animal('p', id, 200, 200)], 0.5, player).state.animals[0].state, 'hunt');
});

test('a fleeing herd keeps together; a pack closes in from the sides', () => {
  const away = F.islesHerdFleeDirectionV1({x: 0, z: 0}, {x: 0, z: -10}, {x: 20, z: 0}, 0.6, 5);
  assert.ok(away.z > 0.5 && away.x > 0.2, 'away from the threat and toward the herd');
  const never = F.islesHerdFleeDirectionV1({x: 0, z: 0}, {x: 0, z: -10}, {x: 0, z: -30}, 5, 5);
  assert.ok(never.z >= 0, 'never pulled back toward the threat');
  const left = F.islesFlankPointV1({x: 0, z: 0}, {x: 0, z: 30}, 1, 7), right = F.islesFlankPointV1({x: 0, z: 0}, {x: 0, z: 30}, 2, 7);
  assert.ok(left.x * right.x < 0, 'two sides'); assert.deepEqual(F.islesFlankPointV1({x: 0, z: 0}, {x: 0, z: 30}, 0, 7), {x: 0, z: 30});
  assert.equal(F.islesMemberRankV1('3:4:1:2'), 2); assert.equal(F.islesMemberRankV1('leg:x'), 0);
  const prey = speciesWith('flee') ?? Object.entries(living.species).find(([, s]) => s.temper === 'flee')[0];
  const herd = [animal('h:0', prey, 200, 200, {group: 'h'}), animal('h:1', prey, 212, 200, {group: 'h'}), animal('h:2', prey, 206, 210, {group: 'h'})];
  const spread = s => Math.max(...s.animals.map(a => Math.hypot(a.x - 206, a.z - 203)));
  const out = runFauna(faunaRules(true), herd.map(a => ({...a, alarm: 10})), 3, hunter(206, 185));
  const old = runFauna(faunaRules(false), herd.map(a => ({...a, alarm: 10})), 3, hunter(206, 185));
  assert.ok(out.state.animals.filter(a => a.state === 'flee').length >= 2, 'the herd bolts');
  const width = s => Math.max(...s.animals.map(a => a.x)) - Math.min(...s.animals.map(a => a.x));
  assert.ok(width(out.state) < width(old.state), 'tighter than a scattering: ' + width(out.state).toFixed(1) + ' < ' + width(old.state).toFixed(1));
  assert.ok(spread(out.state) > 5, 'and runs off');
});

// ——— Bosses ———
test('boss tactics: the roar of a new phase, a stagger, a dodge, strafing and the telegraph — none without tactics', () => {
  const rules = F.islesBossRulesWithTacticsV1(bosses);
  assert.ok(rules.bosses.kost.tacticsV1 && !bosses.bosses.kost.tacticsV1, 'the source rules are not changed');
  const at = {x: 100, y: 0, z: 200}, keep = bosses.bosses.kost.phases[0].keepRange;
  const input = (more = {}) => ({hunter: {x: 100, y: 0, z: 200 + keep}, cloaked: false, moving: false, hits: [], ...more});
  let s = F.createIslesBossV1(rules, 'kost', at, 5);
  s = F.stepIslesBossV1(rules, s, input(), 0.05).state;
  s = F.stepIslesBossV1(rules, s, input(), 0.05).state;
  assert.ok(Math.abs(s.x - 100) > 0.01, 'strafes at the range it keeps');
  const dodged = F.stepIslesBossV1(rules, s, input({threatened: true}), 0.05).state;
  assert.ok(dodged.dodge > 0); assert.ok(F.islesBossFightPoseV1(dodged).crouch > 0);
  const heavy = F.stepIslesBossV1(rules, s, input({hits: [{damage: 200, weapon: 'blade'}]}), 0.05).state;
  assert.ok(heavy.stagger > 0 || heavy.roar > 0, 'a heavy blow staggers (or opens a new phase)');
  const held = F.stepIslesBossV1(rules, heavy, input(), 0.05);
  assert.ok(!held.events.some(e => e.type === 'attack'), 'no attack while staggered');
  let plainState = F.createIslesBossV1(bosses, 'kost', at, 5);
  for (let i = 0; i < 3; i++) plainState = F.stepIslesBossV1(bosses, plainState, input({threatened: true}), 0.05).state;
  assert.equal(plainState.x, 100); assert.equal(plainState.dodge, undefined);
});

// ——— Hunter ———
test('hunter motion: walk or run by the real speed, stride by distance, a landing absorbed, a blade lunge', () => {
  const H = motion.hunter;
  let m = F.createIslesHunterMotionV1();
  const ground = {vy: 0, grounded: true, climbing: false};
  m = F.stepIslesHunterMotionV1(m, {...ground, speed: 2}, 0.1);
  assert.equal(m.pose, 'walk');
  m = F.stepIslesHunterMotionV1(m, {...ground, speed: H.runFrom - 0.2}, 0.1);
  assert.equal(m.pose, 'walk', 'not yet a run');
  m = F.stepIslesHunterMotionV1(m, {...ground, speed: 8.6}, 0.1);
  assert.equal(m.pose, 'run');
  m = F.stepIslesHunterMotionV1(m, {...ground, speed: H.runFrom - 0.2}, 0.1);
  assert.equal(m.pose, 'run', 'the margin keeps the run');
  const before = m.phase; m = F.stepIslesHunterMotionV1(m, {...ground, speed: 8.6}, 0.2);
  assert.ok(Math.abs(m.phase - before - 8.6 * 0.2 / H.runStride) < 1e-9, 'one cycle per stride');
  m = F.stepIslesHunterMotionV1(m, {speed: 0, vy: -15, grounded: false, climbing: false}, 0.1);
  assert.equal(m.pose, 'fall');
  m = F.stepIslesHunterMotionV1(m, {...ground, speed: 0}, 0.02);
  assert.ok(m.landLeft > 0 && m.landDepth > 0.8, 'a hard landing');
  const rig = F.islesHunterRigInputV1(m, {facing: 1, speed: 0, verticalVelocity: 0}, {});
  assert.ok(rig.rootOffset.y > 5 && rig.jointRotations.legFrontLower > 0.3);
  const soft = F.stepIslesHunterMotionV1(F.stepIslesHunterMotionV1(F.createIslesHunterMotionV1(), {speed: 0, vy: -3, grounded: false, climbing: false}, 0.1), {...ground, speed: 0}, 0.02);
  assert.equal(soft.landLeft, 0, 'a small hop is not absorbed');
  const lunge = F.islesHunterRigInputV1(F.createIslesHunterMotionV1(), {facing: 1, speed: 0, verticalVelocity: 0}, {melee: {phase: 'active', remaining: 0.1, combo: 0}});
  assert.ok(lunge.rootOffset.x > 0 && lunge.jointRotations.armFrontUpper < 0 && lunge.rootRotation > 0);
  const windup = F.islesHunterRigInputV1(F.createIslesHunterMotionV1(), {facing: 1, speed: 0, verticalVelocity: 0}, {melee: {phase: 'startup', remaining: 0.1, combo: 1}});
  assert.ok(windup.jointRotations.armBackUpper > 0, 'the second blow draws the other arm');
  assert.ok(F.islesHunterRigFrameV1(m, {facing: -1, speed: 0, verticalVelocity: 0}, {}).bones, 'the native rig solves it');
});

// ——— Poses ———
test('poses: a fall takes its time, cowering, cover, stalking, blending', () => {
  const P = motion.poses;
  const half = F.islesPersonPoseV1({state: 'dead', armed: false, dead: true, diedAgo: P.fallSeconds / 2});
  assert.ok(Math.abs(half.fall - 0.5) < 1e-9);
  assert.equal(F.islesPersonPoseV1({state: 'dead', armed: false, dead: true}).fall, 1);
  const cower = F.islesPersonPoseV1({state: 'flee', armed: false, dead: false, react: 'cower'});
  assert.ok(cower.guard === 1 && cower.crouch > 0.5 && cower.stride === 0);
  const peek = F.islesPersonPoseV1({state: 'combat', armed: true, dead: false, react: 'peek', shotAgo: 0});
  assert.ok(peek.aim === 1 && peek.kick > 0 && peek.stride === 0);
  const stalk = F.islesAnimalPoseV1({state: 'hunt', dead: false, airborne: false, act: 'stalk'});
  assert.ok(stalk.crouch > 0 && stalk.stride < P.walkCadence);
  const a = F.islesBlendPoseV1(undefined, cower, 10, 0.1);
  assert.deepEqual(a, cower);
  const b = F.islesBlendPoseV1(a, F.ISLES_NEUTRAL_POSE_V1, 10, 0.1);
  assert.ok(b.crouch < cower.crouch && b.crouch > 0, 'eased');
  for (const v of Object.values(F.islesBossPoseV1({status: 'fighting', moving: true, stagger: 0.3, windup: true, attackAgo: 0.1}))) assert.ok(Number.isFinite(v));
});
