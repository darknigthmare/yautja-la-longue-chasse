import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Expose the private presentation helper from the actual host only in this test.
const url = new URL("../app/game/IslesModeV1.tsx", import.meta.url);
const bundle = await build({
  stdin: {
    contents: `${await readFile(url, "utf8")}
      export { islesFpsMeleeModelV1, islesFpsGearPoseV1, createIslesEquipmentV268, stepIslesEquipmentV268, resolveFpsHandsLayoutV1 };`,
    resolveDir: fileURLToPath(new URL(".", url)), sourcefile: fileURLToPath(url), loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"],
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url), console,
});
const runtime = compiled.exports;

function fixture(id) {
  const loadout = { armorId: "hunter", weaponIds: ["combistick", "plasma-caster"], gearIds: [id, "netgun"] };
  const equipment = runtime.createIslesEquipmentV268(loadout);
  equipment.charges[id] = 1;
  const use = () => runtime.stepIslesEquipmentV268(equipment, {
    dt: 1 / 60, actor: { x: 0, y: 0, z: 0, facing: 0, grounded: true },
    loadout, gear: 0, targets: [], clear: () => true, health: 100, maxHealth: 100,
  });
  return { equipment, use };
}

for (const id of ["motion-sensor", "snare", "audio-decoy"]) {
  test(`Isles FPS releases the last ${id} after its accepted gesture, retaining the empty selection`, () => {
    const { equipment, use } = fixture(id);
    const pose = (receipt, seconds) => runtime.islesFpsGearPoseV1(id, equipment.charges, receipt, seconds);
    assert.ok(pose(null, 0).held);
    const result = use();
    assert.equal(result.acceptedGear?.[0], id);
    assert.equal(equipment.charges[id], 0);
    assert.equal(equipment.gadgets[0].gear, id);
    const receipt = { id: result.acceptedGear[0], startedAt: 1 };
    const before = JSON.stringify(equipment);
    const rendering = seconds => {
      const { held, attack } = pose(receipt, seconds);
      return runtime.resolveFpsHandsLayoutV1({
        appearance: { bodyMorphId: "classic", armorStyleId: "classic" },
        weaponId: "plasma-caster", activeItem: { kind: "gear", id },
        seconds, attack, charge: 0, held,
      }, 640, 480);
    };
    assert.equal(rendering(1.25).items.length, 1);
    assert.equal(pose(receipt, 1.25).attack, .5);
    assert.equal(pose(receipt, 1.499).held, true);
    const empty = pose(receipt, 1.5);
    assert.equal(empty.id, id);
    assert.equal(empty.held, false);
    assert.equal(empty.attack, 0);
    const released = rendering(1.5);
    assert.equal(released.items.length, 0);
    assert.equal(released.foreground, null);
    assert.equal(released.right.requestedRole, "free-open");
    assert.equal(JSON.stringify(equipment), before);
    assert.equal(use().acceptedGear?.length ?? 0, 0);
    assert.equal(pose(null, 2).held, false);
  });
}

test("Isles FPS keeps reusable tools visible and returns from a shortcut to the selected item", () => {
  const pose = runtime.islesFpsGearPoseV1;
  for (const id of ["netgun", "wolf-cleaner", "wolf-trace-syringe"])
    assert.ok(pose(id, { [id]: 0 }, null, 2).held, id);
  const receipt = { id: "snare", startedAt: 1 };
  const charges = Object.freeze({ "motion-sensor": 1, snare: 0 });
  assert.equal(pose("motion-sensor", charges, receipt, 1).id, "snare");
  assert.equal(pose("motion-sensor", charges, receipt, 1.5).id, "motion-sensor");
  assert.equal(pose("motion-sensor", charges, receipt, 1.5).held, true);
  assert.equal(pose(undefined, charges, receipt, 1.5), null);
});

test("an accepted Islands swing keeps the base blades visible without treating its combat key as catalogue art", () => {
  const loadout = { armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: ["snare", "netgun"] };
  const equipment = runtime.createIslesEquipmentV268(loadout, { modelSelections: {} });
  runtime.stepIslesEquipmentV268(equipment, {
    dt: 1 / 60, actor: { x: 0, y: 0, z: 0, facing: 0, grounded: true },
    loadout, melee: true, targets: [], clear: () => true, health: 100, maxHealth: 100,
  });
  const { weaponId, modelId } = equipment.melee.profile;
  assert.equal(modelId, "base-wristblades");
  const displayId = runtime.islesFpsMeleeModelV1(weaponId, modelId);
  assert.equal(displayId, undefined);
  const pose = bladeExtension => runtime.resolveFpsHandsLayoutV1({
    appearance: { bodyMorphId: "classic", armorStyleId: "classic" }, weaponId, modelId: displayId,
    seconds: 1, attack: bladeExtension * .5, charge: 0, bladeExtension,
  }, 640, 480).foreground?.mode;
  assert.deepEqual([pose(0), pose(1), pose(0)], ["wrist-rest", "wristblades", "wrist-rest"]);
  for (const id of ["jungle-wrist-blades", "base-combistick", "missing"]) {
    assert.equal(runtime.islesFpsMeleeModelV1(weaponId, id), id);
  }
  assert.equal(equipment.melee.profile.modelId, "base-wristblades");
});
