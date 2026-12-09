/** Clan archive museum. Its architecture and reconstruction technology are a project interpretation, not franchise canon. */
import { KILLER_OF_KILLERS_ID, killerOfKillersAdapter } from "./killerOfKillersDlc";
import { referenceBiomaskPathV62 } from "../biomaskCatalogueV62";
import type { BiomaskId, SaveGame } from "../types";
import { getChronicleFunctions, getChronicleRank, type ChronicleRankId } from "./clanChronicle";
import { CINEMA_GALLERY_M058, canEnterCinemaM058 } from "./mausoleumCinemaM058";
import { archiveDlcForChronicle } from "./archiveDlcMausoleum";

export const MAUSOLEUM_SOURCE = "6abc3138-4254-83eb-aff2-19352afcb596";
const mask = (id: string) => referenceBiomaskPathV62(id as BiomaskId);
export interface MausoleumMask { id: string; name: string; src: string | null; note: string }
export interface MausoleumChronicle {
  id: string; title: string; gallery: "first" | "great" | "forbidden" | "temporal";
  era: string; summary: string; portrait?: { src: string; alt: string }; masks: readonly MausoleumMask[]; archive: readonly string[];
  /** `prototype`: pre-release DLC pack (PREY 1719 detected at runtime, Killer of Killers); `standalone`: player shipped with the game (Badlands). */
  production: "not-produced" | "prototype" | "standalone"; unavailableReason: string;
}
const m = (id: string, name: string, src: string | null = mask(id)): MausoleumMask => ({ id, name, src, note: src ? "Bitmap du projet ; fidélité intégrale non certifiée." : "Représentation propre à produire ; aucun autre masque ne lui est substitué." });
const entry = (value: Omit<MausoleumChronicle, "production" | "unavailableReason">): MausoleumChronicle => {
  const pack = archiveDlcForChronicle(value.id);
  return { ...value, production: pack ? "prototype" : "not-produced", unavailableReason: pack
    ? `Le prototype ${pack.version} est conservé. Son lecteur doit être installé dans l’édition locale ou PC avant lancement.`
    : "Campagne DLC non produite et non installée. Les arènes THE PIT ne constituent pas cette campagne." };
};
export const MAUSOLEUM_CHRONICLES: readonly MausoleumChronicle[] = [
  { id: "prey", title: "Prey", gallery: "first", era: "Grandes Plaines · 1719", production: "prototype",
    summary: "Retrouve Naru, Taabe et Sarii dans les Grandes Plaines, puis revis la chasse du point de vue du Feral Predator.",
    masks: [m("feral", "Feral Predator")], archive: ["Biomask osseux", "Naru et Taabe · 22 chapitres", "Feral Predator · 15 chapitres"],
    unavailableReason: "Le pack PREY 1719 V0.6 est disponible dans les éditions locale et PC du jeu." },
  entry({ id: "predator", title: "Predator", gallery: "first", era: "1987 · jungle", summary: "Les deux parcours du prototype suivent le groupe de Dutch et la chasse de Jungle Hunter. Les raccords de terrain restent des adaptations 2D.", masks: [m("jungle", "Jungle Hunter")], archive: ["Dutch et son groupe", "Données du biomask", "Campagnes humaine et Yautja · prototype V0.3"] }),
  entry({ id: "predator-2", title: "Predator 2", gallery: "first", era: "Chasse urbaine", summary: "Le dossier de City Hunter et de Harrigan, séparé de la collection des trophées réellement acquis par ton chasseur.", masks: [m("city", "City Hunter")], archive: ["Harrigan", "Équipement de City Hunter", "Chasse urbaine · prototype V0.3"] }),
  entry({ id: "avp", title: "Alien vs. Predator", gallery: "great", era: "Rite antarctique", summary: "Trois niches pour Scar, Celtic et Chopper autour de la même chronique ; aucun des trois n’est réduit à une variante de l’autre.", masks: [m("celtic", "Celtic"), m("scar", "Scar"), m("chopper", "Chopper")], archive: ["Lex", "Épreuve du temple", "Les trois chasseurs"] }),
  entry({ id: "avp-requiem", title: "AVP Requiem", gallery: "great", era: "Intervention de Wolf", summary: "Le dossier de Wolf distingue les traces récupérées d’une reconstitution humaine. Aucun trophée n’est accordé par cette consultation.", masks: [m("wolf", "Wolf")], archive: ["Équipement de nettoyage", "Données du biomask", "Le Nettoyeur · prototype V0.7"] }),
  entry({ id: "the-predator", title: "The Predator", gallery: "great", era: "Fugitive et Upgrade", summary: "Le masque de Fugitive accompagne un dossier séparé sur l’Upgrade Predator. Aucun biomask inconnu n’est inventé pour ce dernier.", masks: [m("fugitive", "Fugitive Predator"), m("upgrade", "Upgrade Predator · dossier sans masque", null)], archive: ["Fugitive Predator", "Upgrade Predator", "Chasse croisée · prototype V0.5"] }),
  entry({ id: "predators", title: "Predators", gallery: "forbidden", era: "Réserve des Super Predators", summary: "Une galerie séparée conserve les traces des Super Predators ; elle ne les présente pas comme des héros honorés du clan.", masks: [m("berserker", "Berserker"), m("falconer", "Falconer"), m("tracker", "Tracker", "/game/interface/v213/mausolee/tracker.webp")], archive: ["Royce et les captifs", "Berserker, Falconer, Tracker", "Réserve de chasse à produire"] }),
  {
    id: "badlands", title: "Badlands", gallery: "great", era: "Chronique de Dek",
    summary: "Sur Genna, suis l’expédition de Weyland-Yutani, puis la chasse de Dek.",
    masks: [m("dek", "Dek")], archive: ["Weyland-Yutani · point de vue synthétique", "Dek · point de vue Yautja"],
    production: "standalone", unavailableReason: "Le lecteur Badlands est indisponible.",
  },
  entry({ id: "jim-hopper", title: "Jim Hopper", gallery: "first", era: "Expédition antérieure", summary: "Le prototype raconte une reconstitution originale de l’expédition de Hopper et une campagne Yautja parallèle. Les scènes hors champ du film restent des inventions du projet.", masks: [m("hopper-hunter", "Chasseur de l’expédition · attribution à vérifier", null)], archive: ["Jim Hopper et son expédition", "Deux campagnes · prototype V0.5", "Aucun masque attribué par supposition"] }),
  {
    id: KILLER_OF_KILLERS_ID, title: "Predator · Killer of Killers", gallery: "great", era: "Trois époques, une arène",
    summary: "Retrouve Ursa, Kenji et Torres à travers trois chasses, puis dans l’arène du Warlord. Une seconde campagne suit les chasseurs yautja.",
    masks: [], portrait: { src: "/game/dlc/killer-of-killers/assets/sprites/warlord.png", alt: "Le Warlord dans l’arène" },
    archive: ["Le Bouclier · Ursa", "Le Sabre · Kenji", "La Balle · Torres", "L’arène du Warlord"],
    production: "prototype", unavailableReason: "Deux campagnes jouables, avec leurs propres carnets de sauvegarde.",
  },
];
export const MAUSOLEUM_GALLERIES = [
  { id: "first", name: "Premières galeries", requiredRank: "unblooded", description: "Consultation des premiers dossiers ; le rang Young Blood ouvre l’étude rituelle." },
  { id: "great", name: "Grandes Chasses", requiredRank: "blooded", description: "Le véritable mausolée s’ouvre aux chasseurs reconnus." },
  { id: "forbidden", name: "Galerie interdite", requiredRank: "elite", description: "Archives adverses et réserves des Super Predators." },
  { id: "temporal", name: "Archives temporelles", requiredRank: "adjutant", description: "Extension Warp Universe à produire. Aucune campagne ni technologie canonique n’est affirmée ici." },
  { id: CINEMA_GALLERY_M058, name: "Chroniques du clan", requiredRank: "ancient", description: "Masque du clan et lecture du récit de Korthas." },
] as const;
const rankOrder: readonly ChronicleRankId[] = ["youngling", "unblooded", "young-blood", "blooded", "adjutant", "elite", "elder", "ancient"];
export interface MausoleumAccess { rank: ChronicleRankId; adjutant: boolean; preview: boolean }
export function mausoleumAccess(save: SaveGame | null): MausoleumAccess {
  return save ? { rank: save.prologue ? getChronicleRank(save.prologue.chronicle) ?? "youngling" : save.profile.rankId, adjutant: !!save.prologue && getChronicleFunctions(save.prologue.chronicle).includes("adjutant"), preview: false } : { rank: "youngling", adjutant: false, preview: true };
}
export function canVisitMausoleumGallery(access: MausoleumAccess, galleryId: string): boolean {
  const gallery = MAUSOLEUM_GALLERIES.find(value => value.id === galleryId);
  if (!gallery) return false;
  if (gallery.id === CINEMA_GALLERY_M058) return canEnterCinemaM058(access);
  if (access.preview) return true;
  return gallery.requiredRank === "adjutant" ? access.adjutant : rankOrder.indexOf(access.rank) >= rankOrder.indexOf(gallery.requiredRank);
}
export function canConsultMausoleum(access: MausoleumAccess, entryId: string): boolean {
  const chronicle = MAUSOLEUM_CHRONICLES.find(value => value.id === entryId);
  return !!chronicle && !access.preview && canVisitMausoleumGallery(access, chronicle.gallery) && rankOrder.indexOf(access.rank) >= rankOrder.indexOf("young-blood");
}
interface MausoleumAlcove {
  galleryId: string;
  page: number;
}

export interface MausoleumProgress {
  version: 1;
  examinedIds: string[];
  consultedIds: string[];
  /** Absent from saves written before the archive cabinet was available. */
  cabinetReadIds?: string[];
  lastCampaignReturn?: MausoleumReturnTicket;
  visited?: true;
  wallPages?: MausoleumAlcove[];
}
export const defaultMausoleumProgress = (): MausoleumProgress => ({ version: 1, examinedIds: [], consultedIds: [] });
export function normalizeMausoleumProgress(value: unknown): MausoleumProgress {
  const clean = defaultMausoleumProgress();
  if (!value || typeof value !== "object" || Array.isArray(value)) return clean;
  const v = value as Record<string, unknown>;
  if (v.version !== 1) return clean;
  const ids = new Set(MAUSOLEUM_CHRONICLES.map(entry => entry.id));
  for (const key of ["examinedIds", "consultedIds"] as const) if (Array.isArray(v[key])) clean[key] = [...new Set(v[key].filter((id): id is string => typeof id === "string" && ids.has(id)))];
  if (Array.isArray(v.cabinetReadIds)) {
    const cabinetReads = [...new Set(v.cabinetReadIds.filter(
      (id): id is string => typeof id === "string" && clean.consultedIds.includes(id),
    ))];
    if (cabinetReads.length) clean.cabinetReadIds = cabinetReads;
  }
  if (Array.isArray(v.wallPages)) {
    const pages: MausoleumAlcove[] = [];
    for (const position of v.wallPages) {
      if (!position || typeof position !== "object" || typeof position.galleryId !== "string" ||
          !mausoleumAlcoveEntries(position.galleryId, position.page).length ||
          pages.some(page => page.galleryId === position.galleryId && page.page === position.page)) continue;
      pages.push({ galleryId: position.galleryId, page: position.page });
    }
    if (pages.length) {
      clean.visited = true;
      clean.wallPages = pages;
    }
  }
  const point = readMausoleumTicket(v.lastCampaignReturn);
  if (point) clean.lastCampaignReturn = point;
  clean.examinedIds = [...new Set([...clean.examinedIds, ...clean.consultedIds])];
  return clean;
}
export function recordMausoleumVisit(progress: unknown, id: string, kind: "examined" | "consulted", access: MausoleumAccess): MausoleumProgress {
  const next = normalizeMausoleumProgress(progress), chronicle = MAUSOLEUM_CHRONICLES.find(value => value.id === id);
  if (!chronicle || access.preview || !canVisitMausoleumGallery(access, chronicle.gallery) || kind === "consulted" && !canConsultMausoleum(access, id)) return next;
  if (!next.examinedIds.includes(id)) next.examinedIds.push(id);
  if (kind === "consulted" && !next.consultedIds.includes(id)) next.consultedIds.push(id);
  return next;
}


export const MAUSOLEUM_CABINET_X = 834;
export const MAUSOLEUM_CABINET_REACH = 36;
export const MAUSOLEUM_ALCOVE_PAGE_SIZE = 3;

export const MAUSOLEUM_WALL_X = 315;
const MAUSOLEUM_WALL_REACH = 28;

interface MausoleumPosition extends MausoleumAlcove {
  actorX: number;
}

export function canReadMausoleumWall({ galleryId, page }: MausoleumAlcove, access: MausoleumAccess): boolean {
  return !access.preview && access.rank === "ancient" &&
    canVisitMausoleumGallery(access, galleryId) && mausoleumAlcoveEntries(galleryId, page).length > 0;
}

export function atMausoleumWall(position: MausoleumPosition, access: MausoleumAccess): boolean {
  return Number.isFinite(position.actorX) && Math.abs(position.actorX - MAUSOLEUM_WALL_X) <= MAUSOLEUM_WALL_REACH &&
    canReadMausoleumWall(position, access);
}

export function hasReadMausoleumWall(progress: MausoleumProgress, { galleryId, page }: MausoleumAlcove): boolean {
  return progress.wallPages?.some(entry => entry.galleryId === galleryId && entry.page === page) ?? false;
}

export function recordMausoleumWallVisit(
  progress: unknown, position: MausoleumPosition, access: MausoleumAccess,
): MausoleumProgress | null {
  if (!atMausoleumWall(position, access)) return null;
  const next = normalizeMausoleumProgress(progress);
  if (hasReadMausoleumWall(next, position)) return next;
  const { galleryId, page } = position;
  // The wall proves a walk to the alcove without granting a cabinet reading or DLC progress.
  return { ...next, visited: true, wallPages: [...(next.wallPages ?? []), { galleryId, page }] };
}

export function mausoleumAlcoveEntries(galleryId: string, page: number): readonly MausoleumChronicle[] {
  if (!Number.isSafeInteger(page) || page < 0) return [];
  const start = page * MAUSOLEUM_ALCOVE_PAGE_SIZE;
  return MAUSOLEUM_CHRONICLES.filter(chronicle => chronicle.gallery === galleryId)
    .slice(start, start + MAUSOLEUM_ALCOVE_PAGE_SIZE);
}

export function recordMausoleumCabinetReading(
  progress: unknown,
  id: string,
  position: MausoleumPosition,
  access: MausoleumAccess,
): MausoleumProgress | null {
  if (!Number.isFinite(position.actorX) ||
      Math.abs(position.actorX - MAUSOLEUM_CABINET_X) > MAUSOLEUM_CABINET_REACH ||
      position.actorX < 40 || position.actorX > 860 ||
      !mausoleumAlcoveEntries(position.galleryId, position.page).some(chronicle => chronicle.id === id) ||
      !canConsultMausoleum(access, id)) return null;
  const next = recordMausoleumVisit(progress, id, "consulted", access);
  const cabinetReadIds = [...new Set([...(next.cabinetReadIds ?? []), id])];
  return { ...next, cabinetReadIds };
}

/** Installed content must supply its own executable adapter and durable run; Pit duels never satisfy this contract. */
export interface MausoleumDlcAdapter {
  chronicleId: string; installed: boolean; owned: boolean; campaignVersion: string;
  status: "ready" | "completed" | "mastered";
  start(ticket: MausoleumReturnTicket): Promise<{ started: boolean; reason?: string; playerUrl?: string }>;
  /** How the shared Mausoleum player frames, pauses and leaves this campaign. */
  player?: MausoleumPlayerProtocol;
}
/** Per-DLC contract for the single Mausoleum player overlay. */
export interface MausoleumPlayerProtocol {
  /** Accessible name of the player dialog. */
  label: string;
  /** Title of the embedded campaign frame. */
  frameTitle: string;
  /** Optional controller reminder shown in the player toolbar. */
  hint?: string;
  /** Window event dispatched in the frame with `detail: paused` whenever the pause state changes. */
  pauseEvent?: string;
  /** Message posted to the frame when the host pauses, if no pause event is declared. Defaults to `yautja:<id>:suspend`. */
  suspendMessage?: string;
  /** Message the frame posts to its parent to return to the pedestal. */
  returnMessage?: string;
  /** Element and global the loaded frame must expose, otherwise the start is reported as failed. */
  readySelector?: string; readyGlobal?: string;
}
export type MausoleumPlayerSignal =
  | { kind: "event"; type: string; paused: boolean }
  | { kind: "message"; data: string };
/** Pause signal the host sends to a running campaign frame, or `null` when nothing is to be sent. */
export function mausoleumPlayerSignal(chronicleId: string, paused: boolean, player?: MausoleumPlayerProtocol): MausoleumPlayerSignal | null {
  if (player?.pauseEvent) return { kind: "event", type: player.pauseEvent, paused };
  return paused ? { kind: "message", data: player?.suspendMessage ?? `yautja:${chronicleId}:suspend` } : null;
}
export interface MausoleumReturnTicket { ownerCreatedAt: string; chronicleId: string; galleryId: string; actorX: number; source: "homeworld" | "menu" }
function readMausoleumTicket(value: unknown): MausoleumReturnTicket | undefined {
  if (!value || typeof value !== "object") return;
  const { ownerCreatedAt, chronicleId, galleryId, actorX, source } = value as Partial<MausoleumReturnTicket>;
  if (typeof ownerCreatedAt !== "string" || !ownerCreatedAt || typeof actorX !== "number" ||
      !Number.isFinite(actorX) || actorX < 40 || actorX > 860 || (source !== "homeworld" && source !== "menu") ||
      typeof chronicleId !== "string" || typeof galleryId !== "string" ||
      !MAUSOLEUM_CHRONICLES.some(item => item.id === chronicleId && item.gallery === galleryId)) return;
  return { ownerCreatedAt, chronicleId, galleryId, actorX, source };
}

export function mausoleumReturnPosition(progress: MausoleumProgress, owner: string | undefined,
  source: MausoleumReturnTicket["source"], access: MausoleumAccess) {
  const ticket = readMausoleumTicket(progress.lastCampaignReturn);
  if (!ticket || ticket.ownerCreatedAt !== owner || ticket.source !== source || !canConsultMausoleum(access, ticket.chronicleId)) return;
  const alcoveIndex = MAUSOLEUM_CHRONICLES.filter(item => item.gallery === ticket.galleryId)
    .findIndex(item => item.id === ticket.chronicleId);
  return { gallery: ticket.galleryId, page: Math.floor(alcoveIndex / MAUSOLEUM_ALCOVE_PAGE_SIZE), x: ticket.actorX };
}

/** Campaigns shipped with every build. Packs detected at runtime (PREY 1719) are appended by the Mausoleum. */
export const MAUSOLEUM_INSTALLED_CAMPAIGNS: readonly MausoleumDlcAdapter[] = [{
  chronicleId: "badlands", installed: true, owned: true, campaignVersion: "0.2.0", status: "ready",
  player: { label: "Predator Badlands", frameTitle: "Badlands : Dek, Weyland-Yutani et Héritages de Prime", suspendMessage: "yautja:badlands:suspend" },
  async start(ticket) {
    const owner = encodeURIComponent(ticket.ownerCreatedAt);
    return { started: true, playerUrl: `/game/dlc/predator-badlands/index.html?owner=${owner}` };
  },
}, killerOfKillersAdapter];
export const MAUSOLEUM_DLC_LABELS = {
  unavailable: "Campagne non installée",
  ready: "Campagne accessible",
  completed: "Campagne terminée",
  mastered: "Campagne maîtrisée",
} as const;
export function mausoleumDlcState(id: string, adapters: readonly MausoleumDlcAdapter[] = MAUSOLEUM_INSTALLED_CAMPAIGNS): "unavailable" | "ready" | "completed" | "mastered" {
  const adapter = adapters.find(item => item.chronicleId === id);
  return MAUSOLEUM_CHRONICLES.some(item => item.id === id) && adapter?.installed && adapter.owned && adapter.campaignVersion.trim() && typeof adapter.start === "function" ? adapter.status : "unavailable";
}
export async function launchMausoleumChronicle(ticket: MausoleumReturnTicket, access: MausoleumAccess, persistReturn: (ticket: MausoleumReturnTicket) => boolean, adapters: readonly MausoleumDlcAdapter[] = MAUSOLEUM_INSTALLED_CAMPAIGNS) {
  const chronicle = MAUSOLEUM_CHRONICLES.find(item => item.id === ticket.chronicleId);
  if (!chronicle || !readMausoleumTicket(ticket) || !canConsultMausoleum(access, ticket.chronicleId)) return { started: false, reason: "Accès ou point de retour invalide." };
  const adapter = adapters.find(item => item.chronicleId === ticket.chronicleId);
  if (!adapter || mausoleumDlcState(ticket.chronicleId, adapters) === "unavailable") return { started: false, reason: chronicle.unavailableReason };
  try {
    if (!persistReturn({ ...ticket })) return { started: false, reason: "Point de retour non sauvegardé. Aucun DLC lancé." };
  } catch { return { started: false, reason: "Point de retour non sauvegardé. Aucun DLC lancé." }; }
  try { return await adapter.start({ ...ticket }); } catch { return { started: false, reason: "Démarrage non confirmé. Le retour au piédestal reste conservé." }; }
}
export const MAUSOLEUM_RITUAL_PHASES = ["take", "inspect", "wear", "boot", "archive", "remove", "replace"] as const;
export type MausoleumRitualPhase = typeof MAUSOLEUM_RITUAL_PHASES[number];
export const MAUSOLEUM_PHASE_LABELS: Record<MausoleumRitualPhase, string> = { take: "Saisie de la reproduction d’étude", inspect: "Examen du biomask", wear: "Connexion au masque d’étude", boot: "Initialisation des archives de chasse", archive: "Consultation du dossier · aucune campagne lancée", remove: "Déconnexion du masque", replace: "Repose de la reproduction d’étude" };
