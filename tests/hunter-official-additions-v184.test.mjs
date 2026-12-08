import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const entry = [
  'export { HUNTER_OFFICIAL_ADDITIONS_V184 } from "./app/game/hunterOfficialAdditionsV184.ts";',
  'export { HUNTER_OFFICIAL_ASSEMBLIES_V184 } from "./app/game/hunterOfficialAssembliesV184.ts";',
  'export { HUNTER_OFFICIAL_VARIANTS_V181, officialVariantByIdV181, hunterOfficialContinuityV184, applyHunterOfficialVariantV181, normalizeOfficialSelectionsV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { HUNTER_OFFICIAL_ASSEMBLIES_V183, applyHunterOfficialAssemblyV183, officialAssemblyCompletionV183 } from "./app/game/hunterOfficialAssembliesV183.ts";',
  'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
].join("\n");
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", target: "es2022",
  format: "esm", write: false, loader: { ".json": "json" }, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V184 retains the 350 existing IDs and adds exactly 12 primary-source PHG references", () => {
  const list = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const added = api.HUNTER_OFFICIAL_ADDITIONS_V184;
  assert.equal(added.length, 12);
  assert(list.length >= 362);
  assert.equal(new Set(list.map(x => x.id)).size, list.length);
  assert.equal(new Set(added.map(x => x.sourceUrl)).size, 3);
  for (const item of added) {
    assert.equal(api.officialVariantByIdV181(item.id)?.id, item.id);
    assert(item.id.startsWith("v184-"));
    assert.equal(item.continuityV183, "licensed-game");
    assert.equal(item.media, "jeu");
    assert.equal(item.integration, "reference-a-illustrer");
    assert.equal(item.sourceLevel, "editeur-ou-fabricant");
    assert(item.sourceUrl.startsWith("https://"));
    assert(!item.native && !item.material && !item.tint);
  }
  const names = added.map(item => item.label);
  for (const name of ["Abyss", "Cyclone", "Vapor", "Prehistoric Mace", "Prehistoric Knife", "Alien Hunter"]) {
    assert(names.some(s => s.includes(name)), "official PHG item absent: " + name);
  }
});

test("V184 PHG trophy options are references, never equip a weapon or fake a trophy sprite", () => {
  const source = api.defaultSave().appearance;
  const oldTrophy = source.trophyAdornmentId;
  const trophy = api.HUNTER_OFFICIAL_ADDITIONS_V184.find(x => x.label.includes("Prehistoric Knife"));
  assert.equal(trophy.slot, "trophee");
  const next = api.applyHunterOfficialVariantV181(source, trophy.id);
  assert.equal(next.officialSelectionsV181.trophee, trophy.id);
  assert.equal(next.trophyAdornmentId, oldTrophy);
  assert.equal(next.biomaskId, source.biomaskId);
  assert.equal(next.presetId, "custom");
  assert.equal(api.normalizeHunterAppearanceV146(next).officialSelectionsV181.trophee, trophy.id);
});

test("V184 Feral Crossbolt is a separate projectile source; shield mounts only on the left arm", () => {
  const items = api.HUNTER_OFFICIAL_ADDITIONS_V184;
  const arrow = items.find(x => x.label === "Feral — Crossbolt Arrow");
  const gun = items.find(x => x.label === "Feral — Crossbolt Gun");
  const mount = items.find(x => x.slot === "bras-gauche");
  const folded = items.find(x => x.label === "Feral — bouclier replié");
  const deployed = items.find(x => x.label === "Feral — bouclier déployé");
  const spear = items.find(x => x.label === "Feral — Feral Spear");
  assert(arrow && gun && mount && folded && deployed && spear);
  assert.equal(arrow.slot, "projectile");
  assert.equal(gun.slot, "arme");
  assert.equal(mount.slot, "bras-gauche");
  assert.equal(folded.slot, "bouclier");
  assert.equal(deployed.slot, "bouclier");
  assert.equal(spear.slot, "arme-secondaire");
  const original = api.defaultSave().appearance;
  let changed = api.applyHunterOfficialVariantV181(original, folded.id);
  assert.equal(changed.officialSelectionsV181.bouclier, folded.id);
  changed = api.applyHunterOfficialVariantV181(changed, deployed.id);
  assert.equal(changed.officialSelectionsV181.bouclier, deployed.id);
  assert.equal(changed.officialSelectionsV181["bras-droit"], undefined);
  assert.equal(changed.armorStyleId, original.armorStyleId);
});

test("V184 Feral documentary kits switch compact/deployed states without inventing active loadout", () => {
  const kits = api.HUNTER_OFFICIAL_ASSEMBLIES_V184;
  assert.equal(kits.length, 2);
  assert(api.HUNTER_OFFICIAL_ASSEMBLIES_V183.length >= 16);
  const folded = kits.find(k => k.id.endsWith("folded"));
  const deployed = kits.find(k => k.id.endsWith("deployed"));
  assert(folded && deployed);
  assert.equal(folded.partIds.length, 5);
  assert.equal(deployed.partIds.length, 5);
  const baseline = api.defaultSave().appearance;
  let a = api.applyHunterOfficialAssemblyV183(baseline, folded.id);
  assert.deepEqual(api.officialAssemblyCompletionV183(a, folded.id), {matched: 5, total: 5});
  a = api.applyHunterOfficialAssemblyV183(a, deployed.id);
  assert.deepEqual(api.officialAssemblyCompletionV183(a, deployed.id), {matched: 5, total: 5});
  assert.deepEqual(api.officialAssemblyCompletionV183(a, folded.id), {matched: 4, total: 5});
  assert.equal(a.biomaskId, baseline.biomaskId);
  assert.equal(a.dreadStyleId, baseline.dreadStyleId);
  assert.equal(a.armorStyleId, baseline.armorStyleId);
  assert.equal(api.normalizeHunterAppearanceV146(a).officialSelectionsV181.projectile, a.officialSelectionsV181.projectile);
});

test("V184 CSV catalog is synchronized and the frontend distinguishes PHG and unattached projectiles", () => {
  const all = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const lines = readFileSync(root + "docs/customisation-yautja-v181-source-inventory.csv", "utf8").trim().split(/\r?\n/);
  assert.equal(lines.length, all.length + 1);
  const source = readFileSync(root + "app/game/HunterOfficialVariantArchiveV181.tsx", "utf8");
  assert(source.includes("Manquants confirmés V184 (12)"));
  assert(source.includes("licensed-game"));
  assert(source.includes("Projectiles et munitions indépendantes"));
  const rear = readFileSync(root + "app/game/HunterRearInspectionV180.tsx", "utf8");
  assert(!rear.includes("projectile: {"), "in-flight projectiles must not get dorsal anchor");
  assert(rear.includes('part.id.startsWith("v184-feral-bouclier-")'), "Feral shield must use its documented left-arm mount");
  assert(rear.includes("x: 54, y: 204"), "rear Feral shield anchor must stay on screen-left");
  assert(!rear.includes("bouclier: { x: 223"), "unverified generic shields must not be pinned to the right arm");
  const art = readFileSync(root + "docs/customisation-yautja-v184-official-gaps.md", "utf8");
  assert(art.includes("Abyss"));
  assert(art.includes("Prehistoric Mace"));
  assert(art.includes("Crossbolt"));
});

test("V184 catalog separates film continuity from licensed toy, game, comic and crossover", () => {
  const entries = api.HUNTER_OFFICIAL_VARIANTS_V181;
  const locate = check => {
    const found = entries.find(check);
    assert(found, "required source entry not found");
    return found;
  };
  const classes = new Map([
    [locate(x => x.id === "biomask-necajungle-jungle-hunter-1987"), "licensed-figure"],
    [locate(x => x.id.startsWith("film-prey-2022-")), "screen-film"],
    [locate(x => x.id.startsWith("v182-kwei-")), "licensed-figure"],
    [locate(x => x.id.startsWith("v184-masks-")), "licensed-game"],
    [locate(x => x.id.startsWith("v183-sinestro-")), "crossover"],
    [locate(x => x.id.startsWith("v183-emissary1-")), "screen-deleted"],
    [locate(x => x.id.startsWith("v183-ahab-")), "comic-expanded"],
  ]);
  for (const [item, expected] of classes) {
    assert.equal(api.hunterOfficialContinuityV184(item), expected, item.id);
  }
  for (const item of entries) {
    assert([
      "licensed-figure", "licensed-game", "screen-film",
      "screen-deleted", "comic-expanded", "crossover",
    ].includes(api.hunterOfficialContinuityV184(item)), item.id);
  }
});
