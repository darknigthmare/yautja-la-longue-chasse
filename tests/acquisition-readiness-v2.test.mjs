import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const built=await build({stdin:{contents:[
  'export * as checks from "./app/game/systems/acquisitionReadinessV2.ts";',
  'export * as catalogue from "./app/game/systems/acquisitionProgressionV1.ts";',
  'export * as saves from "./app/game/save.ts";',
  'export * as dogs from "./app/game/systems/huntingHoundsV147.ts";',
].join("\n"),resolveDir:fileURLToPath(new URL("../",import.meta.url)),loader:"ts"},
bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(built.outputFiles[0].text).toString("base64"));
const fresh=()=>api.saves.defaultSave("2026-12-07T08:00:00.000Z");
const find=(save,kind,id,way)=>{
  const item=api.catalogue.acquisitionProgressionCatalogueV1(save).find(x=>x.kind===kind&&x.id===id);
  assert.ok(item,kind+":"+id);
  const route=item.acquisition.find(x=>x.way===way);
  assert.ok(route,kind+":"+id+":"+way);
  return api.checks.acquisitionReadinessV2(save,item,route);
};

test("all categories have read-only gates; no menu can transfer ownership",()=>{
  const s=fresh(),original=JSON.stringify(s);
  const entries=api.catalogue.acquisitionProgressionCatalogueV1(s);
  let routes=0;
  for(const item of entries)for(const route of item.acquisition){
    const result=api.checks.acquisitionReadinessV2(s,item,route);
    assert.equal(result.canClaimHere,false);
    assert.ok(result.label&&result.reasons.length);
    if(route.status==="design-only")assert.equal(result.state,"not-implemented");
    if(route.status==="non-ownership")assert.equal(result.state,"not-property");
    routes++;
  }
  assert.ok(routes>300);
  assert.equal(JSON.stringify(s),original);
});

test("dog adoption requires marks and physical kennel, then tracks its actual identity",()=>{
  const base=fresh();
  const withoutMarks={...base,profile:{...base.profile,clanMarks:0}};
  assert.equal(find(withoutMarks,"hound","original-companion-01","shop").state,"blocked");
  const rich={...base,profile:{...base.profile,clanMarks:1000}};
  assert.equal(find(rich,"hound","original-companion-01","shop").state,"needs-location");
  const dog=api.dogs.recruitHoundV147(api.dogs.emptyHuntingHoundsV147(),
    {id:"hound-first",name:"Veille",catalogueId:"original-companion-01"});
  assert.equal(dog.ok,true);
  const saved={...rich,houndsV147:dog.state};
  assert.equal(find(saved,"hound","original-companion-01","shop").state,"blocked");
  assert.equal(find(saved,"hound","hound-instance:hound-first","shop").state,"acquired");
});

test("mobility, future saves and non-implemented mounts never gain a remote grant",()=>{
  const s=fresh();
  assert.equal(find(s,"vehicle","clan_hoverbike","shop").state,"blocked");
  const future={...s,mobilityV1:{version:99,ownerCreatedAt:s.createdAt}};
  assert.equal(find(future,"vehicle","clan_hoverbike","shop").state,"unverifiable");
  assert.equal(find(s,"mount","kha_rha","capture").state,"not-implemented");
  const trust=find(s,"mount","kha_rha","agreement");
  assert.ok(["blocked","needs-location","in-progress"].includes(trust.state));
});

test("historical guests, clan staff and houses keep their independent gates",()=>{
  const s=fresh();
  assert.equal(find(s,"companion","pred2-city-pre1997","agreement").state,"blocked");
  assert.equal(find(s,"companion","serpent-vanguard","agreement").state,"blocked");
  assert.equal(find(s,"companion","ash-scar","clan-contract").state,"blocked");
  const home=api.catalogue.acquisitionProgressionCatalogueV1(s).find(x=>x.kind==="house");
  assert.ok(home);
  assert.notEqual(find(s,"house",home.id,"quest").state,"acquired");
  const unreadable={...s,residenceV149:{version:99,rights:[home.id]}};
  assert.equal(find(unreadable,"house",home.id,"quest").state,"unverifiable");
});

test("the player interface renders precise prerequisites without claim actions",()=>{
  const ui=readFileSync(new URL("../app/game/AcquisitionProgressionPanelV1.tsx",import.meta.url),"utf8");
  assert.match(ui,/acquisitionReadinessV2/);
  assert.match(ui,/data-acquisition-readiness/);
  assert.match(ui,/canClaimHere|Le terminal est informatif/);
  const s=fresh();
  const ship=api.catalogue.acquisitionProgressionCatalogueV1(s).find(x=>x.kind==="personal-ship");
  assert.ok(ship);
  const planned=ship.acquisition.find(x=>x.way==="shop");
  assert.equal(api.checks.acquisitionReadinessV2(s,ship,planned).state,"not-implemented");
});
