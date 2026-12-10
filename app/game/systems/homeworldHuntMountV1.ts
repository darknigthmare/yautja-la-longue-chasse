/**
 * Mounted sections of the Homeworld region hunts (V1, 2026-12-06).
 *
 * Design: approved mounts feature for the side-scrolling hunt engine
 * (`HuntCanvas`). Tuning: `app/game/data/homeworldHuntMountV1.json` (all
 * numbers PROPOSED). This module owns only the hunt-time riding rules; the
 * bond, recruitment and hazard reactions stay owned by
 * `mobility/mountsV153.ts` ("Aucun animal attribué par défaut": no rider is
 * ever produced without a recruited mount in the V153 registry).
 *
 * - Eligibility: a mount recruited in V153 with BOND ≥ `minBond` (50), not
 *   injured or exhausted past the V153 refusal thresholds, AND a riding
 *   licence (an input: the campaign ledger that stores it belongs to the
 *   Homeworld acts layer).
 * - Choice: the best-suited eligible mount for the region (biome match from the
 *   catalogue, minus the region conditions the animal would refuse or panic
 *   at with its current BOND, then traversal and speed). Never a default.
 * - State machine with an explicit transition table:
 *   on-foot → mounting → mounted ⇄ charging → dismounting → on-foot.
 * - Forced dismount on climb, cloak, leaving the mount zone or a V153 panic;
 *   a V153 refusal stops the mount at the edge of the hazard.
 *
 * Pure: no Canvas, React, clock or `Math.random`. Not thread-affine.
 *
 * @example
 * const rider = homeworldHuntRiderForRegionV1(save.mountsV153, hasLicence, "cold-crown");
 * const hunt = createHomeworldRegionHuntV1({ regionId: "cold-crown", seed, rider });
 */
import rawTuning from "../data/homeworldHuntMountV1.json";
import {
  MOUNT_BOND_MAX_V153, MOUNT_CONDITIONS_V153, MOUNT_FATIGUE_REFUSAL_V153, MOUNT_INJURY_REFUSAL_V153,
  mountProfileV153, mountReactionV153, type MountConditionV153, type MountsV153,
} from "./mobility/mountsV153.ts";
import { mobilityDefinition } from "./mobility/catalogue.ts";
import type { HuntCustomMountRiderV1, HuntCustomMountZoneV1 } from "./huntCustomLevelV1.ts";

// ---------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------

export interface HomeworldHuntMountTuningV1 {
  version: number;
  minBond: number;
  mountSeconds: number;
  dismountSeconds: number;
  speedMultiplier: number;
  postReach: number;
  postInset: number;
  minZoneWidth: number;
  returnSpeed: number;
  riderHeightBonus: number;
  /**
   * Drawing: mount width per hunter standing height; the rider's hip as a fraction of standing height
   * from the top; how much thigh shows below the seat (fraction of standing height); prompt height, px.
   */
  sprite: { widthPerHunterHeight: number; riderHipFraction: number; thighShowFraction: number; promptHeight: number };
  /** Saddle seat per mount as fractions of the drawn sprite (x from the left of the left-facing source, y from the bottom). */
  saddles: Record<string, { x: number; y: number; footY?: number; scale?: number; facesRight?: boolean }>;
  charge: { seconds: number; speedMultiplier: number; damage: number; cooldownSeconds: number; reach: number; maxHits: number };
  panicDamage: number;
  /** World hazard kind → V153 condition (only kinds listed here cause a reaction). */
  hazardConditions: Record<string, MountConditionV153>;
  regions: Record<string, { biomes: string[]; conditions: MountConditionV153[] }>;
  sprites: Record<string, string>;
}

/** Parsed tuning. Treat as read-only. */
export const HOMEWORLD_HUNT_MOUNT_TUNING_V1 = rawTuning as unknown as HomeworldHuntMountTuningV1;
const T = HOMEWORLD_HUNT_MOUNT_TUNING_V1;

/** Check the tuning file; empty means usable. Never throws. */
export function validateHomeworldHuntMountTuningV1(data: unknown = rawTuning): readonly string[] {
  const errors: string[] = [];
  const d = data as HomeworldHuntMountTuningV1;
  const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  if (!d || typeof d !== "object") return ["tuning must be an object"];
  if (!(Number.isInteger(d.minBond) && d.minBond >= 0 && d.minBond <= MOUNT_BOND_MAX_V153)) errors.push("minBond must be 0..100");
  for (const key of ["mountSeconds", "dismountSeconds", "speedMultiplier", "postReach", "postInset", "minZoneWidth", "returnSpeed", "riderHeightBonus"] as const) {
    if (!pos(d[key])) errors.push(`${key} must be > 0`);
  }
  if (!(d.speedMultiplier >= 1)) errors.push("speedMultiplier must be ≥ 1");
  if (!d.sprite || !(d.sprite.widthPerHunterHeight >= 1 && d.sprite.widthPerHunterHeight <= 6) ||
    !(d.sprite.riderHipFraction > 0 && d.sprite.riderHipFraction < 1) ||
    !(d.sprite.thighShowFraction >= 0 && d.sprite.thighShowFraction < 0.5) || !(d.sprite.promptHeight > 0)) {
    errors.push("sprite needs widthPerHunterHeight 1–6, riderHipFraction 0–1, thighShowFraction 0–0.5, promptHeight > 0");
  }
  if (!d.saddles || !d.saddles.default) errors.push("saddles needs a default anchor");
  for (const [id, anchor] of Object.entries(d.saddles ?? {})) {
    if (id !== "default" && !mountProfileV153(id)) errors.push(`saddle for unknown mount ${id}`);
    if (!(anchor && anchor.x > 0 && anchor.x < 1 && anchor.y > 0 && anchor.y < 1)) errors.push(`saddle ${id} needs x and y fractions in 0..1`);
    else if ((anchor.footY !== undefined && !(anchor.footY >= 0 && anchor.footY < anchor.y && anchor.footY <= 0.3)) ||
      (anchor.scale !== undefined && !(anchor.scale >= 0.6 && anchor.scale <= 2)) ||
      (anchor.facesRight !== undefined && typeof anchor.facesRight !== "boolean")) {
      errors.push(`saddle ${id} needs footY 0–0.3 below the seat, scale 0.6–2, facesRight boolean`);
    }
  }
  const c = d.charge;
  if (!c || !["seconds", "speedMultiplier", "damage", "cooldownSeconds", "reach", "maxHits"].every((k) => pos((c as unknown as Record<string, unknown>)[k]))) {
    errors.push("charge needs positive seconds, speedMultiplier, damage, cooldownSeconds, reach, maxHits");
  } else if (c.cooldownSeconds < c.seconds) errors.push("charge cooldown must cover the charge itself");
  const conditions = MOUNT_CONDITIONS_V153 as readonly string[];
  for (const [kind, condition] of Object.entries(d.hazardConditions ?? {})) {
    if (!conditions.includes(condition) || condition === "calm") errors.push(`hazard ${kind} maps to an unknown condition`);
  }
  for (const [id, region] of Object.entries(d.regions ?? {})) {
    if (!Array.isArray(region.biomes) || region.biomes.length === 0) errors.push(`region ${id} needs biomes`);
    if (!Array.isArray(region.conditions) || region.conditions.some((v) => !conditions.includes(v) || v === "calm")) errors.push(`region ${id} has unknown conditions`);
  }
  for (const [id, sprite] of Object.entries(d.sprites ?? {})) {
    if (!mountProfileV153(id)) errors.push(`sprite for unknown mount ${id}`);
    if (!/^\/game\/mobility\/mounts\/[a-z0-9_]+(?:__3q_left)?\.(?:png|webp)$/.test(sprite)) errors.push(`sprite ${id} path is invalid`);
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Eligibility and choice
// ---------------------------------------------------------------------------

/** A recruited mount that may carry the hunter in a region hunt (same shape as the level's `mounts.rider`). */
export type HomeworldHuntRiderV1 = HuntCustomMountRiderV1;

/**
 * Recruited V153 mounts that may be ridden in a hunt: none without the riding
 * licence; otherwise BOND ≥ minBond, injury and fatigue under the V153 refusal
 * thresholds, and a known sprite. Sorted by id. Never throws.
 */
export function homeworldHuntEligibleMountsV1(
  mounts: Pick<MountsV153, "mounts"> | null | undefined,
  hasRidingLicence: boolean,
): HomeworldHuntRiderV1[] {
  if (hasRidingLicence !== true || !mounts || !Array.isArray(mounts.mounts)) return [];
  return mounts.mounts
    .filter((m) => m && typeof m.id === "string" && mountProfileV153(m.id) && T.sprites[m.id] &&
      Number.isInteger(m.bond) && m.bond >= T.minBond && m.bond <= MOUNT_BOND_MAX_V153 &&
      m.injury < MOUNT_INJURY_REFUSAL_V153 && m.fatigue < MOUNT_FATIGUE_REFUSAL_V153)
    .map((m) => ({ mountId: m.id, name: mountProfileV153(m.id)!.name, sprite: T.sprites[m.id], bond: m.bond }))
    .sort((a, b) => a.mountId.localeCompare(b.mountId));
}

/** Suitability of one rider for a region (higher is better); see the module doc. */
export function homeworldHuntMountSuitabilityV1(rider: HomeworldHuntRiderV1, regionId: string): number {
  const region = T.regions[regionId];
  const definition = mobilityDefinition(rider.mountId);
  const profile = mountProfileV153(rider.mountId);
  if (!definition || !profile) return Number.NEGATIVE_INFINITY;
  const biomes = new Set((region?.biomes ?? []).map((b) => b.toLowerCase()));
  const matches = definition.biomes.filter((b) => biomes.has(b.toLowerCase())).length;
  const troubles = (region?.conditions ?? []).filter((c) => mountReactionV153(profile, c, rider.bond, 2) !== "none").length;
  return matches * 100 - troubles * 60 + definition.stats.traversal * 2 + definition.stats.speed;
}

/**
 * The best-suited eligible mount for a region, or null (no licence, no
 * recruited mount at the bond threshold). Ties break on mount id.
 *
 * @example
 * homeworldHuntRiderForRegionV1(save.mountsV153, true, "cold-crown")?.mountId // "ice_fang" if recruited at bond ≥ 50
 */
export function homeworldHuntRiderForRegionV1(
  mounts: Pick<MountsV153, "mounts"> | null | undefined,
  hasRidingLicence: boolean,
  regionId: string,
): HomeworldHuntRiderV1 | null {
  let best: HomeworldHuntRiderV1 | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const rider of homeworldHuntEligibleMountsV1(mounts, hasRidingLicence)) {
    const score = homeworldHuntMountSuitabilityV1(rider, regionId);
    if (score > bestScore) { best = rider; bestScore = score; }
  }
  return best;
}

/** The mount zone a mountTrail segment becomes: its whole span, post `postInset` inside its west edge. */
export function homeworldHuntMountZoneV1(id: string, startX: number, width: number): HuntCustomMountZoneV1 {
  return { id, x0: startX, x1: startX + width, postX: startX + Math.min(T.postInset, width / 2) };
}

// ---------------------------------------------------------------------------
// State machine
// ---------------------------------------------------------------------------

export type HomeworldHuntMountPhaseV1 = "on-foot" | "mounting" | "mounted" | "charging" | "dismounting";
export type HomeworldHuntMountSignalV1 = "mount" | "dismount" | "charge" | "timer" | "force";
export type HomeworldHuntForcedReasonV1 = "climb" | "cloak" | "zone" | "panic";

/**
 * Explicit transition table. A signal missing for a phase is ignored.
 * `force` always lands on foot quickly: a rider already mounted goes through
 * the short `dismounting` beat, a rider still climbing on is set down at once.
 */
export const HOMEWORLD_HUNT_MOUNT_TRANSITIONS_V1: Readonly<Record<HomeworldHuntMountPhaseV1,
  Readonly<Partial<Record<HomeworldHuntMountSignalV1, HomeworldHuntMountPhaseV1>>>>> = Object.freeze({
  "on-foot": { mount: "mounting" },
  mounting: { timer: "mounted", force: "on-foot" },
  mounted: { dismount: "dismounting", charge: "charging", force: "dismounting" },
  charging: { timer: "mounted", force: "dismounting" },
  dismounting: { timer: "on-foot" },
});

/** Next phase for a signal, or null when the table forbids it. */
export function homeworldHuntMountTransitionV1(phase: HomeworldHuntMountPhaseV1, signal: HomeworldHuntMountSignalV1): HomeworldHuntMountPhaseV1 | null {
  return HOMEWORLD_HUNT_MOUNT_TRANSITIONS_V1[phase]?.[signal] ?? null;
}

export interface HomeworldHuntMountStateV1 {
  phase: HomeworldHuntMountPhaseV1;
  /** Seconds left in a timed phase (mounting, charging, dismounting). */
  timer: number;
  chargeCooldown: number;
  /** Where the riderless mount stands (world x of its centre). */
  mountX: number;
  /** Zone the mount belongs to. */
  zoneId: string;
  /** Enemy ids already struck by the current charge. */
  chargeHits: string[];
  /** Hazard conditions entered so far this hunt (V153 "repeated" exposures). */
  exposures: Partial<Record<MountConditionV153, number>>;
  /** Conditions the rider stands in now (an exposure counts on entry). */
  inside: MountConditionV153[];
  lastForced: HomeworldHuntForcedReasonV1 | null;
}

export type HomeworldHuntMountEventV1 =
  | { type: "mounting" } | { type: "mounted" } | { type: "dismounting" } | { type: "dismounted" }
  | { type: "charge-start" } | { type: "charge-end" }
  | { type: "forced-dismount"; reason: HomeworldHuntForcedReasonV1; condition?: MountConditionV153 }
  | { type: "refusal"; condition: MountConditionV153 }
  | { type: "mount-refused"; reason: "cooldown" | "refusal" | "climbing" | "cloaked" | "far"; condition?: MountConditionV153 };

export interface HomeworldHuntMountInputV1 {
  deltaSeconds: number;
  /** Interact pressed this frame (E). */
  interact: boolean;
  /** Charge pressed this frame (melee while mounted). */
  charge: boolean;
  /** Hunter body centre x. */
  hunterX: number;
  facing: -1 | 1;
  climbing: boolean;
  cloaked: boolean;
  /** World hazard kinds active under the hunter's body this frame. */
  hazardKinds: readonly string[];
}

export interface HomeworldHuntMountFrameV1 {
  state: HomeworldHuntMountStateV1;
  events: HomeworldHuntMountEventV1[];
  /** Horizontal speed multiplier for the hunter this frame (1 on foot). */
  speedMultiplier: number;
  /** Rider body height bonus this frame (0 on foot). */
  heightBonus: number;
  /** While charging: forced run direction. */
  chargeDirection: -1 | 1 | 0;
  /** A V153 refusal: the mount will not move further in this direction. */
  blockedDirection: -1 | 1 | 0;
  /** Damage to the hunter from a panic throw (0 otherwise). */
  hunterDamage: number;
}

/** Fresh state: on foot, mount waiting at its post. */
export function createHomeworldHuntMountStateV1(zone: HuntCustomMountZoneV1): HomeworldHuntMountStateV1 {
  return { phase: "on-foot", timer: 0, chargeCooldown: 0, mountX: zone.postX, zoneId: zone.id, chargeHits: [],
    exposures: {}, inside: [], lastForced: null };
}

const riding = (phase: HomeworldHuntMountPhaseV1) => phase === "mounted" || phase === "charging";

/** Standing hunter body height the saddle anchors are drawn against (HuntCanvas player height). */
const HUNTER_HEIGHT = 116;

/**
 * Collision height added while riding `mountId`: the seated rider's head above the standing
 * height (seat above ground + upper body − standing height), from the saddle anchor and scale;
 * at least 20. Unknown mount → the global `riderHeightBonus`.
 */
export function homeworldHuntRiderHeightBonusV1(mountId?: string): number {
  if (!mountId || !T.saddles[mountId]) return T.riderHeightBonus;
  const pose = homeworldHuntMountPoseV1(mountId, { baseHeight: HUNTER_HEIGHT, hunterWidth: 72, aspect: null,
    centreX: 0, groundY: 0, facing: -1 });
  // riderY is the rider's top relative to the ground line (negative = above it).
  return Math.max(20, Math.round(-pose.riderY - HUNTER_HEIGHT));
}

/** Rider body height bonus for a phase (the taller body exists from the moment the hunter is in the saddle). */
export function homeworldHuntMountHeightBonusV1(phase: HomeworldHuntMountPhaseV1, mountId?: string): number {
  return phase === "mounting" || phase === "on-foot" ? 0 : homeworldHuntRiderHeightBonusV1(mountId);
}

/**
 * Advance one frame. Pure: returns a new state (the input is not mutated).
 * Order: timers → forced dismounts (climb, cloak, zone, panic) → refusals →
 * interact (mount/dismount) → charge.
 */
export function stepHomeworldHuntMountV1(
  previous: HomeworldHuntMountStateV1,
  zone: HuntCustomMountZoneV1,
  rider: HomeworldHuntRiderV1,
  input: HomeworldHuntMountInputV1,
): HomeworldHuntMountFrameV1 {
  const state: HomeworldHuntMountStateV1 = { ...previous, chargeHits: [...previous.chargeHits],
    exposures: { ...previous.exposures }, inside: [...previous.inside] };
  const events: HomeworldHuntMountEventV1[] = [];
  const dt = Number.isFinite(input.deltaSeconds) ? Math.max(0, Math.min(0.25, input.deltaSeconds)) : 0;
  const profile = mountProfileV153(rider.mountId);
  let hunterDamage = 0;
  let blockedDirection: -1 | 1 | 0 = 0;
  const go = (signal: HomeworldHuntMountSignalV1): boolean => {
    const next = homeworldHuntMountTransitionV1(state.phase, signal);
    if (!next) return false;
    state.phase = next;
    state.timer = next === "mounting" ? T.mountSeconds : next === "dismounting" ? T.dismountSeconds
      : next === "charging" ? T.charge.seconds : 0;
    if (next === "charging") { state.chargeHits = []; state.chargeCooldown = T.charge.cooldownSeconds; }
    return true;
  };
  const force = (reason: HomeworldHuntForcedReasonV1, condition?: MountConditionV153) => {
    const was = state.phase;
    if (!go("force")) return;
    state.lastForced = reason;
    if (was === "charging") events.push({ type: "charge-end" });
    events.push(condition ? { type: "forced-dismount", reason, condition } : { type: "forced-dismount", reason });
  };

  state.chargeCooldown = Math.max(0, state.chargeCooldown - dt);
  // Timers.
  if (state.phase !== "on-foot" && state.phase !== "mounted") {
    state.timer = Math.max(0, state.timer - dt);
    if (state.timer === 0) {
      const was = state.phase;
      go("timer");
      events.push({ type: was === "mounting" ? "mounted" : was === "charging" ? "charge-end" : "dismounted" });
    }
  }
  // The riderless mount walks back to its post.
  const clampZone = (x: number) => Math.min(zone.x1, Math.max(zone.x0, x));
  if (state.phase === "on-foot") {
    const offset = zone.postX - state.mountX;
    const step = T.returnSpeed * dt;
    state.mountX = Math.abs(offset) <= step ? zone.postX : state.mountX + Math.sign(offset) * step;
  } else {
    state.mountX = clampZone(input.hunterX);
  }

  // Hazard conditions under the rider (exposures count on entry, ridden or not).
  const conditions = [...new Set(input.hazardKinds.map((k) => T.hazardConditions[k]).filter((c): c is MountConditionV153 => !!c))];
  for (const c of conditions) if (!state.inside.includes(c)) state.exposures[c] = (state.exposures[c] ?? 0) + 1;
  const entered = conditions.filter((c) => !previous.inside.includes(c));
  state.inside = conditions;

  // Forced dismounts.
  if (state.phase !== "on-foot" && state.phase !== "dismounting") {
    if (input.climbing) force("climb");
    else if (input.cloaked) force("cloak");
    else if (input.hunterX < zone.x0 || input.hunterX > zone.x1) force("zone");
    else if (profile && riding(state.phase)) {
      for (const c of conditions) {
        const reaction = mountReactionV153(profile, c, rider.bond, state.exposures[c] ?? 1);
        if (reaction === "panic" && entered.includes(c)) {
          force("panic", c);
          hunterDamage = T.panicDamage;
          break;
        }
        if (reaction === "refusal") {
          blockedDirection = input.facing;
          if (entered.includes(c)) events.push({ type: "refusal", condition: c });
        }
      }
    }
  }

  // Interact: mount at the mount, dismount anywhere.
  if (input.interact) {
    if (state.phase === "on-foot") {
      const refusing = profile ? conditions.find((c) => mountReactionV153(profile, c, rider.bond, state.exposures[c] ?? 1) !== "none") : undefined;
      if (Math.abs(input.hunterX - state.mountX) > T.postReach || input.hunterX < zone.x0 || input.hunterX > zone.x1) {
        events.push({ type: "mount-refused", reason: "far" });
      } else if (input.climbing) events.push({ type: "mount-refused", reason: "climbing" });
      else if (input.cloaked) events.push({ type: "mount-refused", reason: "cloaked" });
      else if (refusing) events.push({ type: "mount-refused", reason: "refusal", condition: refusing });
      else if (go("mount")) { state.lastForced = null; events.push({ type: "mounting" }); }
    } else if (state.phase === "mounted" && go("dismount")) {
      events.push({ type: "dismounting" });
    }
  }
  // Charge.
  if (input.charge && state.phase === "mounted") {
    if (state.chargeCooldown > 0) events.push({ type: "mount-refused", reason: "cooldown" });
    else if (go("charge")) events.push({ type: "charge-start" });
  }

  const speedMultiplier = state.phase === "mounted" ? T.speedMultiplier
    : state.phase === "charging" ? T.charge.speedMultiplier : state.phase === "on-foot" ? 1 : 0;
  return {
    state, events, speedMultiplier, heightBonus: homeworldHuntMountHeightBonusV1(state.phase, rider.mountId),
    chargeDirection: state.phase === "charging" ? input.facing : 0, blockedDirection, hunterDamage,
  };
}

export interface HomeworldHuntChargeTargetV1 { id: string; x: number; y: number; width: number; height: number }

/**
 * Targets struck by the charge this frame: overlapping the rider's body
 * extended `reach` ahead, not struck yet by this charge, up to `maxHits` per
 * charge. Returns the ids hit (nearest first) and the updated state.
 */
export function homeworldHuntChargeHitsV1(
  state: HomeworldHuntMountStateV1,
  body: { x: number; y: number; width: number; height: number; facing: -1 | 1 },
  targets: readonly HomeworldHuntChargeTargetV1[],
): { state: HomeworldHuntMountStateV1; hits: string[]; damage: number } {
  if (state.phase !== "charging") return { state, hits: [], damage: 0 };
  const left = body.facing > 0 ? body.x : body.x - T.charge.reach;
  const right = body.facing > 0 ? body.x + body.width + T.charge.reach : body.x + body.width;
  const centre = body.x + body.width / 2;
  const room = T.charge.maxHits - state.chargeHits.length;
  const hits = targets
    .filter((t) => !state.chargeHits.includes(t.id) && t.x < right && t.x + t.width > left &&
      t.y < body.y + body.height && t.y + t.height > body.y)
    .sort((a, b) => Math.abs(a.x + a.width / 2 - centre) - Math.abs(b.x + b.width / 2 - centre) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, room))
    .map((t) => t.id);
  if (hits.length === 0) return { state, hits, damage: 0 };
  return { state: { ...state, chargeHits: [...state.chargeHits, ...hits] }, hits, damage: T.charge.damage };
}

export interface HomeworldHuntMountPoseV1 {
  /** Drawn sprite size, px. */
  bodyWidth: number; bodyHeight: number;
  /** Draw the sprite with its bottom edge here (feet on the ground, shadow margin below) and mirrored when `flip`. */
  spriteBottomY: number; flip: boolean;
  /** Saddle seat in world space. */
  seatX: number; seatY: number;
  /** Where to draw the standing-height rider (top-left) so the hips sit on the saddle. */
  riderX: number; riderY: number;
  /** Clip the rider's drawing above this y: the legs hang behind the mount's near flank. */
  clipY: number;
}

/**
 * Mount sprite size and saddle seat for drawing. `saddles[mountId]` (fallback `saddles.default`)
 * gives the seat as fractions of the drawn sprite: x from the sprite's left edge in its source
 * (left-facing) orientation, y from its bottom. Mirrored when the mount faces right.
 *
 * @example
 * homeworldHuntMountPoseV1("ice_fang", { baseHeight: 116, hunterWidth: 72, aspect: 0.62, centreX: 3680, groundY: 624, facing: 1 })
 */
export function homeworldHuntMountPoseV1(mountId: string, at: {
  baseHeight: number; hunterWidth: number; aspect: number | null; centreX: number; groundY: number; facing: -1 | 1;
}): HomeworldHuntMountPoseV1 {
  const look = T.sprite;
  const saddle = T.saddles[mountId] ?? T.saddles.default;
  const bodyWidth = at.baseHeight * look.widthPerHunterHeight * (saddle.scale ?? 1);
  const bodyHeight = bodyWidth * (at.aspect && at.aspect > 0 ? at.aspect : 2 / 3);
  // Mirror the source when it faces away from the travel direction.
  const flip = saddle.facesRight ? at.facing === -1 : at.facing === 1;
  const spriteBottomY = at.groundY + (saddle.footY ?? 0) * bodyHeight;
  const seatX = at.centreX + (flip ? -1 : 1) * (saddle.x - 0.5) * bodyWidth;
  const seatY = spriteBottomY - saddle.y * bodyHeight;
  return {
    bodyWidth, bodyHeight, spriteBottomY, flip, seatX, seatY,
    riderX: seatX - at.hunterWidth / 2,
    riderY: seatY - look.riderHipFraction * at.baseHeight,
    clipY: seatY + look.thighShowFraction * at.baseHeight,
  };
}

/** Zone that contains x (inclusive), or null. */
export function homeworldHuntMountZoneAtV1(zones: readonly HuntCustomMountZoneV1[], x: number): HuntCustomMountZoneV1 | null {
  return zones.find((zone) => x >= zone.x0 && x <= zone.x1) ?? null;
}

/** French line for a mount event, for the hunt announcer. */
export function homeworldHuntMountMessageV1(event: HomeworldHuntMountEventV1, rider: HomeworldHuntRiderV1): string | null {
  const conditionLabel: Partial<Record<MountConditionV153, string>> = {
    fire: "le feu", toxic: "l’air toxique", explosions: "les décharges", "intense-light": "la lumière vive", enclosed: "l’espace clos",
  };
  switch (event.type) {
    case "mounting": return `Tu montes ${rider.name}.`;
    case "mounted": return `${rider.name} : en selle. [Mêlée] charge, [E] pied à terre.`;
    case "dismounted": return null;
    case "dismounting": return `Pied à terre : ${rider.name} regagne son poste.`;
    case "charge-start": return `${rider.name} charge !`;
    case "charge-end": return null;
    case "forced-dismount":
      return event.reason === "climb" ? `Tu quittes la selle pour grimper : ${rider.name} regagne son poste.`
        : event.reason === "cloak" ? `${rider.name} ne supporte pas le camouflage : pied à terre.`
        : event.reason === "zone" ? `${rider.name} ne va pas plus loin : fin de la piste montée.`
        : `${rider.name} panique (${conditionLabel[event.condition!] ?? "danger"}) et te désarçonne.`;
    case "refusal": return `${rider.name} refuse d’avancer dans ${conditionLabel[event.condition] ?? "ce danger"}.`;
    case "mount-refused":
      return event.reason === "cooldown" ? `${rider.name} reprend son souffle avant une nouvelle charge.`
        : event.reason === "far" ? null
        : event.reason === "refusal" ? `${rider.name} refuse d’être monté ici (${conditionLabel[event.condition!] ?? "danger"}).`
        : event.reason === "climbing" ? "Descends d’abord de la paroi." : "Désactive le camouflage pour monter.";
  }
}
