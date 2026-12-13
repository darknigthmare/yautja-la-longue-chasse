import type { MissionResult } from "../types";
import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import {
  galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint,
} from "../galaxyFlight";
import { isShipId } from "../shipCatalogue";
import { spaceHuntSiteV4, type SpaceHuntSiteV4 } from "./spaceHuntSitesV4";
import { createPlayableSpaceHuntV4 } from "./spaceHuntPlayableV4";
import { projectPlanetarySystemV1, validPlanetaryGameTimeV1 } from './planetaryOrbitV1';

/**
 * Save authority for instanced space hunts and historical biomask simulations.
 * No new rank, resource, owned ship, clan faction, trophy, or canon death.
 */
export const SPACE_HUNT_VERSION_V4 = 1 as const;
export const SPACE_HUNT_MAX_RUNS_V4 = 256;
export const SPACE_HUNT_LOG_LIMIT_V4 = 32;
export const SPACE_HUNT_APPROACH_RANGE_V4 = 7;

export interface SpaceHuntActiveV4 {
  runId: string;
  siteId: string;
  systemId: string;
  shipId: string;
  year: number | null;
}

export interface SpaceHuntReportV4 {
  runId: string;
  siteId: string;
  outcome: MissionResult["outcome"];
  score: number;
  elapsedSeconds: number;
  honorViolations: number;
  completedAt: string;
}

export interface SpaceHuntJournalV4 {
  version: 1;
  sequence: number;
  active: SpaceHuntActiveV4 | null;
  reports: SpaceHuntReportV4[];
}

export type SpaceHuntActionV4 =
  | { kind: "space-hunt-start"; siteId: string; flightHull: string;
      position: GalaxyFlightPoint; aspect: number }
  | { kind: "space-hunt-cancel"; runId: string; flightHull: string }
  | {
      kind: "space-hunt-settle";
      runId: string;
      flightHull: string;
      result: MissionResult;
    };

export interface SpaceHuntContextV4 {
  currentSystemId: string;
  shipId: string;
  confirmedYear: number | null;
  surveyRecords: readonly { systemId: string; bodyIds: readonly string[] }[];
  stationReceipts: readonly { stationId: string; stage: number }[];
  elapsedGameMs?: number;
}

export type SpaceHuntDecisionV4 =
  | { allowed: true; reason: null }
  | { allowed: false; reason: string };

export const spaceHuntRunIdV4 = (number: number): string => "spacehunt-v4-" + number;
export const createSpaceHuntJournalV4 = (): SpaceHuntJournalV4 => ({
  version: 1, sequence: 0, active: null, reports: [],
});

const record = (input: unknown): input is Record<string, unknown> =>
  input !== null && typeof input === "object" && !Array.isArray(input);
const exact = (input: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(input).length === keys.length && keys.every(key => Object.hasOwn(input, key));
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const supportedYear = (year: unknown): year is number | null =>
  year === null || integer(year, 1, 2500);
const validDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString() ===
    (s.length === 20 ? s.replace("Z", ".000Z") : s);

function numberFromRunId(runId: unknown): number | null {
  if (typeof runId !== "string" || !/^spacehunt-v4-[1-9]\d*$/.test(runId)) return null;
  const n = Number(runId.slice("spacehunt-v4-".length));
  return integer(n, 1, SPACE_HUNT_MAX_RUNS_V4) ? n : null;
}

export function readSpaceHuntsV4(raw: unknown): SpaceHuntJournalV4 | null {
  if (!record(raw) || !exact(raw, ["version", "sequence", "active", "reports"]) ||
      raw.version !== SPACE_HUNT_VERSION_V4 ||
      !integer(raw.sequence, 0, SPACE_HUNT_MAX_RUNS_V4) ||
      !Array.isArray(raw.reports) || raw.reports.length > SPACE_HUNT_LOG_LIMIT_V4)
    return null;
  const reports: SpaceHuntReportV4[] = [];
  let previousRun = 0;
  for (const entry of raw.reports) {
    if (!record(entry) || !exact(entry, ["runId", "siteId", "outcome", "score", "elapsedSeconds",
          "honorViolations", "completedAt"]) ||
        !spaceHuntSiteV4(String(entry.siteId)) ||
        (entry.outcome !== "success" && entry.outcome !== "failed" && entry.outcome !== "abandoned") ||
        !finite(entry.score, 0, 1_000_000_000) ||
        !finite(entry.elapsedSeconds, 0, 86_400) ||
        !integer(entry.honorViolations, 0, 128) || !validDate(entry.completedAt))
      return null;
    const runNumber = numberFromRunId(entry.runId);
    if (!runNumber || runNumber <= previousRun || runNumber > raw.sequence) return null;
    previousRun = runNumber;
    reports.push({
      runId: String(entry.runId), siteId: String(entry.siteId),
      outcome: entry.outcome, score: entry.score, elapsedSeconds: entry.elapsedSeconds,
      honorViolations: entry.honorViolations, completedAt: entry.completedAt,
    });
  }
  let active: SpaceHuntActiveV4 | null = null;
  if (raw.active !== null) {
    const a = raw.active;
    if (!record(a) || !exact(a, ["runId", "siteId", "systemId", "shipId", "year"]) ||
        typeof a.siteId !== "string" || !isShipId(a.shipId) ||
        !supportedYear(a.year) || numberFromRunId(a.runId) !== raw.sequence)
      return null;
    const site = spaceHuntSiteV4(a.siteId);
    if (!site || a.systemId !== site.systemId || reports.some(r => r.runId === a.runId)) return null;
    active = { runId: a.runId as string, siteId: site.id, systemId: site.systemId,
      shipId: a.shipId, year: a.year };
  }
  if (raw.sequence === 0 && (active || reports.length)) return null;
  return { version: 1, sequence: raw.sequence, active, reports };
}

/** A reconnaissance gate, never a shortcut to a distant planet. */
export function spaceHuntAccessV4(
  site: SpaceHuntSiteV4,
  context: SpaceHuntContextV4,
): SpaceHuntDecisionV4 {
  if (site.systemId !== context.currentSystemId)
    return { allowed: false, reason: "Rejoins le système de cette chasse avec ton vaisseau." };
  if (!context.shipId)
    return { allowed: false, reason: "Un vaisseau personnel acquis est requis." };
  if (site.requiredEra && (!Number.isSafeInteger(context.confirmedYear) ||
      context.confirmedYear! < site.requiredEra[0] || context.confirmedYear! > site.requiredEra[1]))
    return { allowed: false, reason: "Cette coque appartient à une autre époque : confirme un voyage temporel compatible avant d'aborder." };
  if (site.kind === "station" || site.kind === "memory") {
    const report = context.stationReceipts.find(entry => entry.stationId === site.anchorBodyId);
    if (report?.stage !== 3)
      return { allowed: false, reason: "Complète les trois relevés de la station pour débloquer cette épreuve." };
  } else {
    const chart = context.surveyRecords.find(entry => entry.systemId === site.systemId);
    if (!chart?.bodyIds.includes(site.anchorBodyId))
      return { allowed: false, reason: "Effectue le balayage orbital du corps d'ancrage avant cette chasse." };
  }
  return { allowed: true, reason: null };
}

export interface SpaceHuntResultV4 {
  accepted: boolean;
  state: SpaceHuntJournalV4;
  message: string;
}

/**
 * All mutations are pure and deterministic. The V159 controller checks owner,
 * ship receipt, docking, actual system and flight before invoking this reducer.
 */
export function actSpaceHuntsV4(
  previous: SpaceHuntJournalV4,
  action: SpaceHuntActionV4,
  context: SpaceHuntContextV4,
): SpaceHuntResultV4 {
  const deny = (message: string): SpaceHuntResultV4 => ({ accepted: false, state: previous, message });
  if (action.flightHull !== context.shipId) return deny("Sélectionne la coque reconnue au chantier naval.");
  if (action.kind === "space-hunt-start") {
    if (context.elapsedGameMs !== undefined && !validPlanetaryGameTimeV1(context.elapsedGameMs))
      return deny("Temps de navigation invalide.");
    const site = spaceHuntSiteV4(action.siteId);
    if (!site) return deny("Ce site de chasse n'existe pas dans l'atlas.");
    if (previous.active) return deny("Une chasse spatiale est déjà engagée ; termine ou annule-la.");
    if (previous.sequence >= SPACE_HUNT_MAX_RUNS_V4) return deny("Carnet de chasse arrivé à sa limite.");
    const access = spaceHuntAccessV4(site, context);
    if (!access.allowed) return deny(access.reason);
    const system = GALAXY_SYSTEM_REGISTRY.find(item => item.id === site.systemId);
    const bodies = system && (context.elapsedGameMs === undefined ? system.bodies
      : projectPlanetarySystemV1(system.bodies, context.elapsedGameMs));
    const anchor = bodies?.find(body => body.id === site.anchorBodyId);
    if (!anchor || !record(action.position) ||
        !finite(action.position.x, 0, 100) || !finite(action.position.y, 0, 100) ||
        !finite(action.aspect, 0.25, 10))
      return deny("Coordonnées de départ de chasse invalides.");
    if (!isGalaxyFlightNear(
      galaxyFlightPointFromMapPosition(action.position, action.aspect),
      galaxyFlightPointFromMapPosition(anchor.position, action.aspect),
      SPACE_HUNT_APPROACH_RANGE_V4,
    )) return deny("Approche réellement le corps ou la station d'ancrage avant de lancer la chasse.");
    const sequence = previous.sequence + 1;
    const playable = createPlayableSpaceHuntV4(site.id, sequence);
    if (!playable || playable.errors.length) return deny(
      "Le plan de chasse n'a pas passé la validation du terrain 2D : départ refusé.");
    return {
      accepted: true,
      state: {
        ...previous, sequence,
        active: { runId: spaceHuntRunIdV4(sequence), siteId: site.id,
          systemId: site.systemId, shipId: context.shipId, year: context.confirmedYear },
      },
      message: "Chasse préparée : " + site.title + ". Extraction et rapport sauvegardés séparément.",
    };
  }
  const active = previous.active;
  if (!active || active.runId !== action.runId) return deny("Aucune chasse active correspondant à ce rapport.");
  if (active.shipId !== context.shipId || active.systemId !== context.currentSystemId)
    return deny("Le vaisseau doit revenir au point de départ de cette chasse.");
  if (action.kind === "space-hunt-cancel") {
    return { accepted: true, state: { ...previous, active: null },
      message: "Préparation annulée ; aucune récompense ni trophée transféré." };
  }

  const result = action.result;
  const playable = createPlayableSpaceHuntV4(active.siteId, previous.sequence);
  if (!playable || !record(result) || !playable.mission ||
      result.missionId !== playable.mission.id ||
      (result.outcome !== "success" && result.outcome !== "failed" && result.outcome !== "abandoned") ||
      !finite(result.score, 0, 1_000_000_000) ||
      !finite(result.elapsedSeconds, 0, 86_400) ||
      !integer(result.kills, 0, 100_000) ||
      !integer(result.scans, 0, 100_000) ||
      !validDate(result.completedAt) ||
      !Array.isArray(result.completedObjectiveIds) ||
      !result.completedObjectiveIds.every(id =>
        typeof id === "string" && playable.mission.objectives.some(objective => objective.id === id)) ||
      new Set(result.completedObjectiveIds).size !== result.completedObjectiveIds.length ||
      !Array.isArray(result.honorEvents) || result.honorEvents.length > 128 ||
      !result.honorEvents.every(event => record(event) &&
        (event.kind === "honorable-kill" || event.kind === "scan" ||
         event.kind === "objective" || event.kind === "violation" || event.kind === "duel")))
    return deny("Rapport de chasse illisible ou étranger à ce terrain.");
  if (result.outcome === "success" &&
      playable.mission.objectives.some(objective =>
        objective.required && !result.completedObjectiveIds.includes(objective.id)))
    return deny("Une chasse réussie doit attester ses objectifs et son extraction.");
  const honorViolations = result.honorEvents.filter(event => event.kind === "violation").length;
  const report: SpaceHuntReportV4 = {
    runId: active.runId,
    siteId: active.siteId,
    outcome: result.outcome,
    score: result.score,
    elapsedSeconds: result.elapsedSeconds,
    honorViolations,
    completedAt: result.completedAt,
  };
  return {
    accepted: true,
    state: {
      ...previous, active: null,
      reports: [...previous.reports, report].slice(-SPACE_HUNT_LOG_LIMIT_V4),
    },
    message: result.outcome === "success"
      ? "Chasse validée et archivage enregistré. Aucun personnage historique n'a été modifié."
      : "Tentative consignée. Aucun trophée de campagne ni changement de propriété.",
  };
}
