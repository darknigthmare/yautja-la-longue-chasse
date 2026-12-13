/**
 * The Isles V2 · story of the Bible · the abstract events every story module is driven by (scenes, side missions, the
 * judgment of the clan). Sources: docs/campagne/ISLES_FICHES_MISSIONS_20261122.md (sections 2, 3 and 6) and
 * docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md (sections 17 and 19).
 *
 * The story never reads the world. The world tells it what happened with small plain events (the hunter is at so many
 * metres of a place, a target fell, a flag was raised, time passed), and the data names what it waits for with patterns.
 * So the same scene plays in the game, in a test and in a replay. Pure: no clock, no randomness, no I/O.
 */

/** A value an event may carry. */
export type IslesStoryValueV2 = string | number | boolean | null | undefined;

/**
 * An abstract event. `type` is one of ISLES_STORY_EVENT_TYPES_V2; the other fields depend on it:
 * - `at`: the hunter is `meters` from the anchor `anchor` (see IslesStoryAnchorV2); `night` and `weather` describe the moment;
 * - `near`: the hunter is `meters` from the moving person or vehicle tagged `tag`;
 * - `killed`: something fell: `tag` (role in a side mission), `kind` ("person", "animal"), `by` ("hunter" or "other"),
 *   `weapon` ("blade", "plasma"), `armed`;
 * - `hurt`: somebody was wounded by the hunter: `tag`, `role` ("civil" for any non-combatant);
 * - `interact`: G pressed on the thing tagged `tag`; `destroyed` / `escaped`: the thing tagged `tag` was destroyed / got away;
 * - `seen`: the hunter was seen `by` a tag; `damage`: the hunter was hit by `tag`; `fell`: the hunter fell;
 * - `alert`: the alert is now at `level`; `flag`: the world flag `flag` was raised;
 * - `mission`: the main mission `mission` reached `status` ("started", "step", "done") and, for "step", the step `step`;
 * - `choice`: a choice was made: `boss` or `annex`, and `choice`;
 * - `radio`: the radio spoke of `topic`; `season`: the season `season` opens; `session`: a session starts (`first`);
 * - `cordon`: the ship was turned back from a closed island (`status`: "refused"); `siege`: the siege is at `status`;
 * - `travel`: the hunter made a journey (by the map) and lands in the zone `zone`;
 * - `time`: nothing but time (the `dt` of the step carries it); `skip`: the player passes a line.
 */
export interface IslesStoryEventV2 { type: string; [field: string]: IslesStoryValueV2 }

/** Every event type the data may wait for. */
export const ISLES_STORY_EVENT_TYPES_V2 = ["at", "near", "killed", "hurt", "interact", "destroyed", "escaped", "seen", "damage", "fell",
  "alert", "flag", "mission", "choice", "radio", "season", "session", "cordon", "siege", "travel", "time", "skip"] as const;

/**
 * What the data waits for: an event of `type` whose fields equal the ones of the pattern (a list means « one of »). Four
 * keys compare instead of equalling: `withinMeters` (event.meters ≤), `beyondMeters` (event.meters ≥), `atLeast` and `atMost`
 * (event.level ≥ and ≤).
 */
export interface IslesStoryPatternV2 {
  type: string;
  withinMeters?: number; beyondMeters?: number; atLeast?: number; atMost?: number;
  [field: string]: IslesStoryValueV2 | (string | number)[];
}

const COMPARED = new Set(["type", "withinMeters", "beyondMeters", "atLeast", "atMost"]);

/** Whether an event is what a pattern waits for. */
export function islesStoryMatchesV2(pattern: IslesStoryPatternV2, event: IslesStoryEventV2): boolean {
  if (pattern.type !== event.type) return false;
  const meters = typeof event.meters === "number" ? event.meters : null, level = typeof event.level === "number" ? event.level : null;
  if (pattern.withinMeters !== undefined && (meters === null || meters > pattern.withinMeters)) return false;
  if (pattern.beyondMeters !== undefined && (meters === null || meters < pattern.beyondMeters)) return false;
  if (pattern.atLeast !== undefined && (level === null || level < pattern.atLeast)) return false;
  if (pattern.atMost !== undefined && (level === null || level > pattern.atMost)) return false;
  for (const key of Object.keys(pattern)) {
    if (COMPARED.has(key)) continue;
    const wanted = pattern[key], got = event[key];
    if (Array.isArray(wanted) ? !wanted.some(item => item === got) : wanted !== got) return false;
  }
  return true;
}

/** The first event of a list a pattern waits for, or null. */
export function islesStoryFindV2(pattern: IslesStoryPatternV2, events: readonly IslesStoryEventV2[]): IslesStoryEventV2 | null {
  return events.find(event => islesStoryMatchesV2(pattern, event)) ?? null;
}

/** How many events of a list a pattern waits for. */
export function islesStoryCountV2(pattern: IslesStoryPatternV2, events: readonly IslesStoryEventV2[]): number {
  return events.reduce((sum, event) => sum + (islesStoryMatchesV2(pattern, event) ? 1 : 0), 0);
}

/**
 * A named point of the world the story is played at: the centre of a zone of the archipelago moved by `offset` (metres,
 * east and south), or a place below or inside (islesUndergroundV1) and one of its tiles. `zone` may also be the id of a
 * rig of the sea zone (Sable-7): `zoneAt` of the world resolves it.
 */
export interface IslesStoryAnchorV2 { zone: string; offset?: [number, number]; place?: string; tile?: [number, number]; label?: string }

/** What the world gives to locate the hunter among the anchors. */
export interface IslesStoryWhereV2 {
  hunter: {x: number; z: number};
  /** Centre of a zone (or of a rig), in metres; null when unknown. */
  zoneAt: (zoneId: string) => {x: number; z: number} | null;
  /** The place below or inside the hunter is in (null on the surface), and the centre of a tile of a place. */
  inside?: string | null;
  placeAt?: (placeId: string, u: number, v: number) => {x: number; z: number} | null;
  night?: boolean; weather?: string | null;
}

/** Where an anchor is, in metres; null when its zone is unknown or when it lies in a place the world cannot locate. */
export function islesStoryAnchorPointV2(anchor: IslesStoryAnchorV2, where: Pick<IslesStoryWhereV2, "zoneAt" | "placeAt">): {x: number; z: number} | null {
  if (anchor.place !== undefined) return anchor.tile && where.placeAt ? where.placeAt(anchor.place, anchor.tile[0], anchor.tile[1]) : null;
  const centre = where.zoneAt(anchor.zone);
  return centre ? {x: centre.x + (anchor.offset?.[0] ?? 0), z: centre.z + (anchor.offset?.[1] ?? 0)} : null;
}

/**
 * The `at` events of a step: one per anchor the hunter can be measured from. An anchor on the surface is not reached from
 * inside a place; an anchor inside a place is reached only from inside it (at 0 m when it has no tile). Anchors that cannot
 * be located give no event.
 */
export function islesStoryAtEventsV2(anchors: Record<string, IslesStoryAnchorV2>, where: IslesStoryWhereV2): IslesStoryEventV2[] {
  const events: IslesStoryEventV2[] = [], inside = where.inside ?? null;
  const moment = {night: where.night ?? false, weather: where.weather ?? null};
  for (const id of Object.keys(anchors)) {
    const anchor = anchors[id];
    if (anchor.place !== undefined) {
      if (inside !== anchor.place) continue;
      const point = islesStoryAnchorPointV2(anchor, where);
      if (anchor.tile && !point) continue;
      events.push({type: "at", anchor: id, meters: point ? Math.hypot(where.hunter.x - point.x, where.hunter.z - point.z) : 0, ...moment});
      continue;
    }
    if (inside !== null) continue;
    const point = islesStoryAnchorPointV2(anchor, where);
    if (point) events.push({type: "at", anchor: id, meters: Math.hypot(where.hunter.x - point.x, where.hunter.z - point.z), ...moment});
  }
  return events;
}

/** Every pattern found anywhere in a piece of data (objects with a string `type` under the keys the story uses for patterns). */
export function islesStoryPatternsOfV2(data: unknown, keys: readonly string[] = ["until", "trigger", "abandon", "release", "while", "lostOn", "failOn"]): IslesStoryPatternV2[] {
  const found: IslesStoryPatternV2[] = [];
  const visit = (value: unknown, isPattern: boolean) => {
    if (Array.isArray(value)) { for (const item of value) visit(item, isPattern); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (isPattern && typeof record.type === "string") { found.push(record as unknown as IslesStoryPatternV2); return; }
    for (const key of Object.keys(record)) visit(record[key], keys.includes(key));
  };
  visit(data, false);
  return found;
}
