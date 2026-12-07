import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Film from '../src/film-completion.mjs';
import * as Art from '../src/art-runtime.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
function between(start, end) {
  const first = engine.indexOf(start), last = engine.indexOf(end, first);
  assert.ok(first >= 0 && last > first);
  return engine.slice(first, last);
}
function plan(chapterId, state = {}) {
  const location = {id: ['H09', 'P06'].includes(chapterId) ? 'L18' : 'L14', theme: ['H09', 'P06'].includes(chapterId) ? 'trap' : 'jungle', width: 3200};
  const chapter = {id: chapterId};
  return Film.completeFilmArtPlan(Art.sceneArtPlan(location, chapter, state), location, chapter, state);
}

test('E: Hawkins plants react only to the actual ambush or completed capture beat', () => {
  for (const [chapterId, stepIndex] of [['H07', 1], ['P03', 3]]) {
    const state = {chapterId, stepIndex, stepElapsed: .7, hawkinsX: 930};
    const before = clone(state), active = Film.sceneMotionState(state);
    assert.equal(active.foliage.id, 'hawkins-foliage');
    assert.equal(active.foliage.x, chapterId === 'H07' ? 1360 : 930);
    assert.deepEqual(Film.sceneMotionState(state), active, 'Repeated frames never consume or restart the event.');
    assert.deepEqual(state, before, 'Presentation cannot change objective, target or time.');
    for (const quiet of [{...state, stepIndex: stepIndex - 1}, {...state, stepIndex: stepIndex + 1}, {...state, stepElapsed: 2.8}])
      assert.equal(Film.sceneMotionState(quiet).foliage, null);
  }
});

test('E: disturbed plants persist and keep fixed root positions before, during and after the reaction', () => {
  const plants = p => p.props.filter(x => x.groundContact && ['fern-cluster', 'hanging-vines'].includes(x.asset));
  const before = plants(plan('H07', {stepIndex: 0, playerX: 150}));
  const active = plants(plan('H07', {stepIndex: 1, stepElapsed: .65, playerX: 1600}));
  const after = plants(plan('H07', {stepIndex: 2, stepElapsed: 0, playerX: 2000}));
  const roots = rows => rows.map(({asset, x, y, height, groundContact}) => ({asset, x, y, height, groundContact}));
  assert.equal(before.length, 3);
  assert.deepEqual(roots(active), roots(before));
  assert.deepEqual(roots(after), roots(before));
  assert.ok(active.some(p => Math.abs(p.rotation) > .001));
  assert.ok([...before, ...after].every(p => p.rotation === 0));
  const absent = plants(plan('H07', {stepIndex: 1, stepElapsed: .65, hasAsset: id => !['fern-cluster', 'hanging-vines'].includes(id)}));
  assert.equal(absent.length, 0, 'No procedural replacement image is invented for unavailable plants.');
});

test('E: leaf dispersal starts after escape, expires once and never appears inside an occupied net', () => {
  for (const [chapterId, released] of [['H09', 4], ['P06', 2]]) {
    const leaves = state => plan(chapterId, state).props.filter(p => p.asset === 'trap-falling-leaf-cluster');
    assert.equal(leaves({stepIndex: released - 1, stepElapsed: .8, netCaptured: true}).length, 0);
    const active = leaves({stepIndex: released, stepElapsed: .8});
    assert.equal(active.length, 3);
    assert.ok(active.every(p => p.alpha > 0 && p.alpha < 1 && p.width >= 160 && p.width <= 210));
    const later = leaves({stepIndex: released, stepElapsed: 1.4});
    assert.notEqual(active[0].x, later[0].x);
    assert.ok(later[0].y > active[0].y);
    assert.equal(leaves({stepIndex: released, stepElapsed: 2.4}).length, 0);
    assert.equal(leaves({stepIndex: released + 1, stepElapsed: .8}).length, 0);
    assert.equal(leaves({stepIndex: released, stepElapsed: .8, hasAsset: id => id !== 'trap-falling-leaf-cluster'}).length, 0);
  }
});

function geometry(placement, rect, camera = 0) {
  const context = {Art, worldX: x => x - camera, canvas: {width: 1280, height: 720}};
  runInNewContext(between('function scenePropGeometry(', 'function sceneLinkPoint(') + '\nglobalThis.pose=scenePropGeometry;', context);
  return context.pose(placement, {asset: {bounds: rect}, image: {naturalWidth: rect.width, naturalHeight: rect.height}});
}

test('E: even tall rotating leaf clusters land above the ground and follow the camera', () => {
  const rect = {x: 0, y: 0, width: 300, height: 850};
  for (const elapsed of [.2, .8, 1.5, 2.05]) {
    const leaves = plan('P06', {stepIndex: 2, stepElapsed: elapsed, assetBounds: () => rect}).props.filter(p => p.asset === 'trap-falling-leaf-cluster');
    for (const leaf of leaves) {
      const pose = geometry(leaf, rect), shifted = geometry(leaf, rect, 400);
      assert.ok(Math.abs((pose.x - shifted.x) - 400) < 1e-8);
      for (const x of [-pose.width / 2, pose.width / 2]) for (const y of [-pose.height, 0]) {
        const cornerY = pose.y + x * Math.sin(pose.rotation) + y * Math.cos(pose.rotation);
        assert.ok(cornerY <= 578 + 1e-8, 'A leaf corner cannot rotate through the ground.');
      }
    }
  }
});

test('E: the trigger cord follows intact and occupied net states and becomes a free end after escape', () => {
  for (const [state, net] of [[{stepIndex: 2}, 'trap-net'], [{stepIndex: 3, stepElapsed: 8.5}, 'trap-net-occupied']]) {
    const p = plan('H09', state), cord = p.links.find(x => x.id === 'trap-trigger-cord');
    assert.equal(cord.from.asset, 'trap-leaf-cover');
    assert.equal(cord.to.asset, net);
    assert.ok(!p.links.some(x => x.id === 'trap-trigger-cord-cut'));
    for (const endpoint of [cord.from, cord.to]) assert.ok(p.props.some(x => x.asset === endpoint.asset));
  }
  const after = plan('H09', {stepIndex: 4, stepElapsed: .5});
  assert.ok(!after.links.some(x => ['trap-trigger-cord', 'trap-low-tripwire'].includes(x.id)));
  const cut = after.links.find(x => x.id === 'trap-trigger-cord-cut');
  assert.equal(cut.from.asset, 'trap-net-torn');
  assert.equal(cut.to.asset, 'trap-net-torn');
  assert.ok(cut.to.v > cut.from.v, 'The broken end hangs below its remaining tie point.');
  assert.ok(!plan('P06', {stepIndex: 1, netCaptured: true, hasAsset: id => id !== 'trap-net-occupied'}).links.some(x => x.id === 'trap-trigger-cord'));
  assert.ok(!plan('H09', {stepIndex: 2, hasAsset: id => id !== 'trap-leaf-cover'}).links.some(x => x.id === 'trap-trigger-cord'));
});

test('E: the night insert changes from watch to alert and leaves before daytime preparation', () => {
  const portraits = state => plan('H09', state).props.filter(p => ['mac-night-sentry', 'mac-night-alert'].includes(p.asset));
  assert.equal(portraits({stepIndex: 0, stepElapsed: .2}).length, 0);
  const watching = portraits({stepIndex: 0, stepElapsed: 1.25});
  assert.equal(watching.length, 1); assert.equal(watching[0].asset, 'mac-night-sentry');
  assert.equal(watching[0].depth, 'detail', 'A cropped bust must never become a walking whole body.');
  assert.equal(watching[0].fillPanel, true, 'The intentionally cropped portrait meets a clipping frame.');
  const alert = portraits({stepIndex: 0, stepElapsed: 2.4});
  assert.equal(alert.length, 1); assert.equal(alert[0].asset, 'mac-night-alert');
  assert.equal(portraits({stepIndex: 0, stepElapsed: 3.8}).length, 0);
  assert.equal(portraits({stepIndex: 1, stepElapsed: 1.25}).length, 0);
  assert.equal(portraits({stepIndex: 0, stepElapsed: 1.25, hasAsset: id => !id.startsWith('mac-night-')}).length, 0);
});

test('E: Mac guards one fixed point at night and rejoins the existing companion placement by day', () => {
  const calls = [], ch = {id: 'H09', companions: ['dillon', 'mac', 'billy', 'poncho', 'anna']};
  const S = {campaignId: 'human', x: 150, facing: 1, lane: 0, stepIndex: 0, motionDistance: 0, moving: false, enemies: [], targets: []};
  const context = {S, Art, chapter: () => ch, isHelicopterScene: () => false, carriedGroupPlacement: () => null,
    actorProjection: (x, lane, scale) => ({x, y: 575, feet: 575, scale}),
    drawHuman(x, y, scale, color, id, facing) {calls.push({id, x, facing});}, drawPredator() {},
  };
  runInNewContext(between('function drawActors()', 'function drawHuman(') + '\nglobalThis.draw=drawActors;', context);
  for (const playerX of [150, 500, 1010]) {
    S.x = playerX; calls.length = 0; context.draw();
    assert.deepEqual(calls.filter(x => x.id === 'mac'), [{id: 'mac', x: 875, facing: -1}]);
  }
  S.stepIndex = 1; calls.length = 0; context.draw();
  assert.equal(calls.filter(x => x.id === 'mac').length, 1);
  assert.equal(calls.find(x => x.id === 'mac').x, S.x - 167);
});

test('E: vultures cycle three native poses with deterministic fallback and explicit body registration', () => {
  const poses = new Set([0, .28, .5].map(t => Film.selectVultureFlightPose(t).asset));
  assert.deepEqual(poses, new Set(['vulture-flight', 'vulture-flight-level', 'vulture-flight-down']));
  for (const t of [0, .28, .5, 1.25, 2.1]) {
    const first = Film.selectVultureFlightPose(t), paused = Film.selectVultureFlightPose(t);
    assert.deepEqual(first, paused);
    assert.equal(Film.selectVultureFlightPose(t, 0, id => id === 'vulture-flight').asset, 'vulture-flight');
    assert.equal(Film.selectVultureFlightPose(t, 0, () => false), null);
  }
  const registration = {'vulture-flight-down': {widthScale: .82, selfU: .42, selfV: .61, offsetX: 3, offsetY: -4}};
  const selected = Film.selectVultureFlightPose(.5, 0, () => true, registration);
  assert.equal(selected.widthScale, .82); assert.equal(selected.selfU, .42); assert.equal(selected.selfV, .61);
  const p = plan('H03', {vultureFlightElapsed: .5, vulturePoseRegistration: registration});
  const birds = p.props.filter(x => x.asset === 'vulture-flight-down');
  assert.equal(birds.length, 2);
  assert.equal(birds[0].width, 118 * .82); assert.equal(birds[1].width, 112 * .82);
  assert.ok(Math.abs(birds[0].groundContact.u - .58) < 1e-12); assert.equal(birds[1].groundContact.u, .42);
  assert.equal(birds[0].flip, true, 'The left-departing bird faces left.');
  assert.equal(birds[1].flip, false, 'The right-departing bird faces right.');
  assert.ok(!plan('H03', {vultureFlightElapsed: 3}).props.some(x => x.asset.startsWith('vulture-')));
});

test('E: the moon establishing shot is isolated, brief and optional when its image is unavailable', () => {
  const establishing = plan('H09', {stepIndex: 0, stepElapsed: .4});
  assert.equal(establishing.background, 'night-moon-background');
  assert.equal(establishing.cutaway, 'night-moon-establishing');
  assert.deepEqual(establishing.props, []); assert.deepEqual(establishing.links, []);
  const resumed = plan('H09', {stepIndex: 0, stepElapsed: .9});
  assert.equal(resumed.cutaway, undefined);
  assert.notEqual(resumed.background, 'night-moon-background');
  assert.ok(resumed.props.some(p => p.asset === 'boar'));
  const absent = plan('H09', {stepIndex: 0, stepElapsed: .4, hasAsset: id => id !== 'night-moon-background'});
  assert.equal(absent.cutaway, undefined);
  assert.notEqual(absent.background, 'night-moon-background');
});

function simulation(chapterId = 'H09', stepIndex = 0) {
  const ch = {id: chapterId, location: 'test', companions: [], steps: [{type: 'survive', seconds: 4}], allowCanopy: true, allowDepth: true};
  const S = {chapter: ch, chapterIndex: 0, targets: [], mode: 'play', x: 1080, lane: 0, facing: 1, stepIndex, stepElapsed: 0, demo: false,
    campaignId: 'human', effects: [], camera: 0, hp: 83, energy: 100, ammo: 17, cloak: false, damageCooldown: 0, huntPressure: 0,
    companionPhase: 0, motionDistance: 0, moving: false, vultureFlightElapsed: null};
  const progress = {totalPlaySeconds: 0, trophies: ['blain'], intel: []};
  const context = {S, Art, Film, progress, keys: new Set(), toastTimer: 0,
    chapter: () => S.chapter, loc: () => ({width: 3200}), campaign: () => ({chapters: [ch]}), locationById: () => ({width: 3200}),
    updateCinematic: () => false, clearCinematic() {}, isHelicopterScene: () => false, updateNetCapture: () => false,
    SPRITES: {get: () => null}, advanceStep() {}, updateHud() {}, updateEnemies() {}, showToast() {}, spawnActors() {},
  };
  runInNewContext(between('function currentSceneMotion()', 'function currentArtPlan(')
    + between('function resetStepFlags()', 'function currentStep(')
    + between('function update(dt)', 'function updateEnemies(')
    + between('function loadChapter()', 'function spawnActors(')
    + '\nglobalThis.tick=update;globalThis.presentation=currentSceneMotion;globalThis.reload=loadChapter;', context);
  return context;
}

test('E: actual simulation pause freezes presentation and chapter reload clears the elapsed state', () => {
  const scene = simulation();
  scene.tick(.8);
  const watching = clone(scene.presentation());
  const hp = scene.S.hp, ammo = scene.S.ammo, trophies = clone(scene.progress.trophies);
  scene.tick(0); assert.deepEqual(clone(scene.presentation()), watching);
  scene.S.mode = 'menu'; scene.tick(.7); assert.deepEqual(clone(scene.presentation()), watching);
  scene.S.mode = 'play'; scene.tick(1.5); assert.equal(scene.presentation().sentry.phase, 'alert');
  assert.equal(scene.S.hp, hp); assert.equal(scene.S.ammo, ammo); assert.deepEqual(scene.progress.trophies, trophies);
  scene.reload(); assert.equal(scene.S.stepElapsed, 0); assert.equal(scene.presentation().sentry.phase, 'watch');
  assert.equal(scene.presentation().sentry.insertVisible, false);
  const birds = simulation('H03'); birds.tick(.1); birds.tick(.5);
  assert.equal(birds.S.vultureFlightElapsed, .5);
  birds.S.mode = 'menu'; birds.tick(1); assert.equal(birds.S.vultureFlightElapsed, .5);
  birds.reload(); assert.equal(birds.S.vultureFlightElapsed, null);
});
