import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import sharp from 'sharp';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78(),art=qa.load('app/game/systems/homeworldRegionalWatchArtV86.ts');
const region=qa.load('app/game/systems/homeworldRegionsV68.ts');
const geometry=qa.load('app/game/systems/homeworldGeometryV64.ts');
const life=qa.load('app/game/systems/homeworldVillageLifeV69.ts');
const source=art.HOMEWORLD_REGIONAL_WATCH_ART_V86;
const before=JSON.stringify(region.HOMEWORLD_REGIONS_V68);
const query=(id,resident=region.HOMEWORLD_REGIONS_V68[id].residents.find(n=>n.id==='watcher-b'))=>
 ({regionId:id,clanName:region.HOMEWORLD_REGIONS_V68[id].clan,resident});

test('actual clan and watch job bindings apply only to stationary classic adults, without changing any resident',()=>{
 let assigned=0;
 for(const[id,definition]of Object.entries(region.HOMEWORLD_REGIONS_V68))for(const resident of definition.residents){
  const choices=art.regionalWatchVariantsV86(query(id,resident));
  if(resident.id==='watcher-b'){
   assigned++;assert.equal(choices.length,2);assert.equal(choices[0].sourceRole,'sentinelle');
   for(const candidate of choices){assert.equal(candidate.clanName,definition.clan);assert.equal(candidate.regionId,id);assert.equal(candidate.lifeStage,'adult');assert.equal(candidate.morphId,resident.morphId);assert.equal(candidate.kind,'npc');}
  }else assert.deepEqual(choices,[],id+'/'+resident.id+' must retain its original body');
 }
 assert.equal(assigned,source.bindings.length);assert.equal(assigned,Object.keys(region.HOMEWORLD_REGIONS_V68).length);
 assert.equal(JSON.stringify(region.HOMEWORLD_REGIONS_V68),before);
});

test('a walking-route pause, mismatched role/clan/morphology and foreign variants never borrow a static guard',()=>{
 const good=query('storm-chain'),variants=art.regionalWatchVariantsV86(good);
 assert(art.regionalWatchArtV86(good));
 for(const changed of[
  {...good,moving:true},{...good,clanName:'Maisons des Braises'},
  {...good,resident:{...good.resident,morphId:'super'}},{...good,resident:{...good.resident,morphId:'young'}},
  {...good,resident:{...good.resident,role:'Soigneuse'}},
  {...good,resident:{...good.resident,route:[good.resident.route[0],{x:500,y:2800}]},moving:false},
  {...good,assetId:source.profiles.find(p=>p.regionId==='ash-marches').assetId},
  {...good,assetId:'not-installed'},
 ])assert.equal(art.regionalWatchArtV86(changed),null);
 assert.equal(art.regionalWatchArtV86({...good,assetId:variants[1].assetId}),variants[1]);
 const html=qa.render('app/game/HomeworldRegionalWatchV86.tsx',{query:{...good,moving:true},children:React.createElement('span',{'data-preserved-body':'classic'})});
 assert.match(html,/data-preserved-body="classic"/);assert.doesNotMatch(html,/data-homeworld-regional-watch-v86/);
});

test('installed native PNGs retain exact bytes, RGBA transparency, full figure margins and the documented sole socket',async()=>{
 // Installed imports and the documented sole baseline are tracked; the producer ZIP's workstation extraction is not.
 const catalogue=JSON.parse(fs.readFileSync('app/game/data/recentSpriteLibraryV85.json','utf8'));
 const soles=JSON.parse(fs.readFileSync('tests/fixtures/regional-watch-sole-v86.json','utf8'));
 assert.equal(soles.profiles.length,source.profiles.length);
 for(const profile of source.profiles){
  const bytes=fs.readFileSync('public'+profile.src),original=catalogue.assets.find(p=>p.packId==='guards-v4'&&p.identityId===profile.identityId),sole=soles.profiles.find(p=>p.identityId===profile.identityId);
  assert(original);assert(sole);assert.equal(original.src,profile.src);assert.deepEqual([original.width,original.height],[profile.width,profile.height]);assert.equal(createHash('sha256').update(bytes).digest('hex'),profile.sha256);assert.equal(profile.sha256,original.sha256);
  const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,profile.width);assert.equal(info.height,profile.height);assert.equal(info.channels,4);
  let left=info.width,top=info.height,right=0,bottom=0,transparent=0,min=255,max=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const alpha=data[(y*info.width+x)*4+3];min=Math.min(min,alpha);max=Math.max(max,alpha);if(alpha===0)transparent++;
   if(alpha>=16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}
  }
  assert.deepEqual({left,top,right,bottom},profile.boundsAlpha16);assert.deepEqual([min,max],profile.alphaRange);assert.equal(min,0);
  assert(left>0&&top>0&&right<info.width&&bottom<info.height,'no significant figure pixel clipped at a canvas edge: '+profile.assetId);
  assert.equal(Number((transparent/(info.width*info.height)).toFixed(6)),profile.fullyTransparentFraction);
  assert.deepEqual(profile.pivotPixels,sole.pivotPixels);assert.equal(profile.bodyTopY,sole.bodyTopY);assert.equal(profile.soleY,sole.soleY);assert.equal(profile.bodyHeightPixels,sole.soleY-sole.bodyTopY);
 }
});

test('full source canvas has one uniform scale, unchanged sole origin and no simulated walk or facing mirror',()=>{
 const q=query('storm-chain'),profile=art.regionalWatchArtV86(q),p=art.regionalWatchPlacementV86(profile);
 assert.equal(p.left+profile.pivotPixels.x*p.scale,0);assert.equal(p.top+profile.soleY*p.scale,0);
 assert(Math.abs(p.width/p.height-profile.width/profile.height)<1e-10);assert(Math.abs(p.top+profile.bodyTopY*p.scale+100)<1e-10);
 const html=qa.render('app/game/HomeworldRegionalWatchV86.tsx',{query:q,children:React.createElement('span',{'data-preserved-body':'classic'})});
 assert.match(html,/data-native-clip="single-pose-static"/);assert.match(html,/data-native-frame="0"/);
 assert(html.includes(profile.src));assert(html.includes(profile.sha256));assert.doesNotMatch(html,/walk-|background-position|scaleX|data-preserved-body/);
 const explicit=qa.render('app/game/HomeworldRegionalWatchV86.tsx',{query:{...q,assetId:'not-installed'},children:React.createElement('span',{'data-preserved-body':'classic'})});
 assert.match(explicit,/data-preserved-body="classic"/);assert.doesNotMatch(explicit,/data-homeworld-regional-watch-v86/);
});

test('an acknowledged watch uniform never overrides an explicit source or the role and route restrictions',()=>{
 for(const id of Object.keys(region.HOMEWORLD_REGIONS_V68)){
  const q={...query(id),reportReceived:true};
  const [sentinel,watch]=art.regionalWatchVariantsV86(q);
  assert.equal(art.regionalWatchArtV86(q),watch);
  assert.equal(art.regionalWatchArtV86({...q,assetId:sentinel.assetId}),sentinel);
  assert.equal(art.regionalWatchArtV86({...q,assetId:'unavailable'}),null);
  assert.equal(art.regionalWatchArtV86({...q,moving:true}),null);
  assert.equal(art.regionalWatchArtV86({...q,resident:{...q.resident,role:'Soigneuse'}}),null);
  assert.equal(art.regionalWatchArtV86({...q,resident:{...q.resident,route:[...q.resident.route,{x:10,y:15}]}}),null);
  const p=art.regionalWatchPlacementV86(watch);
  assert(Math.abs(p.top+watch.soleY*p.scale)<1e-8);
  assert(Math.abs(p.left+watch.pivotPixels.x*p.scale)<1e-8);
  assert(Math.abs(p.top+watch.bodyTopY*p.scale+100)<1e-8);
 }
});

test('ten native posts keep the sentry until the report receipt and restore the local watch on reload',()=>{
 const save=qa.load('app/game/save.ts').defaultSave('2026-10-07T18:00:00.000Z');
 const selected=new Set();
 for(const [id,definition] of Object.entries(region.HOMEWORLD_REGIONS_V68)){
  // Start with a prepared investigation. Interact with the real guide, then
  // separate the pending step from acknowledgement and JSON readback.
  const base=region.createHomeworldRegionV68(id,'watch-report',true);
  const guide=definition.residents.find(n=>n.id==='guide'),tracking=region.REGION_TRACK_IDS_V68.includes(id);
  const ready=region.normalizeHomeworldRegionV68({...base,tick:7200,walked:14000,
   actor:{...base.actor,x:guide.x,y:guide.y+95},greeted:['guide'],traces:['trail-1','trail-2','trail-3'],
   observedTicks:tracking?90:0,eventReceipts:[tracking?'track':'survey']});
  assert(ready,id);
  const pending=region.stepHomeworldRegionV68(ready,{interact:true});
  assert.equal(pending.pendingFieldEvent?.action,'report',id);
  assert.equal(pending.reported,true);
  assert(region.normalizeHomeworldRegionV68(pending));
  const render=(checkpoint,guestsV150)=>qa.render('app/game/HomeworldRegionV68.tsx',
   {save,regionId:id,checkpoint,guestsV150,onCheckpoint:()=>true,onReachCity:()=>true});
  const [sentinel,watch]=art.regionalWatchVariantsV86(query(id));
  const waiting=render(pending);
  assert(waiting.includes(sentinel.src)&&!waiting.includes(watch.src),id+' pending');
  const ack=region.acknowledgeHomeworldRegionEventV68(pending);
  const restored=region.normalizeHomeworldRegionV68(JSON.parse(JSON.stringify(ack)));
  assert(restored?.eventReceipts.includes('report'));
  const current=render(restored);
  assert(current.includes(watch.src)&&current.includes(watch.sha256)&&!current.includes(sentinel.src),id+' received');
  assert.equal((current.match(/data-homeworld-regional-watch-v86="watcher-b"/g)??[]).length,1,id);
  assert(current.includes('data-source-role-v86="guetteur"'));
  selected.add(watch.src);
  const visit=render(restored,()=>[{residentId:'watcher-b',inside:false,x:450,y:2850,moving:false,label:'En visite'}]);
  assert(visit.includes('data-region-resident="guest-watcher-b"'));
  assert(!visit.includes('data-homeworld-regional-watch-v86='),id+' guest');
 }
 assert.equal(selected.size,10);
 assert.equal(JSON.stringify(region.HOMEWORLD_REGIONS_V68),before);
});

test('the genuine regional renderer mounts one native static watcher at the existing ground origin and preserves player/mobile actors',()=>{
 const save=qa.load('app/game/save.ts').defaultSave('2026-10-07T18:00:00.000Z');
 for(const[id,definition]of Object.entries(region.HOMEWORLD_REGIONS_V68)){
  const watcher=definition.residents.find(n=>n.id==='watcher-b');
  const checkpoint=region.createHomeworldRegionV68(id,'QA-native-watch',true);
  // In the shore layouts the eastern side belongs to a house foundation.
  // Use the unchanged public northern approach, not an invalid save fixture.
  checkpoint.actor={...checkpoint.actor,x:watcher.x,y:watcher.y-120};
  assert(region.isHomeworldRegionWalkableV68(id,'village',checkpoint.actor,checkpoint.tick));
  assert(region.normalizeHomeworldRegionV68(checkpoint),'genuine checkpoint must survive readback');
  const html=qa.render('app/game/HomeworldRegionV68.tsx',{save,regionId:id,checkpoint,onCheckpoint:()=>true,onReachCity:()=>true});
  assert.equal((html.match(/data-homeworld-regional-watch-v86=/g)??[]).length,1,id);
  assert.match(html,/data-homeworld-regional-watch-v86="watcher-b"/);assert.match(html,/data-region-player/);
  assert(html.includes('data-region-resident="watcher-b" style="left:'+watcher.x+'px;top:'+watcher.y*geometry.HOMEWORLD_GEOMETRY_V64.depthScale+'px;z-index:'+Math.round(watcher.y)));
  assert(html.includes('data-region-resident="watcher-a"'));assert(html.includes('data-body-morph="super"'));
  assert(html.includes('data-modular-homeworld-character'));
  // The watcher sits at the village's western edge. The dynamic community is
  // culled outside that camera; inspect it from its actual first resident pose.
  const citizen=life.HOMEWORLD_VILLAGE_LIFE_V69[id].residents[0];
  const pose=life.homeworldVillageResidentPoseV69(id,citizen,checkpoint.tick);
  const citizenView={...checkpoint,actor:{...checkpoint.actor,x:pose.x+100,y:pose.y}};
  const nearby=qa.render('app/game/HomeworldRegionV68.tsx',{save,regionId:id,checkpoint:citizenView,onCheckpoint:()=>true,onReachCity:()=>true});
  assert(nearby.includes('data-region-village-resident-v69="'+citizen.id+'"'));
  assert(nearby.includes('data-life-moving="true"'));assert(nearby.includes('data-modular-homeworld-character'));
 }
 assert.equal(JSON.stringify(region.HOMEWORLD_REGIONS_V68),before);
});
