/**
 * Original two-stop ship lift cabin. Positions are deterministic from the
 * encounter clock; no new saved timeline or real-time background simulation.
 * This is a true translating platform, NOT the previous upward force field.
 */
export interface ShipElevatorCabinSpecV8 {
  rise: number;
  periodSeconds: number;
  travelSeconds: number;
  dwellSeconds: number;
  phase?: number;
}
export type ShipElevatorPhaseV8 =
  | "lower-stop" | "ascending" | "upper-stop" | "descending";
export interface ShipElevatorFrameV8 {
  topY: number;
  bottomY: number;
  phase: ShipElevatorPhaseV8;
  progress: number;
}
const finite=(value:number)=>Number.isFinite(value);
const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(t:number)=>t*t*(3-2*t);
export function shipElevatorSpecValidV8(spec:ShipElevatorCabinSpecV8):boolean {
  return finite(spec.rise)&&spec.rise>=100&&spec.rise<=440&&
    finite(spec.travelSeconds)&&spec.travelSeconds>=1.5&&spec.travelSeconds<=10&&
    finite(spec.dwellSeconds)&&spec.dwellSeconds>=1&&spec.dwellSeconds<=8&&
    finite(spec.periodSeconds)&&spec.periodSeconds>=8&&spec.periodSeconds<=36&&
    Math.abs(spec.periodSeconds-2*(spec.travelSeconds+spec.dwellSeconds))<0.001&&
    (spec.phase===undefined||(finite(spec.phase)&&spec.phase>=0&&spec.phase<spec.periodSeconds));
}
export function shipElevatorFrameV8(
  spec:ShipElevatorCabinSpecV8, floorY:number, elapsed:number,
):ShipElevatorFrameV8 {
  if(!shipElevatorSpecValidV8(spec)||!finite(floorY)||!finite(elapsed))
    return { topY:floorY,bottomY:floorY,phase:"lower-stop",progress:0 };
  const time=((elapsed+(spec.phase??0))%spec.periodSeconds+spec.periodSeconds)%spec.periodSeconds;
  const lower=spec.dwellSeconds;
  const ascentEnd=lower+spec.travelSeconds;
  const upperEnd=ascentEnd+spec.dwellSeconds;
  if(time<lower)return {topY:floorY,bottomY:floorY,phase:"lower-stop",progress:0};
  if(time<ascentEnd){
    const progress=ease(clamp01((time-lower)/spec.travelSeconds));
    return {topY:floorY-spec.rise*progress,bottomY:floorY,phase:"ascending",progress};
  }
  if(time<upperEnd)return {topY:floorY-spec.rise,bottomY:floorY,phase:"upper-stop",progress:1};
  const progress=1-ease(clamp01((time-upperEnd)/spec.travelSeconds));
  return {topY:floorY-spec.rise*progress,bottomY:floorY,phase:"descending",progress};
}
export interface ShipElevatorSupportV8 {
  supported: boolean;
  carryY: number;
  platformY: number;
}
/** Moving cabin support also exists during dwells (carryY may be zero). */
export function shipElevatorSupportV8(
  spec:ShipElevatorCabinSpecV8,
  floorY:number, elapsed:number, deltaSeconds:number,
  personFeetY:number, personX:number, personWidth:number,
  liftX:number, liftWidth:number, verticalVelocity:number,
):ShipElevatorSupportV8 {
  const absent:ShipElevatorSupportV8={supported:false,carryY:0,platformY:floorY};
  if(!shipElevatorSpecValidV8(spec)||!finite(deltaSeconds)||
      deltaSeconds<=0||deltaSeconds>0.1||
      !finite(personFeetY)||!finite(personX)||!finite(personWidth)||
      !finite(liftX)||!finite(liftWidth)||!finite(verticalVelocity)||
      personWidth<=0||liftWidth<=0)return absent;
  const before=shipElevatorFrameV8(spec,floorY,elapsed-deltaSeconds);
  const after=shipElevatorFrameV8(spec,floorY,elapsed);
  if(personX+personWidth<liftX+8||personX>liftX+liftWidth-8||
      personFeetY<before.topY-12||personFeetY>before.topY+14||
      verticalVelocity< -80)return absent;
  return {supported:true,carryY:after.topY-before.topY,platformY:after.topY};
}

export function shipElevatorCarryV8(
  spec:ShipElevatorCabinSpecV8,
  floorY:number, elapsed:number, deltaSeconds:number,
  personFeetY:number, personX:number, personWidth:number,
  liftX:number, liftWidth:number, verticalVelocity:number,
):number {
  return shipElevatorSupportV8(spec,floorY,elapsed,deltaSeconds,
    personFeetY,personX,personWidth,liftX,liftWidth,verticalVelocity).carryY;
}
