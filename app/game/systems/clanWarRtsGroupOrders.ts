import type {WarRulesV6} from "./clanWarBibleV6";
import {
 issueWarRtsRealtimeOrderV115,
 type WarOperationsStateV115,type WarOperationsUpdateV115,type WarRtsActorV115,
} from "./clanWarOperationsV115";
import {
 warMissionTerrainV116,warTerrainCellBlockedV116,
 type WarMissionTerrainV116,
} from "./clanWarMissionTerrainV116";

export interface WarRtsGroupPoint {x:number;y:number}
export type WarRtsGroupOrderKind="advance"|"hold";
export type WarRtsGroupFormation="compact"|"cover";
export interface WarRtsGroupDestination {
 teamId:string;unitId:string;destination:WarRtsGroupPoint;route:WarRtsGroupPoint[];
}
export interface WarRtsGroupPlan {
 valid:boolean;message:string;kind:WarRtsGroupOrderKind;formation:WarRtsGroupFormation;
 target:WarRtsGroupPoint;orders:WarRtsGroupDestination[];
}
const at=(point:WarRtsGroupPoint)=>point.x+","+point.y;
const distance=(a:WarRtsGroupPoint,b:WarRtsGroupPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const point=(actor:WarRtsGroupPoint):WarRtsGroupPoint=>({x:actor.x,y:actor.y});
const neighbors=[{x:0,y:-1},{x:-1,y:0},{x:1,y:0},{x:0,y:1}];
const validPoint=(terrain:WarMissionTerrainV116,value:WarRtsGroupPoint)=>Boolean(value)&&
 Number.isInteger(value.x)&&Number.isInteger(value.y)&&
 value.x>=0&&value.x<terrain.width&&value.y>=0&&value.y<terrain.height;

/** An initial route on the existing public 9x6 field. Every occupied destination
 * is refused explicitly: the older distance helper permits an occupied goal.
 * Previewing neither advances combat nor predicts its next occupants. */
export function warRtsGroupRoute(
 terrain:WarMissionTerrainV116,from:WarRtsGroupPoint,to:WarRtsGroupPoint,
 occupied:readonly WarRtsGroupPoint[]=[],
):WarRtsGroupPoint[]|null {
 if(!validPoint(terrain,from)||!validPoint(terrain,to)||
    warTerrainCellBlockedV116(terrain,from.x,from.y)||
    warTerrainCellBlockedV116(terrain,to.x,to.y))return null;
 const blocked=new Set(occupied.map(at));blocked.delete(at(from));
 if(blocked.has(at(to)))return null;
 const queue=[point(from)],previous=new Map<string,WarRtsGroupPoint|null>([[at(from),null]]);
 for(let cursor=0;cursor<queue.length;cursor++){
  const current=queue[cursor];
  if(at(current)===at(to)){
   const route:WarRtsGroupPoint[]=[];let step:WarRtsGroupPoint|null=current;
   while(step){route.push(point(step));step=previous.get(at(step))??null;}
   return route.reverse();
  }
  for(const delta of neighbors){
   const next={x:current.x+delta.x,y:current.y+delta.y},id=at(next);
   if(warTerrainCellBlockedV116(terrain,next.x,next.y)||blocked.has(id)||previous.has(id))continue;
   previous.set(id,current);queue.push(next);
  }
 }
 return null;
}

/** Assign a collision-free set of goals to 2-4 deployed V115 teams.
 * Cover doctrine first maximizes actual traversable cover goals within two cells.
 * It does not invent protection, alter damage or bypass the live movement loop.
 * The matching is complete for the thirteen cells within two of the rally:
 * a greedy first choice must not strand another selected team.
 * Paths remain proposals; normal realtime combat resolves every later step. */
export function planWarRtsGroupOrder(
 state:WarOperationsStateV115,teamIds:readonly string[],target:WarRtsGroupPoint,
 kind:WarRtsGroupOrderKind,rules:WarRulesV6,formation:WarRtsGroupFormation="compact",
):WarRtsGroupPlan {
 const failed=(message:string):WarRtsGroupPlan=>({valid:false,message,kind,formation,
  target:target?point(target):{x:-1,y:-1},orders:[]});
 const mission=state.active,field=mission?.rts;
 if(state.sourceSha!==rules.metadata.sha256||mission?.mode!=="rts"||!field?.realtime)
  return failed("Les ordres groupés demandent une bataille RTS en temps réel.");
 if(!["compact","cover"].includes(formation))
  return failed("Doctrine de rassemblement inconnue.");
 if(!["advance","hold"].includes(kind)||!Array.isArray(teamIds)||
    teamIds.length<2||teamIds.length>4||new Set(teamIds).size!==teamIds.length)
  return failed("Sélectionnez de deux à quatre détachements différents.");
 const actors:WarRtsActorV115[]=[];
 for(const id of [...teamIds].sort()){
  const team=state.teams.find(item=>item.id===id);
  const own=field.actors.filter(actor=>actor.teamId===id&&actor.side==="ally"&&actor.hp>0);
  const unit=team&&rules.units.find(item=>item.id===team.unitId);
  if(!mission.teamIds.includes(id)||state.assignments[id]!==mission.id||!team||
     !unit||unit.fullMembers<1||unit.commandPoints<1||own.length!==1||
     own[0].unitId!==team.unitId)
   return failed("Chaque groupe doit être présent, déployé et encore apte sur ce front.");
  actors.push(own[0]);
 }
 if(new Set(actors.map(at)).size!==actors.length)
  return failed("Les détachements doivent occuper des positions distinctes.");
 const terrain=warMissionTerrainV116(mission.targetId,rules);
 if(actors.some(actor=>!validPoint(terrain,actor)||warTerrainCellBlockedV116(terrain,actor.x,actor.y)))
  return failed("Un détachement ne se trouve pas sur une case traversable.");
 if(kind==="hold")return {valid:true,kind,formation,target:point(actors[0]),
  orders:actors.map(actor=>({teamId:actor.teamId!,unitId:actor.unitId,
   destination:point(actor),route:[point(actor)]})),
  message:"Le groupe défendra ses positions actuelles ; aucun déplacement ni tour immédiat."};
 if(!validPoint(terrain,target)||warTerrainCellBlockedV116(terrain,target.x,target.y))
  return failed("Choisissez une case de rassemblement traversable.");
 const goals:WarRtsGroupPoint[]=[];
 for(let y=0;y<terrain.height;y++)for(let x=0;x<terrain.width;x++){
  const candidate={x,y};
  if(distance(candidate,target)<=2&&!warTerrainCellBlockedV116(terrain,x,y))goals.push(candidate);
 }
 goals.sort((a,b)=>distance(a,target)-distance(b,target)||a.y-b.y||a.x-b.x);
 const options=actors.map(actor=>goals.flatMap(destination=>{
  const occupied=field.actors.filter(other=>other!==actor&&other.hp>0);
  const route=warRtsGroupRoute(terrain,actor,destination,occupied);
  return route?[{teamId:actor.teamId!,unitId:actor.unitId,destination,route,
   cost:(formation==="cover"&&!terrain.cover.includes(at(destination))?2000:0)+
    distance(destination,target)*100+route.length-1}]:[];
 }).sort((a,b)=>a.cost-b.cost||a.destination.y-b.destination.y||a.destination.x-b.destination.x));
 if(options.some(list=>list.length===0))
  return failed("Un groupe est bloqué : choisissez un autre point ou libérez le passage.");
 let best:WarRtsGroupDestination[]|null=null,bestCost=Infinity;
 function match(index:number,used:Set<string>,chosen:WarRtsGroupDestination[],cost:number){
  if(cost>=bestCost)return;
  if(index===actors.length){best=chosen;bestCost=cost;return;}
  for(const option of options[index]){
   const id=at(option.destination);if(used.has(id))continue;
   const nextUsed=new Set(used);nextUsed.add(id);
   match(index+1,nextUsed,[...chosen,{teamId:option.teamId,unitId:option.unitId,
    destination:point(option.destination),route:option.route.map(point)}],cost+option.cost);
  }
 }
 match(0,new Set(),[],0);
 if(!best)return failed("Pas assez de positions distinctes et accessibles autour de ce point.");
 const covered=(best as WarRtsGroupDestination[]).filter(order=>terrain.cover.includes(at(order.destination))).length;
 return {valid:true,kind,formation,target:point(target),orders:best,
  message:formation==="cover"?covered+" position(s) à couvert sur "+actors.length+
   " ; les autres restent exposées. Les trajets suivent les prochains échanges.":
   "Positions de rassemblement distinctes. Les équipes suivront leurs ordres pendant les prochains échanges."};
}

/** One state update for the existing fenced commit owner. Never writes storage,
 * spends upkeep, advances a tick, recruits a team or grants an objective. */
export function issueWarRtsGroupOrder(
 state:WarOperationsStateV115,teamIds:readonly string[],target:WarRtsGroupPoint,
 kind:WarRtsGroupOrderKind,rules:WarRulesV6,formation:WarRtsGroupFormation="compact",
):WarOperationsUpdateV115 {
 const plan=planWarRtsGroupOrder(state,teamIds,target,kind,rules,formation);
 if(!plan.valid)return {state,accepted:false,message:plan.message};
 if(plan.orders.every(order=>{
  const current=state.active?.rts?.orders?.[order.teamId];
  return current?.kind===kind&&current.x===order.destination.x&&current.y===order.destination.y;
 }))return {state,accepted:false,message:"Ces ordres sont déjà en cours pour tout le groupe."};
 let next=state;
 for(const order of plan.orders){
  const issued=issueWarRtsRealtimeOrderV115(next,order.teamId,
   order.destination.x,order.destination.y,kind,rules);
  if(!issued.accepted)return {state,accepted:false,message:issued.message};
  next=issued.state;
 }
 return {state:next,accepted:true,message:kind==="hold"?
  plan.orders.length+" détachements tiennent leurs positions.":"Rassemblement ordonné à "+
  plan.orders.length+" détachements ; les déplacements se résolvent au rythme de la bataille."};
}
