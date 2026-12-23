/**
 * Comportements propres aux boss des chasses 4 à 8 (bible, « Comblement »
 * de R2-M024.4 à .8). Pas purs, branchés par `BossMechanicInput.signature`.
 *
 * `huntSystems.ts` only knows this module through types: the host injects
 * `stepExpansionBossSignatureV1`, so a boss stepped without it is unchanged.
 */
import data from "../data/huntCourseV1.json";
import {
  huntDangerDeltaV1, huntDangerPhaseV1, huntDangerTouchesV1, huntNumberInV1, huntRecordHasKeysV1,
  type HuntCourseEventV1, type HuntCourseMissionV1, type HuntDangerHitV1, type HuntDangerZoneV1,
} from "./huntCourseV1";

const TUNING = data.boss;
const HYDRA = TUNING["swamp-hydra"];
const SANDMAW = TUNING["desert-sandmaw"];
const LEVIATHAN = TUNING["ocean-leviathan"];
const HIVE = TUNING["fungal-hivemind"];
const GUARDIAN = TUNING["ruins-ancient-guardian"];

type ActionKind = "ambush" | "ridge" | "erupt" | "leap" | "echo";
type LingeringKind = "bile" | "lightning" | "bloom";

interface SignatureAction { kind: ActionKind; x: number; y: number; toX: number; age: number; hit: boolean }
interface LingeringZone { kind: LingeringKind; id: string; x: number; y: number; width: number; age: number; hit: boolean }

/** Additive, serializable part of `ExpansionBossState`. */
export interface ExpansionBossSignatureStateV1 {
  version: 1;
  missionId: HuntCourseMissionV1;
  cooldown: number;
  stillSeconds: number;
  /** Last vibration carried by the sand; the Sandmaw knows nothing else. */
  heardX: number | null;
  action: SignatureAction | null;
  zones: LingeringZone[];
  /** Support of the last landing, and whether the hunter has left it since. */
  supportId: string | null;
  airborne: boolean;
  veilClock: number;
  weapon: string | null;
  strikes: number;
  resisted: string | null;
  resistSeconds: number;
}

export interface ExpansionBossSupportV1 { readonly id: string; readonly x: number; readonly y: number; readonly width: number }

/** What the host observes; nothing here predicts a future input. */
export interface ExpansionBossSignatureFactsV1 {
  readonly floorY: number;
  readonly arena: { readonly x: number; readonly width: number };
  readonly boss: { readonly x: number; readonly width: number };
  readonly player: { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly velocityX: number };
  readonly playerInWater: boolean;
  readonly playerOnSand: boolean;
  readonly lineOfSight: boolean;
  /** Ledge under the feet, `"floor"`, or null in the air. */
  readonly support: ExpansionBossSupportV1 | "floor" | null;
  /** An attack is already being telegraphed. */
  readonly busy: boolean;
  /** Netted or staggered: the body starts nothing and does not move. */
  readonly immobilized: boolean;
}

export interface ExpansionBossSignatureInputV1 extends ExpansionBossSignatureFactsV1 {
  readonly missionId: HuntCourseMissionV1;
  readonly deltaSeconds: number;
  readonly phaseIndex: number;
  readonly enteredPhase: boolean;
  readonly attackId: string | null;
  readonly pursuingDecoy: boolean;
}

export interface ExpansionBossSignatureFrameV1 {
  readonly zones: readonly HuntDangerZoneV1[];
  readonly hits: readonly HuntDangerHitV1[];
  readonly damagePerSecond: number;
  readonly events: readonly HuntCourseEventV1[];
  /** Body placed by the signature this step; `lift` is the height above the floor. */
  readonly body: { readonly x: number; readonly lift: number; readonly buried: boolean } | null;
  /** The signature replaces the ordinary attack and movement of this step. */
  readonly takesAttack: boolean;
  /** Point the boss believes in, when it differs from the hunter. */
  readonly aimX: number | null;
  /** 0 to 1. Drawn below every telegraph. */
  readonly veil: number;
}

export interface ExpansionBossSignatureStepV1 {
  readonly state: ExpansionBossSignatureStateV1;
  readonly frame: ExpansionBossSignatureFrameV1;
}

/** Injected into `stepBossMechanics`. */
export type ExpansionBossSignatureStepperV1 = (
  previous: ExpansionBossSignatureStateV1 | undefined, input: ExpansionBossSignatureInputV1,
) => ExpansionBossSignatureStepV1;

const LINGERING = {
  bile: { ...HYDRA.bile, damage: 0 },
  lightning: { ...LEVIATHAN.lightning, damagePerSecond: 0, maximum: 1 },
  bloom: { ...HIVE.bloom, damage: 0 },
} as const;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const center = (body: { readonly x: number; readonly width: number }) => body.x + body.width / 2;

/** Fresh signature memory for one boss fight. */
export function createExpansionBossSignatureV1(missionId: HuntCourseMissionV1): ExpansionBossSignatureStateV1 {
  return { version: 1, missionId, cooldown: 0, stillSeconds: 0, heardX: null, action: null, zones: [], supportId: null,
    airborne: false, veilClock: 0, weapon: null, strikes: 0, resisted: null, resistSeconds: 0 };
}

/** Deep copy for checkpoints. */
export function cloneExpansionBossSignatureV1(state: ExpansionBossSignatureStateV1): ExpansionBossSignatureStateV1 {
  return JSON.parse(JSON.stringify(state)) as ExpansionBossSignatureStateV1;
}

/**
 * Call when an attack really leaves the boss. The acid leaves a pool where it
 * was aimed; the last-phase sonar charges the metal ledge nearest the hunter.
 */
export function registerExpansionBossAttackV1(
  state: ExpansionBossSignatureStateV1,
  attack: { readonly id: string; readonly phaseIndex: number; readonly targetX: number; readonly targetY: number; readonly floorY: number;
    readonly metal: readonly ExpansionBossSupportV1[] },
): { state: ExpansionBossSignatureStateV1; events: HuntCourseEventV1[] } {
  if (state.missionId === "swamp-hydra" && attack.id === HYDRA.bile.attackId) {
    const pool: LingeringZone = { kind: "bile", id: "bile", x: attack.targetX - HYDRA.bile.width / 2, y: attack.targetY,
      width: HYDRA.bile.width, age: 0, hit: false };
    return { state: { ...state, zones: [...state.zones, pool].slice(-HYDRA.bile.maximum) }, events: [] };
  }
  if (state.missionId === "ocean-leviathan" && attack.id === LEVIATHAN.lightning.attackId &&
      attack.phaseIndex >= LEVIATHAN.lightning.phase && attack.metal.length > 0) {
    const ledge = attack.metal.reduce((best, entry) =>
      Math.abs(center(entry) - attack.targetX) < Math.abs(center(best) - attack.targetX) ? entry : best);
    const strike: LingeringZone = { kind: "lightning", id: ledge.id, x: ledge.x, y: ledge.y, width: ledge.width, age: 0, hit: false };
    return { state: { ...state, zones: [strike] }, events: [{ id: "lightning", text: LEVIATHAN.text.lightning }] };
  }
  return { state, events: [] };
}

/** Damage multiplier the Guardian grants to this weapon right now. */
export function expansionBossResistanceV1(state: ExpansionBossSignatureStateV1 | undefined, weapon: string): number {
  return state?.missionId === "ruins-ancient-guardian" && state.resistSeconds > 0 && state.resisted === weapon
    ? GUARDIAN.counter.damageMultiplier : 1;
}

/** Call once per weapon contact on the boss: the third in a row is read. */
export function registerExpansionBossHitV1(
  state: ExpansionBossSignatureStateV1, weapon: string,
): { state: ExpansionBossSignatureStateV1; events: HuntCourseEventV1[] } {
  if (state.missionId !== "ruins-ancient-guardian" || !weapon) return { state, events: [] };
  // While a weapon is countered its own strikes do not renew the penalty.
  if (state.resistSeconds > 0 && state.resisted === weapon) return { state, events: [] };
  const strikes = state.weapon === weapon ? state.strikes + 1 : 1;
  if (strikes < GUARDIAN.counter.strikes) return { state: { ...state, weapon, strikes }, events: [] };
  return {
    state: { ...state, weapon: null, strikes: 0, resisted: weapon, resistSeconds: GUARDIAN.counter.seconds },
    events: [{ id: "counter", text: GUARDIAN.text.counter }],
  };
}

const ACTION_TIMING = {
  ambush: HYDRA.ambush,
  erupt: SANDMAW.ridge,
  leap: { ...LEVIATHAN.leap, warnSeconds: LEVIATHAN.leap.warnSeconds + LEVIATHAN.leap.flightSeconds },
  echo: GUARDIAN.echo,
} as const;

/** One behaviour may start: the body is free and nothing else is announced. */
const mayStart = (state: ExpansionBossSignatureStateV1, input: ExpansionBossSignatureInputV1) =>
  !state.action && !input.busy && !input.immobilized && !input.pursuingDecoy;

/** Advance the signature behaviours of an expansion boss by one step. */
export const stepExpansionBossSignatureV1: ExpansionBossSignatureStepperV1 = (previous, input) => {
  const delta = huntDangerDeltaV1(input.deltaSeconds);
  const state: ExpansionBossSignatureStateV1 = previous?.missionId === input.missionId
    ? { ...previous, zones: [...previous.zones] } : createExpansionBossSignatureV1(input.missionId);
  const events: HuntCourseEventV1[] = [];
  const zones: HuntDangerZoneV1[] = [];
  const hits: HuntDangerHitV1[] = [];
  const playerX = center(input.player), feetY = input.player.y + input.player.height, bossX = center(input.boss);
  let damagePerSecond = 0, veil = 0;
  let aimX: number | null = null;
  let body: ExpansionBossSignatureFrameV1["body"] = null;
  let takesAttack = false;
  state.cooldown = Math.max(0, state.cooldown - delta);

  // Actions advance before a new one may open: its first frame is always a warning.
  if (state.action && !input.immobilized) state.action = { ...state.action, age: state.action.age + delta };
  state.zones = state.zones.map((zone) => ({ ...zone, age: zone.age + delta }));

  switch (input.missionId) {
    case "swamp-hydra": {
      const still = input.playerInWater && Math.abs(input.player.velocityX) <= HYDRA.ambush.stillSpeed;
      state.stillSeconds = still ? Math.min(HYDRA.ambush.stillSeconds, state.stillSeconds + delta) : 0;
      if (state.stillSeconds >= HYDRA.ambush.stillSeconds && state.cooldown <= 0 && mayStart(state, input)) {
        state.action = { kind: "ambush", x: playerX, y: input.floorY, toX: playerX, age: 0, hit: false };
        state.stillSeconds = 0;
        state.cooldown = HYDRA.ambush.cooldownSeconds;
        events.push({ id: "ambush", text: HYDRA.text.ambush });
      }
      break;
    }
    case "desert-sandmaw": {
      if (input.playerOnSand && Math.abs(input.player.velocityX) >= SANDMAW.ridge.runSpeed) state.heardX = playerX;
      // On stone she keeps striking the last place that sang.
      else if (!input.playerOnSand && state.heardX !== null) aimX = state.heardX;
      const wanted = input.enteredPhase && input.phaseIndex > 1 ||
        input.phaseIndex > 1 && state.cooldown <= 0 && Math.abs(playerX - bossX) >= SANDMAW.ridge.minimumDistance;
      if (wanted && state.heardX !== null && !state.action && !input.immobilized && !input.pursuingDecoy && (!input.busy || input.enteredPhase)) {
        state.action = { kind: "ridge", x: bossX, y: input.floorY, toX: state.heardX, age: 0, hit: false };
        state.cooldown = SANDMAW.ridge.cooldownSeconds;
        events.push({ id: "ridge", text: SANDMAW.text.ridge });
      }
      if (state.action?.kind === "ridge") {
        const toX = state.heardX ?? state.action.toX;
        const travel = input.immobilized ? 0 : SANDMAW.ridge.speed * delta;
        const x = clamp(state.action.x + clamp(toX - state.action.x, -travel, travel),
          input.arena.x + input.boss.width / 2, input.arena.x + input.arena.width - input.boss.width / 2);
        state.action = { ...state.action, x, toX };
        if (Math.abs(toX - x) <= SANDMAW.ridge.arriveDistance || state.action.age >= SANDMAW.ridge.maximumSeconds) {
          state.action = { kind: "erupt", x, y: input.floorY, toX: x, age: 0, hit: false };
          events.push({ id: "erupt", text: SANDMAW.text.erupt });
        }
      }
      break;
    }
    case "ocean-leviathan":
      if (input.attackId === LEVIATHAN.leap.attackId && mayStart(state, input)) {
        const pits = LEVIATHAN.leap.pits.map((ratio) => input.arena.x + input.arena.width * ratio);
        // From the pit beside him to the other one, across the arena.
        const toX = Math.abs(pits[0] - bossX) > Math.abs(pits[1] - bossX) ? pits[0] : pits[1];
        state.action = { kind: "leap", x: bossX, y: input.floorY, toX, age: 0, hit: false };
        events.push({ id: "leap", text: LEVIATHAN.text.leap });
      }
      break;
    case "fungal-hivemind": {
      if (input.support === null) state.airborne = true;
      else {
        const id = input.support === "floor" ? "floor" : input.support.id;
        const landed = state.airborne || state.supportId !== id;
        // The floor is never remembered: one safe support always remains.
        if (landed && input.support !== "floor" && state.supportId === id && state.cooldown <= 0 &&
            !input.immobilized && !state.zones.some((zone) => zone.id === id)) {
          state.zones = [...state.zones, { kind: "bloom" as const, id, x: input.support.x, y: input.support.y,
            width: input.support.width, age: 0, hit: false }].slice(-HIVE.bloom.maximum);
          state.cooldown = HIVE.bloom.cooldownSeconds;
          events.push({ id: "bloom", text: HIVE.text.bloom });
        }
        state.supportId = id;
        state.airborne = false;
      }
      if (input.phaseIndex >= HIVE.veil.phase) {
        const { clearSeconds, rampSeconds, holdSeconds, opacity } = HIVE.veil;
        const before = state.veilClock;
        state.veilClock = (before + delta) % (clearSeconds + rampSeconds * 2 + holdSeconds);
        if (before < clearSeconds && state.veilClock >= clearSeconds) events.push({ id: "veil", text: HIVE.text.veil });
        const inside = state.veilClock - clearSeconds;
        veil = opacity * clamp(Math.min(inside, rampSeconds * 2 + holdSeconds - inside) / rampSeconds, 0, 1);
      } else state.veilClock = 0;
      break;
    }
    case "ruins-ancient-guardian":
      if (state.resistSeconds > 0) {
        state.resistSeconds = Math.max(0, state.resistSeconds - delta);
        if (state.resistSeconds <= 0) { state.resisted = null; events.push({ id: "counter-clear", text: GUARDIAN.text.clear }); }
      }
      if (input.phaseIndex >= GUARDIAN.echo.phase && input.lineOfSight && state.cooldown <= 0 && mayStart(state, input)) {
        // Only the height he sees now: moving after the warning is always enough.
        state.action = { kind: "echo", x: playerX, y: feetY - input.player.height / 2, toX: playerX, age: 0, hit: false };
        state.cooldown = GUARDIAN.echo.cooldownSeconds;
        events.push({ id: "echo", text: GUARDIAN.text.echo });
      }
      break;
  }

  const action = state.action;
  if (action) {
    takesAttack = true;
    if (action.kind === "ridge") {
      body = { x: action.x, lift: 0, buried: true };
      zones.push({ id: "ridge", kind: "ridge", x: action.x - 70, y: input.floorY - 26, width: 140, height: 26,
        phase: "telegraph", progress: clamp(action.age / SANDMAW.ridge.maximumSeconds, 0, 1) });
    } else {
      const timing = ACTION_TIMING[action.kind];
      const phase = huntDangerPhaseV1(action.age, timing.warnSeconds, timing.activeSeconds);
      if (action.kind === "leap") {
        const flight = clamp((action.age - LEVIATHAN.leap.warnSeconds) / LEVIATHAN.leap.flightSeconds, 0, 1);
        body = { x: action.x + (action.toX - action.x) * flight, lift: Math.sin(flight * Math.PI) * LEVIATHAN.leap.lift, buried: false };
      } else if (action.kind === "ambush") {
        if (phase?.phase === "active") body = { x: action.x, lift: 0, buried: false };
      } else if (action.kind === "erupt") body = { x: action.x, lift: 0, buried: phase?.phase === "telegraph" };
      if (!phase) state.action = null;
      else {
        const zone: HuntDangerZoneV1 = { id: action.kind, kind: action.kind, x: action.toX - timing.width / 2,
          y: action.kind === "echo" ? action.y - timing.height / 2 : action.y - timing.height, width: timing.width, height: timing.height, ...phase };
        zones.push(zone);
        if (phase.phase === "active" && !action.hit && huntDangerTouchesV1(zone, input.player)) {
          hits.push({ id: action.kind, damage: timing.damage, pushX: 0 });
          state.action = { ...action, hit: true };
        }
      }
    }
  }

  state.zones = state.zones.filter((entry) => {
    const timing = LINGERING[entry.kind];
    const phase = huntDangerPhaseV1(entry.age, timing.warnSeconds, timing.activeSeconds);
    if (!phase) return false;
    const zone: HuntDangerZoneV1 = { id: `${entry.kind}:${entry.id}`, kind: entry.kind, x: entry.x, y: entry.y - timing.height,
      width: entry.width, height: timing.height, ...phase };
    zones.push(zone);
    if (phase.phase === "active" && huntDangerTouchesV1(zone, input.player)) {
      damagePerSecond += timing.damagePerSecond;
      if (timing.damage > 0 && !entry.hit) { hits.push({ id: zone.id, damage: timing.damage, pushX: 0 }); entry.hit = true; }
    }
    return true;
  });

  return { state, frame: { zones, hits, damagePerSecond, events, body, takesAttack, aimX, veil } };
};

const LIMIT = 100_000;
const shortText = (value: unknown) => value === null || typeof value === "string" && value.length > 0 && value.length <= 120;
const ACTIONS: Readonly<Record<HuntCourseMissionV1, readonly string[]>> = {
  "swamp-hydra": ["ambush"], "desert-sandmaw": ["ridge", "erupt"], "ocean-leviathan": ["leap"], "fungal-hivemind": [],
  "ruins-ancient-guardian": ["echo"],
};
const ZONES: Readonly<Record<HuntCourseMissionV1, string | null>> = {
  "swamp-hydra": "bile", "desert-sandmaw": null, "ocean-leviathan": "lightning", "fungal-hivemind": "bloom", "ruins-ancient-guardian": null,
};

/** Strict validation of a saved signature for the boss being resumed. */
export function isExpansionBossSignatureV1(value: unknown, missionId: string): value is ExpansionBossSignatureStateV1 {
  if (!Object.hasOwn(ACTIONS, missionId) ||
      !huntRecordHasKeysV1(value, Object.keys(createExpansionBossSignatureV1(missionId as HuntCourseMissionV1)))) return false;
  const mission = missionId as HuntCourseMissionV1;
  const action = value.action;
  const near = (entry: unknown) => huntNumberInV1(entry, -LIMIT, LIMIT);
  return value.version === 1 && value.missionId === mission && huntNumberInV1(value.cooldown, 0, 60) &&
    huntNumberInV1(value.stillSeconds, 0, HYDRA.ambush.stillSeconds) && (value.heardX === null || near(value.heardX)) &&
    (action === null || huntRecordHasKeysV1(action, ["kind", "x", "y", "toX", "age", "hit"]) &&
      ACTIONS[mission].includes(action.kind as string) && near(action.x) && near(action.y) && near(action.toX) &&
      huntNumberInV1(action.age, 0, 10) && typeof action.hit === "boolean") &&
    Array.isArray(value.zones) && value.zones.length <= 2 && value.zones.every((zone) =>
      huntRecordHasKeysV1(zone, ["kind", "id", "x", "y", "width", "age", "hit"]) && zone.kind === ZONES[mission] &&
      typeof zone.id === "string" && shortText(zone.id) && near(zone.x) && near(zone.y) && huntNumberInV1(zone.width, 1, LIMIT) &&
      huntNumberInV1(zone.age, 0, 10) && typeof zone.hit === "boolean") &&
    shortText(value.supportId) && typeof value.airborne === "boolean" && huntNumberInV1(value.veilClock, 0, 60) &&
    shortText(value.weapon) && Number.isInteger(value.strikes) && huntNumberInV1(value.strikes, 0, GUARDIAN.counter.strikes - 1) &&
    shortText(value.resisted) && huntNumberInV1(value.resistSeconds, 0, GUARDIAN.counter.seconds) &&
    (value.resisted === null) === (value.resistSeconds === 0);
}
