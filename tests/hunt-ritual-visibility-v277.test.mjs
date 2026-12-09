import assert from 'node:assert/strict';
import test from 'node:test';
import { describeSuspendedCorpseV270, huntCorpseRenderPassV277,
  suspendedCorpseVisualBoundsV277 } from '../app/game/systems/huntRitualPresentationV270.ts';

const attached = (more = {}) => ({ id: 'one-body', erased: false, supportId: 'native-hook',
  hangingAt: { x: 340, y: 300 }, x: 340, y: 382, defeatedAt: 8, suspendedAtV270: 12, ...more });
const poseFor = (corpse, more = {}) => describeSuspendedCorpseV270({ corpse,
  width: 60, height: 100, elapsed: 12.5, ...more });
const inside = (bounds, point) => point.x >= bounds.x && point.x <= bounds.x + bounds.width &&
  point.y >= bounds.y && point.y <= bounds.y + bounds.height;

test('only an existing finite attachment receives the foreground presentation pass', () => {
  assert.equal(huntCorpseRenderPassV277(attached()), 'front');
  for (const patch of [{ erased: true }, { supportId: null }, { hangingAt: null },
    { hangingAt: { x: Infinity, y: 300 } }, { hangingAt: { x: 340, y: NaN } }]) {
    assert.equal(huntCorpseRenderPassV277(attached(patch)), 'rear');
  }
  const before = attached({ supportId: null, hangingAt: null });
  const preview = poseFor(before, { hoist: { support: { x: 340, y: 300 }, progress: .9 } });
  assert.ok(preview?.hoisting);
  assert.equal(huntCorpseRenderPassV277(before, { corpseId: before.id, action: 'hang' }), 'rear',
    'a hauling preview must not cover the hands pulling the cable');
});

test('all cutting and extraction gestures keep their target below the existing hands and tool layers', () => {
  const corpse = attached();
  for (const action of ['flay', 'hang', 'harvest-hide', 'harvest-tissue', 'harvest-bone', 'harvest-skull']) {
    assert.equal(huntCorpseRenderPassV277(corpse, { corpseId: corpse.id, action }), 'rear', action);
    assert.equal(huntCorpseRenderPassV277(corpse, { corpseId: 'other-body', action }), 'front', action);
  }
  assert.equal(huntCorpseRenderPassV277(corpse, null), 'front', 'completed or interrupted work restores visibility');
});

test('analysis and markings do not change the attachment layer or create anatomical gestures', () => {
  for (const action of ['analyze', 'mark', 'erase', 'leave', 'drop']) {
    assert.equal(huntCorpseRenderPassV277(attached(), { corpseId: 'one-body', action }), 'front');
  }
});

test('render-pass selection preserves the exact native support, pose and simulation input', () => {
  const corpse = Object.freeze({ ...attached(), hangingAt: Object.freeze({ x: 340, y: 300 }) });
  for (const reducedMotion of [false, true]) {
    const before = poseFor(corpse, { reducedMotion });
    huntCorpseRenderPassV277(corpse, { corpseId: corpse.id, action: 'harvest-skull' });
    huntCorpseRenderPassV277(corpse);
    const after = poseFor(corpse, { reducedMotion });
    assert.deepEqual(after, before);
    assert.deepEqual(after.anchor, corpse.hangingAt);
    if (reducedMotion) { assert.equal(after.rotation, 0); assert.equal(after.limbSway, 0); }
  }
});

test('clip bounds contain the fixed support, full moving cable and inverted anatomy in both swing directions', () => {
  for (const elapsed of [12, 12.5, 13.8, 15, 23]) for (const reducedMotion of [false, true]) {
    const pose = poseFor(attached(), { elapsed, reducedMotion });
    const bounds = suspendedCorpseVisualBoundsV277(pose);
    assert.ok(Object.values(bounds).every(Number.isFinite));
    for (const point of [pose.anchor, pose.ankles, pose.head, pose.neck]) assert.ok(inside(bounds, point));
    const control = { x: (pose.anchor.x + pose.ankles.x) / 2 + pose.cableSlack,
      y: (pose.anchor.y + pose.ankles.y) / 2 };
    for (const t of [0, .1, .3, .5, .8, 1]) {
      const inverse = 1 - t;
      assert.ok(inside(bounds, {
        x: inverse * inverse * pose.anchor.x + 2 * inverse * t * control.x + t * t * pose.ankles.x,
        y: inverse * inverse * pose.anchor.y + 2 * inverse * t * control.y + t * t * pose.ankles.y,
      }));
    }
  }
});

test('wide hoist slack remains in visual clipping bounds without moving the admitted socket', () => {
  const corpse = attached({ x: 270, y: 440, supportId: null, hangingAt: null });
  const support = { x: 340, y: 300 };
  for (const progress of [0, .05, .3, .6, 1]) {
    const pose = poseFor(corpse, { hoist: { support, progress } });
    const bounds = suspendedCorpseVisualBoundsV277(pose);
    assert.ok(inside(bounds, pose.ankles)); assert.ok(inside(bounds, pose.head));
    assert.ok(inside(bounds, { x: (pose.anchor.x + pose.ankles.x) / 2 + pose.cableSlack,
      y: (pose.anchor.y + pose.ankles.y) / 2 }));
    assert.deepEqual(pose.anchor, support);
  }
});
