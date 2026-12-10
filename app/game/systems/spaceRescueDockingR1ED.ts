/**
 * SYS-02 R1E-D1 — original, deterministic tactical airlock rendezvous.
 * No 1:1 ship interior, physical passenger/cargo transfer or life support is
 * created here. This simulates the *procedure* and preserves its failures.
 * Origin fields are the existing SOS/route/craft identity, never UI-passed.
 */
export const RESCUE_DOCKING_R1ED_VERSION = 1 as const;
export const RESCUE_DOCKING_MAX_STEPS_R1ED = 32;
/** Ordinary operations; closing/releasing remains possible through the return reserve. */
export const RESCUE_DOCKING_OPERATION_STEPS_R1ED = RESCUE_DOCKING_MAX_STEPS_R1ED;
export type RescueDockingPhaseR1ED =
  | 'survey' | 'approach' | 'contact' | 'clamped' | 'sealed'
  | 'equalized' | 'open' | 'clear';
export interface RescueDockingOriginR1ED {
  ownerCreatedAt:string; tripId:string; routeId:string; hullInstanceId:string;
  atLeg:number; sourceSystemId:string;
}
export interface RescueDockingReadoutR1ED {
  version:1;
  phase:RescueDockingPhaseR1ED;
  range:0|1|2;
  lateral:-2|-1|0|1|2;
  targetLateral:-1|0|1;
  sealUnstable:boolean;
  scanned:boolean;
  portClamp:boolean;
  starboardClamp:boolean;
  steps:number;
}
export type RescueDockingOrderR1ED =
  | {kind:'dock-start'|'dock-scan'|'dock-approach'|'dock-clamp-port'|'dock-clamp-starboard'|
    'dock-seal'|'dock-equalize'|'dock-open'|'dock-close'|'dock-depressurize'|
    'dock-unseal'|'dock-release-starboard'|'dock-release-port'|'dock-withdraw'}
  | {kind:'dock-align';direction:-1|1};
export interface RescueDockingStepR1ED {
  docking:RescueDockingReadoutR1ED;
  fuelSpent:0|1;
}
const hash=(value:string)=>{
  let state=0x811c9dc5;
  for(let i=0;i<value.length;i++){state^=value.charCodeAt(i);state=Math.imul(state,0x01000193);}
  return state>>>0;
};
export function rescueDockingTargetR1ED(origin:RescueDockingOriginR1ED){
  const seed=hash([origin.ownerCreatedAt,origin.tripId,origin.routeId,origin.hullInstanceId,
    origin.atLeg,origin.sourceSystemId,'airlock'].join('|'));
  return {lateral:((seed%3)-1) as -1|0|1,sealUnstable:(seed>>>7)%5===0};
}
export function initialRescueDockingR1ED(origin:RescueDockingOriginR1ED):RescueDockingReadoutR1ED {
  const target=rescueDockingTargetR1ED(origin);
  return {version:1,phase:'survey',range:2,lateral:0,targetLateral:target.lateral,
    sealUnstable:target.sealUnstable,scanned:false,portClamp:false,
    starboardClamp:false,steps:0};
}
export function stepRescueDockingR1ED(
  before:RescueDockingReadoutR1ED,
  action:RescueDockingOrderR1ED,
  fuelRemaining:number,
  /** Keeps all physical checks; only the sortie's reserved return budget differs. */
  safetyReturnStep = false,
):RescueDockingStepR1ED|null {
  if(before.version!==1 ||
    (!safetyReturnStep && before.steps>=RESCUE_DOCKING_MAX_STEPS_R1ED) ||
    before.phase==='clear')return null;
  const next={...before,steps:before.steps+1};
  let spent:0|1=0;
  if(action.kind==='dock-scan'){
    if(before.phase!=='survey' || before.scanned)return null;
    next.phase='approach';next.scanned=true;
  } else if(action.kind==='dock-align'){
    if(before.phase!=='approach'||(action.direction!==1&&action.direction!==-1))return null;
    const lateral=before.lateral+action.direction;
    if(lateral< -2||lateral>2)return null;
    next.lateral=lateral as RescueDockingReadoutR1ED['lateral'];
  } else if(action.kind==='dock-approach'){
    if(before.phase!=='approach'||!before.scanned||
      before.lateral!==before.targetLateral||before.range<=0)return null;
    if(before.range===2){if(fuelRemaining<1)return null;spent=1;}
    next.range=(before.range-1) as RescueDockingReadoutR1ED['range'];
    if(next.range===0)next.phase='contact';
  } else if(action.kind==='dock-clamp-port'){
    if(before.phase!=='contact'||before.portClamp||before.starboardClamp)return null;
    next.portClamp=true;
  } else if(action.kind==='dock-clamp-starboard'){
    if(before.phase!=='contact'||!before.portClamp||before.starboardClamp)return null;
    next.starboardClamp=true;next.phase='clamped';
  } else if(action.kind==='dock-seal'){
    if(before.phase!=='clamped'||!before.portClamp||!before.starboardClamp)return null;
    next.phase='sealed';
  } else if(action.kind==='dock-equalize'){
    if(before.phase!=='sealed'||before.sealUnstable)return null;
    next.phase='equalized';
  } else if(action.kind==='dock-open'){
    if(before.phase!=='equalized')return null;
    next.phase='open';
  } else if(action.kind==='dock-close'){
    if(before.phase!=='open')return null;
    next.phase='equalized';
  } else if(action.kind==='dock-depressurize'){
    if(before.phase!=='equalized')return null;
    next.phase='sealed';
  } else if(action.kind==='dock-unseal'){
    if(before.phase!=='sealed')return null;
    next.phase='clamped';
  } else if(action.kind==='dock-release-starboard'){
    if(before.phase!=='clamped'||!before.portClamp||!before.starboardClamp)return null;
    next.starboardClamp=false;next.phase='contact';
  } else if(action.kind==='dock-release-port'){
    if(before.phase!=='contact'||!before.portClamp||before.starboardClamp)return null;
    next.portClamp=false;
  } else if(action.kind==='dock-withdraw'){
    if(!['approach','contact'].includes(before.phase)||
      before.portClamp||before.starboardClamp||fuelRemaining<1)return null;
    spent=1;next.range=2;next.phase='clear';
  } else return null;
  return {docking:next,fuelSpent:spent};
}
