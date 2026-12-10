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
  'export * as chrono from "./app/game/systems/galacticChronologyV1.ts";',
  'export * as routes from "./app/game/systems/spaceRoutesV159.ts";',
  'export * as companions from "./app/game/systems/companionResidence.ts";',
  'export * as registry from "./app/game/systems/ownershipRegistryV1.ts";',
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
  const invalid={...rich,houndsV147:{version:1,hounds:"not-an-array"}};
  assert.equal(find(invalid,"hound","original-companion-01","shop").state,"unverifiable",
    "invalid kennel must not be silently reset to an empty shop");
  const future={...rich,houndsV147:{version:99,hounds:[]}};
  assert.equal(find(future,"hound","original-companion-01","shop").state,"unverifiable");
  const malformed={...rich,houndsV147:{version:1,hounds:[{invalid:true}]}};
  assert.equal(find(malformed,"hound","original-companion-01","shop").state,"unverifiable",
    "malformed dog cannot be skipped and replaced by a free kennel slot");
  const duplicated={...rich,houndsV147:{...dog.state,
    hounds:[dog.state.hounds[0],structuredClone(dog.state.hounds[0])]}};
  assert.equal(find(duplicated,"hound","original-companion-01","shop").state,"unverifiable",
    "duplicate old IDs cannot create more space or a second physical dog");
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
  assert.equal(find(s,"companion","pred2-city-pre1997","agreement").state,"unverifiable",
    "an uninitialized space chronology cannot certify this historical invitation");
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

test("historical film departures remove party rights even when an imported save retains the signed agreement",()=>{
  const s=fresh(),owner=s.createdAt;
  const city="pred2-city-pre1997",def=api.companions.companionRecruitmentDefinition(city);
  assert.ok(def);
  const oldState=api.companions.createCompanionResidence(owner);
  const record={...oldState,revision:2,contacts:[{
    id:city,stage:"recruited",step:def.steps.length,
    baselineAttempts:0,baselineCompletions:0,encounterRun:null,
    proof:{missionId:def.missionId,encounterRun:1,completedAt:owner,
      score:Math.max(def.minimumScore,80),scans:Math.max(def.minimumScans,3)}
  }],members:[{
    id:city,assignment:null,installation:null,refit:null,
    relation:"active",legacyClanPost:false,deployment:null
  }]};
  assert.equal(api.companions.inspectCompanionResidence(record,owner).status,"valid");
  const route=api.routes.SPACE_ROUTES_V159[0];
  const snapshot=(sequence)=>{
    const first=api.routes.createSpaceRoutesV159(owner);
    return {...first,tripSequence:sequence,
      location:{kind:"system",systemId:route.systems[1]},currentSystemId:route.systems[1],
      arrivals:[{tripId:"voyage-v159-"+sequence,routeId:route.id,fromSystemId:route.systems[0],
        toSystemId:route.systems[1],legs:route.legs}]};
  };
  const early={...s,companionResidence:record,spaceRoutesV159:snapshot(4)};
  const later={...s,companionResidence:record,spaceRoutesV159:snapshot(8)};
  assert.equal(api.chrono.galacticChronologyV1(early).year,1987);
  assert.equal(api.chrono.galacticChronologyV1(later).year,1997);
  assert.equal(find(early,"companion",city,"agreement").state,"acquired",
    "the signed accord remains active before the film year");
  const beforeModel=api.catalogue.acquisitionProgressionCatalogueV1(early).find(x=>x.id===city);
  const afterModel=api.catalogue.acquisitionProgressionCatalogueV1(later).find(x=>x.id===city);
  assert.equal(beforeModel.owned,true);
  assert.equal(afterModel.owned,false,"a film departure cancels current service without deleting its accord");
  assert.equal(afterModel.stats.find(x=>x.id==="historicAccordRetained").value,"oui");
  assert.equal(afterModel.stats.find(x=>x.id==="historicalServiceActive").value,"non");
  const archive=api.registry.ownershipRegistryV1(later).find(x=>x.id===city);
  assert.ok(archive,"historical service persists in archives");
  assert.equal(archive.right,"inactive-agreement");
  assert.match(archive.state,/départ filmique/);
  const blocked=find(later,"companion",city,"agreement");
  assert.equal(blocked.state,"blocked","film arrival suspends current rights even before cabin cleanup");
  assert.match(blocked.reasons.join(" "),/film|quitté|période/i);
  assert.equal(record.members[0].relation,"active","preflight is not the mutation that releases the berth");
});

test("real quest and loyalty vehicle grants have distinct read-only eligibility, never a duplicated purchase",()=>{
  const s=fresh();
  const bike=api.catalogue.acquisitionProgressionCatalogueV1(s).find(x=>x.kind==="vehicle"&&x.id==="clan_hoverbike");
  assert.ok(bike);
  assert.equal(bike.acquisition.find(x=>x.way==="shop").status,"runtime");
  assert.equal(bike.acquisition.find(x=>x.way==="reward").status,"runtime",
    "Sevrak's real six-hunt pledge supports a one-time ordinary clan hoverbike");
  const serpent=api.checks.acquisitionReadinessV2(s,bike,bike.acquisition.find(x=>x.way==="reward"));
  assert.equal(serpent.state,"blocked");
  assert.match(serpent.reasons.join(" "),/permis|Sevrak|serment/i);

  const skimmer=api.catalogue.acquisitionProgressionCatalogueV1(s).find(x=>x.kind==="vehicle"&&x.id==="sand_skimmer");
  assert.equal(skimmer.acquisition.find(x=>x.way==="quest").status,"runtime");
  assert.equal(find(s,"vehicle","sand_skimmer","quest").state,"blocked");

  const carrier=api.catalogue.acquisitionProgressionCatalogueV1(s).find(x=>x.kind==="vehicle"&&x.id==="trophy_carrier");
  assert.equal(carrier.acquisition.find(x=>x.way==="quest").status,"runtime");
  const gift=find(s,"vehicle","trophy_carrier","quest");
  assert.equal(gift.state,"blocked");
  assert.match(gift.reasons.join(" "),/Forges|permis|Blooded|trophée/i);

  assert.equal(JSON.stringify(s),JSON.stringify(fresh()),
    "preflight never grants a bike, Skimmer, porteur, marks or quest receipts");
});
