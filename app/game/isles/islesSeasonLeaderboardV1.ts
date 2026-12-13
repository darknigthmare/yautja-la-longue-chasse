/**
 * The Isles V1 · standings of a season: honour of the season and wins in the reverse hunt (design:
 * docs/campagne/MODE_THE_ISLES_20261121.md, section 18.1). The score, the sending and the reading are here; the network
 * is behind `IslesLeaderboardTransportV1` and the local copy behind `IslesLeaderboardStoreV1`, both given by the caller,
 * as is the clock. Without network, or when it fails, the standings are read from the local copy with the hunter's own
 * line, and what could not be sent waits for `flush`. Nothing here reads a credential or opens a connection by itself.
 * Data: `leaderboard` of app/game/data/islesSeasonsV1.json. Server side: docs/architecture/isles-leaderboard-draft.sql
 * (a draft, not applied).
 */

/** Rules of the standings. `reverseWinPoints` must stay equal to the factor of the `score` column of the SQL draft. */
export interface IslesLeaderboardRulesV1 {
  table: string; reverseWinPoints: number; top: number; nameMaxLength: number; maxHonor: number; maxReverseWins: number;
  /** Key of the local copy, and how many seasons it keeps. */
  cacheKey: string; cacheBoards: number;
}

/** One line of the standings. */
export interface IslesLeaderboardEntryV1 { seasonKey: string; playerId: string; name: string; honor: number; reverseWins: number; score: number; updatedAt: number }

/** A line with its rank (1 is the first; equal scores and honours share a rank). */
export interface IslesLeaderboardRankedV1 extends IslesLeaderboardEntryV1 { rank: number; own: boolean }

/** The network: sends the hunter's line, reads the first lines of a season. Rows may come in the columns of the table. */
export interface IslesLeaderboardTransportV1 {
  submit(entry: IslesLeaderboardEntryV1): Promise<void>;
  top(seasonKey: string, limit: number): Promise<unknown[]>;
}

/** The local copy: a string under a key (localStorage, or the save of the desktop build). */
export interface IslesLeaderboardStoreV1 { read(key: string): string | null; write(key: string, value: string): void }

/** What the hunter sends: his season, his account, his name and what he did. */
export interface IslesLeaderboardInputV1 { seasonKey: string; playerId: string; name: string; honor: number; reverseWins: number }

/** Standings as read: `source` tells whether they come from the network or from the local copy. */
export interface IslesLeaderboardBoardV1 { seasonKey: string; entries: IslesLeaderboardRankedV1[]; source: "remote" | "local"; own: IslesLeaderboardRankedV1 | null; at: number | null }

interface Cache { boards: Record<string, {entries: IslesLeaderboardEntryV1[]; at: number}>; own: Record<string, IslesLeaderboardEntryV1>; pending: string[] }

/** Code points never shown in a name: control characters, zero-width and direction marks, line separators. */
const HIDDEN: readonly [number, number][] = [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2066, 0x2069]];

const whole = (value: unknown, max: number) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;

/** Score of a line: honour of the season, plus points for each win in the reverse hunt. */
export function islesLeaderboardScoreV1(rules: IslesLeaderboardRulesV1, honor: number, reverseWins: number): number {
  return whole(honor, rules.maxHonor) + whole(reverseWins, rules.maxReverseWins) * rules.reverseWinPoints;
}

/** A name fit for the standings: no control character, single spaces, cut to the length of the rules; « Chasseur » when
 * nothing is left. */
export function islesLeaderboardNameV1(rules: IslesLeaderboardRulesV1, raw: unknown): string {
  const text = typeof raw === "string" ? Array.from(raw, char => HIDDEN.some(([from, to]) => char.codePointAt(0)! >= from && char.codePointAt(0)! <= to) ? " " : char).join("").replace(/\s+/g, " ").trim() : "";
  return Array.from(text).slice(0, rules.nameMaxLength).join("").trim() || "Chasseur";
}

/** A sound line from what the hunter sends, at `nowMs`. */
export function islesLeaderboardEntryV1(rules: IslesLeaderboardRulesV1, input: IslesLeaderboardInputV1, nowMs: number): IslesLeaderboardEntryV1 {
  const honor = whole(input.honor, rules.maxHonor), reverseWins = whole(input.reverseWins, rules.maxReverseWins);
  return {seasonKey: input.seasonKey, playerId: input.playerId, name: islesLeaderboardNameV1(rules, input.name), honor, reverseWins,
    score: islesLeaderboardScoreV1(rules, honor, reverseWins), updatedAt: nowMs};
}

/** A line read from the network or from the local copy, in the columns of the table (`season_key`, `user_id`,
 * `display_name`, `reverse_wins`, `updated_at`) or in the fields of this module. The score is always computed again.
 * Null when the season or the player is missing. */
export function parseIslesLeaderboardEntryV1(rules: IslesLeaderboardRulesV1, raw: unknown): IslesLeaderboardEntryV1 | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const seasonKey = row.seasonKey ?? row.season_key, playerId = row.playerId ?? row.user_id;
  if (typeof seasonKey !== "string" || !seasonKey || typeof playerId !== "string" || !playerId) return null;
  const stamp = row.updatedAt ?? row.updated_at, updatedAt = typeof stamp === "string" ? Date.parse(stamp) : typeof stamp === "number" ? stamp : 0;
  const entry = islesLeaderboardEntryV1(rules, {seasonKey, playerId, name: String(row.name ?? row.display_name ?? ""), honor: Number(row.honor), reverseWins: Number(row.reverseWins ?? row.reverse_wins)}, Number.isFinite(updatedAt) ? updatedAt : 0);
  return entry;
}

/** Lines in the order of the standings: best score first, then most honour, then the one who got there first, then the
 * player id so the order never depends on the order of arrival. One line per player (his best). */
export function islesLeaderboardRankV1(entries: readonly IslesLeaderboardEntryV1[], ownId: string | null = null): IslesLeaderboardRankedV1[] {
  const best = new Map<string, IslesLeaderboardEntryV1>();
  for (const entry of entries) { const had = best.get(entry.playerId); if (!had || entry.score > had.score || (entry.score === had.score && entry.updatedAt < had.updatedAt)) best.set(entry.playerId, entry); }
  const sorted = [...best.values()].sort((a, b) => b.score - a.score || b.honor - a.honor || a.updatedAt - b.updatedAt || (a.playerId < b.playerId ? -1 : a.playerId > b.playerId ? 1 : 0));
  let rank = 0;
  return sorted.map((entry, index) => {
    const prev = sorted[index - 1];
    if (!prev || prev.score !== entry.score || prev.honor !== entry.honor) rank = index + 1;
    return {...entry, rank, own: entry.playerId === ownId};
  });
}

/** The best of two lines of the same player and season: the most honour and the most wins ever reached, the latest name. */
export function islesLeaderboardBestV1(rules: IslesLeaderboardRulesV1, had: IslesLeaderboardEntryV1 | null, next: IslesLeaderboardEntryV1): {entry: IslesLeaderboardEntryV1; improved: boolean} {
  if (!had || had.seasonKey !== next.seasonKey || had.playerId !== next.playerId) return {entry: next, improved: true};
  const honor = Math.max(had.honor, next.honor), reverseWins = Math.max(had.reverseWins, next.reverseWins);
  const improved = honor > had.honor || reverseWins > had.reverseWins || next.name !== had.name;
  return {entry: improved ? {...next, honor, reverseWins, score: islesLeaderboardScoreV1(rules, honor, reverseWins)} : had, improved};
}

/** The standings of the seasons: sending, reading with the local copy as a fallback, and sending again what waited.
 * `transport` may be null (no account, or the desktop build offline): everything then stays local. */
export function createIslesLeaderboardV1(options: {rules: IslesLeaderboardRulesV1; transport: IslesLeaderboardTransportV1 | null; store: IslesLeaderboardStoreV1; now: () => number}) {
  const {rules, transport, store, now} = options;
  const load = (): Cache => {
    const empty: Cache = {boards: {}, own: {}, pending: []};
    try {
      const raw = JSON.parse(store.read(rules.cacheKey) ?? "null") as Partial<Cache> | null;
      if (!raw || typeof raw !== "object") return empty;
      for (const [key, board] of Object.entries(raw.boards ?? {})) {
        const entries = (Array.isArray(board?.entries) ? board.entries : []).map(row => parseIslesLeaderboardEntryV1(rules, row)).filter((row): row is IslesLeaderboardEntryV1 => !!row && row.seasonKey === key);
        empty.boards[key] = {entries, at: whole(board?.at, Number.MAX_SAFE_INTEGER)};
      }
      for (const [key, row] of Object.entries(raw.own ?? {})) { const entry = parseIslesLeaderboardEntryV1(rules, row); if (entry && entry.seasonKey === key) empty.own[key] = entry; }
      empty.pending = (Array.isArray(raw.pending) ? raw.pending : []).filter((key): key is string => typeof key === "string" && !!empty.own[key]);
      return empty;
    } catch { return empty; }
  };
  const save = (cache: Cache) => {
    // Only the latest seasons are kept; a line that still waits to be sent is never dropped.
    const keep = new Set([...Object.entries(cache.boards).sort((a, b) => b[1].at - a[1].at).slice(0, rules.cacheBoards).map(([key]) => key), ...cache.pending]);
    const recent = Object.values(cache.own).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, rules.cacheBoards).map(entry => entry.seasonKey);
    for (const key of recent) keep.add(key);
    const out: Cache = {boards: {}, own: {}, pending: cache.pending};
    for (const key of keep) { if (cache.boards[key]) out.boards[key] = cache.boards[key]; if (cache.own[key]) out.own[key] = cache.own[key]; }
    try { store.write(rules.cacheKey, JSON.stringify(out)); } catch { /* A full or closed store must not break the hunt. */ }
  };
  const board = (cache: Cache, seasonKey: string, playerId: string | null, source: "remote" | "local"): IslesLeaderboardBoardV1 => {
    const mine = cache.own[seasonKey], lines = [...(cache.boards[seasonKey]?.entries ?? [])];
    // The hunter's own line is merged in: it may be better than what the network knows, or not be among the first.
    if (mine && (!playerId || mine.playerId === playerId)) {
      const at = lines.findIndex(entry => entry.playerId === mine.playerId);
      if (at < 0) lines.push(mine); else lines[at] = islesLeaderboardBestV1(rules, lines[at], mine).entry;
    }
    const ownId = playerId ?? mine?.playerId ?? null, ranked = islesLeaderboardRankV1(lines, ownId);
    const own = ranked.find(entry => entry.own) ?? null;
    return {seasonKey, entries: ranked.slice(0, rules.top), source, own, at: cache.boards[seasonKey]?.at ?? null};
  };

  return {
    /** Sends the hunter's line when it is better than the one already kept. `sent`: the network took it; `queued`: it
     * waits for `flush`. */
    async submit(input: IslesLeaderboardInputV1): Promise<{entry: IslesLeaderboardEntryV1; improved: boolean; sent: boolean; queued: boolean}> {
      const cache = load(), {entry, improved} = islesLeaderboardBestV1(rules, cache.own[input.seasonKey] ?? null, islesLeaderboardEntryV1(rules, input, now()));
      const waiting = cache.pending.includes(input.seasonKey);
      if (!improved && !waiting) return {entry, improved, sent: false, queued: false};
      cache.own[input.seasonKey] = entry;
      let sent = false;
      if (transport) { try { await transport.submit(entry); sent = true; } catch { sent = false; } }
      const queued = !!transport && !sent;
      cache.pending = cache.pending.filter(key => key !== input.seasonKey);
      if (queued) cache.pending.push(input.seasonKey);
      save(cache);
      return {entry, improved, sent, queued};
    },
    /** The standings of a season: from the network when it answers (the answer is kept as the local copy), from the
     * local copy otherwise. Never throws. */
    async read(seasonKey: string, playerId: string | null = null): Promise<IslesLeaderboardBoardV1> {
      const cache = load();
      if (transport) {
        try {
          const rows = await transport.top(seasonKey, rules.top);
          if (!Array.isArray(rows)) throw new Error("réponse du classement illisible");
          cache.boards[seasonKey] = {entries: rows.map(row => parseIslesLeaderboardEntryV1(rules, row)).filter((row): row is IslesLeaderboardEntryV1 => !!row && row.seasonKey === seasonKey), at: now()};
          save(cache);
          return board(cache, seasonKey, playerId, "remote");
        } catch { /* Falls back to the local copy. */ }
      }
      return board(cache, seasonKey, playerId, "local");
    },
    /** Sends again the lines that wait. Returns how many still wait. */
    async flush(): Promise<number> {
      const cache = load();
      if (!transport || !cache.pending.length) return cache.pending.length;
      const still: string[] = [];
      for (const key of cache.pending) { try { await transport.submit(cache.own[key]); } catch { still.push(key); } }
      cache.pending = still;
      save(cache);
      return still.length;
    },
    /** How many lines wait to be sent. */
    pending(): number { return load().pending.length; },
  };
}

/** A transport over the REST interface of the project's database, for the table of the SQL draft. The address, the
 * public key, the session and `fetch` come from the caller (the account module); a hunter without a session can read
 * but not send. */
export function createIslesLeaderboardRestTransportV1(options: {baseUrl: string; apiKey: string; accessToken: () => string | null; fetcher: typeof fetch; table: string}): IslesLeaderboardTransportV1 {
  const {baseUrl, apiKey, accessToken, fetcher, table} = options, root = baseUrl.replace(/\/+$/, "") + "/rest/v1/" + encodeURIComponent(table);
  const headers = (token: string | null): Record<string, string> => ({apikey: apiKey, Authorization: "Bearer " + (token ?? apiKey), "Content-Type": "application/json"});
  return {
    async submit(entry) {
      const token = accessToken();
      if (!token) throw new Error("Le classement demande un compte connecté.");
      const response = await fetcher(root + "?on_conflict=season_key,user_id", {method: "POST", headers: {...headers(token), Prefer: "resolution=merge-duplicates,return=minimal"},
        body: JSON.stringify({season_key: entry.seasonKey, user_id: entry.playerId, display_name: entry.name, honor: entry.honor, reverse_wins: entry.reverseWins})});
      if (!response.ok) throw new Error("Le classement a refusé l’envoi (" + response.status + ").");
    },
    async top(seasonKey, limit) {
      const query = "?select=season_key,user_id,display_name,honor,reverse_wins,score,updated_at&season_key=eq." + encodeURIComponent(seasonKey) +
        "&order=score.desc,honor.desc,updated_at.asc&limit=" + Math.max(1, Math.floor(limit));
      const response = await fetcher(root + query, {method: "GET", headers: headers(accessToken())});
      if (!response.ok) throw new Error("Le classement ne répond pas (" + response.status + ").");
      const rows: unknown = await response.json();
      if (!Array.isArray(rows)) throw new Error("Réponse du classement illisible.");
      return rows;
    },
  };
}
