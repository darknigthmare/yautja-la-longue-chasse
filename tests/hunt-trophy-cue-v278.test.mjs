import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutHuntTrophyCueV278 } from '../app/game/systems/huntTrophyCueV278.ts';

const source = Object.freeze({ x: 400, y: 318 });
const body = Object.freeze({ x: 366, y: 250, width: 68, height: 110 });
const viewport = { left: 0, right: 960 };

test('a suspended body keeps the whole secondary label, icon and leader outside its silhouette', () => {
  const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 150, viewport });
  assert.equal(result.compact, true);
  assert.ok(result.point.x - 75 > body.x + body.width);
  assert.ok(result.leader.from.x > body.x + body.width);
  assert.ok(result.leader.to.x > body.x + body.width);
  assert.equal(result.labelMaxWidth, 150);
  assert.equal(result.side, 1);
  assert.deepEqual(source, { x: 400, y: 318 }, 'the actual pickup anchor is never changed');
  assert.deepEqual(body, { x: 366, y: 250, width: 68, height: 110 });
});

test('at the right edge the readable cue uses the left flank without covering the cable', () => {
  const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 150,
    viewport: { left: 0, right: 470 } });
  assert.equal(result.compact, true);
  assert.ok(result.point.x + 75 < body.x);
  assert.ok(result.point.x - 75 >= 8);
  assert.ok(result.leader.to.x < body.x);
  assert.equal(result.side, -1);
});

test('a narrow viewport limits the actual label width instead of putting the cue off screen', () => {
  const narrow = { left: 300, right: 500 };
  const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 150, viewport: narrow });
  assert.equal(result.compact, true);
  assert.ok(result.labelMaxWidth > 0 && result.labelMaxWidth < 150);
  const halfWidth = Math.max(19, result.labelMaxWidth / 2);
  assert.ok(result.point.x - halfWidth >= narrow.left + 8);
  assert.ok(result.point.x + halfWidth <= narrow.right - 8);
  assert.ok(result.point.x - halfWidth >= body.x + body.width + 12);
  assert.deepEqual(source, { x: 400, y: 318 });
});

test('a retained flank avoids the 242-unit jump at the exact fit threshold', () => {
  const edgeViewport = { left: 0, right: 604 };
  const before = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 150, viewport: edgeViewport });
  const after = layoutHuntTrophyCueV278({ source, protectedBounds: { ...body, x: body.x + .1 },
    labelWidth: 150, viewport: edgeViewport, preferredSide: before.side });
  assert.equal(before.side, 1);
  assert.equal(after.side, before.side);
  assert.ok(Math.abs(after.point.x - before.point.x) < 1);
  assert.ok(after.point.x + after.labelMaxWidth / 2 <= edgeViewport.right - 8);
  assert.ok(after.point.x - after.labelMaxWidth / 2 > body.x + .1 + body.width);
});

test('without room for a flank the full cue and leader move above the protected cable and body', () => {
  const narrow = { left: 350, right: 450, top: 0, bottom: 540 };
  const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 150,
    viewport: narrow, preferredSide: 1 });
  assert.equal(result.side, 1);
  assert.ok(result.point.y + 19 <= body.y - 12);
  assert.ok(result.point.y - 62 >= narrow.top + 8);
  assert.ok(result.point.x - result.labelMaxWidth / 2 >= narrow.left + 8);
  assert.ok(result.point.x + result.labelMaxWidth / 2 <= narrow.right - 8);
  assert.ok(result.leader.from.y < body.y && result.leader.to.y < body.y);
});

test('a protected body at the upper edge sends a narrow-viewport cue below it', () => {
  const topBody = { ...body, y: 15 };
  const result = layoutHuntTrophyCueV278({ source: { x: 400, y: 50 }, protectedBounds: topBody,
    labelWidth: 150, viewport: { left: 350, right: 450, top: 0, bottom: 540 }, preferredSide: -1 });
  assert.equal(result.side, -1);
  assert.ok(result.point.y - 62 >= topBody.y + topBody.height + 12);
  assert.ok(result.point.y + 19 <= 532);
  assert.ok(result.leader.from.y > topBody.y + topBody.height);
  assert.ok(result.leader.to.y > topBody.y + topBody.height);
});

test('compact side cues keep their label and ring within vertical viewport edges', () => {
  const topBody = { ...body, y: 15 };
  const result = layoutHuntTrophyCueV278({ source: { x: 400, y: 50 }, protectedBounds: topBody,
    labelWidth: 150, viewport: { ...viewport, top: 0, bottom: 540 } });
  assert.ok(result.point.y - 62 >= 8);
  assert.ok(result.point.y + 19 <= 532);
  assert.ok(result.point.x - result.labelMaxWidth / 2 > topBody.x + topBody.width);
});

test('ordinary drops and already clear cues preserve their exact original position and size', () => {
  for (const protectedBounds of [undefined, { x: 650, y: 250, width: 68, height: 110 },
    { ...body, y: 440 }, { ...body, width: NaN }]) {
    const result = layoutHuntTrophyCueV278({ source, protectedBounds, labelWidth: 150, viewport });
    assert.deepEqual(result, { point: source, compact: false, leader: null, labelMaxWidth: 150 });
  }
});

test('a suspended body fully outside any camera edge cannot pull its trophy annotation back on screen', () => {
  for (const viewport of [
    { left: 600, right: 1880, top: 0, bottom: 720 },
    { left: -1000, right: 300, top: 0, bottom: 720 },
    { left: 0, right: 1280, top: 600, bottom: 1320 },
    { left: 0, right: 1280, top: -720, bottom: 200 },
    { left: 434, right: 1000, top: 0, bottom: 720 },
    { left: 0, right: 366, top: 0, bottom: 720 },
    { left: 0, right: 1280, top: 360, bottom: 1080 },
    { left: 0, right: 1280, top: -470, bottom: 250 },
  ]) {
    const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 0, viewport });
    assert.deepEqual(result, { point: source, compact: false, leader: null, labelMaxWidth: 0 });
  }
});

test('a body still partially visible keeps its annotation outside the visible silhouette', () => {
  for (const viewport of [
    { left: 400, right: 1280, top: 0, bottom: 720 },
    { left: -800, right: 400, top: 0, bottom: 720 },
    { left: 0, right: 1280, top: 300, bottom: 1020 },
    { left: 0, right: 1280, top: -420, bottom: 300 },
  ]) {
    const result = layoutHuntTrophyCueV278({ source, protectedBounds: body, labelWidth: 0, viewport });
    assert.equal(result.compact, true);
    assert.ok(result.point.x + 19 <= body.x || result.point.x - 19 >= body.x + body.width ||
      result.point.y + 19 <= body.y || result.point.y - 62 >= body.y + body.height);
    assert.deepEqual(source, { x: 400, y: 318 });
  }
});
