import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";
import type { HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";

/**
 * SPACE-12 — real HuntCanvas terrain handoff into the playable return mission.
 *
 * Only validated, actually generated door and leak ids cross the phase
 * boundary. Not a new campaign save, reward, ship receipt or film event.
 */
export interface ShipBoardingTerrainSnapshotV12 {
  openedAt: Readonly<Record<string, number>>;
}
export interface ShipBoardingContinuityV12 {
  openedGateIds: string[];
  sealedLeakTimesV10: Record<string,number>;
  alreadyOpenDoors: number;
  alreadySealedLeaks: number;
}

const isObject=(value:unknown):value is Record<string,unknown> =>
  value!==null&&typeof value==="object"&&!Array.isArray(value)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const validTime=(value:unknown):value is number=>
  typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=86400;

/** The return's immediate security lockdown is different only for sabotage. */
export function boardingTerrainContinuityV12(
  plan:ShipInteriorPlanV5,
  terrain:readonly HuntTerrainPrimitiveV1[],
  mode:"intact"|"sabotage",
  raw:unknown,
):ShipBoardingContinuityV12 {
  const empty=():ShipBoardingContinuityV12=>({
    openedGateIds:[],sealedLeakTimesV10:{},
    alreadyOpenDoors:0,alreadySealedLeaks:0,
  });
  if(!isObject(raw)||!Object.hasOwn(raw,"openedAt")||
      Object.keys(raw).length!==1||!isObject(raw.openedAt)||
      Object.keys(raw.openedAt).length>128)return empty();

  const opened=raw.openedAt;
  const gates:string[]=[];
  plan.doorways.forEach((door,i)=>{
    const id="sh5-sealed-"+i;
    if(!door.locked||!validTime(opened[id]))return;
    if(!terrain.some(item=>item.kind==="sealed-door"&&item.id===id))return;
    // After a reactor sabotage, emergency security relocks alternate
    // bulkheads. Otherwise the same physical doors remain open.
    if(mode==="sabotage" && Math.floor(i/4)%2===1)return;
    gates.push("escape-gate-"+i);
  });
  const sealedLeakTimesV10:Record<string,number>={};
  for(const item of terrain){
    if(item.kind!=="vacuum-leak"||!validTime(opened[item.id]))continue;
    const pad=terrain.find(p=>p.kind==="pressure-plate"&&p.id===item.sealPlateId);
    if(!pad)continue;
    // Timestamp 0 means the conduit was already repaired by HuntCanvas:
    // the new evacuation timer is local and must never re-open that leak.
    sealedLeakTimesV10[item.id]=0;
  }
  return {
    openedGateIds:gates,
    sealedLeakTimesV10,
    alreadyOpenDoors:gates.length,
    alreadySealedLeaks:Object.keys(sealedLeakTimesV10).length,
  };
}

export function snapshotBoardingTerrainV12(
  rawOpened:Readonly<Record<string,number>>,
):ShipBoardingTerrainSnapshotV12 {
  const openedAt:Record<string,number>={};
  for(const [id,t] of Object.entries(rawOpened)){
    if(!/^(?:sh5-sealed|sh5-breach)-[0-9]+$/.test(id)||!validTime(t))continue;
    if(Object.keys(openedAt).length>=128)break;
    openedAt[id]=t;
  }
  return {openedAt};
}
