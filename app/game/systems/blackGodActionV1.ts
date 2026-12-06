import rawData from "../data/blackGodActionV1.json";
import { MISSION_BY_ID } from "../data";
import { ecologyV8EnemyForId } from "../ecologyV8";
import { enemyV7ForId, enemyV7ForWave, isEnemyV7RosterEncounter } from "../enemyRosterV7";
import type { EnemyArchetype, MissionDefinition, MissionId, MissionResult } from "../types";
import {
  actBlackGodTrialV162, blackGodActionsV162, startBlackGodTrialV162, type BlackGodPhaseIdV162, type BlackGodTrialRunV162,
} from "./blackGodV162";
import {
  HUNT_CUSTOM_BACKDROP_VARIANTS_V1, validateHuntCustomLevelV1, type HuntCustomBackdropV1, type HuntCustomLevelHostV1,
  type HuntCustomLevelV1,
} from "./huntCustomLevelV1";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable, WorldHazard, WorldPit,
  WorldPlatform,
} from "./worldBlueprints";

/**
 * Black God — the final trial played in person (V1).
 *
 * Real-time counterpart of the text trial (`blackGodV162.ts`, `BlackGodPanelV162.tsx`; bible,
 * docs/campagne/BIBLE_DE_CAMPAGNE.md « Combat du Black God : déroulé », details proposed). HORS CANON,
 * announced as such. It builds a seeded hive-world level for the side-view hunt runtime (`HuntCanvas`)
 * through `HuntCustomLevelV1` and maps the hunt's result onto the SAME terminal run the text trial
 * hands to `onTrialEnd` (`BlackGodTrialRunV162` in phase « victoire » or « defaite »), by replaying text
 * actions through the untouched reducer `actBlackGodTrialV162`. No save field is added or changed.
 *
 * Engine choice: the hunt runtime, not the Pit. The bible places the trial on the hive world
 * (« Retour sur le monde-ruche »), with creatures, a colossus and a living arena — a hunt level with
 * waves and a boss; the Pit is a one-on-one duel ring with no waves, objectives or terrain.
 *
 * What the text phases become (bible order is kept where the runtime allows it):
 * - 1 « Les reines libérées » → the start wave of two queens under the promontory;
 * - 3a « Combat mental » → the scan objective: read the three traces that are your own trail;
 * - 3b « Avatar géant » → the colossus wave and the recover objective (three resin hearts);
 * - 2 « L'Ancienne seule » + 3c « Arène vivante » → the boss duel; at the end of her strength the host
 *   mechanic opens a timed « purge » of three consoles, played here as the three roots that fuse her to
 *   the ground; then the escape from the dying planet (extract).
 * Limits, stated rather than hidden: the runtime fights objectives in level order, so the duel (2) comes
 * after 3a/3b; one queen's death does not enrage the other; the boss is drawn with the host's Yautja body.
 *
 * Tunables: `app/game/data/blackGodActionV1.json`. Pure and deterministic: no Canvas, React, clock or
 * `Math.random`.
 *
 * @example
 * const trial = createBlackGodActionV1({ seed: blackGodActionSeedV1(save.createdAt, attempt) });
 * // … <HuntCanvas mission={trial.mission} customLevel={trial.level} encounterRun={trial.encounterRun} … />
 * const run = blackGodActionRunV1(save, blackGodActionOutcomeV1(result)); // then onTrialEnd(run)
 */

/** Outcome of one in-person attempt. `null` = left alive from the pause menu: nothing is written. */
export type BlackGodActionOutcomeV1 = "victoire" | "defaite" | null;

export interface BlackGodActionStageV1 { phase: BlackGodPhaseIdV162; objectiveId: string | null; label: string; description: string }

export interface BlackGodActionBriefingV1 {
  seed: number;
  title: string; subtitle: string; location: string; text: string; outOfCanon: string;
  bossName: string; bossTitle: string;
  stages: readonly BlackGodActionStageV1[];
  creatures: readonly string[];
  regions: readonly { kind: string; label: string; startX: number; width: number }[];
  controlActionIds: readonly string[];
  debrief: Readonly<Record<"victoire" | "defaite" | "quitte", { title: string; body: string }>>;
}

export interface BlackGodActionV1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  briefing: BlackGodActionBriefingV1;
  host: Required<HuntCustomLevelHostV1>;
  encounterRun: number;
  errors: readonly string[];
}

interface PlatformSpec { dx: number; y: number; width: number }
interface Variant {
  platforms: PlatformSpec[]; covers: { dx: number }[]; climbables: { kind: string; dx: number; y: number; dismountDx: number }[];
  hazards: { type: string; dx: number; width: number; phase: number }[]; pits: { dx: number; width: number }[]; traps: { dx: number }[];
}
interface SegmentDef { label: string; width: number; arena?: boolean; extractionDx?: number; variants: Variant[] }
interface HazardDef {
  kind: string; label: string; y: number; height: number; damagePerSecond: number; movementMultiplier: number; noisePerSecond: number;
  trackMultiplier: number; revealsCloak: boolean; telegraphSeconds: number; periodSeconds: number; activeSeconds: number;
}
interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; archetype: string; species: string; count: number; health: number;
  damage: number; moveSpeed: number; threatLevel: number; spawnDelaySeconds: number;
}
interface Data {
  version: number; hostMissionId: string; encounterRun: number; maxGenerationAttempts: number; deathHonourEventId: string;
  boss: { name: string; title: string };
  stages: { phase: string; objectiveKind: string | null; label: string; description: string }[];
  world: {
    spawnDx: number; arenaInset: number; arenaTop: number; climbableWidth: number; ledgeHeight: number; trapY: number;
    trap: { allowed: string[]; concealment: number }; checkpointCount: number; wind: WorldBlueprint["wind"];
    platform: { material: string; noiseMultiplier: number; trackPersistence: number };
    deck: { material: string; y: number; height: number; footprintPersistenceSeconds: number; scentRetention: number;
      movementMultiplier: number; baseNoise: number; mudDepth: number };
    cover: { width: number; height: number; protection: number; destructible: boolean };
    climbable: Record<string, { climbSpeedMultiplier: number; staminaPerSecond: number }>;
    pit: { damage: number; lethal: boolean; label: string };
    hazards: Record<string, HazardDef>;
  };
  layout: string[]; routeLabel: string; segments: Record<string, SegmentDef>; waves: WaveSpec[];
  speciesLabels: Record<string, string>; backdrop: HuntCustomBackdropV1; levelText: NonNullable<HuntCustomLevelV1["text"]>;
  palette: MissionDefinition["palette"];
  text: {
    title: string; subtitle: string; location: string; briefing: string; outOfCanon: string; success: string; failureHint: string;
    debrief: Record<"victoire" | "defaite" | "quitte", { title: string; body: string }>; controlActionIds: string[];
  };
}

/** Parsed tuning data (`app/game/data/blackGodActionV1.json`). Treat as read-only. */
export const BLACK_GOD_ACTION_DATA_V1 = rawData as unknown as Data;
const D = BLACK_GOD_ACTION_DATA_V1;
const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;
const HEX = /^#[0-9a-fA-F]{6}$/;
const PHASES: readonly string[] = ["reines", "ancienne", "mental", "avatar", "arene"];

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 *
 * @example
 * assert.deepEqual(validateBlackGodActionDataV1(), []);
 */
export function validateBlackGodActionDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as Data;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    const host = MISSION_BY_ID[d.hostMissionId as MissionId];
    if (!host) { errors.push("hostMissionId is not a campaign mission"); return errors; }
    if (!isEnemyV7RosterEncounter(host.id, d.encounterRun)) errors.push("encounterRun must be ≡ 2 (mod 3) on a roster host");
    if (!(d.maxGenerationAttempts >= 1)) errors.push("maxGenerationAttempts must be at least 1");
    if (!d.deathHonourEventId) errors.push("deathHonourEventId is missing");
    if (!d.boss?.name?.trim() || !d.boss?.title?.trim()) errors.push("boss name and title are required");
    const seenPhases = new Set<string>();
    for (const stage of d.stages) {
      if (!PHASES.includes(stage.phase) || seenPhases.has(stage.phase)) errors.push(`stage ${stage.label}: phase ${stage.phase} is unknown or repeated`);
      seenPhases.add(stage.phase);
      if (stage.objectiveKind !== null && !host.objectives.some((objective) => objective.kind === stage.objectiveKind)) {
        errors.push(`stage ${stage.phase}: the host has no ${stage.objectiveKind} objective`);
      }
      if (!stage.label?.trim() || !stage.description?.trim()) errors.push(`stage ${stage.phase}: a label is empty`);
    }
    if (seenPhases.size !== PHASES.length) errors.push("every text phase must be represented by a stage");
    if (!d.waves.some((wave) => wave.trigger === "start")) errors.push("a start wave is required");
    const ids = new Set<string>();
    for (const wave of d.waves) {
      if (ids.has(wave.id)) errors.push(`duplicate wave ${wave.id}`);
      ids.add(wave.id);
      if (enemyV7ForWave(wave.id, 0)) errors.push(`wave ${wave.id}: id is a roster wave`);
      if (enemyV7ForId(wave.archetype)?.missionId !== undefined && enemyV7ForId(wave.archetype)?.missionId !== host.id) {
        errors.push(`wave ${wave.id}: fallback archetype belongs to another planet`);
      }
      if (!host.enemyWaves.some((hostWave) => hostWave.archetype === wave.archetype)) errors.push(`wave ${wave.id}: fallback archetype is not one of the host's`);
      const species = ecologyV8EnemyForId(wave.species);
      if (!species || species.category === "flora") errors.push(`wave ${wave.id}: species ${wave.species} is unknown or flora`);
      if (!d.speciesLabels[wave.species]?.trim()) errors.push(`wave ${wave.id}: species has no French label`);
      if (!(wave.count >= 1 && wave.health > 0 && wave.damage >= 0 && wave.moveSpeed > 0)) errors.push(`wave ${wave.id} has invalid numbers`);
      if (![1, 2, 3].includes(wave.threatLevel)) errors.push(`wave ${wave.id} threatLevel must be 1 to 3`);
      if (wave.trigger === "objective") {
        if (!host.objectives.some((objective) => objective.kind === wave.objectiveKind)) errors.push(`wave ${wave.id} names an objective the host lacks`);
      } else if (wave.trigger !== "start") errors.push(`wave ${wave.id} trigger must be start or objective`);
    }
    if (!(HUNT_CUSTOM_BACKDROP_VARIANTS_V1 as readonly string[]).includes(d.backdrop.variant)) errors.push("backdrop variant is unknown");
    for (const colour of [...Object.values(d.palette), ...Object.values(d.backdrop.palette ?? {})]) if (!HEX.test(colour)) errors.push(`colour ${colour} is not #rrggbb`);
    for (const [type, hazard] of Object.entries(d.world.hazards)) {
      if (!(hazard.periodSeconds > hazard.activeSeconds && hazard.activeSeconds > 0)) errors.push(`hazard ${type}: must be cyclic with a free window`);
      if (hazard.y < 0 || hazard.y + hazard.height > FLOOR_Y) errors.push(`hazard ${type}: leaves the world`);
    }
    for (const kind of d.layout) if (!d.segments[kind]) errors.push(`layout: unknown segment ${kind}`);
    if (d.layout.filter((kind) => d.segments[kind]?.arena).length !== 1) errors.push("layout: exactly one arena");
    if (!(Number(d.segments[d.layout[d.layout.length - 1]]?.extractionDx) > 0)) errors.push("layout: the last segment needs the extraction");
    for (const [kind, segment] of Object.entries(d.segments)) {
      if (!segment.variants.length) errors.push(`segment ${kind}: needs a variant`);
      for (const [index, variant] of segment.variants.entries()) {
        const at = `segment ${kind}#${index}`;
        for (const p of variant.platforms) if (p.dx < 0 || p.dx + p.width > segment.width || p.y >= FLOOR_Y || p.y < 300) errors.push(`${at}: ledge leaves the segment`);
        for (const h of variant.hazards) if (!d.world.hazards[h.type] || h.dx < 0 || h.dx + h.width > segment.width) errors.push(`${at}: hazard is unknown or leaves the segment`);
        for (const p of variant.pits) if (p.dx < 0 || p.dx + p.width > segment.width) errors.push(`${at}: pit leaves the segment`);
        for (const c of variant.climbables) if (!d.world.climbable[c.kind]) errors.push(`${at}: unknown climbable ${c.kind}`);
        for (const c of variant.covers) if (c.dx < 0 || c.dx + d.world.cover.width > segment.width) errors.push(`${at}: cover leaves the segment`);
      }
    }
    for (const outcome of ["victoire", "defaite", "quitte"] as const) if (!d.text.debrief[outcome]) errors.push(`text: debrief ${outcome} is missing`);
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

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

/**
 * Seed of an in-person attempt: stable for one attempt of one campaign, different for the next attempt.
 *
 * @example
 * blackGodActionSeedV1(save.createdAt, startBlackGodTrialV162(save).run.attempt)
 */
export function blackGodActionSeedV1(ownerCreatedAt: string, attempt: number): number {
  return hashText(`black-god-action|${String(ownerCreatedAt)}|${Number.isFinite(attempt) ? Math.floor(attempt) : 0}`);
}

interface Placed { kind: string; variant: number; startX: number; def: SegmentDef }

function plan(random: () => number): Placed[] {
  let cursor = 0;
  return D.layout.map((kind) => {
    const def = D.segments[kind];
    const variant = Math.min(def.variants.length - 1, Math.floor(random() * def.variants.length));
    const placed = { kind, variant, startX: cursor, def };
    cursor += def.width;
    return placed;
  });
}

function buildWorld(levelId: string, segments: readonly Placed[], withHazards: boolean): WorldBlueprint {
  const w = D.world;
  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const pits: WorldPit[] = [];
  const trapSockets: TrapSocket[] = [];
  let bossArena = { x: 0, y: w.arenaTop, width: 0, height: FLOOR_Y - w.arenaTop };
  let extractionX = 0;
  for (const [index, segment] of segments.entries()) {
    const prefix = `${levelId}-s${index}`;
    const variant = segment.def.variants[segment.variant];
    const x0 = segment.startX;
    if (segment.def.arena) bossArena = { x: x0 + w.arenaInset, y: w.arenaTop, width: segment.def.width - 2 * w.arenaInset, height: FLOOR_Y - w.arenaTop };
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
    variant.covers.forEach((cover, n) => covers.push({
      id: `${prefix}-cover-${n}`, x: x0 + cover.dx, y: FLOOR_Y - w.cover.height, width: w.cover.width, height: w.cover.height,
      routeId: "ground", protection: w.cover.protection, approach: "either", destructible: w.cover.destructible,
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
      variant.pits.forEach((pit, n) => pits.push({
        id: `${prefix}-pit-${n}`, x: x0 + pit.dx, width: pit.width, damage: w.pit.damage, lethal: w.pit.lethal, label: w.pit.label,
      }));
    }
    variant.traps.forEach((trap, n) => trapSockets.push({
      id: `${prefix}-socket-${n}`, x: x0 + trap.dx, y: w.trapY, routeId: "ground",
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: 1, concealment: w.trap.concealment,
    }));
  }
  const last = segments[segments.length - 1];
  const width = last.startX + last.def.width;
  const host = MISSION_BY_ID[D.hostMissionId as MissionId];
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: w.spawnDx, y: FLOOR_Y }, extraction: { x: extractionX, y: FLOOR_Y }, bossArena,
    wind: { ...w.wind }, platforms, climbables, hazards, covers, ...(pits.length ? { pits } : {}),
    surfaces: [{ id: `${levelId}-floor`, x: 0, y: w.deck.y, width, height: w.deck.height,
      material: w.deck.material as SurfaceMaterial, footprintPersistenceSeconds: w.deck.footprintPersistenceSeconds,
      scentRetention: w.deck.scentRetention, movementMultiplier: w.deck.movementMultiplier, baseNoise: w.deck.baseNoise,
      mudDepth: w.deck.mudDepth }],
    routes: [{
      id: "ground", label: D.routeLabel, startX: 0, endX: width,
      waypointIds: [...platforms.map((platform) => platform.id), ...climbables.map((climbable) => climbable.id)],
      requirements: ["none"], advantages: ["speed"], risk: 3,
    }],
    trapSockets,
  };
}

function buildMission(): MissionDefinition {
  const template = MISSION_BY_ID[D.hostMissionId as MissionId];
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: D.text.title, subtitle: D.text.subtitle, planetName: D.text.location, briefing: D.text.briefing,
    targetName: D.boss.name,
    boss: { ...template.boss, name: D.boss.name, title: D.boss.title },
    debrief: { success: D.text.success, failureHint: D.text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...D.palette },
    objectives: template.objectives.map((objective) => {
      const stage = D.stages.find((entry) => entry.objectiveKind === objective.kind);
      return { ...objective, honorBonus: 0, ...(stage ? { label: stage.label, description: stage.description } : {}) };
    }),
    // The trial writes no honour, rank or reward: the host's rules stay, valued at zero.
    honorRules: template.honorRules.map((rule) => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: D.waves.map((wave) => ({
      id: wave.id, trigger: wave.trigger as "start" | "objective",
      triggerId: wave.trigger === "objective" ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
      archetype: wave.archetype as EnemyArchetype, count: wave.count, health: wave.health, damage: wave.damage,
      moveSpeed: wave.moveSpeed, threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
    })),
  };
}

const cache = new Map<number, BlackGodActionV1>();

/**
 * Build one in-person attempt: host mission, validated custom level and briefing. Deterministic in the
 * seed; the same seed returns the same objects. `errors` is empty unless the tuning file is broken.
 *
 * @example
 * const { mission, level, errors } = createBlackGodActionV1({ seed: 7 });
 */
export function createBlackGodActionV1(request: { seed: number }): BlackGodActionV1 {
  const seed = normaliseSeed(request?.seed);
  const cached = cache.get(seed);
  if (cached) return cached;
  const mission = buildMission();
  const host: Required<HuntCustomLevelHostV1> = {
    missionId: mission.id,
    recoverCount: mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: D.world.checkpointCount,
  };
  const baseId = `black-god-action-${seed.toString(16)}`;
  let level: HuntCustomLevelV1 | null = null;
  let segments: Placed[] = [];
  let errors: readonly string[] = [];
  for (let attempt = 0; attempt < D.maxGenerationAttempts; attempt += 1) {
    const finalAttempt = attempt > 0 && attempt === D.maxGenerationAttempts - 1;
    segments = plan(seededRandom(hashText(`black-god-action|${seed}|${attempt}`)));
    const id = attempt === 0 ? baseId : `${baseId}-r${attempt}`;
    level = {
      id, world: buildWorld(id, segments, !finalAttempt),
      backdrop: { ...D.backdrop, ...(D.backdrop.palette ? { palette: { ...D.backdrop.palette } } : {}) },
      roster: {
        waveSpecies: Object.fromEntries(D.waves.map((wave) => [wave.id, wave.species])),
        speciesLabels: { ...D.speciesLabels },
      },
      text: { ...D.levelText },
    };
    errors = validateHuntCustomLevelV1(level, { ...host, waveIds: mission.enemyWaves.map((wave) => wave.id) });
    if (errors.length === 0) break;
  }
  const briefing: BlackGodActionBriefingV1 = {
    seed, title: D.text.title, subtitle: D.text.subtitle, location: D.text.location, text: D.text.briefing,
    outOfCanon: D.text.outOfCanon, bossName: D.boss.name, bossTitle: D.boss.title,
    stages: D.stages.map((stage) => ({
      phase: stage.phase as BlackGodPhaseIdV162, label: stage.label, description: stage.description,
      objectiveId: stage.objectiveKind ? mission.objectives.find((objective) => objective.kind === stage.objectiveKind)?.id ?? null : null,
    })),
    creatures: [...new Set(D.waves.map((wave) => D.speciesLabels[wave.species]))],
    regions: segments.map((segment) => ({ kind: segment.kind, label: segment.def.label, startX: segment.startX, width: segment.def.width })),
    controlActionIds: [...D.text.controlActionIds],
    debrief: { victoire: { ...D.text.debrief.victoire }, defaite: { ...D.text.debrief.defaite }, quitte: { ...D.text.debrief.quitte } },
  };
  const trial: BlackGodActionV1 = { mission, level: level!, briefing, host, encounterRun: D.encounterRun, errors };
  if (cache.size >= 32) cache.delete(cache.keys().next().value as number);
  cache.set(seed, trial);
  return trial;
}

/**
 * Map the hunt runtime's result to the text trial's ending:
 * - `success` (the Ancienne detached and the escape reached) → « victoire »;
 * - `failed` (death), or abandon from the death screen (the death honour event is in the result) → « defaite »;
 * - abandon while alive → `null`: like « Quitter l'épreuve », nothing is written.
 * Never throws; a malformed result counts as left alive (nothing written).
 *
 * @example
 * blackGodActionOutcomeV1({ outcome: "failed", honorEvents: [] }) // "defaite"
 */
export function blackGodActionOutcomeV1(result: Pick<MissionResult, "outcome" | "honorEvents"> | null | undefined): BlackGodActionOutcomeV1 {
  if (result?.outcome === "success") return "victoire";
  if (result?.outcome === "failed") return "defaite";
  const honour: unknown = result?.honorEvents;
  const died = Array.isArray(honour) && honour.some((event: { id?: unknown } | null) => event?.id === D.deathHonourEventId);
  return result?.outcome === "abandoned" && died ? "defaite" : null;
}

/**
 * The text actions that reach `outcome` from a fresh attempt, played through `actBlackGodTrialV162`:
 * a victory is the least-wounded path to « victoire » (depth-first over the reducer, first found on
 * ties, so deterministic); a defeat takes the first wounding answer until the third wound.
 */
function scriptFor(start: BlackGodTrialRunV162, outcome: "victoire" | "defaite"): BlackGodTrialRunV162 | null {
  if (outcome === "defaite") {
    let run = start;
    for (let step = 0; step < 32 && run.phase !== "victoire" && run.phase !== "defaite"; step += 1) {
      const options = blackGodActionsV162(run).map((action) => actBlackGodTrialV162(run, action.id));
      run = options.find((next) => next.wounds > run.wounds) ?? options[0];
      if (!run) return null;
    }
    return run.phase === "defaite" ? run : null;
  }
  let best: BlackGodTrialRunV162 | null = null;
  const visit = (run: BlackGodTrialRunV162, depth: number) => {
    if (run.phase === "victoire") { if (!best || run.wounds < best.wounds) best = run; return; }
    if (run.phase === "defaite" || depth >= 32 || (best && run.wounds >= best.wounds)) return;
    for (const action of blackGodActionsV162(run)) visit(actBlackGodTrialV162(run, action.id), depth + 1);
  };
  visit(start, 0);
  return best;
}

/**
 * The terminal text-trial run equal to an in-person outcome, built from `startBlackGodTrialV162(save)`
 * (same access gate, same attempt number) and the untouched reducer. Hand it to the panel's existing
 * `onTrialEnd` (→ `recordBlackGodTrialV162`), exactly like the end of the text trial. `null` when the
 * outcome writes nothing or the trial may not start for this save.
 *
 * @example
 * const run = blackGodActionRunV1(save, "victoire"); // run.phase === "victoire", run.wounds === 0
 */
export function blackGodActionRunV1(save: Parameters<typeof startBlackGodTrialV162>[0], outcome: BlackGodActionOutcomeV1): BlackGodTrialRunV162 | null {
  if (outcome !== "victoire" && outcome !== "defaite") return null;
  const started = startBlackGodTrialV162(save);
  if (!started.ok) return null;
  return scriptFor(started.run, outcome);
}
