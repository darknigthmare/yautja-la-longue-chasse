import type { BiomeId, ExplorationProgress, MissionId } from "../types";
import { applyExplorationWorld } from "./explorationRegions";
import {
  WORLD_BLUEPRINTS_BY_BIOME,
  WORLD_BLUEPRINTS_BY_MISSION,
  safeCheckpointPositions,
  safeObjectiveGroundPositions,
  validateWorldBlueprint,
  worldBlueprintFor,
  type WorldBlueprint,
} from "./worldBlueprints";

/**
 * Custom hunt levels (V1): host authored terrain in the side-view hunt runtime
 * (`HuntCanvas`) without widening the closed `MissionId` / `BiomeId` unions.
 *
 * The host `MissionDefinition` stays the single source of enemy waves, boss,
 * objectives, honour rules and text. A custom level replaces ONLY the world
 * blueprint, and therefore everything the runtime derives from it (scan,
 * recovery and checkpoint positions, boss patrol, extraction corridor).
 *
 * Nothing here depends on Canvas, React or browser globals. Every function is
 * pure and safe to call from tests, workers or save validation. Not
 * thread-affine; the fingerprint cache is a WeakMap keyed by level identity.
 *
 * @example
 * const level: HuntCustomLevelV1 = { id: "boarding-deck-a", world, backdrop: { variant: "ship-hull" } };
 * const errors = validateHuntCustomLevelV1(level, { missionId: mission.id });
 * if (errors.length === 0) render(<HuntCanvas mission={mission} customLevel={level} ... />);
 */

/** Simulation space the hunt runtime hard-codes (`VIEW_WIDTH`, `VIEW_HEIGHT`, `FLOOR_Y`). */
export const HUNT_CUSTOM_LEVEL_VIEW_WIDTH_V1 = 1280;
export const HUNT_CUSTOM_LEVEL_HEIGHT_V1 = 720;
export const HUNT_CUSTOM_LEVEL_FLOOR_Y_V1 = 624;
/** Widest boss body the runtime can produce still needs both patrol margins. */
export const HUNT_CUSTOM_LEVEL_MIN_BOSS_ARENA_WIDTH_V1 = 640;
/** `spawn.x + 950 .. bossArena.x - 200` is the insertion patrol corridor. */
export const HUNT_CUSTOM_LEVEL_MIN_APPROACH_V1 = 1150;
export const HUNT_CUSTOM_LEVEL_MAX_ID_LENGTH_V1 = 64;
/** Hunter body used at insertion and when a restore relocates to the spawn. */
const SPAWN_BODY = { width: 72, height: 116 } as const;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Procedural backdrops a custom level may request instead of the mission's sky. */
export type HuntCustomBackdropVariantV1 = "ship-hull";

/** Optional CSS hex colours (`#rrggbb`) overriding a backdrop variant's defaults. */
export interface HuntCustomBackdropPaletteV1 {
  bulkhead?: string;
  rib?: string;
  conduit?: string;
  emergency?: string;
}

export interface HuntCustomBackdropV1 {
  variant: HuntCustomBackdropVariantV1;
  palette?: HuntCustomBackdropPaletteV1;
}

/**
 * One hosted level. `world.missionId` / `world.biome` are informative only:
 * the runtime stamps the host mission's identity over them (see
 * {@link resolveHuntWorldV1}) so boss mechanics and saves keep one identity.
 */
export interface HuntCustomLevelV1 {
  /** Stable kebab-case identity, never a campaign mission or biome id. Bound into suspended hunts. */
  id: string;
  world: WorldBlueprint;
  backdrop?: HuntCustomBackdropV1;
}

/** What the validator may know about the hosting mission and difficulty. */
export interface HuntCustomLevelHostV1 {
  missionId: MissionId;
  /** `recover` objective target count; defaults to 3. */
  recoverCount?: number;
  /** Largest relay count of any difficulty the level may be played at; defaults to 4. */
  checkpointCount?: number;
}

/** Identity written inside a checkpoint so a suspended hunt can only resume on its own terrain. */
export interface HuntCustomLevelBindingV1 {
  id: string;
  fingerprint: string;
}

export type HuntCustomLevelResumeIssueV1 =
  | "custom-level-required"
  | "custom-level-unexpected"
  | "custom-level-mismatch"
  | "custom-level-binding-malformed";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

let campaignFeatureIds: ReadonlySet<string> | null = null;
function campaignGeometryIds(): ReadonlySet<string> {
  if (campaignFeatureIds) return campaignFeatureIds;
  const ids = new Set<string>();
  for (const world of Object.values(WORLD_BLUEPRINTS_BY_MISSION)) {
    for (const feature of [...world.platforms, ...world.climbables, ...world.hazards,
      ...world.covers, ...world.surfaces, ...world.trapSockets]) ids.add(feature.id);
  }
  campaignFeatureIds = ids;
  return ids;
}

/**
 * Check every blueprint invariant the hunt runtime relies on. Returns a list
 * of human-readable errors; an empty list means the level may be hosted.
 * Never throws, including on malformed (non-object) input.
 *
 * @example
 * assert.deepEqual(validateHuntCustomLevelV1(level, { missionId: "volcano-bad-blood" }), []);
 */
export function validateHuntCustomLevelV1(
  level: unknown,
  host?: HuntCustomLevelHostV1,
): readonly string[] {
  if (!isRecord(level)) return ["level must be an object"];
  const errors: string[] = [];
  const id = level.id;
  if (typeof id !== "string" || !ID_PATTERN.test(id) || id.length > HUNT_CUSTOM_LEVEL_MAX_ID_LENGTH_V1) {
    errors.push("level id must be kebab-case ASCII, 1 to 64 characters");
  } else if (id in WORLD_BLUEPRINTS_BY_MISSION || id in WORLD_BLUEPRINTS_BY_BIOME) {
    errors.push("level id must not reuse a campaign mission or biome id");
  }
  if (level.backdrop !== undefined) {
    const backdrop = level.backdrop;
    if (!isRecord(backdrop) || backdrop.variant !== "ship-hull") {
      errors.push("backdrop variant is unknown");
    } else if (backdrop.palette !== undefined && (!isRecord(backdrop.palette) ||
      Object.entries(backdrop.palette).some(([key, value]) =>
        !["bulkhead", "rib", "conduit", "emergency"].includes(key) ||
        typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)))) {
      errors.push("backdrop palette accepts only #rrggbb bulkhead, rib, conduit and emergency colours");
    }
  }
  const raw = level.world;
  if (!isRecord(raw) || !isRecord(raw.spawn) || !isRecord(raw.extraction) ||
    !isRecord(raw.bossArena) || !isRecord(raw.wind) ||
    !["platforms", "climbables", "hazards", "covers", "surfaces", "routes", "trapSockets"]
      .every((key) => Array.isArray(raw[key]) && (raw[key] as unknown[]).every(isRecord))) {
    errors.push("world is not a complete WorldBlueprint");
    return errors;
  }
  const world = raw as unknown as WorldBlueprint;
  // HuntCanvas reads the track surface under the hunter every frame; an empty list crashes its first step.
  if (world.surfaces.length === 0) errors.push("world needs at least one track surface covering the deck");
  if (world.climbables.some((climbable) => !Array.isArray(climbable.dismounts)) ||
    world.routes.some((route) => !Array.isArray(route.waypointIds))) {
    errors.push("world is not a complete WorldBlueprint");
    return errors;
  }
  if (world.height !== HUNT_CUSTOM_LEVEL_HEIGHT_V1) errors.push("world height must be 720");
  if (world.floorY !== HUNT_CUSTOM_LEVEL_FLOOR_Y_V1) errors.push("world floorY must be 624");
  if (world.minY !== undefined && world.minY !== 0) {
    errors.push("world minY must be absent or 0: only the campaign pilot has a vertical camera");
  }
  if (!(world.width >= HUNT_CUSTOM_LEVEL_VIEW_WIDTH_V1)) errors.push("world width must be at least 1280");
  if (host && world.missionId !== host.missionId) {
    errors.push("world missionId must name the host mission");
  }
  let blueprintErrors: readonly string[];
  try {
    blueprintErrors = validateWorldBlueprint(world);
  } catch {
    blueprintErrors = ["world geometry could not be read"];
  }
  errors.push(...blueprintErrors);
  if (errors.length > 0) return errors;

  const campaignIds = campaignGeometryIds();
  for (const feature of [...world.platforms, ...world.climbables, ...world.hazards,
    ...world.covers, ...world.surfaces, ...world.trapSockets]) {
    if (campaignIds.has(feature.id)) {
      errors.push(`world id ${feature.id} collides with campaign geometry and would inherit its props`);
    }
  }
  const arena = world.bossArena;
  if (arena.width < HUNT_CUSTOM_LEVEL_MIN_BOSS_ARENA_WIDTH_V1) {
    errors.push("bossArena must be at least 640 wide");
  }
  if (arena.y >= world.floorY || arena.y + arena.height < world.floorY) {
    errors.push("bossArena must reach the floor");
  }
  if (arena.x < world.spawn.x + HUNT_CUSTOM_LEVEL_MIN_APPROACH_V1) {
    errors.push("bossArena must start at least 1150 px after the spawn");
  }
  if (world.extraction.x <= world.spawn.x) errors.push("extraction must lie east of the spawn");
  const spawnLeft = world.spawn.x;
  const spawnTop = world.floorY - SPAWN_BODY.height;
  if (spawnLeft + SPAWN_BODY.width > world.width) errors.push("spawn leaves no room for the hunter body");
  if (world.platforms.some((platform) => platform.collision === "solid" &&
    spawnLeft < platform.x + platform.width && spawnLeft + SPAWN_BODY.width > platform.x &&
    spawnTop < platform.y + platform.height && world.floorY > platform.y)) {
    errors.push("spawn overlaps a solid platform");
  }
  try {
    safeCheckpointPositions(world, host?.checkpointCount ?? 4, { hazardMargin: 72 });
  } catch (error) {
    errors.push(`checkpoint relays cannot be placed: ${error instanceof Error ? error.message : "unknown"}`);
  }
  try {
    const minX = world.width * 0.44;
    safeObjectiveGroundPositions(world, host?.recoverCount ?? 3,
      { minX, maxX: Math.max(minX, arena.x - 420) });
  } catch (error) {
    errors.push(`recovery objectives cannot be placed: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

/** True when the mission plays on its own campaign terrain (regions, decor, memorials apply). */
export function huntCampaignTerrainActiveV1(
  customLevel: HuntCustomLevelV1 | null | undefined,
): boolean {
  return customLevel == null;
}

const stampedWorlds = new WeakMap<HuntCustomLevelV1, Map<MissionId, WorldBlueprint>>();

/**
 * The single place the hunt runtime resolves its terrain.
 *
 * Without a custom level this is exactly the historical expression
 * `applyExplorationWorld(worldBlueprintFor(missionId), exploration)`.
 * With one, the custom world is returned with the host mission's identity
 * stamped on it; campaign exploration regions are never grafted onto it.
 * The stamped world is cached per level, so repeated calls share one object.
 *
 * @example
 * const world = resolveHuntWorldV1(mission.id, exploration, customLevel);
 */
export function resolveHuntWorldV1(
  missionId: MissionId,
  exploration: ExplorationProgress,
  customLevel?: HuntCustomLevelV1 | null,
): WorldBlueprint {
  if (customLevel == null) {
    return applyExplorationWorld(worldBlueprintFor(missionId), exploration);
  }
  let byMission = stampedWorlds.get(customLevel);
  if (!byMission) stampedWorlds.set(customLevel, byMission = new Map());
  let world = byMission.get(missionId);
  if (!world) {
    // A decoder may pass an unvetted archive id; never dereference a missing campaign world.
    const biome: BiomeId = WORLD_BLUEPRINTS_BY_MISSION[missionId]?.biome ?? customLevel.world.biome;
    byMission.set(missionId, world = { ...customLevel.world, missionId, biome });
  }
  return world;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).filter((key) => value[key] !== undefined).sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

const fingerprints = new WeakMap<HuntCustomLevelV1, string>();

/**
 * Deterministic content identity of a level's geometry (key order independent,
 * backdrop and stamped mission identity excluded). Two FNV-1a passes, 16 hex digits.
 *
 * @example
 * huntCustomLevelFingerprintV1(level) === huntCustomLevelFingerprintV1(structuredClone(level)) // true
 */
export function huntCustomLevelFingerprintV1(level: HuntCustomLevelV1): string {
  const cached = fingerprints.get(level);
  if (cached) return cached;
  const { missionId: _missionId, biome: _biome, ...geometry } = level.world;
  void _missionId; void _biome;
  const text = `${level.id}\n${stableJson(geometry)}`;
  let a = 0x811c9dc5, b = 0x01000193;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x85ebca6b) + index | 0;
  }
  const fingerprint = (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
  fingerprints.set(level, fingerprint);
  return fingerprint;
}

/** Binding stored in a checkpoint; `undefined` on campaign terrain so legacy archives stay byte-identical. */
export function huntCustomLevelBindingV1(
  customLevel: HuntCustomLevelV1 | null | undefined,
): HuntCustomLevelBindingV1 | undefined {
  return customLevel == null
    ? undefined
    : { id: customLevel.id, fingerprint: huntCustomLevelFingerprintV1(customLevel) };
}

/**
 * Decide whether a saved checkpoint may be restored on the terrain now loaded.
 * `null` means compatible. A hunt suspended on a custom level is refused on
 * campaign terrain, on another level and on an edited revision of its own
 * level; a campaign archive is refused on any custom level.
 *
 * @example
 * if (huntCustomLevelResumeIssueV1(checkpoint.customLevelV1, customLevel)) return null; // refuse resume
 */
export function huntCustomLevelResumeIssueV1(
  savedBinding: unknown,
  customLevel: HuntCustomLevelV1 | null | undefined,
): HuntCustomLevelResumeIssueV1 | null {
  if (savedBinding === undefined || savedBinding === null) {
    return customLevel == null ? null : "custom-level-required";
  }
  if (!isRecord(savedBinding) || typeof savedBinding.id !== "string" ||
    typeof savedBinding.fingerprint !== "string" || Object.keys(savedBinding).length !== 2) {
    return "custom-level-binding-malformed";
  }
  if (customLevel == null) return "custom-level-unexpected";
  const current = huntCustomLevelBindingV1(customLevel)!;
  return savedBinding.id === current.id && savedBinding.fingerprint === current.fingerprint
    ? null : "custom-level-mismatch";
}
