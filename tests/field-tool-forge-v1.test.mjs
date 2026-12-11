import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const projectRoot=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:[
    'export * as service from "./app/game/systems/fieldToolServiceV1.ts";',
    'export * as forge from "./app/game/systems/fieldToolForgeV1.ts";',
    'export * as trophies from "./app/game/systems/trophyUsagesV147.ts";',
    'export * as harvest from "./app/game/systems/harvestInventoryV112.ts";',
    'export * as saves from "./app/game/save.ts";',
  ].join("\n"),resolveDir:projectRoot,loader:"ts"},
  bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent",
  loader:{".json":"json"},
});
const api=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const NOW="2026-12-08T07:00:00.000Z";
const fresh=()=>{
  const save=api.saves.defaultSave(NOW);
  save.inventory.fieldToolIds=["flaying-tool"];
  return save;
};
const trophy=(id,quality="blooded")=>({
  id,definitionId:"def-"+id,targetName:"Proie "+id,targetKind:"beast",
  partId:"skull",condition:"intact",quality,missionId:"jungle-vey",
  difficultyId:"hunter",score:60,claimedAt:NOW,
  workshop:{completedActions:["clean","prepare"],bestScore:10,lastCompletedAt:NOW},
});
const exchange=(save,id,quality="blooded",clan="CL7")=>{
  const before=JSON.stringify(save);
  const next=api.trophies.applyTrophyUsageV147(
    {...save,trophies:[...save.trophies,trophy(id,quality)]},
    {kind:"exchange",trophyId:id,clanId:clan,receive:"materials"},NOW);
  assert.ok(next,"real trophy exchange must create actual material archive");
  assert.equal(JSON.stringify(save),before,"source trophy exchange may not mutate its input");
  return next;
};
const receive=save=>{
  let current=save;
  for(let i=0;i<3;i++){
    const order=current.inventory.harvestV112.fieldToolServiceV1;
    const result=api.service.actFieldToolServiceV1(current,"tool-service-work",api.service.fieldToolServiceRequestV1(order),{atForge:true});
    assert.equal(result.ok,true,result.message);current=result.save;
  }
  const result=api.service.actFieldToolServiceV1(current,"tool-service-receive",
    api.service.fieldToolServiceRequestV1(current.inventory.harvestV112.fieldToolServiceV1),{atForge:true});
  assert.equal(result.ok,true,result.message);return result.save;
};
const stock=(s,clan="CL7")=>api.harvest.normalizeHarvestInventoryV112(s.inventory.harvestV112)
  .archive.find(x=>x.speciesId==="echange-clan-v147"&&x.partId===clan);

test("recipe uses native trophy-exchange materials and native 5-to-4 tool wear",()=>{
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.baseWear,5);
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.reinforcedWear,4);
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.materialUnits,2);
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.tier,2);
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.recommendedLevel,11);
  assert.equal(api.forge.FIELD_TOOL_FORGE_V1.levelSource,"proposal");
  assert.deepEqual([...api.forge.FIELD_TOOL_FORGE_V1.allowedClanIds],["CL7","CL15"]);
  assert.equal(api.harvest.fieldToolWearPerUseV112(false),5);
  assert.equal(api.harvest.fieldToolWearPerUseV112(true),4);
  assert.equal(api.harvest.toolConditionAfterUsesV112(100,4,true),84);
  assert.equal(api.harvest.toolConditionAfterUsesV112(100,4,false),80);
});

test("a real blooded trophy exchange is consumed once and installs a persistent field upgrade",()=>{
  let original=fresh();
  original=exchange(original,"ritual-a","blooded");
  assert.equal(stock(original).count,2);
  const quote=api.forge.fieldToolForgeQuoteV1(original.inventory,"CL7",true);
  assert.equal(quote.ok,true,quote.reason);
  const before=JSON.stringify(original);
  const crafted=api.forge.forgeReinforcedFieldToolV1(original,"CL7",{atForge:true});
  assert.equal(crafted.ok,true,crafted.message);
  assert.equal(JSON.stringify(original),before,"crafting must not mutate previous save");
  assert.equal(crafted.save.profile.clanMarks,original.profile.clanMarks);
  assert.equal(crafted.save.trophies.length,0,"original trophy was exchanged, never copied");
  assert.equal(crafted.save.inventory.fieldToolIds.length,1,"original tool upgraded, not duplicated");
  assert.equal(crafted.save.inventory.harvestV112.reinforcedTool,undefined,"deposit does not install the upgrade");
  crafted.save=receive(crafted.save);
  const ledger=api.harvest.normalizeHarvestInventoryV112(crafted.save.inventory.harvestV112);
  assert.equal(ledger.reinforcedTool,true);
  assert.deepEqual(ledger.forgedToolReceiptV1,{
    version:1,clanId:"CL7",materialUnits:2,
  },"the consumed clan material source is archived");
  assert.equal(stock(crafted.save),undefined,"two paid materials have been consumed");
  assert.equal(api.saves.normalizeSave(crafted.save)?.inventory.harvestV112.reinforcedTool,true);
});

test("a worthy trophy produces only one unit, cannot be transformed into two by reloading",()=>{
  const poor=exchange(fresh(),"ritual-w","worthy");
  assert.equal(stock(poor).count,1);
  assert.equal(api.forge.fieldToolForgeQuoteV1(poor.inventory,"CL7",true).ok,false);
  const r=api.forge.forgeReinforcedFieldToolV1(poor,"CL7",{atForge:true});
  assert.equal(r.ok,false);
  assert.strictEqual(r.save,poor);
  assert.equal(stock(r.save).count,1);
});

test("forge gate rejects unrelated clan materials, unpaid tool and remote trophy-room actions",()=>{
  const enough=exchange(fresh(),"ritual-c","blooded");
  assert.equal(api.forge.fieldToolForgeQuoteV1(enough.inventory,"CL2",true).ok,false);
  assert.equal(api.forge.fieldToolForgeQuoteV1(enough.inventory,"CL7",false).ok,false);
  assert.equal(api.forge.forgeReinforcedFieldToolV1(enough,"CL7",{atForge:false}).ok,false);
  assert.equal(stock(enough).count,2);
  const noTool={...enough,inventory:{...enough.inventory,fieldToolIds:[]}};
  assert.equal(api.forge.forgeReinforcedFieldToolV1(noTool,"CL7",{atForge:true}).ok,false);
  const older={...enough,inventory:{...enough.inventory,harvestV112:{version:999}}};
  assert.equal(api.forge.fieldToolForgeQuoteV1(older.inventory,"CL7",true).ok,false);
  assert.equal(api.forge.forgeReinforcedFieldToolV1(older,"CL7",{atForge:true}).ok,false);
});

test("cannot forge twice even after another exchange; no duplicate grant or extra materials lost",()=>{
  const one=api.forge.forgeReinforcedFieldToolV1(exchange(fresh(),"ritual-1"),"CL7",{atForge:true});
  assert.equal(one.ok,true);
  const more=exchange(receive(one.save),"ritual-2");
  const before=JSON.stringify(more);
  assert.equal(api.forge.fieldToolForgeQuoteV1(more.inventory,"CL7",true).alreadyReinforced,true);
  const duplicate=api.forge.forgeReinforcedFieldToolV1(more,"CL7",{atForge:true});
  assert.equal(duplicate.ok,false);
  assert.equal(JSON.stringify(duplicate.save),before);
  assert.equal(stock(duplicate.save).count,2,"new materials remain available for other future recipes");
});

test("quality is conserved when only two units are consumed from a five-unit flawless trophy",()=>{
  const save=exchange(fresh(),"ritual-f","flawless","CL15");
  const original=stock(save,"CL15");
  assert.equal(original.count,5);
  const result=api.forge.forgeReinforcedFieldToolV1(save,"CL15",{atForge:true});
  assert.equal(result.ok,true);
  const remaining=stock(result.save,"CL15");
  assert.equal(remaining.count,3);
  assert.ok(remaining.qualityTotal>=0&&remaining.qualityTotal<=300);
  assert.equal(remaining.qualityTotal,
    original.qualityTotal-Math.floor(original.qualityTotal*2/original.count));
  const received=receive(result.save);
  assert.deepEqual(received.inventory.harvestV112.forgedToolReceiptV1,
    {version:1,clanId:"CL15",materialUnits:2});
  assert.equal(api.harvest.normalizeHarvestInventoryV112(received.inventory.harvestV112)?.reinforcedTool,true);
});

test("armory user interface uses physical forge gate and the existing durable commit callback",()=>{
  const panel=readFileSync(projectRoot+"app/game/ConservationPanelV112.tsx","utf8");
  const game=readFileSync(projectRoot+"app/game/GameClient.tsx","utf8");
  assert.match(panel,/data-field-tool-forge-v1/);
  assert.match(panel,/atForge=false/);
  assert.match(panel,/fieldToolForgeQuoteV1/);
  assert.match(game,/forgeReinforcedFieldToolV1\(current,id,context\)/);
  assert.match(game,/atForge:screen==="armory"&&!!post,post/);
  assert.match(game,/fieldToolPostPresenceV2\(current,/);
  assert.match(game,/persistSocialProgress\(\{profile:result.save.profile,inventory:result.save.inventory\}\)/);
  assert.equal((game.match(/<ConservationPanelV112 inventory=/g)||[]).length,2);
});

test("tampered forging provenance is rejected, old reinforced tools without new receipts survive",()=>{
  const base=fresh();
  const prior={...base,inventory:{...base.inventory,
    harvestV112:{...base.inventory.harvestV112,reinforcedTool:true}}};
  assert.equal(api.harvest.normalizeHarvestInventoryV112(prior.inventory.harvestV112).reinforcedTool,true);
  assert.equal(api.harvest.normalizeHarvestInventoryV112(prior.inventory.harvestV112).forgedToolReceiptV1,undefined);
  assert.equal(api.forge.fieldToolForgeQuoteV1(prior.inventory,"CL7",true).alreadyReinforced,true,
    "legacy reinforced tool is not claimable a second time");
  const crafted=api.forge.forgeReinforcedFieldToolV1(exchange(fresh(),"proof-a"),"CL7",{atForge:true});
  assert.equal(crafted.ok,true);
  crafted.save=receive(crafted.save);
  const proof=crafted.save.inventory.harvestV112;
  for(const edit of [
    x=>x.forgedToolReceiptV1.version=2,
    x=>x.forgedToolReceiptV1.clanId="CL1",
    x=>x.forgedToolReceiptV1.materialUnits=1,
    x=>x.forgedToolReceiptV1.unexpected=true,
    x=>delete x.reinforcedTool,
  ]){
    const altered=structuredClone(proof);
    edit(altered);
    assert.equal(api.harvest.normalizeHarvestInventoryV112(altered),null,
      "invalid material proof cannot be migrated into a verified tool");
  }
  assert.equal(api.saves.normalizeSave(crafted.save)?.inventory.harvestV112.forgedToolReceiptV1?.clanId,"CL7");
});
