import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(root + path);
const json = path => JSON.parse(read(path));
const measured = json("app/game/data/yautjaColorLibrary.json");
const receipt = json("production/yautja-colors-20261207/sampling-receipt.json");
const userSourcePaths = ["app/game/data/userHunterVariants.json", "app/game/data/spidermanSkinnerVariantsV1.json"];
const userSources = userSourcePaths.map(json);
const users = Object.fromEntries(["variants", "parts", "accessoryCollections"].map(field =>
  [field, userSources.flatMap(source => source[field] ?? [])]));
const archived = json("app/game/data/phgDriveV120Catalog.json");
const installedArchive = json("app/game/data/phgDriveV120Installed.json");

// Match the existing browser-module tests: bundle the real implementations,
// including the campaign appearance normalizer, without a DOM or mock renderer.
const built = await build({ stdin: { contents: `
  export * from "./app/game/hunterColorCatalog.ts";
  export { PHG_CHROMATIC_MATERIALS_V113, normalizeHunterChromaticsV113, maskOriginForCustomizationV135 } from "./app/game/hunterChromaticsV113.ts";
  export { USER_HUNTER_COLOR_BINDINGS, userHunterColorBinding, userHunterColorDescriptor } from "./app/game/userHunterColors.ts";
  export { HUNTER_PRESETS } from "./app/game/hunterLore.ts";
  export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, userHunterVariantParts } from "./app/game/userHunterVariants.ts";
  export { DEFAULT_HUNTER_APPEARANCE, normalizeHunterAppearanceV146 } from "./app/game/save.ts";
  export { HUNTER_PIECES_V146, normalizePieceColorsV146 } from "./app/game/hunterPiecesV146.ts";
  export { emptyCustomizationV146, saveOutfitV146, normalizeCustomizationV146,
    assignModeOutfitV146, outfitForModeV146, encodeOutfitShareCodeV146,
    decodeOutfitShareCodeV146 } from "./app/game/systems/hunterCustomizationV146.ts";
`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node",
  target: "es2022", packages: "external", logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const hex = /^#[0-9a-f]{6}$/;
const sha = data => createHash("sha256").update(data).digest("hex");
const wholePalette = m.HUNTER_COLOR_PALETTES.find(p => m.HUNTER_COLOR_CHANNELS.every(c => p.channels[c]));
const skinPalette = m.hunterColorPalette("archive-skin_raptor_swatch05");
const armorPalette = m.hunterColorPalette("archive-armure_06_crimson");
const colorFields = ["skinHex", "dreadHex", "outfitHex", "armorHex", "maskHex"];
const materialFields = ["skinMaterialId", "dreadMaterialId", "outfitMaterialId", "armorMaterialId", "maskMaterialId"];

const fixture = () => ({ ...structuredClone(m.DEFAULT_HUNTER_APPEARANCE), presetId: "alpha", biomaskId: "feral",
  bodyMorphId: "elder", headStyleId: "reference", armorStyleId: "avp",
  producedArsenalSelections: { "plasma-caster": "existing-owned-model" },
  officialSelectionsV181: { biomask: "existing-source-reference" },
  morphologyProfileIdV185: "classic-male", bodyBuildIdV180: "stocky",
  armorPlateStyles: { chest: "city", shoulder: "avp" },
  userVariant: { variantId: users.variants[0].id, partOverrides: { mask: null },
    slotColors: { head: { primary: "#122334", secondary: "#556677", accent: "#aabbcc" },
      chest: { primary: "#673412", secondary: null, accent: null }, mask: null,
      dreads: { primary: "#442211", secondary: null, accent: "#aabbcc" },
      cape: { primary: "#443355", secondary: null, accent: null } } },
  chromaticsV113: m.normalizeHunterChromaticsV113({ skinHex: "#635441", dreadHex: "#313232",
    outfitHex: "#515151", armorHex: "#775522", maskHex: "#334455", maskOriginId: "alpha",
    skinMaterialId: "phg-shatter-demon-study", outfitMaterialId: "phg-fine-net",
    armorMaterialId: "phg-samurai-red-lacquer", maskMaterialId: "phg-study-v131-alpha-ogre-biomask",
    maskDecalId: "clan-v133-biomask-hunting-glyph" }),
  piecesV146: m.normalizePieceColorsV146({ skin: { primary: "#778855", finish: "matte" },
    chest: { primary: "#665544", secondary: "#443322", accent: "#ccbbaa", finish: "polished" },
    biomask: { primary: "#aabbcc", light: "#44ccff", finish: "gold" },
    caster: { primary: "#234567", light: "#11aaff", finish: "bone" },
    gauntlet: { primary: "#334455", light: "#33ffff" },
    eyes: { primary: "#cc5533", light: "#ffeedd" },
    scars: { primary: "#845544" } }),
  lightsV146: { laser: "#aabbcc", plasma: "#22bbee", display: "#ddeeaa", eyes: "#ffeedd" },
  laserColorId: "cyan", marksV146: { "duel-scar": { color: "#bc9988" } }, skinPatternIdV146: "spots",
  assembliesV188: {
    caster: { baseId: "base", articulationIds: ["joint-a", "joint-b"], cannonSegmentIds: ["barrel", "muzzle"],
      mountSide: "right", colors: { base: "#111222", articulation: "#333444", cannon: "#555666", energy: "#00ccff" } },
    wristblades: [{ side: "left", housingId: "housing", bladeIds: ["blade-a", "blade-b"], bladeStaggerMs: [0, 60],
      colors: { housing: "#aabbcc", blade: "#ddeecc", edge: "#ffffff" } }],
    backpack: { modelId: "field-pack", state: "open", contents: { main: [{ itemId: "medicomp-owned", kind: "medicomp" }] },
      colors: { shell: "#112233", lid: "#223344", straps: "#334455", interior: "#445566" } },
    maskAttachments: [{ attachmentId: "teeth-row", socket: "chin", color: "#aa7744" }],
    belt: { beltId: "belt", items: [{ mount: "hip-left", kind: "medicomp", itemId: "medicomp-owned", color: "#559977" }],
      colors: { strap: "#555555", buckle: "#aa9944", "loincloth-front": "#897867" } },
    dreadColors: { hair: "#334433", tips: "#667766", ornament: "#bb9944", ornamentOverrides: { 3: "#ddeeff" } },
    triLaser: { color: "#00ffee", dotColors: ["#11aabb", null, "#ff2200"], intensity: .7 },
  },
});

function identityAndLight(appearance) {
  const { chromaticsV113, piecesV146, userVariant, assembliesV188, ...identity } = appearance;
  delete identity.presetId;
  const chromatics = { ...chromaticsV113 };
  for (const field of colorFields) delete chromatics[field];
  const assembly = structuredClone(assembliesV188);
  if (assembly?.caster) {
    delete assembly.caster.colors;
    assembly.caster.energy = assembliesV188.caster.colors?.energy;
  }
  for (const part of assembly?.wristblades ?? []) delete part.colors;
  if (assembly?.backpack) delete assembly.backpack.colors;
  for (const part of assembly?.maskAttachments ?? []) delete part.color;
  if (assembly?.belt) { delete assembly.belt.colors; for (const item of assembly.belt.items) delete item.color; }
  if (assembly) delete assembly.dreadColors;
  const selection = { ...userVariant };
  delete selection.slotColors;
  return { identity, chromatics, selection, assembly,
    pieceLightsAndFinishes: Object.fromEntries(Object.entries(piecesV146 ?? {})
      .filter(([, p]) => p.light || p.finish).map(([id, p]) => [id, { light: p.light, finish: p.finish }])) };
}

test("every current source character and accessory collection contributes its own labelled sampled palette", () => {
  assert.ok(users.variants.length >= 75);
  const owners = [...users.variants, ...(users.accessoryCollections ?? [])];
  assert.equal(measured.palettes.filter(p => p.origin === "user-reference").length, owners.length);
  for (const owner of owners) {
    const palette = m.hunterColorPalette("user-" + owner.id);
    assert.ok(palette, owner.id);
    assert.equal(palette.variantId, owner.id);
    assert.equal(palette.label, owner.name);
    assert.equal(palette.evidence, "sampled-game-art");
    assert.ok(palette.samples.length > 0);
    if (users.variants.includes(owner)) {
      assert.ok(palette.channels.skin, "a whole character has skin pigments: " + owner.id);
      assert.ok(m.hunterPaletteReferences(palette).some(ref => ref.variantId === owner.id));
    }
  }
});

test("new observation palettes keep their three native identities and unvalidated source provenance without replacing historical notices", () => {
  const registry = json("app/game/data/yautjaColorSources.json");
  for (const prior of registry.records.filter(record => record.variantId)) {
    assert.deepEqual(m.HUNTER_COLOR_REFERENCES.find(record => record.id === prior.id), prior, prior.id);
  }
  for (const id of ["observations-spiked-tail", "observations-hornhead", "observations-bone-crown"]) {
    const owner = users.variants.find(variant => variant.id === id);
    assert.ok(owner, id);
    const references = m.hunterPaletteReferences(m.hunterColorPalette("user-" + id)).filter(reference => reference.variantId === id);
    assert.equal(references.length, 1, id);
    const reference = references[0];
    assert.equal(reference.id, "user-palette-" + id);
    assert.equal(reference.name, owner.name);
    assert.equal(reference.sourceId, "user-" + owner.referenceId);
    assert.equal(reference.sourceUrl, owner.referenceSrc);
    assert.ok(read("public" + reference.sourceUrl).byteLength > 0, id + " reference file is delivered");
    assert.equal(reference.sourceKind, "user-reference");
    assert.equal(reference.evidence, "authored-asset-not-certified");
    assert.equal(reference.notes, owner.fidelityNote);
    assert.deepEqual(reference.assetRefs, [{ materialId: "user-full-" + id, path: owner.fullBodySrc,
      status: "generated-unvalidated", officialPixels: false, sourceAssetId: id }]);
    assert.ok(read("public" + owner.fullBodySrc).byteLength > 0, id + " native body file is delivered");
    const documentedSources = m.HUNTER_COLOR_SOURCE_RECORDS.filter(source => source.id === reference.sourceId);
    assert.equal(documentedSources.length, 1);
    assert.equal(documentedSources[0].url, owner.referenceSrc);
    assert.equal(documentedSources[0].kind, "user-reference");
    assert.equal(documentedSources[0].checkedOn, null);
  }
});

test("every integrated PHG material has a sampled palette without activating uninstalled V120 textures", () => {
  const materials = m.PHG_CHROMATIC_MATERIALS_V113.filter(material => material.status === "integrated" && material.src);
  assert.equal(measured.palettes.filter(p => p.materialId).length, materials.length);
  for (const material of materials) {
    const palette = m.hunterColorPalette("material-" + material.id);
    assert.ok(palette, material.id);
    assert.equal(palette.materialId, material.id);
    assert.equal(palette.label, material.label);
    assert.equal(palette.evidence, "sampled-reconstruction");
    assert.ok(palette.channels[material.channel]);
  }
  assert.deepEqual(installedArchive.installed, []);
  assert.equal(installedArchive.bundleSha256, null);
});

test("sample metadata uses the actual surface channel for capes, facial tendrils, tails and every other modular slot", () => {
  for (const palette of measured.palettes.filter(p => p.origin === "user-reference")) {
    for (const sample of palette.samples) {
      assert.equal(sample.channel, m.USER_HUNTER_COLOR_BINDINGS[sample.id]?.channel, palette.id + "/" + sample.id);
    }
  }
});

test("all 156 archive pigments retain the V120 original SHA-256 and exact ZIP member provenance", () => {
  const palettes = measured.palettes.filter(p => p.archiveAssetId);
  assert.equal(archived.assets.length, 156);
  assert.equal(palettes.length, archived.assets.length);
  const expectedArchives = [...new Set(archived.assets.map(a => a.sourceArchive))].sort();
  assert.equal(expectedArchives.length, 7);
  assert.deepEqual(receipt.archives.map(a => a.name).sort(), expectedArchives);
  for (const archive of receipt.archives) {
    assert.match(archive.sha256, /^[0-9a-f]{64}$/);
    assert.ok(archive.bytes > 0);
  }
  for (const asset of archived.assets) {
    const palette = palettes.find(p => p.archiveAssetId === asset.id);
    const evidence = receipt.samples.filter(p => p.paletteId === "archive-" + asset.id);
    assert.ok(palette, asset.id);
    assert.equal(palette.label, asset.label, "numbered thumbnails keep their documentary label");
    assert.equal(evidence.length, 1, asset.id);
    assert.equal(evidence[0].sha256, asset.sourceSha256, asset.id);
    assert.equal(evidence[0].archive, asset.sourceArchive, asset.id);
    assert.ok(evidence[0].member === asset.sourcePath || evidence[0].member.endsWith("/" + asset.sourcePath), asset.id);
  }
  assert.equal(receipt.palettes, measured.palettes.length);
  assert.equal(receipt.sampleCount, receipt.samples.length);
  assert.equal(receipt.sourceCatalogueSha256, sha(read("app/game/data/userHunterVariants.json")));
  for (const path of [...userSourcePaths, "public/assets/comics/spiderman-skinner/manifest.json"]) {
    assert.equal(receipt.inputSha256[path], sha(read(path)), path);
  }
});

test("every runtime pigment is valid and source identities never become invented official colour certifications", () => {
  const ids = m.HUNTER_COLOR_PALETTES.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(measured.officialColorCertification, false);
  assert.equal(measured.method, receipt.method);
  for (const palette of m.HUNTER_COLOR_PALETTES) {
    assert.ok(["sampled-game-art", "sampled-reconstruction", "sampled-reference-art", "project-preset", "project-original"].includes(palette.evidence));
    assert.ok(palette.note.length > 0);
    for (const sample of palette.samples) {
      assert.ok(sample.channel === "reference" || m.HUNTER_COLOR_CHANNELS.includes(sample.channel), palette.id);
      assert.match(sample.colors.primary, hex, palette.id + "/" + sample.id);
      assert.deepEqual(Object.keys(sample.colors).sort(), ["accent", "primary", "secondary"]);
      for (const value of Object.values(sample.colors)) if (value !== null) assert.match(value, hex);
    }
    for (const [channel, colors] of Object.entries(palette.channels)) {
      assert.ok(m.HUNTER_COLOR_CHANNELS.includes(channel));
      assert.match(colors.primary, hex, palette.id);
      assert.ok(palette.samples.some(sample => sample.channel === channel), palette.id);
    }
  }
  for (const preset of m.HUNTER_PRESETS) {
    const palette = m.hunterColorPalette("preset-" + preset.id);
    assert.equal(palette.label, preset.name);
    assert.equal(palette.evidence, "project-preset");
    assert.equal(palette.origin, preset.work === "Predator: Hunting Grounds" ? "phg" : preset.media);
  }
});

test("verified Hydra and Waves aliases resolve their archive pigment; comics remain searchable and filterable", () => {
  assert.ok(m.searchHunterColorPalettes("HYDRA").some(p => p.id === "archive-skin_raptor_swatch05"));
  assert.ok(m.searchHunterColorPalettes("gator waves").some(p => p.id === "archive-skin_gator_swatch05"));
  assert.ok(m.searchHunterColorPalettes("OLAS").some(p => p.id === "archive-skin_gator_swatch05"));
  const comics = m.searchHunterColorPalettes("", "comic");
  assert.ok(comics.some(p => p.id === "preset-broken-tusk"));
  assert.ok(comics.some(p => p.id === "preset-ahab"));
  assert.ok(comics.every(p => p.origin === "comic"));
  assert.ok(m.searchHunterColorPalettes("dachande", "comic", "skin").some(p => p.id === "preset-broken-tusk"));
  assert.deepEqual(m.searchHunterColorPalettes(" ÉTOFFES ").map(p => p.id), m.searchHunterColorPalettes("etoffes").map(p => p.id));
  assert.deepEqual(m.searchHunterColorPalettes("unknown-label-should-not-match"), []);
});

test("existing comic presets and the Demon study are associated with their documentary identities", () => {
  for (const [paletteId, referenceId] of [
    ["preset-broken-tusk", "character-broken-tusk"], ["preset-ahab", "character-ahab"],
    ["preset-big-mama", "comic-big-mama"], ["preset-enforcer", "character-enforcer"],
    ["preset-bad-blood-comic", "character-bad-blood"],
    ["material-phg-shatter-demon-study", "phg-skin-shatter-demon"],
    ["preset-jungle-hunter", "character-jungle-hunter"], ["preset-samurai", "phg-class-samurai"],
  ]) {
    assert.ok(m.hunterPaletteReferences(m.hunterColorPalette(paletteId)).some(ref => ref.id === referenceId), paletteId);
  }
});

test("applying a whole palette changes pigments while retaining morphology, arsenal, material, finishes, lighting and marks", () => {
  assert.ok(wholePalette);
  const before = fixture();
  const snapshot = structuredClone(before);
  const after = m.applyHunterColorPalette(before, wholePalette.id);
  assert.equal(after.presetId, "custom");
  assert.deepEqual(identityAndLight(after), identityAndLight(before));
  for (const [channel, pigments] of Object.entries(wholePalette.channels)) {
    for (const pieceId of m.HUNTER_COLOR_PIECES[channel]) {
      const def = m.HUNTER_PIECES_V146.find(p => p.id === pieceId);
      for (const zone of ["primary", "secondary", "accent"]) {
        assert.equal(after.piecesV146[pieceId][zone], def.zones[zone] ? pigments[zone] : null, channel + "/" + pieceId + "/" + zone);
      }
    }
  }
  assert.deepEqual(before, snapshot, "the existing appearance is immutable");
});

test("replaceLocal=false retains all per-slot and assembled subpart overrides", () => {
  const before = fixture();
  const after = m.applyHunterColorPalette(before, wholePalette.id, { replaceLocal: false });
  assert.deepEqual(after.userVariant, before.userVariant);
  assert.deepEqual(after.assembliesV188, before.assembliesV188);
  assert.notDeepEqual(after.piecesV146.skin, before.piecesV146.skin);
});

test("the default replacement removes only overrides affected by the chosen palette", () => {
  const before = fixture();
  const after = m.applyHunterColorPalette(before, skinPalette.id);
  assert.equal(after.userVariant.slotColors.head, undefined);
  assert.deepEqual(after.userVariant.slotColors.chest, before.userVariant.slotColors.chest);
  assert.equal(after.userVariant.slotColors.mask, null, "unrelated explicit original mask is retained");
  assert.deepEqual(after.userVariant.partOverrides, before.userVariant.partOverrides);
  assert.deepEqual(after.assembliesV188, before.assembliesV188);
  assert.deepEqual(after.piecesV146.chest, before.piecesV146.chest);
  const armor = m.applyHunterColorPalette(before, armorPalette.id);
  assert.equal(armor.userVariant.slotColors.chest, undefined);
  assert.deepEqual(armor.userVariant.slotColors.head, before.userVariant.slotColors.head);
  assert.deepEqual(armor.assembliesV188.caster.colors, { energy: "#00ccff" });
  assert.equal(armor.assembliesV188.backpack.colors, undefined);
  assert.equal(armor.assembliesV188.wristblades[0].colors, undefined);
  assert.equal(armor.assembliesV188.belt.items[0].color, undefined);
  assert.deepEqual(identityAndLight(armor), identityAndLight(before));
});

test("materials remain selected unless keepMaterials=false explicitly clears an affected channel", () => {
  const before = fixture();
  const kept = m.applyHunterColorPalette(before, skinPalette.id);
  for (const field of materialFields) assert.equal(kept.chromaticsV113[field], before.chromaticsV113[field]);
  const cleared = m.applyHunterColorPalette(before, skinPalette.id, { keepMaterials: false });
  assert.equal(cleared.chromaticsV113.skinMaterialId, null);
  for (const field of materialFields.filter(field => field !== "skinMaterialId")) {
    assert.equal(cleared.chromaticsV113[field], before.chromaticsV113[field]);
  }
  assert.equal(cleared.chromaticsV113.maskDecalId, before.chromaticsV113.maskDecalId);
});

test("a source pigment can paint any valid destination piece without moving parts or changing energy", () => {
  const before = fixture();
  const after = m.applyHunterPigmentToPiece(before, "caster", "secondary", skinPalette.channels.skin.primary);
  assert.equal(after.piecesV146.caster.secondary, skinPalette.channels.skin.primary);
  assert.equal(after.piecesV146.caster.primary, before.piecesV146.caster.primary);
  assert.equal(after.piecesV146.caster.light, "#11aaff");
  assert.equal(after.piecesV146.caster.finish, "bone");
  assert.deepEqual(after.assembliesV188.caster.colors, { energy: "#00ccff" });
  assert.deepEqual(after.assembliesV188.wristblades, before.assembliesV188.wristblades);
  assert.deepEqual(identityAndLight(after), identityAndLight(before));
  const localKept = m.applyHunterPigmentToPiece(before, "chest", "accent", "#AbC", false);
  assert.equal(localKept.piecesV146.chest.accent, "#aabbcc");
  assert.deepEqual(localKept.userVariant.slotColors, before.userVariant.slotColors);
});

test("unknown palettes, invalid colours and unsupported piece zones cannot change the appearance", () => {
  const before = fixture();
  for (const id of [null, {}, 5, "not-a-palette"]) assert.equal(m.applyHunterColorPalette(before, id), before);
  for (const color of [null, "red", "url(https://example.test/a)", "#zzzzzz", "var(--color)"]) {
    assert.equal(m.applyHunterPigmentToPiece(before, "chest", "primary", color), before);
  }
  assert.equal(m.applyHunterPigmentToPiece(before, "fishnet", "accent", "#123456"), before);
  assert.equal(m.applyHunterPigmentToPiece(before, "unknown", "primary", "#123456"), before);
});

test("reset removes common and local pigments, preserving material, finishes, lights, earned marks and assemblies", () => {
  const before = fixture();
  const snapshot = structuredClone(before);
  const after = m.resetHunterPigments(before);
  for (const field of colorFields) assert.equal(after.chromaticsV113[field], null);
  for (const colors of Object.values(after.piecesV146)) {
    assert.equal(colors.primary, null); assert.equal(colors.secondary, null); assert.equal(colors.accent, null);
  }
  assert.equal(after.userVariant.slotColors, undefined);
  assert.deepEqual(identityAndLight(after), identityAndLight(before));
  assert.deepEqual(before, snapshot);
});

test("first pigment edit and reset preserve Alpha and Samurai mask lineage when the preset becomes custom", () => {
  for (const [presetId, biomaskId] of [["alpha", "feral"], ["samurai", "celtic"]]) {
    const before = { ...structuredClone(m.DEFAULT_HUNTER_APPEARANCE), presetId, biomaskId,
      chromaticsV113: m.normalizeHunterChromaticsV113({}) };
    assert.equal(m.maskOriginForCustomizationV135(before), presetId);
    for (const after of [m.applyHunterPigmentToPiece(before, "skin", "primary", "#abc123"),
      m.resetHunterPigments(before), m.applyHunterColorPalette(before, skinPalette.id)]) {
      assert.equal(after.presetId, "custom");
      assert.equal(m.maskOriginForCustomizationV135(after), presetId);
      assert.equal(m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(after))).chromaticsV113.maskOriginId, presetId);
    }
  }
});

test("palette pigments and modular local overrides survive campaign appearance normalization and saved outfits", () => {
  const normalized = m.normalizeHunterAppearanceV146(fixture());
  const painted = m.applyHunterColorPalette(normalized, wholePalette.id, { replaceLocal: false });
  const loaded = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(painted)));
  assert.deepEqual(loaded, painted);
  const state = m.saveOutfitV146(m.emptyCustomizationV146(), 3, "Palette réutilisable", painted, "2026-12-07T12:00:00.000Z");
  const assigned = m.assignModeOutfitV146(state, "pit", 3);
  const restored = m.normalizeCustomizationV146(JSON.parse(JSON.stringify(assigned)), m.normalizeHunterAppearanceV146);
  assert.deepEqual(m.outfitForModeV146(restored, "pit").appearance, painted);
  painted.piecesV146.chest.primary = "#010203";
  assert.notEqual(state.outfits[3].appearance.piecesV146.chest.primary, "#010203", "saved outfit is an independent snapshot");
});

test("shared palettes retain pigments and modular colours without granting locked finishes", () => {
  const normalized = m.normalizeHunterAppearanceV146(fixture());
  const painted = m.applyHunterColorPalette(normalized, wholePalette.id, { replaceLocal: false });
  const code = m.encodeOutfitShareCodeV146(painted);
  const decoded = m.decodeOutfitShareCodeV146(code, m.normalizeHunterAppearanceV146, []);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.appearance.chromaticsV113, painted.chromaticsV113);
  assert.deepEqual(decoded.appearance.userVariant, painted.userVariant);
  assert.equal(decoded.appearance.piecesV146.biomask.primary, painted.piecesV146.biomask.primary);
  assert.equal(decoded.appearance.piecesV146.biomask.finish, undefined);
  assert.equal(decoded.appearance.piecesV146.caster.finish, undefined);
  assert.ok(decoded.replaced.includes("material:gold"));
  assert.ok(decoded.replaced.includes("material:bone"));
  assert.deepEqual(decoded.appearance.lightsV146, painted.lightsV146);
});

test("a complete skin palette reaches facial tendrils and body parts without changing eyes, lights or geometry", () => {
  const tendrils = m.USER_HUNTER_PARTS.find(part => part.slot === "facial-tendrils");
  assert.ok(tendrils, "a real separately drawn anatomical part is available");
  const source = fixture();
  source.userVariant = { variantId: tendrils.variantId, partOverrides: { "facial-tendrils": tendrils.id },
    slotColors: { "facial-tendrils": { primary: "#112233", secondary: null, accent: null },
      head: { primary: "#556677", secondary: null, accent: null } } };
  source.piecesV146.mandibles = { primary: "#aa3399", secondary: null, accent: null, light: null };
  const before = m.normalizeHunterAppearanceV146(source);
  const snapshot = structuredClone(before);
  const selected = m.userHunterVariantParts(before);
  assert.ok(selected.some(part => part.id === tendrils.id));
  const after = m.applyHunterColorPalette(before, skinPalette.id);
  assert.equal(after.piecesV146.mandibles.primary, skinPalette.channels.skin.primary);
  assert.equal(after.userVariant.slotColors?.["facial-tendrils"], undefined);
  for (const part of selected.filter(part => m.userHunterColorBinding(part).channel === "skin")) {
    const descriptor = m.userHunterColorDescriptor(after, part);
    assert.equal(descriptor.mode, "inherited", part.id);
    assert.equal(descriptor.colors.primary, skinPalette.channels.skin.primary, part.id);
  }
  assert.deepEqual(m.userHunterVariantParts(after), selected, "both renderers keep their exact selected geometry");
  assert.deepEqual(after.piecesV146.eyes, before.piecesV146.eyes);
  assert.deepEqual(after.lightsV146, before.lightsV146);
  assert.deepEqual(after.assembliesV188.triLaser, before.assembliesV188.triLaser);
  assert.deepEqual(identityAndLight(after), identityAndLight(before));
  assert.deepEqual(before, snapshot);
  const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(after)));
  assert.equal(m.userHunterColorDescriptor(restored, tendrils).colors.primary, skinPalette.channels.skin.primary);
});

test("copying three pigments clears empty shadows and accents while preserving finishes, lights and caster energy", () => {
  const before = fixture();
  before.piecesV146.caster.secondary = "#334455";
  before.piecesV146.caster.accent = "#8899aa";
  const snapshot = structuredClone(before);
  const after = m.applyHunterPigmentsToPiece(before, "caster", {
    primary: "#aBc", secondary: null, accent: null, light: "#ff0000", finish: "gold",
  });
  assert.deepEqual(after.piecesV146.caster, { primary: "#aabbcc", secondary: null, accent: null,
    light: before.piecesV146.caster.light, finish: before.piecesV146.caster.finish });
  assert.deepEqual(after.assembliesV188.caster.colors, { energy: "#00ccff" });
  assert.deepEqual(identityAndLight(after), identityAndLight(before));
  assert.deepEqual(before, snapshot);
  const cleared = m.applyHunterPigmentsToPiece(after, "caster", { primary: null, secondary: null, accent: null });
  assert.equal(cleared.piecesV146.caster.primary, null);
  assert.equal(cleared.piecesV146.caster.light, before.piecesV146.caster.light);
  assert.equal(cleared.piecesV146.caster.finish, before.piecesV146.caster.finish);
  assert.deepEqual(cleared.lightsV146, before.lightsV146);
});

test("Narin's cannon on chest-accent follows the caster control and retains its own colour when editing the chest", () => {
  const source = fixture();
  source.userVariant = { variantId: "series03-narin-twin-cannon", partOverrides: {}, slotColors: {
    "chest-accent": { primary: "#991177", secondary: "#334455", accent: null },
    backpack: { primary: "#992233", secondary: null, accent: null },
    chest: { primary: "#123456", secondary: null, accent: null },
  } };
  const before = m.normalizeHunterAppearanceV146(source);
  const selected = m.userHunterVariantParts(before);
  const cannon = selected.find(part => part.slot === "chest-accent");
  assert.equal(cannon?.carriedWeaponEntryId, "user-series03-narin-twin-cannon-weapon-2");
  assert.deepEqual(m.userHunterColorBinding(cannon), { piece: "caster", channel: "armor" });
  assert.equal(m.userHunterColorDescriptor(before, cannon).colors.primary, "#991177");

  const casterPainted = m.applyHunterPigmentToPiece(before, "caster", "primary", "#2244cc");
  assert.equal(casterPainted.userVariant.slotColors["chest-accent"], undefined);
  assert.equal(casterPainted.userVariant.slotColors.backpack, undefined);
  assert.deepEqual(casterPainted.userVariant.slotColors.chest, before.userVariant.slotColors.chest);
  assert.equal(m.userHunterColorDescriptor(casterPainted, cannon).colors.primary, "#2244cc");
  assert.deepEqual(m.userHunterVariantParts(casterPainted), selected);
  assert.deepEqual(identityAndLight(casterPainted), identityAndLight(before));

  const chestPainted = m.applyHunterPigmentToPiece(before, "chest", "primary", "#44aa22");
  assert.deepEqual(chestPainted.userVariant.slotColors["chest-accent"], before.userVariant.slotColors["chest-accent"]);
  assert.equal(m.userHunterColorDescriptor(chestPainted, cannon).colors.primary, "#991177");
  assert.deepEqual(chestPainted.assembliesV188.caster, before.assembliesV188.caster);
});
