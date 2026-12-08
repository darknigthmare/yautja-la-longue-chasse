/**
 * SYS-02 R1E-A: player-operated emergency radio and source-qualified Clan
 * acknowledgement. It DOES NOT summon a craft, travel, rescue a passenger,
 * transfer cargo or heal a hull. The action journal is replayed on load.
 *
 * The signals, channel/bearing puzzle and readout are original game tuning.
 */
export const RESCUE_HOMING_R1E_VERSION = 1 as const;
export const RESCUE_HOMING_MAX_ORDERS_R1E = 24;
export const RESCUE_CLAN_CREW_R1E = ['star-watch','black-suture','threshold-guard'] as const;
export const RESCUE_CLAN_POSTS_R1E = ['conseil','soins','hangar'] as const;

export interface RescueCrewProofR1E {
  ownerCreatedAt:string;
  rosterRevision:number;
  crewIds: [...typeof RESCUE_CLAN_CREW_R1E];
  postIds: [...typeof RESCUE_CLAN_POSTS_R1E];
}
export type RescueHomingOrderR1E =
  | {kind:'turn'; direction:-1|1}
  | {kind:'band'; direction:-1|1}
  | {kind:'scan'}
  | {kind:'transmit'}
  | {kind:'request-clan'; proof:RescueCrewProofR1E};
export interface RescueHomingRecordR1E {
  version:1;
  ownerCreatedAt:string;
  tripId:string;
  routeId:string;
  hullInstanceId:string;
  atLeg:number;
  orders:RescueHomingOrderR1E[];
}
export type RescueHomingPhaseR1E = 'search'|'locked'|'transmitted'|'acknowledged';
export interface RescueHomingReadoutR1E {
  bearing:number;
  band:number;
  targetBearing:number;
  targetBand:number;
  phase:RescueHomingPhaseR1E;
  echoes:number;
  quality:number;
  ordersUsed:number;
  proof:RescueCrewProofR1E | null;
}
export interface RescueHomingOriginR1E {
  ownerCreatedAt:string; tripId:string; routeId:string;
  hullInstanceId:string; atLeg:number;
}

const object=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(x));
const exact=(x:Record<string,unknown>,keys:readonly string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const id=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=160&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x);
const whole=(x:unknown,max=10000):x is number=>Number.isSafeInteger(x)&&Number(x)>=0&&Number(x)<=max;
const routeTrip=(x:unknown)=>typeof x==='string'&&/^voyage-v159-[1-9][0-9]*$/.test(x);
const hash=(value:string)=>{
  let state=0x811c9dc5;
  for(let i=0;i<value.length;i++){state^=value.charCodeAt(i);state=Math.imul(state,0x01000193);}
  return state>>>0;
};
export function rescueHomingTargetR1E(origin:RescueHomingOriginR1E) {
  const key=[origin.ownerCreatedAt,origin.tripId,origin.routeId,origin.hullInstanceId,origin.atLeg].join('|');
  return {bearing:(hash(key+'|bearing')%5)-2,band:hash(key+'|band')%3};
}
export function inspectRescueCrewProofR1E(raw:unknown,ownerCreatedAt:string):RescueCrewProofR1E|null {
  if(!object(raw)||!exact(raw,['ownerCreatedAt','rosterRevision','crewIds','postIds'])||
    raw.ownerCreatedAt!==ownerCreatedAt||!whole(raw.rosterRevision,1_000_000_000)||
    raw.rosterRevision===0||!Array.isArray(raw.crewIds)||!Array.isArray(raw.postIds)||
    raw.crewIds.length!==3||raw.postIds.length!==3)return null;
  const crewIds=raw.crewIds,postIds=raw.postIds;
  if(!RESCUE_CLAN_CREW_R1E.every((crew,i)=>crewIds[i]===crew)||
    !RESCUE_CLAN_POSTS_R1E.every((post,i)=>postIds[i]===post))return null;
  return {ownerCreatedAt,rosterRevision:Number(raw.rosterRevision),
    crewIds:[...RESCUE_CLAN_CREW_R1E],postIds:[...RESCUE_CLAN_POSTS_R1E]};
}
const order=(raw:unknown,owner:string):RescueHomingOrderR1E|null=>{
  if(!object(raw)||typeof raw.kind!=='string')return null;
  if(raw.kind==='turn'||raw.kind==='band'){
    if(!exact(raw,['kind','direction'])||(raw.direction!==1&&raw.direction!==-1))return null;
    return {kind:raw.kind,direction:raw.direction};
  }
  if(raw.kind==='scan'||raw.kind==='transmit'){
    if(!exact(raw,['kind']))return null;
    return {kind:raw.kind};
  }
  if(raw.kind==='request-clan'){
    const proof=inspectRescueCrewProofR1E(raw.proof,owner);
    return exact(raw,['kind','proof'])&&proof?{kind:'request-clan',proof}:null;
  }
  return null;
};
function initial(origin:RescueHomingOriginR1E):RescueHomingReadoutR1E {
  return {bearing:0,band:0,...{targetBearing:rescueHomingTargetR1E(origin).bearing,
    targetBand:rescueHomingTargetR1E(origin).band},phase:'search',echoes:0,quality:0,ordersUsed:0,proof:null};
}
function step(before:RescueHomingReadoutR1E,cmd:RescueHomingOrderR1E):RescueHomingReadoutR1E|null {
  const state={...before,ordersUsed:before.ordersUsed+1};
  if(state.ordersUsed>RESCUE_HOMING_MAX_ORDERS_R1E)return null;
  if(cmd.kind==='turn'){
    if(state.phase!=='search'||state.bearing+cmd.direction< -3||state.bearing+cmd.direction>3)return null;
    state.bearing+=cmd.direction;
  }else if(cmd.kind==='band'){
    if(state.phase!=='search'||state.band+cmd.direction<0||state.band+cmd.direction>2)return null;
    state.band+=cmd.direction;
  }else if(cmd.kind==='scan'){
    if(state.phase!=='search')return null;
    state.echoes=Math.min(3,state.echoes+1);
    const bearingError=Math.abs(state.bearing-state.targetBearing);
    const bandError=Math.abs(state.band-state.targetBand);
    state.quality=Math.max(0,100-25*bearingError-35*bandError);
    if(bearingError===0&&bandError===0)state.phase='locked';
  }else if(cmd.kind==='transmit'){
    if(state.phase!=='locked')return null;
    state.phase='transmitted';
  }else if(cmd.kind==='request-clan'){
    if(state.phase!=='transmitted')return null;
    state.proof=cmd.proof;
    state.phase='acknowledged';
  }else return null;
  return state;
}
export function inspectRescueHomingR1E(raw:unknown,ownerCreatedAt:string):{
  record:RescueHomingRecordR1E|null;readout:RescueHomingReadoutR1E|null;
} {
  const invalid={record:null,readout:null};
  if(!object(raw)||!exact(raw,['version','ownerCreatedAt','tripId','routeId','hullInstanceId','atLeg','orders'])||
    raw.version!==1||raw.ownerCreatedAt!==ownerCreatedAt||!id(ownerCreatedAt)||
    !routeTrip(raw.tripId)||!id(raw.routeId)||!id(raw.hullInstanceId)||
    !whole(raw.atLeg,100)||!Array.isArray(raw.orders)||raw.orders.length===0||
    raw.orders.length>RESCUE_HOMING_MAX_ORDERS_R1E)return invalid;
  const origin:RescueHomingOriginR1E={ownerCreatedAt,tripId:raw.tripId as string,
    routeId:raw.routeId as string,hullInstanceId:raw.hullInstanceId as string,atLeg:Number(raw.atLeg)};
  let state=initial(origin);
  const orders:RescueHomingOrderR1E[]=[];
  for(const entry of raw.orders){
    const command=order(entry,ownerCreatedAt);
    if(!command)return invalid;
    const next=step(state,command);
    if(!next)return invalid;
    state=next;
    orders.push(command);
  }
  return {record:{version:1,...origin,orders},readout:state};
}
export function rescueHomingReadoutR1E(raw:RescueHomingRecordR1E|null,origin:RescueHomingOriginR1E):RescueHomingReadoutR1E {
  return raw ? inspectRescueHomingR1E(raw,origin.ownerCreatedAt).readout ?? initial(origin):initial(origin);
}
export function actRescueHomingR1E(raw:RescueHomingRecordR1E|null,origin:RescueHomingOriginR1E,
  action:RescueHomingOrderR1E):{record:RescueHomingRecordR1E;readout:RescueHomingReadoutR1E}|null{
  if(!id(origin.ownerCreatedAt)||!id(origin.routeId)||!id(origin.hullInstanceId)||
    !routeTrip(origin.tripId)||!whole(origin.atLeg,100))return null;
  const parsed=raw?inspectRescueHomingR1E(raw,origin.ownerCreatedAt):null;
  if(raw&&(!parsed?.record||parsed.record.tripId!==origin.tripId||
    parsed.record.routeId!==origin.routeId||parsed.record.hullInstanceId!==origin.hullInstanceId||
    parsed.record.atLeg!==origin.atLeg))return null;
  const normalized=order(action,origin.ownerCreatedAt);
  if(!normalized)return null;
  const next=step(parsed?.readout??initial(origin),normalized);
  if(!next)return null;
  return {record:{version:1,...origin,orders:[...(parsed?.record?.orders??[]),normalized]},readout:next};
}
