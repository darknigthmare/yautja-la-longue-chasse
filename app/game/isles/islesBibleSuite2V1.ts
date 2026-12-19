/**
 * The Isles V1 · Bible suite 2 (ISLES-BIBLE-SUITE2, 14 December 2026): three rules of the Bible made playable.
 *
 * - The world event of the season (MODE_THE_ISLES_20261121.md 18.1, 18.2): the events of islesSeasonEventsV1.ts for the
 *   season of the real date, given to the events of the archipelago as facets (people, weather, hazards) and the transports
 *   they stop held at their quay.
 * - The legendaries of the season (18.1): the named animals of the season, met like the legendaries of the islands.
 * - Death in the free hunt (11.4): the hunter rises at the last lair he visited, and rising there is not coming back alive.
 *
 * Pure and deterministic; IslesModeV1.tsx owns the clock, the world and the state. Data: app/game/data/islesBibleSuite2V1.json.
 * Audit: docs/isles/bible-couverture-suite2.md.
 */
import suite2Json from "../data/islesBibleSuite2V1.json";
import type {IslesActiveEventV1} from "./islesEventsV1";
import type {IslesFaunaLegendaryV1} from "./islesFaunaV1";
import {islesSeasonEventFacetsV1, islesSeasonEventLogV1, islesSeasonEventsActiveV1, islesSeasonEventsKeyV1, islesSeasonEventEffectsV1,
  type IslesSeasonActiveEventV1, type IslesSeasonEventsRulesV1} from "./islesSeasonEventsV1";
import {islesSeasonLegendariesV1, type IslesSeasonV1} from "./islesSeasonsV1";

/** Tuning of the suite 2 (see the note of the JSON). */
export interface IslesSuite2RulesV1 {
  seasonEvents: {enabled: boolean; holdTransports: boolean};
  seasonLegendaries: {enabled: boolean; chance: number; approachMeters: number; health: number; damage: number; dayIndexOffset: number};
  respawn: {enabled: boolean; graceLeaveFactor: number; fallbackText: string; text: string};
}

/** The rules of the data file. */
export const ISLES_SUITE2_RULES_V1 = suite2Json as unknown as IslesSuite2RulesV1;

// ------------------------------------------------------------------------------------------------- 1. season world event

/** The season events under way, as the archipelago needs them. */
export interface IslesSuite2SeasonEventsV1 {
  active: IslesSeasonActiveEventV1[];
  /** Facets in the shape of islesEventsV1: add them to its events. */
  facets: IslesActiveEventV1[];
  key: string;
  /** Kinds of transport the events stop. */
  stops: string[];
}

/** The events of the season `seasonId` (null: none but the events of the whole year) at `hours` game hours. */
export function islesSuite2SeasonEventsV1(rules: IslesSuite2RulesV1, events: IslesSeasonEventsRulesV1, seasonId: string | null, hours: number, seed: number,
  forcedAt: Record<string, number> = {}): IslesSuite2SeasonEventsV1 {
  if (!rules.seasonEvents.enabled) return {active: [], facets: [], key: "", stops: []};
  const active = islesSeasonEventsActiveV1(events, hours, seed, {seasons: seasonId ? [seasonId] : [], forcedAt});
  return {active, facets: islesSeasonEventFacetsV1(active), key: islesSeasonEventsKeyV1(active),
    stops: rules.seasonEvents.holdTransports ? islesSeasonEventEffectsV1(active).stopsTransports : []};
}

/** Whether an id is the one of a season facet (`event:island[:phase]`), not of an event of islesEventsV1. */
export function islesSuite2IsSeasonFacetV1(id: string, events: IslesSeasonEventsRulesV1): boolean {
  return events.list.some(rule => id.startsWith(rule.id + ":"));
}

/** Lines of the log between two sets of season events (start, end, new phase). */
export function islesSuite2SeasonLogV1(before: IslesSeasonActiveEventV1[], after: IslesSeasonActiveEventV1[]): string[] {
  return islesSeasonEventLogV1(before, after);
}

// ---------------------------------------------------------------------------------------------- 2. season legendaries

/** The animal legendaries of a season, in the shape of the legendaries of the islands (the human ones are left out). */
export function islesSuite2SeasonLegendsV1(rules: IslesSuite2RulesV1, season: IslesSeasonV1 | null, flags: readonly string[] = []): IslesFaunaLegendaryV1[] {
  if (!rules.seasonLegendaries.enabled || !season) return [];
  const r = rules.seasonLegendaries;
  return islesSeasonLegendariesV1(season, flags).flatMap(legend => legend.species
    ? [{id: legend.id, name: legend.name, species: legend.species, island: legend.island, zone: legend.zone, chance: r.chance, health: r.health, damage: r.damage, honor: legend.honor}]
    : []);
}

/** Whether a season legendary should be put in the world now: its island, not yet taken, met today (`metToday`, the draw
 * of islesFaunaLegendaryDayV1 with the index offset), the hunter near its zone and the animal not already there. */
export function islesSuite2LegendDueV1(rules: IslesSuite2RulesV1, legend: IslesFaunaLegendaryV1, ctx: {island: string | null; taken: readonly string[];
  metToday: boolean; zone: {x: number; z: number} | null; hunter: {x: number; z: number}; present: boolean}): boolean {
  if (ctx.island !== legend.island || ctx.taken.includes(legend.id) || !ctx.metToday || ctx.present || !ctx.zone) return false;
  return Math.hypot(ctx.hunter.x - ctx.zone.x, ctx.hunter.z - ctx.zone.z) < rules.seasonLegendaries.approachMeters;
}

// --------------------------------------------------------------------------------------------------------- 3. respawn

/** A lair of the surface the hunter can rise at. */
export interface IslesSuite2LairV1 { x: number; z: number; text: string }

/** Where the hunter rises: the last lair visited; `grace` while he has not left it since he rose there. */
export interface IslesSuite2RespawnStateV1 { lastLair: IslesSuite2LairV1 | null; grace: boolean }

export function createIslesSuite2RespawnV1(): IslesSuite2RespawnStateV1 { return {lastLair: null, grace: false}; }

/** One step of the living hunter: the lair he stands at becomes the last visited; the grace ends once he is far enough. */
export function stepIslesSuite2RespawnV1(rules: IslesSuite2RulesV1, state: IslesSuite2RespawnStateV1, lairs: readonly IslesSuite2LairV1[],
  at: {x: number; z: number}, radius: number): IslesSuite2RespawnStateV1 {
  if (state.grace && state.lastLair && Math.hypot(at.x - state.lastLair.x, at.z - state.lastLair.z) > radius * rules.respawn.graceLeaveFactor)
    state = {...state, grace: false};
  if (state.grace) return state;
  const here = lairs.find(lair => Math.hypot(lair.x - at.x, lair.z - at.z) < radius);
  return here && here !== state.lastLair ? {...state, lastLair: here} : state;
}

/** Where the hunter rises after a death, and the line of the log; the grace starts. Without a lair visited: `fallback`. */
export function islesSuite2RespawnV1(rules: IslesSuite2RulesV1, state: IslesSuite2RespawnStateV1, fallback: {x: number; z: number}):
  {state: IslesSuite2RespawnStateV1; at: {x: number; z: number}; text: string} {
  const lair = rules.respawn.enabled ? state.lastLair : null;
  const at = lair ? {x: lair.x, z: lair.z} : fallback;
  return {state: {...state, grace: !!lair}, at, text: rules.respawn.text.replace("{lair}", lair ? lair.text : rules.respawn.fallbackText)};
}

/** Whether standing at a lair now clears the alert: not while the hunter has not left the lair he rose at. */
export function islesSuite2LairClearsAlertV1(state: IslesSuite2RespawnStateV1): boolean { return !state.grace; }
