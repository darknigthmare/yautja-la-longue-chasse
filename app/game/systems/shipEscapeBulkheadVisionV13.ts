import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";

/**
 * Original hull security: physically closed emergency bulkheads obstruct
 * enemy line-of-sight and direct weapons in the extraction corridor.
 * Opening a gate through the actual V9 override restores visibility.
 *
 * The gate ID is derived only from the same real plan.doorways index as
 * shipEscapeGatesV9. No NPC can shoot through a sealed compartment wall.
 */
export interface ShipEscapeLineOfSightV13 {
  clear: boolean;
  blockingGateIds: string[];
}

export function shipEscapeLineOfSightV13(
  plan:ShipInteriorPlanV5,
  openedGateIds:readonly string[],
  observerX:number,
  targetX:number,
):ShipEscapeLineOfSightV13 {
  if(!Number.isFinite(observerX)||!Number.isFinite(targetX))
    return {clear:false,blockingGateIds:[]};
  const from=Math.min(observerX,targetX);
  const to=Math.max(observerX,targetX);
  const open=new Set(openedGateIds);
  const blocked:string[]=[];
  for(const [index,door] of plan.doorways.entries()){
    if(!door.locked||!Number.isFinite(door.x))continue;
    if(door.x<=from||door.x>=to)continue;
    const id="escape-gate-"+index;
    if(!open.has(id))blocked.push(id);
  }
  return {clear:blocked.length===0,blockingGateIds:blocked};
}

/** This is a geometric LOS check only; weapon range is owned by the crew AI. */
export function shipEscapeGuardCanSeeV13(
  plan:ShipInteriorPlanV5,
  openedGateIds:readonly string[],
  guardX:number,
  hunterX:number,
  reach:number,
):boolean {
  return Number.isFinite(reach)&&reach>0&&
    Math.abs(hunterX-guardX)<reach &&
    shipEscapeLineOfSightV13(plan,openedGateIds,guardX,hunterX).clear;
}
