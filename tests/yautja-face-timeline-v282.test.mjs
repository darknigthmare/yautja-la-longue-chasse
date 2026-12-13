import assert from "node:assert/strict";
import test from "node:test";
import {
  attachHuntVocalReceipt, releaseHuntFaceVoice, sampleHuntFace, triggerHuntFaceCue,
} from "../app/game/huntFacePerformance.ts";

const sample = (owner, now, options = {}) => sampleHuntFace(owner, {
  morph: "classic", now, reduceMotion: true, ...options,
});
const lowerFace = value => ({ jawOpen: value.jawOpen, throatCompression: value.throatCompression,
  mandibles: value.mandibles });
const neutralLowerFace = { jawOpen: 0, throatCompression: 0,
  mandibles: { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 } };

test("an already finished silent facial action cannot replay after scene time rewinds", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "pain", 0, null);
  assert.ok(sample(owner, .3).jawOpen > .6);
  sample(owner, 1);
  assert.equal(sample(owner, 1.2).jawOpen, 0, "the former action had visibly finished");
  const rewound = sample(owner, .3);
  assert.equal(rewound.cue, "idle");
  assert.deepEqual(lowerFace(rewound), neutralLowerFace);
  assert.deepEqual(lowerFace(sample(owner, .4)), neutralLowerFace);
});

test("rewinding before a still-active silent onset consumes it instead of scheduling a replay", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "roar", 1, null);
  assert.ok(sample(owner, 1.7).jawOpen > .9);
  assert.deepEqual(lowerFace(sample(owner, .8)), neutralLowerFace);
  assert.deepEqual(lowerFace(sample(owner, 1.7)), neutralLowerFace,
    "crossing the old onset again must not reopen the mouth");
  assert.deepEqual(lowerFace(sample(owner, 1.85)), neutralLowerFace);
});

test("scene rewinds consume old deliberate blinks and observation gestures", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "observe", 0);
  triggerHuntFaceCue(owner, "blink", 0);
  sample(owner, 0);
  const active = sample(owner, .1);
  assert.ok(active.leftBlink > .9);
  assert.ok(active.gazeX > 0);
  sample(owner, 5);
  const rewound = sample(owner, .1);
  assert.equal(rewound.leftBlink, 0);
  assert.equal(rewound.rightBlink, 0);
  assert.equal(rewound.gazeX, 0);
  assert.equal(rewound.gazeY, 0);
  assert.equal(rewound.cue, "idle");
  assert.equal(sample(owner, .3).gazeX, 0);
});

test("an independent live audio receipt continues through a scene rewind without restarting its clock", () => {
  const owner = {}, clock = { age: .7, reads: 0 };
  const receipt = { cue: "roar", source: "synth", startedAt: 10, duration: 2.1,
    time: () => { clock.reads++; return clock.age; } };
  triggerHuntFaceCue(owner, "roar", 5, receipt);
  const before = sample(owner, 5.2);
  clock.age = .8;
  const after = sample(owner, .2);
  assert.equal(after.cue, "roar");
  assert.equal(after.jawOpen, 1);
  assert.equal(clock.reads, 2, "sampling does not request or invent another sound");
  assert.notDeepEqual(after.mandibles, before.mandibles, "the received audio age continues to advance");
  clock.age = null;
  sample(owner, .3);
  assert.deepEqual(lowerFace(sample(owner, .5)), neutralLowerFace,
    "a subsequently ended audio receipt still releases normally");
});

test("a refused pending request cannot restore a previous silent action from the old timeline", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "pain", 1, null);
  sample(owner, 1.3);
  triggerHuntFaceCue(owner, "growl", 1.4);
  sample(owner, .2);
  attachHuntVocalReceipt(owner, null);
  assert.deepEqual(lowerFace(sample(owner, 1.3)), neutralLowerFace,
    "rejection cannot roll back to the consumed pre-rewind expression");
  assert.deepEqual(lowerFace(sample(owner, 1.45)), neutralLowerFace);
});

test("a pending request retains its still-audible predecessor across the scene discontinuity", () => {
  const owner = {}, clock = { age: .7 };
  const receipt = { cue: "roar", source: "synth", startedAt: 10, duration: 2.1, time: () => clock.age };
  attachHuntVocalReceipt(owner, receipt);
  sample(owner, 5);
  triggerHuntFaceCue(owner, "click", 5.1);
  clock.age = .8;
  assert.equal(sample(owner, .2).cue, "roar");
  attachHuntVocalReceipt(owner, null);
  clock.age = .9;
  assert.equal(sample(owner, .3).cue, "roar");
});

test("fresh gestures and genuine new receipts remain admissible in the new scene timeline", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "pain", 1, null);
  sample(owner, 1.3);
  sample(owner, .1);
  triggerHuntFaceCue(owner, "growl", .2, null);
  sample(owner, .2);
  assert.ok(sample(owner, .6).jawOpen > .3);
  triggerHuntFaceCue(owner, "blink", .6);
  assert.ok(sample(owner, .7).leftBlink > .9);
  const receipt = { cue: "pain", source: "recording", startedAt: 20, duration: .75, time: () => .3 };
  attachHuntVocalReceipt(owner, receipt);
  assert.equal(sample(owner, .8).cue, "pain");
});

test("new silent gestures delivered before the first rewound render remain visible", () => {
  const owner = {};
  triggerHuntFaceCue(owner, "pain", 0, null);
  sample(owner, .3);
  sample(owner, 2);
  triggerHuntFaceCue(owner, "growl", .2, null);
  triggerHuntFaceCue(owner, "observe", .2);
  triggerHuntFaceCue(owner, "blink", .2);
  const fresh = sample(owner, .3);
  assert.equal(fresh.cue, "growl");
  assert.ok(fresh.jawOpen > .05);
  assert.ok(fresh.leftBlink > .9);
  assert.ok(sample(owner, .4).gazeX > 0);
});

test("a living rewound render admits new gestures delivered after the former death watermark", () => {
  const owner = {};
  sample(owner, 5, { alive: false });
  triggerHuntFaceCue(owner, "growl", .2, null);
  triggerHuntFaceCue(owner, "observe", .2);
  triggerHuntFaceCue(owner, "blink", .2);
  const fresh = sample(owner, .3, { alive: true });
  assert.equal(fresh.cue, "growl");
  assert.ok(fresh.jawOpen > .05);
  assert.ok(fresh.leftBlink > .9);
  assert.ok(sample(owner, .4, { alive: true }).gazeX > 0);
});

test("a dead rewound render consumes deferred gestures and their received voice without reviving them", () => {
  const owner = {}, clock = { age: .7 };
  const receipt = { cue: "roar", source: "recording", startedAt: 20, duration: 2.1, time: () => clock.age };
  sample(owner, 5, { alive: false });
  triggerHuntFaceCue(owner, "roar", .2, receipt);
  triggerHuntFaceCue(owner, "observe", .2);
  triggerHuntFaceCue(owner, "blink", .2);
  const dead = sample(owner, .3, { alive: false });
  assert.deepEqual(lowerFace(dead), neutralLowerFace);
  assert.equal(dead.leftBlink, 0); assert.equal(dead.gazeX, 0);
  attachHuntVocalReceipt(owner, receipt);
  sample(owner, .4, { alive: true });
  clock.age = .9;
  const revived = sample(owner, .6, { alive: true });
  assert.deepEqual(lowerFace(revived), neutralLowerFace);
  assert.equal(revived.leftBlink, 0); assert.equal(revived.gazeX, 0);
});

test("without a real clock rewind the inactive watermark still rejects old gestures permanently", () => {
  const owner = {};
  sample(owner, 5, { alive: false });
  for (const cue of ["growl", "observe", "blink"]) triggerHuntFaceCue(owner, cue, .2, null);
  assert.deepEqual(lowerFace(sample(owner, 5.1, { alive: true })), neutralLowerFace);
  const laterRewind = sample(owner, .3, { alive: true });
  assert.deepEqual(lowerFace(laterRewind), neutralLowerFace);
  assert.equal(laterRewind.leftBlink, 0); assert.equal(sample(owner, .4).gazeX, 0);
});

test("idle, explicit release and refused requests cancel a deferred silent voice before rewinding", () => {
  for (const cancel of [
    owner => triggerHuntFaceCue(owner, "idle", .25),
    owner => releaseHuntFaceVoice(owner),
    owner => attachHuntVocalReceipt(owner, null),
  ]) {
    const owner = {};
    sample(owner, 5, { alive: false });
    triggerHuntFaceCue(owner, "growl", .2);
    cancel(owner);
    assert.deepEqual(lowerFace(sample(owner, .3, { alive: true })), neutralLowerFace);
    assert.deepEqual(lowerFace(sample(owner, .5, { alive: true })), neutralLowerFace);
  }
});

test("the death rewind cannot re-admit a consumed receipt, while a newly received voice keeps its own age", () => {
  const owner = {}, clock = { age: .7, reads: 0 };
  const old = { cue: "roar", source: "recording", startedAt: 10, duration: 2.1, time: () => .7 };
  attachHuntVocalReceipt(owner, old); sample(owner, 4.8);
  sample(owner, 5, { alive: false });
  triggerHuntFaceCue(owner, "roar", .2, old);
  assert.deepEqual(lowerFace(sample(owner, .3, { alive: true })), neutralLowerFace);
  const fresh = { cue: "roar", source: "recording", startedAt: 20, duration: 2.1,
    time: () => { clock.reads++; return clock.age; } };
  sample(owner, 6, { alive: false });
  triggerHuntFaceCue(owner, "roar", .2);
  attachHuntVocalReceipt(owner, fresh);
  const first = sample(owner, .3, { alive: true });
  assert.equal(first.cue, "roar"); assert.equal(first.jawOpen, 1);
  clock.age = .8;
  const next = sample(owner, .4, { alive: true });
  assert.equal(next.cue, "roar"); assert.equal(next.jawOpen, 1);
  assert.equal(clock.reads, 2);
  assert.notDeepEqual(first.mandibles, next.mandibles);
});

test("refusing a deferred receipt consumes it before a later death sample and living rewind", () => {
  const owner = {}, clock = { age: .7 };
  const receipt = { cue: "roar", source: "recording", startedAt: 20, duration: 2.1, time: () => clock.age };
  sample(owner, 5, { alive: false });
  triggerHuntFaceCue(owner, "roar", .2, receipt);
  attachHuntVocalReceipt(owner, null);
  sample(owner, 5.1, { alive: false });
  sample(owner, .3, { alive: true });
  attachHuntVocalReceipt(owner, receipt);
  sample(owner, .4, { alive: true });
  clock.age = .9;
  assert.deepEqual(lowerFace(sample(owner, .6, { alive: true })), neutralLowerFace);
});

test("replacing a deferred voice consumes its receipt even when the replacement is deliberately silent", () => {
  for (const replacementAt of [.21, 6]) {
    const owner = {}, clock = { age: .7 };
    const receipt = { cue: "roar", source: "recording", startedAt: 20, duration: 2.1, time: () => clock.age };
    sample(owner, 5, { alive: false });
    triggerHuntFaceCue(owner, "roar", .2, receipt);
    triggerHuntFaceCue(owner, "pain", replacementAt, null);
    sample(owner, 5.1, { alive: false });
    sample(owner, .3, { alive: true });
    attachHuntVocalReceipt(owner, receipt);
    sample(owner, .4, { alive: true });
    clock.age = .9;
    assert.deepEqual(lowerFace(sample(owner, .6, { alive: true })), neutralLowerFace);
  }
});

test("accepting the exact deferred receipt preserves its live audio clock across a living rewind", () => {
  const owner = {}, clock = { age: .7, reads: 0 };
  const receipt = { cue: "roar", source: "recording", startedAt: 20, duration: 2.1,
    time: () => { clock.reads++; return clock.age; } };
  sample(owner, 5, { alive: false });
  triggerHuntFaceCue(owner, "roar", .2, receipt);
  attachHuntVocalReceipt(owner, receipt);
  const first = sample(owner, .3, { alive: true });
  assert.equal(first.cue, "roar"); assert.equal(first.jawOpen, 1);
  clock.age = .8;
  const next = sample(owner, .4, { alive: true });
  assert.equal(next.cue, "roar"); assert.equal(next.jawOpen, 1);
  assert.equal(clock.reads, 2);
  assert.notDeepEqual(first.mandibles, next.mandibles);
});
