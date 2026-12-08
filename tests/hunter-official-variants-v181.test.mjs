import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const entry = `
export * from "./app/game/hunterOfficialVariantsV181.ts";
export { normalizeSave, defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";
`;
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", target: "es2022",
  loader: { ".json": "json" }, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V181 official media inventory includes publisher sources, film and NECA, and has no duplicate id", () => {
  const items = api.HUNTER_OFFICIAL_VARIANTS_V181;
  assert(items.length >= 220);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert(items.length >= 350, 'historical V183 catalog entries must survive newer additions');
  const media = new Set(items.map(item => item.media));
  assert(media.has("jeu")); assert(media.has("figurine")); assert(media.has("film"));
  const sourceKinds = new Set(items.map(item => item.sourceLevel));
  assert(sourceKinds.has("editeur-ou-fabricant"));
  assert(sourceKinds.has("catalogue-secondaire"));
  for (const item of items) {
    assert(api.HUNTER_OFFICIAL_SLOTS_V181.includes(item.slot), item.id);
    assert(/^https:\/\//.test(item.sourceUrl), item.id);
    assert(item.label.length >= 3);
    assert(["reuse-module", "teinte-interpretee", "etude-materiau-local", "reference-a-illustrer"].includes(item.integration));
    assert(item.integration !== "reuse-module" || item.native, item.id);
    assert(item.integration !== "teinte-interpretee" || /^#[0-9a-f]{6}$/i.test(item.tint?.hex ?? ""), item.id);
    assert(!item.native || item.integration === "reuse-module");
    assert(!item.tint || item.integration === "teinte-interpretee");
    assert(!item.material || item.integration === "etude-materiau-local");
  }
});

test("V181 catalog indexes source regions and modules without overwriting legacy option ids", () => {
  const all = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const count = slot => api.officialVariantsOfSlotV181(slot).length;
  assert(count("biomask") >= 45);
  assert(count("predlocks") >= 12);
  assert(count("armure-piece") >= 25);
  assert(count("dos") >= 8);
  assert(count("prosthetique") >= 3);
  assert(count("masque-teinte") >= 10);
  assert.equal(all.filter(x => x.integration === "etude-materiau-local").length, 15);
  assert(all.some(v => /tank/i.test(v.label) && v.slot === "predlocks"));
  assert(all.some(v => /jotun/i.test(v.label) && v.slot === "prosthetique"));
  assert(all.some(v => /lord/i.test(v.label) && v.slot === "biomask"));
  assert.equal(api.officialVariantByIdV181("__invalid__"), null);
});

test("V181 existing mask can be worn, without claiming official bitmap fidelity", () => {
  const item = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "biomask" && v.native?.value === "wolf");
  assert(item);
  const old = api.defaultSave().appearance;
  const next = api.applyHunterOfficialVariantV181(old, item.id);
  assert.equal(next.biomaskId, "wolf");
  assert.equal(next.presetId, "custom");
  assert.equal(next.officialSelectionsV181.biomask, item.id);
  assert.equal(item.integration, "reuse-module");
  assert.deepEqual(old.officialSelectionsV181, undefined);
});

test("V181 palette studies tint the correct visible piece while preserving fine custom colors", () => {
  const original = {
    ...api.defaultSave().appearance,
    piecesV146: {
      biomask: { primary: "#aabbcc", secondary: "#ddeeaa", accent: "#223344", light: null },
      chest: { primary: "#777777", secondary: "#eeeeee", accent: null, light: null },
      shoulder: { primary: "#aaaaaa", secondary: null, accent: null, light: null },
    },
  };
  const mask = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "masque-teinte" && v.label === "Gold");
  const armor = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "armure-teinte" && v.label === "Obsidian");
  assert(mask && armor);
  const maskOut = api.applyHunterOfficialVariantV181(original, mask.id);
  assert.equal(maskOut.chromaticsV113.maskHex, mask.tint.hex);
  assert.equal(maskOut.piecesV146.biomask.primary, mask.tint.hex);
  assert.equal(maskOut.piecesV146.biomask.secondary, "#ddeeaa");
  assert.equal(maskOut.piecesV146.chest.primary, "#777777");
  const armorOut = api.applyHunterOfficialVariantV181(maskOut, armor.id);
  assert.equal(armorOut.chromaticsV113.armorHex, armor.tint.hex);
  assert.equal(armorOut.piecesV146.chest.primary, armor.tint.hex);
  assert.equal(armorOut.piecesV146.shoulder.primary, armor.tint.hex);
  assert.equal(armorOut.piecesV146.chest.secondary, "#eeeeee");
  assert.equal(armorOut.piecesV146.biomask.primary, mask.tint.hex);
  assert.equal(original.piecesV146.shoulder.primary, "#aaaaaa");
});

test("V181 reuses V132 biomask study only on allowed Alpha/Samurai, not on unrelated hunters", () => {
  const study = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "masque-teinte" && v.label === "Nova");
  const ogre = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "masque-teinte" && v.label === "Ogre");
  assert.equal(study.integration, "etude-materiau-local");
  assert.equal(study.material.id, "phg-study-v132-nova");
  assert.equal(ogre.material.id, "phg-study-v131-alpha-ogre-biomask");
  const standard = api.defaultSave().appearance;
  assert.equal(api.officialMaterialAvailableV181(standard, study), false);
  const skipped = api.applyHunterOfficialVariantV181(standard, study.id);
  assert.equal(skipped.officialSelectionsV181["masque-teinte"], study.id);
  assert.equal(skipped.biomaskId, standard.biomaskId);
  assert.equal(skipped.chromaticsV113.maskMaterialId, standard.chromaticsV113.maskMaterialId);
  const alpha = {
    ...standard, presetId: "alpha", biomaskId: "feral",
    piecesV146: { biomask: { primary: "#ffeedd", secondary: "#aacc88", accent: null, light: null } },
  };
  assert.equal(api.officialMaterialAvailableV181(alpha, study), true);
  assert.equal(api.officialMaterialAvailableV181(alpha, ogre), true);
  const applied = api.applyHunterOfficialVariantV181(alpha, study.id);
  assert.equal(applied.chromaticsV113.maskMaterialId, study.material.id);
  assert.equal(applied.chromaticsV113.maskHex, null);
  assert.equal(applied.chromaticsV113.maskOriginId, "alpha");
  assert.equal(applied.piecesV146.biomask.primary, null);
  assert.equal(applied.piecesV146.biomask.secondary, "#aacc88");
  assert.equal(alpha.piecesV146.biomask.primary, "#ffeedd");
  const samurai = { ...standard, presetId: "samurai", biomaskId: "celtic" };
  assert.equal(api.officialMaterialAvailableV181(samurai, study), true);
  assert.equal(api.officialMaterialAvailableV181(samurai, ogre), false);
});

test("V181 original V127/V129 skin and Tank predlock surface studies apply to the right channels", () => {
  const pattern = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "peau-motif" && v.label === "Terror");
  const texture = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "peau-teinte" && v.label === "Mottle Dread");
  const tank = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "dreads-teinte" && /Tank/.test(v.label));
  assert(pattern && texture && tank);
  assert.equal(pattern.material.id, "phg-study-v127-terror");
  assert.equal(texture.material.id, "phg-study-v129-mottle_dread_skin");
  assert.equal(tank.material.id, "phg-study-v129-tank_predlock_surface");
  const original = {
    ...api.defaultSave().appearance,
    piecesV146: {
      skin: { primary: "#abcdef", secondary: "#bcdede", accent: null, light: null },
      dreads: { primary: "#123456", secondary: "#563412", accent: null, light: null },
    },
  };
  for (const item of [pattern, texture, tank]) {
    assert.equal(item.integration, "etude-materiau-local");
    assert.equal(api.officialMaterialAvailableV181(original, item), true);
  }
  const skin = api.applyHunterOfficialVariantV181(original, pattern.id);
  assert.equal(skin.chromaticsV113.skinMaterialId, pattern.material.id);
  assert.equal(skin.piecesV146.skin.primary, null);
  assert.equal(skin.piecesV146.skin.secondary, "#bcdede");
  const hair = api.applyHunterOfficialVariantV181(skin, tank.id);
  assert.equal(hair.chromaticsV113.dreadMaterialId, tank.material.id);
  assert.equal(hair.piecesV146.dreads.primary, null);
  assert.equal(hair.piecesV146.dreads.secondary, "#563412");
  assert.equal(hair.dreadStyleId, original.dreadStyleId);
  assert.equal(hair.chromaticsV113.skinMaterialId, pattern.material.id);
  assert.equal(original.piecesV146.skin.primary, "#abcdef");
});

test("V181 reference-only selection persists without pretending to change rendered body or mask", () => {
  const ref = api.HUNTER_OFFICIAL_VARIANTS_V181.find(v => v.slot === "predlocks" && /Tank/.test(v.label));
  assert(ref && ref.integration === "reference-a-illustrer");
  const source = api.defaultSave();
  const before = { ...source.appearance };
  source.appearance = api.applyHunterOfficialVariantV181(source.appearance, ref.id);
  assert.equal(source.appearance.dreadStyleId, before.dreadStyleId);
  assert.equal(source.appearance.biomaskId, before.biomaskId);
  const restored = api.normalizeSave(JSON.parse(JSON.stringify(source)));
  assert.equal(restored.appearance.officialSelectionsV181.predlocks, ref.id);
  assert.equal(restored.appearance.dreadStyleId, before.dreadStyleId);
  assert.equal(restored.appearance.presetId, "custom");
});

test("V181 sanitization discards unknown ids and slot-injection, retains valid refs only", () => {
  const candidates = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const x = candidates.find(v => v.slot === "visage");
  const y = candidates.find(v => v.slot === "dos");
  const clean = api.normalizeOfficialSelectionsV181({
    visage: x.id, dos: y.id, biomask: x.id, "not-a-slot": y.id,
    predlocks: "__../../bad__",
  });
  assert.deepEqual(clean, { visage: x.id, dos: y.id });
  assert.equal(api.normalizeOfficialSelectionsV181({ fake: x.id }), undefined);
  const base = api.defaultSave().appearance;
  const corrupted = api.normalizeHunterAppearanceV146({
    ...base,
    officialSelectionsV181: { visage: x.id, biomask: x.id },
  });
  assert.deepEqual(corrupted.officialSelectionsV181, { visage: x.id });
  assert.equal(corrupted.presetId, "custom");
});

test("V181 user interface is wired into customization via the existing durable save path", () => {
  const read = name => readFileSync(root + name, "utf8");
  const ui = read("app/game/HunterOfficialVariantArchiveV181.tsx");
  const client = read("app/game/GameClient.tsx");
  const guide = read("docs/customisation-yautja-v181-references.md");
  assert.match(ui, /Voir la référence/);
  assert.match(ui, /Sprite spécifique manquant/);
  assert.match(ui, /const PAGE_SIZE_V252 = 12;/);
  assert.match(ui, /Math\.ceil\(filtered\.length \/ PAGE_SIZE_V252\)/);
  assert.match(ui, /filtered\.slice\(start, start \+ PAGE_SIZE_V252\)/);
  assert.match(ui, /disabled=\{currentPage === 0\} onClick=\{\(\) => changePage\(currentPage - 1\)\}>Page précédente/);
  assert.match(ui, /disabled=\{currentPage \+ 1 >= pages\} onClick=\{\(\) => changePage\(currentPage \+ 1\)\}>Page suivante/);
  assert.match(ui, /const resetPage = \(\) => setPage\(0\)/);
  assert.match(ui, /setSlot\(event\.target\.value as typeof slot\); resetPage\(\);/);
  assert.match(client, /<HunterOfficialVariantArchiveV181/);
  const archiveBinding = client.slice(client.indexOf("<HunterOfficialVariantArchiveV181"),
    client.indexOf('id="customization-chromatic-editor"'));
  assert.match(archiveBinding, /onApply=\{\(variantId, arsenalModelId\) =>/);
  assert.match(archiveBinding, /const applied = commitCustomizationV146\(current => \(\{/);
  assert.match(archiveBinding, /appearance: applyHunterOfficialVariantV181\(current.appearance, variantId, arsenalModelId\)/);
  assert.match(archiveBinding, /if \(!applied\) return;/);
  assert.match(guide, /Hunting Grounds/);
});
