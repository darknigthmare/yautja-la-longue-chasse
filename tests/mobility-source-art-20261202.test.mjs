import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {mobilitySourceLoader} from './mobility/load-source.mjs';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
const load=mobilitySourceLoader();
const {MOBILITY_CATALOGUE}=load('app/game/systems/mobility/catalogue.ts');
const {MOBILITY_SOURCE_ART,mobilitySourceArt,mobilitySourceDimensionsMatch}=load('app/game/systems/mobility/sourceArt.ts');
const qa=homeworldSceneSsrV78();
const historical=JSON.parse(fs.readFileSync('docs/campagne/mobilite/LIVRAISON_HD_31_40_20261106.json','utf8'));

test('native catalogue previews preserve original source identity and bytes',()=>{
 assert.equal(MOBILITY_SOURCE_ART.length,40);
 assert.equal(MOBILITY_SOURCE_ART.filter(art=>art.eligible).length,38);
 assert.equal(MOBILITY_SOURCE_ART.filter(art=>art.eligible&&!art.alreadyPublic).length,28);
 for(const art of MOBILITY_SOURCE_ART){
  const original=historical.entries.find(entry=>entry.path===art.sourcePath);
  assert(original,art.id);assert.equal(original.catalogue_id,art.id);
  assert.equal(art.sourceBlob,original.git_blob_sha1);assert.equal(art.sha256,original.sha256);
  if(!art.eligible)continue;
  const bytes=fs.readFileSync('public'+art.src);
  assert.equal(bytes.length,art.bytes,art.id);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),art.sha256,art.id);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),art.sourceBlob,art.id);
  assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.equal(bytes.readUInt32BE(16),art.width);assert.equal(bytes.readUInt32BE(20),art.height);
 }
});

test('missing or explicitly incorrect sources never borrow another model',()=>{
 for(const id of ['blade_fighter_k93','hunter_speeder','unknown','swamp_strider_mount'])assert.equal(mobilitySourceArt(id),null,id);
 for(const id of ['blade_fighter_k93','hunter_speeder']){
  const model=MOBILITY_CATALOGUE.find(item=>item.id===id);
  assert.equal(model.previewPath,null);
  const html=qa.render('app/game/MobilitySourcePreview.tsx',{modelId:id,name:model.name,silhouette:model.silhouette});
  assert.match(html,/data-mobility-source-state="correction-required"/);assert(!html.includes('<img'));
 }
});

test('the real catalogue resolves each eligible image without changing acquisition or driving',()=>{
 assert.equal(MOBILITY_CATALOGUE.length,50);
 assert.deepEqual(MOBILITY_CATALOGUE.filter(model=>model.shopEnabled).map(model=>model.id),['clan_hoverbike']);
 assert.deepEqual(MOBILITY_CATALOGUE.filter(model=>model.trialEnabled).map(model=>model.id),['clan_hoverbike','scout_grav_sled','sand_skimmer','trophy_carrier']);
 for(const art of MOBILITY_SOURCE_ART){
  const model=MOBILITY_CATALOGUE.find(item=>item.id===art.id);assert(model);
  assert.equal(model.index,art.index);assert.equal(model.previewPath,art.eligible?art.src:null);
  assert.equal(model.sourcePath,art.sourcePath);assert.equal(model.artValidated,false);assert.equal(model.canonValidated,false);
  if(!art.eligible)continue;
  assert.equal(art.artValidated,false);assert.equal(art.canonValidated,false);assert.equal(art.motionStatus,'single-pose-static');
  const html=qa.render('app/game/MobilitySourcePreview.tsx',{modelId:art.id,name:model.name,silhouette:model.silhouette});
  assert(html.includes('src="'+art.src+'"'),art.id);assert(html.includes('data-mobility-source-blob="'+art.sourceBlob+'"'),art.id);
  assert.match(html,/width="1536" height="1024"/);assert(html.includes('fidélité artistique non certifiée'));
  assert(mobilitySourceDimensionsMatch(art,1536,1024));
  for(const [width,height]of [[1024,1536],[0,0],[1536,1023],[NaN,1024]])assert(!mobilitySourceDimensionsMatch(art,width,height),art.id);
 }
});
