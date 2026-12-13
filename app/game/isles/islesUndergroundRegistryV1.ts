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
import builtInteriors from "../data/islesBuiltInteriorsV1.json";
import builtVolumes from "../data/islesBuiltVolumesV1.json";
import {islesBuiltInteriorPlaceV1, type IslesBuiltInteriorRulesV1} from "./islesBuiltInteriorsV1";
import {islesBuiltBuildingV1, type IslesBuiltVolumeRulesV1} from "./islesBuiltVolumesV1";

/** The buildings one can walk into (islesBuiltInteriorsV1.json `sites`): their volume drawn from the type and the seed,
 * their floors, rooms and stairs from the interiors rules (ISLES-VIE-B). */
function builtPlaces(): IslesUndergroundPlaceV1[] {
  const rules = builtInteriors as unknown as IslesBuiltInteriorRulesV1 & {sites?: {id: string; type: string; island: string; zone: string; offset: [number, number]; label: string; seed: number}[]};
  return (rules.sites ?? []).map(site => islesBuiltInteriorPlaceV1(rules, islesBuiltBuildingV1(builtVolumes as unknown as IslesBuiltVolumeRulesV1, site.type, {x: 0, z: 0, yaw: 0, seed: site.seed}),
    {id: site.id, label: site.label, island: site.island, zone: site.zone, offset: site.offset}));
}

/** Every place, in a fixed order (caves, metro, interiors, then the buildings one walks into), with the generator of each kind. */
export function islesUndergroundPlacesV1(): {list: IslesUndergroundPlaceV1[]; slotTiles: number; perRow: number; generators: IslesUndergroundRegistryV1["generators"]} {
  const list = [...[caves.places, metro.places, interiors.places].flat() as unknown as IslesUndergroundPlaceV1[], ...builtPlaces()];
  return {list, slotTiles: config.slotTiles, perRow: config.perRow,
    generators: {cave: islesUndergroundCavesTileV1, lava: islesUndergroundCavesTileV1, metro: islesUndergroundMetroTileV1, interior: islesUndergroundInteriorsTileV1}};
}

/** Metres within which G enters by an entrance, or goes out at the way back. */
export const ISLES_UNDERGROUND_REACH_V1 = {entrance: config.entranceMeters, exit: config.exitMeters};
