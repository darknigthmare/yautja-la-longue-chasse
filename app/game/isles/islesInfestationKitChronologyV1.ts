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
  standalone: {menuId: string; label: string; summary: string; affectsCampaign: boolean;
    /** The kills of the mode apart never count in the populations of the archipelago (`ecosystemV1`). */
    countsInEcosystem: boolean};
  campaign: {flag: string; once: boolean; bible: string; summary: string;
    /** The fixed present has no year: `year` stays null. */
    date: {era: string; label: string; month: number; day: number; year: number | null};
    requires: {rank: string}; rankOrder: string[];
    /** The end of a rite of the mode apart that holds the Night of the Seeding (doc section 2: the island purged). */
    qualifies: {result: string; reasons: string[]}};
  freeHunt: {enabled: boolean; id: string; label: string; chancePerNight: number; minWorldDays: number; cooldownDays: number; minReputation: number;
    /** The night: from the first hour to the second, across midnight. */
    nightHours: [number, number];
    excludedIslands: string[];
    /** What forbids the event while it lasts (a mission, the cordon, a room, a boss). */
    blockedBy: string[];
    /** The size of the event: a nest, not the rite. */
    scale: {capsules: number; eggs: number; seederRuns: number; resinDefeat: boolean};
    /** The kills of a nest of the free hunt count in the populations of the archipelago (`ecosystemV1`). */
    countsInEcosystem: boolean;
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

/** Whether the kills of a place of the mode count in the populations of the archipelago (`ecosystemV1`): the mode apart
 * never (doc section 1, (a)), the nest of the free hunt always (doc section 3). */
export function infestationCountsInEcosystemV1(rules: InfestationChronologyRulesV1, place: "standalone" | "freeHunt"): boolean {
  return place === "standalone" ? rules.standalone.countsInEcosystem : rules.freeHunt.countsInEcosystem;
}

/** (c) A nest of the free hunt under way (doc section 3): one capsule, a few eggs, one run of the seeder, no defeat by the
 * resin, and gone at dawn. `dawnHour` is an absolute hour of the world clock (day × 24 + hour). */
export interface InfestationOutbreakV1 {
  night: number; dawnHour: number;
  eggs: number; capsules: number; seederRuns: number; resinDefeat: boolean;
  /** The reserve of the seeder was cut to `eggs` once it landed. */
  capped: boolean;
}

/** The nest that starts now. Started by day (a QA recipe), it lives through the coming night. */
export function infestationOutbreakStartV1(rules: InfestationChronologyRulesV1, input: {worldDay: number; hour: number; scale?: InfestationChronologyRulesV1["freeHunt"]["scale"] | null}): InfestationOutbreakV1 {
  const f = rules.freeHunt, scale = input.scale ?? f.scale, [from, to] = f.nightHours;
  const night = infestationNightV1(rules, input.worldDay, input.hour) ?? Math.floor(input.worldDay);
  const whole = (value: number) => Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return {night, dawnHour: (from <= to ? night : night + 1) * 24 + to, eggs: whole(scale.eggs), capsules: Math.min(1, whole(scale.capsules)),
    seederRuns: Math.min(1, whole(scale.seederRuns)), resinDefeat: scale.resinDefeat === true, capped: false};
}

/** Applies the scale of the nest to the core of its game, each step: the resin never defeats (unless the scale says so),
 * and once the capsule has left orbit the seeder keeps no more than the eggs of the nest. The core has one seeder, one
 * capsule and one run (its seeder, once `gone`, never comes back); a scale without capsule or run lays nothing. */
export function infestationOutbreakApplyV1(outbreak: InfestationOutbreakV1, core: {resinDefeat?: boolean; seeder: {phase: string; reserve: number}}): void {
  core.resinDefeat = outbreak.resinDefeat;
  if (outbreak.capped || core.seeder.phase === "orbit") return;
  const eggs = outbreak.capsules >= 1 && outbreak.seederRuns >= 1 ? outbreak.eggs : 0;
  core.seeder.reserve = Math.min(core.seeder.reserve, eggs); outbreak.capped = true;
}

/** True once the dawn of the nest's night has come: the nest vanishes, without victory nor defeat. */
export function infestationOutbreakOverV1(outbreak: InfestationOutbreakV1, absoluteHour: number): boolean {
  return Number.isFinite(absoluteHour) && absoluteHour >= outbreak.dawnHour;
}

/** (b) Whether a rite that just ended holds the Night of the Seeding (doc section 2): a rite of the menu (never a nest of
 * the free hunt), won by the purge of the island, and only while the flag is not set (once). The rank (Blooded) belongs
 * to the campaign's save: the chronology checks it (`infestationCampaignEntryV1`), The Isles cannot see it. */
export function infestationCampaignQualifiesV1(rules: InfestationChronologyRulesV1, end: {result: string; reason: string; event: boolean; flags: readonly string[]}): boolean {
  const q = rules.campaign.qualifies;
  if (end.event || (rules.campaign.once && end.flags.includes(rules.campaign.flag))) return false;
  return end.result === q.result && q.reasons.includes(end.reason);
}

/** The season the rite plays in: the season of the world when the game knows it and the mode allows it, else the default.
 * No rule of the kit or the doc gives the season an effect yet: it is carried through to the settings of the game
 * (InfestationSettingsV1.season), where a later rule may read it. */
export function infestationSeasonV1(allowed: readonly string[], world: string | null | undefined, fallback: string): string {
  return world && allowed.includes(world) ? world : fallback;
}

/** The campaign flags the mode set in the raw Isles profile (`infestationCampaignFlagsV1` of yautja.isles.profile.v1), read
 * without trusting it: anything else gives none. The chronology of the campaign passes them to `infestationCampaignEntryV1`. */
export function infestationCampaignFlagsOfV1(raw: string | null | undefined): string[] {
  try {
    const flags = raw ? (JSON.parse(raw) as {infestationCampaignFlagsV1?: unknown} | null)?.infestationCampaignFlagsV1 : null;
    return Array.isArray(flags) ? flags.filter((flag): flag is string => typeof flag === "string" && flag.length > 0 && flag.length <= 64).slice(0, 8) : [];
  } catch { return []; }
}
