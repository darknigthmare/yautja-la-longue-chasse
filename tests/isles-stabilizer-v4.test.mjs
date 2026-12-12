import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

// Use the live equipment step and the same FPS adapter as IslesModeV1.
const bundle = await build({
  stdin: {
    contents: `
      export { createIslesEquipmentV268, stepIslesEquipmentV268 } from './app/game/isles/islesEquipmentV268';
      export { stepIslesFpsPlasmaLockV1 } from './app/game/isles/islesFpsPlasmaTargetingV1';
    `,
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent",
});
const { createIslesEquipmentV268, stepIslesEquipmentV268, stepIslesFpsPlasmaLockV1 } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));

const arm = "articulated-arm";
const caster = "plasma-caster";
const dt = .05;
function fixture(other = caster, model = "jungle-articulated-arm") {
  const loadout = { armorId: "hunter", weaponIds: [arm, other], gearIds: ["netgun", "snare"] };
  const state = createIslesEquipmentV268(loadout, { modelSelections: { [arm]: model } });
  const targets = [{ id: "subject", x: 0, y: 0, z: 6 }];
  const step = extra => stepIslesEquipmentV268(state, {
    dt, actor: { x: 0, y: 0, z: 0, facing: 0, grounded: true },
    health: 100, maxHealth: 100, loadout, targets, clear: () => true, ...extra,
  });
  const lock = (previous = null, extra = {}) => stepIslesFpsPlasmaLockV1(previous, {
    enabled: loadout.weaponIds[state.selected] === caster,
    origin: { x: 0, y: 1, z: 0 }, aimPoint: { x: 0, y: 1, z: 6 },
    targets, targetId: targets[0].id, maximumRange: 15, clear: () => true,
    deltaSeconds: dt, stabilized: state.weaponMechanics.stabilizerRemainingSeconds > 0, ...extra,
  });
  return { state, step, lock };
}

function checkPassive(state, result) {
  assert.deepEqual(result.hits, []);
  assert.equal(result.noise, 0);
  assert.deepEqual(state.projectiles, []);
  assert.equal(state.sequence, 0);
}

test("Isles refuses the support arm without its paired caster or enough energy and spends nothing", () => {
  for (const [other, energy] of [["wristblades", 100], [caster, 2]]) {
    const { state, step } = fixture(other);
    state.energy = energy;
    const result = step({ firePressed: true, fireHeld: true });
    checkPassive(state, result);
    assert.deepEqual(result.fired, []);
    assert.deepEqual(result.events, []);
    assert.equal(state.energy, energy);
    assert.equal(state.cooldowns[arm] ?? 0, 0);
    assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 0);
    assert.equal(state.weaponMechanics.stabilizerModelId, null);
    assert.match(state.message, other === caster ? /insuffisantes/ : /canon d’épaule/);
  }
});

test("Isles charges one activation per press, including when held past the cooldown", () => {
  for (const model of ["jungle-articulated-arm", "wolf-articulated-arm", "scar-articulated-arm-avp",
    "celtic-articulated-arm-avp", "chopper-articulated-arm-avp"]) {
    const { state, step, lock } = fixture(caster, model);
    const { energy, stamina, ammo } = structuredClone(state);
    const result = step({ firePressed: true, fireHeld: true });
    checkPassive(state, result);
    assert.deepEqual(result.fired, [arm]);
    assert.deepEqual(result.events, ["weapon-switch"]);
    assert.equal(state.weaponMechanics.stabilizerModelId, model);
    assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 8);
    assert.ok(state.cooldowns[arm] > 0);
    assert.equal(lock(), null);
    // One extra press during cooldown, then one second held and released.
    for (let i = 0; i < 20; i++) {
      const held = step({ firePressed: i === 0, fireHeld: i < 19 });
      checkPassive(state, held);
      assert.deepEqual(held.fired, []);
    }
    assert.equal(state.cooldowns[arm], 0);
    assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 7);
    assert.equal(state.energy, energy - 3);
    assert.equal(state.stamina, stamina);
    assert.deepEqual(state.ammo, ammo);
  }
});

test("Isles carries the eight-second boost to the other slot and restores normal acquisition on expiry", () => {
  const basic = fixture();
  basic.step({ switchWeapon: true });
  const normal = basic.lock();
  assert.ok(normal.progress > 0 && normal.progress < 1);

  const { state, step, lock } = fixture();
  step({ firePressed: true });
  step({ paused: true, switchWeapon: true });
  assert.equal(state.selected, 0);
  assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 8);
  step({ switchWeapon: true });
  assert.equal(state.selected, 1);
  assert.equal(state.weaponMechanics.activeModelId, state.modelProfiles[caster].modelId);
  assert.equal(state.weaponMechanics.stabilizerModelId, state.modelProfiles[arm].modelId);
  const boosted = lock();
  assert.deepEqual(boosted.point, normal.point);
  assert.ok(Math.abs(boosted.progress / normal.progress - 1.4) < 1e-10);
  assert.equal(lock(boosted, { targetId: null }), null);
  assert.equal(lock(boosted, { clear: () => false }), null);

  // The slot change consumed the first 50 ms. Pause consumed none.
  for (let tick = 1; tick < 159; tick++) step();
  assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, dt);
  assert.deepEqual(lock(), boosted);
  step();
  assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 0);
  assert.equal(state.weaponMechanics.stabilizerModelId, null);
  assert.deepEqual(lock(), normal);
  assert.ok(Math.abs(lock(boosted).progress - boosted.progress - normal.progress) < 1e-10);
  assert.equal(state.projectiles.length, 0);
});
