/**
 * Main menu scene key V1: a short, cosmetic identifier of where the player
 * currently stands ("homeworld:ash-marches", "clan-ship:conseil",
 * "buried-cradle:room:07"). It is recorded on campaign checkpoints so the main
 * menu can pick a matching background without loading the whole campaign.
 *
 * The key never drives gameplay. Its grammar is deliberately narrow: lowercase
 * ASCII segments joined by "-" or ":", at most 64 characters.
 */

export const MENU_SCENE_KEY_MAX_LENGTH_V1 = 64;
const MENU_SCENE_KEY_PATTERN_V1 = /^[a-z0-9]+(?:[-:][a-z0-9]+)*$/;

/** True when `value` is a well-formed scene key (bounded length, restricted charset). */
export function isMenuSceneKeyV1(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MENU_SCENE_KEY_MAX_LENGTH_V1 &&
    MENU_SCENE_KEY_PATTERN_V1.test(value);
}

/** Plain-data snapshot of the state that locates the player. Every field is optional. */
export interface MenuSceneKeyInputV1 {
  /** Coarse campaign location (CampaignResumeLocation). */
  location: string;
  /** Current GameClient screen id. */
  screen?: string | null;
  clanShipStatus?: string | null;
  clanShipRoomId?: string | null;
  wolfCastleRoomId?: string | null;
  cradleCheckpointId?: string | null;
  cradleBossDefeated?: boolean;
  /** Ecology planet id, e.g. "oseris-iv" (galaxy body id without its "planet-" prefix). */
  planetId?: string | null;
  homeworldRegionId?: string | null;
  gameReserveId?: string | null;
}

const DECK_SCREEN_ROOMS_V1: Readonly<Record<string, string>> = {
  map: "bridge-map", armory: "armory", trophies: "trophy-hall", medbay: "medbay", training: "training", codex: "archives",
};

function gameReserveDetailV1(reserveId: string): string | null {
  if (reserveId.includes("lookout")) return "vharuun:lookout";
  if (reserveId.includes("transect")) return "vharuun:river";
  if (reserveId.startsWith("kesh") || reserveId.startsWith("avar-kesh")) return "avar-kesh";
  if (reserveId.startsWith("vharuun")) return "vharuun:extraction";
  return null;
}

function detailV1(input: MenuSceneKeyInputV1): string | null {
  const screen = input.screen ?? "";
  switch (input.location) {
    case "deck": return DECK_SCREEN_ROOMS_V1[screen] ?? null;
    case "clan-ship":
      if (input.clanShipStatus === "approach") return "status:approach";
      return input.clanShipStatus === "aboard" && input.clanShipRoomId ? input.clanShipRoomId : null;
    case "wolf-castle": return input.wolfCastleRoomId ?? null;
    case "buried-cradle":
      if (input.cradleBossDefeated) return "room:12";
      return input.cradleCheckpointId ? `room:${input.cradleCheckpointId}` : null;
    case "planet-arrival": return input.planetId ?? null;
    case "homeworld":
      if (input.homeworldRegionId) return input.homeworldRegionId;
      return screen === "mausoleum" ? "memory" : null;
    case "game-reserve": return input.gameReserveId ? gameReserveDetailV1(input.gameReserveId) : null;
    default: return null;
  }
}

/**
 * Derive the finest scene key the state supports. Falls back to the bare
 * location, and returns null when even that is not a well-formed key.
 */
export function deriveMenuSceneKeyV1(input: MenuSceneKeyInputV1): string | null {
  const detail = detailV1(input);
  const fine = detail ? `${input.location}:${detail.toLowerCase()}` : null;
  if (isMenuSceneKeyV1(fine)) return fine;
  return isMenuSceneKeyV1(input.location) ? input.location : null;
}
