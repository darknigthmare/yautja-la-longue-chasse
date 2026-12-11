import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const entry = [
  'export * from "./app/game/hunterRigBodyBuildV186.ts";',
  'export { hunterWorldMorphologyV1 } from "./app/game/hunterWorldMorphologyV1.ts";',
  'export { HUNTER_MORPHOLOGY_PROFILES_V186 } from "./app/game/hunterMorphologyProfilesV186.ts";',
  'export { HUNTER_OFFICIAL_ADDITIONS_V186 } from "./app/game/hunterOfficialAdditionsV186.ts";',
  'export { HUNTER_MORPHOLOGY_PROFILES_V185, HUNTER_MORPH_PROFILE_KIND_LABELS_V186, applyHunterMorphologyProfileV185, normalizeHunterMorphologyProfileV185, hunterPartMatchesMorphologyV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
  'export { HUNTER_OFFICIAL_VARIANTS_V181, applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
].join("\n");
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "esm", target: "es2022",
  loader: { ".json": "json" }, write: false, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V186 adds Wasp and armored Lost as character or gear variants, never as hereditary species", () => {
  assert.equal(api.HUNTER_MORPHOLOGY_PROFILES_V186.length, 2);
  assert.ok(api.HUNTER_MORPHOLOGY_PROFILES_V185.length >= 19, "the original 19 profiles survive later named additions");
  const wasp = api.HUNTER_MORPHOLOGY_PROFILES_V186.find(p => p.id === "wasp-neca-dead-end");
  const lost = api.HUNTER_MORPHOLOGY_PROFILES_V186.find(p => p.id === "armored-lost-neca-variant");
  assert(wasp && lost);
  assert.equal(wasp.classType, "licensed-figure-individual");
  assert.equal(lost.classType, "costume-variation");
  assert.match(api.HUNTER_MORPH_PROFILE_KIND_LABELS_V186[lost.classType], /Variante d.armure/);
  assert.match(api.HUNTER_MORPH_PROFILE_KIND_LABELS_V186[wasp.classType], /figurine licenciée/);
  assert.equal(wasp.bodyMorphId, "classic");
  assert.equal(lost.bodyMorphId, "classic");
  assert.match(wasp.notes, /fan-film Batman: Dead End/);
  assert.match(lost.notes, /pas une race/);
  assert.deepEqual(new Set(api.HUNTER_MORPHOLOGY_PROFILES_V186.map(p => p.sourceUrls[0])),
    new Set(["https://store.necaonline.com/blogs/news/shipping-predators-series-11-a-new-pacific-rim-action-figure-2-pack-and-tf2-blu-soldier-and-heavy"]));
});

test("V186 NECA Series11 parts keep two independently referenced equipment identities", () => {
  const all = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const added = api.HUNTER_OFFICIAL_ADDITIONS_V186;
  assert.equal(added.length, 7);
  // The original 407-source inventory now includes one separately identified
  // City NECA support study. It does not replace the historical HCG reference.
  const cityStudyId = "city-neca-short-mount-study-v261-reference";
  assert.equal(all.length, 408);
  assert.equal(all.filter(part => part.id !== cityStudyId).length, 407);
  const cityStudies = all.filter(part => part.id === cityStudyId);
  assert.equal(cityStudies.length, 1);
  assert.equal(cityStudies[0].sourceUrl, "https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter");
  assert.equal(cityStudies[0].integration, "reference-a-illustrer");
  assert.equal(cityStudies[0].continuityV183, "licensed-figure");
  assert.equal(cityStudies[0].slot, "plasmacaster");
  assert.equal(all.filter(part => part.id === "city-plasma-caster-reference").length, 1);
  assert.equal(new Set(all.map(x => x.id)).size, all.length);
  assert(added.every(x => x.id.startsWith("v186-")));
  assert(added.every(x => x.sourceLevel === "editeur-ou-fabricant"));
  assert(added.every(x => x.continuityV183 === "licensed-figure"));
  assert(added.every(x => x.integration === "reference-a-illustrer"));
  assert(added.every(x => !x.material && !x.native && !x.tint));
  const waspStaff = added.find(x => x.label.includes("staff") && x.label.startsWith("Wasp"));
  const alienHead = added.find(x => x.label.includes("tête d’Alien"));
  const lostMask = added.find(x => x.label.includes("Armored Lost") && x.slot === "biomask");
  const lostPack = added.find(x => x.label.includes("Armored Lost") && x.slot === "dos");
  assert(waspStaff && alienHead && lostMask && lostPack);
  assert.equal(waspStaff.slot, "arme");
  assert.equal(alienHead.slot, "trophee");
  assert.match(lostPack.note, /backpack/);
  for (const p of api.HUNTER_MORPHOLOGY_PROFILES_V186) {
    assert(added.some(x => x.morphologyRefV185 === p.id));
    assert(added.some(x => api.hunterPartMatchesMorphologyV185(x, p.id)));
  }
});

test("V186 reference saves do not transform Wasp to a new rig or change actual weapons", () => {
  const base = api.defaultSave().appearance;
  const wasp = api.applyHunterMorphologyProfileV185(base, "wasp-neca-dead-end");
  assert.equal(wasp.bodyMorphId, "classic");
  assert.equal(wasp.morphologyProfileIdV185, "wasp-neca-dead-end");
  assert.equal(wasp.biomaskId, base.biomaskId);
  const staff = api.HUNTER_OFFICIAL_ADDITIONS_V186.find(x => x.label.includes("staff"));
  const chosen = api.applyHunterOfficialVariantV181(wasp, staff.id);
  assert.equal(chosen.officialSelectionsV181.arme, staff.id);
  assert.equal(chosen.biomaskId, base.biomaskId);
  assert.equal(chosen.armorStyleId, base.armorStyleId);
  const roundTrip = api.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(chosen)));
  assert.equal(roundTrip.morphologyProfileIdV185, "wasp-neca-dead-end");
  assert.equal(roundTrip.officialSelectionsV181.arme, staff.id);
  assert.equal(api.normalizeHunterMorphologyProfileV185("armored-lost-neca-variant", "feral"), undefined);
});

test("V186 opt-in build comparison leaves game rig, hitboxes and legacy saves intact", () => {
  const base = api.defaultSave().appearance;
  for (const [morph, shape] of [["classic", "lean"], ["super", "balanced"], ["super", "powerful"], ["super", "colossal"]]) {
    const appearance = { ...base, presetId: "custom", bodyMorphId: morph, bodyBuildIdV180: shape };
    assert.equal(api.hunterBuildPreviewAxesV186(appearance, false), null);
    const axis = api.hunterBuildPreviewAxesV186(appearance, true);
    assert(axis, shape);
    assert(axis.x >= 0.9 && axis.x <= 1.1);
    assert(axis.y >= 1 && axis.y <= 1.04);
    assert.equal(api.normalizeHunterAppearanceV146(appearance).bodyBuildIdV180, shape);
  }
  assert.equal(api.hunterBuildPreviewAxesV186({ ...base, bodyMorphId: "super", bodyBuildIdV180: "lean" }, true), null);
  assert.equal(api.hunterBuildPreviewAxesV186(base, true), null);
  assert.equal(api.hunterBuildPreviewAxesV186({ ...base, bodyMorphId: "young", bodyBuildIdV180: "colossal" }, true), null);
  assert.match(api.HUNTER_BUILD_PREVIEW_FIDELITY_V186, /not-verified-1to1/);
});

test("customization now uses world proportions while the legacy V186 comparison API remains optional", () => {
  const read = p => readFileSync(root+p, "utf8");
  const preview = read("app/game/HunterRigPreview.tsx");
  const client = read("app/game/GameClient.tsx");
  const archive = read("app/game/HunterOfficialVariantArchiveV181.tsx");
  assert.match(preview, /previewBodyBuildV186 = false/);
  assert.match(preview, /previewBodyBuildAxesV186 \? HUNTER_BUILD_PREVIEW_FIDELITY_V186 : "off"/);
  assert.match(client, /worldMorphologyV246=\{previewBodyBuildV186\}/);
  assert.equal((client.match(/worldMorphologyV246=\{previewBodyBuildV186\}/g) ?? []).length, 1);
  assert.match(client, /\[previewBodyBuildV186, setPreviewBodyBuildV186\] = useState\(true\)/);
  assert.match(client, /Afficher le gabarit source/);
  assert.match(client, /Afficher les proportions en jeu/);
  assert.match(preview, /worldMorphologyV246 \? hunterWorldMorphologyV1\(appearance\)/);
  assert.match(archive, /Variantes NECA V186 \(7\)/);
  const look = read("app/game/HunterLookBasics.tsx");
  assert.match(look, /Nature du profil/);
  assert.match(look, /HUNTER_MORPH_PROFILE_KIND_LABELS_V186/);

  const source = api.defaultSave().appearance;
  const classic = api.hunterWorldMorphologyV1({ ...source, bodyMorphId: "classic" });
  const superPredator = api.hunterWorldMorphologyV1({ ...source, bodyMorphId: "super" });
  const assassin = api.hunterWorldMorphologyV1({ ...source, bodyMorphId: "super", morphologyProfileIdV185: "assassin-upgrade-screen" });
  const young = api.hunterWorldMorphologyV1({ ...source, bodyMorphId: "young" });
  assert.ok(young.heightScale < classic.heightScale);
  assert.ok(classic.heightScale < superPredator.heightScale);
  assert.ok(superPredator.heightScale < assassin.heightScale);
  assert.match(assassin.artStatus, /proxy/);
});

test("V186 source profiles, 408 current source parts and 260 historical art-angle tasks retain unique IDs", () => {
  const lines = p => readFileSync(root+p, "utf8").trimEnd().split(/\r?\n/);
  assert.equal(lines("docs/customisation-yautja-v181-source-inventory.csv").length, api.HUNTER_OFFICIAL_VARIANTS_V181.length + 1);
  assert.equal(lines("docs/customisation-yautja-v185-morphology-profiles.csv").length, 20);
  assert.equal(lines("docs/customisation-yautja-v185-art-angle-backlog.csv").length, 261);
  assert.equal(lines("docs/customisation-yautja-v186-new-parts.csv").length, 8);
  const variants = lines("docs/customisation-yautja-v181-source-inventory.csv").slice(1).map(x=>x.match(/^"([^"]+)"/)?.[1]);
  assert.deepEqual([...variants].sort(), api.HUNTER_OFFICIAL_VARIANTS_V181.map(x=>x.id).sort());
});
