import { isWarpFjordRoute, type WarpFjordRoute } from "./warpFjordW01";

/** WU-E05 · Troisième visite. Le guetteur et l’agrafe sont propres à cette branche. */
export const W01_CLIFF = { tracks: 4, wall: 6, ridge: 8, duel: 10, clasp: 11 } as const;
export const W01_CLIFF_ART = {
  tour: "/game/warp/w01/tour.webp",
  ready: "/game/warp/w01/champion-ready.webp",
  guard: "/game/warp/w01/champion-guard.webp",
  lunge: "/game/warp/w01/champion-lunge.webp",
  "off-balance": "/game/warp/w01/champion-off-balance.webp",
} as const;
export const W01_CLASP_ID = "w01-cliff-clasp";
export const W01_CLASP_TROPHY = "trophy-warp-w01-cliff";
export const W01_RESPONSES = ["cover", "step", "strike"] as const;
type Response = typeof W01_RESPONSES[number];
type Event =
  | { kind: "tracks" | "duel" | "clasp" | "return"; at: number }
  | { kind: "shelter"; at: number; cover: "wall" | "ridge" }
  | { kind: "exchange"; at: number; response: Response };
export type CliffAction = Event | { kind: "retreat"; at: number };
export interface WarpCliffRecord {
  tripId: string;
  route: WarpFjordRoute;
  journal: Event[];
}
type Phase = Event["kind"] | "retreat" | "complete";
type Cliff = { phase: Phase; total: number; errors: number; checkpoint: number; cover?: "wall" | "ridge" };
const first: Cliff = { phase: "tracks", total: 0, errors: 0, checkpoint: 0 };
const telegraphs = { wall: ["cover", "step", "cover"], ridge: ["step", "cover", "step"] } as const;

function threat(state: Cliff): Response | undefined {
  if (state.phase !== "exchange" || !state.cover) return undefined;
  return state.total % 2 ? "strike" : telegraphs[state.cover][state.total / 2];
}

function replay(journal: readonly Event[]): Cliff | null {
  let state = first;
  for (const action of journal) {
    if (action.kind !== state.phase) return null;
    switch (action.kind) {
      case "tracks":
        if (action.at !== W01_CLIFF.tracks) return null;
        state = { ...state, phase: "shelter", checkpoint: action.at };
        break;
      case "shelter":
        if (action.at !== W01_CLIFF[action.cover]) return null;
        state = { ...state, phase: "duel", cover: action.cover, checkpoint: action.at };
        break;
      case "duel":
        if (action.at !== W01_CLIFF.duel) return null;
        state = { ...state, phase: "exchange", checkpoint: action.at };
        break;
      case "exchange": {
        if (action.at !== W01_CLIFF.duel) return null;
        const correct = action.response === threat(state);
        const total = state.total + (correct ? 1 : 0), errors = state.errors + (correct ? 0 : 1);
        state = { ...state, total, errors, phase: total === 6 ? "clasp" : errors === 3 ? "retreat" : "exchange" };
        break;
      }
      case "clasp":
        if (action.at !== W01_CLIFF.clasp) return null;
        state = { ...state, phase: "return", checkpoint: action.at };
        break;
      case "return":
        if (action.at !== 0) return null;
        state = { ...state, phase: "complete", checkpoint: 0 };
        break;
    }
  }
  return state;
}

function eventOf(raw: unknown): Event | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !("kind" in raw) ||
      !("at" in raw) || typeof raw.at !== "number" || !Number.isInteger(raw.at)) return null;
  const { kind, at } = raw, fields = Object.keys(raw).length;
  if (fields === 2 && (kind === "tracks" || kind === "duel" || kind === "clasp" || kind === "return")) return { kind, at };
  if (fields !== 3) return null;
  if (kind === "shelter" && "cover" in raw && (raw.cover === "wall" || raw.cover === "ridge")) return { kind, at, cover: raw.cover };
  if (kind === "exchange" && "response" in raw &&
      (raw.response === "cover" || raw.response === "step" || raw.response === "strike")) return { kind, at, response: raw.response };
  return null;
}

export function normalizeWarpCliff(raw: unknown): WarpCliffRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length !== 3 ||
      !("tripId" in raw) || typeof raw.tripId !== "string" || !/^warp-trip-[1-9]\d{0,6}$/.test(raw.tripId) ||
      !("route" in raw) || !isWarpFjordRoute(raw.route) || !("journal" in raw) ||
      !Array.isArray(raw.journal) || raw.journal.length < 1 || raw.journal.length > 13) return null;
  const journal: Event[] = [];
  for (const item of raw.journal) {
    const event = eventOf(item);
    if (!event) return null;
    journal.push(event);
  }
  return replay(journal) ? { tripId: raw.tripId, route: raw.route, journal } : null;
}

export function cliffView(record?: WarpCliffRecord) {
  const state = record ? replay(record.journal) ?? first : first;
  return { ...state, threat: threat(state), exchanges: Math.floor(state.total / 2) };
}

export function cliffEventId(tripId: string, index: number, event: Event) {
  const variation = event.kind === "exchange" ? "-" + event.response : event.kind === "shelter" ? "-" + event.cover : "";
  return `trip:${tripId}:w01-cliff:${index}:${event.kind}${variation}`;
}

export function advanceCliff(record: WarpCliffRecord | undefined, tripId: string, route: WarpFjordRoute, action: CliffAction) {
  if (record && (record.tripId !== tripId || record.route !== route)) return null;
  const event = eventOf(action);
  if (!event) return null;
  const journal = [...record?.journal ?? [], event];
  return replay(journal) ? { tripId, route, journal } : null;
}
