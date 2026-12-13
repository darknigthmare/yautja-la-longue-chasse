import assert from 'node:assert/strict';
import test from 'node:test';
import { build, stop } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..'), temporary = await mkdtemp(join(tmpdir(), 'canopy-carry-fit-v264-'));
const output = join(temporary, 'fit.cjs');
await build({ absWorkingDir: root, entryPoints: ['tests/helpers/canopy-carry-v264.fixture.ts'], bundle: true,
  platform: 'node', format: 'cjs', minify: true, outfile: output, logLevel: 'silent' }); stop();
const api = createRequire(import.meta.url)(output);
const near = (a, b, note = '', epsilon = 1e-7) => assert.ok(Math.abs(a - b) <= epsilon, `${note}: ${a} != ${b}`);
const motionAt = (heading = 0, speed = 0, phase = 0, zoom = 1) => ({ x: 300, y: 300, heading, speed,
  distance: phase * 95, tick: phase * 240, zoom });
const ground = { x: -50, y: -18, heading: 0, approach: { x: 0, y: 0 } };
const metrics = { poses: 0, gestures: 0, maxHandError: 0, nativeScaleError: 0, bodies: [] };
try {
  await test('V264 keeps the native compact pack clear of the floor throughout the eight anatomical gait cycles', () => {
    for (const id of api.CARRY_BODIES_V264) {
      const visual = api.carryVisualV264(id), before = JSON.stringify(visual), carry = api.createCanopyCarryV262();
      let oldMin = Infinity, newMin = Infinity, lift = null;
      for (const heading of [0, Math.PI]) for (const speed of [0, 30, 120, 145, 146, 220, 300, 500]) for (let step = 0; step <= 64; step++) {
        const motion = motionAt(heading, speed, step / 64);
        const old = api.solveCanopyCarryPoseV262(visual, motion, carry, { x: 250, y: 285.6 });
        const now = api.solveCanopyCarryPoseV264(visual, motion, carry, { x: 250, y: 285.6 });
        oldMin = Math.min(oldMin, motion.y - api.canopyCompactBottomV264(old.matrix));
        newMin = Math.min(newMin, now.compactGroundClearance);
        assert.ok(now.compactGroundClearance >= 4 - 1e-7, `${id} ${speed} ${step}: ${now.compactGroundClearance}`);
        if (lift === null) lift = now.dorsalLift; else near(now.dorsalLift, lift, 'fixed anatomical attachment');
        const source = { x: 529, y: 804 }, oldAnchor = api.transformPoint(api.invertAffine(now.frame.bones.torso), api.transformPoint(old.matrix, source));
        const anchor = api.transformPoint(api.invertAffine(now.frame.bones.torso), api.transformPoint(now.matrix, source));
        near(anchor.x, oldAnchor.x, 'attachment x'); near(anchor.y, oldAnchor.y - lift, 'attachment y');
        for (const field of ['a', 'b', 'c', 'd']) near(now.matrix[field], old.matrix[field], 'native pack scale and orientation');
        const scaleError = Math.abs(Math.hypot(now.matrix.a, now.matrix.b) - 220 / 1536);
        metrics.nativeScaleError = Math.max(metrics.nativeScaleError, scaleError);
        assert.deepEqual(now.frame.localMatrices, old.frame.localMatrices, 'carried pack must not change walking anatomy');
        metrics.poses++;
      }
      assert.equal(JSON.stringify(visual), before, 'appearance/equipment unchanged');
      if (id === 'young') assert.ok(oldMin < 0, 'the historical Young floor overlap must be reproduced');
      metrics.bodies.push({ id, oldMin, newMin, lift });
    }
  });
  await test('V264 lift/place retain two measured hand contacts, native limb lengths and the original ground endpoint', () => {
    for (const id of api.CARRY_BODIES_V264) for (const heading of [0, Math.PI]) for (const kind of ['lift', 'place']) {
      const visual = api.carryVisualV264(id), before = JSON.stringify(visual);
      const facing = Math.cos(heading) >= 0 ? 1 : -1;
      const placement = { ...ground, heading, x: -50 * facing };
      for (let tick = 0; tick <= 72; tick++) {
        const carry = { ...api.createCanopyCarryV262(), gesture: { kind, startTick: 0, ground: placement, approachFrom: null } };
        const motion = { ...motionAt(heading), tick }, point = { x: 300 + placement.x, y: 300 + placement.y * .8 };
        const old = api.solveCanopyCarryPoseV262(visual, motion, carry, point), now = api.solveCanopyCarryPoseV264(visual, motion, carry, point);
        metrics.maxHandError = Math.max(metrics.maxHandError, now.contactError);
        assert.ok(now.contactError < 1e-6, `${id} ${kind} ${tick}: ${now.contactError}`);
        for (const [bone, matrix] of Object.entries(old.frame.localMatrices)) {
          const next = now.frame.localMatrices[bone]; near(next.e, matrix.e, `${bone} length x`); near(next.f, matrix.f, `${bone} length y`);
          near(Math.hypot(next.a, next.b), Math.hypot(matrix.a, matrix.b), `${bone} scale`);
          near(Math.hypot(next.c, next.d), Math.hypot(matrix.c, matrix.d), `${bone} scale`);
        }
        if (now.reach > .9999) {
          const offsets = api.mountedHunterContactOffsets(api.traversalInspectionAppearanceV260(visual.appearance), true);
          for (const [i, hand] of ['handFront', 'handBack'].entries()) {
            const actual = api.transformPoint(now.frame.bones[hand], offsets[hand]);
            near(actual.x, now.contacts[i].x, hand + ' x'); near(actual.y, now.contacts[i].y, hand + ' y');
          }
        }
        if (kind === 'lift' && tick === 0 || kind === 'place' && tick === 72) assert.deepEqual(now.matrix, old.matrix, 'same parked endpoint');
        metrics.gestures++;
      }
      assert.equal(JSON.stringify(visual), before);
    }
  });
  await test('V264 fit is independent of zoom, reduced motion and visual equipment inspection', () => {
    for (const id of api.CARRY_BODIES_V264) {
      const visual = api.carryVisualV264(id), dressed = api.carryVisualV264(id, false), carry = api.createCanopyCarryV262();
      const lift = api.canopyDorsalLiftV264(visual); near(lift, api.canopyDorsalLiftV264(dressed));
      for (const zoom of [.6, 1, 1.9]) for (const reducedMotion of [false, true]) {
        const motion = { ...motionAt(Math.PI, 300, .75, zoom), reducedMotion };
        const pose = api.solveCanopyCarryPoseV264(visual, motion, carry, { x: 250, y: 285.6 });
        near(pose.dorsalLift, lift); near(Math.hypot(pose.matrix.a, pose.matrix.b) / zoom, 220 / 1536);
        assert.ok(pose.compactGroundClearance >= 4 - 1e-7);
      }
      const before = JSON.stringify(dressed);
      api.solveCanopyCarryPoseV264(dressed, motionAt(), carry, { x: 250, y: 285.6 });
      assert.equal(JSON.stringify(dressed), before);
    }
  });
  console.log('V264_CARRY_METRICS ' + JSON.stringify(metrics));
} finally { await rm(temporary, { recursive: true, force: true }); }
