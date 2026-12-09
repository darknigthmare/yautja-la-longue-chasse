import assert from 'node:assert/strict';
import test from 'node:test';
import { describeSuspendedCorpseV270, describeFlayedHumanForearmsV273,
  drawFlayedHumanBodyV270, drawSuspendedCorpseV270 } from '../app/game/systems/huntRitualPresentationV270.ts';

const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${a} vs ${b}`);
const hanging = (more = {}) => ({ corpse: { x: 340, y: 382, erased: false, supportId: 'actual-hook',
  hangingAt: { x: 340, y: 300 }, defeatedAt: 8, suspendedAtV270: 12 }, width: 60, height: 100, elapsed: 12, ...more });
function recorder() {
  const calls = [];
  let depth = 0;
  const context = new Proxy({ globalAlpha: 1 }, {
    get(target, prop) { return prop in target ? target[prop] : (...args) => {
      if (prop === 'save') depth++;
      if (prop === 'restore') { depth--; assert.ok(depth >= 0); }
      for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(prop)} received ${arg}`);
      calls.push([prop, ...args]);
    }; },
    set(target, prop, value) { target[prop] = value; calls.push(['set', prop, value]); return true; },
  });
  return { context, calls, depth: () => depth };
}
const rotatePoint = (point, arm) => {
  const x = point.x - arm.pivot.x, y = point.y - arm.pivot.y;
  return { x: arm.pivot.x + x * Math.cos(arm.angle) - y * Math.sin(arm.angle),
    y: arm.pivot.y + x * Math.sin(arm.angle) + y * Math.cos(arm.angle) };
};

test('the actual hoist ends at the same resting elbow pose as its newly attached body', () => {
  const base = hanging();
  const hoisted = describeSuspendedCorpseV270({ ...base,
    corpse: { ...base.corpse, x: 310, y: 440, supportId: null, hangingAt: null, suspendedAtV270: undefined },
    hoist: { support: base.corpse.hangingAt, progress: 1, dropHeight: 82 } });
  const attached = describeSuspendedCorpseV270(base);
  assert.equal(hoisted.limbSway, 0); assert.equal(attached.limbSway, 0);
  assert.deepEqual(describeFlayedHumanForearmsV273(hoisted.bodyHeight, hoisted.limbSway),
    describeFlayedHumanForearmsV273(attached.bodyHeight, attached.limbSway));
  for (const key of ['ankles', 'head', 'neck']) {
    near(hoisted[key].x, attached[key].x); near(hoisted[key].y, attached[key].y);
  }
  near(hoisted.rotation, attached.rotation);
  const moving = describeSuspendedCorpseV270(hanging({ elapsed: 12.5 }));
  assert.notEqual(moving.limbSway, 0);
  assert.deepEqual(moving, describeSuspendedCorpseV270(hanging({ elapsed: 12.5 })), 'a paused simulation cannot move the body');
});

test('both measured elbows stay fixed while their intact forearms rotate within the existing clearance', () => {
  for (const height of [30, 64, 78, 92]) for (const sway of [-1, -.04, 0, .04, 1]) {
    const arms = describeFlayedHumanForearmsV273(height, sway);
    const rest = describeFlayedHumanForearmsV273(height, 0);
    assert.equal(arms.length, 2);
    for (let index = 0; index < arms.length; index++) {
      const arm = arms[index];
      assert.deepEqual(arm.pivot, rest[index].pivot);
      near(Math.hypot(arm.tip.x - arm.pivot.x, arm.tip.y - arm.pivot.y), rest[index].length);
      assert.ok(Math.abs(arm.angle) <= .14);
      for (const point of arm.clip) {
        const moved = rotatePoint(point, arm);
        assert.ok(moved.y <= height + 1, 'fingers retain the existing minimum 18 px suspension clearance');
        assert.ok(moved.y > height * .74, 'the forearm never reaches the cable or torso');
      }
    }
  }
  assert.deepEqual(describeFlayedHumanForearmsV273(NaN, .04), []);
  assert.deepEqual(describeFlayedHumanForearmsV273(0, .04), []);
});

test('native suspended humans really render two jointed arm crops while ground and quiet bodies retain the original sprite', () => {
  const image = { name: 'registered-human-alpha' };
  const pose = describeSuspendedCorpseV270(hanging({ elapsed: 12.5 }));
  const moving = recorder(); drawSuspendedCorpseV270(moving.context, pose,
    { kind: 'human', flayed: true, humanImage: image, skullRemoved: true });
  const draws = moving.calls.filter(call => call[0] === 'drawImage');
  assert.equal(draws.length, 3); assert.ok(draws.every(call => call[1] === image));
  assert.deepEqual(draws[0].slice(2, 6), [323, 7, 364, 1507], 'the tronc, eyelet and source identity stay unchanged');
  assert.deepEqual(draws.slice(1).map(call => call.slice(2, 6)), [[323, 1180, 112, 334], [568, 1180, 119, 334]]);
  for (const arm of describeFlayedHumanForearmsV273(pose.bodyHeight, pose.limbSway)) {
    assert.ok(moving.calls.some(call => call[0] === 'rotate' && call[1] === arm.angle));
    assert.ok(moving.calls.some(call => call[0] === 'translate' && call[1] === arm.pivot.x && call[2] === arm.pivot.y));
  }
  assert.equal(moving.calls.filter(call => call[0] === 'clip' && call[1] === 'evenodd').length, 1,
    'one body mask removes original forearms and the already harvested head together');
  assert.equal(moving.depth(), 0);
  const ground = recorder(); drawFlayedHumanBodyV270(ground.context, image, 92, false);
  assert.equal(ground.calls.filter(call => call[0] === 'drawImage').length, 1); assert.equal(ground.depth(), 0);
  const quiet = recorder(); drawSuspendedCorpseV270(quiet.context,
    describeSuspendedCorpseV270(hanging({ elapsed: 12.5, reducedMotion: true })),
    { kind: 'human', flayed: true, humanImage: image });
  assert.equal(quiet.calls.filter(call => call[0] === 'drawImage').length, 1); assert.equal(quiet.depth(), 0);
});

test('missing or malformed suspension age cannot restart a violent swing or send invalid coordinates to Canvas', () => {
  for (const suspendedAtV270 of [undefined, NaN, Infinity]) {
    const input = hanging(); input.corpse.suspendedAtV270 = suspendedAtV270;
    const pose = describeSuspendedCorpseV270(input);
    assert.ok(Math.abs(pose.rotation) <= .012);
    assert.ok(Math.abs(pose.limbSway) < 1e-8);
    const r = recorder(); drawSuspendedCorpseV270(r.context, pose,
      { kind: 'human', flayed: true, humanImage: {}, skullRemoved: true });
    assert.equal(r.depth(), 0);
  }
  const base = hanging();
  const preview = describeSuspendedCorpseV270({ ...base,
    corpse: { ...base.corpse, supportId: null, hangingAt: null },
    hoist: { support: base.corpse.hangingAt, progress: .5, dropHeight: NaN } });
  assert.ok(Number.isFinite(preview.bodyHeight));
  const r = recorder(); drawFlayedHumanBodyV270(r.context, {}, NaN, false, .03);
  assert.deepEqual(r.calls, []);
});
