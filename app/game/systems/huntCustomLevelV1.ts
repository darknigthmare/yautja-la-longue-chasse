import { ecologyV8EnemyForId } from "../ecologyV8";
import { trophyWallCreatureRigV6 } from "../trophyWallCreatureV6";
import { shipElevatorSpecValidV8 } from "./shipElevatorCabinV8";
import { validateShipInteriorPlanV5, type ShipInteriorPlanV5 } from "./shipInteriorPlanV5";
import type { BiomeId, ExplorationProgress, MissionId } from "../types";
import { validateHuntAuthoredSceneV1, validateHuntCustomRestrictionsV1,
  type HuntAuthoredSceneV1, type HuntCustomRestrictionsV1 } from './huntAuthoredObjectivesV1';
import { validateEarthPowerGridV1, type EarthPowerGridV1 } from './earthPowerGridV1';
import { applyExplorationWorld } from "./explorationRegions";
import { validateHuntRootedBossV1, type HuntRootedBossV1 } from "./huntRootedBossV1";
import {
  WORLD_BLUEPRINTS_BY_BIOME,
  WORLD_BLUEPRINTS_BY_MISSION,
  safeCheckpointPositions,
  safeObjectiveGroundPositions,
  validateWorldBlueprint,
  worldBlueprintFor,
  type TrackSurface,
  type WorldBlueprint,
  type WorldPlatform,
} from "./worldBlueprints";

/**
 * Custom hunt levels (V1): host authored terrain in the side-view hunt runtime
 * (`HuntCanvas`) without widening the closed `MissionId` / `BiomeId` unions.
 *
 * The host `MissionDefinition` stays the single source of enemy waves, boss
 * mechanics, objectives and honour rules. A custom level replaces the world
 * blueprint, and therefore everything the runtime derives from it (scan,
 * recovery and checkpoint positions, boss patrol, extraction corridor), and
 * may additionally declare (V1 engine extensions, all optional):
 * - `world.minY` (down to -1440): a taller world with a vertically following camera;
 * - `world.pits`: real floor gaps the hunter falls into (damage, return to the lip);
 * - `world.covers[].solid`: covers that block movement and can be stood on;
 * - `roster`: ecology V8 species for named waves and for the boss (preloaded);
 * - `backdrop`: a named backdrop variant, optionally drawn from an image file;
 * - `text`: replacements for host-mechanic lines that name the host's place;
 * - `materials`: the look of ledges, roofs, covers, hazard beds and ground per level (V1.1);
 * - `terrain.waters`: water strips the hunter wades through (slow, noisy, no tracks) (V1.1);
 * - `escort`: a convoy drawn in the world that follows checkpoints and takes damage
 *   from nearby hostiles, and evacuation hold zones with a progress ring (V1.1);
 * - `bossMotion`: a flying (air patrol, swoop, grounded stun window) or swimming
 *   (submerged, surfacing lunge, vulnerable when surfaced) boss (V1.1);
 * - `rootedBoss`: a boss fixed to the floor, one image per state, that replaces the host's
 *   boss mechanics (see `huntRootedBossV1.ts`).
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
/** Highest ceiling a hosted level may declare (`world.minY`): two extra screens above the view. */
export const HUNT_CUSTOM_LEVEL_MIN_Y_V1 = -1440;
/** A pit must be wider than the hunter body (72) with room to drop in. */
export const HUNT_CUSTOM_LEVEL_MIN_PIT_WIDTH_V1 = 120;
/** Clearance kept free of pits around the spawn and the extraction point. */
export const HUNT_CUSTOM_LEVEL_PIT_CLEARANCE_V1 = 120;
/** Suffix of the solid platform the runtime derives from a `solid` cover. */
export const HUNT_CUSTOM_COVER_BLOCK_SUFFIX_V1 = "--cover-block";
/** Widest boss body the runtime can produce still needs both patrol margins. */
export const HUNT_CUSTOM_LEVEL_MIN_BOSS_ARENA_WIDTH_V1 = 640;
/** `spawn.x + 950 .. bossArena.x - 200` is the insertion patrol corridor. */
export const HUNT_CUSTOM_LEVEL_MIN_APPROACH_V1 = 1150;
export const HUNT_CUSTOM_LEVEL_MAX_ID_LENGTH_V1 = 64;
/** Hunter body used at insertion and when a restore relocates to the spawn. */
const SPAWN_BODY = { width: 72, height: 116 } as const;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Backdrops a custom level may request instead of the mission's sky and panorama. */
export const HUNT_CUSTOM_BACKDROP_VARIANTS_V1 = [
  "ship-hull", "high-massif", "ash-plain", "pillar-forest", "dune-sea", "shore-cliffs", "natural-cavern",
] as const;
export type HuntCustomBackdropVariantV1 = (typeof HUNT_CUSTOM_BACKDROP_VARIANTS_V1)[number];
export type HuntCustomOpenAirBackdropVariantV1 = Exclude<HuntCustomBackdropVariantV1, "ship-hull" | "natural-cavern">;
/** Shape families, not new worlds, species or image assets. */
export const HUNT_CUSTOM_CAVERN_FAMILIES_V1 = [
  "canopy", "savanna", "karst", "ice-shelf", "basalt", "marsh", "dunes", "tidal", "fungal", "ruins", "storm", "industrial",
] as const;
export type HuntCustomCavernFamilyV1 = (typeof HUNT_CUSTOM_CAVERN_FAMILIES_V1)[number];
/** Palette keys: ship-hull uses bulkhead/rib/conduit/emergency, open-air variants sky/far/near/accent. */
export const HUNT_CUSTOM_BACKDROP_PALETTE_KEYS_V1 = [
  "bulkhead", "rib", "conduit", "emergency", "sky", "far", "near", "accent",
] as const;

/** Optional CSS hex colours (`#rrggbb`) overriding a backdrop variant's defaults. */
export interface HuntCustomBackdropPaletteV1 {
  bulkhead?: string;
  rib?: string;
  conduit?: string;
  emergency?: string;
  sky?: string;
  far?: string;
  near?: string;
  accent?: string;
}

export interface HuntCustomBackdropV1 {
  variant: HuntCustomBackdropVariantV1;
  palette?: HuntCustomBackdropPaletteV1;
  /** Native closed-wall silhouette. The physical ceiling belongs to the world. */
  cavernFamily?: HuntCustomCavernFamilyV1;
  /** Stable world seed, independent of elapsed time and camera position. */
  cavernSeed?: number;
  /** World-space limits of the interior; its arrival/extraction stay outside. */
  cavernSpan?: { x: number; width: number; exterior: HuntCustomOpenAirBackdropVariantV1 };
  /**
   * Optional panorama under `public/game/` or `public/assets/` (`.png|webp|jpg`). When it
   * loads it is drawn (tiled, horizontal parallax) instead of the variant's
   * code drawing; when it is absent or fails to load the code drawing is used.
   */
  image?: string;
  /** Horizontal parallax of `image`, 0 (fixed) to 1 (moves with the world); default 0.12. */
  imageParallax?: number;
}

/**
 * Fauna and boss of a hosted level, drawn from the ecology V8 catalogue
 * (`ecologyV8EnemyForId`). Sheets are preloaded by the runtime. No new art.
 */
export interface HuntCustomRosterV1 {
  /** Host wave id → species id. The species replaces the wave archetype and any ecology-deck draw. */
  waveSpecies?: Readonly<Record<string, string>>;
  /** Species drawn and sized as the boss (never flora). Boss mechanics stay the host's. */
  bossSpecies?: string;
  /** Species id → French display name shown in the HUD instead of the catalogue name. */
  speciesLabels?: Readonly<Record<string, string>>;
}

/**
 * Material looks a hosted level can give its geometry instead of the host world's biome art.
 * Each has authored sprite art where the project has it (jungle-wood → root platform,
 * carved-stone → ruin platform, reserve-metal → crown platform, ice → ice region textures)
 * and an original code drawing otherwise.
 */
export const HUNT_CUSTOM_MATERIAL_THEMES_V1 = [
  "ice", "jungle-wood", "sandstone", "volcanic-glass", "wet-rock", "cave-basalt", "carved-stone",
  "marsh-root", "ash-basalt", "storm-slate", "reserve-metal",
] as const;
export type HuntCustomMaterialThemeV1 = (typeof HUNT_CUSTOM_MATERIAL_THEMES_V1)[number];

/**
 * Per-level look of the geometry. `ledge` is required; the others default to it.
 * `ledge` → one-way platforms, `roof` → solid platforms (walls, low ceilings, slabs),
 * `cover` → covers, `hazard` → the bed drawn under hazards, `ground` → the floor strip.
 *
 * @example
 * const materials: HuntCustomMaterialsV1 = { ledge: "sandstone", cover: "volcanic-glass" };
 */
export interface HuntCustomMaterialsV1 {
  ledge: HuntCustomMaterialThemeV1;
  roof?: HuntCustomMaterialThemeV1;
  cover?: HuntCustomMaterialThemeV1;
  hazard?: HuntCustomMaterialThemeV1;
  ground?: HuntCustomMaterialThemeV1;
}

/**
 * A water strip at floor level: the hunter wades (slower, louder, no lasting tracks).
 * The runtime appends it as a `water` track surface, so movement, noise and scent use
 * the shared surface code. It is also the band a swimming boss lives in.
 *
 * @example
 * const water: HuntCustomWaterV1 = { id: "coast-inlet-0", x: 3200, width: 420, depth: 46 };
 */
export interface HuntCustomWaterV1 {
  id: string;
  x: number;
  width: number;
  /** Drawn depth below the waterline, 16 to 120 px; default 44. */
  depth?: number;
  /** Walking speed factor in the water, 0.3 to 1; default 0.62. */
  movementMultiplier?: number;
}

/** Extra terrain primitives of a hosted level (beyond the WorldBlueprint). */
export interface HuntCustomTerrainV1 {
  waters?: readonly HuntCustomWaterV1[];
  /** V1.2 terrain primitives (lava, sand, wind, tide, steam, doors, bridges…); see {@link HuntTerrainPrimitiveV1}. */
  primitives?: readonly HuntTerrainPrimitiveV1[];
}

/** Every terrain primitive kind (V1.2), in the order the Homeworld regions asked for them. */
export const HUNT_TERRAIN_PRIMITIVE_KINDS_V1 = [
  "lava-flow", "sinking-sand", "wind-gust-zone", "vacuum-leak", "ship-gravlift", "ship-cabin-lift", "rising-tide", "steam-updraft", "sealed-door", "pressure-plate",
  "rope-bridge", "low-ceiling", "dune-slope", "canopy-sway", "mud-depth-floor", "swim-channel", "tide-pool",
  "pillar-column", "enclosure-gate", "observation-glass",
] as const;
export type HuntTerrainPrimitiveKindV1 = typeof HUNT_TERRAIN_PRIMITIVE_KINDS_V1[number];

/** On/off rhythm of a timed primitive: active for `activeSeconds` at the start of each period, shifted by `phase`. */
export interface HuntTerrainCycleV1 { periodSeconds: number; activeSeconds: number; phase?: number }

interface HuntTerrainSpanV1 { id: string; x: number; width: number }

/**
 * A terrain primitive of a hosted level: a horizontal span `[x, x + width]` of the world with one rule.
 * Floor zones act on a hunter standing on the floor line; barriers block the hunter (never enemies);
 * `rope-bridge`, `canopy-sway` and `pillar-column` also become platforms of the resolved world.
 * Rules are stepped by `stepHuntTerrainV1` (huntCustomRuntimeV1).
 *
 * @example
 * const lava: HuntTerrainPrimitiveV1 = { kind: "lava-flow", id: "ash-channel", x: 1400, width: 200,
 *   damagePerSecond: 30, cycle: { periodSeconds: 6, activeSeconds: 2 } };
 */
export type HuntTerrainPrimitiveV1 =
  /** Molten channel on the floor: burns (4–80/s) while its cycle is active (always without a cycle). */
  | HuntTerrainSpanV1 & { kind: "lava-flow"; damagePerSecond: number; cycle?: HuntTerrainCycleV1 }
  /** Loose sand: a standing hunter sinks (10–120 px/s, to 16–60 px), slows, jumps lower, and is hurt at full depth. */
  | HuntTerrainSpanV1 & { kind: "sinking-sand"; sinkPerSecond: number; maxSink: number; damagePerSecond?: number }
  /** Deep mud floor, depth 0.1–1: slower walk, lower jump, no damage. */
  | HuntTerrainSpanV1 & { kind: "mud-depth-floor"; depth: number }
  /** Gusts pushing at `force` px/s (−600…600, sign = direction) during the cycle's active window. */
  | HuntTerrainSpanV1 & { kind: "wind-gust-zone"; force: number; cycle: HuntTerrainCycleV1 }
  /** Boarding: intermittent hull breach. Airflow pushes, integrity drains, then a real floor plate seals the leak. */
  | HuntTerrainSpanV1 & { kind: "vacuum-leak"; height: number; force: number; damagePerSecond: number;
      cycle: HuntTerrainCycleV1; sealPlateId: string }
  /** Boarding: active vertical grav-lift, physically raising the hunter to a reachable upper gantry. */
  | HuntTerrainSpanV1 & { kind: "ship-gravlift"; height: number; lift: number; cycle: HuntTerrainCycleV1 }
  /** Physical ship elevator: a carried platform with a lower stop, upper stop, travel and dwells. */
  | HuntTerrainSpanV1 & { kind: "ship-cabin-lift"; rise: number;
      periodSeconds: number; travelSeconds: number; dwellSeconds: number; phase?: number }
  /** Water rising from `lowDepth` to `highDepth` px (0–200) and back over `periodSeconds`; may drown at high water. */
  | HuntTerrainSpanV1 & { kind: "rising-tide"; lowDepth: number; highDepth: number; periodSeconds: number; damagePerSecond?: number }
  /** Shallow rock pool, depth 12–60 px: slower walk. */
  | HuntTerrainSpanV1 & { kind: "tide-pool"; depth: number }
  /** Deep channel, depth 60–260 px: slower walk and a slow, buoyant fall. */
  | HuntTerrainSpanV1 & { kind: "swim-channel"; depth: number }
  /** Vent column `height` px tall (100–600) lifting at `lift` px/s (200–1000) while its cycle is active. */
  | HuntTerrainSpanV1 & { kind: "steam-updraft"; lift: number; height: number; cycle?: HuntTerrainCycleV1 }
  /** Rock ceiling `clearance` px above the floor (140–360); no one-way ledge may sit under it. */
  | HuntTerrainSpanV1 & { kind: "low-ceiling"; clearance: number }
  /** Full door (height 120–420) opened for good by the pressure plate `plateId`, which lies before it. */
  | HuntTerrainSpanV1 & { kind: "sealed-door"; height: number; plateId: string }
  /** Floor plate opening every door or gate naming it. */
  | HuntTerrainSpanV1 & { kind: "pressure-plate" }
  /** Enclosure gate (height 120–420) lifting over `liftSeconds` once its plate is pressed, or when the hunter comes near. */
  | HuntTerrainSpanV1 & { kind: "enclosure-gate"; height: number; liftSeconds: number; plateId?: string }
  /** See-through low wall (height 40–110, vaultable): blocks the hunter, never sight. */
  | HuntTerrainSpanV1 & { kind: "observation-glass"; height: number }
  /** Stone column (height 40–110, vaultable): a solid platform of the resolved world. */
  | HuntTerrainSpanV1 & { kind: "pillar-column"; height: number }
  /** Rope bridge deck at `y` (a one-way platform), drawn sagging by `sag` px (0–40). */
  | HuntTerrainSpanV1 & { kind: "rope-bridge"; y: number; sag: number }
  /** Branch walk at `y` (a one-way platform) swaying ±`amplitude` px (2–40) over `periodSeconds`; carries the hunter. */
  | HuntTerrainSpanV1 & { kind: "canopy-sway"; y: number; amplitude: number; periodSeconds: number }
  /** Sand drift rising `rise` px over its width (−160…160, positive = uphill to the right): drags an uphill walk. */
  | HuntTerrainSpanV1 & { kind: "dune-slope"; rise: number };

/** Suffixes of the platforms the resolved world derives from primitives. */
export const HUNT_TERRAIN_PLATFORM_SUFFIXES_V1 = { "rope-bridge": "--bridge", "canopy-sway": "--canopy", "pillar-column": "--pillar" } as const;

/**
 * Convoy drawn in the world. The hunter clears a checkpoint by passing it; the convoy
 * moves at `speed` toward the furthest cleared checkpoint, halts while a hostile is within
 * `exposureRange`, and loses `damagePerSecond` integrity per such hostile (at most 3 count).
 */
export interface HuntCustomConvoyV1 {
  /** French name shown above the vehicle, e.g. « Convoi du clan ». */
  label: string;
  /** Ascending world x; the convoy starts at the first and arrives at the last. */
  checkpoints: readonly number[];
  speed: number;
  integrity: number;
  damagePerSecond: number;
  exposureRange: number;
}

/**
 * Evacuation points drawn in the world, opened one after another (after the convoy, if any).
 * The hunter holds a point by standing within `radius` for `holdSeconds` of calm; a hostile
 * near the point pauses it and costs one of its `perPoint` evacuees every `casualtyEverySeconds`;
 * more than `maxCasualties` in total fails the escort.
 */
export interface HuntCustomHoldsV1 {
  label: string;
  points: readonly number[];
  radius: number;
  holdSeconds: number;
  perPoint: number;
  casualtyEverySeconds: number;
  maxCasualties: number;
}

/** Escort objective of a hosted level. At least one of `convoy` / `holds`. */
export interface HuntCustomEscortV1 {
  convoy?: HuntCustomConvoyV1;
  holds?: HuntCustomHoldsV1;
}

/**
 * Movement of the boss body. Host boss mechanics (attacks, phases) are unchanged;
 * this only moves the body and scales how much damage reaches it.
 * - `flying`: air patrol at `altitude` (hard to hit), swoop on the hunter, grounded stun window, climb.
 * - `swimming`: submerged in `waterBand` (untouchable), surfacing lunge, surfaced (vulnerable), dive.
 *
 * @example
 * const motion: HuntCustomBossMotionV1 = { mode: "swimming", waterBand: { x: 4200, width: 520 } };
 */
export interface HuntCustomBossMotionV1 {
  mode: "flying" | "swimming";
  /** Flying: cruise height of the body's feet above the floor, 80 to 360 px; default 200. */
  altitude?: number;
  /** Swimming: the x band the boss lives in; must overlap the boss arena. Default: the arena. */
  waterBand?: { x: number; width: number };
}

/** French replacements for host-mechanic lines that would name the host's place or chief. */
export interface HuntCustomTextV1 {
  /** Said when a boss flare reveals the cloaked hunter. */
  revealAnnouncement?: string;
  /** Objective title while the host's purge mechanic runs. */
  purgeTitle?: string;
  /** Announcement when the host's purge mechanic starts. */
  purgeAnnouncement?: string;
  /** Said when the boss may be hunted, and when it falls. */
  trackedAnnouncement?: string;
  defeatAnnouncement?: string;
  /** Announcement when the host boss cuts energy weapons. */
  energyLockAnnouncement?: string;
  /** Announcement when the three purge consoles are cut. */
  purgeStoppedAnnouncement?: string;
  /** Shown instead of the Hardcore chronicle notice when this level is played with a final death. */
  finalDeathNotice?: string;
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
  /** V5 ship-specific fixtures and rooms; WorldBlueprint owns collisions. */
  shipInterior?: ShipInteriorPlanV5;
  /** An ORIGINAL full-body articulated analogue (not a canon film species). */
  skullAnalogueV6?: { skullId: string };
  roster?: HuntCustomRosterV1;
  text?: HuntCustomTextV1;
  /**
   * The boss body is left where it fell: no trophy rite, no claim. The hunt then ends aboard the drop ship
   * (`vaisseau`) or at the controls placed on the extraction point (`commandes`). Default: the host trophy rite.
   */
  bossConclusion?: "vaisseau" | "commandes";
  materials?: HuntCustomMaterialsV1;
  terrain?: HuntCustomTerrainV1;
  escort?: HuntCustomEscortV1;
  bossMotion?: HuntCustomBossMotionV1;
  /** Boss fixed to the floor; excludes `bossMotion` and `roster.bossSpecies`. */
  rootedBoss?: HuntRootedBossV1;
  /** Mounted sections (V1.2): a rider and the zones it may be ridden in. */
  mounts?: HuntCustomMountsV1;
  /** Exact placed actors and spatial objectives; no automatic ecology waves. */
  authoredScene?: HuntAuthoredSceneV1;
  /** Optional historical/mission capability limits, enforced at native inputs. */
  restrictions?: HuntCustomRestrictionsV1;
  /** Optional Earth city network; explicitly bound devices only, persisted with the hunt. */
  powerGridV1?: EarthPowerGridV1;
}

/** The recruited mount that carries the hunter in a level's mount zones (see homeworldHuntMountV1.ts). */
export interface HuntCustomMountRiderV1 {
  /** V153 mount id (catalogue id, e.g. `ice_fang`). */
  mountId: string;
  /** French name shown in announcements. */
  name: string;
  /** `/game/mobility/mounts/…` .png or .webp, drawn facing left. */
  sprite: string;
  /** V153 BOND at the start of the hunt, 0 to 100 (drives hazard reactions). */
  bond: number;
}

/** Open ground the hunter may ride through; the mount waits at `postX` (inside x0..x1). */
export interface HuntCustomMountZoneV1 {
  id: string;
  x0: number;
  x1: number;
  postX: number;
}

/**
 * Mounted sections of a hosted level (V1.2). Zones are at least 400 wide, apart from one
 * another, clear of pits, solid roofs and the boss arena. Not part of the level fingerprint:
 * riding is not saved, a resumed hunt restarts on foot with the mount at its post.
 */
export interface HuntCustomMountsV1 {
  rider: HuntCustomMountRiderV1;
  zones: readonly HuntCustomMountZoneV1[];
}

/** What the validator may know about the hosting mission and difficulty. */
export interface HuntCustomLevelHostV1 {
  missionId: MissionId;
  /** `recover` objective target count; defaults to 3. */
  recoverCount?: number;
  /** Largest relay count of any difficulty the level may be played at; defaults to 4. */
  checkpointCount?: number;
}

/** Validator-only host facts: wave ids of the host mission; when given, `roster.waveSpecies` keys must name one. */
export interface HuntCustomLevelRosterHostV1 {
  waveIds?: readonly string[];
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

const BACKDROP_IMAGE_PATTERN = /^\/(?:game|assets)\/[A-Za-z0-9][A-Za-z0-9/_-]*\.(?:png|webp|jpg)$/;
const nonEmptyText = (value: unknown, max: number): boolean =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function rosterErrors(roster: unknown, host?: HuntCustomLevelRosterHostV1): string[] {
  if (roster === undefined) return [];
  if (!isRecord(roster)) return ["roster must be an object"];
  const errors: string[] = [];
  const known = Object.keys(roster).every((key) => ["waveSpecies", "bossSpecies", "speciesLabels"].includes(key));
  if (!known) errors.push("roster accepts only waveSpecies, bossSpecies and speciesLabels");
  if (roster.waveSpecies !== undefined) {
    if (!isRecord(roster.waveSpecies)) errors.push("roster waveSpecies must map wave ids to species ids");
    else for (const [waveId, species] of Object.entries(roster.waveSpecies)) {
      if (typeof species !== "string" || !ecologyV8EnemyForId(species)) errors.push(`roster wave ${waveId} names an unknown species`);
      if (host?.waveIds && !host.waveIds.includes(waveId)) errors.push(`roster wave ${waveId} is not a wave of the host mission`);
    }
  }
  if (roster.bossSpecies !== undefined) {
    const boss = typeof roster.bossSpecies === "string" ? ecologyV8EnemyForId(roster.bossSpecies) : null;
    if (!boss) errors.push("roster bossSpecies names an unknown species");
    else if (boss.category === "flora") errors.push("roster bossSpecies must be a creature, not flora");
  }
  if (roster.speciesLabels !== undefined) {
    if (!isRecord(roster.speciesLabels) || Object.entries(roster.speciesLabels).some(([species, label]) =>
      !ecologyV8EnemyForId(species) || !nonEmptyText(label, 48))) {
      errors.push("roster speciesLabels must map known species to names of 1 to 48 characters");
    }
  }
  return errors;
}

function textErrors(text: unknown): string[] {
  if (text === undefined) return [];
  if (!isRecord(text) || Object.entries(text).some(([key, value]) =>
    !["revealAnnouncement", "purgeTitle", "purgeAnnouncement", "trackedAnnouncement", "defeatAnnouncement", "energyLockAnnouncement", "purgeStoppedAnnouncement", "finalDeathNotice"].includes(key) || !nonEmptyText(value, 160))) {
    return ["text accepts only revealAnnouncement, purgeTitle, purgeAnnouncement, trackedAnnouncement, defeatAnnouncement, energyLockAnnouncement, purgeStoppedAnnouncement and finalDeathNotice of 1 to 160 characters"];
  }
  return [];
}

const finiteIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const ascendingIn = (values: unknown, min: number, max: number, minCount: number): boolean =>
  Array.isArray(values) && values.length >= minCount && values.length <= 16 &&
  values.every((value, index) => finiteIn(value, min, max) && (index === 0 || value > (values[index - 1] as number)));

function materialsErrors(materials: unknown): string[] {
  if (materials === undefined) return [];
  const themes = HUNT_CUSTOM_MATERIAL_THEMES_V1 as readonly unknown[];
  if (!isRecord(materials) || !themes.includes(materials.ledge) || Object.entries(materials).some(([key, value]) =>
    !["ledge", "roof", "cover", "hazard", "ground"].includes(key) || !themes.includes(value))) {
    return [`materials needs ledge and accepts roof, cover, hazard, ground among ${HUNT_CUSTOM_MATERIAL_THEMES_V1.join(", ")}`];
  }
  return [];
}

/** Errors of the optional `mounts` extension (V1.2); see {@link HuntCustomMountsV1}. */
function mountsErrors(mounts: unknown, world: WorldBlueprint): string[] {
  if (mounts === undefined) return [];
  const rider = isRecord(mounts) ? mounts.rider : undefined;
  if (!isRecord(mounts) || Object.keys(mounts).some((key) => key !== "rider" && key !== "zones") || !isRecord(rider) ||
    typeof rider.mountId !== "string" || !/^[a-z0-9_]{2,40}$/.test(rider.mountId) || !nonEmptyText(rider.name, 48) ||
    typeof rider.sprite !== "string" || !/^\/game\/mobility\/mounts\/[a-z0-9_]+\.(?:png|webp)$/.test(rider.sprite) ||
    !(Number.isInteger(rider.bond) && (rider.bond as number) >= 0 && (rider.bond as number) <= 100) ||
    !Array.isArray(mounts.zones) || mounts.zones.length === 0 || mounts.zones.length > 8 || !mounts.zones.every((zone) => isRecord(zone) &&
      typeof zone.id === "string" && ID_PATTERN.test(zone.id) && finiteIn(zone.x0, 0, world.width) &&
      finiteIn(zone.x1, 0, world.width) && (zone.x1 as number) - (zone.x0 as number) >= 400 &&
      finiteIn(zone.postX, zone.x0 as number, zone.x1 as number))) {
    return ["mounts needs rider { mountId, name, sprite /game/mobility/mounts/…, bond 0–100 } and 1–8 zones [{ id, x0, x1 ≥ x0 + 400, postX in x0..x1 }] inside the world"];
  }
  const errors: string[] = [];
  const zones = [...(mounts.zones as HuntCustomMountZoneV1[])].sort((a, b) => a.x0 - b.x0);
  zones.forEach((zone, index) => {
    const over = (x: number, width: number) => x < zone.x1 && x + width > zone.x0;
    if (index > 0 && zones[index - 1].x1 > zone.x0) errors.push(`mount zone ${zone.id} overlaps another zone`);
    if ((world.pits ?? []).some((pit) => over(pit.x, pit.width))) errors.push(`mount zone ${zone.id} overlaps a pit`);
    if (world.platforms.some((platform) => platform.collision === "solid" && over(platform.x, platform.width))) {
      errors.push(`mount zone ${zone.id} lies under a solid roof`);
    }
    if (over(world.bossArena.x, world.bossArena.width)) errors.push(`mount zone ${zone.id} lies in the boss arena`);
  });
  return errors;
}

/** Required numeric fields of each primitive kind, with their bounds (optional ones are checked separately). */
const PRIMITIVE_FIELDS: Readonly<Record<HuntTerrainPrimitiveKindV1, Readonly<Record<string, readonly [number, number]>>>> = {
  "lava-flow": { damagePerSecond: [4, 80] },
  "sinking-sand": { sinkPerSecond: [10, 120], maxSink: [16, 60] },
  "mud-depth-floor": { depth: [0.1, 1] },
  "wind-gust-zone": { force: [-600, 600] },
  "vacuum-leak": { height: [120, 420], force: [-600, 600], damagePerSecond: [1, 40] },
  "ship-gravlift": { height: [180, 600], lift: [200, 1000] },
  "ship-cabin-lift": { rise: [100, 440], periodSeconds: [8, 36], travelSeconds: [1.5, 10], dwellSeconds: [1, 8] },
  "rising-tide": { lowDepth: [0, 200], highDepth: [20, 200], periodSeconds: [6, 90] },
  "tide-pool": { depth: [12, 60] },
  "swim-channel": { depth: [60, 260] },
  "steam-updraft": { lift: [200, 1000], height: [100, 600] },
  "low-ceiling": { clearance: [140, 360] },
  "sealed-door": { height: [120, 420] },
  "pressure-plate": {},
  "enclosure-gate": { height: [120, 420], liftSeconds: [0.3, 6] },
  "observation-glass": { height: [40, 110] },
  "pillar-column": { height: [40, 110] },
  "rope-bridge": { y: [0, 0], sag: [0, 40] },
  "canopy-sway": { y: [0, 0], amplitude: [2, 40], periodSeconds: [2, 12] },
  "dune-slope": { rise: [-160, 160] },
};
/** Floor zones: they lie on the floor line, so they may not cover a pit. */
const FLOOR_PRIMITIVES: readonly string[] = ["lava-flow", "sinking-sand", "mud-depth-floor", "rising-tide", "tide-pool",
  "swim-channel", "pressure-plate", "dune-slope", "sealed-door", "enclosure-gate", "observation-glass", "pillar-column"];
/** Width bounds per kind (default 40 to the world width). */
const PRIMITIVE_WIDTHS: Partial<Record<HuntTerrainPrimitiveKindV1, readonly [number, number]>> = {
  "sealed-door": [16, 80], "enclosure-gate": [16, 80], "pressure-plate": [30, 200],
  "ship-cabin-lift": [60, 220],
  "observation-glass": [16, 160], "pillar-column": [30, 160],
};

/** Errors of `terrain.primitives` (V1.2). Never throws. */
function terrainPrimitiveErrors(value: unknown, world: WorldBlueprint): string[] {
  if (!Array.isArray(value)) return ["terrain primitives must be a list"];
  const errors: string[] = [];
  const ids = new Set<string>();
  const floorTop = world.floorY - 60;
  const ceilingTop = (world.minY ?? 0) + 160;
  const cycleOk = (cycle: unknown) => isRecord(cycle) && finiteIn(cycle.periodSeconds, 1, 60) &&
    finiteIn(cycle.activeSeconds, 0.2, cycle.periodSeconds as number) &&
    (cycle.phase === undefined || finiteIn(cycle.phase, 0, cycle.periodSeconds as number));
  for (const [index, primitive] of value.entries()) {
    const kinds = HUNT_TERRAIN_PRIMITIVE_KINDS_V1 as readonly unknown[];
    if (!isRecord(primitive) || !kinds.includes(primitive.kind) || typeof primitive.id !== "string" || !ID_PATTERN.test(primitive.id)) {
      errors.push(`terrain primitive #${index} needs a kind among ${HUNT_TERRAIN_PRIMITIVE_KINDS_V1.join(", ")} and a kebab-case id`);
      continue;
    }
    const kind = primitive.kind as HuntTerrainPrimitiveKindV1;
    const at = `${kind}/${primitive.id}`;
    if (ids.has(primitive.id)) errors.push(`${at}: duplicate primitive id`);
    ids.add(primitive.id);
    const [minWidth, maxWidth] = PRIMITIVE_WIDTHS[kind] ?? [40, world.width];
    if (!finiteIn(primitive.x, 0, world.width) || !finiteIn(primitive.width, minWidth, maxWidth) ||
      (primitive.x as number) + (primitive.width as number) > world.width) {
      errors.push(`${at}: needs x and width ${minWidth}–${maxWidth} inside the world`);
      continue;
    }
    const x = primitive.x as number;
    const width = primitive.width as number;
    const bad = Object.entries(PRIMITIVE_FIELDS[kind]).find(([key, [min, max]]) => key === "y"
      ? !finiteIn(primitive.y, kind === "rope-bridge" ? world.floorY - 260 : ceilingTop, kind === "rope-bridge" ? world.floorY : floorTop)
      : !finiteIn(primitive[key], min, max));
    if (bad) { errors.push(`${at}: ${bad[0]} is out of range`); continue; }
    if (kind === "ship-cabin-lift" && (!shipElevatorSpecValidV8(primitive as unknown as {
      rise:number;periodSeconds:number;travelSeconds:number;dwellSeconds:number;phase?:number;
    }) || (primitive.rise as number) > world.floorY - (world.minY ?? 0) - 165))
      errors.push(`${at}: invalid two-stop travel cycle or unreachable upper level`);
    if ((kind === "wind-gust-zone" || kind === "vacuum-leak") && (primitive.force === 0 || !cycleOk(primitive.cycle))) errors.push(`${at}: needs a non-zero force and a cycle`);
    if ((kind === "lava-flow" || kind === "steam-updraft" || kind === "ship-gravlift") && primitive.cycle !== undefined && !cycleOk(primitive.cycle)) errors.push(`${at}: cycle is malformed`);
    if (kind === "rising-tide" && !((primitive.highDepth as number) > (primitive.lowDepth as number))) errors.push(`${at}: highDepth must exceed lowDepth`);
    if ((kind === "sinking-sand" || kind === "rising-tide") && primitive.damagePerSecond !== undefined && !finiteIn(primitive.damagePerSecond, 0, 40)) {
      errors.push(`${at}: damagePerSecond is out of range`);
    }
    const hurts = kind === "lava-flow" || kind === "sinking-sand" || kind === "rising-tide" || kind === "sealed-door" ||
      kind === "enclosure-gate" || kind === "observation-glass" || kind === "pillar-column";
    if (hurts && x < world.spawn.x + SPAWN_BODY.width + HUNT_CUSTOM_LEVEL_PIT_CLEARANCE_V1 && x + width > world.spawn.x - HUNT_CUSTOM_LEVEL_PIT_CLEARANCE_V1) {
      errors.push(`${at} is too close to the spawn`);
    }
    if (FLOOR_PRIMITIVES.includes(kind) && (world.pits ?? []).some((pit) => pit.x < x + width && pit.x + pit.width > x)) {
      errors.push(`${at} overlaps a pit`);
    }
    if (kind === "low-ceiling") {
      const ceilingY = world.floorY - (primitive.clearance as number);
      // A one-way ledge under the ceiling must leave a standing hunter room (head + 8 px), or the hunter is pinned.
      if (world.platforms.some((platform) => platform.collision !== "solid" && platform.x < x + width && platform.x + platform.width > x &&
        platform.y > ceilingY && platform.y - SPAWN_BODY.height - 8 < ceilingY)) {
        errors.push(`${at}: a ledge under it leaves no headroom`);
      }
    }
  }
  // Vacuum leaks require an actual repair pad after the breach; activating it
  // stops damage/airflow for the rest of the encounter (recorded in terrain state).
  for (const primitive of value) {
    if (!isRecord(primitive) || primitive.kind !== "vacuum-leak") continue;
    const pad = value.find((other) => isRecord(other) &&
      other.kind === "pressure-plate" && other.id === primitive.sealPlateId);
    if (!isRecord(pad) || !finiteIn(pad.x, 0, world.width) ||
        (pad.x as number) < (primitive.x as number) + (primitive.width as number))
      errors.push("vacuum-leak/" + String(primitive.id) + ": needs repair pad after leak");
  }
  // Plates: every door names a plate that lies wholly before it (the hunter comes from the spawn side).
  for (const primitive of value) {
    if (!isRecord(primitive) || (primitive.kind !== "sealed-door" && !(primitive.kind === "enclosure-gate" && primitive.plateId !== undefined))) continue;
    const plate = value.find((other) => isRecord(other) && other.kind === "pressure-plate" && other.id === primitive.plateId);
    if (!isRecord(plate) || !((plate.x as number) + (plate.width as number) <= (primitive.x as number))) {
      errors.push(`${primitive.kind}/${String(primitive.id)}: needs a pressure plate (plateId) lying before it`);
    }
  }
  return errors;
}

/**
 * The platforms the resolved world derives from a level's primitives: a one-way deck per
 * `rope-bridge` and `canopy-sway`, a solid block per `pillar-column` (empty otherwise).
 * The renderer draws the primitive, never these platforms.
 *
 * @example
 * huntTerrainPrimitivePlatformsV1(level).map((p) => p.id) // ["gorge-bridge--bridge"]
 */
export function huntTerrainPrimitivePlatformsV1(level: HuntCustomLevelV1): WorldPlatform[] {
  const floorY = level.world.floorY;
  const routeId = level.world.routes[0]?.id ?? "ground";
  const platforms: WorldPlatform[] = [];
  for (const primitive of level.terrain?.primitives ?? []) {
    if (primitive.kind === "rope-bridge" || primitive.kind === "canopy-sway") {
      platforms.push({ id: `${primitive.id}${HUNT_TERRAIN_PLATFORM_SUFFIXES_V1[primitive.kind]}`, x: primitive.x, y: primitive.y,
        width: primitive.width, height: 14, material: "root", routeId,
        collision: "one-way", noiseMultiplier: 1.3, trackPersistence: 0.3 });
    } else if (primitive.kind === "pillar-column") {
      platforms.push({ id: `${primitive.id}${HUNT_TERRAIN_PLATFORM_SUFFIXES_V1["pillar-column"]}`, x: primitive.x,
        y: floorY - primitive.height, width: primitive.width, height: primitive.height, material: "stone", routeId,
        collision: "solid", noiseMultiplier: 1, trackPersistence: 0 });
    }
  }
  return platforms;
}

/** Errors of the V1.1 extensions that need the world (terrain, escort, boss motion). */
function extensionErrors(level: Record<string, unknown>, world: WorldBlueprint): string[] {
  const errors: string[] = [];
  const terrain = level.terrain;
  if (terrain !== undefined) {
    if (isRecord(terrain) && terrain.primitives !== undefined) errors.push(...terrainPrimitiveErrors(terrain.primitives, world));
    if (!isRecord(terrain) || Object.keys(terrain).some((key) => key !== "waters" && key !== "primitives") ||
      (terrain.waters !== undefined && (!Array.isArray(terrain.waters) || !terrain.waters.every((water) => isRecord(water) &&
        typeof water.id === "string" && ID_PATTERN.test(water.id) && finiteIn(water.x, 0, world.width) &&
        finiteIn(water.width, 60, world.width) && (water.x as number) + (water.width as number) <= world.width &&
        (water.depth === undefined || finiteIn(water.depth, 16, 120)) &&
        (water.movementMultiplier === undefined || finiteIn(water.movementMultiplier, 0.3, 1)))))) {
      errors.push("terrain accepts only waters: [{ id, x, width ≥ 60, depth? 16–120, movementMultiplier? 0.3–1 }] inside the world");
    } else {
      for (const water of (terrain.waters ?? []) as HuntCustomWaterV1[]) {
        if (water.x < world.spawn.x + SPAWN_BODY.width + HUNT_CUSTOM_LEVEL_PIT_CLEARANCE_V1 && water.x + water.width > world.spawn.x) {
          errors.push(`water/${water.id} is too close to the spawn`);
        }
        if ((world.pits ?? []).some((pit) => pit.x < water.x + water.width && pit.x + pit.width > water.x)) {
          errors.push(`water/${water.id} overlaps a pit`);
        }
      }
    }
  }
  const escort = level.escort;
  if (escort !== undefined) {
    const label = (value: unknown) => nonEmptyText(value, 48);
    const span = [world.spawn.x, world.width] as const;
    if (!isRecord(escort) || (escort.convoy === undefined && escort.holds === undefined) ||
      Object.keys(escort).some((key) => key !== "convoy" && key !== "holds")) {
      errors.push("escort needs convoy and/or holds");
    } else {
      const convoy = escort.convoy;
      if (convoy !== undefined && !(isRecord(convoy) && label(convoy.label) && ascendingIn(convoy.checkpoints, span[0], span[1], 2) &&
        finiteIn(convoy.speed, 20, 400) && finiteIn(convoy.integrity, 1, 10_000) &&
        finiteIn(convoy.damagePerSecond, 0, 1_000) && finiteIn(convoy.exposureRange, 60, 800))) {
        errors.push("escort convoy needs label, ≥ 2 ascending checkpoints inside the world, speed 20–400, integrity 1–10000, damagePerSecond ≥ 0, exposureRange 60–800");
      }
      const holds = escort.holds;
      if (holds !== undefined && !(isRecord(holds) && label(holds.label) && ascendingIn(holds.points, span[0], span[1], 1) &&
        finiteIn(holds.radius, 40, 400) && finiteIn(holds.holdSeconds, 1, 600) && Number.isInteger(holds.perPoint) &&
        finiteIn(holds.perPoint, 0, 99) && finiteIn(holds.casualtyEverySeconds, 0, 600) &&
        Number.isInteger(holds.maxCasualties) && finiteIn(holds.maxCasualties, 0, 9_999))) {
        errors.push("escort holds needs label, ≥ 1 ascending points inside the world, radius 40–400, holdSeconds 1–600, integer perPoint and maxCasualties, casualtyEverySeconds ≥ 0");
      }
    }
  }
  const motion = level.bossMotion;
  if (motion !== undefined) {
    const arena = world.bossArena;
    if (!isRecord(motion) || !["flying", "swimming"].includes(motion.mode as string) ||
      Object.keys(motion).some((key) => !["mode", "altitude", "waterBand"].includes(key)) ||
      (motion.altitude !== undefined && !finiteIn(motion.altitude, 80, 360)) ||
      (motion.waterBand !== undefined && !(isRecord(motion.waterBand) && finiteIn(motion.waterBand.x, 0, world.width) &&
        finiteIn(motion.waterBand.width, 200, world.width) &&
        motion.waterBand.x < arena.x + arena.width && motion.waterBand.x + motion.waterBand.width > arena.x))) {
      errors.push("bossMotion needs mode flying|swimming, altitude 80–360, waterBand { x, width ≥ 200 } overlapping the boss arena");
    }
  }
  if (level.rootedBoss !== undefined) {
    errors.push(...validateHuntRootedBossV1(level.rootedBoss, world));
    if (motion !== undefined || isRecord(level.roster) && level.roster.bossSpecies !== undefined) {
      errors.push("rootedBoss excludes bossMotion and roster.bossSpecies");
    }
  }
  return errors;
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
  host?: HuntCustomLevelHostV1 & HuntCustomLevelRosterHostV1,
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
    if (!isRecord(backdrop) ||
      !(HUNT_CUSTOM_BACKDROP_VARIANTS_V1 as readonly unknown[]).includes(backdrop.variant)) {
      errors.push("backdrop variant is unknown");
    } else {
      if (backdrop.palette !== undefined && (!isRecord(backdrop.palette) ||
        Object.entries(backdrop.palette).some(([key, value]) =>
          !(HUNT_CUSTOM_BACKDROP_PALETTE_KEYS_V1 as readonly string[]).includes(key) ||
          typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)))) {
        errors.push(`backdrop palette accepts only #rrggbb ${HUNT_CUSTOM_BACKDROP_PALETTE_KEYS_V1.join(", ")} colours`);
      }
      if (backdrop.image !== undefined && (typeof backdrop.image !== "string" ||
        !BACKDROP_IMAGE_PATTERN.test(backdrop.image) || backdrop.image.includes(".."))) {
        errors.push("backdrop image must be a /game/… or /assets/… .png, .webp or .jpg path");
      }
      if (backdrop.imageParallax !== undefined && !(typeof backdrop.imageParallax === "number" &&
        backdrop.imageParallax >= 0 && backdrop.imageParallax <= 1)) {
        errors.push("backdrop imageParallax must be between 0 and 1");
      }
      const hasCavernOptions = backdrop.cavernFamily !== undefined || backdrop.cavernSeed !== undefined || backdrop.cavernSpan !== undefined;
      if (hasCavernOptions && backdrop.variant !== "natural-cavern") errors.push("cavern options require the natural-cavern backdrop");
      if (backdrop.cavernFamily !== undefined && !(HUNT_CUSTOM_CAVERN_FAMILIES_V1 as readonly unknown[]).includes(backdrop.cavernFamily)) {
        errors.push("cavern family is unknown");
      }
      if (backdrop.cavernSeed !== undefined && !(typeof backdrop.cavernSeed === "number" &&
        Number.isSafeInteger(backdrop.cavernSeed) && backdrop.cavernSeed >= 0 && backdrop.cavernSeed <= 0xffffffff)) {
        errors.push("cavern seed must be an unsigned 32-bit integer");
      }
      if (backdrop.cavernSpan !== undefined) {
        const span = backdrop.cavernSpan;
        if (!isRecord(span) || !finiteIn(span.x, 0, 100_000) || !finiteIn(span.width, 40, 100_000) ||
          !["high-massif", "ash-plain", "pillar-forest", "dune-sea", "shore-cliffs"].includes(span.exterior as string) ||
          isRecord(level.world) && typeof level.world.width === "number" && (span.x as number) + (span.width as number) > level.world.width) {
          errors.push("cavern span must name an exterior and lie inside the world");
        }
      }
      if (backdrop.variant === "natural-cavern" && backdrop.image !== undefined) {
        errors.push("natural-cavern draws native walls and does not accept a panorama image");
      }
    }
  }
  if (level.bossConclusion !== undefined && level.bossConclusion !== "vaisseau" && level.bossConclusion !== "commandes")
    errors.push("bossConclusion must be vaisseau or commandes");
  errors.push(...rosterErrors(level.roster, host), ...textErrors(level.text), ...materialsErrors(level.materials),
    ...validateHuntCustomRestrictionsV1(level.restrictions));
  // This validator receives untrusted unknown JSON, so the declared TS
  // blueprint type cannot be assumed before the basic array shape is checked.
  const interior = level.shipInterior;
  if (interior !== undefined) {
    if (!isRecord(interior) || !Array.isArray(interior.rooms) ||
        !Array.isArray(interior.fixtures) || !Array.isArray(interior.doorways) ||
        !interior.rooms.every(isRecord) || !interior.fixtures.every(isRecord) ||
        !interior.doorways.every(isRecord))
      errors.push("shipInterior requires real room, fixture and doorway arrays");
    else errors.push(...validateShipInteriorPlanV5(interior as unknown as ShipInteriorPlanV5));
  }
  if (level.skullAnalogueV6 && (!isRecord(level.skullAnalogueV6) ||
      Object.keys(level.skullAnalogueV6).length !== 1 ||
      typeof level.skullAnalogueV6.skullId !== "string" ||
      !trophyWallCreatureRigV6(level.skullAnalogueV6.skullId)))
    errors.push("skullAnalogueV6 must reference a valid original living analogue");
  const raw = level.world;
  if (!isRecord(raw) || !isRecord(raw.spawn) || !isRecord(raw.extraction) ||
    !isRecord(raw.bossArena) || !isRecord(raw.wind) ||
    !["platforms", "climbables", "hazards", "covers", "surfaces", "routes", "trapSockets"]
      .every((key) => Array.isArray(raw[key]) && (raw[key] as unknown[]).every(isRecord))) {
    errors.push("world is not a complete WorldBlueprint");
    return errors;
  }
  const world = raw as unknown as WorldBlueprint;
  errors.push(...validateEarthPowerGridV1(level.powerGridV1, world,
    isRecord(level.terrain) && Array.isArray(level.terrain.primitives)
      ? level.terrain.primitives.filter(isRecord).map(item => item.id as string) : []));
  if (isRecord(interior) && typeof interior.width === "number" && interior.width !== world.width)
    errors.push("shipInterior width must match physical WorldBlueprint width");
  // HuntCanvas reads the track surface under the hunter every frame; an empty list crashes its first step.
  if (world.surfaces.length === 0) errors.push("world needs at least one track surface covering the deck");
  if (world.climbables.some((climbable) => !Array.isArray(climbable.dismounts)) ||
    world.routes.some((route) => !Array.isArray(route.waypointIds))) {
    errors.push("world is not a complete WorldBlueprint");
    return errors;
  }
  if (world.height !== HUNT_CUSTOM_LEVEL_HEIGHT_V1) errors.push("world height must be 720");
  if (world.floorY !== HUNT_CUSTOM_LEVEL_FLOOR_Y_V1) errors.push("world floorY must be 624");
  if (world.minY !== undefined && !(Number.isFinite(world.minY) &&
    world.minY <= 0 && world.minY >= HUNT_CUSTOM_LEVEL_MIN_Y_V1)) {
    errors.push(`world minY must be absent or between ${HUNT_CUSTOM_LEVEL_MIN_Y_V1} and 0`);
  }
  if (world.pits !== undefined && (!Array.isArray(world.pits) || !world.pits.every((pit) => isRecord(pit) &&
    typeof pit.id === "string" && typeof pit.lethal === "boolean" &&
    (pit.label === undefined || (typeof pit.label === "string" && pit.label.trim().length > 0 && pit.label.length <= 48))))) {
    errors.push("world pits must be a list of { id, x, width, damage, lethal, label? }");
    return errors;
  }
  if (world.covers.some((cover) => cover.solid !== undefined && typeof cover.solid !== "boolean")) {
    errors.push("cover solid must be a boolean");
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
  errors.push(...extensionErrors(level, world));
  errors.push(...mountsErrors(level.mounts, world));
  const authoredErrors = validateHuntAuthoredSceneV1(level.authoredScene, world);
  errors.push(...authoredErrors);
  if (level.authoredScene !== undefined && authoredErrors.length === 0) {
    const scene = level.authoredScene as unknown as HuntAuthoredSceneV1;
    const terrain = level.terrain as HuntCustomTerrainV1 | undefined;
    const gateIds = new Set((terrain?.primitives ?? []).filter(item => item.kind === 'sealed-door').map(item => item.id));
    for (const objective of scene.objectives) for (const site of objective.sites)
      if (site.opensGateIds?.some(id => !gateIds.has(id))) errors.push(`authored site ${site.id} names an absent gate`);
    const escort = level.escort as HuntCustomEscortV1 | undefined;
    if ((scene.escortStartsAfter || scene.objectives.some(objective => objective.action === 'escort')) && !escort?.convoy)
      errors.push('authored escort objectives require a real convoy');
  }

  const campaignIds = campaignGeometryIds();
  for (const feature of [...world.platforms, ...world.climbables, ...world.hazards,
    ...world.covers, ...world.surfaces, ...world.trapSockets, ...(world.pits ?? [])]) {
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
  // An authored round trip may arrive at a persistent camp east of the
  // shuttle. Its explicit scene flag preserves every gameplay restriction;
  // legacy hunts retain forward extraction and all ground checks still apply.
  const authoredReturn = isRecord(level.authoredScene) && authoredErrors.length === 0 &&
    level.authoredScene.allowReturnExtraction === true;
  if (world.extraction.x <= world.spawn.x && !authoredReturn) errors.push("extraction must lie east of the spawn");
  const spawnLeft = world.spawn.x;
  const spawnTop = world.floorY - SPAWN_BODY.height;
  if (spawnLeft + SPAWN_BODY.width > world.width) errors.push("spawn leaves no room for the hunter body");
  if ([...world.platforms.filter((platform) => platform.collision === "solid"),
    ...world.covers.filter((cover) => cover.solid)].some((platform) =>
    spawnLeft < platform.x + platform.width && spawnLeft + SPAWN_BODY.width > platform.x &&
    spawnTop < platform.y + platform.height && world.floorY > platform.y)) {
    errors.push("spawn overlaps a solid platform");
  }
  const clearance = HUNT_CUSTOM_LEVEL_PIT_CLEARANCE_V1;
  for (const pit of world.pits ?? []) {
    const overlaps = (start: number, end: number) => pit.x < end && pit.x + pit.width > start;
    if (!(pit.width >= HUNT_CUSTOM_LEVEL_MIN_PIT_WIDTH_V1)) {
      errors.push(`pit/${pit.id} must be at least ${HUNT_CUSTOM_LEVEL_MIN_PIT_WIDTH_V1} wide`);
    }
    if (overlaps(spawnLeft - clearance, spawnLeft + SPAWN_BODY.width + clearance)) errors.push(`pit/${pit.id} is too close to the spawn`);
    if (overlaps(world.extraction.x - clearance, world.extraction.x + clearance)) errors.push(`pit/${pit.id} is too close to the extraction`);
    if (overlaps(arena.x, arena.x + arena.width)) errors.push(`pit/${pit.id} lies in the boss arena`);
    if (world.climbables.some((climbable) => overlaps(climbable.x, climbable.x + climbable.width) &&
      climbable.y + climbable.height >= world.floorY)) {
      errors.push(`pit/${pit.id} lies under a climbable foot`);
    }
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
 * Each `solid` cover adds one solid platform (`<cover id>--cover-block`) so
 * the shared collision sweep blocks the hunter; the renderer draws the cover,
 * never that platform.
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
    const coverBlocks = huntCustomCoverBlocksV1(customLevel.world);
    const waterSurfaces = huntCustomWaterSurfacesV1(customLevel);
    world = coverBlocks.length === 0
      ? { ...customLevel.world, missionId, biome }
      : { ...customLevel.world, missionId, biome, platforms: [...customLevel.world.platforms, ...coverBlocks] };
    // Appended last: the runtime reads the last surface containing an x, so a strip wins over the deck under it.
    if (waterSurfaces.length > 0) world = { ...world, surfaces: [...world.surfaces, ...waterSurfaces] };
    const primitivePlatforms = huntTerrainPrimitivePlatformsV1(customLevel);
    if (primitivePlatforms.length > 0) world = { ...world, platforms: [...world.platforms, ...primitivePlatforms] };
    byMission.set(missionId, world);
  }
  return world;
}

/**
 * The solid platforms derived from a world's `solid` covers (empty otherwise).
 *
 * @example
 * huntCustomCoverBlocksV1(level.world).map((block) => block.id) // ["deck-crate-a--cover-block"]
 */
export function huntCustomCoverBlocksV1(world: WorldBlueprint): WorldPlatform[] {
  return world.covers.filter((cover) => cover.solid).map((cover) => ({
    id: `${cover.id}${HUNT_CUSTOM_COVER_BLOCK_SUFFIX_V1}`, x: cover.x, y: cover.y, width: cover.width,
    height: cover.height, material: "stone", routeId: cover.routeId, collision: "solid",
    noiseMultiplier: 1, trackPersistence: 0,
  }));
}

/** Suffix of the track surface the runtime derives from a `terrain.waters` strip. */
export const HUNT_CUSTOM_WATER_SURFACE_SUFFIX_V1 = "--water";

/**
 * The `water` track surfaces derived from a level's `terrain.waters` (empty otherwise).
 * Each spans the strip from the floor seam down 40 px, like a campaign water surface.
 *
 * @example
 * huntCustomWaterSurfacesV1(level).map((surface) => surface.id) // ["coast-inlet-0--water"]
 */
export function huntCustomWaterSurfacesV1(level: HuntCustomLevelV1): TrackSurface[] {
  return (level.terrain?.waters ?? []).map((water) => ({
    id: `${water.id}${HUNT_CUSTOM_WATER_SURFACE_SUFFIX_V1}`, x: water.x, y: level.world.floorY - 40,
    width: water.width, height: 40, material: "water", footprintPersistenceSeconds: 0, scentRetention: 0.15,
    movementMultiplier: water.movementMultiplier ?? 0.62, baseNoise: 0.56, mudDepth: 0.2,
  }));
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
  // V1.1 gameplay extensions join the identity only when present, so older levels keep their fingerprint.
  const extensions = [level.terrain, level.escort, level.bossMotion].some((value) => value !== undefined)
    ? `\n${stableJson({ terrain: level.terrain, escort: level.escort, bossMotion: level.bossMotion })}` : "";
  // V5 visuals/compartments join the identity ONLY when present: existing
  // campaign/V1.1 fingerprints and suspended-hunt receipts stay stable.
  const interiorExtension = level.shipInterior
    ? `\n${stableJson({ shipInterior: level.shipInterior })}` : "";
  const skullExtension = level.skullAnalogueV6
    ? `\n${stableJson({ skullAnalogueV6: level.skullAnalogueV6 })}` : "";
  // Absent extensions add no bytes: legacy saved level fingerprints stay exact.
  const authoredExtension = level.authoredScene || level.restrictions
    ? `\n${stableJson({ authoredScene: level.authoredScene, restrictions: level.restrictions })}` : '';
  const powerExtension = level.powerGridV1 ? `\n${stableJson({ powerGridV1: level.powerGridV1 })}` : '';
  const rootedExtension = level.rootedBoss ? `\n${stableJson({ rootedBoss: level.rootedBoss })}` : '';
  const text = `${level.id}\n${stableJson(geometry)}${extensions}${rootedExtension}${interiorExtension}${skullExtension}${authoredExtension}${powerExtension}`;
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
