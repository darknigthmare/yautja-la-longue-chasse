import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../",import.meta.url).pathname;
const entry = [
  'export * from "./app/game/hunterOfficialAssembliesV183.ts";',
  'export { officialVariantByIdV181, HUNTER_OFFICIAL_VARIANTS_V181 } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { findBiomaskEdition } from "./app/game/biomaskEditions.ts";',
  'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
].join("\n");
const {outputFiles} = await build({
  stdin: {contents:entry,resolveDir:root,loader:"ts"},
  bundle:true,platform:"node",format:"esm",write:false,target:"es2022",
  loader:{".json":"json"},logLevel:"silent",
});
const api = await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const availableAssemblyModules = new Map([
  ["v182-viper-masque-accessoire-viper-biomask-amovible", "mask-edition-archive-neca-viper-series-12-archive-b"],
]);

test("V183 assembly presets are source-backed and use unique part slots",()=>{
  const list = api.HUNTER_OFFICIAL_ASSEMBLIES_V183;
  assert(list.length >= 14, 'the original 14 source assemblies remain available');
  assert.equal(new Set(list.map(a=>a.id)).size,list.length);
  assert(list.some(a=>a.id==="sinestro-crossover"&&a.continuity==="crossover"));
  assert(list.some(a=>a.id==="emissary-one"&&a.continuity==="screen-deleted"));
  let all=0;
  for(const assembly of list){
    assert(assembly.sourceUrl.startsWith("https://"));
    assert(assembly.partIds.length>=4);
    all+=assembly.partIds.length;
    const slots=new Set();
    for(const partId of assembly.partIds){
      const v=api.officialVariantByIdV181(partId);
      assert(v, "missing source variant "+partId);
      assert(!slots.has(v.slot), "duplicate slot "+v.slot+" in "+assembly.id);
      slots.add(v.slot);
      const historical=api.HUNTER_OFFICIAL_VARIANTS_V181.find(part=>part.id===partId);
      assert.equal(historical.integration,"reference-a-illustrer","the source inventory retains its original qualification");
      assert.equal(v.integration,availableAssemblyModules.has(partId)?"reuse-module":"reference-a-illustrer",
        "only explicitly verified local editions promote an assembly reference: "+partId);
    }
    for(const slot of assembly.exclusiveSlots??[]){
      assert(!slots.has(slot), "can't exclude a slot that's also equipped");
    }
  }
  assert(all >= 88, 'newer source-bound assemblies can be appended');
});

test("V183 Viper reuse is backed by the exact source edition, placement and real PNG while remaining uncertified 1:1",()=>{
  for(const [partId,editionKey] of availableAssemblyModules){
    assert(api.HUNTER_OFFICIAL_ASSEMBLIES_V183.some(assembly=>assembly.partIds.includes(partId)));
    const part=api.officialVariantByIdV181(partId);
    assert.equal(part.integration,"reuse-module");
    assert.deepEqual(part.native,{field:"biomaskId",value:editionKey});
    const edition=api.findBiomaskEdition(editionKey);
    assert(edition);
    assert.equal(edition.edition,"archive-b");
    assert(edition.officialIds.includes(partId));
    assert.equal(edition.face,"/game/customisation/biomasks/archives/neca-viper-series-12/b-rig.png");
    assert(Object.values(edition.placement).every(Number.isFinite));
    assert(edition.placement.width>0&&edition.placement.height>0);
    const bytes=readFileSync(root+"public"+edition.face);
    assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
    assert.equal(bytes.toString("ascii",12,16),"IHDR");
    assert(bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0);
    assert.match(part.note,/fidélité 1:1 non certifiée/);
  }
});

test("V183 one-click assembly preserves unrelated choices and baseline gear",()=>{
  const first=api.defaultSave().appearance;
  const kit=api.officialAssemblyByIdV183("ahab-ultimate");
  assert(kit);
  const before={...first};
  const changed=api.applyHunterOfficialAssemblyV183(first,"ahab-ultimate");
  assert.equal(changed.presetId,"custom");
  assert.equal(changed.biomaskId,before.biomaskId);
  assert.equal(changed.armorStyleId,before.armorStyleId);
  const completion=api.officialAssemblyCompletionV183(changed,"ahab-ultimate");
  assert.deepEqual(completion,{matched:9,total:9});
  const restored=api.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(changed)));
  assert.deepEqual(api.officialAssemblyCompletionV183(restored,"ahab-ultimate"),completion);
  assert.equal(api.applyHunterOfficialAssemblyV183(first,"fake"),first);
  assert.deepEqual(api.officialAssemblyCompletionV183(first,"fake"),{matched:0,total:0});
});

test("V183 Clan Leader alternates shoulder and wrist tentacle mounting without duplication",()=>{
  let appearance=api.defaultSave().appearance;
  appearance=api.applyHunterOfficialAssemblyV183(appearance,"clan-leader-shoulders");
  assert.equal(api.officialAssemblyCompletionV183(appearance,"clan-leader-shoulders").matched,5);
  assert(appearance.officialSelectionsV181["epaule-gauche"]);
  assert(appearance.officialSelectionsV181["epaule-droite"]);
  appearance=api.applyHunterOfficialAssemblyV183(appearance,"clan-leader-wrists");
  assert.equal(appearance.officialSelectionsV181["epaule-gauche"],undefined);
  assert.equal(appearance.officialSelectionsV181["epaule-droite"],undefined);
  assert(appearance.officialSelectionsV181["bras-gauche"]);
  assert(appearance.officialSelectionsV181["bras-droit"]);
  assert.equal(api.officialAssemblyCompletionV183(appearance,"clan-leader-wrists").matched,5);
  appearance=api.applyHunterOfficialAssemblyV183(appearance,"clan-leader-shoulders");
  assert.equal(appearance.officialSelectionsV181["bras-gauche"],undefined);
  assert.equal(appearance.officialSelectionsV181["bras-droit"],undefined);
  assert.equal(api.officialAssemblyCompletionV183(appearance,"clan-leader-shoulders").matched,5);
});

test("V183 archive and atomic save callback are wired to the customizer without changing loadout",()=>{
  const ui=readFileSync(root+"app/game/HunterOfficialAssemblyPickerV183.tsx","utf8");
  const client=readFileSync(root+"app/game/GameClient.tsx","utf8");
  assert.match(ui,/Enregistrer cet ensemble/);
  assert.match(ui,/officialAssemblyCompletionV183/);
  assert.match(ui,/ne change ni ton arsenal/);
  assert.match(client,/<HunterOfficialAssemblyPickerV183/);
  assert.match(client,/applyHunterOfficialAssemblyV183\(current.appearance, assemblyId\)/);
  assert.match(client,/commitCustomizationV146\(current =>/);
});

test("Complete source inventory maintains one CSV line for every registered entry",()=>{
  const src=readFileSync(root+"docs/customisation-yautja-v181-source-inventory.csv","utf8");
  const lines=src.trimEnd().split(/\r?\n/);
  assert.equal(lines.length, api.HUNTER_OFFICIAL_VARIANTS_V181.length + 1, 'header and each saved source id');
  assert.match(lines[0],/"continuity_v183"/);
  const ids=lines.slice(1).map(line => {
    const match=/^"([^"]+)"/.exec(line);
    assert(match,"expected first quoted ID column");
    return match[1];
  });
  assert.deepEqual(ids.slice().sort(),api.HUNTER_OFFICIAL_VARIANTS_V181.map(i=>i.id).sort());
  assert(new Set(api.HUNTER_OFFICIAL_VARIANTS_V181.map(x=>x.sourceUrl)).size >= 51);
  assert(api.HUNTER_OFFICIAL_VARIANTS_V181.filter(x=>x.integration==="reference-a-illustrer").length >= 301);
  assert.equal(api.HUNTER_OFFICIAL_VARIANTS_V181.filter(x=>x.continuityV183==="crossover").length,7);
});
