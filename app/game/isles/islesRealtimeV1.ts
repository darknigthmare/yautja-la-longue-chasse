/**
 * The Isles V1 · hunting together in the whole archipelago, over Supabase Realtime (docs/campagne/ISLES_MULTIJOUEUR_20261129.md).
 * The room code gives the channel and the seed of the world, so every hunter of a room has the same archipelago; the
 * channel carries the hunters (presence), their state ten times a second, the kills, the clock of the eldest hunter and
 * the events it forces. Plain WebSocket and the Realtime protocol: no extra dependency. Everything that arrives is checked.
 */

/** Letters and digits that cannot be mistaken for one another. */
export const ISLES_ROOM_ALPHABET_V1 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ISLES_ROOM_CODE_LENGTH_V1 = 6;
export const ISLES_ROOM_MAX_HUNTERS_V1 = 6;
/** Seconds between two `state`, between two `clock` of the eldest, and the delay of the remote view (ms). */
export const ISLES_REALTIME_TIMING_V1 = {stateSeconds: 0.1, clockSeconds: 5, viewDelayMs: 150, heartbeatMs: 25000};

/** A new room code from a random source in [0, 1). */
export function islesRoomCodeV1(random: () => number): string {
  let code = "";
  for (let i = 0; i < ISLES_ROOM_CODE_LENGTH_V1; i++) code += ISLES_ROOM_ALPHABET_V1[Math.floor(random() * ISLES_ROOM_ALPHABET_V1.length) % ISLES_ROOM_ALPHABET_V1.length];
  return code;
}

/** A typed code, cleaned (spaces, lower case), or null when it is not a room code. */
export function islesRoomCodeParseV1(value: string): string | null {
  const code = value.replace(/\s+/g, "").toUpperCase();
  return code.length === ISLES_ROOM_CODE_LENGTH_V1 && [...code].every(char => ISLES_ROOM_ALPHABET_V1.includes(char)) ? code : null;
}

/** The seed of the world of a room: the same code, the same archipelago. */
export function islesRoomSeedV1(code: string): number {
  let hash = 2166136261;
  for (const char of code) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return 1 + ((hash >>> 0) % 99999);
}

/** The state of a hunter, as it travels. */
export interface IslesHunterStateV1 { x: number; y: number; z: number; facing: number; cloaked: boolean; health: number; riding: string | null; inside: string | null }

export type IslesRealtimeMessageV1 =
  | {type: "state"; from: string; t: number; state: IslesHunterStateV1}
  | {type: "kill"; from: string; target: string; kind: "person" | "animal"}
  | {type: "clock"; from: string; seconds: number}
  | {type: "event"; from: string; id: string};

const finite = (value: unknown, limit: number): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

/** A message of the channel after checking its type, its numbers and the length of its texts; null when anything is wrong. */
export function islesRealtimeParseV1(event: unknown, payload: unknown): IslesRealtimeMessageV1 | null {
  if (!object(payload) || !text(payload.from, 64)) return null;
  const from = payload.from;
  if (event === "state" && finite(payload.t, 1e9) && object(payload.state)) {
    const s = payload.state;
    if (!finite(s.x, 1e6) || !finite(s.y, 1e5) || !finite(s.z, 1e6) || !finite(s.facing, 100) || typeof s.cloaked !== "boolean" || !finite(s.health, 1e4)) return null;
    const riding = s.riding === null || s.riding === undefined ? null : text(s.riding, 64) ? s.riding : undefined;
    const inside = s.inside === null || s.inside === undefined ? null : text(s.inside, 64) ? s.inside : undefined;
    if (riding === undefined || inside === undefined) return null;
    return {type: "state", from, t: payload.t, state: {x: s.x, y: s.y, z: s.z, facing: s.facing, cloaked: s.cloaked, health: Math.max(0, s.health), riding, inside}};
  }
  if (event === "kill" && text(payload.target, 80) && (payload.kind === "person" || payload.kind === "animal")) return {type: "kill", from, target: payload.target, kind: payload.kind};
  if (event === "clock" && finite(payload.seconds, 1e9) && payload.seconds >= 0) return {type: "clock", from, seconds: payload.seconds};
  if (event === "event" && text(payload.id, 64)) return {type: "event", from, id: payload.id};
  return null;
}

/** The hunters present, from the presence state of the channel: id, name and the time they joined, the eldest first. */
export interface IslesHunterPresenceV1 { id: string; name: string; joinedAt: number }

export function islesRealtimePresenceV1(state: unknown): IslesHunterPresenceV1[] {
  if (!object(state)) return [];
  const hunters: IslesHunterPresenceV1[] = [];
  for (const [key, entry] of Object.entries(state)) {
    const metas = object(entry) && Array.isArray(entry.metas) ? entry.metas : [];
    const meta = metas.find(object);
    if (!meta || key.length > 64) continue;
    hunters.push({id: key, name: text(meta.name, 24) ? meta.name : "Chasseur", joinedAt: finite(meta.joinedAt, 1e13) ? meta.joinedAt : 0});
  }
  return hunters.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
}

/** Applies a presence diff (joins and leaves) to a presence state. Pure. */
export function islesRealtimePresenceDiffV1(state: Record<string, unknown>, diff: unknown): Record<string, unknown> {
  if (!object(diff)) return state;
  const next = {...state};
  if (object(diff.joins)) for (const [key, entry] of Object.entries(diff.joins)) next[key] = entry;
  if (object(diff.leaves)) for (const key of Object.keys(diff.leaves)) delete next[key];
  return next;
}

/** The remote hunter seen `delayMs` in the past: linear between the two states around that time (received times, ms). */
export function islesRealtimeInterpolateV1(samples: {at: number; state: IslesHunterStateV1}[], now: number, delayMs: number): IslesHunterStateV1 | null {
  if (!samples.length) return null;
  const time = now - delayMs;
  let before = samples[0], after = samples[samples.length - 1];
  for (const sample of samples) {
    if (sample.at <= time) before = sample;
    if (sample.at >= time) { after = sample; break; }
  }
  if (after.at <= before.at || time <= before.at) return time <= before.at ? before.state : after.state;
  const f = Math.min(1, (time - before.at) / (after.at - before.at)), a = before.state, b = after.state;
  let turn = b.facing - a.facing;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  return {...b, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, facing: a.facing + turn * f};
}

/** The minimal WebSocket the client needs (the browser's, or a fake one in the tests). */
export interface IslesSocketV1 {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((event: {data: unknown}) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
}

export type IslesRealtimeStatusV1 = "connecting" | "open" | "full" | "closed" | "error";

/** A message as sent: the sender is added by the client. */
export type IslesRealtimeOutgoingV1 = IslesRealtimeMessageV1 extends infer M ? M extends IslesRealtimeMessageV1 ? Omit<M, "from"> : never : never;

export interface IslesRealtimeClientV1 {
  readonly code: string; readonly id: string; readonly status: IslesRealtimeStatusV1;
  /** Hunters present, the eldest first (it gives the clock). */
  hunters(): IslesHunterPresenceV1[];
  eldest(): boolean;
  send(message: IslesRealtimeOutgoingV1): void;
  /** The other hunters, interpolated (now in ms, the same clock as the received times). */
  remotes(now: number): {id: string; name: string; state: IslesHunterStateV1}[];
  /** Messages received since the last call (kills, clock, events). */
  take(): IslesRealtimeMessageV1[];
  close(): void;
}

/** Address of the Realtime socket of a Supabase project. */
export function islesRealtimeUrlV1(projectUrl: string, publishableKey: string): string {
  const url = new URL("/realtime/v1/websocket", projectUrl);
  url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
  url.searchParams.set("apikey", publishableKey);
  url.searchParams.set("vsn", "1.0.0");
  return url.toString();
}

/** Joins the room `code` as `name`. `open` makes the socket (the browser's WebSocket in the game); `clock` gives ms. */
export function createIslesRealtimeClientV1(options: {projectUrl: string; publishableKey: string; code: string; id: string; name: string;
  open: (url: string) => IslesSocketV1; clock: () => number; onChange?: () => void; setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (handle: unknown) => void}): IslesRealtimeClientV1 {
  const topic = "realtime:isles:" + options.code, joinRef = "1";
  let status: IslesRealtimeStatusV1 = "connecting", presence: Record<string, unknown> = {}, ref = 1;
  const samples = new Map<string, {at: number; state: IslesHunterStateV1}[]>(), inbox: IslesRealtimeMessageV1[] = [];
  const socket = options.open(islesRealtimeUrlV1(options.projectUrl, options.publishableKey));
  const changed = () => options.onChange?.();
  const push = (event: string, payload: unknown, topicOf = topic) => {
    if (socket.readyState !== 1) return;
    socket.send(JSON.stringify({topic: topicOf, event, payload, ref: String(++ref), join_ref: topicOf === topic ? joinRef : undefined}));
  };
  const beat = (options.setInterval ?? ((fn: () => void, ms: number) => setInterval(fn, ms)))(() => push("heartbeat", {}, "phoenix"), ISLES_REALTIME_TIMING_V1.heartbeatMs);
  const hunters = () => islesRealtimePresenceV1(presence);
  const checkFull = () => {
    const list = hunters(), rank = list.findIndex(item => item.id === options.id);
    if (rank >= ISLES_ROOM_MAX_HUNTERS_V1) { status = "full"; socket.close(); }
  };
  socket.onopen = () => {
    socket.send(JSON.stringify({topic, event: "phx_join", ref: joinRef, join_ref: joinRef,
      payload: {config: {broadcast: {self: false, ack: false}, presence: {key: options.id}, private: false}}}));
  };
  socket.onmessage = event => {
    let frame: unknown;
    try { frame = JSON.parse(String(event.data)); } catch { return; }
    if (!object(frame) || frame.topic !== topic) return;
    if (frame.event === "phx_reply" && frame.ref === joinRef) {
      const ok = object(frame.payload) && frame.payload.status === "ok";
      status = ok ? "open" : "error";
      if (ok) push("presence", {type: "presence", event: "track", payload: {name: options.name.slice(0, 24), joinedAt: options.clock()}});
      changed();
    } else if (frame.event === "presence_state") { presence = object(frame.payload) ? {...frame.payload} : {}; checkFull(); changed(); }
    else if (frame.event === "presence_diff") {
      presence = islesRealtimePresenceDiffV1(presence, frame.payload);
      if (object(frame.payload) && object(frame.payload.leaves)) for (const key of Object.keys(frame.payload.leaves)) samples.delete(key);
      checkFull(); changed();
    } else if (frame.event === "broadcast" && object(frame.payload)) {
      const message = islesRealtimeParseV1(frame.payload.event, frame.payload.payload);
      if (!message || message.from === options.id) return;
      if (message.type === "state") {
        const list = samples.get(message.from) ?? [];
        list.push({at: options.clock(), state: message.state});
        while (list.length > 20) list.shift();
        samples.set(message.from, list);
      } else inbox.push(message);
    } else if (frame.event === "phx_error" || frame.event === "phx_close") { status = "error"; changed(); }
  };
  socket.onclose = () => { if (status !== "full") status = "closed"; changed(); };
  socket.onerror = () => { status = "error"; changed(); };
  return {
    code: options.code, id: options.id,
    get status() { return status; },
    hunters,
    eldest: () => hunters()[0]?.id === options.id,
    send(message) {
      if (status !== "open") return;
      const {type, ...rest} = message as IslesRealtimeMessageV1;
      push("broadcast", {type: "broadcast", event: type, payload: {...rest, from: options.id}});
    },
    remotes(now) {
      const names = new Map(hunters().map(item => [item.id, item.name]));
      const out: {id: string; name: string; state: IslesHunterStateV1}[] = [];
      for (const [id, list] of samples) {
        if (!names.has(id)) continue;
        const state = islesRealtimeInterpolateV1(list, now, ISLES_REALTIME_TIMING_V1.viewDelayMs);
        if (state) out.push({id, name: names.get(id) ?? "Chasseur", state});
      }
      return out;
    },
    take() { return inbox.splice(0, inbox.length); },
    close() {
      (options.clearInterval ?? ((handle: unknown) => clearInterval(handle as ReturnType<typeof setInterval>)))(beat);
      if (socket.readyState === 1) push("phx_leave", {});
      socket.close();
      status = "closed";
    },
  };
}
