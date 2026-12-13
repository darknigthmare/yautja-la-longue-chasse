import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const sourceRoot = new URL("../", import.meta.url);
const source = (relative) => readFileSync(new URL(relative, sourceRoot), "utf8");
const entry = [
  'export * from "./app/game/hunterCustomizationV180.ts";',
  'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
  'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
  'export { hunterAppearanceHasMask, userHunterVariantParts } from "./app/game/userHunterVariants.ts";',
].join("\n");
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: new URL(".", sourceRoot).pathname, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false,
  loader: { ".json": "json" }, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V180 lineage and build matrix preserves all six existing rig morphologies", () => {
  assert.deepEqual(new Set(api.HUNTER_LINEAGE_OPTIONS_V180.map(x => x.id)),
    new Set(["classic", "elder", "super", "feral", "huntress", "young"]));
  assert.equal(api.HUNTER_BODY_BUILD_OPTIONS_V180.length, 4);
  assert(api.hunterBuildAllowedV180("super", "colossal"));
  assert(!api.hunterBuildAllowedV180("young", "colossal"));
  for (const lineage of api.HUNTER_LINEAGE_OPTIONS_V180) {
    assert(api.HUNTER_ALLOWED_BUILDS_V180[lineage.id].length >= 2);
    assert(api.HUNTER_ALLOWED_BUILDS_V180[lineage.id].includes("balanced"));
  }
});

test("V180 normalization preserves an old jungle preset without adding optional fields", () => {
  const save = api.defaultSave();
  const old = JSON.parse(JSON.stringify(save));
  for (const key of ["bodyBuildIdV180", "dreadAdornmentIdV180", "faceMandiblesIdV180",
    "faceEyesIdV180", "backpackIdV180", "backArmorIdV180", "cyberneticsV180"]) {
    delete old.appearance[key];
  }
  const restored = api.normalizeSave(old);
  assert.equal(restored.appearance.presetId, save.appearance.presetId);
  assert.equal(restored.appearance.bodyMorphId, save.appearance.bodyMorphId);
  assert.equal(restored.appearance.biomaskId, save.appearance.biomaskId);
  assert(!Object.hasOwn(restored.appearance, "cyberneticsV180"));
});

test("V180 choices survive a complete save round-trip and turn a modified preset custom", () => {
  const sourceSave = api.defaultSave();
  sourceSave.appearance = {
    ...sourceSave.appearance,
    bodyBuildIdV180: "powerful",
    faceMandiblesIdV180: "broken-tusk",
    faceEyesIdV180: "scarred",
    dreadAdornmentIdV180: "bronze-rings",
    backpackIdV180: "field-pack",
    backArmorIdV180: "spine-plates",
    cyberneticsV180: { leftArm: "bionic-hunter", rightEye: "optic-replacement" },
  };
  const restored = api.normalizeSave(JSON.parse(JSON.stringify(sourceSave)));
  assert.equal(restored.appearance.presetId, "custom");
  assert.equal(restored.appearance.bodyBuildIdV180, "powerful");
  assert.equal(restored.appearance.faceMandiblesIdV180, "broken-tusk");
  assert.equal(restored.appearance.faceEyesIdV180, "scarred");
  assert.equal(restored.appearance.dreadAdornmentIdV180, "bronze-rings");
  assert.equal(restored.appearance.backpackIdV180, "field-pack");
  assert.equal(restored.appearance.backArmorIdV180, "spine-plates");
  assert.deepEqual(restored.appearance.cyberneticsV180,
    { leftArm: "bionic-hunter", rightEye: "optic-replacement" });
});

test("V180 strips invalid, neutral and conflicting morphology/cybernetic values", () => {
  const sanitized = api.normalizeHunterAppearanceV146({
    ...api.defaultSave().appearance,
    bodyMorphId: "young",
    bodyBuildIdV180: "colossal",
    dreadAdornmentIdV180: "none",
    faceMandiblesIdV180: "unknown",
    faceEyesIdV180: "natural",
    backpackIdV180: "wings",
    backArmorIdV180: "none",
    cyberneticsV180: {
      leftArm: "none", rightArm: "relic", leftLeg: "unknown",
      rightLeg: "field-repair", leftEye: "none", rightEye: "clan-sensor",
      extraArm: "bionic-hunter",
    },
  });
  assert.equal(sanitized.bodyBuildIdV180, undefined);
  assert.equal(sanitized.backpackIdV180, undefined);
  assert.equal(sanitized.faceMandiblesIdV180, undefined);
  assert.equal(sanitized.faceEyesIdV180, undefined);
  assert.equal(sanitized.backArmorIdV180, undefined);
  assert.equal(sanitized.dreadAdornmentIdV180, undefined);
  assert.deepEqual(sanitized.cyberneticsV180, {
    rightArm: "relic", rightLeg: "field-repair", rightEye: "clan-sensor",
  });
});

test("V180 changing lineage drops incompatible body build, but retains unrelated modules", () => {
  const original = {
    ...api.defaultSave().appearance, presetId: "custom",
    bodyMorphId: "super", bodyBuildIdV180: "colossal",
    backpackIdV180: "caster-rack", backArmorIdV180: "reinforced",
    cyberneticsV180: { leftArm: "relic" },
  };
  const next = api.applyHunterLookChoice(original, "bodyMorphId", "young");
  assert.equal(next.bodyMorphId, "young");
  assert.equal(next.bodyBuildIdV180, undefined);
  assert.equal(next.backpackIdV180, original.backpackIdV180);
  assert.deepEqual(next.cyberneticsV180, original.cyberneticsV180);
  assert.equal(original.bodyBuildIdV180, "colossal");
  const other = api.applyHunterLookChoice(original, "faceMandiblesIdV180", "broken-tusk");
  assert.equal(other.biomaskId, original.biomaskId);
  assert.equal(other.faceMandiblesIdV180, "broken-tusk");
});

test("V180 has separate optics, arms, legs and rear equipment slots, none of which asserts art validation", () => {
  const input = {
    cyberneticsV180: {
      leftArm: "clan-forged", rightArm: "field-repair",
      leftLeg: "relic", rightLeg: "bionic-hunter",
      leftEye: "optic-replacement", rightEye: "clan-sensor",
    },
    backpackIdV180: "trophy-frame",
  };
  const fields = api.normalizeHunterExtrasV180(input, "classic");
  assert.deepEqual(fields.cyberneticsV180, input.cyberneticsV180);
  assert.equal(fields.backpackIdV180, input.backpackIdV180);
  assert.equal(api.HUNTER_V180_ASSET_STATUS, "catalogued-not-yet-illustrated");
});

test("V180 preview shows a real opposing profile and labels the rear schematic honestly", () => {
  const client = source("app/game/GameClient.tsx");
  const rig = source("app/game/HunterRigPreview.tsx");
  const rear = source("app/game/HunterRearInspectionV180.tsx");
  const appearance = source("app/game/HunterLookBasics.tsx");
  assert.match(client, /previewViewV180 === "left" \? -1 : 1/);
  assert.match(client, /previewViewV180 === "rear" \? <div className="customization-rig-stage"><HunterRearInspectionV180/);
  assert.match(client, /setPreviewMaskWorn\(false\)/);
  assert.match(appearance, /Examiner le visage sans masque/);
  assert.match(rig, /maskWorn = hunterAppearanceHasMask\(appearance\)/);
  assert.match(rear, /pas un sprite de dos 1:1/);
  assert(!rear.includes("scaleX(-1)"));
});

test("mask availability follows the equipped native or modular mask and preserves the uncovered head", () => {
  const native = api.defaultSave().appearance;
  assert.equal(api.hunterAppearanceHasMask({ ...native, userVariant: undefined }), native.biomaskId !== null);
  assert.equal(api.hunterAppearanceHasMask({ ...native, userVariant: undefined, biomaskId: null }), false);

  const modular = { ...native, biomaskId: null,
    userVariant: { variantId: "ref01-comic-blue-dreads", partOverrides: {} } };
  assert.equal(api.hunterAppearanceHasMask(modular), true, "a modular mask is independent of the legacy mask id");
  const removed = { ...modular, userVariant: { ...modular.userVariant, partOverrides: { mask: null } } };
  assert.equal(api.hunterAppearanceHasMask(removed), false);
  assert.ok(api.userHunterVariantParts(removed).some(part => part.slot === "head"));
  assert.equal(api.hunterAppearanceHasMask({ ...native,
    userVariant: { variantId: "series02-savanna-boneblade", partOverrides: {} } }), false,
  "an uncovered modular character does not inherit the unrelated legacy mask");
});
