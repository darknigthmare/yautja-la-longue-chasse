import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/medicompPresentationV270';
export { solveHunterRig, transformPoint } from './hunterRig';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const runtime = compiled.exports, save = runtime.defaultSave('2026-12-08T00:00:00.000Z');
const variants = [null, ...runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints).map(variant => variant.id)];
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-7, `${label}: ${a} expected ${b}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const links = [
  ['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'],
  ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'],
  ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack'],
];
function fixture(variant, facing, scale = .3) {
  const appearance = runtime.selectUserHunterVariant(save.appearance, variant);
  const retarget = frame => runtime.retargetUserHunterRigFrame(appearance, frame);
  const input = { pose: 'idle', phase: 0, facing, scale, worldX: 200, worldY: 250 };
  return { input, retarget, standing: retarget(runtime.solveHunterRig(input)) };
}
function sample(elapsed, reducedMotion = false) {
  return runtime.sampleMedicompV270({ phase: elapsed <= .65 ? 'preparation' : 'application',
    remainingSeconds: Math.max(0, elapsed <= .65 ? .65 - elapsed : 1.9 - elapsed), interrupted: false }, { reducedMotion });
}

test('the actual rear palm supports the kit throughout opening, painful clamping and tool return in every anatomy', () => {
  assert.ok(variants.length >= 77);
  for (const variant of variants) for (const facing of [-1, 1]) for (const scale of [.22, .45, 1]) {
    const f = fixture(variant, facing, scale);
    for (const elapsed of [.30, .45, .65, .90, 1.08, 1.40, 1.64]) {
      const treatment = sample(elapsed), frame = runtime.solveMedicompRigV270(f.input, treatment, f.retarget);
      const kit = runtime.medicompKitAnchorV270(frame), palm = runtime.transformPoint(frame.bones.handBack, { x: 6, y: 13 });
      assert.equal(treatment.settle, 1);
      // These are coordinates on the actual 52×23 kit body, not the wrist pivot.
      near(palm.x, kit.x - 13 * scale * facing, `${variant}/${facing}/${elapsed}: palm x`);
      near(palm.y, kit.y + 3 * scale, `${variant}/${facing}/${elapsed}: palm y`);
    }
  }
});

test('supporting the kit preserves both feet, all limb lengths and the existing front tool contact across registered anatomies', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const elapsed of [.12, .4, .9, 1.08, 1.4, 1.64, 1.76, 1.88]) {
      const treatment = sample(elapsed), frame = runtime.solveMedicompRigV270(f.input, treatment, f.retarget);
      for (const foot of ['footFront', 'footBack']) for (const coefficient of ['a', 'b', 'c', 'd', 'e', 'f']) {
        near(frame.bones[foot][coefficient], f.standing.bones[foot][coefficient], `${variant}: ${foot}.${coefficient}`);
      }
      for (const [upper, lower] of links) near(distance(point(frame, upper), point(frame, lower)),
        distance(point(f.standing, upper), point(f.standing, lower)), `${variant}: ${upper}/${lower}`);
      if (treatment.contact > .99) assert.ok(distance(frame.anchors.handGrip, runtime.medicompWoundAnchorV270(frame)) <= 23 * .3 + 1e-7,
        `${variant}: the front clamp still reaches the wound`);
      assert.equal(f.retarget(frame), frame, 'the renderer cannot retarget the corrected frame a second time');
    }
  }
});

test('rear-arm engagement and release stay continuous, pause stable and inputs immutable', () => {
  for (const variant of [null, 'series03-bone-shield-spear', 'series03-gold-trophy-red-cape']) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), input = Object.freeze({ ...f.input });
    for (const boundary of [.24, .65, .91, 1.62, 1.67, 1.75]) {
      const before = runtime.solveMedicompRigV270(input, sample(boundary - 1e-6, true), f.retarget);
      const after = runtime.solveMedicompRigV270(input, sample(boundary + 1e-6, true), f.retarget);
      assert.ok(distance(runtime.transformPoint(before.bones.handBack, { x: 6, y: 13 }),
        runtime.transformPoint(after.bones.handBack, { x: 6, y: 13 })) < .001, `${variant}/${boundary}: no rear-palm jump`);
    }
    const treatment = Object.freeze(sample(1.08, true)), original = JSON.stringify({ input, treatment });
    const first = runtime.solveMedicompRigV270(input, treatment, f.retarget);
    assert.deepEqual(runtime.solveMedicompRigV270(input, treatment, f.retarget), first);
    assert.equal(JSON.stringify({ input, treatment }), original);
    const resting = runtime.solveMedicompRigV270(input, sample(1.9, true), f.retarget);
    assert.deepEqual(resting.bones.handBack, f.standing.bones.handBack, 'the supporting hand is fully released at treatment end');
  }
});
