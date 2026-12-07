import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';
import * as Film from '../src/film-completion.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const between = (from, to) => engine.slice(engine.indexOf(from), engine.indexOf(to, engine.indexOf(from)));
const clone = value => JSON.parse(JSON.stringify(value));
const sequence = {
  id: 'dutch-combat-walk', asset: 'walk-sheet', baseAsset: 'dutch-combat', motion: 'walk',
  stridePixels: 160, referenceHeight: 350,
  frames: Array.from({length: 4}, (_, i) => ({rect: {x: i * 200, y: 0, width: 200, height: 400}, anchor: {x: 100, y: 380}})),
};
const entry = {asset: {}, image: {naturalWidth: 800, naturalHeight: 400}};
const bank = {get: id => id === 'walk-sheet' ? entry : null};

test('measured native frames advance by actual travel and wrap without manufacturing images', () => {
  const manifest = {sequences: [sequence]};
  const at = distance => Art.selectMotionFrame(manifest, bank, 'dutch-combat', {moving: true, distance});
  assert.deepEqual([0, 39.9, 40, 80, 120, 160, 200].map(value => at(value).frameIndex), [0, 0, 1, 2, 3, 0, 1]);
  assert.equal(at(40).rect, sequence.frames[1].rect);
  assert.equal(at(80).anchor, sequence.frames[2].anchor);
  assert.equal(at(80).referenceHeight, 350);
  assert.equal(Art.selectMotionFrame(manifest, bank, 'dutch-combat', {moving: false, distance: 80}), null);
});

test('missing sheets, malformed cells and mismatched costumes never replace a working still', () => {
  const manifest = {sequences: [sequence]};
  assert.equal(Art.selectMotionFrame(manifest, bank, 'dutch-mud', {moving: true}), null);
  assert.equal(Art.selectMotionFrame(manifest, {get: () => null}, 'dutch-combat', {moving: true}), null);
  for (const mutate of [
    item => {item.frames[3].rect.x = 780;},
    item => {item.frames[3].anchor.y = 900;},
    item => {item.referenceHeight = 0;},
    item => {item.stridePixels = NaN;},
    item => {item.frames.length = 1;},
    item => {item.enabled = false;},
  ]) {
    const bad = clone(sequence); mutate(bad);
    assert.equal(Art.selectMotionFrame({sequences: [bad]}, bank, 'dutch-combat', {moving: true}), null);
  }
});

test('a water pose rests afloat only in its declared river segment', () => {
  const swim = {...sequence, id: 'swim', baseAsset: 'dutch-river', motion: 'swim',
    chapterIds: ['H13'], stepIndices: [0], poseAtRest: true, idleFrame: 1};
  const pick = options => Art.selectMotionFrame({sequences: [swim]}, bank, 'dutch-river',
    {motion: 'swim', chapterId: 'H13', stepIndex: 0, ...options});
  assert.equal(pick({moving: false}).frameIndex, 1);
  assert.equal(pick({moving: true, distance: 120}).frameIndex, 3);
  assert.equal(pick({moving: true, stepIndex: 1}), null);
  assert.equal(pick({moving: true, chapterId: 'P10'}), null);
  assert.equal(pick({moving: true, motion: 'walk'}), null);
});

test('native cell drawing keeps a fixed contact point and scale in either facing direction', () => {
  const calls = [], drawnSprites = [];
  const context = {Art, SPRITES: bank, drawnSprites, drawnAssets: new Set(), canvas: {width: 1280, height: 720},
    ctx: {globalAlpha: 1, save() {}, restore() {}, translate: (...args) => calls.push(['translate', ...args]),
      scale: (...args) => calls.push(['scale', ...args]), drawImage: (...args) => calls.push(['image', ...args])},
  };
  runInNewContext(between('function sprite(', 'function drawSceneBackdrop(') + '\nglobalThis.draw=sprite;', context);
  for (const flip of [false, true]) {
    calls.length = 0;
    context.draw('walk-sheet', 640, 575, 140, {sourceRect: sequence.frames[2].rect,
      anchor: sequence.frames[2].anchor, referenceHeight: 350, sequence: sequence.id, frameIndex: 2, flip});
    assert.deepEqual(calls[0], ['translate', 640, 575]);
    const args = calls.find(call => call[0] === 'image');
    assert.deepEqual(args.slice(2), [400, 0, 200, 400, -40, -152, 80, 160]);
    assert.equal(calls.some(call => call[0] === 'scale'), flip);
    assert.equal(drawnSprites.at(-1).frameIndex, 2);
    assert.deepEqual(clone(drawnSprites.at(-1).sourceRect), sequence.frames[2].rect);
  }
});

function motionScenario({chapterId = 'H02', mode = 'play', x = 200, cinematic = false, captured = false, cabin = false} = {}) {
  const S = {mode, x, lane: 0, facing: 1, stepIndex: 0, stepElapsed: 0, demo: false, netCaptured: captured,
    campaignId: 'human', effects: [], camera: 0, energy: 100, cloak: false, damageCooldown: 0,
    huntPressure: 0, companionPhase: 0, motionDistance: 0, moving: false};
  const keys = new Set();
  const context = {S, Film, keys, toastTimer: 0, progress: {totalPlaySeconds: 0},
    chapter: () => ({id: chapterId, allowCanopy: true, allowDepth: true}), loc: () => ({width: 1000}),
    updateCinematic: () => cinematic, isHelicopterScene: () => cabin, updateNetCapture: () => false,
    SPRITES: {get: () => null}, advanceStep() {}, updateHud() {}, updateEnemies() {}, showToast() {},
  };
  runInNewContext(between('function update(dt)', 'function updateEnemies(') + '\nglobalThis.tick=update;', context);
  return {...context, tick: context.tick};
}

test('the real movement loop advances gait by displacement and stops at bounds, release and opposing keys', () => {
  const scene = motionScenario();
  scene.keys.add('KeyD'); scene.tick(.1);
  assert.equal(scene.S.x, 227); assert.equal(scene.S.motionDistance, 27); assert.equal(scene.S.moving, true);
  scene.keys.add('KeyQ'); scene.tick(.1);
  assert.equal(scene.S.x, 227); assert.equal(scene.S.motionDistance, 27); assert.equal(scene.S.moving, false);
  scene.keys.clear(); scene.tick(.1);
  assert.equal(scene.S.motionDistance, 27); assert.equal(scene.S.moving, false);
  scene.S.x = 920; scene.keys.add('KeyD'); scene.tick(.1);
  assert.equal(scene.S.x, 920); assert.equal(scene.S.motionDistance, 27); assert.equal(scene.S.moving, false);
  scene.keys.clear(); scene.keys.add('KeyQ'); scene.tick(.1);
  assert.equal(scene.S.x, 893); assert.equal(scene.S.motionDistance, 54); assert.equal(scene.S.facing, -1);
});

test('cinematics, menus, cabins and captured actors do not accumulate locomotion', () => {
  for (const options of [{cinematic: true}, {mode: 'menu'}, {cabin: true}, {captured: true}]) {
    const scene = motionScenario(options); scene.S.motionDistance = 40; scene.S.moving = true;
    scene.keys.add('KeyD'); scene.tick(.1);
    assert.equal(scene.S.motionDistance, 40); assert.equal(scene.S.moving, false);
  }
  const river = motionScenario({chapterId: 'H13'});
  river.keys.add('ArrowUp'); river.keys.add('KeyD'); river.tick(.1);
  assert.equal(river.S.lane, 0, 'Swimming remains on the water plane.');
  assert.equal(river.S.motionDistance, 27);
});

test('the insertion montage uses every seated identity in grounded small groups after boarding', () => {
  const expected = [['hawkins', 'dutch'], ['billy'], ['mac', 'blain'], ['dillon', 'poncho']];
  const seen = new Set();
  for (let i = 0; i < 4; i++) {
    const plan = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 2, stepElapsed: i * 1.5 + 1.7});
    assert.equal(plan.insertionShot, i);
    const seated = plan.props.filter(prop => prop.asset.endsWith('-insertion-seated'));
    assert.deepEqual(seated.map(prop => prop.asset), expected[i].map(id => id + '-insertion-seated'));
    for (const person of seated) {seen.add(person.asset); assert.equal(person.attachment.asset, 'helicopter-insertion-background'); assert.equal(person.attachment.background, true);}
    assert.ok(plan.props.every(prop => prop.screenSpace && prop.depth === 'cabin'));
  }
  assert.equal(seen.size, 7);
  assert.equal(Art.insertionCabinShot(-1).index, 0);
  assert.equal(Art.insertionCabinShot(100).index, 3);
  for (const stepIndex of [0, 1]) {
    assert.ok(!Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex}).props.some(prop => prop.asset.endsWith('-insertion-seated')));
  }
});

function carriedScenario({campaign = 'human', chapterId = 'H12', stepIndex = 0, loaded = true, alive = true, facing = 1, missing = []} = {}) {
  const calls = [], assets = {
    'poncho-carried-trio': {asset: {bounds: {x: 102, y: 10, width: 1145, height: 1100}}, image: {naturalWidth: 1412, naturalHeight: 1114}},
    'dutch-supporting-poncho-duo': {asset: {bounds: {x: 100, y: 13, width: 982, height: 1294}}, image: {naturalWidth: 1199, naturalHeight: 1312}},
  };
  const target = {id: 'poncho', x: 900, lane: 0, alive};
  const S = {campaignId: campaign, stepIndex, x: 500, lane: 0, facing, enemies: [],
    targets: campaign === 'predator' ? [target] : [], review: false, moving: true, motionDistance: 60};
  const context = {S, Art, SPRITES: {get: id => loaded && !missing.includes(id) ? assets[id] || null : null},
    chapter: () => ({id: chapterId, companions: ['poncho', 'anna'],
      observers: campaign === 'predator' ? [{id: 'dutch', x: 1490}, {id: 'anna', x: 1660}] : []}),
    worldX: x => x - 150, isHelicopterScene: () => false,
    actorProjection: (x, lane, scale) => ({x: x - 150, y: 555, feet: 575, scale}),
    drawHuman: (x, y, scale, color, id) => calls.push({id, x}),
    drawPredator: x => calls.push({id: 'jungle-hunter', x}),
    sprite: (id, x, y, height, options) => calls.push({id, x, y, height, options}),
  };
  runInNewContext(between('function carriedGroupPlacement()', 'function drawHuman(') + '\nglobalThis.draw=drawActors;globalThis.group=carriedGroupPlacement;', context);
  return {...context, calls, target};
}

test('the early retreat uses the linked trio only while Dutch, Poncho and Anna are together', () => {
  for (const facing of [-1, 1]) {
    const scene = carriedScenario({chapterId: 'H10', facing}), plan = scene.group();
    assert.equal(plan.positions.dutch, scene.S.x);
    assert.equal(plan.asset, 'poncho-carried-trio');
    scene.draw();
    assert.deepEqual(scene.calls.map(call => call.id), ['poncho-carried-trio']);
    assert.equal(scene.S.x, 500);
    assert.equal(scene.calls[0].options.flip, facing < 0);
  }
  const missing = carriedScenario({chapterId: 'H10', loaded: false}); missing.draw();
  assert.ok(missing.calls.some(call => call.id === 'dutch') && missing.calls.some(call => call.id === 'poncho'));
});

test('after the early retreat Dutch supports Poncho alone and Anna remains ahead in both directions', () => {
  for (const [chapterId, stepIndex] of [['H11', 0], ['H11', 1], ['H11', 2], ['H12', 0], ['H12', 1]]) {
    for (const facing of [-1, 1]) {
      const scene = carriedScenario({chapterId, stepIndex, facing}), plan = scene.group();
      assert.equal(plan.positions.dutch, scene.S.x);
      assert.equal(plan.asset, 'dutch-supporting-poncho-duo');
      assert.deepEqual(clone(plan.participants), ['dutch', 'poncho']);
      scene.draw();
      assert.equal(scene.calls.filter(call => call.id === 'dutch-supporting-poncho-duo').length, 1);
      assert.ok(!scene.calls.some(call => ['dutch', 'poncho', 'poncho-carried-trio'].includes(call.id)));
      assert.equal(scene.calls.find(call => call.id === 'anna').x, scene.S.x + 170 * facing - 150);
    }
  }
  const missing = carriedScenario({missing: ['dutch-supporting-poncho-duo']}); missing.draw();
  assert.ok(missing.calls.some(call => call.id === 'dutch') && missing.calls.some(call => call.id === 'poncho'));
  assert.ok(!missing.calls.some(call => call.id === 'poncho-carried-trio'), 'The earlier trio cannot substitute for the late two-person support.');
  const after = carriedScenario({stepIndex: 2}); after.draw();
  assert.ok(!after.calls.some(call => ['poncho-carried-trio', 'dutch-supporting-poncho-duo', 'poncho'].includes(call.id)));
  assert.equal(after.calls.find(call => call.id === 'anna').x, after.S.x + 170 - 150);
});

test('the carried Poncho aligns to his actual target while Anna keeps her independent observer position', () => {
  const scene = carriedScenario({campaign: 'predator', chapterId: 'P09'}), before = scene.group();
  assert.equal(before.positions.poncho, scene.target.x);
  scene.draw();
  assert.deepEqual(scene.calls.map(call => call.id).sort(), ['anna', 'dutch-supporting-poncho-duo', 'jungle-hunter']);
  assert.equal(scene.calls.find(call => call.id === 'anna').x, 1660 - 150);
  assert.deepEqual(scene.target, {id: 'poncho', x: 900, lane: 0, alive: true});
  scene.calls.length = 0; scene.target.alive = false; scene.S.stepIndex = 1; scene.draw();
  assert.ok(!scene.calls.some(call => ['poncho-carried-trio', 'dutch-supporting-poncho-duo'].includes(call.id)));
  assert.ok(Math.abs(scene.calls.find(call => call.id === 'dutch').x - (before.positions.dutch - 150)) < 1e-8);
  assert.equal(scene.calls.find(call => call.id === 'anna').x, 1660 - 150);
});

test('fall and treatment inserts select their dedicated states without ground actors or kit scattering', () => {
  const fall0 = Art.sceneArtPlan({}, {}, {cinematic: 'waterfall-descent', cinematicElapsed: 0});
  const fall3 = Art.sceneArtPlan({}, {}, {cinematic: 'waterfall-descent', cinematicElapsed: 3});
  assert.equal(fall0.background, 'waterfall-background');
  assert.deepEqual(fall0.props.map(prop => prop.asset), ['dutch-waterfall-fall']);
  assert.ok(fall3.props[0].y > fall0.props[0].y);
  for (const [elapsed, id] of [[0, 'hunter-healing-prep'], [1.5, 'hunter-healing-apply'], [3, 'hunter-healing-apply']]) {
    const plan = Art.sceneArtPlan({}, {}, {cinematic: 'hunter-treatment', cinematicElapsed: elapsed});
    assert.deepEqual(plan.props.map(prop => prop.asset), [id]);
    assert.equal(plan.props[0].screenSpace, true);
  }
});
