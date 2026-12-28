import assert from 'node:assert/strict';
import test from 'node:test';
import {polygonHit} from '../app/game/spee/osm.ts';
import type {CitySurvey,PavedArea,RoadPiece} from '../app/game/spee/planetObstacles.ts';
import {PlatformCrowd,trackSide,waiting} from '../app/game/spee/platformCrowd.ts';

const area=(z0:number,z1:number,kind:'platform'|'square'='platform'):PavedArea=>({kind,x0:-60,x1:60,z0,z1,ring:[{x:-60,z:z0},{x:60,z:z0},{x:60,z:z1},{x:-60,z:z1}],holes:[]});
const rail={a:{x:-200,z:-3},b:{x:200,z:-3},length:400,kind:'rail'} as unknown as RoadPiece;
/** One square of the map holds everything; a post stands in the middle. */
const station=(squares:PavedArea[],roads=[rail])=>({square:(i:number,j:number)=>i===0&&j===0?{squares,roads}:undefined,volumes:(x:number,z:number,r:number,visit:(v:object)=>void)=>{if(Math.hypot(x,z-3)<r+.3)visit({kind:'roof',base:-Infinity});}}) as unknown as CitySurvey;
const play=(crowd:PlatformCrowd,data:CitySurvey,feared=false,want=8)=>crowd.wait(data,{x:1,z:3},null,feared,want,.05);

test('les voyageurs attendent sur le quai, derrière la ligne, tournés vers la voie',()=>{
  const deck=area(0,7),data=station([deck]),crowd=new PlatformCrowd();for(let i=0;i<20;i++)play(crowd,data);
  assert.equal(crowd.people.length,8);
  for(const w of crowd.people){
    assert.ok(w.z>=waiting.edge&&w.z<=7-waiting.edge&&polygonHit(deck,w.x,w.z));
    assert.ok(Math.cos(w.heading-Math.PI)>.8,'face à la voie');assert.ok(Math.hypot(w.x,w.z-3)>.6,'pas dans un poteau');
  }
  for(const a of crowd.people)for(const b of crowd.people)assert.ok(a===b||Math.hypot(a.x-b.x,a.z-b.z)>=waiting.apart);
});
test('un quai étroit et en biais se remplit aussi',()=>{
  const ring=[{x:-60,z:-56},{x:60,z:52},{x:60,z:60},{x:-60,z:-48}],slant:PavedArea={kind:'platform',ring,holes:[],x0:-60,x1:60,z0:-56,z1:60};
  const track={a:{x:-60,z:-61},b:{x:60,z:47},length:Math.hypot(120,108),kind:'rail'} as unknown as RoadPiece,crowd=new PlatformCrowd();
  for(let i=0;i<40;i++)play(crowd,station([slant],[track]),false,6);
  assert.equal(crowd.people.length,6);
});
test('ni place sans quai, ni quai sans train',()=>{
  const none=new PlatformCrowd();for(let i=0;i<20;i++)play(none,station([area(0,7,'square')]));assert.equal(none.people.length,0);
  for(let i=0;i<20;i++)play(none,station([area(40,47)]));assert.equal(none.people.length,0);
  assert.equal(trackSide(station([]),0,40),undefined);
});
test('un chasseur à visage découvert les fait fuir, sans qu’aucun tombe du quai',()=>{
  const deck=area(0,7),data=station([deck]),crowd=new PlatformCrowd();for(let i=0;i<20;i++)play(crowd,data);
  const near=crowd.people.filter(w=>Math.hypot(w.x-1,w.z-3)<waiting.startle),before=near.map(w=>Math.hypot(w.x-1,w.z-3));assert.ok(near.length>0);
  for(let i=0;i<120;i++){play(crowd,data,true);for(const w of crowd.people)assert.ok(polygonHit(deck,w.x,w.z));}
  near.forEach((w,i)=>assert.ok(Math.hypot(w.x-1,w.z-3)>before[i]));
});
