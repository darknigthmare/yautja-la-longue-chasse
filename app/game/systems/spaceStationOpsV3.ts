import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import {
  galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint,
} from "../galaxyFlight";
import { isShipId, type ShipId } from "../shipCatalogue";
import { projectPlanetarySystemV1, validPlanetaryGameTimeV1 } from './planetaryOrbitV1';

/**
 * Remote station reconnaissance. This is NOT docking/interior gameplay and
 * never grants access to a clan's stored animals, a shipyard or a human base.
 * The three authored procedures use real station IDs and navigable waypoints.
 */
export const STATION_RECON_RANGE_V3 = 7;
export const STATION_RECON_STAGE_COUNT_V3 = 3;

export interface StationReconObservationV3 {
  order: StationReconOrderV3;
  position: GalaxyFlightPoint;
  aspect: number;
  /** Recorded with new observations so moving-station proofs survive reload. */
  elapsedGameMs?: number;
}
export interface StationReconRecordV3 {
  stationId: string;
  shipId: ShipId;
  /** Must equal the number of verified, ordered flight observations. */
  stage: 1 | 2 | 3;
  observations: StationReconObservationV3[];
}
export type StationReconJournalV3 = StationReconRecordV3[];

export type StationReconOrderV3 = "station-scan" | "station-align" | "station-archive";
export interface StationReconActionV3 {
  kind: StationReconOrderV3;
  systemId: string;
  stationId: string;
  flightHull: ShipId;
  position: GalaxyFlightPoint;
  aspect: number;
}
export interface StationReconStepV3 {
  order: StationReconOrderV3;
  label: string;
  position: GalaxyFlightPoint;
}
export interface StationReconResultV3 {
  accepted: boolean;
  journal: StationReconJournalV3;
  message: string;
}

const STATION_PROFILE = Object.freeze({
  "station-pilgrim-relay": {
    type: "neutral", label: "Relais neutre", confirmedEra: false,
    protocol: "Lecture du protocole automatique ; les marchands ne sont pas un équipage recrutable.",
  },
  "station-watcher-platform": {
    type: "human-abandoned", label: "Ancien observatoire humain", confirmedEra: true,
    protocol: "Drones d'archives uniquement. Aucun soldat humain n'est considéré comme présent.",
  },
  "station-acheron-orbital-city": {
    type: "human-abandoned", label: "Habitat civil abandonné", confirmedEra: true,
    protocol: "L'habitat est archivé ; accès aux coursives non vérifié, aucune mission de pillage.",
  },
  "station-herd-sanctuary": {
    type: "yautja-protected", label: "Sanctuaire de harde", confirmedEra: false,
    protocol: "Archives écologiques protégées par les gardiens ; pas de transfert de spécimens.",
  },
  "station-vardos-shipyard": {
    type: "industrial-contested", label: "Chantier disputé", confirmedEra: false,
    protocol: "Un relevé externe ne donne ni coque, ni droit de maintenance, ni accès au chantier.",
  },
  "station-pulsar-beacon": {
    type: "unmanned", label: "Phare automatique", confirmedEra: false,
    protocol: "Balise non habitée ; les coordonnées non cartographiées ne sont pas une route jouable.",
  },
} as const);

export function stationLocationV3(stationId: string, elapsedGameMs?: number) {
  if (elapsedGameMs !== undefined && !validPlanetaryGameTimeV1(elapsedGameMs)) return null;
  for (const system of GALAXY_SYSTEM_REGISTRY) {
    if (!system.bodies.some(body => body.type === "station" && body.id === stationId)) continue;
    const bodies = elapsedGameMs === undefined ? system.bodies : projectPlanetarySystemV1(system.bodies, elapsedGameMs);
    const station = bodies.find(body => body.type === "station" && body.id === stationId);
    if (station) return { station, systemId: system.id, systemName: system.name };
  }
  return null;
}

export function stationProfileV3(stationId: string) {
  return STATION_PROFILE[stationId as keyof typeof STATION_PROFILE] ?? null;
}

export function stationReconForV3(
  journal: readonly StationReconRecordV3[] | null | undefined,
  stationId: string,
): StationReconRecordV3 | null {
  return journal?.find(entry => entry.stationId === stationId) ?? null;
}

const point = (x: number, y: number): GalaxyFlightPoint => ({
  x: Math.max(12, Math.min(77, Math.round(x * 100) / 100)),
  y: Math.max(16, Math.min(75, Math.round(y * 100) / 100)),
});

/** Staged approach through physically distinct places, still within safe bounds. */
export function stationReconStepsV3(stationId: string, elapsedGameMs?: number): readonly StationReconStepV3[] {
  const found = stationLocationV3(stationId, elapsedGameMs);
  if (!found || !stationProfileV3(stationId)) return [];
  const { x, y } = found.station.position;
  return [
    { order: "station-scan", label: "Lire la signature de la station", position: point(x, y) },
    { order: "station-align", label: "Aligner un canal externe", position: point(x + 13, y - 10) },
    { order: "station-archive", label: "Sceller le relevé de reconnaissance", position: point(x - 9, y - 16) },
  ];
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: readonly string[]) =>
  Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
const finite = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;

/** Legacy saves do not have this optional journal; forged station IDs are rejected. */
export function readStationReconV3(raw: unknown): StationReconJournalV3 | null {
  const max = Object.keys(STATION_PROFILE).length;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > max) return null;
  const journal: StationReconJournalV3 = [];
  for (const value of raw) {
    if (!record(value) || !keys(value, ["stationId", "shipId", "stage", "observations"]) ||
        typeof value.stationId !== "string" || !stationLocationV3(value.stationId) ||
        !stationProfileV3(value.stationId) || !isShipId(value.shipId) ||
        (value.stage !== 1 && value.stage !== 2 && value.stage !== 3) ||
        !Array.isArray(value.observations) || value.observations.length !== value.stage ||
        journal.some(entry => entry.stationId === value.stationId)) return null;
    const observations: StationReconObservationV3[] = [];
    for (const rawStep of value.observations) {
      if (!record(rawStep)) return null;
      const timed = Object.hasOwn(rawStep, 'elapsedGameMs');
      if (timed && !validPlanetaryGameTimeV1(rawStep.elapsedGameMs)) return null;
      const elapsedGameMs = timed ? rawStep.elapsedGameMs as number : undefined;
      const expected = stationReconStepsV3(value.stationId, elapsedGameMs)[observations.length];
      if (!expected || !keys(rawStep, ["order", "position", "aspect", ...(timed ? ['elapsedGameMs'] : [])]) ||
          rawStep.order !== expected.order || !finite(rawStep.aspect, 0.25, 10) ||
          !record(rawStep.position) ||
          !keys(rawStep.position, ["x", "y"]) ||
          !finite(rawStep.position.x, 0, 100) || !finite(rawStep.position.y, 0, 100)) return null;
      const position = { x: rawStep.position.x, y: rawStep.position.y };
      if (!isGalaxyFlightNear(
        galaxyFlightPointFromMapPosition(position, rawStep.aspect),
        galaxyFlightPointFromMapPosition(expected.position, rawStep.aspect),
        STATION_RECON_RANGE_V3,
      )) return null;
      observations.push({ order: expected.order, position, aspect: rawStep.aspect,
        ...(timed ? { elapsedGameMs } : {}) });
    }
    journal.push({
      stationId: value.stationId,
      shipId: value.shipId,
      stage: value.stage,
      observations,
    });
  }
  return journal;
}

export function performStationReconV3(
  previous: readonly StationReconRecordV3[],
  action: StationReconActionV3,
  confirmedYear: number | null,
  elapsedGameMs?: number,
): StationReconResultV3 {
  const deny = (message: string): StationReconResultV3 =>
    ({ accepted: false, journal: [...previous], message });
  if (elapsedGameMs !== undefined && !validPlanetaryGameTimeV1(elapsedGameMs))
    return deny("Temps de navigation invalide.");
  const found = stationLocationV3(action.stationId, elapsedGameMs);
  const profile = stationProfileV3(action.stationId);
  if (!found || !profile || found.systemId !== action.systemId)
    return deny("Station absente de ce système : impossible d'inventer une destination.");
  if (profile.confirmedEra && (
    confirmedYear === null || !Number.isSafeInteger(confirmedYear) ||
    confirmedYear < 2090 || confirmedYear > 2385
  )) return deny("Cette archive humaine ne permet pas une intervention hors de son époque réelle.");
  if (!finite(action.aspect, 0.25, 10) || !record(action.position) ||
      !finite(action.position.x, 0, 100) || !finite(action.position.y, 0, 100))
    return deny("Position de navigation invalide.");
  const old = stationReconForV3(previous, action.stationId);
  if (old && old.shipId !== action.flightHull)
    return deny("Seule la coque ayant commencé le relevé peut en achever le protocole.");
  const steps = stationReconStepsV3(action.stationId, elapsedGameMs);
  const expected = steps[old?.stage ?? 0];
  if (!expected) return deny("Relevé de station déjà terminé.");
  if (action.kind !== expected.order)
    return deny("Le protocole de station impose l'ordre de ses trois gestes.");
  if (!isGalaxyFlightNear(
    galaxyFlightPointFromMapPosition(action.position, action.aspect),
    galaxyFlightPointFromMapPosition(expected.position, action.aspect),
    STATION_RECON_RANGE_V3,
  )) return deny("Approche le repère du poste de veille avant le relevé.");
  const next: StationReconRecordV3 = {
    stationId: action.stationId, shipId: action.flightHull,
    stage: ((old?.stage ?? 0) + 1) as 1 | 2 | 3,
    observations: [
      ...(old?.observations ?? []),
      {
        order: expected.order,
        position: { x: action.position.x, y: action.position.y },
        aspect: action.aspect,
        ...(elapsedGameMs !== undefined ? { elapsedGameMs } : {}),
      },
    ],
  };
  return {
    accepted: true,
    journal: old
      ? previous.map(item => item.stationId === old.stationId ? next : { ...item })
      : [...previous, next],
    message: next.stage === 3
      ? "Dossier orbital archivé : " + profile.protocol
      : "Geste " + next.stage + "/3 consigné. Change de repère pour poursuivre la reconnaissance.",
  };
}
