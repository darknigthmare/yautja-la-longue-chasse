import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  HUNTER_BODY_OPTIONS_V178, HUNTER_HEAD_OPTIONS_V178,
  selectHunterBodyV178, selectHunterHeadV178,
} from "../app/game/hunterAppearanceControlsV178.ts";
import {
  HUNTER_PIECE_IDS_V146, hunterFarGreaveColorPieceV178,
  normalizePieceColorsV146,
} from "../app/game/hunterPiecesV146.ts";
import { applyPhgBodyReferenceV177 } from "../app/game/phgCustomizationReferencesV177.ts";
import { normalizeHunterAppearanceV146 } from "../app/game/save.ts";

const base = normalizeHunterAppearanceV146({});

test("V178 lists exactly the six installed bodies and two head meshes", () => {
  const expected = ["classic","elder","super","feral","huntress","young"];
  assert.deepEqual(new Set(HUNTER_BODY_OPTIONS_V178.map(item=>item.id)),new Set(expected));
  assert.equal(HUNTER_BODY_OPTIONS_V178.length,6);
  assert.deepEqual(new Set(HUNTER_HEAD_OPTIONS_V178.map(item=>item.id)),new Set(["reference","legacy-clan"]));
  assert.equal(HUNTER_HEAD_OPTIONS_V178.length,2);
  assert.ok(HUNTER_BODY_OPTIONS_V178.every(x=>x.detail && x.label));
});

test("V178 body edits clear only the PHG identity, preserving cosmetics and outfit kit", () => {
  const phg = applyPhgBodyReferenceV177(base,"hunter-m");
  const customized = normalizeHunterAppearanceV146({
    ...phg,
    piecesV146: { shin:{ primary:"#135724" }, gauntlet:{accent:"#432123"} },
    headStyleId:"legacy-clan", biomaskId:null,
  });
  for(const item of HUNTER_BODY_OPTIONS_V178){
    const result = selectHunterBodyV178(customized,item.id);
    assert.equal(result.bodyMorphId,item.id);
    assert.equal(result.presetId,"custom");
    assert.equal(result.phgBodyReferenceIdV177,undefined);
    assert.deepEqual(result.piecesV146,customized.piecesV146);
    assert.equal(result.headStyleId,"legacy-clan");
    assert.equal(result.biomaskId,null);
    assert.equal(normalizeHunterAppearanceV146(result).bodyMorphId,item.id);
  }
  assert.strictEqual(selectHunterBodyV178(customized,"not-a-real-rig"),customized);
});

test("V178 face option keeps skin and mask independently and rejects unknown head ids",()=>{
  const chosen=selectHunterHeadV178(base,"legacy-clan");
  assert.equal(chosen.headStyleId,"legacy-clan");
  assert.equal(chosen.biomaskId,base.biomaskId);
  assert.equal(chosen.skinId,base.skinId);
  assert.equal(chosen.bodyMorphId,base.bodyMorphId);
  assert.equal(normalizeHunterAppearanceV146(chosen).headStyleId,"legacy-clan");
  assert.strictEqual(selectHunterHeadV178(base,"horned-phg-asset-unavailable"),base);
});

test("V178 far greave color is optional, backward compatible and stable across save normalization",()=>{
  assert.ok(HUNTER_PIECE_IDS_V146.includes("shin-far"));
  assert.equal(hunterFarGreaveColorPieceV178(base),"shin");
  const legacy=normalizeHunterAppearanceV146({...base,piecesV146:{shin:{primary:"#aabbcc"}}});
  assert.equal(hunterFarGreaveColorPieceV178(legacy),"shin");
  const rich=normalizeHunterAppearanceV146({...legacy,piecesV146:{
    shin:{primary:"#aabbcc"}, "shin-far":{primary:"#123456",accent:"#fedcba"}
  }});
  assert.equal(hunterFarGreaveColorPieceV178(rich),"shin-far");
  assert.equal(rich.piecesV146["shin-far"].primary,"#123456");
  assert.equal(rich.piecesV146.shin.primary,"#aabbcc");
  assert.deepEqual(normalizePieceColorsV146(rich.piecesV146),rich.piecesV146);
  assert.equal(hunterFarGreaveColorPieceV178({piecesV146:{shin:{primary:"#aabbcc"}}}),"shin");
});

test("V178 far greave uses the same cosmetic choice in preview, Homeworld and HuntCanvas",async()=>{
  const preview=await readFile(new URL("../app/game/HunterRigPreview.tsx",import.meta.url),"utf8");
  const homeworld=await readFile(new URL("../app/game/HomeworldModularHunter.tsx",import.meta.url),"utf8");
  const canvas=await readFile(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
  assert.match(preview,/slot\.shade \? hunterFarGreaveColorPieceV178\(appearance\)/);
  assert.match(homeworld,/far \? hunterFarGreaveColorPieceV178\(appearance\)/);
  assert.match(canvas,/piece: hunterFarGreaveColorPieceV178\(appearance\)/);
  assert.match(preview,/data-profile-facing=/);
});

test("V178 forge UI wires actual body/head/skin/dreads/armor into draft and saved commitment",async()=>{
  const forge=await readFile(new URL("../app/game/HunterPieceForgeV146.tsx",import.meta.url),"utf8");
  const client=await readFile(new URL("../app/game/GameClient.tsx",import.meta.url),"utf8");
  for(const attr of [
    "data-hunter-anatomy-v178","data-anatomy-morph","data-anatomy-head",
    "data-anatomy-mask","data-anatomy-skin","data-anatomy-dreads",
    "data-anatomy-dread-tint","data-anatomy-armor","data-anatomy-armor-tint",
    "data-armor-plate","data-phg-body-reference","data-phg-reference-filter","data-phg-reference-list",
  ]) assert.ok(forge.includes(attr),attr);
  assert.match(forge,/selectHunterBodyV178/);
  assert.match(forge,/selectHunterHeadV178/);
  assert.match(forge,/applyHunterLookChoice/);
  assert.match(forge,/normalizeHunterAppearanceV146\(\{/);
  assert.match(forge,/onOpenGauntletLocker/);
  assert.match(client,/onOpenGauntletLocker=\{newGamePhase \? undefined : \(\) => go\("armory"\)\}/);
  assert.equal((client.match(/facing=\{previewFacing\}/g)??[]).length,4);
  assert.equal((client.match(/onFacing=/g)??[]).length,2);
  assert.match(client,/previewMaskWorn && \(draftAppearanceV146 \?\? save\.appearance\)\.biomaskId !== null/);
  assert.match(client,/Les deux profils sont de véritables orientations du rig 2D/);
});
