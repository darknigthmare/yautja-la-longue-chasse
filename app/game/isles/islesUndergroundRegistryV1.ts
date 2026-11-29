/**
 * The Isles V1 · the places below and inside of the game: the three data files and their generators, ready for
 * createArchipelagoWorldV1 (its `places` argument).
 */
import config from "../data/islesUndergroundV1.json";
import caves from "../data/islesUndergroundCavesV1.json";
import metro from "../data/islesUndergroundMetroV1.json";
import interiors from "../data/islesUndergroundInteriorsV1.json";
import {islesUndergroundCavesTileV1} from "./islesUndergroundCavesV1";
import {islesUndergroundInteriorsTileV1} from "./islesUndergroundInteriorsV1";
import {islesUndergroundMetroTileV1} from "./islesUndergroundMetroV1";
import type {IslesUndergroundPlaceV1, IslesUndergroundRegistryV1} from "./islesUndergroundV1";

/** Every place, in a fixed order (caves, metro, interiors), with the generator of each kind. */
export function islesUndergroundPlacesV1(): {list: IslesUndergroundPlaceV1[]; slotTiles: number; perRow: number; generators: IslesUndergroundRegistryV1["generators"]} {
  const list = [caves.places, metro.places, interiors.places].flat() as unknown as IslesUndergroundPlaceV1[];
  return {list, slotTiles: config.slotTiles, perRow: config.perRow,
    generators: {cave: islesUndergroundCavesTileV1, lava: islesUndergroundCavesTileV1, metro: islesUndergroundMetroTileV1, interior: islesUndergroundInteriorsTileV1}};
}

/** Metres within which G enters by an entrance, or goes out at the way back. */
export const ISLES_UNDERGROUND_REACH_V1 = {entrance: config.entranceMeters, exit: config.exitMeters};
