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
 * - l'hôte attribue une preuve d'acteur à chaque connexion ; le « hello » du client ne confère aucune
 *   autorité. Les commandes de gestion et de départ/interruption d'exercice restent locales à l'hôte ;
 * - numéros de séquence strictement croissants : un message rejoué ou en retard est ignoré.
 */
import {
  advanceCampaignCoopLobby, campaignCoopRemoteCandidatesV223, parseCampaignCoopLobby,
  type CampaignCoopIdentity, type CampaignCoopLobby, type CampaignCoopLobbyCommand,
} from "./campaignCoopLobby";

export const COOP_NET_VERSION_V223 = 1 as const;
const PROOF = /^[0-9a-f]{64}$/;
const ROOM = /^[0-9a-f]{32}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T/;
const REMOTE_COMMANDS = ["request", "leave", "exercise-move"] as const;
type RemoteCommand = Extract<CampaignCoopLobbyCommand, { type: "request" | "exercise-move" }>
  | { type: "leave"; roomId: string };

export type CoopNetMessageV223 =
  | { v: 1; seq: number; type: "hello"; actorProof: string; owner: CampaignCoopIdentity; hunterName: string }
  | { v: 1; seq: number; type: "command"; command: RemoteCommand }
  | { v: 1; seq: number; type: "snapshot"; room: string | null; reason: string | null };

const rec = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const identity = (x: unknown): x is CampaignCoopIdentity =>
  rec(x) && Number.isSafeInteger(x.slotId) && (x.slotId as number) >= 1 && (x.slotId as number) <= 5 &&
  typeof x.ownerCreatedAt === "string" && ISO.test(x.ownerCreatedAt) && Number.isFinite(Date.parse(x.ownerCreatedAt)) && x.ownerCreatedAt.length <= 64;

/** Décode et valide un message reçu ; null = rejeté. */
export function decodeCoopNetMessageV223(raw: string): CoopNetMessageV223 | null {
  if (typeof raw !== "string" || raw.length > 64_000) return null;
  let m: unknown;
  try { m = JSON.parse(raw); } catch { return null; }
  if (!rec(m) || m.v !== COOP_NET_VERSION_V223 || !Number.isSafeInteger(m.seq) || (m.seq as number) < 1) return null;
  if (m.type === "hello") return typeof m.actorProof === "string" && PROOF.test(m.actorProof) && identity(m.owner) &&
    typeof m.hunterName === "string" && m.hunterName.length <= 60 ? m as CoopNetMessageV223 : null;
  if (m.type === "command") {
    const c = m.command;
    if (!rec(c) || !(REMOTE_COMMANDS as readonly unknown[]).includes(c.type) || typeof c.roomId !== "string" || !ROOM.test(c.roomId)) return null;
    if (c.type === "request" && (!identity(c.owner) || typeof c.invitationHash !== "string" || !PROOF.test(c.invitationHash))) return null;
    if (c.type === "exercise-move" && (!Number.isSafeInteger(c.exerciseId) || (c.exerciseId as number) < 1 ||
      !Number.isInteger(c.passage) || (c.passage as number) < 0 || (c.passage as number) > 2 ||
      !["trace-left", "trace-right", "take-anchor", "take-brace", "advance"].includes(c.move as string))) return null;
    return m as CoopNetMessageV223;
  }
  if (m.type === "snapshot") return (m.room === null || typeof m.room === "string") && (m.reason === null || typeof m.reason === "string")
    ? m as CoopNetMessageV223 : null;
  return null;
}
export const encodeCoopNetMessageV223 = (m: CoopNetMessageV223): string => JSON.stringify(m);

/** Le hash courant autorise une demande : il ne traverse jamais le réseau avant consommation. */
export function campaignCoopSnapshotV223(room: CampaignCoopLobby | null, seq: number, reason: string | null = null): CoopNetMessageV223 {
  return { v: 1, seq, type: "snapshot", room: room ? JSON.stringify({ ...room, invitationHash: null }) : null, reason };
}

/** État d'une connexion distante, côté hôte. */
export interface CoopRemotePeerV223 {
  lastSeq: number; actorProof: string | null; owner: CampaignCoopIdentity | null; hunterName: string;
  /** Le jeton du client ne sert qu'à détecter une modification du hello. */
  helloProof: string | null;
  roomId: string | null;
  /** Emplacement attribué par l'hôte à ce pair (les emplacements locaux de l'invité ne sont pas ceux de l'hôte). */
  seatSlot: number;
}
/** Le salon compte cinq emplacements : un pair distant reçoit le premier libre au moment de sa demande. */
export const newCoopRemotePeerV223 = (): CoopRemotePeerV223 => ({ lastSeq: 0, actorProof: null, helloProof: null, roomId: null, owner: null, hunterName: "", seatSlot: 0 });

function issueRemoteProofV223(room: CampaignCoopLobby, claimed: string): string | null {
  const taken = new Set([claimed, room.host.proof, ...room.pending.map(s => s.proof), ...room.guests.map(s => s.proof)]);
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
      const proof = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      if (!taken.has(proof)) return proof;
    }
  } catch { /* La connexion reste sans autorité si l'aléa sécurisé est indisponible. */ }
  return null;
}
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
  const snap = (r: CampaignCoopLobby | null, reason: string | null, seq: number) => campaignCoopSnapshotV223(r, seq, reason);
  if (!m || m.seq <= peer.lastSeq) return { room, peer, reply: null };
  const next = { ...peer, lastSeq: m.seq };
  if (m.type === "snapshot") return { room, peer: next, reply: null };
  if (m.type === "hello") {
    if (!room || room.closed || room.expiresAt <= now || !localOwners.some(owner =>
      owner.slotId === room.host.slotId && owner.ownerCreatedAt === room.host.ownerCreatedAt))
      return { room, peer: next, reply: snap(room, "stale", m.seq) };
    if (peer.actorProof) {
      if (peer.helloProof !== m.actorProof || peer.owner?.ownerCreatedAt !== m.owner.ownerCreatedAt || peer.roomId !== room.id)
        return { room, peer: next, reply: snap(room, "identité déjà liée", m.seq) };
      return { room, peer: next, reply: snap(room, null, m.seq) };
    }
    if ([room.host, ...room.pending, ...room.guests].some(seat => seat.proof === m.actorProof))
      return { room, peer: next, reply: snap(room, "identité réservée", m.seq) };
    const actorProof = issueRemoteProofV223(room, m.actorProof);
    if (!actorProof) return { room, peer: next, reply: snap(room, "unavailable", m.seq) };
    return { room, peer: { ...next, actorProof, helloProof: m.actorProof, roomId: room.id,
      owner: { slotId: peer.seatSlot, ownerCreatedAt: m.owner.ownerCreatedAt },
      hunterName: m.hunterName.trim() || "Chasseur distant" }, reply: snap(room, null, m.seq) };
  }
  if (!peer.actorProof || !peer.owner) return { room, peer: next, reply: snap(room, "hello requis", m.seq) };
  if (!room || peer.roomId !== room.id || peer.actorProof === room.host.proof)
    return { room, peer: next, reply: snap(room, "host", m.seq) };
  let command = m.command;
  if (command.type === "request") {
    if (!identity(command.owner) || command.owner.ownerCreatedAt !== peer.owner.ownerCreatedAt) return { room, peer: next, reply: snap(room, "owner", m.seq) };
    const currentSeat = [...room.pending, ...room.guests].find(seat => seat.proof === peer.actorProof);
    const seatSlot = currentSeat?.slotId ?? freeSeatSlot(room);
    if (!seatSlot) return { room, peer: next, reply: snap(room, "full", m.seq) };
    next.seatSlot = seatSlot;
    next.owner = { slotId: seatSlot, ownerCreatedAt: peer.owner.ownerCreatedAt };
    command = { type: "request", roomId: command.roomId, invitationHash: command.invitationHash, owner: next.owner };
  }
  const result = advanceCampaignCoopLobby(room, command, peer.actorProof,
    [...localOwners, ...campaignCoopRemoteCandidatesV223(room), next.owner ?? peer.owner], now);
  if (!result.ok) return { room, peer: { ...peer, lastSeq: m.seq }, reply: snap(room, result.reason, m.seq) };
  const accepted = command.type === "request" ? { ...result.room, pending: result.room.pending.map(seat =>
    seat.proof === peer.actorProof ? { ...seat, remoteV223: { hunterName: peer.hunterName } } : seat) } : result.room;
  const acceptedPeer = command.type === "leave" ? { ...next, seatSlot: 0, owner: { ...peer.owner, slotId: 0 } } : next;
  return { room: accepted, peer: acceptedPeer, reply: snap(accepted, null, m.seq) };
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
    if (this.pc.iceGatheringState !== "complete") {
      await new Promise<void>(resolve => {
        // Un STUN indisponible ne doit pas bloquer l'échange sur un même réseau local.
        const finish = () => { clearTimeout(timeout); this.pc.onicegatheringstatechange = null; resolve(); };
        const timeout = setTimeout(finish, 10_000);
        this.pc.onicegatheringstatechange = () => { if (this.pc.iceGatheringState === "complete") finish(); };
      });
    }
    const d = this.pc.localDescription;
    if (!d) throw new Error("La connexion a été fermée pendant la préparation du code.");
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
