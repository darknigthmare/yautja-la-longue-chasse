import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const forge=qa.load("app/game/systems/companionBracerV24.ts");
const wardrobe=qa.load("app/game/systems/companionWardrobeV21.ts");
const expedition=qa.load("app/game/systems/planetInsertion.ts");
const harvest=qa.load("app/game/systems/harvestInventoryV112.ts");
const SAVE_OWNER="2026-12-08T09:00:00.000Z";
const receipt=(memberId="cadet-sable",clanId="CL7",worn=true)=>({
  id:"acolyte-bracer:"+memberId,memberId,clanId,materialUnits:3,worn,
});

test("V24 bracer is a source-recorded forged original with a single member identity, not free film gear",()=>{
  assert.equal(forge.ACOLYTE_FORGED_BRACER_V24.materialUnits,3);
  assert.equal(forge.ACOLYTE_FORGED_BRACER_V24.recommendedLevel,21);
  assert.equal(forge.ACOLYTE_FORGED_BRACER_V24.tier,3);
  assert.deepEqual([...forge.ACOLYTE_FORGED_BRACER_V24.allowedClanIds],["CL7","CL15"]);
  assert.deepEqual(forge.normalizeAcolyteBracerV24(receipt()),receipt());
  for(const id of ["pred-jungle-pre1987","avp-scar-pre2004","phg-exalted-guest","ash-scar","jungle-hunter","breche"]){
    assert.equal(forge.normalizeAcolyteBracerV24(receipt(id)),null,id+" is not a paid original wardrobe");
  }
  assert.equal(forge.acolyteBracerIdV24("cadet-cendre"),"acolyte-bracer:cadet-cendre");
});

test("V24 strict saver rejects unknown armor, double rights, fake clans and malformed data",()=>{
  for(const raw of [
    null,[],{},receipt("cadet-sable","CL99"),receipt("cadet-sable","CL7","true"),
    {...receipt(),materialUnits:0},{...receipt(),materialUnits:4},
    {...receipt(),id:"acolyte-bracer:another-person"},{...receipt(),bonusArmor:99},
    JSON.parse('{"__proto__":1,"id":"acolyte-bracer:cadet-sable","memberId":"cadet-sable","clanId":"CL7","materialUnits":3,"worn":true}'),
  ])assert.equal(forge.normalizeAcolyteBracerV24(raw),null,JSON.stringify(raw));
  const accessor={};
  Object.defineProperty(accessor,"memberId",{enumerable:true,get(){throw Error("Getter must not run");}});
  assert.equal(forge.normalizeAcolyteBracerV24(accessor),null);
  const old={members:[],wardrobesV21:undefined};
  assert.equal(forge.acolyteBracerForV24(old,"cadet-sable"),null);
});

test("a material quote uses the existing real V112 archive rather than weapon unlock flags",()=>{
  const base={fieldToolIds:[],unlockedWeaponIds:["combistick"],unlockedArmorIds:["hunter"],
    unlockedGearIds:[],weaponUpgrades:{},gearUpgrades:{},armorUpgrades:{},
    harvestV112:harvest.emptyHarvestInventoryV112()};
  const none=forge.acolyteBracerMaterialQuoteV24(base,"CL7");
  assert.equal(none.eligible,false);
  assert.equal(none.available,0);
  assert.equal(forge.acolyteBracerMaterialQuoteV24(base,"CL2").eligible,false);
  const reserve={...base,harvestV112:{...base.harvestV112,archive:[{
    speciesId:forge.ACOLYTE_FORGED_BRACER_V24.materialSpecies,
    partId:"CL15",label:"Échange de clan",count:5,qualityTotal:360,
  }]}};
  assert.equal(forge.acolyteBracerMaterialQuoteV24(reserve,"CL7").eligible,false);
  const approved=forge.acolyteBracerMaterialQuoteV24(reserve,"CL15");
  assert.equal(approved.eligible,true,approved.reason);
  assert.equal(approved.available,5);
  assert.equal(approved.required,3);
  assert.equal(forge.acolyteBracerMaterialQuoteV24(
    {...base,harvestV112:{version:999}},"CL15").eligible,false);
});

test("worn equipment adds only a clan mark on the native modular bracer, without changing damage, mask or user palette",()=>{
  const base=expedition.expeditionMemberAppearance("cadet-sable");
  const source={...base,piecesV146:{
    bracer:{primary:"#556677",secondary:"#334455",accent:"#112233",light:null,finish:"matte"},
    biomask:{primary:"#AABBCC",secondary:"#556677",accent:null,light:null,finish:"gold"},
  }};
  const before=JSON.stringify(source);
  const colored=wardrobe.companionWardrobeAppearanceV21(source,{
    ...wardrobe.companionWardrobeBaseV21(source),
    plateColorsV22:{bracer:"#223344"},
    plateDetailsV23:{bracer:{secondary:"#778899",accent:"#DDEEFF",finish:"matte"}},
  });
  const marked=forge.acolyteBracerAppearanceV24(colored,receipt());
  assert.equal(marked.piecesV146.bracer.primary,"#223344");
  assert.equal(marked.piecesV146.bracer.secondary,"#778899");
  assert.equal(marked.piecesV146.bracer.accent,"#D6A272");
  assert.equal(marked.piecesV146.bracer.finish,"polished");
  assert.deepEqual(marked.piecesV146.biomask,source.piecesV146.biomask);
  assert.equal(marked.biomaskId,source.biomaskId);
  assert.equal(marked.skinId,source.skinId);
  assert.equal(marked.bodyMorphId,source.bodyMorphId);
  assert.equal(JSON.stringify(source),before);
  const blue=forge.acolyteBracerAppearanceV24(source,receipt("cadet-sable","CL15"));
  assert.equal(blue.piecesV146.bracer.accent,"#A4B5CB");
  assert.strictEqual(forge.acolyteBracerAppearanceV24(source,receipt("cadet-sable","CL7",false)),source);
  assert.equal(expedition.EXPEDITION_MEMBER_HEALTH["cadet-sable"],78);
  assert.equal(expedition.EXPEDITION_MEMBER_ATTACK["cadet-sable"].damage,5);
});

test("quarters, hunt, owner reducer and user interface use the same unique source receipt",()=>{
  const scene=readFileSync("app/game/CompanionQuartersScene.tsx","utf8");
  const hunt=readFileSync("app/game/HuntCanvas.tsx","utf8");
  const game=readFileSync("app/game/GameClient.tsx","utf8");
  const panel=readFileSync("app/game/CompanionResidencePanel.tsx","utf8");
  const wardrobeUI=readFileSync("app/game/CompanionWardrobePanelV21.tsx","utf8");
  const reducer=readFileSync("app/game/systems/companionResidence.ts","utf8");
  assert.match(scene,/acolyteBracerAppearanceV24/);
  assert.match(scene,/acolyteBracerForV24/);
  assert.match(hunt,/frozenCompanionBracersV24/);
  assert.match(game,/companionBracersV24=\{activeMissionSave.companionResidence\?\.bracersV24\s*\?\?\s*\[\]\}/);
  assert.match(game,/inventory: result.inventory/);
  assert.match(panel,/data-companion-bracer-v24/);
  assert.match(panel,/type:'forge-bracer'/);
  assert.match(panel,/type:'set-bracer-worn'/);
  assert.match(wardrobeUI,/data-acolyte-forged-bracer-preview/);
  assert.match(reducer,/bracersV24/);
  assert.match(reducer,/acolyteBracerMaterialQuoteV24/);
  assert.match(reducer,/finish\('[^']*',\s*marks,undefined,\{\.\.\.save.inventory/);
});
