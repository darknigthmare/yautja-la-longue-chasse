/**
 * SYS-02 R1E-C1 — finite, original rescue-cutter tactical navigation.
 *
 * These units are GRID SECTORS, NOT canonical km or an authoritative galactic
 * timeline. Pure deterministic replay: no Date.now(), random, fake world
 * arrivals, new owned hulls, crew transfers or automated extractions.
 * R1E-B owns the craft/fee/fuel/mission; this controls only its steering.
 */
export const RESCUE_PILOT_R1EC_VERSION = 1 as const;
export const RESCUE_PILOT_MAX_TICKS_R1EC = 80;
/** Ordinary operations; the sortie owns a separate, bounded return reserve. */
export const RESCUE_PILOT_OPERATION_TICKS_R1EC = RESCUE_PILOT_MAX_TICKS_R1EC;
export type RescuePilotAxisR1EC = -2 | -1 | 0 | 1 | 2;
export type RescuePilotThrottleR1EC = 0 | 1 | 2;
export type RescuePilotHazardR1EC = 'debris' | 'ion' | 'wreck-fragments';

export interface RescuePilotOriginR1EC {
  ownerCreatedAt:string; tripId:string; routeId:string; hullInstanceId:string;
  atLeg:number; sourceSystemId:string;
}
export interface RescuePilotReadoutR1EC {
  version:1;
  lateral:RescuePilotAxisR1EC;
  throttle:RescuePilotThrottleR1EC;
  scanned:boolean;
  hazardLeg:number;
  hazardKind:RescuePilotHazardR1EC;
  integrityPercent:number;
  impacts:number;
  tacticalTicks:number;
}
export type RescuePilotCommandR1EC =
  | {kind:'configure-pilot'|'pilot-scan'|'pilot-burn'|'pilot-hold'|'pilot-dock'}
  | {kind:'pilot-steer'|'pilot-throttle';direction:-1|1};
export interface RescuePilotStepInputR1EC {
  phase:'prepared'|'outbound'|'on-station'|'inbound'|'closed-no-extraction';
  legsFromBase:number;
  legsRequired:number;
  fuelRemaining:number;
}
export interface RescuePilotStepOutputR1EC {
  pilot:RescuePilotReadoutR1EC;
  phase:RescuePilotStepInputR1EC['phase'];
  legsFromBase:number;
  fuelSpent:number;
}
const hash=(value:string)=>{
  let state=0x811c9dc5;
  for(let i=0;i<value.length;i++){state^=value.charCodeAt(i);state=Math.imul(state,0x01000193);}
  return state>>>0;
};
export function rescuePilotHazardR1EC(origin:RescuePilotOriginR1EC,legsRequired:number):{
  leg:number;kind:RescuePilotHazardR1EC;
} {
  const seed=hash([origin.ownerCreatedAt,origin.tripId,origin.routeId,
    origin.hullInstanceId,origin.atLeg,origin.sourceSystemId].join('|'));
  const kinds:readonly RescuePilotHazardR1EC[]=['debris','ion','wreck-fragments'];
  return {leg:1+(seed%Math.max(1,legsRequired)),kind:kinds[(seed>>>8)%kinds.length]};
}
export function initialRescuePilotR1EC(
  origin:RescuePilotOriginR1EC,legsRequired:number,
):RescuePilotReadoutR1EC {
  const hazard=rescuePilotHazardR1EC(origin,legsRequired);
  return {version:1,lateral:0,throttle:0,scanned:false,hazardLeg:hazard.leg,
    hazardKind:hazard.kind,integrityPercent:100,impacts:0,tacticalTicks:0};
}
export function stepRescuePilotR1EC(
  state:RescuePilotReadoutR1EC,
  input:RescuePilotStepInputR1EC,
  command:RescuePilotCommandR1EC,
  /** Only the sortie's replayed, bounded return procedure may use its reserve. */
  safetyReturnStep = false,
):RescuePilotStepOutputR1EC|null {
  if (state.version!==1 || input.legsRequired<1 || input.legsFromBase<0 ||
    input.legsFromBase>input.legsRequired || input.fuelRemaining<0 ||
    input.phase==='closed-no-extraction' || input.phase==='prepared')return null;
  const next={...state,tacticalTicks:state.tacticalTicks+1};
  if(!safetyReturnStep && next.tacticalTicks>RESCUE_PILOT_MAX_TICKS_R1EC)return null;
  const moving=input.phase==='outbound'||input.phase==='inbound';
  if(command.kind==='pilot-scan'){
    if(!moving||state.scanned)return null;
    next.scanned=true;
  }else if(command.kind==='pilot-steer'){
    if(!moving || (command.direction!==1&&command.direction!==-1))return null;
    const lateral=state.lateral+command.direction;
    if(lateral< -2||lateral>2)return null;
    next.lateral=lateral as RescuePilotAxisR1EC;
  }else if(command.kind==='pilot-throttle'){
    if(!moving || (command.direction!==1&&command.direction!==-1))return null;
    const speed=state.throttle+command.direction;
    if(speed<0||speed>2)return null;
    next.throttle=speed as RescuePilotThrottleR1EC;
  }else if(command.kind==='pilot-burn'){
    if(!moving || state.throttle===0 || state.throttle>input.fuelRemaining)return null;
    const distance=state.throttle;
    const target=input.legsFromBase+(input.phase==='outbound'?distance:-distance);
    // Overshooting the destination / launch bay is an invalid maneuver.
    if(target<0||target>input.legsRequired)return null;
    if(input.legsFromBase!==target &&
      state.lateral===0 && (input.phase==='outbound'
        ? input.legsFromBase<state.hazardLeg&&target>=state.hazardLeg
        : input.legsFromBase>=state.hazardLeg&&target<state.hazardLeg)){
      // Real effect on the cutter, not on the player's V161 personal hull.
      next.integrityPercent=Math.max(0,state.integrityPercent-(state.throttle===2?35:25));
      next.impacts+=1;
    }
    return {pilot:next,phase:input.phase,legsFromBase:target,fuelSpent:distance};
  }else if(command.kind==='pilot-hold'){
    if(input.phase!=='outbound' || input.legsFromBase!==input.legsRequired ||
      state.lateral!==0 || state.throttle!==0)return null;
    return {pilot:next,phase:'on-station',legsFromBase:input.legsFromBase,fuelSpent:0};
  }else if(command.kind==='pilot-dock'){
    if(input.phase!=='inbound'||input.legsFromBase!==0 ||
      state.lateral!==0||state.throttle!==0)return null;
    return {pilot:next,phase:'closed-no-extraction',legsFromBase:0,fuelSpent:0};
  }else return null;
  return {pilot:next,phase:input.phase,legsFromBase:input.legsFromBase,fuelSpent:0};
}
