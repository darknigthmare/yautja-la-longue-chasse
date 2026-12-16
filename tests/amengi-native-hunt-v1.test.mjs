import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build, transform } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = await readFile(root + 'app/game/HuntCanvas.tsx', 'utf8');
const built = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, damageEnemy, updateBoss, updateRegularEnemy, stepGame, interact, playerScan, playerHeal,
  playerWeapon, stepAuthoredHuntV1, snapshot, resultFor, persistencePayloadFor, captureCheckpoint, orderHuntRetreatV1,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, enemyVisionSignature,
  currentPredatorLeapWorld, worldScreensFor, environmentPropRuntimeUrlsForSector,
  stepHuntCustomExtensionsV1, createHuntAuthoredRuntimeV1, stepHuntAuthoredObjectivesV1,
  huntAuthoredReadyForExtractionV1, huntAuthoredAssetsV1 };
export { createAmengiNativeHuntV1 } from './systems/amengiNativeHuntV1';
export { AMENGI_CAMPAIGN_MISSIONS_V1 } from './systems/amengiCampaignV1';
export { validateHuntAuthoredSceneV1, validateHuntCustomRestrictionsV1 } from './systems/huntAuthoredObjectivesV1';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './systems/huntCustomLevelV1';
export { authoredActorSpriteV1, drawHuntAuthoredSpriteV1 } from './huntAuthoredSceneV1';
export { amengiPlayerKitV1 } from './systems/amengiPlayerKitV1';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { getSessionVisionMode } from './visionMaterials';
`, resolveDir: root + 'app/game', sourcefile: root + 'app/game/HuntCanvas.tsx', loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports,
  require: createRequire(import.meta.url), structuredClone, TextEncoder, TextDecoder,
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const input = () => ({ pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
  previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
  gamepadDialogActions: [], pointerScreen: null });

function fixture(key = 'AME-P-M01') {
  const save = r.defaultSave('2026-12-09T12:00:00.000Z');
  const hunt = r.createAmengiNativeHuntV1(key), kit = r.amengiPlayerKitV1(save, key);
  const state = r.makeGameState(hunt.mission, kit.loadout, kit.inventory, 'hunter', kit.appearance,
    false, false, 1, save.exploration, undefined, 'amengi-test-run', undefined, hunt.level);
  state.paused = false; state.elapsed = 1;
  return { ...hunt, save, kit, state, input: input() };
}
function at(f, x, feet = f.state.world.floorY) {
  Object.assign(f.state.player, { x: x - f.state.player.width / 2, y: feet - f.state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, climbing: false, climbZoneId: null });
}
function frame(f, pressed = [], seconds = .02, finish = () => {}) {
  f.input.pressed = new Set(pressed);
  r.stepGame(f.state, f.mission, f.kit.loadout, f.kit.inventory, f.kit.appearance, 'hunter', f.input, seconds, finish);
}
function kill(f, enemy) {
  r.damageEnemy(f.state, f.mission, enemy, enemy.health, 'melee');
}
function observed(scene, completed = new Set(), overrides = {}) {
  return { player: { x: 90, y: 508, width: 60, height: 116, grounded: true, health: 100 },
    actors: [], completedObjectiveIds: completed, ...overrides };
}
function singleScene(action, extra = {}) {
  return { missionKey: 'test-amengi', actors: [], props: [], extractionObjectiveId: 'test-extract',
    objectives: [{ id: 'test-step', action, label: 'Action locale', instruction: 'Observer le repère.',
      requires: [], targetActorIds: [], sites: [{ id: 'site-a', label: 'Repère A', x: 120, y: 624, radius: 60,
        ...(action === 'hold' ? { holdSeconds: .5 } : {}) }], ...extra }] };
}

for (const entry of r.AMENGI_CAMPAIGN_MISSIONS_V1) {
  test(`${entry.id}: supported geometry, exact objective contract and source pixels`, async () => {
    const h = r.createAmengiNativeHuntV1(entry.id), scene = h.level.authoredScene;
    assert.deepEqual(plain(h.errors), []);
    assert.equal(h.mission.id, 'desert-sandmaw');
    assert.equal(scene.missionKey, entry.id);
    assert.equal(h.mission.objectives.length, scene.objectives.length + 1);
    assert.deepEqual(plain(h.mission.objectives.map(o => o.id)), plain(entry.runtimeObjectives.map(o => o.id)));
    assert.deepEqual(plain(h.mission.objectives.map(o => [o.label, o.description])),
      plain(entry.runtimeObjectives.map(o => [o.label, o.description])));
    assert.ok(scene.objectives.every(o => o.id.startsWith(entry.id + '-step-')));
    assert.equal(scene.extractionObjectiveId, entry.id + '-extract');
    assert.equal(scene.extractionMode, entry.era === 'ancestral' ? 'memory' : 'ship');
    assert.equal(h.mission.enemyWaves.length, 0);
    assert.equal(h.mission.baseRewards.honor, 0);
    for (const asset of r.huntAuthoredAssetsV1(scene)) {
      await access(root + 'public' + asset.src);
      assert.ok(asset.width > 0 && asset.height > 0);
    }
    for (const actor of scene.actors.filter(a => a.disposition === 'neutral')) {
      assert.ok(!actor.combatArchetype && !actor.damage && !actor.boss);
      assert.ok(scene.objectives.every(o => !o.targetActorIds.includes(actor.id)));
    }
  });
}

test('twenty routes have different geometry and globally unique 128 objective IDs', () => {
  const hunts = r.AMENGI_CAMPAIGN_MISSIONS_V1.map(e => r.createAmengiNativeHuntV1(e.id));
  assert.equal(new Set(hunts.map(h => h.level.id)).size, 20);
  assert.equal(new Set(hunts.map(h => JSON.stringify(h.level.world.platforms.map(p => [p.x, p.y, p.width])))).size, 20);
  assert.equal(new Set(hunts.flatMap(h => h.mission.objectives.map(o => o.id))).size, 128);
  assert.ok(hunts.some(h => h.level.world.minY < 0));
  assert.equal(hunts.filter(h => h.level.escort?.convoy).length, 2);
  assert.ok(hunts.some(h => h.level.terrain?.waters?.length));
  assert.ok(hunts.some(h => h.level.authoredScene.objectives.some(o => o.sitePolicy === 'any')));
  assert.equal(new Set(hunts.flatMap(h => r.huntAuthoredAssetsV1(h.level.authoredScene).map(a => a.src))
    .filter(src => src.includes('/production-v2/'))).size, 11, 'every supplied attack pose and prop is actually used');
});

async function environmentLoader(level) {
  // Run the production closure without mounting React or requesting/decoding images.
  const start = source.indexOf('    const environmentPropLoads = new Map');
  const endText = '    preloadEnvironmentAroundScreen(game.worldScreenId);';
  const end = source.indexOf(endText, start) + endText.length;
  assert.ok(start > 0 && end > start);
  const { code } = await transform(source.slice(start, end) + `
globalThis.loader = { preloadEnvironmentAroundScreen, environmentPropLoads };`, { loader: 'ts' });
  const requests = [], assets = { environmentProps: {} };
  const context = { game: { customLevel: level, worldScreenId: 'desert-1' },
    mission: { id: 'desert-sandmaw' }, encounterRun: 1, alive: true, assets,
    worldScreensFor: r.worldScreensFor, environmentPropRuntimeUrlsForSector: r.environmentPropRuntimeUrlsForSector,
    loadImage: url => { requests.push(url); return Promise.resolve({ src: url }); } };
  runInNewContext(code, context);
  return { ...context.loader, requests, assets };
}

test('authored scenes skip inherited sector images while loading every explicit backdrop, actor, pose and prop', async () => {
  const start = source.indexOf('    const hostedBackdropImage = game.customLevel?.backdrop?.image;');
  const end = source.indexOf('    for (const enemyId of ecologyAssetIds)', start);
  assert.ok(start > 0 && end > start);
  const { code } = await transform(source.slice(start, end), { loader: 'ts' });
  for (const entry of r.AMENGI_CAMPAIGN_MISSIONS_V1) {
    const level = r.createAmengiNativeHuntV1(entry.id).level;
    const loader = await environmentLoader(level);
    for (const sector of r.worldScreensFor('desert-sandmaw').screens)
      loader.preloadEnvironmentAroundScreen(sector.id);
    assert.deepEqual(loader.requests, [], `${entry.id}: inherited sectors are not used by the authored geometry`);
    assert.equal(loader.environmentPropLoads.size, 0);

    const explicit = r.huntAuthoredAssetsV1(level.authoredScene), images = new Map(explicit.map(sprite =>
      [sprite.src, { src: sprite.src, naturalWidth: sprite.width, naturalHeight: sprite.height }]));
    const backdrop = { src: level.backdrop.image };
    images.set(level.backdrop.image, backdrop);
    const requests = [];
    runInNewContext(code, { game: { customLevel: level }, assets: loader.assets,
      huntAuthoredAssetsV1: r.huntAuthoredAssetsV1,
      queueImage: (url, assign) => { requests.push(url); assign(images.get(url)); } });
    assert.deepEqual(requests, [level.backdrop.image, ...explicit.map(sprite => sprite.src)]);
    assert.equal(loader.assets.customBackdropV1, backdrop);
    assert.equal(Object.keys(loader.assets.authoredSpritesV1).length, explicit.length);
    assert.ok(Object.values(loader.assets.authoredSpritesV1).every(Boolean));
  }
});

test('legacy sector streaming keeps its neighboring screens, image bank and request deduplication', async () => {
  for (const level of [undefined, { id: 'legacy-custom-without-authored-scene' }]) {
    const loader = await environmentLoader(level);
    const expected = new Set();
    const sectors = r.worldScreensFor('desert-sandmaw').screens;
    for (const [screenId, throughSector] of [['desert-1', 2], ['desert-2', 3], ['desert-3', 4], ['desert-1', 4]]) {
      loader.preloadEnvironmentAroundScreen(screenId);
      for (const sector of sectors.slice(0, throughSector))
        for (const url of r.environmentPropRuntimeUrlsForSector('desert-sandmaw', sector.id, 1)) expected.add(url);
      await Promise.all(loader.environmentPropLoads.values());
      assert.deepEqual(new Set(loader.requests), expected);
      assert.equal(loader.requests.length, expected.size, 'revisiting a sector must not load a duplicate image');
      assert.deepEqual(new Set(Object.keys(loader.assets.environmentProps)), expected);
    }
  }
});

test('authored ground walk reaches the neutral Archivist beyond the host boss boundary without fabricated progress', () => {
  const f = fixture('AME-P-M07');
  const archivist = f.level.authoredScene.actors.find(actor => actor.rosterId === 'AME-P09');
  assert.equal(archivist.disposition, 'neutral');
  const inheritedLimit = f.state.world.bossArena.x - 90;
  const initialHealth = f.state.player.health;
  assert.ok(archivist.x > inheritedLimit + 500);
  assert.equal(f.state.boss.active, false);
  f.input.keyboardHeld.add('right');
  for (let tick = 0; tick < 30 * 60 && f.state.player.health > 0 &&
      f.state.player.x + f.state.player.width / 2 < archivist.x - 70; tick++) frame(f, [], 1 / 60);
  f.input.keyboardHeld.clear();
  assert.ok(f.state.player.x > inheritedLimit + 500,
    `ordinary walking must pass the inherited cap ${inheritedLimit}; actual left edge ${f.state.player.x}`);
  assert.ok(Math.abs(f.state.player.x + f.state.player.width / 2 - archivist.x) <= 100);
  assert.ok(f.state.player.health > 0 && f.state.player.health <= initialHealth);
  assert.equal(f.state.boss.active, false);
  assert.equal(f.state.phase, 'target');
  assert.equal(f.state.completedObjectives.size, 0, 'walking has not forged scans, mechanisms or extraction');
  assert.ok(f.state.enemies.every(enemy => enemy.alive), 'the pilot neither kills nor removes the patrols');
});

test('ordinary non-authored custom hunts still stop walking at the inactive boss boundary', () => {
  const f = fixture('AME-P-M07');
  const { authoredScene: ignored, ...legacyLevel } = plain(f.level);
  void ignored;
  f.state = r.makeGameState(f.mission, f.kit.loadout, f.kit.inventory, 'hunter', f.kit.appearance,
    false, false, 1, f.save.exploration, undefined, 'legacy-gate-test', undefined, legacyLevel);
  const inheritedLimit = f.state.world.bossArena.x - 90;
  assert.equal(f.state.customLevel.authoredScene, undefined);
  assert.equal(f.state.boss.active, false);
  f.input.keyboardHeld.add('right');
  for (let tick = 0; tick < 30 * 60; tick++) frame(f, [], 1 / 60);
  f.input.keyboardHeld.clear();
  assert.equal(f.state.player.x, inheritedLimit);
  assert.equal(f.state.boss.active, false);
  assert.equal(f.state.player.health, f.state.player.maxHealth);
});

test('leap bounds and the rendered host barrier exclude authored scenes while retaining legacy gate states', () => {
  const authored = fixture('AME-A-M01');
  const fullWidth = authored.state.world.width - authored.state.player.width;
  assert.equal(r.currentPredatorLeapWorld(authored.state).maxX, fullWidth);
  assert.equal(r.currentPredatorLeapWorld(authored.state).platforms, authored.state.world.platforms);
  const save = r.defaultSave('2026-12-09T12:00:00.000Z');
  const legacy = r.makeGameState(r.MISSION_BY_ID['desert-sandmaw'], save.loadout, save.inventory,
    'hunter', save.appearance, false, false, 1, save.exploration);
  assert.equal(legacy.boss.active, false);
  assert.equal(r.currentPredatorLeapWorld(legacy).maxX,
    Math.min(legacy.world.width - legacy.player.width, legacy.world.bossArena.x - 90));
  for (const opened of [{ ...legacy, phase: 'extraction' }, { ...legacy, boss: { ...legacy.boss, active: true } }])
    assert.equal(r.currentPredatorLeapWorld(opened).maxX, legacy.world.width - legacy.player.width);

  // Execute the actual, isolated paint block; no replica of its visibility condition.
  const rectangle = source.indexOf('state.world.bossArena.x - 35');
  const start = source.lastIndexOf('  if (', rectangle);
  const end = source.indexOf('\n  }', rectangle) + '\n  }'.length;
  assert.ok(rectangle > start && end > rectangle);
  const paint = new Function('state', 'mission', 'palette', 'context', source.slice(start, end));
  const visible = (state, mission = r.MISSION_BY_ID['desert-sandmaw']) => {
    const calls = [];
    const context = { save() {}, restore() {}, setLineDash() {},
      fillRect(...rect) { calls.push(rect); }, strokeRect() {} };
    paint(state, mission, { danger: '#ff0000' }, context); return calls.length;
  };
  assert.equal(visible(authored.state, authored.mission), 0);
  assert.equal(visible(legacy), 1);
  assert.equal(visible({ ...legacy, phase: 'extraction' }), 0);
  assert.equal(visible({ ...legacy, boss: { ...legacy.boss, active: true } }), 0);
});

test('interaction requires actual support, range, command and ordered prerequisite', () => {
  const scene = singleScene('interact');
  const start = r.createHuntAuthoredRuntimeV1();
  for (const [command, overrides] of [['tick', {}], ['scan', {}], ['interact', { player: { x: 800, y: 508, width: 60, height: 116, grounded: true, health: 100 } }],
    ['interact', { player: { x: 90, y: 100, width: 60, height: 116, grounded: true, health: 100 } }],
    ['interact', { player: { x: 90, y: 508, width: 60, height: 116, grounded: false, health: 100 } }]]) {
    assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(), overrides), .02, command).completedObjectiveIds.length, 0);
  }
  scene.objectives[0].requires = ['preceding-step'];
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene), .02, 'interact').completedObjectiveIds.length, 0);
  const step = r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(['preceding-step'])), .02, 'interact');
  assert.deepEqual(plain(step.completedObjectiveIds), ['test-step']);
  assert.equal(start.completedSiteIds.length, 0, 'pure helper never mutates prior state');
});

test('one input cannot operate multiple overlapping mechanisms, and any-route semantics are explicit', () => {
  const scene = singleScene('interact');
  scene.objectives[0].sites.push({ ...scene.objectives[0].sites[0], id: 'site-b' });
  const first = r.stepHuntAuthoredObjectivesV1(scene, r.createHuntAuthoredRuntimeV1(), observed(scene), 0, 'interact');
  assert.equal(first.newlyCompletedSiteIds.length, 1);
  assert.equal(first.completedObjectiveIds.length, 0);
  const second = r.stepHuntAuthoredObjectivesV1(scene, first.runtime, observed(scene), 0, 'interact');
  assert.deepEqual(plain(second.completedObjectiveIds), ['test-step']);
  scene.objectives[0].sitePolicy = 'any';
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, r.createHuntAuthoredRuntimeV1(), observed(scene), 0, 'interact').completedObjectiveIds.length, 1);
});

test('hold progress uses elapsed frames, resets on exit or a live threat, and cannot skip time', () => {
  const scene = singleScene('hold', { clearRadius: 180 });
  let state = r.createHuntAuthoredRuntimeV1();
  state = r.stepHuntAuthoredObjectivesV1(scene, state, observed(scene), 99).runtime;
  assert.equal(state.heldSeconds['site-a'], .1);
  state = r.stepHuntAuthoredObjectivesV1(scene, state, observed(scene, new Set(), { actors: [
    { id: 'hostile', x: 130, y: 482, width: 66, height: 142, alive: true, active: true },
  ] }), .1).runtime;
  assert.equal(state.heldSeconds['site-a'], 0);
  for (let i = 0; i < 4; i++) state = r.stepHuntAuthoredObjectivesV1(scene, state, observed(scene), .1).runtime;
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, state, observed(scene), .1).completedObjectiveIds.length, 1);
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, state, observed(scene, new Set(), { paused: true }), .1).completedObjectiveIds.length, 0);
});

test('missing, inactive and living targets never prove a defeat; escort requires its actual completed state', () => {
  const scene = singleScene('defeat', { sites: [], targetActorIds: ['guard'] });
  const start = r.createHuntAuthoredRuntimeV1();
  for (const actors of [[], [{ id: 'guard', alive: true, active: true }], [{ id: 'guard', alive: false, active: false }]])
    assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(), { actors }), .02).completedObjectiveIds.length, 0);
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(), { actors: [{ id: 'guard', alive: false, active: true }] }), .02).completedObjectiveIds.length, 1);
  scene.objectives[0].action = 'escort';
  for (const escortPhase of [undefined, 'moving', 'failed'])
    assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(), { escortPhase }), .02).completedObjectiveIds.length, 0);
  assert.equal(r.stepHuntAuthoredObjectivesV1(scene, start, observed(scene, new Set(), { escortPhase: 'complete' }), .02).completedObjectiveIds.length, 1);
});

test('validator rejects neutral kill targets, activation deadlocks, absent gates and invented escorts', () => {
  const h = r.createAmengiNativeHuntV1('AME-P-M03');
  const modified = plain(h.level);
  const neutral = modified.authoredScene.actors.find(a => a.disposition === 'neutral');
  modified.authoredScene.objectives[2].targetActorIds.push(neutral.id);
  assert.match(r.validateHuntCustomLevelV1(modified).join(';'), /neutral/);
  const deadlock = plain(r.createAmengiNativeHuntV1('AME-P-M01').level);
  deadlock.authoredScene.actors[0].enabledAfter = deadlock.authoredScene.objectives[1].id;
  assert.match(r.validateHuntCustomLevelV1(deadlock).join(';'), /cannot activate/);
  const gate = plain(h.level);
  gate.authoredScene.objectives[0].sites[0].opensGateIds = ['invented-gate'];
  assert.match(r.validateHuntCustomLevelV1(gate).join(';'), /absent gate/);
  const convoy = plain(r.createAmengiNativeHuntV1('AME-P-M04').level);
  delete convoy.escort;
  assert.match(r.validateHuntCustomLevelV1(convoy).join(';'), /real convoy/);
});

test('authored source identity remains exact and neutral people stay outside all combat targets', () => {
  const f = fixture('AME-P-M03');
  assert.equal(f.state.insertion.patrolIds.length, 0);
  assert.equal(f.state.enemies.length, f.level.authoredScene.actors.filter(a => a.disposition === 'hostile').length);
  assert.ok(f.state.enemies.every(e => /^AME-[PI]/.test(e.authoredRosterIdV1)));
  assert.ok(f.state.enemies.every(e => e.authoredRosterIdV1 !== 'AME-P07'));
  assert.equal(f.state.boss.active, false);
  const before = f.state.huntRites.corpses.length;
  kill(f, f.state.enemies[0]);
  assert.equal(f.state.huntRites.corpses.length, before);
  assert.equal(f.state.regularTrophyDrops.length, 0);
  assert.equal(f.state.trophyClaim, null);
  assert.equal(f.state.honor, 0);
  const signature = r.enemyVisionSignature(f.state.enemies[1], f.state.elapsed);
  assert.equal(signature.predtech, 0);
  assert.ok(!['human', 'yautja'].includes(signature.material));
});

test('real deaths unlock only the named objective; dormant actors activate after the observed operation', () => {
  const f = fixture();
  const scene = f.level.authoredScene;
  assert.equal(f.state.enemies.filter(e => e.active).length, 2);
  r.stepAuthoredHuntV1(f.state, f.mission, .02);
  assert.equal(f.state.completedObjectives.size, 0);
  kill(f, f.state.enemies[0]); kill(f, f.state.enemies[1]);
  r.stepAuthoredHuntV1(f.state, f.mission, .02);
  assert.deepEqual([...f.state.completedObjectives], [scene.objectives[0].id]);
  const post = scene.objectives[1].sites[0]; at(f, post.x, post.y);
  r.interact(f.state, f.mission, f.kit.appearance);
  assert.ok(f.state.completedObjectives.has(scene.objectives[1].id));
  for (const site of scene.objectives[2].sites) {
    at(f, site.x, site.y); f.state.player.scanCooldown = 0; r.playerScan(f.state, f.mission);
  }
  assert.ok(f.state.completedObjectives.has(scene.objectives[2].id));
  assert.equal(f.state.enemies.filter(e => e.active).length, 4);
  assert.ok(f.state.enemies.slice(2).every(e => e.alive));
  assert.equal(f.state.phase, 'target');
});

test('memory controls block camouflage, equipped vision and modern grappling without consuming resources', () => {
  const f = fixture('AME-A-M01');
  const energy = f.state.player.energy;
  frame(f, ['cloak', 'vision']);
  assert.equal(f.state.player.cloaked, false);
  assert.equal(r.getSessionVisionMode(f.state), 'normal');
  assert.ok(f.state.player.energy >= energy);
  const modernLoadout = { ...f.kit.loadout, weaponIds: ['grappling-hook', 'hook'] };
  const before = f.state.projectiles.length;
  f.state.player.activeWeaponSlot = 0;
  r.playerWeapon(f.state, f.mission, modernLoadout, f.kit.inventory);
  assert.equal(f.state.projectiles.length, before);
  assert.match(f.state.message, /grappin/i);
  assert.deepEqual(plain(r.validateHuntCustomRestrictionsV1(f.level.restrictions)), []);
  assert.match(r.orderHuntRetreatV1(f.state), /souvenir/);
  assert.equal(f.state.dropShip, null);
});

test('authored boss attacks are telegraphed physical strikes, never the host Sandmaw mechanic', () => {
  const f = fixture('AME-A-M08'), boss = f.state.boss;
  boss.active = true; boss.attackCooldown = 0; boss.facing = -1;
  at(f, boss.x - 55);
  f.state.world.covers = [];
  const mechanics = plain(f.state.bossMechanics);
  const initialHealth = f.state.player.health;
  r.updateBoss(f.state, f.mission, 'hunter', .02);
  assert.ok(boss.telegraph > .5);
  assert.match(boss.pendingAttackId, /boss-sweep$/);
  assert.equal(f.state.player.health, initialHealth);
  for (let i = 0; i < 60; i++) { f.state.elapsed += .02; r.updateBoss(f.state, f.mission, 'hunter', .02); }
  assert.ok(f.state.player.health < initialHealth);
  assert.deepEqual(plain(f.state.bossMechanics), mechanics);
  assert.equal(f.state.bossThermalVisibility, 1);
  assert.equal(f.state.projectiles.length, 0);
  assert.ok(!/sable|enfoui|sandmaw/i.test(f.state.message ?? ''));
});

test('ancestral memory grants no modern Medicomp and rejects a care command without pretending ancient treatment', () => {
  const f = fixture('AME-A-M01');
  assert.equal(f.level.restrictions.medicomp, false);
  assert.equal(f.state.player.medicomps, 0);
  f.state.player.health -= 40;
  const health = f.state.player.health;
  r.playerHeal(f.state, false);
  assert.equal(f.state.player.health, health);
  assert.ok(!f.state.player.medicompTreatment);
  assert.match(f.state.message, /Medicomp.*souvenir/);
  const present = fixture();
  assert.ok(present.state.player.medicomps > 0);
});

test('upper-gallery combatants fall onto real supports when displaced off their ledge', () => {
  const f = fixture('AME-P-M05');
  const enemy = f.state.enemies.find(e => e.y + e.height < 300);
  enemy.x = 2250; enemy.knockbackRestY = enemy.y;
  const startY = enemy.y;
  for (let i = 0; i < 30; i++) { f.state.elapsed += .02; r.updateRegularEnemy(f.state, enemy, f.mission, .02); }
  assert.ok(enemy.y > startY + 100, 'an unsupported enemy must not float at the gallery height');
  assert.ok(enemy.y + enemy.height <= f.state.world.floorY);
});

test('closing a memory needs every physical objective and a grounded interaction at the exit', () => {
  const f = fixture('AME-A-M01'), scene = f.level.authoredScene;
  at(f, f.state.world.extraction.x);
  r.interact(f.state, f.mission, f.kit.appearance);
  assert.ok(!f.state.authoredMemoryExitRequestedV1);
  for (const objective of scene.objectives) {
    for (const enemy of f.state.enemies.filter(e => e.active && e.alive)) kill(f, enemy);
    for (const site of objective.sites) {
      at(f, site.x, site.y);
      if (objective.action === 'hold') for (let i = 0; i < 110; i++) r.stepAuthoredHuntV1(f.state, f.mission, .05);
      else r.stepAuthoredHuntV1(f.state, f.mission, .02, objective.action === 'scan' ? 'scan' : 'interact');
    }
  }
  assert.equal(f.state.phase, 'extraction');
  assert.equal(f.state.dropShip, null);
  assert.ok(!f.state.completedObjectives.has(scene.extractionObjectiveId));
  at(f, f.state.world.extraction.x, f.state.world.floorY - 100);
  r.interact(f.state, f.mission, f.kit.appearance);
  assert.ok(!f.state.authoredMemoryExitRequestedV1);
  at(f, f.state.world.extraction.x);
  let result = null;
  frame(f, ['interact'], .02, report => { result = report; });
  assert.equal(result?.outcome, 'success');
  assert.ok(result.completedObjectiveIds.includes(scene.extractionObjectiveId));
  assert.equal(f.state.phase, 'finished');
  assert.ok(result.trophyClaim == null);
});

test('failed cargo produces failure, never an escort success', () => {
  const f = fixture('AME-P-M04');
  r.stepHuntCustomExtensionsV1(f.state, f.mission, .02, f.state.boss.x);
  assert.ok(f.state.customRuntimeV1?.escort);
  f.state.customRuntimeV1.escort.phase = 'failed';
  r.stepAuthoredHuntV1(f.state, f.mission, .02);
  assert.equal(f.state.phase, 'dead');
  assert.equal(f.state.player.health, 0);
  const result = r.resultFor(f.state, f.mission, 'hunter', 'failed');
  assert.ok(!result.completedObjectiveIds.includes(f.level.authoredScene.extractionObjectiveId));
});

test('a present-day physical retreat boards the ship but does not award the mission extraction objective', () => {
  const f = fixture();
  const scene = f.level.authoredScene;
  assert.equal(r.orderHuntRetreatV1(f.state), null);
  at(f, f.state.world.extraction.x);
  let result = null;
  const finish = report => { result = report; };
  for (let i = 0; i < 80; i++) frame(f, [], .05, finish);
  assert.equal(f.state.dropShip.phase, 'hover');
  frame(f, ['interact'], .02, finish);
  assert.equal(f.state.dropShip.phase, 'boarding');
  for (let i = 0; i < 100 && !result; i++) frame(f, [], .05, finish);
  assert.equal(result?.outcome, 'abandoned');
  assert.ok(!result.completedObjectiveIds.includes(scene.extractionObjectiveId));
  assert.ok(result.trophyClaim == null);
});

test('authored reload is explicitly restart-only, while legacy snapshots still deserialize', () => {
  const f = fixture();
  assert.equal(f.state.checkpointPositions.length, 0);
  assert.equal(r.persistencePayloadFor(f.state), null);
  const snapshot = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state), 0, f.level);
  assert.equal(r.deserializeActiveHuntCheckpoint(snapshot, f.level), null);
  const save = r.defaultSave('2026-12-09T12:00:00.000Z'), mission = r.MISSION_BY_ID['desert-sandmaw'];
  const legacy = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, 1, save.exploration);
  const oldSnapshot = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(legacy), 0);
  assert.ok(r.deserializeActiveHuntCheckpoint(oldSnapshot));
  const restarted = fixture();
  assert.equal(restarted.state.authoredRuntimeV1.completedSiteIds.length, 0);
  assert.equal(restarted.state.completedObjectives.size, 0);
  assert.ok(restarted.state.enemies.slice(0, 2).every(e => e.alive && e.active));
});

test('read-only diagnostics use exact named actors and authored state without a victory command', () => {
  const f = fixture('AME-P-M03');
  const ui = r.snapshot(f.state, f.mission).authoredV1;
  assert.equal(ui.missionKey, f.missionKey);
  assert.equal(ui.objectiveId, f.level.authoredScene.objectives[0].id);
  assert.ok(ui.actors.some(a => a.rosterId === 'AME-P07' && a.disposition === 'neutral' && a.health === null));
  assert.ok(ui.sites.every(site => Number.isFinite(site.x) && Number.isFinite(site.y) && site.radius > 0));
  assert.equal(ui.completedIds.length, 0);
  ui.completedIds.push('fake-completion');
  assert.equal(f.state.completedObjectives.size, 0);
});

test('attack source poses follow actual telegraph and execution; feet and body scale stay anchored', () => {
  const sprite = { src: '/game/test.webp', width: 100, height: 200, facing: 1,
    bounds: { x: 10, y: 20, width: 80, height: 160 }, pivot: { x: 50, y: 180 }, referenceBodyHeight: 140 };
  const actor = { sprite, attackSprites: { telegraph: { ...sprite, src: '/game/windup.webp' }, impact: { ...sprite, src: '/game/impact.webp' } } };
  assert.equal(r.authoredActorSpriteV1(actor, { alive: true, telegraph: 1 }, 4).src, '/game/windup.webp');
  assert.equal(r.authoredActorSpriteV1(actor, { alive: true, telegraph: 0, authoredAttackAtV1: 4 }, 4.1).src, '/game/impact.webp');
  assert.equal(r.authoredActorSpriteV1(actor, { alive: true, telegraph: 0, authoredAttackAtV1: 4 }, 5).src, sprite.src);
  assert.equal(r.authoredActorSpriteV1(actor, { alive: false, telegraph: 1, authoredAttackAtV1: 4 }, 4.1).src, sprite.src);
  const calls = [];
  const context = { save() {}, restore() {}, translate(...v) { calls.push(['translate', ...v]); }, scale(...v) { calls.push(['scale', ...v]); },
    globalAlpha: 1, drawImage(...v) { calls.push(['draw', ...v.slice(1)]); } };
  assert.equal(r.drawHuntAuthoredSpriteV1(context, sprite, { naturalWidth: 100, naturalHeight: 200 }, 500, 624, 140, -1), true);
  assert.deepEqual(calls, [['translate', 500, 624], ['scale', -1, 1], ['draw', 10, 20, 80, 160, -40, -160, 80, 160]]);
});
