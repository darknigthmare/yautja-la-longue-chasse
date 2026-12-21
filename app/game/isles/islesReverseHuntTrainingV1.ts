/**
 * The Isles · lot AF (Story ISLES-LOT-AF): I-IA-15, the Yautja of the Chasse inversée played by the AI (training, for the
 * human side). ISLES_PRODUCTION_COMPLETE § 10: « Yautja de Chasse inversée en IA — mode entraînement côté humain ».
 *
 * The engine of the Chasse inversée (islesReverseHuntV1) moves the hunter from the inputs of a player. This module is a
 * player made of rules: at every step it reads the match and answers with the same `ReverseHuntInputV1` a keyboard would
 * give. It adds no damage, no speed and no rule: what it does, a player can do.
 *
 * What it knows: the humans within `senseMeters` of its level (its mask), the mast and the places where the pieces may lie
 * (landmarks of the island). The code is not a setting: it never strikes nor fires when the human the engine would hit is
 * surrendered, unarmed or already down (a human down keeps his trophy).
 *
 * Pure and deterministic: no randomness of its own, the memory is returned, never kept here.
 */
import trainingJson from "../data/islesReverseHuntTrainingV1.json";
import {heightAtV1, tileAtV1, tileCenterV1, type IslesMapV1} from "./islesMapV1";
import {NO_MOVE_INPUT_V1} from "./islesMovementV1";
import {findPathV1, nearestWalkableV1} from "./islesPathV1";
import {lineOfSightV1, stepReverseHuntV1, type ReverseHumanV1, type ReverseHuntInputV1, type ReverseHuntRulesV1, type ReverseHuntStateV1, type ReverseTuningV1} from "./islesReverseHuntV1";

/** One level of the training hunter (see the note of the data). */
export interface ReverseTrainingLevelV1 {
  name: string; senseMeters: number; reactionSeconds: number; cloak: boolean; plasma: boolean; plasmaMinMeters: number;
  retreatBelow: number; retreatSeconds: number; retreatAgainSeconds: number; trophy: boolean; trophyClearMeters: number; duel: boolean; selfDestruct: boolean;
  /** Lot AK. Distance of its target where it drops the cloak to strike (absent: twice the reach of the blades, as before). */
  uncloakMeters?: number;
  /** Lot AK. Whether its round of the landmarks starts at the mast, where the team stands at the start (absent: yes, as before). */
  mastFirst?: boolean;
  /** Lot AK. Other armed humans it accepts within `packMeters` of its target to engage; above, it holds off cloaked for
   * `patienceSeconds` at most, then engages anyway (absent: it never waits, as before). */
  packMax?: number; packMeters?: number; patienceSeconds?: number;
  /** Lot AK. Share of its life above which it accepts a duel (absent: always, as before). */
  duelAbove?: number;
  /** Lot AR. Seconds it breaks contact after a human of the team falls (down or dead), before it picks a new target: it takes
   * the trophy if the place is clear, then withdraws and goes round the landmarks. Absent or 0: it chains its targets, as before.
   * Set only by the overlay of a training match (`match.levels`), never in `levels`. */
  restSeconds?: number;
}

/**
 * Lot AR (Story ISLES-LOT-AR): the values of a training match, apart from the shared engine values of islesReverseHuntV1.json
 * (which also serve the multiplayer and are never changed here). Applied only while a training match is played
 * (reverseTrainingMatchRulesV1, reverseTrainingMatchLevelV1). Doc: docs/campagne/ISLES_LOT_AR_ARENE_ENTRAINEMENT_20261221.md.
 */
export interface ReverseTrainingMatchOverlayV1 {
  /** Factor on every damage the team and the island deal to the hunter (weapons of the roles, pistol of a downed human, trap,
   * duel, wildlife). */
  damageToHunter: number;
  /** Factor on the blades and the plasma of the hunter. */
  damageToHumans: number;
  /** Seconds between the call of the extraction and the landing of the plane (absent: the shared value). */
  arrivalSeconds?: number;
  /** Per level: its own factors (replacing the ones above) and its pace (`restSeconds`). */
  levels?: Record<string, {damageToHunter?: number; damageToHumans?: number; arrivalSeconds?: number; restSeconds?: number}>;
}

/** Rules of islesReverseHuntTrainingV1.json. `strikeShare`, `plasmaShare`: share of the reach of a weapon inside which it is used. */
export interface ReverseTrainingRulesV1 {
  default: string; repathSeconds: number; cloakRetrySeconds: number; arriveMeters: number; strikeShare: number; plasmaShare: number;
  /** Lot AK. No trophy, at any level, while the hunter was hit less than this many seconds ago (absent: no such rule). */
  trophyCalmSeconds?: number;
  /** Lot AK. Distance it keeps from a target it will not engage yet (absent: 16 m). */
  standoffMeters?: number;
  levels: Record<string, ReverseTrainingLevelV1>;
  /** Lot AR. Values of a training match (absent: the shared engine values, as before). */
  match?: ReverseTrainingMatchOverlayV1;
}

/** The rules of the data. */
export const REVERSE_TRAINING_RULES_V1 = trainingJson as unknown as ReverseTrainingRulesV1;

/** What the hunter is doing, for the HUD of a training match and for the tests. */
export type ReverseTrainingIntentV1 = "patrouille" | "approche" | "lame" | "plasma" | "trophée" | "repli" | "duel" | "autodestruction" | "attente";

/** What the training hunter keeps from one step to the next (never saved). Times are seconds of the match. */
export interface ReverseTrainingMemoryV1 {
  path: [number, number][]; pathKey: string; pathAt: number;
  /** The human it is after, and when it chose him (the reaction delay runs from there). */
  targetId: string | null; targetAt: number;
  retreatUntil: number; retreatReadyAt: number; cloakAt: number;
  /** Index of the landmark it walks to when it senses nobody. */
  patrol: number;
  intent: ReverseTrainingIntentV1;
  /** Lot AK: its life at the last step and when it was last hit (the trophy waits for calm). */
  health: number; hurtAt: number;
  /** Lot AK: since when it holds off a target that stands in a group (null: it is not waiting). */
  waitSince: number | null;
  /** Lot AR: humans of the team fallen at the last step, and until when it breaks contact (`restSeconds`; absent: never). */
  fallen?: number; restUntil?: number;
}

/** A fresh memory, at the start of a match. */
export function createReverseTrainingV1(): ReverseTrainingMemoryV1 {
  return {path: [], pathKey: "", pathAt: -Infinity, targetId: null, targetAt: 0, retreatUntil: 0, retreatReadyAt: 0, cloakAt: -Infinity, patrol: 0, intent: "attente", health: Infinity, hurtAt: -Infinity, waitSince: null};
}

/** The level of an id, or the default one. */
export function reverseTrainingLevelV1(id: string | null | undefined, rules: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1): ReverseTrainingLevelV1 {
  return rules.levels[id ?? ""] ?? rules.levels[rules.default];
}

/**
 * Lot AR. The engine values of a training match for a level: the shared values `rules` (islesReverseHuntV1.json, after the map
 * and the armour of the mode) with the factors and the extraction time of `training.match`. A new object is returned; `rules`
 * is never changed. Without an overlay the same object is returned. Not to be called for an ordinary or a multiplayer match.
 */
export function reverseTrainingMatchRulesV1(rules: ReverseHuntRulesV1, levelId: string | null | undefined,
  training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1): ReverseHuntRulesV1 {
  const overlay = training.match;
  if (!overlay) return rules;
  const id = training.levels[levelId ?? ""] ? levelId! : training.default, own = overlay.levels?.[id] ?? {};
  const toHunter = own.damageToHunter ?? overlay.damageToHunter, toHumans = own.damageToHumans ?? overlay.damageToHumans;
  const arrival = own.arrivalSeconds ?? overlay.arrivalSeconds;
  const roles = Object.fromEntries(Object.entries(rules.roles).map(([role, values]) => [role, {...values, damage: values.damage * toHunter,
    ...(values.trapDamage !== undefined ? {trapDamage: values.trapDamage * toHunter} : {})}])) as ReverseHuntRulesV1["roles"];
  return {...rules, roles,
    downed: {...rules.downed, pistolDamage: rules.downed.pistolDamage * toHunter},
    duel: {...rules.duel, humanDamage: rules.duel.humanDamage * toHunter},
    wildlife: {...rules.wildlife, damage: rules.wildlife.damage * toHunter},
    yautja: {...rules.yautja, strikeDamage: rules.yautja.strikeDamage * toHumans, plasmaDamage: rules.yautja.plasmaDamage * toHumans},
    extraction: arrival === undefined ? rules.extraction : {...rules.extraction, arrivalSeconds: arrival}};
}

/** Lot AR. The level of a training match: the level of the data with the pace of `training.match` (`restSeconds`). */
export function reverseTrainingMatchLevelV1(levelId: string | null | undefined, training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1): ReverseTrainingLevelV1 {
  const id = training.levels[levelId ?? ""] ? levelId! : training.default, rest = training.match?.levels?.[id]?.restSeconds;
  const level = reverseTrainingLevelV1(id, training);
  return rest === undefined ? level : {...level, restSeconds: rest};
}

const far = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z);
const fighter = (h: ReverseHumanV1) => h.status === "active" && h.armed && h.disarmedFor <= 0;

/** The human a blow or a shot of the engine would reach now (nearest within `range` and the cone, as islesReverseHuntV1 picks
 * it among those `filter` keeps), or null. */
function engineTarget(state: ReverseHuntStateV1, range: number, coneDot: number, filter: (h: ReverseHumanV1) => boolean): ReverseHumanV1 | null {
  const a = state.yautja.actor;
  let best: ReverseHumanV1 | null = null, bestD = Infinity;
  for (const h of state.humans) {
    if (!filter(h)) continue;
    const d = far(h, a);
    if (d > range) continue;
    const ahead = d < 0.6 ? 1 : (Math.sin(a.facing) * (h.x - a.x) + Math.cos(a.facing) * (h.z - a.z)) / d;
    if (ahead >= coneDot && d < bestD) { best = h; bestD = d; }
  }
  return best;
}

/**
 * The inputs of the training hunter for this step, and its memory after it. Order of what it weighs: dead (the
 * self-destruct of its level), a duel offered, a retreat under way or due, a trophy to take when no armed human stands near,
 * the nearest armed human it senses (plasma from afar, the blades up close), else a patrol of the landmarks.
 */
export function reverseTrainingDecideV1(state: ReverseHuntStateV1, map: IslesMapV1, rules: ReverseHuntRulesV1, level: ReverseTrainingLevelV1,
  memory: ReverseTrainingMemoryV1, training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1): {input: ReverseHuntInputV1; memory: ReverseTrainingMemoryV1} {
  const y = state.yautja, a = y.actor, Y = rules.yautja, now = state.time;
  const input: ReverseHuntInputV1 = {...NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false, thermal: true};
  const next: ReverseTrainingMemoryV1 = {...memory, intent: "attente"};
  // Lot AK: a hit is remembered (no trophy under fire).
  if (y.health < (memory.health ?? Infinity)) next.hurtAt = now;
  next.health = y.health;
  const calm = now - (next.hurtAt ?? -Infinity) >= (training.trophyCalmSeconds ?? 0);
  if (state.outcome) return {input, memory: next};
  if (y.health <= 0) {
    if (y.selfDestruct.phase === "offered" && level.selfDestruct) { input.selfDestruct = true; next.intent = "autodestruction"; }
    return {input, memory: next};
  }
  // Lot AK: a duel is accepted only with enough life left for it (`duelAbove`; absent: always, as before).
  if (y.duel.phase === "offered" && level.duel && y.health / Y.health >= (level.duelAbove ?? 0)) input.acceptDuel = true;
  const dueling = y.duel.phase === "active";
  const sensed = state.humans.filter(h => (h.status === "active" || h.status === "downed") && far(h, a) <= level.senseMeters);
  const fighters = sensed.filter(fighter).sort((p, q) => far(p, a) - far(q, a));
  /** Walks toward a point: along a tile path planned once per goal tile and refreshed every `repathSeconds`, straight at it when close. */
  const go = (to: {x: number; z: number}, key: string, run: boolean, slow = false) => {
    const d = far(to, a);
    let aim = to;
    if (d > training.arriveMeters) {
      const from = tileAtV1(map, a.x, a.z), goalTile = tileAtV1(map, to.x, to.z), goal = nearestWalkableV1(map, goalTile[0], goalTile[1]) ?? goalTile;
      const pathKey = key + ":" + goal[0] + "," + goal[1];
      if (pathKey !== next.pathKey || now - next.pathAt >= training.repathSeconds) {
        const start = nearestWalkableV1(map, from[0], from[1]) ?? from;
        next.path = findPathV1(map, start, goal) ?? []; next.pathKey = pathKey; next.pathAt = now;
      }
      while (next.path.length > 1 && far(tileCenterV1(map, next.path[0][0], next.path[0][1]), a) < map.tileMeters * 0.75) next.path = next.path.slice(1);
      if (next.path.length) aim = tileCenterV1(map, next.path[0][0], next.path[0][1]);
    }
    const dx = aim.x - a.x, dz = aim.z - a.z, length = Math.hypot(dx, dz);
    if (length > 0.05) { const scale = (slow ? 0.35 : 1) / length; input.moveX = dx * scale; input.moveZ = dz * scale; }
    input.run = run && !slow;
  };
  const wantCloak = (want: boolean) => {
    if (dueling || !level.cloak) want = false;
    if (want !== a.cloaked && now - next.cloakAt >= training.cloakRetrySeconds) { input.cloak = true; next.cloakAt = now; }
  };
  // Retreat: hurt, it breaks contact for a while, away from the nearest armed human.
  if (!dueling && level.retreatBelow > 0 && y.health / Y.health <= level.retreatBelow && now >= next.retreatReadyAt && fighters.length) {
    next.retreatUntil = now + level.retreatSeconds; next.retreatReadyAt = now + level.retreatAgainSeconds;
  }
  if (now < next.retreatUntil && fighters.length) {
    const from = fighters[0], dx = a.x - from.x, dz = a.z - from.z, length = Math.hypot(dx, dz) || 1;
    go({x: a.x + dx / length * 12, z: a.z + dz / length * 12}, "repli", true);
    wantCloak(true); next.intent = "repli"; next.targetId = null;
    return {input, memory: next};
  }
  // Trophy: a human down within reach, nobody armed standing near.
  const clear = (h: ReverseHumanV1) => !fighters.some(f => far(f, h) <= level.trophyClearMeters);
  const downed = level.trophy && !dueling && calm ? sensed.filter(h => h.status === "downed" && clear(h)).sort((p, q) => far(p, a) - far(q, a))[0] : undefined;
  if (y.trophy || (downed && far(downed, a) < rules.trophy.range * 0.8)) {
    if (calm && (y.trophy ? clear(state.humans.find(h => h.id === y.trophy!.humanId) ?? a as unknown as ReverseHumanV1) : true)) { input.trophyHeld = true; next.intent = "trophée"; return {input, memory: next}; }
  }
  // Lot AR: after a human of the team falls, it breaks contact for `restSeconds` (training pace; absent: as before).
  const fallen = state.humans.filter(h => h.status !== "active" && h.status !== "escaped").length;
  if ((level.restSeconds ?? 0) > 0 && fallen > (memory.fallen ?? 0)) next.restUntil = now + level.restSeconds!;
  next.fallen = fallen;
  const resting = !dueling && now < (next.restUntil ?? 0);
  if (resting && fighters.length && far(fighters[0], a) < (training.standoffMeters ?? 16) * 1.5) {
    const from = fighters[0], dx = a.x - from.x, dz = a.z - from.z, length = Math.hypot(dx, dz) || 1;
    go({x: a.x + dx / length * 12, z: a.z + dz / length * 12}, "repli", true);
    wantCloak(true); next.intent = "repli"; next.targetId = null;
    return {input, memory: next};
  }
  const duelist = dueling ? state.humans.find(h => h.id === y.duel.humanId && h.status === "active") : undefined;
  const target = resting ? undefined : duelist ?? fighters[0];
  if (!target) {
    if (downed) { go(downed, "trophy:" + downed.id, true); wantCloak(true); next.intent = "trophée"; return {input, memory: next}; }
    const caches = state.pieces.filter(piece => !piece.found).flatMap(piece => piece.candidates);
    const marks = level.mastFirst === false && caches.length ? [...caches, state.mast] : [state.mast, ...caches];
    next.waitSince = null;
    const mark = marks[next.patrol % marks.length];
    if (far(mark, a) <= training.arriveMeters * 2) next.patrol = (next.patrol + 1) % marks.length;
    go(mark, "patrol:" + next.patrol, false); wantCloak(true); next.intent = "patrouille"; next.targetId = null;
    return {input, memory: next};
  }
  if (target.id !== next.targetId) { next.targetId = target.id; next.targetAt = now; }
  const d = far(target, a), ready = now - next.targetAt >= level.reactionSeconds || dueling;
  const level0 = (x: number, z: number) => { const [tx, tz] = tileAtV1(map, x, z); return Math.max(0, heightAtV1(map, tx, tz)); };
  const sight = lineOfSightV1(map, {x: a.x, y: a.y + 1.8, z: a.z}, {x: target.x, y: level0(target.x, target.z) + 1.2, z: target.z}, 0);
  const reachable = (h: ReverseHumanV1) => (h.status === "active" || h.status === "downed") && (Y.strikeHeight === undefined || Math.abs(a.y - level0(h.x, h.z)) <= Y.strikeHeight);
  if (d <= Y.strikeRange * training.strikeShare) {
    // The blades: only when the human the engine would strike is an armed one on his feet (the code, and the trophy of one down).
    const struck = engineTarget(state, Y.strikeRange, Y.strikeArcDot, h => reachable(h) && h.disarmedFor <= 0) ?? engineTarget(state, Y.strikeRange, Y.strikeArcDot, reachable);
    go(target, "strike:" + target.id, false, true);
    if (ready && y.strikeTimer <= 0 && struck && fighter(struck) && (!dueling || struck.id === y.duel.humanId)) input.strike = true;
    wantCloak(false); next.intent = dueling ? "duel" : "lame";
    return {input, memory: next};
  }
  // Lot AK: a target that stands in a group is neither fired at nor charged at once by a level that knows better; it holds off, cloaked.
  const pack = fighters.filter(f => f.id !== target.id && far(f, target) <= (level.packMeters ?? 0)).length, standoff = training.standoffMeters ?? 16;
  // Under fire it does not stand and wait: it fights, or breaks contact by the rule of its level above.
  if (!dueling && calm && pack > (level.packMax ?? Infinity) && (level.patienceSeconds ?? 0) > 0) {
    next.waitSince ??= now;
    if (now - next.waitSince < level.patienceSeconds!) {
      if (d < standoff) { const dx = a.x - target.x, dz = a.z - target.z, length = Math.hypot(dx, dz) || 1; go({x: a.x + dx / length * 8, z: a.z + dz / length * 8}, "standoff", false); }
      else if (d > standoff * 1.5) go(target, "shadow:" + target.id, false);
      wantCloak(true); next.intent = "attente";
      return {input, memory: next};
    }
  } else if (pack <= (level.packMax ?? Infinity)) next.waitSince = null;
  if (!dueling && level.plasma && sight && d >= level.plasmaMinMeters && d <= Y.plasmaRange * training.plasmaShare && !y.overheated && y.heat + Y.plasmaHeat < Y.plasmaOverheat) {
    // The plasma: it turns toward its target, and fires only when the human the engine would hit is an armed one on his feet.
    const hit = engineTarget(state, Y.plasmaRange, Y.plasmaConeDot, h => (h.status === "active" || h.status === "downed") && h.disarmedFor <= 0);
    go(target, "plasma:" + target.id, false, true);
    if (ready && y.plasmaTimer <= 0 && hit && fighter(hit)) input.plasma = true;
    wantCloak(false); next.intent = "plasma";
    return {input, memory: next};
  }
  go(target, "hunt:" + target.id, true); wantCloak(d > (level.uncloakMeters ?? Y.strikeRange * 2)); next.intent = dueling ? "duel" : "approche";
  return {input, memory: next};
}

/** One step of a training match: the hunter decides, then the engine plays the step with its inputs. Returns the memory. */
export function stepReverseTrainingV1(state: ReverseHuntStateV1, memory: ReverseTrainingMemoryV1, map: IslesMapV1, rules: ReverseHuntRulesV1, tuning: ReverseTuningV1,
  level: ReverseTrainingLevelV1, dt: number, training: ReverseTrainingRulesV1 = REVERSE_TRAINING_RULES_V1): ReverseTrainingMemoryV1 {
  const decided = reverseTrainingDecideV1(state, map, rules, level, memory, training);
  stepReverseHuntV1(state, decided.input, map, rules, tuning, dt);
  return decided.memory;
}
