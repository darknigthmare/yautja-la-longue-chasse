import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
const qa=homeworldSceneSsrV78();
const posts=qa.load('app/game/systems/homeworldCapitalPopulationV115.ts');
const street=qa.load('app/game/systems/homeworldStreetContactsV100.ts');
const world=qa.load('app/game/systems/homeworldWorldV77.ts');
const urban=qa.load('app/game/systems/homeworldUrbanPopulationV78.ts');
const civic=qa.load('app/game/systems/homeworldCivicWorldV80.ts');
const navigation=qa.load('app/game/systems/homeworldNavigationV77.ts');
const visibility=qa.load('app/game/systems/homeworldResidentVisibilityV100.ts');
const publicLife=qa.load('app/game/systems/homeworldPublicLifeV112.ts');
const geometry=qa.load('app/game/systems/homeworldGeometryV64.ts');
const body={halfWidth:36,halfDepth:26};
const context=post=>({actor:post.approach,levelId:post.levelId,seconds:0});
function distanceToSegment(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);}
test('V115: ten supported, visible, non-solid posts keep a real unobstructed approach and old circulation margins',()=>{
 assert.equal(posts.HOMEWORLD_CAPITAL_POSTS_V115.length,10);
 assert.equal(urban.HOMEWORLD_URBAN_EXTRAS_V78.length,22);
 const postIds=new Set(posts.HOMEWORLD_CAPITAL_POSTS_V115.map(p=>p.id));
 const old=[...world.HOMEWORLD_RESIDENTS_V77,...urban.HOMEWORLD_URBAN_EXTRAS_V78.filter(r=>!postIds.has(r.id)),...publicLife.HOMEWORLD_PUBLIC_LIFE_V112];
 for(const post of posts.HOMEWORLD_CAPITAL_POSTS_V115){
  const actor=street.homeworldStreetContactV100(post.id);assert(actor,post.id);
  assert.equal(urban.HOMEWORLD_URBAN_EXTRAS_V78.filter(r=>r.id===post.id).length,1);
  assert.equal(actor.speed,0);assert.equal(actor.solid,false);assert.equal(actor.saveVisit,false);
  assert.equal(civic.homeworldCivicWalkableV80(post.levelId,post.point,body),true,post.id+' entire body');
  assert.equal(civic.homeworldCivicWalkableV80(post.levelId,post.approach,body),true,post.id+' approach body');
  assert.equal(visibility.homeworldResidentOccludedV100(post.levelId,post.point),false,post.id+' visible');
  assert.equal(navigation.homeworldRouteSegmentV77(post.levelId,post.approach,post.point),true,post.id+' approach');
  assert.equal(street.homeworldStreetContactReachedV100(post.id,context(post)),actor,post.id);
  assert.equal(street.nearestHomeworldStreetContactV100(context(post))?.id,post.id,post.id+' unambiguous interaction');
  for(const resident of old.filter(r=>r.levelId===post.levelId))for(let i=1;i<resident.path.length;i++)
   assert(distanceToSegment(post.point,resident.path[i-1],resident.path[i])>=90,post.id+' old route '+resident.id);
  const protectedPoints=[...world.HOMEWORLD_POINTS_V77.filter(p=>p.levelId===post.levelId),...world.HOMEWORLD_BUILDINGS_V77.filter(b=>b.levelId===post.levelId).map(b=>geometry.homeworldBuildingDoorwayV64(b).threshold),...world.HOMEWORLD_CONNECTORS_V77.flatMap(c=>[c.from,c.to]).filter(p=>p.levelId===post.levelId).map(p=>p.point)];
  for(const p of protectedPoints)assert(Math.hypot(post.point.x-p.x,post.point.y-p.y)>=130,post.id+' protected point');
 }
});
test('V115: real native world routes reach all ten approaches from port arrival',()=>{
 for(const post of posts.HOMEWORLD_CAPITAL_POSTS_V115){
  const route=navigation.homeworldWorldRouteV77({levelId:'0',point:{x:7780,y:4480}},{levelId:post.levelId,point:post.approach});
  assert.equal(route.status,'reachable',post.id);
  for(const segment of route.segments.filter(s=>s.points))for(let i=1;i<segment.points.length;i++)
   assert.equal(navigation.homeworldRouteSegmentV77(segment.levelId,segment.points[i-1],segment.points[i]),true,post.id);
 }
});
test('V115: static source families render at their actual floor and remain fixed across pause/resume time',()=>{
 for(const post of posts.HOMEWORLD_CAPITAL_POSTS_V115){
  const actor=street.homeworldStreetContactV100(post.id),p=geometry.homeworldProjectGroundV64(post.point,world.homeworldLevelV77(post.levelId).elevation);
  for(const seconds of [0,5,37,86400]){
   const pose=world.homeworldResidentPoseV77(actor,seconds);assert.equal(pose.moving,false);assert.equal(pose.x,post.point.x);assert.equal(pose.y,post.point.y);
   const html=qa.render('app/game/HomeworldWorldSceneV77.tsx',{actor:post.approach,levelId:post.levelId,seconds,activeDoorId:null,activePointId:null,activeStreetContactV100:post.id,camera:{x:p.x-350,y:p.y-350,viewWidth:700,viewHeight:700}});
   assert(html.includes('data-homeworld-resident="'+post.id+'"'),post.id);
   assert(html.includes('data-homeworld-npc-role-v84="'+post.variantRole+'"'),post.id+' family');
   assert(html.includes('data-homeworld-street-label-v100="'+post.id+'"'),post.id+' label');
   assert(!html.includes('data-homeworld-resident="'+post.id+'" data-moving="true"'));
  }
 }
});
test('V115: original professional origins have local conversation only, and the same interaction guards apply',()=>{
 assert.equal(posts.HOMEWORLD_CAPITAL_POSTS_V115.filter(p=>p.id.startsWith('capital-v115:')).length,6);
 for(const post of posts.HOMEWORLD_CAPITAL_POSTS_V115){
  const actor=street.homeworldStreetContactV100(post.id),before=JSON.stringify(actor);
  const words=street.homeworldStreetConversationV100(actor,'work',0,false);assert(words.includes(post.work));
  const rhythm=street.homeworldStreetConversationV100(actor,'rhythm',900,false);assert(rhythm.startsWith('Poste de travail'));assert(rhythm.includes(post.origin));assert(!rhythm.includes('reprendre le même passage'));
  for(const patch of [{levelId:post.levelId==='0'?'-1A':'0'},{interiorId:'dock-control'},{inTransit:true},{suspended:true},{seconds:NaN},{actor:{x:post.point.x+200,y:post.point.y}}])
   assert.equal(street.homeworldStreetContactReachedV100(post.id,{...context(post),...patch}),null);
  assert.equal(JSON.stringify(actor),before);
 }
 assert.equal(posts.homeworldCapitalPostV115('capital-v115:slums-mechanic').levelId,'-1A');
 assert.equal(posts.homeworldCapitalPostV115('capital-v115:slums-trader').levelId,'-1A');
 assert.deepEqual(posts.HOMEWORLD_CAPITAL_POSTS_V115.filter(p=>p.id.includes('watchers')).map(p=>p.levelId),['-1B','-1C']);
 assert.equal(posts.homeworldCapitalPostV115(null),null);
});
