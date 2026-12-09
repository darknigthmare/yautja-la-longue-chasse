import {
  SHIP_INTERIOR_25D_METRICS, SHIP_INTERIOR_25D_ROOMS,
  isShipInterior25dRoomId, isShipInterior25dWalkable,
  isShipInterior25dSegmentWalkable, planShipInterior25dPath,
  stepShipInterior25dPath, stepShipInterior25dActor, shipInterior25dRoomRoute, shipInterior25dSpawn,
  canShipInterior25dTransition, shipInterior25dTransition,
  type ShipInterior25dActor, type ShipInterior25dPoint, type ShipInterior25dRoomId,
} from './shipInterior25d';
import { inspectRescueCrewProofR1E, type RescueCrewProofR1E } from './spaceRescueHomingR1E';

/** Original playable staging on the existing, NON-CANONICAL personal-ship
 * geometry. The player's bridge spawn is a NEW scene anchor, not a recovered
 * position or evidence of injury. No health, crew, equipment or world arrival
 * is created here. The caller owns the real SOS, open airlock and save write.
 */
export const RESCUE_INTERVENTION_R1EF_VERSION = 1 as const;
export const RESCUE_INTERVENTION_MAX_ORDERS_R1EF = 320;
export const RESCUE_INTERVENTION_RETURN_STEPS_R1EF = 128;
export const RESCUE_INTERVENTION_MOVE_LIMIT_R1EF = 160;
export const RESCUE_INTERVENTION_THRESHOLD_R1EF = Object.freeze({x:600, y:710});
export const RESCUE_INTERVENTION_REACH_R1EF = 64;

export interface RescueInterventionOriginR1EF {
  ownerCreatedAt:string;
  tripId:string;
  hullInstanceId:string;
  craftInstanceId:string;
}
export interface RescueInterventionSourceActorR1EF {
  kind:'source';
  roomId:ShipInterior25dRoomId;
  actor:ShipInterior25dActor;
}
export type RescueInterventionLocationR1EF = RescueInterventionSourceActorR1EF | {kind:'cutter'};
/** F2 may transfer the same player into the clan reception after the actual
 * cutter arrival. The sortie's transport journal owns the clan room checkpoint. */
export type RescueInterventionPlayerLocationR1EF = RescueInterventionLocationR1EF | {kind:'clan'};
export interface RescueInterventionReadoutR1EF extends RescueInterventionOriginR1EF {
  version:1;
  playerId:string;
  rescuerId:'black-suture';
  player:RescueInterventionPlayerLocationR1EF;
  rescuer:RescueInterventionLocationR1EF;
  escorting:boolean;
  /** Total accepted intervention orders; the sortie owns the manual/reserve split. */
  steps:number;
}
export type RescueInterventionOrderR1EF =
  | {kind:'intervention-start'|'intervention-assist'|'intervention-board'|
    'intervention-leave-player'|'intervention-release'|'intervention-return-rescuer'}
  | {kind:'intervention-move';x:number;y:number}
  | {kind:'intervention-door';doorId:string};

const EPS = 1e-6;
const distance = (a:ShipInterior25dPoint,b:ShipInterior25dPoint) => Math.hypot(a.x-b.x,a.y-b.y);
const plain = (value:unknown):value is Record<string,unknown> => !!value &&
  typeof value==='object' && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const exact = (value:Record<string,unknown>,keys:readonly string[]) =>
  Reflect.ownKeys(value).length===keys.length && keys.every(key=>Object.hasOwn(value,key));
const identifier = (value:unknown):value is string => typeof value==='string' &&
  value.length>0 && value.length<=160 && value.trim()===value && !/[\x00-\x1f\x7f]/.test(value);
const playerIdentity = (owner:string) => 'rescue-player-r1ef:'+owner;
const validOrigin = (origin:RescueInterventionOriginR1EF) => identifier(origin.ownerCreatedAt) &&
  /^voyage-v159-[1-9][0-9]*$/.test(origin.tripId) && identifier(origin.hullInstanceId) &&
  identifier(origin.craftInstanceId) &&
  origin.craftInstanceId==='clan-cutter-r1eb:'+origin.ownerCreatedAt+':'+origin.tripId;

/** Commands contain targets only: no caller-supplied actor, delta time, proof,
 * injury, room checkpoint, passenger claim or final position is accepted. */
export function parseRescueInterventionOrderR1EF(raw:unknown):RescueInterventionOrderR1EF|null {
  if(!plain(raw)||typeof raw.kind!=='string')return null;
  if(raw.kind==='intervention-move')return exact(raw,['kind','x','y']) &&
    typeof raw.x==='number' && typeof raw.y==='number' && Number.isFinite(raw.x) && Number.isFinite(raw.y) &&
    raw.x>=0 && raw.x<=SHIP_INTERIOR_25D_METRICS.width && raw.y>=0 && raw.y<=SHIP_INTERIOR_25D_METRICS.depth
    ? {kind:raw.kind,x:raw.x,y:raw.y}:null;
  if(raw.kind==='intervention-door')return exact(raw,['kind','doorId']) && identifier(raw.doorId)
    ? {kind:raw.kind,doorId:raw.doorId}:null;
  return exact(raw,['kind']) && ['intervention-start','intervention-assist','intervention-board',
    'intervention-leave-player','intervention-release','intervention-return-rescuer'].includes(raw.kind)
    ? {kind:raw.kind as 'intervention-start'|'intervention-assist'|'intervention-board'|
      'intervention-leave-player'|'intervention-release'|'intervention-return-rescuer'}:null;
}

function validLocation(value:unknown,allowClan=false):value is RescueInterventionPlayerLocationR1EF {
  if(!plain(value))return false;
  if(value.kind==='cutter')return exact(value,['kind']);
  if(value.kind==='clan')return allowClan&&exact(value,['kind']);
  return value.kind==='source' && exact(value,['kind','roomId','actor']) &&
    isShipInterior25dRoomId(value.roomId) && plain(value.actor) && exact(value.actor,['x','y','facing']) &&
    (value.actor.facing===-1||value.actor.facing===1) &&
    isShipInterior25dWalkable(value.roomId,value.actor as unknown as ShipInterior25dActor);
}
function validState(state:RescueInterventionReadoutR1EF):boolean {
  if(!state || state.version!==1 || !validOrigin(state) || state.playerId!==playerIdentity(state.ownerCreatedAt) ||
    state.rescuerId!=='black-suture' || typeof state.escorting!=='boolean' ||
    !Number.isSafeInteger(state.steps) || state.steps<1 ||
    state.steps>RESCUE_INTERVENTION_MAX_ORDERS_R1EF+RESCUE_INTERVENTION_RETURN_STEPS_R1EF ||
    !validLocation(state.player,true)||!validLocation(state.rescuer))return false;
  if(state.player.kind!=='source' && state.rescuer.kind!=='cutter')return false;
  return !state.escorting || (state.player.kind==='source' && state.rescuer.kind==='source' &&
    state.player.roomId===state.rescuer.roomId);
}
const cloneLocation = (location:RescueInterventionLocationR1EF):RescueInterventionLocationR1EF =>
  location.kind==='source' ? {...location,actor:{...location.actor}} : {kind:'cutter'};
const sourceAtThreshold = (yOffset=0):RescueInterventionSourceActorR1EF => ({
  kind:'source',roomId:'launch-airlock',actor:{...RESCUE_INTERVENTION_THRESHOLD_R1EF,
    y:RESCUE_INTERVENTION_THRESHOLD_R1EF.y+yOffset,facing:-1},
});

/** Called exactly once for intervention-start, AFTER the sortie attests the
 * open coupled airlock. Crossing it places the existing medic at its inner
 * threshold. Reopening/remounting a panel must replay, never call this again. */
export function initialRescueInterventionR1EF(
  origin:RescueInterventionOriginR1EF,proof:RescueCrewProofR1E,
):RescueInterventionReadoutR1EF|null {
  if(!validOrigin(origin)||!inspectRescueCrewProofR1E(proof,origin.ownerCreatedAt)?.crewIds.includes('black-suture'))return null;
  return {...origin,version:1,playerId:playerIdentity(origin.ownerCreatedAt),rescuerId:'black-suture',
    player:{kind:'source',roomId:'galaxy-map',actor:shipInterior25dSpawn('galaxy-map')},
    rescuer:sourceAtThreshold(),escorting:false,steps:1};
}

function atThreshold(location:RescueInterventionPlayerLocationR1EF):boolean {
  return location.kind==='source' && location.roomId==='launch-airlock' &&
    distance(location.actor,RESCUE_INTERVENTION_THRESHOLD_R1EF)<=RESCUE_INTERVENTION_REACH_R1EF+EPS &&
    isShipInterior25dSegmentWalkable(location.roomId,location.actor,RESCUE_INTERVENTION_THRESHOLD_R1EF);
}

/** Native collision/path controller in bounded fixed substeps. No elapsed time
 * enters an order. Even holding position advances a consenting follower by at
 * most the same 160-unit order budget, never snaps them to their leader. */
function walkPath(
  roomId:ShipInterior25dRoomId,actor:ShipInterior25dActor,target:ShipInterior25dPoint,
  budget:number,stopShort=0,
):ShipInterior25dActor|null {
  const plan=planShipInterior25dPath(roomId,actor,target);
  if(!plan)return null;
  let remaining=plan.points.slice(1),next={...actor};
  let allowance=Math.min(budget,Math.max(0,plan.distance-stopShort));
  for(let n=0;allowance>EPS && remaining.length && n<32;n++) {
    const seconds=Math.min(SHIP_INTERIOR_25D_METRICS.maxFrameSeconds,allowance/SHIP_INTERIOR_25D_METRICS.speed);
    const moved=stepShipInterior25dPath(roomId,next,remaining,seconds);
    if(moved.blocked)return null;
    if(distance(next,moved.actor)<=EPS && !moved.arrived)return null;
    next=moved.actor;remaining=moved.remaining;
    allowance-=seconds*SHIP_INTERIOR_25D_METRICS.speed;
  }
  // The shared path controller accepts a waypoint within 0.05 units. Consume
  // that tiny remaining distance through its collision-aware actor step so an
  // exact replay target never becomes an unfinishable corner or a position snap.
  const residual=distance(next,target);
  if(stopShort===0 && plan.distance<=budget+EPS && residual>EPS && residual<=0.05+EPS) {
    next=stepShipInterior25dActor(roomId,next,{x:(target.x-next.x)/residual,y:(target.y-next.y)/residual},
      residual/SHIP_INTERIOR_25D_METRICS.speed);
  }
  return next;
}

function followerSpawn(roomId:ShipInterior25dRoomId,entry:ShipInterior25dActor):ShipInterior25dActor {
  for(const [x,y] of [[0,24],[0,-24],[24,0],[-24,0]]) {
    const point={x:entry.x+x,y:entry.y+y};
    if(isShipInterior25dWalkable(roomId,point)&&isShipInterior25dSegmentWalkable(roomId,entry,point))
      return {...point,facing:entry.facing};
  }
  return {...entry};
}

/** Each returnStep must be exactly the derived next withdrawal command. The
 * reserved budget bypasses only the manual order cap, never door, consent,
 * reach or collision rules. The parent sortie additionally locks free orders
 * after its first safe-return command. */
export function stepRescueInterventionR1EF(
  before:RescueInterventionReadoutR1EF,raw:RescueInterventionOrderR1EF,returnStep=false,
):RescueInterventionReadoutR1EF|null {
  const command=parseRescueInterventionOrderR1EF(raw);
  if(!validState(before)||!command||command.kind==='intervention-start' ||
    before.steps>=RESCUE_INTERVENTION_MAX_ORDERS_R1EF+(returnStep?RESCUE_INTERVENTION_RETURN_STEPS_R1EF:0))return null;
  if(returnStep && JSON.stringify(nextRescueInterventionReturnR1EF(before))!==JSON.stringify(command))return null;
  const next:RescueInterventionReadoutR1EF={...before,
    player:before.player.kind==='clan'?{kind:'clan'}:cloneLocation(before.player),
    rescuer:cloneLocation(before.rescuer),steps:before.steps+1};
  if(command.kind==='intervention-leave-player') {
    if(before.player.kind!=='cutter'||before.rescuer.kind!=='cutter')return null;
    // Both traverse the still-open paired threshold; the caller checks that
    // docking is open. The hunter is left aboard their own vessel, unharmed.
    next.rescuer=sourceAtThreshold();next.player=sourceAtThreshold(-24);next.escorting=false;
    return next;
  }
  if(before.rescuer.kind!=='source')return null;
  const rescuer=before.rescuer,player=before.player;
  if(command.kind==='intervention-move') {
    const target={x:command.x,y:command.y},span=distance(rescuer.actor,target);
    if(span>RESCUE_INTERVENTION_MOVE_LIMIT_R1EF+EPS ||
      !isShipInterior25dSegmentWalkable(rescuer.roomId,rescuer.actor,target))return null;
    const walked=walkPath(rescuer.roomId,rescuer.actor,target,span);
    if(!walked||distance(walked,target)>EPS)return null;
    next.rescuer={...rescuer,actor:walked};
    let followerMoved=false;
    if(before.escorting && player.kind==='source' && player.roomId===rescuer.roomId) {
      const followed=walkPath(player.roomId,player.actor,walked,span>EPS?span:RESCUE_INTERVENTION_MOVE_LIMIT_R1EF,20);
      if(!followed)return null;
      followerMoved=distance(player.actor,followed)>EPS;
      next.player={...player,actor:followed};
    }
    if(span<=EPS&&!followerMoved)return null;
  } else if(command.kind==='intervention-door') {
    const door=SHIP_INTERIOR_25D_ROOMS[rescuer.roomId].doors.find(entry=>entry.id===command.doorId);
    if(!door)return null;
    const crossed=shipInterior25dTransition(rescuer.roomId,door.id,rescuer.actor);
    if(!crossed)return null;
    if(before.escorting) {
      if(player.kind!=='source'||player.roomId!==rescuer.roomId ||
        !canShipInterior25dTransition(player.roomId,door.targetRoomId,player.actor))return null;
      next.player={kind:'source',roomId:crossed.roomId,actor:followerSpawn(crossed.roomId,crossed.actor)};
    }
    next.rescuer={kind:'source',roomId:crossed.roomId,actor:crossed.actor};
  } else if(command.kind==='intervention-assist') {
    if(before.escorting||player.kind!=='source'||player.roomId!==rescuer.roomId ||
      distance(player.actor,rescuer.actor)>RESCUE_INTERVENTION_REACH_R1EF+EPS ||
      !isShipInterior25dSegmentWalkable(rescuer.roomId,rescuer.actor,player.actor))return null;
    next.escorting=true;
  } else if(command.kind==='intervention-board') {
    if(!before.escorting||!atThreshold(rescuer)||!atThreshold(player))return null;
    next.rescuer={kind:'cutter'};next.player={kind:'cutter'};next.escorting=false;
  } else if(command.kind==='intervention-release') {
    if(!before.escorting||!atThreshold(rescuer)||!atThreshold(player))return null;
    next.escorting=false;
  } else if(command.kind==='intervention-return-rescuer') {
    if(before.escorting||!atThreshold(rescuer))return null;
    next.rescuer={kind:'cutter'};
  } else return null;
  return validState(next)?next:null;
}

/** One local path leg, capped at 160 units. A stationary order is useful only
 * when a consenting follower still needs to reach a door/threshold. */
function moveToward(state:RescueInterventionReadoutR1EF,target:ShipInterior25dPoint):RescueInterventionOrderR1EF|null {
  if(state.rescuer.kind!=='source')return null;
  const leader=state.rescuer;
  if(distance(leader.actor,target)<=EPS) {
    if(!state.escorting||state.player.kind!=='source')return null;
    const plan=planShipInterior25dPath(leader.roomId,state.player.actor,target);
    return plan && plan.distance>20+EPS
      ? {kind:'intervention-move',x:leader.actor.x,y:leader.actor.y}:null;
  }
  const path=planShipInterior25dPath(leader.roomId,leader.actor,target);
  const waypoint=path?.points.find(point=>distance(leader.actor,point)>EPS);
  if(!waypoint)return null;
  const span=distance(leader.actor,waypoint),length=Math.min(span,RESCUE_INTERVENTION_MOVE_LIMIT_R1EF);
  return {kind:'intervention-move',x:leader.actor.x+(waypoint.x-leader.actor.x)*length/span,
    y:leader.actor.y+(waypoint.y-leader.actor.y)*length/span};
}

/** WITHDRAWAL, not evacuation. Never creates consent or boards a passenger.
 * An already boarded player first crosses back into their own hull. An escort
 * returns together to that hull's airlock, releases there, then the medic alone
 * returns to the cutter. The parent may subsequently close the real airlock.
 */
export function nextRescueInterventionReturnR1EF(
  state:RescueInterventionReadoutR1EF,
):RescueInterventionOrderR1EF|null {
  if(!validState(state))return null;
  if(state.player.kind==='clan')return null;
  if(state.player.kind==='cutter')return {kind:'intervention-leave-player'};
  if(state.rescuer.kind==='cutter')return null;
  const leader=state.rescuer;
  if(leader.roomId==='launch-airlock') {
    if(atThreshold(leader)&&(!state.escorting||atThreshold(state.player)))
      return {kind:state.escorting?'intervention-release':'intervention-return-rescuer'};
    return moveToward(state,RESCUE_INTERVENTION_THRESHOLD_R1EF);
  }
  const route=shipInterior25dRoomRoute(leader.roomId,'launch-airlock');
  const door=SHIP_INTERIOR_25D_ROOMS[leader.roomId].doors.find(entry=>entry.targetRoomId===route[1]);
  if(!door)return null;
  const groupReady=!state.escorting || (state.player.kind==='source' &&
    canShipInterior25dTransition(state.player.roomId,door.targetRoomId,state.player.actor));
  if(groupReady&&canShipInterior25dTransition(leader.roomId,door.targetRoomId,leader.actor))
    return {kind:'intervention-door',doorId:door.id};
  return moveToward(state,door);
}

/** Exact remaining withdrawal length on the current geometry. Null means no
 * proved complete return within the reserved budget; callers must preserve the
 * state and deny departure rather than pretending actors reached the cutter. */
export function rescueInterventionReturnBudgetR1EF(state:RescueInterventionReadoutR1EF):number|null {
  if(!validState(state))return null;
  let current=state;
  for(let count=0;count<=RESCUE_INTERVENTION_RETURN_STEPS_R1EF;count++) {
    if(current.rescuer.kind==='cutter'&&current.player.kind==='source')return count;
    const command=nextRescueInterventionReturnR1EF(current);
    if(!command||count===RESCUE_INTERVENTION_RETURN_STEPS_R1EF)return null;
    const moved=stepRescueInterventionR1EF(current,command,true);
    if(!moved)return null;
    current=moved;
  }
  return null;
}

/** The original player's identity is the only passenger this slice can prove.
 * A presence in this reversible cabin is not an evacuation or port arrival. */
export function rescueInterventionManifestR1EF(state:RescueInterventionReadoutR1EF):readonly string[] {
  return validState(state)&&state.player.kind==='cutter'?[state.playerId]:[];
}
