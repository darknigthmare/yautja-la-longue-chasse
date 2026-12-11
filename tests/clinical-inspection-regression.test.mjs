import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Run from tests/ after integration. The real medical reducers, save reader,
// source catalog and layer compositor are bundled; no renderer is reimplemented.
// These are composition checks, not image decoding or artistic approval.
const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/playerProstheticsVisualV1';
export * from './app/game/systems/playerProstheticsV1';
export * from './app/game/hunterRig';
export * from './app/game/hunterVisuals';
export * from './app/game/userHunterVariants';
export { defaultSave, normalizeSave } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const owner = "2026-12-10T08:00:00.000Z";
const at = "2026-12-10T09:00:00.000Z";
const context = { ownerCreatedAt: owner, now: at, clanMarks: 80, isBadBlood: false,
  presence: { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true } };
const command = (state, input) => m.transactPlayerProstheticsV1(state, context, {
  id: `clinical-inspection-${state?.revision ?? 0}`, expectedRevision: state?.revision ?? 0, ...input,
});

function medicalStates(side) {
  const severe = command(null, { action: "set-mode", mode: "severe" });
  assert.equal(severe.ok, true);
  const trauma = m.recordPlayerSevereInjuryV1(severe.state, owner, {
    id: `clinical-inspection-trauma-${side}`, sessionId: "clinical-inspection-hunt", missionId: "ruins-ancient-guardian",
    slot: side, source: "boss-finisher", severity: "severed", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(trauma.ok, true);
  const restored = command(trauma.state, { action: "restore", slot: side });
  assert.equal(restored.ok, true);
  return Object.fromEntries(Object.entries({ absent: trauma.state, fitted: restored.state }).map(([status, state]) => {
    const saved = m.normalizeSave(JSON.parse(JSON.stringify({ ...m.defaultSave(owner), prostheticsV1: state })));
    assert.deepEqual(saved.prostheticsV1, state, "the clinical state survives an actual save reload");
    const visual = m.playerProstheticsVisualV1(saved.prostheticsV1, saved.createdAt);
    assert.ok(visual);
    assert.equal(m.playerProstheticsVisualV1(saved.prostheticsV1, "2026-12-09T08:00:00.000Z"), null,
      "another campaign owner cannot borrow this reconstruction");
    return [status, visual];
  }));
}

const clinical = Object.fromEntries(["left-arm", "right-arm"].map(side => [side, medicalStates(side)]));
const base = m.defaultSave(owner).appearance;
const appearances = [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask")];
const equipment = { armorId: "berserker", weaponIds: ["wristblades", "plasma-caster", "combistick"], gearIds: ["medicomp", "netgun"] };
const anatomySlots = new Set([...m.USER_HUNTER_BODY_SLOTS, "dreads", "facial-tendrils", "tail"]);
const isMask = layer => layer.id === "biomask" || layer.userPartSlot === "mask";
const byBone = values => values.toSorted((a, b) => a.bone.localeCompare(b.bone));

function assertClinicalArm(layers, intactLayers, side, status, visual, label) {
  const bones = m.PLAYER_PROSTHETIC_ARM_BONES_V1[side];
  const affected = layers.filter(layer => bones.includes(layer.bone));
  assert.equal(affected.length, status === "fitted" ? 3 : 0, label + ": all three fitted segments remain, no absent arm returns");
  assert.ok(affected.every(layer => layer.prosthesisSide === side), label + ": no organic arm or duplicate equipment segment");
  assert.equal(new Set(affected.map(layer => layer.bone)).size, affected.length, label + ": each anatomical segment appears once");
  assert.deepEqual(byBone(affected.map(({ bone, src }) => ({ bone, src }))),
    byBone(m.playerProstheticArmPartsV1(visual).map(({ part }) => ({ bone: part.bone, src: part.src }))),
    label + ": exact existing reconstruction source identities");
  assert.deepEqual(layers.filter(layer => !bones.includes(layer.bone)), intactLayers.filter(layer => !bones.includes(layer.bone)),
    label + ": head, torso, legs and opposite arm keep their source and transform");
}

for (const status of ["absent", "fitted"]) {
  test(`V260 anatomy inspection preserves the ${status} arm after medical save reload`, () => {
    for (const [side, states] of Object.entries(clinical)) for (const appearance of appearances)
      for (const facing of [-1, 1]) for (const mounted of [false, true]) {
        const visual = states[status];
        const frame = m.solveHunterRig({ pose: mounted ? "mounted" : "run", facing, phase: .37, speed: 170 });
        const props = { appearance, prostheticsVisualV1: visual, ...equipment, inspectionHideEquipmentV260: true };
        const before = JSON.stringify({ props, frame });
        const layers = m.traversalAvatarLayersV246(props, frame, mounted);
        const intact = m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame, mounted);
        const label = [side, status, appearance.userVariant?.variantId ?? "native", facing, mounted].join("/");
        assertClinicalArm(layers, intact, side, status, visual, label);
        assert.equal(layers.some(isMask), false, label + ": anatomy review removes the equipped mask");
        assert.ok(layers.every(layer => layer.prosthesisSide || (layer.userPartSlot ? anatomySlots.has(layer.userPartSlot)
          : layer.id.startsWith("body-") || layer.id.startsWith("dread-"))), label + ": no armour or attached equipment remains");
        assert.equal(JSON.stringify({ props, frame }), before, label + ": inspection does not mutate any saved or posed input");
      }
  });
}

test("biomask inspection retains its selected mask and exact clinical arm independently of V260 anatomy review", () => {
  for (const [side, states] of Object.entries(clinical)) for (const [status, visual] of Object.entries(states))
    for (const appearance of appearances) for (const facing of [-1, 1]) for (const mounted of [false, true]) {
      const frame = m.solveHunterRig({ pose: mounted ? "mounted" : "run", facing, phase: .37, speed: 170 });
      const props = { appearance, prostheticsVisualV1: visual, ...equipment, inspectionMode: "biomask" };
      const before = JSON.stringify({ props, frame });
      const layers = m.traversalAvatarLayersV246(props, frame, mounted);
      const intact = m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame, mounted);
      const label = [side, status, appearance.userVariant?.variantId ?? "native", facing, mounted].join("/");
      assertClinicalArm(layers, intact, side, status, visual, label);
      const masks = layers.filter(isMask);
      assert.equal(masks.length, 1, label + ": selected mask stays visible during biomask inspection");
      const expectedMask = appearance.userVariant
        ? m.userHunterVariantLayers(appearance, m.retargetUserHunterRigFrame(appearance, frame), true)
          .find(layer => layer.part.slot === "mask")?.part.src
        : m.hunterMaskRigPath(appearance.biomaskId);
      assert.ok(expectedMask, "fixture has an explicitly selected physical mask source");
      assert.equal(masks[0].src, expectedMask, label + ": mask source belongs to the selected look");
      assert.ok(layers.every(layer => layer.prosthesisSide || isMask(layer) || layer.id.startsWith("body-")
        || m.USER_HUNTER_BODY_SLOTS.includes(layer.userPartSlot)), label + ": no separate armour or equipment enters the bare mask fit");
      assert.equal(JSON.stringify({ props, frame }), before, label + ": mask inspection cannot rewrite the clinical record or loadout");
    }
});

test("leaving anatomy inspection does not put a physically detached mask back on a reconstructed hunter", () => {
  for (const appearance of appearances) for (const facing of [-1, 1]) {
    const frame = m.solveHunterRig({ pose: "run", facing, phase: .37 });
    const props = { appearance, prostheticsVisualV1: clinical["right-arm"].fitted, ...equipment };
    const before = JSON.stringify(props);
    assert.equal(m.traversalAvatarLayersV246({ ...props, maskWorn: true }, frame).filter(isMask).length, 1,
      "the selected physical mask source exists before detachment");
    for (const inspection of [{ inspectionHideEquipmentV260: false }, { inspectionMode: "biomask" }]) {
      const layers = m.traversalAvatarLayersV246({ ...props, ...inspection, maskWorn: false }, frame);
      assert.equal(layers.some(isMask), false, "inspection flags cannot overrule the actual detached shell state");
      assert.equal(layers.filter(layer => layer.prosthesisSide === "right-arm").length, 3,
        "removing the shell does not remove the clinical reconstruction");
    }
    assert.equal(JSON.stringify(props), before, "physical mask presentation does not rewrite wardrobe or medical ownership");
  }
});
