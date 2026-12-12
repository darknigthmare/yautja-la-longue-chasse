import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({
  stdin: { contents: `
    export { HUNTER_PRESETS, appearanceForPreset, hunterPresetSelection, loadoutForPreset, playableKitForPreset } from "./app/game/hunterLore";
    export { defaultSave, normalizeSave } from "./app/game/save";
    export { islesHunterLoadoutV268 } from "./app/game/isles/islesHunterLoadoutV268";
    export { resolveFpsArsenalItemV1 } from "./app/game/fps/fpsArsenalV1";
  `, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const runtime = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const fresh = () => runtime.defaultSave("2026-12-12T00:00:00.000Z");
function earned() {
  const save = fresh();
  save.profile.honor = 600;
  for (const id of ["jungle-vey", "ice-cryostalker"]) {
    save.missionProgress[id] = { ...save.missionProgress[id], status: "completed", completions: 1 };
  }
  return runtime.normalizeSave(save);
}
const cases = [
  { id: "broken-tusk", family: "rifle", model: "broken-tusk-rifle-neca", other: "emissary-neca-rifle",
    old: ["wristblades", "plasma-caster"] },
  { id: "ahab", family: "energy-rifle", model: "ahab-engineer-gun", other: "wolf-plasma-pistol-avpr",
    old: ["combistick", "smart-disc"] },
];

for (const { id, family, model, other, old } of cases) {
  test(`${id} keeps its earlier kit while the carried weapon is locked`, () => {
    const save = fresh();
    save.appearance.producedArsenalSelections = { [family]: other };
    const before = JSON.stringify(save);
    const selection = runtime.hunterPresetSelection(id, runtime.appearanceForPreset(id), save);
    assert.deepEqual(selection.loadout.weaponIds, old);
    assert.deepEqual(selection.loadout, runtime.loadoutForPreset(id));
    const normalized = runtime.normalizeSave({ ...save, ...selection });
    assert.equal(normalized.inventory.unlockedWeaponIds.includes(family), false);
    assert.equal(normalized.loadout.weaponIds.includes(family), false);
    assert.equal(JSON.stringify(save), before);
  });

  test(`${id} offers its unlocked family on selection and respects the player's model in both FPS hosts`, () => {
    for (const choice of [undefined, other]) {
      const save = earned();
      assert.ok(save.inventory.unlockedWeaponIds.includes(family));
      if (choice) save.appearance.producedArsenalSelections = { [family]: choice };
      const before = JSON.stringify(save);
      const appearance = runtime.appearanceForPreset(id);
      const selection = runtime.hunterPresetSelection(id, appearance, save);
      const kit = runtime.playableKitForPreset(id, save.inventory.unlockedWeaponIds);
      assert.deepEqual(selection.loadout.weaponIds, [old[0], family]);
      assert.deepEqual(kit.loadout, selection.loadout);
      assert.ok(kit.representedSignatureWeaponIds.includes(family));
      assert.equal(appearance.producedArsenalSelections, undefined);
      assert.equal(selection.appearance.producedArsenalSelections?.[family], choice);
      const restored = runtime.normalizeSave(JSON.parse(JSON.stringify({ ...save, ...selection })));
      assert.deepEqual(restored.inventory.unlockedWeaponIds, save.inventory.unlockedWeaponIds);
      for (const host of [restored, runtime.islesHunterLoadoutV268(restored)]) {
        assert.deepEqual(host.loadout.weaponIds, [old[0], family]);
        assert.equal(host.appearance.producedArsenalSelections?.[family], choice);
        const view = runtime.resolveFpsArsenalItemV1({ kind: "weapon", id: family }, host.appearance);
        assert.equal(view.modelId, choice ?? model);
        assert.equal(view.visuals[0].registration.anchor, "hand-grip");
      }
      assert.equal(JSON.stringify(save), before);
    }
  });
}

test("the other presets keep their original kits even when both families have been earned", () => {
  const save = earned();
  for (const preset of runtime.HUNTER_PRESETS) {
    if (cases.some(c => c.id === preset.id)) continue;
    const appearance = runtime.appearanceForPreset(preset.id);
    assert.deepEqual(runtime.hunterPresetSelection(preset.id, appearance, save),
      { appearance, loadout: runtime.loadoutForPreset(preset.id) }, preset.id);
  }
});
