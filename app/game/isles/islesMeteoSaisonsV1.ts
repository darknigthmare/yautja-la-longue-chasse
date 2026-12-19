/** The Isles V1 · playable weather on the ground and in-game seasons (Story ISLES-LOT-D).
 * Design: docs/ISLES_DECISIONS_DESIGN_20261215.md, LD8 (the weather changes the ground in a playable way) and GD8 (seasons
 * follow an in-game cycle of about two hours of play each). Data: app/game/data/islesMeteoSaisonsV1.json.
 *
 * - The season comes from the seconds of play spent in the archipelago, kept by the profile (`saisonsV1.seconds`). These
 *   climatic seasons are not the seasons of the real calendar of islesSeasonsV1.ts (contracts, legendaries, cosmetics).
 * - It weighs on the weather of islesWeatherV1 (weights of every climate, snow line), on the fauna that shows up (a filter
 *   added to `presentV1` of islesFaunaV1) and on the tint of the landscape.
 * - The ground remembers the last blocks of weather of the island: wetness (mud, fords in flood) and snow cover. It slows
 *   the hunter and changes the surface the tracks of islesEcosystemTracksV1 are laid on (mud and snow keep them longer).
 *
 * Pure and deterministic: no clock, no Math.random, the data is a parameter. Same seed, hour and play time, same answer. */

import type {IslesFaunaGroupV1, IslesFaunaRulesV1} from "./islesFaunaV1";
import type {IslesWeatherRulesV1} from "./islesWeatherV1";

/** One season of the data. */
export interface IslesSaisonDefV1 {
  label: string;
  note?: string;
  /** Multipliers of the weight of a weather type in every climate (1 when absent; 0 removes the type). */
  weather: Record<string, number>;
  /** Metres added to the snow line (negative: the snow comes lower). */
  snowLineOffset: number;
  /** Share of the groups that show up, by class of species and by species (1 when absent). */
  fauna: {classes: Record<string, number>; species: Record<string, number>};
  /** Colour washed over the landscape. */
  tint: {rgb: [number, number, number]; alpha: number};
}

/** One playable state of the ground: from which value it starts, how it slows, the tiles it touches, the track surface. */
export interface IslesSolRegleV1 { from: number; moveFactor: number; surfaces: string[]; trackSurface: string; label: string; note?: string }

/** Everything of islesMeteoSaisonsV1.json. */
export interface IslesMeteoSaisonsRulesV1 {
  version: number;
  cycle: {secondsPerSeason: number; order: string[]; transitionSeconds: number};
  seasons: Record<string, IslesSaisonDefV1>;
  ground: {
    lookbackBlocks: number;
    wetness: {gain: Record<string, number>; dry: Record<string, number>};
    snow: {gain: Record<string, number>; melt: Record<string, number>};
    mud: IslesSolRegleV1; flood: IslesSolRegleV1; snowCover: IslesSolRegleV1;
  };
}

/** The season at a play time. */
export interface IslesSaisonV1 {
  id: string; label: string;
  /** Place in `cycle.order`, and whole years of play before this one. */
  index: number; cycle: number;
  /** Share of the season gone (0 to 1) and seconds of play left in it. */
  progress: number; secondsLeft: number;
  /** Id of the season that follows. */
  next: string;
}

/** Wetness and snow cover of the ground, 0 to 1. */
export interface IslesSolV1 { wetness: number; snow: number }

/** What the ground does under one tile. `sec`: nothing. */
export type IslesSolEtatV1 = "sec" | "boue" | "crue" | "neige";

/** Effect of the ground on a tile: pace multiplier, surface the tracks are laid on, words for the interface. */
export interface IslesSolEffetV1 { state: IslesSolEtatV1; moveFactor: number; trackSurface: string | undefined; label: string }

/** What the profile keeps: the seconds of play the seasons count. */
export interface IslesSaisonsSaveV1 { seconds: number }

/** Bound of the play time kept (about 31 years of play). */
const MAX_SECONDS = 1e9;
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const validSeconds = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

/** The season of a play time in seconds. Anything that is not a finite time ≥ 0 is the start of the first season. */
export function islesSaisonAtV1(rules: IslesMeteoSaisonsRulesV1, playSeconds: unknown): IslesSaisonV1 {
  const order = rules.cycle.order, per = Math.max(1, rules.cycle.secondsPerSeason);
  const seconds = validSeconds(playSeconds) ? Math.min(MAX_SECONDS, playSeconds) : 0;
  const whole = Math.floor(seconds / per), index = whole % order.length, id = order[index];
  const progress = (seconds - whole * per) / per;
  return {id, label: rules.seasons[id]?.label ?? id, index, cycle: Math.floor(whole / order.length), progress,
    secondsLeft: per - (seconds - whole * per), next: order[(index + 1) % order.length]};
}

/** The weather rules of a season: every climate weight multiplied by the season's factor of its type. The input is never
 * changed; an unknown season gives the input itself. Cache the result per season (it is rebuilt otherwise). */
export function islesSaisonMeteoRulesV1<T extends IslesWeatherRulesV1>(weather: T, rules: IslesMeteoSaisonsRulesV1, seasonId: string): T {
  const season = rules.seasons[seasonId];
  if (!season) return weather;
  const climates: Record<string, Record<string, number>> = {};
  for (const [climate, weights] of Object.entries(weather.weatherRules.climates)) {
    const next: Record<string, number> = {};
    for (const [type, weight] of Object.entries(weights)) next[type] = weight * Math.max(0, season.weather[type] ?? 1);
    // A climate left without any weight keeps its own weights: the sky never goes blank.
    climates[climate] = Object.values(next).some(weight => weight > 0) ? next : {...weights};
  }
  return {...weather, weatherRules: {...weather.weatherRules, climates}};
}

/** Snow line of a season. `base`: the island's line (`null`: an island that never has snow, kept as is; `undefined`: the
 * general `coldAbove`, given as `coldAbove`). */
export function islesSaisonSnowLineV1(rules: IslesMeteoSaisonsRulesV1, seasonId: string, base: number | null | undefined, coldAbove: number): number | null {
  if (base === null) return null;
  return (base ?? coldAbove) + (rules.seasons[seasonId]?.snowLineOffset ?? 0);
}

/** FNV-1a of a text into [0, 1). */
function roll(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Whether a group of animals shows up in this season: always when the season's share for its species (else its class)
 * is 1 or more; otherwise a draw from the group key and the year of play, the same for every call. */
export function islesSaisonFaunePresenteV1(rules: IslesMeteoSaisonsRulesV1, seasonId: string, group: {key: string; species: string; cls?: string; cycle?: number}): boolean {
  const fauna = rules.seasons[seasonId]?.fauna;
  if (!fauna) return true;
  const share = fauna.species[group.species] ?? (group.cls !== undefined ? fauna.classes[group.cls] : undefined) ?? 1;
  if (share >= 1) return true;
  return roll(group.key + "|" + group.species + "|" + seasonId + "|" + (group.cycle ?? 0)) < Math.max(0, share);
}

/** The fauna rules of a season: the season's filter is added after the existing `presentV1` (populations), never instead. */
export function islesSaisonFaunaRulesV1<T extends Pick<IslesFaunaRulesV1, "presentV1">>(fauna: T, rules: IslesMeteoSaisonsRulesV1,
  season: Pick<IslesSaisonV1, "id" | "cycle">, classOf: (species: string) => string | undefined): T {
  const before = fauna.presentV1;
  return {...fauna, presentV1: (group: IslesFaunaGroupV1) => (before ? before(group) : true)
    && islesSaisonFaunePresenteV1(rules, season.id, {key: group.key, species: group.species, cls: classOf(group.species), cycle: season.cycle})};
}

/** Tint of the landscape: the season's colour, sliding to the next one over the last `transitionSeconds` of the season. */
export function islesSaisonTeinteV1(rules: IslesMeteoSaisonsRulesV1, season: IslesSaisonV1): {r: number; g: number; b: number; alpha: number} {
  const now = rules.seasons[season.id]?.tint ?? {rgb: [0, 0, 0], alpha: 0}, next = rules.seasons[season.next]?.tint ?? now;
  const span = Math.max(0, rules.cycle.transitionSeconds);
  const k = span > 0 ? clamp01(1 - season.secondsLeft / span) : 0;
  const mix = (a: number, b: number) => a + (b - a) * k;
  return {r: Math.round(mix(now.rgb[0], next.rgb[0])), g: Math.round(mix(now.rgb[1], next.rgb[1])), b: Math.round(mix(now.rgb[2], next.rgb[2])),
    alpha: Math.round(mix(now.alpha, next.alpha) * 1000) / 1000};
}

/** CSS colour of a tint (`rgb(r g b / a)`). */
export function islesSaisonTeinteCssV1(tint: {r: number; g: number; b: number; alpha: number}): string {
  return "rgb(" + tint.r + " " + tint.g + " " + tint.b + " / " + tint.alpha.toFixed(3) + ")";
}

/** One block of weather on the ground, counted for `share` of its length (0 to 1). */
function stepSol(rules: IslesMeteoSaisonsRulesV1, sol: IslesSolV1, type: string, share: number): IslesSolV1 {
  const g = rules.ground, dry = g.wetness.dry[type] ?? g.wetness.dry.default ?? 0, melt = g.snow.melt[type] ?? g.snow.melt.default ?? 0;
  return {wetness: clamp01(sol.wetness * (1 - clamp01(dry) * share) + (g.wetness.gain[type] ?? 0) * share),
    snow: clamp01(sol.snow * (1 - clamp01(melt) * share) + (g.snow.gain[type] ?? 0) * share)};
}

/** State of the ground after a run of weather blocks, the oldest first and the current one last; the current block counts
 * for `fraction` of its length (0 at its start). The run starts on a dry, bare ground. */
export function islesSolV1(rules: IslesMeteoSaisonsRulesV1, types: readonly string[], fraction = 1): IslesSolV1 {
  let sol: IslesSolV1 = {wetness: 0, snow: 0};
  types.forEach((type, i) => { sol = stepSol(rules, sol, type, i === types.length - 1 ? clamp01(fraction) : 1); });
  return {wetness: Math.round(sol.wetness * 1e6) / 1e6, snow: Math.round(sol.snow * 1e6) / 1e6};
}

/** The weather blocks the ground remembers at an absolute game hour: the `lookbackBlocks` before the current one (never
 * before hour 0) and the current one, each read at its start by `typeAt`. The caller keeps it per (island, block). */
export function islesSolHistoriqueV1(rules: IslesMeteoSaisonsRulesV1, typeAt: (hours: number) => string, hours: number, blockHours: number): {block: number; fraction: number; types: string[]} {
  const span = Math.max(1e-6, blockHours), h = Math.max(0, Number.isFinite(hours) ? hours : 0);
  const block = Math.floor(h / span), from = Math.max(0, block - Math.max(0, Math.floor(rules.ground.lookbackBlocks)));
  const types: string[] = [];
  for (let b = from; b <= block; b++) types.push(typeAt(b * span));
  return {block, fraction: (h - block * span) / span, types};
}

/** What the ground does under a tile kind: snow first (it covers the mud), then a ford in flood, then mud. Deep water,
 * walls and any tile a rule does not list stay as they are. */
export function islesSolEffetV1(rules: IslesMeteoSaisonsRulesV1, sol: IslesSolV1, tileKind: string | undefined): IslesSolEffetV1 {
  const g = rules.ground;
  if (tileKind !== undefined) {
    if (sol.snow >= g.snowCover.from && g.snowCover.surfaces.includes(tileKind)) return {state: "neige", moveFactor: g.snowCover.moveFactor, trackSurface: g.snowCover.trackSurface, label: g.snowCover.label};
    if (sol.wetness >= g.flood.from && g.flood.surfaces.includes(tileKind)) return {state: "crue", moveFactor: g.flood.moveFactor, trackSurface: g.flood.trackSurface, label: g.flood.label};
    if (sol.wetness >= g.mud.from && g.mud.surfaces.includes(tileKind)) return {state: "boue", moveFactor: g.mud.moveFactor, trackSurface: g.mud.trackSurface, label: g.mud.label};
  }
  return {state: "sec", moveFactor: 1, trackSurface: tileKind, label: ""};
}

/** Reads the stored play time of the seasons; anything that is not one gives null. */
export function normalizeIslesSaisonsSaveV1(raw: unknown): IslesSaisonsSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const seconds = (raw as Record<string, unknown>).seconds;
  return validSeconds(seconds) ? {seconds: Math.min(MAX_SECONDS, seconds)} : null;
}
