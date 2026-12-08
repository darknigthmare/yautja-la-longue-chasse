// Preserve the original V6 API while boarding geometry imports the ecology
// module directly, without initializing allied campaign/chronology records.
export { SHIP_BOARDING_CREWS_V6, shipBoardingCrewForV6, applyShipBoardingCrewV6 } from "./shipBoardingEcologyV6";
import { EXPEDITION_MEMBER_HEALTH, EXPEDITION_MEMBER_SIZE, expeditionMember,
  type ExpeditionMemberId } from "./planetInsertion";
import type { BoardingReturnBodyV7, BoardingReturnWorldV7 } from "./shipBoardingReturnPhysicsV7";
import { stepBoardingCrewPhysicsV8 } from "./shipBoardingCrewPhysicsV8";
import type { MissionResult } from "../types";
import type { HuntInsertionOutcome } from "./huntInsertion";
import type { BoardingEscapeHazardV2, BoardingHostileContactV3,
  BoardingHullPressureV3, BoardingNativeHazardV5 } from "./shipBoardingResolutionV2";

export type BoardingCrewWitnessV6 = NonNullable<MissionResult["boardingCrewWitnessV6"]>;
export type BoardingCrewStatusV6 = "active" | "downed" | "carried" | "embarked" | "left-behind";
export interface BoardingCrewActorV6 {
  id: ExpeditionMemberId;
  /** Position in the existing authored route, measured toward the player's original airlock. */
  at: number;
  health: number;
  maxHealth: number;
  order: "follow" | "hold";
  status: BoardingCrewStatusV6;
  /** V8: exact 2D body on the reversed real HuntCanvas platform geometry.
   * Optional for backwards-compatible V6 (x-only) checkpoints. */
  physicalBodyV8?: BoardingReturnBodyV7;
  damageRemainderV8?: number;
}

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const numeric = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const exact = (object: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key));
const RUN = /^boarding-v6:voyage-v159-[1-9][0-9]*:[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Validate evidence BEFORE displaying or modifying campaign roster.
 * A roster entry alone never proves that the actor entered HuntCanvas. */
export function validBoardingCrewWitnessV6(value: unknown): value is BoardingCrewWitnessV6 {
  if (!record(value) || !exact(value, ["runId", "plan", "members"]) ||
      typeof value.runId !== "string" || !RUN.test(value.runId) || value.runId.length > 200 ||
      !record(value.plan) || !exact(value.plan, ["version", "method", "team", "memberIds"]) ||
      value.plan.version !== 1 || value.plan.method !== "ship" || value.plan.team !== "triad" ||
      !Array.isArray(value.plan.memberIds) || value.plan.memberIds.length !== 2 ||
      value.plan.memberIds[0] === value.plan.memberIds[1] ||
      !value.plan.memberIds.every(id => !!expeditionMember(id)) ||
      !Array.isArray(value.members) || value.members.length !== 2) return false;
  const ids = value.plan.memberIds;
  return value.members.every((member, index) => {
    if (!record(member) ||
        !exact(member, ["id", "x", "y", "health", "maxHealth", "status", "order"]) ||
        member.id !== ids[index] || !expeditionMember(member.id) ||
        !numeric(member.x, 0, 100_000) || !numeric(member.y, -500, 3000) ||
        member.maxHealth !== EXPEDITION_MEMBER_HEALTH[member.id as ExpeditionMemberId] ||
        !numeric(member.health, 0, member.maxHealth as number) ||
        !["active", "downed", "left-behind"].includes(String(member.status)) ||
        (member.status === "downed" && member.health !== 0) ||
        (member.status === "active" && member.health === 0) ||
        !["follow", "hold"].includes(String(member.order))) return false;
    return true;
  });
}

/** Source coordinates are HuntCanvas *body centres* on the outbound hull. */
export function prepareBoardingCrewV6(
  evidence: BoardingCrewWitnessV6 | undefined, distance: number,
  worldV8?: BoardingReturnWorldV7,
): readonly BoardingCrewActorV6[] | undefined {
  if (evidence === undefined) return undefined;
  if (!validBoardingCrewWitnessV6(evidence) || !numeric(distance, 100, 100_000) ||
      evidence.members.some(m => m.x > distance)) return undefined;
  const actors = evidence.members.map(member => {
    const at = distance - member.x;
    const bodyWidth = EXPEDITION_MEMBER_SIZE.width;
    const bodyHeight = EXPEDITION_MEMBER_SIZE.height;
    const physicalY = member.y - bodyHeight / 2;
    const physicalX = at - bodyWidth / 2;
    const grounded = worldV8 ? Math.abs(physicalY + bodyHeight - worldV8.floorY) < 3 ||
      worldV8.platforms.some(p => Math.abs(physicalY + bodyHeight - p.y) < 3 &&
        physicalX + bodyWidth > p.x && physicalX < p.x + p.width) : false;
    return {
      id: member.id, at,
      health: member.health, maxHealth: member.maxHealth,
      order: member.order === "hold" ? "hold" as const : "follow" as const, status: member.status === "left-behind" ? "left-behind" as const :
        member.health <= 0 ? "downed" as const : "active" as const,
      ...(worldV8 ? { physicalBodyV8: {
        x:physicalX,y:physicalY,width:bodyWidth,height:bodyHeight,
        velocityX:0,velocityY:0,grounded,climbing:false,
      },damageRemainderV8:0 } : {}),
    };
  });
  if (worldV8 && actors.some(actor => !actor.physicalBodyV8 ||
      actor.physicalBodyV8.x < 0 ||
      actor.physicalBodyV8.x + actor.physicalBodyV8.width > worldV8.width ||
      actor.physicalBodyV8.y < worldV8.minY - 500 ||
      actor.physicalBodyV8.y + actor.physicalBodyV8.height > worldV8.floorY + 1)) return undefined;
  return actors;
}

export interface BoardingCrewStepV6 {
  progress: number; distance: number; dt: number;
  atHatch: boolean; interact: boolean; recall: boolean;
  carry: boolean; leave: boolean; sabotageArmed: boolean; reactorDisarmed: boolean;
  hazards: readonly BoardingEscapeHazardV2[]; cleared: readonly string[];
  contacts: readonly BoardingHostileContactV3[];
  breaches: readonly BoardingHullPressureV3[]; sealedBreaches: readonly string[];
  nativeHazards?: readonly BoardingNativeHazardV5[]; nativeElapsed: number;
  /** V8: true y-aware escort using the original 2D platform collision solver. */
  physicalWorldV8?: BoardingReturnWorldV7;
  physicalHunterV8?: BoardingReturnBodyV7;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const cycleActive = (cycle: BoardingNativeHazardV5["cycle"], time: number) =>
  cycle === null || cycle.activeSeconds > 0 &&
  ((time + cycle.phaseSeconds) % cycle.periodSeconds + cycle.periodSeconds) %
    cycle.periodSeconds < cycle.activeSeconds;

/** Interim physical x-lane escort, never a warp of every crew member to the
 * hatch. Unresolved guards and closed doors prevent the ally walking through.
 * The next milestone is full shared 2D collision in HuntCanvas. */
export function stepBoardingCrewV6(
  crew: readonly BoardingCrewActorV6[], input: BoardingCrewStepV6,
): readonly BoardingCrewActorV6[] {
  if (!crew.length || !numeric(input.dt, 0, .15)) return crew;
  // A pre-V8 checkpoint can have the hunter's physical V7 world while its
  // existing crew is x-only V6. Keep that old save playable: never strand it
  // by invoking the V8 solver with missing actor bodies.
  if (input.physicalWorldV8 && input.physicalHunterV8 &&
      crew.every(member => !!member.physicalBodyV8))
    return stepBoardingCrewPhysicsV8(crew,input);
  let carried = crew.some(member => member.status === "carried");
  return crew.map(member => {
    if (member.status === "embarked" || member.status === "left-behind") return member;
    const next = { ...member };
    if (input.recall && next.status === "active") next.order = "follow";
    if (input.carry && next.status === "downed" && !carried &&
        Math.abs(next.at - input.progress) <= 68) {
      next.status = "carried";
      next.order = "follow";
      carried = true;
    }
    const before = next.at;
    if (next.status === "carried") next.at = clamp(input.progress - 24, 0, input.distance);
    else if (next.status === "active" && next.order === "follow") {
      const target = clamp(input.progress - 64, 0, input.distance);
      const speed = next.health < next.maxHealth * .3 ? 100 : 185;
      let proposed = clamp(next.at + clamp(target - next.at, -speed * input.dt, speed * input.dt),
        0, input.distance);
      for (const hazard of input.hazards) {
        if (input.cleared.includes(hazard.id) ||
            hazard.kind !== "bulkhead" && hazard.kind !== "security") continue;
        const barrier = hazard.at - 22;
        if (next.at < barrier && proposed >= barrier) proposed = Math.min(proposed, barrier);
      }
      for (const enemy of input.contacts) {
        if (enemy.status !== "active") continue;
        const barrier = enemy.at - 24;
        if (next.at < barrier && proposed >= barrier) proposed = Math.min(proposed, barrier);
      }
      next.at = proposed;
    }
    if (next.status === "active") {
      let damage = 0;
      for (const hazard of input.nativeHazards ?? []) {
        if (!cycleActive(hazard.cycle, input.nativeElapsed + input.dt * .5)) continue;
        const beforeX = Math.min(before, next.at), afterX = Math.max(before, next.at);
        const crossed = Math.max(0, Math.min(afterX, hazard.to) - Math.max(beforeX, hazard.from));
        const movement = Math.abs(next.at - before);
        const exposure = movement > 0 ? input.dt * crossed / movement :
          next.at >= hazard.from && next.at <= hazard.to ? input.dt : 0;
        damage += exposure * hazard.damagePerSecond;
      }
      if (input.sabotageArmed || input.reactorDisarmed) for (const breach of input.breaches) {
        if (input.sealedBreaches.includes(breach.id)) continue;
        const beforeX = Math.min(before, next.at), afterX = Math.max(before, next.at);
        const crossed = Math.max(0, Math.min(afterX, breach.to) - Math.max(beforeX, breach.from));
        const movement = Math.abs(next.at - before);
        const exposure = movement > 0 ? input.dt * crossed / movement :
          next.at >= breach.from && next.at <= breach.to ? input.dt : 0;
        damage += exposure * breach.damagePerSecond;
      }
      if (damage > 0) {
        next.health = Math.max(0, next.health - damage);
        if (next.health === 0) next.status = "downed";
      }
    }
    // Being close to the lock is necessary but NOT sufficient. The hunter
    // must consciously interact; a distant/downed companion cannot vanish.
    if (input.atHatch && input.interact && (next.status === "active" || next.status === "carried") &&
        Math.abs(next.at - input.distance) <= 90) next.status = "embarked";
    if (input.atHatch && input.leave && next.status !== "embarked") next.status = "left-behind";
    return next;
  });
}

/** Convert the actual extraction into the native campaign roster receipt.
 * On loss, even crew already boarded are marked missing because the personal
 * ship was not confirmed safe. No cinematic can manufacture a rescue. */
export function boardingCrewOutcomeV6(
  witness: BoardingCrewWitnessV6 | undefined,
  actors: readonly BoardingCrewActorV6[] | undefined,
  safe: boolean,
): HuntInsertionOutcome | undefined {
  if (!witness) return undefined;
  if (!validBoardingCrewWitnessV6(witness)) return undefined;
  if (actors && (actors.length !== 2 ||
      actors.some((actor, index) => actor.id !== witness.members[index].id ||
        !numeric(actor.at, 0, 100_000) || actor.maxHealth !== witness.members[index].maxHealth ||
        !numeric(actor.health, 0, actor.maxHealth) ||
        actor.health > witness.members[index].health ||
        !["active", "downed", "carried", "embarked", "left-behind"].includes(actor.status))))
    return undefined;
  const members: HuntInsertionOutcome["members"] = witness.members.map((member, i) => {
    const actor = actors?.[i];
    return { id: member.id, maxHealth: member.maxHealth,
      health: actor?.health ?? member.health,
      status: safe && actor?.status === "embarked" ? "extracted" as const : "left-behind" as const };
  });
  return { version: 1, runId: witness.runId, plan: witness.plan, members,
    extracted: members.filter(x => x.status === "extracted").map(x => x.id),
    leftBehind: members.filter(x => x.status === "left-behind").map(x => x.id),
    injured: members.filter(x => x.status === "extracted" && x.health < x.maxHealth).map(x => x.id) };
}

/** Verify the final receipt before changing the campaign roster. This is a
 * consistency gate against stale saves or fake results, not cryptographic
 * protection against a modified local game build. */
export function validBoardingCrewOutcomeV6(
  witness: BoardingCrewWitnessV6 | undefined, outcome: HuntInsertionOutcome | undefined,
  safe: boolean,
): boolean {
  if (!witness) return outcome === undefined;
  if (!validBoardingCrewWitnessV6(witness) || !outcome || outcome.version !== 1 ||
      outcome.runId !== witness.runId ||
      JSON.stringify(outcome.plan) !== JSON.stringify(witness.plan) ||
      !Array.isArray(outcome.members) || outcome.members.length !== 2 ||
      !Array.isArray(outcome.extracted) || !Array.isArray(outcome.leftBehind) ||
      !Array.isArray(outcome.injured)) return false;
  const extracted: ExpeditionMemberId[] = [];
  const leftBehind: ExpeditionMemberId[] = [];
  const injured: ExpeditionMemberId[] = [];
  for (const [index, member] of outcome.members.entries()) {
    const source = witness.members[index];
    if (member.id !== source.id || member.maxHealth !== source.maxHealth ||
        !numeric(member.health, 0, source.health) ||
        (member.status !== "extracted" && member.status !== "left-behind") ||
        (!safe && member.status === "extracted")) return false;
    // A companion may be downed by REAL hazards on the return even if the
    // outward HuntCanvas observed them alive. When physically carried to the
    // secured hatch, zero health is a medical evacuation, not resurrection.
    // The embark status is constructed from stepBoardingCrewPhysicsV8 and
    // confirmed in the owner-bound physical checkpoint.
    if (member.status === "extracted") {
      extracted.push(member.id);
      if (member.health < member.maxHealth) injured.push(member.id);
    } else leftBehind.push(member.id);
  }
  const exactSet = (actual: readonly ExpeditionMemberId[], target: readonly ExpeditionMemberId[]) =>
    actual.length === target.length && new Set(actual).size === actual.length &&
    target.every(id => actual.includes(id));
  return exactSet(outcome.extracted, extracted) &&
    exactSet(outcome.leftBehind, leftBehind) &&
    exactSet(outcome.injured, injured);
}
