/** The Isles V1 · visual ground surface.
 *
 * The world stays a grid of tiles whose rules (walking, climbing, cover, lines of sight) read one height per tile.
 * This module only says how that ground is *drawn*: open ground of neighbouring tiles is joined by slopes instead of
 * square steps, while built tiles (walls, buildings, crates…) and drops higher than `cliffMeters` keep a sheer face.
 * A step between two terraces is spread over about three tiles, so the drawn ground can stand up to a quarter of the
 * step above or below the rule height; the scene draws trees, props and standing bodies on the drawn ground.
 *
 * Each tile carries nine heights: its centre, the middle of its four edges and its four corners, joined by eight
 * triangles around the centre. `heightAt` reads the same triangles, so a body drawn at that height touches the mesh.
 * Tuning: app/game/data/islesTerrainLookV1.json. */
import type {IslesTileKindV1} from "./islesMapV1";

/** Ground of one cell: `top` is the rule height, `soft` says the cell is open ground that may slope. */
export interface IslesGroundCellV1 { kind: IslesTileKindV1; top: number; soft: boolean }

export interface IslesTerrainLookV1 {
  /** Two open grounds further apart than this keep a sheer face between them (metres). */
  cliffMeters: number;
  /** Foreshore (ISLES-VIE-B): the water tiles next to the shore drawn as a shelf, `near` for the first ring and `far` for
   * the second (metres), uncovered when the tide drops the sea below them; rocky beside the grounds in `rocky`, wet sand otherwise. */
  foreshore?: {near: number; far: number; rocky: string[]};
  /** Slope (0 flat … 1 vertical) where the ground starts and ends turning to bare earth or rock. */
  bareFrom: number; bareTo: number;
  /** Colour of a bare slope for each ground kind; `default` for the others. */
  bare: Record<string, string>;
  /** Wide and fine colour variation of the ground: wavelength in metres and strength (0–1). */
  patches: {meters: number; strength: number}[];
  /** Warm, dry tint mixed into the ground by the wide variation (multipliers of red, green, blue). */
  dryTint: number[];
  /** Scattered small plants and stones, per ground kind. */
  cover: Record<string, IslesGroundCoverV1[]>;
  /** Trees and shrubs: variation of height and width around the rule size (share), distance off the tile centre,
   * share of broadleaf trees with a second crown, and colours per kind. */
  trees: {heightJitter: number; widthJitter: number; offsetMeters: number; secondCrownShare: number; crowns: Record<string, string[]>};
  /** How far an upright 2D body is stretched back to its drawn height under the tilted camera (0 none … 1 full). */
  spriteFacing: number;
  /** Soft shadow under a 2D body: radius in metres and opacity. */
  spriteShadow: {radius: number; opacity: number};
  /** Finish of the overview camera (Story ISLES-LOT-T): detail of the ground per finish, colours of the built volumes. */
  overview?: IslesTerrainOverviewLookV1;
}

/** Detail of one ground finish seen from above: mottling share and size (metres), dark stains and patches, dusty verge. */
export interface IslesGroundDetailV1 { mottle: number; meters: number; stain: number; verge: number }

/** The overview finish of islesTerrainLookV1.json (Story ISLES-LOT-T). */
export interface IslesTerrainOverviewLookV1 {
  ground: Partial<Record<"grass" | "road" | "rock" | "sand" | "mud", IslesGroundDetailV1>>;
  built: {maxCells: number; facades: string[]; flatRoofs: string[]; roofs: string[]};
}

/** Finish codes of the ground (ISLES_FINISH_V1 of islesFpsSurfaceV1) each detail of the overview applies to. */
export const ISLES_GROUND_DETAIL_FINISH_V1: Record<keyof IslesTerrainOverviewLookV1["ground"], number> = {grass: 1, road: 2, rock: 6, sand: 7, mud: 8};

/** The ground details as nine vec4 (index: finish code; mottle, metres, stain, verge), zeros where none is set. */
export function islesGroundDetailUniformV1(look: IslesTerrainOverviewLookV1 | undefined): number[][] {
  const out = Array.from({length: 9}, () => [0, 1, 0, 0]);
  for (const [name, code] of Object.entries(ISLES_GROUND_DETAIL_FINISH_V1)) {
    const d = look?.ground[name as keyof IslesTerrainOverviewLookV1["ground"]];
    if (d) out[code] = [Math.max(0, Math.min(0.5, d.mottle)), Math.max(0.25, d.meters), Math.max(0, Math.min(0.6, d.stain)), Math.max(0, Math.min(0.6, d.verge))];
  }
  return out;
}

/** Hash of a building (Story ISLES-LOT-T): the same number for every cell of one, from its first cell (row then column). */
export function islesBuiltHashV1(tx: number, tz: number): number {
  let h = Math.imul(tx * 73856093 ^ tz * 19349663, 0x5bd1e995);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Groups the built cells of a ground into buildings: neighbours of the same kind, at the same height for a flat building
 * (a pitched roof joins whatever its height). Returns the first cell (smallest row, then column) of the building of a cell,
 * memoised; at most `maxCells` cells are walked (a larger block keeps the first cell found). */
export function createIslesBuiltGroupsV1(cell: (ix: number, iz: number) => {kind: string; top: number} | null, maxCells: number): (ix: number, iz: number) => [number, number] {
  const seen = new Map<string, [number, number]>();
  return (ix, iz) => {
    const key = ix + ":" + iz, known = seen.get(key);
    if (known) return known;
    const start = cell(ix, iz);
    if (!start) return [ix, iz];
    const queue: [number, number][] = [[ix, iz]], visited = new Set([key]), members: string[] = [key];
    let first: [number, number] = [ix, iz];
    for (let at = 0; at < queue.length && visited.size < maxCells; at++) {
      const [x, z] = queue[at], here = cell(x, z)!;
      if (z < first[1] || (z === first[1] && x < first[0])) first = [x, z];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, k = nx + ":" + nz;
        if (visited.has(k)) continue;
        const other = cell(nx, nz);
        if (!other || other.kind !== start.kind || (start.kind !== "roof" && Math.abs(other.top - here.top) > 0.25)) continue;
        visited.add(k); members.push(k); queue.push([nx, nz]);
      }
    }
    for (const member of members) seen.set(member, first);
    return first;
  };
}

export interface IslesGroundCoverV1 {
  shape: string;
  /** Share of the tiles of this ground that carry it (0–1), before the patch noise. */
  share: number;
  /** How strongly it gathers in patches (0 even … 1 only in patches). */
  clump: number;
  size: number[];
  colors: string[];
  /** Pieces per tile, placed off-centre. */
  count?: number;
}

/** Kinds drawn as sloping open ground. Rock joins them only in the streamed archipelago, where it is cliffs and scree
 * rather than the climbing blocks of the small maps. */
const OPEN_GROUND = new Set<IslesTileKindV1>(["water", "ford", "sand", "grass", "jungle", "mud", "road", "snow", "lava", "savanna", "rail"]);
export function isOpenGroundV1(kind: IslesTileKindV1, rockIsOpen = false): boolean { return OPEN_GROUND.has(kind) || (rockIsOpen && kind === "rock"); }

/** The nine heights of a tile, row by row from the low-x, low-z corner: [0..2] z = 0, [3..5] z = half, [6..8] z = full. */
export type IslesTileLatticeV1 = [number, number, number, number, number, number, number, number, number];

export interface IslesSurfaceV1 {
  cell(ix: number, iz: number): IslesGroundCellV1;
  /** Drawn height of the centre of a tile. */
  centre(ix: number, iz: number): number;
  /** Heights of the tile's nine points. */
  lattice(ix: number, iz: number): IslesTileLatticeV1;
  /** Height of the drawn ground at a point, in cell units (1 = one cell). */
  heightAt(u: number, v: number): number;
  /** True when two cells are open ground close enough in height to be joined by a slope. */
  joined(ax: number, az: number, bx: number, bz: number): boolean;
  /** True when the tile is perfectly flat and level with nothing to blend (drawn as one quad). */
  flat(ix: number, iz: number): boolean;
  /** Forgets everything computed so far (call when the memory grows too large). */
  clear(): void;
  readonly size: number;
}

/** Builds the surface over a grid of cells. `cellAt` is called with integer cell coordinates, also outside the grid
 * (it must then return a hard cell, typically the sea bed). Results are memoised until `clear`. */
export function createIslesSurfaceV1(cellAt: (ix: number, iz: number) => IslesGroundCellV1, cliffMeters: number): IslesSurfaceV1 {
  const cells = new Map<number, IslesGroundCellV1>(), centres = new Map<number, number>(), lattices = new Map<number, IslesTileLatticeV1>();
  const key = (ix: number, iz: number) => (iz + 32768) * 65536 + (ix + 32768);
  const cell = (ix: number, iz: number) => {
    const k = key(ix, iz); let c = cells.get(k);
    if (!c) { c = cellAt(ix, iz); cells.set(k, c); }
    return c;
  };
  const near = (a: IslesGroundCellV1, b: IslesGroundCellV1) => a.soft && b.soft && Math.abs(a.top - b.top) <= cliffMeters;
  const joined = (ax: number, az: number, bx: number, bz: number) => near(cell(ax, az), cell(bx, bz));
  /** Drawn centre: the rule height eased toward the open ground around it (weights 4 centre, 2 sides, 1 corners). */
  const centre = (ix: number, iz: number) => {
    const k = key(ix, iz), known = centres.get(k);
    if (known !== undefined) return known;
    const own = cell(ix, iz); let sum = own.top * 4, weight = 4;
    if (own.soft) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const other = cell(ix + dx, iz + dz);
      if (!near(own, other)) continue;
      const w = dx && dz ? 1 : 2; sum += other.top * w; weight += w;
    }
    const h = sum / weight; centres.set(k, h);
    return h;
  };
  /** Height of a point shared with other cells: mean of the drawn centres of the cells joined to this one. */
  const shared = (ix: number, iz: number, others: [number, number][]) => {
    const own = cell(ix, iz); let sum = centre(ix, iz), n = 1;
    if (!own.soft) return sum;
    for (const [dx, dz] of others) if (near(own, cell(ix + dx, iz + dz))) { sum += centre(ix + dx, iz + dz); n++; }
    return sum / n;
  };
  const lattice = (ix: number, iz: number): IslesTileLatticeV1 => {
    const k = key(ix, iz); let l = lattices.get(k);
    if (l) return l;
    l = [shared(ix, iz, [[-1, 0], [0, -1], [-1, -1]]), shared(ix, iz, [[0, -1]]), shared(ix, iz, [[1, 0], [0, -1], [1, -1]]),
      shared(ix, iz, [[-1, 0]]), centre(ix, iz), shared(ix, iz, [[1, 0]]),
      shared(ix, iz, [[-1, 0], [0, 1], [-1, 1]]), shared(ix, iz, [[0, 1]]), shared(ix, iz, [[1, 0], [0, 1], [1, 1]])];
    lattices.set(k, l);
    return l;
  };
  const heightAt = (u: number, v: number) => {
    const ix = Math.floor(u), iz = Math.floor(v);
    return islesLatticeHeightV1(lattice(ix, iz), u - ix, v - iz);
  };
  const flat = (ix: number, iz: number) => {
    const l = lattice(ix, iz), c = cell(ix, iz);
    for (let i = 0; i < 9; i++) if (Math.abs(l[i] - c.top) > 1e-4) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (cell(ix + dx, iz + dz).kind !== c.kind) return false;
    return true;
  };
  return {cell, centre, lattice, heightAt, joined, flat, clear: () => { cells.clear(); centres.clear(); lattices.clear(); }, get size() { return cells.size; }};
}

/** Height inside one tile from its nine points; `fx`, `fz` in 0–1. Same eight triangles as the mesh. */
export function islesLatticeHeightV1(l: IslesTileLatticeV1, fx: number, fz: number): number {
  const right = fx >= 0.5, far = fz >= 0.5;
  // Quadrant coordinates: a along x and b along z, both 0 at the centre and 1 at the edge.
  const a = Math.min(1, Math.abs(fx - 0.5) * 2), b = Math.min(1, Math.abs(fz - 0.5) * 2);
  const centre = l[4], edgeX = l[right ? 5 : 3], edgeZ = l[far ? 7 : 1], corner = l[(far ? 6 : 0) + (right ? 2 : 0)];
  return a >= b ? centre + a * (edgeX - centre) + b * (corner - edgeX) : centre + b * (edgeZ - centre) + a * (corner - edgeZ);
}

/** Steepness of a surface normal: 0 on the flat, 1 on a sheer face. */
export function islesSteepnessV1(normalY: number): number { return 1 - Math.min(1, Math.max(0, normalY)); }

/** Share of bare earth or rock on a slope of that steepness. */
export function islesBareShareV1(steepness: number, look: Pick<IslesTerrainLookV1, "bareFrom" | "bareTo">): number {
  const t = Math.min(1, Math.max(0, (steepness - look.bareFrom) / Math.max(1e-6, look.bareTo - look.bareFrom)));
  return t * t * (3 - 2 * t);
}

/** Repeatable 0–1 value for a cell and a channel (placement, size, colour of what grows there). */
export function islesCellHashV1(ix: number, iz: number, channel = 0): number {
  let n = (ix * 374761393 + iz * 668265263 + channel * 2147483647) | 0;
  n = (n ^ (n >>> 13)) * 1274126177 | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 0–1 noise of a point in metres, at one wavelength. */
export function islesPatchNoiseV1(x: number, z: number, meters: number, channel = 0): number {
  const u = x / meters, v = z / meters, ix = Math.floor(u), iz = Math.floor(v), fx = u - ix, fz = v - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = islesCellHashV1(ix, iz, channel + 11), b = islesCellHashV1(ix + 1, iz, channel + 11);
  const c = islesCellHashV1(ix, iz + 1, channel + 11), d = islesCellHashV1(ix + 1, iz + 1, channel + 11);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** Whether a ground cover grows on this tile, and how many pieces: the share of the data bent by a patch noise so that
 * plants gather in drifts and leave clearings. */
export function islesCoverCountV1(cover: IslesGroundCoverV1, tx: number, tz: number, tileMeters: number, channel: number): number {
  const patch = islesPatchNoiseV1(tx * tileMeters, tz * tileMeters, 34, channel);
  // clump 0: the share everywhere; clump 1: twice the share in the densest patches, none in the clearings.
  const local = cover.share * (1 - cover.clump + cover.clump * Math.min(2, Math.max(0, (patch - 0.25) * 4)));
  return islesCellHashV1(tx, tz, channel) < local ? cover.count ?? 1 : 0;
}
