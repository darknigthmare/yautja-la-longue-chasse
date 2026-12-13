/** The Isles V1 · what the reputation of the Isles gives (app/game/data/islesHunterReputationV1.json).
 * MODE_THE_ISLES_20261121.md, section 14.2: each of the ten levels gives a camouflage tint, a mask engraving, a trophy slot and
 * a larger lair. Decision of 13 December 2026: the rewards are cosmetics of the hunter creator that already exist AND new ones
 * made for the mode. ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md, section 4: no cosmetic gives any advantage in play, so a
 * reward carries a name and a look, never a number of the game.
 * The level itself comes from `islesReputationV1` (islesSaveV1); this module only says what a level is worth.
 * Pure: same rules and same progress, same rewards. */

/** Where a cosmetic is worn. */
export type IslesHunterCosmeticSlotV1 = "camouflage" | "maskEngraving" | "armorTint" | "dreadTint" | "laserColor" | "trophyAdornment" | "emote" | "ornament" | "cape";

/** One cosmetic. `source` "existing": `ref` is an id of the hunter creator's catalogue for that slot; "new": made for the mode. */
export interface IslesHunterCosmeticV1 {
  id: string; slot: IslesHunterCosmeticSlotV1; source: "new" | "existing"; label: string;
  ref?: string; color?: string; detail?: string;
  /** Given outside the levels: "redemption", after a hunt of redemption. */
  when?: string;
}

/** The data file. */
export interface IslesHunterReputationRulesV1 {
  /** A cosmetic once earned stays when a fault takes a level away. */
  keepOnLoss: boolean;
  trophySlotsPerLevel: number;
  lairTierPerLevel: number;
  slots: Record<string, string>;
  /** Ids of the hunter creator's catalogue, by slot. */
  existing: Record<string, string[]>;
  /** Starting values of the creator: never a reward. */
  free: Record<string, string>;
  levels: {level: number; rewards: IslesHunterCosmeticV1[]}[];
  special: IslesHunterCosmeticV1[];
}

/** What the profile keeps: the highest level ever reached, and the special rewards received. */
export interface IslesHunterReputationSaveV1 { best: number; special: string[] }

/** Where the hunter stands: his level now (1 to 10), and whether he is a Bad Blood of the Isles. */
export interface IslesHunterReputationProgressV1 { level: number; badBlood: boolean }

const REWARD_KEYS: readonly string[] = ["id", "slot", "source", "label", "ref", "color", "detail", "when"];
const clampLevel = (rules: IslesHunterReputationRulesV1, level: number) => Math.min(rules.levels.length, Math.max(1, Math.floor(Number.isFinite(level) ? level : 1)));

/** A hunter who has just landed: level 1, nothing special. */
export function createIslesHunterReputationV1(): IslesHunterReputationSaveV1 { return {best: 1, special: []}; }

/** Reads any stored value into a valid save; never throws. */
export function normalizeIslesHunterReputationV1(raw: unknown, rules: IslesHunterReputationRulesV1): IslesHunterReputationSaveV1 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return createIslesHunterReputationV1();
  const value = raw as Record<string, unknown>, known = rules.special.map(item => item.id);
  const special = Array.isArray(value.special) ? [...new Set(value.special.filter((id): id is string => typeof id === "string" && known.includes(id)))] : [];
  return {best: clampLevel(rules, typeof value.best === "number" ? value.best : 1), special};
}

/** The rewards of one level (none outside 1 to 10). */
export function islesHunterReputationRewardsAtV1(rules: IslesHunterReputationRulesV1, level: number): IslesHunterCosmeticV1[] {
  return rules.levels.find(item => item.level === level)?.rewards ?? [];
}

/** Trophy slots of the room at a level (the present level: a fault takes a slot back). */
export function islesHunterTrophySlotsV1(rules: IslesHunterReputationRulesV1, level: number): number {
  return clampLevel(rules, level) * rules.trophySlotsPerLevel;
}

/** Size of the lair at a level, from 1. */
export function islesHunterLairTierV1(rules: IslesHunterReputationRulesV1, level: number): number {
  return clampLevel(rules, level) * rules.lairTierPerLevel;
}

/** Level whose cosmetics the hunter holds: the best ever reached when the data keeps them, his present level otherwise. */
function cosmeticLevel(rules: IslesHunterReputationRulesV1, save: IslesHunterReputationSaveV1, level: number): number {
  return rules.keepOnLoss ? Math.max(clampLevel(rules, save.best), clampLevel(rules, level)) : clampLevel(rules, level);
}

/** Every cosmetic of the mode the hunter holds: those of the levels reached, and the special ones received. */
export function islesHunterCosmeticsOwnedV1(rules: IslesHunterReputationRulesV1, save: IslesHunterReputationSaveV1, level: number): IslesHunterCosmeticV1[] {
  const top = cosmeticLevel(rules, save, level);
  return [...rules.levels.filter(item => item.level <= top).flatMap(item => item.rewards), ...rules.special.filter(item => save.special.includes(item.id))];
}

/** Whether the hunter may wear a cosmetic. The starting values of the creator are always his. */
export function islesHunterCosmeticWearableV1(rules: IslesHunterReputationRulesV1, save: IslesHunterReputationSaveV1, level: number, slot: string, ref: string): boolean {
  if (rules.free[slot] === ref) return true;
  return islesHunterCosmeticsOwnedV1(rules, save, level).some(item => item.slot === slot && (item.source === "existing" ? item.ref === ref : item.id === ref));
}

/** The hunter's level has just been read again. Returns what is newly his, with the line to show for each, and the save to
 * keep. A Bad Blood of the Isles earns nothing new from the clan until his redemption: the level he reaches meanwhile is
 * rewarded the first time this is called after it. */
export function advanceIslesHunterReputationV1(rules: IslesHunterReputationRulesV1, save: IslesHunterReputationSaveV1, progress: IslesHunterReputationProgressV1):
  {save: IslesHunterReputationSaveV1; unlocked: IslesHunterCosmeticV1[]; messages: string[]} {
  const level = clampLevel(rules, progress.level), best = clampLevel(rules, save.best);
  if (progress.badBlood || level <= best) return {save, unlocked: [], messages: []};
  const unlocked = rules.levels.filter(item => item.level > best && item.level <= level).flatMap(item => item.rewards);
  const messages = ["Réputation des Îles " + level + " : " + islesHunterTrophySlotsV1(rules, level) + " emplacement(s) de trophée, repaire de taille " + islesHunterLairTierV1(rules, level) + ".",
    ...unlocked.map(item => "Gagné : " + item.label + ".")];
  return {save: {...save, best: level}, unlocked, messages};
}

/** Gives the special rewards of an occasion ("redemption"), once each. */
export function grantIslesHunterSpecialV1(rules: IslesHunterReputationRulesV1, save: IslesHunterReputationSaveV1, when: string): {save: IslesHunterReputationSaveV1; unlocked: IslesHunterCosmeticV1[]} {
  const unlocked = rules.special.filter(item => item.when === when && !save.special.includes(item.id));
  return unlocked.length ? {save: {...save, special: [...save.special, ...unlocked.map(item => item.id)]}, unlocked} : {save, unlocked};
}

/** The rewards of the next level, to show what the hunt leads to; empty at the last level. */
export function islesHunterReputationNextV1(rules: IslesHunterReputationRulesV1, level: number): IslesHunterCosmeticV1[] {
  return islesHunterReputationRewardsAtV1(rules, clampLevel(rules, level) + 1);
}

/** Checks the data file: ten levels in order, a camouflage tint and a mask engraving at each, unique ids, existing cosmetics that
 * are in the catalogue and are not the free starting value, and no field beyond a name and a look. Returns the problems found. */
export function validateIslesHunterReputationRulesV1(rules: IslesHunterReputationRulesV1): string[] {
  const problems: string[] = [], seen = new Set<string>();
  rules.levels.forEach((entry, index) => {
    if (entry.level !== index + 1) problems.push("niveau " + entry.level + " : attendu " + (index + 1));
    for (const slot of ["camouflage", "maskEngraving"]) if (!entry.rewards.some(item => item.slot === slot)) problems.push("niveau " + entry.level + " : pas de " + slot);
  });
  for (const item of [...rules.levels.flatMap(entry => entry.rewards), ...rules.special]) {
    if (seen.has(item.id)) problems.push(item.id + " : en double");
    seen.add(item.id);
    if (!rules.slots[item.slot]) problems.push(item.id + " : emplacement inconnu " + item.slot);
    if (!item.label) problems.push(item.id + " : sans nom");
    for (const field of Object.keys(item)) if (!REWARD_KEYS.includes(field)) problems.push(item.id + " : champ interdit " + field);
    if (item.source === "existing") {
      if (!item.ref || !rules.existing[item.slot]?.includes(item.ref)) problems.push(item.id + " : absent du catalogue");
      else if (rules.free[item.slot] === item.ref) problems.push(item.id + " : valeur de départ, pas une récompense");
    } else if (item.source !== "new") problems.push(item.id + " : source inconnue");
  }
  for (const item of rules.special) if (!item.when) problems.push(item.id + " : sans occasion");
  return problems;
}
