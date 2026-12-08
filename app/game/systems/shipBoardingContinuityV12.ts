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
  healthRatio?:number;
  staminaRatio?:number;
  energyRatio?:number;
  cloaked?:boolean;
}
export interface ShipBoardingContinuityV12 {
  openedGateIds: string[];
  sealedLeakTimesV10: Record<string,number>;
  alreadyOpenDoors: number;
  alreadySealedLeaks: number;
  hunterHealthPercent:number;
  hunterStaminaPercent:number;
  hunterEnergyPercent:number;
  hunterCloaked:boolean;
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
    hunterHealthPercent:100,hunterStaminaPercent:100,
    hunterEnergyPercent:100,hunterCloaked:false,
  });
  if(!isObject(raw)||!Object.hasOwn(raw,"openedAt")||
      !Object.keys(raw).every(key=>["openedAt","healthRatio","staminaRatio","energyRatio","cloaked"].includes(key))||
      !isObject(raw.openedAt)||Object.keys(raw.openedAt).length>128||
      (raw.healthRatio!==undefined&&(typeof raw.healthRatio!=="number"||
        !Number.isFinite(raw.healthRatio)||raw.healthRatio<0||raw.healthRatio>1))||
      (raw.staminaRatio!==undefined&&(typeof raw.staminaRatio!=="number"||
        !Number.isFinite(raw.staminaRatio)||raw.staminaRatio<0||raw.staminaRatio>1))||
      (raw.energyRatio!==undefined&&(typeof raw.energyRatio!=="number"||
        !Number.isFinite(raw.energyRatio)||raw.energyRatio<0||raw.energyRatio>1))||
      (raw.cloaked!==undefined&&typeof raw.cloaked!=="boolean"))
    return empty();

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
    hunterHealthPercent:Math.round((typeof raw.healthRatio==="number"?raw.healthRatio:1)*10000)/100,
    hunterStaminaPercent:Math.round((typeof raw.staminaRatio==="number"?raw.staminaRatio:1)*10000)/100,
    hunterEnergyPercent:Math.round((typeof raw.energyRatio==="number"?raw.energyRatio:1)*10000)/100,
    hunterCloaked:raw.cloaked===true,
  };
}

export function snapshotBoardingTerrainV12(
  rawOpened:Readonly<Record<string,number>>,
  vitals?:{healthRatio:number;staminaRatio:number;energyRatio?:number;cloaked?:boolean},
):ShipBoardingTerrainSnapshotV12 {
  const openedAt:Record<string,number>={};
  for(const [id,t] of Object.entries(rawOpened)){
    if(!/^(?:sh5-sealed|sh5-breach)-[0-9]+$/.test(id)||!validTime(t))continue;
    if(Object.keys(openedAt).length>=128)break;
    openedAt[id]=t;
  }
  return {openedAt,
    ...(vitals&&Number.isFinite(vitals.healthRatio)&&vitals.healthRatio>=0&&vitals.healthRatio<=1
      ? {healthRatio:vitals.healthRatio}:{}),
    ...(vitals&&Number.isFinite(vitals.staminaRatio)&&vitals.staminaRatio>=0&&vitals.staminaRatio<=1
      ? {staminaRatio:vitals.staminaRatio}:{}),
    ...(vitals&&vitals.energyRatio!==undefined&&Number.isFinite(vitals.energyRatio)&&
      vitals.energyRatio>=0&&vitals.energyRatio<=1
      ? {energyRatio:vitals.energyRatio}:{}),
    ...(vitals&&typeof vitals.cloaked==="boolean"
      ? {cloaked:vitals.cloaked}:{}),
  };
}
