/**
 * The Isles V1 · host of the Bible suite (phase 2a, 13 December 2026).
 *
 * One pure aggregator over the twelve modules of the suite (rewards, trials, events, radio, rival hunters, Thar-Kesh,
 * world adapter and zone points, interiors, Grayhaven ruins, settings, onboarding, siege of Ironhook, island missions), so
 * that IslesModeV1.tsx needs only a few hooks:
 *
 * - load:   `createIslesBibleSuiteV1(profile.bibleSuiteV1, {worldSeed, zones, legacy})` (missing field = an older save);
 * - world:  `prepareIslesBibleSuiteWorldV1(...)` once, where the Bible world is built;
 * - frame:  `stepIslesBibleSuiteV1(state, input)` after stepIslesBibleRuntimeV1, with one plain input object;
 *           the single output `IslesBibleSuiteOutV1` says what to add, show, spawn and draw;
 * - save:   `profile.bibleSuiteV1 = islesBibleSuiteSaveV1(state)` (compact: empty parts are omitted);
 * - panels: lair (services, upgrade), Mara's market, settings, trial list, island missions.
 *
 * Throttles: rivals at about 4 Hz, Thar-Kesh, zone points, legendaries and decor at 1 Hz, events once per game hour; the
 * rest every frame. Everything random comes from the world seed. Children (`lyceen`, `enfant`) are never spawned as
 * targets, never prey, never hosts.
 */
import bossesJson from "../data/islesBossesV1.json";
import type {IslesArchipelagoSourceV1} from "./islesArchipelagoGenV1";
import type {IslesBibleInfraV1} from "./islesBibleWorldInfraV1";
import {islesBibleAnchorV1, type IslesBibleWorldV1} from "./islesBibleWorldZonesV1";
import type {IslesBossesRulesV1, IslesBossInputV1} from "./islesBossV1";
import type {IslesHunterLairV1} from "./islesHunterTravelV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";
import {
  addIslesSuiteMaterialsV1, applyIslesSuiteKillsV1, applyIslesSuiteRewardV1, canUpgradeIslesSuiteLairV1,
  islesSuiteLairLevelV1, islesSuiteLairServicesV1, islesSuiteRewardsEmptyV1, islesSuiteShipDestinationsV1,
  normalizeIslesSuiteRewardsV1, openIslesSuiteLairV1, upgradeIslesSuiteLairV1, type IslesSuiteKillV1, type IslesSuiteLairServiceV1,
  type IslesSuiteMaterialsV1, type IslesSuiteRewardsStateV1,
} from "./islesBibleSuiteRewardsV1";
import {
  ISLES_SUITE_TRIALS_V1, createIslesSuiteRunV1, createIslesSuiteTrialsSaveV1, islesSuiteTrialAbandonV1, islesSuiteTrialInWindowV1,
  islesSuiteTrialMedalTimesV1, islesSuiteTrialOpenV1, islesSuiteTrialRingsV1, islesSuiteTrialStartV1, islesSuiteTrialStepV1,
  islesSuiteTrialUnlockedV1, islesSuiteTrialsNewlyUnlockedV1, type IslesSuiteMedalV1, type IslesSuiteRingPointV1, type IslesSuiteRunV1,
  type IslesSuiteTrialsSaveV1,
} from "./islesBibleSuiteTrialsV1";
import {
  ISLES_SUITE_EVENTS_V1, islesSuiteActiveEventsV1, islesSuiteEventResolveV1, islesSuiteEventsLogV1,
  islesSuiteEventTargetableV1, type IslesSuiteActiveEventV1,
} from "./islesBibleSuiteEventsV1";
import {ISLES_SUITE_RADIO_V1, createIslesSuiteRadioV1, islesSuiteRadioCueV1, islesSuiteRadioEventTopicV1, type IslesSuiteRadioCueV1,
  type IslesSuiteRadioLineV1, type IslesSuiteRadioStateV1} from "./islesBibleSuiteRadioV1";
import {
  ISLES_SUITE_HUNTERS_RULES_V1, createIslesSuiteRivalsV1, islesSuiteRivalsSaveV1, islesSuiteTharBossRulesV1, islesSuiteTharSaveV1,
  islesSuiteTharViewV1, normalizeIslesSuiteRivalsV1, normalizeIslesSuiteTharV1, stepIslesSuiteRivalsV1, stepIslesSuiteTharFightV1,
  stepIslesSuiteTharV1, withdrawIslesSuiteTharV1, type IslesSuitePreyV1, type IslesSuiteRivalViewV1, type IslesSuiteRivalsStateV1,
  type IslesSuiteTharEventV1, type IslesSuiteTharStateV1, type IslesSuiteZoneV1,
} from "./islesBibleSuiteHuntersV1";
import {
  createIslesSuitePointStateV1, islesSuitePointStateSaveV1, islesSuiteRoutesV1, islesSuiteWorldFrameV1, islesSuiteWorldPrepareV1,
  islesSuiteZonePointsStepV1, islesSuiteZonePointsV1, type IslesSuitePointStateV1, type IslesSuiteRouteLinkV1, type IslesSuiteRouteV1,
  type IslesSuiteWorldFrameV1, type IslesSuiteWorldPreparedV1, type IslesSuiteZonePointV1,
} from "./islesBibleSuiteWorldV1";
import {ISLES_SUITE_INTERIORS_V1, islesSuiteInteriorPlaceV1} from "./islesBibleSuiteInteriorsV1";
import {
  ISLES_SUITE_GRAYHAVEN_RULES_V1, islesSuiteGrayhavenBarksV1, islesSuiteGrayhavenJudgementViewV1,
  islesSuiteGrayhavenMarketV1, islesSuiteGrayhavenOpenV1, islesSuiteGrayhavenPickBarkV1, islesSuiteGrayhavenToSaveV1, islesSuiteGrayhavenTradeV1,
  normalizeIslesSuiteGrayhavenSaveV1, stepIslesSuiteGrayhavenV1, type IslesSuiteGrayhavenJudgementViewV1, type IslesSuiteGrayhavenOfferViewV1,
  type IslesSuiteGrayhavenRewardV1, type IslesSuiteGrayhavenStateV1, type IslesSuiteGrayhavenStoryV1,
} from "./islesBibleSuiteGrayhavenV1";
import {createIslesSuiteSettingsV1, normalizeIslesSuiteSettingsV1, serializeIslesSuiteSettingsV1, type IslesDifficultyIdV1,
  type IslesSuiteSettingsV1} from "./islesBibleSuiteSettingsV1";
import {createIslesOnboardingV1, normalizeIslesOnboardingV1, serializeIslesOnboardingV1, stepIslesOnboardingV1, type IslesOnboardingEventV1,
  type IslesOnboardingSnapshotV1, type IslesOnboardingStateV1} from "./islesBibleSuiteOnboardingV1";
import {ISLES_SUITE_SIEGE_RULES_V1, createIslesSuiteSiegeV1, islesSuiteCaporalSpawnV1, islesSuiteSiegeLoadV1, islesSuiteSiegeSaveV1,
  stepIslesSuiteSiegeV1, type IslesSuiteSiegeEventV1, type IslesSuiteSiegeRoleV1, type IslesSuiteSiegeSaveV1,
  type IslesSuiteSiegeStateV1} from "./islesBibleSuiteSiegeV1";
import {
  ISLES_SUITE_ISLANDS_RULES_V1, islesSuiteBountiesOpenV1, islesSuiteLegendarySpawnsV1, islesSuiteLegendaryTrophyV1,
  islesSuiteMissionAvailableV1, islesSuiteMissionEventV1, islesSuiteMissionObjectiveTextV1, islesSuiteMissionStartV1,
  islesSuiteMissionsForIslandV1, islesSuiteNihonOpenV1, type IslesSuiteBountyV1, type IslesSuiteMissionEventV1,
  type IslesSuiteMissionProgressV1, type IslesSuiteMissionV1, type IslesSuiteRewardV1 as IslesSuiteIslandRewardV1,
} from "./islesBibleSuiteIslandsV1";

// ------------------------------------------------------------------------------------------------------------- tuning

/** Rates and ids of the host itself (everything else lives in each module's rules). */
export const ISLES_BIBLE_SUITE_HOST_V1 = Object.freeze({
  rivalsHz: 4, slowHz: 1,
  /** Types never spawned as a target, never handed to a module as prey (children). */
  neverTargets: Object.freeze(["lyceen", "enfant"]) as readonly string[],
  /** The old siege mission replaced by the stage machine of the suite. */
  oldSiegeMission: "I-SG-01",
  /** Flags set by a save that had won the old siege. */
  oldSiegeFlags: Object.freeze(["siege-ironhook-done", "caporal-awake", "ironhook-relics-all"]) as readonly string[],
  /** Flag set once Nihon opens (the note is shown once). */
  nihonFlag: "nihon-open",
  /** Metres around a trial's first ring where it can be started with G. */
  trialStartMeters: 6,
  /** Metres around an event zone where its participants are placed. */
  eventSpreadMeters: 24,
});

const NEVER = (type: string) => ISLES_BIBLE_SUITE_HOST_V1.neverTargets.includes(type);
const HUNTERS = ISLES_SUITE_HUNTERS_RULES_V1;
const THAR_BOSS_RULES: IslesBossesRulesV1 = islesSuiteTharBossRulesV1(bossesJson as unknown as IslesBossesRulesV1, HUNTERS.thar);

// -------------------------------------------------------------------------------------------------------------- state

/** The island missions, flags and items of section G. */
export interface IslesBibleSuiteIslandsStateV1 {
  missions: Record<string, "done">;
  flags: string[];
  /** Legendaries, bounties and Le Caporal taken. */
  taken: string[];
  items: string[];
  /** The mission under way (not saved: it restarts). */
  active: IslesSuiteMissionProgressV1 | null;
}

/**
 * Whether people really detected the hunter this frame (recette R4, 13 December 2026): a person gave the alarm after
 * watching him (`report`, islesPeopleV1) or fired at him (`shot` without a secondary `targetId`). The ambient alert of
 * an island (the ARGOS cordon keeps Ironhook at 5) is not a detection, so `spotted` is fed from these events only.
 */
export function islesBibleSuiteSpottedV1(events: readonly {type: string; targetId?: string}[]): boolean {
  return events.some(e => e.type === "report" || e.type === "shot" && !e.targetId);
}

/** Everything the suite holds for one world. Transient parts (run, events, radio line, caches) are not saved. */
export interface IslesBibleSuiteStateV1 {
  v: 1;
  seed: number;
  rewards: IslesSuiteRewardsStateV1;
  trials: IslesSuiteTrialsSaveV1;
  run: IslesSuiteRunV1;
  runRings: IslesSuiteRingPointV1[] | null;
  /** Resolved rings of each course (the world does not move), filled the first time a course is resolved. Not saved. */
  trialRings: Record<string, IslesSuiteRingPointV1[]>;
  events: IslesSuiteActiveEventV1[];
  /** Game hour of the last events draw (-1: never). */
  eventsHour: number;
  /** In a room, a guest's events are the host's (islesBibleSuiteRoomV1): set by its snapshot, read instead of the draw. */
  roomEvents?: IslesSuiteActiveEventV1[] | null;
  /** Events already settled (`id@from`), so a reload never pays twice. Saved. */
  eventsDone: string[];
  /** Kills by type and rescues during each event under way (`id@from`). */
  eventTally: Record<string, {killed: Record<string, number>; rescued: number}>;
  radio: IslesSuiteRadioStateV1;
  radioLine: IslesSuiteRadioLineV1 | null;
  rivals: IslesSuiteRivalsStateV1;
  rivalsView: IslesSuiteRivalViewV1[];
  thar: IslesSuiteTharStateV1;
  points: IslesSuitePointStateV1;
  grayhaven: IslesSuiteGrayhavenStateV1;
  grayDecor: IslesSuiteGrayhavenJudgementViewV1 | null;
  settings: IslesSuiteSettingsV1;
  onboarding: IslesOnboardingStateV1;
  siege: IslesSuiteSiegeStateV1 | null;
  islands: IslesBibleSuiteIslandsStateV1;
  /** Ids of suite things the world holds now (legendaries, Le Caporal, event participants), for despawns. */
  present: string[];
  /** Islands seen at the last unlock check. */
  visitedSeen: number;
  /** Accumulated seconds for the throttled systems. */
  acc: {rivals: number; slow: number};
  lastFrame: IslesSuiteWorldFrameV1 | null;
  /** Zone centres given at load (rivals, Thar-Kesh); not saved. */
  zones: IslesSuiteZoneV1[];
}

/** What the profile keeps (`bibleSuiteV1`). Every part is optional; a part equal to its default is omitted. */
export interface IslesBibleSuiteSaveV1 {
  v: 1;
  rewards?: IslesSuiteRewardsStateV1;
  trials?: IslesSuiteTrialsSaveV1;
  eventsDone?: string[];
  rivals?: ReturnType<typeof islesSuiteRivalsSaveV1>;
  thar?: ReturnType<typeof islesSuiteTharSaveV1>;
  points?: IslesSuitePointStateV1;
  grayhaven?: IslesSuiteGrayhavenStateV1;
  settings?: Record<string, unknown>;
  onboarding?: Record<string, unknown>;
  siege?: IslesSuiteSiegeSaveV1;
  missions?: Record<string, "done">;
  flags?: string[];
  taken?: string[];
  items?: string[];
}

/** Context of a load. */
export interface IslesBibleSuiteContextV1 {
  worldSeed: number;
  /** Zone centres of the archipelago (rivals and Thar-Kesh); see `islesBibleSuiteZonesV1`. */
  zones: IslesSuiteZoneV1[];
  /** What an older profile already holds: its reputation level (1 to 10) and missions done. */
  legacy?: {reputation: number; missionsDone: Readonly<Record<string, string>>};
  /** Difficulty chosen on the creation screen of a new world (Hardcore is only offered there). */
  difficulty?: IslesDifficultyIdV1;
  /** Hunters in the room (siege scaling). */
  hunters?: number;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): string[] => Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === "string" && s.length > 0))] : [];
const doneMap = (v: unknown): Record<string, "done"> => {
  const out: Record<string, "done"> = {};
  if (isRecord(v)) for (const [k, s] of Object.entries(v)) if (s === "done") out[k] = "done";
  return out;
};

/** Whether a profile without the field had already played The Isles (reputation above 1 or any mission done). */
export function islesBibleSuiteVeteranV1(legacy: IslesBibleSuiteContextV1["legacy"]): boolean {
  return !!legacy && (legacy.reputation > 1 || Object.values(legacy.missionsDone).some(s => s === "done"));
}

/** The suite always replaces the old siege (I-SG-01): the mode drops it from its mission list. */
export function islesBibleSuiteSuppressOldSiegeV1(): boolean { return true; }

/** A mission list without the old siege (pass `missionRules.list` or any `{id}` list). */
export function islesBibleSuiteFilterOldSiegeV1<T extends {id: string}>(list: readonly T[]): T[] {
  return list.filter(item => item.id !== ISLES_BIBLE_SUITE_HOST_V1.oldSiegeMission);
}

/** The siege save of a won siege (every relic), used for the migration of the old siege. */
function wonSiegeSave(caporalTaken: boolean): IslesSuiteSiegeSaveV1 {
  const relics = ISLES_SUITE_SIEGE_RULES_V1.stages.find(s => s.id === "labo")?.relics?.map(r => r.id) ?? [];
  return {stage: ISLES_SUITE_SIEGE_RULES_V1.stages.length - 1, won: true, relics, caporalTaken, spotted: false};
}

function normalizeSiegeSave(raw: unknown): IslesSuiteSiegeSaveV1 | null {
  if (!isRecord(raw)) return null;
  const stage = typeof raw.stage === "number" && Number.isFinite(raw.stage) ? Math.max(0, Math.floor(raw.stage)) : 0;
  return {stage, won: raw.won === true, relics: strings(raw.relics), caporalTaken: raw.caporalTaken === true, spotted: raw.spotted === true};
}

/**
 * The suite of a world. `saved` is `profile.bibleSuiteV1` (missing: an older save, or a new world). A missing field reads
 * the legacy context: a veteran skips the guided hunt, and a save where I-SG-01 is done gets the siege won.
 */
export function createIslesBibleSuiteV1(saved: unknown, ctx: IslesBibleSuiteContextV1): IslesBibleSuiteStateV1 {
  const seed = Number.isFinite(ctx.worldSeed) ? ctx.worldSeed | 0 : 0;
  const s = isRecord(saved) ? saved : null;
  const trialsRaw = s && isRecord(s.trials) ? s.trials : null;
  const trials: IslesSuiteTrialsSaveV1 = trialsRaw ? normalizeTrials(trialsRaw) : createIslesSuiteTrialsSaveV1();
  const legacyDone = ctx.legacy?.missionsDone ?? {};
  const islands: IslesBibleSuiteIslandsStateV1 = {missions: doneMap(s?.missions), flags: strings(s?.flags), taken: strings(s?.taken), items: strings(s?.items), active: null};
  let siegeSave = normalizeSiegeSave(s?.siege);
  // Migration: the old siege won → the new siege won, with its flags.
  if (legacyDone[ISLES_BIBLE_SUITE_HOST_V1.oldSiegeMission] === "done" && !siegeSave?.won) {
    siegeSave = wonSiegeSave(siegeSave?.caporalTaken ?? islands.taken.includes(ISLES_SUITE_SIEGE_RULES_V1.caporal.id));
    for (const flag of ISLES_BIBLE_SUITE_HOST_V1.oldSiegeFlags) if (!islands.flags.includes(flag)) islands.flags.push(flag);
  }
  if (siegeSave?.caporalTaken && !islands.taken.includes(ISLES_SUITE_SIEGE_RULES_V1.caporal.id)) islands.taken.push(ISLES_SUITE_SIEGE_RULES_V1.caporal.id);
  const siege = siegeSave ? islesSuiteSiegeLoadV1(ISLES_SUITE_SIEGE_RULES_V1, siegeSave, {hunters: ctx.hunters ?? 1, flags: islands.flags}) : null;
  const settings = s && s.settings !== undefined ? normalizeIslesSuiteSettingsV1(s.settings) : createIslesSuiteSettingsV1(ctx.difficulty ?? "normal");
  const onboarding = s ? (s.onboarding !== undefined ? normalizeIslesOnboardingV1(s.onboarding) : createIslesOnboardingV1())
    : createIslesOnboardingV1({veteran: islesBibleSuiteVeteranV1(ctx.legacy)});
  return {
    v: 1, seed,
    rewards: normalizeIslesSuiteRewardsV1(s?.rewards),
    trials, run: createIslesSuiteRunV1(), runRings: null, trialRings: {},
    events: [], eventsHour: -1, eventsDone: strings(s?.eventsDone), eventTally: {},
    radio: createIslesSuiteRadioV1(), radioLine: null,
    rivals: normalizeIslesSuiteRivalsV1(s?.rivals, HUNTERS.rivals, seed, ctx.zones), rivalsView: [],
    thar: normalizeIslesSuiteTharV1(s?.thar, HUNTERS.thar, seed),
    points: createIslesSuitePointStateV1(isRecord(s?.points) ? s.points as Partial<IslesSuitePointStateV1> : null),
    grayhaven: normalizeIslesSuiteGrayhavenSaveV1(s?.grayhaven), grayDecor: null,
    settings, onboarding, siege, islands, present: [], visitedSeen: -1, acc: {rivals: 0, slow: -1}, lastFrame: null, zones: ctx.zones,
  };
}

function normalizeTrials(raw: Record<string, unknown>): IslesSuiteTrialsSaveV1 {
  const known = new Set(ISLES_SUITE_TRIALS_V1.trials.map(t => t.id)), medalsOk = ["or", "argent", "bronze"];
  const best: Record<string, number> = {}, medals: Record<string, IslesSuiteMedalV1[]> = {};
  if (isRecord(raw.best)) for (const [k, n] of Object.entries(raw.best)) if (known.has(k) && typeof n === "number" && Number.isFinite(n) && n > 0) best[k] = n;
  if (isRecord(raw.medals)) for (const [k, list] of Object.entries(raw.medals)) if (known.has(k)) {
    const ok = strings(list).filter(m => medalsOk.includes(m)) as IslesSuiteMedalV1[];
    if (ok.length) medals[k] = ok;
  }
  return {unlocked: strings(raw.unlocked).filter(id => known.has(id)), best, medals};
}

/** Same as `createIslesBibleSuiteV1`, for symmetry with the other modules. */
export const normalizeIslesBibleSuiteV1 = createIslesBibleSuiteV1;

/** The compact save of the suite (`profile.bibleSuiteV1`): always `{v: 1}` plus the parts that differ from their default. */
export function islesBibleSuiteSaveV1(state: IslesBibleSuiteStateV1): IslesBibleSuiteSaveV1 {
  const out: IslesBibleSuiteSaveV1 = {v: 1};
  if (!islesSuiteRewardsEmptyV1(state.rewards)) out.rewards = JSON.parse(JSON.stringify(state.rewards)) as IslesSuiteRewardsStateV1;
  const t = state.trials;
  if (t.unlocked.length || Object.keys(t.best).length || Object.keys(t.medals).length) out.trials = JSON.parse(JSON.stringify(t)) as IslesSuiteTrialsSaveV1;
  if (state.eventsDone.length) out.eventsDone = state.eventsDone.slice(-200);
  const rivals = islesSuiteRivalsSaveV1(state.rivals);
  if (rivals.rivals.length && JSON.stringify(rivals) !== JSON.stringify(islesSuiteRivalsSaveV1(createIslesSuiteRivalsV1(HUNTERS.rivals, state.seed, state.zones)))) out.rivals = rivals;
  if (state.thar.status !== "dormant") out.thar = islesSuiteTharSaveV1(state.thar);
  const points = islesSuitePointStateSaveV1(state.points);
  if (points) out.points = points;
  const gray = islesSuiteGrayhavenToSaveV1(state.grayhaven);
  if (gray) out.grayhaven = gray;
  const settings = serializeIslesSuiteSettingsV1(state.settings);
  if (JSON.stringify(settings) !== JSON.stringify(serializeIslesSuiteSettingsV1(createIslesSuiteSettingsV1()))) out.settings = settings;
  const onboarding = serializeIslesOnboardingV1(state.onboarding);
  if (JSON.stringify(onboarding) !== JSON.stringify(serializeIslesOnboardingV1(createIslesOnboardingV1()))) out.onboarding = onboarding;
  const caporalTaken = state.islands.taken.includes(ISLES_SUITE_SIEGE_RULES_V1.caporal.id);
  const siege = islesSuiteSiegeSaveV1(state.siege, caporalTaken);
  if (siege) out.siege = siege;
  if (Object.keys(state.islands.missions).length) out.missions = {...state.islands.missions};
  if (state.islands.flags.length) out.flags = [...state.islands.flags];
  if (state.islands.taken.length) out.taken = [...state.islands.taken];
  if (state.islands.items.length) out.items = [...state.islands.items];
  return out;
}

// -------------------------------------------------------------------------------------------------------------- world

/** The world parts read once at load (draw lists, zone points, the places to append to the underground registry). */
export interface IslesBibleSuiteWorldV1 {
  prepared: IslesSuiteWorldPreparedV1;
  infra: IslesBibleInfraV1;
  routes: IslesSuiteRouteV1[];
  points: IslesSuiteZonePointV1[];
  lairByZone: Record<string, string>;
  /** Places to append to the underground registry: the infra file's new places and one per suite interior. */
  underground: IslesUndergroundPlaceV1[];
}

/** Zone centres for the rival hunters and Thar-Kesh, from the Bible world (radius in metres, 120 by default). */
export function islesBibleSuiteZonesV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, radius = 120): IslesSuiteZoneV1[] {
  const out: IslesSuiteZoneV1[] = [];
  for (const id of Object.keys(world.zones)) {
    const a = islesBibleAnchorV1(source, world, id);
    if (a) out.push({id, island: a.island, x: a.x, z: a.z, radius});
  }
  return out;
}

/** Load time: prepares the infra draw lists, the road traces, the zone points and the interiors. */
export function prepareIslesBibleSuiteWorldV1(input: {source: IslesArchipelagoSourceV1; world: Pick<IslesBibleWorldV1, "zones">; infra: IslesBibleInfraV1;
  links: IslesSuiteRouteLinkV1[]; seed: number; lairs: readonly {id: string; zone: string}[]; heightAt?: (x: number, z: number) => number}): IslesBibleSuiteWorldV1 {
  const prepared = islesSuiteWorldPrepareV1(input.source, input.world, input.infra);
  const interiors = ISLES_SUITE_INTERIORS_V1.map(i => islesSuiteInteriorPlaceV1(i)).filter((p): p is IslesUndergroundPlaceV1 => !!p);
  return {prepared, infra: input.infra, routes: islesSuiteRoutesV1(input.infra, input.links, input.seed, input.heightAt),
    points: islesSuiteZonePointsV1(input.source, input.world), lairByZone: Object.fromEntries(input.lairs.map(l => [l.zone, l.id])),
    underground: [...prepared.underground, ...interiors]};
}

// --------------------------------------------------------------------------------------------------------------- step

/** A kill of this frame, as the mode records it for the Bible runtime (IslesBibleKillV1 fits). */
export interface IslesBibleSuiteKillV1 extends IslesSuiteKillV1 { x: number; z: number; honor?: number }

/** The reward part of the Bible runtime's effects (IslesBibleEffectsV1 fits). */
export interface IslesBibleSuiteEffectsInV1 { fragments?: number; components?: number; lairs?: readonly string[]; trials?: readonly string[]; revealMap?: readonly string[] }

/** What the mode tells the suite each frame. Optional fields default to "nothing happened". */
export interface IslesBibleSuiteInputV1 {
  dt: number;
  /** Game seconds of the world clock. */
  nowSeconds: number;
  /** Game hours since the world began (worldHour()), and the hour of the day 0..24. */
  worldHours: number;
  hour: number;
  night: boolean;
  weather: string | null;
  /** Weather of another island (defaults to `weather`). */
  weatherOf?: (island: string) => string;
  /** Alert level 0..3 of each island (the hunter's island usually; others 0). */
  alertOf: (island: string) => number;
  island: string | null;
  /** Zone (Bible id) the hunter stands in, if known (missions `reach`/`hold`). */
  zone?: string | null;
  inside?: string | null;
  zoneAt: (zoneId: string) => {x: number; z: number} | null;
  /** Height of the surface a hunter stands on (roof of a building, else ground); trial rings sit `h` above it. 0 when omitted. */
  surfaceAt?: (x: number, z: number) => number;
  placeAt?: (placeId: string) => {x: number; z: number} | null;
  hunter: {x: number; y: number; z: number; grounded: boolean; cloaked: boolean; health: number};
  honor: number;
  badBlood: boolean;
  reputation: number;
  /** Islands the hunter set foot on, lairs discovered by walking, islands opened (progress). */
  visited: readonly string[];
  discoveredLairs: readonly string[];
  openIslands: readonly string[];
  /** Missions done of the profile and story flags (Bible runtime + Grayhaven campaign); the sentence of Vash'Tar. */
  missionsDone: Readonly<Record<string, string>>;
  storyFlags: readonly string[];
  graySentence?: "erase" | "keep" | null;
  /** Traces of 2003 read in the Grayhaven campaign (gray.traces); trace 20 lets the drawing go back to Agnès. */
  grayTraces?: readonly number[];
  kills?: readonly IslesBibleSuiteKillV1[];
  /** The Bible runtime's effects of this frame (only the reward part is read). */
  effects?: IslesBibleSuiteEffectsInV1 | null;
  /** G pressed this frame (free of other systems), G held. */
  interact?: boolean;
  /** ISLES-LOT-AP: whether a trial may be offered and started now. False (a boss of a mission fights or waits for its
   * choice, islesInteractPriorityV1): the prompt « G : commencer l’épreuve » is not written and G starts nothing; the
   * start ring stays drawn and a trial already running goes on. Absent: offered (the rule before the lot). */
  trialOffered?: boolean;
  holding?: boolean;
  /** The hunter attacked someone / was spotted / hurt a non-combatant / hurt a Resté this frame. */
  attacked?: boolean;
  spotted?: boolean;
  civilHurt?: boolean;
  hurt?: readonly string[];
  seenByRestes?: boolean;
  restesHurt?: boolean;
  vehiclesDestroyed?: readonly {x: number; z: number}[];
  /** Rescue participants of the event under way brought out alive this frame. */
  rescued?: number;
  prey?: readonly IslesSuitePreyV1[];
  markedPreyId?: string | null;
  canStand?: (x: number, z: number) => boolean;
  /** Graphics quality ("high" | "medium" | "low"); with `world`, the draw lists are built. */
  quality?: string | null;
  world?: IslesBibleSuiteWorldV1 | null;
  /** Weather sight factor for far draw (1 = clear). */
  sight?: number;
  /** Onboarding: extra snapshot fields and events of the frame (kills and faults are added by the host). */
  onboarding?: {snapshot?: IslesOnboardingSnapshotV1; events?: readonly IslesOnboardingEventV1[]; keyLabel?: (actionId: string) => string} | null;
  /** Guided hunt and tips are stepped only in free hunt, not paused. */
  freeHunt?: boolean;
  /** Siege events of the frame (holds, boat hits, boss down, wipe…); kills/spotted/civilHurt on Ironhook are added. */
  siegeEvents?: readonly IslesSuiteSiegeEventV1[];
  /** The Thar-Kesh fight input (as for the other bosses), while `thar.status === "fighting"`. */
  tharFight?: IslesBossInputV1 | null;
  /** Whether a type is an animal (event participants); people when omitted. */
  isAnimal?: (type: string) => boolean;
}

/** One thing the world must place. `targetable` is false for children (never spawned), Haddad, props. */
export interface IslesBibleSuiteSpawnV1 {
  id: string; source: "event" | "grayhaven" | "siege" | "caporal" | "legendary" | "thar" | "rival";
  kind: "person" | "animal" | "prop" | "vehicle"; type: string; x: number; z: number;
  armed: boolean; targetable: boolean; label?: string; legendary?: string; health?: number;
}

/** A line on the subtitle strip. */
export interface IslesBibleSuiteSubtitleV1 { speaker: string; text: string; seconds: number; gesture?: string | null }

/** Everything one step asks of the mode. */
export interface IslesBibleSuiteOutV1 {
  honor: number;
  reputation: number;
  faults: number;
  /** Log lines (French). */
  notes: string[];
  subtitles: IslesBibleSuiteSubtitleV1[];
  /** Radio des Îles banner (text only) while `until` (game seconds) is ahead. */
  radio: IslesSuiteRadioLineV1 | null;
  hud: {objective: string | null; hint: string | null; combatForbidden: string | null; trial: {label: string; seconds: number; next: number; rings: number; or: number; argent: number; bronze: number} | null};
  spawns: IslesBibleSuiteSpawnV1[];
  despawns: string[];
  /** Prey taken by a rival (remove / kill without credit to the hunter); `clearMark` when it was the marked prey. */
  preyTaken: {id: string; by: string}[];
  clearMark: boolean;
  mapReveals: {island?: string; zone?: string; disc?: {x: number; z: number; radius: number}}[];
  mapMarkers: {id: string; label: string; island: string; zone: string | null; x?: number; z?: number}[];
  /** Lairs the ship may fly to (replaces islesBibleShipDestinationsV1), plus fast-travel points found. */
  shipDestinations: IslesHunterLairV1[];
  fastTravel: string[];
  /** Lair ids open (discovered + won): pass as `discovered` to islesBibleCallShipV1 / islesBibleBoardShipV1. */
  openLairs: string[];
  alertAtLeast: Record<string, number>;
  bossStart: {id: string; x: number; z: number} | null;
  /** Damage dealt to the hunter by Thar-Kesh this frame. */
  hunterDamage: number;
  trophies: {kind: string; label: string; honor: number}[];
  items: {id: string; label: string}[];
  codex: string[];
  flags: string[];
  /** Share of max health to restore (0..1), and full battery/plasma recharge. */
  heal: number;
  recharge: boolean;
  loot: {point: string; seed: number}[];
  combatForbidden: boolean;
  nihonOpen: boolean;
  render: {
    rivals: IslesSuiteRivalViewV1[];
    thar: ReturnType<typeof islesSuiteTharViewV1> & {fight: {x: number; z: number} | null};
    trialRings: {trialId: string; rings: IslesSuiteRingPointV1[]; next: number; start: boolean}[];
    world: IslesSuiteWorldFrameV1 | null;
    grayhaven: IslesSuiteGrayhavenJudgementViewV1 | null;
  };
}

function emptyOut(): IslesBibleSuiteOutV1 {
  return {honor: 0, reputation: 0, faults: 0, notes: [], subtitles: [], radio: null, hud: {objective: null, hint: null, combatForbidden: null, trial: null},
    spawns: [], despawns: [], preyTaken: [], clearMark: false, mapReveals: [], mapMarkers: [], shipDestinations: [], fastTravel: [], openLairs: [],
    alertAtLeast: {}, bossStart: null, hunterDamage: 0, trophies: [], items: [], codex: [], flags: [], heal: 0, recharge: false, loot: [],
    combatForbidden: false, nihonOpen: false,
    render: {rivals: [], thar: {...islesSuiteTharViewV1(createDormantView()), fight: null}, trialRings: [], world: null, grayhaven: null}};
}
function createDormantView(): IslesSuiteTharStateV1 {
  return {status: "dormant", rng: 0, routeIndex: 0, island: null, zone: null, x: 0, z: 0, arrivedHour: 0, victims: [], cluesFound: 0, tracked: false, fight: null, withdrawals: 0, result: null};
}

const sub = (speaker: string, text: string, gesture?: string | null): IslesBibleSuiteSubtitleV1 =>
  ({speaker, text, seconds: Math.min(9, Math.max(3, Math.round(text.length / 14))), gesture: gesture ?? null});
const addUnique = (list: string[], items: readonly string[]) => { for (const item of items) if (!list.includes(item)) list.push(item); };

/** Adds a Grayhaven or island reward to the state and the output. */
function grantGray(s: IslesBibleSuiteStateV1, out: IslesBibleSuiteOutV1, r: IslesSuiteGrayhavenRewardV1): void {
  out.honor += r.honor;
  if (r.components || r.fragments) s.rewards = addIslesSuiteMaterialsV1(s.rewards, {components: r.components, fragments: r.fragments});
  for (const item of r.items) out.items.push({id: item.id, label: item.label});
  addUnique(out.flags, r.flags); addUnique(out.codex, r.codex);
  for (const zone of r.revealMap) out.mapReveals.push({zone});
}

function grantIsland(s: IslesBibleSuiteStateV1, out: IslesBibleSuiteOutV1, r: IslesSuiteIslandRewardV1): void {
  out.honor += r.honor;
  out.reputation += r.reputation ?? 0;
  const half = Math.max(0, Math.floor(r.boneHide ?? 0));
  s.rewards = addIslesSuiteMaterialsV1(s.rewards, {components: r.components, fragments: r.fragment, bone: Math.ceil(half / 2), leather: Math.floor(half / 2)});
  const applied = applyIslesSuiteRewardV1(s.rewards, {lairs: r.lair ? [r.lair] : [], trials: r.trial ? [r.trial] : [], revealMap: r.revealMap ? [r.revealMap] : []});
  s.rewards = applied.state; out.notes.push(...applied.notes);
  if (r.trial) s.trials = islesSuiteTrialOpenV1(ISLES_SUITE_TRIALS_V1, s.trials, r.trial);
  if (r.revealMap) out.mapReveals.push({island: r.revealMap});
  if (r.codex) addUnique(out.codex, [r.codex]);
  if (r.trophy) out.trophies.push(r.trophy);
  if (r.flags) { addUnique(s.islands.flags, r.flags); addUnique(out.flags, r.flags); }
}

function cue(s: IslesBibleSuiteStateV1, c: IslesSuiteRadioCueV1, now: number): void {
  const r = islesSuiteRadioCueV1(s.radio, ISLES_SUITE_RADIO_V1, c, now, s.seed);
  s.radio = r.state;
  if (r.line) s.radioLine = r.line;
}

function grayStory(input: IslesBibleSuiteInputV1): IslesSuiteGrayhavenStoryV1 {
  return {done: input.missionsDone as Record<string, string>, flags: input.storyFlags, sentence: input.graySentence ?? null, honor: input.honor, traces: input.grayTraces ?? []};
}

/**
 * One frame of the suite. Pure: returns the new state and one output. Call it every frame of the archipelago after
 * stepIslesBibleRuntimeV1 (pass that step's `effects`), with the kills of the frame (the same list given to the runtime).
 */
export function stepIslesBibleSuiteV1(state: IslesBibleSuiteStateV1, input: IslesBibleSuiteInputV1): {state: IslesBibleSuiteStateV1; out: IslesBibleSuiteOutV1} {
  const s: IslesBibleSuiteStateV1 = {...state, islands: {...state.islands, flags: [...state.islands.flags], taken: [...state.islands.taken], items: [...state.islands.items]},
    present: [...state.present], eventsDone: [...state.eventsDone], eventTally: {...state.eventTally}, acc: {...state.acc}};
  const out = emptyOut();
  const dt = Math.max(0, Number.isFinite(input.dt) ? input.dt : 0), now = input.nowSeconds;
  const kills = (input.kills ?? []).filter(k => !(k.kind === "person" && NEVER(k.type) && !k.fault));
  const island = input.island;
  const flagsAll = () => [...input.storyFlags, ...s.islands.flags];

  // ---- A. rewards: the runtime's reward effects, then the materials of the kills.
  if (input.effects) {
    const e = input.effects, applied = applyIslesSuiteRewardV1(s.rewards, e);
    s.rewards = applied.state; out.notes.push(...applied.notes);
    for (const id of e.trials ?? []) s.trials = islesSuiteTrialOpenV1(ISLES_SUITE_TRIALS_V1, s.trials, id);
    for (const id of e.revealMap ?? []) out.mapReveals.push({island: id});
  }
  if (kills.length) {
    const k = applyIslesSuiteKillsV1(s.rewards, kills, String(s.seed));
    s.rewards = k.state;
    const g = k.gained;
    if (g.bone || g.leather || g.components) out.notes.push("Os + " + g.bone + ", cuir + " + g.leather + ", composants + " + g.components + ".");
    for (const kill of kills) if (!kill.fault) cue(s, {topic: kill.kind === "animal" ? "kill:animal" : "kill", island: island ?? undefined, prey: kill.type}, now);
      else cue(s, {topic: "fault", island: island ?? undefined}, now);
  }

  // ---- B. trials: unlocks, start at ring 0 with G, the run.
  if (input.visited.length !== s.visitedSeen) {
    s.visitedSeen = input.visited.length;
    for (const t of islesSuiteTrialsNewlyUnlockedV1(ISLES_SUITE_TRIALS_V1, s.trials, {visited: [...input.visited], reputation: input.reputation})) {
      s.trials = islesSuiteTrialOpenV1(ISLES_SUITE_TRIALS_V1, s.trials, t.id); out.notes.push("Épreuve ouverte : " + t.label + ".");
    }
  }
  const trialCtx = {visited: [...input.visited], reputation: input.reputation, hour: input.hour, weather: input.weather ?? ""};
  if (s.run.phase === "running" && s.run.trialId && s.runRings) {
    const trial = ISLES_SUITE_TRIALS_V1.trials.find(t => t.id === s.run.trialId)!;
    if (island !== trial.island || input.inside) { s.run = islesSuiteTrialAbandonV1(s.run); out.notes.push("Épreuve abandonnée : " + trial.label + "."); }
    else {
      const r = islesSuiteTrialStepV1(s.run, ISLES_SUITE_TRIALS_V1, s.trials, {rings: s.runRings, hunter: input.hunter, nowSeconds: now});
      s.run = r.run; s.trials = r.save; out.honor += r.honor; out.notes.push(...r.notes);
      if (r.run.phase === "finished") cue(s, {topic: "trial", island: trial.island, place: trial.label, seconds: r.run.seconds ?? undefined, medal: r.run.medal ?? undefined}, now);
    }
  }
  if (s.run.phase === "running" && s.run.trialId && s.runRings) {
    const trial = ISLES_SUITE_TRIALS_V1.trials.find(t => t.id === s.run.trialId)!, times = islesSuiteTrialMedalTimesV1(trial, ISLES_SUITE_TRIALS_V1, s.runRings);
    out.hud.trial = {label: trial.label, seconds: s.run.startedAt === null ? 0 : now - s.run.startedAt, next: s.run.next, rings: s.runRings.length, ...times};
    out.render.trialRings.push({trialId: trial.id, rings: s.runRings, next: s.run.next, start: false});
  } else if (island && !input.inside) {
    for (const trial of ISLES_SUITE_TRIALS_V1.trials) {
      if (trial.island !== island || !islesSuiteTrialUnlockedV1(trial, s.trials, trialCtx) || !islesSuiteTrialInWindowV1(trial, trialCtx)) continue;
      const rings = s.trialRings[trial.id] ?? islesSuiteTrialRingsV1(trial, input.zoneAt, input.surfaceAt ?? (() => 0));
      if (!rings) continue;
      if (input.surfaceAt) s.trialRings[trial.id] = rings;
      out.render.trialRings.push({trialId: trial.id, rings: rings.slice(0, 1), next: 0, start: true});
      if (Math.hypot(rings[0].x - input.hunter.x, rings[0].z - input.hunter.z) > ISLES_BIBLE_SUITE_HOST_V1.trialStartMeters) continue;
      // ISLES-LOT-AP: the prompt never promises an action the mode refuses (no trial starts during a boss fight, lot AO).
      if (input.trialOffered === false) continue;
      out.hud.hint = "G : commencer l’épreuve « " + trial.label + " » — " + trial.brief;
      if (input.interact) {
        const run = islesSuiteTrialStartV1(s.run, trial, s.trials, trialCtx);
        if (run.phase === "running") { s.run = run; s.runRings = rings; out.notes.push("Épreuve : " + trial.label + ". Le chrono part au premier anneau."); }
        else if (run.reason) out.notes.push(run.reason);
      }
    }
  }

  // ---- B. events: drawn once per game hour; participants spawned, kills tallied, settled at the end.
  const hourNow = Math.floor(input.worldHours);
  const eventKey = (a: IslesSuiteActiveEventV1) => a.event.id + "@" + a.from;
  for (const a of s.events) {
    if (a.event.island !== island) continue;
    const key = eventKey(a), tally = s.eventTally[key] ?? {killed: {}, rescued: 0};
    const killed = {...tally.killed};
    for (const k of kills) killed[k.type] = (killed[k.type] ?? 0) + 1;
    for (const t of input.hurt ?? []) if (NEVER(t)) killed[t] = (killed[t] ?? 0) + 1;
    s.eventTally[key] = {killed, rescued: tally.rescued + Math.max(0, input.rescued ?? 0)};
  }
  if (hourNow !== s.eventsHour) {
    s.eventsHour = hourNow;
    const active = (s.roomEvents ?? islesSuiteActiveEventsV1(ISLES_SUITE_EVENTS_V1, s.seed, input.worldHours, {weather: isl => input.weatherOf?.(isl) ?? input.weather ?? "", alert: input.alertOf,
      visited: [...input.visited]})).filter(a => !s.eventsDone.includes(eventKey(a)));
    out.notes.push(...islesSuiteEventsLogV1(s.events, active));
    const was = new Set(s.events.map(eventKey)), is = new Set(active.map(eventKey));
    for (const a of s.events) if (!is.has(eventKey(a))) {
      const key = eventKey(a), tally = s.eventTally[key];
      if (tally) {
        const preyCount = a.event.participants.filter(p => p.role === "prey").reduce((n, p) => n + p.count, 0);
        const preyKilled = a.event.participants.filter(p => p.role === "prey").reduce((n, p) => n + (tally.killed[p.type] ?? 0), 0);
        const o = islesSuiteEventResolveV1(ISLES_SUITE_EVENTS_V1, a.event, {killed: tally.killed, rescued: tally.rescued, cleared: preyKilled >= preyCount}, () => 0);
        out.honor += o.honor; out.faults += o.faults; out.notes.push(o.note);
        if (o.reward) s.rewards = addIslesSuiteMaterialsV1(s.rewards, {components: o.reward.components, fragments: o.reward.fragments});
        if (o.faults) cue(s, {topic: "fault", island: a.event.island}, now);
      }
      s.eventsDone.push(key); delete s.eventTally[key];
      for (const id of s.present.filter(p => p.startsWith("ev:" + key + ":"))) out.despawns.push(id);
      s.present = s.present.filter(p => !p.startsWith("ev:" + key + ":"));
    }
    for (const a of active) if (!was.has(eventKey(a))) {
      cue(s, {topic: islesSuiteRadioEventTopicV1(a.event.radio), island: a.event.island}, now);
      const centre = input.zoneAt(a.event.zone);
      if (!centre) continue;
      a.event.participants.forEach((p, gi) => {
        if (NEVER(p.type)) return;
        for (let n = 0; n < p.count; n++) {
          const ang = ((gi * 7 + n) * 2.399963) % (Math.PI * 2), r = ISLES_BIBLE_SUITE_HOST_V1.eventSpreadMeters * (0.4 + ((n * 37 + gi * 11) % 10) / 16);
          const id = "ev:" + eventKey(a) + ":" + gi + ":" + n;
          out.spawns.push({id, source: "event", kind: input.isAnimal?.(p.type) ? "animal" : "person", type: p.type, x: centre.x + Math.cos(ang) * r, z: centre.z + Math.sin(ang) * r,
            armed: p.role === "prey", targetable: islesSuiteEventTargetableV1(ISLES_SUITE_EVENTS_V1, a.event, p.type), label: p.label});
          s.present.push(id);
        }
      });
      s.eventTally[eventKey(a)] = {killed: {}, rescued: 0};
    }
    s.events = active;
  }

  // ---- C. rivals at ~4 Hz.
  s.acc.rivals += dt;
  if (s.acc.rivals >= 1 / ISLES_BIBLE_SUITE_HOST_V1.rivalsHz) {
    const prey = (input.prey ?? []).filter(p => !p.child && !NEVER(p.species));
    const r = stepIslesSuiteRivalsV1(HUNTERS.rivals, s.rivals, {dt: s.acc.rivals, player: {x: input.hunter.x, z: input.hunter.z, island, honor: input.honor,
      badBlood: input.badBlood, cloaked: input.hunter.cloaked}, markedPreyId: input.markedPreyId ?? null, prey, zones: s.zones, canStand: input.canStand});
    s.acc.rivals = 0; s.rivals = r.state; s.rivalsView = r.view;
    for (const e of r.events) {
      if (e.type === "travel") continue;
      out.subtitles.push(sub(e.name, e.text));
      if (e.type === "kill" || e.type === "claimed") { out.preyTaken.push({id: e.prey, by: e.rival}); if (e.type === "claimed" || e.prey === input.markedPreyId) out.clearMark = true; }
      if (e.type === "signed") {
        const p = prey.find(item => item.id === e.prey);
        if (p) out.spawns.push({id: "rival-sign:" + e.rival + ":" + e.prey, source: "rival", kind: "prop", type: "lance-brisee", x: p.x, z: p.z, armed: false, targetable: false});
      }
    }
  }
  out.render.rivals = s.rivalsView;

  // ---- C. Thar-Kesh: the fight every frame, the roaming at 1 Hz.
  const tharEvents: IslesSuiteTharEventV1[] = [];
  if (s.thar.status === "fighting") {
    const leash = HUNTERS.thar.leash, far = Math.hypot(s.thar.x - input.hunter.x, s.thar.z - input.hunter.z) > leash;
    if (input.hunter.health <= 0 || island !== s.thar.island || far) {
      const w = withdrawIslesSuiteTharV1(HUNTERS.thar, s.thar, input.worldHours, s.zones); s.thar = w.state; tharEvents.push(...w.events);
    } else if (input.tharFight) {
      const f = stepIslesSuiteTharFightV1(HUNTERS.thar, THAR_BOSS_RULES, s.thar, input.tharFight, dt, input.worldHours);
      s.thar = f.state; tharEvents.push(...f.events); out.hunterDamage += f.boss?.hunterDamage ?? 0;
    }
  }

  // ---- 1 Hz systems.
  // `acc.slow` starts at -1 so that the first step runs the slow systems at once.
  const slow = s.acc.slow < 0 || s.acc.slow + dt >= 1 / ISLES_BIBLE_SUITE_HOST_V1.slowHz;
  s.acc.slow = Math.max(0, s.acc.slow) + dt;
  if (slow) {
    s.acc.slow = 0;
    if (s.thar.status === "dormant" || s.thar.status === "roaming") {
      const t = stepIslesSuiteTharV1(HUNTERS.thar, THAR_BOSS_RULES, s.thar, {worldHours: input.worldHours, progress: input.openIslands.length,
        player: {x: input.hunter.x, z: input.hunter.z, island}, zones: s.zones});
      s.thar = t.state; tharEvents.push(...t.events);
    }
    // Zone points.
    if (input.world) {
      const p = islesSuiteZonePointsStepV1(s.points, input.world.points, input.hunter, now, s.seed, input.world.lairByZone);
      s.points = p.state;
      for (const e of p.effects) {
        out.honor += e.honour; out.notes.push(e.note);
        if (e.fragments) s.rewards = addIslesSuiteMaterialsV1(s.rewards, {fragments: e.fragments});
        if (e.reveal) out.mapReveals.push({disc: e.reveal});
        if (e.lair) s.rewards = openIslesSuiteLairV1(s.rewards, e.lair);
        if (e.heal) out.heal = Math.max(out.heal, e.heal);
        if (e.loot) out.loot.push({point: e.id, seed: e.loot.seed});
        if (e.unlock) addUnique(out.flags, ["point:" + e.unlock + ":" + e.id]);
      }
    }
    // Grayhaven decor.
    s.grayDecor = islesSuiteGrayhavenJudgementViewV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, s.grayhaven, grayStory(input), input.worldHours);
    // Le Caporal (Ironhook, after the siege) and the legendaries of the suite (Lune-Fendue).
    const wanted: IslesBibleSuiteSpawnV1[] = [];
    const caporal = islesSuiteCaporalSpawnV1(ISLES_SUITE_SIEGE_RULES_V1, {flags: flagsAll(), taken: s.islands.taken.includes(ISLES_SUITE_SIEGE_RULES_V1.caporal.id),
      night: input.night, alert: island ? input.alertOf(island) : 0, island, zoneAt: input.zoneAt});
    if (caporal) wanted.push({id: "suite:" + caporal.id, source: "caporal", kind: "person", type: caporal.type, x: caporal.x, z: caporal.z, armed: true, targetable: true,
      label: caporal.label, legendary: caporal.legendary});
    const done = {...input.missionsDone, ...s.islands.missions};
    for (const l of islesSuiteLegendarySpawnsV1(ISLES_SUITE_ISLANDS_RULES_V1, {island, night: input.night, done, taken: s.islands.taken, seed: s.seed, zoneAt: input.zoneAt,
      placeAt: input.placeAt})) wanted.push({id: "suite:" + l.id, source: "legendary", kind: "animal", type: l.species, x: l.x, z: l.z, armed: false, targetable: true,
      label: l.label, legendary: l.legendary, health: l.health});
    const wantedIds = new Set(wanted.map(w => w.id));
    for (const id of s.present.filter(p => p.startsWith("suite:") && !wantedIds.has(p))) out.despawns.push(id);
    s.present = s.present.filter(p => !p.startsWith("suite:") || wantedIds.has(p));
    for (const w of wanted) if (!s.present.includes(w.id)) { out.spawns.push(w); s.present.push(w.id); if (w.source === "caporal") out.notes.push(caporal!.text); }
    // Nihon opens once.
    if (!s.islands.flags.includes(ISLES_BIBLE_SUITE_HOST_V1.nihonFlag) && islesSuiteNihonOpenV1(ISLES_SUITE_ISLANDS_RULES_V1, {flags: flagsAll(), openIslands: input.openIslands})) {
      s.islands.flags.push(ISLES_BIBLE_SUITE_HOST_V1.nihonFlag); out.notes.push(ISLES_SUITE_ISLANDS_RULES_V1.nihon.text); out.flags.push(ISLES_BIBLE_SUITE_HOST_V1.nihonFlag);
    }
  }
  for (const e of tharEvents) {
    if (e.type === "tharMoved") continue;
    if (e.type === "tharVictim") {
      if (e.victim.kind && HUNTERS.thar.victims.some(v => v.id === e.victim.kind && v.child)) continue;
      out.spawns.push({id: "thar:" + e.victim.id, source: "thar", kind: "prop", type: "corps-thar-kesh", x: e.victim.x, z: e.victim.z, armed: false, targetable: false, label: e.victim.label});
    } else if (e.type === "tharVictimCold") out.despawns.push("thar:" + e.victim);
    else if (e.type === "tharClue") { out.notes.push(e.clue); addUnique(out.codex, ["Thar-Kesh : indice " + e.cluesFound]); }
    else if (e.type === "tharTracked") { out.notes.push(e.text); out.mapMarkers.push({id: "thar-kesh", label: HUNTERS.thar.name, island: e.island, zone: e.zone}); cue(s, {topic: "alert", island: e.island}, now); }
    else if (e.type === "tharConfront") { out.subtitles.push(sub(HUNTERS.thar.name, e.text)); out.bossStart = {id: HUNTERS.thar.id, x: s.thar.x, z: s.thar.z}; }
    else if (e.type === "tharDefeated") { out.honor += e.honor; out.trophies.push({kind: e.trophy.kind, label: e.trophy.label ?? HUNTERS.thar.name, honor: e.honor}); out.notes.push(e.text); }
    else out.notes.push(e.text);
  }
  out.render.thar = {...islesSuiteTharViewV1(s.thar), fight: s.thar.status === "fighting" ? {x: s.thar.x, z: s.thar.z} : null};

  // ---- E. Grayhaven ruins, every frame.
  const gray = stepIslesSuiteGrayhavenV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, s.grayhaven, {dt, worldHour: input.worldHours, island, hunter: input.hunter, zoneAt: input.zoneAt,
    holding: !!input.holding, seenByRestes: !!input.seenByRestes, restesHurt: !!input.restesHurt, attacked: !!input.attacked,
    downs: kills.filter(k => k.kind === "person").map(k => ({type: k.type, x: k.x, z: k.z})), vehicles: [...(input.vehiclesDestroyed ?? [])], story: grayStory(input), seed: s.seed});
  s.grayhaven = gray.state; grantGray(s, out, gray.reward);
  out.combatForbidden = gray.combatForbidden;
  if (gray.combatForbidden) out.hud.combatForbidden = "Combat interdit : la fête du port";
  for (const e of gray.events) {
    if (e.type === "prompt") out.hud.hint = out.hud.hint ?? e.text;
    else if (e.type === "spawn") {
      e.people.forEach((p, i) => { if (!NEVER(p.type)) out.spawns.push({id: "gh:" + e.encounter + ":" + i, source: "grayhaven", kind: "person", type: p.type, x: p.x, z: p.z, armed: p.armed, targetable: true}); });
      const c = e.people[0];
      for (let i = 0; c && i < e.vehicles; i++) out.spawns.push({id: "gh:" + e.encounter + ":v" + i, source: "grayhaven", kind: "vehicle", type: e.vehicleLabel, x: c.x + 8 * (i + 1), z: c.z, armed: false, targetable: true});
    } else if (e.type === "helpFailed") { out.faults += 1; out.notes.push(e.text); }
    else if (e.type === "bark") {
      const line = islesSuiteGrayhavenPickBarkV1(islesSuiteGrayhavenBarksV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, s.grayhaven, e.situation, grayStory(input), input.worldHours), s.seed + hourNow);
      if (line) out.subtitles.push(sub(line.speaker, line.text, line.gesture));
    } else if ("text" in e) out.notes.push(e.text);
    else if (e.type === "feastAttended") out.notes.push("Vous avez regardé la fête sans être vu.");
    else if (e.type === "feastBroken") out.notes.push("La fête du port est brisée.");
  }
  out.render.grayhaven = s.grayDecor;

  // ---- G. siege of Ironhook, every frame while it runs on Ironhook.
  if (s.siege && s.siege.status === "running" && island === ISLES_SUITE_SIEGE_RULES_V1.island) {
    const events: IslesSuiteSiegeEventV1[] = [...(input.siegeEvents ?? [])];
    for (const k of kills) if (k.kind === "person" && !k.fault) events.push({type: "kill", personType: k.type});
    if (input.spotted) events.push({type: "spotted"});
    if (input.civilHurt) events.push({type: "civilHurt"});
    const r = stepIslesSuiteSiegeV1(ISLES_SUITE_SIEGE_RULES_V1, s.siege, {dt, seed: s.seed, events, centre: (zone, offset) => {
      const c = input.zoneAt(zone); return c ? {x: c.x + offset[0], z: c.z + offset[1]} : null; }});
    s.siege = r.state;
    for (const l of r.lines) out.subtitles.push(sub(l.speaker, l.text));
    out.notes.push(...r.notes);
    if (r.alertAtLeast > 0) out.alertAtLeast[ISLES_SUITE_SIEGE_RULES_V1.island] = Math.max(out.alertAtLeast[ISLES_SUITE_SIEGE_RULES_V1.island] ?? 0, r.alertAtLeast);
    for (const w of r.waves) for (const p of w.people) if (!NEVER(p.type)) out.spawns.push({id: p.id, source: "siege", kind: "person", type: p.type, x: p.x, z: p.z, armed: true, targetable: true});
    if (r.startBoss) { const c = input.zoneAt(ISLES_SUITE_SIEGE_RULES_V1.stages[s.siege.stage].zone); out.bossStart = {id: r.startBoss, x: c?.x ?? input.hunter.x, z: c?.z ?? input.hunter.z}; }
    if (r.reward) {
      out.honor += r.reward.honor; out.faults += r.reward.faults; addUnique(out.codex, r.reward.codex);
      addUnique(s.islands.flags, r.reward.flags); addUnique(out.flags, r.reward.flags);
      for (const item of r.reward.items) { addUnique(s.islands.items, [item.id]); out.items.push({id: item.id, label: item.label}); }
      for (const relic of r.reward.relics) out.trophies.push({kind: "relique:" + relic, label: relic, honor: 0});
      out.notes.push(r.reward.text);
    }
  }
  // Le Caporal and the legendaries taken.
  for (const k of kills) if (k.legendary && !k.fault) {
    if (k.legendary === ISLES_SUITE_SIEGE_RULES_V1.caporal.id && !s.islands.taken.includes(k.legendary)) {
      s.islands.taken.push(k.legendary); out.trophies.push(ISLES_SUITE_SIEGE_RULES_V1.caporal.trophy);
    } else {
      const trophy = islesSuiteLegendaryTrophyV1(ISLES_SUITE_ISLANDS_RULES_V1, k.legendary);
      if (trophy && !s.islands.taken.includes(k.legendary)) { s.islands.taken.push(k.legendary); out.trophies.push(trophy); }
    }
  }

  // ---- G. island mission under way.
  const active = s.islands.active, mission = active ? ISLES_SUITE_ISLANDS_RULES_V1.missions.find(m => m.id === active.id) ?? null : null;
  if (active && mission) {
    const ev: IslesSuiteMissionEventV1[] = [];
    if (input.zone) ev.push({type: "reach", zone: input.zone, night: input.night});
    for (const k of kills) ev.push({type: "kill", personType: k.type, armed: k.armed, zone: input.zone ?? ""});
    if (input.holding && input.zone) ev.push({type: "hold", seconds: dt, zone: input.zone});
    if (input.interact && input.zone) ev.push({type: "interact", zone: input.zone});
    if (input.spotted) ev.push({type: "spotted"});
    for (const t of input.hurt ?? []) ev.push({type: "hurt", personType: t});
    if (input.civilHurt) ev.push({type: "civilHurt"});
    const r = islesSuiteMissionEventV1(ISLES_SUITE_ISLANDS_RULES_V1, mission, active, ev);
    for (const l of r.lines) out.subtitles.push(sub(l.speaker, l.text));
    s.islands.active = r.progress.status === "active" ? r.progress : null;
    if (r.progress.status === "failed") out.notes.push("Mission manquée : " + mission.title + ".");
    if (r.reward) { s.islands.missions = {...s.islands.missions, [mission.id]: "done"}; grantIsland(s, out, r.reward); out.notes.push("Mission accomplie : " + mission.title + "."); }
    else out.hud.objective = islesSuiteMissionObjectiveTextV1(mission, r.progress);
  }

  // ---- F. onboarding (guided hunt and tips), free hunt only.
  if (input.freeHunt !== false) {
    const events: IslesOnboardingEventV1[] = [...(input.onboarding?.events ?? [])];
    for (const k of kills) events.push(k.fault ? {type: "fault"} : {type: "kill", tag: k.kind === "person" && k.armed ? "braconnier-arme" : k.type});
    const snapshot: IslesOnboardingSnapshotV1 = {island, cloaked: input.hunter.cloaked, health: input.hunter.health, night: input.night,
      alert: island ? input.alertOf(island) : 0, ...(input.onboarding?.snapshot ?? {})};
    const o = stepIslesOnboardingV1(s.onboarding, {dt, snapshot, events, keyLabel: input.onboarding?.keyLabel}, s.settings.onboarding);
    s.onboarding = o.state;
    if (s.settings.accessibility.subtitles) for (const l of o.lines) out.subtitles.push({speaker: l.speaker, text: l.text, seconds: l.seconds, gesture: null});
    if (o.objective) out.hud.objective = o.objective;
  }

  // ---- outputs read every frame.
  out.openLairs = [...new Set([...input.discoveredLairs, ...Object.keys(s.rewards.lairs)])];
  out.shipDestinations = islesSuiteShipDestinationsV1(s.rewards, input.discoveredLairs);
  out.fastTravel = input.world ? input.world.points.filter(p => p.kind === "transport" && s.points.found[p.id] !== undefined).map(p => p.id) : [];
  out.nihonOpen = s.islands.flags.includes(ISLES_BIBLE_SUITE_HOST_V1.nihonFlag);
  if (input.world) {
    s.lastFrame = islesSuiteWorldFrameV1(input.world.prepared, input.world.infra, input.world.routes, {quality: input.quality, hunter: input.hunter, hour: input.hour,
      time: now, night: input.night, sight: input.sight});
    out.render.world = s.lastFrame;
  }
  if (s.radioLine && s.radioLine.until <= now) s.radioLine = null;
  out.radio = s.radioLine;
  return {state: s, out};
}

// ---------------------------------------------------------------------------------------------------------- commands

/** Starts the siege of Ironhook (the hunter accepted I-AN-30). Never restarts a siege already won. */
export function startIslesBibleSuiteSiegeV1(state: IslesBibleSuiteStateV1, init: {hunters: number; roles?: Record<string, IslesSuiteSiegeRoleV1>}): IslesBibleSuiteStateV1 {
  if (state.siege && (state.siege.status === "won" || state.siege.status === "running")) return state;
  return {...state, siege: createIslesSuiteSiegeV1(ISLES_SUITE_SIEGE_RULES_V1, {hunters: init.hunters, roles: init.roles, flags: state.islands.flags})};
}

/** Whether the siege is won (new machine, or migrated from I-SG-01). */
export function islesBibleSuiteSiegeWonV1(state: IslesBibleSuiteStateV1): boolean { return state.siege?.status === "won"; }

/** Island missions offered on an island (board / altar / radio), with whether each may start now. */
export function islesBibleSuiteMissionBoardV1(state: IslesBibleSuiteStateV1, island: string, ctx: {missionsDone: Readonly<Record<string, string>>; storyFlags: readonly string[];
  night: boolean; reputation: number; openIslands: readonly string[]}): {mission: IslesSuiteMissionV1; available: boolean; done: boolean}[] {
  const done = {...ctx.missionsDone, ...state.islands.missions}, flags = [...ctx.storyFlags, ...state.islands.flags];
  return islesSuiteMissionsForIslandV1(ISLES_SUITE_ISLANDS_RULES_V1, island).map(mission => ({mission, done: !!done[mission.id],
    available: !state.islands.active && islesSuiteMissionAvailableV1(ISLES_SUITE_ISLANDS_RULES_V1, mission, {done, flags, night: ctx.night, reputation: ctx.reputation, openIslands: ctx.openIslands})}));
}

/** Starts an island mission; returns the lines to show. */
export function startIslesBibleSuiteMissionV1(state: IslesBibleSuiteStateV1, missionId: string): {state: IslesBibleSuiteStateV1; lines: IslesBibleSuiteSubtitleV1[]} {
  const mission = ISLES_SUITE_ISLANDS_RULES_V1.missions.find(m => m.id === missionId);
  if (!mission || state.islands.active || state.islands.missions[missionId]) return {state, lines: []};
  const started = islesSuiteMissionStartV1(mission);
  return {state: {...state, islands: {...state.islands, active: started.progress}}, lines: started.lines.map(l => sub(l.speaker, l.text))};
}

/** Bounties of the suite open now (UI list). */
export function islesBibleSuiteBountiesV1(state: IslesBibleSuiteStateV1, ctx: {island: string | null; night: boolean; missionsDone: Readonly<Record<string, string>>}): IslesSuiteBountyV1[] {
  return islesSuiteBountiesOpenV1(ISLES_SUITE_ISLANDS_RULES_V1, {island: ctx.island, night: ctx.night, done: {...ctx.missionsDone, ...state.islands.missions}, taken: state.islands.taken});
}

// ------------------------------------------------------------------------------------------------------------ panels

/** The lair panel: level, services and the next upgrade (cost, what is missing). */
export function islesBibleSuiteLairPanelV1(state: IslesBibleSuiteStateV1, lairId: string, discovered: readonly string[]): {
  level: number | null; services: IslesSuiteLairServiceV1[]; labels: string[]; trophySlots: number; shipCallFactor: number;
  materials: IslesSuiteMaterialsV1; upgrade: ReturnType<typeof canUpgradeIslesSuiteLairV1>} {
  const services = islesSuiteLairServicesV1(state.rewards, lairId, discovered);
  return {level: islesSuiteLairLevelV1(state.rewards, lairId, discovered), ...services, materials: {...state.rewards.materials},
    upgrade: canUpgradeIslesSuiteLairV1(state.rewards, lairId, discovered)};
}

/** Upgrades a lair (confirm button of the panel). */
export function upgradeIslesBibleSuiteLairV1(state: IslesBibleSuiteStateV1, lairId: string, discovered: readonly string[]): {state: IslesBibleSuiteStateV1; upgraded: boolean; message: string} {
  const r = upgradeIslesSuiteLairV1(state.rewards, lairId, discovered);
  return {state: r.upgraded ? {...state, rewards: r.state} : state, upgraded: r.upgraded, message: r.message};
}

/** Uses a service of a lair: heal (full health) or recharge (battery, plasma). */
export function useIslesBibleSuiteLairServiceV1(state: IslesBibleSuiteStateV1, lairId: string, service: "heal" | "recharge", discovered: readonly string[]):
  {ok: boolean; heal: number; recharge: boolean; message: string} {
  const has = islesSuiteLairServicesV1(state.rewards, lairId, discovered).services.includes(service);
  if (!has) return {ok: false, heal: 0, recharge: false, message: "Ce repaire n’offre pas encore ce service."};
  return service === "heal" ? {ok: true, heal: 1, recharge: false, message: "Blessures soignées au repaire."} : {ok: true, heal: 0, recharge: true, message: "Batterie et plasma rechargés."};
}

/** Mara's market lines (only when the market is open), and whether it is open. */
export function islesBibleSuiteMarketV1(state: IslesBibleSuiteStateV1, story: IslesSuiteGrayhavenStoryV1, worldHour: number): {open: boolean; offers: IslesSuiteGrayhavenOfferViewV1[]} {
  const open = islesSuiteGrayhavenOpenV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, story).market;
  return {open, offers: open ? islesSuiteGrayhavenMarketV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, state.grayhaven, story, worldHour) : []};
}

/** Buys at Mara's: on success remove `cost` trophies and apply `reward` (honour, items, flags, codex, map; materials already added). */
export function tradeIslesBibleSuiteMarketV1(state: IslesBibleSuiteStateV1, offerId: string, ctx: {worldHour: number; trophies: number; story: IslesSuiteGrayhavenStoryV1}):
  {state: IslesBibleSuiteStateV1; ok: boolean; cost: number; reward: IslesSuiteGrayhavenRewardV1; reason: string | null} {
  const r = islesSuiteGrayhavenTradeV1(ISLES_SUITE_GRAYHAVEN_RULES_V1, state.grayhaven, offerId, ctx);
  if (!r.ok) return {state, ok: false, cost: 0, reward: r.reward, reason: r.reason};
  const rewards = addIslesSuiteMaterialsV1(state.rewards, {components: r.reward.components, fragments: r.reward.fragments});
  return {state: {...state, grayhaven: r.state, rewards}, ok: true, cost: r.cost, reward: r.reward, reason: null};
}

/** Replaces the settings (normalized: Hardcore stays locked, broken fields take defaults). */
export function setIslesBibleSuiteSettingsV1(state: IslesBibleSuiteStateV1, raw: unknown): IslesBibleSuiteStateV1 {
  return {...state, settings: normalizeIslesSuiteSettingsV1(raw)};
}

/** The trials for the list panel: open or not, in window now, best time, medals won, medal times. */
export function islesBibleSuiteTrialListV1(state: IslesBibleSuiteStateV1, ctx: {visited: readonly string[]; reputation: number; hour: number; weather: string | null}): {
  id: string; label: string; island: string; brief: string; unlocked: boolean; inWindow: boolean; best: number | null; medals: IslesSuiteMedalV1[];
  times: Record<IslesSuiteMedalV1, number>}[] {
  const c = {visited: [...ctx.visited], reputation: ctx.reputation, hour: ctx.hour, weather: ctx.weather ?? ""};
  return ISLES_SUITE_TRIALS_V1.trials.map(t => ({id: t.id, label: t.label, island: t.island, brief: t.brief, unlocked: islesSuiteTrialUnlockedV1(t, state.trials, c),
    inWindow: islesSuiteTrialInWindowV1(t, c), best: state.trials.best[t.id] ?? null, medals: state.trials.medals[t.id] ?? [],
    times: islesSuiteTrialMedalTimesV1(t, ISLES_SUITE_TRIALS_V1, state.trialRings?.[t.id])}));
}

/** Whether a person type may ever be a spawn target (children never). */
export function islesBibleSuiteTargetableV1(type: string): boolean { return !NEVER(type); }
