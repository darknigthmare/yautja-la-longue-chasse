import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:[
 "export * from './app/game/systems/clanWarRtsGroupOrders';",
 "export * from './app/game/systems/clanWarOperationsV115';",
 "export * from './app/game/systems/clanWarMissionTerrainV116';",
 "export * from './app/game/systems/clanWarBibleV6';",
].join("\n"),resolveDir:process.cwd()},bundle:true,write:false,format:"esm",platform:"node",target:"es2022",logLevel:"silent"});
const war=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules=war.DEFAULT_WAR_RULES_V6;
const at=point=>point.x+","+point.y;
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function front(count=4){
 const initial=war.createWarOperationsV115(rules);
 const teamIds=initial.teams.slice(0,count).map(team=>team.id);
 const target=rules.territories.find(site=>site.id!==initial.baseId&&
  war.warMissionEligibleV115(initial,rules,site.id,teamIds)===null);
 assert.ok(target,"The actual V6 source must permit the chosen deployed teams");
 const launch=war.beginWarOperationV115(initial,"rts",target.id,teamIds,rules,1000);
 assert.equal(launch.accepted,true,launch.message);
 const state=war.toggleWarRtsRealtimeV115(launch.state,true).state;
 return {initial,state,teamIds,terrain:war.warMissionTerrainV116(target.id,rules)};
}
test("a four-team group gets distinct reachable goals without advancing combat, spending RAV or moving actors",()=>{
 const {state,teamIds,terrain}=front(),before=JSON.stringify(state);
 const plan=war.planWarRtsGroupOrder(state,teamIds,{x:4,y:2},"advance",rules);
 assert.equal(plan.valid,true,plan.message);assert.equal(plan.orders.length,4);
 assert.equal(new Set(plan.orders.map(order=>at(order.destination))).size,4);
 for(const order of plan.orders){
  const actor=state.active.rts.actors.find(unit=>unit.teamId===order.teamId);
  assert.deepEqual(order.route[0],{x:actor.x,y:actor.y});
  assert.deepEqual(order.route.at(-1),order.destination);
  assert.ok(distance(order.destination,plan.target)<=2);
  assert.ok(order.route.length<=54);
  for(let i=1;i<order.route.length;i++){
   assert.equal(distance(order.route[i-1],order.route[i]),1);
   assert.equal(terrain.walls.includes(at(order.route[i])),false);
   assert.equal(state.active.rts.actors.some(other=>other!==actor&&other.hp>0&&at(other)===at(order.route[i])),false);
  }
 }
 assert.deepEqual(war.planWarRtsGroupOrder(state,[...teamIds].reverse(),{x:4,y:2},"advance",rules),plan);
 const issued=war.issueWarRtsGroupOrder(state,teamIds,{x:4,y:2},"advance",rules);
 assert.equal(issued.accepted,true,issued.message);
 assert.equal(issued.state.clock,state.clock);assert.equal(issued.state.active.tick,state.active.tick);
 assert.equal(issued.state.serial,state.serial);assert.equal(issued.state.rav,state.rav);
 assert.deepEqual(issued.state.active.rts.actors,state.active.rts.actors);
 assert.deepEqual(issued.state.assignments,state.assignments);
 assert.deepEqual(issued.state.reports,state.reports);
 for(const order of plan.orders)assert.deepEqual(issued.state.active.rts.orders[order.teamId],
  {...order.destination,kind:"advance"});
 assert.equal(JSON.stringify(state),before,"Planning and confirmation never mutate their input");
 assert.equal(war.issueWarRtsGroupOrder(issued.state,teamIds,{x:4,y:2},"advance",rules).accepted,false,"Identical group orders do not need another write");
});
test("confirmation is one serializable update; only a subsequent real tactical tick moves the teams",()=>{
 const {state,teamIds,terrain}=front();
 const issued=war.issueWarRtsGroupOrder(state,teamIds,{x:4,y:2},"advance",rules);
 assert.equal(issued.accepted,true,issued.message);
 const restored=war.readWarOperationsV115(JSON.stringify(issued.state),rules);
 assert.deepEqual(restored,issued.state,"Existing V115 orders suffice for save/reload");
 const tick=war.stepWarRtsRealtimeV115(restored,rules);
 assert.equal(tick.accepted,true,tick.message);assert.ok(tick.state.active,"Initial live front remains active");
 assert.equal(tick.state.clock,state.clock+1);assert.equal(tick.state.active.tick,state.active.tick+1);
 assert.equal(tick.state.rav,state.rav);assert.equal(tick.state.serial,state.serial);
 const live=tick.state.active.rts.actors.filter(actor=>actor.hp>0);
 assert.equal(new Set(live.map(at)).size,live.length,"Realtime movement cannot overlap a formation or rival");
 let moved=0;
 for(const teamId of teamIds){
  const before=state.active.rts.actors.find(actor=>actor.teamId===teamId);
  const after=live.find(actor=>actor.teamId===teamId);
  assert.ok(after);assert.ok(distance(before,after)<=1,"One physical cell at most in one tick");
  if(distance(before,after))moved++;
  assert.equal(terrain.walls.includes(at(after)),false);
 }
 assert.ok(moved>0,"The new command really reaches the existing realtime movement loop");
 assert.deepEqual(war.readWarOperationsV115(JSON.stringify(tick.state),rules),tick.state);
});
test("hold orders use the two real current positions and leave nonselected orders intact",()=>{
 const {state,teamIds}=front(),other=state.active.rts.actors.find(actor=>actor.teamId===teamIds[3]);
 const prior=war.issueWarRtsRealtimeOrderV115(state,teamIds[3],other.x,other.y,"hold",rules).state;
 const held=war.issueWarRtsGroupOrder(prior,teamIds.slice(0,2),{x:8,y:5},"hold",rules);
 assert.equal(held.accepted,true,held.message);
 for(const teamId of teamIds.slice(0,2)){
  const actor=state.active.rts.actors.find(unit=>unit.teamId===teamId);
  assert.deepEqual(held.state.active.rts.orders[teamId],{x:actor.x,y:actor.y,kind:"hold"});
 }
 assert.deepEqual(held.state.active.rts.orders[teamIds[3]],prior.active.rts.orders[teamIds[3]]);
 assert.equal(held.state.active.rts.orders[teamIds[2]],undefined);
 assert.equal(held.state.clock,state.clock);assert.equal(held.state.rav,state.rav);
 assert.deepEqual(war.readWarOperationsV115(JSON.stringify(held.state),rules),held.state);
});
test("bad groups, blocked rally and inactive modes reject the whole command without a partial order",()=>{
 const {state,teamIds,terrain}=front();
 const invalids=[
  {ids:teamIds.slice(0,1),point:{x:4,y:2},kind:"advance"},
  {ids:[...teamIds,teamIds[0]],point:{x:4,y:2},kind:"advance"},
  {ids:[teamIds[0],teamIds[0]],point:{x:4,y:2},kind:"advance"},
  {ids:[teamIds[0],"NON_DEPLOYED_TEAM"],point:{x:4,y:2},kind:"advance"},
  {ids:teamIds,point:{x:NaN,y:1},kind:"advance"},
  {ids:teamIds,point:{x:Infinity,y:1},kind:"advance"},
  {ids:teamIds,point:{x:0.5,y:1},kind:"advance"},
  {ids:teamIds,point:{x:1,y:0.5},kind:"advance"},
  {ids:teamIds,point:{x:-1,y:1},kind:"advance"},
  {ids:teamIds,point:{x:4,y:1},kind:"teleport"},
 ];
 const [wallX,wallY]=terrain.walls[0].split(",").map(Number);
 invalids.push({ids:teamIds,point:{x:wallX,y:wallY},kind:"advance"});
 for(const entry of invalids){
  const before=JSON.stringify(state);
  const result=war.issueWarRtsGroupOrder(state,entry.ids,entry.point,entry.kind,rules);
  assert.equal(result.accepted,false,JSON.stringify(entry));assert.strictEqual(result.state,state);
  assert.equal(JSON.stringify(state),before);
 }
 const alternating=war.toggleWarRtsRealtimeV115(state,false).state;
 assert.equal(war.issueWarRtsGroupOrder(alternating,teamIds,{x:4,y:2},"advance",rules).accepted,false);
 const absent=structuredClone(state);absent.active.rts.actors.find(actor=>actor.teamId===teamIds[1]).hp=0;
 assert.equal(war.issueWarRtsGroupOrder(absent,teamIds,{x:4,y:2},"advance",rules).accepted,false);
 const foreign=structuredClone(state);foreign.assignments[teamIds[1]]="ANOTHER_OPERATION";
 assert.equal(war.issueWarRtsGroupOrder(foreign,teamIds,{x:4,y:2},"advance",rules).accepted,false);
 const overlapping=structuredClone(state);
 const [one,two]=overlapping.active.rts.actors.filter(actor=>actor.side==="ally");
 Object.assign(two,{x:one.x,y:one.y});
 assert.equal(war.issueWarRtsGroupOrder(overlapping,teamIds,{x:4,y:2},"hold",rules).accepted,false);
});
test("the preview is a real bounded route on all 36 current V6 sites and rejects occupied destinations",()=>{
 assert.equal(rules.territories.length,36);
 for(const site of rules.territories){
  const terrain=war.warMissionTerrainV116(site.id,rules),from={x:1,y:1},to={x:7,y:3};
  const route=war.warRtsGroupRoute(terrain,from,to);
  assert.ok(route,site.id);assert.ok(route.length<=54);
  assert.deepEqual(route[0],from);assert.deepEqual(route.at(-1),to);
  assert.deepEqual(war.warRtsGroupRoute(terrain,from,to),route);
  for(let i=1;i<route.length;i++){
   assert.equal(distance(route[i-1],route[i]),1);
   assert.equal(terrain.walls.includes(at(route[i])),false);
  }
  assert.equal(war.warRtsGroupRoute(terrain,from,to,[to]),null,"An enemy destination is not silently allowed by the preview");
  assert.deepEqual(war.warRtsGroupRoute(terrain,from,from),[from]);
 }
 const terrain=war.warMissionTerrainV116("W3-K02",rules);
 assert.equal(war.warRtsGroupRoute(terrain,{x:1,y:1},{x:7,y:3},[
  {x:0,y:1},{x:2,y:1},{x:1,y:0},{x:1,y:2},
 ]),null,"A blocked detachment cannot obtain a phantom path");
});

test("route endpoints must be finite integer cells inside the field",()=>{
 const terrain=war.warMissionTerrainV116("W3-K02",rules),valid={x:1,y:1};
 for(const value of [NaN,Infinity,-Infinity,0.5,-1,9]){
  assert.equal(war.warRtsGroupRoute(terrain,{x:value,y:1},valid),null,"Invalid origin x: "+value);
  assert.equal(war.warRtsGroupRoute(terrain,valid,{x:value,y:1}),null,"Invalid goal x: "+value);
 }
 for(const value of [NaN,Infinity,-Infinity,0.5,-1,6]){
  assert.equal(war.warRtsGroupRoute(terrain,{x:1,y:value},valid),null,"Invalid origin y: "+value);
  assert.equal(war.warRtsGroupRoute(terrain,valid,{x:1,y:value}),null,"Invalid goal y: "+value);
 }
 assert.equal(war.warRtsGroupRoute(terrain,valid,{x:2,y:1},[{x:2,y:1}]),null);
});

test("cover doctrine maximizes reachable covered destinations without inventing protection or a new save format",()=>{
 const {state,teamIds}=front(),before=JSON.stringify(state);
 const sites=rules.territories.filter((site,index,list)=>list.findIndex(other=>other.region===site.region)===index);
 assert.equal(sites.length,6);
 // Each real region has a different wall layout. These explicit traversable
 // rally points exercise cover allocation rather than expecting a wall to admit an order.
 const rallyByRegion={
  "W3-KR01":{x:4,y:2},"W3-KR02":{x:4,y:3},"W3-KR03":{x:4,y:2},
  "W3-KR04":{x:4,y:2},"W3-KR05":{x:4,y:2},"W3-KR06":{x:3,y:3},
 };
 for(const groupIds of [[teamIds[1],teamIds[3]],[teamIds[0],teamIds[2],teamIds[3]],teamIds]){
 for(const site of sites){
  const battle=structuredClone(state);battle.active.targetId=site.id;
  const terrain=war.warMissionTerrainV116(site.id,rules),target=rallyByRegion[site.region];
  assert.ok(target,site.id+": explicit regional fixture");
  assert.equal(terrain.walls.includes(at(target)),false,site.id+": rally fixture must be traversable");
  const compact=war.planWarRtsGroupOrder(battle,groupIds,target,"advance",rules);
  const cover=war.planWarRtsGroupOrder(battle,groupIds,target,"advance",rules,"cover");
  assert.equal(compact.valid,true,site.id+": "+compact.message);
  assert.equal(cover.valid,true,site.id+": "+cover.message);
  const countCovered=orders=>orders.filter(order=>terrain.cover.includes(at(order.destination))).length;
  assert.ok(countCovered(cover.orders)>=countCovered(compact.orders),site.id);
  const actors=groupIds.map(id=>battle.active.rts.actors.find(actor=>actor.teamId===id));
  const candidates=[];
  for(let y=0;y<terrain.height;y++)for(let x=0;x<terrain.width;x++){
   if(distance({x,y},target)<=2&&!terrain.walls.includes(x+","+y))candidates.push({x,y});
  }
  let maximum=-1;
  function enumerate(index,used,total){
   if(index===actors.length){maximum=Math.max(maximum,total);return;}
   if(total+actors.length-index<=maximum)return;
   const actor=actors[index],occupied=battle.active.rts.actors.filter(other=>other!==actor&&other.hp>0);
   for(const candidate of candidates){
    const key=at(candidate);
    if(used.has(key)||!war.warRtsGroupRoute(terrain,actor,candidate,occupied))continue;
    enumerate(index+1,new Set([...used,key]),total+Number(terrain.cover.includes(key)));
   }
  }
  enumerate(0,new Set(),0);
  assert.equal(countCovered(cover.orders),maximum,site.id+": coverage is globally optimal across a complete matching");
  assert.equal(new Set(cover.orders.map(order=>at(order.destination))).size,groupIds.length);
  assert.deepEqual(war.planWarRtsGroupOrder(battle,[...groupIds].reverse(),target,"advance",rules,"cover"),cover);
  const issued=war.issueWarRtsGroupOrder(battle,groupIds,target,"advance",rules,"cover");
  assert.equal(issued.accepted,true,issued.message);
  assert.deepEqual(issued.state.active.rts.actors,battle.active.rts.actors);
  assert.equal(issued.state.clock,battle.clock);assert.equal(issued.state.rav,battle.rav);
  assert.equal(issued.state.active.tick,battle.active.tick);
  for(const order of cover.orders)assert.deepEqual(issued.state.active.rts.orders[order.teamId],
   {...order.destination,kind:"advance"},"The actual live battle receives the covered destination");
 }
 }
 assert.equal(JSON.stringify(state),before);
 const ordered=war.issueWarRtsGroupOrder(state,teamIds,{x:4,y:2},"advance",rules,"cover");
 assert.deepEqual(war.readWarOperationsV115(JSON.stringify(ordered.state),rules),ordered.state);
 assert.equal(war.issueWarRtsGroupOrder(ordered.state,teamIds,{x:4,y:2},"advance",rules,"cover").accepted,false);
});
test("cover doctrine cannot conjure cover in an exposed sector and hold still means the real current positions",()=>{
 const {state,teamIds,terrain}=front(),target={x:0,y:0};
 assert.equal(terrain.cover.some(id=>{const [x,y]=id.split(",").map(Number);return distance({x,y},target)<=2;}),false);
 const plan=war.planWarRtsGroupOrder(state,teamIds,target,"advance",rules,"cover");
 assert.equal(plan.valid,true,plan.message);
 assert.equal(plan.orders.filter(order=>terrain.cover.includes(at(order.destination))).length,0);
 assert.match(plan.message,/0 position/);
 const held=war.issueWarRtsGroupOrder(state,teamIds,target,"hold",rules,"cover");
 assert.equal(held.accepted,true);
 for(const actor of state.active.rts.actors.filter(actor=>actor.side==="ally"))
  assert.deepEqual(held.state.active.rts.orders[actor.teamId],{x:actor.x,y:actor.y,kind:"hold"});
 assert.strictEqual(war.issueWarRtsGroupOrder(state,teamIds,target,"advance",rules,"imaginary").state,state);
 assert.equal(war.issueWarRtsGroupOrder(state,teamIds,target,"advance",rules,"imaginary").accepted,false);
});
