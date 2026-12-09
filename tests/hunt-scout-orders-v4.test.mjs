import assert from "node:assert/strict";
import test from "node:test";
import * as scout from "../app/game/systems/huntScoutV1.ts";

const FALCONER = "falconer-drone", WITCH = "witch-scout-drone-phg", ANIMAL = "clan-wing-scout-original";
const world = (patch = {}) => ({ owner: { x: 100, y: 240, facing: 1 }, targets: [], obstacles: [], groundY: 400,
  bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 400 }, ...patch });
const maze = () => world({ owner: { x: 100, y: 500, facing: 1 }, groundY: 1000,
  bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 1000 },
  obstacles: [{ x: 260, y: 0, width: 30, height: 850 }, { x: 420, y: 150, width: 30, height: 850 },
    { x: 580, y: 0, width: 30, height: 850 }] });
function advance(raw, seconds, w, inspect) {
  let state = raw;
  const events = [];
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
    const result = scout.tickHuntScoutV1(state, 1 / 60, w);
    inspect?.(result.state, state, result.events);
    state = result.state; events.push(...result.events);
    assert.ok(scout.isHuntScoutSnapshotV1(state), `valid V1 snapshot at ${state.elapsedSeconds}`);
  }
  return { state, events };
}
function airborne(kind = FALCONER, w = world()) {
  const deployed = scout.commandHuntScoutV1(scout.createHuntScoutV1(kind, w.owner), { type: "deploy" }, w);
  assert.equal(deployed.accepted, true, deployed.reason);
  return advance(deployed.state, 2, w).state;
}
const inObstacle = (p, r, radius) => p.x > r.x - radius + 1e-6 && p.x < r.x + r.width + radius - 1e-6 &&
  p.y > r.y - radius + 1e-6 && p.y < r.y + r.height + radius - 1e-6;

test("a selected point is bounded to the physical world and previewing cannot spend or alias the scout", () => {
  const w = world(), state = airborne(FALCONER, w), before = structuredClone(state);
  const command = { type: "scout", point: { x: -300, y: -300 } };
  const preview = scout.previewHuntScoutOrderV4(state, command, w);
  assert.equal(preview.accepted, true);
  assert.deepEqual(preview.point, { x: 9, y: 9 });
  const accepted = scout.commandHuntScoutV1(state, command, w);
  assert.equal(accepted.accepted, true); assert.deepEqual(accepted.state.goal, preview.point);
  assert.equal(accepted.state.resource, state.resource); assert.equal(accepted.state.elapsedSeconds, state.elapsedSeconds);
  assert.equal(accepted.state.deploymentSerial, state.deploymentSerial);
  preview.point.x = 999; preview.route[0].y = 999; preview.returnRoute[0].x = 999;
  assert.deepEqual(state, before); assert.deepEqual(accepted.state.goal, { x: 9, y: 9 });
  assert.deepEqual(command.point, { x: -300, y: -300 });
});

test("preview and command reject invalid, unreachable, unlinked or unaffordable points identically", () => {
  const w = world(), state = airborne(FALCONER, w);
  const cases = [
    [{ ...state, phase: "docked" }, { x: 400, y: 150 }, w, "not-deployed"],
    [{ ...state, phase: "deploying" }, { x: 400, y: 150 }, w, "deploying"],
    [state, { x: 400, y: 150 }, { ...w, signalJammed: true }, "link-lost"],
    [state, { x: 400, y: 150 }, { ...w, ownerAlive: false }, "invalid-world"],
    [state, { x: NaN, y: 150 }, w, "invalid-order"],
    [state, { x: 1700, y: 150 }, w, "too-far"],
    [state, { x: 500, y: 150 }, world({ obstacles: [{ x: 350, y: 0, width: 30, height: 400 }] }), "blocked"],
    [{ ...state, resource: 0.25 }, { x: 700, y: 150 }, w, "return-reserve"],
  ];
  for (const [current, point, currentWorld, reason] of cases) {
    const command = { type: "scout", point }, before = structuredClone(current);
    const preview = scout.previewHuntScoutOrderV4(current, command, currentWorld);
    const result = scout.commandHuntScoutV1(current, command, currentWorld);
    assert.equal(preview.accepted, false); assert.equal(preview.reason, reason);
    assert.equal(result.accepted, false); assert.equal(result.reason, reason);
    assert.deepEqual(result.state, before); assert.deepEqual(result.events, []); assert.deepEqual(current, before);
  }
});

test("a second point command turns toward the new point immediately, without following a cached old order", () => {
  const w = world(); let state = airborne(FALCONER, w);
  state = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 650, y: 168 } }, w).state;
  state = advance(state, 0.3, w).state;
  assert.ok(state.velocityX > 0); assert.ok(state.repathRemainingSeconds > 0.2);
  const x = state.x;
  const redirected = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 50, y: 168 } }, w);
  assert.equal(redirected.accepted, true); assert.equal(redirected.state.x, x);
  const firstFrame = scout.tickHuntScoutV1(redirected.state, 1 / 60, w).state;
  assert.ok(firstFrame.velocityX < state.velocityX, "braking begins on the next simulation frame");
  const turning = advance(firstFrame, 0.55, w).state;
  assert.ok(turning.x < x, "the former 0.6-second route cache cannot carry the scout farther right");
  const arrived = advance(turning, 3, w).state;
  assert.equal(arrived.phase, "holding"); assert.ok(Math.abs(arrived.x - 50) < 6);
});

test("the reserve includes real obstacle detours, even when the point is comfortably within radio range", () => {
  const w = maze(), state = airborne(FALCONER, w), command = { type: "scout", point: { x: 740, y: 500 } };
  const clear = { ...w, obstacles: [] };
  const direct = scout.previewHuntScoutOrderV4(state, command, clear);
  const detour = scout.previewHuntScoutOrderV4(state, command, w);
  assert.equal(detour.accepted, true); assert.ok(detour.route.length > 3); assert.ok(detour.returnRoute.length > 3);
  assert.ok(detour.outboundSeconds > direct.outboundSeconds + 8);
  assert.ok(detour.returnSeconds > scout.HUNT_SCOUT_PROFILES_V1[FALCONER].returnThreshold * 36);
  const tired = { ...state, resource: 0.65 };
  assert.equal(scout.previewHuntScoutOrderV4(tired, command, clear).accepted, true);
  const refusal = scout.commandHuntScoutV1(tired, command, w);
  assert.equal(refusal.reason, "return-reserve"); assert.deepEqual(refusal.state, tired);
});

test("a nearby selected point cannot hide a detour that would leave the command link", () => {
  const w = world({ owner: { x: 100, y: 500, facing: 1 }, groundY: 1800,
    bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 1800 }, obstacles: [{ x: 260, y: 0, width: 30, height: 1400 }] });
  const state = airborne(FALCONER, w), command = { type: "scout", point: { x: 700, y: 500 } };
  assert.ok(Math.hypot(command.point.x - w.owner.x, command.point.y - w.owner.y) < scout.HUNT_SCOUT_PROFILES_V1[FALCONER].linkRange - 40);
  const preview = scout.previewHuntScoutOrderV4(state, command, w);
  assert.equal(preview.reason, "too-far"); assert.ok(preview.route.length > 1);
  assert.equal(scout.commandHuntScoutV1(state, command, w).reason, "too-far");
});

test("a long return starts before the former fixed threshold and reaches its bearer before exhaustion", () => {
  const w = maze(), profile = scout.HUNT_SCOUT_PROFILES_V1[FALCONER];
  let state = airborne(FALCONER, w);
  const order = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 740, y: 500 } }, w);
  assert.equal(order.accepted, true); state = order.state;
  let firstReturn = null, reachedPoint = false;
  const result = advance(state, 36, w, (next, previous) => {
    assert.ok(w.obstacles.every(rect => !inObstacle(next, rect, profile.radius - 0.01)), "flight never cuts through a wall");
    assert.ok(Math.hypot(next.x - previous.x, next.y - previous.y) <= profile.speed / 60 + 14,
      "docking can only finish within the existing 14-unit hand-capture distance");
    if (next.phase === "holding" && Math.abs(next.x - 740) < 6) reachedPoint = true;
    if (next.phase === "returning" && !firstReturn) firstReturn = { ...next };
  });
  assert.equal(reachedPoint, true); assert.ok(firstReturn);
  assert.ok(firstReturn.resource > profile.returnThreshold + 0.08, "the physical return needs more than the fixed reserve");
  assert.equal(result.state.phase, "docked"); assert.ok(result.state.resource > 0);
  assert.equal(result.events.filter(event => event.type === "returned").length, 1);
  assert.equal(result.events.some(event => event.type === "landed"), false);
  assert.equal(advance(result.state, 10, w).state.resource, result.state.resource, "successful recovery does not refill a drone");
});

test("both patrol endpoints must fit the link and avoid obstacles before any patrol is accepted", () => {
  const w = world(), state = airborne(FALCONER, w), far = { x: 880, y: 168 };
  assert.equal(scout.commandHuntScoutV1(state, { type: "scout", point: far }, w).accepted, true);
  assert.equal(scout.commandHuntScoutV1(state, { type: "patrol", point: far }, w).reason, "too-far");
  const blocked = world({ obstacles: [{ x: 490, y: 100, width: 30, height: 100 }] }), point = { x: 430, y: 168 };
  assert.equal(scout.commandHuntScoutV1(state, { type: "scout", point }, blocked).accepted, true);
  const patrol = scout.commandHuntScoutV1(state, { type: "patrol", point }, blocked);
  assert.equal(patrol.reason, "blocked"); assert.deepEqual(patrol.state, state);
  const preview = scout.previewHuntScoutOrderV4(state, { type: "patrol", point }, w);
  assert.deepEqual(preview.patrolPoints, [{ x: 360, y: 168 }, { x: 500, y: 168 }]);
  assert.ok(preview.outboundSeconds > scout.previewHuntScoutOrderV4(state, { type: "scout", point }, w).outboundSeconds);
});

test("Witch reserves only its outgoing trip and a report, and neither preview nor deactivation refunds the consumed unit", () => {
  const w = world(), state = airborne(WITCH, w), command = { type: "scout", point: { x: 650, y: 150 } };
  const preview = scout.previewHuntScoutOrderV4(state, command, w);
  assert.equal(preview.accepted, true); assert.equal(preview.returnSeconds, 0); assert.deepEqual(preview.returnRoute, []);
  assert.equal(state.charges, 1);
  const order = scout.commandHuntScoutV1(state, command, w);
  assert.equal(order.state.charges, 1); assert.equal(order.state.resource, state.resource);
  const arrived = advance(order.state, 4, w).state;
  assert.equal(arrived.phase, "holding"); assert.ok(Math.abs(arrived.x - command.point.x) < 6);
  const ended = scout.commandHuntScoutV1(arrived, { type: "recall" }, w).state;
  assert.equal(ended.phase, "spent"); assert.equal(ended.charges, 1);
  assert.equal(scout.commandHuntScoutV1(ended, { type: "deploy" }, w).state.charges, 0);
  const depleted = { ...state, resource: 0.08 };
  assert.equal(scout.commandHuntScoutV1(depleted, command, w).reason, "return-reserve");
  assert.equal(advance(depleted, 2, w).state.phase, "spent");
});

test("deployment also refuses a detour that the remaining reusable reserve cannot fund", () => {
  const w = world({ owner: { x: 100, y: 500, facing: 1 }, groundY: 1000,
    bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 1000 }, obstacles: [{ x: 150, y: 0, width: 30, height: 850 }] });
  const state = scout.createHuntScoutV1(FALCONER, w.owner); state.resource = 0.35;
  assert.ok(state.resource > scout.HUNT_SCOUT_PROFILES_V1[FALCONER].returnThreshold + 0.1);
  const result = scout.commandHuntScoutV1(state, { type: "deploy" }, w);
  assert.equal(result.reason, "return-reserve"); assert.deepEqual(result.state, state);
});

test("recall follows a moving bearer and preserves spent battery, without snapping to the original anchor", () => {
  const w = world(); let state = airborne(FALCONER, w);
  state = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 650, y: 150 } }, w).state;
  state = advance(state, 3, w).state;
  const battery = state.resource, x = state.x;
  state = scout.commandHuntScoutV1(state, { type: "recall" }, w).state;
  assert.equal(state.x, x);
  let returned = 0;
  for (let frame = 0; frame < 300; frame++) {
    const currentWorld = { ...w, owner: { ...w.owner, x: 100 + Math.min(frame, 180) * 0.25 } };
    const result = scout.tickHuntScoutV1(state, 1 / 60, currentWorld);
    assert.ok(Math.hypot(result.state.x - state.x, result.state.y - state.y) <= scout.HUNT_SCOUT_PROFILES_V1[FALCONER].speed / 60 + 14);
    returned += result.events.filter(event => event.type === "returned").length; state = result.state;
  }
  assert.equal(returned, 1); assert.equal(state.phase, "docked"); assert.equal(state.x, 145);
  assert.ok(state.resource < battery); assert.ok(state.resource > 0);
});

test("a newly sealed return route causes a recoverable landing instead of phasing through terrain", () => {
  const w = world(); const state = airborne(FALCONER, w);
  const sealed = world({ obstacles: [{ x: 150, y: 0, width: 30, height: 400 }] });
  let beganReturn = false;
  const result = advance(state, 8, sealed, next => {
    if (next.phase === "returning") beganReturn = true;
    assert.ok(next.x >= 180 + 9, "the closed wall is never crossed");
  });
  assert.equal(beganReturn, true); assert.equal(result.state.phase, "landed"); assert.ok(result.state.resource > 0);
  assert.equal(result.events.filter(event => event.type === "landed").length, 1);
  assert.equal(scout.commandHuntScoutV1(result.state, { type: "recover" }, sealed).reason, "too-far");
});

test("original animal planning uses endurance, keeps its original identity, and still ignores radio interference", () => {
  const w = world({ signalJammed: true }), state = airborne(ANIMAL, w);
  const command = { type: "patrol", point: { x: 400, y: 150 } };
  const preview = scout.previewHuntScoutOrderV4(state, command, w);
  assert.equal(preview.accepted, true); assert.ok(preview.returnSeconds > 0);
  const plan = scout.commandHuntScoutV1(state, command, w);
  assert.equal(plan.accepted, true); assert.equal(plan.state.kind, ANIMAL);
  assert.equal(plan.state.resource, state.resource); assert.equal(plan.state.health, state.health);
  assert.deepEqual(scout.HUNT_SCOUT_PROFILES_V1[ANIMAL].confirmedCapabilities, []);
});

test("a V1 checkpoint resumes the revised physical return exactly, with no new persistent budget fields", () => {
  const w = maze(); let state = airborne(FALCONER, w);
  state = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 740, y: 500 } }, w).state;
  state = advance(state, 13, w).state;
  const restored = scout.restoreHuntScoutV1(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state); assert.equal(restored.version, 1);
  assert.deepEqual(Object.keys(restored).sort(), Object.keys(scout.createHuntScoutV1(FALCONER, w.owner)).sort());
  const uninterrupted = advance(state, 22, w).state;
  let resumed = restored;
  for (let tick = 0; tick < 220; tick++) resumed = scout.tickHuntScoutV1(resumed, 0.1, w).state;
  assert.ok(Math.abs(resumed.accumulatorSeconds - uninterrupted.accumulatorSeconds) < 1e-10);
  assert.deepEqual({ ...resumed, accumulatorSeconds: uninterrupted.accumulatorSeconds }, uninterrupted);
  assert.equal(resumed.phase, "docked"); assert.ok(resumed.resource > 0);
});
