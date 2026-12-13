/**
 * The Isles V1 · seasons of eight weeks on the real date: the calendar, the content of a season (world event, legendaries,
 * ten contracts of the altar, variant of the reverse hunt), the progress of the hunter and the cosmetics he earns by
 * playing. Pure and deterministic: the date is given by the caller (milliseconds since the Unix epoch, UTC), never read
 * here. Data: app/game/data/islesSeasonsV1.json; design: docs/campagne/MODE_THE_ISLES_20261121.md, section 18, and
 * docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md, section 21. « Les cendres » (Grayhaven) is the seventh season:
 * docs/campagne/ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md, section 10.8.
 */

/** Condition of a contract, as in the free hunt: any kill, by the blade, at night, at dawn or dusk, or unseen. */
export type IslesSeasonConditionV1 = "any" | "blade" | "night" | "dawnDusk" | "unseen";

/** Flags of the story a piece of content depends on: all of `all` set, and none of `none`. */
export interface IslesSeasonGateV1 { all?: string[]; none?: string[] }

/** A contract of the altar proper to a season. */
export interface IslesSeasonContractV1 {
  id: string; target: string; condition: IslesSeasonConditionV1; reward: number; text: string;
  /** Kills needed (1 when absent). */
  count?: number;
  /** Island the kill must happen on (anywhere when absent). */
  island?: string;
  onlyIf?: IslesSeasonGateV1;
}

/** A named prey of a season: a great animal (`species`) or a named human (`type`). */
export interface IslesSeasonLegendaryV1 { id: string; name: string; species?: string; type?: string; island: string; zone: string; honor: number; onlyIf?: IslesSeasonGateV1 }

/** A cosmetic earned by playing: by contracts done, by honour of the season or by wins in the reverse hunt. */
export interface IslesSeasonRewardV1 { id: string; category: string; label: string; kind: "contracts" | "honor" | "reverseWins"; goal: number }

/** One season of the data. */
export interface IslesSeasonV1 {
  id: string; code: string; title: string; place: string; islands: string[];
  /** World event that changes the map all season long (islesSeasonEventsV1.json, or islesLivingWorldV1.json). */
  worldEvent: string;
  map: string;
  /** Line of the radio of the Isles at the opening (I-SC-13). */
  radio: string;
  image: string | null; music: string | null;
  legendaries: IslesSeasonLegendaryV1[];
  allies?: {id: string; name: string; text: string; onlyIf?: IslesSeasonGateV1}[];
  contracts: IslesSeasonContractV1[];
  reverseVariant: {map: string | null; title: string; rule: string};
  rewards: IslesSeasonRewardV1[];
}

export interface IslesSeasonsRulesV1 {
  calendar: {epoch: string; weeks: number; dayHours: number};
  honor: {legendary: number; floor: number};
  externalTargets: string[];
  list: IslesSeasonV1[];
}

/** The season of a date. */
export interface IslesSeasonNowV1 {
  season: IslesSeasonV1;
  /** Place of the season in the list, and how many whole cycles of the list came before (negative before the epoch). */
  index: number; cycle: number;
  /** Key of this very season of this very cycle: progress and standings are kept under it. */
  key: string;
  /** Start (included) and end (excluded), in milliseconds since the Unix epoch. */
  startsAt: number; endsAt: number;
  /** Week of the season (1 to `weeks`) and day of the season (1 to 7 × `weeks`). */
  week: number; day: number;
  /** Whole days left after today, and share of the season already gone (0 to 1). */
  daysLeft: number; progress: number;
}

/** What the hunter did in a season. `cosmetics` is kept from season to season: what is earned stays earned. */
export interface IslesSeasonProgressV1 {
  key: string;
  honor: number;
  /** Kills counted towards each contract not yet done. */
  kills: Record<string, number>;
  /** Contracts done. */
  done: string[];
  reverseWins: number;
  /** Whether the opening of the season was shown. */
  opened: boolean;
  cosmetics: string[];
}

/** A kill as the hunt reports it. `target` is the type or species killed; `legendary` the id of a named prey. */
export interface IslesSeasonKillV1 { target: string; legendary?: string; island: string; blade: boolean; night: boolean; dawnDusk: boolean; seen: boolean }

/** Length of a season in milliseconds. */
export function islesSeasonLengthV1(rules: IslesSeasonsRulesV1): number {
  return rules.calendar.weeks * 7 * rules.calendar.dayHours * 3600000;
}

function seasonKey(cycle: number, id: string): string { return "c" + cycle + "-" + id; }

/** The season under way at `nowMs`. Before the epoch the cycle runs backwards, so every date has a season. */
export function islesSeasonAtV1(rules: IslesSeasonsRulesV1, nowMs: number): IslesSeasonNowV1 {
  const epoch = Date.parse(rules.calendar.epoch), length = islesSeasonLengthV1(rules), count = rules.list.length;
  const slot = Math.floor((nowMs - epoch) / length), index = ((slot % count) + count) % count, cycle = Math.floor(slot / count);
  const startsAt = epoch + slot * length, endsAt = startsAt + length, gone = nowMs - startsAt;
  const dayMs = rules.calendar.dayHours * 3600000, day = Math.floor(gone / dayMs) + 1, days = rules.calendar.weeks * 7;
  const season = rules.list[index];
  return {season, index, cycle, key: seasonKey(cycle, season.id), startsAt, endsAt, week: Math.floor((day - 1) / 7) + 1, day,
    daysLeft: days - day, progress: gone / length};
}

/** The season under way and the `count - 1` next ones, in order. */
export function islesSeasonCalendarV1(rules: IslesSeasonsRulesV1, nowMs: number, count: number): IslesSeasonNowV1[] {
  const first = islesSeasonAtV1(rules, nowMs), length = islesSeasonLengthV1(rules);
  return Array.from({length: Math.max(0, count)}, (_, i) => i === 0 ? first : islesSeasonAtV1(rules, first.startsAt + i * length));
}

/** Date of a calendar entry as the menu shows it: « 23 novembre 2026 » (UTC). */
export function islesSeasonDateLabelV1(ms: number): string {
  const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const date = new Date(ms), day = date.getUTCDate();
  return (day === 1 ? "1er" : String(day)) + " " + months[date.getUTCMonth()] + " " + date.getUTCFullYear();
}

function gateOpen(gate: IslesSeasonGateV1 | undefined, flags: readonly string[]): boolean {
  return !gate || ((gate.all ?? []).every(flag => flags.includes(flag)) && !(gate.none ?? []).some(flag => flags.includes(flag)));
}

/** Contracts of a season for a hunter, given the flags of his story (`mara-spared`, `mara-killed`…). */
export function islesSeasonContractsV1(season: IslesSeasonV1, flags: readonly string[] = []): IslesSeasonContractV1[] {
  return season.contracts.filter(contract => gateOpen(contract.onlyIf, flags));
}

/** Named preys of a season for a hunter, given the flags of his story. */
export function islesSeasonLegendariesV1(season: IslesSeasonV1, flags: readonly string[] = []): IslesSeasonLegendaryV1[] {
  return season.legendaries.filter(legendary => gateOpen(legendary.onlyIf, flags));
}

/** Allies of circumstance of a season for a hunter (Mara la Grise when she was spared). */
export function islesSeasonAlliesV1(season: IslesSeasonV1, flags: readonly string[] = []): {id: string; name: string; text: string}[] {
  return (season.allies ?? []).filter(ally => gateOpen(ally.onlyIf, flags)).map(({id, name, text}) => ({id, name, text}));
}

/** A fresh progress for a season; the cosmetics already earned are carried over. */
export function createIslesSeasonProgressV1(key: string, cosmetics: readonly string[] = []): IslesSeasonProgressV1 {
  return {key, honor: 0, kills: {}, done: [], reverseWins: 0, opened: false, cosmetics: [...cosmetics]};
}

/** The progress for the season of `nowMs`: the one given when it is of that season, a fresh one otherwise (the cosmetics
 * are kept). `changed` tells a new season started: its opening is to be shown. */
export function islesSeasonProgressAtV1(progress: IslesSeasonProgressV1 | null, rules: IslesSeasonsRulesV1, nowMs: number): {progress: IslesSeasonProgressV1; now: IslesSeasonNowV1; changed: boolean} {
  const now = islesSeasonAtV1(rules, nowMs);
  if (progress && progress.key === now.key) return {progress, now, changed: false};
  return {progress: createIslesSeasonProgressV1(now.key, progress?.cosmetics ?? []), now, changed: true};
}

/** The progress with the opening marked as shown. */
export function islesSeasonOpenedV1(progress: IslesSeasonProgressV1): IslesSeasonProgressV1 {
  return progress.opened ? progress : {...progress, opened: true};
}

function conditionMet(condition: IslesSeasonConditionV1, kill: IslesSeasonKillV1): boolean {
  return condition === "any" || (condition === "blade" && kill.blade) || (condition === "night" && kill.night) ||
    (condition === "dawnDusk" && kill.dawnDusk) || (condition === "unseen" && !kill.seen);
}

/** Honour of the season after a gain or a fault (never under the floor of the data). */
export function islesSeasonHonorV1(progress: IslesSeasonProgressV1, rules: IslesSeasonsRulesV1, amount: number): IslesSeasonProgressV1 {
  if (!Number.isFinite(amount) || amount === 0) return progress;
  return {...progress, honor: Math.max(rules.honor.floor, Math.round(progress.honor + amount))};
}

/** A kill counted towards the contracts of the season: each open contract whose target, island and condition match gets
 * one kill; a contract that reaches its count is done and pays its reward as honour of the season. A named prey counts
 * for the contracts that name it, and for those of its type or species. Pure: the progress given is not modified. */
export function islesSeasonKillV1(progress: IslesSeasonProgressV1, rules: IslesSeasonsRulesV1, season: IslesSeasonV1, kill: IslesSeasonKillV1,
  flags: readonly string[] = []): {progress: IslesSeasonProgressV1; completed: IslesSeasonContractV1[]; honor: number} {
  const kills = {...progress.kills}, done = [...progress.done], completed: IslesSeasonContractV1[] = [];
  let honor = 0, touched = false;
  for (const contract of islesSeasonContractsV1(season, flags)) {
    if (done.includes(contract.id)) continue;
    if (contract.target !== kill.target && contract.target !== kill.legendary) continue;
    if (contract.island && contract.island !== kill.island) continue;
    if (!conditionMet(contract.condition, kill)) continue;
    touched = true;
    const count = (kills[contract.id] ?? 0) + 1;
    if (count >= (contract.count ?? 1)) { delete kills[contract.id]; done.push(contract.id); completed.push(contract); honor += contract.reward; }
    else kills[contract.id] = count;
  }
  if (!touched) return {progress, completed, honor};
  return {progress: islesSeasonHonorV1({...progress, kills, done}, rules, honor), completed, honor};
}

/** A win in the reverse hunt counted for the season. */
export function islesSeasonReverseWinV1(progress: IslesSeasonProgressV1): IslesSeasonProgressV1 {
  return {...progress, reverseWins: progress.reverseWins + 1};
}

/** Whether every contract of the season is done (the success « Saison »). */
export function islesSeasonCompleteV1(progress: IslesSeasonProgressV1, season: IslesSeasonV1, flags: readonly string[] = []): boolean {
  return islesSeasonContractsV1(season, flags).every(contract => progress.done.includes(contract.id));
}

/** Where the hunter stands for each reward of the season: what he has of its goal, whether he reached it, whether the
 * cosmetic is already his. Contracts of a branch of the story he is not on do not count. */
export function islesSeasonRewardsV1(progress: IslesSeasonProgressV1, season: IslesSeasonV1, flags: readonly string[] = []): {reward: IslesSeasonRewardV1; have: number; earned: boolean; owned: boolean}[] {
  const open = islesSeasonContractsV1(season, flags), contracts = open.filter(contract => progress.done.includes(contract.id)).length;
  return season.rewards.map(reward => {
    const have = reward.kind === "contracts" ? contracts : reward.kind === "honor" ? progress.honor : progress.reverseWins;
    // A season with fewer open contracts than a goal asks for all of them.
    const goal = reward.kind === "contracts" ? Math.min(reward.goal, open.length) : reward.goal;
    return {reward, have: Math.min(have, goal), earned: have >= goal, owned: progress.cosmetics.includes(reward.id)};
  });
}

/** The cosmetics earned and not yet owned are given: they stay after the season. */
export function islesSeasonClaimV1(progress: IslesSeasonProgressV1, season: IslesSeasonV1, flags: readonly string[] = []): {progress: IslesSeasonProgressV1; granted: IslesSeasonRewardV1[]} {
  const granted = islesSeasonRewardsV1(progress, season, flags).filter(item => item.earned && !item.owned).map(item => item.reward);
  if (!granted.length) return {progress, granted};
  return {progress: {...progress, cosmetics: [...progress.cosmetics, ...granted.map(reward => reward.id)]}, granted};
}

/** Progress read back from a save: anything that is not a sound progress gives null; odd fields are dropped. */
export function parseIslesSeasonProgressV1(raw: unknown): IslesSeasonProgressV1 | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.key !== "string" || !data.key) return null;
  const whole = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const strings = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length > 0))] : [];
  const kills: Record<string, number> = {};
  if (data.kills && typeof data.kills === "object") for (const [id, count] of Object.entries(data.kills as Record<string, unknown>)) if (whole(count) > 0) kills[id] = whole(count);
  return {key: data.key, honor: whole(data.honor), kills, done: strings(data.done), reverseWins: whole(data.reverseWins), opened: data.opened === true, cosmetics: strings(data.cosmetics)};
}
