/**
 * The Isles V1 · events of a season, and the side hunt « La grande roue »: the hurricane over Saltmarsh, the mutiny of
 * Blackrock spilling into Calder, the fire of Grayhaven (« Les cendres »), the meeting on top of the stopped wheel of
 * Gull Pier. An event of a season has a standing state, which lasts as long as its season (flooded zones, cut roads,
 * stopped ferries, people of the zones), and strong times drawn day after day from the seed, cut into phases.
 * Pure and deterministic: the season comes from the caller (islesSeasonsV1.ts reads it from the real date), the hours are
 * those of the game clock. This module extends islesEventsV1.ts without changing it: `islesSeasonEventFacetsV1` gives
 * events of that module's shape, so its people, weather and hazard functions apply as they are.
 * Data: app/game/data/islesSeasonEventsV1.json; design: docs/campagne/MODE_THE_ISLES_20261121.md, section 18.2,
 * docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md, section 21, and
 * docs/campagne/ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md, sections 6 and 10.8.
 */
import type {IslesActiveEventV1, IslesEventHazardV1, IslesEventZoneV1} from "./islesEventsV1";

/** Projectiles around a zone of an island (debris of the hurricane, burning branches). */
export interface IslesSeasonEventHazardV1 extends IslesEventHazardV1 { island: string }

/** What an event changes, in its standing state or in one phase of a strong time. */
export interface IslesSeasonEventEffectsV1 {
  /** Population tables, island by island then zone by zone. */
  zones?: Record<string, Record<string, IslesEventZoneV1>>;
  /** Weather type forced, island by island. */
  weather?: Record<string, string>;
  /** Kinds of transport stopped in the whole archipelago. */
  stopsTransports?: string[];
  /** Kinds of road cut, island by island. */
  closedRoadKinds?: Record<string, string[]>;
  /** Depth of water in metres, zone by zone. */
  flood?: Record<string, number>;
  /** Factor of the exposure to the contamination, zone by zone. */
  contamination?: Record<string, number>;
  hazard?: IslesSeasonEventHazardV1;
}

/** One phase of a strong time: it starts at the share `from` (0 to 1) of its length. */
export interface IslesSeasonEventPhaseV1 { id: string; label: string; from: number; text: string; effects: IslesSeasonEventEffectsV1 }

/** A strong time: drawn for a game day with `chance`, it starts at `startHour` and lasts `hours` game hours. */
export interface IslesSeasonEventSurgeV1 { label: string; chance: number; startHour: number; hours: number; start: string; end: string; phases: IslesSeasonEventPhaseV1[] }

/** The meeting on top of the wheel: where, how high, how close, and what it pays. */
export interface IslesGrandeRoueRulesV1 {
  zone: string; chiefType: string; chiefLabel: string;
  /** Height of the summit above the foot of the wheel, and how far under it still counts. */
  summitMeters: number; summitTolerance: number;
  /** Distance to the axis of the wheel that counts as the summit, and radius of the guarded ground around its foot. */
  reachRadius: number; perimeterMeters: number;
  /** Honour for reaching the summit unseen, and for winning the fight up there. */
  reward: number; fightReward: number;
  texts: {approach: string; climb: string; reached: string; seen: string; won: string; over: string};
}

/** One event of the data. */
export interface IslesSeasonEventRuleV1 {
  id: string; label: string; kind: "saison" | "annexe";
  /** Season its standing state lasts with; null for an event of the whole year. */
  season: string | null;
  islands: string[];
  start: string; end: string;
  standing?: IslesSeasonEventEffectsV1;
  surge?: IslesSeasonEventSurgeV1;
  meeting?: IslesGrandeRoueRulesV1;
}

export interface IslesSeasonEventsRulesV1 { forceable: string[]; list: IslesSeasonEventRuleV1[] }

/** A strong time under way: its hours, its phase, and the share of its length already gone. */
export interface IslesSeasonSurgeNowV1 { from: number; to: number; forced: boolean; phase: IslesSeasonEventPhaseV1; phaseIndex: number; phaseFrom: number; progress: number }

/** An event under way: its standing state, a strong time, or both. */
export interface IslesSeasonActiveEventV1 { rule: IslesSeasonEventRuleV1; standing: boolean; surge: IslesSeasonSurgeNowV1 | null }

/** What decides the events under way besides the hour and the seed. */
export interface IslesSeasonEventsContextV1 {
  /** Seasons whose events are on: the one of the real date, and those a side mission opened early (I-AN-28). */
  seasons?: readonly string[];
  /** Game hour each forced strong time was forced at. */
  forcedAt?: Record<string, number>;
}

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function idNumber(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h | 0;
}

/** Whether the strong time of an event is drawn for a game day (day 0 starts at hour 0 of the game clock). */
export function islesSeasonSurgeDrawnV1(rule: IslesSeasonEventRuleV1, day: number, seed: number): boolean {
  return !!rule.surge && hash(seed, day, idNumber(rule.id)) < rule.surge.chance;
}

function surgeAt(surge: IslesSeasonEventSurgeV1, from: number, hours: number, forced: boolean): IslesSeasonSurgeNowV1 {
  const progress = (hours - from) / surge.hours;
  let phaseIndex = 0;
  surge.phases.forEach((phase, index) => { if (progress >= phase.from) phaseIndex = index; });
  const phase = surge.phases[phaseIndex];
  return {from, to: from + surge.hours, forced, phase, phaseIndex, phaseFrom: from + phase.from * surge.hours, progress};
}

/** Events under way at `hours` game hours. The standing state of an event lasts while its season is on; its strong time
 * is drawn for today, or for yesterday when it runs past midnight, and can be forced (it then lasts its usual length from
 * the hour it was forced at, in or out of its season). */
export function islesSeasonEventsActiveV1(rules: IslesSeasonEventsRulesV1, hours: number, seed: number, context: IslesSeasonEventsContextV1 = {}): IslesSeasonActiveEventV1[] {
  const day = Math.floor(hours / 24), seasons = context.seasons ?? [], forcedAt = context.forcedAt ?? {}, active: IslesSeasonActiveEventV1[] = [];
  for (const rule of rules.list) {
    const on = rule.season === null || seasons.includes(rule.season);
    let surge: IslesSeasonSurgeNowV1 | null = null;
    if (rule.surge) {
      const forced = forcedAt[rule.id];
      if (forced !== undefined && rules.forceable.includes(rule.id) && hours >= forced && hours < forced + rule.surge.hours) surge = surgeAt(rule.surge, forced, hours, true);
      else if (on) for (const d of [day, day - 1]) {
        if (d < 0 || !islesSeasonSurgeDrawnV1(rule, d, seed)) continue;
        const from = d * 24 + rule.surge.startHour;
        if (hours >= from && hours < from + rule.surge.hours) { surge = surgeAt(rule.surge, from, hours, false); break; }
      }
    }
    const standing = on && !!rule.standing;
    if (standing || surge) active.push({rule, standing, surge});
  }
  return active;
}

/** Key that changes whenever the events under way, or the phase of one of them, change. */
export function islesSeasonEventsKeyV1(active: IslesSeasonActiveEventV1[]): string {
  return active.map(event => event.rule.id + (event.standing ? "+" : "") + (event.surge ? "@" + event.surge.from + ":" + event.surge.phase.id : "")).sort().join("|");
}

/** Effects of one event now: its standing state, with those of the phase of its strong time over it. A phase replaces
 * the table of a zone, the weather of an island, the water of a zone and its contamination; stopped transports and cut
 * roads add up; the hazard is the one of the phase. */
export function islesSeasonEventEffectsOfV1(event: IslesSeasonActiveEventV1): IslesSeasonEventEffectsV1 {
  const layers = [event.standing ? event.rule.standing : undefined, event.surge?.phase.effects].filter((layer): layer is IslesSeasonEventEffectsV1 => !!layer);
  const out: Required<Omit<IslesSeasonEventEffectsV1, "hazard">> & {hazard?: IslesSeasonEventHazardV1} = {zones: {}, weather: {}, stopsTransports: [], closedRoadKinds: {}, flood: {}, contamination: {}};
  for (const layer of layers) {
    for (const [island, zones] of Object.entries(layer.zones ?? {})) out.zones[island] = {...(out.zones[island] ?? {}), ...zones};
    Object.assign(out.weather, layer.weather ?? {});
    for (const kind of layer.stopsTransports ?? []) if (!out.stopsTransports.includes(kind)) out.stopsTransports.push(kind);
    for (const [island, kinds] of Object.entries(layer.closedRoadKinds ?? {})) out.closedRoadKinds[island] = [...new Set([...(out.closedRoadKinds[island] ?? []), ...kinds])];
    Object.assign(out.flood, layer.flood ?? {});
    Object.assign(out.contamination, layer.contamination ?? {});
    if (layer.hazard) out.hazard = layer.hazard;
  }
  return out;
}

/** Effects of all the events under way together: the deepest water and the strongest contamination of a zone win; for
 * the weather and the table of a zone, the event listed last wins. The hazards are read through the facets. */
export function islesSeasonEventEffectsV1(active: IslesSeasonActiveEventV1[]): Required<Omit<IslesSeasonEventEffectsV1, "hazard">> {
  const out: Required<Omit<IslesSeasonEventEffectsV1, "hazard">> = {zones: {}, weather: {}, stopsTransports: [], closedRoadKinds: {}, flood: {}, contamination: {}};
  for (const event of active) {
    const effects = islesSeasonEventEffectsOfV1(event);
    for (const [island, zones] of Object.entries(effects.zones ?? {})) out.zones[island] = {...(out.zones[island] ?? {}), ...zones};
    Object.assign(out.weather, effects.weather ?? {});
    for (const kind of effects.stopsTransports ?? []) if (!out.stopsTransports.includes(kind)) out.stopsTransports.push(kind);
    for (const [island, kinds] of Object.entries(effects.closedRoadKinds ?? {})) out.closedRoadKinds[island] = [...new Set([...(out.closedRoadKinds[island] ?? []), ...kinds])];
    for (const [zone, depth] of Object.entries(effects.flood ?? {})) out.flood[zone] = Math.max(out.flood[zone] ?? 0, depth);
    for (const [zone, factor] of Object.entries(effects.contamination ?? {})) out.contamination[zone] = Math.max(out.contamination[zone] ?? 1, factor);
  }
  return out;
}

/** The events under way as events of islesEventsV1.ts, one per island touched: give them to
 * `islesPeopleRulesWithEventsV1`, `islesEventWeatherV1`, `islesEventHazardDamageV1` and `islesEventsKeyV1` along with the
 * events of that module. A facet starts with the phase under way, so the key of the events changes at each phase. */
export function islesSeasonEventFacetsV1(active: IslesSeasonActiveEventV1[]): IslesActiveEventV1[] {
  const facets: IslesActiveEventV1[] = [];
  for (const event of active) {
    const effects = islesSeasonEventEffectsOfV1(event), surge = event.surge;
    const islands = new Set([...Object.keys(effects.zones ?? {}), ...Object.keys(effects.weather ?? {}), ...(effects.hazard ? [effects.hazard.island] : [])]);
    for (const island of islands) {
      const hazard = effects.hazard?.island === island ? effects.hazard : undefined;
      facets.push({
        rule: {
          id: event.rule.id + ":" + island + (surge ? ":" + surge.phase.id : ""), label: surge ? event.rule.surge!.label : event.rule.label, island, chance: 0,
          startHour: event.rule.surge?.startHour ?? 0, hours: event.rule.surge?.hours ?? 0,
          start: surge ? event.rule.surge!.start : event.rule.start, end: surge ? event.rule.surge!.end : event.rule.end,
          ...(effects.zones?.[island] ? {zones: effects.zones[island]} : {}),
          ...(effects.weather?.[island] ? {weather: effects.weather[island]} : {}),
          ...(hazard ? {hazard: {zone: hazard.zone, radiusMeters: hazard.radiusMeters, everySeconds: hazard.everySeconds, hitChance: hazard.hitChance, damage: hazard.damage}} : {}),
        },
        from: surge ? surge.phaseFrom : 0, to: surge ? surge.to : Number.POSITIVE_INFINITY, forced: surge?.forced ?? false,
      });
    }
  }
  return facets;
}

/** Whether a kind of transport is stopped by the events under way. */
export function islesSeasonEventStopsTransportV1(active: IslesSeasonActiveEventV1[], kind: string): boolean {
  return islesSeasonEventEffectsV1(active).stopsTransports.includes(kind);
}

/** Whether a kind of road of an island is cut by the events under way. */
export function islesSeasonEventRoadClosedV1(active: IslesSeasonActiveEventV1[], islandId: string, roadKind: string): boolean {
  return (islesSeasonEventEffectsV1(active).closedRoadKinds[islandId] ?? []).includes(roadKind);
}

/** Depth of water in a zone, in metres (0 when dry). */
export function islesSeasonEventFloodV1(active: IslesSeasonActiveEventV1[], zoneId: string): number {
  return islesSeasonEventEffectsV1(active).flood[zoneId] ?? 0;
}

/** Factor of the exposure to the contamination in a zone (1 when the events do not touch it). */
export function islesSeasonEventContaminationV1(active: IslesSeasonActiveEventV1[], zoneId: string): number {
  return islesSeasonEventEffectsV1(active).contamination[zoneId] ?? 1;
}

/** Lines of the hunter's log between two sets of events: the start and the end of an event or of a strong time, and the
 * text of each new phase. */
export function islesSeasonEventLogV1(before: IslesSeasonActiveEventV1[], after: IslesSeasonActiveEventV1[]): string[] {
  const lines: string[] = [], was = new Map(before.map(event => [event.rule.id, event])), is = new Map(after.map(event => [event.rule.id, event]));
  for (const event of after) {
    const old = was.get(event.rule.id);
    if (event.standing && !old?.standing) lines.push(event.rule.start);
    if (event.surge && (!old?.surge || old.surge.from !== event.surge.from)) lines.push(event.rule.surge!.start);
    else if (event.surge && old?.surge && old.surge.phase.id !== event.surge.phase.id) lines.push(event.surge.phase.text);
  }
  for (const event of before) {
    const now = is.get(event.rule.id);
    if (event.surge && !now?.surge) lines.push(event.rule.surge!.end);
    if (event.standing && !now?.standing) lines.push(event.rule.end);
  }
  return lines;
}

/** Where the side hunt « La grande roue » stands. */
export type IslesGrandeRouePhaseV1 = "idle" | "approach" | "climb" | "reached" | "seen" | "won" | "over";

/** Transitions allowed between the phases of « La grande roue ». */
export const ISLES_GRANDE_ROUE_TRANSITIONS_V1: Record<IslesGrandeRouePhaseV1, readonly IslesGrandeRouePhaseV1[]> = {
  idle: ["approach"],
  approach: ["climb", "seen", "idle", "over"],
  climb: ["reached", "seen", "approach", "over"],
  reached: ["won", "over"],
  seen: ["over"],
  won: ["idle"],
  over: ["idle"],
};

/** State of « La grande roue »: its phase, and the start hour of the meeting it is about. */
export interface IslesGrandeRoueStateV1 { phase: IslesGrandeRouePhaseV1; meeting: number | null }

/** What the hunt reports each step. Heights are in metres, like `x` and `z`. */
export interface IslesGrandeRoueInputV1 {
  /** The meeting under way (the strong time of the event `grande-roue`), or null. */
  meeting: {from: number; to: number} | null;
  hunter: {x: number; y: number; z: number};
  /** Foot of the wheel: its axis on the ground, and the height of that ground. */
  wheel: {x: number; z: number; ground: number};
  /** Whether a human sees the hunter now. */
  seen: boolean;
  /** Whether the chief was killed during this step. */
  chiefKilled: boolean;
}

/** Something that happened in « La grande roue »: a line for the log, the honour it pays, a success to unlock. */
export interface IslesGrandeRoueEventV1 { kind: IslesGrandeRouePhaseV1; text: string; honor: number; achievement?: string }

/** A fresh state of « La grande roue ». */
export function createIslesGrandeRoueV1(): IslesGrandeRoueStateV1 { return {phase: "idle", meeting: null}; }

/** The strong time of the event that carries a meeting, among the events under way: give it to `stepIslesGrandeRoueV1`. */
export function islesGrandeRoueMeetingV1(active: IslesSeasonActiveEventV1[]): {rules: IslesGrandeRoueRulesV1; from: number; to: number} | null {
  const event = active.find(item => item.rule.meeting && item.surge);
  return event ? {rules: event.rule.meeting!, from: event.surge!.from, to: event.surge!.to} : null;
}

/** One step of « La grande roue ». The hunter enters the guarded ground (approach), leaves the ground of the pier
 * (climb) and reaches the summit (reached): that pays if nobody saw him on the way. Seen before the summit, the meeting
 * breaks up and the hunt is lost for the night (seen). At the summit the fight is open: killing the chief there wins it
 * (won, the success « Fête foraine »). When the meeting ends everything goes back to idle. Pure. */
export function stepIslesGrandeRoueV1(state: IslesGrandeRoueStateV1, rules: IslesGrandeRoueRulesV1, input: IslesGrandeRoueInputV1): {state: IslesGrandeRoueStateV1; events: IslesGrandeRoueEventV1[]} {
  const events: IslesGrandeRoueEventV1[] = [];
  const go = (phase: IslesGrandeRouePhaseV1, text: string, honor = 0, achievement?: string) => {
    if (!ISLES_GRANDE_ROUE_TRANSITIONS_V1[state.phase].includes(phase)) return;
    state = {...state, phase};
    if (text) events.push({kind: phase, text, honor, ...(achievement ? {achievement} : {})});
  };
  const meeting = input.meeting;
  if (!meeting) {
    // The meeting is over: a hunt under way ends, and a finished one is forgotten.
    if (state.phase === "idle") return {state, events};
    if (state.phase === "won" || state.phase === "over") return {state: createIslesGrandeRoueV1(), events};
    go("over", rules.texts.over);
    return {state: createIslesGrandeRoueV1(), events};
  }
  if (state.meeting !== meeting.from) state = {phase: "idle", meeting: meeting.from};
  const flat = Math.hypot(input.hunter.x - input.wheel.x, input.hunter.z - input.wheel.z), height = input.hunter.y - input.wheel.ground;
  const inside = flat <= rules.perimeterMeters, up = height > rules.summitTolerance;
  const atSummit = flat <= rules.reachRadius && height >= rules.summitMeters - rules.summitTolerance;
  if (state.phase === "idle" && inside) go("approach", rules.texts.approach);
  if (state.phase === "approach" || state.phase === "climb") {
    if (input.seen) { go("seen", rules.texts.seen); return {state, events}; }
    if (!inside) { if (state.phase === "climb") go("approach", ""); go("idle", ""); return {state, events}; }
  }
  if (state.phase === "approach" && up) go("climb", rules.texts.climb);
  else if (state.phase === "climb" && !up) go("approach", "");
  if (state.phase === "climb" && atSummit) go("reached", rules.texts.reached, rules.reward);
  if (state.phase === "reached" && input.chiefKilled && atSummit) go("won", rules.texts.won, rules.fightReward, "fete-foraine");
  return {state, events};
}
