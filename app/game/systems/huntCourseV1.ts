/**
 * Déroulé propre aux chasses 4 à 8 (bible, « Chasses non linéaires » et
 * fiches R2-M024.4 à .8). Pas purs : aucun hasard, aucune horloge, aucun dessin.
 *
 * Every tuning value lives in `data/huntCourseV1.json`. The state is optional
 * and serializable: an older checkpoint without it starts a fresh course.
 */
import data from "../data/huntCourseV1.json";
import type { HazardKind, SurfaceMaterial } from "./worldBlueprints";

const TUNING = data.course;

export type HuntCourseMissionV1 = keyof typeof TUNING;
export type HuntTideLevelV1 = "low" | "mid" | "high";
export type HuntMemoryRouteV1 = "ground" | "canopy" | "risk";

/** A danger drawn before it can hurt: `telegraph` never deals damage. */
export interface HuntDangerZoneV1 {
  readonly id: string;
  readonly kind: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly phase: "telegraph" | "active";
  /** 0 to 1 inside the current phase. */
  readonly progress: number;
}

/** One-time contact, already limited to a single hit by the state. */
export interface HuntDangerHitV1 {
  readonly id: string;
  readonly damage: number;
  readonly pushX: number;
}

export interface HuntCourseEventV1 {
  readonly id: string;
  readonly text: string;
}

interface Timed { x: number; age: number; hit: boolean }

export type HuntCourseStateV1 =
  | { version: 1; missionId: "swamp-hydra"; clock: number; arenaDepth: number }
  | { version: 1; missionId: "desert-sandmaw"; vibration: number; heardX: number | null; collapse: Timed | null }
  | { version: 1; missionId: "ocean-leviathan"; untilWave: number; stage: 0 | 1 | 2; wave: Timed | null }
  | { version: 1; missionId: "fungal-hivemind"; sector: number; dwell: Record<HuntMemoryRouteV1, number>;
      routes: HuntMemoryRouteV1[]; bloom: { route: HuntMemoryRouteV1; x: number; age: number } | null }
  | { version: 1; missionId: "ruins-ancient-guardian"; read: string[] };

export interface HuntCourseInputV1 {
  readonly deltaSeconds: number;
  readonly floorY: number;
  readonly player: { readonly x: number; readonly y: number; readonly width: number; readonly height: number;
    readonly grounded: boolean; readonly velocityX: number };
  /** Material under the feet; null when airborne. */
  readonly support: SurfaceMaterial | null;
  /** 0 outside the boss fight, otherwise its phase. */
  readonly bossPhase: 0 | 1 | 2 | 3;
  /** Boss fight or extraction: no new field danger may start. */
  readonly quiet: boolean;
  readonly scannedIds: readonly string[];
  readonly scanComplete: boolean;
  readonly recoverComplete: boolean;
}

export interface HuntCourseFrameV1 {
  readonly water: readonly { readonly id: string; readonly x: number; readonly width: number; readonly depth: number }[];
  readonly zones: readonly HuntDangerZoneV1[];
  readonly hits: readonly HuntDangerHitV1[];
  readonly damagePerSecond: number;
  readonly movementMultiplier: number;
  readonly silencedHazards: readonly HazardKind[];
}

export interface HuntCourseStepV1 {
  readonly state: HuntCourseStateV1;
  readonly frame: HuntCourseFrameV1;
  readonly events: readonly HuntCourseEventV1[];
}

const ROUTES: readonly HuntMemoryRouteV1[] = ["ground", "canopy", "risk"];
const TIDE = TUNING["swamp-hydra"];
const SAND = TUNING["desert-sandmaw"];
const SWELL = TUNING["ocean-leviathan"];
const MEMORY = TUNING["fungal-hivemind"];
const STELAE = TUNING["ruins-ancient-guardian"].stelae as Record<string, { hazard: string; text: string }>;
const TIDE_PERIOD = TIDE.cycle.reduce((total, step) => total + step.holdSeconds, 0);
const EMPTY: HuntCourseFrameV1 = { water: [], zones: [], hits: [], damagePerSecond: 0, movementMultiplier: 1, silencedHazards: [] };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** True for hunts 4 to 8, the only ones with a course of their own here. */
export function isHuntCourseMissionV1(missionId: string): missionId is HuntCourseMissionV1 {
  return Object.hasOwn(TUNING, missionId);
}

/** Fresh course for a hunt, or null when the mission has none. */
export function createHuntCourseStateV1(missionId: string): HuntCourseStateV1 | null {
  switch (missionId) {
    case "swamp-hydra": return { version: 1, missionId, clock: 0, arenaDepth: TIDE.depths.low };
    case "desert-sandmaw": return { version: 1, missionId, vibration: 0, heardX: null, collapse: null };
    case "ocean-leviathan": return { version: 1, missionId, untilWave: SWELL.intervalSeconds[0], stage: 0, wave: null };
    case "fungal-hivemind": return { version: 1, missionId, sector: -1, dwell: { ground: 0, canopy: 0, risk: 0 }, routes: [], bloom: null };
    case "ruins-ancient-guardian": return { version: 1, missionId, read: [] };
    default: return null;
  }
}

/** Deep copy for checkpoints: no nested record is shared with the live hunt. */
export function cloneHuntCourseStateV1(state: HuntCourseStateV1): HuntCourseStateV1 {
  return JSON.parse(JSON.stringify(state)) as HuntCourseStateV1;
}

/**
 * Tide of the channels at `clock`: three real levels joined by short slopes.
 * The slope opens each hold, so the announced level is reached and then kept.
 */
export function huntTideAtV1(clock: number): { level: HuntTideLevelV1; depth: number; warning: HuntTideLevelV1 | null } {
  let time = ((clock % TIDE_PERIOD) + TIDE_PERIOD) % TIDE_PERIOD;
  let index = 0;
  while (index < TIDE.cycle.length - 1 && time >= TIDE.cycle[index].holdSeconds) time -= TIDE.cycle[index++].holdSeconds;
  const step = TIDE.cycle[index];
  const level = step.level as HuntTideLevelV1;
  const before = TIDE.cycle[(index + TIDE.cycle.length - 1) % TIDE.cycle.length].level as HuntTideLevelV1;
  const next = TIDE.cycle[(index + 1) % TIDE.cycle.length].level as HuntTideLevelV1;
  // The very first low tide is already settled.
  const slope = clock < step.holdSeconds && index === 0 ? 1 : clamp(time / TIDE.shiftSeconds, 0, 1);
  return {
    level,
    depth: TIDE.depths[before] + (TIDE.depths[level] - TIDE.depths[before]) * slope,
    warning: step.holdSeconds - time <= TIDE.warnSeconds ? next : null,
  };
}

/** Route used at this position on Mycora-V. */
export function huntMemoryRouteV1(centerX: number, feetAboveFloor: number): HuntMemoryRouteV1 {
  if (feetAboveFloor >= MEMORY.canopyHeight) return "canopy";
  return centerX >= MEMORY.risk.x && centerX <= MEMORY.risk.x + MEMORY.risk.width ? "risk" : "ground";
}

/** Hazard families switched off by the stelae already read. */
export function huntStelaeSilencedV1(readIds: readonly string[]): HazardKind[] {
  return readIds.flatMap((id) => (Object.hasOwn(STELAE, id) ? [STELAE[id].hazard as HazardKind] : []));
}

/** Rectangle contact shared by the course and the boss signatures. */
export function huntDangerTouchesV1(
  zone: Pick<HuntDangerZoneV1, "x" | "y" | "width" | "height">,
  body: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
): boolean {
  return body.x < zone.x + zone.width && body.x + body.width > zone.x &&
    body.y < zone.y + zone.height && body.y + body.height > zone.y;
}

/** Phase of a timed danger, or null once it is over. */
export function huntDangerPhaseV1(age: number, warnSeconds: number, activeSeconds: number):
  Pick<HuntDangerZoneV1, "phase" | "progress"> | null {
  if (age < warnSeconds) return { phase: "telegraph", progress: age / warnSeconds };
  if (age < warnSeconds + activeSeconds) return { phase: "active", progress: (age - warnSeconds) / activeSeconds };
  return null;
}

/** Largest simulated step: a frame hitch can never jump over a warning. */
export function huntDangerDeltaV1(deltaSeconds: number): number {
  return Number.isFinite(deltaSeconds) ? clamp(deltaSeconds, 0, data.maxStepSeconds) : 0;
}

function stepTide(state: Extract<HuntCourseStateV1, { missionId: "swamp-hydra" }>, input: HuntCourseInputV1, delta: number): HuntCourseStepV1 {
  const clock = (state.clock + delta) % (TIDE_PERIOD * 1_000);
  const before = huntTideAtV1(state.clock), now = huntTideAtV1(clock);
  const target = TIDE.depths[TIDE.arena.phaseLevels[input.bossPhase] as HuntTideLevelV1];
  const rise = TIDE.arena.risePerSecond * delta;
  const arenaDepth = state.arenaDepth + clamp(target - state.arenaDepth, -rise, rise);
  const water = [...TIDE.channels.map((channel) => ({ ...channel, depth: now.depth })),
    { id: TIDE.arena.id, x: TIDE.arena.x, width: TIDE.arena.width, depth: arenaDepth }].filter((strip) => strip.depth > 0);
  const depth = huntCourseDepthAtV1(water, input.floorY, input.player);
  return {
    state: { ...state, clock, arenaDepth },
    frame: { ...EMPTY, water, movementMultiplier: 1 - TIDE.maxSlow * clamp(depth / input.player.height, 0, 1) },
    events: now.warning && !before.warning ? [{ id: `tide-${now.warning}`, text: TIDE.text[now.warning] }] : [],
  };
}

/** Height of the body under water, 0 when the feet are dry. */
export function huntCourseDepthAtV1(water: HuntCourseFrameV1["water"], floorY: number, player: HuntCourseInputV1["player"]): number {
  const center = player.x + player.width / 2, feet = player.y + player.height;
  return water.reduce((deepest, strip) => center >= strip.x && center <= strip.x + strip.width
    ? Math.max(deepest, clamp(feet - (floorY - strip.depth), 0, player.height)) : deepest, 0);
}

function stepSand(state: Extract<HuntCourseStateV1, { missionId: "desert-sandmaw" }>, input: HuntCourseInputV1, delta: number): HuntCourseStepV1 {
  const events: HuntCourseEventV1[] = [];
  const center = input.player.x + input.player.width / 2;
  const heard = !input.quiet && input.support === "sand" && Math.abs(input.player.velocityX) >= SAND.runSpeed &&
    center >= SAND.xMin && center <= SAND.xMax;
  let vibration = clamp(state.vibration + (heard ? SAND.fillPerSecond : -SAND.drainPerSecond) * delta, 0, 1);
  const heardX = heard ? center : state.heardX;
  let collapse = state.collapse;
  if (heard && state.vibration < SAND.warnAt && vibration >= SAND.warnAt) events.push({ id: "sand-warning", text: SAND.text.warn });
  if (!collapse && vibration >= 1 && heardX !== null) {
    collapse = { x: heardX, age: 0, hit: false };
    vibration = SAND.afterCollapse;
    events.push({ id: "sand-collapse", text: SAND.text.collapse });
  } else if (collapse) collapse = { ...collapse, age: collapse.age + delta };
  const zones: HuntDangerZoneV1[] = [], hits: HuntDangerHitV1[] = [];
  if (collapse) {
    const phase = huntDangerPhaseV1(collapse.age, SAND.warnSeconds, SAND.activeSeconds);
    if (!phase) collapse = null;
    else {
      const zone = { id: "sand-collapse", kind: "sand-collapse", x: collapse.x - SAND.width / 2,
        y: input.floorY - SAND.height, width: SAND.width, height: SAND.height, ...phase };
      zones.push(zone);
      // Only a body actually resting on the sand falls with it.
      if (phase.phase === "active" && !collapse.hit && input.support === "sand" && huntDangerTouchesV1(zone, input.player)) {
        hits.push({ id: zone.id, damage: SAND.damage, pushX: 0 });
        collapse = { ...collapse, hit: true };
      }
    }
  }
  return { state: { ...state, vibration, heardX, collapse }, frame: { ...EMPTY, zones, hits }, events };
}

function stepSwell(state: Extract<HuntCourseStateV1, { missionId: "ocean-leviathan" }>, input: HuntCourseInputV1, delta: number): HuntCourseStepV1 {
  const events: HuntCourseEventV1[] = [];
  const stage = Math.max(state.stage, input.recoverComplete ? 2 : input.scanComplete ? 1 : 0) as 0 | 1 | 2;
  let untilWave = Math.min(state.untilWave, SWELL.intervalSeconds[stage]);
  let wave = state.wave;
  if (stage > state.stage) events.push({ id: `swell-stage-${stage}`, text: SWELL.text.stage[stage] });
  const center = input.player.x + input.player.width / 2;
  if (wave) wave = { ...wave, age: wave.age + delta };
  else if (!input.quiet && center >= SWELL.xMin && center <= SWELL.xMax) {
    untilWave -= delta;
    if (untilWave <= 0) {
      wave = { x: Math.min(SWELL.xMax, center + SWELL.lead), age: 0, hit: false };
      untilWave = SWELL.intervalSeconds[stage];
      events.push({ id: "swell-warning", text: SWELL.text.warn });
    }
  }
  const zones: HuntDangerZoneV1[] = [], hits: HuntDangerHitV1[] = [];
  if (wave) {
    const phase = huntDangerPhaseV1(wave.age, SWELL.warnSeconds, SWELL.travel / SWELL.speed);
    if (!phase) wave = null;
    else {
      const x = wave.x - Math.max(0, wave.age - SWELL.warnSeconds) * SWELL.speed;
      const zone = { id: "swell", kind: "swell", x, y: input.floorY - SWELL.height, width: SWELL.width, height: SWELL.height, ...phase };
      zones.push(zone);
      if (phase.phase === "active" && !wave.hit && huntDangerTouchesV1(zone, input.player)) {
        hits.push({ id: zone.id, damage: SWELL.damage, pushX: -SWELL.push });
        wave = { ...wave, hit: true };
      }
    }
  }
  return { state: { ...state, untilWave, stage, wave }, frame: { ...EMPTY, zones, hits }, events };
}

function stepMemory(state: Extract<HuntCourseStateV1, { missionId: "fungal-hivemind" }>, input: HuntCourseInputV1, delta: number): HuntCourseStepV1 {
  const events: HuntCourseEventV1[] = [];
  const center = input.player.x + input.player.width / 2;
  const sector = Math.max(0, Math.floor(center / MEMORY.sectorWidth));
  let { dwell, routes } = state;
  let bloom = state.bloom ? { ...state.bloom, age: state.bloom.age + delta } : null;
  if (state.sector >= 0 && sector !== state.sector) {
    const used = ROUTES.reduce((best, route) => (dwell[route] > dwell[best] ? route : best), "ground" as HuntMemoryRouteV1);
    // Stepping back and forth on a border is not a route.
    if (dwell.ground + dwell.canopy + dwell.risk >= MEMORY.minimumDwellSeconds) {
      const repeated = routes.at(-1) === used;
      routes = [...routes, used].slice(-MEMORY.remembered);
      const x = clamp(sector > state.sector ? sector * MEMORY.sectorWidth + MEMORY.width : (sector + 1) * MEMORY.sectorWidth - MEMORY.width,
        MEMORY.xMin + MEMORY.width / 2, MEMORY.xMax - MEMORY.width / 2);
      if (repeated && !bloom && !input.quiet && center >= MEMORY.xMin && center <= MEMORY.xMax) {
        bloom = { route: used, x, age: 0 };
        events.push({ id: `memory-${used}`, text: MEMORY.text[used] });
      }
    }
    dwell = { ground: 0, canopy: 0, risk: 0 };
  }
  const route = huntMemoryRouteV1(center, input.floorY - input.player.y - input.player.height);
  dwell = { ...dwell, [route]: Math.min(3_600, dwell[route] + delta) };
  const zones: HuntDangerZoneV1[] = [];
  let touched = false;
  if (bloom) {
    const phase = huntDangerPhaseV1(bloom.age, MEMORY.warnSeconds, MEMORY.activeSeconds);
    if (!phase) bloom = null;
    else {
      const high = bloom.route === "canopy";
      const zone = { id: `memory-${bloom.route}`, kind: "memory-bloom", x: bloom.x - MEMORY.width / 2, width: MEMORY.width,
        y: high ? MEMORY.canopyTop : input.floorY - MEMORY.groundHeight,
        height: high ? MEMORY.canopyBottom - MEMORY.canopyTop : MEMORY.groundHeight, ...phase };
      zones.push(zone);
      // Judged by the route under the feet: the other level always stays open.
      touched = phase.phase === "active" && (route === "canopy") === high && huntDangerTouchesV1(zone, input.player);
    }
  }
  return {
    state: { ...state, sector, dwell, routes, bloom },
    frame: { ...EMPTY, zones, damagePerSecond: touched ? MEMORY.damagePerSecond : 0, movementMultiplier: touched ? MEMORY.slow : 1 },
    events,
  };
}

/** Advance the course of the hunt by one simulation step. */
export function stepHuntCourseV1(state: HuntCourseStateV1, input: HuntCourseInputV1): HuntCourseStepV1 {
  const delta = huntDangerDeltaV1(input.deltaSeconds);
  switch (state.missionId) {
    case "swamp-hydra": return stepTide(state, input, delta);
    case "desert-sandmaw": return stepSand(state, input, delta);
    case "ocean-leviathan": return stepSwell(state, input, delta);
    case "fungal-hivemind": return stepMemory(state, input, delta);
    case "ruins-ancient-guardian": {
      const fresh = input.scannedIds.filter((id) => Object.hasOwn(STELAE, id) && !state.read.includes(id));
      const read = fresh.length ? [...state.read, ...fresh] : state.read;
      return {
        state: fresh.length ? { ...state, read } : state,
        frame: { ...EMPTY, silencedHazards: huntStelaeSilencedV1(read) },
        events: fresh.map((id) => ({ id: `stele-${id}`, text: STELAE[id].text })),
      };
    }
  }
}

/** Exact key check: an unknown or missing field refuses the record. */
export function huntRecordHasKeysV1(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

/** Finite number inside closed bounds. */
export function huntNumberInV1(value: unknown, low: number, high: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= low && value <= high;
}

const WORLD_LIMIT = 100_000;
const validTimed = (value: unknown, life: number) => value === null || huntRecordHasKeysV1(value, ["x", "age", "hit"]) &&
  huntNumberInV1(value.x, 0, WORLD_LIMIT) && huntNumberInV1(value.age, 0, life) && typeof value.hit === "boolean";

/** Strict validation of a saved course for the mission being resumed. */
export function isHuntCourseStateV1(value: unknown, missionId: string): value is HuntCourseStateV1 {
  if (typeof value !== "object" || value === null) return false;
  const head = value as Record<string, unknown>;
  if (head.version !== 1 || head.missionId !== missionId) return false;
  const has = (...keys: string[]) => huntRecordHasKeysV1(value, ["version", "missionId", ...keys]);
  switch (missionId) {
    case "swamp-hydra":
      return has("clock", "arenaDepth") && huntNumberInV1(head.clock, 0, TIDE_PERIOD * 1_000) &&
        huntNumberInV1(head.arenaDepth, TIDE.depths.low, TIDE.depths.high);
    case "desert-sandmaw":
      return has("vibration", "heardX", "collapse") && huntNumberInV1(head.vibration, 0, 1) &&
        (head.heardX === null || huntNumberInV1(head.heardX, 0, WORLD_LIMIT)) && validTimed(head.collapse, SAND.warnSeconds + SAND.activeSeconds);
    case "ocean-leviathan":
      return has("untilWave", "stage", "wave") && huntNumberInV1(head.untilWave, 0, SWELL.intervalSeconds[0]) &&
        (head.stage === 0 || head.stage === 1 || head.stage === 2) && validTimed(head.wave, SWELL.warnSeconds + SWELL.travel / SWELL.speed);
    case "fungal-hivemind": {
      const isRoute = (route: unknown) => ROUTES.includes(route as HuntMemoryRouteV1);
      const dwell = head.dwell, bloom = head.bloom;
      return has("sector", "dwell", "routes", "bloom") && Number.isInteger(head.sector) && huntNumberInV1(head.sector, -1, 100) &&
        huntRecordHasKeysV1(dwell, ROUTES) && ROUTES.every((route) => huntNumberInV1(dwell[route], 0, 3_600)) &&
        Array.isArray(head.routes) && head.routes.length <= MEMORY.remembered && head.routes.every(isRoute) &&
        (bloom === null || huntRecordHasKeysV1(bloom, ["route", "x", "age"]) && isRoute(bloom.route) &&
          huntNumberInV1(bloom.x, 0, WORLD_LIMIT) && huntNumberInV1(bloom.age, 0, MEMORY.warnSeconds + MEMORY.activeSeconds));
    }
    case "ruins-ancient-guardian":
      return has("read") && Array.isArray(head.read) && new Set(head.read).size === head.read.length &&
        head.read.every((id) => typeof id === "string" && Object.hasOwn(STELAE, id));
    default: return false;
  }
}
