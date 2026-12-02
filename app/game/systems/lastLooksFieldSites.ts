import type { EarthFieldContract } from "./earthFieldContracts";
import type { HomeworldRegionIdV68, HomeworldRegionStateV68, RegionDefinitionV68 } from "./homeworldRegionsV68";

// Site keys come from the scene that owns the player position. Several hunts can leave
// separate masks in the same room. The campaign journal keeps each hunt's own ID.
const sites: Readonly<Record<string, string>> = {
  "regard-01": "ash-marches:passage",
  "regard-02": "glass-desert:village",
  "regard-03": "storm-chain:passage",
  "regard-04": "leviathan-coast:village",
  "regard-05": "first-city-ruins:passage",
  "regard-06": "T-CT-01A:0",
  "regard-07": "T-CT-02B:1",
  "regard-08": "T-CT-06A:1",
  "regard-09": "T-CT-13C:1",
  "regard-10": "T-CT-15C:1",
  "regard-11": "Jungle des Parachutes",
  "regard-12": "Écluses Envahies",
  "regard-13": "Chantier des Arches",
  "regard-14": "Lac de Verre Noir",
  "regard-15": "Camp des Trophées",
  "regard-16": "temple-0",
  "regard-17": "temple-1",
  "regard-18": "temple-5",
  "regard-19": "trophees",
  "regard-20": "soins",
  "regard-21": "hangar",
  "regard-22": "soins",
  "regard-23": "trophees",
  "regard-24": "conseil",
  "regard-25": "W-01",
  "regard-26": "W-03",
  "regard-27": "W-04",
  "regard-28": "W-05",
  "regard-29": "arena-140-bad-blood-pine-barrens",
  "regard-30": "arena-142-dead-end-alley",
  "regard-31": "arena-036-temple-de-la-double-lune",
  "regard-32": "arena-076-atrium-des-mediateurs",
  "regard-33": "CON-T09",
  "regard-34": "CON-T20",
  "regard-35": "CON-T12",
  "regard-36": "CON-T18",
  "regard-37": "temple-0",
  "regard-38": "temple-1",
  "regard-39": "temple-2",
  "regard-40": "temple-5",
};
const activeSites = new Set(Object.values(sites));
export function lastLooksFieldSite(id: string): string | undefined {
  return Object.hasOwn(sites, id) ? sites[id] : undefined;
}
export function hasLastLooksFieldSite(site: string) {
  return activeSites.has(site);
}

export function lastLooksHomeworldMarker(
  region: HomeworldRegionIdV68,
  zone: HomeworldRegionStateV68["zone"],
  definition: RegionDefinitionV68,
) {
  if (!hasLastLooksFieldSite(`${region}:${zone}`)) return null;
  if (zone === "village") {
    const prop = definition.props.find(p => p.id === (region === "glass-desert" ? "place-table" : "entry-beacon"));
    return prop && { x: prop.x, y: prop.y + 55 };
  }
  const index = region === "ash-marches" ? 1 : region === "storm-chain" ? 2 : 3;
  return definition.route[index];
}

/** Find the signal on an open tile in the recorded lane, both in the survey and its hunt. */
export function lastLooksEarthMarker(contract: EarthFieldContract) {
  const contractId = contract.hunt?.sourceId ?? contract.id;
  const lane = contract.lanes.findIndex((_, index) => hasLastLooksFieldSite(contractId + ":" + index));
  if (lane < 0) return null;
  const x = [...contract.tiles[lane]].flatMap((tile, index) => tile === "#" ? [] : [index])[3];
  if (x === undefined) return null;
  return { site: contractId + ":" + lane, lane, x };
}
