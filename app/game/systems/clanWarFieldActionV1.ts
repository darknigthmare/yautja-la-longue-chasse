import { MISSION_BY_ID } from "../data";
import type {
  EnemyArchetype, EnemyWaveDefinition, MissionDefinition, MissionId,
  MissionObjectiveDefinition, MissionResult, ObjectiveKind,
} from "../types";
import rawData from "../data/clanWarFieldActionV1.json";
import { validateHuntCustomLevelV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import {
  worldBlueprintFor,
  type AlternativeRoute, type ClimbableKind, type CoverNode, type HazardKind, type RouteRequirement,
  type SurfaceMaterial, type TrackSurface, type TrapSocket, type WorldBlueprint, type WorldClimbable,
  type WorldHazard, type WorldPlatform,
} from "./worldBlueprints";

/**
 * Clan war field actions (V1) — the Assault, Front and Infiltration mandates
 * played in the real-time hunt runtime (`HuntCanvas`) instead of the V114/V115
 * command boards, which stay available beside it.
 *
 * Implements the 2026-12-05 request "mener soi-même les mandats d'assaut, de
 * front et d'infiltration". Every number, text, segment and wave lives in
 * `data/clanWarFieldActionV1.json`; this module only assembles them.
 *
 * A field action is a host campaign `MissionDefinition` (waves, boss mechanics,
 * palette and sprites of the host biome) with war objectives and text, played
 * on a seeded `HuntCustomLevelV1` assembled from authored segments. The three
 * kinds differ in geometry (see the data file) and in objectives:
 *   assault  scan batteries → break the garrison (hunt) → war-captain → extract
 *   front    scan the line  → kill successive waves (hunt) → champion → extract
 *   stealth  scan sentries  → sabotage beacons (recover)  → warden    → extract
 *   raid     scan the target → strike two caches (recover) → post chief → extract before the deadline
 *            (the V114 « opération détachée » led in person — 2026-12-06 request; see raidModes)
 *
 * Pure and deterministic: no Canvas, React, clock or `Math.random`. Not
 * thread-affine. Results are memoised so the level object identity (which the
 * hunt runtime caches on) is stable per (kind, host, seed).
 *
 * Engine limits, stated rather than faked: `EnemyWaveDefinition.trigger` only
 * knows "start" and "objective" (the runtime never spawns "boss-phase" waves),
 * so a detection alarm cannot call reinforcements; the infiltration "alarm"
 * wave is bound to the sabotage objective instead. Enemy x positions are chosen
 * by the runtime from the world width, not by the level.
 *
 * Detection alarm (2026-12-05 request, infiltration only — `kinds.stealth.alarm`
 * in the data file): the host feeds {@link stepClanWarFieldActionAlarmV1} with
 * "is an enemy engaging the hunter" and elapsed seconds. Being seen for the
 * grace time raises the alarm and starts a countdown; breaking contact for the
 * stand-down time lifts it; a countdown that runs out locks the relay down and
 * forces the data file's consequence (a retreat, with dishonour). The module
 * never reads the runtime: the host maps `HuntCanvas.onMusicContext === "combat"`
 * to "detected".
 *
 * @example
 * const { mission, level, briefing } = createClanWarFieldActionV1({
 *   kind: "assault", seed: 7, enemyClanName: "Korthas", regionName: "Crête des Cendres", biome: "volcanic" });
 * render(<HuntCanvas mission={mission} customLevel={level} ... />);
 */

export type ClanWarFieldActionKindV1 = "assault" | "front" | "stealth" | "raid";
export type ClanWarFieldActionOutcomeV1 = "victory" | "defeat" | "retreat";
export type ClanWarFieldActionHostKeyV1 = "jungle" | "ice" | "volcano";

export const CLAN_WAR_FIELD_ACTION_KINDS_V1: readonly ClanWarFieldActionKindV1[] = ["assault", "front", "stealth", "raid"];

export interface ClanWarFieldActionInputV1 {
  kind: ClanWarFieldActionKindV1;
  /** Any finite number; folded to an unsigned 32-bit seed. */
  seed: number;
  enemyClanName: string;
  regionName: string;
  /** Conquest region biome hint ("volcanic", "tundra"…); unknown or absent → the data file's default host. */
  biome?: string;
  /** Mandate threat (1-based, the V114 template's `threat`); only a raid uses it, to pick its deadline. Defaults to 1. */
  threat?: number;
}

/** Text shown on the diegetic briefing slate before insertion. */
export interface ClanWarFieldActionBriefingV1 {
  kind: ClanWarFieldActionKindV1;
  kicker: string;
  title: string;
  subtitle: string;
  summary: string;
  objectives: readonly { kind: ObjectiveKind; label: string; description: string; targetCount: number }[];
  routeHint: string;
  terrainLabel: string;
  bossName: string;
  bossTitle: string;
  parTimeSeconds: number;
  threatLevel: number;
  /** Total regular enemies the mission data can spawn. */
  enemyCount: number;
  success: string;
  failureHint: string;
  /** Label of the insertion button (data `launchLabel`, or the generic « Mener soi-même »). */
  launchLabel: string;
}

export interface ClanWarFieldActionV1 {
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  briefing: ClanWarFieldActionBriefingV1;
  hostKey: ClanWarFieldActionHostKeyV1;
  /** Segment ids chosen for the approach, west to east, then the arena. */
  segmentIds: readonly string[];
  /** Detection alarm of this action with its texts filled in, or null when the kind has none. */
  alarm: ClanWarFieldActionAlarmConfigV1 | null;
  /** Extraction deadline of this action (raid only) with its texts filled in, or null. */
  deadline: ClanWarFieldActionDeadlineConfigV1 | null;
}

/** Phases of a raid's extraction deadline. `expired` is terminal. */
export type ClanWarFieldActionDeadlinePhaseV1 = "running" | "warning" | "expired";
export type ClanWarFieldActionDeadlineEventV1 = "warning" | "expired";
/** Raw deadline table of a kind (`kinds.<kind>.deadline` in the data file). */
export interface ClanWarFieldActionDeadlineDataV1 {
  /** Seconds to strike and extract, indexed by mandate threat − 1. */
  secondsByThreat: number[];
  /** The clock turns to a warning when this many seconds are left. */
  warningSeconds: number;
  /** War outcome forced when the clock runs out before extraction. */
  consequence: "retreat" | "defeat";
  dishonour: number;
  /** `GameSfxId` played at the warning; "" for none. */
  sound: string;
  texts: { clockTitle: string; clockDetail: string; warningTitle: string; warningDetail: string;
    expiredTitle: string; expiredDetail: string; expiredDebrief: string };
}
/** Deadline of one action: the data table resolved for its threat. */
export interface ClanWarFieldActionDeadlineConfigV1 extends Omit<ClanWarFieldActionDeadlineDataV1, "secondsByThreat"> {
  seconds: number;
}
/** Deadline state; plain data. Never mutated by this module. */
export interface ClanWarFieldActionDeadlineStateV1 { phase: ClanWarFieldActionDeadlinePhaseV1; remainingSeconds: number }
export interface ClanWarFieldActionDeadlineHudV1 { phase: ClanWarFieldActionDeadlinePhaseV1; title: string; detail: string; seconds: number }

/** Phases of the detection alarm. `lockdown` is terminal. */
export type ClanWarFieldActionAlarmPhaseV1 = "quiet" | "spotted" | "alarm" | "lockdown";
export type ClanWarFieldActionAlarmEventV1 = "raised" | "stood-down" | "lockdown";

/** Tuning and texts of a kind's detection alarm (`kinds.<kind>.alarm` in the data file). */
export interface ClanWarFieldActionAlarmConfigV1 {
  /** Seconds of continuous detection before the alarm is raised. */
  graceSeconds: number;
  /** Countdown of the first alarm, in seconds. */
  lockdownSeconds: number;
  /** Seconds without detection that lift a raised alarm. */
  standDownSeconds: number;
  /** Each further alarm multiplies the countdown by this (0 < scale <= 1). */
  repeatScale: number;
  /** The countdown never starts below this. */
  minLockdownSeconds: number;
  /** War outcome forced when the countdown runs out. */
  consequence: "retreat" | "defeat";
  /** Marks of dishonour reported with a lockdown. */
  dishonour: number;
  /** `GameSfxId` the host plays when the alarm is raised; "" for none. */
  sound: string;
  texts: {
    spottedTitle: string; spottedDetail: string; alarmTitle: string; alarmDetail: string; hidingDetail: string;
    stoodDown: string; lockdownTitle: string; lockdownDetail: string; lockdownDebrief: string;
  };
}

/** Alarm state; plain data, safe to keep across a suspended run. Never mutated by this module. */
export interface ClanWarFieldActionAlarmStateV1 {
  phase: ClanWarFieldActionAlarmPhaseV1;
  /** Continuous detection accumulated while `spotted`. */
  detectedSeconds: number;
  /** Time without detection accumulated while `alarm`. */
  calmSeconds: number;
  /** Countdown left while `alarm`; 0 otherwise. */
  remainingSeconds: number;
  /** Alarms raised so far in this run. */
  raised: number;
}

/** What the HUD shows for an alarm state. */
export interface ClanWarFieldActionAlarmHudV1 {
  phase: Exclude<ClanWarFieldActionAlarmPhaseV1, "quiet">;
  title: string;
  detail: string;
  /** Whole seconds left on the countdown (0 outside `alarm`). */
  seconds: number;
  /** False while the hunter is hidden during an alarm. */
  contact: boolean;
}

/** War result of a field action: the unified outcome plus the marks of dishonour to report. */
export interface ClanWarFieldActionResultV1 {
  outcome: ClanWarFieldActionOutcomeV1;
  dishonour: number;
  /** True when the alarm countdown, not the player, ended the run. */
  lockdown: boolean;
  /** Present (true) only when a raid's extraction deadline, not the player, ended the run. */
  expired?: true;
}

// --- data shapes -----------------------------------------------------------

interface SegmentPlatform { x: number; y: number; w: number; mat: "natural" | "built" }
interface SegmentClimbable { x: number; top: number; type: "natural" | "built"; dismounts: number[][] }
interface SegmentCover { x: number; w: number; h: number; p: number; approach: string; d: boolean; on?: number }
interface SegmentHazard { x: number; w: number }
interface SegmentSurface { x: number; w: number; preset: string }
interface SegmentTrap { x: number; on?: number }
interface Segment {
  width: number;
  platforms?: SegmentPlatform[]; climbables?: SegmentClimbable[]; covers?: SegmentCover[];
  hazards?: SegmentHazard[]; surfaces?: SegmentSurface[]; traps?: SegmentTrap[];
}
interface SurfacePreset { material?: string; footprintPersistenceSeconds: number; scentRetention: number;
  movementMultiplier: number; baseNoise: number; mudDepth: number }
interface HostTheme {
  natural: string; built: string; ground: string; climbNatural: string; climbBuilt: string;
  climbNaturalWidth: number; climbBuiltWidth: number;
  noiseNatural: number; noiseBuilt: number; trackNatural: number; trackBuilt: number;
  groundSurface: SurfacePreset; slowSurface: SurfacePreset; quietSurface: SurfacePreset;
  hazard: { kind: string; y: number; height: number; damagePerSecond: number; movementMultiplier: number;
    noisePerSecond: number; trackMultiplier: number; revealsCloak: boolean; telegraphSeconds: number;
    periodSeconds: number; activeSeconds: number };
}
interface HostRole { archetype: string; health: number; damage: number; moveSpeed: number; threatLevel: number }
interface HostData { missionId: string; terrainLabel: string; extractNote: string; theme: HostTheme;
  roles: Record<string, HostRole> }
interface KindObjective { kind: string; count: number; label: string; description: string }
interface KindWave { id: string; trigger: string; objective: string | null; role: string; count: number;
  delay: number; healthScale: number; damageScale: number; speedScale: number }
interface KindData {
  label: string; kicker: string; title: string; subtitle: string; briefing: string; success: string;
  failureHint: string; routeLabel: string; routeHint: string; routeRequirements: string[];
  routeAdvantages: string[]; routeRisk: number; bossRank: string; bossArticle: string; bossTitle: string; bossHealthScale: number;
  parTimeSeconds: number; threatLevel: number; objectives: KindObjective[]; waves: KindWave[];
  slots: string[][]; arenas: string[];
  alarm?: ClanWarFieldActionAlarmConfigV1;
  deadline?: ClanWarFieldActionDeadlineDataV1;
  launchLabel?: string;
}
interface FieldActionData {
  version: number; defaultHost: string; modeKinds: Record<string, string>; raidModes?: Record<string, string>; biomeHosts: Record<string, string>;
  hosts: Record<string, HostData>;
  layout: { leadWidth: number; spawnX: number; tailWidth: number; extractionInset: number; platformHeight: number;
    coverJitter: number; trapDrop: number; scanPerch: { y: number; width: number; clearance: number } };
  bossNames: string[]; kinds: Record<string, KindData>; segments: Record<string, Segment>;
}

/** The authored tuning table (read-only). */
export const CLAN_WAR_FIELD_ACTION_DATA_V1 = rawData as unknown as FieldActionData;

const FLOOR_Y = 624;
const WORLD_HEIGHT = 720;
const SURFACE_Y = 584;
const OBJECTIVE_KINDS: readonly string[] = ["scan", "hunt", "recover", "boss", "extract"];
const ROLES = ["light", "fast", "heavy"] as const;
const ALARM_TEXT_KEYS = ["spottedTitle", "spottedDetail", "alarmTitle", "alarmDetail", "hidingDetail", "stoodDown",
  "lockdownTitle", "lockdownDetail", "lockdownDebrief"] as const;
const DEADLINE_TEXT_KEYS = ["clockTitle", "clockDetail", "warningTitle", "warningDetail", "expiredTitle", "expiredDetail",
  "expiredDebrief"] as const;
const HOST_KEYS: readonly ClanWarFieldActionHostKeyV1[] = ["jungle", "ice", "volcano"];
const num = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/**
 * Check the tuning table: every referenced segment, role, host and objective
 * exists and every number is usable. Returns human-readable errors, [] when
 * the table can drive the generator. Never throws.
 *
 * @example
 * assert.deepEqual(validateClanWarFieldActionDataV1(CLAN_WAR_FIELD_ACTION_DATA_V1), []);
 */
export function validateClanWarFieldActionDataV1(input: unknown): readonly string[] {
  const errors: string[] = [];
  try {
    const data = input as FieldActionData;
    if (!data || typeof data !== "object") return ["data must be an object"];
    if (data.version !== 1) errors.push("version must be 1");
    const hosts = data.hosts ?? {};
    for (const key of HOST_KEYS) {
      const host = hosts[key];
      if (!host) { errors.push(`host ${key} is missing`); continue; }
      if (!(host.missionId in MISSION_BY_ID)) errors.push(`host ${key} names an unknown mission`);
      if (!text(host.terrainLabel) || !text(host.extractNote)) errors.push(`host ${key} lacks its texts`);
      for (const role of ROLES) {
        const entry = host.roles?.[role];
        if (!entry || !text(entry.archetype) || !(entry.health > 0) || !(entry.damage > 0) || !(entry.moveSpeed > 0) ||
          ![1, 2, 3].includes(entry.threatLevel)) errors.push(`host ${key} role ${role} is invalid`);
      }
      const hazard = host.theme?.hazard;
      if (!hazard || !text(hazard.kind) || !(hazard.height > 0) || hazard.y + hazard.height > FLOOR_Y ||
        !(hazard.periodSeconds > 0) || !(hazard.activeSeconds >= 0) || hazard.activeSeconds > hazard.periodSeconds) {
        errors.push(`host ${key} hazard is invalid`);
      }
      if (!host.theme || !(host.theme.climbNaturalWidth > 0) || !(host.theme.climbBuiltWidth > 0)) {
        errors.push(`host ${key} theme is invalid`);
      }
    }
    if (!HOST_KEYS.includes(data.defaultHost as ClanWarFieldActionHostKeyV1)) errors.push("defaultHost is unknown");
    for (const [biome, host] of Object.entries(data.biomeHosts ?? {})) {
      if (!HOST_KEYS.includes(host as ClanWarFieldActionHostKeyV1)) errors.push(`biome ${biome} maps to an unknown host`);
    }
    for (const [mode, kind] of Object.entries(data.modeKinds ?? {})) {
      if (!CLAN_WAR_FIELD_ACTION_KINDS_V1.includes(kind as ClanWarFieldActionKindV1)) errors.push(`mode ${mode} maps to an unknown kind`);
    }
    for (const [mode, kind] of Object.entries(data.raidModes ?? {})) {
      if (kind !== "raid") errors.push(`raid mode ${mode} maps to an unknown kind`);
    }
    const layout = data.layout;
    if (!layout || ![layout.leadWidth, layout.spawnX, layout.tailWidth, layout.extractionInset, layout.platformHeight,
      layout.coverJitter, layout.trapDrop, layout.scanPerch?.y, layout.scanPerch?.width, layout.scanPerch?.clearance]
      .every((value) => num(value) && value >= 0)) errors.push("layout is invalid");
    if (!Array.isArray(data.bossNames) || data.bossNames.length === 0 || !data.bossNames.every(text)) errors.push("bossNames is empty");
    const segments = data.segments ?? {};
    for (const [id, segment] of Object.entries(segments)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) errors.push(`segment ${id} id is not kebab-case`);
      if (!(segment.width >= 400)) errors.push(`segment ${id} is narrower than 400`);
      for (const platform of segment.platforms ?? []) {
        if (!(platform.w > 0) || platform.x < 0 || platform.x + platform.w > segment.width ||
          !(platform.y > 120) || platform.y >= FLOOR_Y) errors.push(`segment ${id} platform leaves the segment`);
      }
      for (const climbable of segment.climbables ?? []) {
        if (climbable.x < 0 || !(climbable.top > 60) || climbable.top >= FLOOR_Y || !Array.isArray(climbable.dismounts) ||
          climbable.dismounts.length === 0) errors.push(`segment ${id} climbable is invalid`);
        for (const dismount of climbable.dismounts ?? []) {
          if (!(segment.platforms ?? []).some((platform) => platform.y === dismount[1] &&
            dismount[0] >= platform.x && dismount[0] <= platform.x + platform.w)) {
            errors.push(`segment ${id} climbable dismount is not on a platform`);
          }
        }
      }
      for (const cover of segment.covers ?? []) {
        if (!(cover.w > 0) || !(cover.h > 0) || cover.x < 0 || cover.x + cover.w > segment.width ||
          !(cover.p >= 0 && cover.p <= 1) || !["left", "right", "either"].includes(cover.approach)) {
          errors.push(`segment ${id} cover is invalid`);
        }
      }
      for (const hazard of segment.hazards ?? []) {
        if (!(hazard.w > 0) || hazard.w > 200 || hazard.x < 0 || hazard.x + hazard.w > segment.width) {
          errors.push(`segment ${id} hazard must be 1 to 200 wide inside the segment`);
        }
      }
      for (const surface of segment.surfaces ?? []) {
        if (!(surface.w > 0) || surface.x < 0 || surface.x + surface.w > segment.width ||
          !["slow", "quiet"].includes(surface.preset)) errors.push(`segment ${id} surface is invalid`);
      }
      for (const trap of segment.traps ?? []) {
        if (!(trap.x >= 0 && trap.x <= segment.width)) errors.push(`segment ${id} trap leaves the segment`);
      }
    }
    if (!segments.lead) errors.push("segment lead is missing");
    for (const kind of CLAN_WAR_FIELD_ACTION_KINDS_V1) {
      const entry = data.kinds?.[kind];
      if (!entry) { errors.push(`kind ${kind} is missing`); continue; }
      for (const key of ["label", "kicker", "title", "subtitle", "briefing", "success", "failureHint", "routeLabel",
        "routeHint", "bossRank", "bossArticle", "bossTitle"] as const) if (!text(entry[key])) errors.push(`kind ${kind} lacks ${key}`);
      if (!(entry.bossHealthScale > 0) || !(entry.parTimeSeconds > 0) || ![1, 2, 3, 4].includes(entry.threatLevel) ||
        ![1, 2, 3].includes(entry.routeRisk)) errors.push(`kind ${kind} tuning is invalid`);
      const objectiveKinds = (entry.objectives ?? []).map((objective) => objective.kind);
      if (new Set(objectiveKinds).size !== objectiveKinds.length || !objectiveKinds.every((value) => OBJECTIVE_KINDS.includes(value)) ||
        !["scan", "boss", "extract"].every((value) => objectiveKinds.includes(value))) {
        errors.push(`kind ${kind} needs unique scan, boss and extract objectives of supported kinds`);
      }
      for (const objective of entry.objectives ?? []) {
        if (!Number.isInteger(objective.count) || objective.count < 1 || !text(objective.label) || !text(objective.description)) {
          errors.push(`kind ${kind} objective ${objective.kind} is invalid`);
        }
      }
      const waveIds = new Set<string>();
      let killable = 0;
      for (const wave of entry.waves ?? []) {
        if (waveIds.has(wave.id) || !/^[a-z0-9-]+$/.test(wave.id)) errors.push(`kind ${kind} wave ${wave.id} id is invalid`);
        waveIds.add(wave.id);
        if (!ROLES.includes(wave.role as typeof ROLES[number]) || !Number.isInteger(wave.count) || wave.count < 1 ||
          !(wave.delay >= 0) || !(wave.healthScale > 0) || !(wave.damageScale > 0) || !(wave.speedScale > 0)) {
          errors.push(`kind ${kind} wave ${wave.id} is invalid`);
        }
        if (wave.trigger === "start" ? wave.objective !== null
          : wave.trigger !== "objective" || !objectiveKinds.includes(wave.objective ?? "") ||
            wave.objective === "boss" || wave.objective === "extract") {
          errors.push(`kind ${kind} wave ${wave.id} has a trigger the hunt runtime cannot fire`);
        }
        if (wave.trigger === "start" || wave.objective === "scan") killable += wave.count;
      }
      if (![...(entry.waves ?? [])].some((wave) => wave.trigger === "start")) errors.push(`kind ${kind} has no start wave`);
      const hunt = (entry.objectives ?? []).find((objective) => objective.kind === "hunt");
      if (hunt && hunt.count > killable) errors.push(`kind ${kind} hunt objective exceeds the enemies available before it`);
      if (!Array.isArray(entry.slots) || entry.slots.length < 2 || !Array.isArray(entry.arenas) || entry.arenas.length === 0) {
        errors.push(`kind ${kind} needs at least two approach slots and one arena`);
      }
      for (const id of [...(entry.slots ?? []).flat(), ...(entry.arenas ?? [])]) {
        if (!segments[id]) errors.push(`kind ${kind} references missing segment ${id}`);
      }
      for (const slot of entry.slots ?? []) if (slot.length === 0) errors.push(`kind ${kind} has an empty slot`);
      const alarm = entry.alarm;
      if (alarm !== undefined) {
        if (!alarm || !(alarm.graceSeconds >= 0) || !(alarm.lockdownSeconds > 0) || !(alarm.standDownSeconds > 0) ||
          !(alarm.standDownSeconds < alarm.lockdownSeconds) || !(alarm.repeatScale > 0 && alarm.repeatScale <= 1) ||
          !(alarm.minLockdownSeconds > 0 && alarm.minLockdownSeconds <= alarm.lockdownSeconds) ||
          ![alarm.graceSeconds, alarm.lockdownSeconds, alarm.standDownSeconds].every(num)) {
          errors.push(`kind ${kind} alarm timing is invalid`);
        }
        if (!["retreat", "defeat"].includes(alarm?.consequence)) errors.push(`kind ${kind} alarm consequence must be retreat or defeat`);
        if (!Number.isInteger(alarm?.dishonour) || alarm.dishonour < 0 || typeof alarm?.sound !== "string") {
          errors.push(`kind ${kind} alarm dishonour or sound is invalid`);
        }
        for (const key of ALARM_TEXT_KEYS) if (!text(alarm?.texts?.[key])) errors.push(`kind ${kind} alarm lacks ${key}`);
      }
      const deadline = entry.deadline;
      if (deadline !== undefined) {
        const table = deadline?.secondsByThreat;
        if (!Array.isArray(table) || table.length === 0 || !table.every((value) => num(value) && value > 0) ||
          !num(deadline.warningSeconds) || !(deadline.warningSeconds > 0) || !table.every((value) => value > deadline.warningSeconds)) {
          errors.push(`kind ${kind} deadline timing is invalid`);
        }
        if (!["retreat", "defeat"].includes(deadline?.consequence)) errors.push(`kind ${kind} deadline consequence must be retreat or defeat`);
        if (!Number.isInteger(deadline?.dishonour) || deadline.dishonour < 0 || typeof deadline?.sound !== "string") {
          errors.push(`kind ${kind} deadline dishonour or sound is invalid`);
        }
        for (const key of DEADLINE_TEXT_KEYS) if (!text(deadline?.texts?.[key])) errors.push(`kind ${kind} deadline lacks ${key}`);
      }
      if (entry.launchLabel !== undefined && !text(entry.launchLabel)) errors.push(`kind ${kind} launchLabel is empty`);
      for (const id of entry.arenas ?? []) {
        if (segments[id] && segments[id].width < 640) errors.push(`kind ${kind} arena ${id} is narrower than 640`);
        if (segments[id]?.hazards?.length) errors.push(`kind ${kind} arena ${id} must not carry hazards`);
      }
    }
  } catch {
    errors.push("data could not be read");
  }
  return errors;
}

// --- helpers ---------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const foldSeed = (seed: number): number => (Number.isFinite(seed) ? Math.floor(seed) >>> 0 : 0);
const KIND_SALT: Record<ClanWarFieldActionKindV1, number> = { assault: 0x41a7, front: 0x9e37, stealth: 0x5bd1, raid: 0x2c6b };
const fill = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
const cleanName = (value: unknown, fallback: string): string => {
  const trimmed = typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  return trimmed || fallback;
};

/**
 * Host template for a conquest biome hint. Unknown hints fall back to the data file's default.
 *
 * @example
 * clanWarFieldActionHostForBiomeV1("tundra") // "ice"
 */
export function clanWarFieldActionHostForBiomeV1(biome?: string | null): ClanWarFieldActionHostKeyV1 {
  const data = CLAN_WAR_FIELD_ACTION_DATA_V1;
  const key = typeof biome === "string" ? biome.trim().toLowerCase() : "";
  const host = Object.prototype.hasOwnProperty.call(data.biomeHosts, key) ? data.biomeHosts[key] : data.defaultHost;
  return host as ClanWarFieldActionHostKeyV1;
}

/**
 * Field-action kind replacing a conquest mode id (`data/clanWarConquestV1.json` `modes[].id`),
 * or null when the mode has no real-time counterpart.
 *
 * @example
 * clanWarFieldActionKindForModeV1("v114-line") // "front"
 */
export function clanWarFieldActionKindForModeV1(modeId: string): ClanWarFieldActionKindV1 | null {
  const table = CLAN_WAR_FIELD_ACTION_DATA_V1.modeKinds;
  return typeof modeId === "string" && Object.prototype.hasOwnProperty.call(table, modeId)
    ? table[modeId] as ClanWarFieldActionKindV1 : null;
}

/**
 * Field-action kind that plays a detached operation (`data.raidModes`, e.g. "v114-dispatch") in person,
 * or null. Kept apart from {@link clanWarFieldActionKindForModeV1}: the dispatch screen offers the raid
 * next to « Envoyer le détachement », not through the generic « Mener soi-même / Commander » choice.
 *
 * @example
 * clanWarFieldActionRaidKindForModeV1("v114-dispatch") // "raid"
 */
export function clanWarFieldActionRaidKindForModeV1(modeId: string): "raid" | null {
  const table = CLAN_WAR_FIELD_ACTION_DATA_V1.raidModes ?? {};
  return typeof modeId === "string" && Object.prototype.hasOwnProperty.call(table, modeId) && table[modeId] === "raid" ? "raid" : null;
}

/**
 * Map the hunt runtime's result to the war outcome. An aborted run or an
 * "abandoned" result is a retreat; only an extracted success is a victory.
 *
 * @example
 * clanWarFieldActionOutcomeV1(result) // "victory" | "defeat" | "retreat"
 */
export function clanWarFieldActionOutcomeV1(
  result: Pick<MissionResult, "outcome"> | null | undefined, aborted = false,
): ClanWarFieldActionOutcomeV1 {
  if (!result || aborted || result.outcome === "abandoned") return "retreat";
  return result.outcome === "success" ? "victory" : "defeat";
}

// --- detection alarm -------------------------------------------------------

/** Explicit transition table of the alarm; {@link stepClanWarFieldActionAlarmV1} takes no other edge. */
export const CLAN_WAR_FIELD_ACTION_ALARM_TRANSITIONS_V1: Readonly<Record<ClanWarFieldActionAlarmPhaseV1,
  readonly ClanWarFieldActionAlarmPhaseV1[]>> = {
  quiet: ["spotted", "alarm"],
  spotted: ["quiet", "alarm"],
  alarm: ["quiet", "lockdown"],
  lockdown: [],
};

/**
 * Raw alarm tuning of a kind (texts still carry their `{clan}` / `{region}` / `{seconds}` slots),
 * or null when the kind has no alarm. Use `createClanWarFieldActionV1(...).alarm` for filled texts.
 *
 * @example
 * clanWarFieldActionAlarmConfigV1("stealth")?.lockdownSeconds // 30
 */
export function clanWarFieldActionAlarmConfigV1(kind: ClanWarFieldActionKindV1): ClanWarFieldActionAlarmConfigV1 | null {
  const kinds = CLAN_WAR_FIELD_ACTION_DATA_V1.kinds;
  return typeof kind === "string" && Object.prototype.hasOwnProperty.call(kinds, kind) ? kinds[kind].alarm ?? null : null;
}

/** A fresh, quiet alarm. */
export function createClanWarFieldActionAlarmV1(): ClanWarFieldActionAlarmStateV1 {
  return { phase: "quiet", detectedSeconds: 0, calmSeconds: 0, remainingSeconds: 0, raised: 0 };
}

/**
 * Advance the alarm by `deltaSeconds` of play. `detected` is "an enemy is engaging the hunter" for that slice.
 * Pure: returns a new state (or the same one when nothing changes) and the event of this step, if any.
 * A non-finite or non-positive delta is ignored; the host must not step while the hunt is paused.
 *
 * @example
 * const { state, event } = stepClanWarFieldActionAlarmV1(alarm, config, musicContext === "combat", 0.2);
 * if (event === "lockdown") forceRetreat();
 */
export function stepClanWarFieldActionAlarmV1(
  state: ClanWarFieldActionAlarmStateV1, config: ClanWarFieldActionAlarmConfigV1, detected: boolean, deltaSeconds: number,
): { state: ClanWarFieldActionAlarmStateV1; event: ClanWarFieldActionAlarmEventV1 | null } {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || state.phase === "lockdown") return { state, event: null };
  if (state.phase === "alarm") {
    const remainingSeconds = state.remainingSeconds - deltaSeconds;
    if (remainingSeconds <= 0) {
      return { state: { ...state, phase: "lockdown", remainingSeconds: 0, calmSeconds: 0 }, event: "lockdown" };
    }
    const calmSeconds = detected ? 0 : state.calmSeconds + deltaSeconds;
    if (calmSeconds >= config.standDownSeconds) {
      return { state: { ...state, phase: "quiet", remainingSeconds: 0, calmSeconds: 0, detectedSeconds: 0 }, event: "stood-down" };
    }
    return { state: { ...state, remainingSeconds, calmSeconds }, event: null };
  }
  // quiet or spotted
  if (!detected) {
    return state.phase === "quiet" ? { state, event: null }
      : { state: { ...state, phase: "quiet", detectedSeconds: 0 }, event: null };
  }
  const detectedSeconds = state.detectedSeconds + deltaSeconds;
  if (detectedSeconds < config.graceSeconds) return { state: { ...state, phase: "spotted", detectedSeconds }, event: null };
  const remainingSeconds = Math.max(config.minLockdownSeconds, config.lockdownSeconds * Math.pow(config.repeatScale, state.raised));
  return {
    state: { phase: "alarm", detectedSeconds: 0, calmSeconds: 0, remainingSeconds, raised: state.raised + 1 },
    event: "raised",
  };
}

/**
 * HUD warning for an alarm state, or null while quiet.
 *
 * @example
 * clanWarFieldActionAlarmHudV1(alarm, config)?.detail // "Romps le contact : le relais se verrouille dans 18 s."
 */
export function clanWarFieldActionAlarmHudV1(
  state: ClanWarFieldActionAlarmStateV1, config: ClanWarFieldActionAlarmConfigV1,
): ClanWarFieldActionAlarmHudV1 | null {
  const texts = config.texts;
  if (state.phase === "quiet") return null;
  if (state.phase === "spotted") return { phase: "spotted", title: texts.spottedTitle, detail: texts.spottedDetail, seconds: 0, contact: true };
  if (state.phase === "lockdown") return { phase: "lockdown", title: texts.lockdownTitle, detail: texts.lockdownDetail, seconds: 0, contact: true };
  const seconds = Math.max(0, Math.ceil(state.remainingSeconds));
  const contact = state.calmSeconds <= 0;
  return { phase: "alarm", title: texts.alarmTitle, seconds, contact,
    detail: fill(contact ? texts.alarmDetail : texts.hidingDetail, { seconds: String(seconds) }) };
}

/**
 * War result of a field action. A lockdown replaces any result but an extracted success with the
 * alarm's consequence and dishonour; without a lockdown this is {@link clanWarFieldActionOutcomeV1} and no dishonour.
 *
 * @example
 * clanWarFieldActionResultV1(result, aborted, alarm, action.alarm) // { outcome: "retreat", dishonour: 1, lockdown: true }
 */
export function clanWarFieldActionResultV1(
  result: Pick<MissionResult, "outcome"> | null | undefined, aborted: boolean,
  alarm: ClanWarFieldActionAlarmStateV1 | null | undefined, config: ClanWarFieldActionAlarmConfigV1 | null | undefined,
): ClanWarFieldActionResultV1 {
  const outcome = clanWarFieldActionOutcomeV1(result, aborted);
  if (config && alarm?.phase === "lockdown" && outcome !== "victory") {
    return { outcome: config.consequence, dishonour: config.dishonour, lockdown: true };
  }
  return { outcome, dishonour: 0, lockdown: false };
}

// --- raid extraction deadline ---------------------------------------------

/** Explicit transition table of the deadline; {@link stepClanWarFieldActionDeadlineV1} takes no other edge. */
export const CLAN_WAR_FIELD_ACTION_DEADLINE_TRANSITIONS_V1: Readonly<Record<ClanWarFieldActionDeadlinePhaseV1,
  readonly ClanWarFieldActionDeadlinePhaseV1[]>> = {
  running: ["warning", "expired"],
  warning: ["expired"],
  expired: [],
};

/** A full clock for the action's deadline. */
export function createClanWarFieldActionDeadlineV1(config: ClanWarFieldActionDeadlineConfigV1): ClanWarFieldActionDeadlineStateV1 {
  return { phase: config.seconds <= config.warningSeconds ? "warning" : "running", remainingSeconds: config.seconds };
}

/**
 * Advance the raid clock by `deltaSeconds` of play (the host feeds the hunt's own simulation time and
 * must not step while the hunt is paused). Pure; a non-finite or non-positive delta is ignored.
 *
 * @example
 * const { state, event } = stepClanWarFieldActionDeadlineV1(clock, action.deadline!, 0.2);
 * if (event === "expired") abortHunt();
 */
export function stepClanWarFieldActionDeadlineV1(
  state: ClanWarFieldActionDeadlineStateV1, config: ClanWarFieldActionDeadlineConfigV1, deltaSeconds: number,
): { state: ClanWarFieldActionDeadlineStateV1; event: ClanWarFieldActionDeadlineEventV1 | null } {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || state.phase === "expired") return { state, event: null };
  const remainingSeconds = state.remainingSeconds - deltaSeconds;
  if (remainingSeconds <= 0) return { state: { phase: "expired", remainingSeconds: 0 }, event: "expired" };
  if (state.phase === "running" && remainingSeconds <= config.warningSeconds) {
    return { state: { phase: "warning", remainingSeconds }, event: "warning" };
  }
  return { state: { ...state, remainingSeconds }, event: null };
}

/** HUD line of the raid clock, in French whole seconds. */
export function clanWarFieldActionDeadlineHudV1(
  state: ClanWarFieldActionDeadlineStateV1, config: ClanWarFieldActionDeadlineConfigV1,
): ClanWarFieldActionDeadlineHudV1 {
  const seconds = Math.max(0, Math.ceil(state.remainingSeconds));
  const t = config.texts;
  const [title, detail] = state.phase === "expired" ? [t.expiredTitle, t.expiredDetail]
    : state.phase === "warning" ? [t.warningTitle, t.warningDetail] : [t.clockTitle, t.clockDetail];
  return { phase: state.phase, title, detail: fill(detail, { seconds: String(seconds) }), seconds };
}

/**
 * Apply a raid deadline to a field-action result: an expired clock replaces any result but an extracted
 * success with the deadline's consequence; otherwise the result is returned unchanged.
 *
 * @example
 * clanWarFieldActionDeadlineResultV1(result, clock, action.deadline) // { outcome: "defeat", dishonour: 0, lockdown: false, expired: true }
 */
export function clanWarFieldActionDeadlineResultV1(
  result: ClanWarFieldActionResultV1, state: ClanWarFieldActionDeadlineStateV1 | null | undefined,
  config: ClanWarFieldActionDeadlineConfigV1 | null | undefined,
): ClanWarFieldActionResultV1 {
  if (!config || state?.phase !== "expired" || result.outcome === "victory") return result;
  return { outcome: config.consequence, dishonour: Math.max(result.dishonour, config.dishonour), lockdown: result.lockdown, expired: true };
}

// --- level assembly --------------------------------------------------------

interface BuiltLevel { level: HuntCustomLevelV1; segmentIds: readonly string[] }
const levelCache = new Map<string, BuiltLevel>();
const actionCache = new Map<string, ClanWarFieldActionV1>();
const CACHE_LIMIT = 96;
function remember<T>(cache: Map<string, T>, key: string, value: T): T {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, value);
  return value;
}

function assembleLevel(kind: ClanWarFieldActionKindV1, hostKey: ClanWarFieldActionHostKeyV1, seed: number): BuiltLevel {
  const data = CLAN_WAR_FIELD_ACTION_DATA_V1;
  const kindData = data.kinds[kind];
  const host = data.hosts[hostKey];
  const theme = host.theme;
  const layout = data.layout;
  const missionId = host.missionId as MissionId;
  const random = mulberry32(seed ^ KIND_SALT[kind]);
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length) % items.length];
  const id = `cwfa-${kind}-${hostKey}-${seed.toString(16).padStart(8, "0")}`;

  const approachIds = kindData.slots.map((slot) => pick(slot));
  const arenaId = pick(kindData.arenas);
  const placed: { key: string; segment: Segment; x: number }[] = [];
  let cursor = 0;
  const place = (key: string, segmentId: string) => {
    const segment = data.segments[segmentId];
    placed.push({ key, segment, x: cursor });
    cursor += segment.width;
  };
  place("lead", "lead");
  approachIds.forEach((segmentId, index) => place(`s${index + 1}`, segmentId));
  const arenaX = cursor;
  place("arena", arenaId);
  const arenaWidth = data.segments[arenaId].width;
  const width = cursor + layout.tailWidth;

  const platforms: WorldPlatform[] = [];
  const climbables: WorldClimbable[] = [];
  const hazards: WorldHazard[] = [];
  const covers: CoverNode[] = [];
  const surfaces: TrackSurface[] = [{
    id: `${id}-ground`, x: 0, y: SURFACE_Y, width, height: FLOOR_Y - SURFACE_Y,
    material: theme.ground as SurfaceMaterial, ...theme.groundSurface,
  } as TrackSurface];
  const trapSockets: TrapSocket[] = [];
  let hazardIndex = 0;

  for (const { key, segment, x } of placed) {
    (segment.platforms ?? []).forEach((platform, index) => {
      const built = platform.mat === "built";
      platforms.push({
        id: `${id}-${key}-p${index + 1}`, x: x + platform.x, y: platform.y, width: platform.w,
        height: layout.platformHeight, material: (built ? theme.built : theme.natural) as SurfaceMaterial,
        routeId: "ground", collision: "one-way",
        noiseMultiplier: built ? theme.noiseBuilt : theme.noiseNatural,
        trackPersistence: built ? theme.trackBuilt : theme.trackNatural,
      });
    });
    (segment.climbables ?? []).forEach((climbable, index) => {
      const built = climbable.type === "built";
      climbables.push({
        id: `${id}-${key}-c${index + 1}`, x: x + climbable.x, y: climbable.top,
        width: built ? theme.climbBuiltWidth : theme.climbNaturalWidth, height: FLOOR_Y - climbable.top,
        kind: (built ? theme.climbBuilt : theme.climbNatural) as ClimbableKind, routeId: "ground",
        climbSpeedMultiplier: built ? 1.05 : 0.9, staminaPerSecond: built ? 2 : 4,
        dismounts: climbable.dismounts.map(([dx, dy]) => ({ x: x + dx, y: dy })),
      });
    });
    (segment.covers ?? []).forEach((cover, index) => {
      const onGround = cover.on === undefined;
      // Ground cover drifts a little by seed; rampart cover stays on its platform.
      const jitter = onGround ? Math.round((random() * 2 - 1) * layout.coverJitter) : 0;
      const left = Math.max(x, Math.min(x + segment.width - cover.w, x + cover.x + jitter));
      covers.push({
        id: `${id}-${key}-v${index + 1}`, x: left, y: (cover.on ?? FLOOR_Y) - cover.h, width: cover.w, height: cover.h,
        routeId: "ground", protection: cover.p, approach: cover.approach as CoverNode["approach"], destructible: cover.d,
      });
    });
    (segment.hazards ?? []).forEach((hazard, index) => {
      const preset = theme.hazard;
      hazards.push({
        id: `${id}-${key}-h${index + 1}`, x: x + hazard.x, y: preset.y, width: hazard.w, height: preset.height,
        kind: preset.kind as HazardKind, routeId: "ground", damagePerSecond: preset.damagePerSecond,
        movementMultiplier: preset.movementMultiplier, noisePerSecond: preset.noisePerSecond,
        trackMultiplier: preset.trackMultiplier, revealsCloak: preset.revealsCloak,
        telegraphSeconds: preset.telegraphSeconds,
        // Neighbouring barrages never fire together: each one is offset in the shared period.
        cycle: { periodSeconds: preset.periodSeconds, activeSeconds: preset.activeSeconds,
          phaseSeconds: Math.round(((hazardIndex++ * 0.37 + random() * 0.2) % 1) * preset.periodSeconds * 10) / 10 },
      });
    });
    (segment.surfaces ?? []).forEach((surface, index) => {
      const preset = surface.preset === "slow" ? theme.slowSurface : theme.quietSurface;
      surfaces.push({
        id: `${id}-${key}-f${index + 1}`, x: x + surface.x, y: SURFACE_Y, width: surface.w, height: FLOOR_Y - SURFACE_Y,
        material: (preset.material ?? theme.ground) as SurfaceMaterial,
        footprintPersistenceSeconds: preset.footprintPersistenceSeconds, scentRetention: preset.scentRetention,
        movementMultiplier: preset.movementMultiplier, baseNoise: preset.baseNoise, mudDepth: preset.mudDepth,
      });
    });
    (segment.traps ?? []).forEach((trap, index) => {
      trapSockets.push({
        id: `${id}-${key}-t${index + 1}`, x: x + trap.x, y: (trap.on ?? FLOOR_Y) - layout.trapDrop, routeId: "ground",
        allowed: ["snare", "audio-decoy", "netgun"], facing: 1, concealment: kind === "stealth" ? 0.9 : 0.7,
      });
    });
  }

  // The runtime hangs every second scan signature in the air at y 395
  // (HuntCanvas createInitialState): give each one a perch unless a platform is already there.
  const scanCount = Math.max(1, kindData.objectives.find((objective) => objective.kind === "scan")?.count ?? 3);
  for (let index = 1; index < scanCount; index += 2) {
    const nodeX = width * 0.11 + (width * 0.26) * (index / (scanCount - 1));
    const perch = layout.scanPerch;
    const left = Math.max(0, Math.round(nodeX - perch.width / 2));
    const crowded = platforms.some((platform) => platform.x < left + perch.width + perch.clearance &&
      platform.x + platform.width > left - perch.clearance && Math.abs(platform.y - perch.y) < 150);
    if (!crowded) {
      platforms.push({
        id: `${id}-perch-${index}`, x: left, y: perch.y, width: perch.width, height: layout.platformHeight,
        material: theme.natural as SurfaceMaterial, routeId: "ground", collision: "one-way",
        noiseMultiplier: theme.noiseNatural, trackPersistence: theme.trackNatural,
      });
    }
  }

  const waypointIds = [
    ...platforms.filter((_, index) => index % 2 === 0).map((platform) => platform.id),
    ...climbables.map((climbable) => climbable.id),
    ...covers.filter((_, index) => index % 3 === 0).map((cover) => cover.id),
  ];
  const route: AlternativeRoute = {
    id: "ground", label: kindData.routeLabel, startX: 0, endX: width, waypointIds,
    requirements: kindData.routeRequirements as RouteRequirement[],
    advantages: kindData.routeAdvantages as AlternativeRoute["advantages"][number][],
    risk: kindData.routeRisk as 1 | 2 | 3,
  };
  const arenaTop = Math.min(300, ...platforms.filter((platform) => platform.x >= arenaX).map((platform) => platform.y - 130));
  const world: WorldBlueprint = {
    missionId, biome: MISSION_BY_ID[missionId].biome, width, height: WORLD_HEIGHT, floorY: FLOOR_Y,
    spawn: { x: layout.spawnX, y: FLOOR_Y },
    extraction: { x: width - layout.extractionInset, y: FLOOR_Y },
    bossArena: { x: arenaX, y: Math.max(120, arenaTop), width: arenaWidth, height: FLOOR_Y - Math.max(120, arenaTop) },
    wind: { ...worldBlueprintFor(missionId).wind, seed: (seed ^ 0x5f3759df) >>> 0 },
    platforms, climbables, hazards, covers, surfaces, routes: [route], trapSockets,
  };
  return { level: { id, world }, segmentIds: [...approachIds, arenaId] };
}

function hostExpectations(kind: ClanWarFieldActionKindV1, missionId: MissionId) {
  const objectives = CLAN_WAR_FIELD_ACTION_DATA_V1.kinds[kind].objectives;
  return { missionId, recoverCount: objectives.find((objective) => objective.kind === "recover")?.count ?? 0, checkpointCount: 4 };
}

/** Deterministic, validated level for (kind, host, seed); the same object is returned on every call. */
function levelFor(kind: ClanWarFieldActionKindV1, hostKey: ClanWarFieldActionHostKeyV1, seed: number): BuiltLevel {
  const key = `${kind}|${hostKey}|${seed}`;
  const cached = levelCache.get(key);
  if (cached) return cached;
  const missionId = CLAN_WAR_FIELD_ACTION_DATA_V1.hosts[hostKey].missionId as MissionId;
  // The authored segments are sized so the first draw validates; the bounded
  // re-draw only exists so a future data edit degrades to another layout, not a crash.
  let lastErrors: readonly string[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const built = assembleLevel(kind, hostKey, (seed + Math.imul(attempt, 0x9e3779b1)) >>> 0);
    lastErrors = validateHuntCustomLevelV1(built.level, hostExpectations(kind, missionId));
    if (lastErrors.length === 0) {
      const level = attempt === 0 ? built : { ...built, level: { ...built.level } };
      return remember(levelCache, key, level);
    }
  }
  throw new RangeError(`clan war field action ${key} cannot be hosted: ${lastErrors.join("; ")}`);
}

// --- mission ---------------------------------------------------------------

/**
 * Build the mission, the hosted level and the briefing of one field action.
 * Deterministic for equal input; `level` keeps one object identity per
 * (kind, host, seed) and always passes `validateHuntCustomLevelV1`.
 * Throws RangeError only if the data file was edited into an unhostable state.
 *
 * @example
 * const action = createClanWarFieldActionV1({ kind: "front", seed: 12, enemyClanName: "Vaelk", regionName: "Plaine de Sel" });
 * action.level === createClanWarFieldActionV1({ kind: "front", seed: 12, enemyClanName: "Vaelk", regionName: "Plaine de Sel" }).level // true
 */
export function createClanWarFieldActionV1(input: ClanWarFieldActionInputV1): ClanWarFieldActionV1 {
  const data = CLAN_WAR_FIELD_ACTION_DATA_V1;
  const kind: ClanWarFieldActionKindV1 = CLAN_WAR_FIELD_ACTION_KINDS_V1.includes(input.kind) ? input.kind : "assault";
  const seed = foldSeed(input.seed);
  const hostKey = clanWarFieldActionHostForBiomeV1(input.biome);
  const clan = cleanName(input.enemyClanName, "rival");
  const region = cleanName(input.regionName, "du secteur");
  const threatTable = data.kinds[kind].deadline?.secondsByThreat ?? [];
  const threatIndex = Number.isFinite(input.threat) ? Math.max(0, Math.min(threatTable.length - 1, Math.floor(input.threat as number) - 1)) : 0;
  const cacheKey = JSON.stringify([kind, hostKey, seed, clan, region, threatIndex]);
  const cached = actionCache.get(cacheKey);
  if (cached) return cached;

  const kindData = data.kinds[kind];
  const host = data.hosts[hostKey];
  const template = MISSION_BY_ID[host.missionId as MissionId];
  const { level, segmentIds } = levelFor(kind, hostKey, seed);
  const names = mulberry32(seed ^ KIND_SALT[kind] ^ 0x7f4a7c15);
  const properName = data.bossNames[Math.floor(names() * data.bossNames.length) % data.bossNames.length];
  const bossName = `${kindData.bossRank} ${properName}`;
  // In running text the rank takes its article and lower case: "affronte le capitaine de guerre Dra'keth".
  const bossRef = `${kindData.bossArticle}${kindData.bossRank.charAt(0).toLowerCase()}${kindData.bossRank.slice(1)} ${properName}`;
  const values = { clan, region, boss: bossName, bossRef, extract: host.extractNote };
  const bossTitle = fill(kindData.bossTitle, values);

  // Keep the host's objective id for a kind it already has: the runtime and its honour rules know those ids.
  const objectives: MissionObjectiveDefinition[] = kindData.objectives.map((objective) => ({
    id: template.objectives.find((entry) => entry.kind === objective.kind)?.id ?? `field-${objective.kind}`,
    label: fill(objective.label, values), description: fill(objective.description, values),
    kind: objective.kind as ObjectiveKind, required: true, targetCount: objective.count, honorBonus: 0,
  }));
  const objectiveId = (objectiveKind: string | null) => objectives.find((objective) => objective.kind === objectiveKind)?.id ?? null;
  const enemyWaves: EnemyWaveDefinition[] = kindData.waves.map((wave) => {
    const role = host.roles[wave.role];
    return {
      id: `field-${kind}-${wave.id}`, trigger: wave.trigger as EnemyWaveDefinition["trigger"],
      triggerId: wave.trigger === "objective" ? objectiveId(wave.objective) : null,
      archetype: role.archetype as EnemyArchetype, count: wave.count,
      health: Math.round(role.health * wave.healthScale), damage: Math.round(role.damage * wave.damageScale),
      moveSpeed: Math.round(role.moveSpeed * wave.speedScale), threatLevel: role.threatLevel as 1 | 2 | 3,
      spawnDelaySeconds: wave.delay,
    };
  });
  const hasRecover = objectives.some((objective) => objective.kind === "recover");
  const title = fill(kindData.title, values);
  const mission: MissionDefinition = {
    ...template,
    title, subtitle: fill(kindData.subtitle, values), planetName: `Guerre de clan · ${region}`,
    targetName: bossName, briefing: fill(kindData.briefing, values),
    debrief: { success: fill(kindData.success, values), failureHint: fill(kindData.failureHint, values), nextLead: null },
    threatLevel: kindData.threatLevel as 1 | 2 | 3 | 4, prerequisiteMissionId: null, parTimeSeconds: kindData.parTimeSeconds,
    baseRewards: { ...template.baseRewards, honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    objectives,
    // A war mandate grants no campaign honour; a rule about an objective this kind lacks is dropped.
    honorRules: template.honorRules
      .filter((rule) => hasRecover || rule.condition !== "recover-objective-complete")
      .map((rule) => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves,
    boss: { ...template.boss, name: bossName, title: bossTitle, maxHealth: Math.round(template.boss.maxHealth * kindData.bossHealthScale) },
    trophy: { ...template.trophy, name: `Insigne de ${bossName}`, targetName: bossName,
      description: `Preuve du mandat mené à ${region} contre le clan ${clan}.` },
  };
  const briefing: ClanWarFieldActionBriefingV1 = {
    kind, kicker: kindData.kicker, title, subtitle: mission.subtitle, summary: mission.briefing,
    objectives: objectives.map((objective) => ({ kind: objective.kind, label: objective.label,
      description: objective.description, targetCount: objective.targetCount })),
    routeHint: kindData.routeHint, terrainLabel: host.terrainLabel, bossName, bossTitle,
    parTimeSeconds: kindData.parTimeSeconds, threatLevel: kindData.threatLevel,
    enemyCount: enemyWaves.reduce((total, wave) => total + wave.count, 0),
    success: mission.debrief.success, failureHint: mission.debrief.failureHint,
    launchLabel: kindData.launchLabel ?? "Mener soi-même · insertion",
  };
  const alarmTexts = kindData.alarm?.texts;
  const alarm: ClanWarFieldActionAlarmConfigV1 | null = kindData.alarm && alarmTexts ? {
    ...kindData.alarm,
    // `{seconds}` is unknown here and stays for clanWarFieldActionAlarmHudV1 to fill.
    texts: Object.fromEntries(ALARM_TEXT_KEYS.map((key) => [key, fill(alarmTexts[key], values)])) as ClanWarFieldActionAlarmConfigV1["texts"],
  } : null;
  const deadlineData = kindData.deadline;
  const deadline: ClanWarFieldActionDeadlineConfigV1 | null = deadlineData ? {
    seconds: deadlineData.secondsByThreat[threatIndex], warningSeconds: deadlineData.warningSeconds,
    consequence: deadlineData.consequence, dishonour: deadlineData.dishonour, sound: deadlineData.sound,
    // `{seconds}` stays for clanWarFieldActionDeadlineHudV1 to fill.
    texts: Object.fromEntries(DEADLINE_TEXT_KEYS.map((key) => [key, fill(deadlineData.texts[key], values)])) as ClanWarFieldActionDeadlineConfigV1["texts"],
  } : null;
  return remember(actionCache, cacheKey, { mission, level, briefing, hostKey, segmentIds, alarm, deadline });
}
