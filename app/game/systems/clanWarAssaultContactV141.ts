import type {WarRulesV6} from "./clanWarBibleV6";
import {warAssaultActorDamageV237} from "./clanWarAssaultReadinessV237";
import type {WarMissionActorV115} from "./clanWarOperationsV115";

/** V141 assault exchange — pure and order-independent. Original game rule:
 * each fighter alive at tick start may act once, even if downed by that
 * simultaneous exchange. No ranged hits through other enemy formations,
 * teleportation, campaign XP or new units. */
export interface WarAssaultContactV141 {
 actors:WarMissionActorV115[];
 ownBaseDamage:number;rivalBaseDamage:number;
 shots:{attackerId:string;targetId:string;damage:number}[];
 advancements:{actorId:string;from:number;to:number}[];
 focusedTeamIds:string[];
}
/** Optional authored terrain policy. Legacy archives omit it and retain the
 * original exchange. The policy cannot grant a second action or teleport. */
export interface WarAssaultContactPolicyV236 {
 intentFor:(actor:WarMissionActorV115)=>{targetX:number;shoot:boolean;speedScale:number;moving?:boolean};
 damageFor:(attacker:WarMissionActorV115,target:WarMissionActorV115,damage:number)=>number;
 canStrikeBase:(actor:WarMissionActorV115)=>boolean;
 distanceFor?:(a:WarMissionActorV115,b:WarMissionActorV115)=>number;
 canTarget?:(a:WarMissionActorV115,b:WarMissionActorV115)=>boolean;
 moveActors?:(actors:readonly WarMissionActorV115[],movers:readonly {actor:WarMissionActorV115;speed:number;targetX:number}[])=>Map<string,Pick<WarMissionActorV115,"x"|"assaultPositionV238">>;
}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
const sourceUnit=(rules:WarRulesV6,id:string)=>rules.units.find(u=>u.id===id);

// W3-U04 follows traces on the ground even when optical contact is lost.
export const WAR_ASSAULT_CLOAK_CAPACITY_V115 = 5;
export const WAR_ASSAULT_CLOAK_RECHARGE_EDGE_V115 = 18;
export function warAssaultCanSeeActorV141(observer: WarMissionActorV115, target: WarMissionActorV115): boolean {
 if (!target.assaultCloak?.active) return true;
 const distance = Math.abs(observer.x - target.x);
 return distance <= 2 || (observer.unitId === "W3-U04" && distance <= 7);
}

export function warAssaultContactV141(
 original:readonly WarMissionActorV115[],rules:WarRulesV6,
 heldUntil:Readonly<Record<string,number>>,tick:number,
 focusOrders:Readonly<Record<string,{targetId:string;expiresAtTick:number}>>={},
 bracedUntil:Readonly<Record<string,number>>={},
 interposeOrders:Readonly<Record<string,{guardianTeamId:string;expiresAtTick:number}>>={},
 policy?:WarAssaultContactPolicyV236,
):WarAssaultContactV141{
 // Compute every tick with stable actor ordering, independent of array
 // insertion so multiple protective transfers resolve deterministically.
 const alive=original.filter(a=>a.hp>0).sort((a,b)=>a.id.localeCompare(b.id));
 const harm=new Map<string,number>();
 const shots:WarAssaultContactV141["shots"]=[];
 const focusedTeamIds:string[]=[];
 const movers:{actor:WarMissionActorV115;speed:number;targetX:number}[]=[];
 const distance=(a:WarMissionActorV115,b:WarMissionActorV115)=>policy?.distanceFor?.(a,b)??Math.abs(a.x-b.x);
 for(const actor of alive){
  const unit=sourceUnit(rules,actor.unitId);
  const intent=policy?.intentFor(actor);
  const range=clamp((unit?.range??1)*2+3,5,22);
  const opponents=alive.filter(other=>other.side!==actor.side&&other.hp>0&&(!policy?.canTarget||policy.canTarget(actor,other)))
   .sort((a,b)=>distance(actor,a)-distance(actor,b)||a.id.localeCompare(b.id));
  const ordered=actor.side==="ally"&&actor.teamId?focusOrders[actor.teamId]:undefined;
  const focus=ordered&&ordered.expiresAtTick>=tick?
    opponents.find(other=>other.id===ordered.targetId&&warAssaultCanSeeActorV141(actor,other)&&
      distance(actor,other)<=range&&(!!policy?.canTarget||!opponents.some(blocker=>
        blocker.id!==other.id&&distance(blocker,actor)<distance(other,actor)))) : undefined;
  const nearest=opponents[0];
  const hostile=focus??(nearest&&warAssaultCanSeeActorV141(actor,nearest)?nearest:undefined);
  if((intent?.shoot??true)&&!actor.assaultCloak?.active&&hostile&&distance(actor,hostile)<=range){
   const unguarded=warAssaultActorDamageV237(actor,rules)+(focus?1:0);
   // Bracing mitigates each actual enemy hit by exactly one, but
   // never makes any living enemy strike magically harmless.
   const defensive=hostile.side==="ally"&&hostile.teamId&&
     (bracedUntil[hostile.teamId]??0)>tick?1:0;
   const incoming=Math.max(1,unguarded-defensive);
   const damage=policy?policy.damageFor(actor,hostile,incoming):incoming;
   const protection=hostile.side==="ally"&&hostile.teamId?
     interposeOrders[hostile.teamId]:undefined;
   const guardian=protection&&protection.expiresAtTick>=tick&&damage>=2?
     alive.find(u=>u.side==="ally"&&u.teamId===protection.guardianTeamId&&
       u.id!==hostile.id&&u.x<=hostile.x&&distance(hostile,u)<=6&&(!policy?.canTarget||policy.canTarget(u,hostile))):undefined;
   // A guardian cannot absorb more damage than its actual remaining HP.
   // Previously several simultaneous attacks could each redirect a point
   // into a one-HP guardian; extra redirected damage then disappeared after
   // HP clamping. Keep damage conserved without free medical effects.
   const absorptionBudget=guardian?Math.max(0,
     guardian.hp-(harm.get(guardian.id)??0)):0;
   const absorbed=guardian&&absorptionBudget>=1?1:0;
   harm.set(hostile.id,(harm.get(hostile.id)??0)+damage-absorbed);
   shots.push({attackerId:actor.id,targetId:hostile.id,damage:damage-absorbed});
   if(guardian&&absorbed){
    harm.set(guardian.id,(harm.get(guardian.id)??0)+absorbed);
    shots.push({attackerId:actor.id,targetId:guardian.id,damage:absorbed});
   }
   if(focus&&actor.teamId)focusedTeamIds.push(actor.teamId);
  }else if(!(actor.side==="ally"&&actor.teamId&&
     ((heldUntil[actor.teamId]??0)>tick||(bracedUntil[actor.teamId]??0)>tick))){
   const targetX=intent?.targetX??(actor.side==="ally"?94:6);
   if(intent?.moving??Math.abs(targetX-actor.x)>.001)movers.push({actor,targetX,
    speed:clamp(2+(unit?.mobility??1)*.25,2,5)*(intent?.speedScale??1)});
  }
 }
 const next=original.map(a=>({...a,hp:Math.max(0,a.hp-(harm.get(a.id)??0))}));
 const amendments=new Map<string,number>();
 const mappedMovement=policy?.moveActors?.(alive,movers);
 if(!mappedMovement){
 const moving=new Set(movers.map(x=>x.actor.id));
 // Players behind their own line do not overtake a defender. Their
 // deployment x=5 may coincide; distinct destinations are reserved.
 const reserved=new Set(next.filter(a=>a.hp>0&&!moving.has(a.id)).map(a=>a.x));
 movers.sort((a,b)=>a.actor.side===b.actor.side?
  (a.actor.side==="ally"?b.actor.x-a.actor.x:a.actor.x-b.actor.x)||
  a.actor.id.localeCompare(b.actor.id):
  a.actor.side.localeCompare(b.actor.side));
 for(const {actor,speed,targetX} of movers){
  const dir=policy?Math.sign(targetX-actor.x):actor.side==="ally"?1:-1;
  let to=clamp(actor.x+dir*Math.min(speed,Math.abs(targetX-actor.x)),6,94);
  const blockers=alive.filter(a=>a.id!==actor.id&&
    (a.x-actor.x)*dir>0&&(a.x-to)*dir<=0);
  if(blockers.length){
   const near=blockers.sort((a,b)=>Math.abs(a.x-actor.x)-Math.abs(b.x-actor.x))[0];
   to=dir===1?Math.min(to,near.x-1):Math.max(to,near.x+1);
  }
  // Contested landing squares are disallowed instead of stacking units.
  // A 0.5 m line gap is enough for the small 1D simulation sprites.
  while((to-actor.x)*dir>0&&reserved.has(to))to-=dir*.5;
  to=(to-actor.x)*dir>0?to:actor.x;
  amendments.set(actor.id,to);reserved.add(to);
 }
 // Reserve the physical interval shared by two approaching armies. Testing
 // only against the OTHER actor's old position lets two short-range groups
 // cross in one simultaneous tick (e.g. W3-U08 at 40 and 46). Clip each
 // opposing trajectory at its fraction of the same 0.5-unit line gap. Neither
 // group travels backwards or faster; no damage, AP or archived identity is
 // changed. Existing crossed legacy positions are never teleported apart.
 for(const left of alive){
  if(!policy&&left.side!=="ally")continue;
  for(const right of alive){
   if((!policy&&right.side!=="rival")||left.x>=right.x)continue;
   const leftTravel=Math.max(0,(amendments.get(left.id)??left.x)-left.x);
   const rightTravel=Math.max(0,right.x-(amendments.get(right.id)??right.x));
   const travel=leftTravel+rightTravel;
   const available=Math.max(0,right.x-left.x-.5);
   if(travel<=available||travel===0)continue;
   const fraction=available/travel;
   if(leftTravel>0)amendments.set(left.id,left.x+leftTravel*fraction);
   if(rightTravel>0)amendments.set(right.id,right.x-rightTravel*fraction);
  }
 }
 }else for(const [id,moved] of mappedMovement)amendments.set(id,moved.x);
 // Each fighter chooses a formation OR its fortification in this exchange.
 // A defender on the arrival line cannot be shot while its bastion is struck
 // by that same actor as an additional attack, including simultaneous kills.
 const fired=new Set(shots.map(shot=>shot.attackerId));
 let ownBaseDamage=0,rivalBaseDamage=0;
 for(const actor of next){
  if(amendments.has(actor.id))actor.x=amendments.get(actor.id)!;
  if(mappedMovement?.has(actor.id))actor.assaultPositionV238=mappedMovement.get(actor.id)!.assaultPositionV238;
  if(actor.hp<=0||fired.has(actor.id)||(policy&&!policy.canStrikeBase(actor)))continue;
  const damage=warAssaultActorDamageV237(actor,rules)*3;
  // Existing base-contact rule. The 1D edge cannot be crossed.
  if(actor.side==="ally"&&actor.x>=94&&!actor.assaultCloak?.active){rivalBaseDamage+=damage;actor.x=94;}
  else if(actor.side==="rival"&&actor.x<=6){ownBaseDamage+=damage;actor.x=6;}
 }
 return {actors:next,ownBaseDamage,rivalBaseDamage,shots,focusedTeamIds,advancements:
  movers.map(({actor})=>({actorId:actor.id,from:actor.x,
   to:amendments.get(actor.id)??actor.x}))};
}
