import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const details=qa.load("app/game/systems/companionArmorDetailsV23.ts");
const v22=qa.load("app/game/systems/companionArmorDyesV22.ts");
const wardrobe=qa.load("app/game/systems/companionWardrobeV21.ts");
const expedition=qa.load("app/game/systems/planetInsertion.ts");
const sample=expedition.expeditionMemberAppearance("cadet-sable");
const basic=wardrobe.companionWardrobeBaseV21(sample);
const mixed={
  ...basic,plateColorsV22:{chest:"#445566"},
  plateDetailsV23:{chest:{secondary:"#BBAA99",accent:"#DDBB00",finish:"matte"},
    shoulder:{secondary:"#113355",finish:"polished"}},
};

test("V23 adds 16 authored secondary/accent zones to eight real existing plates",()=>{
  assert.equal(v22.COMPANION_ARMOR_DYE_PIECES_V22.length,8);
  assert.deepEqual([...details.COMPANION_PLATE_FINISHES_V23],["matte","polished"]);
  assert.deepEqual(details.normalizeCompanionArmorDetailsV23(mixed.plateDetailsV23),
    mixed.plateDetailsV23);
  assert.deepEqual(details.normalizeCompanionArmorDetailsV23({}),{});
  assert.equal(details.normalizeCompanionArmorDetailsV23([]),null);
  assert.equal(details.normalizeCompanionArmorDetailsV23(null),null);
});

test("no unearthed gold, bone, fake mask, four-arm piece or runtime item can enter the V23 save",()=>{
  for(const falsePayload of [
    {biomask:{secondary:"#ABCDEF"}},
    {weapons:{accent:"#ABCDEF"}},
    {gauntlet:{secondary:"#ABCDEF"}},
    {skin:{accent:"#ABCDEF"}},
    {mandibles:{secondary:"#ABCDEF"}},
    {shoulder:{finish:"gold"}},
    {chest:{finish:"bone"}},
    {knee:{finish:"obsidian"}},
    {shin:{primary:"#ABCDAB"}},
    {shin:{secondary:"#123"}},
    {shin:{secondary:"#AABBCC",light:"#ABCDEF"}},
    {shin:{secondary:null}},
    {shin:{}},
    {chest:{finish:"matte",accent:"#AABBCC",secondary:"#BBDDFF",unknown:"x"}},
    JSON.parse('{"__proto__":{"finish":"polished"}}'),
  ]) {
    assert.equal(details.normalizeCompanionArmorDetailsV23(falsePayload),null,
      JSON.stringify(falsePayload));
  }
  const accessor={};
  Object.defineProperty(accessor,"chest",{enumerable:true,get(){throw Error("Getter should not run");}});
  assert.equal(details.normalizeCompanionArmorDetailsV23(accessor),null);
});

test("V23 overlays straps, engraving and matte polish while preserving real primary, mask and stats",()=>{
  const base={...sample,piecesV146:{
    chest:{primary:"#123456",secondary:"#111111",accent:"#222222",light:null,finish:"polished"},
    biomask:{primary:"#AABBCC",secondary:"#334455",accent:null,light:null,finish:"gold"},
    shoulder:{primary:"#445566",secondary:null,accent:"#DDAACC",light:null},
  }};
  const before=JSON.stringify(base);
  const out=wardrobe.companionWardrobeAppearanceV21(base,mixed);
  assert.equal(out.piecesV146.chest.primary,"#445566","V22 keeps control of the first zone");
  assert.equal(out.piecesV146.chest.secondary,"#BBAA99","straps are separate from armor");
  assert.equal(out.piecesV146.chest.accent,"#DDBB00","engraving is independent");
  assert.equal(out.piecesV146.chest.finish,"matte");
  assert.equal(out.piecesV146.shoulder.primary,base.piecesV146.shoulder.primary);
  assert.equal(out.piecesV146.shoulder.secondary,"#113355");
  assert.equal(out.piecesV146.shoulder.finish,"polished");
  assert.deepEqual(out.piecesV146.biomask,base.piecesV146.biomask,
    "a cast member's original mask and historic material remain intact");
  for(const field of ["bodyMorphId","headStyleId","skinId","biomaskId","presetId",
    "armorStyleId","trophyAdornmentId"]) assert.equal(out[field],base[field]);
  assert.equal(JSON.stringify(base),before);
  assert.equal(expedition.EXPEDITION_MEMBER_HEALTH["cadet-sable"],78);
  assert.equal(expedition.EXPEDITION_MEMBER_ATTACK["cadet-sable"].damage,5);
});

test("old V21/V22 save data remains unchanged; optional V23 new style roundtrips",()=>{
  const v21=wardrobe.normalizeCompanionWardrobeStyleV21(basic);
  const v22Style=wardrobe.normalizeCompanionWardrobeStyleV21({
    ...basic,plateColorsV22:{chest:"#AABBCC"},
  });
  assert.deepEqual(v21,basic);
  assert.deepEqual(v22Style.plateColorsV22,{chest:"#AABBCC"});
  assert.equal(v22Style.plateDetailsV23,undefined);
  assert.deepEqual(wardrobe.normalizeCompanionWardrobeStyleV21(mixed),mixed);
  const copied=JSON.parse(JSON.stringify(mixed));
  assert.deepEqual(wardrobe.normalizeCompanionWardrobeStyleV21(copied),mixed);
  assert.equal(wardrobe.companionWardrobeEqualV21(mixed,copied),true);
  assert.equal(wardrobe.companionWardrobeEqualV21(mixed,v22Style),false);
  assert.equal(wardrobe.companionWardrobeEqualV21(
    {...basic,plateDetailsV23:{chest:{accent:"#aabbcc"}}},
    {...basic,plateDetailsV23:{chest:{accent:"#AABBCC"}}}),true);
  assert.equal(wardrobe.companionWardrobeEqualV21(
    {...basic,plateDetailsV23:{}},basic),true);
  assert.equal(wardrobe.normalizeCompanionWardrobeStyleV21({
    ...basic,plateDetailsV23:{chest:{finish:"gold"}},
  }),null);
});

test("resetting one zone restores the authored rig fallback, not an invented neutral texture",()=>{
  const base={...sample,piecesV146:{
    bracer:{primary:"#334455",secondary:"#123456",accent:"#778899",light:null,finish:"polished"},
  }};
  const defaultLook=wardrobe.companionWardrobeAppearanceV21(base,basic);
  const repaint=wardrobe.companionWardrobeAppearanceV21(base,{
    ...basic,plateDetailsV23:{bracer:{secondary:"#AABBCC",accent:"#DDEEFF",finish:"matte"}},
  });
  assert.equal(repaint.piecesV146.bracer.secondary,"#AABBCC");
  const reverted=wardrobe.companionWardrobeAppearanceV21(base,{
    ...basic,plateDetailsV23:{},
  });
  assert.deepEqual(reverted.piecesV146,defaultLook.piecesV146);
  assert.equal(reverted.piecesV146.bracer.finish,"polished");
});

test("V23 interface exposes 8 distinct plate details and never offers bone/gold",()=>{
  const ui=readFileSync("app/game/CompanionWardrobePanelV21.tsx","utf8");
  const css=readFileSync("app/game/CompanionWardrobePanelV21.module.css","utf8");
  const house=readFileSync("app/game/CompanionResidencePanel.tsx","utf8");
  const hunt=readFileSync("app/game/HuntCanvas.tsx","utf8");
  assert.match(ui,/data-companion-plate-details-v23/);
  assert.match(ui,/data-acolyte-plate-detail/);
  assert.match(ui,/hunterPieceV146\(piece.id\).zones/);
  assert.match(ui,/COMPANION_PLATE_FINISHES_V23/);
  assert.match(ui,/plateDetailsV23/);
  assert.match(css,/\.advancedGrid/);
  assert.match(house,/expectedStyle/);
  assert.match(hunt,/frozenCompanionWardrobesV21/);
  assert.doesNotMatch(ui,/<option value="gold"/);
  assert.doesNotMatch(ui,/<option value="bone"/);
});
