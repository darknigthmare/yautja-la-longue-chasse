import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { runInNewContext } from "node:vm";

const bundle = await build({ stdin: { contents: `
  export * from "./app/game/systems/predatorLeap";
  export * from "./app/game/systems/predatorLeapHunt";
  export * from "./app/game/hunterLeapPose";
  export {solveHunterRig,transformPoint} from "./app/game/hunterRig";
  export {normalizeControlBindings,DEFAULT_CONTROL_BINDINGS} from "./app/game/systems/controlBindings";
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "cjs" });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports });
const { freshPredatorLeapState, stepPredatorLeap, suspendPredatorLeap, PREDATOR_LEAP,
  planPredatorLeap, advancePredatorLeapMotion, updatePredatorLeap, predatorLeapState, predatorLeapPreview,
  interruptPredatorLeap, resetPredatorLeap, solvePredatorLeapRig, solveHunterRig, transformPoint,
  normalizeControlBindings, DEFAULT_CONTROL_BINDINGS } = compiled.exports;
const input = (extra = {}) => ({ deltaSeconds: 1 / 60, pressed: false, held: false, grounded: true,
  climbing: false, stamina: 100, landingValid: true, ...extra });
const actor = (extra = {}) => ({ x: 200, y: 508, width: 72, height: 116, velocityX: 0, velocityY: 0, ...extra });
const world = (extra = {}) => ({ platforms: [], floorY: 624, minY: 0, maxX: 2600, ...extra });
const platform = (x, y, width, height, collision = "solid") => ({ id: "support", x, y, width, height, collision,
  routeId: "ground", material: "stone", noiseMultiplier: 1, trackPersistence: 1 });
const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} should be near ${b}`);
function prepare(charge = 1) {
  const start = stepPredatorLeap(freshPredatorLeapState(), input({ pressed: true, held: true }));
  return stepPredatorLeap(start.state, input({ held: true, deltaSeconds: PREDATOR_LEAP.chargeSeconds * charge })).state;
}
function flight(plan, frameSeconds = 1 / 60, geometry = world(), body = actor()) {
  let current = { ...body, velocityX: plan.velocityX, velocityY: plan.velocityY }, lowest = current.y;
  for (let frame = 0; frame < 600; frame += 1) {
    current = { ...current, ...advancePredatorLeapMotion(current, frameSeconds, geometry) };
    lowest = Math.min(lowest, current.y);
    if (current.grounded) return { ...current, lowest };
  }
  assert.fail("leap did not land");
}

test("holding charges but only release launches and spends exactly once", () => {
  let state = prepare(1);
  near(state.charge, 1);
  for (let i = 0; i < 20; i++) {
    const hold = stepPredatorLeap(state, input({ held: true, pressed: true }));
    assert.equal(hold.launch, false); assert.equal(hold.staminaCost, 0); state = hold.state;
  }
  const release = stepPredatorLeap(state, input());
  assert.equal(release.launch, true); assert.equal(release.staminaCost, 38);
  const repeat = stepPredatorLeap(release.state, input({ grounded: false, pressed: true, held: true }));
  assert.equal(repeat.launch, false); assert.equal(repeat.staminaCost, 0);
});

test("lack of support, stamina and an obstructed preview reject the launch", () => {
  assert.equal(stepPredatorLeap(freshPredatorLeapState(), input({ pressed: true, held: true, grounded: false })).reason, "support");
  assert.equal(stepPredatorLeap(freshPredatorLeapState(), input({ pressed: true, held: true, stamina: 21 })).reason, "stamina");
  assert.equal(stepPredatorLeap(prepare(), input({ stamina: 37 })).reason, "stamina");
  const blocked = stepPredatorLeap(prepare(), input({ landingValid: false }));
  assert.equal(blocked.reason, "landing"); assert.equal(blocked.staminaCost, 0); assert.equal(blocked.launch, false);
  const lostSupport = stepPredatorLeap(prepare(), input({ grounded: false, held: true }));
  assert.equal(lostSupport.cancelled, true); assert.equal(lostSupport.reason, "support");
});

test("climbing is a valid launch support and landing recovery cannot retrigger a held command", () => {
  const start = stepPredatorLeap(freshPredatorLeapState(), input({ pressed: true, held: true, grounded: false, climbing: true }));
  const release = stepPredatorLeap(start.state, input({ grounded: false, climbing: true }));
  assert.equal(release.launch, true);
  const falling = stepPredatorLeap(release.state, input({ grounded: false, held: true }));
  const landed = stepPredatorLeap(falling.state, input({ held: true }));
  assert.equal(landed.landed, true); assert.equal(landed.state.phase, "land");
  const recovered = stepPredatorLeap(landed.state, input({ held: true, pressed: true, deltaSeconds: 0.3 }));
  assert.equal(recovered.state.phase, "idle"); assert.equal(recovered.state.requiresRelease, true);
  assert.equal(stepPredatorLeap(recovered.state, input({ held: true, pressed: true })).launch, false);
});

test("pause cancels preparation, requires neutral input and preserves an already launched clock", () => {
  const paused = stepPredatorLeap(prepare(), input({ suspended: true, held: true, deltaSeconds: 12 }));
  assert.equal(paused.state.phase, "idle"); assert.equal(paused.state.requiresRelease, true);
  const stillHeld = stepPredatorLeap(paused.state, input({ pressed: true, held: true }));
  assert.equal(stillHeld.state.phase, "idle");
  const neutral = stepPredatorLeap(stillHeld.state, input());
  assert.equal(stepPredatorLeap(neutral.state, input({ pressed: true, held: true })).state.phase, "aim");
  const flying = { phase: "flight", charge: 1, elapsedSeconds: 0.32, requiresRelease: false };
  const heldFlight = stepPredatorLeap(flying, input({ grounded: false, suspended: true, deltaSeconds: 30 }));
  assert.equal(heldFlight.state.phase, "flight"); near(heldFlight.state.elapsedSeconds, 0.32);
  assert.equal(suspendPredatorLeap(flying).phase, "flight");
});

test("ballistic preview and live flight share swept collision at 120, 60 and 20 fps", () => {
  const plan = planPredatorLeap(actor(), world(), { charge: 1, facing: 1 });
  assert.equal(plan.valid, true);
  for (const delta of [1 / 120, 1 / 60, 1 / 20]) {
    const actual = flight(plan, delta);
    near(actual.x + 36, plan.landing.x); near(actual.y + 116, plan.landing.y);
    assert.ok(actual.lowest < 300); assert.equal(actual.grounded, true);
  }
});

test("charge increases real range and height while carried load reduces them", () => {
  const short = planPredatorLeap(actor(), world(), { charge: 0, facing: 1 });
  const full = planPredatorLeap(actor(), world(), { charge: 1, facing: 1 });
  const loaded = planPredatorLeap(actor(), world(), { charge: 1, facing: 1, movementMultiplier: 0.7, jumpMultiplier: 0.8 });
  assert.ok(full.landing.x > short.landing.x + 250);
  assert.ok(flight(full).lowest < flight(short).lowest - 90);
  assert.ok(loaded.landing.x < full.landing.x - 200);
  assert.equal(short.staminaCost, 22); assert.equal(full.staminaCost, 38);
});

test("walls, ceilings and the locked arena boundary invalidate a dangerous preview", () => {
  for (const geometry of [
    world({ platforms: [platform(400, 0, 20, 624)] }),
    world({ platforms: [platform(100, 430, 1100, 20)] }),
    world({ maxX: 350 }),
  ]) {
    const plan = planPredatorLeap(actor(), geometry, { charge: 1, facing: 1 });
    assert.equal(plan.valid, false); assert.equal(plan.reason, "blocked");
    const result = flight(plan, 1 / 20, geometry);
    assert.ok(result.x <= geometry.maxX);
    assert.ok(result.y >= geometry.minY);
  }
});

test("an authored one-way tree branch is a real landing, not a floating target", () => {
  const geometry = world({ platforms: [platform(450, 470, 240, 14, "one-way")] });
  const plan = planPredatorLeap(actor(), geometry, { charge: 1, facing: 1, aim: { x: 560, y: 470 } });
  assert.equal(plan.valid, true);
  near(plan.landing.y, 470);
  const result = flight(plan, 1 / 60, geometry);
  near(result.x + 36, plan.landing.x); near(result.y + 116, 470);
  const tooHigh = planPredatorLeap(actor(), world({ platforms: [platform(450, 200, 200, 12, "one-way")] }),
    { charge: 1, facing: 1, aim: { x: 550, y: 200 } });
  assert.equal(tooHigh.valid, false); assert.equal(tooHigh.reason, "unreachable");
});

test("pointed floor targets stay within reach and release keeps the selected pointer target", () => {
  const owner = {};
  updatePredatorLeap(owner, input({ pressed: true, held: true }), actor(), world(), { facing: 1, aim: { x: 600, y: 624 } });
  const charge = updatePredatorLeap(owner, input({ held: true, deltaSeconds: 0.65 }), actor(), world(), { facing: 1, aim: { x: 600, y: 624 } });
  assert.equal(charge.plan.valid, true);
  const release = updatePredatorLeap(owner, input(), actor(), world(), { facing: 1 });
  assert.equal(release.launch, true);
  near(release.plan.landing.x, charge.plan.landing.x);
  assert.equal(predatorLeapPreview(owner), null);
  const tooFar = planPredatorLeap(actor(), world(), { charge: 1, facing: 1, aim: { x: 2400, y: 624 } });
  assert.equal(tooFar.valid, false); assert.equal(tooFar.reason, "unreachable");
});

test("left/right leaps mirror and no state enters the serialised owner", () => {
  const centre = actor({ x: 1200 });
  const right = planPredatorLeap(centre, world(), { charge: 0.6, facing: 1 });
  const left = planPredatorLeap(centre, world(), { charge: 0.6, facing: -1 });
  near(right.landing.x - 1236, 1236 - left.landing.x);
  const owner = { player: centre }, before = JSON.stringify(owner);
  updatePredatorLeap(owner, input({ held: true, pressed: true }), centre, world(), { facing: 1 });
  assert.equal(predatorLeapState(owner).phase, "aim"); assert.equal(JSON.stringify(owner), before);
  interruptPredatorLeap(owner); assert.equal(predatorLeapState(owner).phase, "idle");
  assert.equal(predatorLeapState(JSON.parse(before)).phase, "idle");
  resetPredatorLeap(owner); assert.equal(predatorLeapState(owner).requiresRelease, true);
});

test("anticipation and landing plant both original feet at every facing and display scale", () => {
  for (const facing of [-1, 1]) for (const scale of [0.22, 0.302, 0.4]) {
    const inputRig = { pose: "idle", phase: 0, facing, scale, worldX: 300, worldY: 120 };
    const idle = solveHunterRig(inputRig);
    for (const phase of ["aim", "land"]) for (let step = 0; step <= 20; step++) {
      const state = { phase, charge: step / 20, elapsedSeconds: phase === "aim" ? step / 20 : 0.28 * step / 20, requiresRelease: false };
      const posed = solvePredatorLeapRig(inputRig, state);
      for (const foot of ["footFront", "footBack"]) {
        const a = transformPoint(posed.bones[foot], { x: 0, y: 0 });
        const b = transformPoint(idle.bones[foot], { x: 0, y: 0 });
        near(a.x, b.x); near(a.y, b.y);
      }
      for (const bone of Object.values(posed.bones)) assert.ok(Object.values(bone).every(Number.isFinite));
    }
  }
});

test("air pose articulates separate limbs, preserves rig bone lengths and leaves the collision owner unchanged", () => {
  const body = actor(), frozen = JSON.stringify(body);
  for (const facing of [-1, 1]) {
    const base = { pose: "idle", facing, phase: 0 };
    const idle = solveHunterRig(base);
    for (const velocityY of [-910, -200, 100, 800]) {
      const posed = solvePredatorLeapRig({ ...base, verticalVelocity: velocityY }, { phase: "flight", charge: 1, elapsedSeconds: 0.36, requiresRelease: false });
      for (const [upper, lower] of [["armFrontUpper", "armFrontLower"], ["legFrontUpper", "legFrontLower"], ["legBackLower", "footBack"]]) {
        const distance = frame => Math.hypot(frame.bones[upper].e - frame.bones[lower].e, frame.bones[upper].f - frame.bones[lower].f);
        near(distance(posed), distance(idle));
      }
      assert.notEqual(posed.bones.handFront.f, idle.bones.handFront.f);
    }
  }
  assert.equal(JSON.stringify(body), frozen);
});

test("new rebindable commands migrate without stealing the player's existing keys", () => {
  const old = JSON.parse(JSON.stringify(DEFAULT_CONTROL_BINDINGS));
  delete old["hunt.leap"]; delete old["hunt.cycleVision"];
  old["hunt.melee"] = ["KeyB"]; old["hunt.scan"] = ["KeyF"];
  const normalized = normalizeControlBindings(old);
  assert.equal(normalized.valid, true); assert.equal(normalized.conflicts.length, 0);
  assert.equal(normalized.bindings["hunt.melee"][0], "KeyB");
  assert.equal(normalized.bindings["hunt.scan"][0], "KeyF");
  assert.notEqual(normalized.bindings["hunt.leap"][0], "KeyB");
  assert.notEqual(normalized.bindings["hunt.cycleVision"][0], "KeyF");
});

test("invalid simulation inputs fail explicitly and a zero step cannot launch by itself", () => {
  for (const deltaSeconds of [-1, NaN, Infinity]) assert.throws(() => stepPredatorLeap(freshPredatorLeapState(), input({ deltaSeconds })), /finite/);
  assert.equal(stepPredatorLeap(freshPredatorLeapState(), input({ deltaSeconds: 0 })).launch, false);
  assert.throws(() => advancePredatorLeapMotion(actor(), -1, world()), /finite/);
});
