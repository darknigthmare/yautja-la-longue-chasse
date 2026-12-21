import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = mkdtempSync(path.join(tmpdir(), "hunter-piece-palette-v4-"));
after(() => rmSync(temporary, { recursive: true, force: true }));
const outfile = path.join(temporary, "palette.mjs");
await build({
  stdin: { contents: `
    export * from "./app/game/hunterAppearancePiecePaletteV4.ts";
    export { HUNTER_APPEARANCE_VIEWS_V3, captureHunterAppearanceChoicesV3 } from "./app/game/hunterAppearanceViewsV3.ts";
    export { userHunterColorDescriptor } from "./app/game/userHunterColors.ts";
    export { USER_HUNTER_PARTS } from "./app/game/userHunterVariants.ts";
    export { pieceZoneColorsV148, biomaskZoneColorsV148 } from "./app/game/hunterPieceZonesV148.ts";
    export { chromaticsForPieceV146 } from "./app/game/hunterPiecesV146.ts";
    export { maskChromaticsForAppearanceV131, normalizeHunterChromaticsV113 } from "./app/game/hunterChromaticsV113.ts";
    export { casterZoneColorsV188 } from "./app/game/hunterCasterColorsV188.ts";
    export { producedArsenalColorPiece, producedArsenalZoneColors } from "./app/game/hunterEquipmentColors.ts";
    export { PRODUCED_ARSENAL, producedArsenalEntryVisual } from "./app/game/producedArsenal.ts";
    export { gauntletRigColorsV139 } from "./app/game/systems/gauntletRigSpritesV139.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", outfile, logLevel: "silent",
});
// A file import avoids keeping a second base64 copy of the bundled catalogues.
const api = await import(pathToFileURL(outfile).href);

const pigment = (primary, secondary = null, accent = null) => ({ primary, secondary, accent, light: null });
const appearance = () => ({
  presetId: "custom", bodyMorphId: "classic", skinId: "jungle", biomaskId: "jungle",
  dreadStyleId: "classic", dreadTintId: "black", armorStyleId: "classic", armorTintId: "silver", trophyAdornmentId: "none",
  chromaticsV113: api.normalizeHunterChromaticsV113({ skinHex: "#224466", armorHex: "#667788", maskHex: "#8899aa" }),
  piecesV146: {},
});
const choices = (a = appearance(), extra = {}) => api.captureHunterAppearanceChoicesV3(a, {
  armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: [],
}, extra);
const binding = (owner, logicalPieceId = "skin", anatomicalSide = "unspecified") => ({ logicalPieceId, anatomicalSide, owner });
const native = (piece, logicalPieceId = piece, side = "unspecified") => binding({ kind: "native-piece", piece }, logicalPieceId, side);
const resolve = (snapshot, bound) => api.resolveHunterAppearancePiecePaletteV4(snapshot, bound);
const head = api.USER_HUNTER_PARTS.find(part => part.slot === "head");
const torso = api.USER_HUNTER_PARTS.find(part => part.slot === "torso" && part.variantId === head.variantId);
const userAppearance = () => ({ ...appearance(), userVariant: { variantId: head.variantId, partOverrides: {} } });
const user = part => binding({ kind: "user-part", part }, part.id);
const casterModels = api.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster");
const bladesModel = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "wristblades");
assert.ok(head && torso && casterModels.length > 1 && bladesModel, "real catalogue fixtures are available");

test("native skin and head use the same existing skin palette in all 17 views", () => {
  const a = appearance();
  a.piecesV146.skin = pigment("#bb7733", "#664422", "#ffeebb");
  const snapshot = choices(a);
  const skinBinding = native("skin", "skin", "bilateral");
  const headBinding = native("skin", "head", "center");
  const expectedColors = api.pieceZoneColorsV148(a, "skin");
  const expectedChromatics = api.chromaticsForPieceV146(a, "skin");
  for (const view of api.HUNTER_APPEARANCE_VIEWS_V3) {
    const skin = api.projectHunterAppearancePiecePaletteV4(snapshot, skinBinding, view);
    const face = api.projectHunterAppearancePiecePaletteV4(snapshot, headBinding, view);
    assert.equal(skin.choices, snapshot);
    assert.equal(face.choices, snapshot);
    assert.equal(face.view, view);
    assert.deepEqual(skin.resolution.palette, face.resolution.palette);
    assert.deepEqual(face.resolution.palette.colors, expectedColors);
    assert.deepEqual(face.resolution.palette.chromatics, expectedChromatics);
    assert.equal(face.resolution.logicalPieceId, "head");
    assert.equal(face.resolution.anatomicalSide, "center");
    assert.equal(face.resolution.requiresAuthoredMaterialMask, true);
  }
});

test("native primary:null means inherit, while user slot:null explicitly keeps source colors", () => {
  const a = userAppearance();
  a.piecesV146.skin = pigment(null);
  const inheritedNative = resolve(choices(a), native("skin"));
  assert.equal(inheritedNative.palette.mode, "inherited");
  assert.equal(inheritedNative.palette.chromatics.skinHex, "#224466");
  const inheritedUser = resolve(choices(a), user(head));
  assert.equal(inheritedUser.palette.mode, "inherited");
  assert.equal(inheritedUser.palette.colors.primary, "#224466");
  a.userVariant.slotColors = { head: null };
  const original = resolve(choices(a), user(head));
  assert.equal(original.palette.mode, "original");
  assert.equal(original.palette.colors, null);
  assert.equal(original.palette.chromatics, undefined);
  assert.deepEqual(original.palette, api.userHunterColorDescriptor(a, head));
});

test("user parts preserve local > piece > channel priority without duplicating its implementation", () => {
  const a = userAppearance();
  a.piecesV146.skin = pigment("#aa7722", "#443311", "#ddbb66");
  assert.equal(resolve(choices(a), user(head)).palette.colors.primary, "#aa7722");
  assert.deepEqual(resolve(choices(a), user(head)).palette.colors, resolve(choices(a), user(torso)).palette.colors);
  a.userVariant.slotColors = { head: { primary: "#bb2255", secondary: "#330011", accent: null } };
  const local = resolve(choices(a), user(head));
  assert.equal(local.palette.mode, "custom");
  assert.equal(local.palette.colors.primary, "#bb2255");
  assert.equal(local.palette.chromatics.skinHex, null);
  assert.deepEqual(local.palette, api.userHunterColorDescriptor(a, head));
  assert.equal(resolve(choices(a), user(torso)).palette.colors.primary, "#aa7722", "a deliberate local head override does not recolor the torso");
  delete a.userVariant.slotColors.head;
  assert.equal(resolve(choices(a), user(head)).palette.colors.primary, "#aa7722");
});

test("a same source photo used by two actors never shares mutable colors", () => {
  const first = userAppearance(); first.userVariant.slotColors = { head: { primary: "#aa1100", secondary: null, accent: null } };
  const second = userAppearance(); second.userVariant.slotColors = { head: { primary: "#0011aa", secondary: null, accent: null } };
  const one = choices(first, { identity: { version: 1, actorInstanceId: "actor:one", appearanceProfileId: "look:one" } });
  const two = choices(second, { identity: { version: 1, actorInstanceId: "actor:two", appearanceProfileId: "look:two" } });
  const samePhotoBinding = user(head);
  const onePalette = resolve(one, samePhotoBinding);
  const twoPalette = resolve(two, samePhotoBinding);
  assert.equal(onePalette.source.visualId, twoPalette.source.visualId);
  assert.equal(onePalette.palette.colors.primary, "#aa1100");
  assert.equal(twoPalette.palette.colors.primary, "#0011aa");
  onePalette.palette.colors.primary = "#ffffff";
  assert.equal(twoPalette.palette.colors.primary, "#0011aa");
  assert.equal(resolve(one, samePhotoBinding).palette.colors.primary, "#aa1100");
  assert.equal(one.appearance.userVariant.slotColors.head.primary, "#aa1100");
});

test("native biomask preserves its appearance gate and avoids duplicate shell tint", () => {
  const a = appearance();
  a.piecesV146.biomask = pigment(a.chromaticsV113.maskHex, "#202020", "#efefef");
  const result = resolve(choices(a), native("biomask", a.biomaskId, "center"));
  const chromatics = api.maskChromaticsForAppearanceV131(a);
  assert.equal(result.palette.channel, "biomask");
  assert.equal(result.palette.colors.primary, null);
  assert.deepEqual(result.palette.colors, api.biomaskZoneColorsV148(a, chromatics.maskHex));
  assert.deepEqual(result.palette.chromatics, chromatics);
  assert.equal(result.logicalPieceId, "jungle");
});

test("chest and native wristblades retain their exact piece zones and channel owner", () => {
  const a = appearance();
  a.piecesV146.chest = pigment("#118866", "#002233", "#55dd99");
  a.piecesV146.wristblades = pigment("#6655aa", "#110033", "#ddbbff");
  for (const piece of ["chest", "wristblades"]) {
    const result = resolve(choices(a), native(piece));
    assert.equal(result.palette.channel, "armor");
    assert.deepEqual(result.palette.colors, api.pieceZoneColorsV148(a, piece));
    assert.deepEqual(result.palette.chromatics, api.chromaticsForPieceV146(a, piece));
  }
});

test("native caster articulation owns its specific primary and preserves the other zones", () => {
  const a = appearance();
  a.piecesV146.caster = { ...pigment("#112233", "#334455", "#667788"), finish: "matte" };
  a.assembliesV188 = { caster: { baseId: "fixture-base", articulationIds: ["fixture-joint"], cannonSegmentIds: ["fixture-cannon"], mountSide: "left",
    colors: { base: "#d02030", articulation: "#20d040", cannon: "#3040d0", energy: "#f0e010" } } };
  for (const slot of ["caster-mount", "caster-upper-arm", "caster-yoke", "caster-cannon", "caster-barrel", "casterMuzzle"]) {
    const result = resolve(choices(a), binding({ kind: "native-caster", slotOrBone: slot }, "plasma-caster", "left"));
    assert.deepEqual(result.palette.colors, api.casterZoneColorsV188(a, slot));
    assert.equal(result.palette.colors.secondary, "#334455");
    assert.equal(result.palette.colors.finish, "matte");
    assert.equal(result.source.slot, slot);
    assert.equal(result.anatomicalSide, "left");
  }
});

test("produced caster models keep whole-piece colors and the selected canonical model across cameras", () => {
  const a = appearance();
  const model = casterModels[0];
  a.producedArsenalSelections = { "plasma-caster": model.id };
  a.piecesV146.caster = pigment("#112233", "#334455", "#667788");
  // Since the modular caster rework, a monobloc accepts only the cannon pigment;
  // base and articulation pigments stay off the unsegmented image.
  a.assembliesV188 = { caster: { colors: { articulation: "#ff0000", base: "#00ff00" } } };
  const snapshot = choices(a);
  const bound = binding({ kind: "produced-arsenal", equipmentId: "plasma-caster" }, model.id, "left");
  const visual = api.producedArsenalEntryVisual(model);
  const expected = resolve(snapshot, bound);
  assert.equal(expected.palette.colors.primary, "#112233", "native articulation pigments do not recolor a monobloc model");
  assert.deepEqual(expected.palette.colors, api.producedArsenalZoneColors(a, visual));
  for (const view of api.HUNTER_APPEARANCE_VIEWS_V3) {
    const projection = api.projectHunterAppearancePiecePaletteV4(snapshot, bound, view);
    assert.equal(projection.choices, snapshot);
    assert.deepEqual(projection.resolution, expected);
    assert.equal(projection.resolution.source.modelId, model.id);
    assert.equal(projection.resolution.source.visualId, visual.id);
  }
  assert.equal(model.artStatus, "generated-unvalidated");
});

test("produced wristblades inherit their inventory-bound family rather than caster or generic metal", () => {
  const a = appearance();
  a.producedArsenalSelections = { wristblades: bladesModel.id };
  a.piecesV146.wristblades = pigment("#aa2299");
  a.piecesV146.caster = pigment("#22aa99");
  a.piecesV146.weapons = pigment("#9922aa");
  for (const visual of bladesModel.visuals.filter(item => item.role !== "effect")) {
    const result = resolve(choices(a), binding({ kind: "produced-arsenal", equipmentId: "wristblades", visualId: visual.id }, bladesModel.id, "right"));
    assert.equal(result.colorPiece, "wristblades");
    assert.equal(result.palette.colors.primary, "#aa2299");
    assert.deepEqual(result.palette.colors, api.producedArsenalZoneColors(a, visual));
  }
});

test("missing models, foreign visuals and effect-only imagery are never assigned pretend equipment colors", () => {
  const a = appearance();
  const owner = { kind: "produced-arsenal", equipmentId: "plasma-caster" };
  assert.equal(resolve(choices(a), binding(owner, "plasma-caster")).status, "unbound");
  a.producedArsenalSelections = { "plasma-caster": casterModels[0].id };
  const foreign = api.producedArsenalEntryVisual(casterModels[1]);
  const wrong = resolve(choices(a), binding({ ...owner, visualId: foreign.id }, casterModels[0].id));
  assert.equal(wrong.status, "incompatible");
  assert.equal(wrong.palette, null);
  const effectModel = api.PRODUCED_ARSENAL.find(entry => entry.visuals.some(visual => visual.role === "effect"));
  assert.ok(effectModel);
  a.producedArsenalSelections = { [effectModel.binding.id]: effectModel.id };
  const effect = effectModel.visuals.find(visual => visual.role === "effect");
  const result = resolve(choices(a), binding({ kind: "produced-arsenal", equipmentId: effectModel.binding.id, visualId: effect.id }, effectModel.id));
  assert.equal(result.status, "unbound");
  assert.equal(result.palette, null);
});

test("native V139 gauntlet keeps its livery, display light and model instead of borrowing armorHex", () => {
  const a = appearance();
  a.piecesV146.gauntlet = { ...pigment("#887766", "#332211", "#aabbcc"), finish: "gold" };
  a.lightsV146 = { display: "#44dd66" };
  const snapshot = choices(a, { gauntletVariantId: "city-hunter" });
  const bound = binding({ kind: "native-gauntlet" }, "city-hunter", "unspecified");
  const result = resolve(snapshot, bound);
  assert.deepEqual(result.palette.colors, api.gauntletRigColorsV139(a));
  assert.equal(result.palette.colors.light, "#44dd66");
  assert.equal(result.palette.channel, null);
  assert.equal(result.palette.chromatics, undefined);
  assert.equal(result.source.modelId, "city-hunter");
  const noLivery = resolve(choices(appearance()), binding({ kind: "native-gauntlet" }, "jungle-hunter"));
  assert.equal(noLivery.palette.colors, null, "global armor pigment is not the V139 livery owner");
});

test("declared anatomy stays unchanged even when a user slot says front/back", () => {
  const part = api.USER_HUNTER_PARTS.find(item => item.slot === "gauntlet-front");
  assert.ok(part);
  const bound = binding({ kind: "user-part", part }, part.id, "unspecified");
  for (const view of api.HUNTER_APPEARANCE_VIEWS_V3) {
    const result = api.projectHunterAppearancePiecePaletteV4(choices(userAppearance()), bound, view).resolution;
    assert.equal(result.source.slot, "gauntlet-front");
    assert.equal(result.anatomicalSide, "unspecified");
  }
  assert.equal(resolve(choices(), { ...bound, anatomicalSide: "front" }).status, "incompatible");
});

test("unsupported color owners fail closed without adding approved assets or masks", () => {
  for (const piece of ["__proto__", "unknown-color-piece"]) {
    const result = resolve(choices(), native(piece));
    assert.equal(result.status, "unbound");
    assert.equal(result.palette, null);
    assert.equal(result.requiresAuthoredMaterialMask, true);
    assert.equal("asset" in result, false);
    assert.equal("tintable" in result, false);
  }
  const result = resolve(choices(), native("skin", ""));
  assert.equal(result.status, "unbound");
});
