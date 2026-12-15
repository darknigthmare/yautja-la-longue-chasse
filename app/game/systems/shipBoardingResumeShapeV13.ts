import type { ShipBoardingResultV1 } from "./shipBoardingV1";
import { CARGO_LOG_CAPTIVE_V19, CARGO_LOG_SECONDS_V19, cargoLogInReachV19 } from "./shipBoardingCargoLogV19";
import type { ShipBoardingResumeV4 } from "./shipBoardingResumeV4";
import { BOARDING_REACTOR_DISARM_SECONDS_V5 } from "./shipBoardingResolutionV2";
import { validBoardingCrewWitnessV6 } from "./shipBoardingCrewV6";
import { BOARDING_CAPTIVE_DEFINITIONS_V10 } from "./shipBoardingCaptivesV10";
import { expeditionMember, EXPEDITION_MEMBER_HEALTH, type ExpeditionMemberId } from "./planetInsertion";
import type { BoardingApproachV2, BoardingEscapeStateV2 } from "./shipBoardingResolutionV2";

/** Shared structural checks. Native hatch rules are opt-in and never migrate a legacy return. */
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const exact = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
export const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
export const finite = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
export const int = (v: unknown, min: number, max: number): v is number =>
  Number.isSafeInteger(v) && finite(v, min, max);
export const boundedId = (v: unknown, max = 160): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max && ID.test(v);
const boundedText = (v: unknown, max = 500): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max && !/[\x00-\x08\x0b\x0e-\x1f]/.test(v);
const distinct = (list: readonly string[]) => new Set(list).size === list.length;
const sabotageMethods = ["overload", "charges", "delayed"] as const;
const hazardKinds = ["steam", "security", "bulkhead", "sentry"] as const;
const breeds = ["human", "beast", "yautja"] as const;
const pressureKinds = ["vacuum", "fire", "coolant"] as const;
const contactStates = ["active", "evaded", "repelled"] as const;
export const include = <T extends string>(arr: readonly T[], value: unknown): value is T =>
  typeof value === "string" && arr.some(entry => entry === value);
export const approaches = ["stealth", "assault"] as const;
export const decisions = ["claim", "leave", "sabotage", "withdraw"] as const;
const hasOnly = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).every(k => keys.includes(k));
const RESULTS = [
  "outcome", "dishonour", "shipFate", "sabotageMethod", "approach",
  "escapeSeconds", "escapeIntegrity", "returnedToAirlock", "hostileAlertsV2",
  "exitVitalsV2", "survivingHostilesV3", "exitPositionV3", "returnContactsV3",
  "boardingCrewWitnessV6", "boardingCaptivesWitnessV10",
];

export function validBase(raw: unknown, decision: ShipBoardingResumeV4["decision"]): raw is ShipBoardingResultV1 {
  if (!isObj(raw) || !hasOnly(raw, RESULTS) ||
      !int(raw.dishonour, 0, 100_000) ||
      raw.outcome !== (decision === "withdraw" ? "withdrawn" : "captured") ||
      (raw.approach !== undefined && !include(["stealth", "assault"], raw.approach)) ||
      (raw.shipFate !== undefined && raw.shipFate !== null) ||
      raw.returnedToAirlock !== undefined || raw.sabotageMethod !== undefined ||
      raw.escapeSeconds !== undefined || raw.escapeIntegrity !== undefined ||
      raw.returnContactsV3 !== undefined) return false;
  if (raw.hostileAlertsV2 !== undefined && !int(raw.hostileAlertsV2, 0, 10_000)) return false;
  if (raw.boardingCrewWitnessV6 !== undefined &&
      !validBoardingCrewWitnessV6(raw.boardingCrewWitnessV6)) return false;
  if(raw.boardingCaptivesWitnessV10!==undefined){
    const witness=raw.boardingCaptivesWitnessV10;
    if(!isObj(witness)||!exact(witness,["version","shipClassId","actors"])||
       witness.version!==1||!boundedId(witness.shipClassId,100)||
       !Array.isArray(witness.actors)||witness.actors.length<1||witness.actors.length>3)return false;
    const ids=new Set<string>();
    for(const actor of witness.actors){
      if(!isObj(actor)||!exact(actor,["id","name","species","origin","x","y","width",
        "height","health","maxHealth","velocityX","velocityY","grounded","status"]))return false;
      const definition=BOARDING_CAPTIVE_DEFINITIONS_V10.find(d=>d.id===actor.id);
      if(!definition||definition.shipClassId!==witness.shipClassId||
         definition.name!==actor.name||definition.species!==actor.species||
         actor.origin!=="project-original"||ids.has(actor.id as string)||
         actor.maxHealth!==definition.health||actor.width!==48||actor.height!==94||
         !finite(actor.x,0,100_000)||!finite(actor.y,-500,3000)||
         !finite(actor.health,0,actor.maxHealth)||
         !finite(actor.velocityX,-400,400)||!finite(actor.velocityY,-1500,1500)||
         typeof actor.grounded!=="boolean"||
         !include(["restrained","freed","downed","dead"],actor.status)||
         (include(["downed","dead"],actor.status)&&actor.health!==0)||
         (include(["restrained","freed"],actor.status)&&actor.health===0))return false;
      ids.add(actor.id as string);
    }
  }
  if (raw.exitVitalsV2 !== undefined) {
    const v = raw.exitVitalsV2;
    if (!isObj(v) || !exact(v, ["health", "maxHealth", "energy", "maxEnergy"]) ||
      !finite(v.maxHealth, 1, 100_000) || !finite(v.health, 0, v.maxHealth) ||
      !finite(v.maxEnergy, 1, 100_000) || !finite(v.energy, 0, v.maxEnergy)) return false;
  }
  if (raw.exitPositionV3 !== undefined) {
    const p = raw.exitPositionV3;
    if (!isObj(p) || !exact(p, ["x", "worldWidth"]) ||
      !finite(p.worldWidth, 100, 100_000) || !finite(p.x, 0, p.worldWidth)) return false;
  }
  if (raw.survivingHostilesV3 !== undefined) {
    const actors = raw.survivingHostilesV3;
    if (!Array.isArray(actors) || actors.length > 30) return false;
    const seen = new Set<string>();
    for (const actor of actors) {
      if (!isObj(actor)) return false;
      const optionalYV9=["yV9","heightV9"].filter(key=>key in actor);
      if (optionalYV9.length===1 ||
          !exact(actor, ["id", "kind", "archetype", "x", "health", "maxHealth", "damage",...optionalYV9]) ||
        !boundedText(actor.id, 160) || seen.has(actor.id) ||
        !include(breeds, actor.kind) || !boundedText(actor.archetype, 100) ||
        !finite(actor.x, 0, 100_000) || !finite(actor.maxHealth, 1, 100_000) ||
        !finite(actor.health, 0.001, actor.maxHealth) || !finite(actor.damage, 0, 1000) ||
        (optionalYV9.length===2 &&
          (!finite(actor.yV9,-500,4000) || !finite(actor.heightV9,.001,1500)))) return false;
      seen.add(actor.id);
    }
  }
  return true;
}

export function validEscape(raw: unknown, decision: ShipBoardingResumeV4["decision"], approach: BoardingApproachV2,
  allowLegacyMixedCarry=false, nativeHatch=false): raw is BoardingEscapeStateV2 {
  if (!isObj(raw)) return false;
  const keys = [
    "status", "approach", "method", "mission", "sabotageArmed", "armingAt",
    "armingSeconds", "armingRequiredSeconds", "route", "hazards", "contacts",
    "breaches", "sealedBreaches", "valveSeconds", "oxygenPercent",
    "pressureDamageRemainder", "cleared", "distance", "progress",
    "integrity", "energyPercent", "cloaked", "hostileAlerts",
    "cuttingSeconds", "secondsTotal", "secondsLeft", "hatchSeconds",
    "hatchRequiredSeconds", "hatchSealed", "shipSeparation",
    "requiredSeparation", "playerHullPercent", "event",
  ];
  const optionalV5 = [
    "disarmHoldSecondsV5", "reactorDisarmedV5",
    "nativeHazardsV5", "nativeElapsedV5", "nativeDamageRemainderV5", "crewV6",
    "returnWorldV7", "returnBodyV7", "returnDamageRemainderV7", "captivesV10",
    ...(nativeHatch ? ["hatchAtV13", "cargoLogV19"] : []),
  ].filter(key => key in raw);
  if (!exact(raw, [...keys, ...optionalV5]) || raw.status !== "running" || raw.approach !== approach ||
      !include(["return", "sabotage"], raw.mission) ||
      raw.mission !== (decision === "sabotage" ? "sabotage" : "return") ||
      !include(["none", ...sabotageMethods], raw.method) ||
      (raw.mission === "return" && raw.method !== "none") ||
      (raw.mission === "sabotage" && raw.method === "none") ||
      typeof raw.sabotageArmed !== "boolean" ||
      !finite(raw.distance, 100, 100_000) || !finite(raw.progress, 0, raw.distance) ||
      !finite(raw.integrity, 0.01, 100) || !finite(raw.energyPercent, 0, 100) ||
      !finite(raw.oxygenPercent, 0, 100) || !finite(raw.pressureDamageRemainder, 0, 1) ||
      !finite(raw.valveSeconds, 0, 20) || typeof raw.cloaked !== "boolean" ||
      !int(raw.hostileAlerts, 0, 10_000) || !finite(raw.cuttingSeconds, 0, 20) ||
      !finite(raw.secondsTotal, 0, 100_000) || !finite(raw.secondsLeft, 0, raw.secondsTotal) ||
      !finite(raw.armingAt, 0, raw.distance) || !finite(raw.armingSeconds, 0, 20) ||
      !finite(raw.armingRequiredSeconds, 0, 20) ||
      !finite(raw.hatchSeconds, 0, 20) || !finite(raw.hatchRequiredSeconds, 1, 20) ||
      typeof raw.hatchSealed !== "boolean" ||
      !finite(raw.requiredSeparation, 250, 100_000) ||
      !finite(raw.shipSeparation, 0, raw.requiredSeparation) ||
      !finite(raw.playerHullPercent, 0, 100) || !boundedText(raw.event, 600) ||
      (raw.disarmHoldSecondsV5 !== undefined &&
        !finite(raw.disarmHoldSecondsV5, 0, BOARDING_REACTOR_DISARM_SECONDS_V5)) ||
      (raw.reactorDisarmedV5 !== undefined && typeof raw.reactorDisarmedV5 !== "boolean")) return false;
  if (raw.mission === "return" && (raw.sabotageArmed || raw.secondsTotal !== 0 ||
      raw.secondsLeft !== 0 || raw.armingRequiredSeconds !== 0 ||
      raw.armingAt !== 0 || raw.armingSeconds !== 0)) return false;
  if (raw.mission === "sabotage" &&
      (raw.armingRequiredSeconds <= 0 || raw.secondsTotal <= 0 ||
        (!raw.sabotageArmed && raw.secondsLeft !== raw.secondsTotal))) return false;
  if (nativeHatch && !finite(raw.hatchAtV13,0,raw.distance)) return false;
  const hatchAt = nativeHatch ? raw.hatchAtV13 as number : raw.distance;
  if (raw.hatchSealed && ((!nativeHatch && raw.progress !== hatchAt) ||
      (nativeHatch && Math.abs(raw.progress-hatchAt)>95) ||
      raw.hatchSeconds < raw.hatchRequiredSeconds)) return false;
  if (raw.shipSeparation >= raw.requiredSeparation ||
      (!raw.hatchSealed && raw.hatchSeconds >= raw.hatchRequiredSeconds)) return false;
  if (!raw.hatchSealed && raw.shipSeparation !== 0) return false;
  const route = raw.route;
  if (!Array.isArray(route) || route.length < 3 || route.length > 20) return false;
  let cursor = 0;
  for (const deck of route) {
    if (!isObj(deck) || !exact(deck, ["kind", "label", "from", "to"]) ||
      !boundedText(deck.kind, 60) || !boundedText(deck.label, 100) ||
      !finite(deck.from, 0, raw.distance) || deck.from !== cursor ||
      !finite(deck.to, deck.from + 1, raw.distance)) return false;
    cursor = deck.to;
  }
  if (cursor !== raw.distance || route[route.length - 1].kind !== "airlock") return false;
  if (raw.crewV6 !== undefined) {
    if (!Array.isArray(raw.crewV6) || raw.crewV6.length !== 2 ||
        new Set(raw.crewV6.map(x => isObj(x) ? x.id : null)).size !== 2) return false;
    for (const companion of raw.crewV6) {
      if (!isObj(companion)) return false;
      const optionalV8 = ["physicalBodyV8","damageRemainderV8"].filter(k => k in companion);
      if (!exact(companion, ["id", "at", "health", "maxHealth", "order", "status", ...optionalV8]) ||
          !expeditionMember(companion.id) ||
          companion.maxHealth !== EXPEDITION_MEMBER_HEALTH[companion.id as ExpeditionMemberId] ||
          !finite(companion.at, 0, raw.distance) ||
          !finite(companion.health, 0, companion.maxHealth as number) ||
          !include(["follow", "hold"], companion.order) ||
          !include(["active", "downed", "carried", "embarked", "left-behind"], companion.status) ||
          ((companion.status === "downed" || companion.status === "carried") && companion.health !== 0) ||
          (companion.status === "active" && companion.health === 0)) return false;
      if (optionalV8.length !== 0) {
        const physical = companion.physicalBodyV8;
        const world = raw.returnWorldV7;
        if (optionalV8.length !== 2 || !isObj(world) || !isObj(physical) ||
            !exact(physical,["x","y","width","height","velocityX","velocityY","grounded","climbing"]) ||
            physical.width !== 64 || physical.height !== 112 ||
            !finite(physical.x,0,raw.distance - 64) ||
            !finite(physical.y,-500,3000) ||
            !finite(physical.velocityX,-2000,2000) ||
            !finite(physical.velocityY,-1500,1500) ||
            typeof physical.grounded !== "boolean" ||
            typeof physical.climbing !== "boolean" ||
            !finite(companion.damageRemainderV8,0,.999999999) ||
            Math.abs(companion.at as number - ((physical.x as number)+32)) > .01 ||
            !finite(world.floorY,100,3000) ||
            !finite(world.minY,-1200,world.floorY) ||
            (physical.y as number) < (world.minY as number)-500 ||
            (physical.y as number)+112 > (world.floorY as number)+.01)
          return false;
      }
    }
  }
  if (raw.crewV6 !== undefined && raw.hatchSealed &&
      (raw.crewV6 as {status:string}[]).some(member =>
        member.status !== "embarked" && member.status !== "left-behind")) return false;
  if(raw.captivesV10!==undefined){
    if(!Array.isArray(raw.captivesV10)||raw.captivesV10.length>3)return false;
    const ids=new Set<string>();
    for(const captive of raw.captivesV10){
      if(!isObj(captive)||!exact(captive,["id","status","health","maxHealth","body","damageRemainder"])||
         !boundedText(captive.id,160)||ids.has(captive.id as string)||
         !include(["restrained","freed","downed","carried","embarked","left-behind","dead"],captive.status)||
         !finite(captive.maxHealth,1,100)||!finite(captive.health,0,captive.maxHealth)||
         !finite(captive.damageRemainder,0,.999999999)||
         !isObj(captive.body)||!exact(captive.body,
           ["x","y","width","height","velocityX","velocityY","grounded","climbing"])||
         captive.body.width!==48||captive.body.height!==94||
         !finite(captive.body.x,0,raw.distance-48)||
         !finite(captive.body.y,-500,3000)||
         !finite(captive.body.velocityX,-400,400)||
         !finite(captive.body.velocityY,-1500,1500)||
         typeof captive.body.grounded!=="boolean"||
         typeof captive.body.climbing!=="boolean"||
         ((captive.status==="dead"||captive.status==="downed"||captive.status==="carried")&&captive.health!==0)||
         ((captive.status==="freed"||captive.status==="restrained")&&captive.health===0))return false;
      ids.add(captive.id as string);
    }
    if(!raw.returnWorldV7)return false;
    if(raw.hatchSealed && raw.captivesV10.some((a:{status:string})=>
      !["embarked","left-behind","dead"].includes(a.status)))return false;
  }
  // The old V10 producer had separate carrying slots for these lists. Import
  // may repair exactly that mixed pair, after all other evidence is validated.
  // Current captures and any two people within one list remain invalid.
  const carriedCrew=Array.isArray(raw.crewV6)
    ? raw.crewV6.filter(member=>isObj(member)&&member.status==="carried").length : 0;
  const carriedCaptives=Array.isArray(raw.captivesV10)
    ? raw.captivesV10.filter(captive=>isObj(captive)&&captive.status==="carried").length : 0;
  if(carriedCrew+carriedCaptives>1&&
      !(allowLegacyMixedCarry&&carriedCrew===1&&carriedCaptives===1))return false;
  const hasPhysicalV7 = raw.returnWorldV7 !== undefined;
  if (hasPhysicalV7 !== (raw.returnBodyV7 !== undefined) ||
      hasPhysicalV7 !== (raw.returnDamageRemainderV7 !== undefined)) return false;
  if (hasPhysicalV7) {
    const world = raw.returnWorldV7;
    const body = raw.returnBodyV7;
    if (!isObj(world) || !exact(world, ["width","floorY","minY","platforms","climbables","hazards"]) ||
        world.width !== raw.distance || !finite(world.floorY,100,3000) ||
        !finite(world.minY,-1200,world.floorY) ||
        !isObj(body) || !exact(body,
          ["x","y","width","height","velocityX","velocityY","grounded","climbing"]) ||
        !finite(body.width,1,300) || !finite(body.height,1,400) ||
        !finite(body.x,0,world.width - body.width) ||
        !finite(body.y,world.minY - 500,world.floorY-body.height+.01) ||
        !finite(body.velocityX,-2000,2000) || !finite(body.velocityY,-1500,1500) ||
        typeof body.grounded !== "boolean" || typeof body.climbing !== "boolean" ||
        !finite(raw.returnDamageRemainderV7,0,1) ||
        !Array.isArray(world.platforms) || world.platforms.length>100 ||
        !Array.isArray(world.climbables) || world.climbables.length>60 ||
        !Array.isArray(world.hazards) || world.hazards.length>100) return false;
    const worldWidth=raw.distance;
    const featureIds=new Set<string>();
    const validFeature=(feature:unknown,keys:string[])=>{
      if(!isObj(feature)||!exact(feature,keys)||
         !boundedText(feature.id,160)||featureIds.has(feature.id as string)||
         !finite(feature.x,0,worldWidth)||!finite(feature.y,-1200,4000)||
         !finite(feature.width,.001,worldWidth)||!finite(feature.height,.001,1500)||
         (feature.x as number)+(feature.width as number)>worldWidth+.001)return false;
      featureIds.add(feature.id as string);
      return true;
    };
    for(const platform of world.platforms){
      if(!validFeature(platform,["id","x","y","width","height","collision"])||
         !isObj(platform)||!include(["solid","one-way"],platform.collision))return false;
    }
    for(const ladder of world.climbables){
      if(!validFeature(ladder,["id","kind","x","y","width","height"])||
         !isObj(ladder)||!boundedText(ladder.kind,80))return false;
    }
    for(const hazard of world.hazards){
      if(!validFeature(hazard,["id","kind","x","y","width","height","damagePerSecond","cycle"])||
         !isObj(hazard)||!boundedText(hazard.kind,80)||
         !finite(hazard.damagePerSecond,0,100))return false;
      if(hazard.cycle!==null){
        const cyc=hazard.cycle;
        if(!isObj(cyc)||!exact(cyc,["periodSeconds","activeSeconds","phaseSeconds"])||
           !finite(cyc.periodSeconds,.001,100_000)||
           !finite(cyc.activeSeconds,0,cyc.periodSeconds)||
           !finite(cyc.phaseSeconds,-100_000,100_000))return false;
      }
    }
    const expected=body.x as number+(body.width as number)/2;
    if((nativeHatch || raw.progress!==world.width) && Math.abs(raw.progress-expected)>.01)return false;
    if(!nativeHatch && raw.progress===world.width &&
       (body.x as number)<(world.width as number)-(body.width as number)-1)return false;
    if(raw.hatchSealed && (!body.grounded ||
      (nativeHatch && body.climbing) ||
      Math.abs((body.y as number)+(body.height as number)-(world.floorY as number))>3))return false;
    const attachedToHunter=(passenger:Record<string,unknown>)=>{
      const x=Math.max(0,Math.min((world.width as number)-(passenger.width as number),
        (body.x as number)+(body.width as number)/2-(passenger.width as number)/2-24));
      const y=Math.max(world.minY as number,Math.min(
        (world.floorY as number)-(passenger.height as number),
        (body.y as number)+(body.height as number)-(passenger.height as number)));
      return Math.abs((passenger.x as number)-x)<=.01&&
        Math.abs((passenger.y as number)-y)<=.01&&
        passenger.grounded===body.grounded&&passenger.climbing===body.climbing;
    };
    if(Array.isArray(raw.captivesV10))for(const captive of raw.captivesV10){
      if(!isObj(captive)||!isObj(captive.body))return false;
      const prisonBody=captive.body;
      if(!finite(prisonBody.y,world.minY-500,
          world.floorY-(prisonBody.height as number)+.01))return false;
      const bodyX=prisonBody.x as number+(prisonBody.width as number)/2;
      if(captive.status==="embarked"&&
          ((!nativeHatch && bodyX<(world.width as number)-90) ||
           prisonBody.grounded!==true ||
           Math.abs((prisonBody.y as number)+(prisonBody.height as number)-
             (world.floorY as number))>3))return false;
      if(!nativeHatch && captive.status==="carried"&&!attachedToHunter(prisonBody))return false;
    }
    // Genuine boarding requires the same lower-floor hatch. Carrying must
    // retain physical proximity to the real player's rectangle.
    if(Array.isArray(raw.crewV6))for(const companion of raw.crewV6){
      if(!isObj(companion)||!isObj(companion.physicalBodyV8))continue;
      const passenger=companion.physicalBodyV8;
      if(companion.status==="embarked"&&
        ((!nativeHatch && (companion.at as number)<(world.width as number)-90) ||
         passenger.grounded!==true ||
         Math.abs((passenger.y as number)+(passenger.height as number)-
           (world.floorY as number))>3))return false;
      if(!nativeHatch && companion.status==="carried"&&!attachedToHunter(passenger))return false;
    }
  }
  const hasNative = raw.nativeHazardsV5 !== undefined;
  if (hasNative !== (raw.nativeElapsedV5 !== undefined) ||
      hasNative !== (raw.nativeDamageRemainderV5 !== undefined)) return false;
  if (hasNative) {
    if (!finite(raw.nativeElapsedV5, 0, 100_000) ||
        !finite(raw.nativeDamageRemainderV5, 0, 1) ||
        !Array.isArray(raw.nativeHazardsV5) || raw.nativeHazardsV5.length > 100) return false;
    const nativeIds = new Set<string>();
    for (const native of raw.nativeHazardsV5) {
      if (!isObj(native) || !exact(native,
          ["id", "kind", "from", "to", "damagePerSecond", "cycle"]) ||
          !boundedText(native.id, 160) || nativeIds.has(native.id) ||
          !boundedText(native.kind, 90) ||
          !finite(native.from, 0, raw.distance) ||
          !finite(native.to, native.from + .001, raw.distance) ||
          !finite(native.damagePerSecond, 0, 100)) return false;
      const cycle = native.cycle;
      if (cycle !== null && (!isObj(cycle) ||
          !exact(cycle, ["periodSeconds", "activeSeconds", "phaseSeconds"]) ||
          !finite(cycle.periodSeconds, .001, 100_000) ||
          !finite(cycle.activeSeconds, 0, cycle.periodSeconds) ||
          !finite(cycle.phaseSeconds, -100_000, 100_000))) return false;
      nativeIds.add(native.id);
    }
  }
  if (Object.hasOwn(raw, "cargoLogV19")) {
    const log = raw.cargoLogV19;
    if (!isObj(log) || !exact(log, ["version", "at", "holdSeconds", "copiedAt"]) || log.version !== 1 ||
        !finite(log.at, 0, raw.distance) || !finite(log.holdSeconds, 0, CARGO_LOG_SECONDS_V19) ||
        !finite(raw.nativeElapsedV5, log.holdSeconds, 100_000) ||
        !Array.isArray(raw.captivesV10) || raw.captivesV10.length !== 1 ||
        raw.captivesV10[0].id !== CARGO_LOG_CAPTIVE_V19 ||
        !route.some(deck => deck.kind === "cargo-bay" && deck.from <= Number(log.at) && deck.to > Number(log.at)))
      return false;
    const escape = raw as unknown as BoardingEscapeStateV2;
    if (log.copiedAt === null) {
      if (log.holdSeconds >= CARGO_LOG_SECONDS_V19 || (log.holdSeconds > 0 && !cargoLogInReachV19(escape))) return false;
    } else if (log.holdSeconds !== CARGO_LOG_SECONDS_V19 ||
        !finite(log.copiedAt, CARGO_LOG_SECONDS_V19, raw.nativeElapsedV5) ||
        Math.abs(raw.progress - log.at) > 2000 * (raw.nativeElapsedV5 - log.copiedAt) + 144 ||
        (log.copiedAt === raw.nativeElapsedV5 && !cargoLogInReachV19(escape))) return false;
  }
  const hazards = raw.hazards;
  if (!Array.isArray(hazards) || hazards.length > 35) return false;
  // The live Canvas already owns geometry and combat. NativeSystems never
  // executes the old abstract obstacles, including overload's reactor-seal.
  if(nativeHatch && (hazards.length!==0 || !Array.isArray(raw.cleared) || raw.cleared.length!==0))return false;
  const hazardIds = new Set<string>();
  for (const h of hazards) {
    if (!isObj(h) || !exact(h, ["id", "at", "kind", "label", "holdSeconds", "damage"]) ||
      !boundedText(h.id) || hazardIds.has(h.id) || !finite(h.at, 1, raw.distance - 1) ||
      !include(hazardKinds, h.kind) || !boundedText(h.label, 140) ||
      !finite(h.holdSeconds, 0, 20) || !finite(h.damage, 0, 100)) return false;
    hazardIds.add(h.id);
  }
  const cleared = raw.cleared;
  if (!Array.isArray(cleared) || !cleared.every(id => typeof id === "string" && hazardIds.has(id)) ||
      !distinct(cleared)) return false;
  const contacts = raw.contacts;
  if (!Array.isArray(contacts) || contacts.length > (nativeHatch ? 30 : 8)) return false;
  const contactIds = new Set<string>();
  for (const c of contacts) {
    if (!isObj(c)) return false;
    const optionalYV9=["yV9","heightV9"].filter(key=>key in c);
    if (optionalYV9.length===1 ||
        !exact(c, ["id", "kind", "archetype", "at", "healthRatio",
      "damage", "status", "encounterSeconds", "retaliationSeconds",...optionalYV9]) ||
      !boundedText(c.id, 160) || contactIds.has(c.id) ||
      !include(breeds, c.kind) || !boundedText(c.archetype, 100) ||
      !finite(c.at, 0, raw.distance) || !finite(c.healthRatio, nativeHatch ? Number.MIN_VALUE : .01, 1) ||
      !finite(c.damage, 0, 1000) || !include(contactStates, c.status) ||
      !finite(c.encounterSeconds, 0, 20) || !finite(c.retaliationSeconds, 0, 20) ||
      (optionalYV9.length===2 &&
        (!finite(c.yV9,-500,4000) || !finite(c.heightV9,.001,1500)))) return false;
    contactIds.add(c.id);
  }
  const breaches = raw.breaches;
  if (!Array.isArray(breaches) || breaches.length > 3 || !Array.isArray(raw.sealedBreaches)) return false;
  const breachIds = new Set<string>();
  for (const b of breaches) {
    if (!isObj(b) || !exact(b, ["id", "from", "to", "kind", "label",
      "damagePerSecond", "oxygenPerSecond", "sealRequiredSeconds"]) ||
      !boundedId(b.id) || breachIds.has(b.id) ||
      !finite(b.from, 0, raw.distance) || !finite(b.to, b.from + 1, raw.distance) ||
      !include(pressureKinds, b.kind) || !boundedText(b.label, 140) ||
      !finite(b.damagePerSecond, 0, 100) || !finite(b.oxygenPerSecond, 0, 100) ||
      !finite(b.sealRequiredSeconds, 0.1, 20)) return false;
    breachIds.add(b.id);
  }
  // A normal return cannot invent a reactor breach. A *physically* disarmed
  // return still contains the original damage and any valves already closed.
  if (raw.mission === "return" && breaches.length > 0 && raw.reactorDisarmedV5 !== true) return false;
  if (raw.reactorDisarmedV5 === true &&
      (raw.mission !== "return" || raw.sabotageArmed || raw.method !== "none" ||
       raw.disarmHoldSecondsV5 !== BOARDING_REACTOR_DISARM_SECONDS_V5 ||
       raw.secondsTotal !== 0 || raw.secondsLeft !== 0)) return false;
  if (raw.reactorDisarmedV5 !== true &&
      raw.mission === "return" && (raw.disarmHoldSecondsV5 ?? 0) !== 0) return false;
  if (raw.mission === "sabotage" && !raw.sabotageArmed &&
      (raw.disarmHoldSecondsV5 ?? 0) !== 0) return false;
  if (!raw.sealedBreaches.every(id => typeof id === "string" && breachIds.has(id)) ||
      !distinct(raw.sealedBreaches)) return false;
  return true;
}
