/**
 * The Isles V1 · events of the archipelago: the escape of Blackrock, the eruption of the Ember, the drives of hunters.
 * Pure and deterministic: the events of a game hour come from the seed alone, and their effects are new tables of
 * population, a forced weather and the lava bombs of an eruption. Data: `events` of islesLivingWorldV1.json; design:
 * docs/campagne/ISLES_MONDE_VIVANT_20261128.md, section 11.
 */
import type {IslesPeopleCountsV1, IslesPeopleRulesV1} from "./islesPeopleV1";

/** Population of a zone while an event lasts. */
export interface IslesEventZoneV1 { day?: IslesPeopleCountsV1; night?: IslesPeopleCountsV1; replace?: boolean; perCell?: number }

/** Lava bombs around a zone: one falls every `everySeconds` within `radiusMeters`, and hits the hunter with `hitChance`. */
export interface IslesEventHazardV1 { zone: string; radiusMeters: number; everySeconds: number; hitChance: number; damage: number }

/** One event of the data. */
export interface IslesEventRuleV1 {
  id: string; label: string; island: string;
  /** Chance that a given game day has it. */
  chance: number;
  /** Hour of the day it starts, and how many hours it lasts (it may run past midnight). */
  startHour: number; hours: number;
  /** Lines of the hunter's log at the start and at the end. */
  start: string; end: string;
  zones?: Record<string, IslesEventZoneV1>;
  /** Weather type forced on the island. */
  weather?: string;
  hazard?: IslesEventHazardV1;
}

export interface IslesEventsRulesV1 { forceable: string[]; list: IslesEventRuleV1[] }

/** An event under way: its rule, and its start and end in game hours since the start of the game clock. */
export interface IslesActiveEventV1 { rule: IslesEventRuleV1; from: number; to: number; forced: boolean }

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Whether the event is drawn for a game day (day 0 starts at hour 0 of the game clock). */
export function islesEventDrawnV1(rule: IslesEventRuleV1, index: number, day: number, seed: number): boolean {
  return hash(seed, day, index * 7919 + 13) < rule.chance;
}

/** Events under way at `hours` game hours: those drawn for today, or for yesterday when they run past midnight, and the
 * `forced` ones (a forced event lasts its usual length from the hour it was forced at, `forcedAt[id]`). */
export function islesActiveEventsV1(rules: IslesEventsRulesV1, seed: number, hours: number, forcedAt: Record<string, number> = {}): IslesActiveEventV1[] {
  const day = Math.floor(hours / 24), active: IslesActiveEventV1[] = [];
  rules.list.forEach((rule, index) => {
    const forced = forcedAt[rule.id];
    if (forced !== undefined && rules.forceable.includes(rule.id) && hours >= forced && hours < forced + rule.hours) {
      active.push({rule, from: forced, to: forced + rule.hours, forced: true});
      return;
    }
    for (const d of [day, day - 1]) {
      if (d < 0 || !islesEventDrawnV1(rule, index, d, seed)) continue;
      const from = d * 24 + rule.startHour, to = from + rule.hours;
      if (hours >= from && hours < to) { active.push({rule, from, to, forced: false}); return; }
    }
  });
  return active;
}

/** Key that changes whenever the set of events under way changes. */
export function islesEventsKeyV1(active: IslesActiveEventV1[]): string {
  return active.map(event => event.rule.id + "@" + event.from).sort().join("|");
}

/** The rules of the people with the populations of the events under way: each touched zone of each island gets the table
 * of the event (added to its own, or replacing it with `replace`), and its density. Returns `rules` itself when nothing
 * changes. Pure: the rules given are not modified. */
export function islesPeopleRulesWithEventsV1(rules: IslesPeopleRulesV1, active: IslesActiveEventV1[]): IslesPeopleRulesV1 {
  const touched = active.filter(event => event.rule.zones && rules.islands[event.rule.island]);
  if (!touched.length) return rules;
  const islands = {...rules.islands};
  for (const {rule} of touched) {
    const island = islands[rule.island];
    const zones = {...island.zones};
    for (const [zoneId, extra] of Object.entries(rule.zones ?? {})) {
      const own = (zones[zoneId] ?? {}) as IslesEventZoneV1;
      const merge = (base: IslesPeopleCountsV1 | undefined, add: IslesPeopleCountsV1 | undefined) => {
        if (extra.replace) return {...(add ?? {})};
        const out: IslesPeopleCountsV1 = {...(base ?? {})};
        for (const [type, n] of Object.entries(add ?? {})) out[type] = (out[type] ?? 0) + n;
        return out;
      };
      zones[zoneId] = {...own, day: merge(own.day, extra.day), night: merge(own.night, extra.night),
        ...(extra.replace ? {replace: true} : {}), ...(extra.perCell !== undefined ? {perCell: extra.perCell} : {})} as typeof zones[string];
    }
    islands[rule.island] = {...island, zones};
  }
  return {...rules, islands};
}

/** Weather type an event forces on an island, if any. */
export function islesEventWeatherV1(active: IslesActiveEventV1[], islandId: string): string | null {
  return active.find(event => event.rule.island === islandId && event.rule.weather)?.rule.weather ?? null;
}

/** Damage of the lava bombs that fell on the hunter between `fromSeconds` and `toSeconds` of game time, when he stands
 * within the radius of the zone (`zoneAt`: its centre in metres). Each bomb has its own draw: the same seconds give the
 * same hits. */
export function islesEventHazardDamageV1(active: IslesActiveEventV1[], zoneAt: (zoneId: string) => {x: number; z: number} | null,
  hunter: {x: number; z: number}, fromSeconds: number, toSeconds: number, seed: number): number {
  let damage = 0;
  for (const {rule} of active) {
    const hazard = rule.hazard, centre = hazard ? zoneAt(hazard.zone) : null;
    if (!hazard || !centre || Math.hypot(hunter.x - centre.x, hunter.z - centre.z) > hazard.radiusMeters) continue;
    for (let bomb = Math.floor(fromSeconds / hazard.everySeconds) + 1; bomb * hazard.everySeconds <= toSeconds; bomb++) {
      if (hash(seed, bomb, 104729) < hazard.hitChance) damage += hazard.damage;
    }
  }
  return damage;
}
