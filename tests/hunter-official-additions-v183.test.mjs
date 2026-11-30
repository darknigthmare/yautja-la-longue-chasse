import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const entry = [
  'export { HUNTER_OFFICIAL_ADDITIONS_V183 } from "./app/game/hunterOfficialAdditionsV183.ts";',
  'export { HUNTER_OFFICIAL_VARIANTS_V181, officialVariantByIdV181, applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
].join("\n");
const {outputFiles} = await build({
  stdin: {contents: entry, resolveDir: root, loader: "ts"}, bundle: true,
  format: "esm", platform: "node", target: "es2022", write: false,
  loader: {".json":"json"}, logLevel:"silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("V183 extends 302 references by 48 without duplicating any prior IDs", () => {
  assert.equal(api.HUNTER_OFFICIAL_ADDITIONS_V183.length, 48);
  assert(api.HUNTER_OFFICIAL_VARIANTS_V181.length >= 350);
  assert.equal(new Set(api.HUNTER_OFFICIAL_VARIANTS_V181.map(x => x.id)).size, api.HUNTER_OFFICIAL_VARIANTS_V181.length);
  const sources = new Set(api.HUNTER_OFFICIAL_ADDITIONS_V183.map(x => x.sourceUrl));
  assert.equal(sources.size, 7);
  for(const item of api.HUNTER_OFFICIAL_ADDITIONS_V183) {
    assert(item.id.startsWith("v183-"));
    assert.equal(item.media, "figurine");
    assert.equal(item.sourceLevel, "editeur-ou-fabricant");
    assert.equal(item.integration, "reference-a-illustrer");
    assert(["screen-film","screen-deleted","comic-expanded","crossover"].includes(item.continuityV183));
    assert(item.sourceUrl.startsWith("https://store.necaonline.com/"));
    assert.equal(item.native, undefined);
    assert.equal(item.tint, undefined);
    assert.equal(item.material, undefined);
    assert.equal(api.officialVariantByIdV181(item.id)?.id, item.id);
  }
});

test("V183 equip separate Ahab engineer trophy, shoulder weapon, cloak and switch between blade states", () => {
  const a = api.HUNTER_OFFICIAL_ADDITIONS_V183;
  const find = text => a.find(x => x.label.includes(text));
  const engineer = find("Engineer Gun (tenue en main)");
  const back = find("support dorsal pour Engineer Gun");
  const trophy = find("crâne d'Engineer");
  const cape = find("cape textile");
  const two = find("gauntlet à 2 lames");
  const three = find("gauntlet à 3 lames");
  assert(engineer&&back&&trophy&&cape&&two&&three);
  assert.equal(back.slot, "dos-ornement");
  assert.equal(two.slot, three.slot);
  assert.equal(two.slot, "lames-poignet");
  let appearance=api.defaultSave().appearance;
  const originalMask=appearance.biomaskId;
  for(const item of [engineer,back,trophy,cape,two]){
    appearance=api.applyHunterOfficialVariantV181(appearance,item.id);
    assert.equal(appearance.officialSelectionsV181[item.slot],item.id);
  }
  appearance=api.applyHunterOfficialVariantV181(appearance,three.id);
  assert.equal(appearance.officialSelectionsV181["lames-poignet"],three.id);
  assert.equal(appearance.officialSelectionsV181["dos-ornement"],back.id);
  assert.equal(appearance.officialSelectionsV181.trophee,trophy.id);
  assert.equal(appearance.biomaskId,originalMask);
  const normalized=api.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(appearance)));
  assert.deepEqual(normalized.officialSelectionsV181,appearance.officialSelectionsV181);
});

test("V183 City Hunter has separately named folded and extended spear without imaginary disc-back attachment", () => {
  const all=api.HUNTER_OFFICIAL_ADDITIONS_V183;
  const collapsed=all.find(x=>x.label==="City Hunter — lance repliée");
  const extended=all.find(x=>x.label==="City Hunter — lance déployée");
  const disc=all.find(x=>x.label.includes("Smart Disc"));
  assert(collapsed&&extended&&disc);
  assert.equal(collapsed.slot,"arme-secondaire");
  assert.equal(extended.slot,"arme");
  assert.equal(disc.slot,"gadget");
  assert(disc.note.includes("pas confirmé") || disc.note.includes("non confirmé"));
});

test("V183 Emissary deleted scenes and Sinestro crossover never become unmodified film presets",()=>{
  const a=api.HUNTER_OFFICIAL_ADDITIONS_V183;
  for(const entry of a.filter(x=>x.id.includes("emissary"))){
    assert.equal(entry.continuityV183,"screen-deleted");
  }
  for(const entry of a.filter(x=>x.id.includes("sinestro"))){
    assert.equal(entry.continuityV183,"crossover");
  }
  const item=a.find(x=>x.label==="Sinestro Corps Predator — anneau de pouvoir");
  const base=api.defaultSave().appearance;
  const out=api.applyHunterOfficialVariantV181(base,item.id);
  assert.equal(out.presetId,"custom");
  assert.equal(out.biomaskId,base.biomaskId);
  assert.equal(out.dreadStyleId,base.dreadStyleId);
  assert.equal(out.officialSelectionsV181.gadget,item.id);
  assert.equal(api.normalizeHunterAppearanceV146(out).officialSelectionsV181.gadget,item.id);
});

test("V183 archive exposes source continuity and lot filters; rear view remains a schematic",()=>{
  const read=name=>readFileSync(root+name,"utf8");
  const ui=read("app/game/HunterOfficialVariantArchiveV181.tsx");
  const rear=read("app/game/HunterRearInspectionV180.tsx");
  assert.match(ui,/Nouveautés V183 \(48\)/);
  assert.match(ui,/hunterOfficialContinuityV184/);
  assert.match(ui,/Scènes supprimées/);
  assert.match(ui,/Crossovers/);
  assert.match(ui,/v183-/);
  assert.match(ui,/v185-/);
  assert.match(rear,/Schéma d&apos;implantation, pas un sprite de dos 1:1/);
});
