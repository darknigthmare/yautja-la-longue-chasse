import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import {
  cancelHuntMeleeAttack,
  createHuntMeleeState,
  currentHuntMeleeAttack,
  normalizeHuntMeleeState,
  requestHuntMeleeAttack,
  requestHuntMeleeTechniqueAttack,
  stepHuntMeleeCombat,
} from "../app/game/systems/huntMeleeCombat.ts";
import {
  modularWeaponMeleePose,
  sampleModularWeaponMeleePose,
} from "../app/game/systems/modularWeaponMeleePose.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: "export * from './app/game/modularWeapons.ts';", loader: "ts", resolveDir: root },
  bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent",
});
const { MODULAR_WEAPON_KITS, solveModularWeapon } = await import(
  "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
const chains = ["wolf-chain-whip-avpr", "clan-leader-tentacle-neca"].map(id => {
  const kit = MODULAR_WEAPON_KITS.find(candidate => candidate.id === id);
  assert.ok(kit, `installed kit ${id}`);
  return kit;
});
const profile = {
  weaponId: "whip", modelId: "wolf-chain-whip-avpr", damage: 30,
  cooldownSeconds: 0.6, reachPx: 155, maxTargetHits: 2,
  noiseLoudness: 0.5, noiseRadius: 280,
};
const rest = { attack: 0, phase: 0 };

function begin(kind = "light", overrides = {}) {
  const stats = { ...profile, ...overrides };
  const result = kind === "light"
    ? requestHuntMeleeAttack(createHuntMeleeState(), stats, 1)
    : requestHuntMeleeTechniqueAttack(createHuntMeleeState(), stats, 1, kind, {
      grounded: kind !== "aerial", targetId: "prey-1", targetInRange: true,
      targetHealthRatio: 0.1, targetTelegraphing: true,
    });
  assert.equal(result.started, true);
  return result.state;
}

function advance(state, elapsed, stepSize = 1 / 60) {
  let remaining = elapsed;
  while (remaining > 1e-12) {
    const delta = Math.min(stepSize, remaining);
    state = stepHuntMeleeCombat(state, delta).state;
    remaining -= delta;
  }
  return state;
}

function near(a, b, tolerance = 1e-10) {
  assert.ok(Math.abs(a - b) <= tolerance, `${a} should be within ${tolerance} of ${b}`);
}

function compareMatrices(first, second, tolerance = 1e-7) {
  assert.equal(first.length, second.length);
  for (let index = 0; index < first.length; index += 1) {
    assert.equal(first[index].part.id, second[index].part.id);
    for (const key of ["a", "b", "c", "d", "e", "f"]) {
      near(first[index].matrix[key], second[index].matrix[key], tolerance);
    }
  }
}

test("idle and cancelled combat stay at native rest without a scene clock", () => {
  for (const seconds of [0, 0.02, 10, 100000]) {
    const state = stepHuntMeleeCombat(createHuntMeleeState(), seconds).state;
    assert.deepEqual(modularWeaponMeleePose(state), rest);
    for (const kit of chains) {
      compareMatrices(solveModularWeapon(kit, modularWeaponMeleePose(state)), solveModularWeapon(kit));
    }
  }
  assert.deepEqual(modularWeaponMeleePose(cancelHuntMeleeAttack(advance(begin(), 0.15))), rest);
  assert.deepEqual(modularWeaponMeleePose(null), rest);
  assert.deepEqual(modularWeaponMeleePose(undefined), rest);
});

test("all real techniques use their authored preparation, contact and recovery durations", () => {
  for (const kind of ["light", "heavy", "aerial", "guard-break", "throw", "execution"]) {
    const state = begin(kind, { deploymentSeconds: 0.19, cooldownSeconds: 0.95 });
    const spec = currentHuntMeleeAttack(state);
    assert.deepEqual(modularWeaponMeleePose(state), rest);
    const cases = [
      [spec.startupSeconds / 2, "startup", 0.5],
      [spec.startupSeconds + spec.activeSeconds / 2, "active", 0.5],
      [spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds / 2, "recovery", 0.5],
    ];
    for (const [time, phase, progress] of cases) {
      const current = advance(state, time);
      assert.equal(current.phase, phase);
      const result = modularWeaponMeleePose(current);
      const expected = sampleModularWeaponMeleePose(phase, progress);
      near(result.attack, expected.attack);
      near(result.phase, expected.phase);
    }
  }
});

test("native chain transforms are continuous at preparation, contact and recovery boundaries", () => {
  const epsilon = 1e-7;
  for (const [from, to] of [["startup", "active"], ["active", "recovery"]]) {
    assert.deepEqual(sampleModularWeaponMeleePose(from, 1), sampleModularWeaponMeleePose(to, 0));
    for (const kit of chains) {
      compareMatrices(
        solveModularWeapon(kit, sampleModularWeaponMeleePose(from, 1 - epsilon)),
        solveModularWeapon(kit, sampleModularWeaponMeleePose(to, epsilon)),
      );
    }
  }
  for (const kit of chains) {
    compareMatrices(solveModularWeapon(kit, sampleModularWeaponMeleePose("startup", epsilon)), solveModularWeapon(kit));
    compareMatrices(solveModularWeapon(kit, sampleModularWeaponMeleePose("recovery", 1 - epsilon)), solveModularWeapon(kit));
  }
});

test("the live engine crosses phase boundaries without changing the visual action clock", () => {
  const initial = begin("heavy");
  const spec = currentHuntMeleeAttack(initial);
  const epsilon = 1e-6;
  for (const boundary of [spec.startupSeconds, spec.startupSeconds + spec.activeSeconds]) {
    const before = modularWeaponMeleePose(advance(initial, boundary - epsilon));
    const after = modularWeaponMeleePose(advance(initial, boundary + epsilon));
    for (const kit of chains) compareMatrices(solveModularWeapon(kit, before), solveModularWeapon(kit, after), 0.0001);
  }
  const total = spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds;
  const beforeRest = modularWeaponMeleePose(advance(initial, total - epsilon));
  const settled = advance(initial, total);
  assert.equal(settled.phase, "idle");
  assert.deepEqual(modularWeaponMeleePose(settled), rest);
  for (const kit of chains) compareMatrices(solveModularWeapon(kit, beforeRest), solveModularWeapon(kit), 0.0001);
});

test("pause and a JSON-restored checkpoint reproduce the same pose without modifying the saved state", () => {
  const state = advance(begin("heavy"), 0.23);
  const serialized = JSON.stringify(state);
  const expected = modularWeaponMeleePose(state);
  for (let frame = 0; frame < 200; frame += 1) assert.deepEqual(modularWeaponMeleePose(state), expected);
  assert.deepEqual(modularWeaponMeleePose(stepHuntMeleeCombat(state, 0).state), expected);
  const restored = normalizeHuntMeleeState(JSON.parse(serialized));
  assert.deepEqual(modularWeaponMeleePose(restored), expected);
  assert.equal(JSON.stringify(state), serialized);
  for (const kit of chains) compareMatrices(solveModularWeapon(kit, modularWeaponMeleePose(restored)), solveModularWeapon(kit, expected), 0);
});

test("30, 60 and 144 Hz reach the same native chain pose at matching simulation times", () => {
  const state = begin("heavy");
  const spec = currentHuntMeleeAttack(state);
  for (const time of [spec.startupSeconds * 0.43,
    spec.startupSeconds + spec.activeSeconds * 0.37,
    spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds * 0.61]) {
    const expected = modularWeaponMeleePose(advance(state, time, 1 / 60));
    for (const hz of [30, 60, 144]) {
      const actual = modularWeaponMeleePose(advance(state, time, 1 / hz));
      near(actual.attack, expected.attack);
      near(actual.phase, expected.phase);
      for (const kit of chains) compareMatrices(solveModularWeapon(kit, actual), solveModularWeapon(kit, expected));
    }
  }
});

test("a buffered combo starts its own local cycle after a settled recovery", () => {
  const initial = begin();
  const spec = currentHuntMeleeAttack(initial);
  const lateActive = advance(initial, spec.startupSeconds + spec.activeSeconds * 0.9);
  const buffered = requestHuntMeleeAttack(lateActive, profile, -1);
  assert.equal(buffered.accepted, true);
  assert.equal(buffered.state.buffered, true);
  const untilNext = buffered.state.phaseRemainingSeconds + spec.recoverySeconds;
  const next = advance(buffered.state, untilNext);
  assert.equal(next.phase, "startup");
  assert.equal(next.comboIndex, 1);
  assert.equal(next.actionSequence, initial.actionSequence + 1);
  near(modularWeaponMeleePose(next).attack, 0);
  near(modularWeaponMeleePose(next).phase, 0);
  const nextSpec = currentHuntMeleeAttack(next);
  const middle = advance(next, nextSpec.startupSeconds / 2);
  near(modularWeaponMeleePose(middle).attack, 0.5);
  near(modularWeaponMeleePose(middle).phase, 0.125);
});

test("pose sampling cannot alter combat timing, contact bookkeeping or identities", () => {
  let inspected = begin();
  let control = structuredClone(inspected);
  for (let frame = 0; frame < 120; frame += 1) {
    const before = JSON.stringify(inspected);
    modularWeaponMeleePose(inspected);
    assert.equal(JSON.stringify(inspected), before);
    inspected = stepHuntMeleeCombat(inspected, 1 / 144).state;
    control = stepHuntMeleeCombat(control, 1 / 144).state;
    assert.deepEqual(inspected, control);
  }
});

test("fixed Warrior and Assassin pieces stay fixed through every sampled attack phase", () => {
  for (const id of ["warrior-flail-neca-r2", "assassin-wrist-cannon-neca"]) {
    const kit = MODULAR_WEAPON_KITS.find(candidate => candidate.id === id);
    assert.ok(kit);
    assert.ok(kit.parts.every(part => part.joint.type === "fixed"));
    const expected = solveModularWeapon(kit);
    for (const phase of ["startup", "active", "recovery"]) {
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        compareMatrices(solveModularWeapon(kit, sampleModularWeaponMeleePose(phase, progress)), expected, 0);
      }
    }
  }
});

test("invalid preview inputs rest safely and all finite samples stay bounded", () => {
  for (const phase of ["idle", "startup", "active", "recovery", "unknown"]) {
    for (const progress of [NaN, Infinity, -Infinity]) assert.deepEqual(sampleModularWeaponMeleePose(phase, progress), rest);
    for (const progress of [-100, 0, 0.001, 0.2, 0.5, 0.999, 1, 100]) {
      const sampled = sampleModularWeaponMeleePose(phase, progress);
      assert.ok(Number.isFinite(sampled.attack) && sampled.attack >= 0 && sampled.attack <= 1);
      assert.ok(Number.isFinite(sampled.phase) && sampled.phase >= 0 && sampled.phase <= 1);
    }
  }
  assert.deepEqual(modularWeaponMeleePose({ phase: "active", profile: null }), rest);
});
