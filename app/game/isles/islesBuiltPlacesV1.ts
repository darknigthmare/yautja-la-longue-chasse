/**
 * The Isles V1 · the full use of each kind of place (answer 6 of the "life" work of 13 December 2026: no more poor
 * places). A school, a hospital, a harbour, a farm, a factory, a market… each has the buildings, the grounds, the
 * furniture, the people and the vehicles one expects there. Data: app/game/data/islesBuiltPlacesV1.json.
 *
 * `islesBuiltPlaceProgramV1` draws the programme of a place from its seed; `islesBuiltPlaceLayoutV1` builds its
 * buildings as real volumes (islesBuiltVolumesV1.ts), set in rows behind the street, turned as the place is, none
 * touching another; `islesBuiltPlaceGapsV1` compares the expected furniture with the lists of islesPropsV1.ts.
 * Pure and deterministic.
 */
import {islesBuiltBuildingV1, islesBuiltRandomV1, islesBuiltSeedV1, islesBuiltToWorldV1,
  type IslesBuiltBuildingV1, type IslesBuiltRangeV1, type IslesBuiltVolumeRulesV1} from "./islesBuiltVolumesV1";

/** One kind of place (see the note of the data file). */
export interface IslesBuiltPlaceRuleV1 {
  label: string;
  buildings: {type: string; count: IslesBuiltRangeV1; role: string}[];
  grounds: string[];
  props: {must: string[]; may: string[]};
  people: {day: string[]; night: string[]};
  vehicles: string[];
  /** Width of the place on its street, in metres. */
  frontage: number;
  isNew?: boolean; note?: string; children?: string;
}

/** The data file. */
export interface IslesBuiltPlaceRulesV1 {
  /** Metres between two buildings of a row, between the street and the first row, between two rows. */
  layout: {gapMeters: number; setbackMeters: number; yardMeters: number};
  places: Record<string, IslesBuiltPlaceRuleV1>;
}

/** The programme of one place: which buildings (type and role, one entry per building), and what stands and lives around them. */
export interface IslesBuiltPlaceProgramV1 {
  kind: string; label: string; buildings: {type: string; role: string}[];
  grounds: string[]; props: {must: string[]; may: string[]}; people: {day: string[]; night: string[]}; vehicles: string[];
}

/** A place built: its programme, its buildings as volumes with their role, and the ground it holds behind its street. */
export interface IslesBuiltPlaceLayoutV1 extends Omit<IslesBuiltPlaceProgramV1, "buildings"> {
  buildings: (IslesBuiltBuildingV1 & {role: string})[];
  /** Width along the street and depth behind it, in metres. */
  width: number; depth: number;
}

/** The programme of a place of a kind, drawn by its seed: the number of each building between its bounds. */
export function islesBuiltPlaceProgramV1(rules: IslesBuiltPlaceRulesV1, kind: string, seed: number): IslesBuiltPlaceProgramV1 {
  const rule = rules.places[kind];
  if (!rule) throw new Error("islesBuiltPlaceProgramV1: type de lieu inconnu « " + kind + " »");
  const random = islesBuiltRandomV1(seed), buildings: {type: string; role: string}[] = [];
  for (const item of rule.buildings) {
    const count = Math.min(item.count[1], item.count[0] + Math.floor(random() * (item.count[1] - item.count[0] + 1)));
    for (let k = 0; k < count; k++) buildings.push({type: item.type, role: item.role});
  }
  return {kind, label: rule.label, buildings, grounds: rule.grounds, props: rule.props, people: rule.people, vehicles: rule.vehicles};
}

/** Bounds of a building in its own frame (x along its front, z toward the street), wings and canopies included. */
function localBounds(building: IslesBuiltBuildingV1): {minX: number; maxX: number; minZ: number; maxZ: number} {
  const bounds = {minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity};
  for (const solid of building.solids) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const p = islesBuiltToWorldV1(solid.x, solid.z, solid.yaw, sx * solid.w / 2, sz * solid.d / 2);
    bounds.minX = Math.min(bounds.minX, p.x); bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.minZ = Math.min(bounds.minZ, p.z); bounds.maxZ = Math.max(bounds.maxZ, p.z);
  }
  return bounds;
}

/** A place built on a site: (x, z) is the middle of its street front, `yaw` turns its buildings to face the street
 * (any angle). The buildings stand in rows behind the street, the first of the programme in front. */
export function islesBuiltPlaceLayoutV1(rules: IslesBuiltPlaceRulesV1, volumes: IslesBuiltVolumeRulesV1, kind: string,
  site: {x: number; z: number; yaw: number; seed: number; y?: number}): IslesBuiltPlaceLayoutV1 {
  const program = islesBuiltPlaceProgramV1(rules, kind, site.seed), rule = rules.places[kind], gaps = rules.layout;
  const buildings: (IslesBuiltBuildingV1 & {role: string})[] = [];
  let cursor = -rule.frontage / 2, rowFront = -gaps.setbackMeters, rowDepth = 0, width = 0;
  program.buildings.forEach((item, index) => {
    const seed = islesBuiltSeedV1(site.seed, index), bounds = localBounds(islesBuiltBuildingV1(volumes, item.type, {x: 0, z: 0, yaw: 0, seed}));
    const wide = bounds.maxX - bounds.minX, deep = bounds.maxZ - bounds.minZ;
    if (cursor > -rule.frontage / 2 && cursor + wide > rule.frontage / 2) { cursor = -rule.frontage / 2; rowFront -= rowDepth + gaps.yardMeters; rowDepth = 0; }
    const at = islesBuiltToWorldV1(site.x, site.z, site.yaw, cursor - bounds.minX, rowFront - bounds.maxZ);
    buildings.push({...islesBuiltBuildingV1(volumes, item.type, {x: at.x, z: at.z, y: site.y, yaw: site.yaw, seed}), role: item.role});
    cursor += wide + gaps.gapMeters;
    rowDepth = Math.max(rowDepth, deep);
    width = Math.max(width, cursor - gaps.gapMeters + rule.frontage / 2);
  });
  return {...program, buildings, width: Math.max(width, rule.frontage), depth: -rowFront + rowDepth};
}

/** Furniture a kind of place expects (`must`) that the prop lists of the world do not offer it: by kind of place, the
 * missing objects. `stamps` is the `props.stamps` section of islesLivingWorldV1.json. Kinds of place the world does not
 * have yet are listed with all their furniture. */
export function islesBuiltPlaceGapsV1(rules: IslesBuiltPlaceRulesV1, stamps: Record<string, {zone?: string[]; road?: string[]; walk?: string[]}>, common: string[] = []): Record<string, string[]> {
  const gaps: Record<string, string[]> = {};
  for (const [kind, rule] of Object.entries(rules.places)) {
    const stamp = stamps[kind], offered = new Set([...(stamp?.zone ?? []), ...(stamp?.road ?? []), ...(stamp?.walk ?? []), ...common]);
    const missing = [...rule.props.must, ...rule.vehicles].filter((prop, index, list) => !offered.has(prop) && list.indexOf(prop) === index);
    if (missing.length) gaps[kind] = missing;
  }
  return gaps;
}
