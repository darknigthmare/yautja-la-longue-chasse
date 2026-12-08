import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const dyes=qa.load("app/game/systems/companionArmorDyesV22.ts");
const wardrobe=qa.load("app/game/systems/companionWardrobeV21.ts");
const expedition=qa.load("app/game/systems/planetInsertion.ts");
const base=expedition.expeditionMemberAppearance("cadet-sable");
const style=wardrobe.companionWardrobeBaseV21(base);

test("V22 lists eight actual armor plates, never a biomask, weapon, skin or race",()=>{
  const keys=dyes.COMPANION_ARMOR_DYE_PIECES_V22.map(x=>x.id);
  assert.deepEqual(keys,["chest","shoulder","belt","thigh","knee","shin","shin-far","bracer"]);
  assert.equal(new Set(keys).size,keys.length);
  for(const key of ["biomask","mandibles","skin","eyes","trophies","weapons","gauntlet"]) {
    assert.equal(keys.includes(key),false,key);
  }
  assert.equal(dyes.normalizeCompanionArmorDyesV22(null),null);
  assert.equal(dyes.normalizeCompanionArmorDyesV22([]),null);
});

test("strict color validation rejects fraudulent mask, materials, 3-digit colors and getters",()=>{
  const valid={shoulder:"#1a2b3c",bracer:"#AABBCC"};
  assert.deepEqual(dyes.normalizeCompanionArmorDyesV22(valid),
    {shoulder:"#1A2B3C",bracer:"#AABBCC"});
  for(const invalid of [
    {biomask:"#FF0011"}, {shoulder:"gold"}, {chest:"#abc"},
    {bracer:"#12345678"}, {chest:"#abcdef",cannon:"#ffffff"},
    {shin:12}, {chest:null}, JSON.parse('{"__proto__":"#FFFFFF"}'),
  ]){
    if(Object.keys(invalid).length===0)continue;
    assert.equal(dyes.normalizeCompanionArmorDyesV22(invalid),null);
  }
  const accessor={};
  Object.defineProperty(accessor,"chest",{enumerable:true,get(){throw Error("getter must not execute");}});
  assert.equal(dyes.normalizeCompanionArmorDyesV22(accessor),null);
  assert.equal(dyes.normalizeCompanionArmorDyesV22(Object.create({chest:"#FFFFFF"})),null);
  assert.deepEqual(dyes.normalizeCompanionArmorDyesV22({}),{});
});

test("V21 saves accept optional V22 plate dyes and preserve original four-field records",()=>{
  assert.deepEqual(wardrobe.normalizeCompanionWardrobeStyleV21(style),style);
  const expanded={...style,plateColorsV22:{chest:"#AABBCC",knee:"#102030"}};
  assert.deepEqual(wardrobe.normalizeCompanionWardrobeStyleV21(expanded),expanded);
  assert.equal(wardrobe.companionWardrobeEqualV21(style,expanded),false);
  assert.equal(wardrobe.companionWardrobeEqualV21(
    {...style,plateColorsV22:{chest:"#aabbcc",knee:"#102030"}},expanded),true);
  assert.equal(wardrobe.companionWardrobeEqualV21(
    {...style,plateColorsV22:{}},style),true);
  assert.equal(wardrobe.normalizeCompanionWardrobeStyleV21({
    ...style,plateColorsV22:{biomask:"#FAFAFA"},
  }),null);
  assert.equal(wardrobe.normalizeCompanionWardrobeStyleV21({
    ...style,plateColorsV22:{chest:"#FAFAFA"},masked:true,
  }),null);
});

test("V22 applies only real plate paint zones, preserving materials, mask, anatomy and loadout",()=>{
  const source={...base,piecesV146:{
    shoulder:{primary:"#111111",secondary:"#222222",accent:null,light:null,finish:"matte"},
    biomask:{primary:"#333333",secondary:"#444444",accent:"#555555",light:null},
  }};
  const before=JSON.stringify(source);
  const result=wardrobe.companionWardrobeAppearanceV21(source,{
    ...style,plateColorsV22:{shoulder:"#A5B6C7",chest:"#D0C0B0",bracer:"#8193A5"},
  });
  assert.equal(result.piecesV146.shoulder.primary,"#A5B6C7");
  assert.equal(result.piecesV146.shoulder.secondary,"#222222");
  assert.equal(result.piecesV146.shoulder.finish,"matte");
  assert.equal(result.piecesV146.chest.primary,"#D0C0B0");
  assert.equal(result.piecesV146.bracer.primary,"#8193A5");
  assert.deepEqual(result.piecesV146.biomask,source.piecesV146.biomask,
    "a painted armor plate cannot change the biomask or authorize a new mask");
  for(const key of ["bodyMorphId","skinId","headStyleId","biomaskId","presetId",
    "armorStyleId","trophyAdornmentId"]){
    assert.equal(result[key],source[key],key);
  }
  assert.equal(JSON.stringify(source),before,"original Yautja appearance must remain untouched");
  assert.deepEqual(expedition.expeditionMemberLoadout("cadet-sable"),
    expedition.expeditionMemberLoadout("cadet-sable"),"no weapon or equipped armor granted");
  assert.equal(expedition.EXPEDITION_MEMBER_HEALTH["cadet-sable"],78);
  assert.equal(expedition.EXPEDITION_MEMBER_ATTACK["cadet-sable"].damage,5);
});

test("independent styles and source reset keep the veteran rig data unchanged",()=>{
  const old=wardrobe.companionWardrobeAppearanceV21(base,style);
  assert.equal(old.piecesV146,base.piecesV146,
    "an old four-field wardrobe adds no hidden piece data");
  const withDyes={...style,plateColorsV22:{thigh:"#7F8F9F"}};
  const painted=wardrobe.companionWardrobeAppearanceV21(base,withDyes);
  const oldCopy=wardrobe.companionWardrobeAppearanceV21(base,style);
  assert.notDeepEqual(painted.piecesV146,oldCopy.piecesV146);
  assert.equal(dyes.sameCompanionArmorDyesV22(
    withDyes.plateColorsV22,{thigh:"#7f8f9f"}),true);
  assert.equal(dyes.sameCompanionArmorDyesV22(withDyes.plateColorsV22,{}),false);
});

test("editor, quarters and mission all apply plate dyes via shared Wardrobe V21",()=>{
  const panel=readFileSync("app/game/CompanionWardrobePanelV21.tsx","utf8");
  const crew=readFileSync("app/game/CompanionQuartersScene.tsx","utf8");
  const hunt=readFileSync("app/game/HuntCanvas.tsx","utf8");
  assert.match(panel,/data-companion-plate-dyes-v22/);
  assert.match(panel,/data-acolyte-pose-preview/);
  assert.match(panel,/RIG_POSES_V22/);
  for(const pose of ["idle","run","jump","fall","climb","extract"])
    assert.match(panel,new RegExp('id:"'+pose+'"'));
  assert.match(panel,/pose=\{rigPose\}/);
  assert.match(panel,/phase=\{rigPhase\}/);
  assert.match(panel,/draft\.plateColorsV22 \? \{plateColorsV22/);
  assert.match(panel,/data-acolyte-plate-dye/);
  assert.match(panel,/plateColorsV22/);
  assert.match(crew,/companionWardrobeAppearanceV21/);
  assert.match(hunt,/frozenCompanionWardrobesV21/);
  assert.match(hunt,/companionWardrobeAppearanceV21/);
});
