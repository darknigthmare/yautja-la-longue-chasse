import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const scene=qa.load('app/game/CompanionQuartersScene.tsx');
const clan=qa.load('app/game/systems/clanShipInterior.ts');
const personal=qa.load('app/game/systems/shipInterior25d.ts');
const rig=qa.load('app/game/hunterRig.ts').HUNTER_RIG_CANVAS;
const v22=qa.load('app/game/shipInteriorV22.ts').SHIP_LEVEL_ART_V22;
const v23=qa.load('app/game/shipInterior25dArt.ts').SHIP_INTERIOR_25D_ART;
const clanArt=qa.load('public/game/clan-ship/props/manifest.json').assets;
const variants=qa.load('app/game/systems/homeworldNpcVariantsV84.ts');
const crew=qa.load('app/game/clanShipCrew.ts');
const pilotArt=qa.load('app/game/companionPilotArt.ts').COMPANION_PILOT_ART;
const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const point=(site,socket)=>site==='clan'?{x:socket.x,y:socket.y}
 :{x:socket.x,y:240+personal.projectShipInterior25d(socket).y};
function paint(site,fixture,asset){
 const position=point(site,fixture),bounds=asset.alphaBounds;
 // The actual NativeArt/Art contract sizes the painted alpha, not the full
 // nominal fixture rectangle or opaque source canvas.
 const scale=Math.min(fixture.width/bounds.width,fixture.height/bounds.height);
 return{x:position.x-bounds.width*scale/2,y:position.y-bounds.height*scale,
  width:bounds.width*scale,height:bounds.height*scale};
}
function furniture(site){
 const room=site==='clan'?clan.CLAN_SHIP_INTERIOR_ROOMS.soins:personal.SHIP_INTERIOR_25D_ROOMS['medical-bay'];
 return room.fixtures.map(fixture=>({id:fixture.id,rectangle:paint(site,fixture,
  fixture.id==='medical-terminal'?v22.archiveTerminal:site==='clan'?clanArt['medical-bed']:v23.medbayBed)}));
}
function body(site,id,position){
 const height=site==='personal'?147:168;
 if(id==='karhek'||id==='saketh'){
  const width=site==='personal'?108:120,scale=width/rig.width;
  // Include transparent canvas and an extra 16px around deformed native rig
  // layers. This is deliberately wider than the anatomical body.
  return{x:position.x-width/2-16,y:position.y-2-rig.groundY*scale-16,
   width:width+32,height:rig.height*scale+32};
 }
 const variant=id==='lance-fendue'?null:variants.homeworldNpcVariantV84(
  crew.clanShipCrewArtIdentity(id),crew.CLAN_SHIP_CREW_ART_ROLES[id]);
 const asset=variant??pilotArt[id],bounds=asset.alphaBounds;
 const pivot=asset.pivot??{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height-1};
 const scale=variant?height/bounds.height:Math.min(125/bounds.width,height/bounds.height);
 // Clan bodies face left in the existing renderer; native pilots do not.
 const x=variant?position.x-(bounds.x+bounds.width-pivot.x)*scale:position.x+(bounds.x-pivot.x)*scale;
 return{x,y:position.y-2+(bounds.y-pivot.y)*scale,width:bounds.width*scale,height:bounds.height*scale};
}
const ids=['ash-scar','cold-trace','karhek','lance-fendue','saketh'];

test('every installed medical body and its readable label clear the actual painted furniture at both roster limits',()=>{
 for(const site of ['clan','personal']){
  const roster=site==='clan'?ids:['ash-scar','cold-trace','karhek','saketh'];
  const fixtures=furniture(site);
  for(const id of roster){
   const socket=scene.companionMedicalSocket(site,id,roster),position=point(site,socket);
   const fullBody=body(site,id,position),label={x:position.x-socket.width/2,y:position.y+socket.labelTop,width:socket.width,height:68};
   assert(label.y>=0,'the label remains inside the authored room canvas');
   assert(!overlaps(fullBody,label),site+' '+id+' label clears the complete body');
   for(const fixture of fixtures){
    assert(!overlaps(fullBody,fixture.rectangle),site+' '+id+' full body clears '+fixture.id);
    assert(!overlaps(label,fixture.rectangle),site+' '+id+' name/status clears '+fixture.id);
   }
  }
 }
});

test('the previous rear console placements really intersect the right patient and are not accepted as a regression',()=>{
 for(const site of ['clan','personal']){
  const room=site==='clan'?clan.CLAN_SHIP_INTERIOR_ROOMS.soins:personal.SHIP_INTERIOR_25D_ROOMS['medical-bay'];
  const current=room.fixtures.find(fixture=>fixture.id==='medical-terminal');
  const previous={...current,y:site==='clan'?550:280};
  const socket=scene.companionMedicalSocket(site,'saketh',['karhek','saketh']);
  assert(overlaps(body(site,'saketh',point(site,socket)),paint(site,previous,v22.archiveTerminal)),
   'this geometric check detects the console/body occlusion seen in the failed screenshots');
 }
});

test('a reserved medical alcove badge has no shared envelope with any patient label',()=>{
 const reserve=scene.companionQuarterSocket('clan',3);
 const reservedBadge={x:reserve.x-80,y:reserve.y-reserve.height-85,width:160,height:24};
 for(let count=1;count<=5;count++){
  const roster=ids.slice(0,count);
  for(const id of roster){
   const socket=scene.companionMedicalSocket('clan',id,roster);
   assert(!overlaps(reservedBadge,{x:socket.x-socket.width/2,y:socket.y+socket.labelTop,width:socket.width,height:68}));
  }
 }
});

test('translated medical furniture preserves real motor routes between both doors and the service in both bays',()=>{
 for(const site of ['clan','personal']){
  const isClan=site==='clan',api=isClan?clan:personal,roomId=isClan?'soins':'medical-bay';
  const room=isClan?clan.CLAN_SHIP_INTERIOR_ROOMS.soins:personal.SHIP_INTERIOR_25D_ROOMS['medical-bay'];
  const targets=[...room.doors.map(door=>({x:door.x,y:door.y})),isClan?room.servicePoint:room.station.approach];
  const planPath=isClan?api.planClanShipInteriorPath:api.planShipInterior25dPath;
  const stepPath=isClan?api.stepClanShipInteriorPath:api.stepShipInterior25dPath;
  const walkable=isClan?api.isClanShipInteriorWalkable:api.isShipInterior25dWalkable;
  const segment=isClan?api.isClanShipInteriorSegmentWalkable:api.isShipInterior25dSegmentWalkable;
  for(const [fromIndex,from]of targets.entries())for(const [toIndex,to]of targets.entries()){
   if(fromIndex===toIndex)continue;
   const plan=planPath(roomId,from,to);assert(plan,site+' real route '+fromIndex+'→'+toIndex);
   let actor={...from,facing:1},remaining=plan.points.slice(1),steps=0;
   while(remaining.length&&steps++<1600){
    const next=stepPath(roomId,actor,remaining,1/60);
    assert(!next.blocked,site+' motor does not hit relocated furniture');
    assert(walkable(roomId,next.actor));assert(segment(roomId,actor,next.actor));
    actor=next.actor;remaining=next.remaining;
   }
   assert(steps<1600);assert(Math.hypot(actor.x-to.x,actor.y-to.y)<.06);
  }
 }
});
