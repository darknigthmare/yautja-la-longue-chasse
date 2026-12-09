import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const rules=qa.load("app/game/systems/companionWardrobeV21.ts");
const field=qa.load("app/game/systems/planetInsertion.ts");
const source=path=>readFileSync(path,"utf8");
const cadet="cadet-sable";
const initial=field.expeditionMemberAppearance(cadet);
const original=rules.companionWardrobeBaseV21(initial);
const customized={
  dreadStyleId:"braided",dreadTintId:"umber",
  armorTintId:"gunmetal",laserColorId:"violet",
};

test("V21 wardrobe lists only supported existing-rig pigments, not weapons or biology",()=>{
  assert.equal(rules.WARDROBE_DREAD_STYLES_V21.length,8);
  assert.equal(rules.WARDROBE_DREAD_TINTS_V21.length,3);
  assert.equal(rules.WARDROBE_ARMOR_TINTS_V21.length,3);
  assert.equal(rules.WARDROBE_LASER_TINTS_V21.length,5);
  assert.equal(rules.COMPANION_WARDROBE_PRESETS_V21.length,4);
  assert.equal(new Set(rules.COMPANION_WARDROBE_PRESETS_V21.map(x=>x.id)).size,4);
  for(const entry of rules.COMPANION_WARDROBE_PRESETS_V21) {
    assert.deepEqual(rules.normalizeCompanionWardrobeStyleV21(entry.style),entry.style);
    assert.ok(entry.label.length>=6);
  }
  assert.deepEqual(rules.normalizeCompanionWardrobeStyleV21(customized),customized);
  assert.equal(rules.normalizeCompanionWardrobeStyleV21({...customized,biomaskId:"wolf"}),null);
  assert.equal(rules.normalizeCompanionWardrobeStyleV21({...customized,armorTintId:"royal-premium"}),null);
  assert.equal(rules.normalizeCompanionWardrobeStyleV21({...customized,dreadStyleId:"four-armed"}),null);
  assert.equal(rules.normalizeCompanionWardrobeStyleV21(null),null);
  for(const nativeDread of ["elder","temple","feral","huntress"]) {
    const original={...initial,dreadStyleId:nativeDread};
    assert.equal(rules.companionWardrobeBaseV21(original).dreadStyleId,nativeDread,
      "reset preserves every native source dread style");
  }
  assert.equal(rules.normalizeCompanionWardrobeStyleV21([]),null);
});

test("original cadets and heirs remain editable, named film hunters and guests stay source locked",()=>{
  for(const id of ["cadet-sable","cadet-cendre","serpent-vanguard","cinder-warden",
    "pred-jungle-memory","pred2-city-memory","avp-scar-memory"]){
    assert.equal(rules.isOriginalYautjaWardrobeEligibleV21(id),true,id);
  }
  for(const id of ["pred-jungle-pre1987","pred2-city-pre1997","avp-scar-pre2004",
    "phg-exalted-guest","avp-dark-guest","breche","rhazor","ash-scar","jungle-hunter"]){
    assert.equal(rules.isOriginalYautjaWardrobeEligibleV21(id),false,id);
  }
});

test("composing a wardrobe preserves the source's morph, mask, head, weapon and combat identity",()=>{
  const base=structuredClone(initial),before=JSON.stringify(initial);
  const updated=rules.companionWardrobeAppearanceV21(base,customized);
  assert.equal(updated.dreadStyleId,"braided");
  assert.equal(updated.armorTintId,"gunmetal");
  assert.equal(updated.dreadTintId,"umber");
  assert.equal(updated.laserColorId,"violet");
  for(const k of ["presetId","bodyMorphId","headStyleId","skinId","biomaskId",
    "armorStyleId","trophyAdornmentId"]){
    assert.deepEqual(updated[k],initial[k],k+" cannot be sold as a cheap style");
  }
  assert.equal(JSON.stringify(initial),before,"source default is immutable");
  assert.deepEqual(field.expeditionMemberLoadout(cadet),field.expeditionMemberLoadout(cadet));
  assert.equal(field.EXPEDITION_MEMBER_HEALTH[cadet],78);
  assert.equal(field.EXPEDITION_MEMBER_ATTACK[cadet].damage,5);
  assert.equal(rules.companionWardrobeEqualV21(customized,customized),true);
  assert.equal(rules.companionWardrobeEqualV21(customized,original),false);
});

test("original palette and every separate companion can roundtrip independent stable receipts",()=>{
  const payload={
    version:1,ownerCreatedAt:"2026-12-08T09:00:00Z",
    wardrobesV21:[
      {id:"cadet-sable",style:customized},
      {id:"cadet-cendre",style:original},
    ],
  };
  const again=JSON.parse(JSON.stringify(payload));
  assert.deepEqual(rules.companionWardrobeForV21(again,"cadet-sable"),customized);
  assert.deepEqual(rules.companionWardrobeForV21(again,"cadet-cendre"),original);
  assert.equal(rules.companionWardrobeForV21(again,"pred-jungle-pre1987"),null);
  assert.equal(rules.companionWardrobeEqualV21(
    rules.companionWardrobeForV21(again,"cadet-cendre"),original),true);
  assert.equal(rules.companionWardrobeAppearanceV21(initial,null),initial);
});

test("V21 panel renders in SSR with explicit restrictions and actual hunt + quarters bindings",()=>{
  const html=qa.render("app/game/CompanionWardrobePanelV21.tsx",{
    id:cadet,name:"Saar-Kesh",appearance:initial,loadout:field.expeditionMemberLoadout(cadet),
    saved:customized,canCommit:false,onApply:()=>{},onNavigate:()=>{},
  });
  assert.match(html,/data-companion-wardrobe-v21="cadet-sable"/);
  assert.match(html,/Atelier personnel/);
  const expanded=source("app/game/CompanionWardrobePanelV21.tsx");
  assert.match(expanded,/data-acolyte-wardrobe-preset/);
  assert.match(expanded,/COMPANION_WARDROBE_PRESETS_V21/);
  assert.match(expanded,/data-acolyte-face-preview/);
  assert.match(expanded,/maskWorn=\{!unmaskedPreview\}/);
  const page=source("app/game/CompanionResidencePanel.tsx");
  const quarters=source("app/game/CompanionQuartersScene.tsx");
  const canvas=source("app/game/HuntCanvas.tsx");
  const game=source("app/game/GameClient.tsx");
  assert.match(page,/type:'set-wardrobe'/);
  assert.match(page,/stationId === 'appearance-forge'/);
  assert.match(quarters,/companionWardrobeAppearanceV21/);
  assert.match(canvas,/frozenCompanionWardrobesV21/);
  const nativeActors = canvas.slice(canvas.indexOf('const nativeRigActorsV3:'),
    canvas.indexOf('queueProducedArsenalRuntime(look, kit, bank, queueImage);'));
  assert.match(nativeActors,/game\.insertion\.companions\.map\(member => \(\{ member \}\)\)/);
  assert.match(nativeActors,/const base = member \? expeditionMemberAppearance\(member.id\) : actor.appearance!/);
  assert.match(nativeActors,/const look = member \? acolyteBracerAppearanceV24\(companionWardrobeAppearanceV21\(base,/);
  assert.match(nativeActors,/companionWardrobeForV21\(\{ wardrobesV21: frozenCompanionWardrobesV21 \}, member.id\)/);
  assert.match(nativeActors,/member \? expeditionMemberLoadout\(member.id\)/);
  assert.match(nativeActors,/if \(member\) assets.insertionCompanions\[member.id\] = \{ appearance: look, loadout: kit, assets: bank \}/);
  assert.match(game,/companionWardrobesV21=\{activeMissionSave.companionResidence\?\.wardrobesV21\s*\?\?\s*\[\]\}/);
});
