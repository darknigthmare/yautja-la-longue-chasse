import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const entry = [
  'export * from "./app/game/hunterMorphologyProfilesV185.ts";',
  'export * from "./app/game/hunterMorphologyAssetsV250.ts";',
  'export { HUNTER_OFFICIAL_ADDITIONS_V185 } from "./app/game/hunterOfficialAdditionsV185.ts";',
  'export { HUNTER_OFFICIAL_VARIANTS_V181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
  'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
].join("\n");
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
  target: "es2022", loader: { ".json": "json" }, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V185 source identities survive later supplied designs without inventing certified species or completed art", () => {
  const profiles = api.HUNTER_MORPHOLOGY_PROFILES_V185;
  assert(profiles.length >= 17, "V185 original morphology profiles must survive later extensions");
  assert(profiles.some(p => p.id === "wasp-neca-dead-end"));
  assert(profiles.some(p => p.id === "armored-lost-neca-variant"));
  assert.equal(new Set(profiles.map(p => p.id)).size, profiles.length);
  const existing = new Set(["classic", "elder", "super", "feral", "huntress", "young"]);
  for (const p of profiles) {
    assert(existing.has(p.bodyMorphId), p.id);
    if (p.classType === "user-reference-design") {
      assert.equal(p.id, "bone-crown-user-reference");
      assert.equal(p.sourceUrls.length, 0, "an unattributed supplied drawing must not acquire invented official sources");
      assert.ok(api.hunterMorphologyVariantV250(p.id)?.referenceSrc, "the supplied image remains available");
    } else assert(p.sourceUrls.length >= 1);
    assert(p.sourceUrls.every(url => url.startsWith("https://")));
    assert(p.missingParts.length >= 3);
    assert.equal(p.assetStatus, api.hunterMorphologyVariantV250(p.id)
      ? "generated-modular-awaiting-art-review" : "reference-only-no-certified-1to1-rig");
  }
  assert(profiles.some(p => p.id === "spiked-tail-kenner"));
  assert(profiles.some(p => p.id === "hornhead-life-and-death"));
  assert(profiles.some(p => p.id === "alpha-neca-founder"));
  assert(profiles.some(p => p.id === "feral-prey-screen"));
});

test("V185 lore semantics: no biological tail, no Hornhead race, Amengi is other species, Feral is an individual", () => {
  const get = id => api.hunterMorphologyProfileV185(id);
  const spiked = get("spiked-tail-kenner");
  const hornhead = get("hornhead-life-and-death");
  const alpha = get("alpha-neca-founder");
  const feral = get("feral-prey-screen");
  assert.match(spiked.notes, /tresse de dreadlocks/i);
  assert.match(spiked.notes, /pas de queue biologique/i);
  assert.match(hornhead.notes, /non prouvée/i);
  assert.match(alpha.notes, /Amengi/);
  assert.match(alpha.notes, /autre espèce/i);
  assert.equal(feral.classType, "screen-individual");
  assert.equal(get("bionic-phg").classType, "game-class");
  assert.equal(get("super-berserker-screen").bodyMorphId, "super");
});

test("V185 applies existing Feral or Super rig only, keeps masks, chromatics, backpack and cyber arms", () => {
  const base = api.defaultSave().appearance;
  const started = {
    ...base, presetId: "custom", bodyMorphId: "super",
    bodyBuildIdV180: "colossal",
    backpackIdV180: "trophy-frame",
    cyberneticsV180: { leftArm: "relic", rightEye: "optic-replacement" },
  };
  const next = api.applyHunterLookChoice(started, "morphologyProfileIdV185", "feral-prey-screen");
  assert.equal(next.morphologyProfileIdV185, "feral-prey-screen");
  assert.equal(next.bodyMorphId, "feral");
  assert.equal(next.bodyBuildIdV180, undefined);
  assert.equal(next.biomaskId, base.biomaskId);
  assert.equal(next.dreadStyleId, base.dreadStyleId);
  assert.equal(next.backpackIdV180, "trophy-frame");
  assert.deepEqual(next.cyberneticsV180, started.cyberneticsV180);
  const other = api.applyHunterLookChoice(next, "morphologyProfileIdV185", "alpha-neca-founder");
  assert.equal(other.bodyMorphId, "classic");
  assert.equal(other.morphologyProfileIdV185, "alpha-neca-founder");
  assert.equal(started.bodyBuildIdV180, "colossal");
});

test("V185 source profile survives save/outfit normalization, and old saves remain untouched", () => {
  const base = api.defaultSave();
  assert.equal(base.appearance.morphologyProfileIdV185, undefined);
  const withProfile = {
    ...base,
    appearance: api.applyHunterMorphologyProfileV185(base.appearance, "spiked-tail-kenner"),
  };
  const restored = api.normalizeSave(JSON.parse(JSON.stringify(withProfile)));
  assert.equal(restored.appearance.morphologyProfileIdV185, "spiked-tail-kenner");
  assert.equal(restored.appearance.bodyMorphId, "classic");
  assert.equal(restored.appearance.presetId, "custom");
  assert.equal(api.normalizeSave(JSON.parse(JSON.stringify(base))).appearance.morphologyProfileIdV185, undefined);
  assert.equal(api.normalizeHunterAppearanceV146({
    ...base.appearance, morphologyProfileIdV185: "evil-new-species",
  }).morphologyProfileIdV185, undefined);
  assert.equal(api.normalizeHunterAppearanceV146({
    ...base.appearance, morphologyProfileIdV185: "feral-prey-screen", bodyMorphId: "classic",
  }).morphologyProfileIdV185, undefined);
  assert.equal(api.normalizeHunterMorphologyProfileV185(null, "classic"), undefined);
});

test("V185 manually changing the actual rig invalidates a mismatched morphology reference", () => {
  const base = api.defaultSave().appearance;
  const feral = api.applyHunterMorphologyProfileV185(base, "feral-prey-screen");
  const opposite = api.applyHunterLookChoice(feral, "bodyMorphId", "super");
  assert.equal(opposite.bodyMorphId, "super");
  assert.equal(opposite.morphologyProfileIdV185, undefined);
  const reset = api.applyHunterMorphologyProfileV185(feral, undefined);
  assert.equal(reset.morphologyProfileIdV185, undefined);
  assert.equal(reset.bodyMorphId, "feral");
});

test("V185 adds 37 individually sourced NECA parts and preserves the 362 earlier IDs", () => {
  const added = api.HUNTER_OFFICIAL_ADDITIONS_V185;
  const all = api.HUNTER_OFFICIAL_VARIANTS_V181;
  assert.equal(added.length, 37);
  assert(all.length >= 399);
  assert.equal(new Set(all.map(item => item.id)).size, all.length);
  assert.equal(new Set(added.map(item => item.id)).size, 37);
  for (const p of added) {
    assert(p.id.startsWith("v185-"));
    assert(p.integration === "reference-a-illustrer");
    assert(p.sourceLevel === "catalogue-secondaire" || p.sourceLevel === "editeur-ou-fabricant");
    assert(p.sourceUrl.startsWith("https://"));
    assert(p.morphologyRefV185);
    assert(api.hunterMorphologyProfileV185(p.morphologyRefV185));
    assert(!p.tint && !p.material && !p.native);
  }
});

test("V185 morphology filter includes the earlier compatible NECA gear, not just duplicate new entries", () => {
  const all = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const historicalProfileIds = new Set(readFileSync(root + "docs/customisation-yautja-v185-morphology-profiles.csv", "utf8")
    .trimEnd().split(/\r?\n/).slice(1).map(row => row.match(/^"([^"]+)"/)?.[1]));
  assert.equal(historicalProfileIds.size, 19, "the historical V185/V186 source ledger remains intact");
  const historicalProfiles = api.HUNTER_MORPHOLOGY_PROFILES_V185.filter(profile => historicalProfileIds.has(profile.id));
  assert.deepEqual(historicalProfiles.map(profile => profile.id).sort(), [...historicalProfileIds].sort(),
    "all 19 historical identities remain present, not only the surviving subset");
  for (const p of historicalProfiles) {
    assert(all.some(part => api.hunterPartMatchesMorphologyV185(part, p.id)), p.id);
  }
  assert(!all.some(part => api.hunterPartMatchesMorphologyV185(part, "elder-greyback-screen")),
    "a new dedicated body study does not invent an identity for old generic Elder or PHG parts");
  const oldViper = all.find(p => p.id === "v182-viper-bras-gauche-viper-gauntlet-lame-gauche");
  assert(oldViper);
  assert(api.hunterPartMatchesMorphologyV185(oldViper, "viper-serpent-clan"));
  assert(!api.hunterPartMatchesMorphologyV185(oldViper, "hornhead-life-and-death"));
  const oldFeral = all.find(p => p.id === "v184-feral-bouclier-feral-bouclier-replie");
  assert(api.hunterPartMatchesMorphologyV185(oldFeral, "feral-prey-screen"));
  const braid = api.HUNTER_OFFICIAL_ADDITIONS_V185.find(p => /dreadlocks en grosse tresse/.test(p.label));
  assert.equal(braid.slot, "predlocks");
  assert.match(braid.note, /non une queue anatomique/i);
  const amengi = api.HUNTER_OFFICIAL_ADDITIONS_V185.find(p => /plastron organique Amengi/.test(p.label));
  assert.equal(amengi.slot, "plastron");
  assert.match(amengi.note, /espèce étrangère/i);
});

test("V185 UI and 399-source CSV are present, without claiming completed 1:1 art", () => {
  const file = path => readFileSync(root + path, "utf8");
  const ui = file("app/game/HunterLookBasics.tsx");
  const catalog = file("app/game/HunterOfficialVariantArchiveV181.tsx");
  const save = file("app/game/save.ts");
  const csv = file("docs/customisation-yautja-v181-source-inventory.csv");
  const bible = file("docs/customisation-yautja-v185-neca-morphologie.md");
  assert.equal(csv.trimEnd().split(/\r?\n/).length, api.HUNTER_OFFICIAL_VARIANTS_V181.length + 1);
  assert.match(csv.split("\n")[0], /"morphology_ref_v185"/);
  assert.match(ui, /Archétype ou personnage de référence/);
  assert.match(ui, /non certifiée 1:1/);
  assert.match(catalog, /Morphologies NECA V185 \(37\)/);
  assert.match(catalog, /hunterPartMatchesMorphologyV185/);
  assert.match(save, /normalizeHunterMorphologyProfileV185/);
  assert.match(bible, /Spiked Tail/);
});
