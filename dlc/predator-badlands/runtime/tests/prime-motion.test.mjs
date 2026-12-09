import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
function engine() {
  const box = {window: {}};
  vm.createContext(box);
  for (const path of ['v0.1.0/src/badlands-data.js', 'v0.2.0/src/data.js', 'runtime/expedition-data.js',
    'v0.2.0/src/core.js', 'runtime/hunt-kit.js', 'runtime/expedition.js']) {
    if (path === 'v0.2.0/src/data.js') box.BADLANDS_DATA = box.window.BADLANDS_DATA;
    vm.runInContext(fs.readFileSync(new URL(path, root), 'utf8'), box, {filename: path});
  }
  return {G: box.BADLANDS_V2, H: box.BADLANDS_HUNT_KIT};
}
const plain = value => JSON.parse(JSON.stringify(value));
function play(G, scene = 'bl_coast') {return G.action(G.create('expedition', scene), 'confirm');}
function run(G, s, duration, input = {}) {
  for (let remaining = duration; remaining > 1e-8; remaining -= .05) G.step(s, Math.min(.05, remaining), input);
}
function mount(G, s) {
  s.player.x = s.huntKit.skiff.x; s.player.depth = s.huntKit.skiff.depth;
  G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, true);
}
function approachEcology(s) {s.player.x = 700; s.player.depth = 2;}
function until(G, s, predicate, limit = 400) {
  for (let i = 0; i < limit && !predicate(s); i++) G.step(s, .05);
  assert.ok(predicate(s), 'state should be reached through simulation');
}

test('sword moves from hip to deployment over simulation time and cannot strike during the motion', () => {
  const {G, H} = engine(), s = play(G, 'bl_serpent'), foe = s.enemies[0];
  s.player.x = foe.x - 75; s.player.depth = foe.depth;
  G.action(s, 'sword-toggle');
  assert.equal(s.huntKit.sword, 'folded'); assert.equal(H.swordPose(s), 0);
  const hp = foe.hp;
  run(G, s, .25, {fire: true});
  assert.equal(foe.hp, hp); assert.ok(H.swordPose(s) > .4 && H.swordPose(s) < .5);
  const paused = G.serialize(s); run(G, s, 2, {paused: true, fire: true});
  assert.equal(G.serialize(s), paused);
  const resumed = G.restore(paused);
  assert.deepEqual(plain(resumed.huntKit.swordTransition), plain(s.huntKit.swordTransition));
  assert.equal(H.swordPose(resumed), H.swordPose(s));
  run(G, resumed, .3);
  assert.equal(resumed.huntKit.sword, 'deployed'); assert.equal(resumed.huntKit.swordTransition, null);
  assert.equal(G.attack(resumed), true); assert.ok(resumed.enemies[0].hp < hp);
});

test('reholstering and interrupting deployment never leave an invisible active sword', () => {
  const {G, H} = engine(), s = play(G);
  G.action(s, 'sword-toggle'); run(G, s, .55);
  G.action(s, 'sword-toggle'); run(G, s, .2);
  assert.ok(Math.abs(H.swordPose(s) - .5) < 1e-8); assert.equal(G.attack(s), false);
  run(G, s, .2); assert.equal(s.huntKit.sword, 'folded');
  G.action(s, 'sword-toggle'); run(G, s, .2); G.action(s, 'cycle'); run(G, s, 1);
  assert.equal(s.huntKit.sword, 'folded'); assert.equal(s.huntKit.swordTransition, null);
  G.action(s, 'sword-toggle'); run(G, s, .1); G.action(s, 'shield-toggle');
  assert.equal(s.huntKit.swordTransition, null); assert.equal(H.swordPose(s), 0);
});

test('all three fauna actors exist while the opening is remote, then stalk and strike at contact', () => {
  const {G, H} = engine(), s = play(G, 'bl_fauna');
  run(G, s, 20);
  assert.equal(s.huntKit.ecology.phase, 'idle');
  assert.equal(H.ecologyActors(s).length, 3); assert.ok(H.ecologyActors(s).every(a => a.alive));
  assert.equal(s.phase, 'play', 'a survival timer alone must not certify observation');
  approachEcology(s);
  const startingX = s.huntKit.ecology.actors[1].x;
  until(G, s, v => v.huntKit.ecology.phase === 'scorpion-windup');
  const [beetle, scorpion] = H.ecologyActors(s);
  assert.ok(scorpion.x < startingX); assert.ok(Math.abs(scorpion.x - beetle.x) <= 42.01);
  assert.equal(beetle.alive, true); assert.equal(scorpion.action, 'windup');
  run(G, s, .5); assert.equal(beetle.alive, true, 'telegraph precedes the impact');
  until(G, s, v => v.huntKit.ecology.stage === 1);
  assert.equal(beetle.alive, false); assert.equal(scorpion.alive, true);
  assert.equal(s.huntKit.ecology.observedKills, 1);
});

test('fauna pause and restore preserve positions and windup; each kill fires exactly once', () => {
  const {G} = engine(), s = play(G, 'bl_fauna'); approachEcology(s);
  until(G, s, v => v.huntKit.ecology.phase === 'scorpion-windup'); run(G, s, .2);
  const snapshot = G.serialize(s); run(G, s, 4, {paused: true}); assert.equal(G.serialize(s), snapshot);
  const restored = G.restore(snapshot);
  assert.deepEqual(plain(restored.huntKit.ecology), plain(s.huntKit.ecology));
  until(G, restored, v => v.huntKit.ecology.phase === 'complete');
  const kinds = restored.huntKit.events.map(e => e.kind);
  assert.equal(kinds.filter(k => k === 'scorpion-hunts-beetle').length, 1);
  assert.equal(kinds.filter(k => k === 'lizard-hunts-scorpion').length, 1);
  const again = G.restore(G.serialize(restored)); run(G, again, 2);
  assert.equal(again.huntKit.ecology.stage, 2);
  assert.equal(again.huntKit.events.some(e => e.kind.includes('-hunts-')), false);
});

test('unseen predation grants no knowledge; close same-plane scans recover missed evidence and allow exit', () => {
  const {G} = engine(), s = play(G, 'bl_fauna'); approachEcology(s); run(G, s, .1);
  s.player.x = 2400; s.player.depth = 0; run(G, s, 12);
  assert.equal(s.huntKit.ecology.phase, 'complete'); assert.equal(s.huntKit.ecology.observedKills, 0);
  assert.equal(s.phase, 'play'); G.action(s, 'scan'); assert.equal(s.huntKit.ecology.observedKills, 0);
  s.player.x = 900; s.player.depth = 1; G.action(s, 'scan'); assert.equal(s.huntKit.ecology.observedKills, 0);
  s.player.depth = 2; G.action(s, 'scan'); assert.equal(s.huntKit.ecology.observedKills, 2);
  G.action(s, 'scan'); assert.equal(s.huntKit.ecology.observedKills, 2, 'scans cannot duplicate evidence');
  run(G, s, 2.3, {right: true}); assert.equal(s.phase, 'outcome'); assert.equal(s.event, 'food-chain-observed');
});

test('legacy ecology stage migrates to remains without inventing a witnessed event or losing completed scenes', () => {
  const {G} = engine(), s = play(G, 'bl_fauna'); s.huntKit.ecology = {timer: 8, stage: 2};
  const restored = G.restore(s);
  assert.equal(restored.huntKit.ecology.stage, 2); assert.equal(restored.huntKit.ecology.observedKills, 0);
  assert.deepEqual(Array.from(restored.huntKit.ecology.actors, a => a.alive), [false, false, true]);
  restored.player.x = 900; restored.player.depth = 2; G.action(restored, 'scan');
  assert.equal(restored.huntKit.ecology.observedKills, 2);
  s.phase = 'exit'; s.done = ['bl_fauna'];
  assert.equal(G.restore(s).phase, 'exit'); assert.ok(G.restore(s).done.includes('bl_fauna'));
  s.huntKit.ecology = {schema: 3}; assert.throws(() => G.restore(s), /faune/);
});

test('skiff requires a nearby ground approach and is scoped to the coastal excursion', () => {
  const {G, H} = engine(), s = play(G);
  assert.equal(H.capabilities(s).skiff, true);
  G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, false);
  s.player.x = 340; s.player.depth = 0; G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, false);
  s.player.depth = 1; G.action(s, 'jump'); run(G, s, .05); G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, false);
  run(G, s, 1); G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, true);
  for (const scene of ['bl_fauna', 'bl_cave', 'bl_ship', 'bl_cockpit']) {
    const away = play(G, scene); G.action(away, 'skiff-toggle'); assert.equal(away.huntKit.skiff, null);
  }
});

test('skiff movement accelerates the rider and locks hand equipment and ground interactions', () => {
  const {G} = engine(), s = play(G); mount(G, s);
  run(G, s, .5, {right: true, fire: true});
  assert.ok(s.huntKit.skiff.speed > 300); assert.equal(s.player.x, s.huntKit.skiff.x);
  const blades = s.huntKit.blades.loaded, shots = s.shots.length, selected = s.player.selected;
  for (const command of ['blade-throw', 'sword-toggle', 'shield-toggle', 'triangle-trap', 'jump', 'cycle', 'interact']) G.action(s, command);
  assert.equal(s.huntKit.blades.loaded, blades); assert.equal(s.shots.length, shots);
  assert.equal(s.player.selected, selected); assert.equal(s.player.z, 0); assert.equal(s.puzzle, 0);
  assert.equal(s.huntKit.shield, false); assert.equal(s.huntKit.sword, 'folded');
  G.action(s, 'scan'); assert.ok(s.huntKit.scan.ttl > 0);
});

test('coastal slabs stop the skiff and lane steering cannot place its hull through rock', () => {
  const {G, H} = engine(), s = play(G); mount(G, s); run(G, s, 4, {right: true});
  const route = H.layout(s).skiff;
  assert.equal(s.huntKit.skiff.x, 1250 - route.radius); assert.equal(s.huntKit.skiff.speed, 0);
  G.action(s, 'depth'); assert.equal(s.huntKit.skiff.depth, 2);
  run(G, s, .55, {right: true});
  assert.ok(s.player.x + route.radius > 1250); G.action(s, 'depth'); assert.equal(s.huntKit.skiff.depth, 2);
  run(G, s, 2, {right: true}); assert.equal(s.player.x, 1850 - route.radius);
  G.action(s, 'depth'); assert.equal(s.huntKit.skiff.depth, 1);
  run(G, s, 3, {right: true}); assert.equal(s.player.x, route.maxX); assert.equal(s.huntKit.skiff.speed, 0);
});

test('dismount needs braking and chooses a free foot position; parked vehicles remain in place', () => {
  const {G, H} = engine(), s = play(G); mount(G, s); run(G, s, .7, {right: true});
  G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, true);
  run(G, s, .7); G.action(s, 'skiff-toggle'); assert.equal(s.huntKit.skiff.mounted, false);
  const vehicleX = s.huntKit.skiff.x;
  assert.ok(Math.abs(s.player.x - vehicleX) >= H.layout(s).skiff.radius + 16);
  assert.ok(H.layout(s).obstacles.every(o => o.depth !== s.player.depth || s.player.x + 16 <= o.x || s.player.x - 16 >= o.x + o.width));
  run(G, s, 1, {left: true}); assert.equal(s.huntKit.skiff.x, vehicleX);
});

test('moving skiff pause and save/load conserve velocity, occupied lane and rider position', () => {
  const {G} = engine(), s = play(G); mount(G, s); run(G, s, .4, {right: true}); G.action(s, 'depth');
  const snapshot = G.serialize(s); run(G, s, 5, {paused: true, right: true}); assert.equal(G.serialize(s), snapshot);
  const restored = G.restore(snapshot);
  assert.deepEqual(plain(restored.huntKit.skiff), plain(s.huntKit.skiff));
  assert.equal(restored.player.x, restored.huntKit.skiff.x); assert.equal(restored.player.depth, 2);
  run(G, s, .3, {right: true}); run(G, restored, .3, {right: true});
  assert.deepEqual(plain(restored.huntKit.skiff), plain(s.huntKit.skiff));
});

test('vehicle exit is on foot; new scenes and deliberate retry do not inherit an occupied skiff', () => {
  const {G} = engine(); let s = play(G); mount(G, s); s.phase = 'exit';
  const before = s; s = G.action(s, 'interact'); assert.equal(s, before);
  G.action(s, 'skiff-toggle'); s.player.x = 2490; s = G.action(s, 'interact');
  assert.equal(s.scene, 'bl_fauna'); assert.equal(s.huntKit.skiff, null);
  s = play(G); mount(G, s); run(G, s, 1, {right: true}); s.phase = 'dead'; s.player.hp = 0;
  s = G.action(s, 'retry'); assert.equal(s.huntKit.skiff.mounted, false); assert.equal(s.huntKit.skiff.x, 340);
});

test('restoration bounds a malformed vehicle and rejects unsupported nested save versions', () => {
  const {G, H} = engine(), s = play(G); mount(G, s);
  s.huntKit.skiff.x = 1300; s.player.x = 1300; s.huntKit.skiff.speed = 99999;
  let restored = G.restore(s), route = H.layout(restored).skiff;
  assert.ok(route.obstacles.every(o => o.depth !== restored.huntKit.skiff.depth ||
    restored.huntKit.skiff.x + route.radius <= o.x || restored.huntKit.skiff.x - route.radius >= o.x + o.width));
  assert.ok(Math.abs(restored.huntKit.skiff.speed) <= 620);
  s.huntKit.skiff.schema = 2; assert.throws(() => G.restore(s), /skiff/);
  delete s.huntKit.skiff; restored = G.restore(s);
  assert.equal(restored.huntKit.skiff.mounted, false); assert.equal(restored.huntKit.skiff.x, 340);
});

test('invalid or very long frames cannot tunnel a mounted skiff through a coastal slab', () => {
  const {G, H} = engine(), s = play(G); mount(G, s); run(G, s, 2, {right: true});
  const x = s.player.x; G.step(s, Infinity, {right: true}); assert.equal(s.player.x, x);
  G.step(s, 100, {right: true}); assert.ok(s.player.x <= 1250 - H.layout(s).skiff.radius); assert.ok(s.player.x - x <= 31.001);
});
