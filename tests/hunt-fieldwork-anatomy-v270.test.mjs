import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntFieldPresentationV112';
export { solveHunterRig } from './hunterRig';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const runtime = compiled.exports;
const save = runtime.defaultSave('2026-12-08T00:00:00.000Z');
const variants = runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} expected ${b}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const pairs = [
  ['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'],
  ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'],
  ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack'],
];
function fixture(variant, facing = 1, horizontalDistance = 30) {
  const appearance = runtime.selectUserHunterVariant(save.appearance, variant.id);
  const retarget = frame => runtime.retargetUserHunterRigFrame(appearance, frame);
  const player = { x: 300, y: 508, width: 76, height: 116, grounded: true, climbing: false };
  const corpse = { x: 338 + facing * horizontalDistance, y: 624, width: 70, height: 40 };
  const input = { pose: 'idle', phase: 0, facing, worldX: 210, worldY: 258, scale: player.height / 384 };
  const standing = retarget(runtime.solveHunterRig(input));
  return { appearance, retarget, player, corpse, input, standing };
}
const sample = (f, progress, action = 'flay') => runtime.describeHuntFieldWorkV112({
  player: f.player, corpse: f.corpse, action, elapsed: progress * 4.2, duration: 4.2,
});

test('all registered anatomies keep authored feet and segment lengths through incision, lift and stowing', () => {
  assert.ok(variants.length >= 76);
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), label = `${variant.id}/${facing}`;
    for (const progress of [.05, .31, .62, .86, .97]) for (const action of ['flay', 'harvest-skull']) {
      const work = sample(f, progress, action);
      const frame = runtime.solveHuntFieldWorkRigV112(f.input, work, f.retarget);
      for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) {
        near(frame.bones[foot][key], f.standing.bones[foot][key], `${label} ${progress} ${foot}.${key}`);
      }
      for (const [upper, lower] of pairs) near(distance(point(frame, upper), point(frame, lower)),
        distance(point(f.standing, upper), point(f.standing, lower)), `${label} ${upper}/${lower}`);
      assert.equal(f.retarget(frame), frame, 'a second render pass cannot retarget the solved frame twice');
    }
  }
});

test('the real 13-unit blade reaches the corpse for every admitted anatomy in both facings', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), label = `${variant.id}/${facing}`;
    assert.equal(runtime.huntFieldWorkReachableV112(f, f.retarget), true, `${label}: nearby work admitted`);
    for (const progress of [.13, .31, .47, .62, .86, .91]) {
      const work = sample(f, progress);
      const frame = runtime.solveHuntFieldWorkRigV112(f.input, work, f.retarget);
      assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112,
        `${label}/${progress}: physical blade must cover the visible cut point`);
    }
    const distant = fixture(variant, facing, 88);
    assert.equal(runtime.huntFieldWorkReachableV112(distant, distant.retarget), false, `${label}: arm cannot stretch to far corpse`);
  }
});

test('the actual grip lifts with the skull and ignores residual wrist-weapon aiming', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    const incision = runtime.solveHuntFieldWorkRigV112(f.input, sample(f, .31, 'harvest-skull'), f.retarget);
    const work = sample(f, .86, 'harvest-skull');
    const raised = runtime.solveHuntFieldWorkRigV112(f.input, work, f.retarget);
    const inheritedAim = runtime.solveHuntFieldWorkRigV112({ ...f.input, wristAimAngle: 1.1,
      aimAngle: -.9, handAimAngle: .6 }, work, f.retarget);
    assert.ok(raised.anchors.handGrip.y < incision.anchors.handGrip.y - 20, `${variant.id}: skull rises with its hand`);
    const shoulder = point(raised, 'armFrontUpper');
    const maximumReach = distance(point(f.standing, 'armFrontUpper'), point(f.standing, 'armFrontLower')) +
      distance(point(f.standing, 'armFrontLower'), f.standing.anchors.handGrip);
    if (distance(shoulder, work.workPoint) <= maximumReach) {
      near(distance(raised.anchors.handGrip, work.workPoint), 0, `${variant.id}: reachable lifted attachment`);
    } else {
      // The skull is attached to this real grip; a shorter arm clamps the
      // lifting intent naturally instead of changing its authored length.
      near(distance(shoulder, raised.anchors.handGrip), maximumReach, `${variant.id}: natural reach limit`);
      const desired = { x: work.workPoint.x - shoulder.x, y: work.workPoint.y - shoulder.y };
      const actual = { x: raised.anchors.handGrip.x - shoulder.x, y: raised.anchors.handGrip.y - shoulder.y };
      near(desired.x * actual.y - desired.y * actual.x, 0, `${variant.id}: lift still points to intent`);
    }
    assert.deepEqual(inheritedAim, raised);
  }
});

test('reloading or repainting a field operation reuses its clock without mutating body or pose inputs', () => {
  const f = fixture(variants[0], -1), input = Object.freeze({ ...f.input });
  const work = sample(f, .62, 'harvest-skull');
  Object.freeze(work.workPoint); Object.freeze(work);
  const original = JSON.stringify({ player: f.player, corpse: f.corpse, input, work });
  const first = runtime.solveHuntFieldWorkRigV112(input, work, f.retarget);
  const restored = runtime.solveHuntFieldWorkRigV112(JSON.parse(JSON.stringify(input)), JSON.parse(JSON.stringify(work)), f.retarget);
  assert.deepEqual(first, restored);
  assert.equal(JSON.stringify({ player: f.player, corpse: f.corpse, input, work }), original);
});
