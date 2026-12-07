import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Film from '../src/film-completion.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const data = JSON.parse(readFileSync(new URL('../src/game-data.json', import.meta.url), 'utf8'));
const between = (from, to) => engine.slice(engine.indexOf(from), engine.indexOf(to, engine.indexOf(from)));
const transitionCode = between('function clearCinematic()', 'function startCampaign(')
  + between('function advanceStep()', 'function updateMenuProgress()')
  + between('function startArrival(', 'function loadChapter()');
function node() {
  const classes = new Set(['hidden']);
  return {innerHTML: '', classList: {add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value)}};
}
function scenario(chapterId = 'A01', stepIndex = 0) {
  const campaign = [data.prologue, ...data.campaigns].find(c => c.chapters.some(ch => ch.id === chapterId));
  const chapterIndex = campaign.chapters.findIndex(ch => ch.id === chapterId);
  const chapter = campaign.chapters[chapterIndex];
  const isArrival = chapterId.startsWith('A'), campaignId = chapterId.startsWith('P') ? 'predator' : 'human';
  const S = {mode: 'play', prologue: isArrival, review: false, demo: false, campaignId, chapterIndex, chapter,
    stepIndex, stepElapsed: 0, x: 1600, lane: 0, effects: [], cinematic: null, netCaptured: false,
    hp: 100, hpLost: 0, ammo: 30, energy: 100, cloak: false, thermal: false, targetsHit: []};
  const progress = {arrival: {completed: [], unlocked: 0}, human: {completed: [], unlocked: 0}, predator: {completed: [], unlocked: 0}, mastery: {}, totalPlaySeconds: 0};
  const nodes = new Map(), writes = [], messages = [], keys = new Set(['KeyD']);
  const document = {body: {dataset: {}}, getElementById(id) {if (!nodes.has(id)) nodes.set(id, node()); return nodes.get(id);}};
  const els = {menu: node(), chapter: node(), chapterContent: node(), toast: node()};
  const context = {S, Film, D: data, progress, keys, document, els, toastTimer: 0, SPRITES: {get: () => ({})},
    chapter: () => S.chapter, campaign: () => S.prologue ? data.prologue : data.campaigns.find(c => c.id === S.campaignId),
    currentStep: () => S.chapter.steps[S.stepIndex] || null,
    stepSatisfied: st => st.type === 'interact' ? !!S.interacted : st.type === 'survive' ? S.stepElapsed >= st.seconds : st.type === 'eliminate' ? S.kills >= st.count : false,
    resetStepFlags() {S.stepElapsed = 0; S.interacted = false;},
    showToast: text => messages.push(text), updateHud() {}, updateMenuProgress() {},
    saveProgress() {writes.push({progress: JSON.parse(JSON.stringify(progress)), cinematic: S.cinematic?.id || null});},
    loadChapter() {S.chapter = data.prologue.chapters[S.chapterIndex]; S.stepIndex = 0; S.x = 150; S.cinematic = null; S.mode = 'play';},
  };
  runInNewContext(transitionCode + '\nglobalThis.api={beginCinematicFor,updateCinematic,finishChapter,advanceStep,startArrival,openMenu};', context);
  return {...context, ...context.api, writes, messages};
}

test('the orbital prologue returns to the original A01 without advancing its objective or writing progress', () => {
  const scene = scenario();
  scene.startArrival(0);
  assert.equal(scene.S.cinematic.id, 'orbital-prologue');
  assert.equal(scene.S.cinematic.seconds, 5);
  assert.equal(scene.keys.size, 0);
  scene.updateCinematic(4.9);
  assert.equal(scene.S.chapter.id, 'A01');
  assert.equal(scene.S.stepIndex, 0);
  scene.updateCinematic(.1);
  assert.equal(scene.S.cinematic, null);
  assert.equal(scene.S.mode, 'play');
  assert.equal(scene.S.x, 150);
  assert.equal(scene.S.stepElapsed, 0);
  assert.equal(scene.writes.length, 0);
  assert.ok(!('cinematic' in scene.document.body.dataset));
  scene.startArrival(1);
  assert.equal(scene.S.chapter.id, 'A02');
  assert.equal(scene.S.cinematic, null);
  scene.startArrival(0, false);
  assert.equal(scene.S.cinematic, null, 'A requested still/demo view bypasses the opening.');
});

test('the chapter is saved before its closing panorama and the same panel resumes afterwards', () => {
  for (const [chapterId, cinematicId, seconds] of [['H01', 'insertion-rappel', 6], ['H12', 'waterfall-descent', 3], ['H15', 'blast-panorama', 4], ['P12', 'blast-panorama', 4]]) {
    const scene = scenario(chapterId);
    scene.S.stepIndex = scene.S.chapter.steps.length;
    scene.finishChapter();
    assert.equal(scene.writes.length, 1);
    assert.ok(scene.writes[0].progress[scene.S.campaignId].completed.includes(chapterId));
    assert.equal(scene.writes[0].cinematic, null, 'Completion is durable before the panorama begins.');
    assert.equal(scene.S.cinematic.id, cinematicId);
    assert.equal(scene.els.chapter.classList.contains('hidden'), true);
    scene.updateCinematic(seconds);
    assert.equal(scene.S.cinematic, null);
    assert.equal(scene.S.mode, 'chapterDone');
    assert.equal(scene.els.chapter.classList.contains('hidden'), false);
    assert.equal(scene.writes.length, 1);
  }
});

test('leaving a closing panorama keeps its saved completion and cancels its pending overlay', () => {
  const scene = scenario('P12');
  scene.finishChapter();
  scene.openMenu();
  assert.equal(scene.S.mode, 'menu');
  assert.equal(scene.S.cinematic, null);
  assert.ok(scene.progress.predator.completed.includes('P12'));
  assert.equal(scene.updateCinematic(9), false);
  assert.equal(scene.els.chapter.classList.contains('hidden'), true);
});

test('the office insert resumes H06 after the real confrontation, at the same place and next objective', () => {
  const scene = scenario('H06', 1);
  scene.S.interacted = true;
  scene.advanceStep();
  assert.equal(scene.S.stepIndex, 2);
  assert.equal(scene.S.cinematic.id, 'camp-office-insert');
  scene.updateCinematic(4);
  assert.equal(scene.S.cinematic, null);
  assert.equal(scene.S.stepIndex, 2);
  assert.equal(scene.S.x, 1600);
  assert.equal(scene.S.mode, 'play');
  assert.equal(scene.writes.length, 0);
  assert.match(scene.messages.at(-1), /Reprise/);
  assert.equal(scenario('P02').beginCinematicFor('step-complete', 1), false);
});

test('the secured camp insert pauses the completed assault and resumes its orders objective without saving completion', () => {
  for (const available of [true, false]) {
    const scene = scenario('H05', 0);
    scene.S.kills = scene.S.chapter.steps[0].count;
    scene.S.x = 2470;
    scene.SPRITES.get = () => available ? {} : null;
    scene.advanceStep();
    assert.equal(scene.S.stepIndex, 1);
    assert.equal(scene.S.cinematic?.id || null, available ? 'camp-rest-hut-insert' : null);
    assert.equal(scene.S.x, 2470);
    if (available) {
      assert.equal(scene.keys.size, 0);
      scene.updateCinematic(3.4);
      assert.equal(scene.S.cinematic.id, 'camp-rest-hut-insert');
      assert.equal(scene.S.stepElapsed, 0);
      scene.updateCinematic(.1);
      assert.equal(scene.S.cinematic, null);
    }
    assert.equal(scene.S.x, 2470);
    assert.equal(scene.S.stepIndex, 1);
    assert.equal(scene.S.mode, 'play');
    assert.equal(scene.writes.length, 0);
    assert.ok(!scene.progress.human.completed.includes('H05'));
  }
  assert.equal(scenario('P02').beginCinematicFor('step-complete', 0), false);
});

test('optional treatment shows both loaded states once and resumes the same retreat position and objective', () => {
  for (const treatmentArt of [true, false]) {
    const scene = scenario('P05', 1), S = scene.S;
    Object.assign(S, {x: 2700, hp: 40, energy: 55, medicalTreated: false});
    scene.SPRITES = {get: id => id === 'medical-kit-open' || treatmentArt ? {} : null};
    scene.near = (x, radius) => Math.abs(S.x - x) < radius;
    scene.loc = () => ({id: 'L16'});
    runInNewContext(between('function isExtractionCabin(', '\nfunction nearestTarget(') + '\nglobalThis.press=onAction;', scene);
    scene.press('KeyE');
    assert.equal(S.hp, 75); assert.equal(S.energy, 80); assert.equal(S.medicalTreated, true);
    assert.equal(S.cinematic?.id || null, treatmentArt ? 'hunter-treatment' : null);
    if (treatmentArt) {
      scene.updateCinematic(1.5); scene.press('KeyE');
      assert.equal(S.cinematic.elapsed, 1.5); assert.equal(S.hp, 75);
      scene.updateCinematic(1.5); assert.equal(S.cinematic, null);
    }
    scene.press('KeyE');
    assert.equal(S.hp, 75); assert.equal(S.energy, 80);
    assert.equal(S.stepIndex, 1); assert.equal(S.x, 2700); assert.equal(S.mode, 'play');
    assert.equal(scene.writes.length, 0, 'This optional treatment does not complete the chapter.');
  }
});

test('cinematic drawing bypasses world props, walking actors, markers and residual combat effects', () => {
  const calls = [];
  const context = {S: {mode: 'play', cinematic: {id: 'orbital-prologue'}},
    canvas: {width: 1280, height: 720}, ctx: {clearRect() {}}, document: {body: {dataset: {}}},
    drawnAssets: new Set(), drawnSprites: [], drawnLinks: [], drawnProcedurals: [],
  };
  for (const name of ['drawBackground', 'drawCinematic', 'drawMenuBackdrop', 'drawWorld', 'drawMarkers', 'drawActors', 'drawEffects', 'drawSceneDetails', 'drawThermalOverlay']) context[name] = () => calls.push(name);
  runInNewContext(between('function draw(){', 'function drawBackground(') + '\ndraw();', context);
  assert.deepEqual(calls, ['drawBackground', 'drawCinematic']);
});

test('cinematic input and simulation stay paused, then normal movement resumes', () => {
  const scene = scenario(), S = scene.S;
  Object.assign(S, {camera: 0, damageCooldown: 0, huntPressure: 0, companionPhase: 0});
  scene.near = () => true;
  scene.loc = () => ({width: 2500});
  scene.updateEnemies = () => {};
  runInNewContext(between('function isExtractionCabin(', '\nfunction nearestTarget(') + between('function update(dt)', 'function updateEnemies(')
    + '\nglobalThis.tick=update;globalThis.press=onAction;', scene);
  scene.beginCinematicFor('arrival-start');
  const before = S.x;
  scene.keys.add('KeyD');
  for (const key of ['KeyE', 'KeyJ', 'KeyK', 'KeyF', 'KeyV']) scene.press(key);
  scene.tick(1);
  assert.equal(S.x, before);
  assert.equal(S.stepElapsed, 0);
  assert.equal(S.stepIndex, 0);
  scene.tick(4);
  assert.equal(S.cinematic, null);
  scene.keys.add('KeyD');
  scene.tick(.1);
  assert.ok(S.x > before);
});

test('capture requires the loaded occupied net and actual proximity, then E releases movement', () => {
  const scene = scenario('P06', 1), S = scene.S;
  Object.assign(S, {x: 1200, camera: 750, lane: 0, damageCooldown: 0, huntPressure: 0, companionPhase: 0});
  let available = true;
  scene.SPRITES = {get: () => available ? {} : null};
  scene.near = (x, radius) => Math.abs(S.x - x) < radius;
  scene.loc = () => ({id: 'L18', width: 2900});
  scene.updateEnemies = () => {};
  runInNewContext(between('function isExtractionCabin(', '\nfunction nearestTarget(') + between('function update(dt)', 'function updateEnemies(')
    + '\nglobalThis.capture=updateNetCapture;globalThis.tick=update;globalThis.press=onAction;', scene);
  assert.equal(scene.capture(), false);
  S.x = 1450; available = false;
  assert.equal(scene.capture(), false);
  available = true; S.lane = 2;
  assert.equal(scene.capture(), false);
  S.lane = 0;
  assert.equal(scene.capture(), true);
  assert.equal(S.x, 1510);
  scene.keys.add('KeyD');
  scene.tick(.1);
  assert.equal(S.x, 1510, 'Directional input cannot walk out of the occupied net.');
  for (const key of ['KeyJ', 'KeyK', 'KeyC', 'KeyV']) scene.press(key);
  assert.equal(S.netCaptured, true);
  scene.press('KeyE');
  assert.equal(S.netCaptured, false);
  assert.equal(S.stepIndex, 2);
  scene.tick(.1);
  assert.ok(S.x > 1510, 'Normal movement resumes after the escape objective.');
});

test('the occupied net replaces the standing hunter while the human witnesses remain visible', () => {
  const scene = scenario('P06', 1), calls = [];
  Object.assign(scene.S, {enemies: [], targets: [], netCaptured: true});
  scene.isHelicopterScene = () => false;
  scene.carriedGroupPlacement = () => null;
  scene.actorProjection = (x, lane, scale) => ({x, y: 0, feet: 575, scale});
  scene.drawHuman = (...args) => calls.push(args[4]);
  scene.drawPredator = () => calls.push('jungle-hunter');
  runInNewContext(between('function drawActors()', 'function drawHuman(') + '\nglobalThis.draw=drawActors;', scene);
  scene.draw();
  assert.ok(calls.includes('dutch') && calls.includes('anna'));
  assert.ok(!calls.includes('jungle-hunter'));
  calls.length = 0; scene.S.netCaptured = false;
  scene.draw();
  assert.equal(calls.filter(id => id === 'jungle-hunter').length, 1);
});

test('the net escape cannot bypass capture from an upper plane, and a missing image keeps the old escape usable', () => {
  const scene = scenario('P06', 1), S = scene.S;
  Object.assign(S, {x: 1510, lane: 2, netCaptured: false});
  let available = true;
  scene.SPRITES = {get: () => available ? {} : null};
  scene.near = () => true;
  scene.loc = () => ({id: 'L18'});
  runInNewContext(between('function isExtractionCabin(', '\nfunction nearestTarget(') + '\nglobalThis.press=onAction;', scene);
  scene.press('KeyE');
  assert.equal(S.stepIndex, 1);
  assert.equal(S.netCaptured, false);
  assert.match(scene.messages.at(-1), /au sol/);
  available = false;
  scene.press('KeyE');
  assert.equal(S.stepIndex, 2);
});

test('canopy supports follow visible actors instead of covering ground scenes or empty review views', () => {
  const scene = scenario('P06');
  Object.assign(scene.S, {lane: 0, enemies: [], targets: [], netCaptured: false});
  scene.isHelicopterScene = () => false;
  runInNewContext(between('function hasCanopyActor()', 'function canopySurfaceY(') + '\nglobalThis.hasCanopy=hasCanopyActor;', scene);
  assert.equal(scene.hasCanopy(), false, 'The ground-level net scene has no crossbar.');
  scene.S.lane = 2;
  assert.equal(scene.hasCanopy(), true, 'A walking actor keeps the existing canopy geometry.');
  scene.S.netCaptured = true;
  assert.equal(scene.hasCanopy(), false, 'A hidden captured hunter does not request a walking support.');
  scene.S.enemies.push({alive: true, lane: 2});
  assert.equal(scene.hasCanopy(), true);
  scene.S.enemies[0].alive = false;
  assert.equal(scene.hasCanopy(), false);
  scene.S.netCaptured = false; scene.S.review = true;
  assert.equal(scene.hasCanopy(), false);
});
