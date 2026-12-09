import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `
  export * from "./app/game/userHunterVariants.ts";
  export * from "./app/game/userHunterColors.ts";
  export * from "./app/game/hunterNativeColorCanvas.ts";
  export { normalizeHunterChromaticsV113 } from "./app/game/hunterChromaticsV113.ts";
  export { recolorPlateAutoV148 } from "./app/game/hunterPieceZonesV148.ts";
`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node",
  target: "es2022", packages: "external", logLevel: "silent" });
const module = { exports: {} };
new Function("require", "module", "exports", built.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports);
const m = module.exports;
const variant = m.USER_HUNTER_VARIANTS[0];
const nextVariant = m.USER_HUNTER_VARIANTS[1];
const appearance = () => ({ presetId: "custom", userVariant: { variantId: variant.id, partOverrides: {} },
  chromaticsV113: m.normalizeHunterChromaticsV113({}), piecesV146: {} });
const part = slot => ({ slot, placement: { x: -18, y: 8, width: 120, height: 190 } });
const pigments = { primary: "#1144aa", secondary: "#34180a", accent: "#efd294" };

test("every installed variant anatomy and equipment slot has an explicit common-colour binding", () => {
  assert.ok(m.USER_HUNTER_VARIANTS.length >= 75);
  assert.deepEqual(Object.keys(m.USER_HUNTER_COLOR_BINDINGS).sort(), [...m.USER_HUNTER_SLOTS].sort());
  for (const p of m.USER_HUNTER_PARTS) assert.ok(m.USER_HUNTER_COLOR_BINDINGS[p.slot], p.id);
  for (const slot of m.USER_HUNTER_BODY_SLOTS) assert.equal(m.USER_HUNTER_COLOR_BINDINGS[slot].channel, "skin");
  assert.equal(m.USER_HUNTER_COLOR_BINDINGS.tail.channel, "skin");
  assert.equal(m.USER_HUNTER_COLOR_BINDINGS["facial-tendrils"].piece, "mandibles");
  assert.equal(m.USER_HUNTER_COLOR_BINDINGS["head-crown"].piece, "jewelry");
  assert.equal(m.USER_HUNTER_COLOR_BINDINGS["held-trophy"].piece, "trophies");
});

test("legacy selections keep their exact shape; only known slots and valid hex pigments survive", () => {
  const legacy = { variantId: variant.id, partOverrides: {} };
  assert.deepEqual(m.normalizeUserHunterVariant(legacy), legacy);
  const normalized = m.normalizeUserHunterVariant({ ...legacy, slotColors: {
    chest: { primary: " #A3F ", secondary: "url(https://invalid)", accent: "#01abEF", finish: "gold" },
    mask: null, evil: pigments, cape: ["#ffffff"], dreads: { primary: "var(--color)" },
  } });
  assert.deepEqual(normalized.slotColors, { mask: null, chest: { primary: "#aa33ff", secondary: null, accent: "#01abef" } });
  assert.equal(JSON.stringify(normalized).includes("finish"), false);
});

test("local colours persist through serialisation, changing a donor part and changing the whole variant", () => {
  let value = m.selectUserHunterSlotColors(appearance(), "chest", pigments);
  value = m.selectUserHunterSlotColors(value, "mask", null);
  assert.deepEqual(m.normalizeUserHunterVariant(JSON.parse(JSON.stringify(value.userVariant))), value.userVariant);
  const donor = m.USER_HUNTER_PARTS.find(p => p.slot === "chest" && p.variantId !== variant.id);
  assert.ok(donor);
  const changedPart = m.selectUserHunterPart(value, "chest", donor.id);
  assert.equal(changedPart.userVariant.partOverrides.chest, donor.id);
  assert.deepEqual(changedPart.userVariant.slotColors, value.userVariant.slotColors);
  const changedVariant = m.selectUserHunterVariant(changedPart, nextVariant.id);
  assert.equal(changedVariant.userVariant.variantId, nextVariant.id);
  assert.deepEqual(changedVariant.userVariant.slotColors, value.userVariant.slotColors);
  assert.deepEqual(changedVariant.userVariant.partOverrides, {});
});

test("local original, inherited and explicit pigment states remain distinct", () => {
  const base = appearance();
  base.chromaticsV113.skinHex = "#668833";
  base.piecesV146.skin = { primary: "#bb9944", secondary: null, accent: null, light: null };
  const inherited = m.userHunterColorDescriptor(base, part("head"));
  assert.equal(inherited.mode, "inherited");
  assert.equal(inherited.colors.primary, "#bb9944");
  const original = m.selectUserHunterSlotColors(base, "head", null);
  const untouched = m.userHunterColorDescriptor(original, part("head"));
  assert.equal(untouched.mode, "original");
  assert.equal(m.userHunterHasColors(untouched), false);
  const custom = m.selectUserHunterSlotColors(original, "head", pigments);
  assert.equal(m.userHunterColorDescriptor(custom, part("head")).colors.primary, pigments.primary);
  const restored = m.selectUserHunterSlotColors(custom, "head", undefined);
  assert.deepEqual(restored, base);
});

test("clearing the final local pigment restores the original instead of unexpectedly reapplying a shared tint", () => {
  const base = appearance(); base.chromaticsV113.armorHex = "#dd8800";
  const empty = m.selectUserHunterSlotColors(base, "chest", { primary: null, secondary: null, accent: null });
  assert.equal(empty.userVariant.slotColors.chest, null);
  assert.equal(m.userHunterHasColors(m.userHunterColorDescriptor(empty, part("chest"))), false);
  assert.equal(m.userHunterColorDescriptor(empty, part("shoulder-front")).colors.primary, "#dd8800");
});

test("far-side limbs have their own override while inheriting old single-greave palettes", () => {
  const base = appearance();
  base.piecesV146.shin = { primary: "#556677", secondary: null, accent: null, light: null };
  assert.equal(m.userHunterColorDescriptor(base, part("greave-back")).colors.primary, "#556677");
  base.piecesV146["shin-far"] = { primary: "#2288aa", secondary: null, accent: null, light: null };
  assert.equal(m.userHunterColorDescriptor(base, part("greave-back")).colors.primary, "#2288aa");
  assert.equal(m.userHunterColorDescriptor(base, part("greave-front")).colors.primary, "#556677");
  const local = m.selectUserHunterSlotColors(base, "greave-back", pigments);
  assert.equal(m.userHunterColorDescriptor(local, part("greave-back")).colors.primary, pigments.primary);
  assert.equal(m.userHunterColorDescriptor(local, part("greave-front")).colors.primary, "#556677");
});

test("cloth, carried casters and skin retain the correct material channel and texture coordinate space", () => {
  const base = appearance();
  base.chromaticsV113.outfitHex = "#324b26";
  base.chromaticsV113.armorHex = "#765432";
  base.piecesV146.belt = { primary: "#987654", secondary: "#222233", accent: null, light: null };
  base.piecesV146.gauntlet = { primary: "#987654", secondary: "#222233", accent: null, light: null };
  base.piecesV146.fishnet = { primary: "#445566", secondary: "#112233", accent: null, light: null };
  assert.equal(m.userHunterColorDescriptor(base, part("loincloth")).colors.primary, "#324b26");
  assert.equal(m.userHunterColorDescriptor(base, part("glove-front")).colors.primary, "#324b26");
  assert.equal(m.userHunterColorDescriptor(base, part("gauntlet-front")).colors.primary, "#987654");
  assert.equal(m.userHunterColorDescriptor(base, part("neck-wrap")).colors.primary, "#324b26");
  assert.deepEqual(m.userHunterColorDescriptor(base, part("torso")).placement, part("torso").placement);
  assert.equal(m.userHunterColorDescriptor(base, part("mask")).placement, undefined);
  assert.equal(m.userHunterColorDescriptor(base, { ...part("backpack"), carriedWeaponEntryId: "user-caster" }).piece, "caster");
  for (const slot of ["torso-net", "upper-arm-net-back", "upper-arm-net-front", "thigh-net-back", "thigh-net-front"]) {
    const installed = m.USER_HUNTER_PARTS.find(candidate => candidate.slot === slot);
    assert.ok(installed, slot + " has an actual source part");
    const inherited = m.userHunterColorDescriptor(base, installed);
    assert.equal(inherited.piece, "fishnet");
    assert.equal(inherited.channel, "outfit");
    assert.equal(inherited.colors.primary, "#445566");
    assert.deepEqual(inherited.placement, installed.placement);
    const local = m.selectUserHunterSlotColors(base, slot, pigments);
    const restored = { ...local, userVariant: m.normalizeUserHunterVariant(JSON.parse(JSON.stringify(local.userVariant))) };
    assert.equal(m.userHunterColorDescriptor(restored, installed).colors.primary, pigments.primary);
    assert.equal(m.userHunterColorDescriptor(restored, part("torso")).colors.primary, null, "net colour never recolours skin");
    const original = m.selectUserHunterSlotColors(restored, slot, null);
    assert.equal(m.userHunterHasColors(m.userHunterColorDescriptor(original, installed)), false);
  }
});

test("local pigment and part changes preserve arsenal, body, gameplay and all unrelated colours", () => {
  const base = { ...appearance(), bodyMorphId: "feral", arsenalMarker: { weapon: "owned" }, health: 99 };
  const snapshot = JSON.stringify(base);
  const changed = m.selectUserHunterSlotColors(base, "head-crown", pigments);
  assert.equal(changed.bodyMorphId, "feral");
  assert.equal(changed.arsenalMarker, base.arsenalMarker);
  assert.equal(changed.health, 99);
  assert.deepEqual(changed.userVariant.partOverrides, base.userVariant.partOverrides);
  assert.equal(JSON.stringify(base), snapshot);
});

test("material compositing keeps source alpha and shading, including transparent edges", () => {
  const source = new Uint8ClampedArray([40, 40, 40, 0, 40, 40, 40, 64, 128, 128, 128, 255, 220, 220, 220, 128]);
  const before = source.slice();
  const material = new Uint8ClampedArray([0, 200, 80, 255, 0, 200, 80, 255, 0, 200, 80, 255, 0, 200, 80, 255]);
  const result = m.blendNativeHunterMaterialPixels(source, material, .8);
  assert.deepEqual(source, before);
  assert.deepEqual([result[3], result[7], result[11], result[15]], [0, 64, 255, 128]);
  assert.deepEqual(result.slice(0, 4), source.slice(0, 4));
  assert.ok(result[5] < result[9] && result[9] < result[13], "source dark/mid/light ordering survives");
  assert.ok(result[9] > result[8], "material hue survives");
  assert.deepEqual(m.blendNativeHunterMaterialPixels(source, material, 0), source);
});

test("pigment zones change colour while retaining bitmap alpha exactly", () => {
  const source = new Uint8ClampedArray([20, 20, 20, 0, 40, 40, 40, 64, 100, 100, 100, 255, 150, 150, 150, 240, 230, 230, 230, 128]);
  const colored = m.recolorPlateAutoV148(source, { ...pigments, light: null });
  assert.deepEqual([...colored].filter((_, i) => i % 4 === 3), [...source].filter((_, i) => i % 4 === 3));
  assert.notDeepEqual(colored, source);
  assert.deepEqual(colored.slice(0, 4), source.slice(0, 4));
});

test("native cropped compositor preserves a wide weapon rectangle, caches a hit and leaves uncoloured art untouched", () => {
  const previous = globalThis.document;
  const original = { naturalWidth: 513, naturalHeight: 27 };
  let draws = 0;
  globalThis.document = { createElement: name => {
    assert.equal(name, "canvas");
    const canvas = { width: 0, height: 0 };
    const context = { drawImage: () => { draws++; },
      getImageData: () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4).fill(128) }),
      putImageData: () => {}, clearRect: () => {} };
    canvas.getContext = () => context;
    return canvas;
  } };
  try {
    assert.equal(m.nativeHunterColorCanvasSource(original, { channel: "armor" }), null);
    const options = { channel: "armor", colors: { ...pigments, light: null } };
    const first = m.nativeHunterColorCanvasSource(original, options);
    assert.equal(first.width, 513); assert.equal(first.height, 27);
    assert.equal(m.nativeHunterColorCanvasSource(original, options), first);
    assert.equal(draws, 1);
    const changed = m.nativeHunterColorCanvasSource(original, { ...options, colors: { ...options.colors, primary: "#ff0000" } });
    assert.notEqual(changed, first);
    assert.equal(draws, 2);
  } finally { globalThis.document = previous; }
});

test("one body and two UHD weapons remain cached together through repeated frames", () => {
  const previous = globalThis.document;
  let draws = 0;
  globalThis.document = { createElement: () => {
    const canvas = { width: 0, height: 0 };
    const context = { drawImage: () => { draws++; },
      getImageData: () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4).fill(128) }),
      putImageData() {}, clearRect() {} };
    canvas.getContext = () => context;
    return canvas;
  } };
  try {
    const images = [{ naturalWidth: 1024, naturalHeight: 1536 },
      { naturalWidth: 1536, naturalHeight: 1024 }, { naturalWidth: 1536, naturalHeight: 1024 }];
    const options = { channel: "armor", colors: { ...pigments, light: null } };
    const first = images.map(image => m.nativeHunterColorCanvasSource(image, options));
    for (let frame = 0; frame < 3; frame++) images.forEach((image, i) => {
      assert.equal(m.nativeHunterColorCanvasSource(image, options), first[i]);
    });
    assert.equal(draws, 3, "the active actor working set is not recomposed every frame");
  } finally { globalThis.document = previous; }
});
