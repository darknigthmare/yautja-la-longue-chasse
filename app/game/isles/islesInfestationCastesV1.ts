/**
 * The Isles V1 · mode Infestation · the castes of a hive (answer 31 of the third brief): abductors, builders, guards,
 * scouts, and the roles the genre knows (runner, acid spitter, royal guard, stalker, egg carrier), each under a name
 * and a shape of this game. Data: app/game/data/islesInfestationHiveV1.json, section `castes`; no value of play here.
 *
 * Pure and deterministic. Two things live here:
 * - which caste a new adult joins: the one the hive lacks most for its size, with a bonus when the host it was born of
 *   suits the caste (the traits come from the DNA of the host, given by the caller);
 * - what one creature near the hunter is told to do, from what its hive knows (islesInfestationCasteOrderV1). The
 *   perception is decided by the hive (resin that feels, sight); this module only turns it into an order. An attack
 *   carries the seconds of warning the creature must show before it strikes.
 */

/** What a caste does when it is given an order. */
export type IslesInfestationDutyV1 = "abduct" | "build" | "guard" | "scout" | "carry" | "run" | "ambush" | "spit" | "escort";

export interface IslesInfestationCasteV1 {
  id: string; duty: IslesInfestationDutyV1;
  /** The role (what the player reads in the bestiary), the name of the caste in this game, and its shape. */
  role: string; name: string; form: string;
  /** Share of the hive, among the castes open at its size. */
  share: number;
  /** Size of the hive from which the caste appears. */
  fromSize: number;
  /** Exists only while the hive has a queen. */
  needsQueen?: boolean;
  /** Weight in a war of hives, and capacity for each work of the hive (per creature). */
  strength: number; abduct: number; build: number; scout: number; carry: number;
  speed: number; stealth: number;
  /** Seconds of warning shown before a strike. */
  telegraphSeconds: number;
  /** Traits of a host that suit the caste. */
  affinity: string[];
}

export interface IslesInfestationCasteRulesV1 {
  affinityBonus: number;
  orders: {
    hostRangeMeters: number; guardRadiusMeters: number; spitRangeMeters: number; huntRangeMeters: number; ambushRangeMeters: number;
    escortRadiusMeters: number; scoutRingMeters: number; sightMeters: number; prowlRadiusMeters: number;
  };
  list: IslesInfestationCasteV1[];
}

/** How many creatures of each caste. */
export type IslesInfestationCasteCountsV1 = Record<string, number>;

/** The capacities a hive adds up over its castes. */
export type IslesInfestationCasteWorkV1 = "strength" | "abduct" | "build" | "scout" | "carry";

export type IslesInfestationOrderKindV1 = "abduct" | "drag" | "build" | "guard" | "attack" | "spit" | "scout" | "hunt" | "herd" | "ambush" | "escort" | "carry-egg" | "prowl";

/** An order to one creature: where to go, what to do there, to whom. */
export interface IslesInfestationOrderV1 {
  creatureId: string; caste: string; kind: IslesInfestationOrderKindV1;
  x: number; z: number;
  /** A host, an egg, or "hunter". */
  targetId?: string;
  /** Seconds of warning before the strike (0 when the order is not a strike). */
  telegraphSeconds: number;
}

/** What the hive knows around one creature when it orders it. */
export interface IslesInfestationOrderContextV1 {
  creature: {id: string; caste: string; x: number; z: number; carrying?: string | null};
  /** The heart or the nest it belongs to. */
  home: {x: number; z: number};
  queen?: {x: number; z: number; threatened: boolean} | null;
  /** The hunter, only when the hive knows where he is. */
  hunter?: {x: number; z: number} | null;
  /** The hosts it may take (never a child: the hive filters them out before). */
  hosts: readonly {id: string; x: number; z: number}[];
  /** The edge of the resin to extend. */
  buildAt?: {x: number; z: number} | null;
  looseEgg?: {id: string; x: number; z: number} | null;
  /** A cell of resin near the hunter, to wait in. */
  ambushAt?: {x: number; z: number} | null;
  seed: number;
}

const far = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z);

function hashText(text: string, seed: number): number {
  let h = seed | 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** A caste by its id, null when the data does not know it. */
export function islesInfestationCasteV1(rules: IslesInfestationCasteRulesV1, id: string): IslesInfestationCasteV1 | null {
  return rules.list.find(item => item.id === id) ?? null;
}

/** How many creatures in all. */
export function islesInfestationCasteTotalV1(counts: Readonly<IslesInfestationCasteCountsV1>): number {
  let total = 0;
  for (const id of Object.keys(counts)) total += counts[id];
  return total;
}

/** A capacity of the hive, summed over its castes (strength in a war, abductions, building, scouting, egg carrying). */
export function islesInfestationCasteSumV1(rules: IslesInfestationCasteRulesV1, counts: Readonly<IslesInfestationCasteCountsV1>, work: IslesInfestationCasteWorkV1): number {
  let sum = 0;
  for (const caste of rules.list) sum += (counts[caste.id] ?? 0) * caste[work];
  return sum;
}

/**
 * The caste a new adult joins: among the castes open at the size of the hive, the one furthest below its share, with
 * a bonus when a trait of its host suits the caste. Ties go to the first of the list.
 */
export function islesInfestationCastePickV1(rules: IslesInfestationCasteRulesV1, counts: Readonly<IslesInfestationCasteCountsV1>, hasQueen: boolean, traits: readonly string[] = []): string {
  const size = islesInfestationCasteTotalV1(counts);
  const open = rules.list.filter(caste => caste.fromSize <= size && (!caste.needsQueen || hasQueen));
  const shares = open.reduce((sum, caste) => sum + caste.share, 0) || 1;
  let best = open[0] ?? rules.list[0], bestScore = -Infinity;
  for (const caste of open) {
    const score = caste.share / shares * (size + 1) - (counts[caste.id] ?? 0) + (caste.affinity.some(trait => traits.includes(trait)) ? rules.affinityBonus : 0);
    if (score > bestScore) { bestScore = score; best = caste; }
  }
  return best.id;
}

function nearest<T extends {x: number; z: number}>(from: {x: number; z: number}, list: readonly T[], range: number): T | null {
  let best: T | null = null, bestFar = range;
  for (const item of list) { const d = far(from, item); if (d <= bestFar) { bestFar = d; best = item; } }
  return best;
}

/** A fixed point on a ring around the home of a creature (its beat), from its id and the seed. */
function beat(context: IslesInfestationOrderContextV1, radius: number): {x: number; z: number} {
  const angle = hashText(context.creature.id, context.seed) * Math.PI * 2;
  return {x: context.home.x + Math.cos(angle) * radius, z: context.home.z + Math.sin(angle) * radius};
}

/** The order of one creature, by the duty of its caste. An unknown caste guards its home. */
export function islesInfestationCasteOrderV1(rules: IslesInfestationCasteRulesV1, context: IslesInfestationOrderContextV1): IslesInfestationOrderV1 {
  const me = context.creature, caste = islesInfestationCasteV1(rules, me.caste), R = rules.orders, hunter = context.hunter ?? null;
  const order = (kind: IslesInfestationOrderKindV1, at: {x: number; z: number}, targetId?: string, strike = false): IslesInfestationOrderV1 =>
    ({creatureId: me.id, caste: me.caste, kind, x: at.x, z: at.z, ...(targetId ? {targetId} : {}), telegraphSeconds: strike ? caste?.telegraphSeconds ?? 0 : 0});
  if (me.carrying) return order("drag", context.home, me.carrying);
  const host = nearest(me, context.hosts, R.hostRangeMeters);
  switch (caste?.duty) {
    case "abduct":
      return host ? order("abduct", host, host.id, true) : order("prowl", beat(context, R.prowlRadiusMeters));
    case "build":
      return context.buildAt ? order("build", context.buildAt) : order("guard", context.home);
    case "scout": {
      const seen = nearest(me, context.hosts, R.sightMeters);
      return seen ? order("scout", seen, seen.id) : order("scout", beat(context, R.scoutRingMeters));
    }
    case "carry":
      return context.looseEgg ? order("carry-egg", context.looseEgg, context.looseEgg.id) : order("guard", context.home);
    case "run":
      if (hunter && far(me, hunter) <= R.huntRangeMeters) return order("hunt", hunter, "hunter", true);
      return host ? order("herd", host, host.id) : order("prowl", beat(context, R.prowlRadiusMeters));
    case "ambush":
      if (hunter && far(me, hunter) <= R.ambushRangeMeters) return order("ambush", context.ambushAt ?? hunter, "hunter", true);
      return order("prowl", beat(context, R.prowlRadiusMeters * 0.5));
    case "spit": {
      if (!hunter || far(hunter, context.home) > R.guardRadiusMeters + R.spitRangeMeters) return order("guard", context.home);
      const gap = far(me, hunter);
      if (gap <= R.spitRangeMeters) return order("spit", hunter, "hunter", true);
      // Closes in to the edge of its range, on the line it already stands on.
      const keep = R.spitRangeMeters * 0.8 / Math.max(gap, 0.001);
      return order("spit", {x: hunter.x + (me.x - hunter.x) * keep, z: hunter.z + (me.z - hunter.z) * keep}, "hunter");
    }
    case "escort":
      if (!context.queen) return order("guard", context.home);
      return context.queen.threatened && hunter ? order("attack", hunter, "hunter", true) : order("escort", context.queen);
    default:
      return hunter && far(hunter, context.home) <= R.guardRadiusMeters ? order("attack", hunter, "hunter", true) : order("guard", context.home);
  }
}
