import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const anatomy = [
  ["head", "head", 36], ["torso", "torso", 34], ["pelvis", "pelvis", 32],
  ["upper-arm-back", "armBackUpper", 26], ["forearm-back", "armBackLower", 28], ["hand-back", "handBack", 30],
  ["upper-arm-front", "armFrontUpper", 44], ["forearm-front", "armFrontLower", 46], ["hand-front", "handFront", 50],
  ["thigh-back", "legBackUpper", 20], ["shin-back", "legBackLower", 22], ["foot-back", "footBack", 24],
  ["thigh-front", "legFrontUpper", 38], ["shin-front", "legFrontLower", 40], ["foot-front", "footFront", 42],
];
const bindPoints = { root: { x: 128, y: 366 }, pelvis: { x: 128, y: 190 }, torso: { x: 128, y: 190 },
  head: { x: 128, y: 84 }, armBackUpper: { x: 84, y: 98 }, armBackLower: { x: 65, y: 155 }, handBack: { x: 51, y: 195 },
  armFrontUpper: { x: 172, y: 98 }, armFrontLower: { x: 191, y: 155 }, handFront: { x: 205, y: 195 },
  legBackUpper: { x: 108, y: 195 }, legBackLower: { x: 93, y: 282 }, footBack: { x: 87, y: 339 },
  legFrontUpper: { x: 148, y: 195 }, legFrontLower: { x: 163, y: 282 }, footFront: { x: 169, y: 339 } };
const fixture = { schemaVersion: 1, variants: [], parts: [] };
for (const variantId of ["ref-a", "ref-b"]) {
  const parts = [...anatomy, ["mask", "head", 70], ["chest", "torso", 35], ["dreads", "head", 10], ["head-crown", "head", 68], ["tail", "pelvis", 5],
    ["shield", "handBack", 55], ["held-trophy", "handFront", 55], ["facial-tendrils", "head", 65],
    ["gauntlet-back", "armBackLower", 30.5], ["knee-back", "legBackLower", 44], ["knee-front", "legFrontLower", 46],
    ["backpack", "torso", 8], ["loincloth", "pelvis", 54], ["cape", "torso", 5], ["neck-wrap", "torso", 66],
    ["chest-accent", "torso", 45], ["cables", "torso", 45], ["glove-back", "handBack", 55],
    ["upper-arm-armor-back", "armBackUpper", 43], ["upper-arm-armor-front", "armFrontUpper", 43],
    ["glove-front", "handFront", 56], ["hip-clothing", "pelvis", 28],
    ["thigh-clothing-back", "legBackUpper", 25], ["thigh-clothing-front", "legFrontUpper", 31],
    ["shin-clothing-back", "legBackLower", 28], ["shin-clothing-front", "legFrontLower", 33]].map(([slot, bone, z]) => ({ id: `${variantId}-${slot}`, variantId,
    slot, bone, z, name: `${variantId} ${slot}`, src: `/assets/user-variants/${variantId}/${slot}.png`,
    placement: { x: 40, y: 20, width: 176, height: 346 }, removable: !anatomy.some(([key]) => key === slot) }));
  fixture.parts.push(...parts);
  fixture.variants.push({ id: variantId, name: variantId, referenceId: variantId, description: "Fixture indépendante de contrôle",
    fullBodySrc: `/assets/user-variants/${variantId}/complete.png`, referenceSrc: `/assets/user-variants/${variantId}/reference.png`,
    artStatus: "generated-unvalidated", fidelityNote: "Fixture sans validation artistique", bindPoints,
    defaultPartIds: parts.map(part => part.id), weaponEntryIds: [] });
}
fixture.accessoryCollections = [{ id: "mask-sheet", name: "Planche de biomasks", referenceId: "mask-source",
  referenceSrc: "/assets/user-variants/mask-sheet/reference.webp", artStatus: "generated-unvalidated",
  fidelityNote: "Pièces provenant d’une planche, sans corps attribué." }];
fixture.parts.push({ id: "sheet-mask", variantId: "mask-sheet", slot: "mask", bone: "head", z: 70,
  name: "Biomask autonome", src: "/assets/user-variants/mask-sheet/biomask.png",
  placement: { x: 98, y: 29, width: 65, height: 75 }, removable: true });
fixture.variants[0].mountStudy = { name: "Monture de référence", src: "/assets/user-variants/ref-a/mount.png",
  fidelityNote: "Étude statique du sujet associé." };
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/userHunterVariants.ts";
    export { userHunterColorCanvasSource } from "./app/game/userHunterColors.ts";
    export { emptyCustomizationV146, saveOutfitV146, encodeOutfitShareCodeV146, decodeOutfitShareCodeV146 } from "./app/game/systems/hunterCustomizationV146.ts";
    export * from "./app/game/userHunterPartCanvasV251.ts";
    export { sampleHuntFace } from "./app/game/huntFacePerformance.ts";
    export { drawUserHunterFaceV264 } from "./app/game/userHunterFaceCanvasV264.ts";
    export { hunterDreadAdornmentLayersV264, drawHunterDreadAdornmentV264 } from "./app/game/hunterDreadAdornmentsV264.ts";
    export { hunterWeaponIsCarried } from "./app/game/systems/huntSystems.ts";
    export { clanLeaderShoulderMountV265 } from "./app/game/hunterClanLeaderTentacleV265.ts";
    export { casterMountSideV1 } from "./app/game/hunterAssembliesV188.ts";
    export * from "./app/game/playerProstheticsVisualV1.ts";
    export * from "./app/game/systems/biomaskLifecycleV1.ts";
    export * from "./app/game/biomaskPresentationV1.ts";
    export * from "./app/game/hunterBiomaskInspectionV1.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export { hunterKneeGuardLayersV259 } from "./app/game/hunterKneeGuardsV259.ts";
    export * from "./app/game/feralMedicompV258.ts";
    export * from "./app/game/hunterRig.ts";
    export * from "./app/game/producedArsenal.ts";
    export { modularWeaponKit } from "./app/game/modularWeapons.ts";
    export { sampleMedicompV270 } from "./app/game/systems/medicompPresentationV270.ts";
    export * from "./app/game/systems/huntCarcassCarryPresentationV278.ts";
    export { createRitesOfHuntV77 } from "./app/game/systems/ritesOfHuntV77.ts";
    export { carriedFieldSpecimensV112 } from "./app/game/systems/fieldStashV112.ts";
    export { huntBloodProfileV270 } from "./app/game/systems/huntBloodV270.ts";
    export { ecologyV8EnemyForId } from "./app/game/ecologyV8.ts";
    export { enemyV7ForId } from "./app/game/enemyRosterV7.ts";
    export { markVisionImageImmutable } from "./app/game/visionCanvas.ts";
    export { userHunterSlotVisionV269, withHunterVisionPartV269 } from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export { hunterWristbladeRegistrationMatrix } from "./app/game/hunterVisuals.ts";
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { default as HomeworldModularHunter } from "./app/game/HomeworldModularHunter.tsx";
    export { default as UserHunterVariants } from "./app/game/UserHunterVariantEditor.tsx";
    export { defaultSave, normalizeSave, normalizeHunterAppearanceV146, writeSaveWithStatus, loadSave } from "./app/game/save.ts";
    export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022", jsx: "automatic",
  external: ["/game/*", "/assets/*"], resolveExtensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
  outfile: "user-variants.cjs", write: false, logLevel: "silent",
  plugins: [{ name: "synthetic-complete-variants", setup(build) {
    build.onLoad({ filter: /[/\\]data[/\\]userHunterVariants\.json$/ }, () => ({ contents: JSON.stringify(fixture), loader: "json" }));
  } }],
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const legacy = () => m.defaultSave("2026-12-05T00:00:00.000Z");
const chosen = () => m.selectUserHunterVariant(legacy().appearance, "ref-a");
const clone = value => JSON.parse(JSON.stringify(value));

test("a carried weapon link requires removable equipment and an exact weapon owned by its source character", () => {
  const good = clone(fixture), owner = good.variants[0], weapon = "user-ref-a-weapon-1";
  owner.weaponEntryIds = [weapon];
  good.parts.find(part => part.id === "ref-a-backpack").carriedWeaponEntryId = weapon;
  assert.equal(m.compileUserHunterVariants(good).parts.find(part => part.id === "ref-a-backpack").carriedWeaponEntryId, weapon);
  for (const mutate of [
    value => { value.parts.find(part => part.id === "ref-a-backpack").carriedWeaponEntryId = "user-ref-b-weapon-1"; },
    value => { value.parts.find(part => part.id === "ref-a-head").carriedWeaponEntryId = weapon; },
  ]) {
    const bad = clone(good); mutate(bad);
    assert.ok(!m.compileUserHunterVariants(bad).variants.some(variant => variant.id === "ref-a"));
  }
});

test("incomplete anatomy, duplicate identities and wrong bone attachments cannot become selectable presets", () => {
  assert.equal(m.compileUserHunterVariants(fixture).variants.length, 2);
  const broken = clone(fixture);
  broken.parts = broken.parts.filter(part => part.id !== "ref-a-head");
  assert.deepEqual(m.compileUserHunterVariants(broken).variants.map(v => v.id), ["ref-b"]);
  const duplicate = clone(fixture);
  duplicate.parts.push(duplicate.parts[0]);
  assert.deepEqual(m.compileUserHunterVariants(duplicate).variants.map(v => v.id), ["ref-b"]);
  const wrongBone = clone(fixture);
  wrongBone.parts.find(part => part.id === "ref-a-head").bone = "handFront";
  assert.deepEqual(m.compileUserHunterVariants(wrongBone).variants.map(v => v.id), ["ref-b"]);
});

test("an accessory collection adds equipment without becoming a selectable body or admitting anatomy", () => {
  const compiled = m.compileUserHunterVariants(fixture);
  assert.deepEqual(compiled.variants.map(item => item.id), ["ref-a", "ref-b"]);
  assert.equal(compiled.accessoryCollections[0].id, "mask-sheet");
  assert.equal(compiled.parts.find(part => part.id === "sheet-mask").slot, "mask");
  assert.strictEqual(m.selectUserHunterVariant(chosen(), "mask-sheet").userVariant.variantId, "ref-a");
  const injected = clone(fixture);
  injected.parts.push({ ...injected.parts[0], id: "sheet-head", variantId: "mask-sheet" });
  assert.ok(!m.compileUserHunterVariants(injected).parts.some(part => part.id === "sheet-head"));
  const locked = clone(fixture);
  locked.parts.find(part => part.id === "sheet-mask").removable = false;
  assert.equal(m.compileUserHunterVariants(locked).accessoryCollections.length, 0);
  const duplicate = clone(fixture);
  duplicate.accessoryCollections.push(duplicate.accessoryCollections[0]);
  assert.ok(!m.compileUserHunterVariants(duplicate).parts.some(part => part.id === "sheet-mask"));
  const unsafe = clone(fixture);
  unsafe.accessoryCollections[0].referenceSrc = "https://invalid.example/mask.png";
  assert.equal(m.compileUserHunterVariants(unsafe).accessoryCollections.length, 0);
});

test("an equipped accessory study and its arsenal links never become anatomy and reject invalid references", () => {
  const raw = clone(fixture);
  raw.accessoryCollections[0].equippedStudySrc = "/assets/user-variants/mask-sheet/equipped-study.png";
  raw.accessoryCollections[0].weaponEntryIds = ["user-mask-sheet-weapon-1"];
  const compiled = m.compileUserHunterVariants(raw);
  assert.equal(compiled.accessoryCollections[0].equippedStudySrc, raw.accessoryCollections[0].equippedStudySrc);
  assert.equal(compiled.variants.length, 2);
  assert.ok(!compiled.parts.some(part => part.src.endsWith("equipped-study.png")));
  assert.ok(Object.isFrozen(compiled.accessoryCollections[0].weaponEntryIds));
  for (const bad of ["/assets/user-variants/../../private.png", "https://invalid.example/study.png"]) {
    const invalid = clone(raw); invalid.accessoryCollections[0].equippedStudySrc = bad;
    assert.equal(m.compileUserHunterVariants(invalid).accessoryCollections.length, 0);
  }
  const duplicate = clone(raw);
  duplicate.accessoryCollections[0].weaponEntryIds.push("user-mask-sheet-weapon-1");
  assert.equal(m.compileUserHunterVariants(duplicate).accessoryCollections.length, 0);
});

test("an independent mask survives the real campaign writer and removes only its equipment layer", () => {
  const save = legacy();
  save.appearance = m.selectUserHunterPart(chosen(), "mask", "sheet-mask");
  assert.equal(m.userHunterVariantParts(save.appearance).find(part => part.slot === "mask").id, "sheet-mask");
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  assert.equal(m.writeSaveWithStatus(save, storage, "independent-mask").persisted, true);
  const loaded = m.loadSave(storage, "independent-mask");
  assert.deepEqual(loaded.appearance.userVariant, save.appearance.userVariant);
  assert.equal(m.userHunterVariantParts(loaded.appearance, false).some(part => part.slot === "mask"), false);
  assert.equal(m.userHunterVariantParts(loaded.appearance, false).filter(part => anatomy.some(([slot]) => slot === part.slot)).length, 15);
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: loaded.appearance, onChange() {} }));
  assert.equal(/Biomask autonome · Planche de biomasks/.test(markup), true, "markup matches /Biomask autonome · Planche de biomasks/");
  assert.equal(/data-user-accessory-references/.test(markup), true, "markup matches /data-user-accessory-references/");
  assert.equal(/\/assets\/user-variants\/mask-sheet\/reference.webp/.test(markup), true, "markup matches /\\/assets\\/user-variants\\/mask-sheet\\/reference.webp/");
  const invalidOverride = m.normalizeUserHunterVariant({ variantId: "ref-a", partOverrides: { torso: "sheet-mask" } });
  assert.deepEqual(invalidOverride.partOverrides, {});
});

test("mount study metadata is available to inspect without entering the biped layers", () => {
  const variant = m.userHunterVariantById("ref-a");
  assert.equal(variant.mountStudy.name, "Monture de référence");
  assert.ok(!m.userHunterVariantParts(chosen()).some(part => part.src === variant.mountStudy.src));
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: chosen(), onChange() {} }));
  assert.equal(/Étude de monture/.test(markup), true, "markup matches /Étude de monture/");
  assert.equal(/src="\/assets\/user-variants\/ref-a\/mount.png"/.test(markup), false, "markup excludes /src=\"\\/assets\\/user-variants\\/ref-a\\/mount.png\"/");
  const unsafe = clone(fixture);
  unsafe.variants[0].mountStudy.src = "/assets/user-variants/../../private.png";
  assert.deepEqual(m.compileUserHunterVariants(unsafe).variants.map(item => item.id), ["ref-b"]);
});

test("extra torso pieces and upper-arm armour detach and persist without replacing the other equipment", () => {
  for (const [slot, bone, z] of [["neck-wrap", "torso", 66], ["chest-accent", "torso", 45], ["cables", "torso", 45],
    ["upper-arm-armor-back", "armBackUpper", 43], ["upper-arm-armor-front", "armFrontUpper", 43]]) {
    const selected = m.selectUserHunterPart(chosen(), slot, `ref-b-${slot}`);
    const extra = m.userHunterVariantParts(selected).find(part => part.slot === slot);
    assert.equal(extra.bone, bone);
    assert.equal(extra.z, z);
    const removed = m.selectUserHunterPart(selected, slot, null);
    assert.equal(m.userHunterVariantParts(removed).some(part => part.slot === slot), false);
    assert.deepEqual(m.userHunterVariantParts(removed), m.userHunterVariantParts(selected).filter(part => part.slot !== slot));
    const save = legacy(); save.appearance = removed;
    const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
      setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
    assert.equal(m.writeSaveWithStatus(save, storage, "torso-accessory").persisted, true);
    assert.equal(m.loadSave(storage, "torso-accessory").appearance.userVariant.partOverrides[slot], null);
    assert.equal(m.userHunterVariantParts(removed).find(part => part.slot === "chest").id, "ref-a-chest");
    assert.equal(m.userHunterVariantParts(removed).find(part => part.slot === "cape").id, "ref-a-cape");
  }
});

test("a head crown follows the head and detaches independently from the mask, dreads and anatomy", () => {
  const selected = m.selectUserHunterPart(chosen(), "head-crown", "ref-b-head-crown");
  const crown = m.userHunterVariantParts(selected).find(part => part.slot === "head-crown");
  assert.equal(crown.id, "ref-b-head-crown");
  assert.equal(crown.bone, "head");
  for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
    const frame = m.solveHunterRig({ pose, phase: .34, facing, speed: 240, extractionProgress: .5 });
    const layers = m.userHunterVariantLayers(selected, frame);
    const crownLayer = layers.find(layer => layer.part.slot === "head-crown");
    for (const slot of ["mask", "dreads", "head"]) {
      assert.deepEqual(crownLayer.matrix, layers.find(layer => layer.part.slot === slot).matrix, `${pose}:${facing}:${slot}`);
    }
  }
  const removed = m.selectUserHunterPart(selected, "head-crown", null);
  assert.deepEqual(m.userHunterVariantParts(removed), m.userHunterVariantParts(selected).filter(part => part.slot !== "head-crown"));
  for (const slot of ["mask", "dreads", "head"]) assert.equal(m.userHunterVariantParts(removed).find(part => part.slot === slot).id, `ref-a-${slot}`);
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  for (const appearance of [selected, removed]) {
    assert.equal(m.writeSaveWithStatus({ ...legacy(), appearance }, storage, "head-crown").persisted, true);
    assert.deepEqual(m.loadSave(storage, "head-crown").appearance.userVariant, appearance.userVariant);
  }
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: selected, onChange() {} }));
  assert.equal(/data-user-part-slot="head-crown"/.test(markup), true, "markup matches /data-user-part-slot=\"head-crown\"/");
  assert.equal(/Couronne et coiffe/.test(markup), true, "markup matches /Couronne et coiffe/");
});

test("a tail follows the pelvis, survives saves and detaches without reducing the fifteen base anatomy segments", () => {
  const selected = m.selectUserHunterPart(chosen(), "tail", "ref-b-tail");
  const tail = m.userHunterVariantParts(selected).find(part => part.slot === "tail");
  assert.equal(tail.bone, "pelvis"); assert.equal(tail.z, 5); assert.equal(tail.removable, true);
  for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
    const layers = m.userHunterVariantLayers(selected, m.solveHunterRig({ pose, phase: .34, facing, speed: 240, extractionProgress: .5 }));
    assert.deepEqual(layers.find(layer => layer.part.slot === "tail").matrix, layers.find(layer => layer.part.slot === "pelvis").matrix);
  }
  const removed = m.selectUserHunterPart(selected, "tail", null);
  assert.deepEqual(m.userHunterVariantParts(removed), m.userHunterVariantParts(selected).filter(part => part.slot !== "tail"));
  assert.equal(m.userHunterVariantParts(removed).filter(part => !part.removable).length, 15);
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  for (const appearance of [selected, removed]) {
    assert.equal(m.writeSaveWithStatus({ ...legacy(), appearance }, storage, "tail").persisted, true);
    assert.deepEqual(m.loadSave(storage, "tail").appearance.userVariant, appearance.userVariant);
  }
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: selected, onChange() {} }));
  assert.equal(/data-user-part-slot="tail"/.test(markup), true, "markup matches /data-user-part-slot=\"tail\"/"); assert.equal(/Queue/.test(markup), true, "markup matches /Queue/");
});

test("facial tendrils follow the head and save independently from the mask, crown, dreads and torso", () => {
  const selected = m.selectUserHunterPart(chosen(), "facial-tendrils", "ref-b-facial-tendrils");
  const part = m.userHunterVariantParts(selected).find(part => part.slot === "facial-tendrils");
  assert.equal(part.bone, "head"); assert.equal(part.z, 65); assert.equal(part.removable, true);
  for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
    const layers = m.userHunterVariantLayers(selected, m.solveHunterRig({ pose, phase: .34, facing, speed: 240, extractionProgress: .5 }));
    assert.deepEqual(layers.find(layer => layer.part.slot === "facial-tendrils").matrix, layers.find(layer => layer.part.slot === "head").matrix);
  }
  const removed = m.selectUserHunterPart(selected, "facial-tendrils", null);
  assert.deepEqual(m.userHunterVariantParts(removed), m.userHunterVariantParts(selected).filter(part => part.slot !== "facial-tendrils"));
  for (const slot of ["mask", "dreads", "head-crown", "torso"]) assert.equal(m.userHunterVariantParts(removed).find(part => part.slot === slot).id, `ref-a-${slot}`);
  assert.equal(m.userHunterVariantParts(removed).filter(part => !part.removable).length, 15);
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
  for (const appearance of [selected, removed]) {
    assert.equal(m.writeSaveWithStatus({ ...legacy(), appearance }, storage, "facial-tendrils").persisted, true);
    assert.deepEqual(m.loadSave(storage, "facial-tendrils").appearance.userVariant, appearance.userVariant);
  }
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: selected, onChange() {} }));
  assert.equal(/data-user-part-slot="facial-tendrils"/.test(markup), true, "markup matches /data-user-part-slot=\"facial-tendrils\"/"); assert.equal(/Appendices faciaux/.test(markup), true, "markup matches /Appendices faciaux/");
});

test("a visible shield and hand-held trophy follow their respective hands without changing the combat loadout", () => {
  for (const [slot, bone, hand] of [["shield", "handBack", "hand-back"], ["held-trophy", "handFront", "hand-front"]]) {
    const before = legacy(), selected = m.selectUserHunterPart(chosen(), slot, `ref-b-${slot}`);
    const part = m.userHunterVariantParts(selected).find(part => part.slot === slot);
    assert.equal(part.bone, bone); assert.equal(part.z, 55); assert.equal(part.removable, true);
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
      const layers = m.userHunterVariantLayers(selected, m.solveHunterRig({ pose, phase: .34, facing, speed: 240, extractionProgress: .5 }));
      assert.deepEqual(layers.find(layer => layer.part.slot === slot).matrix, layers.find(layer => layer.part.slot === hand).matrix);
    }
    const removed = m.selectUserHunterPart(selected, slot, null);
    assert.deepEqual(m.userHunterVariantParts(removed), m.userHunterVariantParts(selected).filter(part => part.slot !== slot));
    assert.equal(m.userHunterVariantParts(removed).filter(part => !part.removable).length, 15);
    const map = new Map(), storage = { getItem: key => map.get(key) ?? null,
      setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
    for (const appearance of [selected, removed]) {
      assert.equal(m.writeSaveWithStatus({ ...before, appearance }, storage, slot).persisted, true);
      const restored = m.loadSave(storage, slot);
      assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
      assert.deepEqual(restored.loadout, before.loadout);
    }
    const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance: selected, onChange() {} }));
    assert.ok(markup.includes(`data-user-part-slot="${slot}"`));
  }
});

test("whole-character selection preserves existing identity controls and weapon choices", () => {
  const before = { ...legacy().appearance, producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca" },
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } } };
  const next = m.selectUserHunterVariant(before, "ref-a");
  assert.equal(next.presetId, "custom");
  assert.deepEqual(next.userVariant, { variantId: "ref-a", partOverrides: {} });
  for (const [key, value] of Object.entries(before)) if (key !== "presetId") assert.deepEqual(next[key], value, key);
  assert.strictEqual(m.selectUserHunterVariant(before, "not-installed"), before);
  const restored = m.selectUserHunterVariant(next, null);
  assert.equal(restored.userVariant, undefined);
  assert.deepEqual(restored.producedArsenalSelections, before.producedArsenalSelections);
  const campaign = m.normalizeSave(legacy());
  const selectedCampaign = m.normalizeSave({ ...campaign,
    appearance: m.selectUserHunterVariant(campaign.appearance, "ref-a") });
  const beforeCampaign = clone(campaign), afterCampaign = clone(selectedCampaign);
  delete beforeCampaign.appearance;
  delete afterCampaign.appearance;
  assert.deepEqual(afterCampaign, beforeCampaign, "a cosmetic preset changes no loadout, unlock, upgrade or other campaign state");
});

test("a replacement changes only its own slot; body removal and cross-slot injection are rejected", () => {
  const original = chosen();
  const replaced = m.selectUserHunterPart(original, "chest", "ref-b-chest");
  assert.equal(replaced.userVariant.variantId, "ref-a");
  assert.deepEqual(m.userHunterVariantParts(replaced).filter(part => part.slot !== "chest"),
    m.userHunterVariantParts(original).filter(part => part.slot !== "chest"));
  assert.equal(m.userHunterVariantParts(replaced).find(part => part.slot === "chest").id, "ref-b-chest");
  assert.strictEqual(m.selectUserHunterPart(original, "head", null), original);
  assert.strictEqual(m.selectUserHunterPart(original, "head", "ref-b-chest"), original);
  const noMask = m.selectUserHunterPart(replaced, "mask", null);
  assert.equal(m.userHunterVariantParts(noMask).some(part => part.slot === "mask"), false);
  assert.equal(m.userHunterVariantParts(noMask).some(part => part.slot === "head"), true);
  assert.equal(m.userHunterVariantParts(m.selectUserHunterPart(noMask, "mask", undefined)).some(part => part.slot === "mask"), true);
  assert.deepEqual(m.selectUserHunterVariant(noMask, "ref-a").userVariant.partOverrides, {});
});

test("real campaign normalizer and durable writer preserve complete selection and removed equipment", () => {
  const save = legacy();
  assert.equal("userVariant" in m.normalizeSave(save).appearance, false);
  save.appearance = m.selectUserHunterPart(m.selectUserHunterPart(chosen(), "chest", "ref-b-chest"), "mask", null);
  const state = new Map(), storage = { getItem: key => state.get(key) ?? null, setItem: (key, value) => state.set(key, value), removeItem: key => state.delete(key) };
  const write = m.writeSaveWithStatus(save, storage, "variants-test");
  assert.equal(write.persisted, true);
  assert.deepEqual(m.loadSave(storage, "variants-test").appearance.userVariant, save.appearance.userVariant);
  const bad = m.normalizeHunterAppearanceV146({ ...save.appearance, userVariant: { variantId: "ref-a",
    partOverrides: { head: null, torso: "ref-b-chest", mask: null, chest: "ref-b-chest", unknown: "ref-b-head" } } });
  assert.deepEqual(bad.userVariant.partOverrides, { mask: null, chest: "ref-b-chest" });
  assert.equal(m.normalizeHunterAppearanceV146({ ...save.appearance, userVariant: { variantId: "missing", partOverrides: {} } }).userVariant, undefined);
  const cleared = m.applyHunterLookChoice(save.appearance, "userVariant", undefined);
  assert.equal(m.normalizeHunterAppearanceV146(cleared).userVariant, undefined, "production callback can disable the preset");
});

test("slot pigments and explicit original colours survive campaign save, wardrobe and outfit share code", () => {
  const save = legacy();
  save.appearance = m.selectUserHunterPart(chosen(), "chest", "ref-b-chest");
  save.appearance = m.selectUserHunterSlotColors(save.appearance, "chest", { primary: "#1144aa", secondary: "#221100", accent: "#dcc796" });
  save.appearance = m.selectUserHunterSlotColors(save.appearance, "head-crown", null);
  save.appearance = m.selectUserHunterSlotColors(save.appearance, "tail", { primary: "#557733", secondary: null, accent: null });
  const marker = clone(save.appearance.userVariant);
  save.customizationV146 = m.saveOutfitV146(m.emptyCustomizationV146(), 0, "Pigments de collection", save.appearance, "2026-12-07T10:00:00Z");
  const state = new Map(), storage = { getItem: key => state.get(key) ?? null,
    setItem: (key, value) => state.set(key, value), removeItem: key => state.delete(key) };
  assert.equal(m.writeSaveWithStatus(save, storage, "collection-colours").persisted, true);
  const loaded = m.loadSave(storage, "collection-colours");
  assert.deepEqual(loaded.appearance.userVariant, marker);
  assert.deepEqual(loaded.customizationV146.outfits[0].appearance.userVariant, marker);
  const share = m.decodeOutfitShareCodeV146(m.encodeOutfitShareCodeV146(save.appearance), m.normalizeHunterAppearanceV146, []);
  assert.equal(share.ok, true);
  assert.deepEqual(share.appearance.userVariant, marker);
  assert.equal(share.appearance.userVariant.slotColors["head-crown"], null);
  assert.equal(save.appearance.userVariant.partOverrides.chest, "ref-b-chest");
});

test("actual appearance normalizer rejects injected slot colours and material finishes without erasing valid pigments", () => {
  const normalized = m.normalizeHunterAppearanceV146({ ...chosen(), userVariant: { ...chosen().userVariant, slotColors: {
    mask: null, "head-crown": { primary: "#ace", secondary: "#112233", finish: "gold" },
    arbitrary: { primary: "#ffffff" }, torso: { primary: "url(https://invalid)" },
  } } });
  assert.deepEqual(normalized.userVariant.slotColors, { mask: null,
    "head-crown": { primary: "#aaccee", secondary: "#112233", accent: null } });
});

test("kneepads, gloves, dorsal support and loincloth remain independent removable equipment on their own joints", () => {
  let appearance = chosen();
  for (const [slot, bone] of [["knee-back", "legBackLower"], ["knee-front", "legFrontLower"], ["backpack", "torso"],
    ["loincloth", "pelvis"], ["glove-back", "handBack"], ["glove-front", "handFront"], ["hip-clothing", "pelvis"],
    ["thigh-clothing-back", "legBackUpper"], ["thigh-clothing-front", "legFrontUpper"],
    ["shin-clothing-back", "legBackLower"], ["shin-clothing-front", "legFrontLower"]]) {
    appearance = m.selectUserHunterPart(appearance, slot, `ref-b-${slot}`);
    assert.equal(m.userHunterVariantParts(appearance).find(part => part.slot === slot).bone, bone);
  }
  appearance = m.selectUserHunterPart(appearance, "knee-back", null);
  const saved = m.normalizeSave({ ...legacy(), appearance }).appearance;
  const parts = m.userHunterVariantParts(saved);
  assert.equal(parts.some(part => part.slot === "knee-back"), false);
  assert.equal(parts.find(part => part.slot === "knee-front").id, "ref-b-knee-front");
  assert.equal(parts.find(part => part.slot === "backpack").id, "ref-b-backpack");
  assert.equal(parts.find(part => part.slot === "loincloth").id, "ref-b-loincloth");
  assert.equal(m.userHunterVariantParts(m.selectUserHunterPart(saved, "loincloth", null)).some(part => part.slot === "loincloth"), false);
  const withoutGlove = m.userHunterVariantParts(m.selectUserHunterPart(saved, "glove-front", null));
  assert.equal(withoutGlove.some(part => part.slot === "glove-front"), false);
  assert.equal(withoutGlove.some(part => part.slot === "hand-front"), true);
  for (const slot of ["hip-clothing", "thigh-clothing-back", "thigh-clothing-front", "shin-clothing-back", "shin-clothing-front"]) {
    assert.equal(parts.find(part => part.slot === slot).id, `ref-b-${slot}`);
    assert.equal(m.userHunterVariantParts(m.selectUserHunterPart(saved, slot, null)).some(part => part.slot === slot), false);
  }
  assert.equal(parts.filter(part => anatomy.some(([slot]) => slot === part.slot)).length, 15);
});

test("source bind pose reconstructs exactly; retargeted weapon grip moves with the new hand", () => {
  const appearance = chosen(), bind = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
  for (const layer of m.userHunterVariantLayers(appearance, bind)) {
    for (const [key, expected] of Object.entries({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })) assert.ok(Math.abs(layer.matrix[key] - expected) < 1e-8, `${layer.part.id}.${key}`);
  }
  const frame = m.solveHunterRig({ pose: "run", phase: .34, facing: -1, speed: 240, worldX: 250, worldY: 100, scale: .6 });
  const retargeted = m.retargetUserHunterRigFrame(appearance, frame);
  assert.strictEqual(m.retargetUserHunterRigFrame(appearance, retargeted), retargeted, "no double retarget in shot path");
  assert.notDeepEqual(retargeted.anchors.handGrip, frame.anchors.handGrip);
  const oldRegistration = m.relativeBoneMatrix(retargeted, bind, "handFront");
  const mountedGrip = m.transformPoint(oldRegistration, { x: 218, y: 229 });
  assert.ok(Math.hypot(mountedGrip.x - retargeted.anchors.handGrip.x, mountedGrip.y - retargeted.anchors.handGrip.y) < 1e-8);
});

test("DOM and Canvas use identical parts, order, affine matrices and native placements through six poses", () => {
  const appearance = m.selectUserHunterPart(m.selectUserHunterPart(chosen(), "chest", "ref-b-chest"), "mask", "sheet-mask");
  for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
    const frame = m.solveHunterRig({ pose, facing, phase: .34, speed: 240, verticalVelocity: 0, extractionProgress: 0, recoil: 0 });
    const layers = m.userHunterVariantLayers(appearance, frame, true);
    const drawn = [], transforms = [];
    const context = { save() {}, restore() {}, transform(...values) { transforms.push(values); }, drawImage(...args) { drawn.push(args); } };
    for (const layer of layers) {
      assert.equal(m.drawUserHunterVariantLayer(context, { id: layer.part.id }, layer), true);
      assert.deepEqual(transforms.at(-1), [layer.matrix.a, layer.matrix.b, layer.matrix.c, layer.matrix.d, layer.matrix.e, layer.matrix.f]);
      assert.deepEqual(drawn.at(-1).slice(1), Object.values(layer.part.placement));
    }
    const markup = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, armorId: "hunter", weaponIds: [], gearIds: [],
      pose, facing, phase: .34, speed: 240, size: 256, maskWorn: true }));
    assert.equal(/data-user-variant="ref-a"/.test(markup), true, "markup matches /data-user-variant=\"ref-a\"/");
    assert.equal([...markup.matchAll(/data-rig-slot="user-variant-/g)].length, layers.length);
    for (const layer of layers) {
      assert.ok(markup.includes(`src="${layer.part.src}"`), layer.part.id);
      const wrapper = markup.match(new RegExp(`<span[^>]*data-rig-placement="user-variant-${layer.part.slot}"[^>]*>`));
      assert.ok(wrapper, layer.part.slot);
      const css = wrapper[0].match(/transform:translate\(([-.\d]+)%, ([-.\d]+)%\) matrix\(([-.\d, ]+)\)/);
      assert.ok(css, wrapper[0]);
      const [a, b, c, d] = css[3].split(",").map(Number);
      for (const [key, actual] of Object.entries({ a, b, c, d, e: Number(css[1]) * 2.56, f: Number(css[2]) * 3.84 })) {
        assert.ok(Math.abs(actual - layer.matrix[key]) < .000003, `${pose}:${facing}:${layer.part.slot}.${key}`);
      }
    }
    assert.equal(/data-rig-slot="(?:body-|armor-|dread-|gauntlet-|mask-jungle)/.test(markup), false, "markup excludes /data-rig-slot=\"(?:body-|armor-|dread-|gauntlet-|mask-jungle)/");
    assert.equal(/(?:matrix|left|top|width|height)[^"<]*(?:NaN|Infinity)/.test(markup), false, "markup excludes /(?:matrix|left|top|width|height)[^\"<]*(?:NaN|Infinity)/");
  }
});

test("the real Homeworld actor keeps the selected parts, removable mask and equipped native weapons", () => {
  const appearance = { ...m.selectUserHunterPart(m.selectUserHunterPart(chosen(), "chest", "ref-b-chest"), "mask", null),
    producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca" } };
  const markup = renderToStaticMarkup(createElement(m.HomeworldModularHunter, { appearance,
    morphId: appearance.bodyMorphId, dreadStyleId: appearance.dreadStyleId, showArmor: true, armorId: "hunter",
    weaponIds: ["wristblades", "rifle"], gearIds: [], speed: 240, motionPhase: .34 }));
  assert.equal(/data-modular-status="user-variant-rig"/.test(markup), true, "markup matches /data-modular-status=\"user-variant-rig\"/");
  assert.equal(/data-user-variant="ref-a"/.test(markup), true, "markup matches /data-user-variant=\"ref-a\"/");
  assert.equal(/data-pose="run"/.test(markup), true, "markup matches /data-pose=\"run\"/");
  assert.equal(/src="\/assets\/user-variants\/ref-b\/chest.png"/.test(markup), true, "markup matches /src=\"\\/assets\\/user-variants\\/ref-b\\/chest.png\"/");
  assert.equal(/data-rig-slot="user-variant-mask"/.test(markup), false, "markup excludes /data-rig-slot=\"user-variant-mask\"/");
  assert.equal(/data-rig-slot="user-variant-head"/.test(markup), true, "markup matches /data-rig-slot=\"user-variant-head\"/");
  assert.equal(/data-rig-slot="produced-weapon-rifle"/.test(markup), true, "markup matches /data-rig-slot=\"produced-weapon-rifle\"/");
  assert.equal(/data-homeworld-body-part=/.test(markup), false, "the historical Homeworld body is not drawn underneath");
  const legacyMarkup = renderToStaticMarkup(createElement(m.HomeworldModularHunter, { appearance: legacy().appearance,
    morphId: "classic", dreadStyleId: "classic", showArmor: true }));
  assert.equal(/data-modular-status="static-bitmap-composition"/.test(legacyMarkup), true, "legacyMarkup matches /data-modular-status=\"static-bitmap-composition\"/");
  assert.equal(/data-homeworld-body-part="torso"/.test(legacyMarkup), true, "legacyMarkup matches /data-homeworld-body-part=\"torso\"/");
});

test("Homeworld ground placement uses the selected anatomy with one scale instead of the hidden legacy morph", () => {
  const appearance = chosen(), placement = m.userHunterVariantGroundPlacement(appearance, 100);
  const otherMorph = m.userHunterVariantGroundPlacement({ ...appearance, bodyMorphId: "super" }, 100);
  assert.deepEqual(otherMorph, placement);
  const scale = placement.width / 256;
  assert.ok(Math.abs(placement.height / 384 - scale) < 1e-8, "the native aspect ratio is preserved");
  // Synthetic anatomy fills [40,20,176,346], therefore feet touch y=366.
  assert.ok(Math.abs(placement.top + 366 * scale) < 1e-8);
  assert.ok(Math.abs(346 * scale - 100) < 1e-8);
  assert.equal(m.userHunterVariantGroundPlacement(legacy().appearance), null);
  assert.equal(m.userHunterVariantGroundPlacement(appearance, 0), null);
});

test("the actual DOM retains a produced rifle and paired wristblades on a modular character", () => {
  const appearance = { ...chosen(), producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca", wristblades: "alpha-wrist-blades" } };
  for (const facing of [-1, 1]) {
    const markup = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, armorId: "hunter",
      weaponIds: ["wristblades", "rifle"], gearIds: [], facing, aiming: true, bladesExtended: true }));
    assert.equal(/data-rig-slot="produced-weapon-rifle"/.test(markup), true, "markup matches /data-rig-slot=\"produced-weapon-rifle\"/");
    assert.equal(/data-rig-slot="produced-wristblades-alpha-wrist-blade-long-r3"/.test(markup), true, "markup matches /data-rig-slot=\"produced-wristblades-alpha-wrist-blade-long-r3\"/");
    assert.equal(/data-rig-slot="produced-wristblades-alpha-wrist-blade-short"/.test(markup), true, "markup matches /data-rig-slot=\"produced-wristblades-alpha-wrist-blade-short\"/");
    assert.equal(/data-rig-slot="blade-housing"/.test(markup), false, "the modular bracer is not doubled by the legacy housing");
    assert.equal([...markup.matchAll(/data-rig-slot="user-variant-/g)].length, fixture.variants[0].defaultPartIds.length);
  }
});

test("mask inspection removes only the independent mask, and the original source is available for comparison", () => {
  const appearance = chosen();
  const visible = m.userHunterVariantParts(appearance, false);
  assert.equal(visible.length, m.userHunterVariantParts(appearance, true).length - 1);
  assert.equal(visible.some(part => part.slot === "head"), true);
  const markup = renderToStaticMarkup(createElement(m.UserHunterVariants, { appearance, onChange() {} }));
  assert.equal(/Référence d’origine/.test(markup), true, "markup matches /Référence d’origine/");
  assert.equal(/data-user-part-slot="chest"/.test(markup), true, "markup matches /data-user-part-slot=\"chest\"/");
  assert.equal(/data-user-variant-reset/.test(markup), true, "markup matches /data-user-variant-reset/");
  const legacyUnmasked = { ...appearance, biomaskId: null };
  const defaults = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: legacyUnmasked,
    armorId: "hunter", weaponIds: [], gearIds: [] }));
  assert.equal(/data-rig-slot="user-variant-mask"/.test(defaults), true, "the complete preset wears its own mask despite a legacy unmasked setting");
  const explicitOff = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: legacyUnmasked,
    armorId: "hunter", weaponIds: [], gearIds: [], maskWorn: false }));
  assert.equal(/data-rig-slot="user-variant-mask"/.test(explicitOff), false, "diegetic inspection still removes the new mask");
  assert.equal(legacyUnmasked.biomaskId, null, "the historical mask selection is not overwritten");
});

const gameSource = await readFile(root + "app/game/GameClient.tsx", "utf8");
const gameAst = ts.createSourceFile("GameClient.tsx", gameSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const gameNodes = [];
function collectGameNodes(node) { gameNodes.push(node); ts.forEachChild(node, collectGameNodes); }
collectGameNodes(gameAst);
const evaluateGameExpression = (expression, scope) => runInNewContext(ts.transpileModule(`(${expression})`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText, { hunterAppearanceHasMask: m.hunterAppearanceHasMask, ...scope }, { displayErrors: false });

test("the actual GameClient previews, mask controls and restored inspection state use the selected native mask", () => {
  const controls = gameNodes.filter(node => (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node))
    && ["HunterRigPreview", "BiomaskInspectionPreviewV1", "RigStateControls"].includes(node.tagName.getText(gameAst))).flatMap(node => {
    const name = node.tagName.getText(gameAst) === "RigStateControls" ? "maskAvailable" : "maskWorn";
    const attribute = node.attributes.properties.find(prop => ts.isJsxAttribute(prop) && prop.name.getText(gameAst) === name);
    return attribute ? [{ name, expression: attribute.initializer.expression.getText(gameAst) }] : [];
  });
  assert.equal(controls.length, 4, "the armory and customization each have a preview and a mask control");
  const inspectionAttributes = gameNodes.filter(node => ts.isJsxAttribute(node)
    && node.name.getText(gameAst) === "onInspectMask"
    && ["HunterPieceForgeV146", "HunterLookBasics"].includes(node.parent.parent.tagName.getText(gameAst)));
  assert.equal(inspectionAttributes.length, 2, "the native piece forge and mask selector each own an inspection callback");
  const inspections = inspectionAttributes.map(attribute => attribute.initializer.expression);
  assert.ok(inspections.every(ts.isArrowFunction));
  const allResets = gameNodes.filter(node => ts.isCallExpression(node) && node.expression.getText(gameAst) === "setPreviewMaskWorn")
    .map(node => node.arguments[0]).filter(node => !ts.isArrowFunction(node)
      && node.kind !== ts.SyntaxKind.FalseKeyword && node.kind !== ts.SyntaxKind.TrueKeyword);
  const inspectionResets = allResets.filter(node => inspections.some(inspection => node.pos >= inspection.pos && node.end <= inspection.end));
  const resets = allResets.filter(node => !inspectionResets.includes(node));
  assert.equal(resets.length, 6, "all confirmed appearance and loadout resets remain covered");
  assert.equal(inspectionResets.length, 2, "both preview-only inspection entrypoints follow the selected mask once");
  assert.equal(allResets.length, 8, "six confirmed resets and two explicit inspections are covered");
  const native = { ...chosen(), biomaskId: null };
  const removed = { ...m.selectUserHunterPart(chosen(), "mask", null), biomaskId: "jungle" };
  for (const [appearance, expected] of [[native, true], [removed, false],
    [{ ...legacy().appearance, biomaskId: "jungle" }, true], [{ ...legacy().appearance, biomaskId: null }, false]]) {
    const scope = { appearance, save: { appearance }, persisted: { appearance }, saveRef: { current: { appearance } }, draftAppearanceV146: null };
    for (const control of controls) for (const previewMaskWorn of [false, true]) {
      assert.equal(evaluateGameExpression(control.expression, { ...scope, previewMaskWorn }),
        expected && (control.name === "maskAvailable" || previewMaskWorn), control.expression);
    }
    for (const reset of resets) assert.equal(evaluateGameExpression(reset.getText(gameAst), scope), expected, reset.getText(gameAst));
    for (const inspection of inspections) for (const previousView of ["rear", "left", "right"]) {
      const maskStates = [];
      const views = [];
      const bareStates = [], aimingStates = [];
      const inspect = evaluateGameExpression(inspection.getText(gameAst), {
        setPreviewMaskWorn(value) { maskStates.push(value); },
        setPreviewBiomaskInspectionV1(value) { bareStates.push(value); },
        setPreviewAiming(value) { aimingStates.push(value); },
        setPreviewViewV180(update) { views.push(update(previousView)); },
      });
      inspect(appearance);
      assert.deepEqual(maskStates, [expected], "inspection uses the equipped native or modular mask");
      assert.deepEqual(bareStates, [true], "inspection enables the anatomical preview");
      assert.deepEqual(aimingStates, [false], "inspection releases the weapon pose");
      assert.deepEqual(views, [previousView === "rear" ? "right" : previousView],
        "inspection leaves either profile intact and brings only the rear view to the mask");
    }
  }
  for (const [index, control] of controls.entries()) {
    assert.equal(evaluateGameExpression(control.expression, { save: { appearance: removed },
      draftAppearanceV146: native, previewMaskWorn: true }), index >= 2, "customization uses the draft; the armory uses the saved appearance");
  }
});

test("the actual GameClient confirmation wears a new native mask and removes it only after a successful appearance write", () => {
  const declaration = gameNodes.find(node => ts.isVariableDeclaration(node) && node.name.getText(gameAst) === "confirmHunterLook");
  assert.ok(declaration);
  const callback = declaration.initializer.arguments[0].getText(gameAst);
  const saveRef = { current: { ...legacy(), appearance: { ...legacy().appearance, biomaskId: null } } };
  const maskStates = [];
  let canWrite = true;
  const confirm = evaluateGameExpression(callback, {
    saveRef, applyHunterLookChoice: m.applyHunterLookChoice,
    commitCustomizationV146(apply) { if (!canWrite) return false; saveRef.current = apply(saveRef.current); return true; },
    setSelectedCatalogueEntryId() {}, setPreviewMaskWorn(value) { maskStates.push(value); },
    equipBiomask() { throw new Error("native variants do not change the historical mask"); },
    updateAppearance() { throw new Error("native variants do not change the historical skin"); },
  });
  const native = m.selectUserHunterVariant(saveRef.current.appearance, "ref-a");
  confirm(native, "userVariant");
  assert.deepEqual(maskStates, [true]);
  assert.equal(saveRef.current.appearance.biomaskId, null);
  const removed = m.selectUserHunterPart(saveRef.current.appearance, "mask", null);
  canWrite = false;
  confirm(removed, "userVariant");
  assert.deepEqual(maskStates, [true], "a refused write does not announce a changed mask");
  assert.equal(m.hunterAppearanceHasMask(saveRef.current.appearance), true);
  canWrite = true;
  confirm(removed, "userVariant");
  assert.deepEqual(maskStates, [true, false]);
  assert.equal(m.hunterAppearanceHasMask(saveRef.current.appearance), false);
});

const huntSource = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", huntSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["selectedHandWeapon", "readyHuntOfficialEquipmentV258", "huntLasershotHandReadyV258", "requiredUserHunterPartsV258", "queueUserHunterVariantRuntime", "hunterAppearanceForLoadedVariant", "hunterInitialMaskState", "hunterBiomaskWornV1", "currentHuntSuspensionV271", "currentHuntCarcassCarryV278", "currentFieldTrophyVictoryV282", "huntBiomaskDamageSourceV5", "drawUserHunterInHunt", "hunterWeaponProjectileOrigin"];
const extracted = names.map(name => ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name).getText(ast));
const nativeCode = ts.transpileModule(extracted.join("\n"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const bindFrame = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const calls = [];
const runtime = runInNewContext(`${nativeCode}\n({ ${names.join(",")} })`, { ...m, HUNTER_BIND_FRAME: bindFrame,
  clamp: (v, min, max) => Math.max(min, Math.min(max, v)), currentHuntFieldWorkV112: () => null,
  drawHunterHandWeapon: (_c, _s, _l, _a, _f, _h, side = "front") => calls.push(`hand-weapon-${side}`),
  drawHunterBeltLoadout: () => calls.push("gear"),
  drawHunterWristCannon: () => calls.push("wrist-cannon"), drawProducedArsenalLayer: (_c, _a, v) => calls.push(v.id),
  drawHunterWeaponMechanisms() {}, // This anatomy fixture equips no independent mechanisms.
  drawRegisteredLayer: () => calls.push("legacy-functional-weapon"),
}, { displayErrors: false });

test("a new hunt follows the selected mask even when the underlying historical hunter was unmasked", () => {
  const appearance = { ...chosen(), biomaskId: null };
  assert.equal(runtime.hunterInitialMaskState(appearance), true);
  const removed = m.selectUserHunterPart({ ...appearance, biomaskId: "jungle" }, "mask", null);
  assert.equal(runtime.hunterInitialMaskState(removed), false, "explicitly removed custom mask stays off in a new scene");
  assert.equal(runtime.hunterInitialMaskState({ ...legacy().appearance, biomaskId: null }), false);
  assert.equal(runtime.hunterInitialMaskState({ ...legacy().appearance, biomaskId: "jungle" }), true);
  assert.equal(appearance.biomaskId, null, "the historical mask choice is not rewritten");
});

test("mission loads the equipped components only, rejects empty images and falls back without drawing partial anatomy", () => {
  const appearance = chosen(), bank = { hunterUserVariants: {}, hunterProducedArsenal: {} }, requests = [];
  runtime.queueUserHunterVariantRuntime(appearance, bank, (path, assign) => requests.push({ path, assign }));
  assert.equal(requests.length, fixture.variants[0].defaultPartIds.length);
  assert.ok(requests.every(request => request.path.includes("ref-a")));
  for (const request of requests) request.assign({ naturalWidth: 200, naturalHeight: 300, src: request.path });
  requests[0].assign({ naturalWidth: 0, naturalHeight: 0 });
  const state = { elapsed: 0, paused: false, phase: "hunt", player: { maskOn: true, bladeExtension: 1, activeWeaponSlot: 0 } }, loadout = { weaponIds: [], gearIds: [] };
  const context = { save() {}, restore() {}, transform() {}, drawImage() { throw new Error("must not draw a partial character"); } };
  assert.equal(runtime.drawUserHunterInHunt(context, state, loadout, appearance, bank, bindFrame, 1, false), false);
  requests[0].assign({ naturalWidth: 200, naturalHeight: 300, src: requests[0].path });
  const draws = [];
  context.drawImage = image => draws.push(image.src);
  calls.length = 0;
  assert.equal(runtime.drawUserHunterInHunt(context, state, loadout, appearance, bank, bindFrame, 1, false), true);
  assert.equal(draws.length, fixture.variants[0].defaultPartIds.length);
  assert.equal(draws.filter(src => src === "/assets/user-variants/ref-a/head.png").length, 1, "one real head painter");
  assert.deepEqual(calls, ["hand-weapon-back", "wrist-cannon", "hand-weapon-front", "gear"]);
});

test("a failed component restores the legacy body and shot anchors together without rewriting the saved selection", () => {
  const appearance = { ...chosen(), producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca" } };
  const bank = { hunterUserVariants: {}, hunterProducedArsenal: {} };
  const fallback = runtime.hunterAppearanceForLoadedVariant(appearance, bank);
  assert.equal(fallback.userVariant, undefined);
  assert.equal(appearance.userVariant.variantId, "ref-a");
  assert.deepEqual(fallback.producedArsenalSelections, appearance.producedArsenalSelections);
  const frame = m.solveHunterRig({ pose: "run", phase: .3, facing: -1, handAimAngle: 2.8, aimAngle: 2.8, scale: .5 });
  const legacyAppearance = { ...appearance };
  delete legacyAppearance.userVariant;
  const expected = runtime.hunterWeaponProjectileOrigin(frame, "rifle", 2.8, legacyAppearance);
  const actual = runtime.hunterWeaponProjectileOrigin(frame, "rifle", 2.8, fallback);
  assert.deepEqual(actual, expected);
  assert.notDeepEqual(actual, runtime.hunterWeaponProjectileOrigin(frame, "rifle", 2.8, appearance));
  for (const part of m.userHunterVariantParts(appearance)) bank.hunterUserVariants[part.id] = { naturalWidth: 100, naturalHeight: 100 };
  assert.strictEqual(runtime.hunterAppearanceForLoadedVariant(appearance, bank), appearance);
});

test("produced firearm launch point uses the very same retargeted hand as the model", () => {
  const appearance = { ...chosen(), producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca" } };
  const frame = m.solveHunterRig({ pose: "idle", facing: -1, phase: .2, handAimAngle: 2.8, aimAngle: 2.8, scale: .5 });
  const target = m.retargetUserHunterRigFrame(appearance, frame);
  const visual = m.producedArsenalVisualFor(appearance, "rifle");
  const hand = m.relativeBoneMatrix(target, bindFrame, "handFront");
  const expected = m.producedArsenalMuzzlePoint(visual, m.multiplyAffine(hand,
    m.producedArsenalAimRegistration(hand, 2.8, visual.registration.rigPivot)));
  const actual = runtime.hunterWeaponProjectileOrigin(frame, "rifle", 2.8, appearance);
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-8);
});

test("an underlying legacy body morph cannot shift the custom character's wrist weapons or muzzle", () => {
  const selected = { ...chosen(), producedArsenalSelections: {
    wristblades: "alpha-wrist-blades", "wrist-cannon": "assassin-wrist-cannon-neca" } };
  const cannon = m.modularWeaponKit("assassin-wrist-cannon-neca");
  assert.ok(cannon, "the selected native wrist cannon now renders its articulated components");
  assert.deepEqual(cannon.parts.map(part => part.id), ["mount-base", "support-arm", "cannon"]);
  const expectedSlots = ["produced-wristblades-alpha-wrist-blade-long-r3", "produced-wristblades-alpha-wrist-blade-short",
    ...cannon.parts.map(part => `produced-wrist-cannon-${part.id}`)].sort();
  let baseline, baselineMuzzle;
  for (const bodyMorphId of ["classic", "super", "feral", "young", "elder"]) {
    const appearance = { ...selected, bodyMorphId };
    const markup = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, armorId: "hunter",
      weaponIds: ["wristblades", "wrist-cannon"], gearIds: [], aiming: true, bladesExtended: true, aimAngle: .3 }));
    const placements = [...markup.matchAll(/<span[^>]*data-rig-placement="(produced-wrist(?:-cannon(?:-[^"]+)?|blades-[^"]+))"[^>]*>/g)];
    assert.deepEqual(placements.map(match => match[1]).sort(), expectedSlots,
      "both native blades and all three native cannon parts remain attached");
    for (const part of cannon.parts) assert.ok(markup.includes(part.src), part.src);
    const transforms = placements.map(match => match[0]);
    if (baseline) assert.deepEqual(transforms, baseline, bodyMorphId);
    else baseline = transforms;
    const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: .3, wristAimAngle: .3 });
    const muzzle = runtime.hunterWeaponProjectileOrigin(frame, "wrist-cannon", .3, appearance);
    if (baselineMuzzle) assert.deepEqual(muzzle, baselineMuzzle, bodyMorphId);
    else baselineMuzzle = muzzle;
    assert.equal(appearance.bodyMorphId, bodyMorphId, "the historical selection is preserved");
  }
});

test("the native trophy guard releases custom rendering after a deposit or a foreign source", () => {
  const appearance = chosen(), bank = { hunterUserVariants: {}, hunterProducedArsenal: {} }, requests = [];
  runtime.queueUserHunterVariantRuntime(appearance, bank, (path, assign) => requests.push({ path, assign }));
  for (const request of requests) request.assign({ naturalWidth: 200, naturalHeight: 300, src: request.path });
  const item = { id: "jungle-vey:0:source:tooth", sourceId: "jungle-vey:0:source", speciesId: "hell-hound-stalker", partId: "tooth" };
  const state = { elapsed: 0, paused: false, player: { maskOn: true, bladeExtension: 1, activeWeaponSlot: 0 }, phase: "hunt",
    huntRites: { ...m.createRitesOfHuntV77("jungle-vey:0", "jungle-vey"), specimensV112: [item] },
    fieldTrophyVictoryV282: { specimenId: item.id, sourceId: item.sourceId, speciesId: item.speciesId, partId: item.partId } };
  const draws = [], context = { save() {}, restore() {}, transform() {}, drawImage(image) { draws.push(image.src); } };
  const draw = () => {
    calls.length = 0; draws.length = 0;
    const before = clone(state);
    assert.equal(runtime.drawUserHunterInHunt(context, state, { weaponIds: [], gearIds: [] }, appearance, bank, bindFrame, 1, false), true);
    assert.deepEqual(state, before, "Drawing may not alter the actual possession guard");
  };
  assert.equal(runtime.currentFieldTrophyVictoryV282(state), state.fieldTrophyVictoryV282);
  // This VM tests component loading and the real possession guard. Drawing an
  // active trophy belongs to the native field recipes; it is not replaced here
  // by a fake drawFieldVictoryTrophyV282 or a guard that always returns null.
  assert.equal(runtime.currentFieldTrophyVictoryV282(state, { ...state.player }), null,
    "The receipt belongs to the actual controlled hunter");
  state.huntRites.stashedSpecimensV112 = [{ specimenId: item.id }];
  assert.equal(runtime.currentFieldTrophyVictoryV282(state), null, "A deposited specimen is no longer carried");
  draw();
  assert.deepEqual(calls, ["hand-weapon-back", "wrist-cannon", "hand-weapon-front", "gear"]);
  assert.ok(draws.some(path => path.endsWith("/shield.png")) && draws.some(path => path.endsWith("/held-trophy.png")));
  state.huntRites.stashedSpecimensV112 = [];
  state.fieldTrophyVictoryV282.sourceId = "jungle-vey:0:another-source";
  assert.equal(runtime.currentFieldTrophyVictoryV282(state), null, "A different source cannot reserve these hands");
  draw();
  assert.deepEqual(calls, ["hand-weapon-back", "wrist-cannon", "hand-weapon-front", "gear"]);
});
