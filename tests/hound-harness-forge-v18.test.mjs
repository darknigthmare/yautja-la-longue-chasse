import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{contents:[
  'export * as forge from "./app/game/systems/houndHarnessForgeV18.ts";',
  'export * as hounds from "./app/game/systems/huntingHoundsV147.ts";',
  'export * as trophies from "./app/game/systems/trophyUsagesV147.ts";',
  'export * as harvest from "./app/game/systems/harvestInventoryV112.ts";',
  'export * as saves from "./app/game/save.ts";',
].join("\n"),resolveDir:root,loader:"ts"},bundle:true,platform:"node",
  format:"esm",write:false,logLevel:"silent",loader:{".json":"json"}});
const api=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const OWNER="2026-12-08T07:30:00.000Z";
const trophy=(id,quality="blooded")=>({
  id,definitionId:"def-"+id,targetName:"Proie "+id,targetKind:"beast",
  partId:"skull",condition:"intact",quality,missionId:"jungle-vey",
  difficultyId:"hunter",score:60,claimedAt:OWNER,
  workshop:{completedActions:["clean","prepare"],bestScore:10,lastCompletedAt:OWNER},
});
const exchange=(save,id,quality="blooded",clan="CL7")=>{
  const next=api.trophies.applyTrophyUsageV147({...save,trophies:[
    ...save.trophies,trophy(id,quality),
  ]},{kind:"exchange",trophyId:id,clanId:clan,receive:"materials"},OWNER);
  assert.ok(next,"source trophy must be paid by the native V147 exchange transaction");
  return next;
};
const material=(save,clan="CL7")=>api.harvest.normalizeHarvestInventoryV112(save.inventory.harvestV112)
  .archive.find(x=>x.speciesId==="echange-clan-v147"&&x.partId===clan);
const dog=(id="hound-first",catalogueId="original-companion-01",bond=25)=>{
  let state=api.hounds.emptyHuntingHoundsV147();
  const recruited=api.hounds.recruitHoundV147(state,{id,name:"Veille",catalogueId});
  assert.equal(recruited.ok,true);
  state=recruited.state;
  for(let n=0;n<bond/5;n++){
    const trained=api.hounds.gainBondV147(state,id,"bound-run-"+n,5);
    assert.equal(trained.ok,true);state=trained.state;
  }
  return state;
};
const fixture=(bond=25)=>{
  const save=api.saves.defaultSave(OWNER);
  return {...save,houndsV147:dog("hound-first","original-companion-01",bond)};
};
const at={atKennel:true,residentAdmitted:true};
const forge=(save,clan="CL7",houndId="hound-first",context=at)=>
  api.forge.forgeHoundHarnessV18(save,houndId,clan,context);

test("native BOND prerequisite and 2 traded clan units are mandatory for a physical kennel harness",()=>{
  const base=fixture(20),rich=exchange(base,"harness-a");
  assert.equal(api.forge.HOUND_HARNESS_FORGE_V18.requiredBond,25);
  assert.equal(api.forge.HOUND_HARNESS_FORGE_V18.healthBonus,8);
  assert.equal(api.forge.HOUND_HARNESS_FORGE_V18.recommendedLevel,11);
  assert.equal(material(rich).count,2);
  assert.equal(forge(rich).ok,false,"BOND 20 never purchases trust with materials");
  assert.equal(forge(exchange(fixture(),"harness-b","worthy")).ok,false,"one unit insufficient");
  assert.equal(forge(fixture()).ok,false,"no archive, no free harness");
});

test("one proof-driven harness is attached to the right individual and adds 8 actual battlefield HP",()=>{
  const save=exchange(fixture(),"harness-c");
  const baseline=api.hounds.createHoundFieldV147(save.houndsV147.hounds[0],{x:0,y:0});
  assert.equal(baseline.maxHealth,78,"native guard dog baseline");
  const before=JSON.stringify(save);
  const grant=forge(save);
  assert.equal(grant.ok,true,grant.message);
  assert.equal(JSON.stringify(save),before,"pure craft does not mutate prior owner/stock");
  assert.equal(grant.save.trophies.length,0);
  assert.equal(grant.save.profile.clanMarks,save.profile.clanMarks);
  assert.equal(grant.save.houndsV147.hounds.length,1,"harness does not create second hound");
  assert.equal(grant.save.houndsV147.hounds[0].bond,25,"no free bond gain");
  assert.equal(grant.save.houndsV147.hounds[0].condition,"ready");
  assert.deepEqual(grant.save.houndsV147.hounds[0].forgeHarnessV18,
    {version:1,clanId:"CL7",materialUnits:2,healthBonus:8});
  assert.equal(material(grant.save),undefined,"two paid materials removed");
  const field=api.hounds.createHoundFieldV147(grant.save.houndsV147.hounds[0],{x:0,y:0});
  assert.equal(field.maxHealth,86,"real field health, not a cosmetic tint");
  assert.equal(field.health,86);
  assert.equal(api.hounds.createHoundFieldV147(grant.save.houndsV147.hounds[0],{x:0,y:0},52).maxHealth,52,
    "checkpoint health overrides default; no double buff when resuming");
  const damage=api.hounds.damageHoundFieldV147(field,6);
  assert.equal(damage.health,80,"native damage handling unchanged");
  assert.equal(api.hounds.normalizeHuntingHoundsV147(grant.save.houndsV147).hounds[0].forgeHarnessV18.healthBonus,8);
  assert.equal(api.saves.parseSaveImport(JSON.stringify(grant.save)).save?.houndsV147?.hounds[0]?.forgeHarnessV18?.healthBonus,8,
    "valid paid harness survives a real import roundtrip");
});

test("reloading a crafted animal cannot mint a second set of armor or take another receipt",()=>{
  const first=forge(exchange(fixture(),"harness-d"));
  assert.equal(first.ok,true);
  const extra=exchange(first.save,"harness-e");
  const before=JSON.stringify(extra);
  const repeat=forge(extra);
  assert.equal(repeat.ok,false);
  assert.equal(JSON.stringify(repeat.save),before);
  assert.equal(material(extra).count,2,"new materials remain for future crafting");
  assert.equal(extra.houndsV147.hounds[0].forgeHarnessV18.version,1);
});

test("dead or wounded animals are never revived or protected for free by a forge action",()=>{
  const base=exchange(fixture(),"harness-f");
  const wounded=api.hounds.woundHoundV147(base.houndsV147,"hound-first",OWNER);
  const dead=api.hounds.killHoundV147(base.houndsV147,"hound-first",OWNER);
  assert.equal(wounded.ok,true);
  assert.equal(dead.ok,true);
  for(const entry of [wounded.state,dead.state]){
    const next={...base,houndsV147:entry};
    const result=forge(next);
    assert.equal(result.ok,false);
    assert.equal(result.save.houndsV147.hounds[0].condition,entry.hounds[0].condition);
    assert.equal(material(result.save).count,2);
  }
  const upgraded=forge(base);
  const memorial=api.hounds.killHoundV147(upgraded.save.houndsV147,"hound-first",OWNER);
  assert.equal(memorial.ok,true);
  assert.equal(memorial.state.hounds[0].forgeHarnessV18.healthBonus,8,"receipt stays on permanent memorial");
  assert.equal(forge({...upgraded.save,houndsV147:memorial.state}).ok,false);
});

test("each hound ID is independent; a second animal has no free harness or power",()=>{
  const first=forge(exchange(fixture(),"harness-g"));
  const state=api.hounds.recruitHoundV147(first.save.houndsV147,{
    id:"hound-second",name:"Braise",catalogueId:"original-companion-02",
  });
  assert.equal(state.ok,true);
  const save={...first.save,houndsV147:state.state};
  const second=save.houndsV147.hounds.find(x=>x.id==="hound-second");
  const prior=api.hounds.createHoundFieldV147(second,{x:0,y:0});
  assert.equal(prior.maxHealth,64,"role health remains unchanged for another animal");
  assert.equal(second.forgeHarnessV18,undefined);
  assert.equal(forge(save,"CL7","hound-second").ok,false,"second animal still needs BOND and its own materials");
});

test("strict forge proof rejects tampering, duplicate animal IDs, foreign clans and fake availability",()=>{
  const save=forge(exchange(fixture(),"harness-h")).save;
  const receipt=save.houndsV147.hounds[0];
  for(const mutate of [
    x=>x.version=2,x=>x.clanId="CL1",x=>x.materialUnits=1,
    x=>x.healthBonus=800,x=>x.extra=true,
  ]){
    const altered=structuredClone(receipt);
    mutate(altered.forgeHarnessV18);
    assert.equal(api.hounds.normalizeHoundV147(altered),null);
    const invalid={...save,houndsV147:{...save.houndsV147,hounds:[altered]}};
    assert.equal(api.hounds.invalidHoundHarnessReceiptV18(invalid.houndsV147),true);
    assert.equal(api.saves.parseSaveImport(JSON.stringify(invalid)).save,null,
      "invalid material receipt cannot erase a living dog by normalizing it out");
    assert.equal(forge(invalid).ok,false,"corrupt receipt never treated as an empty inventory slot");
  }
  const another={...save,houndsV147:{
    ...save.houndsV147,hounds:[receipt,structuredClone(receipt)],
  }};
  assert.equal(forge(another).ok,false,"duplicate hound identifiers cannot be accepted");
  const base=exchange(fixture(),"harness-i");
  assert.equal(forge(base,"CL1").ok,false);
  assert.equal(forge(base,"CL7","hound-first",{atKennel:false}).ok,false);
  assert.equal(forge(base,"CL7","unknown-dog").ok,false);
});

test("physical kennel, real campaign owner, source stocks and native UI commit are all wired",()=>{
  const panel=readFileSync(root+"app/game/HoundKennelPanelV147.tsx","utf8");
  const hub=readFileSync(root+"app/game/HomeworldHub.tsx","utf8");
  const game=readFileSync(root+"app/game/GameClient.tsx","utf8");
  assert.match(panel,/data-hound-forge-harness-v18/);
  assert.match(panel,/houndHarnessForgeQuoteV18/);
  assert.match(hub,/handleKennelHarnessForgeV18/);
  assert.match(hub,/atKennelV147\(\)/);
  assert.match(game,/forgeHoundHarnessV18\(current,houndId,clanId/);
  assert.match(game,/houndsV147:forged.save.houndsV147/);
  assert.match(game,/inventory:forged.save.inventory/);
  assert.match(game,/persistSocialProgress/);
});
