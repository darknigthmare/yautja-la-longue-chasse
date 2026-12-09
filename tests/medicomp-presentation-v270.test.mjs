import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MEDICOMP_PHASE_SECONDS_V270, sampleMedicompV270, medicompPainCueCrossedV270,
  solveMedicompRigV270, medicompWoundAnchorV270, medicompKitAnchorV270, drawMedicompV270,
} from '../app/game/systems/medicompPresentationV270.ts';
import { solveHunterRig } from '../app/game/hunterRig.ts';

const treatment = (phase = 'application', remainingSeconds = .8, interrupted = false) => ({ phase, remainingSeconds, interrupted });
const rigInput = (facing = 1, scale = .3) => ({ pose: 'idle', phase: 0, facing, scale, worldX: 172, worldY: 256 });
const near = (a, b, epsilon = 1e-7) => assert.ok(Math.abs(a - b) <= epsilon, `${a} expected ${b}`);

test('all medical stages fit the existing saved two-phase duration, with no new gameplay timer', () => {
  assert.deepEqual(MEDICOMP_PHASE_SECONDS_V270, { preparation: .65, application: 1.25 });
  const sampled = [treatment('preparation', .65), treatment('preparation', .20),
    treatment('application', 1.10), treatment('application', .80), treatment('application', .40), treatment('application', .10)]
    .map(t => sampleMedicompV270(t));
  assert.deepEqual(sampled.map(x => x.stage), ['open-kit', 'draw-tool', 'position-tool', 'close-wound', 'recover', 'stow-kit']);
  assert.equal(sampled[0].progress, 0);
  near(sampleMedicompV270(treatment('application', 0)).progress, 1);
  assert.ok(sampled[3].pain > .9);
  assert.equal(sampleMedicompV270(treatment('application', 0)).settle, 0);
});

test('the paid-phase transition is continuous and restoration reproduces the exact frame', () => {
  const end = sampleMedicompV270(treatment('preparation', 0));
  const start = sampleMedicompV270(treatment('application', 1.25));
  for (const key of ['elapsed', 'progress', 'settle', 'kitOpen', 'drawer', 'toolReach', 'toolVisibility', 'toolClosure', 'pain', 'tremor', 'contact']) near(end[key], start[key]);
  for (const facing of [-1, 1]) {
    assert.deepEqual(solveMedicompRigV270(rigInput(facing), end), solveMedicompRigV270(rigInput(facing), start));
    const saved = Object.freeze(treatment());
    assert.deepEqual(sampleMedicompV270(saved), sampleMedicompV270(JSON.parse(JSON.stringify(saved))));
  }
});

test('interruption releases presentation, invalid snapshots never create a pose, and input is immutable', () => {
  for (const t of [undefined, null, treatment('application', .8, true), treatment('unknown', .2),
    treatment('preparation', 3), treatment('application', -1), treatment('application', Infinity), treatment('application', NaN)]) {
    assert.equal(sampleMedicompV270(t), null);
  }
  const saved = Object.freeze(treatment());
  const before = JSON.stringify(saved);
  sampleMedicompV270(saved); sampleMedicompV270(saved, { reducedMotion: true });
  assert.equal(JSON.stringify(saved), before);
});

test('the painful clamp emits exactly once across ordinary steps, pauses, interruption and checkpoint resume', () => {
  let remaining = 1.25, count = 0;
  for (let frame = 0; frame < 100; frame++) {
    const next = Math.max(0, remaining - 1 / 60);
    count += Number(medicompPainCueCrossedV270(treatment('application', remaining), next));
    remaining = next;
  }
  assert.equal(count, 1);
  assert.equal(medicompPainCueCrossedV270(treatment('application', 1.1), .2), true, 'large step still crosses once');
  assert.equal(medicompPainCueCrossedV270(treatment('application', 1), 1), false, 'pause');
  assert.equal(medicompPainCueCrossedV270(treatment('application', 1.05, true), .9), false, 'interrupted');
  assert.equal(medicompPainCueCrossedV270(treatment('application', .8), .7), false, 'restored after marker');
  assert.equal(medicompPainCueCrossedV270(treatment('application', .99), .98), false, 'exact marker already processed');
  assert.equal(medicompPainCueCrossedV270(treatment('preparation', .1), -.1), false, 'no dose yet');
  assert.equal(medicompPainCueCrossedV270(treatment('application', Infinity), .1), false);
});

test('feet remain planted and limb lengths stay unchanged throughout treatment in both facings and at three scales', () => {
  const links = [['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'], ['armBackUpper', 'armBackLower'],
    ['armBackLower', 'handBack'], ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront'], ['legBackUpper', 'legBackLower']];
  for (const facing of [-1, 1]) for (const scale of [.22, .45, 1]) for (const phase of ['preparation', 'application']) {
    for (let i = 0; i <= 20; i++) {
      const input = Object.freeze(rigInput(facing, scale));
      const original = solveHunterRig(input);
      const sample = sampleMedicompV270(treatment(phase, MEDICOMP_PHASE_SECONDS_V270[phase] * i / 20));
      const frame = solveMedicompRigV270(input, sample);
      for (const foot of ['footFront', 'footBack']) for (const coefficient of ['a', 'b', 'c', 'd', 'e', 'f']) near(frame.bones[foot][coefficient], original.bones[foot][coefficient]);
      for (const [a, b] of links) {
        const distance = rig => Math.hypot(rig.bones[a].e - rig.bones[b].e, rig.bones[a].f - rig.bones[b].f);
        near(distance(frame), distance(original));
      }
      for (const bone of Object.values(frame.bones)) assert.ok(Object.values(bone).every(Number.isFinite));
    }
  }
});

test('the real grip reaches the injured thigh with the 23-unit tool throughout the clamp, without stretching', () => {
  for (const facing of [-1, 1]) for (const scale of [.22, .45, 1]) for (const remaining of [1.01, .99, .9, .8, .7, .6, .5]) {
    const frame = solveMedicompRigV270(rigInput(facing, scale), sampleMedicompV270(treatment('application', remaining)));
    const wound = medicompWoundAnchorV270(frame);
    assert.ok(Math.hypot(wound.x - frame.anchors.handGrip.x, wound.y - frame.anchors.handGrip.y) <= 23 * scale + 1e-7);
  }
});

test('medical anchors mirror with the same skeleton, and reduced motion removes tremor while preserving the action', () => {
  const t = treatment(), sample = sampleMedicompV270(t), reduced = sampleMedicompV270(t, { reducedMotion: true });
  assert.equal(reduced.tremor, 0); assert.ok(sample.tremor !== 0);
  for (const key of ['progress', 'kitOpen', 'drawer', 'toolReach', 'toolVisibility', 'toolClosure', 'pain', 'contact']) near(sample[key], reduced[key]);
  const right = solveMedicompRigV270(rigInput(1), reduced), left = solveMedicompRigV270(rigInput(-1), reduced);
  for (const anchor of [medicompWoundAnchorV270, medicompKitAnchorV270]) {
    const r = anchor(right), l = anchor(left);
    near(r.y, l.y); near(r.x + l.x, 2 * right.bones.root.e - 2 * 5 * .3);
  }
});

test('the clamp returns to the open tray before the drawer closes and the hands release it', () => {
  const sampleAt = elapsed => sampleMedicompV270(treatment('application', 1.9 - elapsed), { reducedMotion: true });
  for (const facing of [-1, 1]) for (const elapsed of [1.50, 1.58, 1.62, 1.64, 1.66, 1.68, 1.72, 1.82, 1.88]) {
    const sample = sampleAt(elapsed), frame = solveMedicompRigV270(rigInput(facing, 1), sample);
    const kit = medicompKitAnchorV270(frame), stack = [], handles = [];
    const state = { globalAlpha: 1 };
    const ctx = new Proxy({ save() { stack.push(state.globalAlpha); }, restore() { state.globalAlpha = stack.pop(); } }, {
      get(target, key) {
        if (key in target) return target[key]; if (key in state) return state[key];
        return (...args) => { if (key === 'ellipse' && args[0] === -4 && args[1] === 0) handles.push(state.globalAlpha); };
      },
      set(target, key, value) { state[key] = value; return true; },
    });
    drawMedicompV270(ctx, sample, frame, { reducedMotion: true });
    assert.equal(handles.length, 1);
    if (elapsed >= 1.62 && elapsed <= 1.66) {
      assert.ok(handles[0] > 0, 'the tool is still visible while placed into its tray');
      near(sample.drawer, 1); near(sample.settle, 1);
      near(frame.anchors.handGrip.x, kit.x + 14 * facing); near(frame.anchors.handGrip.y, kit.y - 2);
    }
    if (sample.drawer < 1 || sample.settle < 1) {
      near(handles[0], 0, 1e-10, 'the closed kit cannot leave a clamp attached to the retreating hand');
    }
    assert.equal(stack.length, 0);
  }
});

test('the revised return, tray closure and standing transition have no discontinuous pose boundary', () => {
  const at = elapsed => sampleMedicompV270(treatment('application', 1.9 - elapsed), { reducedMotion: true });
  for (const facing of [-1, 1]) for (const boundary of [1.49, 1.62, 1.67, 1.75, 1.80]) {
    const before = at(boundary - 1e-6), after = at(boundary + 1e-6);
    for (const key of ['settle', 'toolReach', 'toolVisibility', 'drawer', 'kitOpen']) {
      assert.ok(Math.abs(after[key] - before[key]) < .001, `${boundary}: continuous ${key}`);
    }
    const first = solveMedicompRigV270(rigInput(facing), before), second = solveMedicompRigV270(rigInput(facing), after);
    for (const bone of ['handFront', 'handBack', 'head', 'torso', 'footFront', 'footBack']) {
      assert.ok(Math.hypot(first.bones[bone].e - second.bones[bone].e, first.bones[bone].f - second.bones[bone].f) < .001,
        `${boundary}/${facing}: continuous ${bone}`);
    }
  }
});

test('kit and clamp use balanced canvas transforms and blood opt-out excludes luminous residue', () => {
  const sample = sampleMedicompV270(treatment()), frame = solveMedicompRigV270(rigInput(), sample);
  function recorder() {
    const calls = []; let depth = 0;
    const target = { globalAlpha: 1, save() { depth++; }, restore() { depth--; assert.ok(depth >= 0); } };
    const ctx = new Proxy(target, {
      get(o, key) { if (key in o) return o[key]; return (...args) => { assert.ok(args.filter(x => typeof x === 'number').every(Number.isFinite)); calls.push([key, ...args]); }; },
      set(o, key, value) { calls.push([key, value]); o[key] = value; return true; },
    });
    return { ctx, calls, depth: () => depth };
  }
  for (const blood of [false, true]) {
    const f = recorder(); drawMedicompV270(f.ctx, sample, frame, { blood });
    assert.equal(f.depth(), 0);
    assert.equal(f.calls.some(([key, value]) => key === 'shadowColor' && value === '#8aff26'), blood);
    assert.ok(f.calls.some(([key]) => key === 'rotate'));
  }
});
