/**
 * The Isles · lot AR (Story ISLES-LOT-AR): no beast inside the arena of a mission boss while the fight lasts.
 * Doc: docs/campagne/ISLES_LOT_AR_ARENE_ENTRAINEMENT_20261221.md (§ 1). Values: islesBossArenaV1.json (see its note).
 *
 * The arena is drawn from the data of the boss only: a disc around the origin of its arena, of radius its leash plus the
 * longest reach of its attacks. While the boss fights or waits for its final choice, a beast outside stops at the edge, a beast
 * inside walks out toward the edge, and no beast strikes the hunter who stands inside. Outside a fight nothing changes.
 * Pure and deterministic: the mode applies it to the positions and the blows its fauna systems return.
 */
import arenaJson from "../data/islesBossArenaV1.json";

/** Tunables of islesBossArenaV1.json. */
export interface IslesBossArenaRulesV1 {
  /** Statuses of the boss during which the arena is closed to beasts. */
  statuses: string[];
  /** Least speed at which a beast found inside walks out (m/s). */
  exitMetersPerSecond: number;
  /** A beast held out stands this far beyond the edge. */
  edgeMeters: number;
}

/** The rules of the data. */
export const ISLES_BOSS_ARENA_RULES_V1 = arenaJson as unknown as IslesBossArenaRulesV1;

/** The part of a boss definition the arena reads (islesBossesV1.json and the bosses built on it). */
export interface IslesBossArenaDefV1 { mission?: string; leash: number; phases?: {attacks?: {range?: number}[]}[] }

/** A closed arena: centre and radius in metres of the world. */
export interface IslesBossArenaV1 { boss: string; x: number; z: number; radius: number }

/**
 * The arena closed to beasts now, or null: no boss, a boss without a mission (the enforcer of the hunt, a rival), or a boss
 * that neither fights nor waits for its choice.
 */
export function islesBossArenaV1(boss: {boss: string; status: string; origin: {x: number; z: number}} | null | undefined,
  def: IslesBossArenaDefV1 | null | undefined, rules: IslesBossArenaRulesV1 = ISLES_BOSS_ARENA_RULES_V1): IslesBossArenaV1 | null {
  if (!boss || !def || !def.mission || !rules.statuses.includes(boss.status)) return null;
  const reach = Math.max(0, ...(def.phases ?? []).flatMap(phase => (phase.attacks ?? []).map(attack => attack.range ?? 0)));
  return {boss: boss.boss, x: boss.origin.x, z: boss.origin.z, radius: def.leash + reach};
}

/** Whether a point stands inside the arena (a null arena holds nothing). */
export function islesBossArenaInsideV1(arena: IslesBossArenaV1 | null, at: {x: number; z: number}): boolean {
  return !!arena && Math.hypot(at.x - arena.x, at.z - arena.z) < arena.radius;
}

/**
 * Where a beast may stand after a step that took it from `before` to `after`. Outside the arena, or no arena: `after`. Coming
 * from outside: stopped on the edge, `edgeMeters` out. Already inside (it was there when the fight began): it walks out, straight
 * away from the centre, by its own step or `exitMetersPerSecond` × dt, whichever is longer; never put outside at once.
 */
export function islesBossArenaKeepOutV1(arena: IslesBossArenaV1 | null, before: {x: number; z: number}, after: {x: number; z: number}, dt: number,
  rules: IslesBossArenaRulesV1 = ISLES_BOSS_ARENA_RULES_V1): {x: number; z: number} {
  if (!arena || !islesBossArenaInsideV1(arena, after)) return after;
  const edge = arena.radius + rules.edgeMeters;
  const from = Math.hypot(before.x - arena.x, before.z - arena.z);
  if (from >= arena.radius) {
    const dx = after.x - arena.x, dz = after.z - arena.z, d = Math.hypot(dx, dz) || 1;
    const ux = d > 1e-6 ? dx / d : (before.x - arena.x) / (from || 1), uz = d > 1e-6 ? dz / d : (before.z - arena.z) / (from || 1);
    return {x: arena.x + ux * edge, z: arena.z + uz * edge};
  }
  const ux = from > 1e-6 ? (before.x - arena.x) / from : 1, uz = from > 1e-6 ? (before.z - arena.z) / from : 0;
  const step = Math.max(Math.hypot(after.x - before.x, after.z - before.z), rules.exitMetersPerSecond * Math.max(0, dt));
  const to = Math.min(edge, from + step);
  return {x: arena.x + ux * to, z: arena.z + uz * to};
}
