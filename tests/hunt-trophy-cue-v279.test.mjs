import assert from 'node:assert/strict';
import test from 'node:test';
import { carriedHuntTrophyCueBoundsV279, layoutHuntTrophyCueV278 } from '../app/game/systems/huntTrophyCueV278.ts';

const makeInput = () => ({ corpse: { x: 1197.23, y: 624 }, bodySize: { width: 40, height: 60 },
  carrier: { x: 1123.23, y: 508, width: 72, height: 116 },
  cable: { anchor: { x: 1173.23, y: 617 }, frontGrip: { x: 1170.79, y: 575.31 },
    backGrip: { x: 1170.37, y: 568.19 }, control: { x: 1172.01, y: 597.71 },
    tail: { x: 1168.56, y: 574.84 }, collarRadius: { x: 1.6, y: 3.625 } } });
const contains = (bounds, point) => point.x >= bounds.x && point.x <= bounds.x + bounds.width &&
  point.y >= bounds.y && point.y <= bounds.y + bounds.height;

test('the carried envelope covers ground artwork, the whole curved strap and its carrier without changing inputs', () => {
  const input = makeInput(), before = JSON.stringify(input);
  const bounds = carriedHuntTrophyCueBoundsV279(input); assert.ok(bounds);
  for (const point of [{ x: 1173.23, y: 611 }, { x: 1221.23, y: 624 },
    { x: 1123.23, y: 508 }, { x: 1195.23, y: 624 }]) assert.ok(contains(bounds, point));
  const { anchor, control, frontGrip } = input.cable;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t;
    assert.ok(contains(bounds, { x: a * anchor.x + b * control.x + c * frontGrip.x,
      y: a * anchor.y + b * control.y + c * frontGrip.y }));
  }
  const source = { x: 1197.23, y: 582 };
  const cue = layoutHuntTrophyCueV278({ source, protectedBounds: bounds, labelWidth: 108,
    viewport: { left: 550, right: 1830, top: 0, bottom: 720 } });
  assert.equal(cue.compact, true); assert.ok(cue.point.x - 54 > bounds.x + bounds.width);
  assert.equal(JSON.stringify(input), before); assert.deepEqual(source, { x: 1197.23, y: 582 });
});

test('adapted palms beyond the physics rectangle remain protected on both sides', () => {
  for (const facing of [-1, 1]) {
    const input = makeInput();
    input.cable.frontGrip = { x: input.carrier.x + facing * 120, y: 460 };
    input.cable.backGrip = { x: input.carrier.x + facing * 100, y: 470 };
    const bounds = carriedHuntTrophyCueBoundsV279(input);
    assert.ok(contains(bounds, input.cable.frontGrip)); assert.ok(contains(bounds, input.cable.backGrip));
    const cue = layoutHuntTrophyCueV278({ source: { x: 1197.23, y: 582 }, protectedBounds: bounds,
      labelWidth: 108, viewport: { left: 550, right: 1830, top: 0, bottom: 720 } });
    assert.equal(cue.compact, true); assert.ok(cue.point.x - 54 > bounds.x + bounds.width);
  }
});

test('invalid or overflowing presentation geometry leaves the existing cue unchanged', () => {
  for (const change of [input => { input.bodySize.width = NaN; }, input => { input.bodySize.height = 0; },
    input => { input.carrier.width = -1; }, input => { input.cable.control.x = Infinity; },
    input => { input.cable.collarRadius.y = -2; },
    input => { input.carrier.x = Number.MAX_VALUE; input.carrier.width = Number.MAX_VALUE; }]) {
    const input = makeInput(); change(input);
    const bounds = carriedHuntTrophyCueBoundsV279(input); assert.equal(bounds, null);
    const source = { x: 1197.23, y: 582 };
    const cue = layoutHuntTrophyCueV278({ source, protectedBounds: bounds, labelWidth: 108,
      viewport: { left: 550, right: 1830 } });
    assert.deepEqual(cue, { point: source, compact: false, leader: null, labelMaxWidth: 108 });
  }
});
