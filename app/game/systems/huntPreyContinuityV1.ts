/**
 * SYS-01 R3 — one canonical Apex target across incomplete hunts.
 *
 * The campaign owns the compact last-known state under MissionProgress. This
 * deterministic domain has no independent storage, wall clock, or spawns.
 * Only two existing targets have an authored flight rule in the first lot;
 * arena-bound, unique or cinematic bosses must not inherit generic flight.
 */
import {
  crossedIntersectorBoundaryR4, normalizePreyLastSeenR4, validIntersectorRouteR4,
  type PreyIntersectorRouteR4, type PreyLastSeenR4,
} from "./huntPreyIntersectorR4";

export type PreyDispositionV1 = "wounded" | "escaped" | "unclaimed";

export interface PreyContinuityV1 {
  version: 1;
  targetId: string;
  sourceAttempt: number;
  disposition: PreyDispositionV1;
  /** Health scaled to the current difficulty on re-encounter. Zero means corpse. */
  healthFraction: number;
  /** Position within the SAME authored boss patrol corridor, not an invented planet. */
  arenaFraction: number;
  /** Feet above authored floor at last contact; protects vertical level identity. */
  floorOffset: number;
  anatomyLoss: number;
  escapeCount: number;
  scanned: boolean;
  observedAt: string;
  /** Only a real crossing may supply an authored world coordinate. */
  lastSeenR4?: PreyLastSeenR4;
}

const finiteIn = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integerIn = (v: unknown, min: number, max: number): v is number =>
  Number.isSafeInteger(v) && finiteIn(v, min, max);
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

export function normalizePreyContinuityV1(
  source: unknown, expectedTargetId: string, attempts: number,
): PreyContinuityV1 | null {
  if (!source || typeof source !== "object" || Array.isArray(source) ||
      !Number.isSafeInteger(attempts) || attempts < 1 || attempts > 1_000_000_000) return null;
  const r = source as Record<string, unknown>;
  if (r.version !== 1 || typeof expectedTargetId !== "string" ||
      expectedTargetId.length < 1 || r.targetId !== expectedTargetId ||
      !integerIn(r.sourceAttempt, 0, attempts - 1) ||
      !["wounded", "escaped", "unclaimed"].includes(String(r.disposition)) ||
      !finiteIn(r.healthFraction, 0, 1) ||
      !finiteIn(r.arenaFraction, 0, 1) ||
      !finiteIn(r.floorOffset, 0, 1400) ||
      !finiteIn(r.anatomyLoss, 0, 100) ||
      !integerIn(r.escapeCount, 0, 2) ||
      typeof r.scanned !== "boolean" ||
      typeof r.observedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T/.test(r.observedAt) ||
      !Number.isFinite(Date.parse(r.observedAt))) return null;
  if (r.disposition === "unclaimed" ? r.healthFraction !== 0 : r.healthFraction <= 0 ||
      r.healthFraction > 0.99999) return null;
  if (r.disposition === "escaped" && r.escapeCount === 0) return null;
  const lastSeenR4 = r.lastSeenR4 === undefined ? null : normalizePreyLastSeenR4(r.lastSeenR4);
  if (r.lastSeenR4 !== undefined &&
      (!lastSeenR4 || expectedTargetId !== "trophy-vey" || r.disposition !== "escaped")) return null;
  return {
    version: 1, targetId: expectedTargetId,
    sourceAttempt: r.sourceAttempt as number,
    disposition: r.disposition as PreyDispositionV1,
    healthFraction: r.healthFraction as number,
    arenaFraction: r.arenaFraction as number,
    floorOffset: r.floorOffset as number,
    anatomyLoss: r.anatomyLoss as number,
    escapeCount: r.escapeCount as number,
    scanned: r.scanned as boolean,
    observedAt: r.observedAt,
    ...(lastSeenR4 ? { lastSeenR4 } : {}),
  };
}

export interface PreyFlightV1 {
  phase: "warning" | "running" | "escaped";
  elapsedSeconds: number;
  direction: -1 | 1;
  /** Frozen on first contact, not rebuilt on the other side of the crossing. */
  routeR4?: PreyIntersectorRouteR4;
  enteredSectorR4?: boolean;
}

export function validPreyFlightV1(value: unknown): value is PreyFlightV1 {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const x = value as Record<string, unknown>;
  return ["warning", "running", "escaped"].includes(String(x.phase)) &&
    finiteIn(x.elapsedSeconds, 0, 20) &&
    (x.direction === -1 || x.direction === 1) &&
    (x.enteredSectorR4 === undefined || typeof x.enteredSectorR4 === "boolean") &&
    (x.routeR4 === undefined || validIntersectorRouteR4(x.routeR4) &&
      (x.routeR4 as PreyIntersectorRouteR4).direction === x.direction) &&
    (x.routeR4 !== undefined || x.enteredSectorR4 !== true);
}

interface PreyFlightInputV1 {
  missionId: string;
  enabled: boolean;
  damagedAfterContact: boolean;
  escapeCount: number;
  healthFraction: number;
  x: number;
  left: number;
  right: number;
  speed: number;
  deltaSeconds: number;
  /** Only a validated walk route in the authored sector graph. */
  routeR4?: PreyIntersectorRouteR4 | null;
}
export interface PreyFlightStepV1 {
  state: PreyFlightV1 | null;
  moveX: number;
  started: boolean;
  escaped: boolean;
  crossedSectorR4: boolean;
}

const POLICY: Readonly<Record<string, { threshold: number; warningSeconds: number; speed: number }>> = {
  "jungle-vey": { threshold: .22, warningSeconds: 2.2, speed: 175 },
  "ice-cryostalker": { threshold: .29, warningSeconds: 2.5, speed: 205 },
};

/** Only pilots with an authored escape/return policy may use R3 persistence. */
export function preyContinuityEnabledV1(missionId: string): boolean {
  return Object.prototype.hasOwnProperty.call(POLICY, missionId);
}

/** A telegraphed, interceptable flight, never a frame-instant teleport. */
export function stepPreyFlightV1(
  previous: PreyFlightV1 | null, input: PreyFlightInputV1,
): PreyFlightStepV1 {
  const quiet: PreyFlightStepV1 = {
    state: previous, moveX: 0, started: false,
    escaped: previous?.phase === "escaped", crossedSectorR4: false,
  };
  const policy = Object.prototype.hasOwnProperty.call(POLICY, input.missionId) ? POLICY[input.missionId] : undefined;
  if (!policy || !input.enabled || !finiteIn(input.healthFraction, 0, 1) ||
      !finiteIn(input.x, -1_000_000, 1_000_000) ||
      !finiteIn(input.left, -1_000_000, 1_000_000) ||
      !finiteIn(input.right, -1_000_000, 1_000_000) ||
      input.right <= input.left || !integerIn(input.escapeCount, 0, 2)) return quiet;
  const dt = clamp(Number.isFinite(input.deltaSeconds) ? input.deltaSeconds : 0, 0, .1);
  if (!previous) {
    // At most two flights per individual; past injuries alone cannot trigger
    // another escape before the NEXT encounter's first actual hit.
    if (!input.damagedAfterContact || input.escapeCount >= 2 ||
        input.healthFraction <= 0 ||
        input.healthFraction > policy.threshold - input.escapeCount * .075) return quiet;
    const routeR4 = input.routeR4 && input.routeR4.missionId === input.missionId && validIntersectorRouteR4(input.routeR4)
      ? input.routeR4 : null;
    return {
      state: {
        phase: "warning", elapsedSeconds: 0,
        direction: routeR4?.direction ?? (input.x < (input.left + input.right) / 2 ? -1 : 1),
        ...(routeR4 ? { routeR4, enteredSectorR4: false } : {}),
      },
      moveX: 0, started: true, escaped: false, crossedSectorR4: false,
    };
  }
  if (previous.phase === "escaped") return quiet;
  if (previous.phase === "warning") {
    const elapsed = previous.elapsedSeconds + dt;
    return {
      state: elapsed >= policy.warningSeconds
        ? { ...previous, phase: "running", elapsedSeconds: 0 }
        : { ...previous, elapsedSeconds: elapsed },
      moveX: 0, started: false, escaped: false, crossedSectorR4: false,
    };
  }
  const speed = Math.max(policy.speed, Number.isFinite(input.speed) ? input.speed * 1.35 : policy.speed);
  const routeR4 = previous.routeR4 && previous.routeR4.missionId === input.missionId && validIntersectorRouteR4(previous.routeR4)
    ? previous.routeR4 : null;
  const target = routeR4?.destinationX ??
    (previous.direction < 0 ? input.left : input.right);
  const low = Math.min(input.left, target);
  const high = Math.max(input.right, target);
  const position = clamp(input.x + previous.direction * speed * dt, low, high);
  const crossedSectorR4 = Boolean(routeR4 && !previous.enteredSectorR4 &&
    crossedIntersectorBoundaryR4(routeR4, input.x, position));
  const escaped = Math.abs(position - target) <= 1;
  const next: PreyFlightV1 = {
    ...previous,
    ...(routeR4 ? { enteredSectorR4: previous.enteredSectorR4 === true || crossedSectorR4 } : {}),
    phase: escaped ? "escaped" : "running",
    elapsedSeconds: previous.elapsedSeconds + dt,
  };
  return { state: next, moveX: position - input.x, started: false, escaped, crossedSectorR4 };
}

export interface PreyContactV1 {
  targetId: string;
  sourceAttempt: number;
  active: boolean;
  alive: boolean;
  escaped: boolean;
  health: number;
  maxHealth: number;
  x: number;
  patrolLeft: number;
  patrolRight: number;
  floorOffset: number;
  anatomyLoss: number;
  escapeCount: number;
  scanned: boolean;
  observedAt: string;
  lastSeenR4?: PreyLastSeenR4 | null;
}

/** No contact → no invented memory. An unclaimed corpse remains dead. */
export function preyContinuityFromContactV1(input: PreyContactV1): PreyContinuityV1 | null {
  if ((!input.active && !input.escaped) ||
      !integerIn(input.sourceAttempt, 0, 1_000_000_000) ||
      !integerIn(input.escapeCount, 0, 2) ||
      !finiteIn(input.health, 0, 1_000_000_000) ||
      !finiteIn(input.maxHealth, .001, 1_000_000_000) ||
      !finiteIn(input.x, -1_000_000, 1_000_000) ||
      !finiteIn(input.patrolLeft, -1_000_000, 1_000_000) ||
      !finiteIn(input.patrolRight, -1_000_000, 1_000_000) ||
      input.patrolRight <= input.patrolLeft ||
      !Number.isFinite(input.floorOffset) ||
      !finiteIn(input.anatomyLoss, 0, 100) ||
      typeof input.targetId !== "string" || !input.targetId ||
      typeof input.observedAt !== "string" || !Number.isFinite(Date.parse(input.observedAt))) return null;
  const ratio = clamp(input.health / input.maxHealth, 0, 1);
  if (input.alive && (ratio <= 0 || ratio >= .99999)) return null;
  if (!input.alive && input.health !== 0) return null;
  if (input.escaped && (!input.alive || input.escapeCount === 0)) return null;
  const lastSeenR4 = input.lastSeenR4 == null ? null : normalizePreyLastSeenR4(input.lastSeenR4);
  if (input.lastSeenR4 != null &&
      (!input.escaped || input.targetId !== "trophy-vey" || !lastSeenR4 ||
        Math.abs(input.x - lastSeenR4.worldX) > 1.01)) return null;
  return {
    version: 1,
    targetId: input.targetId,
    sourceAttempt: input.sourceAttempt,
    disposition: !input.alive ? "unclaimed" : input.escaped ? "escaped" : "wounded",
    healthFraction: input.alive ? ratio : 0,
    arenaFraction: clamp((input.x - input.patrolLeft) / (input.patrolRight - input.patrolLeft), 0, 1),
    floorOffset: clamp(input.floorOffset, 0, 1400),
    anatomyLoss: input.anatomyLoss,
    escapeCount: input.escapeCount,
    scanned: input.scanned,
    observedAt: input.observedAt,
    ...(lastSeenR4 ? { lastSeenR4 } : {}),
  };
}

/**
 * A different attempt may reuse the same target, its scarred health and last
 * patrol sector. The flight takes the opposite side of the arena on return.
 * Physics and visuals remain owned by the HuntCanvas actor.
 */
export function preyEncounterPositionV1(
  memory: PreyContinuityV1, left: number, right: number,
): number {
  const fraction = memory.disposition === "escaped"
    ? (memory.arenaFraction < .5 ? .68 : .32)
    : memory.arenaFraction;
  return left + clamp(fraction, 0, 1) * Math.max(0, right - left);
}
