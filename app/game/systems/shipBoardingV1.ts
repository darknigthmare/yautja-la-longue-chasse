import rawData from "../data/shipBoardingV1.json";
import { authoredBoardingCaptivesV10, type BoardingCaptiveActorV10 } from "./shipBoardingCaptivesV10";
import type { BoardingApproachV2 } from "./shipBoardingResolutionV2";
import { MISSION_BY_ID } from "../data";
import type {
  BiomeId, EnemyArchetype, HonorRuleCondition, MissionDefinition, MissionId, MissionResult, ObjectiveKind,
} from "../types";
import { validateHuntCustomLevelV1, type HuntCustomLevelHostV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable,
  WorldHazard, WorldPlatform,
} from "./worldBlueprints";

/**
 * Ship boarding on foot (V1) — space exploration, not the clan war.
 *
 * Turns a space-battle boarding (`attack`: the hunter boards a hostile hull;
 * `defence`: the clan ship is boarded) into a level of the side-view hunt
 * runtime (`HuntCanvas`): a seeded ship interior assembled from authored deck
 * segments, hosted through `HuntCustomLevelV1` on an existing campaign mission
 * that supplies waves, boss mechanics and honour rules.
 *
 * Design source: the space-exploration boarding brief (attack / defence), with
 * every tunable in `app/game/data/shipBoardingV1.json`.
 *
 * Pure and deterministic: no Canvas, React, clock or `Math.random`. Safe from
 * tests and workers. Levels are cached per (direction, class, seed) so the
 * runtime's identity-keyed caches see one object per boarding.
 *
 * @example
 * const boarding = createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 42 });
 * if (boarding.errors.length === 0) render(<HuntCanvas mission={boarding.mission} customLevel={boarding.level}
 *   encounterRun={boarding.encounterRun} ... />);
 */

export type ShipBoardingDirectionV1 = "attack" | "defence";
export type ShipBoardingOutcomeIdV1 = "captured" | "repelled" | "lost" | "withdrawn" | "destroyed" | "extracted";
export type ShipBoardingEncounterOutcomeV1 = "victory" | "defeat" | "retreat";

/** Result handed back to the space layer, exactly once per boarding. */
export interface ShipBoardingResultV1 {
  outcome: ShipBoardingOutcomeIdV1;
  /** Marks of dishonour: one per distinct honour-code violation of the hunt. */
  dishonour: number;
  /** Optional V9, only after an attacked hostile ship was physically exited. */
  aftermathV9?: import("./shipBoardingEscapeV9").ShipBoardingAftermathV9;
  /** V2 explicit fate: capture, leave intact or destroy. Absence means legacy V1. */
  shipFate?: "prize" | "spared" | "destroyed" | "undetermined";
  /** Reactor/charge method actually initiated before the exit. */
  sabotageMethod?: import("./shipBoardingResolutionV2").BoardingSabotageV2;
  approach?: BoardingApproachV2;
  escapeSeconds?: number;
  escapeIntegrity?: number;
  /** V2: actual physical arrival at the original airlock. Absent on V1 results. */
  returnedToAirlock?: boolean;
  /** Only a completed native separation can carry a copy of the cargo log. */
  cargoReturnV19?: import("./shipBoardingCargoLogV19").BoardingCargoReturnV19;
  /** Count of unique enemy AI alerts actually raised in HuntCanvas. */
  hostileAlertsV2?: number;
  /** Actual health and energy at completion of the boarded-hull HuntCanvas. */
  exitVitalsV2?: MissionResult["boardingExitVitalsV2"];
  /** Actual survivors from the outbound side-view simulation; no extra enemies. */
  survivingHostilesV3?: MissionResult["boardingHostilesV3"];
  exitPositionV3?: MissionResult["boardingExitPositionV3"];
  /** Contacts really evaded/repelled on the return trip; no extra trophies. */
  returnContactsV3?: { evaded: number; repelled: number };
  /** V5: physically completed reactor disarm; never an explosive trophy. */
  reactorDisarmedV5?: boolean;
  /** V6: actually deployed and observed physical HuntCanvas companions. */
  boardingCrewWitnessV6?: MissionResult["boardingCrewWitnessV6"];
  /** Actual return result; campaign roster is updated transactionally by the owner. */
  boardingCrewOutcomeV6?: import("./huntInsertion").HuntInsertionOutcome;
  /** V10: witnessed original captive(s), never read from a trophy label. */
  boardingCaptivesWitnessV10?: import("./shipBoardingCaptivesV10").BoardingCaptiveWitnessV10;
  boardingCaptivesOutcomeV10?: import("./shipBoardingCaptivesV10").BoardingCaptivesOutcomeV10;
}

export interface ShipBoardingRequestV1 {
  direction: ShipBoardingDirectionV1;
  /** Space-battle enemy class id; an unknown id falls back to the default class. */
  shipClassId: string;
  seed: number;
  /** Entry style; absent means legacy assault. */
  approach?: BoardingApproachV2;
  /** Display name of the hostile ship; defaults to the class label. */
  enemyName?: string;
}

export interface ShipBoardingDeckV1 { kind: string; label: string; startX: number; width: number }

/** Everything the briefing and debrief screens show. Player-facing text is French. */
export interface ShipBoardingBriefingV1 {
  direction: ShipBoardingDirectionV1;
  /** Class actually used (after fallback). */
  shipClassId: string;
  /** True when the requested class id was unknown and the default class was used. */
  classFallback: boolean;
  seed: number;
  title: string;
  subtitle: string;
  location: string;
  shipLabel: string;
  crew: string;
  bossName: string;
  bossTitle: string;
  text: string;
  objectives: readonly { id: string; label: string; description: string }[];
  honourCode: readonly string[];
  decks: readonly ShipBoardingDeckV1[];
  controlActionIds: readonly string[];
  debrief: Readonly<Partial<Record<ShipBoardingOutcomeIdV1, { title: string; body: string }>>>;
}

export interface ShipBoardingV1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  /** V10 original actors authored for this exact deck; no retroactive save mint. */
  captivesV10: readonly BoardingCaptiveActorV10[];
  briefing: ShipBoardingBriefingV1;
  /** Host facts for `validateHuntCustomLevelV1(level, host)`. */
  host: Required<HuntCustomLevelHostV1>;
  /** Pass to `HuntCanvas.encounterRun`: selects the crew roster bound to the wave ids. */
  encounterRun: number;
  /** Validation errors of the returned level; empty when it may be mounted. */
  errors: readonly string[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface PlatformSpec { dx: number; y: number; width: number; collision?: "one-way" | "solid" }
interface CoverSpec { dx: number }
interface ClimbableSpec { kind: string; dx: number; y: number; dismountDx: number }
interface HazardSpec { type: string; dx: number; width: number; phase: number }
interface TrapSpec { dx: number; y?: number }
interface SegmentVariant {
  platforms: PlatformSpec[]; covers: CoverSpec[]; climbables: ClimbableSpec[]; hazards: HazardSpec[]; traps: TrapSpec[];
}
interface SegmentDef { label: string; width: number; arena?: boolean; extractionDx?: number; variants: SegmentVariant[] }
interface HazardDef {
  kind: string; label: string; y: number; height: number; damagePerSecond: number; movementMultiplier: number;
  noisePerSecond: number; trackMultiplier: number; revealsCloak: boolean; telegraphSeconds: number;
  periodSeconds: number; activeSeconds: number;
}
interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; archetype: string; count: number; health: number;
  damage: number; moveSpeed: number; threatLevel: number; spawnDelaySeconds: number;
}
interface ClassDef {
  id: string; label: string; hostMissionId: string; presentationBiome: string | null;
  middleSegments: { min: number; max: number }; crew: string;
  master: { name: string; title: string }; boardingChief: { name: string; title: string };
  bossHealthScale: number; waves: WaveSpec[];
  palette: MissionDefinition["palette"];
  backdrop: { bulkhead: string; rib: string; conduit: string; emergency: string };
}
interface ScenarioDef { head: string; guaranteed: string[]; pool: string[]; arenas: string[]; tail: string; routeLabel: string }
interface ScenarioText {
  title: string; subtitle: string; location: string; briefing: string; success: string; failureHint: string;
  objectives: Record<string, { label: string; description: string }>;
  debrief: Record<string, { title: string; body: string }>;
}
interface BoardingData {
  version: number; defaultClassId: string; encounterRun: number; maxGenerationAttempts: number;
  dishonourPerViolation: number;
  world: {
    spawnDx: number; arenaInset: number; arenaTop: number; ladderWidth: number; gantryHeight: number; trapY: number;
    trap: { allowed: string[]; concealment: number }; checkpointCount: number;
    wind: WorldBlueprint["wind"];
    platform: { material: string; noiseMultiplier: number; trackPersistence: number };
    cover: { width: number; height: number; protection: number };
    deck: { material: string; y: number; height: number; footprintPersistenceSeconds: number; scentRetention: number;
      movementMultiplier: number; baseNoise: number; mudDepth: number };
    climbable: Record<string, { climbSpeedMultiplier: number; staminaPerSecond: number }>;
    hazards: Record<string, HazardDef>;
  };
  scenarios: Record<ShipBoardingDirectionV1, ScenarioDef>;
  segments: Record<string, SegmentDef>;
  classes: ClassDef[];
  text: {
    attack: ScenarioText; defence: ScenarioText;
    honourRules: Record<string, { label: string; description: string }>;
    honourCode: string[]; controlActionIds: string[];
  };
}

/** Parsed tuning data (`app/game/data/shipBoardingV1.json`). Treat as read-only. */
export const SHIP_BOARDING_DATA_V1 = rawData as unknown as BoardingData;
const D = SHIP_BOARDING_DATA_V1;

const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;
/** Hosts whose runtime branches are neutral on a hull (see the module report: no vertical camera, no guardian). */
export const SHIP_BOARDING_HOST_MISSIONS_V1: readonly MissionId[] = ["jungle-vey", "volcano-bad-blood", "ice-cryostalker"];
const BIOMES: readonly string[] = ["jungle", "ice", "volcano", "swamp", "desert", "ocean", "fungal", "ruins"];
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 *
 * @example
 * assert.deepEqual(validateShipBoardingDataV1(), []);
 */
export function validateShipBoardingDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as BoardingData;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    if (!Number.isInteger(d.encounterRun) || d.encounterRun % 3 !== 2) errors.push("encounterRun must be ≡ 2 (mod 3)");
    if (!(d.maxGenerationAttempts >= 1)) errors.push("maxGenerationAttempts must be at least 1");
    if (!(d.dishonourPerViolation >= 0)) errors.push("dishonourPerViolation must be non-negative");
    if (!Array.isArray(d.classes) || d.classes.length < 3) errors.push("at least three ship classes are required");
    const ids = new Set<string>();
    for (const cls of d.classes) {
      const at = `class ${cls.id}`;
      if (!ID_PATTERN.test(cls.id) || cls.id.length > 24) errors.push(`${at}: id must be kebab-case, at most 24 characters`);
      if (ids.has(cls.id)) errors.push(`${at}: duplicate id`);
      ids.add(cls.id);
      if (!SHIP_BOARDING_HOST_MISSIONS_V1.includes(cls.hostMissionId as MissionId)) errors.push(`${at}: host mission is not allowed`);
      if (cls.presentationBiome !== null && (!BIOMES.includes(cls.presentationBiome) || cls.presentationBiome === "jungle")) {
        errors.push(`${at}: presentationBiome must be null or a non-jungle biome`);
      }
      if (!(cls.middleSegments.min >= 2) || cls.middleSegments.max < cls.middleSegments.min) errors.push(`${at}: middleSegments range is invalid`);
      if (!(cls.bossHealthScale > 0)) errors.push(`${at}: bossHealthScale must be positive`);
      for (const text of [cls.label, cls.crew, cls.master.name, cls.master.title, cls.boardingChief.name, cls.boardingChief.title]) {
        if (typeof text !== "string" || !text.trim()) errors.push(`${at}: a label is empty`);
      }
      for (const colour of [...Object.values(cls.palette), ...Object.values(cls.backdrop)]) {
        if (!HEX.test(colour)) errors.push(`${at}: colour ${colour} is not #rrggbb`);
      }
      const host = MISSION_BY_ID[cls.hostMissionId as MissionId];
      const waveIds = new Set<string>();
      if (!cls.waves.length || !cls.waves.some((wave) => wave.trigger === "start")) errors.push(`${at}: a start wave is required`);
      for (const wave of cls.waves) {
        if (waveIds.has(wave.id)) errors.push(`${at}: duplicate wave ${wave.id}`);
        waveIds.add(wave.id);
        if (!(wave.count >= 1 && wave.health > 0 && wave.damage >= 0 && wave.moveSpeed > 0)) errors.push(`${at}: wave ${wave.id} has invalid numbers`);
        if (![1, 2, 3].includes(wave.threatLevel)) errors.push(`${at}: wave ${wave.id} threatLevel must be 1 to 3`);
        if (wave.trigger === "objective") {
          if (!host?.objectives.some((objective) => objective.kind === wave.objectiveKind)) errors.push(`${at}: wave ${wave.id} names an objective the host lacks`);
        } else if (wave.trigger !== "start") errors.push(`${at}: wave ${wave.id} trigger must be start or objective`);
        if (!host?.enemyWaves.some((hostWave) => hostWave.archetype === wave.archetype)) {
          errors.push(`${at}: wave ${wave.id} archetype ${wave.archetype} is not one of the host's`);
        }
      }
    }
    if (!ids.has(d.defaultClassId)) errors.push("defaultClassId names no class");
    for (const [kind, segment] of Object.entries(d.segments)) {
      if (!ID_PATTERN.test(kind)) errors.push(`segment ${kind}: id must be kebab-case`);
      if (!(segment.width >= 600)) errors.push(`segment ${kind}: width must be at least 600`);
      if (!segment.variants.length) errors.push(`segment ${kind}: needs a variant`);
      for (const [index, variant] of segment.variants.entries()) {
        const at = `segment ${kind}#${index}`;
        if (!variant.platforms.length) errors.push(`${at}: needs a platform`);
        for (const platform of variant.platforms) {
          if (platform.dx < 0 || platform.dx + platform.width > segment.width || platform.y >= FLOOR_Y || platform.y < 300) errors.push(`${at}: platform leaves the segment`);
        }
        for (const hazard of variant.hazards) {
          if (!d.world.hazards[hazard.type]) errors.push(`${at}: unknown hazard ${hazard.type}`);
          if (hazard.dx < 0 || hazard.dx + hazard.width > segment.width || hazard.width > 130) errors.push(`${at}: hazard must fit and be at most 130 wide`);
        }
        for (const climbable of variant.climbables) {
          if (!d.world.climbable[climbable.kind]) errors.push(`${at}: unknown climbable ${climbable.kind}`);
          if (climbable.dx < 0 || climbable.dx + d.world.ladderWidth > segment.width) errors.push(`${at}: climbable leaves the segment`);
        }
        for (const cover of variant.covers) {
          if (cover.dx < 0 || cover.dx + d.world.cover.width > segment.width) errors.push(`${at}: cover leaves the segment`);
        }
        for (const trap of variant.traps) if (trap.dx < 0 || trap.dx > segment.width) errors.push(`${at}: trap leaves the segment`);
      }
    }
    for (const direction of ["attack", "defence"] as const) {
      const scenario = d.scenarios[direction];
      for (const kind of [scenario.head, scenario.tail, ...scenario.guaranteed, ...scenario.pool, ...scenario.arenas]) {
        if (!d.segments[kind]) errors.push(`scenario ${direction}: unknown segment ${kind}`);
      }
      if (!scenario.pool.length || !scenario.arenas.length) errors.push(`scenario ${direction}: pool and arenas must not be empty`);
      for (const arena of scenario.arenas) {
        if (d.segments[arena] && (!d.segments[arena].arena || d.segments[arena].width - 2 * d.world.arenaInset < 640)) errors.push(`scenario ${direction}: ${arena} is not a boss deck`);
      }
      if (d.segments[scenario.tail] && !(Number(d.segments[scenario.tail].extractionDx) > 0)) errors.push(`scenario ${direction}: tail has no extraction`);
      const text = d.text[direction];
      for (const kind of ["scan", "recover", "boss", "extract"]) if (!text.objectives[kind]) errors.push(`text ${direction}: objective ${kind} is missing`);
      for (const outcome of direction === "attack" ? ["captured", "withdrawn", "lost"] : ["repelled", "lost"]) {
        if (!text.debrief[outcome]) errors.push(`text ${direction}: debrief ${outcome} is missing`);
      }
    }
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Seeded generation
// ---------------------------------------------------------------------------

function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const normaliseSeed = (seed: number): number => (Number.isFinite(seed) ? Math.floor(seed) >>> 0 : 0);

/** Class ids the boarding knows, in data order. */
export function shipBoardingClassIdsV1(): readonly string[] {
  return D.classes.map((cls) => cls.id);
}

/**
 * Match a space-battle class id defensively (case, spaces, underscores) and
 * fall back to the default class when it is unknown.
 */
export function resolveShipBoardingClassIdV1(shipClassId: unknown): { id: string; fallback: boolean } {
  const wanted = typeof shipClassId === "string" ? shipClassId.trim().toLowerCase().replace(/[\s_]+/g, "-") : "";
  const found = D.classes.find((cls) => cls.id === wanted);
  return found ? { id: found.id, fallback: false } : { id: D.defaultClassId, fallback: true };
}

interface PlacedSegment { kind: string; variant: number; startX: number; def: SegmentDef }

function planSegments(direction: ShipBoardingDirectionV1, cls: ClassDef, random: () => number): PlacedSegment[] {
  const scenario = D.scenarios[direction];
  const pick = <T,>(values: readonly T[]): T => values[Math.min(values.length - 1, Math.floor(random() * values.length))];
  const span = cls.middleSegments.max - cls.middleSegments.min + 1;
  const count = cls.middleSegments.min + Math.min(span - 1, Math.floor(random() * span));
  const middle = scenario.guaranteed.slice(0, count);
  while (middle.length < count) middle.push(pick(scenario.pool));
  for (let index = middle.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [middle[index], middle[swap]] = [middle[swap], middle[index]];
  }
  const kinds = [scenario.head, ...middle, pick(scenario.arenas), scenario.tail];
  const placed: PlacedSegment[] = [];
  const lastVariant = new Map<string, number>();
  let cursor = 0;
  for (const kind of kinds) {
    const def = D.segments[kind];
    let variant = Math.min(def.variants.length - 1, Math.floor(random() * def.variants.length));
    // Two decks of the same kind never repeat the same authored variant back to back.
    if (def.variants.length > 1 && lastVariant.get(kind) === variant) variant = (variant + 1) % def.variants.length;
    lastVariant.set(kind, variant);
    placed.push({ kind, variant, startX: cursor, def });
    cursor += def.width;
  }
  return placed;
}

function buildWorld(
  levelId: string, direction: ShipBoardingDirectionV1, cls: ClassDef, segments: readonly PlacedSegment[], withHazards: boolean,
): WorldBlueprint {
  const w = D.world;
  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const trapSockets: TrapSocket[] = [];
  let bossArena = { x: 0, y: w.arenaTop, width: 0, height: FLOOR_Y - w.arenaTop };
  let extractionX = 0;
  for (const [index, segment] of segments.entries()) {
    const prefix = `${levelId}-s${index}`;
    const variant = segment.def.variants[segment.variant];
    const x0 = segment.startX;
    if (segment.def.arena) {
      bossArena = { x: x0 + w.arenaInset, y: w.arenaTop, width: segment.def.width - 2 * w.arenaInset, height: FLOOR_Y - w.arenaTop };
    }
    if (segment.def.extractionDx) extractionX = x0 + segment.def.extractionDx;
    variant.platforms.forEach((platform, n) => platforms.push({
      id: `${prefix}-gantry-${n}`, x: x0 + platform.dx, y: platform.y, width: platform.width, height: w.gantryHeight,
      material: w.platform.material as SurfaceMaterial, routeId: "ground", collision: platform.collision ?? "one-way",
      noiseMultiplier: w.platform.noiseMultiplier, trackPersistence: w.platform.trackPersistence,
    }));
    variant.climbables.forEach((climbable, n) => {
      const tuning = w.climbable[climbable.kind];
      climbables.push({
        id: `${prefix}-${climbable.kind}-${n}`, kind: climbable.kind as ClimbableKind, x: x0 + climbable.dx, y: climbable.y,
        width: w.ladderWidth, height: FLOOR_Y - climbable.y, routeId: "ground",
        climbSpeedMultiplier: tuning.climbSpeedMultiplier, staminaPerSecond: tuning.staminaPerSecond,
        dismounts: [{ x: x0 + climbable.dx + climbable.dismountDx, y: climbable.y }],
      });
    });
    variant.covers.forEach((cover, n) => covers.push({
      id: `${prefix}-crate-${n}`, x: x0 + cover.dx, y: FLOOR_Y - w.cover.height, width: w.cover.width, height: w.cover.height,
      routeId: "ground", protection: w.cover.protection, approach: "either", destructible: false,
    }));
    if (withHazards) {
      variant.hazards.forEach((hazard, n) => {
        const def = w.hazards[hazard.type];
        hazards.push({
          id: `${prefix}-${hazard.type}-${n}`, kind: def.kind as HazardKind, x: x0 + hazard.dx, y: def.y, width: hazard.width,
          height: def.height, routeId: "ground", damagePerSecond: def.damagePerSecond, movementMultiplier: def.movementMultiplier,
          noisePerSecond: def.noisePerSecond, trackMultiplier: def.trackMultiplier, revealsCloak: def.revealsCloak,
          telegraphSeconds: def.telegraphSeconds,
          cycle: { periodSeconds: def.periodSeconds, activeSeconds: def.activeSeconds, phaseSeconds: hazard.phase },
        });
      });
    }
    variant.traps.forEach((trap, n) => trapSockets.push({
      id: `${prefix}-socket-${n}`, x: x0 + trap.dx, y: trap.y ?? w.trapY, routeId: "ground",
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: direction === "attack" ? 1 : -1,
      concealment: w.trap.concealment,
    }));
  }
  const last = segments[segments.length - 1];
  const width = last.startX + last.def.width;
  const host = MISSION_BY_ID[cls.hostMissionId as MissionId];
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: w.spawnDx, y: FLOOR_Y }, extraction: { x: extractionX, y: FLOOR_Y }, bossArena,
    wind: { ...w.wind }, platforms, climbables, hazards, covers,
    // The runtime resolves the surface under the hunter every frame and has no
    // fallback for an empty list: one deck plate always spans the whole hull.
    surfaces: [{ id: `${levelId}-deck`, x: 0, y: w.deck.y, width, height: w.deck.height,
      material: w.deck.material as SurfaceMaterial, footprintPersistenceSeconds: w.deck.footprintPersistenceSeconds,
      scentRetention: w.deck.scentRetention, movementMultiplier: w.deck.movementMultiplier, baseNoise: w.deck.baseNoise,
      mudDepth: w.deck.mudDepth }],
    routes: [{
      id: "ground", label: D.scenarios[direction].routeLabel, startX: 0, endX: width,
      waypointIds: [...platforms.map((platform) => platform.id), ...climbables.map((climbable) => climbable.id)],
      requirements: ["none"], advantages: ["speed"], risk: 1,
    }],
    trapSockets,
  };
}

const fill = (text: string, ship: string, boss: string): string => text.replaceAll("{ship}", ship).replaceAll("{boss}", boss);

function buildMission(direction: ShipBoardingDirectionV1, cls: ClassDef, shipLabel: string, approach: BoardingApproachV2): MissionDefinition {
  const template = MISSION_BY_ID[cls.hostMissionId as MissionId];
  const text = D.text[direction];
  const leader = direction === "attack" ? cls.master : cls.boardingChief;
  const f = (value: string) => fill(value, shipLabel, leader.name);
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: f(text.title), subtitle: f(text.subtitle), planetName: f(text.location),
    biome: (cls.presentationBiome ?? template.biome) as BiomeId,
    targetName: leader.name, briefing: f(text.briefing),
    debrief: { success: f(text.success), failureHint: f(text.failureHint), nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...cls.palette },
    objectives: template.objectives.map((objective) => {
      const authored = text.objectives[objective.kind as ObjectiveKind];
      return { ...objective, honorBonus: 0,
        ...(authored ? { label: f(authored.label), description: f(authored.description) } : {}) };
    }),
    honorRules: template.honorRules.map((rule) => {
      const authored = D.text.honourRules[rule.condition as HonorRuleCondition];
      return { ...rule, bonus: 0,
        ...(authored ? { label: f(authored.label), description: f(authored.description) } : {}) };
    }),
    enemyWaves: cls.waves.map((wave) => ({
      id: wave.id, trigger: wave.trigger as "start" | "objective",
      triggerId: wave.trigger === "objective"
        ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
      archetype: wave.archetype as EnemyArchetype,
      // Silent infiltration changes REAL initial enemy density; HuntCanvas keeps its
      // existing sight, sound and combat AI. Subsequent objective waves remain intact.
      count: direction === "attack" && approach === "stealth" && wave.trigger === "start"
        ? Math.max(1, Math.ceil(wave.count / 2)) : wave.count,
      health: wave.health, damage: wave.damage,
      moveSpeed: wave.moveSpeed, threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
    })),
    boss: { ...template.boss, name: leader.name, title: leader.title,
      maxHealth: Math.max(1, Math.round(template.boss.maxHealth * cls.bossHealthScale)) },
    trophy: { ...template.trophy, name: `Marque de commandement · ${shipLabel}`, targetName: leader.name,
      description: `Pris au ${leader.name.toLowerCase()} lors de l’abordage.` },
  };
}

const cache = new Map<string, ShipBoardingV1>();
const CACHE_LIMIT = 48;

/**
 * Build one boarding: host mission, validated custom level and briefing.
 * Deterministic in (direction, resolved class, seed, enemyName); the same
 * request returns the same objects (stable identity for the hunt runtime).
 * `errors` is empty unless the tuning file itself is broken.
 *
 * @example
 * const { mission, level, briefing, errors } = createShipBoardingV1({ direction: "defence", shipClassId: "fregate-braise", seed: 7 });
 */
export function createShipBoardingV1(request: ShipBoardingRequestV1): ShipBoardingV1 {
  const direction: ShipBoardingDirectionV1 = request.direction === "defence" ? "defence" : "attack";
  const resolved = resolveShipBoardingClassIdV1(request.shipClassId);
  const cls = D.classes.find((item) => item.id === resolved.id)!;
  const seed = normaliseSeed(request.seed);
  const approach: BoardingApproachV2 = direction === "attack" && request.approach === "stealth" ? "stealth" : "assault";
  const shipLabel = typeof request.enemyName === "string" && request.enemyName.trim()
    ? request.enemyName.trim().slice(0, 60) : cls.label;
  const key = `${direction}|${cls.id}|${seed}|${shipLabel}|${approach}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const mission = buildMission(direction, cls, shipLabel, approach);
  const host: Required<HuntCustomLevelHostV1> = {
    missionId: mission.id,
    recoverCount: mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: D.world.checkpointCount,
  };
  const baseId = `ship-boarding-${direction}-${cls.id}-${seed.toString(16)}` + (approach === "stealth" ? "-stealth" : "");
  let level: HuntCustomLevelV1 | null = null;
  let segments: PlacedSegment[] = [];
  let errors: readonly string[] = [];
  // Attempt 0 is the seed's own layout. Later attempts only run if a tuning
  // change made a combination unplaceable; the last one drops every hazard.
  for (let attempt = 0; attempt < D.maxGenerationAttempts; attempt += 1) {
    const finalAttempt = attempt > 0 && attempt === D.maxGenerationAttempts - 1;
    segments = planSegments(direction, cls, seededRandom(hashText(`${direction}|${cls.id}|${seed}|${attempt}`)));
    const id = attempt === 0 ? baseId : `${baseId}-r${attempt}`;
    level = { id, world: buildWorld(id, direction, cls, segments, !finalAttempt),
      backdrop: { variant: "ship-hull", palette: { ...cls.backdrop } } };
    errors = validateHuntCustomLevelV1(level, host);
    if (errors.length === 0) break;
  }
  const text = D.text[direction];
  const leader = direction === "attack" ? cls.master : cls.boardingChief;
  const f = (value: string) => fill(value, shipLabel, leader.name);
  const briefing: ShipBoardingBriefingV1 = {
    direction, shipClassId: cls.id, classFallback: resolved.fallback, seed,
    title: mission.title, subtitle: mission.subtitle, location: mission.planetName, shipLabel, crew: cls.crew,
    bossName: leader.name, bossTitle: leader.title, text: mission.briefing,
    objectives: mission.objectives.map(({ id, label, description }) => ({ id, label, description })),
    honourCode: [...D.text.honourCode],
    decks: segments.map((segment) => ({ kind: segment.kind, label: segment.def.label, startX: segment.startX, width: segment.def.width })),
    controlActionIds: [...D.text.controlActionIds],
    debrief: Object.fromEntries(Object.entries(text.debrief).map(([outcome, entry]) =>
      [outcome, { title: f(entry.title), body: f(entry.body) }])),
  };
  const captivesV10=authoredBoardingCaptivesV10(cls.id,direction,
    segments.map(segment=>({kind:segment.kind,startX:segment.startX,width:segment.def.width})),level!.world);
  const boarding: ShipBoardingV1 = { mission, level: level!, captivesV10,
    briefing, host, encounterRun: D.encounterRun, errors };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, boarding);
  return boarding;
}

// ---------------------------------------------------------------------------
// Outcomes and adapters
// ---------------------------------------------------------------------------

/**
 * Map the hunt runtime's result to the boarding outcome.
 * Attack: success → captured, abandoned → withdrawn, death → lost.
 * Defence: success → repelled, anything else → lost (one cannot withdraw from one's own ship).
 * Dishonour counts distinct honour-code violations of the hunt.
 *
 * @example
 * shipBoardingOutcomeV1(result, "attack") // { outcome: "captured", dishonour: 0 }
 */
export function shipBoardingOutcomeV1(
  result: Pick<MissionResult, "outcome" | "honorEvents">,
  scenario: ShipBoardingDirectionV1 | { direction: ShipBoardingDirectionV1 },
): ShipBoardingResultV1 {
  const direction = typeof scenario === "string" ? scenario : scenario.direction;
  const events = Array.isArray(result?.honorEvents) ? result.honorEvents : [];
  const violations = new Set(events.filter((event) => event?.kind === "violation").map((event) => event.id));
  const dishonour = Math.round(violations.size * D.dishonourPerViolation);
  const success = result?.outcome === "success";
  const missionResult = result as MissionResult;
  const alerts = Number.isSafeInteger(missionResult?.boardingHostileAlertsV2) &&
    Number(missionResult.boardingHostileAlertsV2) >= 0
    ? { hostileAlertsV2: Number(missionResult.boardingHostileAlertsV2) } : {};
  const v = missionResult?.boardingExitVitalsV2;
  const vitals = v && Number.isFinite(v.health) && Number.isFinite(v.maxHealth) &&
    Number.isFinite(v.energy) && Number.isFinite(v.maxEnergy) &&
    v.maxHealth > 0 && v.maxEnergy > 0 && v.health >= 0 && v.energy >= 0 &&
    v.health <= v.maxHealth && v.energy <= v.maxEnergy ? { exitVitalsV2: { ...v } } : {};
  const x = missionResult?.boardingExitPositionV3;
  const exitPosition = x && Number.isFinite(x.x) && Number.isFinite(x.worldWidth) &&
    x.worldWidth > 0 && x.x >= 0 && x.x <= x.worldWidth
    ? { exitPositionV3: { x: x.x, worldWidth: x.worldWidth } } : {};
  const captives=missionResult?.boardingCaptivesWitnessV10;
  const captiveEvidence=captives?.version===1 &&
    Array.isArray(captives.actors) && captives.actors.length<=3 &&
    captives.actors.every(a=>a.origin==="project-original" &&
      typeof a.id==="string" && Number.isFinite(a.x) && Number.isFinite(a.y))
    ? {boardingCaptivesWitnessV10:captives} : {};
  const crew = missionResult?.boardingCrewWitnessV6;
  const boardingCrew = crew && crew.plan.team === "triad" &&
    Array.isArray(crew.members) && crew.members.length === 2 &&
    crew.members.every(member => member.health >= 0 && member.maxHealth > 0 &&
      member.health <= member.maxHealth && Number.isFinite(member.x) &&
      Number.isFinite(member.y))
    ? { boardingCrewWitnessV6: crew } : {};
  const survivors = Array.isArray(missionResult?.boardingHostilesV3)
    ? { survivingHostilesV3: missionResult.boardingHostilesV3.filter(enemy =>
      enemy && typeof enemy.id === "string" && enemy.id.length > 0 && enemy.id.length <= 160 &&
      typeof enemy.archetype === "string" && enemy.archetype.length <= 100 &&
      ["human", "beast", "yautja"].includes(enemy.kind) &&
      Number.isFinite(enemy.x) && enemy.x >= 0 &&
      (enemy.yV9 === undefined && enemy.heightV9 === undefined ||
        Number.isFinite(enemy.yV9) && Number.isFinite(enemy.heightV9) &&
        Number(enemy.yV9) >= -500 && Number(enemy.yV9) <= 4000 &&
        Number(enemy.heightV9) > 0 && Number(enemy.heightV9) <= 1500) &&
      Number.isFinite(enemy.health) && Number.isFinite(enemy.maxHealth) &&
      enemy.maxHealth > 0 && enemy.health > 0 && enemy.health <= enemy.maxHealth &&
      Number.isFinite(enemy.damage) && enemy.damage >= 0).slice(0, 30) } : {};
  if (direction === "defence") return { outcome: success ? "repelled" : "lost", dishonour, ...alerts, ...vitals, ...survivors, ...exitPosition, ...boardingCrew, ...captiveEvidence };
  return { outcome: success ? "captured" : result?.outcome === "abandoned" ? "withdrawn" : "lost", dishonour, ...alerts, ...vitals, ...survivors, ...exitPosition, ...boardingCrew, ...captiveEvidence };
}

/** The two boarding results of the piloted space battle (structural: that module is owned elsewhere). */
export type SpaceBattleBoardingInputV1 =
  | { outcome: "boarding-attack"; targetShipClassId: string; seed: number; dishonour?: number; hullLeft?: number }
  | { outcome: "boarding-defence"; attackerShipClassId: string; seed: number; dishonour?: number; hullLeft?: number };

/** Ship-derived props of `<ShipBoardingV1>`; the caller adds the hunter (save) props and callbacks. */
export interface ShipBoardingLaunchV1 {
  direction: ShipBoardingDirectionV1;
  shipClassId: string;
  seed: number;
  enemyName: string;
  /** Space battle hullLeft is the HUNTER'S ship, never enemy vessel integrity. */
  playerHullPercent?: number;
}

/**
 * Convert a space-battle boarding result into the boarding component's ship props.
 *
 * @example
 * <ShipBoardingV1 {...spaceBattleBoardingToShipBoardingV1(result)} loadout={save.loadout} ... />
 */
export function spaceBattleBoardingToShipBoardingV1(result: SpaceBattleBoardingInputV1): ShipBoardingLaunchV1 {
  const direction: ShipBoardingDirectionV1 = result.outcome === "boarding-defence" ? "defence" : "attack";
  const requested = result.outcome === "boarding-defence" ? result.attackerShipClassId : result.targetShipClassId;
  const { id } = resolveShipBoardingClassIdV1(requested);
  return {
    direction, shipClassId: id, seed: normaliseSeed(result.seed),
    enemyName: D.classes.find((cls) => cls.id === id)!.label,
    ...(Number.isFinite(result.hullLeft) ? { playerHullPercent: Math.min(100,
      Math.max(0, Math.round(Number(result.hullLeft)))) } : {}),
  };
}

/** A successful native departure must match the hull fate witnessed on the return leg. */
export function validBoardingDepartureV1(result: ShipBoardingResultV1): boolean {
  if (result.outcome === "captured") {
    // Legacy V1 contacts record only the outcome. A native prize has both fields.
    if (result.shipFate === undefined && result.returnedToAirlock === undefined) return true;
    return result.shipFate === "prize" && result.returnedToAirlock === true &&
      result.sabotageMethod === undefined && !result.reactorDisarmedV5 && !result.aftermathV9;
  }
  if (result.outcome !== "extracted" && result.outcome !== "destroyed") return true;
  if (result.returnedToAirlock !== true || result.aftermathV9) return false;
  if (result.outcome === "extracted") return result.shipFate === "spared" && result.sabotageMethod === undefined;
  return result.shipFate === "destroyed" && !result.reactorDisarmedV5 &&
    (result.sabotageMethod === "overload" || result.sabotageMethod === "charges" || result.sabotageMethod === "delayed") &&
    Number.isSafeInteger(result.escapeSeconds) && Number(result.escapeSeconds) >= 0 &&
    Number.isSafeInteger(result.escapeIntegrity) && Number(result.escapeIntegrity) > 0 && Number(result.escapeIntegrity) <= 100;
}

/** A successful departure or a held deck wins the incident. It does not confer ownership. */
export function shipBoardingToEncounterOutcomeV1(
  result: ShipBoardingOutcomeIdV1 | Pick<ShipBoardingResultV1, "outcome">,
): ShipBoardingEncounterOutcomeV1 {
  const outcome = typeof result === "string" ? result : result.outcome;
  return outcome === "captured" || outcome === "repelled" || outcome === "destroyed" || outcome === "extracted" ? "victory" : outcome === "withdrawn" ? "retreat" : "defeat";
}
