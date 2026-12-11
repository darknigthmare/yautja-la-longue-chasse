import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const built = await build({ stdin: { contents: `
export { anatomyPartV112 } from './systems/anatomyHarvestV112';
export { describeHuntFieldWorkV281, solveHuntFieldWorkRigV281 } from './systems/huntFieldworkPresentationV281';
export { selectHuntRiteTechniqueV281 } from './systems/huntRiteMethodsV281';
export { solveHunterRig, HUNTER_RIG_CANVAS } from './hunterRig';
export { withSkinnerTrophyPresentationV1, skinnerTrophyPresentationV1,
  drawSkinnerFaceInHandV1, isSkinnerVariantV1, SKINNER_TROPHY_ART_V1 } from './systems/skinnerTrophyPresentationV1';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
function evaluate(bundle) {
  const mod = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
    document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
    navigator: { getGamepads: () => [] } });
  return mod.exports;
}
const r = evaluate(built);
let runtimePromise;
// Exercise the real Canvas entry points, separately from the pure unit tests.
// No alternate gameplay implementation or test-only production branch.
function runtime() {
  return runtimePromise ??= (async () => {
    const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
    const source = await readFile(canvasUrl, 'utf8');
    const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, currentHuntFieldWorkV112,
  drawHarvestedSkullInHandV270, createEmptyHunterAssetBank, solvePlayerRigFrame };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { selectUserHunterVariant } from './userHunterVariants';
export { startHuntRiteV77, riteOperationSecondsV77 } from './systems/ritesOfHuntV77';`,
      resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
      bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
      loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
    return evaluate(bundle);
  })();
}
const plain = value => JSON.parse(JSON.stringify(value));

function specimen(method = 'quick', progress = .83, suspended = false) {
  const player = { x: 100, y: 120, width: 42, height: 100, grounded: true, climbing: false };
  const techniqueV281 = r.selectHuntRiteTechniqueV281('run:body', 'flay', method);
  const work = r.describeHuntFieldWorkV281({ action: 'flay', elapsed: progress, duration: 1,
    player, corpse: { x: 150, y: 220, width: 40, height: 70 } }, { methodV281: method, techniqueV281 });
  const input = {
    actorVariantId: 'spiderman-skinner', player,
    operation: { corpseId: 'body', action: 'flay', methodV281: method, techniqueV281 },
    corpse: { id: 'body', sourceEnemyId: 'colonial-marine', kind: 'human', erased: false,
      supportId: suspended ? 'real-support' : null },
    source: { id: 'body', archetype: 'colonial-marine', alive: false, active: true, health: 0 },
    bloodProfileId: 'human', reducedGore: false, reducedMotion: false,
  };
  return { work, input };
}
function recorder() {
  const calls = [], stack = [];
  const state = { globalAlpha: .65 };
  const context = new Proxy({ canvas: { width: 800, height: 600 },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    save() { stack.push(state.globalAlpha); },
    restore() { assert.ok(stack.length); state.globalAlpha = stack.pop(); },
    measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, {
    get(target, prop) { return prop in target ? target[prop] : prop in state ? state[prop] : (...args) => calls.push([prop, ...args]); },
    set(_target, prop, value) { state[prop] = value; return true; },
  });
  return { context, calls, state, depth: () => stack.length };
}

test('only the two explicit Skinner variants and a matched admitted human corpse receive the new presentation', () => {
  for (const id of ['spiderman-skinner', 'spiderman-skinner-rat-outfit']) assert.equal(r.isSkinnerVariantV1(id), true);
  for (const id of ['spiderman-hunter-01', 'bad-blood', null, { variantId: 'spiderman-skinner' }]) assert.equal(r.isSkinnerVariantV1(id), false);
  const { work, input } = specimen();
  const rejected = [
    { ...input, actorVariantId: 'spiderman-hunter-01' },
    { ...input, operation: null },
    { ...input, operation: { ...input.operation, corpseId: 'other' } },
    { ...input, corpse: { ...input.corpse, claimedBy: 'other-hunter' } },
    { ...input, corpse: { ...input.corpse, kind: 'yautja' } },
    { ...input, corpse: { ...input.corpse, erased: true } },
    { ...input, source: { ...input.source, alive: true } },
    { ...input, source: { ...input.source, active: false } },
    { ...input, source: { ...input.source, health: 3 } },
    { ...input, source: { ...input.source, id: 'different-body' } },
    { ...input, source: { ...input.source, archetype: 'synthetic' } },
    { ...input, source: { ...input.source, authoredActorIdV1: 'not-human' } },
    { ...input, bloodProfileId: 'synthetic' },
    { ...input, player: { ...input.player, height: NaN } },
  ];
  for (const invalid of rejected) assert.equal(r.withSkinnerTrophyPresentationV1(work, invalid), work);
  const legacy = r.describeHuntFieldWorkV281({ action: 'flay', elapsed: .8, duration: 1, player: input.player,
    corpse: { x: 150, y: 220, width: 40, height: 70 } });
  assert.equal(r.withSkinnerTrophyPresentationV1(legacy, input), legacy, 'historical methodless work is not reinterpreted');
});

test('the existing quick/careful choice and real support select stable modes without touching their inputs or cuts', () => {
  for (const [method, suspended, expected] of [['quick', false, 'face'], ['careful', false, 'whole'],
    ['quick', true, 'suspended'], ['careful', true, 'suspended']]) {
    const { work, input } = specimen(method, .85, suspended);
    const before = plain({ work, input });
    const first = r.withSkinnerTrophyPresentationV1(work, input);
    const resumed = r.withSkinnerTrophyPresentationV1(plain(work), plain(input));
    assert.equal(first.skinnerTrophyV1.mode, expected);
    assert.deepEqual(plain(first), plain(resumed));
    assert.deepEqual(plain({ work, input }), before);
    for (const key of ['action', 'duration', 'elapsed', 'techniqueV281', 'methodV281', 'contact', 'cutIndex', 'cutProgress', 'releaseProgress']) {
      assert.equal(first[key], work[key], key);
    }
    assert.deepEqual(plain(first.incisionPoint), plain(work.incisionPoint));
    assert.equal(first.skinnerTrophyV1.faceInHand, method === 'quick');
  }
  assert.equal(r.anatomyPartV112('colonial-marine', 'harvest-hide'), null, 'presentation adds no human-hide specimen');
});

test('the existing release boundary gates the held face and rig solves preserve both soles', () => {
  const initial = specimen();
  const boundary = initial.work.releaseProgress;
  for (const offset of [-1e-5, 1e-5, .15]) {
    const { work, input } = specimen('quick', boundary + offset);
    const shown = r.withSkinnerTrophyPresentationV1(work, input);
    assert.equal(shown.skinnerTrophyV1.faceInHand, offset > 0);
    const rigInput = { pose: 'idle', phase: 0, facing: work.facing, worldX: 0, worldY: 0, scale: .25 };
    const standing = r.solveHunterRig(rigInput);
    const frame = r.solveHuntFieldWorkRigV281(rigInput, shown);
    for (const foot of ['footFront', 'footBack']) {
      assert.ok(Math.hypot(frame.bones[foot].e - standing.bones[foot].e,
        frame.bones[foot].f - standing.bones[foot].f) < 1e-6, foot);
    }
  }
});

test('gore reduction or missing art keeps an opaque prop and never samples anatomical artwork', () => {
  const { work, input } = specimen();
  const frame = r.solveHunterRig({ pose: 'idle', phase: 0, facing: 1, worldX: 0, worldY: 0, scale: .25 });
  const image = { naturalWidth: 100, naturalHeight: 140, src: 'human-face-only' };
  for (const reducedGore of [false, true]) for (const missing of [false, true]) {
    const shown = r.withSkinnerTrophyPresentationV1(work, { ...input, reducedGore });
    const record = recorder();
    assert.equal(r.drawSkinnerFaceInHandV1(record.context, missing ? null : { image }, shown, frame), true);
    assert.equal(record.calls.filter(call => call[0] === 'drawImage').length, !reducedGore && !missing ? 1 : 0);
    assert.equal(record.depth(), 0); assert.equal(record.state.globalAlpha, .65);
  }
  const shown = r.withSkinnerTrophyPresentationV1(work, input), record = recorder();
  r.drawSkinnerFaceInHandV1(record.context, { image }, shown, frame, { reducedGore: true });
  assert.equal(record.calls.some(call => call[0] === 'drawImage'), false, 'live preference overrides an earlier work description');
});

test('reduced motion removes display sway and the whole/suspended modes do not invent a full hide image', () => {
  const { work, input } = specimen();
  const reduced = r.withSkinnerTrophyPresentationV1(work, { ...input, reducedMotion: true });
  assert.equal(reduced.skinnerTrophyV1.rotation, work.facing * (reduced.skinnerTrophyV1.variation === 0 ? -.08 : .10));
  for (const suspended of [false, true]) {
    const sample = specimen('careful', .9, suspended);
    const shown = r.withSkinnerTrophyPresentationV1(sample.work, sample.input);
    const record = recorder();
    const frame = r.solveHunterRig({ pose: 'idle', phase: 0, facing: 1, worldX: 0, worldY: 0, scale: .25 });
    assert.equal(r.drawSkinnerFaceInHandV1(record.context, null, shown, frame), false);
    assert.equal(record.calls.length, 0);
  }
});

async function runtimeFixture(method) {
  const api = await runtime();
  const save = api.defaultSave('2026-12-11T12:00:00.000Z');
  save.inventory.fieldToolIds = ['flaying-tool'];
  save.appearance = api.selectUserHunterVariant(save.appearance, 'spiderman-skinner');
  assert.equal(save.appearance.userVariant?.variantId, 'spiderman-skinner');
  const mission = api.MISSION_BY_ID['jungle-vey'];
  const state = api.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  const enemy = api.makeEnemy('body', 'colonial-marine', mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies = [enemy]; state.elapsed = 1; state.phase = 'tracking';
  api.damageEnemy(state, mission, enemy, 80, 'melee');
  const start = api.startHuntRiteV77(state.huntRites, 'body', 'flay', api.riteContextV77(state), { methodV281: method });
  assert.equal(start.accepted, true, start.message);
  state.huntRites = start.state; state.riteOperationDamageStart = state.damageTaken;
  return { api, state, save, mission, enemy };
}

test('actual Canvas entry points present the quick face, honor live gore reduction and stop on interruption', async () => {
  const { api, state } = await runtimeFixture('quick');
  const baseDuration = api.riteOperationSecondsV77('flay', 'colonial-marine');
  state.huntRites.operation.elapsed = .83 * baseDuration;
  const before = plain(state.huntRites);
  const work = api.currentHuntFieldWorkV112(state);
  assert.equal(work.skinnerTrophyV1.mode, 'face');
  assert.deepEqual(plain(state.huntRites), before, 'reading a pose grants nothing');
  const assets = api.createEmptyHunterAssetBank();
  assets.skinnerHumanFaceV1 = { naturalWidth: 1199, naturalHeight: 1312, src: 'human-face-only' };
  const frame = api.solvePlayerRigFrame(state);
  for (const reducedGore of [false, true]) {
    state.reducedGore = reducedGore;
    const record = recorder();
    assert.equal(api.drawHarvestedSkullInHandV270(record.context, state, assets, frame, work), true);
    assert.equal(record.calls.some(call => call[0] === 'drawImage' && call[1].src === 'human-face-only'), !reducedGore);
    assert.equal(record.depth(), 0);
  }
  state.huntRites.operation = null;
  assert.equal(api.currentHuntFieldWorkV112(state), null);
  const record = recorder();
  assert.equal(api.drawHarvestedSkullInHandV270(record.context, state, assets, frame, work), false);
  assert.equal(record.calls.length, 0);
  assert.equal(state.huntRites.specimensV112.length, 0);
});

test('completing either actual method keeps the single existing flay receipt and no extra specimen', async () => {
  for (const method of ['quick', 'careful']) {
    const { api, state } = await runtimeFixture(method);
    const before = plain({ honor: state.honor, drops: state.regularTrophyDrops });
    for (let step = 0; step < 500 && state.huntRites.operation; step++) {
      state.elapsed += .025; api.updateHuntRitesV77(state, .025);
    }
    assert.equal(state.huntRites.operation, null);
    assert.equal(state.huntRites.corpses[0].flayed, true);
    assert.equal(state.huntRites.completedEventIds.filter(id => id === 'flay:body').length, 1);
    assert.equal(state.huntRites.specimensV112.length, 0);
    assert.deepEqual(plain({ honor: state.honor, drops: state.regularTrophyDrops }), before);
  }
});
