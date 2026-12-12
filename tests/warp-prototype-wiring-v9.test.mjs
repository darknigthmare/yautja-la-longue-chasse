import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const warp = source.load("app/game/systems/warpEpochsV165.ts");
const owner = "2026-12-10T12:00:00.000Z", hull = "hull:prototype-lead-v9";
const access = { blooded: true, personalShip: true, adjutant: true };
const clone = value => JSON.parse(JSON.stringify(value));
const command = (state, intent, blockedReason) => warp.advanceWarpPrototypeLeadV9(
  state, access, hull, { ...intent, expectedRevision: state.prototypeLeadV9?.revision ?? 0 }, blockedReason);
const ok = result => { assert.equal(result.accepted, true, result.message); return result.state; };
const otherFields = state => { const copy = clone(state); delete copy.prototypeLeadV9; return copy; };

test("the native Warp wrapper preserves the module, branch, trips and all old journal facts", () => {
  let state = warp.createWarpEpochsV165(owner);
  const original = clone(state);
  state = ok(command(state, { type: "start" }));
  for (const target of [3, 8, 13]) {
    while (state.prototypeLeadV9.position < target) state = ok(command(state, { type: "walk", direction: 1 }));
    const postId = ({ 3: "signal", 8: "register", 13: "relay" })[target];
    state = ok(command(state, { type: "observe", postId }));
  }
  while (state.prototypeLeadV9.position > 0) state = ok(command(state, { type: "walk", direction: -1 }));
  state = ok(command(state, { type: "report", conclusion: "trace-prototype" }));
  assert.equal(state.prototypeLeadV9.status, "reported");
  assert.deepEqual(otherFields(state), original);
  assert.deepEqual(warp.normalizeWarpEpochsV165(clone(state), owner), state);
  assert.equal(warp.WARP_PROTOTYPE_ARC_V165.status, "non-implemente");
  assert.equal(warp.WARP_PROTOTYPE_ARC_V165.investigationStatus, "jouable");
  assert.equal(warp.evaluateWarpDepartureV165(state, access).allowed, false);
});

test("old Warp archives remain absent and nested future or foreign leads are protected", () => {
  const initial = warp.createWarpEpochsV165(owner);
  const before = JSON.stringify(initial);
  assert.equal(warp.normalizeWarpEpochsV165(initial, owner).prototypeLeadV9, undefined);
  assert.equal(JSON.stringify(initial), before);
  const started = ok(command(initial, { type: "start" }));
  const future = clone(started); future.prototypeLeadV9.version = 10;
  assert.equal(warp.inspectWarpEpochsV165(future, owner).status, "future-version");
  assert.equal(command(future, { type: "walk", direction: 1 }).accepted, false);
  const foreign = clone(started); foreign.prototypeLeadV9.ownerCreatedAt = "2026-12-09T12:00:00.000Z";
  assert.equal(warp.inspectWarpEpochsV165(foreign, owner).status, "invalid-save");
  assert.equal(warp.normalizeWarpEpochsV165(foreign, owner), null);
});

test("the wrapper honors an explicit competing campaign activity", () => {
  const initial = warp.createWarpEpochsV165(owner);
  assert.equal(command(initial, { type: "start" }, "Chronique close.").accepted, false);
  const started = ok(command(initial, { type: "start" }));
  assert.equal(command(started, { type: "walk", direction: 1 }, "Reprends la sortie engagée.").accepted, false);
  assert.equal(started.prototypeLeadV9.position, 0);
});
