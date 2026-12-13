import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import {
  BIOMASK_SFX_SYNTH_V1, biomaskLifecycleSfxV1, sampleBiomaskPresentationV1,
  solveBiomaskRigV1, biomaskSourceGripV1, biomaskObjectMatrixV1, biomaskObjectFrameV1,
  biomaskGroundMatrixV1, biomaskRecoveryReachableV1, drawBiomaskVaporV1, drawBiomaskDamageV1, drawBiomaskOpticDamageV1,
} from '../app/game/biomaskPresentationV1.ts';
import { solveHunterRig, relativeBoneMatrix, multiplyAffine, transformPoint } from '../app/game/hunterRig.ts';
import { biomaskLifecycleProfileV1 } from '../app/game/systems/biomaskLifecycleV1.ts';

const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const attachment = { placement: { x: 107, y: 15, width: 79, height: 88 }, matrix: identity };
const bind = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const sample = (kind, elapsed, { maskId = 'jungle', ground = null, destination = 'stowed', reducedMotion = false, fromStowed = false } = {}) =>
  sampleBiomaskPresentationV1({ version: 1, maskId, location: 'worn', condition: 100, ground,
    operation: { kind, elapsed, destination, forced: false, ...(ground ? { ground } : {}), ...(fromStowed ? { fromStowed: true } : {}) } }, { reducedMotion });
const near = (a, b, message, epsilon = 1e-6) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= epsilon, `${message}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);

test('projection uses the saved operation clock and identifies each physical transfer', () => {
  assert.equal(sampleBiomaskPresentationV1(null), null);
  assert.equal(sample('remove', NaN), null);
  assert.equal(sample('equip', 0).drawCarried, false, 'the hand reaches storage before the object leaves it');
  assert.equal(sample('equip', 0).handContact, 0);
  assert.equal(sample('recover', 0).handContact, 0);
  for (const maskId of ['jungle', 'feral', 'wolf']) {
    const p = biomaskLifecycleProfileV1(maskId);
    assert.equal(sample('remove', p.remove.detach - .001, { maskId }).drawCarried, false);
    assert.equal(sample('remove', p.remove.detach, { maskId }).drawCarried, true);
    assert.equal(sample('remove', p.remove.release, { maskId }).drawCarried, false);
    assert.equal(sample('equip', p.equip.seat - .001, { maskId }).drawCarried, true);
    assert.equal(sample('equip', p.equip.seat, { maskId }).drawCarried, false);
    const paused = sample('remove', p.remove.detach + .1, { maskId });
    for (let i = 0; i < 10; i++) assert.deepEqual(sample('remove', p.remove.detach + .1, { maskId }), paused);
  }
});

test('optical faults stay on the borders and reduced motion freezes their pattern', () => {
  const record = options => {
    let depth = 0;
    const shapes = [], context = { save: () => depth++, restore: () => depth--, beginPath() {},
      moveTo: (x, y) => shapes.push(['point', x, y]), lineTo: (x, y) => shapes.push(['point', x, y]),
      stroke() {}, fillRect: (x, y, w, h) => shapes.push(['rect', x, y, w, h]), globalAlpha: 1 };
    drawBiomaskOpticDamageV1(context, { width: 1000, height: 600, condition: 20, ...options });
    assert.equal(depth, 0); return shapes;
  };
  assert.deepEqual(record({ condition: 100 }), []);
  assert.deepEqual(record({ condition: 0 }), []);
  const a = record({ reducedMotion: true, elapsed: 0 }), b = record({ reducedMotion: true, elapsed: 2.4 });
  assert.deepEqual(a, b);
  assert.ok(a.every(item => item[1] <= 150 || item[1] >= 850), 'central aiming area is left clear');
  assert.ok(a.filter(item => item[0] === 'rect').length <= 6);
});

test('only the referenced hose-equipped mask emits air release, including reduced motion', () => {
  const jungle = biomaskLifecycleProfileV1('jungle');
  assert.equal(sample('remove', jungle.remove.disconnect - .001).vapor, 0);
  assert.ok(sample('remove', jungle.remove.disconnect + .12).vapor > 0);
  assert.equal(sample('remove', jungle.remove.disconnect + .31).vapor, 0);
  for (const maskId of ['feral', 'wolf', 'unknown-mask']) {
    const p = biomaskLifecycleProfileV1(maskId);
    assert.equal(sample('remove', p.remove.disconnect + .12, { maskId }).vapor, 0);
  }
  assert.equal(sample('remove', 1.1, { reducedMotion: true }).lift, 0);
  assert.equal(sample('remove', 1.1, { reducedMotion: true }).drawCarried, sample('remove', 1.1).drawCarried);
});

test('hands meet the fitted mask at detach and seat in both facings and at every output scale', () => {
  for (const facing of [-1, 1]) for (const scale of [.25, .6, 1, 1.35]) for (const [kind, elapsed] of [['remove', .94], ['equip', .72]]) {
    const fit = { ...attachment, matrix: { a: 1.04, b: .03, c: -.03, d: .97, e: -2, f: 1 } };
    const pose = sample(kind, elapsed);
    const frame = solveBiomaskRigV1({ pose: 'run', phase: .37, facing, scale, worldX: 417, worldY: 83 }, pose, undefined, fit);
    const fitted = multiplyAffine(relativeBoneMatrix(frame, bind, 'head'), fit.matrix);
    near(frame.anchors.handGrip, transformPoint(fitted, biomaskSourceGripV1(fit)), `${kind}/${facing}/${scale}`);
  }
});

test('all six production body fits and both head families retain real rim contact', async () => {
  const bundle = await build({ stdin: { resolveDir: new URL('../', import.meta.url).pathname, loader: 'ts',
    contents: "export { hunterMaskFitV1 } from './app/game/hunterVisuals';" },
    bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const headStyleId of ['reference', 'legacy-clan']) for (const facing of [-1, 1]) {
      const fit = loaded.exports.hunterMaskFitV1({ biomaskId: 'jungle', bodyMorphId, headStyleId });
      const pose = sample('remove', .94), frame = solveBiomaskRigV1({ pose: 'idle', facing, scale: .3 }, pose, undefined, fit);
      near(transformPoint(biomaskObjectMatrixV1(frame, pose, fit), biomaskSourceGripV1(fit)), frame.anchors.handGrip,
        `${bodyMorphId}/${headStyleId}/${facing}`);
    }
  }
});

test('carried texture follows the actual grip and the registered drawing adapter applies fitting exactly once', () => {
  for (const facing of [-1, 1]) for (const [kind, elapsed] of [['remove', 1.14], ['equip', .4]]) {
    const fit = { ...attachment, matrix: { a: 1.08, b: .01, c: -.02, d: .91, e: -4, f: 3 } };
    const presentation = sample(kind, elapsed), frame = solveBiomaskRigV1({ pose: 'idle', facing, scale: .35 }, presentation, undefined, fit);
    const matrix = biomaskObjectMatrixV1(frame, presentation, fit);
    near(transformPoint(matrix, biomaskSourceGripV1(fit)), frame.anchors.handGrip, 'same physical grip');
    const drawFrame = biomaskObjectFrameV1(frame, matrix), restored = relativeBoneMatrix(drawFrame, bind, 'head');
    for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) assert.ok(Math.abs(matrix[key] - restored[key]) < 1e-8, key);
    assert.equal(drawFrame.bones.handFront, frame.bones.handFront);
    assert.equal(drawFrame.bones.torso, frame.bones.torso);
  }
});

test('ground pickup has real palm contact, planted feet and a continuous texture transfer', () => {
  for (const facing of [-1, 1]) for (const scale of [.3, .7, 1]) {
    const input = { pose: 'idle', facing, scale, worldX: 225, worldY: 160 };
    const standing = solveHunterRig({ ...input, phase: 0 });
    const ground = { x: standing.bones.root.e + 24 * scale * facing, y: standing.bones.root.f };
    const presentation = sample('recover', .48, { ground });
    const frame = solveBiomaskRigV1(input, presentation, undefined, attachment);
    near(frame.anchors.handGrip, ground, `pickup ${facing}/${scale}`);
    for (const foot of ['footBack', 'footFront']) near(transformPoint(frame.bones[foot], { x: 0, y: 0 }), transformPoint(standing.bones[foot], { x: 0, y: 0 }), foot);
    const carried = biomaskObjectMatrixV1(frame, presentation, attachment);
    const onGround = biomaskGroundMatrixV1(standing, ground, attachment);
    near(transformPoint(carried, biomaskSourceGripV1(attachment)), transformPoint(onGround, biomaskSourceGripV1(attachment)), 'no pickup teleport');
    assert.equal(biomaskRecoveryReachableV1(input, ground), true);
    assert.equal(biomaskRecoveryReachableV1(input, { x: ground.x + facing * 400, y: ground.y }), false);
  }
});

test('legacy full-canvas masks use the face rim rather than a transparent atlas corner', () => {
  assert.deepEqual(biomaskSourceGripV1({ placement: { x: 0, y: 0, width: 256, height: 384 }, matrix: identity }), { x: 169, y: 80 });
  assert.deepEqual(biomaskSourceGripV1({ ...attachment, grip: { x: 155, y: 75 } }), { x: 155, y: 75 });
});

test('dropping a stored mask starts at the belt and never returns it to the face', () => {
  for (const facing of [-1, 1]) {
    const input = { pose: 'idle', facing, scale: .7, worldX: 225, worldY: 160 };
    const ground = { x: 225 + 24 * facing, y: 416 };
    const presentation = sample('remove', .94, { ground, destination: 'ground', fromStowed: true });
    const frame = solveBiomaskRigV1(input, presentation, undefined, attachment);
    const matrix = biomaskObjectMatrixV1(frame, presentation, attachment);
    near(transformPoint(matrix, biomaskSourceGripV1(attachment)), transformPoint(frame.bones.pelvis, { x: 45, y: 10 }), 'stored mask starts at belt');
    assert.equal(presentation.supportingHand, 0);
    assert.equal(presentation.vapor, 0);
    const fittedFace = transformPoint(multiplyAffine(relativeBoneMatrix(frame, bind, 'head'), attachment.matrix), biomaskSourceGripV1(attachment));
    assert.ok(Math.hypot(frame.anchors.handGrip.x - fittedFace.x, frame.anchors.handGrip.y - fittedFace.y) > 60);
  }
});

test('vapor and damage balance their canvas scopes and remain bounded without random particle clocks', () => {
  let depth = 0, paints = 0;
  const context = { save: () => depth++, restore: () => depth--, translate() {}, scale() {}, transform() {},
    beginPath() {}, ellipse() {}, moveTo() {}, lineTo() {}, fill: () => paints++, stroke: () => paints++, globalAlpha: 1 };
  drawBiomaskVaporV1(context, bind, sample('remove', .54));
  assert.equal(depth, 0); assert.ok(paints > 0);
  const before = paints;
  drawBiomaskVaporV1(context, bind, sample('remove', .4, { maskId: 'feral' }));
  drawBiomaskDamageV1(context, identity, attachment.placement, 100);
  assert.equal(paints, before);
  drawBiomaskDamageV1(context, identity, attachment.placement, 0);
  assert.equal(depth, 0); assert.equal(paints - before, 3);
});

test('mechanical events map to bounded original synthesis and unknown events do not produce sound', () => {
  assert.equal(biomaskLifecycleSfxV1({ type: 'air-release' }), 'mask-air-release');
  assert.equal(biomaskLifecycleSfxV1({ type: 'interrupted' }), null);
  assert.equal(biomaskLifecycleSfxV1({ type: 'constructor' }), null);
  for (const layers of Object.values(BIOMASK_SFX_SYNTH_V1)) for (const layer of layers) {
    assert.ok(layer.duration > 0 && layer.duration <= .5);
    assert.ok(layer.gain > 0 && layer.gain <= .1);
    assert.ok(Number.isFinite(layer.delay) && layer.delay >= 0);
  }
});
