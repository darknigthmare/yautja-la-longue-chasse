import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntFieldworkPresentationV272';
export * from './systems/huntFieldPresentationV112';
export { canopyBackHandGripV112 } from './systems/canopyGripPresentationV112';
export { solveHunterRig } from './hunterRig';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const runtime = compiled.exports;
const save = runtime.defaultSave('2026-12-08T00:00:00.000Z');
const variants = [{ id: 'native' }, ...runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints)];
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} expected ${b}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });

function assertNaturalRearSupport(f, work, frame, label) {
  const palm = runtime.canopyBackHandGripV112(frame);
  if (distance(palm, work.bracePoint) <= 1e-6) {
    near(distance(palm, work.bracePoint), 0, label);
    return;
  }
  // The existing solver permits a free rear hand, but only a geometrically
  // unreachable body may justify this expectation. Never stretch the anatomy.
  const shoulder = point(frame, 'armBackUpper'), elbow = point(frame, 'armBackLower');
  const upperLength = distance(shoulder, elbow), palmLength = distance(elbow, palm);
  const targetRadius = distance(shoulder, work.bracePoint);
  assert.ok(targetRadius > upperLength + palmLength + 1e-6 ||
    targetRadius < Math.abs(upperLength - palmLength) - 1e-6,
  `${label}: a reachable body must retain real rear-palm contact`);
  near(frame.localMatrices.armBackUpper.b, 0, `${label}: free upper arm remains relaxed`);
  near(frame.localMatrices.armBackLower.b, 0, `${label}: free forearm remains relaxed`);
  for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f'])
    near(frame.bones[foot][key], f.standing.bones[foot][key], `${label}: planted ${foot}.${key}`);
  for (const [a, b] of limbPairs) near(distance(point(frame, a), point(frame, b)),
    distance(point(f.standing, a), point(f.standing, b)), `${label}: natural ${a}/${b}`);
}

const limbPairs = [
  ['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'],
  ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'],
  ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack'],
];
function fixture(variant = variants[0], facing = 1, horizontalDistance = 30, height = 116, width = 70) {
  const appearance = variant.id === 'native' ? save.appearance : runtime.selectUserHunterVariant(save.appearance, variant.id);
  const retarget = variant.id === 'native' ? frame => frame : frame => runtime.retargetUserHunterRigFrame(appearance, frame);
  const player = { x: 300, y: 624 - height, width: 76, height, grounded: true, climbing: false };
  const corpse = { x: 338 + facing * horizontalDistance, y: 624, width, height: 40 };
  const input = { pose: 'idle', phase: 0, facing, worldX: 210, worldY: 258, scale: height / 384 };
  return { appearance, retarget, player, corpse, input, standing: retarget(runtime.solveHunterRig(input)) };
}
function sample(f, progress, action = 'flay', reducedMotion = false, duration = 4.2) {
  return runtime.describeHuntFieldWorkV272({ player: f.player, corpse: f.corpse,
    action, elapsed: progress * duration, duration }, { reducedMotion });
}
const solve = (f, progress, action = 'flay', reducedMotion = false) =>
  runtime.solveHuntFieldWorkRigV272(f.input, sample(f, progress, action, reducedMotion), f.retarget);

test('new field gesture preserves V112 validity, progress, duration and the stationary incision site', () => {
  const f = fixture();
  for (const action of ['flay', 'harvest-hide', 'harvest-tissue', 'harvest-bone', 'harvest-skull']) {
    for (const progress of [0, .2, .5, .8, 1]) {
      const input = { ...f, action, elapsed: progress * 5.28, duration: 5.28 };
      const old = runtime.describeHuntFieldWorkV112(input), current = runtime.describeHuntFieldWorkV272(input);
      near(current.progress, old.progress, 'normalized progress'); near(current.duration, 5.28, 'worn-tool duration');
      assert.equal(current.action, old.action); near(current.incisionPoint.y, 612.2, 'stationary cut');
      near(current.incisionPoint.x, 351.2, 'near body site');
    }
  }
  for (const invalid of [{ action: 'hang' }, { action: 'analyze' }, { elapsed: -1 }, { elapsed: NaN },
    { duration: 0 }, { duration: Infinity }, { player: { ...f.player, grounded: false } },
    { player: { ...f.player, climbing: true } }]) {
    assert.equal(runtime.describeHuntFieldWorkV272({ ...f, action: 'flay', elapsed: 1, duration: 3.2, ...invalid }), null);
  }
});

test('authored cuts pull toward the hunter, recover between strokes and scale with actual tool-work duration', () => {
  for (const facing of [-1, 1]) {
    const f = fixture(variants[0], facing);
    const start = sample(f, .18), middle = sample(f, .26), end = sample(f, .34), next = sample(f, .40);
    assert.equal(start.contact, true); assert.equal(middle.contact, true); assert.equal(end.contact, false);
    near(start.stroke * facing, 1, 'forward placement'); near(middle.stroke, 0, 'cut passes incision');
    near(end.stroke * facing, -1, 'pull toward body'); near(next.stroke * facing, 1, 'recovered wrist');
    for (const progress of [.2, .31, .46, .71]) {
      const normal = sample(f, progress, 'flay', false, 3.2), worn = sample(f, progress, 'flay', false, 5.28);
      near(normal.stroke, worn.stroke, 'worn tool preserves authored pose');
      near(normal.workPoint.x, worn.workPoint.x, 'worn tool preserves contact');
    }
  }
});

test('reduced motion keeps settled cutting hands and body still while operation progression remains visible', () => {
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), reference = solve(f, .2, 'flay', true);
    for (const progress of [.25, .31, .45, .55, .7, .8]) {
      const work = sample(f, progress, 'flay', true), frame = solve(f, progress, 'flay', true);
      assert.equal(work.stroke, 0); near(work.progress, progress, 'progress still advances');
      for (const bone of Object.keys(frame.bones)) for (const key of ['a', 'b', 'c', 'd', 'e', 'f'])
        near(frame.bones[bone][key], reference.bones[bone][key], `${variant.id}/${facing}/${bone}.${key}`);
    }
  }
});

test('all registered anatomies preserve planted soles and all segment lengths through brace, lift and release', () => {
  assert.ok(variants.length >= 77);
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const progress of [.05, .2, .31, .48, .62, .86, .97]) for (const action of ['flay', 'harvest-skull']) {
      const frame = solve(f, progress, action), label = `${variant.id}/${facing}/${action}/${progress}`;
      for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f'])
        near(frame.bones[foot][key], f.standing.bones[foot][key], `${label} ${foot}.${key}`);
      for (const [a, b] of limbPairs) near(distance(point(frame, a), point(frame, b)),
        distance(point(f.standing, a), point(f.standing, b)), `${label} ${a}/${b}`);
      assert.equal(f.retarget(frame), frame, 'rendering does not retarget twice');
    }
  }
});

test('rear palm braces the actual body rim and front blade keeps its existing contact for every nearby anatomy', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    assert.equal(runtime.huntFieldWorkReachableV112(f, f.retarget), true, `${variant.id}: existing admission`);
    for (const progress of [.18, .27, .31, .45, .55, .71, .8]) {
      const work = sample(f, progress), frame = solve(f, progress);
      assertNaturalRearSupport(f, work, frame, `${variant.id}/${facing}/${progress}: real palm`);
      assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112,
        `${variant.id}/${facing}/${progress}: unchanged real blade reaches incision`);
      assert.ok(Math.abs(work.bracePoint.x - f.corpse.x) <= f.corpse.width / 2,
        'brace belongs to the same body, not an invented support');
    }
  }
});

test('skull lifting releases the brace before full extension and never makes the rear hand chase the skull', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), cut = sample(f, .28, 'harvest-skull'), cutFrame = solve(f, .28, 'harvest-skull');
    const raised = sample(f, .86, 'harvest-skull'), raisedFrame = solve(f, .86, 'harvest-skull');
    assertNaturalRearSupport(f, cut, cutFrame, `${variant.id} initial brace`);
    assert.equal(cut.braceWeight, 1); assert.equal(raised.braceWeight, 0);
    assert.equal(raised.bladeVisibility, 0); assert.equal(raised.contact, false);
    assert.ok(raisedFrame.anchors.handGrip.y < cutFrame.anchors.handGrip.y - 20, `${variant.id} front hand lifts`);
    near(raisedFrame.localMatrices.armBackUpper.b, 0, 'released upper arm');
    near(raisedFrame.localMatrices.armBackLower.b, 0, 'released forearm');
    near(raised.incisionPoint.x, cut.incisionPoint.x, 'cut origin remains at body');
    near(raised.incisionPoint.y, cut.incisionPoint.y, 'blood origin does not follow skull');
  }
});

test('new support contact preserves existing admitted reach at small/large scales and body widths', () => {
  const selected = [variants[0], variants[1], variants.find(variant => variant.id === 'ref10-heavy-cannon-statue'),
    variants.find(variant => variant.id === 'series03-narin-twin-cannon')];
  let admitted = 0;
  for (const variant of selected) for (const facing of [-1, 1]) for (const height of [84.48, 116, 153.6]) {
    for (const width of [30, 70, 120]) for (const horizontal of [30, 50, 70, 88]) {
      const f = fixture(variant, facing, horizontal, height, width);
      if (!runtime.huntFieldWorkReachableV112(f, f.retarget)) continue;
      admitted++;
      for (const progress of [.26, .48, .71]) {
        const work = sample(f, progress), frame = solve(f, progress);
        const label = `${variant.id}/${facing}/${height}/${width}/${horizontal}/${progress}`;
        for (const foot of ['footFront', 'footBack']) near(distance(point(frame, foot), point(f.standing, foot)), 0, `${label} sole`);
        assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112, `${label}: blade contact`);
        const palm = runtime.canopyBackHandGripV112(frame);
        if (distance(palm, work.bracePoint) > 1e-6) {
          // A blade can reach a distant body while the bare hand cannot.
          // Retain the authored relaxed arm rather than inventing a contact.
          near(frame.localMatrices.armBackUpper.b, 0, `${label}: relaxed upper arm`);
          near(frame.localMatrices.armBackLower.b, 0, `${label}: relaxed forearm`);
        }
      }
    }
  }
  assert.ok(admitted > 150, `real V112-admitted sites exercised: ${admitted}`);
});

test('simulation crossings emit one accent per cut plus one skull release, independently of repaint or step size', () => {
  const f = fixture(), observation = (progress, action = 'flay', corpseId = 'corpse-a') => ({ corpseId, work: sample(f, progress, action) });
  const cuts = runtime.huntFieldWorkCutEventsV272(observation(0), observation(1));
  assert.deepEqual(Array.from(cuts, event => event.kind), ['cut', 'cut', 'cut']);
  const stepped = [];
  for (let index = 0; index < 120; index++) stepped.push(...runtime.huntFieldWorkCutEventsV272(observation(index / 120), observation((index + 1) / 120)));
  assert.deepEqual(stepped, Array.from(cuts));
  const skull = runtime.huntFieldWorkCutEventsV272(observation(0, 'harvest-skull'), observation(1, 'harvest-skull'));
  assert.deepEqual(Array.from(skull, event => event.kind), ['cut', 'cut', 'release']);
  near(skull[2].progress, .44, 'release occurs at actual detached head');
  for (const event of skull) { near(event.point.x, 351.2, 'blood fixed incision x'); near(event.point.y, 612.2, 'blood fixed incision y'); }
  assert.equal(runtime.huntFieldWorkCutEventsV272(observation(.44, 'harvest-skull'), observation(1, 'harvest-skull')).length, 0);
  for (const [before, after] of [[observation(.5), observation(.5)], [observation(.6), observation(.2)],
    [observation(0), observation(1, 'flay', 'corpse-b')], [observation(0), observation(1, 'harvest-skull')],
    [observation(.2), null], [null, observation(.5)]]) assert.equal(runtime.huntFieldWorkCutEventsV272(before, after).length, 0);
});

test('bare-hand fallback covers a distant narrow body, an elevated body inside minimum arm radius and a folded short leg', () => {
  for (const facing of [-1, 1]) {
    const distant = fixture(variants[0], facing, 50, 84.48, 30);
    const elevated = fixture(variants[0], facing, 30, 116, 52);
    elevated.corpse = { ...elevated.corpse, y: 574, height: 72 };
    const shortLeg = fixture(variants.find(variant => variant.id === 'series03-narin-twin-cannon'), facing, 30, 84.48, 30);
    for (const [label, f] of [['distant', distant], ['elevated', elevated], ['short leg', shortLeg]]) {
      assert.equal(runtime.huntFieldWorkReachableV112(f, f.retarget), true, `${label}: blade admission remains valid`);
      for (const progress of [.15, .28, .36]) {
        const work = sample(f, progress, 'harvest-skull'), frame = solve(f, progress, 'harvest-skull');
        near(frame.localMatrices.armBackUpper.b, 0, `${label}: authored relaxed upper arm`);
        near(frame.localMatrices.armBackLower.b, 0, `${label}: authored relaxed forearm`);
        for (const foot of ['footFront', 'footBack']) near(distance(point(frame, foot), point(f.standing, foot)), 0, `${label}: planted sole`);
        assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112, `${label}: front tool contact`);
      }
    }
  }
});

test('pause/reload and inherited weapon aim reconstruct the same frame without mutating operation inputs', () => {
  const f = fixture(variants[1], -1), input = Object.freeze({ ...f.input });
  const work = sample(f, .51, 'harvest-skull');
  Object.freeze(work.workPoint); Object.freeze(work.incisionPoint); Object.freeze(work.bracePoint); Object.freeze(work);
  const original = JSON.stringify({ player: f.player, corpse: f.corpse, input, work });
  const first = runtime.solveHuntFieldWorkRigV272(input, work, f.retarget);
  const restored = runtime.solveHuntFieldWorkRigV272(JSON.parse(JSON.stringify(input)), JSON.parse(JSON.stringify(work)), f.retarget);
  const aimed = runtime.solveHuntFieldWorkRigV272({ ...input, aimAngle: 1, wristAimAngle: -.9, handAimAngle: .6 }, work, f.retarget);
  assert.deepEqual(restored, first); assert.deepEqual(aimed, first);
  assert.equal(JSON.stringify({ player: f.player, corpse: f.corpse, input, work }), original);
});
