import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const entry = [
  'export { HUNTER_OFFICIAL_ADDITIONS_V182 } from "./app/game/hunterOfficialAdditionsV182.ts";',
  'export { HUNTER_OFFICIAL_VARIANTS_V181, HUNTER_OFFICIAL_SLOTS_V181, normalizeOfficialSelectionsV181, applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
].join("\n");
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", write: false,
  target: "es2022", loader: { ".json": "json" }, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V182 adds 67 source-verified records without changing the original 235 IDs", () => {
  assert.equal(api.HUNTER_OFFICIAL_ADDITIONS_V182.length, 67);
  // This V182 contract checks its own 67 immutable records; later catalogs
  // legitimately append further entries (currently V183).
  assert(api.HUNTER_OFFICIAL_VARIANTS_V181.length >= 302);
  for (const item of api.HUNTER_OFFICIAL_ADDITIONS_V182) {
    assert(api.HUNTER_OFFICIAL_VARIANTS_V181.some(entry => entry.id === item.id));
  }
  const ids = api.HUNTER_OFFICIAL_VARIANTS_V181.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length, "same ID can not refer to two parts");
  for (const item of api.HUNTER_OFFICIAL_ADDITIONS_V182) {
    assert.match(item.id, /^v182-/);
    assert.equal(item.integration, "reference-a-illustrer");
    assert.equal(item.sourceLevel, "editeur-ou-fabricant");
    assert.match(item.sourceUrl, /^https:\/\//);
    assert(api.HUNTER_OFFICIAL_SLOTS_V181.includes(item.slot));
    assert.equal(item.native, undefined);
    assert.equal(item.tint, undefined);
    assert.equal(item.material, undefined);
  }
});

test("V182 models detachable/independent attachments as separate mount slots", () => {
  const find = needle => api.HUNTER_OFFICIAL_ADDITIONS_V182.find(x => x.label.includes(needle));
  const left = find("Viper — gauntlet lame gauche");
  const right = find("Viper — gauntlet lame droit");
  const tentacle = find("Clan Leader — tentacules fixables à l'épaule droite");
  const stoneBack = find("Stone Heart — module dorsal lumineux");
  const faceplate = find("Kwei — plaques d'expression");
  const kweiShield = find("Kwei — bouclier");
  const dekGauntlet = find("Dek — gauntlet");
  const snake = find("Serpent Predator");
  assert(left && right && tentacle && stoneBack && faceplate && kweiShield && dekGauntlet && snake);
  assert.equal(left.slot, "bras-gauche");
  assert.equal(right.slot, "bras-droit");
  assert.equal(tentacle.slot, "epaule-droite");
  assert.equal(stoneBack.slot, "armure-dos");
  assert.equal(faceplate.slot, "faceplates");
  assert.equal(kweiShield.slot, "bouclier");
  assert.equal(dekGauntlet.slot, "gauntlet");
  assert.equal(snake.slot, "biomask");
  assert(!snake.label.includes("Snake (Lost Tribe)"), "Serpent preorder is a distinct official asset");
});

test("V182 Kwei shield, faceplate, weapon and hands persist simultaneously", () => {
  const refs = api.HUNTER_OFFICIAL_ADDITIONS_V182.filter(x => x.label.startsWith("Kwei — "));
  const bySlot = new Map(refs.map(x => [x.slot, x]));
  const appearance = api.defaultSave().appearance;
  const baseline = { biomask: appearance.biomaskId, style: appearance.armorStyleId, dread: appearance.dreadStyleId };
  let changed = appearance;
  for (const slot of ["bouclier", "faceplates", "main-alternative", "gadget", "arme"]) {
    const item = bySlot.get(slot);
    assert(item, `Kwei entry missing from ${slot}`);
    changed = api.applyHunterOfficialVariantV181(changed, item.id);
    assert.equal(changed.officialSelectionsV181[slot], item.id);
  }
  assert.equal(changed.biomaskId, baseline.biomask, "reference without sprite must not replace the mask");
  assert.equal(changed.armorStyleId, baseline.style);
  assert.equal(changed.dreadStyleId, baseline.dread);
  assert.equal(changed.presetId, "custom");
  const normalized = api.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(changed)));
  for (const slot of ["bouclier", "faceplates", "main-alternative", "gadget", "arme"]) {
    assert.equal(normalized.officialSelectionsV181[slot], bySlot.get(slot).id);
  }
});

test("V182 sanitization discards wrong-slot and unknown source references", () => {
  const valid = api.HUNTER_OFFICIAL_ADDITIONS_V182.find(x => x.slot === "armure-dos");
  const other = api.HUNTER_OFFICIAL_ADDITIONS_V182.find(x => x.slot === "faceplates");
  const normalized = api.normalizeOfficialSelectionsV181({
    "armure-dos": valid.id,
    faceplates: other.id,
    biomask: other.id,
    "bras-droit": "__bad_id__",
    __proto__: other.id,
  });
  assert.deepEqual(normalized, { "armure-dos": valid.id, faceplates: other.id });
});

test("V182 production board covers organic arms, mandibles, masks, backs and unique Kenner shapes", () => {
  const all = api.HUNTER_OFFICIAL_ADDITIONS_V182;
  for (const required of ["anatomie", "mandibules", "plastron", "armure-dos", "tete-alternative",
    "dos-ornement", "masque-accessoire", "lames-poignet", "gadget"]) {
    assert(all.some(x => x.slot === required), required);
  }
  for (const name of ["Nightstorm", "Lava Planet", "Hive Wars", "Renegade", "Scavage", "Cracked Tusk", "Golden Angel"]) {
    assert(all.some(x => x.label.includes(name)), name);
  }
  assert(all.some(x => x.sourceUrl.endsWith(".pdf") && x.label.includes("Serpent")));
});

test("V182 rear inspector exposes saved references with labelled anchors without fake sprites", () => {
  const source = readFileSync(new URL("../app/game/HunterRearInspectionV180.tsx", import.meta.url), "utf8");
  const archive = readFileSync(new URL("../app/game/HunterOfficialVariantArchiveV181.tsx", import.meta.url), "utf8");
  assert.match(source, /data-rear-reference-anchor=\{part\.slot\}/);
  assert.match(source, /officialReferences\.map\(item =>/);
  assert.match(source, /item\.sourceUrl/);
  assert.match(source, /n&apos;est dessiné/);
  assert.match(archive, /HUNTER_OFFICIAL_SLOT_GROUPS_V182/);
  assert.match(archive, /Nouveautés V182 \(67\)/);
  assert.match(archive, /item\.id\.startsWith\("v182-"\)/);
  // Facial components must be listed, but not assigned arbitrary dorsal anchors.
  const dorsalSlots = ["armure-dos", "bras-gauche", "bras-droit", "epaule-gauche", "epaule-droite", "dos-ornement"];
  for (const category of dorsalSlots) assert(source.includes(category), `rear anchor missing: ${category}`);
  assert(archive.includes("faceplates"), "facial plates must stay selectable in the parts archive");
  assert(!source.includes('faceplates: { x:'), "a faceplate must not be pinned to the back");
});
