import type { ShipBoardingResultV1 } from "./shipBoardingV1";
import { BOARDING_REACTOR_DISARM_SECONDS_V5 } from "./shipBoardingResolutionV2";
import { validBoardingCrewWitnessV6 } from "./shipBoardingCrewV6";
import { BOARDING_CAPTIVE_DEFINITIONS_V10 } from "./shipBoardingCaptivesV10";
import { expeditionMember, EXPEDITION_MEMBER_HEALTH, type ExpeditionMemberId } from "./planetInsertion";
import type { BoardingApproachV2, BoardingEscapeStateV2 } from "./shipBoardingResolutionV2";
import type { BoardingReturnBodyV7 } from "./shipBoardingReturnPhysicsV7";

/** A single active escape belonging to an actual encountered space-route ship.
 * A snapshot is a recovery point, not a completion or a reward receipt. */
export interface ShipBoardingResumeV4 {
  version: 1;
  ownerCreatedAt: string;
  tripId: string;
  contactId: string;
  routeId: string;
  atLeg: number;
  shipClassId: string;
  seed: number;
  approach: BoardingApproachV2;
  decision: "claim" | "leave" | "sabotage" | "withdraw";
  baseResult: ShipBoardingResultV1;
  escape: BoardingEscapeStateV2;
}
export interface ShipBoardingResumeContactV4 {
  tripId: string; contactId: string; routeId: string; atLeg: number;
  shipClassId: string; seed: number;
}
export type ShipBoardingResumeInspectionV4 = {
  status: "absent" | "valid" | "invalid-save" | "future-version";
  state: ShipBoardingResumeV4 | null;
};
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRIP = /^voyage-v159-[1-9][0-9]*$/;
const exact = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const finite = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const int = (v: unknown, min: number, max: number): v is number =>
  Number.isSafeInteger(v) && finite(v, min, max);
const boundedId = (v: unknown, max = 160): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max && ID.test(v);
const boundedText = (v: unknown, max = 500): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max && !/[\x00-\x08\x0b\x0e-\x1f]/.test(v);
const distinct = (list: readonly string[]) => new Set(list).size === list.length;
const sabotageMethods = ["overload", "charges", "delayed"] as const;
const hazardKinds = ["steam", "security", "bulkhead", "sentry"] as const;
const breeds = ["human", "beast", "yautja"] as const;
const pressureKinds = ["vacuum", "fire", "coolant"] as const;
const contactStates = ["active", "evaded", "repelled"] as const;
const include = <T extends string>(arr: readonly T[], value: unknown): value is T =>
  typeof value === "string" && arr.some(entry => entry === value);
const approaches = ["stealth", "assault"] as const;
const decisions = ["claim", "leave", "sabotage", "withdraw"] as const;
const hasOnly = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).every(k => keys.includes(k));
const RESULTS = [
  "outcome", "dishonour", "shipFate", "sabotageMethod", "approach",
  "escapeSeconds", "escapeIntegrity", "returnedToAirlock", "hostileAlertsV2",
  "exitVitalsV2", "survivingHostilesV3", "exitPositionV3", "returnContactsV3",
  "boardingCrewWitnessV6", "boardingCaptivesWitnessV10",
];

function validBase(raw: unknown, decision: ShipBoardingResumeV4["decision"]): raw is ShipBoardingResultV1 {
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

function validEscape(raw: unknown, decision: ShipBoardingResumeV4["decision"], approach: BoardingApproachV2,
  allowLegacyMixedCarry=false): raw is BoardingEscapeStateV2 {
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
  if (raw.hatchSealed && (raw.progress !== raw.distance ||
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
    if(raw.progress!==world.width && Math.abs(raw.progress-expected)>.01)return false;
    if(raw.progress===world.width &&
       (body.x as number)<(world.width as number)-(body.width as number)-1)return false;
    if(raw.hatchSealed && (!body.grounded ||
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
          (bodyX<(world.width as number)-90 ||
           prisonBody.grounded!==true ||
           Math.abs((prisonBody.y as number)+(prisonBody.height as number)-
             (world.floorY as number))>3))return false;
      if(captive.status==="carried"&&!attachedToHunter(prisonBody))return false;
    }
    // Genuine boarding requires the same lower-floor hatch. Carrying must
    // retain physical proximity to the real player's rectangle.
    if(Array.isArray(raw.crewV6))for(const companion of raw.crewV6){
      if(!isObj(companion)||!isObj(companion.physicalBodyV8))continue;
      const passenger=companion.physicalBodyV8;
      if(companion.status==="embarked"&&
        ((companion.at as number)<(world.width as number)-90 ||
         passenger.grounded!==true ||
         Math.abs((passenger.y as number)+(passenger.height as number)-
           (world.floorY as number))>3))return false;
      if(companion.status==="carried"&&!attachedToHunter(passenger))return false;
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
  const hazards = raw.hazards;
  if (!Array.isArray(hazards) || hazards.length > 35) return false;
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
  if (!Array.isArray(contacts) || contacts.length > 8) return false;
  const contactIds = new Set<string>();
  for (const c of contacts) {
    if (!isObj(c)) return false;
    const optionalYV9=["yV9","heightV9"].filter(key=>key in c);
    if (optionalYV9.length===1 ||
        !exact(c, ["id", "kind", "archetype", "at", "healthRatio",
      "damage", "status", "encounterSeconds", "retaliationSeconds",...optionalYV9]) ||
      !boundedText(c.id, 160) || contactIds.has(c.id) ||
      !include(breeds, c.kind) || !boundedText(c.archetype, 100) ||
      !finite(c.at, 0, raw.distance) || !finite(c.healthRatio, .01, 1) ||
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

/** Imported future and malformed run snapshots must not silently rewrite a
 * previously saved ship. Old archives contain no property and stay valid. */
export function inspectShipBoardingResumeV4(raw: unknown, ownerCreatedAt: string): ShipBoardingResumeInspectionV4 {
  const absent: ShipBoardingResumeInspectionV4 = { status: "absent", state: null };
  if (raw === undefined || raw === null) return absent;
  if (isObj(raw) && typeof raw.version === "number" && raw.version > 1)
    return { status: "future-version", state: null };
  const invalid: ShipBoardingResumeInspectionV4 = { status: "invalid-save", state: null };
  if (!isObj(raw) || !exact(raw, [
    "version", "ownerCreatedAt", "tripId", "contactId", "routeId", "atLeg",
    "shipClassId", "seed", "approach", "decision", "baseResult", "escape",
  ]) || raw.version !== 1 || !ownerCreatedAt || raw.ownerCreatedAt !== ownerCreatedAt ||
      typeof raw.tripId !== "string" || !TRIP.test(raw.tripId) ||
      !boundedId(raw.contactId, 100) || !boundedId(raw.routeId, 120) ||
      !boundedId(raw.shipClassId, 100) || !int(raw.atLeg, 1, 100) ||
      !int(raw.seed, 0, 4_294_967_295) || !include(approaches, raw.approach) ||
      !include(decisions, raw.decision) ||
      !validBase(raw.baseResult, raw.decision) ||
      !validEscape(raw.escape, raw.decision, raw.approach,true)) return invalid;
  // V9: no attacker can move an observed enemy to a fictional upper deck
  // to evade a fight during a restored evacuation.
  const sourceSurvivors = raw.baseResult.survivingHostilesV3 ?? [];
  for (const contact of raw.escape.contacts) {
    const source = sourceSurvivors.find(enemy => enemy.id === contact.id);
    if ((contact.yV9 !== undefined || contact.heightV9 !== undefined) &&
        (!source || contact.yV9 !== source.yV9 ||
          contact.heightV9 !== source.heightV9)) return invalid;
    if (source && (source.yV9 !== undefined || source.heightV9 !== undefined) &&
        (contact.yV9 !== source.yV9 || contact.heightV9 !== source.heightV9)) return invalid;
  }
  const sourceCaptives=raw.baseResult.boardingCaptivesWitnessV10;
  const returnCaptives=raw.escape.captivesV10;
  if(Boolean(sourceCaptives)!==Boolean(returnCaptives))return invalid;
  if(sourceCaptives && (!returnCaptives||
      sourceCaptives.shipClassId!==raw.shipClassId||
      returnCaptives.length!==sourceCaptives.actors.length||
      returnCaptives.some((actor,index)=>
        actor.id!==sourceCaptives.actors[index]?.id||
        actor.maxHealth!==sourceCaptives.actors[index]?.maxHealth||
        actor.health>sourceCaptives.actors[index]?.health||
        // Return hazards currently incapacitate; they do not establish a new
        // death. Preserve observed deaths and reject invented death receipts.
        (actor.status==="dead")!==(sourceCaptives.actors[index]?.status==="dead"))))return invalid;
  const sourceCrew = raw.baseResult.boardingCrewWitnessV6;
  const returnCrew = raw.escape.crewV6;
  if (Boolean(sourceCrew) !== Boolean(returnCrew)) return invalid;
  if (sourceCrew && (!returnCrew || sourceCrew.runId !==
      "boarding-v6:" + raw.tripId + ":" + raw.contactId ||
      returnCrew.some((member, index) =>
        member.id !== sourceCrew.members[index]?.id ||
        member.maxHealth !== sourceCrew.members[index]?.maxHealth ||
        member.health > sourceCrew.members[index]?.health))) return invalid;
  try {
    const json = JSON.stringify(raw);
    if (json.length > 65_536) return invalid;
    const restored=JSON.parse(json) as ShipBoardingResumeV4;
    const carriedCrew=restored.escape.crewV6?.filter(member=>member.status==="carried")??[];
    const carriedCaptives=restored.escape.captivesV10?.filter(actor=>actor.status==="carried")??[];
    if(carriedCrew.length===1&&carriedCaptives.length===1){
      // Compatibility repair of the old producer's mixed carry. The snapshot
      // above has passed identity, zero-health, attachment, world and hatch
      // checks. Keep every body in place; no heal, rescue, reward or new person.
      const captive=carriedCaptives[0];
      captive.status="downed";
      captive.body.climbing=false;
      restored.escape.event="Reprise : tu portes l'acolyte. Le captif blessé reste sur place ; un seul blessé peut être porté.";
    }
    if(!validEscape(restored.escape,restored.decision,restored.approach))return invalid;
    return { status: "valid", state: restored };
  } catch { return invalid; }
}

/** Captured only after the player enters the on-foot extraction scene. */
export function captureShipBoardingResumeV4(
  ownerCreatedAt: string, contact: ShipBoardingResumeContactV4,
  approach: BoardingApproachV2, decision: ShipBoardingResumeV4["decision"],
  baseResult: ShipBoardingResultV1, escape: BoardingEscapeStateV2,
): ShipBoardingResumeV4 | null {
  // Producers must already satisfy the current one-slot rule. Only import
  // inspection may repair a historically emitted mixed carry snapshot.
  if(!validEscape(escape,decision,approach))return null;
  const candidate = { version: 1, ownerCreatedAt, ...contact,
    approach, decision, baseResult, escape };
  return inspectShipBoardingResumeV4(candidate, ownerCreatedAt).state;
}

export function matchingShipBoardingResumeV4(
  raw: unknown, ownerCreatedAt: string, contact: ShipBoardingResumeContactV4,
): ShipBoardingResumeV4 | null {
  const snapshot = inspectShipBoardingResumeV4(raw, ownerCreatedAt).state;
  return snapshot && snapshot.tripId === contact.tripId &&
    snapshot.contactId === contact.contactId && snapshot.routeId === contact.routeId &&
    snapshot.atLeg === contact.atLeg && snapshot.shipClassId === contact.shipClassId &&
    snapshot.seed === contact.seed ? snapshot : null;
}

/** Passenger continuity between already validated, owner-bound checkpoints.
 * Use simulation time rather than a fixed distance per autosave: a delayed
 * write or a carried actor moving with the hunter can legitimately travel
 * farther than 1,000 units. The fastest historical hunter is 365 units/s;
 * V7 fall speed is capped at 1,400 units/s. The small extra margins cover a
 * nearby pickup's body offset, not a teleport across the ship.
 */
export function boardingResumePassengersCanAdvanceV12(
  previous:BoardingEscapeStateV2, next:BoardingEscapeStateV2,
):boolean {
  if(Boolean(previous.crewV6)!==Boolean(next.crewV6)||
     Boolean(previous.captivesV10)!==Boolean(next.captivesV10))return false;
  const beforeClock=previous.nativeElapsedV5,afterClock=next.nativeElapsedV5;
  if(beforeClock!==undefined&&afterClock!==undefined&&afterClock<beforeClock-.001)return false;
  const timed=beforeClock!==undefined&&afterClock!==undefined&&
    beforeClock<100_000&&afterClock<100_000;
  const seconds=timed?Math.max(0,afterClock-beforeClock):null;
  const movement=(before:BoardingReturnBodyV7|undefined,
    after:BoardingReturnBodyV7|undefined):boolean=>{
    if(!before)return true; // Legacy V6 companions may have no physical body.
    if(!after||after.width!==before.width||after.height!==before.height)return false;
    // Legacy archives without this clock and its saturated 100,000-second
    // value cannot supply an elapsed interval. Schema/world bounds still apply.
    return seconds===null||
      Math.abs(after.x-before.x)<=365*seconds+96+.001&&
      Math.abs(after.y-before.y)<=1400*seconds+130+.001;
  };
  if(previous.captivesV10){
    if(next.captivesV10?.length!==previous.captivesV10.length)return false;
    if(previous.captivesV10.some(captive=>{
      const after=next.captivesV10?.find(actor=>actor.id===captive.id);
      return !after||after.maxHealth!==captive.maxHealth||
        after.health>captive.health+.001||
        (["embarked","left-behind","dead"].includes(captive.status)&&
          after.status!==captive.status)||!movement(captive.body,after.body);
    }))return false;
  }
  if(previous.crewV6){
    if(next.crewV6?.length!==previous.crewV6.length)return false;
    if(previous.crewV6.some(member=>{
      const after=next.crewV6?.find(actor=>actor.id===member.id);
      return !after||after.maxHealth!==member.maxHealth||
        after.health>member.health+.001||
        (["embarked","left-behind"].includes(member.status)&&
          after.status!==member.status)||
        !movement(member.physicalBodyV8,after.physicalBodyV8);
    }))return false;
  }
  return true;
}

/** Reconstruct the exact physical deck ordering before accepting a recovered
 * checkpoint. Structural validation alone must not trust a shortened path
 * drawn by a tampered or mismatched archive. */
export function resumeMatchesAuthoredRouteV4(
  snapshot: ShipBoardingResumeV4, authoredDecks: readonly {
    kind: string; label: string; width: number;
  }[],
): boolean {
  if (!authoredDecks.length || authoredDecks.length !== snapshot.escape.route.length) return false;
  let cursor = 0;
  const reverse = [...authoredDecks].reverse();
  for (let i = 0; i < reverse.length; i++) {
    const deck = reverse[i], saved = snapshot.escape.route[i];
    if (!Number.isFinite(deck.width) || deck.width <= 0 ||
      saved.kind !== deck.kind || saved.label !== deck.label ||
      saved.from !== cursor || saved.to !== cursor + deck.width) return false;
    cursor += deck.width;
  }
  if (cursor !== snapshot.escape.distance) return false;
  if (snapshot.escape.mission === "sabotage") {
    const engine = snapshot.escape.route.find(deck => deck.kind === "engine-room" || deck.kind === "bridge");
    if (!engine || snapshot.escape.armingAt !== Math.round((engine.from + engine.to) / 2)) return false;
  }
  return true;
}
