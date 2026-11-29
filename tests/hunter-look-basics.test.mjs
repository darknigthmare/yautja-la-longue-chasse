import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const moduleURL = new URL("../app/game/hunterLookAppearance.ts", import.meta.url);
const { outputFiles } = await build({
  entryPoints: [moduleURL.pathname],
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const { applyHunterLookChoice, hunterLookToneOverridden } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")
);

const colors = (primary, secondary = null, accent = null) => ({ primary, secondary, accent, light: null });
const appearance = {
  presetId: "alpha",
  bodyMorphId: "super",
  skinId: "ashen-mottle",
  biomaskId: "feral",
  dreadStyleId: "ringed",
  dreadTintId: "obsidian",
  armorStyleId: "super",
  armorTintId: "gunmetal",
  trophyAdornmentId: "none",
  chromaticsV113: {
    dreadHex: "#abcdef", skinHex: "#fedcba", armorHex: "#818181",
    maskHex: "#cabbaa", skinMaterialId: "phg-viking-skin-study",
    maskDecalId: "clan-v133-biomask-jungle",
  },
  piecesV146: {
    dreads: { ...colors("#222222", "#aabbcc", "#ebbd51"), finish: "matte" },
    skin: colors("#414141", "#890808", "#676767"),
    chest: { ...colors("#444444", "#085738", "#bb9042"), finish: "gold" },
    shoulder: colors("#292929"),
    fishnet: colors("#123456"),
    gauntlet: colors("#aaaaaa", "#bbbbbb", "#cccccc"),
  },
  skinPatternIdV146: "spots",
  marksV146: { "duel-scar": { color: "#b9a08a" } },
};

test("choosing a baseline Dread tint reveals it while preserving tips, rings, and unrelated channels", () => {
  const next = applyHunterLookChoice(appearance, "dreadTintId", "ashen");
  assert.equal(next.dreadTintId, "ashen");
  assert.equal(next.chromaticsV113.dreadHex, null);
  assert.equal(next.chromaticsV113.dreadMaterialId, null);
  assert.equal(next.chromaticsV113.armorHex, "#818181");
  assert.equal(next.chromaticsV113.maskOriginId, "alpha");
  assert.deepEqual(next.piecesV146.dreads, { ...appearance.piecesV146.dreads, primary: null });
  assert.deepEqual(next.piecesV146.chest, appearance.piecesV146.chest);
  assert.equal(hunterLookToneOverridden(appearance, "dreadTintId"), true);
  assert.equal(hunterLookToneOverridden(next, "dreadTintId"), false);
  assert.equal(appearance.piecesV146.dreads.primary, "#222222");
});

test("a baseline armour tint clears armour primaries and keeps component finishes and equipment", () => {
  const next = applyHunterLookChoice(appearance, "armorTintId", "bronze");
  assert.equal(next.armorTintId, "bronze");
  assert.equal(next.chromaticsV113.armorHex, null);
  assert.deepEqual(next.piecesV146.chest, { ...appearance.piecesV146.chest, primary: null });
  assert.equal(next.piecesV146.shoulder, undefined);
  assert.deepEqual(next.piecesV146.gauntlet, appearance.piecesV146.gauntlet);
  assert.deepEqual(next.piecesV146.fishnet, appearance.piecesV146.fishnet);
  assert.equal(hunterLookToneOverridden(next, "armorTintId"), false);
});

test("repicking a baseline skin tone clears the superficial colour while keeping the other layers", () => {
  const next = applyHunterLookChoice(appearance, "skinId", appearance.skinId);
  assert.equal(next.skinId, appearance.skinId);
  assert.equal(next.chromaticsV113.skinHex, null);
  assert.equal(next.chromaticsV113.skinMaterialId, null);
  assert.equal(next.chromaticsV113.maskHex, "#cabbaa");
  assert.deepEqual(next.piecesV146.skin, { ...appearance.piecesV146.skin, primary: null });
  assert.equal(next.skinPatternIdV146, appearance.skinPatternIdV146);
  assert.deepEqual(next.marksV146, appearance.marksV146);
  assert.equal(hunterLookToneOverridden(next, "skinId"), false);
});

test("the wardrobe keeps authored palettes when only the silhouette or biomask changes", () => {
  const withoutMask = applyHunterLookChoice(appearance, "biomaskId", null);
  assert.equal(withoutMask.biomaskId, null);
  assert.equal(withoutMask.presetId, "custom");
  assert.equal(withoutMask.chromaticsV113.maskOriginId, "alpha");
  assert.equal(withoutMask.chromaticsV113.maskHex, "#cabbaa");
  const next = applyHunterLookChoice(withoutMask, "dreadStyleId", "braided");
  assert.equal(next.dreadStyleId, "braided");
  assert.equal(next.chromaticsV113.dreadHex, "#abcdef");
  assert.deepEqual(next.piecesV146, appearance.piecesV146);
});
