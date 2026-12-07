import {
  interstellarTrafficForV2,
  type InterstellarTrafficContextV2,
  type InterstellarTrafficV2,
} from "./interstellarTrafficV2";
import {
  galaxyFlightPointFromMapPosition,
  isGalaxyFlightNear,
  type GalaxyFlightPoint,
} from "../galaxyFlight";

/**
 * Saved patrol watch, **not** a second source of ship ownership, route
 * authorization, rewards or combat. A patrol advances one discrete watch when
 * the player orders it; its movement is then smoothly interpolated by the UI.
 * A resumed save yields the same contacts and positions.
 */
export const SPACE_TRAFFIC_WATCH_MAX_V3 = 1024;
export const SPACE_TRAFFIC_WATCH_LIMIT_V3 = 24;
export const SPACE_TRAFFIC_INTERACTION_RANGE_V3 = 8;
export const SPACE_TRAFFIC_SHADOW_STEPS_V3 = 3;

export interface SpaceTrafficObservationV3 {
  tick: number;
  position: GalaxyFlightPoint;
  aspect: number;
}
export interface SpaceTrafficContactReportV3 {
  id: string;
  identified: boolean;
  hailed: boolean;
  tracks: number;
  lastTrackTick: number;
  /** A declared contact must have a genuine in-range observation on record. */
  scanObservation: SpaceTrafficObservationV3;
  hailObservation?: SpaceTrafficObservationV3;
  shadowObservations: SpaceTrafficObservationV3[];
}

export interface SpaceTrafficWatchV3 {
  systemId: string;
  year: number | null;
  tick: number;
  reports: SpaceTrafficContactReportV3[];
}
export type SpaceTrafficJournalV3 = SpaceTrafficWatchV3[];

export type SpaceTrafficActionV3 =
  | { kind: "traffic-watch"; systemId: string; flightHull: string }
  | {
      kind: "traffic-identify" | "traffic-hail" | "traffic-shadow";
      systemId: string;
      contactId: string;
      flightHull: string;
      position: GalaxyFlightPoint;
      aspect: number;
    };

export interface SpaceTrafficResultV3 {
  accepted: boolean;
  journal: SpaceTrafficJournalV3;
  message: string;
}

export interface MovingSpaceContactV3 extends InterstellarTrafficV2 {
  headingDegrees: number;
  patrolTick: number;
}

const record = (input: unknown): input is Record<string, unknown> =>
  input !== null && typeof input === "object" && !Array.isArray(input);
const exact = (input: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(input).length === keys.length && keys.every(key => Object.hasOwn(input, key));
const integer = (input: unknown, min: number, max: number): input is number =>
  typeof input === "number" && Number.isSafeInteger(input) && input >= min && input <= max;
const bounded = (input: unknown, min: number, max: number): input is number =>
  typeof input === "number" && Number.isFinite(input) && input >= min && input <= max;
const era = (input: unknown): input is number | null =>
  input === null || integer(input, 1, 2500);
const snap = (value: number) => Math.round(value * 100) / 100;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** Movement stays in its original part of the system, avoiding fake interstellar teleportation. */
export function patrolContactPositionV3(
  contact: Pick<InterstellarTrafficV2, "id" | "x" | "y" | "faction">,
  tick: number,
): GalaxyFlightPoint {
  const phase = contact.id.split("").reduce((total, c) =>
    (Math.imul(total, 31) + c.charCodeAt(0)) >>> 0, 7) % 628 / 100;
  const speed = contact.faction === "clan-ship" ? 0.23 : contact.faction === "renegade" ? 0.55 : 0.38;
  const radius = contact.faction === "clan-ship" ? 5 : 8;
  const radians = phase + Math.max(0, tick) * speed;
  return {
    x: snap(clamp(contact.x + radius * (Math.cos(radians) - Math.cos(phase)), 7, 86)),
    y: snap(clamp(contact.y + radius * 0.62 * (Math.sin(radians) - Math.sin(phase)), 12, 82)),
  };
}

export function trafficWatchForV3(
  journal: readonly SpaceTrafficWatchV3[] | null | undefined,
  systemId: string,
  year: number | null,
): SpaceTrafficWatchV3 | null {
  return journal?.find(watch => watch.systemId === systemId && watch.year === year) ?? null;
}

export function movingTrafficForV3(
  context: InterstellarTrafficContextV2,
  journal: readonly SpaceTrafficWatchV3[] | null | undefined,
): MovingSpaceContactV3[] {
  const year = context.confirmedYear ?? null;
  const tick = trafficWatchForV3(journal, context.systemId, year)?.tick ?? 0;
  return interstellarTrafficForV2(context).map(contact => {
    const position = patrolContactPositionV3(contact, tick);
    const forward = patrolContactPositionV3(contact, tick + 1);
    return {
      ...contact, ...position,
      headingDegrees: (Math.atan2(forward.y - position.y, forward.x - position.x) * 180 / Math.PI + 360) % 360,
      patrolTick: tick,
    };
  });
}

function verifiedObservationV3(
  raw: unknown,
  contact: InterstellarTrafficV2,
  maxTick: number,
): SpaceTrafficObservationV3 | null {
  if (!record(raw) || !exact(raw, ["tick", "position", "aspect"]) ||
      !integer(raw.tick, 0, maxTick) || !bounded(raw.aspect, 0.25, 10) ||
      !record(raw.position) || !exact(raw.position, ["x", "y"]) ||
      !bounded(raw.position.x, 0, 100) || !bounded(raw.position.y, 0, 100)) return null;
  const position = { x: raw.position.x, y: raw.position.y };
  const expected = patrolContactPositionV3(contact, raw.tick);
  if (!isGalaxyFlightNear(
    galaxyFlightPointFromMapPosition(position, raw.aspect),
    galaxyFlightPointFromMapPosition(expected, raw.aspect),
    SPACE_TRAFFIC_INTERACTION_RANGE_V3,
  )) return null;
  return { tick: raw.tick, position, aspect: raw.aspect };
}

/** Read-only, strict optional save field; no empty or fabricated sources. */
export function readSpaceTrafficJournalV3(
  raw: unknown,
  ownerCreatedAt: string,
): SpaceTrafficJournalV3 | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > SPACE_TRAFFIC_WATCH_LIMIT_V3 ||
      typeof ownerCreatedAt !== "string" || !ownerCreatedAt.trim()) return null;
  const result: SpaceTrafficJournalV3 = [];
  for (const value of raw) {
    if (!record(value) || !exact(value, ["systemId", "year", "tick", "reports"]) ||
        typeof value.systemId !== "string" || !era(value.year) ||
        !integer(value.tick, 0, SPACE_TRAFFIC_WATCH_MAX_V3) ||
        !Array.isArray(value.reports)) return null;
    const validContacts = interstellarTrafficForV2({
      systemId: value.systemId,
      campaignOwner: ownerCreatedAt,
      confirmedYear: value.year,
    });
    if (!validContacts.length ||
        result.some(existing => existing.systemId === value.systemId && existing.year === value.year) ||
        value.reports.length > validContacts.length) return null;
    const reports: SpaceTrafficContactReportV3[] = [];
    for (const entry of value.reports) {
      if (!record(entry) || !exact(entry, ["id", "identified", "hailed", "tracks", "lastTrackTick",
            "scanObservation", "shadowObservations",
            ...(Object.hasOwn(entry, "hailObservation") ? ["hailObservation"] : [])]) ||
          typeof entry.id !== "string" ||
          reports.some(report => report.id === entry.id) ||
          entry.identified !== true || typeof entry.hailed !== "boolean" ||
          !integer(entry.tracks, 0, SPACE_TRAFFIC_SHADOW_STEPS_V3) ||
          !integer(entry.lastTrackTick, -1, value.tick) ||
          !Array.isArray(entry.shadowObservations) ||
          entry.shadowObservations.length !== entry.tracks ||
          Object.hasOwn(entry, "hailObservation") !== entry.hailed) return null;
      const contact = validContacts.find(candidate => candidate.id === entry.id);
      if (!contact || (contact.faction === "engineer" && entry.hailed)) return null;
      const scanObservation = verifiedObservationV3(entry.scanObservation, contact, value.tick);
      if (!scanObservation) return null;
      const hailObservation = entry.hailed
        ? verifiedObservationV3(entry.hailObservation, contact, value.tick)
        : null;
      if (entry.hailed && (!hailObservation || hailObservation.tick < scanObservation.tick)) return null;
      const shadowObservations: SpaceTrafficObservationV3[] = [];
      for (const observation of entry.shadowObservations) {
        const verified = verifiedObservationV3(observation, contact, value.tick);
        if (!verified || verified.tick < scanObservation.tick ||
            (shadowObservations.length &&
              verified.tick <= shadowObservations[shadowObservations.length - 1].tick)) return null;
        shadowObservations.push(verified);
      }
      if ((shadowObservations.at(-1)?.tick ?? -1) !== entry.lastTrackTick) return null;
      reports.push({
        id: entry.id, identified: true, hailed: entry.hailed,
        tracks: entry.tracks, lastTrackTick: entry.lastTrackTick,
        scanObservation,
        ...(hailObservation ? { hailObservation } : {}),
        shadowObservations,
      });
    }
    result.push({ systemId: value.systemId, year: value.year, tick: value.tick, reports });
  }
  return result;
}

const hailResponse = (contact: InterstellarTrafficV2): string => {
  switch (contact.faction) {
    case "yautja": return "Réponse cryptée d'un chasseur. Il reconnait le signal, sans accepter d'être recruté.";
    case "clan-ship": return "Le poste de veille accuse réception. L'autorisation d'accostage reste régie par le clan.";
    case "renegade": return "Aucune réponse fiable. Un comportement suspect ne constitue pas un jugement Bad Blood.";
    case "uscm": return "Signal militaire humain reçu. Aucune négociation ni abordage hors mission autorisée.";
    case "human-civilian": return "Le cargo répond sur un canal civil. Aucun droit de chasse sur des non-combattants.";
    default: return "Signal impossible à identifier. Approche risquée : aucun protocole de contact autorisé.";
  }
};

export function actSpaceTrafficPatrolV3(
  previous: readonly SpaceTrafficWatchV3[],
  action: SpaceTrafficActionV3,
  ownerCreatedAt: string,
  confirmedYear: number | null,
): SpaceTrafficResultV3 {
  const deny = (message: string): SpaceTrafficResultV3 =>
    ({ accepted: false, journal: [...previous], message });
  if (!era(confirmedYear)) return deny("Époque du voyage invalide.");
  const context = {
    systemId: action.systemId, campaignOwner: ownerCreatedAt, confirmedYear,
  } satisfies InterstellarTrafficContextV2;
  const contacts = interstellarTrafficForV2(context);
  if (!contacts.length) return deny("Aucun secteur de patrouille connu.");
  const original = trafficWatchForV3(previous, action.systemId, confirmedYear);
  const old: SpaceTrafficWatchV3 = original ?? {
    systemId: action.systemId, year: confirmedYear, tick: 0, reports: [],
  };
  if (!original && previous.length >= SPACE_TRAFFIC_WATCH_LIMIT_V3)
    return deny("La capacité du journal de patrouille est atteinte.");
  let changed: SpaceTrafficWatchV3;
  let message: string;
  if (action.kind === "traffic-watch") {
    if (old.tick >= SPACE_TRAFFIC_WATCH_MAX_V3)
      return deny("Le carnet de patrouille a atteint sa limite.");
    changed = { ...old, tick: old.tick + 1 };
    message = "Nouvelle fenêtre de surveillance. Les contacts ont changé de position.";
  } else {
    if (!record(action.position) || !bounded(action.position.x, 0, 100) ||
        !bounded(action.position.y, 0, 100) || !bounded(action.aspect, 0.25, 10))
      return deny("Coordonnées de vol impossibles.");
    const contact = contacts.find(candidate => candidate.id === action.contactId);
    if (!contact) return deny("Ce contact n'existe pas dans l'époque et le système actuels.");
    const position = patrolContactPositionV3(contact, old.tick);
    if (!isGalaxyFlightNear(
      galaxyFlightPointFromMapPosition(action.position, action.aspect),
      galaxyFlightPointFromMapPosition(position, action.aspect),
      SPACE_TRAFFIC_INTERACTION_RANGE_V3,
    )) return deny("Le contact a quitté la portée de ton poste de veille.");
    const prevReport = old.reports.find(report => report.id === contact.id);
    const observation: SpaceTrafficObservationV3 = {
      tick: old.tick, position: { x: action.position.x, y: action.position.y },
      aspect: action.aspect,
    };
    const report: SpaceTrafficContactReportV3 = prevReport ? { ...prevReport } : {
      id: contact.id, identified: true, hailed: false, tracks: 0, lastTrackTick: -1,
      scanObservation: observation, shadowObservations: [],
    };
    if (action.kind === "traffic-identify") {
      if (prevReport) return deny("Signature déjà identifiée et consignée.");
      message = "Silhouette et transpondeur relevés dans le journal de chasse.";
    } else if (action.kind === "traffic-hail") {
      if (!prevReport) return deny("Identifie le contact avant de lui adresser un appel.");
      if (prevReport.hailed) return deny("Ce canal a déjà été ouvert pour ce contact.");
      if (contact.faction === "engineer") return deny("Aucun canal de communication fiable : trace encore inconnue.");
      report.hailed = true;
      report.hailObservation = observation;
      message = hailResponse(contact);
    } else {
      if (!prevReport) return deny("Identifie le contact avant la filature.");
      if (prevReport.tracks >= SPACE_TRAFFIC_SHADOW_STEPS_V3) return deny("La trajectoire est déjà reconstituée.");
      if (prevReport.lastTrackTick === old.tick) return deny("Le contact n'a pas encore changé de position ; avance une fenêtre de veille.");
      report.tracks += 1;
      report.lastTrackTick = old.tick;
      report.shadowObservations = [...report.shadowObservations, observation];
      message = report.tracks === SPACE_TRAFFIC_SHADOW_STEPS_V3
        ? "Trois relèvements distincts : la trajectoire de chasse est reconstituée et archivée."
        : "Relèvement de filature consigné. Observe son déplacement avant le prochain.";
    }
    changed = {
      ...old,
      reports: prevReport
        ? old.reports.map(entry => entry.id === contact.id ? report : entry)
        : [...old.reports, report],
    };
  }
  return {
    accepted: true,
    journal: original
      ? previous.map(entry => entry.systemId === old.systemId && entry.year === old.year ? changed : entry)
      : [...previous, changed],
    message,
  };
}
