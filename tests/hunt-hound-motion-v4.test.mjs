import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ entryPoints: ["app/game/huntHoundMotionV4.ts"], absWorkingDir: root,
  bundle: true, format: "cjs", platform: "node", target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports });
const { stepHuntHoundMotionV4: step, huntHoundPoseV4: pose, huntHoundStrideFrameV4: frame } = loaded.exports;
const sample = (patch = {}) => ({ houndId: "same-animal", x: 0, y: 300, deltaSeconds: 1 / 60, dead: false, ...patch });
const initial = () => step(null, sample());

test("first sample and scene placement never pretend the animal walked from the origin", () => {
  const state = step(null, sample({ x: 800, y: 750 }));
  assert.equal(state.distance, 0); assert.equal(state.moving, false); assert.equal(pose({ motion: state }), "idle");
  const placed = step(state, sample({ x: 804, y: 750, discontinuous: true }));
  assert.equal(placed.distance, 0); assert.equal(placed.moving, false);
});

test("equivalent actual paths give the same distance and stride at 15, 30, 60 and 144Hz", () => {
  for (const hz of [15, 30, 60, 144]) {
    let state = initial();
    for (let i = 1; i <= hz; i++) state = step(state, sample({ x: 245 * i / hz, deltaSeconds: 1 / hz }));
    assert.ok(Math.abs(state.distance - 245) < 1e-8, `${hz}Hz distance`);
    assert.ok(Math.abs(state.speed - 245) < 1e-8); assert.equal(frame(state.distance), 0);
    assert.equal(pose({ motion: state }), "moving");
  }
});

test("distance follows both axes and changes of direction without cancelling the previous steps", () => {
  let state = initial();
  for (const [x, y] of [[3, 304], [6, 300], [3, 304], [0, 300]]) state = step(state, sample({ x, y }));
  assert.equal(state.distance, 20);
});

test("a blocked body stops the gait even while an order is still following a trace", () => {
  const moving = step(initial(), sample({ x: 5 }));
  const blocked = step(moving, sample({ x: 5 }));
  assert.equal(blocked.distance, moving.distance); assert.equal(blocked.speed, 0); assert.equal(blocked.moving, false);
  assert.equal(pose({ motion: blocked, trackingPhase: "blocked" }), "alert");
  assert.equal(pose({ motion: blocked, trackingPhase: "following" }), "tracking");
});

test("pause freezes the current frame and rebases placement without accumulating phantom travel", () => {
  const moving = step(initial(), sample({ x: 5 }));
  const paused = step(moving, sample({ x: 5, paused: true, deltaSeconds: 60 }));
  assert.equal(paused.distance, moving.distance); assert.equal(frame(paused.distance), frame(moving.distance));
  assert.equal(pose({ motion: paused }), pose({ motion: moving }));
  const resumed = step(paused, sample({ x: 10 }));
  assert.equal(resumed.distance, 10);
});

test("teleports, long suspensions and invalid samples do not advance a gait or poison later samples", () => {
  let state = initial();
  state = step(state, sample({ x: 800 }));
  assert.equal(state.distance, 0); assert.equal(state.moving, false);
  state = step(state, sample({ x: 805, deltaSeconds: 8 }));
  assert.equal(state.distance, 0);
  state = step(state, sample({ x: Number.NaN }));
  assert.equal(state.x, 805); assert.equal(state.distance, 0);
  state = step(state, sample({ x: 810 }));
  assert.equal(state.distance, 5); assert.equal(state.moving, true);
  assert.equal(step(null, sample({ x: Number.NaN })), null);
});

test("subthreshold positional jitter has no gait, independent of frame duration", () => {
  for (const hz of [30, 60, 144]) {
    const state = step(initial(), sample({ x: 2 / hz, deltaSeconds: 1 / hz }));
    assert.equal(state.moving, false); assert.equal(state.distance, 0);
  }
});

test("death overrides attack and tracking and cannot be undone by a stale living sample", () => {
  const moving = step(initial(), sample({ x: 5 }));
  const dead = step(moving, sample({ x: 10, dead: true }));
  assert.equal(dead.distance, moving.distance); assert.equal(dead.moving, false);
  assert.equal(pose({ motion: dead, biteCooldown: 1, trackingPhase: "following" }), "dead");
  const stale = step(dead, sample({ x: 15, dead: false }));
  assert.equal(stale.dead, true); assert.equal(stale.distance, dead.distance); assert.equal(pose({ motion: stale }), "dead");
  const other = step(stale, sample({ houndId: "different-animal", x: 15 }));
  assert.equal(other.dead, false); assert.equal(other.distance, 0);
});

test("explicit incapacity is static while a merely wounded caller can still walk home", () => {
  const moving = step(initial(), sample({ x: 5 }));
  assert.equal(pose({ motion: moving }), "moving");
  const down = step(moving, sample({ x: 10, incapacitated: true }));
  assert.equal(down.distance, moving.distance); assert.equal(pose({ motion: down, biteCooldown: 1 }), "incapacitated");
  const recovered = step(down, sample({ x: 15 }));
  assert.equal(pose({ motion: recovered }), "moving");
});

test("pose precedence exposes real moving, sniffing and alert states without inventing walk frames", () => {
  const stationary = initial(), moving = step(stationary, sample({ x: 5 }));
  assert.equal(pose({ motion: moving, biteCooldown: 0.8, trackingPhase: "following" }), "bite");
  assert.equal(pose({ motion: moving, biteCooldown: 0.5, trackingPhase: "following" }), "moving");
  for (const trackingPhase of ["seeking", "following", "sniffing"]) assert.equal(pose({ motion: stationary, trackingPhase }), "tracking");
  for (const trackingPhase of ["lost", "blocked"]) assert.equal(pose({ motion: stationary, trackingPhase }), "alert");
  assert.equal(pose({ motion: stationary, trackingPhase: "idle" }), "idle");
  assert.equal(pose({ motion: stationary, alert: true }), "alert");
  for (const distance of [null, undefined, -1, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(frame(distance), null);
  assert.equal(frame(0), 0); assert.equal(frame(36), 1); assert.equal(frame(72), 0);
});
