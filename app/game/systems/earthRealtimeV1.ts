import { appendEarthRealtimeReceiptV1, earthRealtimeReceiptFingerprintV1, readEarthRealtimeIdentityV1, type EarthRealtimeReceiptIdentityV1, type EarthRealtimeSettlementContextV1 } from "./earthRealtimeReceiptV1";
import rawData from "../data/earthRealtimeV1.json";
import { createEarthCityPowerGridV1 } from './earthPowerGridV1';
import { EARTH_NEW_YORK_SKINNER_CONTRACT_ID_V1, EARTH_NEW_YORK_SKINNER_LEVEL_ID_V1 } from './earthNewYorkSkinnerV1';
import { MISSION_BY_ID } from "../data";
import type { EnemyArchetype, MissionDefinition, MissionId, MissionResult, ObjectiveKind } from "../types";
import { validateHuntCustomLevelV1, type HuntCustomBackdropV1, type HuntCustomLevelHostV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import {
  ARGOS_CAPTIVES, ARGOS_LOCKERS, ARGOS_RESCUE_SECONDS, ARGOS_ROOMS, ARGOS_TICK_SECONDS,
  type ArgosOperation, type EarthArgosAction,
} from "./earthArgosEscape";
import { advanceEarthField, type EarthFieldCommand, type EarthFieldContract, type EarthFieldMode, type EarthFieldView } from "./earthFieldContracts";
import { EARTH_HUNT_ACTIONS, type EarthHuntAction } from "./earthFieldHunts";
import {
  advanceEarthFieldJournal, earthFieldContract, earthFieldProgressBlocker, type EarthFieldJournal, type EarthFieldOrder,
} from "./earthFieldJournal";
import {
  commitEarthOkavangoV171, earthFieldAvailableAtRegistry, inspectEarthOkavangoV171, earthPriorSurveyIds, OKAVANGO_TRACES_V171, OKAVANGO_ZONES_V171,
  type EarthOkavangoAccessV171, type EarthOkavangoOrderV171, type EarthOkavangoStateV171, type EarthOkavangoViewV171,
} from "./earthOkavangoV171";
import { EARTH_ARGOS_CONTRACT_ID } from "./earthArgosEscape";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable, WorldHazard, WorldPlatform,
} from "./worldBlueprints";

/**
 * Earth missions played in real time (V1): field contracts, the ARGOS escape
 * and the Okavango survey, next to their button versions (kept, chosen at
 * launch, never stored).
 *
 * Each mission becomes a side-view level for the hunt runtime (`HuntCanvas`)
 * through `HuntCustomLevelV1`. The hunt result is reduced to a small receipt,
 * and the receipt is written as the SAME orders the buttons write into
 * `save.earthV171`, found by searching through the untouched reducers
 * (`advanceEarthFieldJournal`, `advanceEarthField`, `commitEarthOkavangoV171`).
 * No save field is added or changed.
 *
 * - Okavango (« L’ivoire rouge », repérage): three traces → the scan objective
 *   (3 nodes); the rising channel → a cyclic flood hazard; Lisle's men and
 *   delta fauna → waves. `returned` when the three traces are read and the
 *   hunter leaves alive (beacon or pause menu). Otherwise nothing is written:
 *   the button version has no withdrawal order.
 * - ARGOS escape: rooms → columns, patrol sweeps → cyclic alarms; shackles and
 *   both enclosures → scan (3); the three lockers → recover (3); the roof
 *   guard chief → boss; the roof edge → extraction. Success → `escaped`;
 *   death, abandon or more than 15 min of play → `rescued` (the clan comes).
 *   Lockers and captives are all-or-nothing (the runtime reports objectives,
 *   not nodes).
 * - Contracts: the contract's tiles → columns, platforms and cover; its hazards
 *   → cyclic hazards; its goals → scan nodes; its target → boss. Success →
 *   `archived` with the choices picked at the briefing; death on the ARGOS
 *   trap contract → `captured`; any other end → `withdrawn`.
 *
 * Tunables: `app/game/data/earthRealtimeV1.json`. Pure and deterministic.
 */

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; count: number; health: number; damage: number;
  moveSpeed: number; threatLevel: number; spawnDelaySeconds: number; species: string;
}
interface ObjectiveText { label: string; description: string; targetCount?: number }
interface TerrainSpec {
  material: string; platformMaterial: string; climbable: string;
  deck: { footprintPersistenceSeconds: number; scentRetention: number; movementMultiplier: number; baseNoise: number; mudDepth: number };
}
interface MissionSpec {
  hostMissionId: string; terrain: TerrainSpec; palette: MissionDefinition["palette"];
  objectives: Partial<Record<ObjectiveKind, ObjectiveText>>; dropObjectives: string[];
  waves: WaveSpec[]; speciesLabels: Record<string, string>;
}
interface EarthRealtimeData {
  version: number; encounterRun: number; deathHonourEventId: string; secondsPerTurn: number;
  world: {
    spawnX: number; headWidth: number; columnWidth: number; arenaWidth: number; arenaInset: number; arenaTop: number;
    tailWidth: number; extractionDx: number; ledgeHeight: number; laneY: number[]; laneHazardHeight: number[];
    climbableWidth: number; trapY: number; trap: { allowed: string[]; concealment: number }; checkpointCount: number;
    wind: WorldBlueprint["wind"];
    cover: { width: number; height: number; protection: number; destructible: boolean };
    arenaCover: { width: number; height: number; protection: number; destructible: boolean };
    hazard: { width: number; damagePerSecond: number; movementMultiplier: number; noisePerSecond: number; trackMultiplier: number; telegraphSeconds: number };
  };
  okavango: MissionSpec & {
    levelId: string; columnsPerCell: number; bossName: string; bossSpecies: string; backdrop: HuntCustomBackdropV1 | null;
    flood: { kind: string; label: string; periodTurns: number; activeTurns: number };
    text: MissionText & { debrief: Record<EarthOkavangoActionResultV1["outcome"], DebriefText> };
  };
  argos: MissionSpec & {
    levelId: string; bossName: string; backdrop: HuntCustomBackdropV1 | null;
    rooms: { id: string; columns: { cover?: boolean; upper?: boolean; alarm?: number }[] }[];
    alarm: { kind: string; label: string; periodTurns: number; activeTurns: number; lane: number };
    text: MissionText & { debrief: Record<EarthArgosActionResultV1["outcome"], DebriefText> };
  };
  contracts: MissionSpec & {
    levelPrefix: string; hazardKinds: { argos: string; evidence: string; default: string };
    argosSpecies: Record<string, string>; argosLabels: Record<string, string>;
    beasts: Record<string, { species: string; label: string }>;
    backdrops: { default: HuntCustomBackdropV1; byRegion: Record<string, HuntCustomBackdropV1> };
    text: { subtitle: string; success: string; failureHint: string; debrief: Record<EarthContractActionResultV1["stage"], DebriefText> };
  };
}
interface MissionText { title: string; subtitle: string; location: string; briefing: string; success: string; failureHint: string }
interface DebriefText { title: string; body: string }

/** Parsed tuning data. Treat as read-only. */
export const EARTH_REALTIME_DATA_V1 = rawData as unknown as EarthRealtimeData;
const D = EARTH_REALTIME_DATA_V1;
const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;

// ---------------------------------------------------------------------------
// Receipts (what the hunt is reduced to before it is written as button orders)
// ---------------------------------------------------------------------------

export type EarthOkavangoZoneV1 = keyof typeof OKAVANGO_ZONES_V171;
export interface EarthOkavangoActionResultV1 { mission: "okavango"; outcome: "returned" | "aborted"; zone: EarthOkavangoZoneV1 }
export type EarthArgosLockerV1 = keyof typeof ARGOS_LOCKERS;
export type EarthArgosCaptiveV1 = keyof typeof ARGOS_CAPTIVES;
export interface EarthArgosActionResultV1 {
  mission: "argos"; outcome: "escaped" | "rescued"; gear: EarthArgosLockerV1[]; captives: EarthArgosCaptiveV1[];
  /** Confirmed 15 s ticks of play to record before the end (the button clock). */
  ticks: number;
}
export interface EarthContractActionResultV1 {
  mission: "contract"; contractId: string; stage: "archived" | "withdrawn" | "captured";
  /** goalId → choiceId, as the buttons record them (`issue-duel` for the ARGOS duel). */
  choices: Record<string, string>;
}
export type EarthRealtimeResultV1 = (EarthOkavangoActionResultV1 | EarthArgosActionResultV1 | EarthContractActionResultV1)
  & { settlementV1?: EarthRealtimeReceiptIdentityV1 };
type HuntOutcome = Pick<MissionResult, "outcome" | "completedObjectiveIds" | "honorEvents"> & { elapsedSeconds?: number };

/** One playable level for `HuntCanvas` plus what the briefing shows. */
export interface EarthRealtimeLevelV1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  host: Required<HuntCustomLevelHostV1>;
  encounterRun: number;
  briefing: { title: string; subtitle: string; location: string; text: string; objectives: { label: string; description: string }[]; enemies: string[] };
  errors: readonly string[];
}

// ---------------------------------------------------------------------------
// World building
// ---------------------------------------------------------------------------

interface Column { upper?: boolean; middle?: boolean; cover?: boolean; hazards?: { lane: number; kind: string; label: string; periodTurns: number; active: readonly number[] }[] }

function buildWorld(levelId: string, hostId: MissionId, terrain: TerrainSpec, columns: readonly Column[], label: string): WorldBlueprint {
  const w = D.world;
  const host = MISSION_BY_ID[hostId];
  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const trapSockets: TrapSocket[] = [];
  const colX = (index: number) => w.headWidth + index * w.columnWidth;
  const runs = (key: "upper" | "middle") => {
    const out: { start: number; end: number }[] = [];
    columns.forEach((column, index) => {
      if (!column[key]) return;
      const last = out[out.length - 1];
      if (last && last.end === index) last.end = index + 1; else out.push({ start: index, end: index + 1 });
    });
    return out;
  };
  for (const [laneKey, lane] of [["middle", 1], ["upper", 0]] as const) {
    runs(laneKey).forEach((run, n) => {
      const x = colX(run.start) + 20;
      const width = (run.end - run.start) * w.columnWidth - 40;
      const y = w.laneY[lane];
      const id = `${levelId}-${laneKey}-${n}`;
      platforms.push({ id, x, y, width, height: w.ledgeHeight, material: terrain.platformMaterial as SurfaceMaterial,
        routeId: "ground", collision: "one-way", noiseMultiplier: 0.9, trackPersistence: 0.4 });
      climbables.push({ id: `${id}-climb`, kind: terrain.climbable as ClimbableKind, x: x + 10, y, width: w.climbableWidth,
        height: FLOOR_Y - y, routeId: "ground", climbSpeedMultiplier: 0.9, staminaPerSecond: 3, dismounts: [{ x: x + 70, y }] });
    });
  }
  columns.forEach((column, index) => {
    const x0 = colX(index);
    if (column.cover) covers.push({ id: `${levelId}-cover-${index}`, x: x0 + 180, y: FLOOR_Y - w.cover.height, width: w.cover.width,
      height: w.cover.height, routeId: "ground", protection: w.cover.protection, approach: "either", destructible: w.cover.destructible });
    (column.hazards ?? []).forEach((spec, n) => {
      const period = spec.periodTurns * D.secondsPerTurn;
      const sorted = [...new Set(spec.active)].filter((turn) => turn >= 0 && turn < spec.periodTurns).sort((a, b) => a - b);
      const active = Math.min(period - D.secondsPerTurn / 2, Math.max(1, sorted.length) * D.secondsPerTurn);
      const lane = Math.max(0, Math.min(2, spec.lane));
      const height = w.laneHazardHeight[lane];
      const y = lane === 2 ? FLOOR_Y - height : w.laneY[lane] - height;
      hazards.push({ id: `${levelId}-hazard-${index}-${n}`, kind: spec.kind as HazardKind, x: x0 + 90, y, width: w.hazard.width, height,
        routeId: "ground", damagePerSecond: w.hazard.damagePerSecond, movementMultiplier: w.hazard.movementMultiplier,
        noisePerSecond: w.hazard.noisePerSecond, trackMultiplier: w.hazard.trackMultiplier, revealsCloak: true,
        telegraphSeconds: w.hazard.telegraphSeconds,
        cycle: { periodSeconds: period, activeSeconds: active, phaseSeconds: (sorted[0] ?? 0) * D.secondsPerTurn } });
    });
    if (index % 3 === 1) trapSockets.push({ id: `${levelId}-socket-${index}`, x: x0 + 40, y: w.trapY, routeId: "ground",
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: 1, concealment: w.trap.concealment });
  });
  const arenaStart = colX(columns.length);
  const bossArena = { x: arenaStart + w.arenaInset, y: w.arenaTop, width: w.arenaWidth - 2 * w.arenaInset, height: FLOOR_Y - w.arenaTop };
  for (const dx of [360, w.arenaWidth - 360 - w.arenaCover.width]) covers.push({ id: `${levelId}-arena-cover-${dx}`, x: arenaStart + dx,
    y: FLOOR_Y - w.arenaCover.height, width: w.arenaCover.width, height: w.arenaCover.height, routeId: "ground",
    protection: w.arenaCover.protection, approach: "either", destructible: w.arenaCover.destructible });
  const width = arenaStart + w.arenaWidth + w.tailWidth;
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: w.spawnX, y: FLOOR_Y }, extraction: { x: arenaStart + w.arenaWidth + w.extractionDx, y: FLOOR_Y }, bossArena,
    wind: { ...w.wind }, platforms, climbables, hazards, covers,
    surfaces: [{ id: `${levelId}-floor`, x: 0, y: FLOOR_Y - 8, width, height: 8, material: terrain.material as SurfaceMaterial,
      ...terrain.deck }],
    routes: [{ id: "ground", label, startX: 0, endX: width,
      waypointIds: [...platforms.map((platform) => platform.id), ...climbables.map((climbable) => climbable.id)],
      requirements: ["none"], advantages: ["speed"], risk: 2 }],
    trapSockets,
  };
}

function fill(text: string, values: Record<string, string>): string {
  return Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, value), text);
}

function buildMission(spec: MissionSpec, text: MissionText, overrides: { bossName: string; values?: Record<string, string>; scanCount?: number }): MissionDefinition {
  const template = MISSION_BY_ID[spec.hostMissionId as MissionId];
  const values = overrides.values ?? {};
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: text.title, subtitle: text.subtitle, planetName: text.location, briefing: text.briefing,
    debrief: { success: text.success, failureHint: text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...spec.palette },
    boss: { ...template.boss, name: overrides.bossName },
    // The kill and trophy lines name the target: the Earth animal, not the alien host's beast.
    targetName: overrides.bossName,
    trophy: { ...template.trophy, targetName: overrides.bossName },
    objectives: template.objectives.filter((objective) => !spec.dropObjectives.includes(objective.kind)).map((objective) => {
      const authored = spec.objectives[objective.kind];
      const targetCount = objective.kind === "scan" && overrides.scanCount ? overrides.scanCount : authored?.targetCount ?? objective.targetCount;
      return { ...objective, honorBonus: 0, targetCount,
        ...(authored ? { label: fill(authored.label, values), description: fill(authored.description, values) } : {}) };
    }),
    // Earth missions write no honour or reward through the hunt: the register does.
    honorRules: template.honorRules.map((rule) => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: spec.waves.map((wave) => {
      const hostWave = template.enemyWaves.find((entry) => entry.id === wave.id);
      return {
        id: wave.id, trigger: wave.trigger as "start" | "objective",
        triggerId: wave.trigger === "objective" ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
        archetype: (hostWave?.archetype ?? "rifle-soldier") as EnemyArchetype, count: wave.count, health: wave.health, damage: wave.damage,
        moveSpeed: wave.moveSpeed, threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
      };
    }),
  };
}

function finishLevel(spec: MissionSpec, mission: MissionDefinition, level: HuntCustomLevelV1, enemies: string[]): EarthRealtimeLevelV1 {
  const host: Required<HuntCustomLevelHostV1> = {
    missionId: mission.id,
    recoverCount: mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: D.world.checkpointCount,
  };
  const errors = validateHuntCustomLevelV1(level, { ...host, waveIds: mission.enemyWaves.map((wave) => wave.id) });
  return {
    mission, level, host, encounterRun: D.encounterRun, errors,
    briefing: { title: mission.title, subtitle: mission.subtitle, location: mission.planetName, text: mission.briefing,
      objectives: mission.objectives.map((objective) => ({ label: objective.label, description: objective.description })), enemies },
  };
}

const rosterFor = (spec: MissionSpec, species: Record<string, string>, labels: Record<string, string>, bossSpecies?: string) => ({
  waveSpecies: species, ...(bossSpecies ? { bossSpecies } : {}), speciesLabels: labels,
});

const cache = new Map<string, EarthRealtimeLevelV1>();
function cached(key: string, make: () => EarthRealtimeLevelV1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const made = make();
  if (cache.size > 96) cache.delete(cache.keys().next().value as string);
  cache.set(key, made);
  return made;
}

/** The Okavango survey as a level: ten channel sectors, the flood on the low bank, three traces. */
export function createEarthOkavangoActionV1(zone: EarthOkavangoZoneV1): EarthRealtimeLevelV1 {
  return cached(`okavango|${zone}`, () => {
    const spec = D.okavango;
    const columns: Column[] = Array.from({ length: 10 }, (_, x) => ({
      // Lane 0 of the button grid is the high track / levee, everywhere walkable.
      upper: x >= 3 && x <= 7, middle: x === 2 || x === 8, cover: x === 1 || x === 3 || x === 7 || x === 9,
      hazards: x >= 4 && x <= 6 ? [{ lane: 2, kind: spec.flood.kind, label: spec.flood.label, periodTurns: spec.flood.periodTurns,
        active: Array.from({ length: spec.flood.activeTurns }, (_, n) => (n + x - 4) % spec.flood.periodTurns) }] : [],
    }));
    const site = OKAVANGO_ZONES_V171[zone];
    const text = { ...spec.text, briefing: `${spec.text.briefing} Dépôt choisi · ${site.name}.` };
    const mission = buildMission(spec, text, { bossName: spec.bossName, scanCount: OKAVANGO_TRACES_V171.length });
    const id = `${spec.levelId}-${zone}`;
    const level: HuntCustomLevelV1 = {
      id, world: buildWorld(id, mission.id, spec.terrain, columns, "Chenaux du delta"),
      roster: rosterFor(spec, Object.fromEntries(spec.waves.map((wave) => [wave.id, wave.species])), spec.speciesLabels, spec.bossSpecies),
      ...(spec.backdrop ? { backdrop: spec.backdrop } : {}),
    };
    return finishLevel(spec, mission, level, Object.values(spec.speciesLabels));
  });
}

/** The ARGOS base as a level: rooms west → east, patrol sweeps, the roof guard. */
export function createEarthArgosActionV1(): EarthRealtimeLevelV1 {
  return cached("argos", () => {
    const spec = D.argos;
    const columns: Column[] = spec.rooms.flatMap((room) => room.columns.map((column) => ({
      cover: column.cover, upper: column.upper,
      hazards: column.alarm === undefined ? [] : [{ lane: spec.alarm.lane, kind: spec.alarm.kind, label: spec.alarm.label,
        periodTurns: spec.alarm.periodTurns,
        active: Array.from({ length: spec.alarm.activeTurns }, (_, n) => (column.alarm! + n) % spec.alarm.periodTurns) }],
    })));
    const mission = buildMission(spec, spec.text, { bossName: spec.bossName });
    const level: HuntCustomLevelV1 = {
      id: spec.levelId, world: buildWorld(spec.levelId, mission.id, spec.terrain, columns, "Galeries de la base ARGOS"),
      roster: rosterFor(spec, Object.fromEntries(spec.waves.map((wave) => [wave.id, wave.species])), spec.speciesLabels),
      ...(spec.backdrop ? { backdrop: spec.backdrop } : {}),
    };
    return finishLevel(spec, mission, level, Object.values(spec.speciesLabels));
  });
}

/** Room labels of the ARGOS level, west → east, for the briefing. */
export const earthArgosActionRoomsV1 = (): string[] => D.argos.rooms.map((room) => ARGOS_ROOMS[room.id as keyof typeof ARGOS_ROOMS]?.label ?? room.id).concat(ARGOS_ROOMS.roof.label);

const levelSlug = (contractId: string) => contractId.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Contract target, as the boss is named. */
export function earthContractTargetV1(contract: EarthFieldContract): string {
  return D.contracts.beasts[contract.id]?.label ?? contract.hunt?.target ?? contract.goals[contract.goals.length - 1]?.label ?? contract.title;
}

/** The register sends the hunter to copy evidence, never to hunt the
 * archaeologist or the terminal. Preserve the hunt's normal checkpoint slots. */
function evidenceRoute(contract: EarthFieldContract): MissionDefinition["earthEvidenceV1"] {
  if (contract.id !== "T-CT-09C" && contract.id !== "T-CT-15B") return undefined;
  const last = contract.goals.at(-1);
  if (!last?.window || contract.goals.length < 2) throw Error("Incomplete Earth evidence route " + contract.id);
  const marker = (goal: EarthFieldContract["goals"][number]) => ({
    x: D.world.headWidth + (goal.at.x + .5) * D.world.columnWidth,
    y: (goal.at.lane === 2 ? FLOOR_Y : D.world.laneY[goal.at.lane]) - 36,
    label: goal.action,
  });
  return {
    scans: contract.goals.slice(0, -1).map(marker), interaction: marker(last),
    window: { ...last.window, secondsPerTurn: D.secondsPerTurn }, report: last.report,
  };
}

/** A field contract as a level, built from its own tiles, hazards, goals and target. */
export function createEarthContractActionV1(contractId: string, argosDuel = false): EarthRealtimeLevelV1 | null {
  const contract = earthFieldContract(contractId, argosDuel || contractId === EARTH_ARGOS_CONTRACT_ID);
  if (!contract) return null;
  return cached(`contract|${contract.id}|${contract.argosDuel ? 1 : 0}`, () => {
    const newYork = contract.id === EARTH_NEW_YORK_SKINNER_CONTRACT_ID_V1;
    const evidence = evidenceRoute(contract);
    const mine = contract.id === "T-CT-09C";
    const spec = evidence ? {
      ...D.contracts, waves: [], speciesLabels: {},
      terrain: { ...D.contracts.terrain, material: mine ? "metal" : "stone", platformMaterial: mine ? "metal" : "stone",
        climbable: "ladder", deck: { ...D.contracts.terrain.deck, mudDepth: 0 } },
    } : newYork ? {
      ...D.contracts, hostMissionId: 'volcano-bad-blood',
      terrain: { ...D.contracts.terrain, material: 'metal', platformMaterial: 'metal', climbable: 'ladder',
        deck: { ...D.contracts.terrain.deck, mudDepth: 0 } },
      palette: { sky: '#101721', haze: '#34404a', ground: '#24262a', platform: '#555b62', accent: '#a5dcbd', danger: '#c86659' },
    } : D.contracts;
    const width = Math.max(...contract.tiles.map((row) => row.length));
    const kinds = spec.hazardKinds;
    const columns: Column[] = Array.from({ length: Math.max(4, width) }, (_, x) => ({
      upper: (contract.tiles[0][x] ?? "#") !== "#",
      middle: (contract.tiles[1][x] ?? "#") !== "#" && (contract.tiles[0][x] ?? "#") === "#",
      cover: contract.tiles.some((row) => row[x] === "+"),
      hazards: (contract.hazards ?? []).filter((hazard) => hazard.cells.some((cell) => cell.x === x)).map((hazard) => ({
        lane: hazard.cells.find((cell) => cell.x === x)!.lane,
        kind: hazard.argosDamage ? kinds.argos : hazard.discretionEvidence ? kinds.evidence : kinds.default,
        label: hazard.label, periodTurns: hazard.period, active: hazard.active,
      })),
    }));
    const target = evidence ? (mine ? "Feuillet du Patient" : "Copies des pilleurs") : earthContractTargetV1(contract);
    const argos = contract.id === EARTH_ARGOS_CONTRACT_ID;
    const text: MissionText = {
      title: `${contract.id} · ${contract.title}`, subtitle: fill(spec.text.subtitle, { region: contract.region }), location: contract.region,
      briefing: contract.briefing, success: spec.text.success, failureHint: spec.text.failureHint,
    };
    const mission = buildMission(spec, text, { bossName: target, scanCount: contract.goals.length,
      values: { target, goals: contract.goals.map((goal) => goal.label).join(" · ") } });
    const id = newYork ? EARTH_NEW_YORK_SKINNER_LEVEL_ID_V1 : `${spec.levelPrefix}-${levelSlug(contract.id)}`.slice(0, 64).replace(/-$/, "");
    const species = Object.fromEntries(spec.waves.map((wave) => [wave.id, argos ? spec.argosSpecies[wave.id] ?? wave.species : wave.species]));
    const labels = argos ? spec.argosLabels : spec.speciesLabels;
    const beast = spec.beasts[contract.id];
    const level: HuntCustomLevelV1 = {
      id, world: buildWorld(id, mission.id, spec.terrain, columns, contract.lanes.join(" · ")),
      roster: rosterFor(spec, species, beast ? { ...labels, [beast.species]: beast.label } : labels, beast?.species),
      backdrop: spec.backdrops.byRegion[contract.region] ?? spec.backdrops.default,
    };
    if (evidence) {
      mission.earthEvidenceV1 = evidence;
      const proof = (kind: ObjectiveKind, label: string, description: string, targetCount = 1) => ({
        id: id + "-" + kind, kind, label, description, targetCount, required: true, honorBonus: 0,
      });
      mission.objectives = [
        proof("scan", mine ? "Localiser le dossier" : "Protéger les gravures",
          "À pied, utilise le scanner sur chaque repère dans cet ordre. " + evidence.scans.map(s => s.label).join(" · "), evidence.scans.length),
        proof("recover", evidence.interaction.label, evidence.window.label + " Utilise la commande Interagir au repère."),
        proof("extract", spec.objectives.extract!.label, spec.objectives.extract!.description),
      ];
      level.backdrop = mine
        ? { variant: "ship-hull", palette: { bulkhead: "#141b1c", rib: "#343f40", conduit: "#606a5c", emergency: "#c97b38" } }
        : { variant: "natural-cavern" };
      const material = mine ? "reserve-metal" : "carved-stone";
      level.materials = { ledge: material, cover: material, ground: mine ? "cave-basalt" : material };
      // These intervals are signals of activity, never damage from a civilian.
      level.world.hazards = level.world.hazards.map(hazard => ({ ...hazard,
        damagePerSecond: 0, movementMultiplier: 1, noisePerSecond: 0, revealsCloak: false }));
      return finishLevel(spec, mission, level, [mine ? "Station d’écoute ARGOS" : "Hanne Lund · civile à préserver"]);
    }
    if (newYork) {
      // These zones are optical cameras. Electrical power gates their alarm;
      // standing in the field never inflicts the old host's electrical damage.
      level.world.hazards = level.world.hazards.map((hazard, index) => ({ ...hazard,
        ...(index === 0 ? { y: level.world.floorY - 180, height: 180 } : {}), damagePerSecond: 0,
        movementMultiplier: 1, noisePerSecond: 0, revealsCloak: false }));
      // The anatomical combat fallback is a Yautja, never the human host used by other Earth contracts.
      const skin = 'cinder-12--bad-blood-trophy-butcher';
      level.roster = { ...level.roster, bossSpecies: skin, speciesLabels: { ...labels, [skin]: 'Skinner' } };
      level.materials = { ledge: 'reserve-metal', cover: 'reserve-metal', ground: 'carved-stone', hazard: 'reserve-metal' };
      level.backdrop = { variant: 'ship-hull', image: '/assets/comics/spiderman-skinner/city-background.png', imageParallax: .18,
        palette: { bulkhead: '#111820', rib: '#29333b', conduit: '#3e474c', emergency: '#a47a41' } };
      const doorId = `${id}-service-door`, doorX = level.world.width * .58;
      level.terrain = { primitives: [
        { id: `${doorId}-plate`, kind: 'pressure-plate', x: doorX - 240, width: 90 },
        { id: doorId, kind: 'sealed-door', x: doorX, width: 36, height: 180, plateId: `${doorId}-plate` },
      ] };
      level.powerGridV1 = createEarthCityPowerGridV1(id, level.world,
        { doorPrimitiveId: doorId, substationSprite: '/assets/comics/spiderman-skinner/substation.png' });
    }
    return finishLevel(spec, mission, level, Object.values(labels));
  });
}

// ---------------------------------------------------------------------------
// Hunt result → receipt
// ---------------------------------------------------------------------------

const completedKinds = (mission: MissionDefinition, result: HuntOutcome | null | undefined) => {
  const done = new Set<unknown>(Array.isArray(result?.completedObjectiveIds) ? result!.completedObjectiveIds : []);
  return new Set(mission.objectives.filter((objective) => done.has(objective.id)).map((objective) => objective.kind));
};
const diedIn = (result: HuntOutcome | null | undefined) =>
  Array.isArray(result?.honorEvents) && result!.honorEvents.some((event) => event?.id === D.deathHonourEventId);
const aliveAtEnd = (result: HuntOutcome | null | undefined) =>
  result?.outcome === "success" || (result?.outcome === "abandoned" && !diedIn(result));

/** Okavango: the survey is brought back when the three traces are read and the hunter leaves alive. */
export function earthOkavangoActionOutcomeV1(result: HuntOutcome | null | undefined, zone: EarthOkavangoZoneV1): EarthOkavangoActionResultV1 {
  const scanned = completedKinds(createEarthOkavangoActionV1(zone).mission, result).has("scan");
  return { mission: "okavango", zone, outcome: scanned && aliveAtEnd(result) ? "returned" : "aborted" };
}

/**
 * ARGOS: success before the clan's deadline → escaped; anything else → rescued.
 * `priorSeconds` is the button clock already run (`operation.seconds`).
 */
export function earthArgosActionOutcomeV1(result: HuntOutcome | null | undefined, priorSeconds = 0): EarthArgosActionResultV1 {
  const kinds = completedKinds(createEarthArgosActionV1().mission, result);
  const elapsed = Number.isFinite(result?.elapsedSeconds) ? Math.max(0, result!.elapsedSeconds!) : 0;
  const remainingTicks = Math.max(0, Math.ceil((ARGOS_RESCUE_SECONDS - Math.max(0, priorSeconds)) / ARGOS_TICK_SECONDS));
  const played = Math.floor(elapsed / ARGOS_TICK_SECONDS);
  const escaped = result?.outcome === "success" && played < remainingTicks;
  return {
    mission: "argos", outcome: escaped ? "escaped" : "rescued",
    gear: kinds.has("recover") ? ["mask", "gauntlet", "arsenal"] : [],
    captives: kinds.has("scan") ? ["fauna", "hunter"] : [],
    ticks: escaped ? played : remainingTicks,
  };
}

/** Contracts: success → archived (with the briefing choices); ARGOS duel death → captured; else withdrawn. */
export function earthContractActionOutcomeV1(result: HuntOutcome | null | undefined, contractId: string,
  choices: Record<string, string> = {}): EarthContractActionResultV1 {
  const contract = earthFieldContract(contractId, contractId === EARTH_ARGOS_CONTRACT_ID);
  // A generic success alone cannot prove a sequence of observations or the return.
  const evidence = contract && evidenceRoute(contract);
  const completed = new Set(result?.completedObjectiveIds ?? []);
  const confirmed = !evidence || createEarthContractActionV1(contractId)?.mission.objectives
    .every(objective => completed.has(objective.id));
  const stage = result?.outcome === "success" && confirmed ? "archived"
    : contract?.argosDuel && diedIn(result) ? "captured" : "withdrawn";
  return { mission: "contract", contractId, stage, choices: stage === "archived" ? { ...choices } : {} };
}

// ---------------------------------------------------------------------------
// Receipt → button orders (searched through the real reducers)
// ---------------------------------------------------------------------------

function search<S, C>(start: S, expand: (state: S) => [C, S][], key: (state: S) => string, goal: (state: S) => boolean,
  limit = 400000): C[] | null {
  if (goal(start)) return [];
  const seen = new Set<string>([key(start)]);
  let frontier: { state: S; path: C[] }[] = [{ state: start, path: [] }];
  let visited = 0;
  while (frontier.length && visited < limit) {
    const next: { state: S; path: C[] }[] = [];
    for (const node of frontier) {
      for (const [command, state] of expand(node.state)) {
        visited += 1;
        const path = [...node.path, command];
        if (goal(state)) return path;
        const k = key(state);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ state, path });
      }
    }
    frontier = next;
  }
  return null;
}

/** Choices a contract offers at the briefing: goal choices, plus the duel issue of the ARGOS duel. */
export function earthContractChoicesV1(contractId: string): { goalId: string; label: string; options: { id: string; label: string }[] }[] {
  const contract = earthFieldContract(contractId, contractId === EARTH_ARGOS_CONTRACT_ID);
  if (!contract) return [];
  const goals = contract.goals.filter((goal) => goal.choices?.length).map((goal) => ({
    goalId: goal.id, label: goal.label, options: goal.choices!.map((choice) => ({ id: choice.id, label: choice.label })),
  }));
  return contract.hunt?.duel ? [...goals, { goalId: "issue-duel", label: "Issue du duel",
    options: [{ id: "honorer", label: EARTH_HUNT_ACTIONS.spare }, { id: "conclure", label: EARTH_HUNT_ACTIONS.finish }] }] : goals;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
function turnModulus(contract: EarthFieldContract): number {
  const periods = [...(contract.hazards ?? []).map((hazard) => hazard.period), ...contract.goals.flatMap((goal) => goal.window ? [goal.window.period] : [])];
  return periods.reduce((lcm, period) => lcm * period / gcd(lcm, period), 1);
}

function contractCommands(contract: EarthFieldContract, view: EarthFieldView, choices: Record<string, string>): EarthFieldCommand[] {
  const modes = (contract.visorModes ?? ["normal", "thermal", "movement"]) as EarthFieldMode[];
  const goal = view.stage === "field" ? contract.goals[view.completed.length] : null;
  const choice = goal?.choices ? choices[goal.id] ?? goal.choices[0].id : undefined;
  const duel = choices["issue-duel"];
  const huntActions = (Object.keys(EARTH_HUNT_ACTIONS) as EarthHuntAction[])
    .filter((action) => !(duel === "honorer" && action === "finish") && !(duel === "conclure" && action === "spare"));
  return [
    ...(["left", "right", "up", "down"] as const).map((direction) => ({ kind: "move", direction }) as EarthFieldCommand),
    { kind: "wait" }, { kind: "crouch" }, ...modes.map((mode) => ({ kind: "mode", mode }) as EarthFieldCommand),
    choice ? { kind: "interact", choice } : { kind: "interact" },
    ...huntActions.map((action) => ({ kind: "hunt-act", action }) as EarthFieldCommand),
    { kind: "extract" },
  ];
}

/** Commands, through `advanceEarthField`, from a fresh visit to the receipt's stage. Strictly harmless paths first. */
function planContract(contract: EarthFieldContract, start: EarthFieldView, receipt: EarthContractActionResultV1): EarthFieldCommand[] | null {
  if (receipt.stage === "withdrawn") return [{ kind: "withdraw" }];
  const modulus = turnModulus(contract);
  const deadline = contract.goals.some((goal) => goal.beforeTurn !== undefined);
  const key = (view: EarthFieldView) => {
    const { lastEvent: _event, turn, hunt, ...rest } = view;
    void _event;
    const huntKey = hunt ? { ...hunt, lastEvent: "" } : null;
    return JSON.stringify([rest, huntKey, deadline ? turn : turn % modulus]);
  };
  const duel = receipt.choices["issue-duel"];
  const goal = (view: EarthFieldView) => {
    if (view.stage !== receipt.stage) return false;
    if (receipt.stage === "captured") return true;
    if (Object.entries(receipt.choices).some(([goalId, choiceId]) => goalId !== "issue-duel" && view.choices[goalId] !== choiceId)) return false;
    if (contract.hunt?.duel) return view.hunt?.phase === (duel === "honorer" ? "honored" : "secured");
    return true;
  };
  for (const strict of [true, false]) {
    const plan = search(start, (view) => contractCommands(contract, view, receipt.choices).flatMap((command) => {
      const next = advanceEarthField(contract, view, command);
      if (!next) return [];
      if (next.stage === "withdrawn" || (next.stage === "captured" && receipt.stage !== "captured")) return [];
      if (strict && (next.alert > view.alert || next.exposure > view.exposure || (next.argosHealth ?? 100) < (view.argosHealth ?? 100))) return [];
      return [[command, next] as [EarthFieldCommand, EarthFieldView]];
    }), key, goal);
    if (plan) return plan;
  }
  return null;
}

function argosKey(operation: ArgosOperation) {
  const { lastEvent: _event, turn, ...rest } = operation as ArgosOperation & { seconds?: number };
  void _event;
  return JSON.stringify([rest, turn % 3]);
}

/** Argos button actions (no ticks) from `operation` to a state where `goal` holds. Patrol-safe paths only. */
function planArgos(journal: EarthArgosJournalLike, receipt: EarthArgosActionResultV1): EarthArgosAction[] | null {
  const want = (operation: ArgosOperation) =>
    receipt.gear.every((locker) => operation.gear.includes(locker)) &&
    receipt.captives.every((captive) => operation.kind === "escape" && operation.captives.includes(captive));
  const goal = receipt.outcome === "escaped"
    ? (j: EarthArgosJournalLike) => !!j.operation && j.operation.room === "roof" && want(j.operation)
    : (j: EarthArgosJournalLike) => !!j.operation && want(j.operation);
  const actions: EarthArgosAction[] = [
    { kind: "unbind" }, { kind: "hide" }, { kind: "door" },
    ...(Object.keys(ARGOS_ROOMS) as (keyof typeof ARGOS_ROOMS)[]).map((room) => ({ kind: "move", room }) as EarthArgosAction),
    ...receipt.gear.map((locker) => ({ kind: "locker", locker }) as EarthArgosAction),
    ...receipt.captives.map((captive) => ({ kind: "free", captive }) as EarthArgosAction),
  ];
  return search<EarthArgosJournalLike, EarthArgosAction>(journal, (j) => actions.flatMap((action) => {
    const next = advanceEarthFieldJournal(j.field, { kind: "field-argos", action }, []);
    // A move the patrol blocks changes nothing but the turn: keep it (it is what the buttons do while waiting).
    return next && next.argos.operation ? [[action, { field: next, operation: next.argos.operation }] as [EarthArgosAction, EarthArgosJournalLike]] : [];
  }), (j) => argosKey(j.operation!), goal, 40000);
}
interface EarthArgosJournalLike { field: EarthFieldJournal; operation: ArgosOperation | null }

/** True where the real-time Okavango survey may start: exactly where the buttons offer a zone and « Descendre ». */
export function earthOkavangoActionAvailableV1(view: EarthOkavangoViewV171): boolean {
  // Same gate as the buttons' zone choice and « Descendre »: registry or zone chosen, no other outing running.
  const surveying = (survey: { stage: string } | null) => !!survey && survey.stage !== "archived";
  return (view.phase === "registry" || (view.phase === "orbit" && !view.orbit && !view.lionSurvey)) &&
    !view.field.active && !view.field.argos.operation && !surveying(view.sundarbans) && !surveying(view.pantanal);
}
/** True where the real-time ARGOS escape may start: an escape (not a recovery) is in progress. */
export const earthArgosActionAvailableV1 = (view: EarthOkavangoViewV171): boolean => view.field.argos.operation?.kind === "escape";
/** True where a contract may be played in real time: exactly where its « Partir » button is enabled (admission aside). */
export function earthContractActionAvailableV1(view: EarthOkavangoViewV171, contractId: string): boolean {
  const contract = earthFieldContract(contractId, contractId === EARTH_ARGOS_CONTRACT_ID);
  return !!contract && earthFieldAvailableAtRegistry(view) &&
    earthFieldProgressBlocker(view.field, contract, earthPriorSurveyIds(view)) === null;
}

/** Synthetic binding used only to search the Okavango ground survey through `commitEarthOkavangoV171`. */
const SEARCH_OWNER = "2000-01-01T00:00:00.000Z";
const SEARCH_HULL = "earth-realtime-search";
const SEARCH_ACCESS: EarthOkavangoAccessV171 = { allowed: true, owner: SEARCH_OWNER, hullInstanceId: SEARCH_HULL };

function planOkavango(view: EarthOkavangoViewV171, zone: EarthOkavangoZoneV1): EarthOkavangoOrderV171[] | null {
  // The ground survey depends only on the zone and the survey regime (water or not), so it is
  // searched on a fresh synthetic journal of the same regime, through the real commit.
  const regime: 1 | 2 = view.waterSteps === null ? 1 : 2;
  const chosen: EarthOkavangoOrderV171 = { kind: "choose-zone", zone };
  const base = regime === 1
    ? { version: 1 as const, owner: SEARCH_OWNER, hullInstanceId: SEARCH_HULL, orders: [chosen] }
    : (() => { const step = commitEarthOkavangoV171(undefined, chosen, SEARCH_ACCESS); return step.accepted ? step.state : null; })();
  const inserted = base && commitEarthOkavangoV171(base, { kind: "insert" }, SEARCH_ACCESS);
  if (!inserted || !inserted.accepted) return null;
  const orders: EarthOkavangoOrderV171[] = [
    ...(["west", "east", "north", "south"] as const).map((direction) => ({ kind: "move", direction }) as EarthOkavangoOrderV171),
    { kind: "analyse" }, { kind: "scan" }, { kind: "extract" },
  ];
  type Node = { state: EarthOkavangoStateV171; view: EarthOkavangoViewV171 };
  const start: Node = { state: inserted.state, view: inserted.view };
  const path = search<Node, EarthOkavangoOrderV171>(start, (node) => orders.flatMap((order) => {
    const step = commitEarthOkavangoV171(node.state, order, SEARCH_ACCESS);
    return step.accepted ? [[order, { state: step.state, view: step.view }] as [EarthOkavangoOrderV171, Node]] : [];
  }), (node) => JSON.stringify([node.view.x, node.view.lane, node.view.visor, node.view.traces, node.view.waterSteps, node.view.tyreReading, node.view.phase]),
  (node) => node.view.phase === "returned", 20000);
  if (!path) return null;
  return [...(view.zone === zone ? [] : [{ kind: "choose-zone", zone } as EarthOkavangoOrderV171]), { kind: "insert" }, ...path];
}

/**
 * The button orders that write `receipt` from `view` (the inspected `save.earthV171`).
 * Empty when there is nothing to write (an aborted survey) and `null` when the
 * buttons would refuse. Commit them in order with `commitEarthOkavangoV171`.
 *
 * @example
 * const orders = earthRealtimeOrdersV1(view, { mission: "contract", contractId: "T-CT-04A", stage: "withdrawn", choices: {} });
 * // [{ kind: "field-prepare", contractId: "T-CT-04A" }, { kind: "field-act", command: { kind: "withdraw" } }]
 */
export function earthRealtimeOrdersV1(view: EarthOkavangoViewV171, receipt: EarthRealtimeResultV1): EarthOkavangoOrderV171[] | null {
  if (receipt.mission === "okavango") {
    if (!OKAVANGO_ZONES_V171[receipt.zone] || !earthOkavangoActionAvailableV1(view)) return null;
    return receipt.outcome === "aborted" ? [] : planOkavango(view, receipt.zone);
  }
  if (receipt.mission === "argos") {
    const operation = view.field.argos.operation;
    if (operation?.kind !== "escape" || !Number.isInteger(receipt.ticks) || receipt.ticks < 0) return null;
    const ticks = (count: number): EarthOkavangoOrderV171[] =>
      Array.from({ length: count }, () => ({ kind: "field-argos", action: { kind: "tick" } }));
    const left = Math.ceil((ARGOS_RESCUE_SECONDS - operation.seconds) / ARGOS_TICK_SECONDS);
    if (receipt.outcome === "escaped" && receipt.ticks >= left) return null;
    const plan = planArgos({ field: view.field, operation }, receipt);
    if (!plan) return null;
    const moves = plan.map((action) => ({ kind: "field-argos", action }) as EarthOkavangoOrderV171);
    if (receipt.outcome === "escaped") return [...ticks(receipt.ticks), ...moves, { kind: "field-argos", action: { kind: "exit" } }];
    return [...moves, ...ticks(left)];
  }
  const contract = earthFieldContract(receipt.contractId, receipt.contractId === EARTH_ARGOS_CONTRACT_ID);
  if (!contract || !earthContractActionAvailableV1(view, receipt.contractId)) return null;
  const prepare: EarthFieldOrder = contract.id === EARTH_ARGOS_CONTRACT_ID
    ? { kind: "field-prepare", contractId: contract.id, argosCapture: true, argosDuel: true }
    : { kind: "field-prepare", contractId: contract.id };
  const journal = advanceEarthFieldJournal(view.field, prepare, earthPriorSurveyIds(view));
  if (!journal?.active) return null;
  const plan = planContract(contract, journal.active.view, receipt);
  return plan ? [prepare, ...plan.map((command) => ({ kind: "field-act", command }) as EarthOkavangoOrderV171)] : null;
}

/**
 * Commit a receipt into the Earth register exactly as the buttons would: every
 * order goes through `commitEarthOkavangoV171` (access, admission, history).
 * All or nothing: on refusal the given state is returned unchanged.
 */
export function earthRealtimeReceiptLevelIdV1(receipt: EarthRealtimeResultV1): string | null {
  const built = receipt.mission === "okavango" ? createEarthOkavangoActionV1(receipt.zone)
    : receipt.mission === "argos" ? createEarthArgosActionV1() : createEarthContractActionV1(receipt.contractId);
  return built && built.errors.length === 0 ? built.level.id : null;
}

export function earthRealtimeSettlementContextV1(value: unknown, access: EarthOkavangoAccessV171): EarthRealtimeSettlementContextV1 | null {
  if (!access.allowed) return null;
  const parsed = inspectEarthOkavangoV171(value, access.owner);
  if ((parsed.status !== "valid" && parsed.status !== "absent") ||
      (parsed.state && parsed.state.hullInstanceId !== access.hullInstanceId)) return null;
  return { owner: access.owner, hullInstanceId: access.hullInstanceId, sequence: parsed.state?.realtimeReceiptsV1?.nextSequence ?? 1 };
}

export function settleEarthRealtimeV1(value: unknown, access: EarthOkavangoAccessV171, receipt: EarthRealtimeResultV1):
  { accepted: boolean; changed: boolean; state: EarthOkavangoStateV171 | null; view: EarthOkavangoViewV171 | null; message: string } {
  const state = value as EarthOkavangoStateV171 | null | undefined;
  const refuse = (message: string) => ({ accepted: false, changed: false, state: state ?? null, view: null, message });
  if (!access.allowed) return refuse(access.reason);
  const inspected = inspectEarthOkavangoV171(value, access.owner);
  if (inspected.status !== "valid" && inspected.status !== "absent") return refuse("Le relevé ne correspond pas au journal de cette coque.");
  if (inspected.state && inspected.state.hullInstanceId !== access.hullInstanceId) return refuse("Le relevé appartient à une autre coque.");
  const view = inspected.view;
  const fingerprint = earthRealtimeReceiptFingerprintV1(receipt);
  if (!fingerprint) return refuse("Le relevé terminal est invalide ; rien n’est inscrit.");
  const identity = receipt.settlementV1 === undefined ? null : readEarthRealtimeIdentityV1(receipt.settlementV1);
  const ledger = inspected.state?.realtimeReceiptsV1;
  if (receipt.settlementV1 !== undefined && !identity) return refuse("L’identité du relevé terminal est invalide.");
  if (identity) {
    const levelId = earthRealtimeReceiptLevelIdV1(receipt);
    if (identity.owner !== access.owner || identity.hullInstanceId !== access.hullInstanceId || !levelId || identity.levelId !== levelId)
      return refuse("Le relevé ne correspond pas à cette campagne, cette coque ou ce terrain.");
    if (identity.sequence < (ledger?.nextSequence ?? 1)) {
      const acknowledged = ledger?.recent.find(row => row.sequence === identity.sequence);
      if (!acknowledged || acknowledged.runId !== identity.runId || acknowledged.levelId !== identity.levelId || acknowledged.fingerprint !== fingerprint)
        return refuse("Ce numéro de relevé est déjà utilisé ou trop ancien. Aucune inscription supplémentaire n’est autorisée.");
      return { accepted: true, changed: false, state: inspected.state, view, message: "Ce relevé est déjà inscrit au registre." };
    }
    if (identity.sequence !== (ledger?.nextSequence ?? 1) || ledger?.recent.some(row => row.runId === identity.runId))
      return refuse("Le registre a changé depuis le départ. Ce relevé est conservé sans nouvelle inscription.");
  } else if (ledger) return refuse("Ce registre exige un relevé lié à sa sortie d’origine.");
  const orders = earthRealtimeOrdersV1(view, receipt);
  if (!orders) return refuse("Le registre terrestre refuse ce relevé : rien n’est inscrit.");
  let current: unknown = value;
  let currentView = view;
  for (const order of orders) {
    const step = commitEarthOkavangoV171(current, order, access);
    if (!step.accepted) return refuse(step.reason);
    current = step.state;
    currentView = step.view;
  }
  let next = (current ?? null) as EarthOkavangoStateV171 | null;
  if (identity) {
    const base = next ?? { version: 2 as const, owner: access.owner, hullInstanceId: access.hullInstanceId, orders: [] };
    next = { ...base, realtimeReceiptsV1: appendEarthRealtimeReceiptV1(ledger, { sequence: identity.sequence,
      runId: identity.runId, levelId: identity.levelId, fingerprint, beforeOrders: inspected.state?.orders.length ?? 0,
      afterOrders: base.orders.length }) };
  }
  return { accepted: true, changed: !!identity || orders.length > 0, state: next, view: currentView, message: earthRealtimeMessageV1(receipt) };
}

/** Debrief text of a receipt (French). */
export function earthRealtimeDebriefV1(receipt: EarthRealtimeResultV1): DebriefText {
  if (receipt.mission === "okavango") return D.okavango.text.debrief[receipt.outcome];
  if (receipt.mission === "argos") return D.argos.text.debrief[receipt.outcome];
  if (receipt.stage === "archived" && receipt.contractId === "T-CT-09C") {
    return { title: "Le feuillet du Patient", body: "La copie est revenue avec toi. Le terminal d’ARGOS reste intact. Confie le feuillet au registre du clan." };
  }
  if (receipt.stage === "archived" && receipt.contractId === "T-CT-15B") {
    return { title: "Les gravures du Mustang", body: "Les copies des pilleurs ont disparu. La paroi sacrée demeure. Hanne Lund a gardé ses notes." };
  }
  return D.contracts.text.debrief[receipt.stage];
}

/** One-line French summary of a receipt. */
export function earthRealtimeMessageV1(receipt: EarthRealtimeResultV1): string {
  if (receipt.mission === "argos") {
    const gear = receipt.gear.map((locker) => ARGOS_LOCKERS[locker]).join(", ") || "aucun casier";
    return `${D.argos.text.debrief[receipt.outcome].title} · ${gear} · ${receipt.captives.length} captif(s) libéré(s).`;
  }
  return earthRealtimeDebriefV1(receipt).title;
}
