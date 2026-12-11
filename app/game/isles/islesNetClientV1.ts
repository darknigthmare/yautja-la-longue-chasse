import {buildIslesHunterAppearanceV269, createIslesPresentationStoreV269, islesPresentationSessionV269, parseIslesPresentationFrameV269,
  ISLES_PRESENTATION_LIMITS_V269, type IslesAppearancePacketV269, type IslesHunterAppearanceV269,
  type IslesHunterPresentationFrameV269, type IslesHunterPresentationViewV269} from "./islesHunterPresentationV269";
import {createIslesVocalSenderV270, createIslesVocalStoreV270,
  type IslesVocalEventV270, type IslesVocalViewV270} from "./islesVocalProtocolV270";
import {ISLES_BIOMASK_NETWORK_LIMITS_V3, parseIslesBiomaskSnapshotV3, type IslesBiomaskSnapshotV3} from "./islesBiomaskNetworkV3";
import {hunterBiomaskIdentityV2} from "../systems/biomaskIdentityV2";
import {createIslesBiomaskSfxSenderV4,createIslesBiomaskSfxStoreV4,type IslesBiomaskSfxViewV4} from "./islesBiomaskSfxProtocolV4";
import type {IslesBiomaskSfxEventV4} from "./islesBiomaskSfxV4";
/** The Isles V1 · browser side of the test-island room (scripts/serve-isles-room-v1.mjs). */
import {ISLES_PROTOCOL_V1, interpolatePlayerV1, parseIslesServerMessageV1, type IslesNetPlayerV1, type IslesNetPreyV1} from "./islesRoomV1";

export type IslesNetStatusV1 = "connecting" | "open" | "full" | "closed" | "error";

/** Accepts the optional loopback room at its exact path. */
export function islesRoomUrlV1(value: string): string | null {
  try {
    const url = new URL(value.trim());
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (!local || url.protocol !== "ws:" || url.username || url.password || url.search || url.hash || url.pathname !== "/isles") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export interface IslesNetClientV1 {
  readonly status: IslesNetStatusV1;
  readonly id: string | null;
  readonly spawn: {x: number; z: number} | null;
  readonly feed: string[];
  /** Position to adopt after the server refused a move. Read once. */
  takeCorrection(): {x: number; y: number; z: number} | null;
  sendInput(actor: {x: number; y: number; z: number; facing: number; cloaked: boolean}): void;
  strike(target: string): void;
  sendAppearance(profile: IslesHunterAppearanceV269): boolean;
  sendPresentation(frame: IslesHunterPresentationFrameV269): boolean;
  sendBiomask(snapshot: IslesBiomaskSnapshotV3): boolean;
  sendBiomaskSfx(event: IslesBiomaskSfxEventV4): boolean;
  biomaskSfx(id: string, now?: number): IslesBiomaskSfxViewV4 | null;
  presentation(id: string, now?: number): IslesHunterPresentationViewV269 | null;
  sendVocal(event: IslesVocalEventV270): boolean;
  vocal(id: string, now?: number): IslesVocalViewV270 | null;
  /** Remote players and the prey, interpolated `delayMs` in the past. */
  view(delayMs: number): {players: IslesNetPlayerV1[]; self: IslesNetPlayerV1 | null; prey: IslesNetPreyV1 | null; serverTime: number};
  close(): void;
}

export function createIslesNetClientV1(url: string, name: string, onChange: () => void): IslesNetClientV1 {
  let status: IslesNetStatusV1 = "connecting", id: string | null = null, spawn: {x: number; z: number} | null = null;
  let correction: {x: number; y: number; z: number} | null = null, seq = 0;
  const feed: string[] = [];
  const session = islesPresentationSessionV269(), cosmetics = createIslesPresentationStoreV269();
  const vocals = createIslesVocalStoreV270(cosmetics.clock);
  const maskSounds=createIslesBiomaskSfxStoreV4((peer,now)=>{
    const clock=cosmetics.clock(peer),profile=cosmetics.view(peer,now)?.profile;
    return clock&&profile?{clock,maskId:hunterBiomaskIdentityV2(profile.appearance)}:null;
  });
  let localAppearance: IslesAppearancePacketV269 | null = null, appearanceKey = "", appearanceSent = 0;
  let appearanceAt = -Infinity, presentationAt = -Infinity, presentationSeq = 0, presentationRevision = 0, snapshotTick = -1;
  let biomaskAt = -Infinity, biomaskSeq = 0;
  let localBiomask: {revision:number;snapshot:IslesBiomaskSnapshotV3}|null=null;
  let localBiomaskBlocked=true;
  const buffer: {time: number; receivedAt: number; players: IslesNetPlayerV1[]; prey: IslesNetPreyV1}[] = [];
  const path = islesRoomUrlV1(url);
  if (!path) throw new TypeError("Adresse locale de la salle The Isles requise.");
  const socket = new WebSocket(path);
  const vocalSender = createIslesVocalSenderV270(session, () => performance.now(), packet => {
    if (status !== "open" || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify({t: "vocal", packet})); return true;
  });
  const maskSoundSender=createIslesBiomaskSfxSenderV4(session,()=>performance.now(),packet=>{
    if(status!=="open"||socket.readyState!==WebSocket.OPEN)return false;
    socket.send(JSON.stringify({t:"biomask-sfx",packet}));return true;
  });
  const note = (text: string) => { feed.push(text); if (feed.length > 6) feed.shift(); onChange(); };
  const clearRoom = () => { cosmetics.clear(); vocals.clear(); vocalSender.clear(); maskSounds.clear(); maskSoundSender.clear();localBiomask=null;buffer.splice(0); correction = null; };
  const flushAppearance = () => {
    if (!localAppearance || status !== "open" || socket.readyState !== WebSocket.OPEN) return false;
    if (appearanceSent === localAppearance.revision) return true;
    const now = performance.now(); if (now - appearanceAt < ISLES_PRESENTATION_LIMITS_V269.appearanceIntervalMs) return false;
    socket.send(JSON.stringify({t: "appearance", packet: localAppearance})); appearanceAt = now; appearanceSent = localAppearance.revision; return true;
  };
  socket.addEventListener("open", () => socket.send(JSON.stringify({t: "hello", name, protocol: ISLES_PROTOCOL_V1, presentationSession: session})));
  socket.addEventListener("message", event => {
    if (status === "closed" || status === "full") return;
    const message = parseIslesServerMessageV1(String(event.data));
    if (!message) return;
    if (message.t === "welcome") { status = "open"; id = message.id; spawn = message.spawn; flushAppearance(); note("Connecté à la salle (" + message.maxPlayers + " places)."); }
    else if (message.t === "full") { status = "full"; note("Salle complète : " + message.maxPlayers + " chasseurs au plus."); }
    else if (message.t === "snapshot") {
      if (message.tick <= snapshotTick || message.time < (buffer[buffer.length - 1]?.time ?? -Infinity)) return;
      snapshotTick = message.tick; cosmetics.sync(message.players); vocals.sync(message.players);maskSounds.sync(message.players,performance.now());
      buffer.push({time: message.time, receivedAt: performance.now(), players: message.players, prey: message.prey});
      while (buffer.length > 30) buffer.shift();
      onChange();
    } else if (message.t === "appearance") { if (message.id !== id && cosmetics.appearance(message.id, message.packet, performance.now())) onChange(); }
    else if (message.t === "presentation") { if (message.id !== id && cosmetics.receivePresentation(message.id, message.packet, performance.now()).accepted) onChange(); }
    else if (message.t === "biomask") {
      const now=performance.now();
      if(message.id!==id&&cosmetics.biomask(message.id,message.packet,now)){maskSounds.observeBiomask(message.id,message.packet,now);onChange();}
    }
    else if(message.t==="biomask-sfx") {if(message.id!==id){maskSounds.receive(message.id,message.packet,performance.now());onChange();}}
    else if (message.t === "vocal") {
      if (message.id !== id) {
        vocals.receive(message.id, message.packet, performance.now());
        // Rejected newer events may consume a sequence and silence its old voice.
        onChange();
      }
    }
    else if (message.t === "correction") correction = {x: message.x, y: message.y, z: message.z};
    else if (message.t === "kill") note((message.by === id ? "Vous abattez" : message.name + " abat") + " le sanglier.");
    else if (message.t === "strike-result" && !message.ok && message.reason) note("Coup refusé : " + message.reason + ".");
    else if (message.t === "left") {
      for (const snapshot of buffer) snapshot.players = snapshot.players.filter(p => p.id !== message.id);
      cosmetics.sync(buffer[buffer.length - 1]?.players ?? []); vocals.sync(buffer[buffer.length - 1]?.players ?? []);
      maskSounds.sync(buffer[buffer.length - 1]?.players ?? [],performance.now());note("Un chasseur quitte l’île.");
    }
  });
  socket.addEventListener("close", () => { if (status !== "full") status = "closed"; clearRoom(); onChange(); });
  socket.addEventListener("error", () => { status = "error"; clearRoom(); onChange(); });
  return {
    get status() { return status; },
    get id() { return id; },
    get spawn() { return spawn; },
    feed,
    takeCorrection() { const value = correction; correction = null; return value; },
    sendInput(actor) {
      if (status !== "open" || socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify({t: "input", seq: ++seq, x: actor.x, y: actor.y, z: actor.z, facing: actor.facing, cloaked: actor.cloaked}));
    },
    strike(target) {
      if (status === "open" && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t: "strike", seq: ++seq, target}));
    },
    sendAppearance(profile) {
      const clean = buildIslesHunterAppearanceV269(profile); if (!clean) return false;
      const key = JSON.stringify(clean);
      if (key !== appearanceKey) {maskSoundSender.send({action:"stop"},0);localBiomask=null;localBiomaskBlocked=true; appearanceKey = key; localAppearance = {v: 1, session, revision: (localAppearance?.revision ?? 0) + 1, profile: clean}; }
      return flushAppearance();
    },
    sendPresentation(frame) {
      const clean = parseIslesPresentationFrameV269(frame), now = performance.now();
      if (!clean || !localAppearance || !flushAppearance() || status !== "open" || socket.readyState !== WebSocket.OPEN || now - presentationAt < ISLES_PRESENTATION_LIMITS_V269.presentationIntervalMs) return false;
      presentationAt = now; presentationRevision = localAppearance.revision;
      socket.send(JSON.stringify({t: "presentation", packet: {v: 1, session, revision: localAppearance.revision,
        seq: ++presentationSeq, t: now / 1000, frame: clean}})); return true;
    },
    sendBiomask(snapshot) {
      if (!localAppearance || !flushAppearance() || status !== "open" || socket.readyState !== WebSocket.OPEN) return false;
      const now = performance.now(), clean = parseIslesBiomaskSnapshotV3(snapshot, hunterBiomaskIdentityV2(localAppearance.profile.appearance));
      if(!clean)return false;
      localBiomaskBlocked=clean.paused||!clean.item;
      if(localBiomaskBlocked)maskSoundSender.send({action:"stop"},0);
      if(now-biomaskAt < ISLES_BIOMASK_NETWORK_LIMITS_V3.intervalMs)return false;
      biomaskAt = now;
      localBiomask={revision:localAppearance.revision,snapshot:clean};
      socket.send(JSON.stringify({t: "biomask", packet: {v: 1, session, revision: localAppearance.revision,
        seq: ++biomaskSeq, t: now / 1000, snapshot: clean}})); return true;
    },
    sendBiomaskSfx(event) {
      if(status!=="open"||socket.readyState!==WebSocket.OPEN)return false;
      if(event.action==="stop")return maskSoundSender.send(event,0);
      if(!localAppearance||appearanceSent!==localAppearance.revision||presentationRevision!==localAppearance.revision||
        localBiomask?.revision!==localAppearance.revision||localBiomaskBlocked||
        event.maskId!==hunterBiomaskIdentityV2(localAppearance.profile.appearance)||event.world!==localBiomask.snapshot.world)return false;
      return maskSoundSender.send(event,localAppearance.revision);
    },
    biomaskSfx:(id,now=performance.now())=>maskSounds.view(id,now),
    presentation: (id, now = performance.now()) => cosmetics.view(id, now),
    sendVocal(event) {
      if (status !== "open" || socket.readyState !== WebSocket.OPEN) return false;
      if (event.action === "stop") return vocalSender.send(event, 0);
      if (!localAppearance || appearanceSent !== localAppearance.revision || presentationRevision !== localAppearance.revision ||
        status !== "open" || socket.readyState !== WebSocket.OPEN) return false;
      return vocalSender.send(event, localAppearance.revision);
    },
    vocal: (id, now = performance.now()) => vocals.view(id, now),
    view(delayMs) {
      const last = buffer[buffer.length - 1];
      if (!last) return {players: [], self: null, prey: null, serverTime: 0};
      const serverTime = last.time + (performance.now() - last.receivedAt) / 1000;
      const renderTime = serverTime - delayMs / 1000;
      const players = last.players.filter(p => p.id !== id).map(p => interpolatePlayerV1(buffer, p.id, renderTime) ?? p);
      return {players, self: last.players.find(p => p.id === id) ?? null, prey: last.prey, serverTime};
    },
    close() { clearRoom(); status = "closed"; socket.close(); },
  };
}
