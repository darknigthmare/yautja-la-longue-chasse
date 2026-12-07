import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as Art from '../src/art-runtime.mjs';
import * as Film from '../src/film-completion.mjs';
import {GAME_DATA} from '../src/game-data.mjs';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../src/art-manifest.json', import.meta.url), 'utf8'));
const between = (from, to) => engine.slice(engine.indexOf(from), engine.indexOf(to, engine.indexOf(from)));
const clone = value => JSON.parse(JSON.stringify(value));

function finalScenario({chapterId = 'H15', stepIndex = 0, lane = 0, ammo = 30} = {}) {
  const chapter = GAME_DATA.campaigns.flatMap(campaign => campaign.chapters).find(chapter => chapter.id === chapterId);
  const human = chapterId.startsWith('H');
  const target = {id: human ? 'jungle-hunter' : 'dutch', kind: human ? 'jungle-hunter' : 'dutch',
    x: human ? 1900 : 1590, lane, hp: human ? 8 : 99, alive: true, boss: human};
  const S = {mode: 'play', campaignId: human ? 'human' : 'predator', chapter, x: 1500, lane, facing: 1,
    stepIndex, stepElapsed: 0, hp: 100, hpLost: 0, ammo, energy: 100, bossHits: 0, kills: 0,
    targetsHit: [], targets: [target], enemies: [], effects: [], playerAction: null, camera: 1000,
    moving: false, motionDistance: 0, netCaptured: false, demo: false, damageCooldown: 0,
    huntPressure: 0, companionPhase: 0, cloak: false, thermal: false, interacted: false};
  const calls = [], messages = [], writes = [], progress = {totalPlaySeconds: 0, trophies: [], trapCraft: {}, intel: []};
  const bank = new Map(manifest.assets.map(asset => [asset.id, {asset,
    image: {naturalWidth: asset.width, naturalHeight: asset.height}}]));
  const context = {S, Art, Film, progress, keys: new Set(), toastTimer: 0, canvas: {width: 1280, height: 720},
    chapter: () => chapter, loc: () => ({width: 3200}), currentStep: () => chapter.steps[S.stepIndex],
    worldX: x => x - S.camera, charById: id => ({name: id}), SPRITES: {get: id => bank.get(id)},
    showToast: message => messages.push(message), updateHud() {}, updateMenuProgress() {},
    updateCinematic: () => false, isHelicopterScene: () => false, updateNetCapture: () => false,
    resetStepFlags() {S.stepElapsed = 0; S.interacted = false; S.scanned = false; S.trapPlaced = false; S.mimicked = false;},
    beginCinematicFor: () => false, clearCinematic() {}, saveProgress: () => writes.push(clone(progress)),
    finishChapter() {S.chapterDone = true; S.mode = 'chapterDone';},
    TROPHY_TARGETS: new Set(), els: {menu: {classList: {remove() {}}}, chapter: {classList: {add() {}}},
      toast: {classList: {remove() {}}}},
    sprite(id, x, y, height, options) {calls.push({id, x, y, height, options}); return !!bank.get(id);},
    ctx: {save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}},
  };
  runInNewContext(
    between('function canopySurfaceY(', 'function drawCanopySupport(')
    + between('function actorProjection(', 'function carriedGroupPlacement(')
    + between('function stepSatisfied(', 'function finishChapter(')
    + between('function openMenu()', 'function updateMenuProgress(')
    + between('function near(', 'function emitBarrageShot(')
    + between('function emitBarrageShot(', 'function draw(){')
    + between('function drawFinalArrow(', 'function drawThermalOverlay(')
    + '\nglobalThis.tick=update;globalThis.primary=primaryAttack;globalThis.secondary=secondaryAttack;'
    + 'globalThis.resolve=updatePlayerAction;globalThis.draw=drawEffects;globalThis.press=onAction;'
    + 'globalThis.leave=openMenu;globalThis.moveEnemies=updateEnemies;', context);
  return {...context, target, calls, messages, writes};
}

test('the opening final hunt launches the existing arrow and resolves exactly three timed hits', () => {
  const scene = finalScenario();
  for (let shot = 0; shot < 3; shot++) {
    scene.primary();
    assert.equal(scene.S.playerAction.kind, 'arrow');
    assert.equal(scene.S.ammo, 29 - shot);
    assert.equal(scene.S.bossHits, shot);
    scene.tick(.2); scene.draw();
    assert.ok(scene.calls.some(call => call.id === 'dutch-explosive-arrow' && call.options.layer === 'combat-projectile'));
    scene.tick(.29); assert.equal(scene.S.bossHits, shot, 'No hit before the impact moment.');
    scene.tick(.01); assert.equal(scene.S.bossHits, shot + 1);
    scene.tick(.25);
    assert.equal(scene.S.playerAction, null);
  }
  assert.equal(scene.S.stepIndex, 1);
  assert.equal(scene.target.alive, true);
  assert.ok(scene.target.hp >= 1);
  assert.ok(!scene.S.effects.some(effect => ['muzzle', 'blast', 'plasma'].includes(effect.type)));
  assert.equal(scene.writes.length, 0, 'Individual actions do not overwrite campaign completion.');
});

test('an arrow needs a live target in range and cannot hit another beat or a target that moved away', () => {
  const scene = finalScenario();
  scene.target.x = 2800; scene.primary();
  assert.equal(scene.S.playerAction, null); assert.equal(scene.S.ammo, 30);
  scene.target.x = 1900; scene.target.alive = false; scene.primary();
  assert.equal(scene.S.playerAction, null);
  scene.target.alive = true; scene.primary(); scene.target.x = 2400; scene.resolve(.5);
  assert.equal(scene.S.bossHits, 0); assert.equal(scene.S.playerAction.resolved, true);
  scene.resolve(.25); scene.target.x = 1900; scene.primary(); scene.S.stepIndex = 1; scene.resolve(.5);
  assert.equal(scene.S.bossHits, 0); assert.equal(scene.S.effects.length, 0);
});

test('pause freezes action timing and movement; repeated rendering or input never adds impacts', () => {
  const scene = finalScenario(); scene.primary(); scene.tick(.2);
  const action = clone(scene.S.playerAction), ammo = scene.S.ammo, x = scene.S.x;
  scene.S.mode = 'paused'; scene.keys.add('KeyD'); scene.keys.add('ArrowUp');
  scene.tick(10); scene.draw(); scene.draw(); scene.press('KeyJ');
  assert.deepEqual(clone(scene.S.playerAction), action); assert.equal(scene.S.x, x);
  assert.equal(scene.S.bossHits, 0); assert.equal(scene.S.ammo, ammo);
  scene.S.mode = 'play'; scene.press('KeyJ'); scene.tick(.29);
  assert.equal(scene.S.x, x); assert.equal(scene.S.lane, 0); assert.equal(scene.S.ammo, ammo);
  scene.tick(.01); assert.equal(scene.S.bossHits, 1);
  scene.draw(); scene.draw(); assert.equal(scene.S.bossHits, 1);
  scene.keys.clear(); scene.tick(.3); assert.equal(scene.S.playerAction, null);
});

test('preparation, retreat and escape reject residual firearm and grenade input without advancing objectives', () => {
  for (const [chapterId, stepIndex] of [['H13', 0], ['H14', 0], ['H15', 1], ['H15', 4], ['H16', 0]]) {
    const scene = finalScenario({chapterId, stepIndex});
    for (let i = 0; i < 3; i++) {scene.primary(); scene.secondary();}
    assert.equal(scene.S.ammo, 30); assert.equal(scene.S.bossHits, 0);
    assert.equal(scene.S.stepIndex, stepIndex); assert.equal(scene.S.playerAction, null);
    assert.equal(scene.S.effects.length, 0); assert.equal(scene.writes.length, 0);
  }
});

test('disarmed chapter loading and completion preserve the existing ammunition mastery', () => {
  const campaign = GAME_DATA.campaigns.find(value => value.id === 'human');
  for (const chapterId of ['H13', 'H14', 'H16']) {
    const scene = finalScenario({chapterId});
    scene.S.chapterIndex = campaign.chapters.findIndex(value => value.id === chapterId);
    const progress = {human: {completed: [], unlocked: 0}, mastery: {}, intel: []};
    let saved;
    const harness = {...scene, progress, campaign: () => campaign,
      locationById: id => ({id}), spawnActors() {}, beginCinematicFor: () => false,
      saveProgress() {saved = clone(progress);},
      els: {...scene.els, chapter: {classList: {add() {}, remove() {}}}, chapterContent: {innerHTML: ''}},
      document: {getElementById: () => ({onclick: null})},
    };
    runInNewContext(between('function loadChapter()', 'function spawnActors()')
      + between('function finishChapter()', 'function openMenu()')
      + '\nglobalThis.load=loadChapter;globalThis.finish=finishChapter;', harness);
    harness.load();
    assert.equal(scene.S.ammo, 30); assert.equal(scene.S.startAmmo, 30);
    scene.primary(); scene.secondary();
    assert.equal(scene.S.playerAction, null); assert.equal(scene.S.effects.length, 0);
    assert.equal(scene.S.ammo, scene.S.startAmmo, 'Disabled weapons do not spend the retained mastery reserve.');
    harness.finish();
    assert.ok(saved.human.completed.includes(chapterId));
    assert.ok(saved.mastery[chapterId].includes('munitions ≥ 50 %'), chapterId);
  }
});

test('Dutch hand-to-hand strikes use a short-range action without spending ammunition or earning opening boss hits', () => {
  const scene = finalScenario({stepIndex: 2}); scene.target.x = 1595;
  scene.primary(); assert.equal(scene.S.playerAction.kind, 'punch');
  scene.resolve(.23); assert.equal(scene.S.effects.length, 0);
  scene.resolve(.01); assert.equal(scene.S.effects[0].type, 'unarmedHit');
  assert.equal(scene.S.bossHits, 0); assert.equal(scene.S.ammo, 30); assert.equal(scene.target.hp, 8);
  assert.equal(scene.target.alive, true); assert.equal(scene.S.stepIndex, 2);
  scene.secondary(); assert.equal(scene.S.effects.length, 1);
  scene.resolve(.36); scene.target.x = 1900; scene.primary(); scene.resolve(.24);
  assert.equal(scene.S.effects.length, 1, 'The distant target does not receive another fist impact.');
});

test('Predator bare hands satisfy only the matching melee objective and preserve Dutch alive', () => {
  const scene = finalScenario({chapterId: 'P12', stepIndex: 3});
  scene.primary(); assert.equal(scene.S.playerAction.actor, 'jungle-hunter');
  scene.resolve(.23); assert.equal(scene.S.targetsHit.length, 0);
  scene.resolve(.01); scene.advanceStep();
  assert.equal(scene.S.stepIndex, 4); assert.equal(scene.target.alive, true); assert.equal(scene.target.hp, 99);
  assert.equal(scene.S.energy, 100); assert.equal(scene.S.ammo, 30);
  assert.deepEqual(scene.S.effects.map(effect => effect.type), ['unarmedHit']);
  scene.secondary(); assert.equal(scene.S.energy, 100);
  scene.resolve(.36); scene.S.stepIndex = 5; scene.primary(); scene.secondary();
  assert.equal(scene.S.playerAction, null); assert.equal(scene.S.stepIndex, 5);
  assert.equal(scene.writes.length, 0);
});

test('a short-range strike cannot cross planes and a masked melee cannot satisfy the plasma objective', () => {
  const crossPlane = finalScenario({chapterId: 'P12', stepIndex: 3});
  crossPlane.target.lane = 1; crossPlane.primary(); crossPlane.resolve(.3);
  assert.equal(crossPlane.S.targetsHit.length, 0); assert.equal(crossPlane.S.effects.length, 0);
  const beyondFist = finalScenario({chapterId: 'P12', stepIndex: 3});
  beyondFist.target.x = 1606; beyondFist.primary(); beyondFist.resolve(.3);
  assert.equal(beyondFist.S.targetsHit.length, 0, 'A target beyond the visible fist reach is not hit.');
  assert.equal(beyondFist.S.effects.length, 0);
  beyondFist.resolve(.3); beyondFist.target.x = 1590; beyondFist.primary(); beyondFist.resolve(.24);
  assert.deepEqual(beyondFist.S.targetsHit, ['dutch']);
  assert.ok(beyondFist.S.effects[0].y > 575 - 148 && beyondFist.S.effects[0].y < 575 - 120,
    'The final Hunter contact is at the raised target face, with ground contact unchanged.');
  const masked = finalScenario({chapterId: 'P12', stepIndex: 1});
  masked.primary(); assert.equal(masked.S.stepIndex, 1); assert.equal(masked.S.targetsHit.length, 0);
  masked.secondary(); assert.equal(masked.S.stepIndex, 2); assert.equal(masked.target.alive, true);
});

test('leaving an action cancels it and final boss movement follows simulation time before stopping at the counterweight', () => {
  const scene = finalScenario(); scene.primary(); scene.tick(.1); scene.leave();
  assert.equal(scene.S.playerAction, null); assert.equal(scene.S.mode, 'menu');
  scene.tick(10); assert.equal(scene.S.bossHits, 0);
  const duel = finalScenario({stepIndex: 2}); duel.target.x = 1920;
  for (let i = 0; i < 20; i++) duel.moveEnemies(.1);
  assert.ok(Math.abs(duel.target.x - duel.S.x) <= 95.001, 'The unarmed opponent comes within actual striking range.');
  assert.equal(duel.target.lane, 0);
  duel.S.stepIndex = 4; duel.S.x = 2600; duel.moveEnemies(.1);
  assert.equal(duel.target.x, 2230); assert.equal(duel.target.wounded, true);
  duel.S.x = 2800; duel.moveEnemies(.1); assert.equal(duel.target.x, 2230);
});

test('the fallen Predator stays beneath the counterweight and can activate the wrist device without walking', () => {
  const scene = finalScenario({chapterId: 'P12', stepIndex: 4});
  scene.S.x = 2210; scene.press('KeyE');
  assert.equal(scene.S.stepIndex, 5); assert.equal(scene.S.x, 2230); assert.equal(scene.S.lane, 0);
  scene.keys.add('KeyD'); scene.keys.add('ArrowUp'); scene.tick(.2);
  assert.equal(scene.S.x, 2230); assert.equal(scene.S.lane, 0); assert.equal(scene.S.moving, false);
  scene.press('KeyJ'); scene.press('KeyK'); assert.equal(scene.S.playerAction, null);
  scene.press('KeyE'); assert.equal(scene.S.chapterDone, true);
  assert.equal(scene.S.x, 2230); assert.equal(scene.S.mode, 'chapterDone');
});

test('restored final restraint positions are normalised both by simulation and by the wrist interaction', () => {
  for (const route of ['tick', 'interact']) {
    const scene = finalScenario({chapterId: 'P12', stepIndex: 5, lane: 2});
    scene.S.x = 2390; scene.S.cloak = true; scene.S.thermal = true;
    scene.S.playerAction = {kind: 'punch', actor: 'jungle-hunter'};
    if (route === 'tick') scene.tick(.01); else scene.press('KeyE');
    assert.equal(scene.S.x, 2230); assert.equal(scene.S.lane, 0); assert.equal(scene.S.playerAction, null);
    assert.equal(scene.S.cloak, false); assert.equal(scene.S.thermal, false);
    assert.equal(scene.S.chapterDone === true, route === 'interact');
  }
});

test('punch frame rendering uses the supplied native contact point without mutating combat state and keeps a still fallback', () => {
  const calls = [], S = {stepIndex: 2, camera: 0, playerAction: {kind: 'punch', actor: 'dutch', facing: -1, elapsed: .3, duration: .6}};
  const frame = {asset: 'duel-sheet', sequence: 'duel-punch', frameIndex: 2,
    rect: {x: 400, y: 0, width: 200, height: 400}, anchor: {x: 110, y: 390}, referenceHeight: 370};
  let available = true;
  const context = {S, Art: {...Art, selectActionFrame: () => available ? frame : null}, artManifest: manifest,
    SPRITES: {get: () => null}, chapter: () => ({id: 'H15'}),
    sprite(id, x, y, height, options) {calls.push({id, x, y, height, options}); return true;},
  };
  runInNewContext(between('function drawCharacterSprite(', '\nconst canvas=') + '\nglobalThis.draw=drawCharacterSprite;', context);
  const before = clone(S);
  context.draw('dutch', 640, 555, 1, {motion: {action: S.playerAction}});
  assert.equal(calls[0].id, 'duel-sheet'); assert.equal(calls[0].y, 575);
  assert.equal(calls[0].options.flip, true); assert.equal(calls[0].options.action, 'punch');
  assert.deepEqual(clone(calls[0].options.anchor), frame.anchor); assert.deepEqual(clone(S), before);
  available = false; context.draw('dutch', 640, 555, 1, {motion: {action: S.playerAction}});
  assert.equal(calls.at(-1).id, 'dutch-duel-wet');
});
