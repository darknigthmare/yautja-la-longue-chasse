import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const data = JSON.parse(readFileSync(new URL('../src/game-data.json', import.meta.url), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));
function between(from, to) {
  const start = engine.indexOf(from), end = engine.indexOf(to, start);
  assert.ok(start >= 0 && end > start, 'The tested production functions must be present.');
  return engine.slice(start, end);
}
const variants = new Set(['guerrilla-rifle', 'guerrilla-straw-hat', 'guerrilla-olive-beret',
  'guerrilla-machine-gunner', 'guerrilla-camp-camo']);

test('stable spawn indices cover every attested camp silhouette and preserve the original fallback', () => {
  const first = Array.from({length: 5}, (_, index) => Art.guerrillaArtId(index));
  assert.deepEqual(new Set(first), variants);
  assert.equal(Art.guerrillaArtId(), 'guerrilla-rifle');
  for (let index = 0; index < 12; index++) {
    assert.equal(Art.guerrillaArtId(index), first[index % first.length]);
  }
  for (const invalid of [-1, 1.5, NaN, Infinity, '2', null, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(Art.guerrillaArtId(invalid), 'guerrilla-rifle');
  }
  for (const id of variants) {
    assert.deepEqual(Art.characterArtId(id), id === 'guerrilla-rifle' ? [id] : [id, 'guerrilla-rifle']);
  }
  assert.deepEqual(Art.characterArtId('guerrilla'), ['guerrilla-rifle']);
  assert.deepEqual(Art.characterArtId('rifle'), ['guerrilla-rifle']);
  assert.deepEqual(Art.characterArtId('dutch', {chapterId: 'H05'}), ['dutch-combat']);
});

function actorHarness(chapterId = 'H05', missing = []) {
  const campaign = data.campaigns.find(c => c.chapters.some(ch => ch.id === chapterId));
  const ch = clone(campaign.chapters.find(ch => ch.id === chapterId));
  const location = data.locations.find(location => location.id === ch.location);
  const calls = [], S = {campaignId: campaign.id, x: 150, camera: 0, facing: 1, lane: 0,
    stepIndex: 0, motionDistance: 0, moving: false, enemies: [], targets: []};
  const context = {Art, S, chapter: () => ch, loc: () => location,
    isHelicopterScene: () => false, carriedGroupPlacement: () => null,
    worldX: x => x - S.camera, canopySurfaceY: () => 400,
    SPRITES: {get: id => missing.includes(id) ? null : {}},
    drawHuman(x, y, scale, color, id, facing) { calls.push({id, x, y, scale, facing}); },
    drawPredator() {}, sprite() {},
  };
  runInNewContext(between('function spawnActors()', 'function stepSatisfied(')
    + between('function laneY(', 'function carriedGroupPlacement(')
    + between('function drawActors()', 'function drawHuman(')
    + '\nglobalThis.spawn=spawnActors;globalThis.draw=drawActors;', context);
  return {...context, ch, calls};
}

test('spawning and rendering use stable art without changing enemy combat identity or health', () => {
  const scene = actorHarness();
  scene.spawn();
  assert.equal(scene.S.enemies.length, 12);
  assert.ok(scene.S.enemies.every(enemy => enemy.kind === 'guerrilla' && enemy.hp === 2 && enemy.alive));
  assert.deepEqual(new Set(scene.S.enemies.map(enemy => enemy.artId)), variants);
  const assigned = scene.S.enemies.map(enemy => enemy.artId);
  scene.S.enemies[0].alive = false;
  scene.S.enemies[1].x += 200;
  scene.S.enemies[1].hp = 1;
  scene.draw();
  assert.deepEqual(scene.S.enemies.map(enemy => enemy.artId), assigned);
  const rendered = scene.calls.filter(call => variants.has(call.id));
  assert.equal(rendered.length, 11);
  for (const enemy of scene.S.enemies.filter(enemy => enemy.alive)) {
    const call = rendered.find(call => call.x === enemy.x);
    assert.equal(call.id, enemy.artId);
    assert.equal(call.y + call.scale * 20, enemy.lane === 1 ? 550 : 575);
  }
  assert.ok(scene.calls.some(call => call.id === 'dutch'));
});

test('native left-facing and seated poses keep direction and foot contact, including a missing-asset fallback', () => {
  const scene = actorHarness(); scene.spawn(); scene.draw();
  const cap = scene.calls.find(call => call.id === 'guerrilla-machine-gunner');
  const seated = scene.calls.find(call => call.id === 'guerrilla-olive-beret');
  const standing = scene.calls.find(call => call.id === 'guerrilla-straw-hat');
  assert.equal(cap.facing, 1, 'The left-facing native cap pose needs no flip to look toward the player at the left.');
  assert.ok(seated.scale < standing.scale, 'A crouched adult must not stretch to standing height.');
  const fallback = actorHarness('H05', ['guerrilla-machine-gunner', 'guerrilla-olive-beret']);
  fallback.spawn(); fallback.draw();
  for (const enemy of fallback.S.enemies.filter(enemy => ['guerrilla-machine-gunner', 'guerrilla-olive-beret'].includes(enemy.artId))) {
    const call = fallback.calls.find(call => call.x === enemy.x);
    assert.equal(call.id, 'guerrilla-rifle');
    assert.equal(call.facing, -1, 'The fallback native pose faces right, so it must flip toward the player.');
    assert.equal(call.y + call.scale * 20, enemy.lane === 1 ? 550 : 575);
  }
});

test('the Predator camp observers have distinct art while remaining noncombatant witnesses', () => {
  const scene = actorHarness('P02');
  const observers = clone(scene.ch.observers);
  scene.spawn(); scene.draw();
  const guards = scene.calls.filter(call => variants.has(call.id)||call.id==='guerrilla-bearded-leader');
  assert.equal(guards.length, 2);
  assert.equal(new Set(guards.map(call => call.id)).size, 2);
  assert.equal(scene.S.enemies.length, 0);
  assert.deepEqual(scene.ch.observers, observers);
  assert.equal(guards.filter(call=>call.id==='guerrilla-bearded-leader').length,1,'The distinct leader is not repeated as a generic rifleman.');
  scene.S.stepIndex=1;scene.calls.length=0;scene.draw();
  assert.ok(!scene.calls.some(call=>variants.has(call.id)||call.id==='guerrilla-bearded-leader'),'Camp guards leave the aftermath view.');
});

function effectHarness({chapterId = 'H05', mode = 'play'} = {}) {
  const calls = [], procedural = [], ch = {id: chapterId};
  const S = {campaignId: 'human', mode, x: 500, facing: 1, kills: 0, bossHits: 0,
    effects: [], demo: true, camera: 0, companionPhase: 0};
  const context = {Art, S, chapter: () => ch, loc: () => ({width: 3500}),
    progress: {totalPlaySeconds: 0, trophies: []}, TROPHY_TARGETS: new Set(),
    charById: () => null, showToast() {}, saveProgress() {}, updateHud() {},
    updateCinematic: () => false, isHelicopterScene: () => false,
    Film: {advanceVultureFlight: value => value},
    toastTimer: 0, worldX: x => x - S.camera,
    ctx: {save() {}, restore() {}, beginPath() {}, arc: (...args) => procedural.push(args), fill() {}},
    sprite(id, x, y, height, options) { calls.push({id, x, y, height, options, alpha: context.ctx.globalAlpha}); return true; },
  };
  runInNewContext(between('function damageActor(', 'function update(dt)')
    + between('function update(dt)', 'function updateEnemies(')
    + between('function drawEffects()', 'function drawThermalOverlay(')
    + '\nglobalThis.damage=damageActor;globalThis.tick=update;globalThis.draw=drawEffects;', context);
  return {...context, calls, procedural};
}

test('one actual grenade death emits one intact airborne pose at the killed guard, without changing damage', () => {
  const scene = effectHarness();
  const target = {id: 'g1', kind: 'guerrilla', x: 760, lane: 1, hp: 2, alive: true};
  scene.damage(target, 2, 'grenade');
  assert.equal(target.hp, 0); assert.equal(target.alive, false); assert.equal(scene.S.kills, 1);
  const flight = scene.S.effects.filter(effect => effect.type === 'guerrillaAirborne');
  assert.equal(flight.length, 1);
  assert.equal(flight[0].x, target.x); assert.equal(flight[0].y, 550);
  assert.equal(flight[0].t, flight[0].duration);
  assert.ok(scene.S.effects.some(effect => effect.type === 'hit'), 'The original combat impact remains.');
});

test('ordinary deaths, nonfatal hits, other chapters, already dead actors and pause emit no airborne body', () => {
  for (const options of [
    {kind: 'bullet'}, {kind: 'melee'}, {amount: 1}, {chapterId: 'H08'},
    {mode: 'pause'}, {alive: false},
  ]) {
    const scene = effectHarness(options);
    const target = {id: 'g1', kind: 'guerrilla', x: 760, lane: 0, hp: 2, alive: options.alive ?? true};
    scene.damage(target, options.amount ?? 2, options.kind ?? 'grenade');
    assert.ok(!scene.S.effects.some(effect => effect.type === 'guerrillaAirborne'), JSON.stringify(options));
  }
});

test('the fixed airborne pose follows the existing effect clock, freezes in pause and expires after resuming', () => {
  const scene = effectHarness();
  scene.damage({id: 'g1', kind: 'guerrilla', x: 760, lane: 0, hp: 2, alive: true}, 2, 'grenade');
  scene.draw();
  const first = clone(scene.calls.find(call => call.id === 'guerrilla-airborne'));
  const effects = clone(scene.S.effects);
  scene.S.mode = 'pause'; scene.tick(.5);
  assert.deepEqual(clone(scene.S.effects), effects);
  scene.calls.length = 0; scene.draw();
  assert.deepEqual(clone(scene.calls.find(call => call.id === 'guerrilla-airborne')), first);
  scene.S.mode = 'play'; scene.tick(.4);
  scene.calls.length = 0; scene.draw();
  const moving = scene.calls.find(call => call.id === 'guerrilla-airborne');
  assert.ok(moving.x > first.x && moving.y < first.y);
  assert.equal(moving.height, first.height);
  assert.equal(moving.options.layer, 'combat-effect');
  assert.ok(!('sequence' in moving.options) && !('frameIndex' in moving.options), 'Translation of one native pose is not an invented animation sheet.');
  scene.tick(.8);
  scene.calls.length = 0; scene.draw();
  assert.ok(!scene.calls.some(call => call.id === 'guerrilla-airborne'));
  assert.ok(!scene.S.effects.some(effect => effect.type === 'guerrillaAirborne'));
});
