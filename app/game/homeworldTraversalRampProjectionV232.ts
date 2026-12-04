/** Static presentation mesh for V231 ramps crossed by a graded road.
 * It reads the same terrain heights as the actor; it never changes the collision map. */
import { sampleTerrainV231, type TerrainFeatureV231, type TerrainPointV231 } from './systems/homeworldTerrainV231';

export const MOUNTAIN_RAMP_UV_V231 = [.32, .07, .45, .86] as const;
export const RAMP_PROJECTION_SUBDIVISIONS_V232 = 4;
export const RAMP_PROJECTION_TRIANGLE_LIMIT_V232 = 52;
/** Additional crossings use a denser, still bounded raster composition; historical meshes stay byte-for-byte unchanged. */
export const RAMP_PROJECTION_TRIANGLE_LIMIT_V237 = 100;
export interface RampProjectionVertexV232 extends TerrainPointV231 {
  /** Source image coordinates, normalized over the complete image including native margins. */
  u: number; v: number; elevation: number;
}
export interface RampProjectionMeshV232 {
  vertices: readonly RampProjectionVertexV232[];
  triangles: readonly (readonly [number, number, number])[];
}
const caches = new WeakMap<typeof sampleTerrainV231, WeakMap<TerrainFeatureV231, RampProjectionMeshV232 | null>>();

export function rampProjectionMeshV232(feature: TerrainFeatureV231, terrainSample: typeof sampleTerrainV231 = sampleTerrainV231): RampProjectionMeshV232 | null {
  if (feature.kind !== 'ramp' || feature.points.length !== 4) return null;
  let cache = caches.get(terrainSample);
  if (!cache) { cache = new WeakMap(); caches.set(terrainSample, cache); }
  if (cache.has(feature)) return cache.get(feature)!;
  const [sx, sy, sw, sh] = MOUNTAIN_RAMP_UV_V231;
  const a = feature.points[3], b = feature.points[2], d = feature.points[0];
  const world = (u: number, v: number) => ({ x: a.x + (b.x - a.x) * u + (d.x - a.x) * v,
    y: a.y + (b.y - a.y) * u + (d.y - a.y) * v });
  const nominal = (v: number) => feature.elevation + (feature.baseElevation - feature.elevation) * v;
  const vertices: RampProjectionVertexV232[] = [];
  const divisions = terrainSample === sampleTerrainV231 ? RAMP_PROJECTION_SUBDIVISIONS_V232 : 6, side = divisions + 1;
  let adjusted = false;
  for (let row = 0; row <= divisions; row++) for (let column = 0; column <= divisions; column++) {
    const u = column / divisions, v = row / divisions, point = world(u, v);
    // Sample just inside the deck: exact polygon-edge rounding must not mistake the
    // adjacent lower ground for the ramp surface. This inset is <0.001 world unit.
    const elevation = terrainSample(world(Math.max(.000001, Math.min(.999999, u)), Math.max(.000001, Math.min(.999999, v)))).elevation;
    vertices.push({ ...point, u: sx + u * sw, v: sy + v * sh, elevation });
    // The nine corner/midpoint probes identify substantial crossed-road deformations.
    // Ordinary entry grading retains the existing affine presentation.
    if (row % 2 === 0 && column % 2 === 0 && Math.abs(elevation - nominal(v)) > .5) adjusted = true;
  }
  if (!adjusted) { cache.set(feature, null); return null; }
  // Four outer corners retain every native pixel. Their margins continue the original
  // slope from the nearest sampled deck edge instead of following unrelated ground below.
  const outer = vertices.length;
  for (const [u, v, inner] of [[0, 0, 0], [1, 0, divisions], [1, 1, side * side - 1], [0, 1, divisions * side]] as const) {
    const localU = (u - sx) / sw, localV = (v - sy) / sh;
    vertices.push({ ...world(localU, localV), u, v,
      elevation: vertices[inner].elevation + nominal(localV) - nominal(Math.max(0, Math.min(1, localV))) });
  }
  const triangles: [number, number, number][] = [];
  for (let row = 0; row < divisions; row++) for (let column = 0; column < divisions; column++) {
    const tl = row * side + column, tr = tl + 1, bl = tl + side, br = bl + 1;
    const center = terrainSample(world((column + .5) / divisions, (row + .5) / divisions)).elevation;
    // Use the diagonal that best follows the actual road cut at this cell's center.
    if (Math.abs(center - (vertices[tl].elevation + vertices[br].elevation) / 2) <= Math.abs(center - (vertices[tr].elevation + vertices[bl].elevation) / 2))
      triangles.push([tl, tr, br], [tl, br, bl]);
    else triangles.push([tl, tr, bl], [tr, br, bl]);
  }
  // Four border strips share every sampled deck-edge vertex; no native margin is cut off.
  const indices = Array.from({ length: side }, (_, i) => i);
  for (const strip of [
    [outer, outer + 1, ...indices.map(i => divisions - i)],
    [outer + 1, outer + 2, ...indices.map(i => (divisions - i) * side + divisions)],
    [outer + 2, outer + 3, ...indices.map(i => divisions * side + i)],
    [outer + 3, outer, ...indices.map(i => i * side)],
  ]) for (let i = 1; i < strip.length - 1; i++) triangles.push([strip[0], strip[i], strip[i + 1]]);
  const mesh = { vertices, triangles };
  cache.set(feature, mesh); return mesh;
}
