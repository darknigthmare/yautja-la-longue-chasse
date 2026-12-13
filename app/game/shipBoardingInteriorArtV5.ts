import { SHIP_LEVEL_ART_V22 } from "./shipInteriorV22";
import type { BoardingFixtureKindV5 } from "./systems/shipInteriorPlanV5";
import type { TrackSurface, WorldClimbable, WorldPlatform } from "./systems/worldBlueprints";

export type BoardingStructureV22 = TrackSurface | WorldPlatform | WorldClimbable;

/** Preload and painting use the same physical material and support type.
 * Chains, solid barriers and non-metal surfaces keep their own rendering. */
export function shipBoardingStructureArtV22(target: BoardingStructureV22) {
  if ("kind" in target) return target.kind === "ladder" ? SHIP_LEVEL_ART_V22.serviceLadder : null;
  if (target.material !== "metal") return null;
  if ("collision" in target) return target.collision === "one-way" ? SHIP_LEVEL_ART_V22.gantry : null;
  return SHIP_LEVEL_ART_V22.floorEdge;
}

/**
 * Reuse existing measured ship-room kit (V22), plus original creature skull
 * sculptures from the 203-asset V17 trophy catalogue. The latter are NOT
 * individual skulls stolen from a specific film character's collection.
 */
export interface ShipBoardingFixtureArtV5 {
  path: string;
  sourceRect?: { x: number; y: number; width: number; height: number };
}

const kit = (key: keyof typeof SHIP_LEVEL_ART_V22): ShipBoardingFixtureArtV5 => {
  const item = SHIP_LEVEL_ART_V22[key];
  return { path: item.src, sourceRect: { ...item.alphaBounds } };
};

export const SHIP_BOARDING_FIXTURE_ART_V5: Readonly<
  Partial<Record<BoardingFixtureKindV5, ShipBoardingFixtureArtV5>>
> = Object.freeze({
  "med-table": kit("medbayBed"),
  "hunting-rack": kit("armoryRack"),
  "holo-console": kit("archiveTerminal"),
  "sensor": kit("archiveTerminal"),
  "repair-rig": kit("forgeStation"),
  "trophy-case": {
    path: "/game/assets/v17/enemy-trophies/enemy-trophy-crane-canin-a-crete.webp",
  },
  "bone-display": {
    path: "/game/assets/v17/enemy-trophies/enemy-trophy-crane-echolocateur.webp",
  },
});
export const shipBoardingFixtureArtV5 = (kind: BoardingFixtureKindV5) =>
  SHIP_BOARDING_FIXTURE_ART_V5[kind] ?? null;
