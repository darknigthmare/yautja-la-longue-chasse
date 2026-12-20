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
import {islesSeasonEventFacetsV1, islesSeasonEventLogV1, islesSeasonEventsActiveV1, islesSeasonEventsKeyV1, islesSeasonEventEffectsV1, islesSeasonEventFloodV1,
  type IslesSeasonActiveEventV1, type IslesSeasonEventsRulesV1} from "./islesSeasonEventsV1";
import {islesSeasonLegendariesV1, type IslesSeasonV1} from "./islesSeasonsV1";

/** How a season legendary stands apart from an animal of its species (ISLES-FINITIONS-MONDE): larger, its own coat, scars. */
export interface IslesSuite2LegendLookV1 {
  /** Factor on the scale of an ordinary animal of the species. */
  scale: number;
  /** Coat laid over the model of the species (the model itself is kept). */
  tint: string;
  /** Pale scars across the back: colour, how many, their width as a share of the body width and their thickness (m). */
  scars?: {color: string; count: number; width: number; depth: number};
  why?: string;
}
/** A part of the barrier that closes a flooded road: across the road (m), above the ground (m), size (length along the road, width, height). */
export interface IslesSuite2BarrierPartV1 { across: number; lift: number; size: [number, number, number]; color: string }
/** The flood of the season (ISLES-FINITIONS-MONDE, Bible 18.2). */
export interface IslesSuite2FloodRulesV1 {
  enabled: boolean;
  /** The water of a zone covers a square of this half-side around its anchor. */
  halfSideMeters: number;
  /** A road whose carriageway is under more water than this is cut. */
  cutDepthMeters: number;
  /** The barrier stands this far before the water, on the dry road. */
  barrierBackMeters: number;
  /** On foot, more water than this slows the hunter by `wadeFactor`. */
  wadeDepthMeters: number; wadeFactor: number;
  /** The water and the barriers are drawn within this distance of the hunter; the line is told within `noteMeters` of a barrier. */
  drawMeters: number; noteMeters: number;
  /** Line of the log; {depth} is the depth of the water beyond the barrier, in metres. */
  text: string;
  /** Colour and opacity of the water (what stands in it stays visible), and how far below the ground of the zone its volume starts. */
  water: {color: string; opacity?: number; below: number};
  barrier: IslesSuite2BarrierPartV1[];
}

/** Tuning of the suite 2 (see the note of the JSON). */
export interface IslesSuite2RulesV1 {
  seasonEvents: {enabled: boolean; holdTransports: boolean};
  seasonLegendaries: {enabled: boolean; chance: number; approachMeters: number; health: number; damage: number; dayIndexOffset: number;
    looks?: Record<string, IslesSuite2LegendLookV1>};
  respawn: {enabled: boolean; graceLeaveFactor: number; fallbackText: string; text: string; save?: boolean};
  flood?: IslesSuite2FloodRulesV1;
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
  /** Depth of the flood water by zone, in metres above the ground of the zone (ISLES-FINITIONS-MONDE); absent: none. */
  flood?: Record<string, number>;
}

/** The events of the season `seasonId` (null: none but the events of the whole year) at `hours` game hours. */
export function islesSuite2SeasonEventsV1(rules: IslesSuite2RulesV1, events: IslesSeasonEventsRulesV1, seasonId: string | null, hours: number, seed: number,
  forcedAt: Record<string, number> = {}): IslesSuite2SeasonEventsV1 {
  if (!rules.seasonEvents.enabled) return {active: [], facets: [], key: "", stops: []};
  const active = islesSeasonEventsActiveV1(events, hours, seed, {seasons: seasonId ? [seasonId] : [], forcedAt});
  const effects = islesSeasonEventEffectsV1(active), flood: Record<string, number> = {};
  if (rules.flood?.enabled) for (const zone of Object.keys(effects.flood)) { const depth = islesSeasonEventFloodV1(active, zone); if (depth > 0) flood[zone] = depth; }
  return {active, facets: islesSeasonEventFacetsV1(active), key: islesSeasonEventsKeyV1(active),
    stops: rules.seasonEvents.holdTransports ? effects.stopsTransports : [], flood};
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

/** The look of a season legendary from the id of its animal (`leg:` and the id of the legendary), or null for any other animal. */
export function islesSuite2LegendLookV1(rules: IslesSuite2RulesV1, animalId: string): IslesSuite2LegendLookV1 | null {
  if (!animalId.startsWith("leg:")) return null;
  return rules.seasonLegendaries.looks?.[animalId.slice(4)] ?? null;
}

// ------------------------------------------------------------------------------------------------------ 2b. season flood

/** A zone under the flood: the square of its water, the level of the water and its depth above the ground of the zone. */
export interface IslesSuite2FloodZoneV1 { zone: string; x: number; z: number; half: number; ground: number; level: number; depth: number }
/** A barrier across a flooded road: where it stands, its heading (along the road, towards the water) and the zone beyond it. */
export interface IslesSuite2FloodBarrierV1 { id: string; x: number; z: number; facing: number; zone: string; depth: number }

/** The zones under water, from the depths of the season (`flood` of the season events), the anchors and their altitude. */
export function islesSuite2FloodZonesV1(rules: IslesSuite2RulesV1, flood: Record<string, number> | undefined, sites: readonly {id: string; x: number; z: number}[],
  altitude: (id: string) => number): IslesSuite2FloodZoneV1[] {
  const f = rules.flood;
  if (!f?.enabled || !flood) return [];
  return Object.entries(flood).flatMap(([zone, depth]) => {
    const site = sites.find(item => item.id === zone);
    if (!site || !(depth > 0)) return [];
    const ground = altitude(zone);
    return [{zone, x: site.x, z: site.z, half: f.halfSideMeters, ground, level: ground + depth, depth}];
  });
}

/** The flood zone over a point, or null. */
export function islesSuite2FloodAtV1(zones: readonly IslesSuite2FloodZoneV1[], x: number, z: number): IslesSuite2FloodZoneV1 | null {
  for (const zone of zones) if (Math.abs(x - zone.x) <= zone.half && Math.abs(z - zone.z) <= zone.half) return zone;
  return null;
}

/** Depth of the flood water over a ground at height `groundY` (m), 0 out of the water. */
export function islesSuite2FloodDepthV1(zones: readonly IslesSuite2FloodZoneV1[], x: number, z: number, groundY: number): number {
  const zone = islesSuite2FloodAtV1(zones, x, z);
  return zone ? Math.max(0, zone.level - groundY) : 0;
}

/**
 * The roads the flood cuts and the barriers that close them. `roads` are those of the network (points in tiles, as
 * IslesArchipelagoWorldV1.roads gives them); `heightAt` the height of a tile. A run of the road under more than
 * `cutDepthMeters` of water is cut: a barrier stands `barrierBackMeters` before it on the dry road, at each end where the
 * road comes out of the water (a road that starts in the water has no barrier at that end).
 */
export function islesSuite2FloodCutsV1(rules: IslesSuite2RulesV1, zones: readonly IslesSuite2FloodZoneV1[],
  roads: readonly {type: string; from?: string; to?: string; points: [number, number][]}[], tileMeters: number,
  heightAt: (tx: number, tz: number) => number): {barriers: IslesSuite2FloodBarrierV1[]; cutRoads: number} {
  const f = rules.flood, barriers: IslesSuite2FloodBarrierV1[] = [];
  let cutRoads = 0;
  if (!f?.enabled || !zones.length) return {barriers, cutRoads};
  const reach = Math.max(...zones.map(zone => zone.half));
  roads.forEach((road, index) => {
    const pts = road.points;
    if (pts.length < 3) return;
    const metres = (k: number) => ({x: (pts[k][0] + 0.5) * tileMeters, z: (pts[k][1] + 0.5) * tileMeters});
    // Quick reject: no point of the road near any flood zone.
    if (!pts.some((_, k) => { const p = metres(k); return zones.some(zone => Math.abs(p.x - zone.x) <= zone.half + reach && Math.abs(p.z - zone.z) <= zone.half + reach); })) return;
    const wet = pts.map((point, k) => { const p = metres(k), zone = islesSuite2FloodAtV1(zones, p.x, p.z); return zone && zone.level - heightAt(point[0], point[1]) > f.cutDepthMeters ? zone : null; });
    if (!wet.some(Boolean)) return;
    cutRoads++;
    // From the first wet point `k`, back along the dry road (`away`: -1 or 1) until `barrierBackMeters` are walked; the
    // barrier faces the water.
    const place = (k: number, away: number, zone: IslesSuite2FloodZoneV1, end: string) => {
      const water = metres(k);
      let at = k, walked = 0;
      while (walked < f.barrierBackMeters && at + away >= 0 && at + away < pts.length && !wet[at + away]) {
        const a = metres(at), b = metres(at + away);
        walked += Math.hypot(b.x - a.x, b.z - a.z); at += away;
      }
      if (at === k) return;
      const a = metres(at);
      barriers.push({id: "crue:" + index + ":" + end, x: a.x, z: a.z, facing: Math.atan2(water.x - a.x, water.z - a.z), zone: zone.zone, depth: Math.round((zone.level - zone.ground) * 10) / 10});
    };
    for (let k = 1; k < pts.length; k++) {
      if (wet[k] && !wet[k - 1]) place(k, -1, wet[k]!, k + "a");
      if (!wet[k] && wet[k - 1]) place(k - 1, 1, wet[k - 1]!, k + "b");
    }
  });
  return {barriers, cutRoads};
}

/** A simple volume to draw (a decor of the scene): position, heading, size (length along the heading, width, height) and colour. */
export interface IslesSuite2DecorV1 { id: string; x: number; y: number; z: number; facing: number; size: [number, number, number]; color: string; opacity?: number }

/** What the flood draws near a point: the water of each zone (a flat volume up to its level) and the parts of the barriers. */
export function islesSuite2FloodDecorV1(rules: IslesSuite2RulesV1, zones: readonly IslesSuite2FloodZoneV1[], barriers: readonly IslesSuite2FloodBarrierV1[],
  near: {x: number; z: number}, groundAt: (x: number, z: number) => number): IslesSuite2DecorV1[] {
  const f = rules.flood, out: IslesSuite2DecorV1[] = [];
  if (!f?.enabled) return out;
  for (const zone of zones) {
    if (Math.max(Math.abs(near.x - zone.x) - zone.half, Math.abs(near.z - zone.z) - zone.half) > f.drawMeters) continue;
    const base = zone.ground - f.water.below;
    out.push({id: "crue:eau:" + zone.zone, x: zone.x, y: base, z: zone.z, facing: 0, size: [zone.half * 2, zone.half * 2, zone.level - base], color: f.water.color,
      ...(f.water.opacity !== undefined ? {opacity: f.water.opacity} : {})});
  }
  for (const barrier of barriers) {
    if (Math.hypot(barrier.x - near.x, barrier.z - near.z) > f.drawMeters) continue;
    const ground = groundAt(barrier.x, barrier.z), rx = Math.cos(barrier.facing), rz = -Math.sin(barrier.facing);
    f.barrier.forEach((part, k) => out.push({id: barrier.id + ":" + k, x: barrier.x + rx * part.across, y: ground + part.lift, z: barrier.z + rz * part.across,
      facing: barrier.facing, size: part.size, color: part.color}));
  }
  return out;
}

/** The line of the log at a barrier: when the hunter comes within `noteMeters` of one not yet told. */
export function islesSuite2FloodNoteV1(rules: IslesSuite2RulesV1, barriers: readonly IslesSuite2FloodBarrierV1[], at: {x: number; z: number},
  told: ReadonlySet<string>): {id: string; text: string} | null {
  const f = rules.flood;
  if (!f?.enabled) return null;
  const barrier = barriers.find(item => !told.has(item.id) && Math.hypot(item.x - at.x, item.z - at.z) < f.noteMeters);
  return barrier ? {id: barrier.id, text: f.text.replace("{depth}", barrier.depth.toLocaleString("fr-FR"))} : null;
}

/** Factor on the walking speed of the hunter in the flood water: `wadeFactor` beyond `wadeDepthMeters`, else 1. */
export function islesSuite2FloodWadeV1(rules: IslesSuite2RulesV1, depth: number): number {
  const f = rules.flood;
  return f?.enabled && depth > f.wadeDepthMeters ? f.wadeFactor : 1;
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

/** What the profile keeps of the last lair visited (`suite2RespawnV1` of the profile of the Isles, ISLES-FINITIONS-MONDE). */
export interface IslesSuite2RespawnSaveV1 { lair: string; x: number; z: number }

/** The last lair visited, as the profile keeps it; null when none, or when the data keep it out of the save. */
export function islesSuite2RespawnSaveV1(rules: IslesSuite2RulesV1, state: IslesSuite2RespawnStateV1): IslesSuite2RespawnSaveV1 | null {
  if (!rules.respawn.save || !state.lastLair) return null;
  return {lair: state.lastLair.text, x: Math.round(state.lastLair.x * 10) / 10, z: Math.round(state.lastLair.z * 10) / 10};
}

/** The state of a new session from the saved lair: the lair of the world with the same text (the nearest one to the saved
 * point when several share it), no grace. A save without the field, or a lair the world no longer has, gives no lair. */
export function islesSuite2RespawnRestoreV1(rules: IslesSuite2RulesV1, saved: IslesSuite2RespawnSaveV1 | null | undefined,
  lairs: readonly IslesSuite2LairV1[]): IslesSuite2RespawnStateV1 {
  if (!rules.respawn.save || !saved) return createIslesSuite2RespawnV1();
  const same = lairs.filter(lair => lair.text === saved.lair).sort((a, b) => Math.hypot(a.x - saved.x, a.z - saved.z) - Math.hypot(b.x - saved.x, b.z - saved.z));
  return {lastLair: same[0] ?? null, grace: false};
}

