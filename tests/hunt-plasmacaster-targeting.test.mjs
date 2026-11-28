import assert from "node:assert/strict";
import test from "node:test";
import { stepHuntPlasmaLock } from "../app/game/systems/huntPlasmaTargeting.ts";
import { huntStructuralBarrierV94 } from "../app/game/systems/huntStructuralBarrierV94.ts";
import { sweptProjectileImpactTime } from "../app/game/systems/huntSystems.ts";

const origin = { x: 0, y: 70 };
const prey = { id: "prey", x: 240, y: 40, width: 80, height: 90, active: true, alive: true };
const input = {
  origin,
  aimPoint: { x: 280, y: 75 },
  maximumRange: 820,
  targets: [prey],
  deltaSeconds: 1 / 60,
  isBlocked: () => false,
};

function acquire(options = {}) {
  let lock = null;
  for (let frame = 0; frame < 24; frame += 1) {
    lock = stepHuntPlasmaLock(lock, { ...input, ...options });
  }
  return lock;
}

test("plasma lock acquires over simulation time and retains a moving silhouette inside the aim", () => {
  let lock = stepHuntPlasmaLock(null, input);
  assert.equal(lock.targetId, "prey");
  assert.ok(lock.progress > 0 && lock.progress < 1);
  lock = acquire();
  assert.equal(lock.progress, 1);

  const moved = { ...prey, x: 310 };
  lock = stepHuntPlasmaLock(lock, { ...input, targets: [moved] });
  assert.equal(lock.progress, 1);
  assert.equal(lock.point.x, 350);
  assert.equal(stepHuntPlasmaLock(null, { ...input, targets: [moved] }), null, "maintenance margin does not enlarge acquisition");

  lock = stepHuntPlasmaLock(lock, { ...input, aimPoint: { x: 80, y: 75 }, targets: [moved] });
  assert.equal(lock, null);
});

test("structural walls and thin covers erase progress; reacquisition begins from zero", () => {
  const lock = acquire();
  const wall = { x: 100, y: 50, width: 2, height: 80, collision: "solid" };
  const checkBarrier = (from, to) => huntStructuralBarrierV94(from, to, [wall]);
  const checkCover = (from, to) => sweptProjectileImpactTime(from, to, 0, wall) !== null;
  assert.equal(stepHuntPlasmaLock(lock, { ...input, isBlocked: checkBarrier }), null);
  assert.equal(stepHuntPlasmaLock(lock, { ...input, isBlocked: checkCover }), null);

  const oneWay = (from, to) => huntStructuralBarrierV94(from, to, [{ ...wall, collision: "one-way" }]);
  assert.equal(stepHuntPlasmaLock(lock, { ...input, isBlocked: oneWay }).progress, 1);
  assert.ok(stepHuntPlasmaLock(null, input).progress < 1);
});

test("controller targeting stays on a valid silhouette and falls back to eligible targets", () => {
  const close = { ...prey, id: "closer", x: 120 };
  const far = { ...prey, id: "out-of-range", x: 900 };
  const inactive = { ...prey, id: "inactive", x: 80, active: false };
  const dead = { ...prey, id: "dead", x: 100, alive: false };
  const controller = { ...input, aimPoint: null, targets: [far, inactive, dead, prey, close] };
  assert.equal(acquire(controller).targetId, "closer");

  const held = stepHuntPlasmaLock(acquire(), controller);
  assert.equal(held.targetId, "prey");
  const switched = stepHuntPlasmaLock(held, { ...controller, targets: [close, { ...prey, alive: false }] });
  assert.equal(switched.targetId, "closer");
  assert.ok(switched.progress < 1);
  assert.equal(stepHuntPlasmaLock(null, { ...controller, targets: [far, inactive, dead] }), null);
});

test("targeting uses the effective equipped range", () => {
  const target = { ...prey, x: 780 };
  const controller = { ...input, targets: [target], aimPoint: null };
  assert.equal(acquire(controller), null);
  assert.equal(acquire({ ...controller, maximumRange: 850 }).targetId, target.id);
});
