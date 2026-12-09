import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test, { after } from "node:test";
import { build } from "vite";

const directory = await mkdtemp(join(tmpdir(), "yautja-motion-detector-v275-"));
await build({ configFile: false, publicDir: false, logLevel: "silent", build: {
  outDir: directory, emptyOutDir: true, ssr: resolve("app/game/systems/motionDetectorV275.ts"),
  rollupOptions: { output: { entryFileNames: "detector.mjs" } },
} });
const core = await import(pathToFileURL(join(directory, "detector.mjs")).href);
after(() => rm(directory, { recursive: true, force: true }));

const input = () => ({ id: "sensor-1", origin: { x: 100, y: 200 }, destination: { x: 340, y: 300 }, elapsedSeconds: 0 });
function create(overrides = {}) {
  const result = core.createMotionDetectorV275({ ...input(), ...overrides });
  assert.equal(result.ok, true, result.failure);
  return result.device;
}
function step(device, delta, overrides = {}) {
  return core.stepMotionDetectorV275(device, { deltaSeconds: delta,
    elapsedSeconds: device.lastSteppedAtSeconds + delta, targets: [], ...overrides });
}
const moving = (id = "prey", overrides = {}) => ({ id, x: 350, y: 300, alive: true, speed: 90, ...overrides });

test("detector travels to the requested point and arms without detecting during flight", () => {
  const device = create();
  let result = step(device, .2, { targets: [moving()] });
  assert.equal(result.device.phase, "flying");
  assert.equal(result.pulse, false);
  assert.deepEqual(result.detections, []);
  assert.ok(result.device.x > device.x && result.device.x < device.destination.x);
  result = step(result.device, .3, { targets: [moving()] });
  assert.equal(result.device.phase, "arming");
  assert.equal(result.device.x, 340);
  assert.equal(result.device.y, 300);
  assert.equal(result.pulse, false);
  result = step(result.device, .5, { targets: [moving()] });
  assert.equal(result.device.phase, "active");
  assert.equal(result.pulse, true);
  assert.equal(result.detections[0].targetId, "prey");
  assert.equal(device.phase, "flying", "no mutation of earlier checkpoint");
});

test("contact with a surface interrupts the arc and begins a complete arming delay", () => {
  let result = step(create(), .7, { targets: [moving()],
    flightCollision: (from, to) => from.x < 200 && to.x >= 200 ? { x: 200, y: 150 } : null });
  assert.equal(result.device.phase, "arming");
  assert.equal(result.device.x, 200);
  assert.equal(result.device.y, 150);
  assert.equal(result.device.armingRemainingSeconds, .45);
  assert.equal(result.pulse, false);
  result = step(result.device, .3, { targets: [moving()] });
  assert.equal(result.pulse, false);
  assert.ok(core.restoreMotionDetectorV275(result.device));
});

test("only moving living visible hostile targets inside the sensor's own radius are observed", () => {
  const blocked = new Set(["behind-wall"]);
  const candidates = [moving("valid"), moving("valid"), moving("hunter"), moving("dead", { alive: false }),
    moving("still", { speed: 0 }), moving("slow", { speed: 3 }), moving("inactive", { active: false }),
    moving("ally", { friendly: true }), moving("far", { x: 850 }), moving("behind-wall"),
    moving("invalid", { speed: NaN })];
  const snapshot = structuredClone(candidates);
  const result = step(create(), 1, { targets: candidates, canDetect: (_, target) => !blocked.has(target.id) });
  assert.deepEqual(result.detections.map(item => item.targetId), ["valid"]);
  assert.deepEqual(result.detections[0], { targetId: "valid", x: 350, y: 300, revealedUntil: 3 });
  assert.deepEqual(candidates, snapshot);
  assert.equal(candidates.some(target => target.scanned), false);
});

test("sampled marks do not track later hidden movement and their expiry is not renewed without detection", () => {
  let result = step(create(), 1, { targets: [moving()] });
  const first = result.detections[0];
  result = step(result.device, .4, { targets: [moving("prey", { x: 500 })] });
  assert.equal(result.pulse, false);
  assert.deepEqual(result.detections, []);
  assert.equal(first.x, 350);
  result = step(result.device, .7, { targets: [moving("prey", { x: 500 })], canDetect: () => false });
  assert.equal(result.pulse, true);
  assert.deepEqual(result.detections, []);
  assert.equal(first.revealedUntil, 3);
});

test("a restored detector keeps its pulse clock, with no replay on pause or duplicate timestamp", () => {
  let result = step(create(), 1, { targets: [moving()] });
  const restored = core.restoreMotionDetectorV275(JSON.parse(JSON.stringify(result.device)));
  assert.ok(restored);
  const paused = step(restored, 0, { elapsedSeconds: 60, targets: [moving()] });
  assert.deepEqual(paused.device, restored);
  assert.equal(paused.pulse, false);
  const duplicate = step(restored, 1, { elapsedSeconds: restored.lastSteppedAtSeconds, targets: [moving()] });
  assert.equal(duplicate.pulse, false);
  result = step(restored, .5, { targets: [moving()] });
  assert.equal(result.pulse, false);
  result = step(result.device, .6, { targets: [moving()] });
  assert.equal(result.device.pulseSerial, 2);
  assert.equal(result.pulse, true);
});

test("a delayed frame makes one current observation instead of recreating missed pulses", () => {
  let result = step(create(), 1, { targets: [moving()] });
  result = step(result.device, 5, { targets: [moving("prey", { x: 370 })] });
  assert.equal(result.device.pulseSerial, 2);
  assert.equal(result.detections.length, 1);
  assert.equal(result.detections[0].x, 370);
  assert.equal(result.detections[0].revealedUntil, 8);
});

test("battery expiry and destruction cannot produce a final phantom detection", () => {
  let result = step(create({ durationSeconds: 1 }), 1);
  result = step(result.device, 1, { targets: [moving()] });
  assert.equal(result.device.phase, "spent");
  assert.equal(result.pulse, false);
  assert.deepEqual(result.detections, []);
  assert.ok(core.restoreMotionDetectorV275(result.device));
  const destroyed = core.destroyMotionDetectorV275(create());
  result = step(destroyed, 2, { targets: [moving()] });
  assert.equal(result.device.phase, "destroyed");
  assert.equal(core.motionDetectorActiveV275(result.device), false);
  assert.equal(result.pulse, false);
  assert.ok(core.restoreMotionDetectorV275(destroyed));
});

test("admission shares the twelve-device cap and rejects invalid geometry", () => {
  assert.equal(core.createMotionDetectorV275({ ...input(), existingDeviceCount: 12 }).failure, "device-limit");
  assert.equal(core.createMotionDetectorV275({ ...input(), existingDeviceCount: 11 }).ok, true);
  assert.equal(core.createMotionDetectorV275({ ...input(), destination: { x: NaN, y: 0 } }).failure, "invalid");
  assert.equal(core.createMotionDetectorV275({ ...input(), rangePx: Infinity }).failure, "invalid");
});

test("strict checkpoint validation rejects impossible pulse, phase and timer combinations", () => {
  const device = create();
  for (const change of [
    item => { item.phase = "scanning"; },
    item => { item.radiusPx = Infinity; },
    item => { item.flightElapsedSeconds = 12; },
    item => { item.pulseSerial = 1; },
    item => { item.phase = "active"; },
    item => { item.phase = "spent"; },
  ]) {
    const invalid = structuredClone(device);
    change(invalid);
    assert.equal(core.restoreMotionDetectorV275(invalid), null);
  }
});
