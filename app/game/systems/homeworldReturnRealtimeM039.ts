import rawData from "../data/homeworldReturnRealtimeM039.json";
import { MISSION_BY_ID } from "../data";
import type { EnemyArchetype, MissionDefinition, MissionId, MissionResult, ObjectiveKind } from "../types";
import {
  validateHuntCustomLevelV1, type HuntCustomBackdropV1, type HuntCustomLevelHostV1, type HuntCustomLevelV1,
} from "./huntCustomLevelV1";
import {
  actHomeworldReturnM039, HOMEWORLD_RETURN_CONTACTS_M039,
  type HomeworldReturnActionM039, type HomeworldReturnM039, type HomeworldReturnSaveM039,
} from "./homeworldReturnM039";
import type {
  ClimbableKind, CoverNode, HazardKind, SurfaceMaterial, TrapSocket, WorldBlueprint, WorldClimbable, WorldHazard, WorldPlatform,
} from "./worldBlueprints";

/**
 * R2-M039 « Revenir chez les siens » played in real time (2026-12-06 decision),
 * next to the dock buttons of `HomeworldReturnM039.tsx` (kept; the choice is made
 * at the dock officer and never stored).
 *
 * Bible (docs/campagne/BIBLE_DE_CAMPAGNE.md § R2-M039): known streets, residents
 * commenting the hunts actually made, one local task (repair). The level is a
 * side-view run quay → workshop street → relay for the hunt runtime (`HuntCanvas`)
 * via `HuntCustomLevelV1`, hosted on `ice-cryostalker` (an allowed Homeworld host):
 *   scan (3)  quay, workshop, relay plate — the three stations of the repair;
 *   boss      the shore beast nested in the relay housing (original creature);
 *   extract   the dock officer, witness of the load test.
 * A full run that the hunter lives through is reduced to `commissioned`, then
 * written as the SAME actions the buttons write (receive-part, mount, test) through
 * the untouched reducer `actHomeworldReturnM039`, each at its own contact. No save
 * field is added. The report and its link (cohort / path family / community — the
 * Bible's choice) stay at the dock officer's classic button.
 *
 * Tunables and text: `app/game/data/homeworldReturnRealtimeM039.json`. Pure and deterministic.
 */

interface WaveSpec {
  id: string; trigger: string; objectiveKind: string | null; count: number; health: number; damage: number;
  moveSpeed: number; threatLevel: number; spawnDelaySeconds: number; species: string;
}
interface HazardSpec { lane: number; kind: string; label: string; periodTurns: number; active: number[] }
interface ColumnSpec { upper?: boolean; middle?: boolean; cover?: boolean; hazards?: HazardSpec[] }
interface ReturnRealtimeData {
  version: number; hostMissionId: string; levelId: string; encounterRun: number; deathHonourEventId: string; secondsPerTurn: number;
  stations: string[]; columns: ColumnSpec[];
  world: {
    spawnX: number; headWidth: number; columnWidth: number; arenaWidth: number; arenaInset: number; arenaTop: number;
    tailWidth: number; extractionDx: number; ledgeHeight: number; laneY: number[]; laneHazardHeight: number[];
    climbableWidth: number; trapY: number; trap: { allowed: string[]; concealment: number }; checkpointCount: number;
    wind: WorldBlueprint["wind"];
    cover: { width: number; height: number; protection: number; destructible: boolean };
    arenaCover: { width: number; height: number; protection: number; destructible: boolean };
    hazard: { width: number; damagePerSecond: number; movementMultiplier: number; noisePerSecond: number; trackMultiplier: number; telegraphSeconds: number };
  };
  terrain: { material: string; platformMaterial: string; climbable: string;
    deck: { footprintPersistenceSeconds: number; scentRetention: number; movementMultiplier: number; baseNoise: number; mudDepth: number } };
  backdrop: HuntCustomBackdropV1; palette: MissionDefinition["palette"]; dropObjectives: string[];
  bossName: string; bossSpecies: string; speciesLabels: Record<string, string>; waves: WaveSpec[];
  objectives: Partial<Record<ObjectiveKind, { label: string; description: string }>>;
  text: { title: string; subtitle: string; location: string; briefing: string; success: string; failureHint: string;
    debrief: Record<HomeworldReturnActionResultM039V1["outcome"], { title: string; body: string }> };
}

/** Parsed tuning data. Treat as read-only. */
export const HOMEWORLD_RETURN_REALTIME_DATA_M039 = rawData as unknown as ReturnRealtimeData;
const D = HOMEWORLD_RETURN_REALTIME_DATA_M039;
const WORLD_HEIGHT = 720;
const FLOOR_Y = 624;

/** What a real-time run is reduced to before it is written as dock actions. */
export interface HomeworldReturnActionResultM039V1 { outcome: "commissioned" | "interrupted" }

/** One playable level for `HuntCanvas` plus what the briefing shows. */
export interface HomeworldReturnActionLevelM039V1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  host: Required<HuntCustomLevelHostV1>;
  encounterRun: number;
  briefing: { title: string; subtitle: string; location: string; text: string; objectives: { label: string; description: string }[]; enemies: string[] };
  errors: readonly string[];
}

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, value), text);

function buildWorld(hostId: MissionId): WorldBlueprint {
  const w = D.world;
  const host = MISSION_BY_ID[hostId];
  const id = D.levelId;
  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const trapSockets: TrapSocket[] = [];
  const colX = (index: number) => w.headWidth + index * w.columnWidth;
  for (const [key, lane] of [["middle", 1], ["upper", 0]] as const) {
    const runs: { start: number; end: number }[] = [];
    D.columns.forEach((column, index) => {
      if (!column[key]) return;
      const last = runs[runs.length - 1];
      if (last && last.end === index) last.end = index + 1; else runs.push({ start: index, end: index + 1 });
    });
    runs.forEach((run, n) => {
      const x = colX(run.start) + 20;
      const y = w.laneY[lane];
      const pid = `${id}-${key}-${n}`;
      platforms.push({ id: pid, x, y, width: (run.end - run.start) * w.columnWidth - 40, height: w.ledgeHeight,
        material: D.terrain.platformMaterial as SurfaceMaterial, routeId: "ground", collision: "one-way", noiseMultiplier: 0.9, trackPersistence: 0.4 });
      climbables.push({ id: `${pid}-climb`, kind: D.terrain.climbable as ClimbableKind, x: x + 10, y, width: w.climbableWidth,
        height: FLOOR_Y - y, routeId: "ground", climbSpeedMultiplier: 0.9, staminaPerSecond: 3, dismounts: [{ x: x + 70, y }] });
    });
  }
  D.columns.forEach((column, index) => {
    const x0 = colX(index);
    if (column.cover) covers.push({ id: `${id}-cover-${index}`, x: x0 + 180, y: FLOOR_Y - w.cover.height, width: w.cover.width,
      height: w.cover.height, routeId: "ground", protection: w.cover.protection, approach: "either", destructible: w.cover.destructible });
    (column.hazards ?? []).forEach((spec, n) => {
      const period = spec.periodTurns * D.secondsPerTurn;
      const active = [...new Set(spec.active)].filter((turn) => turn >= 0 && turn < spec.periodTurns).sort((a, b) => a - b);
      const lane = Math.max(0, Math.min(2, spec.lane));
      const height = w.laneHazardHeight[lane];
      hazards.push({ id: `${id}-hazard-${index}-${n}`, kind: spec.kind as HazardKind, x: x0 + 90, y: lane === 2 ? FLOOR_Y - height : w.laneY[lane] - height,
        width: w.hazard.width, height, routeId: "ground", damagePerSecond: w.hazard.damagePerSecond, movementMultiplier: w.hazard.movementMultiplier,
        noisePerSecond: w.hazard.noisePerSecond, trackMultiplier: w.hazard.trackMultiplier, revealsCloak: true, telegraphSeconds: w.hazard.telegraphSeconds,
        cycle: { periodSeconds: period, activeSeconds: Math.min(period - D.secondsPerTurn / 2, Math.max(1, active.length) * D.secondsPerTurn),
          phaseSeconds: (active[0] ?? 0) * D.secondsPerTurn } });
    });
    if (index % 3 === 1) trapSockets.push({ id: `${id}-socket-${index}`, x: x0 + 40, y: w.trapY, routeId: "ground",
      allowed: w.trap.allowed as TrapSocket["allowed"][number][], facing: 1, concealment: w.trap.concealment });
  });
  const arenaStart = colX(D.columns.length);
  for (const dx of [360, w.arenaWidth - 360 - w.arenaCover.width]) covers.push({ id: `${id}-arena-cover-${dx}`, x: arenaStart + dx,
    y: FLOOR_Y - w.arenaCover.height, width: w.arenaCover.width, height: w.arenaCover.height, routeId: "ground",
    protection: w.arenaCover.protection, approach: "either", destructible: w.arenaCover.destructible });
  const width = arenaStart + w.arenaWidth + w.tailWidth;
  return {
    missionId: host.id, biome: host.biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: w.spawnX, y: FLOOR_Y }, extraction: { x: arenaStart + w.arenaWidth + w.extractionDx, y: FLOOR_Y },
    bossArena: { x: arenaStart + w.arenaInset, y: w.arenaTop, width: w.arenaWidth - 2 * w.arenaInset, height: FLOOR_Y - w.arenaTop },
    wind: { ...w.wind }, platforms, climbables, hazards, covers,
    surfaces: [{ id: `${id}-floor`, x: 0, y: FLOOR_Y - 8, width, height: 8, material: D.terrain.material as SurfaceMaterial, ...D.terrain.deck }],
    routes: [{ id: "ground", label: D.text.subtitle, startX: 0, endX: width,
      waypointIds: [...platforms.map((p) => p.id), ...climbables.map((c) => c.id)], requirements: ["none"], advantages: ["speed"], risk: 1 }],
    trapSockets,
  };
}

function buildMission(hunts: string): MissionDefinition {
  const template = MISSION_BY_ID[D.hostMissionId as MissionId];
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  const values = { hunts };
  return {
    ...base,
    title: D.text.title, subtitle: D.text.subtitle, planetName: D.text.location, briefing: fill(D.text.briefing, values),
    debrief: { success: D.text.success, failureHint: D.text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    palette: { ...D.palette },
    boss: { ...template.boss, name: D.bossName },
    objectives: template.objectives.filter((objective) => !D.dropObjectives.includes(objective.kind)).map((objective) => {
      const authored = D.objectives[objective.kind];
      return { ...objective, honorBonus: 0, targetCount: objective.kind === "scan" ? D.stations.length : objective.targetCount,
        ...(authored ? { label: fill(authored.label, values), description: fill(authored.description, values) } : {}) };
    }),
    // A civic task writes no honour or reward through the hunt: the dock register does.
    honorRules: template.honorRules.map((rule) => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: D.waves.map((wave) => ({
      id: wave.id, trigger: wave.trigger as "start" | "objective",
      triggerId: wave.trigger === "objective" ? template.objectives.find((objective) => objective.kind === wave.objectiveKind)?.id ?? null : null,
      archetype: (template.enemyWaves.find((entry) => entry.id === wave.id)?.archetype ?? "cryostalker-runner") as EnemyArchetype,
      count: wave.count, health: wave.health, damage: wave.damage, moveSpeed: wave.moveSpeed,
      threatLevel: wave.threatLevel as 1 | 2 | 3, spawnDelaySeconds: wave.spawnDelaySeconds,
    })),
  };
}

const cache = new Map<string, HomeworldReturnActionLevelM039V1>();

/** The return run as a level. `huntPlaces` are the places of the hunts the residents comment on. */
export function createHomeworldReturnActionM039V1(huntPlaces: readonly string[]): HomeworldReturnActionLevelM039V1 {
  const hunts = [...new Set(huntPlaces.filter((place) => typeof place === "string" && place.trim()))].join(", ") || "—";
  const hit = cache.get(hunts);
  if (hit) return hit;
  const mission = buildMission(hunts);
  const level: HuntCustomLevelV1 = {
    id: D.levelId, world: buildWorld(mission.id),
    roster: { waveSpecies: Object.fromEntries(D.waves.map((wave) => [wave.id, wave.species])), bossSpecies: D.bossSpecies, speciesLabels: { ...D.speciesLabels } },
    backdrop: D.backdrop,
  };
  const host: Required<HuntCustomLevelHostV1> = { missionId: mission.id, recoverCount: 0, checkpointCount: D.world.checkpointCount };
  const made: HomeworldReturnActionLevelM039V1 = {
    mission, level, host, encounterRun: D.encounterRun,
    errors: validateHuntCustomLevelV1(level, { ...host, waveIds: mission.enemyWaves.map((wave) => wave.id) }),
    briefing: { title: mission.title, subtitle: mission.subtitle, location: mission.planetName, text: mission.briefing,
      objectives: mission.objectives.map((objective) => ({ label: objective.label, description: objective.description })),
      enemies: Object.values(D.speciesLabels) },
  };
  if (cache.size > 32) cache.delete(cache.keys().next().value as string);
  cache.set(hunts, made);
  return made;
}

type HuntOutcome = Pick<MissionResult, "outcome" | "completedObjectiveIds" | "honorEvents">;

/** Commissioned only when every station, the beast and the witness are done and the hunter lives. */
export function homeworldReturnActionOutcomeM039V1(result: HuntOutcome | null | undefined): HomeworldReturnActionResultM039V1 {
  if (result?.outcome !== "success") return { outcome: "interrupted" };
  const done = new Set<unknown>(Array.isArray(result.completedObjectiveIds) ? result.completedObjectiveIds : []);
  const mission = createHomeworldReturnActionM039V1([]).mission;
  const died = Array.isArray(result.honorEvents) && result.honorEvents.some((event) => event?.id === D.deathHonourEventId);
  return { outcome: !died && mission.objectives.every((objective) => done.has(objective.id)) ? "commissioned" : "interrupted" };
}

const STEPS = ["assigned", "part-ready", "mounted"] as const;
const ACTIONS: readonly ("receive-part" | "mount" | "test")[] = ["receive-part", "mount", "test"];

/** Whether the dock officer offers the real-time run for this campaign's return state. */
export function homeworldReturnActionOfferedM039V1(state: HomeworldReturnM039 | undefined, ownerCreatedAt: string): boolean {
  return !!state && state.ownerCreatedAt === ownerCreatedAt && (STEPS as readonly string[]).includes(state.phase);
}

/**
 * Write a receipt as the remaining dock actions, each through `actHomeworldReturnM039` at its own contact.
 * All-or-nothing: if any action is refused, nothing is returned to save.
 */
export function settleHomeworldReturnActionM039V1(
  state: HomeworldReturnM039 | undefined, save: HomeworldReturnSaveM039, receipt: HomeworldReturnActionResultM039V1,
): { state?: HomeworldReturnM039; actions: string[]; message: string } {
  const debrief = D.text.debrief[receipt?.outcome === "commissioned" ? "commissioned" : "interrupted"];
  if (receipt?.outcome !== "commissioned" || !state || !homeworldReturnActionOfferedM039V1(state, save.createdAt)) {
    return { actions: [], message: D.text.debrief.interrupted.body };
  }
  let current: HomeworldReturnM039 = state;
  const applied: string[] = [];
  for (const kind of ACTIONS.slice(STEPS.indexOf(state.phase as (typeof STEPS)[number]))) {
    const contact = kind === "receive-part" ? HOMEWORLD_RETURN_CONTACTS_M039.artisan : HOMEWORLD_RETURN_CONTACTS_M039.officer;
    const step = actHomeworldReturnM039(current, save, { kind } as HomeworldReturnActionM039,
      { roomId: contact.roomId, pointId: contact.pointId, suspended: false });
    if (!step.state) return { actions: [], message: step.message };
    current = step.state;
    applied.push(kind);
  }
  return { state: current, actions: applied, message: debrief.body };
}

/** Debrief text of a receipt. */
export function homeworldReturnActionDebriefM039V1(receipt: HomeworldReturnActionResultM039V1): { title: string; body: string } {
  return D.text.debrief[receipt.outcome === "commissioned" ? "commissioned" : "interrupted"];
}

/**
 * Launch-time choice beside the dock officer (2026-12-06 decision): the real-time run is
 * offered only at the officer contact, for this campaign's repair under way. Returns the
 * places of the hunts recorded on the receipt (residents comment on these), or null.
 * Nothing about the choice is stored.
 */
export function homeworldReturnActionLaunchM039V1(
  contact: "officer" | "artisan" | null | undefined, state: HomeworldReturnM039 | undefined, ownerCreatedAt: string,
  hunts: readonly Pick<MissionDefinition, "id" | "planetName">[],
): { places: string[] } | null {
  if (contact !== "officer" || !state || !homeworldReturnActionOfferedM039V1(state, ownerCreatedAt)) return null;
  return { places: hunts.filter((hunt) => state.huntIds.includes(hunt.id)).map((hunt) => hunt.planetName) };
}
