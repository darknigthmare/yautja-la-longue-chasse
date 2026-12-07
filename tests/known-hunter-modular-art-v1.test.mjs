import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const art=qa.load('app/game/systems/knownYoungBloodModularArtV1.ts');
const profiles=qa.load('app/game/systems/historicalYoungBloodsV1.ts');
const roster=qa.load('app/game/systems/planetInsertion.ts');

test('source assemblies cover Exalted, Dark, AVP trio, Jungle and City with no false 1:1 sprites',()=>{
 const list=art.KNOWN_HUNTER_MODULAR_ART_V1;
 assert.equal(list.length,7);
 assert.equal(art.KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.assemblies,7);
 assert.equal(art.KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.generatedSprites,0);
 assert.equal(art.KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.validated1to1,0);
 assert.equal(new Set(list.map(x=>x.actorId)).size,7);
 const pieces=list.flatMap(a=>a.parts);
 assert.equal(pieces.length,59);
 assert.equal(art.KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.pieces,59);
 for(const pack of list){
   assert.ok(pack.requiredViews.includes('back'));
   assert.ok(pack.requiredViews.includes('left-profile') && pack.requiredViews.includes('right-profile'));
   assert.ok(pack.requiredViews.includes('maskless'));
   assert.equal(Object.keys(pack.compatibleBodyMorphs).length,6);
   assert.equal(pack.assetProductionStatus,'NOT_GENERATED');
   assert.equal(pack.rigValidationStatus,'UNVERIFIED');
   assert.ok(pack.actions.length>=8);
   assert.ok(roster.EXPEDITION_MEMBERS.some(x=>x.id===pack.actorId),
     pack.actorId+' must have a real campaign actor');
   assert.equal(pack.parts.length,new Set(pack.parts.map(x=>x.id)).size);
   for(const part of pack.parts){
     assert.equal(part.sourceAssetPath,null);
     assert.equal(part.sourceScale,null);
     assert.equal(part.sourcePerspective,null);
     assert.equal(part.pivotX,null);
     assert.equal(part.pivotY,null);
     assert.equal(part.frameCount,0);
     assert.equal(part.certified1to1,false);
   }
 }
});

test('historic Jungle and City use existing game presets, not newly invented film-like masks',()=>{
 const original={ 'pred-jungle-pre1987':'jungle-hunter','pred2-city-pre1997':'city-hunter',
 'avp-scar-pre2004':'scar','avp-celtic-pre2004':'celtic','avp-chopper-pre2004':'chopper'};
 for(const [id,preset] of Object.entries(original)){
   assert.equal(profiles.historicalYoungBloodV1(id).sourcePresetId,preset);
   assert.equal(profiles.historicalYoungBloodAppearanceV1(id).presetId,preset);
   assert.ok(art.KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.existingPresets.includes(preset));
   assert.ok(art.KNOWN_HUNTER_MODULAR_ART_V1.some(x=>x.actorId===id));
 }
});

test('Dev page references correct existing file and does not claim animation certificates',()=>{
 const code=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
 assert.match(code,/knownYoungBloodModularArtV1/);
 assert.match(code,/data-dev-modular-weapon-art-v9/);
 assert.match(code,/data-weapon-art-blueprint/);
 assert.match(code,/art 1:1|1:1/);
 assert.doesNotMatch(code,/knownHunterModularArtV1/);
});
