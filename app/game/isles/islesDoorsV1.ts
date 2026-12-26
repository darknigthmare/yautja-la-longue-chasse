/** The Isles V1 · doors of the buildings, placed by rules taken from real life (owner's request of 12 December 2026).
 * A door opens at ground level on a tile where people walk — a pavement, a yard, a service alley — never straight onto a
 * carriageway or a crossing. A facade carries one door per stretch of `every` tiles, spread evenly, so a short wall has its
 * door in the middle. A building with no paved ground at its foot opens to the south, toward the sun.
 * Pure rule: the scene draws what it returns; nothing here is stored and no rule of movement reads it. */
import type {IslesTileKindV1} from "./islesMapV1";

/** Tuning of the doors (`doors` of app/game/data/islesTerrainLookV1.json). */
export interface IslesDoorRulesV1 {
  /** One door per this many tiles of facade. */
  every: number;
  /** Longest facade measured, in tiles each way; a longer one takes its doors at a steady step. */
  reach: number;
  /** Least height of wall over the ground, in metres, for a door to fit. */
  minWall: number;
  width: number; height: number; colors: string[]; frameColor: string;
}
/** What the rule reads of a tile. */
export interface IslesDoorTileV1 { kind: IslesTileKindV1; height: number; base?: number; mark?: number }
type Sample = (tx: number, tz: number) => IslesDoorTileV1;

const WALLS = new Set<IslesTileKindV1>(["building", "roof"]);
const OPEN_GROUND = new Set<IslesTileKindV1>(["grass", "sand", "mud", "snow", "savanna"]);
/** Marks of a carriageway (crossing, asphalt, network road): no door opens on them. */
const CARRIAGEWAY = new Set([2, 3, 4]);

/** Kind of ground a face of wall looks on: "paved", "open" or null when no door can stand there. */
function footing(rules: IslesDoorRulesV1, sample: Sample, tx: number, tz: number, dx: number, dz: number): "paved" | "open" | null {
  const here = sample(tx, tz);
  if (!WALLS.has(here.kind)) return null;
  const out = sample(tx + dx, tz + dz);
  if (out.height !== (out.base ?? out.height) || here.height - out.height < rules.minWall) return null;
  if (out.kind === "road") return CARRIAGEWAY.has(out.mark ?? 0) ? null : "paved";
  return OPEN_GROUND.has(out.kind) && dz === 1 ? "open" : null;
}

/** Sides ([dx, dz], outward) on which the wall tile (tx, tz) carries a door; empty for most tiles. */
export function islesDoorSidesV1(rules: IslesDoorRulesV1, sample: Sample, tx: number, tz: number): [number, number][] {
  const sides: [number, number][] = [];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
    const foot = footing(rules, sample, tx, tz, dx, dz);
    if (!foot) continue;
    // Length of the same facade on each side of this tile, along the wall.
    const ax = dx ? 0 : 1, az = dx ? 1 : 0;
    let before = 0, after = 0;
    while (before < rules.reach && footing(rules, sample, tx - ax * (before + 1), tz - az * (before + 1), dx, dz) === foot) before++;
    while (after < rules.reach && footing(rules, sample, tx + ax * (after + 1), tz + az * (after + 1), dx, dz) === foot) after++;
    if (before >= rules.reach || after >= rules.reach) {
      const along = dx ? tz : tx;
      if (((along % rules.every) + rules.every) % rules.every === 0) sides.push([dx, dz]);
      continue;
    }
    const run = before + after + 1, doors = Math.max(1, Math.round(run / rules.every));
    for (let k = 0; k < doors; k++) if (before === Math.floor((k + 0.5) * run / doors)) { sides.push([dx, dz]); break; }
  }
  return sides;
}
