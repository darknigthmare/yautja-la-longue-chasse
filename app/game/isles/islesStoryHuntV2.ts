/**
 * The Isles V2 · what the Bible adds to the hunt without touching its modules: the bounties still missing and their return
 * with a new head (I-AN-41), the contracts drawn by reputation (I-AN-40), the conditions under which the nine legendaries
 * appear (I-AN-42), and Hale's Pride as the decisive prey of I-MP-02 (decision of 13 December 2026). Sources:
 * docs/campagne/ISLES_FICHES_MISSIONS_20261122.md (sections 2 and 4.1) and ISLES_PRODUCTION_COMPLETE_20261121.md (sections
 * 6.1 and 19.2). Data: app/game/data/islesStoryV2.json.
 *
 * Every function here returns extended rules for the existing engines (islesArchipelagoHuntV1, islesMissionsV1,
 * islesBossV1): they are overlays, the engines and their data stay as they are. Pure and deterministic.
 */
import type {IslesHuntBountyRuleV1, IslesHuntConditionV1, IslesHuntRulesV1, IslesHuntTemplateV1} from "./islesArchipelagoHuntV1";
import type {IslesBossDefV1, IslesBossesRulesV1, IslesBossWeaponV1} from "./islesBossV1";
import type {IslesMissionStepV1, IslesMissionsRulesV1} from "./islesMissionsV1";

/** A bounty of the Bible added here: it may go out at night only, and need a flag of the world (Ironhook open). */
export type IslesStoryBountyV2 = IslesHuntBountyRuleV1 & {nightOnly?: boolean; requiresFlag?: string;
  /** A bounty the clan adds beyond the twelve of the Bible (Story ISLES-LOT-S): one on each island at least. */
  clan?: boolean};

/** A contract of the altar of Verdant (islesFreeHuntV1.json, `contracts.templates`), with its rank of reputation. */
export interface IslesStoryVerdantTemplateV2 { id: string; minReputation: number; target: string; condition: IslesHuntConditionV1; reward: number; count?: number; text: string }

export interface IslesStoryLegendaryConditionV2 {
  night?: boolean; moonless?: boolean; alertMax?: number; tide?: "high" | "low";
  /** The hunter is in this zone; at dusk; in the morning; the weather is one of these; rain stopped a short while ago. */
  zone?: string; dusk?: boolean; morning?: boolean; weather?: string[]; afterRain?: boolean;
  radio?: {topic: string; count: number}; flag?: string;
  /** At least one of these flags is set (the Caporal: the siege won, `siege-ironhook-done`, or the old `siegeDone`). */
  flagsAny?: string[];
}

export interface IslesStoryLegendaryV2 { id: string; pnj: string; name: string; island: string; kind: string; existing?: string; text: string; condition: IslesStoryLegendaryConditionV2 }

/** The parts of islesStoryV2.json this module reads. */
export interface IslesStoryHuntRulesV2 {
  bounties: {returnDays: number; growth: number; maxGrowth: number; returnLabel: string; list: IslesStoryBountyV2[]};
  contracts: {gates: Record<string, number>; templates: (IslesHuntTemplateV1 & {minReputation: number})[]; verdantTemplates: IslesStoryVerdantTemplateV2[]};
  legendaries: {duskHours: [number, number]; morningHours: [number, number]; afterRainHours: number; list: IslesStoryLegendaryV2[]};
  decisivePrey: {mission: string; beforeKind: IslesMissionStepV1["kind"]; legendary: string; bladeBonusHonor: number; bladeText: string;
    step: IslesMissionStepV1; boss: IslesBossDefV1};
}

/** What the hunt of the day depends on. `claims`: the game day each bounty was claimed, by the id it was claimed under. */
export interface IslesStoryHuntContextV2 { reputation: number; day: number; night?: boolean; flags?: readonly string[]; claims?: Record<string, number> }

/** Id a bounty is placed and claimed under at its `generation`th head (1: the first, its own id). */
export function islesStoryBountyIdV2(id: string, generation: number): string {
  return generation <= 1 ? id : id + "~" + generation;
}

/**
 * The head of a bounty that may stand today: the first generation not yet claimed, when the one before it was claimed at
 * least `returnDays` game days ago. Each return multiplies health and reward by `growth`, `maxGrowth` times at most. Null
 * while the next head has not come yet.
 */
export function islesStoryBountyHeadV2<T extends IslesHuntBountyRuleV1>(rules: IslesStoryHuntRulesV2, bounty: T, claims: Record<string, number>, day: number): T | null {
  let generation = 1;
  while (claims[islesStoryBountyIdV2(bounty.id, generation)] !== undefined && generation < 1000) generation += 1;
  if (generation === 1) return bounty;
  if (day - claims[islesStoryBountyIdV2(bounty.id, generation - 1)] < rules.bounties.returnDays) return null;
  const factor = Math.pow(rules.bounties.growth, Math.min(generation - 1, rules.bounties.maxGrowth));
  return {...bounty, id: islesStoryBountyIdV2(bounty.id, generation), name: rules.bounties.returnLabel.split("{name}").join(bounty.name),
    health: Math.round(bounty.health * factor), reward: Math.round(bounty.reward * factor)};
}

/** A copy of an object without some of its keys. */
function without<T extends object, K extends keyof T>(value: T, keys: readonly K[]): Omit<T, K> {
  const dropped = new Set<PropertyKey>(keys);
  return Object.fromEntries(Object.entries(value).filter(([key]) => !dropped.has(key))) as Omit<T, K>;
}

/** The contracts a rank of reputation may read among templates: a gated one from its rank, an ungated one from rank 1. */
function gated<T extends {id: string}>(rules: IslesStoryHuntRulesV2, templates: readonly T[], reputation: number): T[] {
  return templates.filter(item => reputation >= (rules.contracts.gates[item.id] ?? 1));
}

/**
 * The rules of the hunt of the archipelago for today (islesArchipelagoHuntV1): the twelve bounties of the Bible (the ones
 * already there, then the ones of this data), each under the head that may stand today; and the contracts a hunter of this
 * reputation may be given. The number of contracts a day stays the one of the free hunt.
 */
export function islesStoryHuntRulesV2(hunt: IslesHuntRulesV1, rules: IslesStoryHuntRulesV2, ctx: IslesStoryHuntContextV2): IslesHuntRulesV1 {
  const claims = ctx.claims ?? {}, flags = ctx.flags ?? [];
  const known = new Set(hunt.bounties.list.map(item => item.id));
  const added = rules.bounties.list.filter(item => !known.has(item.id) && (!item.nightOnly || ctx.night === true) && (item.requiresFlag === undefined || flags.includes(item.requiresFlag)))
    .map(item => without(item, ["nightOnly", "requiresFlag"]) as IslesHuntBountyRuleV1);
  const list = [...hunt.bounties.list, ...added].flatMap(bounty => { const head = islesStoryBountyHeadV2(rules, bounty, claims, ctx.day); return head ? [head] : []; });
  const more = rules.contracts.templates.filter(item => ctx.reputation >= item.minReputation).map(item => without(item, ["minReputation"]) as IslesHuntTemplateV1);
  return {...hunt, bounties: {...hunt.bounties, list}, contracts: {...hunt.contracts, templates: [...gated(rules, hunt.contracts.templates, ctx.reputation), ...more]}};
}

/** The contracts of the altar of Verdant (the `contracts` of the free hunt) for a reputation: gated ones from their rank, and
 * the ones this data adds. `perDay` and everything else is kept. */
export function islesStoryVerdantContractsV2<T extends {templates: {id: string}[]}>(contracts: T, rules: IslesStoryHuntRulesV2, reputation: number): T {
  const more = rules.contracts.verdantTemplates.filter(item => reputation >= item.minReputation).map(item => without(item, ["minReputation"]));
  return {...contracts, templates: [...gated(rules, contracts.templates, reputation), ...more]};
}

/** What the world tells about the moment, to know whether a legendary appears. */
export interface IslesStoryLegendaryMomentV2 {
  hour: number; night: boolean; moonless: boolean; alert: number; weather: string | null;
  tide?: "high" | "low" | null; zone?: string | null;
  /** Game hours since the rain stopped (null: it has not rained, or it still rains). */
  hoursSinceRain?: number | null;
  radio?: Record<string, number>; flags?: readonly string[];
}

const within = (hour: number, [from, to]: [number, number]) => hour >= from && hour < to;

/** Whether a legendary of the Bible appears now: every part of its condition must hold. */
export function islesStoryLegendaryAppearsV2(rules: IslesStoryHuntRulesV2, legendary: IslesStoryLegendaryV2, moment: IslesStoryLegendaryMomentV2): boolean {
  const c = legendary.condition, set = rules.legendaries;
  return (c.night === undefined || moment.night === c.night) && (c.moonless === undefined || moment.moonless === c.moonless) &&
    (c.alertMax === undefined || moment.alert <= c.alertMax) && (c.tide === undefined || moment.tide === c.tide) &&
    (c.zone === undefined || moment.zone === c.zone) && (!c.dusk || within(moment.hour, set.duskHours)) && (!c.morning || within(moment.hour, set.morningHours)) &&
    (c.weather === undefined || (moment.weather !== null && c.weather.includes(moment.weather))) &&
    (!c.afterRain || (moment.hoursSinceRain !== null && moment.hoursSinceRain !== undefined && moment.hoursSinceRain <= set.afterRainHours)) &&
    (c.radio === undefined || (moment.radio?.[c.radio.topic] ?? 0) >= c.radio.count) && (c.flag === undefined || (moment.flags ?? []).includes(c.flag)) &&
    (c.flagsAny === undefined || c.flagsAny.some(flag => (moment.flags ?? []).includes(flag)));
}

/** The legendaries of an island (all of them when absent) that appear now. */
export function islesStoryLegendariesNowV2(rules: IslesStoryHuntRulesV2, moment: IslesStoryLegendaryMomentV2, island?: string): IslesStoryLegendaryV2[] {
  return rules.legendaries.list.filter(item => (island === undefined || item.island === island) && islesStoryLegendaryAppearsV2(rules, item, moment));
}

/** The missions with the decisive prey: its `boss` step is set before the first step of kind `beforeKind` of its mission (at
 * the end when there is none). A mission that already has the step is left as it is. */
export function islesStoryMissionRulesV2(missions: IslesMissionsRulesV1, rules: IslesStoryHuntRulesV2): IslesMissionsRulesV1 {
  const prey = rules.decisivePrey;
  return {...missions, list: missions.list.map(mission => {
    if (mission.id !== prey.mission || mission.steps.some(step => step.kind === "boss" && step.boss === prey.boss.id)) return mission;
    const found = mission.steps.findIndex(step => step.kind === prey.beforeKind), at = found < 0 ? mission.steps.length : found;
    return {...mission, steps: [...mission.steps.slice(0, at), prey.step, ...mission.steps.slice(at)]};
  })};
}

/** Lot AD: a legendary hooked to a mission of the islands from islesStoryV2.json (`legendaryHooks`). */
export interface IslesStoryLegendaryHookV2 { mission: string; step: Extract<IslesMissionStepV1, {kind: "legendary"}> }

/** Lot AD: the missions with the hooked legendaries — each `step` is added at the end of its mission, unless a step of the
 * mission already names that legendary (the mission file hooked it itself) or the mission is unknown. Without hooks, the
 * rules are returned as they are. The reward is not changed (rule of lot W). */
export function islesStoryLegendaryHooksV2(missions: IslesMissionsRulesV1, hooks: {list: IslesStoryLegendaryHookV2[]} | null | undefined): IslesMissionsRulesV1 {
  if (!hooks?.list.length) return missions;
  let changed = false;
  const list = missions.list.map(mission => {
    const added = hooks.list.filter(hook => hook.mission === mission.id && !mission.steps.some(step => step.kind === "legendary" && step.legendary === hook.step.legendary));
    if (!added.length) return mission;
    changed = true;
    return {...mission, steps: [...mission.steps, ...added.map(hook => hook.step)]};
  });
  return changed ? {...missions, list} : missions;
}

/** The bosses with the decisive prey among them (islesBossV1 then runs its fight). */
export function islesStoryBossRulesV2(bosses: IslesBossesRulesV1, rules: IslesStoryHuntRulesV2): IslesBossesRulesV1 {
  return {...bosses, bosses: {...bosses.bosses, [rules.decisivePrey.boss.id]: rules.decisivePrey.boss}};
}

/** Whether a legendary of the living world is held back for the mission: the decisive prey, until its mission is done. */
export function islesStoryLegendaryHeldV2(rules: IslesStoryHuntRulesV2, legendaryId: string, missionsDone: Record<string, "done">): boolean {
  return legendaryId === rules.decisivePrey.legendary && missionsDone[rules.decisivePrey.mission] !== "done";
}

/** The supplement of honour of the decisive prey: given when the last blow was a blade (« Hale's Pride au corps à corps »). */
export function islesStoryDecisivePreyBonusV2(rules: IslesStoryHuntRulesV2, lastBlow: IslesBossWeaponV1): {honor: number; text: string} | null {
  if (lastBlow !== "blade") return null;
  const honor = rules.decisivePrey.bladeBonusHonor;
  return {honor, text: rules.decisivePrey.bladeText.split("{n}").join(String(honor))};
}
