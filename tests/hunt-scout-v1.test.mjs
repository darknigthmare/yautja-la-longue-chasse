import assert from "node:assert/strict";
import test from "node:test";
import * as scout from "../app/game/systems/huntScoutV1.ts";

const FALCONER = "falconer-drone", WITCH = "witch-scout-drone-phg", ANIMAL = "clan-wing-scout-original";
const world = (patch = {}) => ({ owner: { x: 100, y: 240, facing: 1 }, targets: [], obstacles: [], groundY: 300,
  bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 400 }, ...patch });
const create = (kind = FALCONER, w = world(), options) => scout.createHuntScoutV1(kind, w.owner, options);
const deploy = (kind = FALCONER, w = world(), options) => {
  const result = scout.commandHuntScoutV1(create(kind, w, options), { type: "deploy" }, w);
  assert.equal(result.accepted, true, result.reason);
  return result.state;
};
function advance(raw, seconds, w = world(), inspect) {
  let state = raw;
  const events = [];
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
    const result = scout.tickHuntScoutV1(state, 1 / 60, w);
    state = result.state; events.push(...result.events);
    inspect?.(state);
    assert.ok(scout.isHuntScoutSnapshotV1(state), `valid snapshot after ${state.elapsedSeconds}: ${JSON.stringify(state)}`);
  }
  return { state, events };
}
const pointInside = (p, r, radius = 0) => p.x > r.x - radius + 1e-6 && p.x < r.x + r.width + radius - 1e-6 && p.y > r.y - radius + 1e-6 && p.y < r.y + r.height + radius - 1e-6;

test("three identities expose distinct provenance and reconnaissance without any outgoing damage", () => {
  const profiles = scout.HUNT_SCOUT_PROFILES_V1;
  assert.equal(profiles[FALCONER].reusable, true);
  assert.equal(profiles[WITCH].reusable, false);
  assert.equal(profiles[ANIMAL].technology, false);
  assert.equal(profiles[ANIMAL].provenance, "original-game-design");
  assert.deepEqual(profiles[ANIMAL].confirmedCapabilities, []);
  for (const profile of Object.values(profiles)) {
    assert.equal(profile.damage, undefined); assert.equal(profile.weapon, undefined);
    assert.ok(profile.adaptation.length > 30);
  }
  assert.equal(scout.isHuntScoutKindV1("constructor"), false);
  assert.throws(() => create("unknown-canon-animal"), TypeError);
});

test("a disposable deployment spends one unit exactly once and a held/repeated command cannot refill it", () => {
  const w = world(), original = create(WITCH, w, { charges: 2 });
  const result = scout.commandHuntScoutV1(original, { type: "deploy" }, w);
  assert.equal(original.charges, 2, "pure command must not mutate inventory before acceptance");
  assert.equal(result.state.charges, 1); assert.equal(result.state.deploymentSerial, 1);
  assert.equal(result.events.filter(event => event.type === "deployed").length, 1);
  let state = result.state;
  for (let press = 0; press < 50; press++) {
    const repeated = scout.commandHuntScoutV1(state, { type: "deploy" }, w);
    assert.equal(repeated.accepted, false); assert.deepEqual(repeated.state, state); state = repeated.state;
  }
});

test("Falconer returns along a physical flight and keeps its used battery at the dock", () => {
  const w = world(); let state = advance(deploy(FALCONER, w), 2, w).state;
  assert.equal(state.phase, "following"); assert.ok(state.x > 200);
  const x = state.x;
  const recall = scout.commandHuntScoutV1(state, { type: "recall" }, w);
  assert.equal(recall.accepted, true); assert.equal(recall.state.x, x, "recall does not move the drone instantly");
  const firstFrame = scout.tickHuntScoutV1(recall.state, 1 / 60, w).state;
  assert.ok(Math.abs(firstFrame.x - x) <= 5); assert.notEqual(firstFrame.phase, "docked");
  const returned = advance(firstFrame, 2, w);
  state = returned.state;
  assert.equal(state.phase, "docked"); assert.equal(state.deploymentSerial, 1);
  assert.ok(returned.events.some(event => event.type === "returned"));
  const battery = state.resource;
  state = advance(state, 10, w).state;
  assert.equal(state.resource, battery, "technology has no free battery regeneration");
  const next = scout.commandHuntScoutV1(state, { type: "deploy" }, w).state;
  assert.equal(next.resource, battery); assert.equal(next.deploymentSerial, 2);
});

test("Witch settles, camouflages, pulses, and ends without becoming a reusable Falconer", () => {
  const w = world({ targets: [{ id: "prey", x: 300, y: 230, alive: true }] });
  const result = advance(deploy(WITCH, w), 2, w); const state = result.state;
  assert.equal(state.phase, "holding"); assert.equal(state.cloaked, true);
  assert.ok(result.events.some(event => event.type === "pulse" && event.observations[0]?.targetId === "prey"));
  const end = scout.commandHuntScoutV1(state, { type: "recall" }, w);
  assert.equal(end.state.phase, "spent"); assert.equal(end.state.cloaked, false); assert.equal(end.state.charges, 1);
  const second = scout.commandHuntScoutV1(end.state, { type: "deploy" }, w);
  assert.equal(second.accepted, true); assert.equal(second.state.charges, 0); assert.equal(second.state.deploymentSerial, 2);
  const exhausted = advance(second.state, 16, w).state;
  assert.equal(exhausted.phase, "spent");
  const refused = scout.commandHuntScoutV1(exhausted, { type: "deploy" }, w);
  assert.equal(refused.reason, "no-charges"); assert.deepEqual(refused.state, exhausted);
});

test("observations freeze the last visible position and expire after sight is lost", () => {
  const w = world({ targets: [{ id: "guard", x: 330, y: 225, alive: true }] });
  let state = advance(deploy(FALCONER, w), 2, w).state;
  const observation = state.observations.find(item => item.targetId === "guard");
  assert.ok(observation); assert.equal(observation.x, 330);
  const hidden = world({ targets: [{ id: "guard", x: 550, y: 225, alive: true }], obstacles: [{ x: 420, y: 0, width: 30, height: 400 }] });
  state = advance(state, 1, hidden).state;
  const lastKnown = state.observations.find(item => item.targetId === "guard");
  assert.ok(lastKnown); assert.equal(lastKnown.x, 330); assert.equal(lastKnown.observedAt, observation.observedAt);
  state = advance(state, 3.2, hidden).state;
  assert.equal(state.observations.length, 0);
  assert.equal(w.targets[0].scanned, undefined, "targets are never mutated into permanently visible enemies");
});

test("pulses reject obstructed, dead, distant and malformed targets, and deduplicate identities", () => {
  const w = world({ targets: [
    { id: "visible", x: 280, y: 210, alive: true }, { id: "visible", x: 285, y: 210, alive: true },
    { id: "hidden", x: 650, y: 210, alive: true }, { id: "dead", x: 300, y: 210, alive: false },
    { id: "far", x: 1600, y: 210, alive: true }, { id: "nan", x: NaN, y: 210, alive: true },
  ], obstacles: [{ x: 450, y: 0, width: 20, height: 400 }] });
  const result = advance(deploy(FALCONER, w), 3, w);
  assert.deepEqual(result.state.observations.map(item => item.targetId), ["visible"]);
  assert.ok(result.events.filter(event => event.type === "pulse").every(event => event.observations.length === 1));
});

test("radio interference prevents new technological reports and triggers autonomous return", () => {
  const w = world(); let state = advance(deploy(FALCONER, w), 2, w).state;
  const jammed = world({ signalJammed: true, targets: [{ id: "new-prey", x: 270, y: 220, alive: true }] });
  const command = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 400, y: 140 } }, jammed);
  assert.equal(command.reason, "link-lost");
  const result = advance(state, 1, jammed); state = result.state;
  assert.equal(state.phase, "returning"); assert.equal(state.observations.length, 0);
  assert.equal(result.events.filter(event => event.type === "link-lost").length, 1);
  assert.equal(result.events.filter(event => event.type === "pulse").length, 0);
  assert.equal(advance(state, 2, jammed).state.phase, "docked");
});

test("the original animal ignores radio jamming, fatigues, comes back and rests without acquiring canon claims", () => {
  const w = world({ signalJammed: true, targets: [{ id: "prey", x: 300, y: 220, alive: true }] });
  let state = advance(deploy(ANIMAL, w), 2, w).state;
  assert.equal(state.phase, "following"); assert.ok(state.observations.length > 0);
  state.resource = 0.281;
  const result = advance(state, 3, w); state = result.state;
  assert.equal(state.phase, "docked"); assert.ok(result.events.some(event => event.type === "returned"));
  const tired = state.resource;
  state = advance(state, 6, w).state;
  assert.ok(state.resource > tired); assert.ok(state.resource <= 1);
});

test("visibility-graph flight actually travels around an obstacle without intersecting its expanded body", () => {
  const obstacle = { x: 260, y: 70, width: 90, height: 160 }, w = world({ obstacles: [obstacle] });
  let state = advance(deploy(FALCONER, w), 2, w).state;
  const order = scout.commandHuntScoutV1(state, { type: "scout", point: { x: 470, y: 160 } }, w);
  assert.equal(order.accepted, true);
  let minY = state.y, maxY = state.y;
  state = advance(order.state, 6, w, frame => {
    assert.equal(pointInside(frame, obstacle, 8.9), false);
    minY = Math.min(minY, frame.y); maxY = Math.max(maxY, frame.y);
  }).state;
  assert.equal(state.phase, "holding"); assert.ok(Math.abs(state.x - 470) < 6);
  assert.ok(minY < obstacle.y - 9 || maxY > obstacle.y + obstacle.height + 9);
});

test("sealed walls and unsafe spawn points reject orders before reserves are spent", () => {
  const w = world({ obstacles: [{ x: 150, y: 0, width: 30, height: 400 }] });
  const state = create(WITCH, w), result = scout.commandHuntScoutV1(state, { type: "deploy" }, w);
  assert.equal(result.reason, "blocked"); assert.deepEqual(result.state, state); assert.equal(result.state.charges, 2);
  const clear = world(); const airborne = advance(deploy(FALCONER, clear), 2, clear).state;
  const distant = scout.commandHuntScoutV1(airborne, { type: "scout", point: { x: 1700, y: 100 } }, clear);
  assert.equal(distant.reason, "too-far"); assert.deepEqual(distant.state, airborne);
});

test("patrol and hold are real orders, and the scout does not teleport to a patrol destination", () => {
  const w = world(); let state = advance(deploy(FALCONER, w), 2, w).state;
  const before = state.x;
  state = scout.commandHuntScoutV1(state, { type: "patrol", point: { x: 460, y: 120 } }, w).state;
  assert.equal(state.x, before);
  let minX = Infinity, maxX = -Infinity;
  state = advance(state, 8, w, frame => { if (frame.elapsedSeconds > 5) { minX = Math.min(minX, frame.x); maxX = Math.max(maxX, frame.x); } }).state;
  assert.equal(state.phase, "patrolling"); assert.ok(maxX - minX > 100);
  state = scout.commandHuntScoutV1(state, { type: "hold" }, w).state;
  const held = { x: state.x, y: state.y };
  state = advance(state, 1, w).state;
  assert.ok(Math.hypot(state.x - held.x, state.y - held.y) < 1);
});

test("pause and invalid delta preserve state, while long suspension consumes only the bounded tick", () => {
  const w = world(), state = advance(deploy(FALCONER, w), 2, w).state;
  for (const delta of [0, -1, NaN, Infinity]) assert.deepEqual(scout.tickHuntScoutV1(state, delta, w), { state, events: [] });
  const large = scout.tickHuntScoutV1(state, 5000, w).state;
  assert.ok(large.elapsedSeconds - state.elapsedSeconds < 0.251);
  assert.ok(large.resource > state.resource - 0.01);
});

test("fixed substeps give the same flight, reports and reserves across equivalent frame partitions", () => {
  const w = world({ targets: [{ id: "prey", x: 320, y: 225, alive: true }] });
  const initial = deploy(FALCONER, w); let slow = initial;
  for (let i = 0; i < 30; i++) slow = scout.tickHuntScoutV1(slow, 0.1, w).state;
  const fast = advance(initial, 3, w).state;
  for (const key of ["x", "y", "velocityX", "velocityY", "elapsedSeconds", "resource", "pulseRemainingSeconds"]) assert.ok(Math.abs(slow[key] - fast[key]) < 1e-9, key);
  assert.deepEqual(slow.observations, fast.observations); assert.equal(slow.phase, fast.phase);
});

test("checkpoint round trip preserves consumed stock, paths and dated reports without aliasing", () => {
  const w = world({ targets: [{ id: "prey", x: 290, y: 220, alive: true }] });
  const state = advance(deploy(WITCH, w), 2, w).state;
  const restored = scout.restoreHuntScoutV1(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state); assert.equal(restored.charges, 1);
  assert.deepEqual(scout.tickHuntScoutV1(restored, 0.1, w), scout.tickHuntScoutV1(state, 0.1, w));
  restored.observations[0].x += 100; restored.goal.x += 50;
  assert.notEqual(restored.observations[0].x, state.observations[0].x); assert.notEqual(restored.goal.x, state.goal.x);
  for (const mutate of [
    s => { s.charges = 7; }, s => { s.resource = 2; }, s => { s.x = Infinity; }, s => { s.kind = "constructor"; },
    s => { s.observations[0].expiresAt += 50; }, s => { s.observations.push({ ...s.observations[0] }); },
    s => { s.health = 0; }, s => { s.deploymentSerial = 0; }, s => { s.accumulatorSeconds = 1; },
  ]) {
    const corrupt = structuredClone(state); mutate(corrupt); assert.equal(scout.restoreHuntScoutV1(corrupt), null);
  }
});

test("enemy damage forces a real fall; close recovery does not repair or recharge a destroyed reusable drone", () => {
  const w = world(); const active = advance(deploy(FALCONER, w), 2, w).state;
  const hit = scout.damageHuntScoutV1(active, 1000);
  assert.equal(hit.state.phase, "damaged"); assert.equal(hit.state.health, 0); assert.equal(hit.state.y, active.y);
  assert.equal(hit.events[0].type, "damaged");
  const down = advance(hit.state, 2, w).state;
  assert.equal(down.y, 291);
  assert.equal(scout.commandHuntScoutV1(down, { type: "recover" }, w).reason, "too-far");
  const nearby = world({ owner: { x: down.x + 5, y: down.y - 20, facing: 1 } });
  const recovered = scout.commandHuntScoutV1(down, { type: "recover" }, nearby);
  assert.equal(recovered.accepted, true); assert.equal(recovered.state.phase, "docked");
  assert.equal(recovered.state.health, 0); assert.equal(recovered.state.resource, down.resource);
  assert.equal(scout.commandHuntScoutV1(recovered.state, { type: "deploy" }, nearby).reason, "needs-repair");
});

test("destroyed Witch hardware can be cleared nearby without refunding its spent unit", () => {
  const w = world(); const active = advance(deploy(WITCH, w), 2, w).state;
  const broken = advance(scout.damageHuntScoutV1(active, 50).state, 2, w).state;
  const near = world({ owner: { x: broken.x, y: broken.y - 20, facing: 1 } });
  const cleared = scout.commandHuntScoutV1(broken, { type: "recover" }, near);
  assert.equal(cleared.state.phase, "spent"); assert.equal(cleared.state.charges, 1);
  const replacement = scout.commandHuntScoutV1(cleared.state, { type: "deploy" }, near);
  assert.equal(replacement.accepted, true); assert.equal(replacement.state.charges, 0);
});

test("an exhausted reusable scout cannot be refreshed by repeated deploy requests", () => {
  const w = world(), state = create(FALCONER, w); state.resource = 0.2;
  for (let i = 0; i < 30; i++) {
    const attempt = scout.commandHuntScoutV1(state, { type: "deploy" }, w);
    assert.equal(attempt.reason, "exhausted"); assert.deepEqual(attempt.state, state);
  }
});
