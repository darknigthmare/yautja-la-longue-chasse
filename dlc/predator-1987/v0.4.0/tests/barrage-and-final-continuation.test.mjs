import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';
import * as Film from '../src/film-completion.mjs';
import {GAME_DATA} from '../src/game-data.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../src/art-manifest.json', import.meta.url), 'utf8'));
const between = (from, to) => engine.slice(engine.indexOf(from), engine.indexOf(to, engine.indexOf(from)));
const clone = value => JSON.parse(JSON.stringify(value));
function nativeEntry(id) {
  const asset = manifest.assets.find(asset => asset.id === id);
  assert.ok(asset, `Missing test asset ${id}`);
  return {asset, image: {naturalWidth: asset.width, naturalHeight: asset.height}};
}

test('briefing evidence stays on its support and its readable detail requires the orders location', () => {
  const plan = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex: 0});
  const photos = plan.props.find(prop => prop.asset === 'recon-photographs' && prop.depth !== 'detail');
  const detail = plan.props.find(prop => prop.asset === 'recon-photographs' && prop.depth === 'detail');
  const cable = plan.props.find(prop => prop.asset === 'briefing-hanging-cable');
  const bank = new Map(['command-desk', 'recon-photographs', 'briefing-hanging-cable', 'briefing-interior-background'].map(id => [id, nativeEntry(id)]));
  const context = {Art, SPRITES: {get: id => bank.get(id)}, canvas: {width: 1280, height: 720}, worldX: x => x - 700};
  runInNewContext(between('function sceneBackdropGeometry(', 'function sceneLinkPoint(')
    + '\nglobalThis.geometry=scenePropGeometry;globalThis.background=sceneBackdropGeometry;', context);
  const photoPose = context.geometry(photos, bank.get(photos.asset), plan);
  const desk = plan.props.find(prop => prop.asset === 'command-desk');
  const deskPose = context.geometry(desk, bank.get(desk.asset), plan);
  assert.ok(photoPose.width < 25 && photoPose.height < 25, 'The small papers fit the shallow desktop, not a standing floor panel.');
  assert.ok(photoPose.x > deskPose.x - deskPose.width / 2 && photoPose.x < deskPose.x);
  assert.ok(photoPose.y - photoPose.height / 2 > deskPose.y - deskPose.height * .65);
  assert.ok(photoPose.y - photoPose.height / 2 < deskPose.y - deskPose.height * .55);
  assert.equal(detail.x, 1180); assert.ok(detail.proximity <= 190);
  const cablePose = context.geometry(cable, bank.get(cable.asset), plan);
  const background = context.background(plan.background);
  assert.ok(Math.abs(cablePose.y - cablePose.height - (background.y + (cable.attachment.v - 1) * background.height)) < 1e-8);
  assert.equal(cable.attachment.selfV, 0, 'The top end meets the ceiling beam.');
  for (const stepIndex of [1, 2]) {
    const outside = Art.sceneArtPlan({theme: 'briefing'}, {id: 'H01'}, {stepIndex});
    assert.ok(!outside.props.some(prop => ['recon-photographs', 'briefing-hanging-cable'].includes(prop.asset)));
  }
});

test('storage crates keep their floor contact at the camp before and after the assault', () => {
  for (const chapterId of ['H05', 'P02']) for (const stepIndex of [0, 1]) {
    const plan = Art.sceneArtPlan({theme: 'camp'}, {id: chapterId}, {stepIndex});
    const stack = plan.props.find(prop => prop.asset === 'camp-storage-crates-stack');
    assert.ok(stack && stack.groundContact.v > .99);
    assert.equal(stack.y, 570);
    assert.ok(stack.x > 2600 && stack.x < 2900);
  }
  assert.ok(!Art.sceneArtPlan({theme: 'trophy'}, {id: 'H03'}, {stepIndex: 1}).props.some(prop => prop.asset === 'camp-storage-crates-stack'));
});

test('barrage damage persists after its own scene beat without entering the intact jungle or unrelated chapters', () => {
  for (const [chapterId, before, after] of [['H08', 1, 2], ['P05', 0, 1]]) {
    const scene = state => Art.sceneArtPlan({id: 'L16', theme: 'jungle'}, {id: chapterId}, state);
    const intact = scene({stepIndex: before});
    assert.equal(intact.background, 'jungle-background');
    assert.ok(!intact.props.some(prop => prop.asset.startsWith('barrage-')));
    for (const stepElapsed of [0, 1, 30]) {
      const damaged = scene({stepIndex: after, stepElapsed});
      assert.equal(damaged.background, 'barrage-aftermath-background');
      assert.ok(damaged.props.some(prop => prop.asset === 'barrage-cut-palm'));
      const haze = damaged.props.find(prop => prop.asset === 'barrage-smoke-haze');
      assert.ok(haze.alpha > 0 && haze.alpha < .3);
      assert.ok(!damaged.props.some(prop => ['fern-cluster', 'hanging-vines'].includes(prop.asset)));
    }
    assert.equal(scene({stepIndex: after, hasAsset: id => id !== 'barrage-aftermath-background'}).background, 'jungle-background');
  }
  const unrelated = Art.sceneArtPlan({id: 'L15', theme: 'jungle'}, {id: 'P04'}, {stepIndex: 2});
  assert.equal(unrelated.background, 'jungle-background');
  assert.ok(!unrelated.props.some(prop => prop.asset.startsWith('barrage-')));
});

function barrageScenario({chapterId = 'P05', stepIndex = 0, ammo = 0, missing = [], art = Art, film = Film} = {}) {
  const ch = GAME_DATA.campaigns.flatMap(campaign => campaign.chapters).find(chapter => chapter.id === chapterId);
  const S = {mode: 'play', campaignId: chapterId.startsWith('H') ? 'human' : 'predator',
    x: 1500, lane: 0, facing: 1, stepIndex, stepElapsed: 0, demo: false, netCaptured: false,
    hp: 100, ammo, effects: [], camera: 1000, energy: 100, cloak: false, damageCooldown: 0,
    huntPressure: 0, companionPhase: 0, motionDistance: 0, moving: false};
  const entries = new Map(['dutch-hunt', 'mac-minigun'].map(id => [id, nativeEntry(id)]));
  const calls = [], procedural = [], events = [];
  const context = {Art: art, Film: film, S, keys: new Set(), toastTimer: 0, progress: {totalPlaySeconds: 0}, canvas: {width: 1280, height: 720},
    chapter: () => ch, loc: () => ({width: 3200}), currentStep: () => ch.steps[S.stepIndex],
    updateCinematic: () => false, isHelicopterScene: () => false, updateNetCapture: () => false,
    SPRITES: {get: id => missing.includes(id) ? null : entries.get(id)},
    nearestTarget: () => null, faceTarget() {}, damageActor() {},
    advanceStep() {}, updateHud() {}, updateEnemies() {}, showToast() {}, worldX: x => x - S.camera,
    ctx: {save() {}, restore() {}, beginPath() {}, arc: (...args) => procedural.push(args), fill() {}},
    sprite(id, x, y, height, options) {
      if (missing.includes(id)) return false;
      calls.push({id, x, y, height, options}); return true;
    },
  };
  runInNewContext(between('function canopySurfaceY(', 'function drawCanopySupport(')
    + between('function actorProjection(', 'function carriedGroupPlacement(')
    + between('function emitBarrageShot(', 'function secondaryAttack(')
    + between('function update(dt)', 'function updateEnemies(')
    + between('function drawEffects()', 'function drawThermalOverlay(')
    + '\nglobalThis.tick=update;globalThis.attack=primaryAttack;globalThis.draw=drawEffects;', context);
  const emit = context.emitBarrageShot;
  context.emitBarrageShot = (...args) => {events.push(args); return emit(...args);};
  return {...context, events, calls, procedural};
}

test('H08 smoke requires an actual funded shot during the barrage and follows the rifle in either facing', () => {
  const scene = barrageScenario({chapterId: 'H08', stepIndex: 1, ammo: 2});
  scene.attack();
  assert.equal(scene.S.ammo, 1);
  assert.deepEqual(scene.S.effects.map(effect => effect.type), ['muzzle', 'barrageSmoke', 'barrageSplinters']);
  const right = clone(scene.S.effects);
  scene.S.effects.length = 0; scene.S.facing = -1; scene.attack();
  const left = scene.S.effects;
  right.forEach((effect, index) => {
    assert.ok(Math.abs(effect.x + left[index].x - scene.S.x * 2) < 1e-8);
    assert.equal(effect.y, left[index].y);
  });
  scene.S.effects.length = 0; scene.attack();
  assert.equal(scene.S.effects.length, 0);
  for (const stepIndex of [0, 2]) {
    const other = barrageScenario({chapterId: 'H08', stepIndex, ammo: 1}); other.attack();
    assert.ok(!other.S.effects.some(effect => effect.type === 'barrageSmoke'));
  }
});

test('barrage muzzle and smoke use the actor projection on the ground, rear plane and canopy', () => {
  const scene = barrageScenario({chapterId: 'H08', stepIndex: 1, ammo: 3});
  const shots = [];
  for (const lane of [0, 1, 2]) {
    scene.S.lane = lane; scene.S.effects.length = 0; scene.attack();
    shots.push(clone(scene.S.effects));
  }
  const [ground, rear, canopy] = shots.map(shot => shot[0]);
  assert.ok(Math.abs((rear.x - scene.S.x) / (ground.x - scene.S.x) - .86) < 1e-8);
  assert.ok(Math.abs((550 - rear.y) / (575 - ground.y) - .86) < 1e-8);
  const canopyFeet = scene.actorProjection(scene.S.x, 2, 1).feet;
  assert.ok(canopyFeet < 420);
  assert.ok(Math.abs((canopy.y - ground.y) - (canopyFeet - 575)) < 1e-8);
  assert.ok(Math.abs((shots[2][1].y - shots[0][1].y) - (canopyFeet - 575)) < 1e-8);
});

test('P05 salves cross the simulation clock once, remain anchored to armed observers and stop in pause', () => {
  const scene = barrageScenario();
  scene.tick(.44); assert.equal(scene.events.length, 0);
  scene.tick(.01); assert.equal(scene.events.length, 1);
  assert.equal(scene.events[0][0], 'mac'); assert.equal(scene.events[0][1], 1480);
  scene.tick(0); assert.equal(scene.events.length, 1);
  const pausedEffects = clone(scene.S.effects), pausedTime = scene.S.stepElapsed;
  scene.S.mode = 'menu'; scene.tick(20);
  assert.deepEqual(clone(scene.S.effects), pausedEffects);
  assert.equal(scene.S.stepElapsed, pausedTime);
  scene.S.mode = 'play'; scene.tick(.1);
  assert.equal(scene.events.length, 1, 'Resuming does not re-emit the previous salve.');
  scene.tick(.36); assert.equal(scene.events.length, 2);
  scene.tick(.45); assert.equal(scene.events.length, 3);
  assert.equal(scene.events[2][0], 'dutch'); assert.equal(scene.events[2][1], 1360);
  assert.ok(scene.events.every(event => event[0] !== 'anna'));
  assert.equal(scene.S.hp, 100); assert.equal(scene.S.ammo, 0); assert.equal(scene.S.stepIndex, 0);
  scene.S.stepIndex = 1; scene.tick(.6);
  assert.equal(scene.events.length, 3, 'Retreat does not continue the barrage.');
});

test('barrage timing is independent of render frequency and does not replay expired events after a long frame', () => {
  const simulate = dt => {
    const scene = barrageScenario();
    for (let elapsed = 0; elapsed < 9.1; elapsed += dt) {scene.tick(dt); scene.draw(); scene.draw();}
    return scene;
  };
  const a = simulate(.05), b = simulate(.2);
  assert.equal(a.events.length, 19); assert.equal(b.events.length, 19);
  assert.deepEqual(a.events.map(event => event.slice(0, 5)), b.events.map(event => event.slice(0, 5)));
  const gap = barrageScenario(); gap.tick(10);
  assert.equal(gap.events.length, 0); assert.equal(gap.S.effects.length, 0);
  assert.equal(gap.S.hp, 100);
});

test('smoke drawing uses only existing events, fades without mutating them and has a quiet missing-file fallback', () => {
  const scene = barrageScenario({chapterId: 'H08', stepIndex: 1, ammo: 1});
  scene.draw(); assert.equal(scene.calls.length, 0);
  scene.attack();
  const events = clone(scene.S.effects);
  scene.draw(); scene.draw();
  assert.deepEqual(clone(scene.S.effects), events);
  assert.equal(scene.calls.filter(call => call.id === 'barrage-smoke-puff').length, 2);
  assert.equal(scene.calls.filter(call => call.id === 'forest-hit-splinters').length, 2);
  scene.tick(.81); scene.calls.length = 0; scene.draw();
  assert.equal(scene.S.effects.length, 0); assert.equal(scene.calls.length, 0);
  const missing = barrageScenario({missing: ['barrage-smoke-puff']});
  missing.S.effects = [{x: 1500, y: 500, t: .6, type: 'barrageSmoke'}]; missing.draw();
  assert.equal(missing.calls.length, 0); assert.equal(missing.procedural.length, 0);
});

test('Dutch follows water, mud, washing, duel and movement states without sending the Predator target to the refuge', () => {
  const pick = (chapterId, stepIndex, extra = {}) => Art.characterArtId('dutch', {chapterId, stepIndex, ...extra});
  assert.equal(pick('H13', 0)[0], 'dutch-river');
  assert.equal(pick('H13', 2)[0], 'dutch-mud-vest');
  assert.equal(pick('H14', 3)[0], 'dutch-mud');
  for (const chapterId of ['H15', 'P12']) {
    assert.equal(pick(chapterId, 1)[0], 'dutch-mud');
    assert.equal(pick(chapterId, 2)[0], 'dutch-duel-wet');
  }
  assert.equal(pick('H15', 3, {worldX: 1550})[0], 'dutch-root-crawl');
  assert.equal(pick('H15', 3, {worldX: 1780})[0], 'dutch-duel-wet', 'The solid right roots must not hide a nearly entire crawling body.');
  assert.equal(pick('H15', 3, {worldX: 2050})[0], 'dutch-duel-wet');
  assert.equal(pick('P12', 3, {worldX: 1550})[0], 'dutch-duel-wet');
  assert.equal(pick('P12', 4, {worldX: 900})[0], 'dutch-duel-wet');
  assert.equal(pick('H15', 4, {moving: true})[0], 'dutch-final-run');
  assert.equal(pick('H15', 4, {moving: false})[0], 'dutch-extraction');
  assert.equal(pick('H16', 0, {moving: true})[0], 'dutch-extraction');
  assert.equal(Art.characterArtId('anna', {chapterId: 'H09', stepIndex: 1})[0], 'anna-gathered-vines');
  assert.equal(Art.characterArtId('anna', {chapterId: 'H09', stepIndex: 2})[0], 'anna-gathered-vines');
  assert.equal(Art.characterArtId('anna', {chapterId: 'H09', stepIndex: 0})[0], 'anna');
  assert.equal(Art.characterArtId('anna', {chapterId: 'H09', stepIndex: 3})[0], 'anna');
});

test('the crawl transition brings Dutch to the ground and prevents depth input from lifting him above the refuge', () => {
  const scene = barrageScenario({chapterId: 'H15', stepIndex: 3});
  scene.S.lane = 2; scene.keys.add('KeyZ'); scene.tick(.01);
  assert.equal(scene.S.lane, 0);
  scene.S.x = 2050; scene.tick(.01);
  assert.equal(scene.S.lane, 1, 'The rest of the duel retains its existing depth controls.');
});

test('the actual HTML module export list supports the final crawl simulation', () => {
  const build = readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
  const start = build.indexOf('  function bundle('), end = build.indexOf("  const engine = read('src/browser-engine.js');", start);
  assert.ok(start >= 0 && end > start);
  const packaging = {Script, read: path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')};
  runInNewContext(build.slice(start, end) + '\nglobalThis.output=modules;', packaging);
  const browser = {window: {}}; runInNewContext(packaging.output, browser);
  const bundledFilm = browser.window.__PREDATOR_FILM_COMPLETION_API__;
  assert.equal(typeof bundledFilm?.advanceVultureFlight, 'function');
  assert.equal(typeof bundledFilm.completeFilmArtPlan, 'function');
  const scene = barrageScenario({chapterId: 'H15', stepIndex: 3, art: browser.window.__PREDATOR_ART_API__, film: bundledFilm});
  scene.S.lane = 2; scene.tick(.01);
  assert.equal(scene.S.lane, 0, 'No private helper needs to leak into the browser API.');
});

test('the refuge covers the low crawl only in its actual zone and character rendering preserves costume fallbacks', () => {
  const plan = (playerX, hasAsset) => Art.sceneArtPlan({theme: 'night'}, {id: 'H15'}, {stepIndex: 3, playerX, hasAsset});
  const shelter = state => state.props.find(prop => prop.asset === 'final-rock-shelter');
  assert.equal(shelter(plan(1550)).depth, 'foreground');
  assert.equal(shelter(plan(2050)).depth, 'back');
  assert.equal(shelter(plan(1550, id => id !== 'dutch-root-crawl')).depth, 'back');
  const calls = [], missing = new Set(), S = {stepIndex: 3, camera: 1000};
  const context = {Art, S, chapter: () => ({id: 'H15'}),
    sprite(id, x, y, height) {if (missing.has(id)) return false; calls.push({id, x, y, height}); return true;},
  };
  runInNewContext(between('function drawCharacterSprite(', '\nconst canvas=') + '\nglobalThis.draw=drawCharacterSprite;', context);
  context.draw('dutch', 550, 555, 1);
  assert.equal(calls.at(-1).id, 'dutch-root-crawl'); assert.equal(calls.at(-1).y, 575);
  assert.ok(calls.at(-1).height < 70, 'The horizontal body fits below the roots instead of growing to standing height.');
  missing.add('dutch-root-crawl'); context.draw('dutch', 550, 555, 1);
  assert.equal(calls.at(-1).id, 'dutch-duel-wet');
  missing.add('dutch-duel-wet'); context.draw('dutch', 550, 555, 1);
  assert.equal(calls.at(-1).id, 'dutch-extraction');
});
