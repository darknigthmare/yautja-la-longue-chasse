import { SHIP_LEVEL_ART_V22 } from "./shipInteriorV22";
import type { BoardingFixtureKindV5 } from "./systems/shipInteriorPlanV5";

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
