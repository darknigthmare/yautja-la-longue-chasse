import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{contents:[
  'export * as forge from "./app/game/systems/mountSaddleForgeV19.ts";',
  'export * as mounts from "./app/game/systems/mobility/mountsV153.ts";',
  'export * as trophies from "./app/game/systems/trophyUsagesV147.ts";',
  'export * as harvest from "./app/game/systems/harvestInventoryV112.ts";',
  'export * as saves from "./app/game/save.ts";',
].join("\n"),resolveDir:root,loader:"ts"},
bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent",
loader:{".json":"json"}});
const api=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const OWNER="2026-12-08T09:10:00.000Z";
const GOOD={"approach-without-fire":"no-fire","shared-scent":"scent-first","short-circuit":"stop-return"};
let ev=0;const eid=()=>`ev-saddle-${++ev}`;
const seed=()=>{const save=api.saves.defaultSave(OWNER);save.profile.rankId="blooded";
  save.profile.honor=300;save.profile.clanMarks=10000;return save;};
const act=(save,order)=>{
  const reply=api.mounts.actMountsV153(save,{...order,ownerCreatedAt:save.createdAt,
    expectedRevision:save.mountsV153?.revision??0});
  assert.equal(reply.accepted,true,reply.message);
  return {...save,mountsV153:reply.state,
    profile:{...save.profile,clanMarks:reply.clanMarks}};
};
const adopted=(bond=50)=>{
  let s=act(seed(),{type:"begin-trial",mountId:"kha_rha"});
  for(const [exerciseId,optionId] of Object.entries(GOOD))s=act(s,{
    type:"trust-exercise",trialId:"trial-kha-rha",exerciseId,optionId,eventId:eid(),
  });
  s=act(s,{type:"recruit",mountId:"kha_rha",trialId:"trial-kha-rha"});
  s.mountsV153.mounts[0].bond=bond;
  assert.equal(api.mounts.inspectMountsV153(s.mountsV153,s.createdAt).status,"valid");
  return s;
};
const trophy=(id,quality="elite")=>({
  id,definitionId:"def-"+id,targetName:"Proie "+id,targetKind:"beast",
  partId:"skull",condition:"intact",quality,missionId:"jungle-vey",
  difficultyId:"hunter",score:60,claimedAt:OWNER,
  workshop:{completedActions:["clean","prepare"],bestScore:10,lastCompletedAt:OWNER},
});
const exchange=(save,id,quality="elite",clan="CL7")=>{
  const result=api.trophies.applyTrophyUsageV147({...save,trophies:[
    ...save.trophies,trophy(id,quality),
  ]},{kind:"exchange",trophyId:id,clanId:clan,receive:"materials"},OWNER);
  assert.ok(result);
  return result;
};
const stock=(save,clan="CL7")=>api.harvest.normalizeHarvestInventoryV112(save.inventory.harvestV112)
  .archive.find(x=>x.speciesId==="echange-clan-v147"&&x.partId===clan);
const at={atStable:true};
const forge=(save,clan="CL7",mountId="kha_rha",context=at)=>
  api.forge.forgeMountSaddleV19(save,mountId,clan,context);
const training=(save)=>{
  let s=act(save,{type:"open-session",mountId:"kha_rha"});
  s=act(s,{type:"exercise",sessionId:s.mountsV153.session.id,exerciseId:"groundwork",
    condition:"calm",eventId:eid()});
  return s.mountsV153.mounts[0];
};

test("real trained mount and 3 V147 exchange materials are required; no instant purchase or bond",()=>{
  assert.equal(api.forge.MOUNT_SADDLE_FORGE_V19.materialUnits,3);
  assert.equal(api.forge.MOUNT_SADDLE_FORGE_V19.requiredBond,50);
  assert.equal(api.forge.MOUNT_SADDLE_FORGE_V19.fatigueReduction,2);
  assert.equal(api.forge.MOUNT_SADDLE_FORGE_V19.recommendedLevel,21);
  const a=exchange(adopted(),"saddle-a");
  assert.equal(stock(a).count,3);
  assert.equal(forge(a).ok,true);
  assert.equal(forge(exchange(adopted(49),"saddle-b")).ok,false);
  assert.equal(forge(exchange(adopted(),"saddle-c","blooded")).ok,false);
  assert.equal(forge(adopted()).ok,false);
  assert.equal(forge(exchange(seed(),"saddle-d")).ok,false,"no animal before trial");
});

test("one real saddle reduces only completed training fatigue by 2, without BOND shortcut",()=>{
  const base=adopted();
  const baseline=training(base);
  assert.equal(baseline.fatigue,8);
  assert.equal(baseline.bond,52);
  const paid=exchange(adopted(),"saddle-e");
  const original=JSON.stringify(paid);
  const result=forge(paid);
  assert.equal(result.ok,true,result.message);
  assert.equal(JSON.stringify(paid),original,"pure crafting");
  assert.equal(result.save.profile.clanMarks,paid.profile.clanMarks,"no mark debit");
  assert.equal(result.save.trophies.length,0);
  assert.equal(result.save.mountsV153.mounts.length,1,"not a new mount");
  assert.equal(result.save.mountsV153.mounts[0].bond,50);
  assert.equal(result.save.mountsV153.mounts[0].fatigue,0);
  assert.equal(result.save.mountsV153.revision,paid.mountsV153.revision+1);
  assert.deepEqual(result.save.mountsV153.mounts[0].saddleForgeV19,
    {version:1,clanId:"CL7",materialUnits:3,fatigueReduction:2});
  assert.equal(stock(result.save),undefined,"all 3 materials consumed");
  assert.equal(api.mounts.inspectMountsV153(result.save.mountsV153,OWNER).status,"valid");
  const trained=training(result.save);
  assert.equal(trained.fatigue,6,"native V153 reducer applies -2 to successful exercise");
  assert.equal(trained.bond,52,"reward does not alter bond gain");
  assert.equal(trained.injury,0,"no healing claimed");
});

test("one saddle per mount, no second grant after save roundtrip and no duplicated material receipt",()=>{
  const first=forge(exchange(adopted(),"saddle-f"));
  assert.equal(first.ok,true);
  assert.equal(api.saves.parseSaveImport(JSON.stringify(first.save)).save?.mountsV153?.mounts[0].saddleForgeV19?.clanId,"CL7");
  const extra=exchange(first.save,"saddle-g");
  const before=JSON.stringify(extra);
  const duplicate=forge(extra);
  assert.equal(duplicate.ok,false);
  assert.equal(JSON.stringify(duplicate.save),before);
  assert.equal(stock(extra).count,3);
});

test("exhausted, injured, busy, unowned and wrong-place mounts cannot receive equipment",()=>{
  const normal=exchange(adopted(),"saddle-h");
  const changed=fn=>{const s=structuredClone(normal);fn(s);return s;};
  for(const bad of [
    changed(s=>s.mountsV153.mounts[0].fatigue=80),
    changed(s=>s.mountsV153.mounts[0].injury=50),
    changed(s=>s.mountsV153.session={id:"S1",mountId:"kha_rha",gain:0,explosions:0}),
    changed(s=>s.mountRidesV156={active:{id:5}}),
    changed(s=>s.mobilityV1={active:{id:2}}),
    changed(s=>s.mountsV153.mounts=[]),
  ])assert.equal(forge(bad).ok,false);
  assert.equal(forge(normal,"CL7","kha_rha",{atStable:false}).ok,false);
  assert.equal(forge(normal,"CL2").ok,false);
  assert.equal(stock(normal).count,3,"refusals never use materials");
});

test("source, bonus, version and extra keys are validated by native strict mount inspector",()=>{
  const valid=forge(exchange(adopted(),"saddle-i")).save.mountsV153;
  for(const edit of [
    x=>x.version=2,x=>x.clanId="CL4",x=>x.materialUnits=2,
    x=>x.fatigueReduction=20,x=>x.extra=true,
  ]){
    const changed=structuredClone(valid);
    edit(changed.mounts[0].saddleForgeV19);
    assert.equal(api.mounts.inspectMountsV153(changed,OWNER).status,"invalid-save");
  }
  assert.equal(api.mounts.inspectMountsV153(adopted().mountsV153,OWNER).status,"valid",
    "old V153 saves without saddle remain valid");
});

test("high-quality material is not duplicated and provenance remains attached to mount identity",()=>{
  const original=exchange(adopted(),"saddle-j","flawless","CL15");
  const row=stock(original,"CL15");
  assert.equal(row.count,5);
  const result=forge(original,"CL15");
  assert.equal(result.ok,true);
  const left=stock(result.save,"CL15");
  assert.equal(left.count,2);
  assert.equal(left.qualityTotal,row.qualityTotal-Math.floor(row.qualityTotal*3/row.count));
  assert.equal(result.save.mountsV153.mounts[0].saddleForgeV19.clanId,"CL15");
  assert.equal(result.save.profile.honor,original.profile.honor);
});

test("stable's physically verified action, native GameClient commit and ability status appear in the UI",()=>{
  const ui=readFileSync(root+"app/game/MobilityMountsV153.tsx","utf8");
  const garage=readFileSync(root+"app/game/MobilityGarage.tsx","utf8");
  const game=readFileSync(root+"app/game/GameClient.tsx","utf8");
  assert.match(ui,/data-mount-saddle-forge-v19/);
  assert.match(ui,/mountSaddleQuoteV19/);
  assert.match(garage,/onSaddleForge=\{onSaddleForge\}/);
  assert.match(game,/forgeMountSaddleV19\(current,mountId,clanId,\{atStable:true\}\)/);
  assert.match(game,/inventory:result.save.inventory,mountsV153:result.save.mountsV153/);
  assert.match(game,/screen!=="mobility"/);
});
