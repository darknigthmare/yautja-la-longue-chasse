/**
 * The Isles V1 · the contamination gauge of Grayhaven (docs/campagne/ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md,
 * section 10.4; docs/campagne/ISLES_GRAYHAVEN_FICHES_20261122.md, section 3; decision of 13 December 2026: exposure by
 * zone). Data: app/game/data/islesGrayhavenContaminationV1.json; no value of play lives in this code.
 *
 * The gauge goes from 0 to 1. It rises in the marked areas (circles placed by hand; the strongest level under the hunter
 * wins) by the gain of the level, less what the protections stop, up to the cap of the level: the weak areas never reach
 * the first tier, the middle ones never fill the gauge, only the point zero does. Above the cap of the area it stands in,
 * the gauge falls back toward it. Out of every area it falls; in a shelter of Benedict (a circle and two strokes in chalk)
 * the gain stops and it falls faster. The tiers give their effects by the fraction reached, and for some by the level the
 * hunter stands in: unstable camouflage from the half, scrambled biomask at the point zero, health lost when full.
 * The lock of the wall washes the gauge (G held); the clean water Agnès leaves lowers it once a game day.
 *
 * Pure and deterministic: the time is given (`dt`, the day), the flicker of the camouflage is a function of the seconds.
 */

/** One level of contamination: what it adds a second, and the fraction it cannot push the gauge past. */
export interface IslesGrayhavenContaminationLevelV1 { label: string; gainPerSecond: number; cap: number }

/** A marked area: a circle around a zone centre moved by `offset` (metres). */
export interface IslesGrayhavenContaminationAreaV1 { id: string; label: string; zone: string; offset: [number, number]; radius: number; level: string }

/** A shelter of Benedict: a sound basement marked in chalk. */
export interface IslesGrayhavenShelterV1 { id: string; zone: string; offset: [number, number]; radius: number }

/** What a tier does while the gauge is at or above `from` (and, with `levels`, only while the hunter stands in one of them). */
export interface IslesGrayhavenTierEffectsV1 { cloakUnstable?: boolean; cloakDown?: boolean; biomaskScrambled?: boolean; healthPerSecond?: number }

export interface IslesGrayhavenTierV1 { id: string; from: number; levels?: string[]; label: string; effects: IslesGrayhavenTierEffectsV1; text: string }

export interface IslesGrayhavenContaminationRulesV1 {
  island: string;
  levels: Record<string, IslesGrayhavenContaminationLevelV1>;
  /** The levels from the weakest to the strongest. */
  order: string[];
  areas: IslesGrayhavenContaminationAreaV1[];
  decay: {outsidePerSecond: number; shelterPerSecond: number; overCapPerSecond: number};
  shelters: {mark: string; noShelterAreas: string[]; list: IslesGrayhavenShelterV1[]; text: string};
  /** What stops a part of the gain: 1 stops it all. */
  protections: Record<string, {label: string; blocks: number}>;
  /** The protection each type of people wears. */
  wearers: Record<string, string>;
  /** People without a sealed suit: health lost a second, scaled by how much of the gain reaches them. */
  npc: {healthPerSecondAtFull: number};
  tiers: IslesGrayhavenTierV1[];
  /** Unstable camouflage: every `periodSeconds`, the hunter shows for `visibleSeconds`. */
  flicker: {periodSeconds: number; visibleSeconds: number};
  /** Scrambled biomask: its visions hold by moments (`onShare` of the periods of `cycleSeconds`), the view and the HUD blur by
   * `glitch`; blind at full gauge (`blindGlitch`). Absent: the visions only drop when blind. */
  scramble?: {cycleSeconds: number; onShare: number; glitch: number; blindGlitch: number};
  decon: {zone: string; offset: [number, number]; radius: number; seconds: number; to: number; prompt: string; done: string};
  water: {zone: string; offset: [number, number]; radius: number; removes: number; requiresFlag: string; oncePerDay: boolean; prompt: string; done: string};
  text: {enter: string; leave: string; gauge: string};
}

/** Where a zone centre is, in metres (null when unknown). */
export type IslesGrayhavenZoneAtV1 = (zoneId: string) => {x: number; z: number} | null;

/** What the hunter stands in. */
export interface IslesGrayhavenExposureV1 {
  /** The strongest level under him (null out of every area), and the area that gives it. */
  level: string | null; area: string | null;
  /** The shelter of Benedict he stands in, if any. */
  shelter: string | null;
}

/** The gauge and what it remembers. Plain data: it can be saved as it is. */
export interface IslesGrayhavenContaminationStateV1 {
  gauge: number;
  /** The area and the shelter the hunter was in at the last step (for the log). */
  area: string | null; shelter: string | null;
  /** Ids of the tiers active at the last step. */
  tiers: string[];
  /** Seconds G was held in the lock of the wall. */
  decon: number;
  /** The game day the water of Agnès was last drunk (null: never). */
  waterDay: number | null;
}

export type IslesGrayhavenContaminationEventV1 =
  | {type: "enter"; area: string; level: string; text: string}
  | {type: "leave"; text: string}
  | {type: "shelter"; shelter: string; text: string}
  | {type: "tier"; tier: string; on: boolean; text: string}
  | {type: "decon"; text: string}
  | {type: "water"; text: string};

export function createIslesGrayhavenContaminationV1(): IslesGrayhavenContaminationStateV1 {
  return {gauge: 0, area: null, shelter: null, tiers: [], decon: 0, waterDay: null};
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

function within(spot: {zone: string; offset: [number, number]; radius: number}, x: number, z: number, zoneAt: IslesGrayhavenZoneAtV1): boolean {
  const centre = zoneAt(spot.zone);
  return centre !== null && Math.hypot(x - centre.x - spot.offset[0], z - centre.z - spot.offset[1]) <= spot.radius;
}

/** What the hunter stands in at a point of the world: nothing off the island; else the strongest area, and a shelter of
 * Benedict when he is in one (none inside an area listed in `noShelterAreas`: the point zero has no shelter). */
export function islesGrayhavenExposureV1(rules: IslesGrayhavenContaminationRulesV1,
  ctx: {islandId: string | null; x: number; z: number; zoneAt: IslesGrayhavenZoneAtV1}): IslesGrayhavenExposureV1 {
  if (ctx.islandId !== rules.island) return {level: null, area: null, shelter: null};
  let best: IslesGrayhavenContaminationAreaV1 | null = null;
  for (const area of rules.areas) {
    if (!within(area, ctx.x, ctx.z, ctx.zoneAt)) continue;
    if (!best || rules.order.indexOf(area.level) > rules.order.indexOf(best.level)) best = area;
  }
  const shelter = best && rules.shelters.noShelterAreas.includes(best.id) ? undefined : rules.shelters.list.find(item => within(item, ctx.x, ctx.z, ctx.zoneAt));
  return {level: best?.level ?? null, area: best?.id ?? null, shelter: shelter?.id ?? null};
}

/** The part of the gain that passes the protections worn (0: nothing passes). Unknown protections count for nothing; several
 * add up, never past all of it. */
export function islesGrayhavenProtectionV1(rules: IslesGrayhavenContaminationRulesV1, worn: readonly string[]): number {
  const blocked = [...new Set(worn)].reduce((sum, id) => sum + (rules.protections[id]?.blocks ?? 0), 0);
  return 1 - Math.min(1, Math.max(0, blocked));
}

/** The effects of the gauge now, by the tiers reached at the level the hunter stands in, and the ids of those tiers. */
export function islesGrayhavenEffectsV1(rules: IslesGrayhavenContaminationRulesV1, gauge: number, level: string | null):
  {tiers: string[]; cloakUnstable: boolean; cloakDown: boolean; biomaskScrambled: boolean; healthPerSecond: number} {
  const out = {tiers: [] as string[], cloakUnstable: false, cloakDown: false, biomaskScrambled: false, healthPerSecond: 0};
  for (const tier of rules.tiers) {
    if (gauge + 1e-9 < tier.from || (tier.levels && (level === null || !tier.levels.includes(level)))) continue;
    out.tiers.push(tier.id);
    out.cloakUnstable ||= !!tier.effects.cloakUnstable;
    out.cloakDown ||= !!tier.effects.cloakDown;
    out.biomaskScrambled ||= !!tier.effects.biomaskScrambled;
    out.healthPerSecond = Math.max(out.healthPerSecond, tier.effects.healthPerSecond ?? 0);
  }
  return out;
}

/** Whether an unstable camouflage lets the hunter show at this second: the first `visibleSeconds` of every period, the
 * periods shifted by the seed so that two hunters of a room do not flicker together. */
export function islesGrayhavenCloakShowsV1(rules: IslesGrayhavenContaminationRulesV1, seconds: number, seed = 0): boolean {
  const period = rules.flicker.periodSeconds;
  if (!(period > 0)) return false;
  const shift = ((seed >>> 0) % 1000) / 1000 * period, t = ((seconds + shift) % period + period) % period;
  return t < rules.flicker.visibleSeconds;
}

/**
 * What the scrambled biomask leaves the hunter (tier « biomask brouillé », and blind when the gauge is full): whether a vision
 * of the mask holds at this second, how much the view and the HUD are troubled (0 to 1), and whether the mini-map still shows.
 * Without the mask on, nothing is scrambled (and nothing protects). Deterministic: the periods are drawn from their index.
 */
export function islesGrayhavenBiomaskViewV1(rules: IslesGrayhavenContaminationRulesV1,
  ctx: {scrambled: boolean; blind: boolean; maskWorn: boolean; seconds: number; seed?: number}): {visionOn: boolean; glitch: number; minimap: boolean} {
  const s = rules.scramble ?? {cycleSeconds: 1, onShare: 1, glitch: 0, blindGlitch: 1};
  if (!ctx.maskWorn) return {visionOn: false, glitch: 0, minimap: true};
  if (ctx.blind) return {visionOn: false, glitch: s.blindGlitch, minimap: false};
  if (!ctx.scrambled) return {visionOn: true, glitch: 0, minimap: true};
  const index = Math.floor(Math.max(0, ctx.seconds) / Math.max(1e-3, s.cycleSeconds));
  let v = Math.imul((index + 1) ^ ((ctx.seed ?? 0) >>> 0), 2654435761) >>> 0;
  v = Math.imul(v ^ (v >>> 15), 2246822519) >>> 0; v = (v ^ (v >>> 13)) >>> 0;
  return {visionOn: v / 4294967296 < s.onShare, glitch: s.glitch, minimap: true};
}

/** What one step of the gauge gives. */
export interface IslesGrayhavenContaminationStepV1 {
  state: IslesGrayhavenContaminationStateV1; events: IslesGrayhavenContaminationEventV1[];
  /** Health the hunter loses this step. */
  healthLoss: number;
  cloakUnstable: boolean; cloakDown: boolean; biomaskScrambled: boolean;
  /** The lock or the water within reach, for the prompt. */
  near: {id: "decon" | "water"; prompt: string; progress: number} | null;
}

/**
 * One step of the gauge. `exposure` comes from islesGrayhavenExposureV1; `worn` are the protections of the hunter (his
 * biomask when he wears it). `hunter`, `zoneAt`, `interact` (G pressed), `interactHeld`, `day` and `flags` serve the lock
 * of the wall and the water of Agnès; without them the gauge only rises and falls.
 */
export function stepIslesGrayhavenContaminationV1(rules: IslesGrayhavenContaminationRulesV1, state: IslesGrayhavenContaminationStateV1, ctx: {
  exposure: IslesGrayhavenExposureV1; dt: number; worn?: readonly string[];
  hunter?: {x: number; z: number}; zoneAt?: IslesGrayhavenZoneAtV1; interact?: boolean; interactHeld?: boolean; day?: number; flags?: readonly string[];
}): IslesGrayhavenContaminationStepV1 {
  const events: IslesGrayhavenContaminationEventV1[] = [], dt = Math.max(0, Number.isFinite(ctx.dt) ? ctx.dt : 0), {level, area, shelter} = ctx.exposure;
  let gauge = clamp01(state.gauge), decon = 0, waterDay = state.waterDay;
  const rule = level !== null ? rules.levels[level] : undefined;
  if (shelter !== null) gauge -= rules.decay.shelterPerSecond * dt;
  else if (!rule) gauge -= rules.decay.outsidePerSecond * dt;
  else if (gauge > rule.cap) gauge = Math.max(rule.cap, gauge - rules.decay.overCapPerSecond * dt);
  else gauge = Math.min(rule.cap, gauge + rule.gainPerSecond * islesGrayhavenProtectionV1(rules, ctx.worn ?? []) * dt);
  gauge = clamp01(gauge);

  if (area !== state.area) {
    const entered = rules.areas.find(item => item.id === area);
    if (entered) events.push({type: "enter", area: entered.id, level: entered.level, text: rules.text.enter.replace("{label}", entered.label + ", " + rules.levels[entered.level].label)});
    else events.push({type: "leave", text: rules.text.leave});
  }
  if (shelter !== null && shelter !== state.shelter) events.push({type: "shelter", shelter, text: rules.shelters.text});

  // The lock of the wall (G held) and the water of Agnès (G, once a game day).
  let near: IslesGrayhavenContaminationStepV1["near"] = null;
  if (ctx.hunter && ctx.zoneAt) {
    if (within(rules.decon, ctx.hunter.x, ctx.hunter.z, ctx.zoneAt)) {
      decon = ctx.interactHeld ? state.decon + dt : 0;
      near = {id: "decon", prompt: rules.decon.prompt, progress: Math.min(1, decon / rules.decon.seconds)};
      if (decon >= rules.decon.seconds) { gauge = Math.min(gauge, rules.decon.to); decon = 0; events.push({type: "decon", text: rules.decon.done}); }
    } else if (within(rules.water, ctx.hunter.x, ctx.hunter.z, ctx.zoneAt) && (ctx.flags ?? []).includes(rules.water.requiresFlag)
      && (!rules.water.oncePerDay || ctx.day === undefined || waterDay !== ctx.day)) {
      near = {id: "water", prompt: rules.water.prompt, progress: 0};
      if (ctx.interact) { gauge = clamp01(gauge - rules.water.removes); waterDay = ctx.day ?? waterDay; events.push({type: "water", text: rules.water.done}); }
    }
  }

  const effects = islesGrayhavenEffectsV1(rules, gauge, level);
  for (const tier of rules.tiers) {
    const was = state.tiers.includes(tier.id), is = effects.tiers.includes(tier.id);
    if (was !== is) events.push({type: "tier", tier: tier.id, on: is, text: is ? tier.text : tier.label + " : terminé."});
  }
  return {state: {gauge, area, shelter, tiers: effects.tiers, decon, waterDay}, events, healthLoss: effects.healthPerSecond * dt,
    cloakUnstable: effects.cloakUnstable, cloakDown: effects.cloakDown, biomaskScrambled: effects.biomaskScrambled, near};
}

/** The line of the HUD: the gauge in per cent. */
export function islesGrayhavenGaugeTextV1(rules: IslesGrayhavenContaminationRulesV1, gauge: number): string {
  return rules.text.gauge.replace("{n}", String(Math.round(clamp01(gauge) * 100)));
}

/** Health a person of a type loses a second in a marked area: nothing in a sealed suit (ARGOS, W-Y), a part behind a
 * makeshift mask (the scavengers), all of it bare. Nothing out of the areas or in a shelter. */
export function islesGrayhavenNpcHealthLossV1(rules: IslesGrayhavenContaminationRulesV1, type: string, exposure: IslesGrayhavenExposureV1): number {
  if (exposure.level === null || exposure.shelter !== null) return 0;
  const worn = rules.wearers[type], strongest = rules.levels[rules.order[rules.order.length - 1]], level = rules.levels[exposure.level];
  if (!level || !strongest || !(strongest.gainPerSecond > 0)) return 0;
  return rules.npc.healthPerSecondAtFull * (level.gainPerSecond / strongest.gainPerSecond) * islesGrayhavenProtectionV1(rules, worn ? [worn] : []);
}

/** The shelters of Benedict with their points, for the map and the chalk marks; `found` marks those already visited. */
export function islesGrayhavenSheltersV1(rules: IslesGrayhavenContaminationRulesV1, zoneAt: IslesGrayhavenZoneAtV1, found: readonly string[] = []):
  {id: string; x: number; z: number; radius: number; found: boolean}[] {
  return rules.shelters.list.flatMap(item => {
    const centre = zoneAt(item.zone);
    return centre ? [{id: item.id, x: centre.x + item.offset[0], z: centre.z + item.offset[1], radius: item.radius, found: found.includes(item.id)}] : [];
  });
}
