import rawData from "../data/queenDescentActionV1.json";
import { MISSION_BY_ID } from "../data";
import { enemyV7ForId, enemyV7ForWave, isEnemyV7RosterEncounter } from "../enemyRosterV7";
import type { EnemyArchetype, MissionDefinition, MissionId, MissionResult, ObjectiveKind } from "../types";
import type { ChronicleAccessContext } from "./clanChronicle";
import { validateHuntCustomLevelV1, type HuntCustomLevelHostV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import {
  advanceQueenDescent, emptyQueenDescent, type QueenDescentAction, type QueenDescentState,
} from "./queenDescent";
import {
  QUEEN_HUNT_SUPPORT_MISSION_V163, QUEEN_HUNT_SUPPORT_XENO_IDS_V163, emptyQueenHuntV163, inspectQueenHuntV163,
  playQueenDescentV163, type QueenHuntSaveEvidenceV163, type QueenHuntStateV163, type QueenHuntUpdateV163,
} from "./queenHuntV163";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable,
  WorldHazard, WorldPlatform,
} from "./worldBlueprints";

/**
 * Queen Hunt — the Descent played on foot (V1).
 *
 * Real-time counterpart of the button Descent (`queenDescent.ts`,
 * `QueenDescentScene.tsx`; bible: « une ruche sans fin par paliers ; le joueur
 * remonte quand il veut et garde ce qu'il rapporte »). It builds a seeded hive
 * gallery for the side-view hunt runtime (`HuntCanvas`) through
 * `HuntCustomLevelV1`, and maps the hunt's result to the SAME receipt the
 * buttons write (`QueenDescentState.last`), by replaying button commands
 * through the untouched reducer. No save field is added or changed.
 *
 * What the buttons abstract and what is played here:
 * - three lanes, one threatened, one open → three passages (floor, ledge,
 *   vault) crossed by cyclic hazards, at most one active per column;
 * - « tenir la garde » → covers; « frapper à l'ouverture » → the hive creatures;
 * - one creature per palier → one host objective per palier (scan, hunt, boss);
 * - « remonter et archiver » → abandon from the pause menu, or the lift cable;
 * - « retour de secours » → death (cargo left in the hive).
 *
 * Limits, stated rather than hidden: the hunt runtime has no queen actor and
 * hosted levels have no vertical camera, so this descent stops at palier 3
 * (below the queen's fifth floor) and depth reads west → east.
 *
 * Tunables: `app/game/data/queenDescentActionV1.json`. Pure and deterministic:
 * no Canvas, React, clock or `Math.random`. Safe from tests and workers.
 *
 * @example
 * const descent = createQueenDescentActionV1({ seed: queenDescentActionSeedV1(save.createdAt, revision) });
 * if (descent.errors.length === 0) render(<HuntCanvas mission={descent.mission} customLevel={descent.level}
 *   encounterRun={descent.encounterRun} ... />);
 */

/** Exactly the receipt shape the button version stores in `QueenDescentState.last`. */
export type QueenDescentActionResultV1 = NonNullable<QueenDescentState["last"]>;

export interface QueenDescentActionChamberV1 { kind: string; label: string; startX: number; width: number }
export interface QueenDescentActionPalierV1 { index: number; name: string; label: string; description: string; objectiveId: string }

/** Everything the briefing and debrief screens show. Player-facing text is French. */
export interface QueenDescentActionBriefingV1 {
  seed: number;
  title: string;
  subtitle: string;
  location: string;
  text: string;
  queenNote: string;
  creatures: string;
  bossName: string;
  paliers: readonly QueenDescentActionPalierV1[];
  extract: { label: string; description: string };
  chambers: readonly QueenDescentActionChamberV1[];
  hazards: readonly { lane: string; label: string }[];
  controlActionIds: readonly string[];
  debrief: Readonly<Record<QueenDescentActionResultV1["outcome"], { title: string; body: string }>>;
}

export interface QueenDescentActionV1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  briefing: QueenDescentActionBriefingV1;
  /** Host facts for `validateHuntCustomLevelV1(level, host)`. */
  host: Required<HuntCustomLevelHostV1>;
  /** Pass to `HuntCanvas.encounterRun`: keeps the host planet's ecology deck out of the hive. */
  encounterRun: number;
  /** Validation errors of the returned level; empty when it may be mounted. */
  errors: readonly string[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface PlatformSpec { dx: number; y: number; width: number }
interface HazardSpec { type: string; dx: number; width: number; phase: number }
interface SegmentVariant {
  platforms: PlatformSpec[]; covers: { dx: number }[];
  climbables: { kind: string; dx: number; y: number; dismountDx: number }[];
  hazards: HazardSpec[]; traps: { dx: number; y?: number }[];
}
interface SegmentDef { label: string; width: number; arena?: boolean; extractionDx?: number; variants: SegmentVariant[] }
interface HazardDef {
  lane: string; kind: string; label: string; y: number; height: number; damagePerSecond: number; movementMultiplier: number;
  noisePerSecond: number; trackMultiplier: number; revealsCloak: boolean; telegraphSeconds: number;
  periodSeconds: number; activeSeconds: number;
}
interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; archetype: string; count: number; health: number;
  damage: number; moveSpeed: number; threatLevel: number; spawnDelaySeconds: number;
}
interface DescentData {
  version: number; hostMissionId: string; encounterRun: number; maxGenerationAttempts: number; deathHonourEventId: string;
  paliers: { objectiveKind: string; name: string; label: string; description: string }[];
  world: {
    spawnDx: number; arenaInset: number; arenaTop: number; climbableWidth: number; ledgeHeight: number; trapY: number;
    trap: { allowed: string[]; concealment: number }; checkpointCount: number;
    wind: WorldBlueprint["wind"];
    platform: { material: string; noiseMultiplier: number; trackPersistence: number };
    deck: { material: string; y: number; height: number; footprintPersistenceSeconds: number; scentRetention: number;
      movementMultiplier: number; baseNoise: number; mudDepth: number };
    cover: { width: number; height: number; protection: number; destructible: boolean };
    pillar: { idPrefix: string; width: number; height: number; protection: number; destructible: boolean };
    climbable: Record<string, { climbSpeedMultiplier: number; staminaPerSecond: number }>;
    hazards: Record<string, HazardDef>;
  };
  layout: { head: string; guaranteed: string[]; pool: string[]; middle: { min: number; max: number }; arenas: string[]; tail: string; routeLabel: string };
  segments: Record<string, SegmentDef>;
  waves: WaveSpec[];
  palette: MissionDefinition["palette"];
  text: {
    title: string; subtitle: string; location: string; briefing: string; queenNote: string; success: string; failureHint: string;
    extract: { label: string; description: string }; creatures: string;
    debrief: Record<QueenDescentActionResultV1["outcome"], { title: string; body: string }>;
    controlActionIds: string[];
  };
}

/** What the shared hive generator reads: the Descent's own data, or a contract's variation of it. */
export type HiveDataV1 = Pick<DescentData, "hostMissionId" | "maxGenerationAttempts" | "world" | "layout" | "segments">;

/** Parsed tuning data (`app/game/data/queenDescentActionV1.json`). Treat as read-only. */
export const QUEEN_DESCENT_ACTION_DATA_V1 = rawData as unknown as DescentData;
const D = QUEEN_DESCENT_ACTION_DATA_V1;

/** Deepest palier one on-foot descent can secure (the number of paliers in the data). */
export const QUEEN_DESCENT_ACTION_MAX_CLEARED_V1 = D.paliers.length;

const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const PALIER_KINDS: readonly string[] = ["scan", "hunt", "recover", "boss"];

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 *
 * @example
 * assert.deepEqual(validateQueenDescentActionDataV1(), []);
 */
export function validateQueenDescentActionDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as DescentData;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    if (d.hostMissionId !== QUEEN_HUNT_SUPPORT_MISSION_V163) errors.push("hostMissionId must be the Queen Hunt support mission");
    const host = MISSION_BY_ID[d.hostMissionId as MissionId];
    if (!Number.isInteger(d.encounterRun) || !isEnemyV7RosterEncounter(d.hostMissionId as MissionId, d.encounterRun)) {
      errors.push("encounterRun must be ≡ 2 (mod 3) so the host's ecology deck is not dealt");
    }
    if (!(d.maxGenerationAttempts >= 1)) errors.push("maxGenerationAttempts must be at least 1");
    if (typeof d.deathHonourEventId !== "string" || !d.deathHonourEventId) errors.push("deathHonourEventId is missing");
    if (!Array.isArray(d.paliers) || d.paliers.length < 1 || d.paliers.length >= 5) {
      errors.push("paliers must hold 1 to 4 entries: the queen's fifth floor is not playable here");
    }
    const seenKinds = new Set<string>();
    for (const palier of d.paliers) {
      if (!PALIER_KINDS.includes(palier.objectiveKind) || seenKinds.has(palier.objectiveKind) ||
        !host?.objectives.some((objective) => objective.kind === palier.objectiveKind)) {
        errors.push(`palier ${palier.name}: names an objective the host lacks`);
      }
      seenKinds.add(palier.objectiveKind);
      if (![palier.name, palier.label, palier.description].every((text) => typeof text === "string" && text.trim())) {
        errors.push(`palier ${palier.objectiveKind}: a label is empty`);
      }
    }
    const waveIds = new Set<string>();
    if (!d.waves.length || !d.waves.some((wave) => wave.trigger === "start")) errors.push("a start wave is required");
    for (const wave of d.waves) {
      if (waveIds.has(wave.id)) errors.push(`duplicate wave ${wave.id}`);
      waveIds.add(wave.id);
      if (enemyV7ForWave(wave.id, 0)) errors.push(`wave ${wave.id}: id is a roster wave and would override the archetype`);
      if (!(wave.count >= 1 && wave.health > 0 && wave.damage >= 0 && wave.moveSpeed > 0)) errors.push(`wave ${wave.id} has invalid numbers`);
      if (![1, 2, 3].includes(wave.threatLevel)) errors.push(`wave ${wave.id} threatLevel must be 1 to 3`);
      if (wave.trigger === "objective") {
        if (!host?.objectives.some((objective) => objective.kind === wave.objectiveKind)) errors.push(`wave ${wave.id} names an objective the host lacks`);
      } else if (wave.trigger !== "start") errors.push(`wave ${wave.id} trigger must be start or objective`);
      if (!(QUEEN_HUNT_SUPPORT_XENO_IDS_V163 as readonly string[]).includes(wave.archetype) ||
        enemyV7ForId(wave.archetype)?.missionId !== d.hostMissionId) {
        errors.push(`wave ${wave.id}: ${wave.archetype} is not a hive creature of the Queen Hunt roster`);
      }
    }
    for (const colour of Object.values(d.palette)) if (!HEX.test(colour)) errors.push(`colour ${colour} is not #rrggbb`);
    for (const [type, hazard] of Object.entries(d.world.hazards)) {
      if (!(hazard.periodSeconds > 0 && hazard.activeSeconds > 0 && hazard.activeSeconds < hazard.periodSeconds)) {
        errors.push(`hazard ${type}: must be cyclic with a free window`);
      }
      if (hazard.y < 0 || hazard.y + hazard.height > FLOOR_Y) errors.push(`hazard ${type}: leaves the gallery`);
    }
    if (!ID_PATTERN.test(`${d.world.pillar.idPrefix}x`)) errors.push("pillar idPrefix must be kebab-case");
    for (const [kind, segment] of Object.entries(d.segments)) {
      if (!ID_PATTERN.test(kind)) errors.push(`segment ${kind}: id must be kebab-case`);
      if (!(segment.width >= 600)) errors.push(`segment ${kind}: width must be at least 600`);
      if (!segment.variants.length) errors.push(`segment ${kind}: needs a variant`);
      const coverWidth = segment.arena ? d.world.pillar.width : d.world.cover.width;
      for (const [index, variant] of segment.variants.entries()) {
        const at = `segment ${kind}#${index}`;
        if (!variant.platforms.length) errors.push(`${at}: needs a ledge`);
        for (const platform of variant.platforms) {
          if (platform.dx < 0 || platform.dx + platform.width > segment.width || platform.y >= FLOOR_Y || platform.y < 300) errors.push(`${at}: ledge leaves the segment`);
        }
        for (const hazard of variant.hazards) {
          if (!d.world.hazards[hazard.type]) errors.push(`${at}: unknown hazard ${hazard.type}`);
          if (hazard.dx < 0 || hazard.dx + hazard.width > segment.width || hazard.width > 130) errors.push(`${at}: hazard must fit and be at most 130 wide`);
        }
        for (const climbable of variant.climbables) {
          if (!d.world.climbable[climbable.kind]) errors.push(`${at}: unknown climbable ${climbable.kind}`);
          if (climbable.dx < 0 || climbable.dx + d.world.climbableWidth > segment.width) errors.push(`${at}: climbable leaves the segment`);
        }
        for (const cover of variant.covers) if (cover.dx < 0 || cover.dx + coverWidth > segment.width) errors.push(`${at}: cover leaves the segment`);
        for (const trap of variant.traps) if (trap.dx < 0 || trap.dx > segment.width) errors.push(`${at}: trap leaves the segment`);
        if (segment.arena && variant.covers.length < 2) errors.push(`${at}: a lair needs two pillars`);
      }
    }
    const layout = d.layout;
    for (const kind of [layout.head, layout.tail, ...layout.guaranteed, ...layout.pool, ...layout.arenas]) {
      if (!d.segments[kind]) errors.push(`layout: unknown segment ${kind}`);
    }
    if (!layout.pool.length || !layout.arenas.length) errors.push("layout: pool and arenas must not be empty");
    if (!(layout.middle.min >= 2) || layout.middle.max < layout.middle.min) errors.push("layout: middle range is invalid");
    for (const arena of layout.arenas) {
      if (d.segments[arena] && (!d.segments[arena].arena || d.segments[arena].width - 2 * d.world.arenaInset < 640)) errors.push(`layout: ${arena} is not a lair`);
    }
    if (d.segments[layout.tail] && !(Number(d.segments[layout.tail].extractionDx) > 0)) errors.push("layout: tail has no extraction");
    for (const outcome of ["extracted", "lost"] as const) if (!d.text.debrief[outcome]) errors.push(`text: debrief ${outcome} is missing`);
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Seeded generation
// ---------------------------------------------------------------------------

export function hiveHashV1(text: string): number {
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

/**
 * Seed of the next on-foot descent of a campaign: stable while the register is
 * unchanged, different after every archived run (the revision moves).
 *
 * @example
 * queenDescentActionSeedV1(save.createdAt, save.queenHuntV163?.descent?.revision ?? 0)
 */
export function queenDescentActionSeedV1(ownerCreatedAt: string, descentRevision: number): number {
  return hiveHashV1(`queen-descent-action|${String(ownerCreatedAt)}|${Number.isFinite(descentRevision) ? Math.floor(descentRevision) : 0}`);
}

export interface PlacedSegment { kind: string; variant: number; startX: number; def: SegmentDef }

function planSegments(data: HiveDataV1, random: () => number): PlacedSegment[] {
  const layout = data.layout;
  const pick = <T,>(values: readonly T[]): T => values[Math.min(values.length - 1, Math.floor(random() * values.length))];
  const span = layout.middle.max - layout.middle.min + 1;
  const count = layout.middle.min + Math.min(span - 1, Math.floor(random() * span));
  const middle = layout.guaranteed.slice(0, count);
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
    const def = data.segments[kind];
    let variant = Math.min(def.variants.length - 1, Math.floor(random() * def.variants.length));
    // Two chambers of the same kind never repeat the same authored variant back to back.
    if (def.variants.length > 1 && lastVariant.get(kind) === variant) variant = (variant + 1) % def.variants.length;
    lastVariant.set(kind, variant);
    placed.push({ kind, variant, startX: cursor, def });
    cursor += def.width;
  }
  return placed;
}

function buildWorld(data: HiveDataV1, levelId: string, segments: readonly PlacedSegment[], withHazards: boolean): WorldBlueprint {
  const w = data.world;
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
      id: `${prefix}-ledge-${n}`, x: x0 + platform.dx, y: platform.y, width: platform.width, height: w.ledgeHeight,
      material: w.platform.material as SurfaceMaterial, routeId: "ground", collision: "one-way",
      noiseMultiplier: w.platform.noiseMultiplier, trackPersistence: w.platform.trackPersistence,
    }));
    variant.climbables.forEach((climbable, n) => {
      const tuning = w.climbable[climbable.kind];
      climbables.push({
        id: `${prefix}-${climbable.kind}-${n}`, kind: climbable.kind as ClimbableKind, x: x0 + climbable.dx, y: climbable.y,
        width: w.climbableWidth, height: FLOOR_Y - climbable.y, routeId: "ground",
        climbSpeedMultiplier: tuning.climbSpeedMultiplier, staminaPerSecond: tuning.staminaPerSecond,
        dismounts: [{ x: x0 + climbable.dx + climbable.dismountDx, y: climbable.y }],
      });
    });
    // In the lair the covers are ice pillars: the id prefix is the one the ice
    // host's charge mechanic looks for, so the Alpha can be made to break them.
    const coverTuning = segment.def.arena ? w.pillar : w.cover;
    variant.covers.forEach((cover, n) => covers.push({
      id: segment.def.arena ? `${w.pillar.idPrefix}${prefix}-${n}` : `${prefix}-cover-${n}`,
      x: x0 + cover.dx, y: FLOOR_Y - coverTuning.height, width: coverTuning.width, height: coverTuning.height,
      routeId: "ground", protection: coverTuning.protection, approach: "either", destructible: coverTuning.destructible,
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
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: 1, concealment: w.trap.concealment,
    }));
  }
  const last = segments[segments.length - 1];
  const width = last.startX + last.def.width;
  const host = MISSION_BY_ID[data.hostMissionId as MissionId];
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: w.spawnDx, y: FLOOR_Y }, extraction: { x: extractionX, y: FLOOR_Y }, bossArena,
    wind: { ...w.wind }, platforms, climbables, hazards, covers,
    // The runtime resolves the surface under the hunter every frame and has no
    // fallback for an empty list: one floor surface always spans the gallery.
    surfaces: [{ id: `${levelId}-floor`, x: 0, y: w.deck.y, width, height: w.deck.height,
      material: w.deck.material as SurfaceMaterial, footprintPersistenceSeconds: w.deck.footprintPersistenceSeconds,
      scentRetention: w.deck.scentRetention, movementMultiplier: w.deck.movementMultiplier, baseNoise: w.deck.baseNoise,
      mudDepth: w.deck.mudDepth }],
    routes: [{
      id: "ground", label: data.layout.routeLabel, startX: 0, endX: width,
      waypointIds: [...platforms.map((platform) => platform.id), ...climbables.map((climbable) => climbable.id)],
      requirements: ["none"], advantages: ["speed"], risk: 2,
    }],
    trapSockets,
  };
}

/**
 * One seeded, validated hive gallery. Attempt 0 is the seed's own layout. Later attempts only
 * run if a tuning change made a combination unplaceable; the last one drops every hazard.
 * `finish` may add level parts that depend on the placed world (a rooted boss, a backdrop).
 *
 * @example
 * const { level, errors } = buildHiveLevelV1(data, "queen-contract-petite-7", (n) => `petite|7|${n}`, host);
 */
export function buildHiveLevelV1(data: HiveDataV1, baseId: string, seedText: (attempt: number) => string,
  host: HuntCustomLevelHostV1, finish: (level: HuntCustomLevelV1) => HuntCustomLevelV1 = (level) => level,
): { level: HuntCustomLevelV1; segments: PlacedSegment[]; errors: readonly string[] } {
  for (let attempt = 0; ; attempt += 1) {
    const last = attempt >= data.maxGenerationAttempts - 1;
    const segments = planSegments(data, seededRandom(hiveHashV1(seedText(attempt))));
    const id = attempt === 0 ? baseId : `${baseId}-r${attempt}`;
    const level = finish({ id, world: buildWorld(data, id, segments, attempt === 0 || !last) });
    const errors = validateHuntCustomLevelV1(level, host);
    if (errors.length === 0 || last) return { level, segments, errors };
  }
}

function buildMission(): MissionDefinition {
  const template = MISSION_BY_ID[D.hostMissionId as MissionId];
  const text = D.text;
  const f = (value: string) => value.replaceAll("{boss}", template.boss.name);
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: text.title, subtitle: text.subtitle, planetName: text.location, briefing: text.briefing,
    debrief: { success: text.success, failureHint: text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...D.palette },
    objectives: template.objectives.map((objective) => {
      const palier = D.paliers.find((entry) => entry.objectiveKind === objective.kind);
      const authored = palier ?? (objective.kind === "extract" ? text.extract : null);
      return { ...objective, honorBonus: 0,
        ...(authored ? { label: f(authored.label), description: f(authored.description) } : {}) };
    }),
    // The Descent writes no honour, rank or reward: the host's rules stay, valued at zero.
    honorRules: template.honorRules.map((rule) => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: D.waves.map((wave) => ({
      id: wave.id, trigger: wave.trigger as "start" | "objective",
      triggerId: wave.trigger === "objective"
        ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
      // An existing V7 roster id: the runtime resolves it by id (`enemyV7ForId`) for body, sprite and behaviour.
      archetype: wave.archetype as EnemyArchetype, count: wave.count, health: wave.health, damage: wave.damage,
      moveSpeed: wave.moveSpeed, threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
    })),
  };
}

const palierObjectiveIds = (): string[] => {
  const host = MISSION_BY_ID[D.hostMissionId as MissionId];
  return D.paliers.map((palier) => host.objectives.find((objective) => objective.kind === (palier.objectiveKind as ObjectiveKind))?.id ?? "");
};

const cache = new Map<number, QueenDescentActionV1>();
const CACHE_LIMIT = 32;

/**
 * Build one on-foot descent: host mission, validated custom level and briefing.
 * Deterministic in the seed; the same seed returns the same objects (stable
 * identity for the hunt runtime). `errors` is empty unless the tuning file is broken.
 *
 * @example
 * const { mission, level, briefing, errors } = createQueenDescentActionV1({ seed: 7 });
 */
export function createQueenDescentActionV1(request: { seed: number }): QueenDescentActionV1 {
  const seed = normaliseSeed(request?.seed);
  const cached = cache.get(seed);
  if (cached) return cached;

  const mission = buildMission();
  const host: Required<HuntCustomLevelHostV1> = {
    missionId: mission.id,
    recoverCount: mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: D.world.checkpointCount,
  };
  const baseId = `queen-descent-action-${seed.toString(16)}`;
  const { level, segments, errors } = buildHiveLevelV1(D, baseId,
    (attempt) => `queen-descent-action|${seed}|${attempt}`, host);
  const ids = palierObjectiveIds();
  const briefing: QueenDescentActionBriefingV1 = {
    seed, title: mission.title, subtitle: mission.subtitle, location: mission.planetName, text: mission.briefing,
    queenNote: D.text.queenNote, creatures: D.text.creatures, bossName: mission.boss.name,
    paliers: D.paliers.map((palier, index) => {
      const objective = mission.objectives.find((entry) => entry.id === ids[index]);
      return { index: index + 1, name: palier.name, label: objective?.label ?? palier.label,
        description: objective?.description ?? palier.description, objectiveId: ids[index] };
    }),
    extract: { ...D.text.extract },
    chambers: segments.map((segment) => ({ kind: segment.kind, label: segment.def.label, startX: segment.startX, width: segment.def.width })),
    hazards: Object.values(D.world.hazards).map((hazard) => ({ lane: hazard.lane, label: hazard.label })),
    controlActionIds: [...D.text.controlActionIds],
    debrief: { extracted: { ...D.text.debrief.extracted }, lost: { ...D.text.debrief.lost } },
  };
  const descent: QueenDescentActionV1 = { mission, level, briefing, host, encounterRun: D.encounterRun, errors };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as number);
  cache.set(seed, descent);
  return descent;
}

// ---------------------------------------------------------------------------
// Outcome: hunt result → the button version's receipt → the button version's state
// ---------------------------------------------------------------------------

/**
 * Map the hunt runtime's result to the button version's receipt.
 * - `cleared`: the unbroken run of paliers whose objective is complete, from palier 1.
 * - success, or abandon while alive (the free climb) → `extracted`;
 * - death (`failed`), or abandon from the death screen (the runtime's death
 *   honour event is still in the result) → `lost`.
 * Never throws; a malformed result is an emergency return with nothing secured.
 *
 * @example
 * queenDescentActionOutcomeV1(result) // { outcome: "extracted", cleared: 2 }
 */
export function queenDescentActionOutcomeV1(
  result: Pick<MissionResult, "outcome" | "completedObjectiveIds" | "honorEvents"> | null | undefined,
): QueenDescentActionResultV1 {
  const completed: unknown = result?.completedObjectiveIds;
  const done = new Set<unknown>(Array.isArray(completed) ? completed : []);
  let cleared = 0;
  for (const id of palierObjectiveIds()) {
    if (!id || !done.has(id)) break;
    cleared += 1;
  }
  const honour: unknown = result?.honorEvents;
  const died = Array.isArray(honour) && honour.some((event: { id?: unknown } | null) => event?.id === D.deathHonourEventId);
  const extracted = result?.outcome === "success" || (result?.outcome === "abandoned" && !died);
  return { outcome: extracted ? "extracted" : "lost", cleared };
}

/** True where the on-foot descent may start: exactly where the buttons offer « Entrer dans la ruche ». */
export function queenDescentActionAvailableV1(descent: QueenDescentState | null | undefined): boolean {
  return !descent?.run;
}

const validReceipt = (receipt: unknown): receipt is QueenDescentActionResultV1 => {
  const r = receipt as QueenDescentActionResultV1 | null;
  return !!r && typeof r === "object" && (r.outcome === "extracted" || r.outcome === "lost") &&
    Number.isInteger(r.cleared) && r.cleared >= 0 && r.cleared <= QUEEN_DESCENT_ACTION_MAX_CLEARED_V1;
};

type Step = { state: QueenDescentState; script: QueenDescentAction[] };

/** Shortest command sequence, through the real reducer, from `from` to a state satisfying `goal`. */
function shortestCommands(from: QueenDescentState, commands: readonly QueenDescentAction[],
  goal: (state: QueenDescentState) => boolean): Step | null {
  const key = (state: QueenDescentState) => state.run
    ? `${state.run.floor}|${state.run.lane}|${state.run.health}|${state.run.enemyHealth}|${state.run.turn % 3}` : `end|${state.last?.outcome}`;
  const seen = new Set<string>([key(from)]);
  let frontier: Step[] = [{ state: from, script: [] }];
  for (let depth = 0; depth < 64 && frontier.length; depth += 1) {
    const next: Step[] = [];
    for (const step of frontier) {
      for (const command of commands) {
        const update = advanceQueenDescent(step.state, command, step.state.revision);
        if (!update.changed) continue;
        const reached: Step = { state: update.state, script: [...step.script, command] };
        if (goal(update.state)) return reached;
        // A run that ended without reaching the goal is a dead end for this search.
        if (!update.state.run) continue;
        const k = key(update.state);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push(reached);
      }
    }
    frontier = next;
  }
  return null;
}

function playReceipt(start: QueenDescentState, receipt: QueenDescentActionResultV1): Step | null {
  let state = start;
  const script: QueenDescentAction[] = [];
  const one = (command: QueenDescentAction): boolean => {
    const update = advanceQueenDescent(state, command, state.revision);
    if (!update.changed) return false;
    state = update.state;
    script.push(command);
    return true;
  };
  if (!one("enter")) return null;
  for (let floor = 1; floor <= receipt.cleared; floor += 1) {
    const secured = shortestCommands(state, ["strike", "left", "right", "guard"],
      (reached) => reached.run?.floor === floor && reached.run.enemyHealth === 0);
    if (!secured) return null;
    state = secured.state;
    script.push(...secured.script);
    if (floor < receipt.cleared && !one("advance")) return null;
  }
  if (receipt.outcome === "extracted") return one("extract") ? { state, script } : null;
  if (receipt.cleared > 0 && !one("advance")) return null;
  // Never strike here: the creature of the next palier must stay alive so the receipt counts `cleared` exactly.
  const fallen = shortestCommands(state, ["left", "right", "guard"], (reached) => !reached.run && reached.last?.outcome === "lost");
  if (!fallen) return null;
  return { state: fallen.state, script: [...script, ...fallen.script] };
}

/**
 * The button commands that produce `receipt` from `descent` (enter, the
 * shortest securing of each palier, then « remonter » or the fall). Empty when
 * the buttons would refuse (a descent already in progress, an invalid receipt).
 *
 * @example
 * queenDescentActionScriptV1(emptyQueenDescent(), { outcome: "extracted", cleared: 0 }) // ["enter", "extract"]
 */
export function queenDescentActionScriptV1(descent: QueenDescentState | null | undefined,
  receipt: QueenDescentActionResultV1): readonly QueenDescentAction[] {
  const start = descent ?? emptyQueenDescent();
  if (!validReceipt(receipt) || start.run) return [];
  return playReceipt(start, receipt)?.script ?? [];
}

/**
 * Write an on-foot receipt into the button version's state, by playing the
 * button commands through `advanceQueenDescent`. The result is therefore a
 * state the buttons can reach: `last` is the receipt, an extraction archives
 * `cleared` chitine and raises `bestExtracted`, a fall archives nothing.
 * All or nothing: on refusal the given state is returned untouched.
 *
 * @example
 * applyQueenDescentActionV1(state.descent, { outcome: "extracted", cleared: 2 }).state.chitine // +2
 */
export function applyQueenDescentActionV1(descent: QueenDescentState | null | undefined,
  receipt: QueenDescentActionResultV1): { state: QueenDescentState; changed: boolean; message: string } {
  const start = descent ?? emptyQueenDescent();
  if (!validReceipt(receipt)) return { state: start, changed: false, message: "Relevé de descente illisible : rien n’est archivé." };
  if (start.run) return { state: start, changed: false, message: "Une descente est déjà en cours." };
  const played = playReceipt(start, receipt);
  if (!played) return { state: start, changed: false, message: "Le registre de la Descente refuse ce relevé : rien n’est archivé." };
  return { state: played.state, changed: true, message: queenDescentActionMessageV1(receipt) };
}

/** One-line French summary of a receipt, in the button version's words. */
export function queenDescentActionMessageV1(receipt: QueenDescentActionResultV1): string {
  const plural = receipt.cleared === 1 ? "" : "s";
  const head = receipt.outcome === "extracted" ? "Remontée confirmée" : "Retour de secours";
  const tail = receipt.outcome === "extracted" ? "Le relevé et les prises sont archivés." : "Les prises de la sortie sont restées dans la ruche.";
  return `${head} · ${receipt.cleared} palier${plural} sécurisé${plural}. ${tail}`;
}

/**
 * Settle an on-foot descent in the Queen Hunt register. Every button command
 * of the receipt goes through `playQueenDescentV163`, so the mode's own gates
 * (campaign owner, Elite access, no active contract, no descent in progress)
 * decide. All or nothing: on refusal the register is returned untouched.
 *
 * @example
 * const update = settleQueenDescentActionV1(save.queenHuntV163, save, shipContext, receipt);
 * if (update.changed) persist({ queenHuntV163: update.state });
 */
export function settleQueenDescentActionV1(state: QueenHuntStateV163 | null | undefined, save: QueenHuntSaveEvidenceV163,
  context: ChronicleAccessContext, receipt: QueenDescentActionResultV1): QueenHuntUpdateV163 {
  const empty = emptyQueenHuntV163(save.createdAt);
  const original = state == null ? empty : state;
  const refuse = (message: string): QueenHuntUpdateV163 => ({ accepted: false, changed: false, state: original, message });
  const inspected = state == null ? empty : inspectQueenHuntV163(state, save.createdAt).state;
  if (!inspected) return refuse("Le registre Queen Hunt n’appartient pas à cette campagne.");
  if (!validReceipt(receipt)) return refuse("Relevé de descente illisible : rien n’est archivé.");
  if (inspected.descent?.run) return refuse("Une descente est déjà en cours.");
  const script = queenDescentActionScriptV1(inspected.descent, receipt);
  if (script.length === 0) return refuse("Le registre de la Descente refuse ce relevé : rien n’est archivé.");
  let current = inspected;
  for (const command of script) {
    const update = playQueenDescentV163(current, save, context, command, current.descent?.revision ?? 0);
    if (!update.changed) return refuse(update.message);
    current = update.state;
  }
  return { accepted: true, changed: true, state: current, message: queenDescentActionMessageV1(receipt) };
}
