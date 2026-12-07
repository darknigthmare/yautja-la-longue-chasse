import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";
import type { HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";
import {
  shipElevatorFrameV8,
  shipElevatorSpecValidV8,
  type ShipElevatorPhaseV8,
} from "./shipElevatorCabinV8";

/**
 * SPACE-11. Actual two-stop cabins are reused from the fight's terrain,
 * rather than inventing elevators in the return scene. The authored linear
 * corridor is still original 2D; each transition is a real vertical journey
 * with a dwell, travel time and floor change, NOT a full film 1:1 ship.
 */
export type EscapeDeckV11 = "lower" | "upper" | "command";
export type EscapeLiftV11 = Extract<HuntTerrainPrimitiveV1, { kind: "ship-cabin-lift" }>;
export interface ShipEscapeLiftPassageV11 {
  id: string;
  x: number;
  width: number;
  rise: number;
  periodSeconds: number;
  travelSeconds: number;
  dwellSeconds: number;
  phase?: number;
  from: EscapeDeckV11;
  to: EscapeDeckV11;
}
export interface ShipEscapeDeckStateV11 {
  deckV11: EscapeDeckV11;
  /** Remembers which physical cabin was boarded, never grants passage on its own. */
  activeLiftIdV11: string | null;
  completedLiftIdsV11: string[];
  liftProgressV11: number;
}
export interface ShipEscapeDeckFrameV11 {
  state: ShipEscapeDeckStateV11;
  x: number;
  blocked: boolean;
  riding: boolean;
  phase: ShipElevatorPhaseV8 | null;
  warning: string | null;
}

/** Only these newly authored hulls have verified V8 cabin geometry. */
const CABIN_HULLS_V11 = new Set([
  "escorte-coloniale", "transport-synth", "brouilleur-renegat",
]);

/**
 * Uses the two actually positioned cabins along the return line, starting
 * with the one closest to the command section. No fake extra cabin is
 * added when a hull lacks sufficient authored physical lifts.
 */
export function shipEscapeLiftPassagesV11(
  plan:ShipInteriorPlanV5,
  terrain:readonly HuntTerrainPrimitiveV1[],
  startX:number,
  shuttleX:number,
):ShipEscapeLiftPassageV11[] {
  if(!CABIN_HULLS_V11.has(plan.classId)||
      !Number.isFinite(startX)||!Number.isFinite(shuttleX)||
      startX<=shuttleX+400)return [];
  const available=terrain.filter((primitive):primitive is EscapeLiftV11=>
    primitive.kind==="ship-cabin-lift"&&
    shipElevatorSpecValidV8(primitive)&&
    Number.isFinite(primitive.x)&&Number.isFinite(primitive.width)&&
    primitive.width>=60&&
    primitive.x>shuttleX+185&&primitive.x<startX-155&&
    !plan.doorways.some(door=>door.locked&&Math.abs(door.x-primitive.x)<88)
  ).sort((a,b)=>b.x-a.x);
  const pathLength=startX-shuttleX;
  const selection:EscapeLiftV11[]=[];
  for(const fraction of [0.31,0.68]){
    const target=startX-pathLength*fraction;
    const candidate=available
      .filter(p=>!selection.some(picked=>Math.abs(p.x-picked.x)<220))
      .sort((a,b)=>Math.abs(a.x-target)-Math.abs(b.x-target))[0];
    if(candidate)selection.push(candidate);
  }
  selection.sort((a,b)=>b.x-a.x);
  return selection.map((item,i)=>({
    id:item.id,x:item.x,width:item.width,
    rise:item.rise,periodSeconds:item.periodSeconds,
    travelSeconds:item.travelSeconds,dwellSeconds:item.dwellSeconds,
    phase:item.phase,
    from:i===0?"command":"upper",
    to:i===selection.length-1?"lower":"upper",
  }));
}
export const startShipEscapeDeckV11=(lifts:readonly ShipEscapeLiftPassageV11[]):ShipEscapeDeckStateV11=>({
  deckV11:lifts.length?"command":"lower",
  activeLiftIdV11:null,completedLiftIdsV11:[],liftProgressV11:0,
});

/** Controls a physical cabin crossing while the player's x is at its door. */
export function stepShipEscapeDeckV11(
  previous:ShipEscapeDeckStateV11,
  passages:readonly ShipEscapeLiftPassageV11[],
  beforeX:number,
  intendedX:number,
  interact:boolean,
  elapsed:number,
):ShipEscapeDeckFrameV11 {
  const same=(x:number,warning:string|null=null):ShipEscapeDeckFrameV11=>({
    state:previous,x,blocked:false,riding:false,phase:null,warning,
  });
  if(!Number.isFinite(beforeX)||!Number.isFinite(intendedX)||
      !Number.isFinite(elapsed))return same(beforeX,"Ascenseur indisponible.");
  const active=passages.find(lift=>lift.id===previous.activeLiftIdV11);
  if(active){
    const position=shipElevatorFrameV8(active,624,elapsed);
    // The player is IN the shaft. We do not allow movement or another panel
    // interaction until the actual platform arrives at the bottom stop.
    if(position.phase==="lower-stop"){
      const completedLiftIdsV11=previous.completedLiftIdsV11.includes(active.id)
        ?previous.completedLiftIdsV11:[...previous.completedLiftIdsV11,active.id];
      return {
        state:{deckV11:active.to,activeLiftIdV11:null,
          completedLiftIdsV11,liftProgressV11:0},
        x:active.x-65,blocked:true,riding:false,phase:"lower-stop",
        warning:"Pont atteint : "+active.to+". La cabine est libérée.",
      };
    }
    return {
      state:{...previous,liftProgressV11:position.progress},
      x:active.x,blocked:true,riding:true,phase:position.phase,
      warning:position.phase==="descending"
        ?"Cabine en descente vers le pont inférieur."
        :"Transport en cours : reste à l'intérieur de la cabine.",
    };
  }
  // Never count a lift twice. The corridor resumes only when the real
  // passage has been completed, and the ordered deck state matches.
  const next=passages.find(lift=>!previous.completedLiftIdsV11.includes(lift.id));
  if(!next)return same(intendedX);
  const crossing=beforeX>=next.x+21 && intendedX<next.x+21;
  const nearby=Math.abs(beforeX-next.x)<=75;
  if(!crossing&&!nearby) {
    // A malformed or externally resumed transient X must not appear beyond
    // an incomplete deck elevator. The chapter checkpoint is the real cabin.
    if(intendedX<next.x+21)return {
      ...same(next.x+22,"Franchis la cabine avant de poursuivre vers le sas de la navette."),
      blocked:true,
    };
    return same(intendedX);
  }
  const stoppedX=Math.max(next.x+22,intendedX);
  if(previous.deckV11!==next.from)return {
    ...same(next.x+22),blocked:true,
    warning:"Ce sas de pont exige d'abord l'étage "+next.from+".",
  };
  const floor=shipElevatorFrameV8(next,624,elapsed);
  if(interact&&nearby&&floor.phase==="upper-stop"){
    return {
      state:{...previous,activeLiftIdV11:next.id,liftProgressV11:1},
      x:next.x,blocked:true,riding:true,phase:floor.phase,
      warning:"Embarquement confirmé : cabine verrouillée pour la descente.",
    };
  }
  return {
    state:previous,x:stoppedX,blocked:crossing||nearby,
    riding:false,phase:floor.phase,
    warning:floor.phase==="upper-stop"
      ?"Cabine à l'étage supérieur : maintiens Interagir pour embarquer."
      :"Attends le retour de la cabine à cet étage, puis maintiens Interagir.",
  };
}
export function auditShipEscapeLiftPassagesV11(
  plan:ShipInteriorPlanV5,
  terrain:readonly HuntTerrainPrimitiveV1[],
):string[] {
  const issues:string[]=[];
  const start=Math.min(plan.width-130,Math.max(680,plan.width*.76));
  const stops=shipEscapeLiftPassagesV11(plan,terrain,start,180);
  for(const [i,lift] of stops.entries()){
    if(!shipElevatorSpecValidV8(lift)||
        (i>0&&stops[i-1].x<=lift.x)||
        !terrain.some(p=>p.kind==="ship-cabin-lift"&&p.id===lift.id))
      issues.push("invalid physical extraction cabin "+lift.id);
  }
  return issues;
}
