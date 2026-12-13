/**
 * The Isles V1 · interiors of buildings (kind "interior"): generator of the tiles of a place of
 * app/game/data/islesUndergroundInteriorsV1.json. Pure and deterministic. Design: ISLES_MONDE_VIVANT_20261128.md, section 13.
 *
 * A plan is a list of rectangles painted in order (the last one wins) in the `layout.ops` of the place: floors
 * (road, grass, ford, bush), stairs (a floor whose height goes from `h` to `to` along `dir`, at most 1 m a tile),
 * walls, pillars (bars, railings, columns), crates (furniture, shelves, show-cases). `every: [eu, ev]` keeps one tile
 * in eu along u and one in ev along v (rows of bars, shelves, cell walls). The view has no ceiling: an upper floor is
 * a higher landing, a basement a lower one. Outside the plan is solid rock; every rock tile that touches the plan
 * (diagonals included) becomes a wall of `layout.wall` metres, so each place is closed by full walls.
 */
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import type {IslesTileKindV1} from "./islesMapV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";

/** One painted rectangle of a plan: [u0, v0, u1, v1] in tiles, bounds included; `h` the floor or the top in metres. */
export interface IslesInteriorOpV1 {
  k: IslesTileKindV1;
  r: [number, number, number, number];
  h: number;
  /** Stairs: the height at the far end, reached along `dir` (e: u grows, w: u falls, s: v grows, n: v falls). */
  to?: number; dir?: "n" | "s" | "e" | "w";
  /** Keep one tile in every[0] along u and one in every[1] along v, from the north-west corner. */
  every?: [number, number];
  /** Name of the room or the piece of furniture, for the reader of the data. */
  n?: string;
  /** A drawn piece of furniture (islesSceneV1.ts PROP_SHAPES) on these tiles, standing on the floor `f`, turned to `y`
   * radians (0: its front to the south). A block (`k` "crate") keeps its top `h` for the feet, but is not drawn. */
  p?: string; f?: number; y?: number;
}

/** A tile of a place: may carry a drawn piece of furniture and its turn. */
export type IslesInteriorTileV1 = IslesWorldTileV1 & {prop?: string; facing?: number};

/** Height of the walls closing a place when its layout gives none (metres). */
export const ISLES_INTERIOR_WALL_V1 = 10;

/** The plan of a place: its painted rectangles and the height of its closing walls. */
export function islesInteriorPlanV1(place: IslesUndergroundPlaceV1): {ops: IslesInteriorOpV1[]; wall: number} {
  const layout = place.layout ?? {};
  const ops = Array.isArray(layout.ops) ? layout.ops as IslesInteriorOpV1[] : [];
  return {ops, wall: typeof layout.wall === "number" ? layout.wall : ISLES_INTERIOR_WALL_V1};
}

/** Height of a tile of a rectangle: `h`, or for stairs linear from `h` to `to`, in quarter metres. */
function opHeight(op: IslesInteriorOpV1, u: number, v: number): number {
  if (op.to === undefined) return op.h;
  const [u0, v0, u1, v1] = op.r, dir = op.dir ?? "e";
  const along = dir === "e" ? u - u0 : dir === "w" ? u1 - u : dir === "s" ? v - v0 : v1 - v;
  const length = (dir === "e" || dir === "w" ? u1 - u0 : v1 - v0) || 1;
  return Math.round((op.h + (op.to - op.h) * along / length) * 4) / 4;
}

/** The tile painted by the plan at (u, v), before the closing walls; null when no rectangle covers it. */
function painted(ops: IslesInteriorOpV1[], u: number, v: number): IslesWorldTileV1 | null {
  for (let i = ops.length - 1; i >= 0; i--) {
    const op = ops[i], [u0, v0, u1, v1] = op.r;
    if (u < u0 || u > u1 || v < v0 || v > v1) continue;
    if (op.every && ((u - u0) % op.every[0] !== 0 || (v - v0) % op.every[1] !== 0)) continue;
    const height = opHeight(op, u, v);
    if (op.p) { const floor = op.f ?? height; const tile: IslesInteriorTileV1 = {kind: op.k, height, base: floor, ground: "road", prop: op.p, facing: op.y ?? 0}; return tile; }
    return {kind: op.k, height, base: height, ground: op.k};
  }
  return null;
}

/** Compiled grids, one per place object: the plan is read once (the tiles depend on the place alone). */
const GRIDS = new WeakMap<IslesUndergroundPlaceV1, (IslesWorldTileV1 | null)[]>();

function grid(place: IslesUndergroundPlaceV1): (IslesWorldTileV1 | null)[] {
  const known = GRIDS.get(place);
  if (known) return known;
  const {ops, wall} = islesInteriorPlanV1(place), [w, h] = place.size;
  const tiles: (IslesWorldTileV1 | null)[] = new Array(w * h).fill(null);
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) tiles[v * w + u] = painted(ops, u, v);
  const closing: IslesWorldTileV1 = {kind: "wall", height: wall, base: wall, ground: "wall"};
  const closed = tiles.slice();
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    if (tiles[v * w + u]) continue;
    let touches = false;
    for (let dv = -1; dv <= 1 && !touches; dv++) for (let du = -1; du <= 1 && !touches; du++) {
      const nu = u + du, nv = v + dv;
      touches = nu >= 0 && nv >= 0 && nu < w && nv < h && tiles[nv * w + nu] !== null;
    }
    if (touches) closed[v * w + u] = closing;
  }
  GRIDS.set(place, closed);
  return closed;
}

/** Tile of a room, corridor or floor of a building at (u, v), or null for solid rock. Interiors do not use the seed. */
export function islesUndergroundInteriorsTileV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  void seed;
  const [w, h] = place.size;
  if (u < 0 || v < 0 || u >= w || v >= h) return null;
  return grid(place)[v * w + u];
}
