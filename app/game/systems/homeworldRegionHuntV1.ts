import rawData from "../data/homeworldRegionHuntV1.json";
import { MISSION_BY_ID } from "../data";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { ENEMY_V7_IDS_BY_WAVE, isEnemyV7RosterEncounter } from "../enemyRosterV7";
import type {
  BiomeId, EnemyArchetype, HonorRuleCondition, MissionDefinition, MissionId, MissionResult, ObjectiveKind,
} from "../types";
import { CONTROL_ACTION_IDS } from "./controlBindings";
import { HOMEWORLD_REGIONS } from "./homeworld";
import { homeworldCampaignHuntBriefingV1 } from "./homeworldCampaignActsV1";
import {
  HUNT_CUSTOM_LEVEL_MIN_Y_V1, HUNT_CUSTOM_MATERIAL_THEMES_V1, validateHuntCustomLevelV1, type HuntCustomBackdropV1,
  type HuntCustomBossMotionV1, type HuntCustomLevelHostV1, type HuntCustomLevelV1, type HuntCustomMaterialsV1,
  type HuntCustomRosterV1, type HuntCustomWaterV1, type HuntCustomMountRiderV1, type HuntTerrainPrimitiveV1,
} from "./huntCustomLevelV1";
import { homeworldHuntMountZoneV1 } from "./homeworldHuntMountV1";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable,
  WorldHazard, WorldPit, WorldPlatform,
} from "./worldBlueprints";

/**
 * Regional hunts of the Yautja homeworld (V1).
 *
 * Implements the 2026-12-05 decision "the city stays a life hub; the outer
 * regions become real levels of the real-time action engine: hunting, combat,
 * verticality, chasms, tunnels" (intent: docs/specifications/homeworld-v81/
 * mission-homeworld-original.txt). For a region id and a seed this module
 * builds a level of the side-view hunt runtime (`HuntCanvas`): a seeded trail
 * assembled from authored segments (stacked ledges, a bridged chasm, a tunnel
 * section), the region's fauna, an Alpha whose skull is the region trophy and
 * the passage threshold as extraction.
 *
 * Every region, segment, number and sentence lives in
 * `app/game/data/homeworldRegionHuntV1.json`; adding a region is adding one
 * entry to its `regions` array. The level is hosted through
 * `HuntCustomLevelV1` on an existing campaign mission that supplies boss
 * mechanics, sprites, sky and honour rules.
 *
 * It uses the V1 engine extensions of hosted levels: a taller world (`minY`,
 * vertically following camera) climbed by stacked ledges, real pits (the
 * crevasse: a fall costs integrity and returns the hunter to the lip), solid
 * ice blocks as cover, the region's own ecology species for named waves and
 * for the Alpha (`roster`), and a code-drawn backdrop of the region
 * (`backdrop`) instead of the host planet's colony panorama.
 *
 * V1.1 (2026-12-06, decision "each region its own terrain shapes"): every
 * region authors its own segment set and layout rhythm, and the level carries
 * the region's `materials` look, wading `terrain.waters` (marshes, coast) and,
 * where the region's Alpha flies or swims, `bossMotion`. Segments may name a
 * `shape` (designer note), a `mountTrail` flag (open ground reserved for the
 * future mounted section) and `wantsPrimitive` TODO hooks naming engine
 * primitives that do not exist yet; the generator ignores the hooks.
 *
 * Pure and deterministic: no Canvas, React, clock or `Math.random`. Not
 * thread-affine. Results are cached per (region, seed) so the runtime's
 * identity-keyed caches see one level object per hunt.
 *
 * @example
 * const hunt = createHomeworldRegionHuntV1({ regionId: "cold-crown", seed: 42 });
 * if (hunt && hunt.errors.length === 0) render(<HuntCanvas mission={hunt.mission}
 *   customLevel={hunt.level} encounterRun={hunt.encounterRun} ... />);
 */

export type HomeworldRegionHuntOutcomeIdV1 = "trophy-taken" | "withdrawn" | "fallen";
export type HomeworldRegionHuntFeatureV1 = "ledges" | "chasm" | "tunnel";

/** Result handed back to the homeworld layer, exactly once per hunt. */
export interface HomeworldRegionHuntResultV1 {
  regionId: string;
  outcome: HomeworldRegionHuntOutcomeIdV1;
  /** The region trophy id when it was taken, otherwise null. */
  trophyId: string | null;
  /** Marks of dishonour: one per distinct honour-code violation of the hunt. */
  dishonour: number;
}

export interface HomeworldRegionHuntRequestV1 {
  /** A homeworld region id (`HOMEWORLD_REGIONS`); unknown or not yet authored → `null`. */
  regionId: unknown;
  /** Any number; folded to an unsigned 32-bit seed (non-finite → 0). */
  seed: number;
  /**
   * A campaign hunt step (`homeworldCampaignActsV1`). When it names a hunt step of
   * this region, the briefing, Alpha title and campaign condition change; the
   * terrain never does. Any other value is ignored.
   */
  campaignStepId?: unknown;
  /**
   * The mount that may carry the hunter (`homeworldHuntRiderForRegionV1`: recruited,
   * BOND ≥ 50, riding licence). When given, every `mountTrail` segment becomes a
   * mount zone with a post (`level.mounts`); absent or null → no mounts (no default animal).
   */
  rider?: HuntCustomMountRiderV1 | null;
}

/** Campaign framing of a regional hunt (Homeworld acts V1); null outside the campaign. */
export interface HomeworldRegionHuntCampaignV1 {
  stepId: string; actId: string; actTitle: string; stepTitle: string; objective: string;
  /** Most dishonour marks the step accepts for the trophy to count. */
  maxDishonour: number;
}

export interface HomeworldRegionHuntSegmentV1 {
  kind: string; label: string; startX: number; width: number;
  features: readonly HomeworldRegionHuntFeatureV1[];
  /** Open ground authored for a mounted section (no pit, no solid roof). */
  mountTrail: boolean;
  /** Engine primitives this segment would use once they exist (TODO hooks; not built). */
  wantsPrimitive: readonly string[];
}

/** Everything the briefing and debrief screens show. Player-facing text is French. */
export interface HomeworldRegionHuntBriefingV1 {
  regionId: string;
  regionName: string;
  seed: number;
  title: string;
  subtitle: string;
  location: string;
  text: string;
  alphaName: string;
  alphaTitle: string;
  trophyName: string;
  fauna: readonly { archetype: string; label: string; role: string }[];
  objectives: readonly { id: string; label: string; description: string }[];
  honourCode: readonly string[];
  terrain: readonly HomeworldRegionHuntSegmentV1[];
  controlActionIds: readonly string[];
  debrief: Readonly<Record<HomeworldRegionHuntOutcomeIdV1, { title: string; body: string }>>;
  /** Campaign act step framing this hunt, or null. */
  campaign: HomeworldRegionHuntCampaignV1 | null;
}

export interface HomeworldRegionHuntV1 {
  regionId: string;
  seed: number;
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  briefing: HomeworldRegionHuntBriefingV1;
  /** Host facts for `validateHuntCustomLevelV1(level, host)`. */
  host: Required<HuntCustomLevelHostV1>;
  /** Pass to `HuntCanvas.encounterRun`: keeps the fauna bound to the wave archetypes. */
  encounterRun: number;
  /** Validation errors of the returned level; empty when it may be mounted. */
  errors: readonly string[];
}

/** What a built world offers vertically; see {@link homeworldRegionHuntTerrainV1}. */
export interface HomeworldRegionHuntTerrainV1 {
  /** Distinct heights of one-way ledges above the floor. */
  ledgeTiers: number;
  /** Smallest `y` of a one-way ledge (the summit); `floorY` when there is none. Negative: above the first view. */
  highestLedgeY: number;
  /** Real pits wide enough to need a crossing, each with a ledge above (legacy: permanent floor hazards). */
  chasms: readonly { id: string; x: number; width: number }[];
  /** Solid roofs with walking room underneath. */
  tunnels: readonly WorldPlatform[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface PlatformSpec { dx: number; y: number; width: number; height?: number; collision?: "one-way" | "solid" }
interface CoverSpec { dx: number; soft?: boolean }
interface ClimbableSpec { kind: string; dx: number; y: number; dismountDx: number }
interface HazardSpec { type: string; dx: number; width: number; phase: number }
interface TrapSpec { dx: number; y?: number }
interface PitSpec { dx: number; width: number }
interface WaterSpec { dx: number; width: number; depth?: number; movementMultiplier?: number }
interface SegmentVariant {
  platforms: PlatformSpec[]; covers: CoverSpec[]; climbables: ClimbableSpec[]; hazards: HazardSpec[]; traps: TrapSpec[];
  pits?: PitSpec[]; waters?: WaterSpec[];
}
interface SegmentDef {
  label: string; width: number; arena?: boolean; extractionDx?: number;
  features?: HomeworldRegionHuntFeatureV1[]; variants: SegmentVariant[];
  shape?: string; mountTrail?: boolean; wantsPrimitive?: string[];
}
interface HazardDef {
  kind: string; label: string; y: number; height: number; damagePerSecond: number; movementMultiplier: number;
  noisePerSecond: number; trackMultiplier: number; revealsCloak: boolean; telegraphSeconds: number;
  cycle: { periodSeconds: number; activeSeconds: number } | null;
}
interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; archetype: string; species?: string; count: number;
  health: number; damage: number; moveSpeed: number; threatLevel: number; spawnDelaySeconds: number;
}
interface MaterialDef { material: string; noiseMultiplier: number; trackPersistence: number }
interface RegionDef {
  id: string; regionName: string; source: string; hostMissionId: string; presentationBiome: string | null;
  threatLevel: number; parTimeSeconds: number; minY?: number;
  palette: MissionDefinition["palette"]; wind: WorldBlueprint["wind"];
  backdrop?: HuntCustomBackdropV1 & { note?: string };
  /** Look of the region's geometry (`HuntCustomLevelV1.materials`). */
  materials?: HuntCustomMaterialsV1;
  /** Alpha body motion; a swimming Alpha lives in the arena's water strip. */
  bossMotion?: { mode: "flying" | "swimming"; altitude?: number };
  pit?: { damage: number; lethal: boolean; label: string };
  /** Save-side prerequisite: a homeworld expedition report that must exist before the trail opens. */
  access?: { requiresExpedition: string; lockedReason: string };
  surface: { material: string; y: number; height: number; footprintPersistenceSeconds: number; scentRetention: number;
    movementMultiplier: number; baseNoise: number; mudDepth: number };
  ledge: MaterialDef; roof: MaterialDef;
  climbable: Record<string, { climbSpeedMultiplier: number; staminaPerSecond: number }>;
  hazards: Record<string, HazardDef>;
  layout: { head: string; guaranteed: string[]; pool: string[]; middle: { min: number; max: number };
    arenas: string[]; tail: string; routeLabel: string };
  segments: Record<string, SegmentDef>;
  roster: {
    fauna: { archetype: string; species?: string; label: string; role: string }[];
    waves: WaveSpec[];
    speciesLabels?: Record<string, string>;
    alpha: { name: string; title: string; healthScale: number; species?: string };
    trophy: { id: string; name: string; description: string };
  };
  text: {
    title: string; subtitle: string; location: string; briefing: string; success: string; failureHint: string;
    objectives: Record<string, { label: string; description: string }>;
    honourRules: Record<string, { label: string; description: string }>;
    honourCode: string[]; controlActionIds: string[];
    debrief: Record<string, { title: string; body: string }>;
  };
}
interface RegionHuntData {
  version: number; encounterRun: number; maxGenerationAttempts: number; dishonourPerViolation: number;
  allowedHostMissionIds: string[];
  world: {
    spawnDx: number; arenaInset: number; arenaTop: number; ledgeHeight: number; climbableWidth: number; trapY: number;
    trap: { allowed: string[]; concealment: number }; checkpointCount: number;
    cover: { width: number; height: number; protection: number; solid?: boolean };
    /**
     * Breakable pillars of the Alpha arena (« Force contre instinct »): one per fraction of the
     * Alpha's reach (patrol span, or the swimmer's water band), nudged by `step` until it is
     * `clearance` px clear of covers, hazards and pits; a fraction with no free spot is dropped.
     */
    breakablePillar: { width: number; height: number; protection: number; fractions: number[]; clearance: number; step: number };
    terrain: { minLedgeTiers: number; maxHighestLedgeY: number; minChasmWidth: number; minTunnelWidth: number;
      minTunnelClearance: number; maxSummitY?: number; minPitWidth?: number };
  };
  regions: RegionDef[];
  /** V1.2 terrain primitives per "region/segment" (dx relative to the segment; see the JSON note). */
  segmentPrimitives?: Record<string, PrimitiveSpec[]>;
}
/** A primitive as authored on a segment: the level primitive minus id/x, plus placement helpers. */
type PrimitiveSpec = Record<string, unknown> & { kind: string; dx?: number; width?: number; pit?: number; key?: string; plateKey?: string };

/** Parsed tuning data (`app/game/data/homeworldRegionHuntV1.json`). Treat as read-only. */
export const HOMEWORLD_REGION_HUNT_DATA_V1 = rawData as unknown as RegionHuntData;
const D = HOMEWORLD_REGION_HUNT_DATA_V1;

const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;
const BIOMES: readonly string[] = ["jungle", "ice", "volcano", "swamp", "desert", "ocean", "fungal", "ruins"];
const FEATURES: readonly HomeworldRegionHuntFeatureV1[] = ["ledges", "chasm", "tunnel"];
const FEATURE_WORDS: Record<HomeworldRegionHuntFeatureV1, string> = { ledges: "ledges", chasm: "a chasm", tunnel: "a tunnel" };
const OUTCOMES: readonly HomeworldRegionHuntOutcomeIdV1[] = ["trophy-taken", "withdrawn", "fallen"];
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
/** Narrowest water strip the hosted-level validator accepts. */
const WATER_MIN_WIDTH = 60;
/** Narrowest water band a swimming Alpha accepts. */
const SWIM_BAND_MIN_WIDTH = 200;

function layoutArenasHaveWater(region: RegionDef): boolean {
  return region.layout.arenas.every((kind) => region.segments[kind]?.variants.every((variant) =>
    (variant.waters ?? []).some((water) => water.width >= SWIM_BAND_MIN_WIDTH)) ?? false);
}

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 * Never throws, including on malformed input.
 *
 * @example
 * assert.deepEqual(validateHomeworldRegionHuntDataV1(), []);
 */
export function validateHomeworldRegionHuntDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as RegionHuntData;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    if (!Number.isInteger(d.encounterRun) || d.encounterRun % 3 !== 2) errors.push("encounterRun must be ≡ 2 (mod 3)");
    if (!(d.maxGenerationAttempts >= 1)) errors.push("maxGenerationAttempts must be at least 1");
    if (!(d.dishonourPerViolation >= 0)) errors.push("dishonourPerViolation must be non-negative");
    const pillar = d.world?.breakablePillar;
    if (!pillar || !(pillar.width > 0 && pillar.height > 0 && pillar.protection >= 0 && pillar.protection <= 1 &&
      pillar.clearance >= 0 && pillar.step > 0 && Array.isArray(pillar.fractions) && pillar.fractions.length >= 1 &&
      pillar.fractions.length <= 2 && pillar.fractions.every((value) => value > 0 && value < 1))) {
      errors.push("world.breakablePillar needs width, height, protection 0–1, clearance, step and one or two fractions in (0, 1)");
    }
    if (!Array.isArray(d.regions) || d.regions.length < 1) errors.push("at least one region is required");
    const ids = new Set<string>();
    for (const region of d.regions) {
      const at = `region ${region.id}`;
      if (!ID_PATTERN.test(region.id) || region.id.length > 24) errors.push(`${at}: id must be kebab-case, at most 24 characters`);
      if (ids.has(region.id)) errors.push(`${at}: duplicate id`);
      ids.add(region.id);
      if (!HOMEWORLD_REGIONS.some((known) => known.id === region.id)) errors.push(`${at}: not a homeworld region`);
      const allowedHost = d.allowedHostMissionIds.includes(region.hostMissionId) &&
        isEnemyV7RosterEncounter(region.hostMissionId as MissionId, d.encounterRun);
      if (!allowedHost) errors.push(`${at}: host mission is not allowed`);
      const host = MISSION_BY_ID[region.hostMissionId as MissionId];
      if (region.presentationBiome !== null && !BIOMES.includes(region.presentationBiome)) errors.push(`${at}: presentationBiome is unknown`);
      if (![1, 2, 3, 4].includes(region.threatLevel) || !(region.parTimeSeconds > 0)) errors.push(`${at}: threatLevel or parTimeSeconds is invalid`);
      for (const colour of Object.values(region.palette)) if (!HEX.test(colour)) errors.push(`${at}: colour ${colour} is not #rrggbb`);
      // Roster: only fauna the region lists, never a campaign wave id, a bestial Alpha.
      const waveIds = new Set<string>();
      if (!region.roster.waves.length || !region.roster.waves.some((wave) => wave.trigger === "start")) errors.push(`${at}: a start wave is required`);
      for (const wave of region.roster.waves) {
        if (waveIds.has(wave.id)) errors.push(`${at}: duplicate wave ${wave.id}`);
        waveIds.add(wave.id);
        if (wave.id in ENEMY_V7_IDS_BY_WAVE) errors.push(`${at}: wave ${wave.id} reuses a campaign wave id`);
        if (!(wave.count >= 1 && wave.health > 0 && wave.damage >= 0 && wave.moveSpeed > 0)) errors.push(`${at}: wave ${wave.id} has invalid numbers`);
        if (![1, 2, 3].includes(wave.threatLevel)) errors.push(`${at}: wave ${wave.id} threatLevel must be 1 to 3`);
        if (wave.trigger === "objective") {
          if (!host?.objectives.some((objective) => objective.kind === wave.objectiveKind)) errors.push(`${at}: wave ${wave.id} names an objective the host lacks`);
        } else if (wave.trigger !== "start") errors.push(`${at}: wave ${wave.id} trigger must be start or objective`);
        if (!region.roster.fauna.some((entry) => entry.archetype === wave.archetype && entry.species === wave.species)) errors.push(`${at}: wave ${wave.id} archetype ${wave.archetype} is not listed in its fauna`);
      }
      for (const entry of region.roster.fauna) {
        if (!host?.enemyWaves.some((hostWave) => hostWave.archetype === entry.archetype)) errors.push(`${at}: fauna ${entry.archetype} is not one of the host's archetypes`);
        if (entry.species !== undefined && ecologyV8EnemyForId(entry.species)?.category !== "fauna") errors.push(`${at}: fauna species ${entry.species} is not an ecology creature`);
        if (!entry.label?.trim() || !entry.role?.trim()) errors.push(`${at}: fauna ${entry.archetype} lacks its label`);
      }
      for (const [species, label] of Object.entries(region.roster.speciesLabels ?? {})) {
        if (!ecologyV8EnemyForId(species) || !label?.trim()) errors.push(`${at}: species label ${species} is invalid`);
      }
      const alphaSpecies = region.roster.alpha.species;
      if (alphaSpecies !== undefined && ecologyV8EnemyForId(alphaSpecies)?.category !== "fauna") errors.push(`${at}: alpha species ${alphaSpecies} is not an ecology creature`);
      if (host && host.boss.silhouette !== "beast" && alphaSpecies === undefined) errors.push(`${at}: the host's Alpha is not a beast`);
      if (region.minY !== undefined && !(region.minY <= 0 && region.minY >= HUNT_CUSTOM_LEVEL_MIN_Y_V1)) errors.push(`${at}: minY is out of range`);
      if (region.pit && !(region.pit.damage >= 0 && typeof region.pit.lethal === "boolean" && region.pit.label?.trim())) errors.push(`${at}: pit is invalid`);
      if (region.access !== undefined && !(HOMEWORLD_REGIONS.some((known) => known.id === region.access?.requiresExpedition) &&
        region.access.requiresExpedition !== region.id && region.access.lockedReason?.trim())) errors.push(`${at}: access rule is invalid`);
      if (region.backdrop?.image !== undefined && !/^\/game\/[a-z0-9][a-z0-9/_-]*\.(?:png|webp|jpg)$/.test(region.backdrop.image)) errors.push(`${at}: backdrop image must be a /game/… path`);
      if (region.materials !== undefined) {
        const themes = HUNT_CUSTOM_MATERIAL_THEMES_V1 as readonly string[];
        if (!themes.includes(region.materials.ledge) || Object.entries(region.materials).some(([key, value]) =>
          !["ledge", "roof", "cover", "hazard", "ground"].includes(key) || !themes.includes(value as string))) errors.push(`${at}: materials are invalid`);
      }
      if (region.bossMotion !== undefined && !(["flying", "swimming"].includes(region.bossMotion.mode) &&
        (region.bossMotion.altitude === undefined || (region.bossMotion.altitude >= 80 && region.bossMotion.altitude <= 360)))) {
        errors.push(`${at}: bossMotion is invalid`);
      }
      if (region.bossMotion?.mode === "swimming" && !layoutArenasHaveWater(region)) errors.push(`${at}: a swimming Alpha needs water in every arena variant`);
      if (!(region.roster.alpha.healthScale > 0) || !region.roster.alpha.name?.trim() || !region.roster.alpha.title?.trim()) errors.push(`${at}: alpha is invalid`);
      if (!ID_PATTERN.test(region.roster.trophy.id) || !region.roster.trophy.name?.trim()) errors.push(`${at}: trophy is invalid`);
      // Segments.
      for (const [kind, segment] of Object.entries(region.segments)) {
        if (!ID_PATTERN.test(kind)) errors.push(`${at}: segment ${kind} id must be kebab-case`);
        if (!(segment.width >= 600)) errors.push(`${at}: segment ${kind} width must be at least 600`);
        if (!segment.variants.length) errors.push(`${at}: segment ${kind} needs a variant`);
        for (const feature of segment.features ?? []) if (!FEATURES.includes(feature)) errors.push(`${at}: segment ${kind} has an unknown feature ${feature}`);
        if (segment.shape !== undefined && !(typeof segment.shape === "string" && segment.shape.trim())) errors.push(`${at}: segment ${kind} shape must be text`);
        if (segment.mountTrail !== undefined && typeof segment.mountTrail !== "boolean") errors.push(`${at}: segment ${kind} mountTrail must be a boolean`);
        if (segment.wantsPrimitive !== undefined && !(Array.isArray(segment.wantsPrimitive) &&
          segment.wantsPrimitive.every((name) => typeof name === "string" && ID_PATTERN.test(name)))) errors.push(`${at}: segment ${kind} wantsPrimitive must list kebab-case names`);
        for (const [index, variant] of segment.variants.entries()) {
          const where = `${at}: segment ${kind}#${index}`;
          if (!variant.platforms.length) errors.push(`${where} needs a platform`);
          for (const platform of variant.platforms) {
            if (platform.dx < 0 || platform.dx + platform.width > segment.width || platform.y >= FLOOR_Y || platform.y < (region.minY ?? 0) + 160) errors.push(`${where}: platform leaves the segment`);
          }
          for (const hazard of variant.hazards) {
            if (!region.hazards[hazard.type]) errors.push(`${where}: unknown hazard ${hazard.type}`);
            if (hazard.dx < 0 || hazard.dx + hazard.width > segment.width) errors.push(`${where}: hazard leaves the segment`);
          }
          for (const climbable of variant.climbables) {
            if (!region.climbable[climbable.kind]) errors.push(`${where}: unknown climbable ${climbable.kind}`);
            if (climbable.dx < 0 || climbable.dx + d.world.climbableWidth > segment.width) errors.push(`${where}: climbable leaves the segment`);
          }
          for (const cover of variant.covers) {
            if (cover.dx < 0 || cover.dx + d.world.cover.width > segment.width) errors.push(`${where}: cover leaves the segment`);
          }
          for (const trap of variant.traps) if (trap.dx < 0 || trap.dx > segment.width) errors.push(`${where}: trap leaves the segment`);
          for (const pit of variant.pits ?? []) {
            if (!region.pit) errors.push(`${where}: pit without a region pit rule`);
            if (pit.dx < 0 || pit.dx + pit.width > segment.width) errors.push(`${where}: pit leaves the segment`);
          }
          for (const water of variant.waters ?? []) {
            if (!(water.width >= WATER_MIN_WIDTH) || water.dx < 0 || water.dx + water.width > segment.width) errors.push(`${where}: water leaves the segment`);
            if (water.depth !== undefined && !(water.depth >= 16 && water.depth <= 120)) errors.push(`${where}: water depth must be 16 to 120`);
            if (water.movementMultiplier !== undefined && !(water.movementMultiplier >= 0.3 && water.movementMultiplier <= 1)) errors.push(`${where}: water movementMultiplier must be 0.3 to 1`);
            if ((variant.pits ?? []).some((pit) => pit.dx < water.dx + water.width && pit.dx + pit.width > water.dx)) errors.push(`${where}: water overlaps a pit`);
          }
          if (segment.mountTrail && ((variant.pits ?? []).length > 0 || variant.platforms.some((platform) => platform.collision === "solid"))) {
            errors.push(`${where}: a mount trail has no pit and no solid roof`);
          }
        }
      }
      // Layout.
      const layout = region.layout;
      for (const kind of [layout.head, layout.tail, ...layout.guaranteed, ...layout.pool, ...layout.arenas]) {
        if (!region.segments[kind]) errors.push(`${at}: unknown segment ${kind}`);
      }
      if (!layout.pool.length || !layout.arenas.length) errors.push(`${at}: pool and arenas must not be empty`);
      if (!(layout.middle.min >= layout.guaranteed.length) || layout.middle.max < layout.middle.min) errors.push(`${at}: middle range is invalid`);
      for (const arena of layout.arenas) {
        if (region.segments[arena] && (!region.segments[arena].arena || region.segments[arena].width - 2 * d.world.arenaInset < 640)) errors.push(`${at}: ${arena} is not an Alpha arena`);
      }
      if (region.segments[layout.tail] && !(Number(region.segments[layout.tail].extractionDx) > 0)) errors.push(`${at}: tail has no extraction`);
      for (const feature of FEATURES) {
        if (!layout.guaranteed.some((kind) => region.segments[kind]?.features?.includes(feature))) errors.push(`${at}: the layout must guarantee ${FEATURE_WORDS[feature]}`);
      }
      // Text.
      for (const objective of host?.objectives ?? []) if (!region.text.objectives[objective.kind]) errors.push(`${at}: text for objective ${objective.kind} is missing`);
      for (const rule of host?.honorRules ?? []) if (!region.text.honourRules[rule.condition]) errors.push(`${at}: text for honour rule ${rule.condition} is missing`);
      for (const outcome of OUTCOMES) if (!region.text.debrief[outcome]) errors.push(`${at}: debrief ${outcome} is missing`);
      for (const actionId of region.text.controlActionIds) {
        if (!(CONTROL_ACTION_IDS as readonly string[]).includes(actionId) || !actionId.startsWith("hunt.")) errors.push(`${at}: control action ${actionId} is not a hunt action`);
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
const regionFor = (regionId: unknown): RegionDef | undefined =>
  typeof regionId === "string" ? D.regions.find((region) => region.id === regionId) : undefined;

/**
 * Fold any text (for example `${save.createdAt}:${regionId}:${attempt}`) to a hunt seed.
 *
 * @example
 * createHomeworldRegionHuntV1({ regionId, seed: homeworldRegionHuntSeedV1(`${save.createdAt}:${regionId}`) });
 */
export function homeworldRegionHuntSeedV1(text: string): number {
  return hashText(String(text));
}

/** Region ids that have an authored hunt, in data order. */
export function homeworldRegionHuntRegionIdsV1(): readonly string[] {
  return D.regions.map((region) => region.id);
}

/** True when the region has an authored hunt. Says nothing about save-side access rules. */
export function homeworldRegionHuntAvailableV1(regionId: unknown): boolean {
  return regionFor(regionId) !== undefined;
}

/**
 * Save-side access rule of a region's trail: `null` when it may be taken, the
 * French refusal otherwise (for example the Forbidden Reserve needs the Glass
 * Desert report, as its village does). `null` for a region without a hunt;
 * use {@link homeworldRegionHuntAvailableV1} for that. Pure; never throws.
 *
 * @example
 * const reason = homeworldRegionHuntLockedReasonV1("forbidden-reserve", save.homeworld.expeditions);
 * if (reason) showRefusal(reason);
 */
export function homeworldRegionHuntLockedReasonV1(
  regionId: unknown,
  expeditions: Readonly<Record<string, unknown>> | null | undefined,
): string | null {
  const access = regionFor(regionId)?.access;
  if (!access) return null;
  const report = expeditions && typeof expeditions === "object" ? expeditions[access.requiresExpedition] : undefined;
  return report ? null : access.lockedReason;
}

interface PlacedSegment { kind: string; variant: number; startX: number; def: SegmentDef }

function planSegments(region: RegionDef, random: () => number): PlacedSegment[] {
  const layout = region.layout;
  const pick = <T,>(values: readonly T[]): T => values[Math.min(values.length - 1, Math.floor(random() * values.length))];
  const span = layout.middle.max - layout.middle.min + 1;
  const count = layout.middle.min + Math.min(span - 1, Math.floor(random() * span));
  const middle = [...layout.guaranteed];
  while (middle.length < count) middle.push(pick(layout.pool));
  for (let index = middle.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [middle[index], middle[swap]] = [middle[swap], middle[index]];
  }
  const kinds = [layout.head, ...middle, pick(layout.arenas), layout.tail];
  const placed: PlacedSegment[] = [];
  const lastVariant = new Map<string, number>();
  let cursor = 0;
  for (const kind of kinds) {
    const def = region.segments[kind];
    let variant = Math.min(def.variants.length - 1, Math.floor(random() * def.variants.length));
    // Two sections of the same kind never repeat the same authored variant back to back.
    if (def.variants.length > 1 && lastVariant.get(kind) === variant) variant = (variant + 1) % def.variants.length;
    lastVariant.set(kind, variant);
    placed.push({ kind, variant, startX: cursor, def });
    cursor += def.width;
  }
  return placed;
}

/** Arena inset of the Alpha patrol (HuntCanvas: bossArena.x + 30 … right edge − 30). */
const BOSS_PATROL_INSET = 30;

/**
 * The arena's breakable pillars (`destructible: true`), placed where the charging Alpha
 * reaches: inside its patrol span, or inside the widest water band for a swimming Alpha.
 * Deterministic: no random draw, so a seed's layout identity is unchanged.
 */
function arenaPillars(prefix: string, region: RegionDef, segment: PlacedSegment, variant: SegmentVariant,
  arena: { x: number; width: number }): CoverNode[] {
  const rule = D.world.breakablePillar;
  const x0 = segment.startX;
  let zone = { x: arena.x + BOSS_PATROL_INSET, width: arena.width - 2 * BOSS_PATROL_INSET };
  if (region.bossMotion?.mode === "swimming") {
    const band = (variant.waters ?? []).filter((water) => water.width >= SWIM_BAND_MIN_WIDTH).sort((a, b) => b.width - a.width)[0];
    if (band) zone = { x: x0 + band.dx, width: band.width };
  }
  const blocked = [
    ...variant.covers.map((cover) => ({ x: x0 + cover.dx, width: D.world.cover.width })),
    ...variant.hazards.map((hazard) => ({ x: x0 + hazard.dx, width: hazard.width })),
    ...(variant.pits ?? []).map((pit) => ({ x: x0 + pit.dx, width: pit.width })),
  ];
  const placed: CoverNode[] = [];
  const free = (x: number) => x >= zone.x && x + rule.width <= zone.x + zone.width &&
    [...blocked, ...placed].every((other) => x + rule.width + rule.clearance <= other.x || x >= other.x + other.width + rule.clearance);
  for (const fraction of rule.fractions) {
    const centre = Math.round(zone.x + zone.width * fraction - rule.width / 2);
    let x: number | null = null;
    for (let offset = 0; x === null && offset <= zone.width; offset += rule.step) {
      if (free(centre - offset)) x = centre - offset;
      else if (free(centre + offset)) x = centre + offset;
    }
    if (x === null) continue;
    placed.push({ id: `${prefix}-pillar-${placed.length}`, x, y: FLOOR_Y - rule.height, width: rule.width, height: rule.height,
      routeId: "ground", protection: rule.protection, approach: "either", destructible: true });
  }
  return placed;
}

function buildWorld(levelId: string, region: RegionDef, segments: readonly PlacedSegment[], withCyclicHazards: boolean): WorldBlueprint {
  const w = D.world;
  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const trapSockets: TrapSocket[] = [];
  const pits: WorldPit[] = [];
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
    variant.platforms.forEach((platform, n) => {
      const solid = platform.collision === "solid";
      const tuning = solid ? region.roof : region.ledge;
      platforms.push({
        id: `${prefix}-${solid ? "roof" : "ledge"}-${n}`, x: x0 + platform.dx, y: platform.y, width: platform.width,
        height: platform.height ?? w.ledgeHeight, material: tuning.material as SurfaceMaterial, routeId: "ground",
        collision: solid ? "solid" : "one-way", noiseMultiplier: tuning.noiseMultiplier, trackPersistence: tuning.trackPersistence,
      });
    });
    variant.climbables.forEach((climbable, n) => {
      const tuning = region.climbable[climbable.kind];
      climbables.push({
        id: `${prefix}-${climbable.kind}-${n}`, kind: climbable.kind as ClimbableKind, x: x0 + climbable.dx, y: climbable.y,
        width: w.climbableWidth, height: FLOOR_Y - climbable.y, routeId: "ground",
        climbSpeedMultiplier: tuning.climbSpeedMultiplier, staminaPerSecond: tuning.staminaPerSecond,
        dismounts: [{ x: x0 + climbable.dx + climbable.dismountDx, y: climbable.y }],
      });
    });
    if (segment.def.arena) covers.push(...arenaPillars(prefix, region, segment, variant, bossArena));
    variant.covers.forEach((cover, n) => covers.push({
      id: `${prefix}-block-${n}`, x: x0 + cover.dx, y: FLOOR_Y - w.cover.height, width: w.cover.width, height: w.cover.height,
      routeId: "ground", protection: w.cover.protection, approach: "either", destructible: false,
      ...(w.cover.solid && !cover.soft ? { solid: true } : {}),
    }));
    (variant.pits ?? []).forEach((pit, n) => {
      const rule = region.pit!;
      pits.push({ id: `${prefix}-pit-${n}`, x: x0 + pit.dx, width: pit.width, damage: rule.damage, lethal: rule.lethal,
        label: rule.label });
    });
    variant.hazards.forEach((hazard, n) => {
      const def = region.hazards[hazard.type];
      // A permanent hazard is terrain (the chasm); only timed ones may be dropped by the last retry.
      if (def.cycle && !withCyclicHazards) return;
      hazards.push({
        id: `${prefix}-${hazard.type}-${n}`, kind: def.kind as HazardKind, x: x0 + hazard.dx, y: def.y, width: hazard.width,
        height: def.height, routeId: "ground", damagePerSecond: def.damagePerSecond, movementMultiplier: def.movementMultiplier,
        noisePerSecond: def.noisePerSecond, trackMultiplier: def.trackMultiplier, revealsCloak: def.revealsCloak,
        telegraphSeconds: def.telegraphSeconds,
        cycle: def.cycle ? { periodSeconds: def.cycle.periodSeconds, activeSeconds: def.cycle.activeSeconds, phaseSeconds: hazard.phase } : null,
      });
    });
    variant.traps.forEach((trap, n) => trapSockets.push({
      id: `${prefix}-socket-${n}`, x: x0 + trap.dx, y: trap.y ?? w.trapY, routeId: "ground",
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: 1, concealment: w.trap.concealment,
    }));
  }
  const last = segments[segments.length - 1];
  const width = last.startX + last.def.width;
  const host = MISSION_BY_ID[region.hostMissionId as MissionId];
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    ...(region.minY !== undefined && region.minY < 0 ? { minY: region.minY } : {}),
    ...(pits.length > 0 ? { pits } : {}),
    spawn: { x: w.spawnDx, y: FLOOR_Y }, extraction: { x: extractionX, y: FLOOR_Y }, bossArena,
    wind: { ...region.wind }, platforms, climbables, hazards, covers,
    // The runtime resolves the surface under the hunter every frame and has no
    // fallback for an empty list: one ground strip always spans the whole trail.
    surfaces: [{ id: `${levelId}-ground`, x: 0, y: region.surface.y, width, height: region.surface.height,
      material: region.surface.material as SurfaceMaterial,
      footprintPersistenceSeconds: region.surface.footprintPersistenceSeconds, scentRetention: region.surface.scentRetention,
      movementMultiplier: region.surface.movementMultiplier, baseNoise: region.surface.baseNoise, mudDepth: region.surface.mudDepth }],
    routes: [{
      id: "ground", label: region.layout.routeLabel, startX: 0, endX: width,
      waypointIds: [...platforms.map((platform) => platform.id), ...climbables.map((climbable) => climbable.id)],
      requirements: ["climb"], advantages: ["high-ground", "tracking"], risk: 2,
    }],
    trapSockets,
  };
}

/** Wading strips of the placed segments, with level-unique ids. */
function buildWaters(levelId: string, segments: readonly PlacedSegment[]): HuntCustomWaterV1[] {
  return segments.flatMap((segment, index) => (segment.def.variants[segment.variant].waters ?? []).map((water, n) => ({
    id: `${levelId}-s${index}-water-${n}`, x: segment.startX + water.dx, width: water.width,
    ...(water.depth !== undefined ? { depth: water.depth } : {}),
    ...(water.movementMultiplier !== undefined ? { movementMultiplier: water.movementMultiplier } : {}),
  })));
}

/**
 * The level terrain primitives of the placed segments (`segmentPrimitives`, V1.2): each segment's
 * `wantsPrimitive` hooks become concrete entries with level-unique ids. A spec with `pit: n` spans
 * the variant's pit n (skipped when the variant has none); `plateKey` names the plate's `key`.
 */
function buildPrimitives(levelId: string, region: RegionDef, segments: readonly PlacedSegment[]): HuntTerrainPrimitiveV1[] {
  const primitives: HuntTerrainPrimitiveV1[] = [];
  for (const [index, segment] of segments.entries()) {
    const specs = D.segmentPrimitives?.[`${region.id}/${segment.kind}`] ?? [];
    const pits = segment.def.variants[segment.variant].pits ?? [];
    const idOf = (key: string) => `${levelId}-s${index}-${key}`;
    for (const [n, spec] of specs.entries()) {
      const { dx, width, pit, key, plateKey, ...rule } = spec;
      const span = pit !== undefined ? pits[pit] : dx !== undefined && width !== undefined ? { dx, width } : undefined;
      if (!span) continue;
      primitives.push({ ...rule, id: idOf(key ?? `${spec.kind}-${n}`), x: segment.startX + span.dx, width: span.width,
        ...(plateKey ? { plateId: idOf(plateKey) } : {}) } as unknown as HuntTerrainPrimitiveV1);
    }
  }
  return primitives;
}

/** The region's Alpha motion; a swimmer lives in the widest water strip that overlaps the arena. */
function buildBossMotion(region: RegionDef, world: WorldBlueprint, waters: readonly HuntCustomWaterV1[]): HuntCustomBossMotionV1 | undefined {
  const motion = region.bossMotion;
  if (!motion) return undefined;
  if (motion.mode === "flying") return { mode: "flying", ...(motion.altitude !== undefined ? { altitude: motion.altitude } : {}) };
  const arena = world.bossArena;
  const band = waters.filter((water) => water.width >= SWIM_BAND_MIN_WIDTH &&
    water.x < arena.x + arena.width && water.x + water.width > arena.x).sort((a, b) => b.width - a.width)[0];
  return { mode: "swimming", ...(band ? { waterBand: { x: band.x, width: band.width } } : {}) };
}

/**
 * Measure the vertical terrain of a built world: ledge tiers, bridged chasms
 * (permanent floor hazards with a ledge above) and tunnels (solid roofs with
 * walking room). Pure; used by the generator's own acceptance and by tests.
 *
 * @example
 * homeworldRegionHuntTerrainV1(hunt.level.world).chasms.length // 1
 */
export function homeworldRegionHuntTerrainV1(world: WorldBlueprint): HomeworldRegionHuntTerrainV1 {
  const rules = D.world.terrain;
  const ledges = world.platforms.filter((platform) => platform.collision === "one-way" && platform.y < world.floorY);
  const bridged = (span: { x: number; width: number }, topY: number) => ledges.some((ledge) =>
    ledge.y + ledge.height <= topY && ledge.x < span.x + span.width && ledge.x + ledge.width > span.x);
  const chasms = [
    ...(world.pits ?? []).filter((pit) => pit.width >= (rules.minPitWidth ?? rules.minChasmWidth) && bridged(pit, world.floorY)),
    ...world.hazards.filter((hazard) => hazard.cycle === null && hazard.width >= rules.minChasmWidth &&
      hazard.y + hazard.height >= world.floorY - 1 && bridged(hazard, hazard.y)),
  ];
  const tunnels = world.platforms.filter((platform) => platform.collision === "solid" && platform.width >= rules.minTunnelWidth &&
    world.floorY - (platform.y + platform.height) >= rules.minTunnelClearance);
  return {
    ledgeTiers: new Set(ledges.map((ledge) => ledge.y)).size,
    highestLedgeY: ledges.reduce<number>((top, ledge) => Math.min(top, ledge.y), world.floorY),
    chasms, tunnels,
  };
}

function terrainErrors(world: WorldBlueprint): string[] {
  const rules = D.world.terrain;
  const terrain = homeworldRegionHuntTerrainV1(world);
  const errors: string[] = [];
  if (terrain.ledgeTiers < rules.minLedgeTiers || terrain.highestLedgeY > rules.maxHighestLedgeY) errors.push("terrain lacks stacked ledges");
  if (terrain.chasms.length === 0) errors.push("terrain lacks a bridged chasm");
  if (rules.maxSummitY !== undefined && (world.minY ?? 0) < 0 && terrain.highestLedgeY > rules.maxSummitY) errors.push("terrain lacks a climb above the view");
  if (terrain.tunnels.length === 0) errors.push("terrain lacks a tunnel");
  return errors;
}

const fill = (text: string, region: string, alpha: string): string => text.replaceAll("{region}", region).replaceAll("{alpha}", alpha);

function buildMission(region: RegionDef): MissionDefinition {
  const template = MISSION_BY_ID[region.hostMissionId as MissionId];
  const text = region.text;
  const alpha = region.roster.alpha;
  const f = (value: string) => fill(value, region.regionName, alpha.name);
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: f(text.title), subtitle: f(text.subtitle), planetName: f(text.location),
    biome: (region.presentationBiome ?? template.biome) as BiomeId,
    targetName: alpha.name, briefing: f(text.briefing),
    debrief: { success: f(text.success), failureHint: f(text.failureHint), nextLead: null },
    threatLevel: region.threatLevel as MissionDefinition["threatLevel"], parTimeSeconds: region.parTimeSeconds,
    // Rewards, codex and campaign progress belong to the homeworld layer, never to the host mission.
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...region.palette },
    objectives: template.objectives.map((objective) => {
      const authored = text.objectives[objective.kind as ObjectiveKind];
      return { ...objective, honorBonus: 0,
        ...(authored ? { label: f(authored.label), description: f(authored.description) } : {}) };
    }),
    honorRules: template.honorRules.map((rule) => {
      const authored = text.honourRules[rule.condition as HonorRuleCondition];
      return { ...rule, bonus: 0,
        ...(authored ? { label: f(authored.label), description: f(authored.description) } : {}) };
    }),
    enemyWaves: region.roster.waves.map((wave) => ({
      id: wave.id, trigger: wave.trigger as "start" | "objective",
      triggerId: wave.trigger === "objective"
        ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
      archetype: wave.archetype as EnemyArchetype, count: wave.count, health: wave.health, damage: wave.damage,
      moveSpeed: wave.moveSpeed, threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
    })),
    boss: { ...template.boss, name: alpha.name, title: alpha.title,
      maxHealth: Math.max(1, Math.round(template.boss.maxHealth * alpha.healthScale)) },
    trophy: { ...template.trophy, name: region.roster.trophy.name, targetName: alpha.name,
      description: region.roster.trophy.description },
  };
}

/** Ecology species of the waves and the Alpha, with their French names; undefined when the region names none. */
function buildRoster(region: RegionDef): HuntCustomRosterV1 | undefined {
  const waveSpecies = Object.fromEntries(region.roster.waves
    .filter((wave) => wave.species !== undefined).map((wave) => [wave.id, wave.species as string]));
  const bossSpecies = region.roster.alpha.species;
  const speciesLabels: Record<string, string> = { ...(region.roster.speciesLabels ?? {}) };
  if (bossSpecies) speciesLabels[bossSpecies] = region.roster.alpha.name;
  if (Object.keys(waveSpecies).length === 0 && !bossSpecies) return undefined;
  return {
    ...(Object.keys(waveSpecies).length > 0 ? { waveSpecies } : {}),
    ...(bossSpecies ? { bossSpecies } : {}),
    ...(Object.keys(speciesLabels).length > 0 ? { speciesLabels } : {}),
  };
}

const cache = new Map<string, HomeworldRegionHuntV1>();
const CACHE_LIMIT = 48;

/**
 * Build one regional hunt: host mission, validated custom level and briefing.
 * Deterministic in (region, seed); the same request returns the same objects
 * (stable identity for the hunt runtime). Returns `null` for a region that has
 * no authored hunt. `errors` is empty unless the tuning file itself is broken.
 *
 * @example
 * const hunt = createHomeworldRegionHuntV1({ regionId: "cold-crown", seed: 7 });
 */
export function createHomeworldRegionHuntV1(request: HomeworldRegionHuntRequestV1): HomeworldRegionHuntV1 | null {
  const region = regionFor(request?.regionId);
  if (!region) return null;
  const seed = normaliseSeed(request.seed);
  const step = homeworldCampaignHuntBriefingV1(request.campaignStepId);
  const campaign = step && step.regionId === region.id ? step : null;
  const rider = request.rider && typeof request.rider === "object" ? request.rider : null;
  const key = `${region.id}|${seed}${campaign ? `|${campaign.stepId}` : ""}${rider ? `|${rider.mountId}:${rider.bond}:${rider.sprite}:${rider.name}` : ""}`;
  const cached = cache.get(key);
  if (cached) return cached;
  if (campaign) {
    // Same terrain (and level identity) as the plain hunt; only the framing changes.
    const plain = createHomeworldRegionHuntV1({ regionId: region.id, seed })!;
    const text = `${campaign.lead}\n\n${plain.mission.briefing}`;
    const framed: HomeworldRegionHuntV1 = {
      ...plain,
      mission: { ...plain.mission, subtitle: `${campaign.actTitle} · ${campaign.stepTitle}`, briefing: text,
        boss: { ...plain.mission.boss, title: campaign.alphaTitle } },
      briefing: { ...plain.briefing, subtitle: `${campaign.actTitle} · ${campaign.stepTitle}`, text, alphaTitle: campaign.alphaTitle,
        campaign: { stepId: campaign.stepId, actId: campaign.actId, actTitle: campaign.actTitle, stepTitle: campaign.stepTitle,
          objective: campaign.objective, maxDishonour: campaign.maxDishonour } },
    };
    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
    cache.set(key, framed);
    return framed;
  }

  const mission = buildMission(region);
  const host: Required<HuntCustomLevelHostV1> = {
    missionId: mission.id,
    recoverCount: mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: D.world.checkpointCount,
  };
  const waveIds = mission.enemyWaves.map((wave) => wave.id);
  const roster = buildRoster(region);
  const backdrop: HuntCustomBackdropV1 | undefined = region.backdrop ? {
    variant: region.backdrop.variant,
    ...(region.backdrop.palette ? { palette: { ...region.backdrop.palette } } : {}),
    ...(region.backdrop.image ? { image: region.backdrop.image } : {}),
    ...(region.backdrop.imageParallax !== undefined ? { imageParallax: region.backdrop.imageParallax } : {}),
  } : undefined;
  const baseId = `homeworld-hunt-${region.id}-${seed.toString(16)}`;
  let level: HuntCustomLevelV1 | null = null;
  let segments: PlacedSegment[] = [];
  let errors: readonly string[] = [];
  // Attempt 0 is the seed's own layout. Later attempts only run if a tuning
  // change made a combination unplaceable; the last one drops the timed hazards
  // (never the chasm, which is terrain).
  for (let attempt = 0; attempt < D.maxGenerationAttempts; attempt += 1) {
    const finalAttempt = attempt > 0 && attempt === D.maxGenerationAttempts - 1;
    segments = planSegments(region, seededRandom(hashText(`${region.id}|${seed}|${attempt}`)));
    const id = attempt === 0 ? baseId : `${baseId}-r${attempt}`;
    const world = buildWorld(id, region, segments, !finalAttempt);
    const waters = buildWaters(id, segments);
    const primitives = buildPrimitives(id, region, segments);
    const bossMotion = buildBossMotion(region, world, waters);
    level = { id, world,
      ...(backdrop ? { backdrop } : {}), ...(roster ? { roster } : {}),
      ...(region.materials ? { materials: { ...region.materials } } : {}),
      ...(waters.length > 0 || primitives.length > 0 ? { terrain: {
        ...(waters.length > 0 ? { waters } : {}), ...(primitives.length > 0 ? { primitives } : {}) } } : {}),
      ...(bossMotion ? { bossMotion } : {}) };
    const mountZones = rider ? segments.flatMap((segment, index) => segment.def.mountTrail
      ? [homeworldHuntMountZoneV1(`${id}-s${index}-mount`, segment.startX, segment.def.width)] : []) : [];
    if (rider && mountZones.length > 0) level.mounts = { rider: { ...rider }, zones: mountZones };
    errors = [...validateHuntCustomLevelV1(level, { ...host, waveIds }), ...terrainErrors(level.world)];
    if (errors.length === 0) break;
  }
  const alpha = region.roster.alpha;
  const f = (value: string) => fill(value, region.regionName, alpha.name);
  const briefing: HomeworldRegionHuntBriefingV1 = {
    regionId: region.id, regionName: region.regionName, seed,
    title: mission.title, subtitle: mission.subtitle, location: mission.planetName, text: mission.briefing,
    alphaName: alpha.name, alphaTitle: alpha.title, trophyName: region.roster.trophy.name,
    fauna: region.roster.fauna.map((entry) => ({ ...entry })),
    objectives: mission.objectives.map(({ id, label, description }) => ({ id, label, description })),
    honourCode: [...region.text.honourCode],
    terrain: segments.map((segment) => ({ kind: segment.kind, label: segment.def.label, startX: segment.startX,
      width: segment.def.width, features: [...(segment.def.features ?? [])], mountTrail: segment.def.mountTrail === true,
      wantsPrimitive: [...(segment.def.wantsPrimitive ?? [])] })),
    controlActionIds: [...region.text.controlActionIds],
    debrief: Object.fromEntries(OUTCOMES.map((outcome) => {
      const entry = region.text.debrief[outcome] ?? { title: "Chasse terminée", body: "" };
      return [outcome, { title: f(entry.title), body: f(entry.body) }];
    })) as HomeworldRegionHuntBriefingV1["debrief"],
    campaign: null,
  };
  const hunt: HomeworldRegionHuntV1 = { regionId: region.id, seed, mission, level: level!, briefing, host,
    encounterRun: D.encounterRun, errors };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, hunt);
  return hunt;
}

// ---------------------------------------------------------------------------
// Outcome
// ---------------------------------------------------------------------------

/**
 * Map the hunt runtime's result to the regional outcome:
 * success → trophy-taken (with the region trophy id), abandoned → withdrawn,
 * anything else → fallen. Dishonour counts distinct honour-code violations.
 * Returns `null` for a region without an authored hunt. Never throws.
 *
 * @example
 * homeworldRegionHuntOutcomeV1(result, "cold-crown") // { regionId: "cold-crown", outcome: "trophy-taken", trophyId: "…", dishonour: 0 }
 */
export function homeworldRegionHuntOutcomeV1(
  result: Pick<MissionResult, "outcome" | "honorEvents"> | null | undefined,
  regionId: unknown,
): HomeworldRegionHuntResultV1 | null {
  const region = regionFor(regionId);
  if (!region) return null;
  const events = Array.isArray(result?.honorEvents) ? result.honorEvents : [];
  const violations = new Set(events.filter((event) => event?.kind === "violation").map((event) => event.id));
  const dishonour = Math.round(violations.size * D.dishonourPerViolation);
  const outcome: HomeworldRegionHuntOutcomeIdV1 = result?.outcome === "success" ? "trophy-taken"
    : result?.outcome === "abandoned" ? "withdrawn" : "fallen";
  return { regionId: region.id, outcome, trophyId: outcome === "trophy-taken" ? region.roster.trophy.id : null, dishonour };
}
