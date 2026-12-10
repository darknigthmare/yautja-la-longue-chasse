import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";
import type { HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";

/**
 * Lightweight, deterministic, room-local pressure network.
 *
 * The clock is the fixed HuntCanvas encounter elapsed time, not wall time.
 * It integrates already-authored vacuum-leak cycles and the authoritative
 * openedAt seal/door timestamps. No second save owner or unbounded queue.
 *
 * This is original game physics, NOT a reconstruction of movie ship hardware.
 */
export interface ShipRoomPressureV8 {
  roomId: string;
  pressure: number;
  pressurePercent: number;
  state: "nominal" | "low" | "critical";
  respiratoryDamagePerSecond: number;
  connectedRooms: number;
}
export interface ShipPressureNetworkV8 {
  rooms: readonly ShipRoomPressureV8[];
  breachedRoomIds: readonly string[];
  repairedLeakIds: readonly string[];
  averagePressure: number;
}
const finite=(x:number)=>Number.isFinite(x);
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const safeTime=(t:number)=>finite(t)?clamp(t,0,86_400):0;

function activeLeakSecondsV8(leak: Extract<HuntTerrainPrimitiveV1,{kind:"vacuum-leak"}>,time:number):number {
  const total=safeTime(time);
  const duration=leak.cycle.activeSeconds;
  const period=leak.cycle.periodSeconds;
  const offset=leak.cycle.phase??0;
  if(!finite(period)||period<=0||!finite(duration)||duration<0||
      duration>period||!finite(offset))return 0;
  const integral=(t:number)=>Math.floor(t/period)*duration+
    Math.min(duration,((t%period)+period)%period);
  return Math.max(0,integral(total+offset)-integral(offset));
}

/** The graph follows real compartment order and actually closed sealed doors. */
function pressureGraphV8(
  plan:ShipInteriorPlanV5,
  openedAt:Readonly<Record<string,number>>,
):number[][] {
  const graph=plan.rooms.map(()=>[] as number[]);
  plan.doorways.forEach((door,i)=>{
    const passes=!door.locked||openedAt["sh5-sealed-"+i]!==undefined;
    if(passes&&graph[i]&&graph[i+1]){
      graph[i].push(i+1);graph[i+1].push(i);
    }
  });
  return graph;
}
const roomIndexV8=(plan:ShipInteriorPlanV5,x:number)=>
  plan.rooms.findIndex(room=>x>=room.startX&&x<room.startX+room.width);

/** Minimal number of opened, traversable bulkheads between two rooms. */
function distanceV8(graph:readonly number[][],from:number,to:number):number {
  if(from===to)return 0;
  const seen=new Set([from]),queue:[number,number][]=[[from,0]];
  for(let i=0;i<queue.length;i++){
    const [current,depth]=queue[i];
    for(const next of graph[current]??[]){
      if(next===to)return depth+1;
      if(!seen.has(next)){seen.add(next);queue.push([next,depth+1]);}
    }
  }
  return Number.POSITIVE_INFINITY;
}
export function shipPressureNetworkV8(
  plan:ShipInteriorPlanV5,
  primitives:readonly HuntTerrainPrimitiveV1[],
  openedAt:Readonly<Record<string,number>>,
  elapsed:number,
):ShipPressureNetworkV8 {
  const clock=safeTime(elapsed);
  const graph=pressureGraphV8(plan,openedAt);
  const leaks=primitives.filter((p):p is Extract<HuntTerrainPrimitiveV1,{kind:"vacuum-leak"}> =>
    p.kind==="vacuum-leak");
  const sources=leaks.map(leak=>{
    const roomIndex=roomIndexV8(plan,leak.x+leak.width/2);
    const closedAt=openedAt[leak.id];
    const isRepaired=closedAt!==undefined&&finite(closedAt);
    const effectiveSeconds=activeLeakSecondsV8(leak,
      isRepaired?Math.min(clock,Math.max(0,closedAt)):clock);
    const severity=clamp(effectiveSeconds*.075*(leak.damagePerSecond/12),0,.95);
    // Air recycler only restores pressure after a player has isolated the
    // leak. Patching the hull does not magically fill every compartment.
    const retained=isRepaired
      ? Math.max(0,severity-Math.max(0,clock-closedAt)*.042)
      : severity;
    return {leak,roomIndex,retained,repaired:isRepaired};
  }).filter(item=>item.roomIndex>=0);

  const rooms=plan.rooms.map((room,i)=>{
    let depletion=0;
    const connected=graph.reduce((sum,_,j)=>sum+
      (Number.isFinite(distanceV8(graph,i,j))?1:0),0);
    for(const source of sources){
      const steps=distanceV8(graph,source.roomIndex,i);
      if(!Number.isFinite(steps))continue;
      const transmission=Math.pow(.54,steps);
      depletion+=source.retained*transmission;
    }
    const pressure=clamp(1-depletion,.04,1);
    const state=pressure<.3?"critical":pressure<.69?"low":"nominal";
    const respiratoryDamagePerSecond=pressure<.3
      ? Math.round((.3-pressure)*21*100)/100:0;
    return {roomId:room.id,pressure,
      pressurePercent:Math.round(pressure*100),
      state,respiratoryDamagePerSecond,connectedRooms:connected} satisfies ShipRoomPressureV8;
  });
  return {
    rooms,
    breachedRoomIds:[...new Set(sources.filter(x=>!x.repaired).map(x=>plan.rooms[x.roomIndex].id))],
    repairedLeakIds:sources.filter(x=>x.repaired).map(x=>x.leak.id),
    averagePressure:rooms.length?Math.round(
      rooms.reduce((total,x)=>total+x.pressure,0)/rooms.length*100)/100:1,
  };
}
export function shipPressureAtV8(network:ShipPressureNetworkV8,roomId:string):ShipRoomPressureV8|null {
  return network.rooms.find(room=>room.roomId===roomId)??null;
}
export function shipPressureAtWorldX_V8(
  plan:ShipInteriorPlanV5,
  network:ShipPressureNetworkV8,
  x:number,
):ShipRoomPressureV8|null{
  const room=plan.rooms.find(entry=>x>=entry.startX&&x<entry.startX+entry.width);
  return room?shipPressureAtV8(network,room.id):null;
}
