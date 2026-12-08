import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";
import type { MissionDefinition } from "../types";
import type { HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";
import { shipPressureNetworkV8, shipPressureAtWorldX_V8 } from "./shipPressureNetworkV8";
import { shipEscapeCrewContactsV10 } from "./shipEscapeCrewV10";
import {
  createShipEscapeCloakV14, stepShipEscapeCloakV14,
  shipEscapeCloakDetectionFactorV14, type ShipEscapeCloakStateV14,
} from "./shipEscapeCloakV14";
import { shipEscapeGuardCanSeeV13 } from "./shipEscapeBulkheadVisionV13";
import { boardingTerrainContinuityV12 } from "./shipBoardingContinuityV12";
import {
  shipEscapeLiftPassagesV11, startShipEscapeDeckV11, stepShipEscapeDeckV11,
  type ShipEscapeDeckStateV11,
} from "./shipEscapeDeckV11";

/**
 * V9 closure after the *real HuntCanvas boarding*. A successful assault may
 * leave the vessel intact or sabotage the reactor and physically escape to the
 * attacker's shuttle. This is a second playable flight leg, not just text.
 *
 * Pure, fixed-step rules so tests can prove blocked bulkheads, clocks and
 * failure; the screen layer owns controls and the visual detonation.
 */
export type ShipBoardingApproachV9 = "furtif" | "assaut";
export type ShipBoardingFateV9 = "intact" | "destroyed" | "lost-in-blast" | "lost-on-retreat";
/** SPACE-10: both closures must return physically through the enemy hull. */
export type ShipReturnModeV10 = "intact" | "sabotage";
export interface ShipBoardingAftermathV9 {
  approach: ShipBoardingApproachV9;
  fate: ShipBoardingFateV9;
  secondsLeft: number | null;
  alarmCount: number;
}
export interface ShipEscapeGateV9 {
  id: string;
  x: number;
  /** A shut emergency bulkhead needs a deliberate override. */
  overrideSeconds: number;
}
export interface ShipEscapeStateV9 extends ShipEscapeDeckStateV11, ShipEscapeCloakStateV14 {
  /** Intact withdrawal uses the SAME colliding ship route, without reactor bomb. */
  mode: ShipReturnModeV10;
  status: "arming" | "running" | "escaped" | "expired" | "killed";
  approach: ShipBoardingApproachV9;
  /** Movement pose derived from the fixed game step, never a React ref during render. */
  crouchingV14: boolean;
  x: number;
  startingX: number;
  shuttleX: number;
  secondsLeft: number;
  totalSeconds: number;
  elapsed: number;
  /** Plant the overload charge at the actual engine console before timer starts. */
  armingSeconds: number;
  health: number;
  stamina: number;
  alarm: number;
  alarmCount: number;
  openedGateIds: string[];
  activeGateId: string | null;
  overrideSeconds: number;
  /** SPACE-10: repairs and pressure are local to THIS evacuation run. */
  sealedLeakTimesV10: Record<string,number>;
  activeRepairIdV10: string | null;
  repairSecondsV10: number;
  pressurePercentV10: number;
}
export interface ShipEscapeInputV9 {
  /** World horizontal direction [-1,+1], reverse route normally means -1. */
  move: number;
  sprint: boolean;
  interact: boolean;
  /** Crouching is quieter and safer against guards, but slower. */
  crouch?: boolean;
  /** Wrist camouflage input; rising edge toggles, not every rendered frame. */
  cloak?: boolean;
}
export interface ShipEscapeFrameV9 {
  state: ShipEscapeStateV9;
  gate: ShipEscapeGateV9 | null;
  warning: string | null;
  nearbyGuards: number;
  healthLoss: number;
  completed: boolean;
}
const finite=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n);
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const MAX_DT=.08;

/** Only doors known to be physically sealed in the interior are gated. */
export function shipEscapeGatesV9(plan:ShipInteriorPlanV5):ShipEscapeGateV9[] {
  return plan.doorways.flatMap((door,i)=>door.locked? [{
    id:"escape-gate-"+i,
    x:door.x,
    overrideSeconds:1.75+(i%3)*.65,
  }]:[]);
}
export function shipEscapeShuttleX_V9(plan:ShipInteriorPlanV5):number {
  return Math.min(plan.width-50,Math.max(125,(plan.rooms[0]?.startX??0)+180));
}
export function shipEscapeStartX_V9(plan:ShipInteriorPlanV5):number {
  // The last authored command/reactor room is the actual boarding boss zone.
  // A trophy compartment in the middle of a cargo bay is not a shortcut to
  // the exit: never start the return before the real final confrontation.
  const boss=plan.rooms.slice().reverse().find(room=>
    room.kind==="reactor"||room.kind==="bridge") ??
    plan.rooms.slice().reverse().find(room=>room.kind==="trophy");
  const x=boss?boss.startX+boss.width*.45:plan.width*.77;
  return clamp(Math.round(x),shipEscapeShuttleX_V9(plan)+500,plan.width-130);
}
export function shipEscapeTimeLimitV9(plan:ShipInteriorPlanV5,approach:ShipBoardingApproachV9):number {
  const length=Math.max(0,shipEscapeStartX_V9(plan)-shipEscapeShuttleX_V9(plan));
  // Distance-based but hard-capped: no unbounded escape simulation, even on
  // a colossal clan ship. Stealth avoids initial reinforcements, not the clock.
  return Math.min(115,Math.max(38,Math.round(length/195)+(approach==="furtif"?45:39)));
}
export function createShipEscapeV9(
  plan:ShipInteriorPlanV5,approach:ShipBoardingApproachV9,
  mode:ShipReturnModeV10="sabotage",
  terrain:readonly HuntTerrainPrimitiveV1[]=[],
  initialTerrainV12:unknown=null,
):ShipEscapeStateV9 {
  const start=shipEscapeStartX_V9(plan);
  const deckLiftsV11=shipEscapeLiftPassagesV11(plan,terrain,
    start,shipEscapeShuttleX_V9(plan));
  // A real lift makes the hunter wait for its upper dock and descend through
  // a complete cabin cycle. Reserve breathing room under the V9 receipt's
  // established 115-second upper bound; legacy routes are unchanged.
  const total=Math.min(115,shipEscapeTimeLimitV9(plan,approach)+
    (mode==="sabotage"?deckLiftsV11.length*10:0));
  const handoff=boardingTerrainContinuityV12(plan,terrain,mode,initialTerrainV12);
  return {
    ...createShipEscapeCloakV14(handoff.hunterEnergyPercent,handoff.hunterCloaked),
    ...startShipEscapeDeckV11(deckLiftsV11),
    mode,
    status:mode==="intact"?"running":"arming",approach,crouchingV14:false,x:start,startingX:start,
    shuttleX:shipEscapeShuttleX_V9(plan),
    secondsLeft:mode==="intact"?0:total,totalSeconds:mode==="intact"?0:total,
    elapsed:0,armingSeconds:0,
    health:handoff.hunterHealthPercent,stamina:handoff.hunterStaminaPercent,
    alarm:mode==="intact"?(approach==="assaut"?48:8):(approach==="assaut"?68:18),
    alarmCount:0,openedGateIds:handoff.openedGateIds,activeGateId:null,overrideSeconds:0,
    sealedLeakTimesV10:handoff.sealedLeakTimesV10,activeRepairIdV10:null,repairSecondsV10:0,
    pressurePercentV10:100,
  };
}
export function shipEscapeGuardPositionsV9(
  plan:ShipInteriorPlanV5,elapsed:number,
):number[] {
  // Compatibility adapter: V9 callers still see the base patrol positions.
  return shipEscapeCrewContactsV10(plan,elapsed,"furtif",0).map(contact=>contact.x);
}
function roomAtV9(plan:ShipInteriorPlanV5,x:number) {
  return plan.rooms.find(room=>x>=room.startX&&x<room.startX+room.width)??null;
}

/**
 * A frame never advances a terminal state; no rewards or ship receipt are
 * created here. All navigation, guard pressure, overload clock and damage
 * use the same dt as visible movement.
 */
export function stepShipEscapeV9(
  previous:ShipEscapeStateV9, input:ShipEscapeInputV9, deltaSeconds:number,
  plan:ShipInteriorPlanV5,
  pressurePrimitives:readonly HuntTerrainPrimitiveV1[]=[],
):ShipEscapeFrameV9 {
  const deny=(warning:string|null):ShipEscapeFrameV9=>({
    state:previous,gate:null,warning,nearbyGuards:0,healthLoss:0,
    completed:["escaped","expired","killed"].includes(previous.status),
  });
  if(previous.status!=="running"&&previous.status!=="arming")return deny(null);
  if(!finite(deltaSeconds)||deltaSeconds<0||deltaSeconds>.25||
      !finite(input.move)||typeof input.sprint!=="boolean"||
      typeof input.interact!=="boolean"||
      (input.crouch!==undefined&&typeof input.crouch!=="boolean")||
      (input.cloak!==undefined&&typeof input.cloak!=="boolean"))
    return deny("Commandes de navigation invalides.");
  const dt=Math.min(MAX_DT,deltaSeconds);
  if(dt<=0)return deny(null);
  const cloakFrame=stepShipEscapeCloakV14(previous,input.cloak??false,dt,
    input.sprint&&Math.abs(input.move)>.1);
  if(previous.status==="arming"){
    const required=previous.approach==="furtif"?2.8:1.9;
    const armingSeconds=input.interact?Math.min(required,previous.armingSeconds+dt):0;
    const armed=armingSeconds>=required;
    const alarm=armed?Math.min(100,previous.alarm+(previous.approach==="assaut"?14:4)):previous.alarm;
    const state:ShipEscapeStateV9={...previous,...cloakFrame.state,
      status:armed?"running":"arming",
      armingSeconds,elapsed:previous.elapsed+dt,
      alarm,
      alarmCount:previous.alarmCount+(previous.alarm<75&&alarm>=75?1:0),
    };
    return {state,gate:null,warning:armed?
      "Surcharge armée : le compte à rebours commence. Retourne à ta navette !":
      "Maintiens Interagir au cœur du réacteur pour amorcer le sabotage.",
      nearbyGuards:0,healthLoss:0,completed:false};
  }
  const elapsed=previous.elapsed+dt;
  const secondsLeft=previous.mode==="intact"?0:Math.max(0,previous.secondsLeft-dt);
  const move=clamp(input.move,-1,1);
  const crouch=input.crouch===true&&!input.sprint;
  const canSprint=input.sprint&&!crouch&&previous.stamina>2&&Math.abs(move)>.1;
  const speed=crouch?105:canSprint?315:210;
  let x=clamp(previous.x+speed*dt*move,previous.shuttleX,plan.width-65);
  const gates=shipEscapeGatesV9(plan);
  let gate:ShipEscapeGateV9|null=null;
  for(const entry of previous.activeLiftIdV11 ? [] : gates){
    if(previous.openedGateIds.includes(entry.id))continue;
    if((previous.x>=entry.x+19&&x<entry.x+19)||
       (previous.x<=entry.x-19&&x>entry.x-19)){
      x=previous.x>=entry.x?entry.x+20:entry.x-20;
      gate=entry;
      break;
    }
  }
  if(!gate&&!previous.activeLiftIdV11) gate=gates.find(entry=>!previous.openedGateIds.includes(entry.id)&&
    Math.abs(entry.x-x)<=75)??null;
  let overrideSeconds=0,activeGateId:string|null=null;
  const openedGateIds=[...previous.openedGateIds];
  let warning:string|null=cloakFrame.event==="activated"?"Camouflage optique activé."
    :cloakFrame.event==="deactivated"?"Camouflage optique désactivé."
    :cloakFrame.event==="depleted"?"Cellule optique épuisée : camouflage interrompu."
    :null;
  let alarm=previous.alarm;
  if(gate&&input.interact&&Math.abs(gate.x-x)<=75){
    activeGateId=gate.id;
    overrideSeconds=(previous.activeGateId===gate.id?previous.overrideSeconds:0)+dt;
    if(overrideSeconds>=gate.overrideSeconds){
      openedGateIds.push(gate.id);
      warning="Cloison de secours déverrouillée.";
      overrideSeconds=0;activeGateId=null;
      alarm=Math.min(100,alarm+(previous.approach==="assaut"?6:2));
    }else warning="Déverrouillage d'urgence : maintiens la commande.";
  }else if(gate&&Math.abs(gate.x-x)<45){
    warning="Cloison scellée : maintiens Interagir pour forcer le panneau.";
  }

  // Repairs are intentional interactions with the same pressure plates
  // authored for the HuntCanvas boarding world; no free heal or new loot.
  // Emergency panels compete with locked door overrides (door takes priority).
  // Actual vertical deck passage: an authored V8 cabin physically
  // transports the hunter between staged decks before corridor retreat.
  // Only newly authored ship classes with real lift primitives require it.
  const liftPlanV11=shipEscapeLiftPassagesV11(plan,pressurePrimitives,
    previous.startingX,previous.shuttleX);
  const liftV11=stepShipEscapeDeckV11(previous,liftPlanV11,
    previous.x,x,input.interact&&!gate,elapsed);
  x=liftV11.x;
  if(liftV11.warning && !warning)warning=liftV11.warning;

  let activeRepairIdV10:string|null=null,repairSecondsV10=0;
  let sealedLeakTimesV10=previous.sealedLeakTimesV10;
  if(!gate&&!liftV11.riding&&!liftV11.blocked&&input.interact&&Math.abs(move)<.35){
    const candidate=pressurePrimitives.find((item):item is Extract<HuntTerrainPrimitiveV1,{kind:"vacuum-leak"}> => {
      if(item.kind!=="vacuum-leak"||sealedLeakTimesV10[item.id]!==undefined)return false;
      const plate=pressurePrimitives.find(p=>p.kind==="pressure-plate"&&p.id===item.sealPlateId);
      return !!plate&&Math.abs(plate.x+plate.width/2-x)<=63;
    });
    if(candidate){
      activeRepairIdV10=candidate.id;
      repairSecondsV10=(previous.activeRepairIdV10===candidate.id?previous.repairSecondsV10:0)+dt;
      if(repairSecondsV10>=1.35){
        sealedLeakTimesV10={...sealedLeakTimesV10,[candidate.id]:elapsed};
        activeRepairIdV10=null;repairSecondsV10=0;
        warning="Conduite étanchéifiée : pression en cours de rétablissement.";
      } else warning="Réparation d'urgence : maintiens Interagir à la vanne.";
    }
  }
  // Opening a bulkhead exposes the attached compartments to decompression.
  // Closed doors attenuate it. Repair timestamps allow gradual recovery.
  const pressureOpenings:Record<string,number>={...sealedLeakTimesV10};
  for(const id of openedGateIds)
    pressureOpenings[id.replace(/^escape-gate-/,"sh5-sealed-")]=elapsed;
  const pressureNet=pressurePrimitives.length
    ? shipPressureNetworkV8(plan,pressurePrimitives,pressureOpenings,elapsed)
    : null;
  const pressureAt=pressureNet?shipPressureAtWorldX_V8(plan,pressureNet,x):null;
  const room=roomAtV9(plan,x);
  const guards=liftV11.riding?[]:shipEscapeCrewContactsV10(plan,elapsed,previous.approach,alarm);
  const detected=guards.filter(guard=>shipEscapeGuardCanSeeV13(
    plan,openedGateIds,guard.x,x,
    (crouch?guard.crouchDetectionRange:guard.detectionRange)*
    shipEscapeCloakDetectionFactorV14(
      guard.doctrine,cloakFrame.state.cloakedV14,canSprint,crouch,
    ),
  ));
  const nearbyGuards=detected.length;
  // Marines suppress farther away; synth drones retain infrared acquisition;
  // Bad Bloods are more dangerous at close range. Their detected alerts
  // actually differ by class, not simply by a recoloured sprite.
  const alertGain=(canSprint?13:crouch?0:Math.abs(move)>.05?3:0)+
    detected.reduce((sum,guard)=>sum+guard.alertMultiplier*
      (previous.approach==="assaut"?17:7),0)*
    (previous.mode==="intact" ? 0.65 : 1);
  alarm=clamp(alarm+(alertGain-(crouch?4:!canSprint?2:0))*dt,0,100);
  const alarmCount=previous.alarmCount+(previous.alarm<75&&alarm>=75?1:0);
  const guardsHarming=guards.filter(guard=>shipEscapeGuardCanSeeV13(
    plan,openedGateIds,guard.x,x,
    guard.attackRange*(crouch && alarm < 75 ? 0.65 : 1)*
    shipEscapeCloakDetectionFactorV14(
      guard.doctrine,cloakFrame.state.cloakedV14,canSprint,crouch,
    ),
  ));
  let damage=guardsHarming.reduce((total,guard)=>
    total+guard.damagePerSecond,0)*(alarm>=75?1.5:1)*dt;
  if(!liftV11.riding&&room?.atmosphere==="low-pressure"){
    // The global ship-pressure network remains active during boarding;
    // post-sabotage this original evacuation lane has a separate local risk.
    damage+=3.5*dt;
  }
  if(!liftV11.riding&&room?.atmosphere==="contaminated")damage+=1.2*dt;
  if(!liftV11.riding&&pressureAt?.respiratoryDamagePerSecond)
    damage+=pressureAt.respiratoryDamagePerSecond*dt;
  // Pulse from imminent reactor blast; becomes dangerous as timer runs out.
  if(previous.mode==="sabotage"&&secondsLeft<13)
    damage+=(13-secondsLeft)*.55*dt;
  const health=Math.max(0,previous.health-damage);
  const stamina=clamp(previous.stamina+(canSprint?-25:18)*dt,0,100);
  const status=health<=0?"killed":
    previous.mode==="sabotage"&&secondsLeft<=0?"expired":
    x<=previous.shuttleX+1?"escaped":"running";
  const state:ShipEscapeStateV9={
    ...previous,...liftV11.state,...cloakFrame.state,crouchingV14:crouch,
    status,x,elapsed,secondsLeft,health,stamina,
    alarm,alarmCount,openedGateIds,activeGateId,overrideSeconds,
    activeRepairIdV10,repairSecondsV10,sealedLeakTimesV10,
    pressurePercentV10:Math.min(
      pressureAt?.pressurePercent??100,
      room?.atmosphere==="low-pressure"?68:100,
    ),
  };
  return {state,gate,warning,nearbyGuards,healthLoss:damage,completed:status!=="running"};
}
export function validateShipEscapeResultV9(value:unknown):value is ShipBoardingAftermathV9 {
  if(!value||typeof value!=="object"||Array.isArray(value))return false;
  const r=value as Record<string,unknown>;
  if(Object.keys(r).length!==4||!Object.hasOwn(r,"approach")||
      !Object.hasOwn(r,"fate")||!Object.hasOwn(r,"secondsLeft")||
      !Object.hasOwn(r,"alarmCount")||
      (r.approach!=="furtif"&&r.approach!=="assaut")||
      (r.fate!=="intact"&&r.fate!=="destroyed"&&r.fate!=="lost-in-blast"&&
       r.fate!=="lost-on-retreat")||
      !Number.isSafeInteger(r.alarmCount)||Number(r.alarmCount)<0||Number(r.alarmCount)>100)
    return false;
  if(r.fate==="intact"||r.fate==="lost-on-retreat")return r.secondsLeft===null;
  return finite(r.secondsLeft)&&r.secondsLeft>=0&&r.secondsLeft<=115&&
    (r.fate==="destroyed"?r.secondsLeft>0:r.secondsLeft===0);
}


/**
 * Main HuntCanvas itself reacts to the chosen infiltration style: it actually
 * alters its wave roster and deployment delay, never merely a UI label.
 * No mission id, reward, objective or historical victim is created.
 */
export function tuneShipBoardingApproachV9(
  mission:MissionDefinition,approach:ShipBoardingApproachV9,
):MissionDefinition {
  if(approach==="furtif")return {
    ...mission,
    briefing:mission.briefing+
      " APPROCHE FURTIVE : patrouilles initiales réduites, alerte plus tardive.",
    enemyWaves:mission.enemyWaves.map(wave=>({
      ...wave,
      count:wave.trigger==="start"?Math.max(1,wave.count-1):wave.count,
      spawnDelaySeconds:wave.spawnDelaySeconds+(wave.trigger==="start"?2.2:0),
    })),
  };
  return {
    ...mission,
    briefing:mission.briefing+
      " ASSAUT : renforts immédiats et résistance plus forte dans les coursives.",
    enemyWaves:mission.enemyWaves.map(wave=>({
      ...wave,
      count:wave.trigger==="start"?wave.count+1:wave.count,
      spawnDelaySeconds:Math.max(0,wave.spawnDelaySeconds-.8),
    })),
  };
}
