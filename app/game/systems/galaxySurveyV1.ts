import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from "../galaxyFlight";
import { orbitalSignalsInV175 } from "./orbitalSignalsV175";
import { projectPlanetarySystemV1, validPlanetaryGameTimeV1 } from './planetaryOrbitV1';

/**
 * Cartographie active inspirée de la lecture tactique des cartes spatiales.
 * Les repères préexistants restent accessibles : le balayage affine le journal
 * et n'invente aucune ressource, récompense, mission ni ennemi.
 *
 * Ce journal est une extension optionnelle du carnet V159. Les récompenses,
 * voyages et signaux V175 conservent leurs propriétaires historiques.
 */
export const GALAXY_SURVEY_RADIUS_V1 = 27;
export const GALAXY_SURVEY_MAX_PULSES_V1 = 120;
export const GALAXY_SURVEY_SILENCE_REDUCTION_V1 = 40;

export interface GalaxySurveyRecordV1 {
  systemId: string;
  pulses: number;
  exposure: number;
  bodyIds: string[];
  signalIds: string[];
}

export interface GalaxySurveyPulseV1 {
  systemId: string;
  position: GalaxyFlightPoint;
  aspect: number;
}

export type GalaxySurveyJournalV1 = GalaxySurveyRecordV1[];

export interface GalaxySurveyResultV1 {
  accepted: boolean;
  journal: GalaxySurveyJournalV1;
  message: string;
  newBodyIds: string[];
  newSignalIds: string[];
}

const validInteger = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const validNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const onlyKeys = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

export function galaxySurveyRecordV1(
  journal: readonly GalaxySurveyRecordV1[] | null | undefined,
  systemId: string,
): GalaxySurveyRecordV1 | null {
  return journal?.find(entry => entry.systemId === systemId) ?? null;
}

/**
 * Strict validation, additive to old V159 saves. Invalid receipts never reset
 * player progress or silently become an empty journal.
 */
export function readGalaxySurveyV1(raw: unknown): GalaxySurveyJournalV1 | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > GALAXY_SYSTEM_REGISTRY.length) return null;
  const parsed: GalaxySurveyJournalV1 = [];
  for (const item of raw) {
    if (!record(item) || !onlyKeys(item, ["systemId", "pulses", "exposure", "bodyIds", "signalIds"])) return null;
    const system = GALAXY_SYSTEM_REGISTRY.find(entry => entry.id === item.systemId);
    if (!system || parsed.some(entry => entry.systemId === system.id) ||
        !validInteger(item.pulses, 1, GALAXY_SURVEY_MAX_PULSES_V1) ||
        !validInteger(item.exposure, 0, 100) ||
        !Array.isArray(item.bodyIds) || !Array.isArray(item.signalIds)) return null;
    const allowedBodies = new Set(system.bodies.map(body => body.id));
    const allowedSignals = new Set(orbitalSignalsInV175(system.id).map(signal => signal.id));
    if (item.bodyIds.length > allowedBodies.size || item.signalIds.length > allowedSignals.size) return null;
    if (new Set(item.bodyIds).size !== item.bodyIds.length ||
        new Set(item.signalIds).size !== item.signalIds.length ||
        !item.bodyIds.every(id => typeof id === "string" && allowedBodies.has(id)) ||
        !item.signalIds.every(id => typeof id === "string" && allowedSignals.has(id))) return null;
    parsed.push({
      systemId: system.id,
      pulses: item.pulses,
      exposure: item.exposure,
      bodyIds: [...item.bodyIds] as string[],
      signalIds: [...item.signalIds] as string[],
    });
  }
  return parsed;
}

export function scanGalaxySurveyV1(
  existing: readonly GalaxySurveyRecordV1[],
  pulse: GalaxySurveyPulseV1,
  exposureCost: number,
  elapsedGameMs?: number,
): GalaxySurveyResultV1 {
  const deny = (message: string): GalaxySurveyResultV1 =>
    ({ accepted: false, journal: [...existing], message, newBodyIds: [], newSignalIds: [] });
  const system = GALAXY_SYSTEM_REGISTRY.find(entry => entry.id === pulse.systemId);
  if ((elapsedGameMs !== undefined && !validPlanetaryGameTimeV1(elapsedGameMs)) || !system || !record(pulse.position) ||
      !validNumber(pulse.position.x, 0, 100) || !validNumber(pulse.position.y, 0, 100) ||
      !validNumber(pulse.aspect, 0.25, 10) ||
      !validInteger(exposureCost, 1, 100)) return deny("Coordonnées de balayage invalides.");
  const old = galaxySurveyRecordV1(existing, system.id);
  if (old && old.pulses >= GALAXY_SURVEY_MAX_PULSES_V1) return deny("Journal saturé pour ce système.");
  const exposure = old?.exposure ?? 0;
  if (exposure + exposureCost > 100) return deny("Émissions saturées : passe en silence radar avant de recommencer.");
  const ship = galaxyFlightPointFromMapPosition(pulse.position, pulse.aspect);
  const closeTo = (point: GalaxyFlightPoint) =>
    isGalaxyFlightNear(ship, galaxyFlightPointFromMapPosition(point, pulse.aspect), GALAXY_SURVEY_RADIUS_V1);
  const bodies = elapsedGameMs === undefined ? system.bodies : projectPlanetarySystemV1(system.bodies, elapsedGameMs);
  const newBodyIds = bodies
    .filter(body => closeTo(body.position) && !old?.bodyIds.includes(body.id))
    .map(body => body.id);
  const newSignalIds = orbitalSignalsInV175(system.id)
    .filter(signal => signal.steps.length > 0 && closeTo(signal.steps[0].position) &&
      !old?.signalIds.includes(signal.id))
    .map(signal => signal.id);
  const updated: GalaxySurveyRecordV1 = {
    systemId: system.id,
    pulses: (old?.pulses ?? 0) + 1,
    exposure: Math.min(100, exposure + exposureCost),
    bodyIds: [...(old?.bodyIds ?? []), ...newBodyIds],
    signalIds: [...(old?.signalIds ?? []), ...newSignalIds],
  };
  return {
    accepted: true,
    journal: old
      ? existing.map(entry => entry.systemId === system.id ? updated : { ...entry })
      : [...existing, updated],
    newBodyIds,
    newSignalIds,
    message: newBodyIds.length + newSignalIds.length > 0
      ? "Balayage confirmé : " + newBodyIds.length + " corps et " + newSignalIds.length + " signaux affinés."
      : "Balayage confirmé : aucun nouveau repère dans cette portée.",
  };
}

export function silenceGalaxySurveyV1(
  existing: readonly GalaxySurveyRecordV1[],
  systemId: string,
): GalaxySurveyResultV1 {
  const old = galaxySurveyRecordV1(existing, systemId);
  if (!old || old.exposure === 0)
    return { accepted: false, journal: [...existing], message: "Aucune émission à dissiper.", newBodyIds: [], newSignalIds: [] };
  return {
    accepted: true,
    journal: existing.map(entry => entry.systemId === systemId
      ? { ...entry, exposure: Math.max(0, entry.exposure - GALAXY_SURVEY_SILENCE_REDUCTION_V1) }
      : { ...entry }),
    message: "Silence radar rétabli. La signature d'émission recule.",
    newBodyIds: [],
    newSignalIds: [],
  };
}
