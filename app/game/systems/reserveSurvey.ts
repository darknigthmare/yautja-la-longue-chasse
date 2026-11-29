import type { SaveGame } from "../types";
import { getChronicleRank, type ChronicleAccessContext } from "./clanChronicle";

export const RESERVE_SURVEY_LIMIT = 16;

export const RESERVE_SURVEY_SITES = [
  {
    id: "dorsale",
    name: "Dorsale d’ardoise",
    description: "Suivre la ligne de lave solidifiée en restant en vue de la navette.",
    scenery: "/game/backgrounds/volcanic-depth-v4.webp",
    stops: [
      { id: "lave", label: "Dalle de lave", x: 4 },
      { id: "corniche", label: "Pied de corniche", x: 9 },
      { id: "cretes", label: "Seuil des crêtes", x: 14 },
    ],
  },
  {
    id: "moraine",
    name: "Moraine du silence",
    description: "Suivre le front de glace depuis le point de dépose de la navette.",
    scenery: "/game/backgrounds/ice-depth-v4.webp",
    stops: [
      { id: "dalle", label: "Dalle froide", x: 3 },
      { id: "sillon", label: "Sillon de la moraine", x: 8 },
      { id: "glacier", label: "Front du glacier", x: 13 },
    ],
  },
] as const;

export type ReserveSurveySite = typeof RESERVE_SURVEY_SITES[number];
type SiteId = ReserveSurveySite["id"];
type Stop = ReserveSurveySite["stops"][number];
type StopId = Stop["id"];

export type ReserveSurveyRecord = {
  version: 1;
  ownerCreatedAt: string;
  siteId: SiteId;
  markers: StopId[];
  phase: "field" | "returned" | "archived";
};

export type ReserveSurveyCommand =
  | { type: "depart"; siteId: SiteId; expectedRevision: 0 }
  | { type: "place"; markerId: StopId; at: number; expectedRevision: number }
  | { type: "return"; at: number; expectedRevision: number }
  | { type: "archive"; expectedRevision: number };

export type ReserveSurveyResponse = { ok: boolean; message: string };

export function reserveSurveySite(siteId: string): ReserveSurveySite | undefined {
  return RESERVE_SURVEY_SITES.find(site => site.id === siteId);
}

const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));

export function normalizeReserveSurvey(value: unknown, owner: string): ReserveSurveyRecord | null {
  if (!record(value) || value.version !== 1 || value.ownerCreatedAt !== owner || typeof value.siteId !== "string") return null;
  const site = reserveSurveySite(value.siteId);
  const markers = value.markers;
  if (!site || !Array.isArray(markers) || markers.length > site.stops.length) return null;
  if (site.stops.slice(0, markers.length).some((stop, index) => markers[index] !== stop.id)) return null;
  if (value.phase !== "field" && value.phase !== "returned" && value.phase !== "archived") return null;
  if (value.phase !== "field" && markers.length !== site.stops.length) return null;
  return { version: 1, ownerCreatedAt: owner, siteId: site.id, markers: [...markers], phase: value.phase };
}

export function reserveSurveyRevision(state: ReserveSurveyRecord | null): number {
  if (!state) return 0;
  return 1 + state.markers.length + (state.phase === "field" ? 0 : state.phase === "returned" ? 1 : 2);
}

export function reserveSurveySuccessor(
  previousValue: unknown,
  nextValue: unknown,
  owner: string,
): boolean {
  const previous = normalizeReserveSurvey(previousValue, owner);
  const next = normalizeReserveSurvey(nextValue, owner);
  if ((previousValue != null && !previous) || (nextValue != null && !next)) return false;
  if (JSON.stringify(previous) === JSON.stringify(next)) return true;
  if (!next || reserveSurveyRevision(next) !== reserveSurveyRevision(previous) + 1) return false;
  return !previous || (next.siteId === previous.siteId && previous.markers.every((marker, index) => next.markers[index] === marker));
}

export function reserveSurveyAccess(save: Pick<SaveGame, "prologue" | "profile" | "clanShipDocking" | "planetArrival">,
  shipContext: ChronicleAccessContext): string | null {
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
  if (rank !== "elite" && rank !== "elder" && rank !== "ancient") return "La prospection attend la reconnaissance Elite.";
  if (!shipContext.personalShipAvailable) return "Un vaisseau personnel disponible est requis.";
  if (save.planetArrival || (save.clanShipDocking && save.clanShipDocking.status !== "free-flight")) {
    return "Termine l’insertion ou le désamarrage avant de partir en prospection.";
  }
  return null;
}

export function runReserveSurvey(
  value: unknown,
  command: ReserveSurveyCommand,
  save: Pick<SaveGame, "createdAt" | "prologue" | "profile" | "clanShipDocking" | "planetArrival">,
  shipContext: ChronicleAccessContext,
): { ok: false; message: string } | { ok: true; state: ReserveSurveyRecord; message: string } {
  const state = normalizeReserveSurvey(value, save.createdAt);
  const refuse = (message: string) => ({ ok: false as const, message });
  if ((value != null && !state) || reserveSurveyRevision(state) !== command.expectedRevision) {
    return refuse("Recharge le dernier relevé avant de poursuivre.");
  }
  if (command.type === "depart") {
    if (state) return refuse("Ce dossier contient déjà une sortie.");
    const blocked = reserveSurveyAccess(save, shipContext);
    if (blocked) return refuse(blocked);
    const site = reserveSurveySite(command.siteId);
    if (!site) return refuse("Le secteur choisi ne figure pas dans le relevé.");
    return { ok: true, state: { version: 1, ownerCreatedAt: save.createdAt, siteId: site.id, markers: [], phase: "field" },
      message: "Navette posée. Rejoins le premier repère." };
  }
  if (!state || state.phase === "archived") return refuse("Aucune sortie active dans ce dossier.");
  if (command.type === "archive") {
    if (state.phase !== "returned") return refuse("Rapporte d’abord les mesures à bord.");
    return { ok: true, state: { ...state, phase: "archived" }, message: "Rapport de reconnaissance archivé." };
  }
  if (state.phase !== "field") return refuse("Le relevé de terrain est déjà à bord.");
  const site = reserveSurveySite(state.siteId)!;
  if (command.type === "return") {
    if (state.markers.length !== site.stops.length || command.at !== 0) {
      return refuse("Pose les trois balises puis rejoins la navette.");
    }
    return { ok: true, state: { ...state, phase: "returned" }, message: "Les mesures sont à bord. Tu peux déposer le rapport." };
  }
  const stop: Stop | undefined = site.stops[state.markers.length];
  if (!stop || stop.id !== command.markerId || stop.x !== command.at) return refuse("Rejoins le repère indiqué avant de poser la balise.");
  return { ok: true, state: { ...state, markers: [...state.markers, stop.id] }, message: `Balise posée · ${stop.label}.` };
}
