import {createIslesPresentationStoreV269, parseIslesAppearancePacketV269, parseIslesPresentationPacketV269,
  islesPresentationSessionValidV269, islesRecordV269, ISLES_PRESENTATION_LIMITS_V269,
  type IslesAppearancePacketV269, type IslesPresentationPacketV269} from "./islesHunterPresentationV269";
import {createIslesVocalStoreV270, parseIslesVocalPacketV270, ISLES_VOCAL_LIMITS_V270, type IslesVocalPacketV270} from "./islesVocalProtocolV270";
import {parseIslesBiomaskPacketV3, type IslesBiomaskPacketV3} from "./islesBiomaskNetworkV3";
import {createIslesBiomaskSfxStoreV4,parseIslesBiomaskSfxPacketV4,ISLES_BIOMASK_SFX_LIMITS_V4,type IslesBiomaskSfxPacketV4} from "./islesBiomaskSfxProtocolV4";
import {hunterBiomaskIdentityV2} from "../systems/biomaskIdentityV2";
/** The Isles V1 · minimal network room for the test island (production step 2: 2 then 6 players).
 * Server-side and transport-free: the WebSocket service (scripts/serve-isles-room-v1.mjs) feeds it
 * messages and broadcasts its snapshots. Movement is predicted by each client and checked here
 * (speed, height, bounds); a kill is validated and attributed once (MODE_THE_ISLES section 15.3). */
import {heightAtV1, isWalkableV1, markerV1, tileAtV1, tileCenterV1, type IslesMapV1} from "./islesMapV1";

export const ISLES_PROTOCOL_V1 = 1;

export interface IslesNetTuningV1 {
  maxPlayers: number; snapshotHz: number; inputHz: number; speedTolerance: number; verticalTolerance: number;
  strikeRange: number; strikeCooldownSeconds: number; preyHealth: number; preyRespawnSeconds: number; preySpeed: number;
  interpolationMs: number; idleTimeoutSeconds: number;
}

export interface IslesNetPlayerV1 { id: string; name: string; x: number; y: number; z: number; facing: number; cloaked: boolean; kills: number; presentationSession?: string }
export interface IslesNetPreyV1 { id: string; x: number; z: number; facing: number; health: number; alive: boolean; killedBy: string | null }

export type IslesClientMessageV1 =
  | {t: "hello"; name: string; protocol: number; presentationSession?: string}
  | {t: "input"; seq: number; x: number; y: number; z: number; facing: number; cloaked: boolean}
  | {t: "strike"; seq: number; target: string}
  | {t: "appearance"; packet: IslesAppearancePacketV269}
  | {t: "presentation"; packet: IslesPresentationPacketV269}
  | {t: "biomask"; packet: IslesBiomaskPacketV3}
  | {t: "biomask-sfx"; packet: IslesBiomaskSfxPacketV4}
  | {t: "vocal"; packet: IslesVocalPacketV270};

export type IslesServerMessageV1 =
  | {t: "welcome"; id: string; protocol: number; spawn: {x: number; z: number}; maxPlayers: number; snapshotHz: number}
  | {t: "full"; maxPlayers: number}
  | {t: "refused"; reason: string}
  | {t: "snapshot"; tick: number; time: number; players: IslesNetPlayerV1[]; prey: IslesNetPreyV1}
  | {t: "correction"; seq: number; x: number; y: number; z: number}
  | {t: "strike-result"; seq: number; ok: boolean; reason?: string; health?: number}
  | {t: "kill"; prey: string; by: string; name: string}
  | {t: "left"; id: string}
  | {t: "appearance"; id: string; packet: IslesAppearancePacketV269}
  | {t: "presentation"; id: string; packet: IslesPresentationPacketV269}
  | {t: "biomask"; id: string; packet: IslesBiomaskPacketV3}
  | {t: "biomask-sfx"; id: string; packet: IslesBiomaskSfxPacketV4}
  | {t: "vocal"; id: string; packet: IslesVocalPacketV270};

interface Seat extends IslesNetPlayerV1 { lastInputAt: number; lastSeq: number; lastStrikeAt: number; spawnIndex: number }

/** Local delivery metadata only; the enclosed message keeps the existing wire format. */
export interface IslesRoomDeliveryV271 {
  message: Extract<IslesServerMessageV1, {t: "presentation" | "vocal" | "biomask" | "biomask-sfx"}>;
  /** A delayed live start is heard only by seats present when that event arrived. */
  audience?: readonly string[];
}

export interface IslesRoomOptionsV1 {
  map: IslesMapV1;
  net: IslesNetTuningV1;
  runSpeed: number;
  /** Prey start (world metres); defaults to the map's `prey` marker. */
  preyStart?: {x: number; z: number};
  preyWanders?: boolean;
  seed?: number;
}

const finite = (...values: unknown[]) => values.every(value => typeof value === "number" && Number.isFinite(value));

/** Parses and validates a client message; returns null for anything malformed. */
export function parseIslesClientMessageV1(text: string): IslesClientMessageV1 | null {
  if (typeof text !== "string" || text.length > ISLES_PRESENTATION_LIMITS_V269.transportBytes) return null;
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (m.t === "hello" && typeof m.name === "string" && m.protocol === ISLES_PROTOCOL_V1) {
    const name = m.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 20);
    if (m.presentationSession !== undefined && !islesPresentationSessionValidV269(m.presentationSession)) return null;
    return name ? {t: "hello", name, protocol: ISLES_PROTOCOL_V1,
      ...(islesPresentationSessionValidV269(m.presentationSession) ? {presentationSession: m.presentationSession} : {})} : null;
  }
  if (m.t === "appearance" || m.t === "presentation" || m.t === "vocal" || m.t === "biomask" || m.t === "biomask-sfx") {
    if (Object.keys(m).some(key => key !== "t" && key !== "packet")) return null;
    if(m.t==="biomask-sfx"){const packet=parseIslesBiomaskSfxPacketV4(m.packet);return packet?{t:"biomask-sfx",packet}:null;}
    if (m.t === "biomask") { const packet = parseIslesBiomaskPacketV3(m.packet); return packet ? {t: "biomask", packet} : null; }
    if (m.t === "vocal") { const packet = parseIslesVocalPacketV270(m.packet); return packet ? {t: "vocal", packet} : null; }
    if (m.t === "appearance") { const packet = parseIslesAppearancePacketV269(m.packet); return packet ? {t: "appearance", packet} : null; }
    const packet = parseIslesPresentationPacketV269(m.packet); return packet ? {t: "presentation", packet} : null;
  }
  if (m.t === "input" && Number.isSafeInteger(m.seq) && finite(m.x, m.y, m.z, m.facing) && typeof m.cloaked === "boolean") {
    return {t: "input", seq: m.seq as number, x: m.x as number, y: m.y as number, z: m.z as number, facing: m.facing as number, cloaked: m.cloaked};
  }
  if (m.t === "strike" && Number.isSafeInteger(m.seq) && typeof m.target === "string" && m.target.length < 40) {
    return {t: "strike", seq: m.seq as number, target: m.target};
  }
  return null;
}

/** Room state machine. Times are server seconds. */
export function createIslesRoomV1(options: IslesRoomOptionsV1) {
  const {map, net} = options;
  const seats = new Map<string, Seat>();
  const cosmetics = createIslesPresentationStoreV269();
  const vocals = createIslesVocalStoreV270(cosmetics.clock);
  const maskSounds=createIslesBiomaskSfxStoreV4((id,now)=>{
    const clock=cosmetics.clock(id),profile=cosmetics.view(id,now)?.profile;
    return clock&&profile?{clock,maskId:hunterBiomaskIdentityV2(profile.appearance)}:null;
  });
  const appearances = new Map<string, IslesAppearancePacketV269>(), presentations = new Map<string, IslesPresentationPacketV269>();
  const biomasks = new Map<string, IslesBiomaskPacketV3>(), biomaskAt = new Map<string, number>(), pendingBiomasks = new Set<string>();
  const presentationAt = new Map<string, number>(), appearanceAt = new Map<string, number>();
  const publishedPresentations = new Map<string, Pick<IslesPresentationPacketV269, "session" | "revision" | "seq" | "t">>();
  const pendingPresentations = new Set<string>();
  const pendingVocals = new Map<string, {packet: Extract<IslesVocalPacketV270, {action: "start"}>; audience: string[]; requiredSequence: number; admittedAt: number}>();
  const publishedBiomasks=new Map<string,Pick<IslesBiomaskPacketV3,"session"|"revision"|"seq"|"t">>();
  const pendingMaskSounds=new Map<string,{packet:Extract<IslesBiomaskSfxPacketV4,{action:"events"}>;audience:string[];requiredPose:number;requiredMask:number;admittedAt:number}>();
  const syncCosmetics = (now:number) => { const members = [...seats.values()]; cosmetics.sync(members); vocals.sync(members);maskSounds.sync(members,now*1000); };
  const spawns = (map.markers.netSpawns ?? map.markers.spawn).map(([x, z]) => tileCenterV1(map, x, z));
  const preyHome = options.preyStart ?? markerV1(map, "prey");
  const prey: IslesNetPreyV1 & {respawnAt: number; goalX: number; goalZ: number} = {
    id: "prey-1", x: preyHome.x, z: preyHome.z, facing: 0, health: net.preyHealth, alive: true, killedBy: null,
    respawnAt: 0, goalX: preyHome.x, goalZ: preyHome.z,
  };
  let nextId = 1, tick = 0, rng = (options.seed ?? 1) >>> 0;
  const random = () => {
    let t = (rng = (rng + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const worldWidth = map.width * map.tileMeters, worldDepth = map.depth * map.tileMeters;
  let maxTop = 0;
  for (let i = 0; i < map.heights.length; i++) maxTop = Math.max(maxTop, map.heights[i]);

  const publicPlayer = (seat: Seat): IslesNetPlayerV1 => ({id: seat.id, name: seat.name, x: seat.x, y: seat.y, z: seat.z, facing: seat.facing, cloaked: seat.cloaked, kills: seat.kills,
    ...(seat.presentationSession ? {presentationSession: seat.presentationSession} : {})});
  const publicPrey = (): IslesNetPreyV1 => ({id: prey.id, x: prey.x, z: prey.z, facing: prey.facing, health: prey.health, alive: prey.alive, killedBy: prey.killedBy});

  const publishPresentation = (id: string, packet: IslesPresentationPacketV269, now: number): Extract<IslesServerMessageV1, {t: "presentation"}> => {
    presentationAt.set(id, now); publishedPresentations.set(id, {session: packet.session, revision: packet.revision, seq: packet.seq, t: packet.t});
    pendingPresentations.delete(id); return {t: "presentation", id, packet};
  };
  const publishBiomask = (id: string, packet: IslesBiomaskPacketV3, now: number): Extract<IslesServerMessageV1, {t: "biomask"}> => {
    biomaskAt.set(id, now);publishedBiomasks.set(id,{session:packet.session,revision:packet.revision,seq:packet.seq,t:packet.t}); pendingBiomasks.delete(id); return {t: "biomask", id, packet};
  };
  const publishedPoseFresh = (id: string, requiredSequence: number, nowMs: number): boolean => {
    const sent = publishedPresentations.get(id), clock = cosmetics.clock(id);
    if (!sent || !clock || sent.session !== clock.session || sent.revision !== clock.revision || sent.seq < requiredSequence) return false;
    const at = sent.t * 1000 + clock.offsetMs;
    return nowMs >= at && nowMs - at <= ISLES_PRESENTATION_LIMITS_V269.freshMs;
  };
  const publishedMaskFresh=(id:string,requiredSequence:number,nowMs:number):boolean=>{
    const sent=publishedBiomasks.get(id),clock=cosmetics.clock(id);
    if(!sent||!clock||sent.session!==clock.session||sent.revision!==clock.revision||sent.seq<requiredSequence)return false;
    const at=sent.t*1000+clock.offsetMs;
    return nowMs>=at&&nowMs-at<=ISLES_PRESENTATION_LIMITS_V269.freshMs;
  };
  /** One latest pose and at most one start per seat; no timer or event history is allocated. */
  const flushPresentations = (now: number): IslesRoomDeliveryV271[] => {
    if (!Number.isFinite(now) || now < 0) return [];
    const out: IslesRoomDeliveryV271[] = [], nowMs = now * 1000;
    for (const id of pendingPresentations) {
      const packet = presentations.get(id);
      if (!seats.has(id) || !packet) { pendingPresentations.delete(id); continue; }
      if (now - (presentationAt.get(id) ?? -Infinity) >= .04) out.push({message: publishPresentation(id, packet, now)});
    }
    for (const id of pendingBiomasks) {
      const packet = biomasks.get(id);
      if (!seats.has(id) || !packet) { pendingBiomasks.delete(id); continue; }
      if (now - (biomaskAt.get(id) ?? -Infinity) >= .04) out.push({message: publishBiomask(id, packet, now)});
    }
    // Poses precede voices in this same delivery batch, including a tick caused by a join.
    for (const [id, pending] of pendingVocals) {
      const packet = pending.packet, clock = cosmetics.clock(id), view = vocals.view(id, nowMs);
      const age = clock ? nowMs - (packet.t * 1000 + clock.offsetMs) : Infinity;
      if (!seats.has(id) || now < pending.admittedAt || !clock || clock.session !== packet.session || clock.revision !== packet.revision ||
          view?.voice?.seq !== packet.seq || age < -ISLES_VOCAL_LIMITS_V270.futureToleranceMs || age > ISLES_VOCAL_LIMITS_V270.startAgeMs || age >= packet.duration * 1000) {
        pendingVocals.delete(id); continue;
      }
      if (!publishedPoseFresh(id, pending.requiredSequence, nowMs)) continue;
      pendingVocals.delete(id);
      const audience = pending.audience.filter(member => seats.has(member));
      if (audience.length) out.push({message: {t: "vocal", id, packet}, audience});
    }
    for(const [id,pending] of pendingMaskSounds) {
      const {packet}=pending,view=maskSounds.view(id,nowMs),clock=cosmetics.clock(id),age=clock?nowMs-packet.t*1000-clock.offsetMs:Infinity;
      if(!seats.has(id)||now<pending.admittedAt||!view||view.blocked||view.batch?.seq!==packet.seq||
        age < -ISLES_BIOMASK_SFX_LIMITS_V4.futureToleranceMs||age>ISLES_BIOMASK_SFX_LIMITS_V4.startAgeMs){pendingMaskSounds.delete(id);continue;}
      if(!publishedPoseFresh(id,pending.requiredPose,nowMs)||!publishedMaskFresh(id,pending.requiredMask,nowMs))continue;
      pendingMaskSounds.delete(id);
      const audience=pending.audience.filter(member=>seats.has(member));
      if(audience.length)out.push({message:{t:"biomask-sfx",id,packet},audience});
    }
    return out;
  };

  return {
    /** Seats a player, or refuses when the session already holds maxPlayers (8). */
    join(name: string, now: number, presentationSession?: string): {id: string; reply: IslesServerMessageV1} | {id: null; reply: IslesServerMessageV1} {
      if (seats.size >= net.maxPlayers) return {id: null, reply: {t: "full", maxPlayers: net.maxPlayers}};
      const used = new Set([...seats.values()].map(seat => seat.spawnIndex));
      const spawnIndex = spawns.findIndex((_, i) => !used.has(i));
      const spawn = spawns[Math.max(0, spawnIndex)];
      const id = "p" + nextId++;
      const [tx, tz] = tileAtV1(map, spawn.x, spawn.z);
      seats.set(id, {id, name, x: spawn.x, y: Math.max(0, heightAtV1(map, tx, tz)), z: spawn.z, facing: 0, cloaked: false, kills: 0,
        lastInputAt: now, lastSeq: -1, lastStrikeAt: -Infinity, spawnIndex,
        ...(islesPresentationSessionValidV269(presentationSession) ? {presentationSession} : {})});
      syncCosmetics(now);
      return {id, reply: {t: "welcome", id, protocol: ISLES_PROTOCOL_V1, spawn, maxPlayers: net.maxPlayers, snapshotHz: net.snapshotHz}};
    },
    leave(id: string): IslesServerMessageV1 | null {
      if (!seats.delete(id)) return null;
      appearances.delete(id); presentations.delete(id); presentationAt.delete(id); appearanceAt.delete(id);
      biomasks.delete(id); biomaskAt.delete(id); pendingBiomasks.delete(id);publishedBiomasks.delete(id);pendingMaskSounds.delete(id);
      publishedPresentations.delete(id); pendingPresentations.delete(id); pendingVocals.delete(id);syncCosmetics(0);
      return {t: "left", id};
    },
    /** Cosmetic envelopes are attached to the socket's seat, never to a peer-supplied actor ID. */
    appearance(id: string, raw: unknown, now: number): IslesServerMessageV1 | null {
      const packet = parseIslesAppearancePacketV269(raw);
      if (!seats.has(id) || !packet || now - (appearanceAt.get(id) ?? -Infinity) < .25 || !cosmetics.appearance(id, packet, now * 1000)) return null;
      appearances.set(id, packet); presentations.delete(id); appearanceAt.set(id, now);
      biomasks.delete(id); biomaskAt.delete(id); pendingBiomasks.delete(id);publishedBiomasks.delete(id);pendingMaskSounds.delete(id);
      publishedPresentations.delete(id); pendingPresentations.delete(id); pendingVocals.delete(id);
      return {t: "appearance", id, packet};
    },
    presentation(id: string, raw: unknown, now: number): IslesServerMessageV1 | null {
      const packet = parseIslesPresentationPacketV269(raw);
      if (!seats.has(id) || !packet || !cosmetics.receivePresentation(id, packet, now * 1000).accepted) return null;
      presentations.set(id, packet); pendingPresentations.add(id);
      // Publication cadence never discards the newest validated snapshot or its source clock.
      return now - (presentationAt.get(id) ?? -Infinity) >= .04 ? publishPresentation(id, packet, now) : null;
    },
    /** A socket can describe only its own current piece. No mutation commands
     * or caller-selected remote owner IDs exist on this stream. */
    biomask(id: string, raw: unknown, now: number): IslesServerMessageV1 | null {
      const packet = parseIslesBiomaskPacketV3(raw);
      if (!seats.has(id) || !packet || !cosmetics.biomask(id, packet, now * 1000)) return null;
      maskSounds.observeBiomask(id,packet,now*1000);
      biomasks.set(id, packet); pendingBiomasks.add(id);
      return now - (biomaskAt.get(id) ?? -Infinity) >= .04 ? publishBiomask(id, packet, now) : null;
    },
    /** Socket-owned, transient mechanical effects. Nothing joins the replay. */
    biomaskSfx(id:string,raw:unknown,now:number):IslesServerMessageV1|null {
      const packet=parseIslesBiomaskSfxPacketV4(raw);if(!seats.has(id)||!packet)return null;
      const accepted=maskSounds.receive(id,packet,now*1000),pending=pendingMaskSounds.get(id);
      if(pending&&maskSounds.view(id,now*1000)?.batch?.seq!==pending.packet.seq)pendingMaskSounds.delete(id);
      if(!accepted)return null;
      if(packet.action==="stop"){pendingMaskSounds.delete(id);return {t:"biomask-sfx",id,packet};}
      const requiredPose=presentations.get(id)?.seq??Infinity,requiredMask=biomasks.get(id)?.seq??Infinity;
      if(publishedPoseFresh(id,requiredPose,now*1000)&&publishedMaskFresh(id,requiredMask,now*1000))return {t:"biomask-sfx",id,packet};
      pendingMaskSounds.set(id,{packet,requiredPose,requiredMask,admittedAt:now,audience:[...seats.keys()]});return null;
    },
    /** A live transient only. Identity comes from the socket seat; no join/snapshot replay exists. */
    vocal(id: string, raw: unknown, now: number): IslesServerMessageV1 | null {
      const packet = parseIslesVocalPacketV270(raw);
      if (!seats.has(id) || !packet) return null;
      const accepted = vocals.receive(id, packet, now * 1000), pending = pendingVocals.get(id);
      // A newer refused event is consumed by the vocal store as well. It cannot leave an older start queued.
      if (pending && vocals.view(id, now * 1000)?.voice?.seq !== pending.packet.seq) pendingVocals.delete(id);
      if (!accepted) return null;
      if (packet.action === "stop") { pendingVocals.delete(id); return {t: "vocal", id, packet}; }
      const requiredSequence = presentations.get(id)?.seq ?? Infinity;
      if (publishedPoseFresh(id, requiredSequence, now * 1000)) { pendingVocals.delete(id); return {t: "vocal", id, packet}; }
      pendingVocals.set(id, {packet, requiredSequence, admittedAt: now, audience: [...seats.keys()]});
      return null;
    },
    /** A join restores only the current appearance and pose; transient cues are baselines. */
    presentationReplay(now: number = 0): IslesServerMessageV1[] {
      const out: IslesServerMessageV1[] = [];
      for (const [id, packet] of appearances) {
        out.push({t: "appearance", id, packet});
        const frame = presentations.get(id), clock = cosmetics.clock(id);
        if (frame && clock) out.push({t: "presentation", id, packet: {...frame, baseline: true, ageMs: Math.min(60000, Math.max(0, now * 1000 - clock.receivedAt))}});
        const mask = biomasks.get(id), maskAt = cosmetics.biomaskReceivedAt(id);
        if (mask && maskAt !== null) out.push({t: "biomask", id, packet: {...mask, baseline: true, ageMs: Math.min(60000, Math.max(0, now * 1000 - maskAt))}});
      }
      return out;
    },
    /** Accepts a predicted position when it is reachable since the last accepted one; else a correction. */
    input(id: string, message: Extract<IslesClientMessageV1, {t: "input"}>, now: number): IslesServerMessageV1 | null {
      const seat = seats.get(id);
      if (!seat || message.seq <= seat.lastSeq) return null;
      const elapsed = Math.max(now - seat.lastInputAt, 1 / net.inputHz);
      const reach = options.runSpeed * elapsed * net.speedTolerance + 0.5;
      const inside = message.x >= 0 && message.z >= 0 && message.x <= worldWidth && message.z <= worldDepth;
      const height = message.y >= -2 && message.y <= maxTop + 1 && Math.abs(message.y - seat.y) <= net.verticalTolerance;
      seat.lastSeq = message.seq;
      seat.lastInputAt = now;
      if (!inside || !height || Math.hypot(message.x - seat.x, message.z - seat.z) > reach) {
        return {t: "correction", seq: message.seq, x: seat.x, y: seat.y, z: seat.z};
      }
      Object.assign(seat, {x: message.x, y: message.y, z: message.z, facing: message.facing, cloaked: message.cloaked});
      return null;
    },
    /** Validates a strike on the prey. The blow that empties its health wins the kill, once. */
    strike(id: string, message: Extract<IslesClientMessageV1, {t: "strike"}>, now: number): {reply: IslesServerMessageV1; broadcast?: IslesServerMessageV1} {
      const seat = seats.get(id);
      if (!seat) return {reply: {t: "strike-result", seq: message.seq, ok: false, reason: "inconnu"}};
      if (message.target !== prey.id) return {reply: {t: "strike-result", seq: message.seq, ok: false, reason: "cible inconnue"}};
      if (!prey.alive) return {reply: {t: "strike-result", seq: message.seq, ok: false, reason: "déjà attribuée"}};
      if (now - seat.lastStrikeAt < net.strikeCooldownSeconds) return {reply: {t: "strike-result", seq: message.seq, ok: false, reason: "trop tôt"}};
      if (Math.hypot(seat.x - prey.x, seat.z - prey.z) > net.strikeRange) return {reply: {t: "strike-result", seq: message.seq, ok: false, reason: "hors de portée"}};
      seat.lastStrikeAt = now;
      prey.health -= 1;
      if (prey.health > 0) return {reply: {t: "strike-result", seq: message.seq, ok: true, health: prey.health}};
      prey.alive = false; prey.killedBy = seat.id; prey.respawnAt = now + net.preyRespawnSeconds;
      seat.kills += 1;
      return {reply: {t: "strike-result", seq: message.seq, ok: true, health: 0}, broadcast: {t: "kill", prey: prey.id, by: seat.id, name: seat.name}};
    },
    /** Advances the prey and builds the snapshot sent to every player. Returns idle players to drop. */
    tick(now: number, dt: number): {snapshot: IslesServerMessageV1; idle: string[]; outbound: IslesRoomDeliveryV271[]} {
      tick++;
      if (!prey.alive && now >= prey.respawnAt) {
        Object.assign(prey, {alive: true, health: net.preyHealth, killedBy: null, x: preyHome.x, z: preyHome.z});
      }
      if (prey.alive && options.preyWanders !== false) {
        const d = Math.hypot(prey.goalX - prey.x, prey.goalZ - prey.z);
        if (d < 0.5) {
          prey.goalX = Math.min(worldWidth - 2, Math.max(2, preyHome.x + (random() - 0.5) * 16));
          prey.goalZ = Math.min(worldDepth - 2, Math.max(2, preyHome.z + (random() - 0.5) * 16));
        } else {
          const step = Math.min(d, net.preySpeed * dt);
          const nx = prey.x + (prey.goalX - prey.x) / d * step, nz = prey.z + (prey.goalZ - prey.z) / d * step;
          if (isWalkableV1(map, ...tileAtV1(map, nx, nz))) { prey.x = nx; prey.z = nz; prey.facing = Math.atan2(prey.goalX - prey.x, prey.goalZ - prey.z); }
          else { prey.goalX = prey.x; prey.goalZ = prey.z; }
        }
      }
      const idle = [...seats.values()].filter(seat => now - seat.lastInputAt > net.idleTimeoutSeconds).map(seat => seat.id);
      return {snapshot: {t: "snapshot", tick, time: now, players: [...seats.values()].map(publicPlayer), prey: publicPrey()}, idle, outbound: flushPresentations(now)};
    },
    size: () => seats.size,
    player: (id: string) => { const seat = seats.get(id); return seat ? publicPlayer(seat) : null; },
    prey: publicPrey,
  };
}

export type IslesRoomV1 = ReturnType<typeof createIslesRoomV1>;

/** Remote player position between the two snapshots around `renderTime` (seconds, server clock). */
export function interpolatePlayerV1(buffer: {time: number; players: IslesNetPlayerV1[]}[], id: string, renderTime: number): IslesNetPlayerV1 | null {
  let before: IslesNetPlayerV1 | null = null, after: IslesNetPlayerV1 | null = null, t0 = 0, t1 = 0;
  for (const snapshot of buffer) {
    const player = snapshot.players.find(item => item.id === id);
    if (!player) continue;
    if (snapshot.time <= renderTime) { before = player; t0 = snapshot.time; }
    else { after = player; t1 = snapshot.time; break; }
  }
  if (!before) return after;
  if (!after || t1 <= t0) return before;
  const k = (renderTime - t0) / (t1 - t0);
  let turn = after.facing - before.facing;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  return {...after, x: before.x + (after.x - before.x) * k, y: before.y + (after.y - before.y) * k, z: before.z + (after.z - before.z) * k, facing: before.facing + turn * k};
}

/** Validate every server frame before allocating interpolation or presentation state. Legacy v1 frames remain valid. */
export function parseIslesServerMessageV1(text: string): IslesServerMessageV1 | null {
  if (typeof text !== "string" || text.length > ISLES_PRESENTATION_LIMITS_V269.transportBytes) return null;
  let value: unknown; try { value = JSON.parse(text); } catch { return null; }
  if (!islesRecordV269(value)) return null;
  const m = value, id = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64;
  const n = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  const integer = (v: unknown, min: number, max = 2147483647): v is number => Number.isInteger(v) && n(v, min, max);
  const point = (v: unknown): v is Record<string, unknown> & {x: number; z: number} => islesRecordV269(v) && n(v.x, -1e6, 1e6) && n(v.z, -1e6, 1e6);
  if (m.t === "appearance" || m.t === "presentation" || m.t === "vocal" || m.t === "biomask" || m.t === "biomask-sfx") {
    if (!id(m.id) || Object.keys(m).some(key => !["t", "id", "packet"].includes(key))) return null;
    if(m.t==="biomask-sfx"){const packet=parseIslesBiomaskSfxPacketV4(m.packet);return packet?{t:"biomask-sfx",id:m.id,packet}:null;}
    if (m.t === "biomask") { const packet = parseIslesBiomaskPacketV3(m.packet); return packet ? {t: "biomask", id: m.id, packet} : null; }
    if (m.t === "vocal") { const packet = parseIslesVocalPacketV270(m.packet); return packet ? {t: "vocal", id: m.id, packet} : null; }
    if (m.t === "appearance") { const packet = parseIslesAppearancePacketV269(m.packet); return packet ? {t: "appearance", id: m.id, packet} : null; }
    const packet = parseIslesPresentationPacketV269(m.packet); return packet ? {t: "presentation", id: m.id, packet} : null;
  }
  if (m.t === "welcome" && id(m.id) && m.protocol === ISLES_PROTOCOL_V1 && point(m.spawn) && integer(m.maxPlayers, 1, 8) && n(m.snapshotHz, 1, 60))
    return {t: "welcome", id: m.id, protocol: ISLES_PROTOCOL_V1, spawn: {x: m.spawn.x, z: m.spawn.z}, maxPlayers: m.maxPlayers, snapshotHz: m.snapshotHz};
  if (m.t === "full" && integer(m.maxPlayers, 1, 8)) return {t: "full", maxPlayers: m.maxPlayers};
  if (m.t === "refused" && id(m.reason)) return {t: "refused", reason: m.reason};
  if (m.t === "correction" && integer(m.seq, 0) && point(m) && n(m.y, -1e5, 1e5)) return {t: "correction", seq: m.seq, x: m.x, y: m.y, z: m.z};
  if (m.t === "left" && id(m.id)) return {t: "left", id: m.id};
  if (m.t === "kill" && id(m.prey) && id(m.by) && id(m.name) && m.name.length <= 24) return {t: "kill", prey: m.prey, by: m.by, name: m.name};
  if (m.t === "strike-result" && integer(m.seq, 0) && typeof m.ok === "boolean" && (m.reason === undefined || id(m.reason)) && (m.health === undefined || n(m.health, 0, 1e4)))
    return {t: "strike-result", seq: m.seq, ok: m.ok, ...(typeof m.reason === "string" ? {reason: m.reason} : {}), ...(typeof m.health === "number" ? {health: m.health} : {})};
  if (m.t !== "snapshot" || !integer(m.tick, 0) || !n(m.time, 0, 1e9) || !Array.isArray(m.players) || m.players.length > 8 || !islesRecordV269(m.prey)) return null;
  const players: IslesNetPlayerV1[] = [], seen = new Set<string>();
  for (const p of m.players) {
    if (!islesRecordV269(p) || !id(p.id) || seen.has(p.id) || !id(p.name) || p.name.length > 24 || !point(p) || !n(p.y, -1e5, 1e5) ||
      !n(p.facing, -100, 100) || typeof p.cloaked !== "boolean" || !integer(p.kills, 0) || p.presentationSession !== undefined && !islesPresentationSessionValidV269(p.presentationSession)) return null;
    seen.add(p.id); players.push({id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, facing: p.facing, cloaked: p.cloaked, kills: p.kills,
      ...(islesPresentationSessionValidV269(p.presentationSession) ? {presentationSession: p.presentationSession} : {})});
  }
  const p = m.prey;
  if (!id(p.id) || !point(p) || !n(p.facing, -100, 100) || !n(p.health, 0, 1e4) || typeof p.alive !== "boolean" || !(p.killedBy === null || id(p.killedBy))) return null;
  return {t: "snapshot", tick: m.tick, time: m.time, players,
    prey: {id: p.id, x: p.x, z: p.z, facing: p.facing, health: p.health, alive: p.alive, killedBy: p.killedBy}};
}
