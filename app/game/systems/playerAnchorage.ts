import { getChronicleRank } from "./clanChronicle";
import type { SaveGame } from "../types";

export const ANCHORAGE_POSTS = ["dock", "forge", "gallery", "kennel"] as const;
type AnchoragePost = typeof ANCHORAGE_POSTS[number];
type AnchorageService = Exclude<AnchoragePost, "dock">;
const SERVICES = ANCHORAGE_POSTS.slice(1) as readonly AnchorageService[];

export interface PlayerAnchorage {
  version: 1;
  position: AnchoragePost;
  tested: AnchorageService[];
  commissioned: boolean;
}

export type AnchorageAction = { type: "walk"; direction: -1 | 1 } |
  { type: "test" } | { type: "commission" };

export function hasPlayerAnchorageRank(save: Pick<SaveGame, "prologue" | "profile">): boolean {
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
  return rank === "elite" || rank === "elder" || rank === "ancient";
}

export function openPlayerAnchorage(): PlayerAnchorage {
  return { version: 1, position: "dock", tested: [], commissioned: false };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isFuturePlayerAnchorage(value: unknown): boolean {
  return record(value) && typeof value.version === "number" && value.version > 1;
}

export function normalizePlayerAnchorage(value: unknown): PlayerAnchorage | undefined {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.tested)) return undefined;
  const position = ANCHORAGE_POSTS.find(post => post === value.position) ?? "dock";
  const recorded: unknown[] = value.tested;
  const tested = SERVICES.filter(service => recorded.includes(service));
  return { version: 1, position, tested, commissioned: value.commissioned === true && tested.length === SERVICES.length };
}

export function actAtPlayerAnchorage(state: PlayerAnchorage, action: AnchorageAction): PlayerAnchorage | null {
  if (action.type === "walk") {
    const position = ANCHORAGE_POSTS[ANCHORAGE_POSTS.indexOf(state.position) + action.direction];
    return position ? { ...state, position } : null;
  }
  if (action.type === "test") {
    if (state.position === "dock" || state.tested.includes(state.position)) return null;
    const tested = SERVICES.filter(service => state.tested.includes(service) || service === state.position);
    return { ...state, tested };
  }
  if (state.position !== "dock" || state.commissioned || state.tested.length !== SERVICES.length) return null;
  return { ...state, commissioned: true };
}
