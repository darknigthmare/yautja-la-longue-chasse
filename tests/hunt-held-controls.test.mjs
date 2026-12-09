import assert from "node:assert/strict";
import test from "node:test";
import { HuntHeldControls } from "../app/game/huntHeldControls.ts";

test("releasing either pointer preserves another hold of the same action", () => {
  for (const order of [[11, 12], [12, 11]]) {
    const held = new HuntHeldControls();
    assert.equal(held.hold("right", 11), true);
    assert.equal(held.hold("right", 12), false);
    held.release("right", order[0]);
    assert.equal(held.has("right"), true);
    held.release("right", order[0]);
    assert.equal(held.has("right"), true, "Pointer-up and loss of capture may both arrive");
    held.release("right", order[1]);
    assert.equal(held.has("right"), false);
  }
});

test("keyboard focus loss and pointer cancel release only the matching source", () => {
  const held = new HuntHeldControls();
  assert.equal(held.hold("aim", 4), true);
  assert.equal(held.hold("aim", "Enter"), false);
  assert.equal(held.hold("aim", " "), false);
  assert.equal(held.hold("up", 7), true);
  held.release("aim", "Enter");
  held.release("aim", " ");
  assert.equal(held.has("aim"), true);
  held.release("aim", 4);
  assert.equal(held.has("aim"), false);
  assert.equal(held.has("up"), true);
});

test("an automatic lost-capture after pointer-up no longer owns the held leap", () => {
  for (const [releasedPointer, remainingPointer] of [[11, 12], [12, 11]]) {
    const held = new HuntHeldControls();
    held.hold("leap", releasedPointer);
    held.hold("leap", remainingPointer);
    assert.equal(held.hasSource("leap", releasedPointer), true);
    held.release("leap", releasedPointer);
    assert.equal(held.has("leap"), true);
    assert.equal(held.hasSource("leap", releasedPointer), false,
      "The subsequent lost-capture must not cancel the other pointer's preparation");
    assert.equal(held.hasSource("leap", remainingPointer), true,
      "An actual cancellation of the remaining pointer must still cancel its preparation");
    assert.equal(held.hasSource("jump", remainingPointer), false);
  }
});

test("keyboard sources can be cancelled on blur independently of a pointer hold", () => {
  const held = new HuntHeldControls();
  held.hold("leap", 7);
  held.hold("leap", "Enter");
  held.hold("leap", " ");
  assert.equal(held.hasSource("leap", "Enter"), true);
  assert.equal(held.hasSource("leap", " "), true);
  held.release("leap", "Enter");
  held.release("leap", " ");
  assert.equal(held.hasSource("leap", "Enter"), false);
  assert.equal(held.hasSource("leap", " "), false);
  assert.equal(held.hasSource("leap", 7), true);
  held.clear();
  assert.equal(held.hasSource("leap", 7), false);
});

test("pause, restart and focus loss can clear all sources before the next action", () => {
  const held = new HuntHeldControls();
  held.hold("jump", 11);
  held.hold("jump", 12);
  held.hold("right", " ");
  held.clear();
  assert.equal(held.has("jump"), false);
  assert.equal(held.has("right"), false);
  held.release("jump", 12);
  assert.equal(held.hold("jump", 11), true, "A resumed hunt starts with a fresh input edge");
});

test('held controls spread like the Set they replace: each held action once, in the order it was first held', () => {
  const held = new HuntHeldControls();
  held.hold('up', 1); held.hold('aim', 2); held.hold('up', 3);
  assert.deepEqual([...held], ['up', 'aim']);
  held.release('up', 1);
  assert.deepEqual([...held], ['up', 'aim'], 'une autre touche tient encore « up »');
  held.release('up', 3);
  assert.deepEqual([...held], ['aim']);
  held.clear();
  assert.deepEqual([...held], []);
});
