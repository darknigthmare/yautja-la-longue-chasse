import type { ShipBoardingResultV1 } from "./shipBoardingV1";
import type { BoardingApproachV2, BoardingEscapeStateV2 } from "./shipBoardingResolutionV2";
import { exact, isObj, int, boundedId, include, approaches, decisions, validBase, validEscape } from "./shipBoardingResumeShapeV13";
import { inspectShipBoardingNativeResumeV13, type ShipBoardingNativeResumeV13 } from "./shipBoardingNativeResumeV13";
import { inspectShipBoardingNativeResumeV14, type ShipBoardingNativeResumeV14 } from "./shipBoardingNativeResumeV14";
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
export type ShipBoardingSavedResumeV13 = ShipBoardingResumeV4 | ShipBoardingNativeResumeV13 | ShipBoardingNativeResumeV14;
export type ShipBoardingResumeInspectionV4 = {
  status: "absent" | "valid" | "invalid-save" | "future-version";
  state: ShipBoardingSavedResumeV13 | null;
};
const TRIP = /^voyage-v159-[1-9][0-9]*$/;

/** Imported future and malformed run snapshots must not silently rewrite a
 * previously saved ship. Old archives contain no property and stay valid. */
export function inspectShipBoardingResumeV4(raw: unknown, ownerCreatedAt: string): ShipBoardingResumeInspectionV4 {
  const absent: ShipBoardingResumeInspectionV4 = { status: "absent", state: null };
  if (raw === undefined || raw === null) return absent;
  if (isObj(raw) && raw.version === 2) return inspectShipBoardingNativeResumeV13(raw,ownerCreatedAt);
  if (isObj(raw) && raw.version === 3) return inspectShipBoardingNativeResumeV14(raw,ownerCreatedAt);
  if (isObj(raw) && typeof raw.version === "number" && raw.version > 3)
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
  const {tripId,contactId,routeId,atLeg,shipClassId,seed}=contact;
  const candidate = { version: 1, ownerCreatedAt, tripId,contactId,routeId,atLeg,shipClassId,seed,
    approach, decision, baseResult, escape };
  const inspected=inspectShipBoardingResumeV4(candidate, ownerCreatedAt).state;
  return inspected?.version===1 ? inspected : null;
}

export function matchingShipBoardingResumeV4(
  raw: unknown, ownerCreatedAt: string, contact: ShipBoardingResumeContactV4,
): ShipBoardingSavedResumeV13 | null {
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
