import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export { describeHuntSuspensionV271 } from './systems/huntSuspensionPresentationV271';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';
export { huntSuspensionLiftProgressV279 } from './systems/huntSuspensionTimingV279';
export { huntFieldWorkSoundsV112 } from './systems/huntFieldFeedbackV112';
export { RITE_DURATIONS_V77 } from './systems/ritesOfHuntV77';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} expected ${b}`);
const support = Object.freeze({ id: 'existing-tree-hook', x: 1140, y: 482, suitable: true });
const corpse = Object.freeze({ id: 'native-marine', x: 1160, y: 624, erased: false, supportId: null,
  hangingAt: null, defeatedAt: 1 });
const duration = r.RITE_DURATIONS_V77.hang;
const bodyPose = (progress, reducedMotion = false, extra = {}) => r.describeSuspendedCorpseV270({
  corpse, width: 66, height: 96, elapsed: 10 + progress * duration, reducedMotion,
  hoist: { support, progress, dropHeight: 82 }, ...extra,
});
const hands = (progress, reducedMotion = false) => r.describeHuntSuspensionV271({
  operation: { action: 'hang', elapsed: progress * duration, corpseId: corpse.id, supportId: support.id },
  corpse, support, duration, reducedMotion,
  player: { x: 1100, y: 508, width: 72, height: 116, grounded: true, climbing: false, facing: 1 },
});
const geometry = pose => plain({ anchor: { x: pose.anchor.x, y: pose.anchor.y }, ankles: pose.ankles, head: pose.head, neck: pose.neck,
  cableLength: pose.cableLength, cableSlack: pose.cableSlack, rotation: pose.rotation,
  bodyHeight: pose.bodyHeight, bodyWidth: pose.bodyWidth, limbSway: pose.limbSway, opacity: pose.opacity });

test('the body waits at its existing starting anchor while the hunter takes the line', () => {
  const start = geometry(bodyPose(0));
  for (const progress of [.01, .05, .10, .12]) {
    assert.deepEqual(geometry(bodyPose(progress)), start);
    near(bodyPose(progress).anchor.x, support.x); near(bodyPose(progress).anchor.y, support.y);
  }
  assert.equal(hands(.10).phase, 'take-line');
  assert.equal(bodyPose(.12).bodyHeight, 70, 'the marine uses the 82-unit drop with its 12-unit cable');
  assert.ok(bodyPose(.23).ankles.y < bodyPose(.12).ankles.y);
});

test('both native downward pulls lift the body and both returning hand strokes hold it', () => {
  for (const [early, late] of [[.16, .29], [.53, .66]]) {
    assert.ok(hands(late).pull > hands(early).pull, 'the same native hand descriptor is pulling down');
    assert.ok(bodyPose(late).ankles.y < bodyPose(early).ankles.y, 'the corpse rises during that downward pull');
  }
  for (const [early, late] of [[.33, .47], [.71, .84]]) {
    assert.ok(hands(late).pull < hands(early).pull, 'the hands return up the hauling strand');
    assert.deepEqual(geometry(bodyPose(late)), geometry(bodyPose(early)), 'the load stays fixed during the new grip');
  }
  near(r.huntSuspensionLiftProgressV279(.305), .5);
  near(r.huntSuspensionLiftProgressV279(.675), 1);
});

test('locking and releasing the hands cannot continue raising the body in either motion mode', () => {
  for (const reducedMotion of [false, true]) {
    const locked = geometry(bodyPose(.86, reducedMotion));
    for (const progress of [.9, .94, .98, 1]) {
      assert.equal(hands(progress, reducedMotion).phase, 'lock-line');
      assert.deepEqual(geometry(bodyPose(progress, reducedMotion)), locked);
    }
    assert.equal(hands(1, reducedMotion).settle, 0, 'hands still return to the native rest pose');
  }
});

test('the final lifted pose exactly meets the confirmed attachment, including the neck and head emitters', () => {
  for (const reducedMotion of [false, true]) {
    const last = bodyPose(1, reducedMotion);
    const first = r.describeSuspendedCorpseV270({ corpse: { ...corpse, supportId: support.id,
      hangingAt: support, x: support.x, y: support.y + 82, suspendedAtV270: 12.5 },
      width: 66, height: 96, elapsed: 12.5, reducedMotion });
    assert.deepEqual(geometry(last), geometry(first));
    assert.equal(last.hoisting, true); assert.equal(first.hoisting, false);
    near(first.cableLength, 12);
    near(first.cableLength + first.bodyHeight, 82);
  }
});

test('every progress boundary is continuous and the lift never reverses or overshoots', () => {
  for (const reducedMotion of [false, true]) {
    let previous = 0;
    for (let index = 0; index <= 1000; index++) {
      const progress = index / 1000;
      const lift = r.huntSuspensionLiftProgressV279(progress);
      assert.ok(lift >= previous - 1e-12 && lift >= 0 && lift <= 1);
      previous = lift;
    }
    for (const boundary of [.12, .305, .49, .675, .86]) {
      const before = bodyPose(boundary - 1e-7, reducedMotion), after = bodyPose(boundary + 1e-7, reducedMotion);
      assert.ok(Math.hypot(before.ankles.x - after.ankles.x, before.ankles.y - after.ankles.y) < .001);
      assert.ok(Math.abs(before.rotation - after.rotation) < 1e-5);
    }
  }
  for (const invalid of [NaN, Infinity, -Infinity, -10]) assert.equal(r.huntSuspensionLiftProgressV279(invalid), 0);
  assert.equal(r.huntSuspensionLiftProgressV279(10), 1);
});

test('motion preferences preserve the primary lift, visibility and cable while pause/restoration retain an exact pose', () => {
  assert.deepEqual(geometry(bodyPose(.33)), geometry(bodyPose(.47)), 'normal motion pauses for the grip change');
  for (let frame = 0; frame <= 100; frame++) {
    const normal = bodyPose(frame / 100), quiet = bodyPose(frame / 100, true);
    assert.deepEqual(plain(normal.ankles), plain(quiet.ankles));
    near(normal.cableLength, quiet.cableLength); near(normal.cableSlack, quiet.cableSlack);
    near(normal.opacity, quiet.opacity); near(normal.bodyHeight, quiet.bodyHeight);
    near(quiet.rotation, 0); near(quiet.limbSway, 0);
  }
  for (const reducedMotion of [false, true]) {
    const progress = .58, before = JSON.stringify({ corpse, support });
    const sample = bodyPose(progress, reducedMotion);
    const restored = bodyPose(progress, reducedMotion, { corpse: plain(corpse),
      hoist: { support: plain(support), progress, dropHeight: 82 } });
    assert.deepEqual(geometry(sample), geometry(restored));
    assert.deepEqual(geometry(bodyPose(progress, reducedMotion)), geometry(sample));
    assert.equal(JSON.stringify({ corpse, support }), before);
  }
});

test('an existing or legacy attachment ignores every unfinished hoist clock', () => {
  for (const suspendedAtV270 of [undefined, 12]) {
    const attached = { ...corpse, supportId: support.id, hangingAt: support, x: support.x,
      y: support.y + 82, suspendedAtV270 };
    const input = { corpse: attached, width: 66, height: 96, elapsed: 12.5 };
    const expected = geometry(r.describeSuspendedCorpseV270(input));
    for (const progress of [0, .23, .42, .58, .96, NaN]) {
      assert.deepEqual(geometry(r.describeSuspendedCorpseV270({ ...input,
        hoist: { support: { ...support, x: 300 }, progress, dropHeight: 100 } })), expected);
    }
  }
});

const observedWork = (progress, patch = {}) => ({
  completedEventIds: [],
  operation: progress === null ? null : { corpseId: corpse.id, supportId: support.id,
    action: 'hang', elapsed: progress * duration, ...patch },
});

test('one complete native hang has exactly two quiet accents during lifting and one confirmed latch', () => {
  const cues = [];
  let previous = observedWork(0);
  for (let frame = 1; frame < 300; frame++) {
    const progress = frame / 300, next = observedWork(progress);
    for (const sound of r.huntFieldWorkSoundsV112(previous, next)) cues.push({ sound, progress });
    previous = next;
  }
  assert.equal(cues.length, 2);
  for (const cue of cues) {
    assert.equal(cue.sound, 'field-work');
    assert.equal(hands(cue.progress).phase, 'haul');
    assert.ok(bodyPose(cue.progress).ankles.y < bodyPose(cue.progress - 1 / 300).ankles.y,
      'the audible accent accompanies actual upward load movement');
  }
  const completed = { ...observedWork(null), completedEventIds: ['hang:' + corpse.id] };
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(previous, completed)), ['field-secure']);
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(completed, completed)), []);
});

test('returning grips, pause, restored or interrupted work never replay a hauling stroke', () => {
  for (const [before, after] of [[.33, .47], [.71, .84], [.86, .99], [.26, .26], [.65, .2]]) {
    assert.deepEqual(plain(r.huntFieldWorkSoundsV112(observedWork(before), observedWork(after))), []);
  }
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(observedWork(null), observedWork(.6))), [], 'loading an operation is not a stroke');
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(observedWork(.2), observedWork(null))), [], 'interruption does not latch');
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(observedWork(NaN), observedWork(.6))), []);
  for (const patch of [{ corpseId: 'other-body' }, { supportId: 'other-support' }, { action: 'flay' }]) {
    assert.deepEqual(plain(r.huntFieldWorkSoundsV112(observedWork(.2, patch), observedWork(.6))), []);
  }
  const before = observedWork(.2), next = observedWork(.6), unchanged = JSON.stringify({ before, next });
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(before, next)), ['field-work'],
    'one long step crossing both markers preserves the existing one quiet cue per update bound');
  assert.equal(JSON.stringify({ before, next }), unchanged);
});
