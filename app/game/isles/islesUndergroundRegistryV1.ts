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
import type {IslesUndergroundPlaceV1, IslesUndergroundRegistryV1, IslesUndergroundTileFnV1} from "./islesUndergroundV1";
import builtInteriors from "../data/islesBuiltInteriorsV1.json";
import builtVolumes from "../data/islesBuiltVolumesV1.json";
import {islesBuiltInteriorPlaceV1, type IslesBuiltInteriorRulesV1} from "./islesBuiltInteriorsV1";
import {islesBuiltBuildingV1, type IslesBuiltVolumeRulesV1} from "./islesBuiltVolumesV1";
import builtSewers from "../data/islesBuiltSewersV1.json";
import {islesBuiltSewerNetworkV1, islesBuiltSewerPlaceV1, islesBuiltSewersTileV1, type IslesBuiltSewerRulesV1} from "./islesBuiltSewersV1";
import souterrainsV2 from "../data/islesSouterrainsV2.json";
import archipelagoSource from "../data/islesArchipelagoV1.json";
import {islesSouterrainsBuildV2, type IslesSouterrainNetworkV2, type IslesSouterrainsRulesV2, type IslesSouterrainsSourceV2} from "./islesSouterrainsV2";

/** The buildings one can walk into (islesBuiltInteriorsV1.json `sites`): their volume drawn from the type and the seed,
 * their floors, rooms and stairs from the interiors rules (ISLES-VIE-B). */
function builtPlaces(): IslesUndergroundPlaceV1[] {
  const rules = builtInteriors as unknown as IslesBuiltInteriorRulesV1 & {sites?: {id: string; type: string; island: string; zone: string; offset: [number, number]; label: string; seed: number}[]};
  return (rules.sites ?? []).map(site => islesBuiltInteriorPlaceV1(rules, islesBuiltBuildingV1(builtVolumes as unknown as IslesBuiltVolumeRulesV1, site.type, {x: 0, z: 0, yaw: 0, seed: site.seed}),
    {id: site.id, label: site.label, island: site.island, zone: site.zone, offset: site.offset}));
}

/** The sewers one can walk in (islesBuiltSewersV1.json `sites`): galleries under the streets of the zone, entered by
 * its manholes (ISLES-VIE-B). The streets are in metres from the centre of the zone, so is the network. */
function sewerPlaces(): IslesUndergroundPlaceV1[] {
  const rules = builtSewers as unknown as IslesBuiltSewerRulesV1 & {sites?: {id: string; label: string; island: string; zone: string; roads: number[][]}[]};
  return (rules.sites ?? []).map(site => islesBuiltSewerPlaceV1(rules, islesBuiltSewerNetworkV1(rules,
    site.roads.map(([x1, z1, x2, z2, width], index) => ({id: site.id + "-" + index, points: [[x1, z1], [x2, z2]] as [number, number][], width}))),
  {id: site.id, label: site.label, island: site.island, zone: site.zone, zoneCentre: {x: 0, z: 0}}));
}

/** Tiles of a place of kind "interior": the sewers have their own generator, the rest the interiors one. */
const interiorTile: IslesUndergroundTileFnV1 = (place, u, v, seed) =>
  place.layout?.type === "sewer" ? islesBuiltSewersTileV1(place, u, v, seed) : islesUndergroundInteriorsTileV1(place, u, v, seed);

/** Every place, in a fixed order (caves, metro, interiors, then the buildings one walks into), with the generator of each kind. */
export function islesUndergroundPlacesV1(): {list: IslesUndergroundPlaceV1[]; slotTiles: number; perRow: number; generators: IslesUndergroundRegistryV1["generators"]} {
  const list = [...[caves.places, metro.places, interiors.places].flat() as unknown as IslesUndergroundPlaceV1[], ...builtPlaces(), ...sewerPlaces()];
  return {list, slotTiles: config.slotTiles, perRow: config.perRow,
    generators: {cave: islesUndergroundCavesTileV1, lava: islesUndergroundCavesTileV1, metro: islesUndergroundMetroTileV1, interior: interiorTile}};
}

/** The underground networks of every island (lot M, LD6: islesSouterrainsV2), built from the archipelago and the seed
 * (that of the archipelago by default). Their `linkedPlaces` name the places of this registry they lead to. */
export function islesSouterrainsV2NetworksV1(seed?: number): IslesSouterrainNetworkV2[] {
  const source = archipelagoSource as unknown as IslesSouterrainsSourceV2;
  return islesSouterrainsBuildV2(souterrainsV2 as unknown as IslesSouterrainsRulesV2, source, seed ?? source.seed);
}

/** Metres within which G enters by an entrance, or goes out at the way back. */
export const ISLES_UNDERGROUND_REACH_V1 = {entrance: config.entranceMeters, exit: config.exitMeters};
