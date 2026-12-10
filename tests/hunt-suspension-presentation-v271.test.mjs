import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntSuspensionPresentationV271';
export { solveHunterRig } from './hunterRig';
export { canopyBackHandGripV112 } from './systems/canopyGripPresentationV112';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const r = compiled.exports, save = r.defaultSave('2026-12-08T00:00:00.000Z');
const variants = r.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} expected ${b}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const plain = object => JSON.parse(JSON.stringify(object));
const pairs = [
  ['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'],
  ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'],
  ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack'],
];
function fixture(variant, facing = 1) {
  const appearance = variant ? r.selectUserHunterVariant(save.appearance, variant.id) : save.appearance;
  const retarget = variant ? frame => r.retargetUserHunterRigFrame(appearance, frame) : frame => frame;
  const player = { x: 300, y: 508, width: 76, height: 116, grounded: true, climbing: false, facing };
  const operation = { action: 'hang', elapsed: 0, corpseId: 'actual-corpse', supportId: 'actual-support' };
  const corpse = { id: 'actual-corpse', supportId: null, erased: false };
  const support = { id: 'actual-support', x: 338 + facing * 32, y: 482, suitable: true };
  const input = { pose: 'idle', phase: 0, facing, worldX: 210, worldY: 258, scale: player.height / 384 };
  return { appearance, retarget, input, standing: retarget(r.solveHunterRig(input)),
    descriptor: { player, operation, corpse, support, duration: 2.5 } };
}
const sample = (f, progress, reducedMotion = false) => r.describeHuntSuspensionV271({ ...f.descriptor, reducedMotion,
  operation: { ...f.descriptor.operation, elapsed: progress * f.descriptor.duration } });

test('only the current eligible hang exposes its own real support and operation clock', () => {
  const f = fixture();
  const valid = sample(f, .4);
  assert.equal(valid.corpseId, 'actual-corpse'); assert.equal(valid.supportId, 'actual-support');
  assert.deepEqual(plain(valid.anchor), f.descriptor.support && { x: 370, y: 482 });
  near(valid.progress, .4, 'real clock');
  for (const patch of [
    { operation: null }, { operation: { ...f.descriptor.operation, action: 'flay' } },
    { operation: { ...f.descriptor.operation, supportId: 'other' } },
    { operation: { ...f.descriptor.operation, corpseId: 'other' } },
    { operation: { ...f.descriptor.operation, elapsed: NaN } },
    { operation: { ...f.descriptor.operation, elapsed: -1 } }, { duration: 0 },
    { support: null }, { support: { ...f.descriptor.support, suitable: false } },
    { support: { ...f.descriptor.support, y: Infinity } },
    { corpse: { ...f.descriptor.corpse, erased: true } },
    { corpse: { ...f.descriptor.corpse, supportId: 'already-attached' } },
    { player: { ...f.descriptor.player, grounded: false } },
    { player: { ...f.descriptor.player, climbing: true } },
  ]) assert.equal(r.describeHuntSuspensionV271({ ...f.descriptor, ...patch }), null);
  assert.equal(sample(f, .05).phase, 'take-line');
  assert.equal(sample(f, .5).phase, 'haul');
  assert.equal(sample(f, .93).phase, 'lock-line');
});

test('76 retargeted anatomies keep both complete foot matrices and authored limb lengths through the haul', () => {
  assert.ok(variants.length >= 76);
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), label = `${variant.id}/${facing}`;
    for (const progress of [0, .05, .12, .305, .49, .675, .86, .96, 1]) {
      const state = sample(f, progress), frame = r.solveHuntSuspensionRigV271(f.input, state, f.retarget);
      for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) {
        near(frame.bones[foot][key], f.standing.bones[foot][key], `${label}/${progress}/${foot}.${key}`);
      }
      for (const [upper, lower] of pairs) near(distance(point(frame, upper), point(frame, lower)),
        distance(point(f.standing, upper), point(f.standing, lower)), `${label}/${upper}/${lower}`);
      assert.equal(f.retarget(frame), frame, 'rendering does not reapply the anatomy');
      const cable = r.huntSuspensionCableV271(state, frame);
      near(distance(cable.frontGrip, frame.anchors.handGrip), 0, 'front palm');
      near(distance(cable.backGrip, r.canopyBackHandGripV112(frame)), 0, 'back palm');
      for (const grip of [cable.frontGrip, cable.backGrip, cable.tail]) assert.ok([grip.x, grip.y].every(Number.isFinite));
    }
  }
});

test('the two pulls move the real grips down the free strand and release to the exact standing pose', () => {
  for (const variant of variants) {
    const f = fixture(variant);
    const high = r.solveHuntSuspensionRigV271(f.input, sample(f, .12), f.retarget);
    const low = r.solveHuntSuspensionRigV271(f.input, sample(f, .305), f.retarget);
    assert.ok(low.anchors.handGrip.y > high.anchors.handGrip.y + 3, `${variant.id}: visible downward pull`);
    for (const progress of [0, 1]) {
      const frame = r.solveHuntSuspensionRigV271(f.input, sample(f, progress), f.retarget);
      for (const bone of Object.keys(frame.bones)) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) {
        near(frame.bones[bone][key], f.standing.bones[bone][key], `${variant.id}/${progress}/${bone}.${key}`);
      }
    }
  }
});

test('the native hauling posture mirrors with its support and preserves natural reach at distant anchors', () => {
  const right = fixture(undefined, 1), left = fixture(undefined, -1);
  const a = r.solveHuntSuspensionRigV271(right.input, sample(right, .305));
  const b = r.solveHuntSuspensionRigV271(left.input, sample(left, .305));
  for (const bone of Object.keys(a.bones)) {
    near(a.bones[bone].e + b.bones[bone].e, 676, `mirrored ${bone}.x`);
    near(a.bones[bone].f, b.bones[bone].f, `mirrored ${bone}.y`);
  }
  const pose = sample(right, .49); pose.anchor = { x: 10000, y: -10000 };
  const frame = r.solveHuntSuspensionRigV271(right.input, pose);
  for (const [upper, lower] of pairs) near(distance(point(frame, upper), point(frame, lower)),
    distance(point(right.standing, upper), point(right.standing, lower)), 'anchor never stretches a limb');
  assert.ok(distance(frame.anchors.handGrip, pose.anchor) > 1000, 'the hand holds the downhaul, not a fictional remote hook');
});

test('pause, reload and repeated repaint reconstruct the same pose without modifying the operation or rig', () => {
  const f = fixture(variants[0], -1), state = sample(f, .41);
  const original = JSON.stringify({ descriptor: f.descriptor, input: f.input, state });
  Object.freeze(state.anchor); Object.freeze(state); Object.freeze(f.input);
  const a = r.solveHuntSuspensionRigV271(f.input, state, f.retarget);
  const b = r.solveHuntSuspensionRigV271(plain(f.input), plain(state), f.retarget);
  assert.deepEqual(a, b);
  const inherited = r.solveHuntSuspensionRigV271({ ...f.input, wristAimAngle: 1.2, aimAngle: -.9,
    handAimAngle: .6, recoil: 1, extractionProgress: .8 }, state, f.retarget);
  assert.deepEqual(a, inherited, 'old weapons cannot pull the working arm away');
  assert.equal(JSON.stringify({ descriptor: f.descriptor, input: f.input, state }), original);
});

test('reduced motion retains a readable stable brace without repetitive hand or body tugs', () => {
  const f = fixture(variants[0]);
  const a = r.solveHuntSuspensionRigV271(f.input, sample(f, .2, true), f.retarget);
  const b = r.solveHuntSuspensionRigV271(f.input, sample(f, .7, true), f.retarget);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, f.standing, 'the hands still visibly hold the strand');
});

test('the drawn line passes through the two solved palms, respects parent alpha and leaves balanced canvas state', () => {
  const f = fixture(), state = sample(f, .42), frame = r.solveHuntSuspensionRigV271(f.input, state);
  const expected = r.huntSuspensionCableV271(state, frame), calls = [], stack = [];
  const target = { globalAlpha: .4 };
  const ctx = new Proxy(target, {
    get(obj, name) {
      if (name in obj) return obj[name];
      return (...args) => { calls.push([name, ...args]); if (name === 'save') stack.push(obj.globalAlpha);
        if (name === 'restore') obj.globalAlpha = stack.pop(); };
    },
    set(obj, name, value) { calls.push(['set', name, value]); obj[name] = value; return true; },
  });
  r.drawHuntSuspensionV271(ctx, state, frame);
  assert.deepEqual(calls.find(c => c[0] === 'moveTo'), ['moveTo', expected.anchor.x, expected.anchor.y]);
  assert.deepEqual(calls.filter(c => c[0] === 'lineTo'), [
    ['lineTo', expected.frontGrip.x, expected.frontGrip.y], ['lineTo', expected.backGrip.x, expected.backGrip.y],
  ]);
  near(target.globalAlpha, .4, 'parent alpha'); assert.equal(stack.length, 0);
  assert.ok(calls.filter(c => c[0] === 'set' && c[1] === 'globalAlpha').every(c => c[2] <= .4));
  calls.length = 0;
  r.drawHuntSuspensionV271(ctx, sample(f, 1), r.solveHuntSuspensionRigV271(f.input, sample(f, 1)));
  assert.equal(calls.length, 0, 'the free strand does not hang from idle hands after locking');
});
