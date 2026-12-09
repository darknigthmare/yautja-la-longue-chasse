import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:[
    'export * as housing from "./app/game/systems/residenceForgeV1.ts";',
    'export * as residence from "./app/game/systems/residenceV149.ts";',
    'export * as trophies from "./app/game/systems/trophyUsagesV147.ts";',
    'export * as harvest from "./app/game/systems/harvestInventoryV112.ts";',
    'export * as saves from "./app/game/save.ts";',
  ].join("\n"),resolveDir:root,loader:"ts"},
  bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent",
  loader:{".json":"json"},
});
const api=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const NOW="2026-12-08T07:15:00.000Z";
const house=api.residence.RESIDENCE_HOUSES_V149[0];
assert.ok(house);
const context=(houseId=house.id)=>({
  rankId:"elite",atHouseId:houseId,regionAllowed:()=>true,
});
const fixture=()=>{
  const save=api.saves.defaultSave(NOW);
  const state=api.residence.emptyResidenceV149();
  state.respect[house.communityId]=100;
  state.missions[house.id]={status:"completed",runId:"ritual-test",done:[],choice:0};
  state.rights=[house.id];state.activeResidenceId=house.id;
  const normalized=api.residence.normalizeResidenceV149(state);
  assert.ok(normalized);
  assert.equal(api.residence.residenceAccessV149(normalized,house.id,context()).furnish,true);
  return {...save,residenceV149:normalized};
};
const trophy=(id,quality="blooded")=>({
  id,definitionId:"def-"+id,targetName:"Proie "+id,targetKind:"beast",
  partId:"skull",condition:"intact",quality,missionId:"jungle-vey",
  difficultyId:"hunter",score:60,claimedAt:NOW,
  workshop:{completedActions:["clean","prepare"],bestScore:10,lastCompletedAt:NOW},
});
const exchange=(save,id,quality="blooded",clan="CL7")=>{
  const next=api.trophies.applyTrophyUsageV147({
    ...save,trophies:[...save.trophies,trophy(id,quality)],
  },{kind:"exchange",trophyId:id,clanId:clan,receive:"materials"},NOW);
  assert.ok(next,"exchange has to be played through the actual V147 reducer");
  return next;
};
const archive=(save,clan)=>api.harvest.normalizeHarvestInventoryV112(save.inventory.harvestV112)
  .archive.find(item=>item.speciesId==="echange-clan-v147"&&item.partId===clan);

test("only a real home with earned local rights and two exchanged materials can forge a unique wall sconce",()=>{
  const raw=fixture();
  const noMaterials=api.housing.residenceForgeQuoteV1(raw,house.id,"CL7",context());
  assert.equal(noMaterials.ok,false);
  const save=exchange(raw,"home-a");
  assert.equal(archive(save,"CL7").count,2);
  const quote=api.housing.residenceForgeQuoteV1(save,house.id,"CL7",context());
  assert.equal(quote.ok,true,quote.reason);
  const unchanged=JSON.stringify(save);
  const built=api.housing.craftResidenceSconceV1(save,house.id,"CL7",context());
  assert.equal(built.ok,true,built.message);
  assert.equal(JSON.stringify(save),unchanged,"physical crafting never mutates old save bytes");
  assert.equal(built.save.trophies.length,0,"original trophy was exchanged, not cloned");
  assert.equal(built.save.profile.clanMarks,save.profile.clanMarks,"no fee or mark grant");
  assert.equal(archive(built.save,"CL7"),undefined,"two paid materials are consumed");
  assert.equal(built.save.residenceV149.objects.length,1);
  const item=built.save.residenceV149.objects[0];
  assert.equal(item.id,api.housing.residenceForgeObjectIdV1(house.id));
  assert.equal(item.location.kind,"carried");
  assert.match(item.origin,/CL7 x2/);
  assert.equal(api.residence.normalizeResidenceV149(built.save.residenceV149).objects.length,1);
});

test("native residence placement moves the crafted original to the physical home without duplicates",()=>{
  const save=api.housing.craftResidenceSconceV1(exchange(fixture(),"home-placement"),
    house.id,"CL7",context()).save;
  const itemId=api.housing.residenceForgeObjectIdV1(house.id);
  const placed=api.residence.placeObjectV149(save.residenceV149,itemId,"display",context());
  assert.equal(placed.ok,true,placed.reason);
  assert.equal(placed.state.objects.length,1);
  assert.deepEqual(placed.state.objects[0].location,{kind:"room",houseId:house.id,slotId:"display"});
  const repeated=api.residence.placeObjectV149(placed.state,itemId,"display",context());
  assert.equal(repeated.ok,false,"one original cannot occupy the same slot twice");
  const duplicate=api.housing.craftResidenceSconceV1({...save,residenceV149:placed.state},
    house.id,"CL7",context());
  assert.equal(duplicate.ok,false);
  assert.equal(duplicate.save.residenceV149.objects.length,1);
});

test("cannot forge from codex, at the doorstep, in a different house or during an active move",()=>{
  const save=exchange(fixture(),"home-gates");
  const noRights={...save,residenceV149:api.residence.emptyResidenceV149()};
  assert.equal(api.housing.craftResidenceSconceV1(noRights,house.id,"CL7",context()).ok,false);
  assert.equal(api.housing.craftResidenceSconceV1(save,house.id,"CL7",context(null)).ok,false);
  assert.equal(api.housing.craftResidenceSconceV1(save,house.id,"CL1",context()).ok,false);
  const moved={...save,residenceV149:{...save.residenceV149,
    transfer:{fromHouseId:house.id,toHouseId:"somewhere",stage:"packing"}}};
  assert.equal(api.housing.craftResidenceSconceV1(moved,house.id,"CL7",context()).ok,false);
  const unequipped={...save,residenceV149:{...save.residenceV149,
    respect:{[house.communityId]:0}}};
  assert.equal(api.housing.craftResidenceSconceV1(unequipped,house.id,"CL7",context()).ok,false);
  assert.equal(archive(save,"CL7").count,2,"no refused operation consumes a resource");
});

test("materials are conserved by clan and quality, and a worthy trophy does not provide two units",()=>{
  const worthy=exchange(fixture(),"home-low","worthy");
  assert.equal(archive(worthy,"CL7").count,1);
  assert.equal(api.housing.craftResidenceSconceV1(worthy,house.id,"CL7",context()).ok,false);
  const source=exchange(fixture(),"home-flawless","flawless","CL15");
  const first=archive(source,"CL15");
  assert.equal(first.count,5);
  const result=api.housing.craftResidenceSconceV1(source,house.id,"CL15",context());
  assert.equal(result.ok,true);
  const last=archive(result.save,"CL15");
  assert.equal(last.count,3);
  assert.equal(last.qualityTotal,first.qualityTotal-Math.floor(first.qualityTotal*2/first.count));
  assert.match(result.save.residenceV149.objects[0].origin,/CL15 x2/);
});

test("same-home craft is idempotent and only one original ID can be minted",()=>{
  const start=exchange(fixture(),"home-first");
  const once=api.housing.craftResidenceSconceV1(start,house.id,"CL7",context());
  assert.equal(once.ok,true);
  const anotherExchange=exchange(once.save,"home-second");
  const before=JSON.stringify(anotherExchange);
  const second=api.housing.craftResidenceSconceV1(anotherExchange,house.id,"CL7",context());
  assert.equal(second.ok,false);
  assert.equal(JSON.stringify(second.save),before);
  assert.equal(archive(second.save,"CL7").count,2,"resources from later hunts remain in stock");
  assert.equal(second.save.residenceV149.objects.length,1);
});

test("malformed inventory and full residence ledger refuse without partial material consumption",()=>{
  const save=exchange(fixture(),"home-invalid");
  const bad={...save,inventory:{...save.inventory,harvestV112:{version:99}}};
  assert.equal(api.housing.craftResidenceSconceV1(bad,house.id,"CL7",context()).ok,false);
  const old=api.residence.normalizeResidenceV149({...save.residenceV149,
    objects:Array.from({length:400},(_,i)=>({id:"thing-"+i,label:"Thing",origin:"test",
      location:{kind:"carried"}}))});
  const full={...save,residenceV149:old};
  assert.equal(api.housing.craftResidenceSconceV1(full,house.id,"CL7",context()).ok,false);
  assert.equal(archive(full,"CL7").count,2);
});

test("house UI and GameClient commit the inventory and the residence rights as one operation",()=>{
  const ui=readFileSync(root+"app/game/ResidencePanelV149.tsx","utf8");
  const game=readFileSync(root+"app/game/GameClient.tsx","utf8");
  assert.match(ui,/data-residence-sconce-forge/);
  assert.match(ui,/residenceForgeQuoteV1/);
  assert.match(ui,/onForge\?\(/);
  assert.match(game,/craftResidenceSconceV1\(current,houseId,clanId,context\)/);
  assert.match(game,/inventory:made.save.inventory,residenceV149:made.save.residenceV149/);
  assert.match(game,/onForge=\{clanId=>craftResidenceSconceActionV1/);
});
