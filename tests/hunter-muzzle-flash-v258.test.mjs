import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = readFileSync(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const bundle = await build({ stdin: { resolveDir: root + '/app/game', loader: 'tsx', contents: source + `
  export { makeGameState, playerWeapon, hunterWeaponProjectileOrigin, solvePlayerRigFrame,
    drawHunterProjectilePayloadV276, drawHunterLayered, createEmptyHunterAssetBank };
  export * from './hunterMuzzleFlashV258';
  export * from './hunterRig';
  export * from './producedArsenal';
  export * from './visionCanvas';
  export { getVisionResponse } from './visionMaterials';
  export { defaultSave } from './save';
  export { MISSION_BY_ID } from './data';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
  loader: { '.module.css': 'empty' }, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports, spec = m.HUNTER_MUZZLE_FLASH_V258;
const save = m.defaultSave('2026-12-10T09:00:00.000Z');
const appearance = { ...save.appearance, producedArsenalSelections: { 'plasma-caster': spec.modelId } };

test('Jungle muzzle lies on the retained barrel and native source image is unchanged', async () => {
  const barrel = m.producedArsenalVisualFor(appearance, 'plasma-caster');
  assert.deepEqual(barrel.muzzle, spec.barrel.muzzle);
  const bytes = readPublicAssetV252(root, barrel.src);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), spec.barrel.sha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const point = barrel.muzzle;
  assert.ok(data[(point.y * info.width + point.x) * 4 + 3] >= 128);
  for (const facing of [-1, 1]) for (const angle of [-.6, 0, .6]) {
    const frame = m.solveHunterRig({ pose: 'idle', facing, aimAngle: angle });
    const cannon = m.relativeBoneMatrix(frame, m.solveHunterRig({ pose: 'idle', phase: 0, facing: 1 }), 'casterCannon');
    const expected = m.transformPoint(m.multiplyAffine(cannon, m.producedArsenalRigPlacement(barrel).sourceToRig), barrel.muzzle);
    assert.deepEqual(m.hunterWeaponProjectileOrigin(frame, 'plasma-caster', angle, appearance), expected);
  }
});

test('successful native shot starts one muzzle flash; refusal and new/reloaded owner do not', () => {
  const mission = m.MISSION_BY_ID['jungle-vey'];
  const loadout = { ...save.loadout, weaponIds: ['plasma-caster', 'wristblades'] };
  const state = m.makeGameState(mission, loadout, save.inventory, 'hunter', appearance, false, false, 0, save.exploration);
  state.elapsed = 10; state.phase = 'tracking'; state.player.activeWeaponSlot = 0;
  state.player.aimAngle = 0; state.player.aiming = true; state.player.weaponCooldown = 0;
  state.player.energy = 100; state.player.stamina = 100;
  assert.equal(m.hunterMuzzleFlashSampleV258(state, 10, appearance, loadout.weaponIds), null);
  m.playerWeapon(state, mission, loadout, save.inventory, appearance);
  assert.equal(state.projectiles.length, 1, 'real shot accepted');
  assert.ok(m.hunterMuzzleFlashSampleV258(state, 10, appearance, loadout.weaponIds));
  assert.deepEqual(m.hunterMuzzleFlashSampleV258(state, 10.1, appearance, loadout.weaponIds),
    m.hunterMuzzleFlashSampleV258(state, 10.1, appearance, loadout.weaponIds), 'simulation pause');
  assert.equal(m.hunterMuzzleFlashSampleV258({}, 10.1, appearance, loadout.weaponIds), null, 'no replay on restored game');
  assert.equal(m.hunterMuzzleFlashSampleV258(state, 10.141, appearance, loadout.weaponIds), null);
  state.player.weaponCooldown = 1;
  m.playerWeapon(state, mission, loadout, save.inventory, appearance);
  assert.equal(state.projectiles.length, 1);
  assert.equal(m.hunterMuzzleFlashSampleV258(state, 10.15, appearance, loadout.weaponIds), null, 'refusal cannot create a new flash');
});

test('swapping, missing, expired and invalid models never borrow a City blast or replay an old shot', () => {
  const owner = {};
  m.recordHunterMuzzleFlashV258(owner, 2, 'plasma-caster', spec.modelId);
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, 2, appearance, []), null);
  m.recordHunterMuzzleFlashV258(owner, 2, 'plasma-caster', spec.modelId);
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, 2, save.appearance, ['plasma-caster']), null);
  for (const [time, weapon, model] of [[NaN, 'plasma-caster', spec.modelId], [2, 'rifle', spec.modelId], [2, 'plasma-caster', 'city']]) {
    m.recordHunterMuzzleFlashV258(owner, time, weapon, model);
    assert.equal(m.hunterMuzzleFlashSampleV258(owner, 2, appearance, ['plasma-caster']), null);
  }
  assert.equal(m.hunterEffectIsMuzzleV258('jungle-plasmacaster-blast'), true);
  assert.equal(m.hunterEffectIsMuzzleV258('city-plasmacaster-blast-effect'), false);
});

test('airborne projectile renderer does not draw the muzzle source', () => {
  const calls = [];
  const context = new Proxy({}, { get: (_, key) => (...args) => { calls.push([key, ...args]); return /^create\w+Gradient$/.test(key) ? { addColorStop() {} } : undefined; }, set: () => true });
  const fakeImage = { width: 724, height: 2172 };
  const state = { elapsed: 0, player: { height: 384 } };
  m.drawHunterProjectilePayloadV276(context, state, appearance,
    { hunterProducedArsenal: { 'jungle-plasmacaster-blast': fakeImage } },
    { weaponId: 'plasma-caster', weaponModelId: spec.modelId, x: 400, y: 120, velocityX: 500, velocityY: 0,
      hostile: false, radius: 5, color: '#bdf', spentPickup: false });
  assert.equal(calls.some(([name, image]) => name === 'drawImage' && image === fakeImage), false);
  assert.ok(calls.some(([name, x, y]) => name === 'arc' && x === 400 && y === 120));
});

function recordingCanvas(initialMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) {
  const stack = [], draws = [];
  const context = {
    canvas: { width: 900, height: 700 }, matrix: { ...initialMatrix }, globalAlpha: .64,
    globalCompositeOperation: 'source-over', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    shadowColor: 'transparent', fillStyle: '#fff', strokeStyle: '#fff', failDraw: false, draws, stack,
    save() { stack.push({ matrix: { ...this.matrix }, globalAlpha: this.globalAlpha }); },
    restore() { assert.ok(stack.length); Object.assign(this, stack.pop()); },
    getTransform() { return this.matrix; },
    transform(a, b, c, d, e, f) { this.matrix = m.multiplyAffine(this.matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.matrix = m.multiplyAffine(this.matrix, { a: 1, b: 0, c: 0, d: 1, e: x, f: y }); },
    scale(x, y) { this.matrix = m.multiplyAffine(this.matrix, { a: x, b: 0, c: 0, d: y, e: 0, f: 0 }); },
    rotate(a) { this.matrix = m.multiplyAffine(this.matrix,
      { a: Math.cos(a), b: Math.sin(a), c: -Math.sin(a), d: Math.cos(a), e: 0, f: 0 }); },
    drawImage(image, ...args) {
      draws.push({ image, args, matrix: { ...this.matrix }, alpha: this.globalAlpha,
        pixel: image.pixels ? Array.from(image.pixels.slice(0, 4)) : undefined });
      if (this.failDraw) throw new Error('test image draw failure');
    },
    measureText: () => ({ width: 100 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  return new Proxy(context, { get: (target, key) => key in target ? target[key] : () => {} });
}

function flashSample(at = .12) {
  const owner = {};
  m.recordHunterMuzzleFlashV258(owner, 0, 'plasma-caster', spec.modelId);
  return m.hunterMuzzleFlashSampleV258(owner, at, appearance, ['plasma-caster']);
}

function closePoint(actual, expected) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-8,
    `${JSON.stringify(actual)} does not match ${JSON.stringify(expected)}`);
}

test('flash pivot follows the exact mouth through camera matrices; reduced flashes preserve alpha and source geometry', () => {
  const sample = flashSample();
  const image = Object.freeze({ naturalWidth: sample.visual.width, naturalHeight: sample.visual.height });
  const camera = { a: 1.2, b: .1, c: -.2, d: .8, e: 9, f: -7 };
  const mouth = { x: 230, y: 170 };
  for (const angle of [-Math.PI, -.6, 0, .6, Math.PI]) for (const scale of [.6, 1, 1.8])
    for (const reduced of [false, true]) {
      const context = recordingCanvas(camera);
      assert.equal(m.drawHunterMuzzleFlashV258(context, sample, image, mouth, angle, scale, reduced), true);
      assert.equal(context.draws.length, 1);
      const draw = context.draws[0];
      assert.equal(draw.image, image);
      assert.deepEqual(draw.args, [0, 0, sample.visual.width, sample.visual.height]);
      closePoint(m.transformPoint(draw.matrix, spec.effect.pivot), m.transformPoint(camera, mouth));
      closePoint(m.transformPoint(draw.matrix,
        { x: spec.effect.pivot.x, y: spec.effect.pivot.y - sample.visual.bounds.height }),
      m.transformPoint(camera, { x: mouth.x + Math.cos(angle) * spec.effect.lengthRigPx * scale,
        y: mouth.y + Math.sin(angle) * spec.effect.lengthRigPx * scale }));
      assert.ok(Math.abs(draw.alpha - .64 * sample.opacity * (reduced ? .35 : 1)) < 1e-12);
      assert.equal(context.globalAlpha, .64);
      assert.deepEqual(context.matrix, camera);
      assert.equal(context.stack.length, 0);
    }
});

test('optional or invalid flash images do not corrupt the canvas; thrown drawing restores its matrix and alpha', () => {
  const sample = flashSample(), mouth = { x: 230, y: 170 };
  const image = { width: sample.visual.width, height: sample.visual.height };
  for (const [source, point, angle, scale] of [
    [undefined, mouth, 0, 1], [{ width: 1, height: 1 }, mouth, 0, 1],
    [image, { x: NaN, y: 1 }, 0, 1], [image, mouth, Infinity, 1],
    [image, mouth, 0, 0], [image, mouth, 0, -1], [image, mouth, 0, NaN],
  ]) {
    const context = recordingCanvas();
    assert.equal(m.drawHunterMuzzleFlashV258(context, sample, source, point, angle, scale), false);
    assert.equal(context.draws.length, 0);
    assert.equal(context.stack.length, 0);
    assert.equal(context.globalAlpha, .64);
  }
  const context = recordingCanvas(), before = { ...context.matrix };
  context.failDraw = true;
  assert.throws(() => m.drawHunterMuzzleFlashV258(context, sample, image, mouth, .6, 1), /test image draw failure/);
  assert.equal(context.globalAlpha, .64);
  assert.deepEqual(context.matrix, before);
  assert.equal(context.stack.length, 0);
});

test('the 140 ms simulation lifetime expires at its boundary and cannot resume after invalidation', () => {
  assert.equal(spec.durationSeconds, .14);
  const owner = {};
  m.recordHunterMuzzleFlashV258(owner, 0, 'plasma-caster', spec.modelId);
  assert.ok(m.hunterMuzzleFlashSampleV258(owner, .1399, appearance, ['plasma-caster']));
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, .14, appearance, ['plasma-caster']), null);
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, .1, appearance, ['plasma-caster']), null);
  m.recordHunterMuzzleFlashV258(owner, 0, 'plasma-caster', spec.modelId);
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, .1, appearance, ['plasma-caster'], false), null);
  assert.equal(m.hunterMuzzleFlashSampleV258(owner, .1, appearance, ['plasma-caster'], true), null);
});

test('the real actor draw finds a shot through its stable owner and follows the cannon after aiming stops', () => {
  const currentAppearance = { ...appearance, biomaskId: null, trophyAdornmentId: 'none' };
  const mission = m.MISSION_BY_ID['jungle-vey'];
  const loadout = { ...save.loadout, weaponIds: ['plasma-caster'], gearIds: [] };
  const sample = flashSample(0), image = { width: sample.visual.width, height: sample.visual.height };
  for (const facing of [-1, 1]) {
    const owner = m.makeGameState(mission, loadout, save.inventory, 'hunter', currentAppearance, false, false, 0, save.exploration);
    owner.phase = 'tracking'; owner.elapsed = 10;
    Object.assign(owner.player, { facing, grounded: true, maskOn: false, aiming: true,
      aimAngle: facing > 0 ? .4 : Math.PI - .4, energy: 100, stamina: 100, weaponCooldown: 0, activeWeaponSlot: 0 });
    m.playerWeapon(owner, mission, loadout, save.inventory, currentAppearance);
    assert.equal(owner.projectiles.length, 1);
    // Mounted drawing uses a new view object with corrected rider coordinates,
    // while the actual fired event belongs to the stable simulation owner.
    const view = { ...owner, player: { ...owner.player, aiming: false, x: owner.player.x + 180, y: owner.player.y - 20 } };
    const assets = m.createEmptyHunterAssetBank(); assets.hunterProducedArsenal[spec.effect.assetId] = image;
    const rig = m.solvePlayerRigFrame(view, view.player, undefined, undefined, currentAppearance);
    const cannon = m.relativeBoneMatrix(rig, m.solveHunterRig({ pose: 'idle', phase: 0, facing: 1 }), 'casterCannon');
    const mouth = m.hunterWeaponProjectileOrigin(rig, 'plasma-caster', view.player.aimAngle, currentAppearance);
    const context = recordingCanvas();
    m.drawHunterLayered(context, view, loadout, currentAppearance, assets, .37, false, undefined, undefined, owner);
    const draw = context.draws.find(draw => draw.image === image);
    assert.ok(draw, 'the cloned view still displays the original owner’s fired event');
    closePoint(m.transformPoint(draw.matrix, spec.effect.pivot), mouth);
    const tip = m.transformPoint(draw.matrix, { x: spec.effect.pivot.x, y: spec.effect.pivot.y - sample.visual.bounds.height });
    const length = Math.hypot(tip.x - mouth.x, tip.y - mouth.y), cannonScale = Math.hypot(cannon.a, cannon.b);
    closePoint({ x: (tip.x - mouth.x) / length, y: (tip.y - mouth.y) / length },
      { x: cannon.a / cannonScale, y: cannon.b / cannonScale });
    assert.ok(Math.abs(Math.atan2(cannon.b, cannon.a) - view.player.aimAngle) > .1,
      'the scenario distinguishes the animated cannon from stale aim input');
    assert.equal(context.globalAlpha, .64); assert.equal(context.stack.length, 0);
    const independent = recordingCanvas();
    m.drawHunterLayered(independent, view, loadout, currentAppearance, assets, .37, false);
    assert.equal(independent.draws.some(draw => draw.image === image), false, 'a different owner cannot borrow the shot');
  }
});

test('all spectral modes sample the plasma signature and restore the surrounding material with source alpha intact', () => {
  const previousDocument = globalThis.document;
  // Only the raster surface is simulated. The production vision adapter,
  // signature scope, density calculation and pixel conversion all execute.
  globalThis.document = { createElement(name) {
    assert.equal(name, 'canvas');
    const canvas = { width: 0, height: 0 };
    const context = { clearRect() {}, drawImage() {},
      getImageData(_x, _y, width, height) {
        const data = new Uint8ClampedArray(width * height * 4);
        for (let p = 0; p < data.length; p += 4) data.set([60, 90, 120, 173], p);
        return { data, width, height };
      },
      putImageData(image) { canvas.pixels = image.data; },
    };
    canvas.getContext = () => context;
    return canvas;
  } };
  try {
    const sample = flashSample();
    const image = { width: sample.visual.width, height: sample.visual.height };
    const luminance = ((60 * 54 + 90 * 183 + 120 * 19) >> 8) / 255;
    const enclosing = { material: 'metal', heat: .1, electrical: .1, predtech: 0 };
    const plasma = { material: 'plasma', heat: .98, electrical: .95, predtech: 1 };
    for (const mode of ['thermal', 'electro', 'predtech']) {
      const raw = recordingCanvas(), context = m.createVisionCanvasContext(raw, mode);
      m.withVisionSignature(context, enclosing, () => {
        assert.equal(m.drawHunterMuzzleFlashV258(context, sample, image, { x: 200, y: 200 }, 0, 1), true);
        context.drawImage(image, 0, 0, 95, 95);
      });
      assert.equal(raw.draws.length, 2);
      assert.deepEqual(raw.draws[0].pixel, [...m.getVisionResponse(mode, plasma, luminance), 173]);
      assert.deepEqual(raw.draws[1].pixel, [...m.getVisionResponse(mode, enclosing, luminance), 173]);
      assert.notDeepEqual(raw.draws[0].pixel, raw.draws[1].pixel);
      assert.equal(raw.globalAlpha, .64);
      assert.equal(raw.stack.length, 0);
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
