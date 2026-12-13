/** The Isles V1 · Infestation · its three places in the chronology (answer 46 of the brief;
 * docs/campagne/ISLES_INFESTATION_20261213.md):
 *  (a) a mode apart, started from the menu, without effect on the campaign;
 *  (b) something that happened once in the campaign: a dated entry of the Bible, behind a flag set once;
 *  (c) a rare event of the free hunt: at most one draw a night, by the rule of the data.
 * Pure and deterministic: the draw of a night comes from the seed of the world and the number of the night, so it is
 * the same on every machine of a room and cannot be drawn again by reloading.
 * Every value comes from app/game/data/islesInfestationKitV1.json, key `chronology`. */
import kitJson from "../data/islesInfestationKitV1.json";

export interface InfestationChronologyRulesV1 {
  standalone: {menuId: string; label: string; summary: string; affectsCampaign: boolean};
  campaign: {flag: string; once: boolean; bible: string; summary: string;
    /** The fixed present has no year: `year` stays null. */
    date: {era: string; label: string; month: number; day: number; year: number | null};
    requires: {rank: string}; rankOrder: string[]};
  freeHunt: {enabled: boolean; id: string; label: string; chancePerNight: number; minWorldDays: number; cooldownDays: number; minReputation: number;
    /** The night: from the first hour to the second, across midnight. */
    nightHours: [number, number];
    excludedIslands: string[];
    /** What forbids the event while it lasts (a mission, the cordon, a room, a boss). */
    blockedBy: string[];
    /** The size of the event: a nest, not the rite. */
    scale: {capsules: number; eggs: number; seederRuns: number; resinDefeat: boolean};
    announce: string};
}

/** The rules of the data file. */
export const ISLES_INFESTATION_CHRONOLOGY_RULES_V1 = (kitJson as unknown as {chronology: InfestationChronologyRulesV1}).chronology;

/** (a) The entry of the menu: the mode apart. */
export function infestationMenuEntryV1(rules: InfestationChronologyRulesV1): InfestationChronologyRulesV1["standalone"] { return {...rules.standalone}; }

export interface InfestationCampaignEntryV1 { available: boolean; done: boolean; reason: "ok" | "done" | "rank"; flag: string; dateLabel: string; summary: string }

/** (b) The rite in the campaign: open from the required rank, and only until its flag is set. */
export function infestationCampaignEntryV1(rules: InfestationChronologyRulesV1, progress: {flags: readonly string[]; rank: string}): InfestationCampaignEntryV1 {
  const c = rules.campaign, done = c.once && progress.flags.includes(c.flag);
  const rank = c.rankOrder.indexOf(progress.rank), needed = c.rankOrder.indexOf(c.requires.rank);
  const reason = done ? "done" : rank < 0 || rank < needed ? "rank" : "ok";
  const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const dateLabel = c.date.label + " — " + (c.date.day === 1 ? "1er" : c.date.day) + " " + (months[c.date.month - 1] ?? "") + (c.date.year === null ? "" : " " + c.date.year) + ", " + c.date.era;
  return {available: reason === "ok", done, reason, flag: c.flag, dateLabel, summary: c.summary};
}

/** The flags of the campaign once the rite was held (the same list when it already was). */
export function completeInfestationCampaignEntryV1(rules: InfestationChronologyRulesV1, flags: readonly string[]): readonly string[] {
  return flags.includes(rules.campaign.flag) ? flags : [...flags, rules.campaign.flag];
}

export interface InfestationFreeHuntInputV1 {
  /** Seed of the world (the room's seed in a room). */
  seed: number;
  /** Whole days and hour 0..24 of the world clock. */
  worldDay: number; hour: number;
  /** Night of the last event (see `night`), null when there never was one. */
  lastEventNight: number | null;
  /** Night of the last draw: one draw a night. */
  lastRollNight: number | null;
  /** Reputation level of the free hunt (freeHuntReputationV1). */
  reputation: number;
  islandId: string;
  /** What is going on now, among the ids of `blockedBy` (mission, cordon, room, boss). */
  ongoing: readonly string[];
  /** An infestation is already under way. */
  active?: boolean;
}
export type InfestationFreeHuntReasonV1 = "ok" | "disabled" | "active" | "blocked" | "island" | "day" | "rolled" | "young" | "reputation" | "cooldown" | "chance";
export interface InfestationFreeHuntRollV1 {
  trigger: boolean; reason: InfestationFreeHuntReasonV1;
  /** The night this hour belongs to (the hours after midnight belong to the night that began the day before); null by day. */
  night: number | null;
  /** True when the draw of the night was spent: the caller stores `night` as `lastRollNight` (and as `lastEventNight` on a trigger). */
  rolled: boolean;
  scale: InfestationChronologyRulesV1["freeHunt"]["scale"] | null;
  announce: string;
}

/** The night an hour belongs to, or null by day. */
export function infestationNightV1(rules: InfestationChronologyRulesV1, worldDay: number, hour: number): number | null {
  const [from, to] = rules.freeHunt.nightHours, day = Math.floor(worldDay);
  if (!Number.isFinite(day) || !Number.isFinite(hour)) return null;
  if (from <= to) return hour >= from && hour < to ? day : null;
  return hour >= from ? day : hour < to ? day - 1 : null;
}

/** The draw 0..1 of a night for a world: the same for every hunter of a room. */
export function infestationNightDrawV1(seed: number, night: number): number {
  let t = (Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(night | 0, 0xc2b2ae35) + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** (c) Whether a nest of the infestation appears in the free hunt now. The conditions that cost nothing are checked
 * first; the draw of the night is spent only when everything else allows the event. */
export function infestationFreeHuntRollV1(rules: InfestationChronologyRulesV1, input: InfestationFreeHuntInputV1): InfestationFreeHuntRollV1 {
  const f = rules.freeHunt, night = infestationNightV1(rules, input.worldDay, input.hour);
  const no = (reason: InfestationFreeHuntReasonV1, rolled = false): InfestationFreeHuntRollV1 => ({trigger: false, reason, night, rolled, scale: null, announce: ""});
  if (!f.enabled) return no("disabled");
  if (input.active) return no("active");
  if (input.ongoing.some(id => f.blockedBy.includes(id))) return no("blocked");
  if (f.excludedIslands.includes(input.islandId)) return no("island");
  if (night === null) return no("day");
  if (input.lastRollNight !== null && input.lastRollNight >= night) return no("rolled");
  if (night < f.minWorldDays) return no("young");
  if (!(input.reputation >= f.minReputation)) return no("reputation");
  if (input.lastEventNight !== null && night - input.lastEventNight < f.cooldownDays) return no("cooldown");
  if (!(infestationNightDrawV1(input.seed, night) < f.chancePerNight)) return no("chance", true);
  return {trigger: true, reason: "ok", night, rolled: true, scale: {...f.scale}, announce: f.announce};
}

/** What is going on in the free hunt, as the ids of `blockedBy`: a mission, a room, a boss, or an island ARGOS's cordon
 * still closes (the hunter stands on it). The roll of the free-hunt event never fires while one of them holds. */
export function infestationFreeHuntOngoingV1(state: {mission: boolean; room: boolean; boss: boolean; cordonClosed: boolean}): string[] {
  return [...(state.mission ? ["mission"] : []), ...(state.cordonClosed ? ["cordon"] : []), ...(state.room ? ["room"] : []), ...(state.boss ? ["boss"] : [])];
}

/** The stage of ARGOS's cordon followed now. Only the rite chosen from the menu opens the whole archipelago; the
 * free-hunt event keeps the free hunt's cordon (the room's stage when a room gives one, else the hunter's own). */
export function infestationCordonStageV1(input: {rite: boolean; own: number; room: number | null; last: number}): number {
  return input.rite ? input.last : input.room ?? input.own;
}
