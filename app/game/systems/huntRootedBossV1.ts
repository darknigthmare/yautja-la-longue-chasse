/**
 * Rooted boss of a hosted hunt level (V1): a body fixed to the floor, facing left, drawn
 * with one full image per state. It never walks, is never pushed and never turns.
 * It adapts the loop of « Le Berceau enfoui » (buriedCradle.ts): a warned breath along the
 * floor, a warned bite at close range, a recoil, and an opening where strikes count.
 *
 * Transition table:
 * rest → warn (breath, or bite when the hunter is close) → strike → open (after a breath)
 * or recoil (after a bite) → rest. No strike is ever reached without its warning.
 *
 * Pure: no Canvas, clock or `Math.random`. Drawing lives in `huntRootedBossArtV1.ts`.
 */

export const HUNT_ROOTED_BOSS_PHASES_V1 = ["rest", "warn", "strike", "recoil", "open"] as const;
export type HuntRootedBossPhaseV1 = (typeof HUNT_ROOTED_BOSS_PHASES_V1)[number];
export type HuntRootedBossAttackIdV1 = "breath" | "bite";

/** Every image shares one frame, so a change of state never moves the body. */
export const HUNT_ROOTED_BOSS_POSES_V1 = [
  "rest", "breathWarn", "breath", "biteWarn", "bite", "recoil", "open", "agony", "dead", "harvested",
] as const;
export type HuntRootedBossPoseV1 = (typeof HUNT_ROOTED_BOSS_POSES_V1)[number];

export interface HuntRootedBossAttackV1 {
  /** Reach to the left of the mouth, px. */
  range: number;
  /** Top of the danger above the floor, px. A hunter whose feet are higher is safe. */
  height: number;
  damage: number;
  warnSeconds: number;
  strikeSeconds: number;
}

export interface HuntRootedBossV1 {
  /** Identity of the body for blood, visions and the hunt report. */
  speciesId: string;
  /** Hit body in world px; its feet are on the floor. */
  x: number;
  width: number;
  height: number;
  /** Mouth: world x and height above the floor. */
  mouthX: number;
  mouthHeight: number;
  /** The hunter wakes it from this distance to the mouth. */
  sightRange: number;
  restSeconds: number;
  recoilSeconds: number;
  openSeconds: number;
  agonySeconds: number;
  breath: HuntRootedBossAttackV1;
  bite: HuntRootedBossAttackV1;
  /** Damage scale per phase; only `open` exceeds 1. */
  vulnerability: Readonly<Record<HuntRootedBossPhaseV1, number>>;
  art: {
    /** Image frame, and the pixel of that frame standing at (x, floor). */
    frameWidth: number; frameHeight: number; baseX: number; baseY: number; scale: number;
    images: Readonly<Record<HuntRootedBossPoseV1, string>>;
    /** Jet drawn from the mouth over the breath's reach; its tip is on the right of the image. */
    breathJet: string;
  };
  /** French lines said when it warns and when it opens. */
  lines: { breath: string; bite: string; open: string };
}

export interface HuntRootedBossStateV1 {
  phase: HuntRootedBossPhaseV1;
  attack: HuntRootedBossAttackIdV1 | null;
  seconds: number;
  /** The current strike has already landed (one hit per strike). */
  struck: boolean;
  /** The hunter has been seen once. */
  awake: boolean;
}
export type HuntRootedBossEventV1 = "awake" | "warn-breath" | "warn-bite" | "strike" | "open";

export function createHuntRootedBossStateV1(): HuntRootedBossStateV1 {
  return { phase: "rest", attack: null, seconds: 0, struck: false, awake: false };
}

const phaseSeconds = (boss: HuntRootedBossV1, state: HuntRootedBossStateV1): number => {
  switch (state.phase) {
    case "rest": return boss.restSeconds;
    case "warn": return boss[state.attack ?? "breath"].warnSeconds;
    case "strike": return boss[state.attack ?? "breath"].strikeSeconds;
    case "recoil": return boss.recoilSeconds;
    case "open": return boss.openSeconds;
  }
};

/** Seconds of warning left before the strike; 0 outside a warning. */
export function huntRootedBossWarningV1(boss: HuntRootedBossV1, state: HuntRootedBossStateV1): number {
  return state.phase === "warn" ? Math.max(0, phaseSeconds(boss, state) - state.seconds) : 0;
}

/**
 * Advance the boss by one step.
 *
 * @example
 * const { state, events } = stepHuntRootedBossV1(previous, level.rootedBoss!, { deltaSeconds: 1 / 60, hunterX: 5200 });
 */
export function stepHuntRootedBossV1(previous: HuntRootedBossStateV1, boss: HuntRootedBossV1,
  input: { deltaSeconds: number; hunterX: number },
): { state: HuntRootedBossStateV1; events: HuntRootedBossEventV1[] } {
  const delta = Number.isFinite(input.deltaSeconds) ? Math.max(0, input.deltaSeconds) : 0;
  const events: HuntRootedBossEventV1[] = [];
  const distance = boss.mouthX - input.hunterX;
  const seen = distance <= boss.sightRange;
  let state: HuntRootedBossStateV1 = { ...previous, seconds: previous.seconds + delta };
  if (seen && !state.awake) { state = { ...state, awake: true, seconds: 0 }; events.push("awake"); }
  if (state.seconds < phaseSeconds(boss, state)) return { state, events };
  const enter = (phase: HuntRootedBossPhaseV1, attack: HuntRootedBossAttackIdV1 | null) => {
    state = { ...state, phase, attack, seconds: 0, struck: false };
  };
  if (state.phase === "rest") {
    if (seen) {
      const attack = distance <= boss.bite.range ? "bite" : "breath";
      enter("warn", attack);
      events.push(attack === "bite" ? "warn-bite" : "warn-breath");
    }
  } else if (state.phase === "warn") {
    enter("strike", state.attack);
    events.push("strike");
  } else if (state.phase === "strike") {
    if (state.attack === "bite") enter("recoil", null);
    else { enter("open", null); events.push("open"); }
  } else enter("rest", null);
  return { state, events };
}

/** Ground covered by an attack: from its reach up to the middle of the body. */
export function huntRootedBossZoneV1(boss: HuntRootedBossV1, attack: HuntRootedBossAttackIdV1,
  floorY: number): { x: number; y: number; width: number; height: number } {
  const x = boss.mouthX - boss[attack].range;
  return { x, y: floorY - boss[attack].height, width: boss.x + boss.width / 2 - x, height: boss[attack].height };
}

/** Living, it fills the passage: furthest right x the hunter's right edge may reach. */
export function huntRootedBossHoldXV1(boss: HuntRootedBossV1): number {
  return boss.x + boss.width * 0.45;
}

export function huntRootedBossPoseV1(boss: HuntRootedBossV1, state: HuntRootedBossStateV1,
  deadSeconds: number | null, harvested: boolean): HuntRootedBossPoseV1 {
  if (deadSeconds !== null) return harvested ? "harvested" : deadSeconds < boss.agonySeconds ? "agony" : "dead";
  if (state.phase === "warn") return state.attack === "bite" ? "biteWarn" : "breathWarn";
  if (state.phase === "strike") return state.attack === "bite" ? "bite" : "breath";
  return state.phase;
}

/** Every image the runtime must load before the hunt starts. */
export function huntRootedBossImagesV1(boss: HuntRootedBossV1): string[] {
  return [...new Set([...HUNT_ROOTED_BOSS_POSES_V1.map((pose) => boss.art.images[pose]), boss.art.breathJet])];
}

const finite = (value: unknown, min: number, max: number): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const IMAGE = /^\/game\/[A-Za-z0-9][A-Za-z0-9/_-]*\.(?:png|webp)$/;

/** Human-readable errors of an untrusted `rootedBoss`; empty when it may be hosted. Never throws. */
export function validateHuntRootedBossV1(value: unknown,
  world: { floorY: number; bossArena: { x: number; width: number } }): string[] {
  const errors: string[] = [];
  try {
    const boss = value as HuntRootedBossV1, arena = world.bossArena;
    if (!/^[a-z0-9-]{1,64}$/.test(boss.speciesId)) errors.push("rootedBoss speciesId must be kebab-case");
    if (!finite(boss.width, 60, 900) || !finite(boss.height, 60, 600) || !finite(boss.x, arena.x, arena.x + arena.width - boss.width)) {
      errors.push("rootedBoss body must stand inside the boss arena");
    }
    if (!finite(boss.mouthX, boss.x, boss.x + boss.width) || !finite(boss.mouthHeight, 10, boss.height)) errors.push("rootedBoss mouth must be on the body");
    if (![boss.restSeconds, boss.recoilSeconds, boss.openSeconds].every((n) => finite(n, 0.3, 20)) || !finite(boss.agonySeconds, 0, 10) ||
      !finite(boss.sightRange, 200, 1600)) errors.push("rootedBoss durations or sightRange are out of range");
    for (const id of ["breath", "bite"] as const) {
      const attack = boss[id];
      // An unwarned or unavoidable strike is refused: at least half a second of warning.
      if (!finite(attack.warnSeconds, 0.5, 5) || !finite(attack.strikeSeconds, 0.05, 5) || !finite(attack.range, 40, 1200) ||
        !finite(attack.height, 20, 400) || !finite(attack.damage, 0, 200)) errors.push(`rootedBoss ${id} is out of range`);
    }
    if (!(boss.bite.range < boss.breath.range && boss.breath.range <= boss.sightRange)) errors.push("rootedBoss ranges must grow from bite to breath to sight");
    if (!HUNT_ROOTED_BOSS_PHASES_V1.every((phase) => finite(boss.vulnerability[phase], 0, 3)) || !(boss.vulnerability.open > 1)) {
      errors.push("rootedBoss needs a vulnerability per phase, above 1 when open");
    }
    const art = boss.art;
    if (![art.frameWidth, art.frameHeight, art.baseX, art.baseY].every((n) => finite(n, 1, 8192)) || !finite(art.scale, 0.05, 4) ||
      !huntRootedBossImagesV1(boss).every((src) => IMAGE.test(src))) errors.push("rootedBoss art needs one frame, a scale and /game/ images");
    if (![boss.lines.breath, boss.lines.bite, boss.lines.open].every((line) => typeof line === "string" && line.trim().length > 0 && line.length <= 160)) {
      errors.push("rootedBoss lines must be 1 to 160 characters");
    }
  } catch {
    errors.push("rootedBoss is not readable");
  }
  return errors;
}
