/**
 * V223 · Coopération de campagne entre appareils (transport réseau).
 *
 * Bible : « campagne solo, avec coopération possible en rejoignant une partie » ; reste ouvert d'après la
 * recette du salon local : « le transport entre appareils, l'autorité de simulation en réseau ».
 *
 * Choix (proposés) :
 * - transport pair-à-pair WebRTC (canal de données), sans serveur : l'hôte et l'invité échangent deux
 *   codes de signalisation (offre puis réponse) par le moyen de leur choix ;
 * - autorité : l'hôte. Il applique chaque commande distante avec le moteur du salon existant
 *   (advanceCampaignCoopLobby) puis renvoie l'état ; l'invité ne fait qu'afficher l'état reçu ;
 * - la preuve d'acteur de l'invité est liée à la connexion au premier message (« hello ») et ne peut plus
 *   changer ; les commandes réservées à l'hôte (ouvrir, inviter, admettre, refuser, fermer) sont refusées ;
 * - numéros de séquence strictement croissants : un message rejoué ou en retard est ignoré.
 */
import {
  advanceCampaignCoopLobby, parseCampaignCoopLobby,
  type CampaignCoopIdentity, type CampaignCoopLobby, type CampaignCoopLobbyCommand,
} from "./campaignCoopLobby";

export const COOP_NET_VERSION_V223 = 1 as const;
const PROOF = /^[0-9a-f]{64}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T/;
const REMOTE_COMMANDS = ["request", "leave", "exercise-start", "exercise-move", "exercise-abandon"] as const;
type RemoteCommand = Extract<CampaignCoopLobbyCommand, { type: "request" | "exercise-start" | "exercise-move" | "exercise-abandon" }>
  | { type: "leave"; roomId: string };

export type CoopNetMessageV223 =
  | { v: 1; seq: number; type: "hello"; actorProof: string; owner: CampaignCoopIdentity; hunterName: string }
  | { v: 1; seq: number; type: "command"; command: RemoteCommand }
  | { v: 1; seq: number; type: "snapshot"; room: string | null; reason: string | null };

const rec = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const identity = (x: unknown): x is CampaignCoopIdentity =>
  rec(x) && Number.isSafeInteger(x.slotId) && typeof x.ownerCreatedAt === "string" && ISO.test(x.ownerCreatedAt) && x.ownerCreatedAt.length <= 64;

/** Décode et valide un message reçu ; null = rejeté. */
export function decodeCoopNetMessageV223(raw: string): CoopNetMessageV223 | null {
  if (typeof raw !== "string" || raw.length > 64_000) return null;
  let m: unknown;
  try { m = JSON.parse(raw); } catch { return null; }
  if (!rec(m) || m.v !== COOP_NET_VERSION_V223 || !Number.isSafeInteger(m.seq) || (m.seq as number) < 1) return null;
  if (m.type === "hello") return typeof m.actorProof === "string" && PROOF.test(m.actorProof) && identity(m.owner) &&
    typeof m.hunterName === "string" && m.hunterName.length <= 60 ? m as CoopNetMessageV223 : null;
  if (m.type === "command") return rec(m.command) && (REMOTE_COMMANDS as readonly unknown[]).includes(m.command.type) &&
    typeof m.command.roomId === "string" ? m as CoopNetMessageV223 : null;
  if (m.type === "snapshot") return (m.room === null || typeof m.room === "string") && (m.reason === null || typeof m.reason === "string")
    ? m as CoopNetMessageV223 : null;
  return null;
}
export const encodeCoopNetMessageV223 = (m: CoopNetMessageV223): string => JSON.stringify(m);

/** État d'une connexion distante, côté hôte. */
export interface CoopRemotePeerV223 {
  lastSeq: number; actorProof: string | null; owner: CampaignCoopIdentity | null; hunterName: string;
  /** Emplacement attribué par l'hôte à ce pair (les emplacements locaux de l'invité ne sont pas ceux de l'hôte). */
  seatSlot: number;
}
/** Le salon compte cinq emplacements : un pair distant reçoit le premier libre au moment de sa demande. */
export const newCoopRemotePeerV223 = (): CoopRemotePeerV223 => ({ lastSeq: 0, actorProof: null, owner: null, hunterName: "", seatSlot: 0 });
function freeSeatSlot(room: CampaignCoopLobby | null): number {
  const used = new Set(room ? [room.host, ...room.pending, ...room.guests].map(s => s.slotId) : []);
  return [1, 2, 3, 4, 5].find(n => !used.has(n)) ?? 0;
}

/**
 * Autorité de l'hôte : applique un message d'un invité distant au salon. Renvoie le nouvel état du salon,
 * l'état du pair et la réponse à envoyer (instantané du salon ou refus).
 */
export function hostHandleRemoteV223(room: CampaignCoopLobby | null, peer: CoopRemotePeerV223, raw: string,
  localOwners: readonly CampaignCoopIdentity[], now: number):
  { room: CampaignCoopLobby | null; peer: CoopRemotePeerV223; reply: CoopNetMessageV223 | null } {
  const m = decodeCoopNetMessageV223(raw);
  const snap = (r: CampaignCoopLobby | null, reason: string | null, seq: number): CoopNetMessageV223 =>
    ({ v: 1, seq, type: "snapshot", room: r ? JSON.stringify(r) : null, reason });
  if (!m || m.seq <= peer.lastSeq) return { room, peer, reply: null };
  const next = { ...peer, lastSeq: m.seq };
  if (m.type === "snapshot") return { room, peer: next, reply: null };
  if (m.type === "hello") {
    if (peer.actorProof && peer.actorProof !== m.actorProof) return { room, peer: next, reply: snap(room, "identité déjà liée", m.seq) };
    return { room, peer: { ...next, actorProof: m.actorProof, owner: { slotId: peer.seatSlot, ownerCreatedAt: m.owner.ownerCreatedAt }, hunterName: m.hunterName }, reply: snap(room, null, m.seq) };
  }
  if (!peer.actorProof || !peer.owner) return { room, peer: next, reply: snap(room, "hello requis", m.seq) };
  let command = m.command;
  if (command.type === "request") {
    if (!identity(command.owner) || command.owner.ownerCreatedAt !== peer.owner.ownerCreatedAt) return { room, peer: next, reply: snap(room, "owner", m.seq) };
    const seatSlot = peer.seatSlot || freeSeatSlot(room);
    if (!seatSlot) return { room, peer: next, reply: snap(room, "full", m.seq) };
    next.seatSlot = seatSlot;
    next.owner = { slotId: seatSlot, ownerCreatedAt: peer.owner.ownerCreatedAt };
    command = { ...command, owner: next.owner };
  }
  const result = advanceCampaignCoopLobby(room, command, peer.actorProof, [...localOwners, next.owner ?? peer.owner], now);
  return result.ok ? { room: result.room, peer: next, reply: snap(result.room, null, m.seq) }
    : { room, peer: next, reply: snap(room, result.reason, m.seq) };
}

/** Côté invité : lit l'instantané envoyé par l'hôte (validé par le parseur du salon). */
export function guestReadSnapshotV223(raw: string): { room: CampaignCoopLobby | null; reason: string | null } | null {
  const m = decodeCoopNetMessageV223(raw);
  if (!m || m.type !== "snapshot") return null;
  const room = m.room === null ? null : parseCampaignCoopLobby(m.room);
  if (m.room !== null && !room) return null;
  return { room, reason: m.reason };
}

// ——— Codes de signalisation (offre / réponse WebRTC), à copier entre appareils ———
const PREFIX = "YLC1:";
export function encodeCoopSignalV223(desc: { type: string; sdp: string }): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ t: desc.type, s: desc.sdp }));
  return PREFIX + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
}
export function decodeCoopSignalV223(code: string): { type: "offer" | "answer"; sdp: string } | null {
  const c = code.trim();
  if (!c.startsWith(PREFIX) || c.length > 40_000) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.slice(PREFIX.length)), ch => ch.charCodeAt(0))));
    return (o.t === "offer" || o.t === "answer") && typeof o.s === "string" && o.s.startsWith("v=0") ? { type: o.t, sdp: o.s } : null;
  } catch { return null; }
}

/**
 * Transport WebRTC (navigateur). Signalisation manuelle : l'hôte crée l'offre, l'invité répond, l'hôte
 * accepte la réponse. Les candidats ICE sont attendus avant de produire le code (pas de serveur).
 */
export class CoopPeerTransportV223 {
  private pc: RTCPeerConnection;
  private channel: RTCDataChannel | null = null;
  onMessage: (raw: string) => void = () => {};
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  constructor(iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }]) {
    this.pc = new RTCPeerConnection({ iceServers });
    this.pc.ondatachannel = e => this.bind(e.channel);
  }
  private bind(ch: RTCDataChannel) {
    this.channel = ch;
    ch.onmessage = e => { if (typeof e.data === "string") this.onMessage(e.data); };
    ch.onopen = () => this.onOpen();
    ch.onclose = () => this.onClose();
  }
  private async gathered(): Promise<string> {
    if (this.pc.iceGatheringState !== "complete")
      await new Promise<void>(resolve => { this.pc.onicegatheringstatechange = () => { if (this.pc.iceGatheringState === "complete") resolve(); }; });
    const d = this.pc.localDescription!;
    return encodeCoopSignalV223({ type: d.type, sdp: d.sdp });
  }
  /** Hôte : code d'offre à transmettre à l'invité. */
  async createOffer(): Promise<string> {
    this.bind(this.pc.createDataChannel("yautja-coop", { ordered: true }));
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.gathered();
  }
  /** Invité : reçoit l'offre, renvoie le code de réponse. */
  async acceptOffer(code: string): Promise<string | null> {
    const offer = decodeCoopSignalV223(code);
    if (!offer || offer.type !== "offer") return null;
    await this.pc.setRemoteDescription(offer);
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    return this.gathered();
  }
  /** Hôte : applique la réponse de l'invité. */
  async acceptAnswer(code: string): Promise<boolean> {
    const answer = decodeCoopSignalV223(code);
    if (!answer || answer.type !== "answer") return false;
    await this.pc.setRemoteDescription(answer);
    return true;
  }
  send(message: CoopNetMessageV223): boolean {
    if (this.channel?.readyState !== "open") return false;
    this.channel.send(encodeCoopNetMessageV223(message));
    return true;
  }
  close() { this.channel?.close(); this.pc.close(); }
}
