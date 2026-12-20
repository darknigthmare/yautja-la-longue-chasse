/**
 * The Isles · lot Z (Story ISLES-LOT-Z, docs/campagne/ISLES_LOT_Z_MARQUES_VERIFIABLES_20261216.md): the return marks of the
 * asymmetric match (lot V) checked by the server. The counter lives in Supabase (supabase/migrations/
 * 20261216120000_yautja_isles_return_marks_z.sql) and changes only through five SECURITY DEFINER functions: the signed-in
 * eldest opens a verified match, each signed-in player registers its seat, the eldest reads the marks of the seats (never the
 * accounts) and settles the match once; a registered player takes the host over when the eldest has gone silent.
 *
 * Offline, without an account, or when the server does not answer, the lot V behaviour stays (declared marks, capped), shown
 * « non vérifié ». In a verified match a seat that is not registered gets `unverifiedSeat` marks (0 by the user's decision).
 * Still trusted: the host, who says who was spared and who played (threat model in the doc).
 *
 * Pure rules plus a controller and an RPC adapter that both take their dependencies (RPC, fetch, clock, uuid): no network in
 * the tests.
 */
import returnJson from "../data/islesReturnMarksV1.json";
import {islesAsymMarksOfV1, type IslesAsymLobbyV1, type IslesAsymPlayerV1, type IslesAsymOutcomeKindV1, type IslesRoomModesRulesV1} from "./islesRoomModesV1";

/** Settings of the verification (app/game/data/islesReturnMarksV1.json). */
export interface IslesReturnMarksRulesV1 {
  verify: boolean;
  unverifiedSeat: "zero" | "cap";
  checkSeconds: number; heartbeatSeconds: number; transferRetrySeconds: number; transferAttempts: number; timeoutMs: number;
  /** Copy of the constants of the SQL (a test keeps both equal). */
  server: {maxMarks: number; matchHours: number; settleMinSeconds: number; opensPerHour: number; hostSilentSeconds: number; transfersPerMatch: number; transfersPerHour: number};
  rpc: {open: string; join: string; check: string; settle: string; transfer: string};
  labels: {verified: string; unverified: string};
}

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const positive = (value: unknown, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value > 0 && value <= max;
const rpcName = (value: unknown): value is string => typeof value === "string" && /^yautja_isles_[a-z_]{1,48}$/.test(value);

/** The settings after checking every field; throws on a broken file (data is shipped with the game, never received). */
export function islesReturnMarksRulesV1(raw: unknown): IslesReturnMarksRulesV1 {
  if (!object(raw) || typeof raw.verify !== "boolean" || (raw.unverifiedSeat !== "zero" && raw.unverifiedSeat !== "cap")) throw new Error("islesReturnMarksV1: verify/unverifiedSeat");
  for (const key of ["checkSeconds", "heartbeatSeconds", "transferRetrySeconds", "transferAttempts", "timeoutMs"] as const) if (!positive(raw[key], 60000)) throw new Error("islesReturnMarksV1: " + key);
  const server = raw.server, rpc = raw.rpc, labels = raw.labels;
  if (!object(server) || !object(rpc) || !object(labels)) throw new Error("islesReturnMarksV1: server/rpc/labels");
  for (const key of ["maxMarks", "matchHours", "settleMinSeconds", "opensPerHour", "hostSilentSeconds", "transfersPerMatch", "transfersPerHour"] as const) if (!positive(server[key], 100000)) throw new Error("islesReturnMarksV1: server." + key);
  for (const key of ["open", "join", "check", "settle", "transfer"] as const) if (!rpcName(rpc[key])) throw new Error("islesReturnMarksV1: rpc." + key);
  if (typeof labels.verified !== "string" || typeof labels.unverified !== "string") throw new Error("islesReturnMarksV1: labels");
  // The host's sign of life must come well before the server lets another player take the host over.
  if ((raw.heartbeatSeconds as number) * 2 > (server.hostSilentSeconds as number)) throw new Error("islesReturnMarksV1: heartbeatSeconds too slow for hostSilentSeconds");
  return raw as unknown as IslesReturnMarksRulesV1;
}
export const ISLES_RETURN_MARKS_RULES_V1: IslesReturnMarksRulesV1 = islesReturnMarksRulesV1(returnJson);

/** A verified match id: a version 4 UUID. */
export function islesReturnMarksUuidV1(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

/** Whether the marks of a room can be verified: the data allows it, the room is online and this client has an account. */
export function islesReturnMarksModeV1(input: {rules: IslesReturnMarksRulesV1; online: boolean; signedIn: boolean}): "verified" | "unverified" {
  return input.rules.verify && input.online && input.signedIn ? "verified" : "unverified";
}

/** The marks of one seat. Without a verified match: the declared value capped (lot V), « non vérifié ». In a verified match: the
 * server's value for a registered seat, else `unverifiedSeat` (0, or the capped claim). */
export function islesReturnSeatMarksV1(input: {claimed: unknown; seat: string; verifiedMatch: boolean; server: ReadonlyMap<string, number>},
  rules: IslesReturnMarksRulesV1, roomRules: IslesRoomModesRulesV1): {marks: number; verified: boolean} {
  if (!input.verifiedMatch) return {marks: islesAsymMarksOfV1(input.claimed, roomRules), verified: false};
  const known = input.server.get(input.seat);
  if (known !== undefined) return {marks: islesAsymMarksOfV1(known, roomRules), verified: true};
  return {marks: rules.unverifiedSeat === "cap" ? islesAsymMarksOfV1(input.claimed, roomRules) : 0, verified: false};
}

/** The human seats of the lobby with their marks resolved again (eldest, after a check); the same lobby when nothing changes. */
export function islesReturnLobbyMarksV1(lobby: IslesAsymLobbyV1, resolve: (seat: string, claimed: number) => {marks: number; verified: boolean}): IslesAsymLobbyV1 {
  let changed = false;
  const seats = lobby.seats.map(seat => {
    if (seat.side !== "human") return seat;
    const out = resolve(seat.id, seat.marks ?? 0);
    if ((seat.marks ?? 0) === out.marks && !!seat.verified === out.verified) return seat;
    changed = true;
    return {id: seat.id, side: seat.side, role: seat.role, ready: seat.ready, ...(out.marks ? {marks: out.marks} : {}), ...(out.verified ? {verified: true as const} : {})};
  });
  return changed ? {...lobby, seats} : lobby;
}

/** What the host sends to the server at the end of a match, by the rule of `islesAsymReturnV1`: a human still in play who
 * surrendered and never drew his knife is spared (+1); any other human who played to the result spends his marks (0). An
 * abandonment, a yautja and a player who left change nothing. */
export function islesReturnSettlementV1(players: readonly Pick<IslesAsymPlayerV1, "id" | "side" | "status" | "surrendered" | "knife">[],
  kind: IslesAsymOutcomeKindV1): {spared: string[]; played: string[]} {
  const spared: string[] = [], played: string[] = [];
  if (kind === "abandon") return {spared, played};
  for (const p of players) {
    if (p.side !== "human" || p.status === "left") continue;
    if (p.status === "active" && p.surrendered && p.knife !== "drawn") spared.push(p.id); else played.push(p.id);
  }
  return {spared, played};
}

// ---------------------------------------------------------------- server calls

/** The five functions of the migration. */
export interface IslesReturnMarksRpcV1 {
  open(match: string, room: string): Promise<void>;
  join(match: string, seat: string): Promise<number>;
  /** Marks per registered seat; also the host's sign of life. */
  check(match: string): Promise<Map<string, number>>;
  settle(match: string, spared: readonly string[], played: readonly string[]): Promise<number>;
  /** The seat of the host after the call. */
  transfer(match: string): Promise<string>;
}

/** A refused or failed call: HTTP `status` (0 when the network failed) and the Postgres `code` (e.g. 55000 host still active). */
export class IslesReturnMarksErrorV1 extends Error {
  constructor(message: string, readonly status: number, readonly code: string) { super(message); this.name = "IslesReturnMarksErrorV1"; }
}

const MAX_RESPONSE_CHARS = 16384;

/** Calls through PostgREST (`/rest/v1/rpc/<name>`) with the account's token. Every answer is checked. */
export function createIslesReturnMarksRpcV1(options: {url: string; publishableKey: string; accessToken: string; fetcher?: typeof fetch; rules?: IslesReturnMarksRulesV1}): IslesReturnMarksRpcV1 {
  const rules = options.rules ?? ISLES_RETURN_MARKS_RULES_V1, fetcher = options.fetcher ?? fetch;
  const call = async (name: string, body: Record<string, unknown>): Promise<unknown> => {
    let status = 0, text = "";
    try {
      const signal = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(rules.timeoutMs) : undefined;
      const res = await fetcher(options.url + "/rest/v1/rpc/" + name, {method: "POST", cache: "no-store", ...(signal ? {signal} : {}),
        headers: {apikey: options.publishableKey, Authorization: "Bearer " + options.accessToken, "Content-Type": "application/json"}, body: JSON.stringify(body)});
      status = res.status; text = await res.text();
    } catch { throw new IslesReturnMarksErrorV1("Serveur des marques injoignable.", 0, ""); }
    if (text.length > MAX_RESPONSE_CHARS) throw new IslesReturnMarksErrorV1("Réponse des marques trop longue.", status, "");
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { throw new IslesReturnMarksErrorV1("Réponse des marques illisible.", status, ""); }
    if (status < 200 || status >= 300) {
      const code = object(data) && typeof data.code === "string" && data.code.length <= 8 ? data.code : "";
      // Never show the provider's message: only a status and a Postgres code.
      throw new IslesReturnMarksErrorV1("Marques refusées par le serveur (" + status + (code ? " · " + code : "") + ").", status, code);
    }
    return data;
  };
  const marksOf = (value: unknown): number => {
    if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > rules.server.maxMarks) throw new IslesReturnMarksErrorV1("Marques invalides.", 200, "");
    return value as number;
  };
  return {
    async open(match, room) { await call(rules.rpc.open, {p_match: match, p_room: room}); },
    async join(match, seat) { return marksOf(await call(rules.rpc.join, {p_match: match, p_seat: seat})); },
    async check(match) {
      const rows = await call(rules.rpc.check, {p_match: match});
      if (!Array.isArray(rows) || rows.length > 6) throw new IslesReturnMarksErrorV1("Sièges invalides.", 200, "");
      const out = new Map<string, number>();
      for (const row of rows) {
        if (!object(row) || typeof row.seat !== "string" || !row.seat || row.seat.length > 64 || out.has(row.seat)) throw new IslesReturnMarksErrorV1("Siège invalide.", 200, "");
        out.set(row.seat, marksOf(row.marks));
      }
      return out;
    },
    async settle(match, spared, played) {
      const count = await call(rules.rpc.settle, {p_match: match, p_spared: [...spared], p_played: [...played]});
      if (!Number.isInteger(count) || (count as number) < 0 || (count as number) > 6) throw new IslesReturnMarksErrorV1("Règlement invalide.", 200, "");
      return count as number;
    },
    async transfer(match) {
      const seat = await call(rules.rpc.transfer, {p_match: match});
      if (typeof seat !== "string" || !seat || seat.length > 64) throw new IslesReturnMarksErrorV1("Hôte invalide.", 200, "");
      return seat;
    },
  };
}

// ---------------------------------------------------------------- controller of one client

/** What the eldest tells the room: the verified match and the seat of its host on the server. */
export interface IslesReturnAnnounceV1 { match: string; host: string }

/** State of the verification on one client, driven by the room loop (`tick`) and by the room messages. */
export interface IslesReturnMarksControllerV1 {
  /** The verified match this client follows or hosts, or null (marks « non vérifié »). */
  readonly match: string | null;
  /** True while this client is the server's host of `match`. */
  readonly amHost: boolean;
  /** Grows each time the marks known by the host change (the eldest then resolves the lobby again). */
  readonly version: number;
  /** Eldest in the lobby: opens a verified match when it has none (and registers its own seat). */
  hostOpen(now: number): void;
  /** `asymVerify` of the eldest: register this seat in a new match, or take the host of a match waiting for its settlement. */
  follow(announce: IslesReturnAnnounceV1): void;
  /** The marks of a seat, as the host resolves them. */
  seatMarks(seat: string, claimed: unknown): {marks: number; verified: boolean};
  /** End of a match on this client: the host settles; the eldest that took the match over asks the server for the host. */
  finish(settlement: {spared: string[]; played: string[]}, holder: boolean): void;
  /** Room loop: checks and heartbeat of the host, retries of the host transfer. */
  tick(now: number, running: boolean): void;
  /** The eldest's announcement to send, or null. A transfer result is sent once. */
  announce(): IslesReturnAnnounceV1 | null;
}

/** A controller. `rpc` null: never verified (offline, no account, or data off). `onOwnMarks`: the server's marks of this
 * account at each registration (the local save is overwritten with them). `log` is rate-limited here (one line per 10 s). */
export function createIslesReturnMarksControllerV1(options: {rpc: IslesReturnMarksRpcV1 | null; rules?: IslesReturnMarksRulesV1; roomRules: IslesRoomModesRulesV1;
  seat: string; room: string; uuid: () => string; clock: () => number; onOwnMarks?: (marks: number) => void; log?: (line: string) => void}): IslesReturnMarksControllerV1 {
  const rules = options.rules ?? ISLES_RETURN_MARKS_RULES_V1, rpc = rules.verify ? options.rpc : null;
  let match: string | null = null, amHost = false, version = 0, server = new Map<string, number>();
  let opening = false, openFailedAt = -Infinity, checking = false, lastCheckAt = -Infinity;
  let pending: {match: string; spared: string[]; played: string[]; host: boolean} | null = null, settling = false;
  let transferWanted = false, transferring = false, transferAttempts = 0, lastTransferAt = -Infinity, queued: IslesReturnAnnounceV1 | null = null;
  let loggedAt = -Infinity;
  const log = (line: string) => { const now = options.clock(); if (options.log && now - loggedAt >= 10) { loggedAt = now; options.log(line); } };
  const why = (error: unknown) => error instanceof IslesReturnMarksErrorV1 ? error.message : "erreur inattendue";
  const join = (id: string) => {
    if (!rpc) return;
    rpc.join(id, options.seat).then(marks => { if (match === id) options.onOwnMarks?.(marks); }, error => log("Marques : inscription refusée, siège non vérifié · " + why(error)));
  };
  const settle = () => {
    if (!rpc || !pending || !pending.host || settling) return;
    const job = pending; settling = true;
    rpc.settle(job.match, job.spared, job.played).then(() => undefined, error => log("Marques : règlement refusé, marques inchangées · " + why(error)))
      .finally(() => { settling = false; if (pending === job) pending = null; transferWanted = false; });
  };
  return {
    get match() { return match; },
    get amHost() { return amHost; },
    get version() { return version; },
    hostOpen(now) {
      if (!rpc || opening || (match && amHost) || now - openFailedAt < rules.checkSeconds * 5) return;
      const id = options.uuid();
      if (!islesReturnMarksUuidV1(id)) return;
      opening = true;
      rpc.open(id, options.room).then(() => { match = id; amHost = true; server = new Map(); lastCheckAt = -Infinity; version++; join(id); },
        error => { openFailedAt = options.clock(); log("Marques : manche vérifiée impossible, marques non vérifiées · " + why(error)); })
        .finally(() => { opening = false; });
    },
    follow(announce) {
      if (!islesReturnMarksUuidV1(announce.match)) return;
      if (pending && pending.match === announce.match) {
        if (announce.host === options.seat && !pending.host) { pending.host = true; settle(); }
        return;
      }
      if (announce.match === match) return;
      match = announce.match; amHost = false; server = new Map(); version++;
      join(announce.match);
    },
    seatMarks(seat, claimed) {
      return islesReturnSeatMarksV1({claimed, seat, verifiedMatch: !!match && amHost, server}, rules, options.roomRules);
    },
    finish(settlement, holder) {
      if (!match) return;
      pending = {match, spared: settlement.spared.slice(0, 6), played: settlement.played.slice(0, 6), host: amHost};
      match = null; amHost = false; server = new Map(); version++;
      if (pending.host) settle();
      else if (holder && rpc) { transferWanted = true; transferAttempts = 0; lastTransferAt = -Infinity; }
    },
    tick(now, running) {
      if (!rpc) return;
      if (match && amHost && !checking && now - lastCheckAt >= (running ? rules.heartbeatSeconds : rules.checkSeconds)) {
        const id = match; checking = true; lastCheckAt = now;
        rpc.check(id).then(map => { if (match === id) { server = map; version++; } },
          error => { if (error instanceof IslesReturnMarksErrorV1 && error.code === "42501" && match === id) { amHost = false; version++; } log("Marques : contrôle refusé · " + why(error)); })
          .finally(() => { checking = false; });
      }
      if (transferWanted && pending && !pending.host && !transferring && transferAttempts < rules.transferAttempts && now - lastTransferAt >= rules.transferRetrySeconds) {
        const job = pending; transferring = true; transferAttempts++; lastTransferAt = now;
        rpc.transfer(job.match).then(host => {
          queued = {match: job.match, host};
          if (host === options.seat && pending === job) { job.host = true; settle(); }
          else transferWanted = false;
        }, error => {
          // 55000: the host is still alive for the server; try again later. Anything else ends the attempts.
          if (!(error instanceof IslesReturnMarksErrorV1 && error.code === "55000")) transferWanted = false;
          log("Marques : reprise de l'hôte refusée · " + why(error));
        }).finally(() => { transferring = false; });
      }
    },
    announce() {
      if (queued) { const out = queued; queued = null; return out; }
      return match && amHost ? {match, host: options.seat} : null;
    },
  };
}
