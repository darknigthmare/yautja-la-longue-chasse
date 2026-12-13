import { resolvePlatformMotion, overlapsSolidPlatform } from "./platformCollision";
// Keep geometry independent of huntInsertion, which loads expedition members
// and their campaign definitions during module initialization.
import { huntStructuralBarrierV94 } from "./huntStructuralBarrierV94";
import { calculateLineOfSightOcclusion } from "./huntSystems";
import type { PlatformMotionTraceSegmentV13 } from "./platformMotionTraceV13";
import { stepBoardingCaptiveNavigationV11, blockBoardingCaptiveByHostilesV11 } from "./shipBoardingCaptiveNavigationV11";
import { isHazardActive, type WorldBlueprint } from "./worldBlueprints";
import { BOARDING_RETURN_CLIMB_SPEED_V7, boardingReturnHazardDamageV7, stepBoardingReturnMotionV7,
  type BoardingReturnBodyV7, type BoardingReturnWorldV7 } from "./shipBoardingReturnPhysicsV7";
import { boardingDeckClimbingV16, planBoardingDeckNavigationV16,
  stepBoardingDeckIntentV16 } from "./shipBoardingDeckNavigationV16";
import { planBoardingCaptiveProtectionV17,
  type BoardingProtectionContextV17 } from "./shipBoardingProtectionV17";

/** Authored ORIGINAL encounters only. This is not a claim that a captive
 * exists aboard any film/NECA ship. A class without a contract has NONE.
 * The actor MUST be instantiated at the start of the actual HuntCanvas.
 */
export interface BoardingCaptiveDefinitionV10 {
  id:string; name:string; origin:"project-original";
  species:"offworld-noncombatant"|"yautja-prisoner";
  shipClassId:string; health:number;
  deckKind:"cargo-bay"|"corridor"; spawnOffset:number;
}
export const BOARDING_CAPTIVE_DEFINITIONS_V10:readonly BoardingCaptiveDefinitionV10[] = [
  {id:"barge-ecorcheuse-captive-01",name:"Captif de la soute",
   origin:"project-original",species:"offworld-noncombatant",
   shipClassId:"barge-ecorcheuse",health:60,
   deckKind:"cargo-bay",spawnOffset:110},
];
export interface BoardingCaptiveActorV10 {
  id:string; name:string; species:BoardingCaptiveDefinitionV10["species"];
  origin:"project-original";
  x:number;y:number;width:number;height:number;
  health:number;maxHealth:number;
  velocityX:number;velocityY:number;grounded:boolean;
  status:"restrained"|"freed"|"downed"|"dead";
}
export interface BoardingCaptiveWitnessV10 {
  version:1; shipClassId:string; actors:BoardingCaptiveActorV10[];
}
const WIDTH=48,HEIGHT=94;
const clamp=(x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x));
const finite=(x:unknown,lo:number,hi:number):x is number=>
  typeof x==="number"&&Number.isFinite(x)&&x>=lo&&x<=hi;
export function authoredBoardingCaptivesV10(
  shipClassId:string, direction:"attack"|"defence",
  decks:readonly {kind:string;startX:number;width:number}[],
  world:WorldBlueprint,
):BoardingCaptiveActorV10[] {
  if(direction!=="attack")return [];
  const found:BoardingCaptiveActorV10[]=[];
  for(const definition of BOARDING_CAPTIVE_DEFINITIONS_V10.filter(c=>c.shipClassId===shipClassId)){
    const deck=decks.find(d=>d.kind===definition.deckKind);
    if(!deck)continue; // No phantom captive on a randomly absent cargo deck.
    const probes=[definition.spawnOffset,140,200,270,340,400];
    for(const offset of probes){
      const x=deck.startX+offset;
      const body={x,y:world.floorY-HEIGHT,width:WIDTH,height:HEIGHT};
      if(x<deck.startX+20||x+WIDTH>deck.startX+deck.width-20 ||
         overlapsSolidPlatform(body,world.platforms) ||
         world.hazards.some(h=>h.damagePerSecond>0 &&
           body.x<h.x+h.width&&body.x+body.width>h.x&&
           body.y<h.y+h.height&&body.y+body.height>h.y))continue;
      found.push({id:definition.id,name:definition.name,species:definition.species,
        origin:"project-original",...body,health:definition.health,
        maxHealth:definition.health,velocityX:0,velocityY:0,grounded:true,
        status:"restrained"});
      break;
    }
  }
  return found;
}
export function validBoardingCaptivesV10(
  raw:unknown, sources:readonly BoardingCaptiveActorV10[], worldWidth:number,floorY:number,
):raw is readonly BoardingCaptiveActorV10[] {
  if(!Array.isArray(raw)||raw.length!==sources.length)return false;
  return raw.every((a,index)=>{
    const source=sources[index];
    if(!a||typeof a!=="object"||Array.isArray(a)||
       Object.keys(a).sort().join("|")!==
       Object.keys(source).sort().join("|") ||
       a.id!==source.id||a.name!==source.name||a.species!==source.species||
       a.origin!==source.origin||a.width!==WIDTH||a.height!==HEIGHT||
       a.maxHealth!==source.maxHealth||!finite(a.health,0,a.maxHealth)||
       !finite(a.x,0,worldWidth-WIDTH)||!finite(a.y,-500,floorY-HEIGHT)||
       !finite(a.velocityX,-400,400)||!finite(a.velocityY,-1500,1500)||
       typeof a.grounded!=="boolean"||
       !["restrained","freed","downed","dead"].includes(a.status)||
       (a.status==="dead"&&a.health!==0)||
       (a.status==="downed"&&a.health!==0)||
       ((a.status==="freed"||a.status==="restrained")&&a.health===0))
      return false;
    return true;
  });
}
export function freeBoardingCaptiveV10(
  captives:BoardingCaptiveActorV10[], player:{
    x:number;y:number;width:number;height:number;grounded:boolean;climbing?:boolean;
  }, world:WorldBlueprint, brokenCoverIds?:ReadonlySet<string>,
):string|null {
  if(!player.grounded||player.climbing)return null;
  const from={x:player.x+player.width/2,y:player.y+player.height/2};
  for(const prisoner of captives){
    if(prisoner.status!=="restrained"||!prisoner.grounded)continue;
    const to={x:prisoner.x+prisoner.width/2,y:prisoner.y+prisoner.height/2};
    // Keep the shorter reach for the restraints, with the same footing and
    // live visibility rules as picking up a passenger on the return journey.
    if(Math.abs(from.x-to.x)>95||
       Math.abs(player.y+player.height-prisoner.y-prisoner.height)>24||
       huntStructuralBarrierV94(from,to,world.platforms) ||
       !(calculateLineOfSightOcclusion(from,to,
         (world.covers??[]).filter(cover=>!brokenCoverIds?.has(cover.id))) < .9))continue;
    prisoner.status="freed";
    return prisoner.id;
  }
  return null;
}

/** Native hunt damage preserves the witnessed actor. Zero health means a
 * wounded person who can later be carried, never an inferred death or reward.
 * Keep vertical momentum so an airborne casualty settles through physics.
 */
export function hurtBoardingCaptiveV12(
  captive:BoardingCaptiveActorV10, damage:number,
):boolean {
  if((captive.status!=="restrained"&&captive.status!=="freed") ||
     !Number.isFinite(damage)||damage<=0||
     !Number.isFinite(captive.health)||captive.health<=0)return false;
  captive.health=Math.max(0,captive.health-damage);
  if(captive.health===0){captive.status="downed";captive.velocityX=0;}
  return true;
}

export function stepBoardingCaptivesV10(
  captives:BoardingCaptiveActorV10[], world:WorldBlueprint,
  player:{x:number;y:number;width:number;height:number},
  elapsed:number,dtRaw:number,
  protectionContext?:BoardingProtectionContextV17,
):void {
  const dt=clamp(Number.isFinite(dtRaw)?dtRaw:0,0,.1);
  if(!dt)return;
  for(const captive of captives){
    if(captive.status==="dead")continue;
    const lastX=captive.x;
    const me=captive.x+captive.width/2,leader=player.x+player.width/2;
    const body={...captive,climbing:boardingDeckClimbingV16(captive,world,
      BOARDING_RETURN_CLIMB_SPEED_V7.up,BOARDING_RETURN_CLIMB_SPEED_V7.down)};
    const protection=protectionContext?planBoardingCaptiveProtectionV17(
      captive,world,player,elapsed,protectionContext):null;
    const protecting=protection&&protection.kind!=="brace";
    // At the outer edge of the hatch, trailing the hunter by 75 px can
    // strand a passenger outside the boarding radius. Walk to the real
    // insertion point instead. The native hatch still owns embarkation.
    const hatchX=protectionContext?.hatchX;
    const goal=protecting?{centerX:protection.centerX,supportX:protection.centerX,feetY:protection.feetY}
      :hatchX!==undefined?{centerX:hatchX,supportX:hatchX,feetY:world.floorY}
      :{centerX:leader-75,supportX:leader,feetY:player.y+player.height};
    const route=captive.status==="freed"?planBoardingDeckNavigationV16(body,goal,world):null;
    if(route&&(route.kind==="ladder"||body.climbing)){
      const step=stepBoardingDeckIntentV16(body,world,dt,route,{
        speed:115,upSpeed:BOARDING_RETURN_CLIMB_SPEED_V7.up,
        downSpeed:BOARDING_RETURN_CLIMB_SPEED_V7.down,alignSpeed:130,
        gravity:1800,maxFallSpeed:1250,
      }).body;
      // Copy only the existing archive fields. A native captive never gains
      // the return adapter's `climbing` property or a hidden waypoint index.
      captive.x=step.x;captive.y=step.y;captive.velocityY=step.velocityY;
      captive.velocityX=step.velocityX;captive.grounded=step.grounded;
    }else{
      const target=route?.kind==="walk"?route.centerX:goal.centerX;
      const dx=captive.status==="freed"?clamp(target-me,-115*dt,115*dt):0;
      captive.velocityX=dx/dt;
      if(captive.status==="freed"&&captive.grounded&&Math.abs(dx)>0){
        const test=resolvePlatformMotion(captive,{x:captive.x+dx,y:captive.y},world.platforms,world.floorY);
        if(test.hitWall)captive.velocityY=-640;
      }
      const vy=Math.min(1250,captive.velocityY+1800*dt);
      const step=resolvePlatformMotion({...captive,velocityY:vy},
        {x:clamp(captive.x+dx,0,world.width-captive.width),y:captive.y+vy*dt},
        world.platforms,world.floorY);
      captive.x=step.x;captive.y=step.y;captive.velocityY=step.velocityY;
      captive.velocityX=step.velocityX;captive.grounded=step.grounded;
    }
    let damage=0;
    for(const h of world.hazards){
      if(!isHazardActive(h,elapsed)||h.damagePerSecond<=0)continue;
      if(captive.x<h.x+h.width&&captive.x+captive.width>h.x&&
         captive.y<h.y+h.height&&captive.y+captive.height>h.y+1)
        damage+=h.damagePerSecond*dt;
    }
    hurtBoardingCaptiveV12(captive,damage);
    if(Math.abs(captive.x-lastX)>world.width)throw new Error("Captive movement out of physical bounds");
  }
}
/** Only the actual instantiated actors, not a catalog, are reported. */
export function boardingCaptiveWitnessV10(
  shipClassId:string, actors:readonly BoardingCaptiveActorV10[],
):BoardingCaptiveWitnessV10 | undefined {
  if(!actors.length)return undefined;
  return {version:1,shipClassId,actors:actors.map(a=>({...a}))};
}
export interface BoardingReturnCaptiveV10 {
  id:string;
  status:"restrained"|"freed"|"downed"|"carried"|"embarked"|"left-behind"|"dead";
  health:number;maxHealth:number;
  body:BoardingReturnBodyV7; damageRemainder:number;
}
export function prepareBoardingReturnCaptivesV10(
  witness:BoardingCaptiveWitnessV10|undefined,
  world:BoardingReturnWorldV7|undefined,
):BoardingReturnCaptiveV10[] | undefined {
  if(!witness)return undefined;
  if(!world||witness.version!==1||!Array.isArray(witness.actors)||witness.actors.length>3)return undefined;
  return witness.actors.map(actor=>({
    id:actor.id,status:actor.status,health:actor.health,maxHealth:actor.maxHealth,
    body:{x:world.width-actor.x-actor.width,y:actor.y,width:actor.width,
      height:actor.height,velocityX:0,velocityY:actor.velocityY,
      grounded:actor.grounded,climbing:false},
    damageRemainder:0,
  }));
}
export interface BoardingCaptiveReturnInputV10 {
  dt:number;progress:number;distance:number;elapsed:number;
  player:BoardingReturnBodyV7;world:BoardingReturnWorldV7;
  release:boolean;carry:boolean;interact:boolean;atHatch:boolean;
  leave:boolean; armed:boolean;
  reactorDisarmed?:boolean;
  /** Live hostile contacts and sabotage breaches from this SAME boarding. */
  contacts?:readonly {id:string;at:number;status:string;yV9?:number;heightV9?:number}[];
  breaches?:readonly {id:string;from:number;to:number;damagePerSecond:number}[];
  sealedBreaches?:readonly string[];
}
export function stepBoardingReturnCaptivesV10(
  old:readonly BoardingReturnCaptiveV10[], i:BoardingCaptiveReturnInputV10,
):BoardingReturnCaptiveV10[] {
  const dt=clamp(i.dt,0,.15);
  if(!dt)return old.map(a=>({...a}));
  let carrying=old.some(a=>a.status==="carried");
  return old.map(actor=>{
    const a={...actor};
    if(["embarked","left-behind","dead"].includes(a.status))return a;
    const center=a.body.x+a.body.width/2,playerCenter=i.player.x+i.player.width/2;
    const vertical=Math.abs(a.body.y+a.body.height-(i.player.y+i.player.height));
    if(i.release&&a.status==="restrained"&&Math.abs(center-playerCenter)<94&&vertical<100)
      a.status="freed";
    if(i.carry&&a.status==="downed"&&!carrying&&Math.abs(center-playerCenter)<68&&vertical<90){
      a.status="carried";carrying=true;
    }
    const original=a.body;
    const trace:PlatformMotionTraceSegmentV13[]=[];
    if(a.status==="carried"){
      a.body={...a.body,
        x:clamp(playerCenter-a.body.width/2-24,0,i.world.width-a.body.width),
        y:clamp(i.player.y+i.player.height-a.body.height,i.world.minY,i.world.floorY-a.body.height),
        grounded:i.player.grounded,climbing:i.player.climbing,
        velocityX:i.player.velocityX,velocityY:i.player.velocityY};
    }else if(a.status==="freed"){
      // V11 follows genuine ladders/chains between decks at a limited
      // civilian speed. No artificial platform or escape-hatch warp is made.
      const speed=a.health<a.maxHealth*.35?65:95;
      const stepped=stepBoardingCaptiveNavigationV11(
        a.body,i.player,i.world,dt,speed,i.atHatch,trace);
      a.body=blockBoardingCaptiveByHostilesV11(
        a.body,stepped,i.world,i.contacts??[],trace);
    }else{
      // Entraves or injury stop walking, not gravity. In particular a captive
      // downed on the last hunt frame or on a ladder must settle on a real
      // support after the handoff instead of remaining suspended in the hull.
      const moved=stepBoardingReturnMotionV7({...a.body,velocityX:0,climbing:false},i.world,{
        desiredProgress:center,dt,jump:false,climbUp:false,climbDown:false,
      });
      a.body=moved.body;trace.push(...moved.trace);
    }
    if(a.status==="freed"||a.status==="restrained"){
      const harm=boardingReturnHazardDamageV7(i.world,original,a.body,i.elapsed,dt,a.damageRemainder,trace);
      let total=harm.damage+harm.residual;
      if(i.armed||i.reactorDisarmed)for(const breach of i.breaches??[]){
        if(i.sealedBreaches?.includes(breach.id))continue;
        const beforeX=original.x+original.width/2,afterX=a.body.x+a.body.width/2;
        const length=Math.abs(afterX-beforeX);
        const crossed=Math.max(0,Math.min(Math.max(beforeX,afterX),breach.to)-
          Math.max(Math.min(beforeX,afterX),breach.from));
        const exposed=length>0?dt*crossed/length:
          afterX>=breach.from&&afterX<=breach.to?dt:0;
        total+=exposed*breach.damagePerSecond;
      }
      const damage=Math.floor(total);
      a.damageRemainder=total-damage;
      a.health=Math.max(0,a.health-damage);
      if(a.health===0)a.status="downed";
    }
    const near= i.atHatch && Math.abs(a.body.x+a.body.width/2-i.distance)<=90 &&
      (a.status==="carried" || a.body.grounded &&
        Math.abs(a.body.y+a.body.height-i.world.floorY)<3);
    if(near&&i.interact&&(a.status==="freed"||a.status==="carried"))a.status="embarked";
    if(i.atHatch&&i.leave&&a.status!=="embarked")a.status="left-behind";
    return a;
  });
}
export interface BoardingCaptivesOutcomeV10 {
  rescued:string[];missing:string[];dead:string[];
}
export function boardingCaptivesOutcomeV10(
  evidence:BoardingCaptiveWitnessV10|undefined,
  actors:readonly BoardingReturnCaptiveV10[]|undefined,safe:boolean,
):BoardingCaptivesOutcomeV10|undefined {
  if(!evidence)return undefined;
  if(!actors||actors.length!==evidence.actors.length ||
     actors.some((a,i)=>a.id!==evidence.actors[i].id))return undefined;
  return {rescued:safe?actors.filter(a=>a.status==="embarked").map(a=>a.id):[],
    missing:actors.filter(a=>a.status!=="dead"&&(!safe||a.status!=="embarked")).map(a=>a.id),
    dead:actors.filter(a=>a.status==="dead").map(a=>a.id)};
}

/** A loaded checkpoint cannot invent an authored prisoner that was not
 * instantiated on this class/seed/deck. Old pre-V10 saves with no witness
 * remain prisoner-free, never retroactively gaining a new rescue target. */
export function matchingAuthoredBoardingCaptivesV10(
  witness:BoardingCaptiveWitnessV10|undefined,
  authored:readonly BoardingCaptiveActorV10[],
):boolean {
  if(!witness)return true;
  if(witness.version!==1||!Array.isArray(witness.actors)||
     witness.actors.length!==authored.length||!authored.length)return false;
  return witness.actors.every((actor,index)=>{
    const source=authored[index];
    return !!source&&actor.id===source.id&&actor.name===source.name&&
      actor.species===source.species&&actor.origin===source.origin&&
      actor.maxHealth===source.maxHealth&&actor.width===source.width&&
      actor.height===source.height&&actor.health>=0&&actor.health<=source.health;
  });
}

/** A final mission's receipt must partition EXACTLY those original people
 * observed alive/dead inside the generated hull. It cannot append NPCs from
 * a trophy table, count a body twice or call someone safe after a ship loss. */
export function validBoardingCaptivesOutcomeV10(
  witness:BoardingCaptiveWitnessV10|undefined,
  outcome:BoardingCaptivesOutcomeV10|undefined,safe:boolean,
):boolean {
  if(!witness)return outcome===undefined;
  if(!outcome || !Array.isArray(outcome.rescued) ||
     !Array.isArray(outcome.missing)||!Array.isArray(outcome.dead)||
     Object.keys(outcome).sort().join("|")!=="dead|missing|rescued" ||
     !Array.isArray(witness.actors)||witness.actors.length>3)return false;
  const ids=witness.actors.map(x=>x.id);
  if(new Set(ids).size!==ids.length)return false;
  const total=[...outcome.rescued,...outcome.missing,...outcome.dead];
  if(new Set(total).size!==ids.length||total.length!==ids.length||
     total.some(id=>!ids.includes(id))||
     !safe&&outcome.rescued.length>0)return false;
  const witnessedDead=new Set(witness.actors.filter(a=>a.status==="dead").map(a=>a.id));
  if(outcome.dead.some(id=>!witnessedDead.has(id))||
     [...witnessedDead].some(id=>!outcome.dead.includes(id)))return false;
  return true;
}
