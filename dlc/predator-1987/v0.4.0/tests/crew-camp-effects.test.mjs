import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const between = (from, to) => engine.slice(engine.indexOf(from), engine.indexOf(to, engine.indexOf(from)));
const clone = value => JSON.parse(JSON.stringify(value));

test('the last insertion shot uses only the available cropped door portrait and preserves a complete cabin fallback', () => {
  const plan = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 2, stepElapsed: 7.8});
  assert.equal(plan.insertionView, 'door-portrait');
  assert.equal(plan.background, 'insertion-door-background');
  assert.deepEqual(plan.props.map(prop => prop.asset), ['huey-bell212', 'insertion-door-gunner']);
  assert.equal(plan.props[0].flip, true, 'The outside aircraft points right as in the door reference.');
  assert.ok(plan.props[0].clipToBackground.length > 3);
  for (const missing of ['insertion-door-background', 'insertion-door-gunner']) {
    const fallback = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'},
      {stepIndex: 2, stepElapsed: 7.8, hasAsset: id => id !== missing});
    assert.equal(fallback.insertionView, 'cabin');
    assert.equal(fallback.insertionShot, 3);
    assert.deepEqual(fallback.props.map(prop => prop.asset), ['dillon-insertion-seated', 'poncho-insertion-seated']);
  }
});

function hunterHarness({chapterId = 'P10', stepIndex = 2, missing = []} = {}) {
  const native = JSON.parse(readFileSync(new URL('../art-source/jungle-hunter.json', import.meta.url), 'utf8'));
  const entry = {asset: {bounds: native.displayBounds || native.bounds}, image: {naturalWidth: native.width, naturalHeight: native.height}};
  const calls = [];
  const context = {Art, S: {stepIndex, stepElapsed: 2}, chapter: () => ({id: chapterId}),
    SPRITES: {get: id => missing.includes(id) ? null : entry},
    sprite(id, x, y, height, options) {
      if (missing.includes(id)) return false;
      calls.push({id, x, y, height, options}); return true;
    },
  };
  runInNewContext(between('function drawCharacterSprite(', '\nconst canvas=') + '\nglobalThis.draw=drawCharacterSprite;', context);
  return {...context, calls, entry};
}

test('the wet cloak fault follows the existing Hunter in both directions and never creates another body', () => {
  const scene = hunterHarness(), byFacing = [];
  for (const flip of [false, true]) {
    scene.calls.length = 0;
    assert.equal(scene.draw('jungle-hunter', 500, 555, 1, {flip}), true);
    assert.equal(scene.calls.filter(call => call.id === 'jungle-hunter').length, 1);
    const patches = scene.calls.filter(call => call.id === 'cloak-malfunction-arcs');
    assert.equal(patches.length, 3);
    assert.ok(patches.every(call => call.height <= 32 && call.options.alpha < .8));
    assert.ok(patches.every(call => call.y > 400 && call.y < 500), 'All small arcs stay on the upper body, above the feet.');
    byFacing.push(clone(patches));
  }
  byFacing[0].forEach((patch, index) => {
    assert.ok(Math.abs(patch.x + byFacing[1][index].x - 1000) < 1e-8);
    assert.equal(patch.y, byFacing[1][index].y);
  });
  for (const options of [{chapterId: 'H13'}, {stepIndex: 1}, {stepIndex: 3}, {missing: ['jungle-hunter']}]) {
    const other = hunterHarness(options);
    other.draw('jungle-hunter', 500, 555, 1);
    assert.ok(!other.calls.some(call => call.id === 'cloak-malfunction-arcs'));
  }
  const missingEffect = hunterHarness({missing: ['cloak-malfunction-arcs']});
  assert.equal(missingEffect.draw('jungle-hunter', 500, 555, 1), true);
  assert.deepEqual(missingEffect.calls.map(call => call.id), ['jungle-hunter']);
});

function combatEffectHarness(chapterId, effects, missing = []) {
  const calls = [], procedural = [];
  const context = {S: {effects}, chapter: () => ({id: chapterId}), worldX: x => x - 100,
    ctx: {save() {}, restore() {}, beginPath() {}, arc: (...args) => procedural.push(args), fill() {}},
    sprite(id, x, y, height, options) {
      if (missing.includes(id)) return false;
      calls.push({id, x, y, height, options}); return true;
    },
  };
  runInNewContext(between('function drawEffects()', 'function drawThermalOverlay(') + '\nglobalThis.draw=drawEffects;', context);
  return {...context, calls, procedural};
}

test('night impact art requires a real combat event, follows its position and preserves the procedural fallback', () => {
  const quiet = combatEffectHarness('H15', []); quiet.draw();
  assert.equal(quiet.calls.length, 0);
  const blast = combatEffectHarness('H15', [{x: 900, type: 'blast', t: .3}]); blast.draw();
  assert.deepEqual(blast.calls.map(call => call.id), ['night-impact-fire', 'impact-sparks']);
  assert.ok(blast.calls.every(call => call.x === 800));
  assert.equal(blast.calls[0].y, 575, 'The flames meet the playable ground.');
  assert.equal(blast.procedural.length, 0);
  const hit = combatEffectHarness('P12', [{x: 1700, y: 475, type: 'plasmaHit', t: .25}]); hit.draw();
  assert.deepEqual(hit.calls.map(call => call.id), ['impact-sparks']);
  assert.equal(hit.calls[0].x, 1600);
  const day = combatEffectHarness('H08', [{x: 900, type: 'blast', t: .3}]); day.draw();
  assert.ok(day.calls.some(call=>call.id==='barrage-smoke-puff'));
  assert.equal(day.procedural.length,0,'Native compact particles now serve ordinary impacts as well.');
  for (const [chapterId, missing] of [['H08', ['night-impact-fire', 'impact-sparks', 'barrage-smoke-puff']], ['H15', ['night-impact-fire', 'impact-sparks']]]) {
    const fallback = combatEffectHarness(chapterId, [{x: 900, type: 'blast', t: .3}], missing); fallback.draw();
    assert.equal(fallback.calls.length, 0);
    assert.equal(fallback.procedural.length, 1);
  }
});

test('the canonical P12 plasma reply emits its hit without killing Dutch or bypassing the later weapon removal', () => {
  const target = {id: 'dutch', x: 1750, lane: 0, hp: 99, alive: true};
  const S = {campaignId: 'predator', stepIndex: 1, x: 1200, facing: 1, energy: 100, targetsHit: [], effects: []};
  const context = {S, chapter: () => ({id: 'P12'}), currentStep: () => ({type: 'plasmaTarget', target: 'dutch'}),
    nearestTarget: () => target, faceTarget() {}, showToast() {}, updateHud() {}, advanceStep() {},
  };
  runInNewContext(between('function secondaryAttack()', 'function update(dt)') + '\nglobalThis.attack=secondaryAttack;', context);
  context.attack();
  assert.equal(S.energy, 82);
  assert.equal(target.hp, 99); assert.equal(target.alive, true);
  assert.deepEqual(S.targetsHit, ['dutch']);
  assert.deepEqual(S.effects.map(effect => effect.type), ['plasma', 'plasmaHit']);
  assert.equal(S.effects[1].x, target.x);
  S.stepIndex = 3; S.effects.length = 0;
  context.attack();
  assert.equal(S.energy, 82);
  assert.equal(S.effects.length, 0);
});

test('the landing spray starts at water contact and the final blast frame has no invented shockwave ring', () => {
  const early = Art.sceneArtPlan({}, {}, {cinematic: 'waterfall-descent', cinematicElapsed: 2.5});
  assert.ok(!early.props.some(prop => prop.asset === 'waterfall-spray'));
  const impact = Art.sceneArtPlan({}, {}, {cinematic: 'waterfall-descent', cinematicElapsed: 2.9});
  const dutch = impact.props.find(prop => prop.asset === 'dutch-waterfall-fall');
  const spray = impact.props.find(prop => prop.asset === 'waterfall-spray');
  assert.ok(dutch.waterline < 1 && dutch.waterline > .7);
  assert.ok(Math.abs(dutch.y - dutch.height * (1 - dutch.waterline) - 548) < 1e-8);
  assert.equal(spray.depth, 'foreground');
  assert.equal(spray.x, dutch.x);
  const blast = Art.sceneArtPlan({}, {}, {cinematic: 'blast-panorama'});
  assert.deepEqual(blast.props.map(prop => prop.asset), ['extraction-cockpit-overlay']);
  assert.equal(blast.props[0].depth, 'foreground');
});

test('camp fire and debris only follow the completed assault and never replace the preparation scene', () => {
  for (const chapterId of ['H05', 'P02']) {
    const before = Art.sceneArtPlan({theme: 'camp'}, {id: chapterId}, {stepIndex: 0});
    const after = Art.sceneArtPlan({theme: 'camp'}, {id: chapterId}, {stepIndex: 1});
    for (const asset of ['camp-fire-smoke', 'camp-wood-debris']) {
      assert.ok(!before.props.some(prop => prop.asset === asset));
      assert.ok(after.props.some(prop => prop.asset === asset));
    }
    assert.ok(after.props.some(prop => prop.asset === 'guerrilla-hut-burned'));
  }
  const retreat = Art.sceneArtPlan({theme: 'jungle'}, {id: 'H06'}, {stepIndex: 0});
  assert.ok(retreat.props.some(prop => prop.asset === 'camp-fire-smoke'));
  const later = Art.sceneArtPlan({theme: 'jungle'}, {id: 'H08'}, {stepIndex: 0});
  assert.ok(!later.props.some(prop => prop.asset === 'camp-fire-smoke'));
});

test('reconnaissance shows the same two structures at a smaller rear scale without importing the camp battle props', () => {
  const recon = Art.sceneArtPlan({theme: 'ridge'}, {id: 'H04'}, {stepIndex: 0});
  const camp = Art.sceneArtPlan({theme: 'camp'}, {id: 'H05'}, {stepIndex: 0});
  for (const asset of ['camp-watchpost', 'camp-footbridge']) {
    const far = recon.props.find(prop => prop.asset === asset);
    const near = camp.props.find(prop => prop.asset === asset);
    assert.ok(far.width < near.width && far.y < near.y || asset === 'camp-footbridge' && far.width < near.width);
    assert.equal(far.depth, 'distant');
    assert.ok(Math.abs(far.x - 1600) < 400, 'Both structures can be inspected from the binocular objective.');
  }
  assert.ok(!recon.props.some(prop => ['camp-supply-sacks', 'camp-fire-smoke', 'camp-wood-debris'].includes(prop.asset)));
});

test('coastal ground crew and the palapa group stay in their respective arrival segments', () => {
  const beach = Art.sceneArtPlan({theme: 'beach'}, {id: 'A01'});
  const base = Art.sceneArtPlan({theme: 'base'}, {id: 'A02'});
  assert.ok(beach.props.some(prop => prop.asset === 'military-ground-crew'));
  assert.ok(!base.props.some(prop => prop.asset === 'military-ground-crew'));
  const shelter = base.props.find(prop => prop.asset === 'palapa-command-post');
  for (const asset of ['coastal-firewood', 'coastal-campfire', 'coastal-masonry-blocks', 'civilian-adult', 'civilian-young']) {
    const prop = base.props.find(item => item.asset === asset);
    assert.ok(prop && Math.abs(prop.x - shelter.x) <= 300);
    assert.ok(!beach.props.some(item => item.asset === asset));
  }
  assert.ok(base.props.findIndex(prop => prop.asset === 'coastal-masonry-blocks') < base.props.findIndex(prop => prop.asset === 'civilian-young'));
});
