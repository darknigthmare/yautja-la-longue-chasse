import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
function engine() {
  const box = {window: {}};
  vm.createContext(box);
  const run = name => vm.runInContext(fs.readFileSync(new URL(name, root), 'utf8'), box, {filename: name});
  run('v0.1.0/src/badlands-data.js');
  box.BADLANDS_DATA = box.window.BADLANDS_DATA;
  run('v0.2.0/src/data.js');
  run('runtime/expedition-data.js');
  const before = JSON.stringify(box.BADLANDS_V2_DATA);
  run('v0.2.0/src/core.js');
  run('runtime/hunt-kit.js');
  run('runtime/expedition.js');
  return {G: box.BADLANDS_V2, H: box.BADLANDS_HUNT_KIT, before, box};
}
function play(G, scene = 'pred_crystal_cave', cid = 'predator') {
  return G.action(G.create(cid, scene), 'confirm');
}
function seconds(G, s, duration, input = {}) {
  const count = Math.ceil(duration / .05);
  for (let i = 0; i < count; ++i) G.step(s, .05, input);
  return s;
}
function nearEnemy(s, {front = true, hp = 100} = {}) {
  const e = s.enemies.find(e => e.hp > 0);
  s.player.x = e.x + (front ? -60 : 60); s.player.depth = e.depth;
  s.player.facing = 1; s.player.hp = hp;
  return e;
}

test('install preserves historical data and is idempotent', () => {
  const {G, H, before, box} = engine();
  assert.equal(JSON.stringify(G.data), before);
  const step = G.step;
  vm.runInContext(fs.readFileSync(new URL('runtime/hunt-kit.js', root), 'utf8'), box);
  assert.equal(G.step, step); assert.equal(H.version, 1);
});

test('folded sword does no damage; deploying, attacking and unequipping have real consequences', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s);
  assert.equal(s.huntKit.sword, 'folded');
  const hp = e.hp;
  assert.equal(G.attack(s), false); assert.equal(e.hp, hp);
  G.action(s, 'sword-toggle'); assert.equal(G.attack(s), false);
  seconds(G, s, .6); assert.equal(s.huntKit.sword, 'deployed');
  const energy = s.huntKit.energy;
  assert.equal(G.attack(s), true); assert.equal(e.hp, hp - G.weapon(s).damage);
  assert.equal(s.huntKit.energy, energy - 2);
  G.action(s, 'cycle'); assert.equal(G.attack(s), false);
  seconds(G, s, .4); assert.equal(s.huntKit.sword, 'folded');
});

test('holding fire cannot bypass a folded sword through the legacy step closure', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s);
  const hp = e.hp; seconds(G, s, .4, {fire: true});
  assert.equal(e.hp, hp); assert.equal(s.shots.length, 0);
});

test('sword attacks require front, same lane, range and clear line', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s, {front: false});
  G.action(s, 'sword-toggle'); seconds(G, s, .6); const hp = e.hp;
  G.attack(s); assert.equal(e.hp, hp);
  s.player.cooldown = 0; s.player.facing = -1; G.attack(s); assert.ok(e.hp < hp);
  const hp2 = e.hp;
  s.player.cooldown = 0; s.player.x = 880; s.player.facing = 1; s.player.depth = 0;
  e.x = 1000; e.depth = 0; G.attack(s); assert.equal(e.hp, hp2);
});

test('front shield intercepts the real incoming hit before a lethal health change', () => {
  const {G} = engine(), s = play(G, 'pred_father'), e = nearEnemy(s, {hp: 1});
  e.windup = .025; e.cooldown = 0;
  G.action(s, 'shield-toggle'); G.step(s, .05);
  assert.equal(s.player.hp, 1); assert.equal(s.phase, 'play');
  assert.equal(e.windup, 0); assert.ok(e.cooldown > 0);
  assert.ok(s.huntKit.energy < 99);
  assert.ok(s.huntKit.events.some(e => e.kind === 'shield-block'));
});

test('shield exposes the back and cannot absorb an impact without energy', () => {
  for (const front of [false, true]) {
    const {G} = engine(), s = play(G, 'pred_father'), e = nearEnemy(s, {front});
    G.action(s, 'shield-toggle'); if (front) s.huntKit.energy = 1;
    e.windup = .025; e.cooldown = 0; G.step(s, .05);
    assert.ok(s.player.hp < 100);
  }
});

test('grapple spends energy, travels over ticks, releases and refuses a blocked route', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  G.action(s, 'grapple'); assert.equal(s.huntKit.energy, 88);
  assert.equal(s.huntKit.grapple.anchorId, 'anchor-1'); assert.equal(s.player.x, 120);
  G.step(s, .05); assert.equal(s.player.x, 155);
  G.action(s, 'grapple'); assert.equal(s.huntKit.grapple, null);
  const x = s.player.x; G.step(s, .05); assert.equal(s.player.x, x);
  s.player.x = 1800; s.player.facing = -1; s.player.depth = 1;
  const energy = s.huntKit.energy; G.action(s, 'grapple');
  assert.equal(s.huntKit.grapple, null); assert.equal(s.huntKit.energy, energy);
});

test('successful grapple reaches the authored anchor and never teleports through a pillar', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  G.action(s, 'grapple'); seconds(G, s, 1);
  assert.equal(s.player.x, 500); assert.equal(s.huntKit.grapple, null);
  s.player.x = 850; s.player.depth = 0;
  seconds(G, s, 2, {right: true}); assert.equal(s.player.x, 884);
  seconds(G, s, .2, {left: true}); assert.ok(s.player.x < 884);
});

test('expedition interiors have no grapple route or scan anchors while outdoor and historical routes remain', () => {
  const {G, H} = engine();
  for (const scene of ['bl_ship', 'bl_cockpit']) {
    const s = play(G, scene, 'expedition');
    assert.equal(H.capabilities(s).tech, true, 'Other equipment remains available indoors');
    assert.equal(H.layout(s).anchors.length, 0);
    const energy = s.huntKit.energy;
    G.action(s, 'grapple');
    assert.equal(s.huntKit.grapple, null); assert.equal(s.huntKit.energy, energy);
    G.action(s, 'scan');
    assert.equal(s.huntKit.scan.targets.some(target => target.kind === 'anchor'), false);
    s.huntKit.grapple = {anchorId: 'anchor-1', x: 500, depth: 1};
    const restored = G.restore(G.serialize(s));
    assert.equal(restored.huntKit.grapple, null, 'Old indoor grapples are cleared on restore');
  }
  for (const [campaign, scene] of [['expedition', 'bl_coast'], ['expedition', 'bl_cave'],
    ['predator', 'pred_crystal_cave'], ['predator', 'pred_trophy_room']]) {
    const s = play(G, scene, campaign);
    assert.equal(H.layout(s).anchors.length, 4, `${scene} keeps its authored route`);
    G.action(s, 'grapple');
    assert.equal(s.huntKit.grapple?.anchorId, 'anchor-1', `${scene} still starts a grapple`);
  }
});

test('changing lanes cannot place the player inside a solid cave column', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  s.player.x = 930; s.player.depth = 3;
  G.action(s, 'depth'); assert.equal(s.player.depth, 3);
  s.player.x = 820; G.action(s, 'depth'); assert.equal(s.player.depth, 0);
});

test('blade collision, detachment, retrieval and reload conserve six actual blades', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  const b = s.huntKit.blades;
  s.player.x = 820; s.player.depth = 0; s.player.facing = 1;
  G.action(s, 'blade-strike'); assert.ok(b.stuck); assert.equal(b.loaded, 2);
  G.step(s, .05, {left: true}); assert.equal(s.player.x, 820);
  G.action(s, 'depth'); assert.equal(s.player.depth, 0);
  G.action(s, 'blade-detach'); assert.equal(b.loaded, 1); assert.equal(b.dropped.length, 1); assert.equal(b.stuck, null);
  G.action(s, 'blade-recover'); assert.equal(b.loaded, 2); assert.equal(b.dropped.length, 0);
  G.action(s, 'blade-recover'); assert.equal(b.loaded + b.reserve, 6);
  s.player.cooldown = 0; s.player.depth = 1; G.action(s, 'blade-throw');
  assert.equal(b.loaded, 1); assert.equal(b.dropped.length, 1);
  G.action(s, 'blade-reload'); assert.ok(b.reload > 0);
  seconds(G, s, 1.15); assert.equal(b.loaded, 2); assert.equal(b.reserve, 3);
  assert.equal(b.loaded + b.reserve + b.dropped.length, 6);
});

test('a stuck blade can be withdrawn without consuming ammunition', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  s.player.x = 820; s.player.depth = 0; G.action(s, 'blade-strike');
  G.action(s, 'blade-recover');
  assert.equal(s.huntKit.blades.stuck, null); assert.equal(s.huntKit.blades.loaded, 2);
  assert.equal(s.huntKit.blades.dropped.length, 0);
});

test('throwing uses finite loaded blades, honors cooldown and leaves recoverable impacts', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s);
  const hp = e.hp; G.action(s, 'blade-throw'); assert.equal(e.hp, hp - 32);
  G.action(s, 'blade-throw'); assert.equal(s.huntKit.blades.loaded, 1);
  s.player.cooldown = 0; G.action(s, 'blade-throw'); assert.equal(s.huntKit.blades.loaded, 0);
  s.player.cooldown = 0; const hp2 = e.hp; G.action(s, 'blade-throw'); assert.equal(e.hp, hp2);
  assert.equal(s.huntKit.blades.dropped.length, 2);
});

test('Energy Snare arms visibly, restrains without automatic damage and consumes a recoverable charge', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s);
  s.player.x = 350; s.player.depth = e.depth;
  G.action(s, 'triangle-trap'); const t = s.huntKit.traps[0];
  assert.ok(t); assert.equal(s.huntKit.trapCells, 1);
  e.x = t.x; e.cooldown = 2; const hp = e.hp;
  seconds(G, s, .5); assert.equal(e.hp, hp);
  seconds(G, s, .4); assert.equal(e.hp, hp); assert.equal(t.phase, 'holding');
  const x=e.x;seconds(G,s,.5);assert.equal(e.hp,hp);assert.equal(e.x,x);
  G.action(s,'trap-disarm');assert.equal(t.phase,'disarmed');
  s.player.x=t.x;G.action(s,'trap-recover');assert.equal(s.huntKit.traps.length,0);assert.equal(s.huntKit.trapCells,2);
});

test('scan reports nearby same-plane objects and anchors, never entities behind a column', () => {
  const {G, H} = engine(), s = play(G); s.enemies = [];
  s.player.x = 820; s.player.depth = 0;
  s.nodes = [{x: 1030, depth: 0, taken: false}, {x: 800, depth: 1, taken: false}, {x: 700, depth: 0, taken: false}];
  G.action(s, 'scan');
  assert.equal(s.huntKit.energy, 96);
  assert.ok(s.huntKit.scan.targets.some(t => t.x === 700));
  assert.ok(!s.huntKit.scan.targets.some(t => t.x === 1030 || t.x === 800));
  const before = G.serialize(s); H.targets(s); H.summary(s); H.layout(s);
  assert.equal(G.serialize(s), before);
  seconds(G, s, 4.1); assert.equal(s.huntKit.scan.targets.length, 0);
});

test('stalactite requires two hits and a warning before a single symmetric impact', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  s.player.x = 600; s.player.depth = 1;
  G.action(s, 'crystal-strike'); assert.equal(s.huntKit.crystals[0].hp, 1);
  s.player.cooldown = 0; G.action(s, 'crystal-strike');
  const crystal = s.huntKit.crystals[0]; assert.equal(crystal.phase, 'warning');
  s.player.x = 760; const hp = s.player.hp;
  seconds(G, s, 1); assert.equal(s.player.hp, hp); assert.equal(crystal.phase, 'warning');
  seconds(G, s, .7); assert.equal(crystal.phase, 'spent'); assert.equal(s.player.hp, hp - 24);
  seconds(G, s, 1); assert.equal(s.player.hp, hp - 24);
});

test('extended sword damage preserves the scripted Kalisk regeneration and objective event', () => {
  const {G} = engine(), s = play(G, 'pred_den'), e = nearEnemy(s);
  G.action(s, 'sword-toggle');
  seconds(G, s, .6);
  for (let i = 0; i < 50 && s.phase === 'play'; ++i) {s.player.cooldown = 0; s.huntKit.energy = 100; G.attack(s);}
  assert.equal(s.phase, 'outcome'); assert.equal(s.event, 'kalisk-regenerated'); assert.equal(e.hp, e.maxHp);
});

test('ecological sequence advances through actual approaches and contact strikes once in simulation time', () => {
  const {G} = engine(), s = play(G, 'bl_fauna', 'expedition');
  assert.equal(s.huntKit.ecology.stage, 0);
  seconds(G, s, 9); assert.equal(s.huntKit.ecology.phase, 'idle', 'opening cannot consume an unseen encounter');
  s.player.x = 700; s.player.depth = 2;
  seconds(G, s, 3.5); assert.equal(s.huntKit.ecology.stage, 1);
  seconds(G, s, 5); assert.equal(s.huntKit.ecology.stage, 2);
  assert.deepEqual(Array.from(s.huntKit.events, e => e.kind).filter(k => k.includes('-hunts-')), ['scorpion-hunts-beetle', 'lizard-hunts-scorpion']);
  assert.equal(s.huntKit.ecology.observedKills, 2);
});

test('intro, outcomes, death, finish and explicit pause freeze every kit clock', () => {
  const {G} = engine();
  for (const phase of ['intro', 'outcome', 'dead', 'finished']) {
    const s = G.create('predator'); s.phase = phase;
    const before = G.serialize(s); seconds(G, s, 2, {fire: true, right: true});
    assert.equal(G.serialize(s), before);
  }
  const s = play(G); G.action(s, 'grapple'); G.action(s, 'scan');
  const before = G.serialize(s); seconds(G, s, 2, {paused: true}); assert.equal(G.serialize(s), before);
});

test('resource counts persist across scene transitions; checkpoint retry resets deliberately', () => {
  const {G} = engine(); let s = play(G, 'pred_crystal_cave');
  s.huntKit.energy = 23; s.huntKit.blades.loaded = 1; s.huntKit.blades.reserve = 2; s.huntKit.trapCells = 0;
  s.phase = 'exit'; s.player.x = G.scene(s).width - 100;
  s = G.action(s, 'interact');
  assert.equal(s.scene, 'pred_trial_exit'); assert.equal(s.huntKit.energy, 23);
  assert.equal(s.huntKit.blades.loaded, 1); assert.equal(s.huntKit.blades.reserve, 2); assert.equal(s.huntKit.trapCells, 0);
  s.phase = 'dead'; s = G.action(s, 'retry');
  assert.equal(s.huntKit.energy, 100); assert.equal(s.huntKit.blades.reserve, 4); assert.equal(s.phase, 'intro');
});

test('rearming requires the real supply position and does not work remotely', () => {
  const {G} = engine(), s = play(G, 'pred_trophy_room');
  s.huntKit.energy = 10; s.huntKit.blades.loaded = 0; s.huntKit.blades.reserve = 0;
  G.action(s, 'rearm'); assert.equal(s.huntKit.energy, 10);
  s.player.x = 420; s.player.depth = 1; G.action(s, 'rearm');
  assert.equal(s.huntKit.energy, 100); assert.equal(s.huntKit.blades.loaded, 2); assert.equal(s.huntKit.blades.reserve, 4);
});

test('synthetics and post-loss organic scenes do not acquire the advanced Yautja kit', () => {
  const {G, H} = engine();
  for (const [cid, sid] of [['weyland', 'wy_jungle_entry'], ['predator', 'pred_organic']]) {
    const s = play(G, sid, cid), before = G.serialize(s);
    for (const a of ['grapple', 'blade-throw', 'blade-strike', 'triangle-trap', 'shield-toggle']) G.action(s, a);
    assert.equal(G.serialize(s), before); assert.equal(H.capabilities(s).tech, false);
  }
});

test('restore round trip conserves spent ammunition, trap arming and crystal warning', () => {
  const {G} = engine(), s = play(G); s.enemies = [];
  s.player.x = 600; s.player.depth = 1;
  G.action(s, 'blade-throw'); seconds(G, s, .7);
  G.action(s, 'triangle-trap'); seconds(G, s, .55);
  G.action(s, 'crystal-strike'); seconds(G, s, .6); G.action(s, 'crystal-strike');
  const r = G.restore(G.serialize(s));
  assert.equal(r.huntKit.energy, s.huntKit.energy);
  assert.equal(r.huntKit.blades.loaded, 1); assert.equal(r.huntKit.blades.dropped.length, 1);
  assert.equal(r.huntKit.trapCells, 1); assert.equal(r.huntKit.traps.length, 1);
  assert.equal(r.huntKit.crystals[0].phase, 'warning');
  assert.equal(r.huntKit.crystals[0].timer, s.huntKit.crystals[0].timer);
});

test('legacy saves migrate; future kit schemas and duplicated ammunition are rejected or bounded', () => {
  const {G} = engine(), s = play(G);
  delete s.huntKit;
  assert.equal(G.restore(s).huntKit.schema, 1);
  s.huntKit = {schema: 2}; assert.throws(() => G.restore(s), /arsenal/);
  s.huntKit = {schema: 1, blades: {loaded: 1, reserve: 4, dropped: [
    {id: 'blade-1', x: 100, depth: 1}, {id: 'blade-1', x: 200, depth: 1}, {id: 'blade-2', x: 200, depth: 1}]},
    grapple: {anchorId: 'made-up', x: 9999, depth: 1}, scan: {ttl: 3, targets: [{id: 'phantom', x: 99}]},
    trapCells: 2, traps: [{id: 'trap-1', x: 300, depth: 1, arm: 0, ttl: 5}]};
  const h = G.restore(s).huntKit;
  assert.equal(h.blades.dropped.length, 1); assert.equal(h.grapple, null); assert.equal(h.traps.length, 0);
  assert.ok(!h.scan.targets.some(t => t.id === 'phantom'));
});

test('30 and 60 Hz travel agree and long/infinite frames cannot tunnel', () => {
  const {G} = engine(), a = play(G), b = play(G); a.enemies = []; b.enemies = [];
  for (let i = 0; i < 30; ++i) G.step(a, 1 / 30, {right: true});
  for (let i = 0; i < 60; ++i) G.step(b, 1 / 60, {right: true});
  assert.ok(Math.abs(a.player.x - b.player.x) < 1e-8);
  const before = a.player.x; G.step(a, Infinity, {right: true}); assert.equal(a.player.x, before);
  G.step(a, 30, {right: true}); assert.ok(a.player.x - before <= 12.251);
});

test('practice toy rewards three correctly timed parries, never early/remote presses or injury', () => {
  const {G} = engine(), s = play(G, 'bl_trial', 'expedition');
  s.player.x = 660; s.player.depth = 1;
  G.action(s, 'toy-start'); G.action(s, 'toy-parry');
  assert.equal(s.huntKit.toy.successes, 0); assert.equal(s.player.hp, 100);
  seconds(G, s, 1.1);
  G.action(s, 'toy-start'); seconds(G, s, .9); s.player.depth = 2; G.action(s, 'toy-parry');
  assert.equal(s.huntKit.toy.successes, 0); assert.equal(s.player.hp, 100);
  s.player.depth = 1; seconds(G, s, 1.1);
  for (let i = 0; i < 3; ++i) {
    G.action(s, 'toy-start'); seconds(G, s, .9);
    assert.equal(s.huntKit.toy.phase, 'window');
    G.action(s, 'toy-parry');
    if (i < 2) seconds(G, s, 1.1);
  }
  assert.equal(s.huntKit.toy.successes, 3); assert.equal(s.phase, 'outcome');
  assert.equal(s.event, 'reflex-trial-complete'); assert.equal(s.player.hp, 100);
});

test('cave pillars obstruct hostile movement and incoming attacks as well as the player', () => {
  const {G} = engine(), s = play(G), e = nearEnemy(s);
  s.player.x = 885; s.player.depth = 0; e.x = 985; e.depth = 0;
  e.windup = .025; e.cooldown = 0;
  seconds(G, s, 3);
  assert.equal(s.player.hp, 100); assert.ok(e.x >= 991);
});

test('Kalisk observation never kills the target, including direct attacks and restore', () => {
  const {G} = engine(), s = play(G, 'bl_kalisk', 'expedition'), e = nearEnemy(s);
  G.action(s, 'sword-toggle');
  seconds(G, s, .6);
  for (let i = 0; i < 80; ++i) {
    s.player.cooldown = 0; s.huntKit.energy = 100; G.attack(s);
    assert.ok(e.hp >= e.maxHp * .45); assert.equal(s.phase, 'play');
  }
  const paused = G.serialize(s); G.step(s, .05, {paused: true}); assert.equal(G.serialize(s), paused);
  e.hp = 0; const r = G.restore(s); assert.equal(r.enemies[0].hp, r.enemies[0].maxHp * .45);
});

test('hologram selects the actual destination and carries supplies to every route', () => {
  const {G} = engine();
  for (const [prey, scene] of [['serpent', 'bl_serpent'], ['bison', 'bl_bison'], ['kalisk', 'bl_kalisk']]) {
    let s = play(G, 'bl_cockpit', 'expedition');
    G.action(s, `prey:${prey}`); assert.equal(s.phase, 'play');
    s.player.x = 420; s.player.depth = 1; G.action(s, `prey:${prey}`);
    assert.equal(s.phase, 'outcome'); assert.equal(s.expedition.prey, prey);
    G.action(s, 'confirm'); s.player.x = G.scene(s).width - 100;
    s.huntKit.energy = 17; s.huntKit.blades.loaded = 1; s.huntKit.blades.reserve = 2; s.huntKit.trapCells = 0;
    s = G.action(s, 'interact');
    assert.equal(s.scene, scene); assert.equal(s.expedition.prey, prey);
    assert.equal(s.huntKit.energy, 17); assert.equal(s.huntKit.blades.loaded, 1);
    assert.equal(s.huntKit.blades.reserve, 2); assert.equal(s.huntKit.trapCells, 0);
  }
});

test('cockpit arrival waits for simulation time, announces once and survives restoration', () => {
  const {G} = engine(), s = G.create('expedition', 'bl_cockpit');
  const initial = G.serialize(s); seconds(G, s, 4);
  assert.equal(G.serialize(s), initial);
  G.action(s, 'confirm'); seconds(G, s, 2.8);
  assert.equal(s.expedition.arrivalAnnounced, false); assert.equal(s.expedition.arrivalAt, null);
  const paused = G.serialize(s); seconds(G, s, 4, {paused: true});
  assert.equal(G.serialize(s), paused);
  seconds(G, s, .3);
  assert.equal(s.expedition.arrivalAnnounced, true);
  assert.ok(s.expedition.arrivalAt >= 3 && s.expedition.arrivalAt < 3.1);
  assert.match(s.message, /signature en approche/i);
  const arrivalAt = s.expedition.arrivalAt;
  const restored = G.restore(G.serialize(s));
  assert.equal(restored.expedition.arrivalAnnounced, true); assert.equal(restored.expedition.arrivalAt, arrivalAt);
  restored.player.x = 420; restored.player.depth = 1;
  G.action(restored, 'prey:bison'); G.action(restored, 'confirm');
  const nextInstruction = restored.message;
  seconds(G, restored, 5);
  assert.equal(restored.expedition.arrivalAt, arrivalAt);
  assert.equal(restored.message, nextInstruction, 'one-time arrival must not replace the next objective');
});

test('migrated cockpit saves cannot announce while paused or during a zero-length step', () => {
  const {G} = engine(), s = play(G, 'bl_cockpit', 'expedition');
  seconds(G, s, 3.2);
  // A pre-announcement save has elapsed simulation time but no arrival fields.
  delete s.expedition.arrivalAnnounced; delete s.expedition.arrivalAt;
  const restored = G.restore(G.serialize(s));
  const before = G.serialize(restored);
  G.step(restored, .05, {paused: true}); assert.equal(G.serialize(restored), before);
  G.step(restored, 0); assert.equal(G.serialize(restored), before);
  G.step(restored, .05);
  assert.equal(restored.expedition.arrivalAnnounced, true);
  assert.equal(restored.expedition.arrivalAt, restored.elapsed);
});

test('tunic changes only in active expedition play, persists and rejects future expedition saves', () => {
  const {G} = engine(), s = G.create('expedition', 'bl_coast');
  assert.equal(s.expedition.tunic, true);
  G.action(s, 'tunic-toggle'); assert.equal(s.expedition.tunic, true);
  G.action(s, 'confirm'); G.action(s, 'tunic-toggle'); assert.equal(s.expedition.tunic, false);
  const restored = G.restore(G.serialize(s)); assert.equal(restored.expedition.tunic, false);
  G.action(restored, 'tunic-toggle'); assert.equal(restored.expedition.tunic, true);
  restored.phase = 'dead'; G.action(restored, 'tunic-toggle'); assert.equal(restored.expedition.tunic, true);
  const historical = play(G); G.action(historical, 'tunic-toggle'); assert.equal(historical.expedition, undefined);
  s.expedition.schema = 2;
  assert.throws(() => G.restore(G.serialize(s)), /expédition/);
});

test('retry retains the selected prey and tunic while resetting encounter announcement and supplies', () => {
  const {G} = engine(); let s = play(G, 'bl_cockpit', 'expedition');
  G.action(s, 'tunic-toggle'); seconds(G, s, 3.2);
  assert.equal(s.expedition.arrivalAnnounced, true);
  s.player.x = 420; s.player.depth = 1; G.action(s, 'prey:kalisk'); G.action(s, 'confirm');
  s.player.x = G.scene(s).width - 100; s = G.action(s, 'interact');
  assert.equal(s.scene, 'bl_kalisk'); assert.equal(s.expedition.prey, 'kalisk');
  G.action(s, 'confirm'); G.action(s, 'blade-throw');
  assert.equal(s.huntKit.blades.loaded, 1);
  s.player.hp = 0; G.step(s, .05); assert.equal(s.phase, 'dead');
  const retried = G.action(s, 'retry');
  assert.notEqual(retried, s); assert.equal(retried.phase, 'intro'); assert.equal(retried.scene, 'bl_kalisk');
  assert.equal(retried.expedition.prey, 'kalisk'); assert.equal(retried.expedition.tunic, false);
  assert.equal(retried.expedition.arrivalAnnounced, false); assert.equal(retried.expedition.arrivalAt, null);
  assert.equal(retried.huntKit.energy, 100); assert.equal(retried.huntKit.blades.loaded, 2);
  const restored = G.restore(G.serialize(retried));
  assert.equal(restored.expedition.prey, 'kalisk'); assert.equal(restored.expedition.tunic, false);
});

// Objective/exit regression fixtures adapted from the historical core suite.
// Position and cooldown are controlled unit-test setup, not a browser playthrough.
// Actual attacks, ammo reloads, sword activation, objectives and exits use the
// production engine with both runtime extensions installed.
const historicalCampaigns = engine().G.data.campaigns.filter(c => ['predator', 'weyland'].includes(c.id));
assert.equal(historicalCampaigns.reduce((n, c) => n + c.scenes.length, 0), 69);
for (const campaign of historicalCampaigns) for (const spec of campaign.scenes) {
  test(`historical objective + exit with extensions: ${spec.id}`, () => {
    const {G, H} = engine(); let s = play(G, spec.id, campaign.id);
    const clearSegment = (from, to, depth) => H.layout(s).obstacles.every(o => o.depth !== depth ||
      Math.max(from, to) + 16 <= o.x || Math.min(from, to) - 16 >= o.x + o.width);
    if (['collect', 'interact'].includes(spec.objectiveType)) {
      for (const node of s.nodes) {
        assert.ok(clearSegment(node.x, node.x, node.depth), 'objective fixture must lie outside pillars');
        s.player.x = node.x; s.player.depth = node.depth; G.action(s, 'interact');
      }
    } else if (spec.objectiveType === 'survive') {
      s.player.x = spec.width * .7; s.player.depth = 3; seconds(G, s, 15.1);
    } else if (spec.objectiveType === 'escort') {
      s.player.x = spec.width - 120; s.player.depth = 3; seconds(G, s, 24);
    } else {
      for (let rounds = 0; s.phase === 'play' && rounds < 300; ++rounds) {
        const enemy = s.enemies.find(e => e.hp > 0);
        assert.ok(enemy, 'objective requires a live target');
        const x = [enemy.x - 70, enemy.x + 70].find(x => x >= 30 && x <= spec.width - 30 &&
          clearSegment(x, enemy.x, enemy.depth));
        assert.ok(Number.isFinite(x), 'combat fixture must have a clear same-plane attack route');
        s.player.x = x; s.player.depth = enemy.depth; s.player.facing = Math.sign(enemy.x - x);
        s.player.cooldown = 0;
        const id = s.gear[s.player.selected], ammo = s.ammo[id];
        if (id === 'plasma_sword' && s.huntKit.sword === 'folded') {G.action(s, 'sword-toggle'); seconds(G, s, .6);}
        if (G.weapon(s).kind === 'ranged' && ammo.loaded === 0) {
          G.action(s, 'reload'); assert.ok(s.player.reload > 0, 'reload must use remaining real reserves');
          s.player.x = spec.width - 100; s.player.depth = 3; seconds(G, s, 1.3);
        } else {
          assert.equal(G.attack(s), true, 'active equipment must support a real attack');
        }
      }
    }
    assert.equal(s.phase, 'outcome', spec.id); assert.ok(s.done.includes(spec.id));
    G.action(s, 'confirm'); assert.equal(s.phase, 'exit');
    s.player.x = spec.width - 110;
    const x = s.player.x; G.step(s, .05, {right: true});
    assert.ok(s.player.x > x, 'exit movement still runs through the installed wrappers');
    s = G.action(s, 'interact');
    if (spec.next.length) assert.equal(s.scene, spec.next[0]);
    else assert.equal(s.phase, 'finished');
    assert.ok(s.done.includes(spec.id));
  });
}
