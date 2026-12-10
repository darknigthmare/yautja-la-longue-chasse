import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntFieldworkPresentationV281';
export * from './systems/huntFieldworkPresentationV272';
export * from './systems/huntFieldPresentationV112';
export * from './systems/huntFieldFeedbackV112';
export * from './systems/huntRiteMethodsV281';
export { RITE_DURATIONS_V77 } from './systems/ritesOfHuntV77';
export { canopyBackHandGripV112 } from './systems/canopyGripPresentationV112';
export { solveHunterRig } from './hunterRig';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const runtime = compiled.exports;
const save = runtime.defaultSave('2026-12-09T00:00:00.000Z');
const variants = [{ id: 'native' }, ...runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints)];
const actions = ['flay', 'harvest-hide', 'harvest-tissue', 'harvest-bone', 'harvest-skull', 'harvest-head', 'harvest-spine', 'harvest-limb'];
const methods = ['quick', 'careful'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} expected ${b}`);
const limbPairs = [
  ['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'],
  ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'],
  ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack'],
];
function fixture(variant = variants[0], facing = 1, horizontal = 30, height = 116, width = 70) {
  const appearance = variant.id === 'native' ? save.appearance : runtime.selectUserHunterVariant(save.appearance, variant.id);
  const retarget = variant.id === 'native' ? frame => frame : frame => runtime.retargetUserHunterRigFrame(appearance, frame);
  const player = { x: 300, y: 624 - height, width: 76, height, grounded: true, climbing: false };
  const corpse = { x: 338 + facing * horizontal, y: 624, width, height: 40 };
  const input = { pose: 'idle', phase: 0, facing, worldX: 210, worldY: 258, scale: height / 384 };
  return { retarget, player, corpse, input, standing: retarget(runtime.solveHunterRig(input)) };
}
function sample(f, progress, action = 'harvest-skull', method = 'quick', variant = 0, extra = {}) {
  const duration = extra.duration ?? 4.2;
  return runtime.describeHuntFieldWorkV281({ player: f.player, corpse: f.corpse,
    action, elapsed: progress * duration, duration }, {
    methodV281: method, techniqueV281: `${action.replace('harvest-', '')}-${method}-${variant}`, ...extra,
  });
}
const solve = (f, work) => runtime.solveHuntFieldWorkRigV281(f.input, work, f.retarget);

test('all 32 persisted techniques have distinct stance, contact path and actual timing; legacy output stays identical', () => {
  const f = fixture();
  for (const action of actions) {
    const poses = new Set();
    for (const method of methods) for (const variant of [0, 1]) {
      const work = sample(f, .23, action, method, variant), frame = solve(f, work);
      assert.equal(runtime.isHuntFieldWorkV281(work), true);
      poses.add(JSON.stringify([frame.bones.torso, frame.bones.head, frame.anchors.handGrip, work.bracePoint]));
      const timing = runtime.huntFieldWorkTimingV281(action, method, work.techniqueV281);
      assert.ok(timing.cuts.length >= (method === 'careful' ? 3 : 1));
      assert.ok(timing.cuts.at(-1).end < timing.releaseProgress);
      if (method === 'careful') assert.ok(timing.releaseProgress > .7);
      else assert.ok(timing.releaseProgress < .5);
      for (const duration of [2.4, 7.8, 12]) {
        const worn = sample(f, .23, action, method, variant, { duration });
        near(distance(worn.workPoint, work.workPoint), 0, 'same normalized authored path');
        near(distance(solve(f, worn).anchors.handGrip, frame.anchors.handGrip), 0, 'same normalized hand');
      }
    }
    assert.equal(poses.size, 4, `${action}: four physically distinct poses`);
  }
  for (const action of actions.slice(0, 5)) for (const progress of [0, .2, .5, .86, 1]) {
    const input = { ...f, action, elapsed: progress * 4.2, duration: 4.2 };
    const legacy = runtime.describeHuntFieldWorkV272(input), next = runtime.describeHuntFieldWorkV281(input);
    assert.deepEqual(next, legacy);
    assert.deepEqual(runtime.solveHuntFieldWorkRigV281(f.input, next, f.retarget), runtime.solveHuntFieldWorkRigV272(f.input, legacy, f.retarget));
  }
});

test('each anatomy keeps its original soles and limb lengths for every new variant, lift and hold', () => {
  assert.ok(variants.length >= 77);
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const action of actions) for (const method of methods) for (const index of [0, 1]) {
      for (const progress of [.23, .79, .91]) {
        const work = sample(f, progress, action, method, index), frame = solve(f, work);
        const label = `${variant.id}/${facing}/${work.techniqueV281}/${progress}`;
        for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f'])
          near(frame.bones[foot][key], f.standing.bones[foot][key], `${label} ${foot}.${key}`);
        for (const [a, b] of limbPairs) near(distance(point(frame, a), point(frame, b)),
          distance(point(f.standing, a), point(f.standing, b)), `${label} ${a}/${b}`);
        assert.equal(f.retarget(frame), frame, 'loaded native/custom registration is not applied twice');
      }
    }
  }
});

test('visible cuts use the real blade; the support palm contacts the body or remains naturally free', () => {
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const action of actions) for (const method of methods) for (const index of [0, 1]) {
      const initial = sample(f, .2, action, method, index);
      const timing = runtime.huntFieldWorkTimingV281(action, method, initial.techniqueV281);
      for (const cut of timing.cuts) for (const progress of [cut.start + .001, (cut.start + cut.end) / 2, cut.end - .001]) {
        const work = sample(f, progress, action, method, index), frame = solve(f, work);
        assert.equal(work.contact, true);
        assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112 + 1e-6,
          `${variant.id}/${facing}/${work.techniqueV281}/${progress}: physical blade reaches the contact`);
        const palmError = distance(runtime.canopyBackHandGripV112(frame), work.bracePoint);
        if (palmError > 1e-6) {
          assert.notEqual(variant.id, 'native', 'the native nearby rim is reachable');
          near(frame.localMatrices.armBackUpper.b, 0, 'unreachable support keeps the upper arm relaxed');
          near(frame.localMatrices.armBackLower.b, 0, 'unreachable support keeps the forearm relaxed');
        } else near(palmError, 0, `${variant.id}/${facing}/${work.techniqueV281}/${progress}: physical support palm`);
      }
    }
  }
});

test('new trophies detach once after tool withdrawal and have anatomically separate held categories', () => {
  const f = fixture();
  const expected = { 'harvest-skull': 'skull-spine', 'harvest-head': 'head', 'harvest-spine': 'spine', 'harvest-limb': 'limb' };
  for (const [action, part] of Object.entries(expected)) for (const method of methods) for (const index of [0, 1]) {
    const start = sample(f, .25, action, method, index), release = start.releaseProgress;
    const held = sample(f, .91, action, method, index), releaseWork = sample(f, release, action, method, index);
    assert.equal(held.heldPartV281, part); assert.equal(held.contact, false); assert.equal(held.bladeVisibility, 0);
    assert.equal(held.braceWeight, 0); near(releaseWork.bladeVisibility, 0, 'tool stowed before attachment switches');
    assert.ok(solve(f, held).anchors.handGrip.y < solve(f, start).anchors.handGrip.y - 12, `${action}: actual held lift`);
    const observe = progress => ({ corpseId: 'body', work: sample(f, progress, action, method, index) });
    const events = runtime.huntFieldWorkCutEventsV281(observe(0), observe(1));
    assert.equal(events.filter(event => event.kind === 'release').length, 1);
    near(events.at(-1).progress, release, 'body mask and cue boundary');
    for (const event of events) near(distance(event.point, start.incisionPoint), 0, 'blood stays at source body');
    assert.equal(runtime.huntFieldWorkCutEventsV281(observe(release), observe(1)).length, 0, 'no strokes on raised trophy');
    assert.equal(held.phaseV281, method === 'careful' ? 'inspect' : 'secure');
  }
});

test('admitted small and large bodies retain real blade contact near the reach boundary', () => {
  const selected = [variants[0], variants[1], variants.find(variant => variant.id === 'series03-narin-twin-cannon')];
  let admitted = 0;
  for (const variant of selected) for (const facing of [-1, 1]) for (const height of [84.48, 116, 153.6]) {
    for (const width of [30, 70, 120]) for (const horizontal of [30, 50, 70, 88]) {
      const f = fixture(variant, facing, horizontal, height, width);
      if (!runtime.huntFieldWorkReachableV112(f, f.retarget)) continue;
      admitted++;
      for (const action of ['flay', 'harvest-head', 'harvest-spine', 'harvest-limb']) for (const method of methods) for (const index of [0, 1]) {
        const work = sample(f, .2, action, method, index);
        const cut = runtime.huntFieldWorkTimingV281(action, method, work.techniqueV281).cuts[0];
        for (const progress of [cut.start + .001, cut.end - .001]) {
          const current = sample(f, progress, action, method, index), frame = solve(f, current);
          const label = `${variant.id}/${facing}/${height}/${width}/${horizontal}/${current.techniqueV281}/${progress}`;
          assert.ok(distance(frame.anchors.handGrip, current.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112 + 1e-6,
            `${label}: real blade contact (${distance(frame.anchors.handGrip, current.workPoint)})`);
          for (const foot of ['footFront', 'footBack']) near(distance(point(frame, foot), point(f.standing, foot)), 0, `${label}: sole`);
        }
      }
    }
  }
  assert.ok(admitted > 100, `admitted source sites: ${admitted}`);
});

test('reduced motion holds each cutting stance still and pause/reload preserves its exact registered frame', () => {
  const f = fixture(variants.at(-1), -1);
  for (const action of actions) for (const method of methods) for (const index of [0, 1]) {
    const reference = sample(f, .23, action, method, index, { reducedMotion: true });
    const first = solve(f, reference);
    for (const progress of method === 'careful' ? [.26, .38, .48, .6] : [.21, .29, .33]) {
      const current = sample(f, progress, action, method, index, { reducedMotion: true });
      assert.equal(current.stroke, 0); assert.deepEqual(solve(f, current), first, `${current.techniqueV281}: stable cutting pose`);
    }
    for (const progress of [.06, .23, .5, .81, .91, .98]) {
      const work = sample(f, progress, action, method, index), snapshot = JSON.stringify(work);
      const restored = JSON.parse(snapshot);
      assert.deepEqual(solve(f, restored), solve(f, work));
      assert.deepEqual(runtime.solveHuntFieldWorkRigV281({ ...f.input, aimAngle: 1, handAimAngle: .6, wristAimAngle: -.9 }, work, f.retarget), solve(f, work));
      assert.equal(JSON.stringify(work), snapshot, 'no animation-owned mutation');
    }
  }
});

test('new cut and sound markers do not depend on frame count or repeat across interruption or restored techniques', () => {
  const f = fixture();
  for (const action of actions) for (const method of methods) for (const index of [0, 1]) {
    const observe = progress => ({ corpseId: 'body', work: sample(f, progress, action, method, index) });
    const all = runtime.huntFieldWorkCutEventsV281(observe(0), observe(1)), stepped = [];
    for (let frame = 0; frame < 120; frame++) stepped.push(...runtime.huntFieldWorkCutEventsV281(observe(frame / 120), observe((frame + 1) / 120)));
    assert.deepEqual(stepped, Array.from(all));
    for (const [before, after] of [[observe(.4), observe(.4)], [observe(.6), observe(.2)], [observe(.4), null],
      [null, observe(.7)], [observe(0), { corpseId: 'another', work: observe(1).work }],
      [observe(0), { corpseId: 'body', work: sample(f, 1, action, method, 1 - index) }]])
      assert.equal(runtime.huntFieldWorkCutEventsV281(before, after).length, 0);
    const duration = runtime.RITE_DURATIONS_V77[action];
    const feedback = progress => ({ operation: { corpseId: 'body', action, elapsed: progress * duration,
      methodV281: method, techniqueV281: observe(progress).work.techniqueV281 }, completedEventIds: [] });
    assert.deepEqual(Array.from(runtime.huntFieldWorkSoundsV112(feedback(.01), feedback(.1))), []);
    for (const cue of all) assert.deepEqual(Array.from(runtime.huntFieldWorkSoundsV112(feedback(cue.progress - .001), feedback(cue.progress + .001))), ['field-work']);
    assert.deepEqual(Array.from(runtime.huntFieldWorkSoundsV112(feedback(.8), feedback(.91))), []);
    assert.deepEqual(Array.from(runtime.huntFieldWorkSoundsV112(feedback(.4), feedback(.4))), []);
    assert.deepEqual(Array.from(runtime.huntFieldWorkSoundsV112({ operation: null, completedEventIds: [] }, feedback(.4))), []);
  }
});

test('suspended source points stay explicit and raise the working posture without changing soles', () => {
  const f = fixture();
  const options = { suspendedV281: true, incisionPointV281: { x: 351, y: 566 }, bracePointV281: { x: 338, y: 570 } };
  const floor = sample(f, .23, 'flay', 'careful', 0), elevated = sample(f, .23, 'flay', 'careful', 0, options);
  assert.ok(elevated.bodyPoseV281.rootY < floor.bodyPoseV281.rootY);
  assert.deepEqual(JSON.parse(JSON.stringify(elevated.incisionPoint)), options.incisionPointV281);
  const frame = solve(f, elevated);
  for (const foot of ['footFront', 'footBack']) near(distance(point(frame, foot), point(f.standing, foot)), 0, 'suspended-work sole');
  assert.ok(distance(frame.anchors.handGrip, elevated.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112, 'suspended-body contact');
});

test('admission checks the selected suspended source contact and rejects an old near-rim false positive', () => {
  let oldAdmitted = 0, rejected = 0, accepted = 0;
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1]) {
    for (const height of [84.48, 116, 153.6]) for (const horizontal of [20, 30, 40, 50, 60]) {
      const f = fixture(variant, facing, horizontal, height, 66);
      f.corpse.height = 96;
      if (!runtime.huntFieldWorkReachableV112(f, f.retarget)) continue;
      oldAdmitted++;
      const source = { suspendedV281: true, incisionPointV281: { x: f.corpse.x, y: 606.5 },
        bracePointV281: { x: f.corpse.x - facing * 6.93, y: 598.8 } };
      const options = { ...source, methodV281: 'quick', techniqueV281: 'head-quick-0' };
      const site = { ...f, action: 'harvest-head' };
      const reachable = runtime.huntFieldWorkReachableV281(site, options, f.retarget);
      assert.equal(runtime.huntFieldWorkReachableV281(site, { ...options, reducedMotion: true }, f.retarget), reachable);
      if (!reachable) { rejected++; continue; }
      accepted++;
      for (const progress of [.201, .23, .28, .32, .359]) {
        const work = sample(f, progress, 'harvest-head', 'quick', 0, source), frame = solve(f, work);
        assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112,
          'newly admitted source stays in physical contact');
      }
    }
  }
  assert.ok(oldAdmitted >= 90); assert.ok(rejected >= 16); assert.ok(accepted > 50);
  const far = fixture(variants[0], 1, 60, 84.48, 66); far.corpse.height = 96;
  const source = { suspendedV281: true, incisionPointV281: { x: far.corpse.x, y: 606.5 },
    bracePointV281: { x: far.corpse.x - 6.93, y: 598.8 } };
  const site = { ...far, action: 'harvest-head' };
  assert.equal(runtime.huntFieldWorkReachableV281(site, source, far.retarget), true, 'unchanged legacy near-rim admission');
  assert.equal(runtime.huntFieldWorkReachableV281(site, { ...source, methodV281: 'quick', techniqueV281: 'head-quick-0' }, far.retarget), false);
  assert.equal(runtime.huntFieldWorkReachableV281(site, { ...source, methodV281: 'quick', techniqueV281: 'spine-quick-0' }, far.retarget), false);
});

test('suspended torso and native elbow use the same selected-technique reach check as head and spine', () => {
  const acceptedByAction = new Map();
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1]) {
    for (const horizontal of [20, 40, 60]) {
      const f = fixture(variant, facing, horizontal, 116, 66); f.corpse.height = 96;
      for (const action of ['flay', 'harvest-head', 'harvest-spine', 'harvest-limb']) for (const method of methods) for (const index of [0, 1]) {
        const source = { suspendedV281: true,
          incisionPointV281: action === 'flay' ? { x: f.corpse.x, y: 554 + 70 * .58 } : action === 'harvest-limb'
            ? { x: f.corpse.x - 70 * 152 / 1484, y: 554 + 70 * 1170 / 1484 } : { x: f.corpse.x, y: 606.5 },
          bracePointV281: { x: f.corpse.x - facing * 6.93, y: 598.8 } };
        const options = { ...source, methodV281: method, techniqueV281: `${action.replace('harvest-', '')}-${method}-${index}` };
        if (!runtime.huntFieldWorkReachableV281({ ...f, action }, options, f.retarget)) continue;
        acceptedByAction.set(action, (acceptedByAction.get(action) ?? 0) + 1);
        for (const cut of runtime.huntFieldWorkTimingV281(action, method, options.techniqueV281).cuts) {
          for (const progress of [cut.start + .001, (cut.start + cut.end) / 2, cut.end - .001]) {
            const work = sample(f, progress, action, method, index, source), frame = solve(f, work);
            assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112,
              `${variant.id}/${facing}/${options.techniqueV281}: admitted native attachment stays on body`);
          }
        }
      }
    }
  }
  for (const action of ['flay', 'harvest-head', 'harvest-spine', 'harvest-limb'])
    assert.ok(acceptedByAction.get(action) >= 20, `${action}: accessible measured work sites`);
});

test('high suspended bodies remain workable from the real floor with a stable upright stance', () => {
  // Production native fixture: support y=482, corpse bottom y=564, feet y=624.
  // Both the small test actor and full marine must remain usable at this height.
  for (const [width, height] of [[40, 60], [66, 96]]) for (const facing of [-1, 1]) {
    const f = fixture(variants[0], facing, 22, 116, width);
    f.corpse.y = 564; f.corpse.height = height;
    const bodyHeight = Math.min(height * .8, 70), bodyWidth = width * .42, anklesY = 564 - bodyHeight;
    for (const action of ['flay', 'harvest-head', 'harvest-spine', 'harvest-limb']) for (const method of methods) for (const index of [0, 1]) {
      const source = { suspendedV281: true,
        incisionPointV281: action === 'flay' ? { x: f.corpse.x, y: anklesY + bodyHeight * .58 } : action === 'harvest-limb'
          ? { x: f.corpse.x - bodyHeight * 152 / 1484, y: anklesY + bodyHeight * 1170 / 1484 }
          : { x: f.corpse.x, y: anklesY + bodyHeight * .75 },
        bracePointV281: { x: f.corpse.x - facing * bodyWidth * .25, y: anklesY + bodyHeight * .64 } };
      const options = { ...source, methodV281: method, techniqueV281: `${action.replace('harvest-', '')}-${method}-${index}` };
      assert.equal(runtime.huntFieldWorkReachableV281({ ...f, action }, options, f.retarget), true,
        `${width}x${height}/${facing}/${options.techniqueV281}: usable from the floor`);
      for (const progress of [.05, .2, .4, .65, .8, .91, .98]) {
        const work = sample(f, progress, action, method, index, source), frame = solve(f, work);
        assert.ok(work.bodyPoseV281.rootY > 0, 'upright shift retains some knee flexion');
        for (const foot of ['footFront', 'footBack']) near(distance(point(frame, foot), point(f.standing, foot)), 0,
          `${options.techniqueV281}/${progress}: original sole`);
        for (const [a, b] of limbPairs) near(distance(point(frame, a), point(frame, b)),
          distance(point(f.standing, a), point(f.standing, b)), `${options.techniqueV281}: natural segment`);
        if (work.contact) assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= runtime.HUNT_FIELD_TOOL_LENGTH_V112,
          `${options.techniqueV281}/${progress}: blade contact`);
      }
    }
  }
});
