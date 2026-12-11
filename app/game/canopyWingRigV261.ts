/** Continuous original wing deformation; the source PNG and pilot station stay owned by V260. */
import source from './data/canopyWingRigV261.json';

export const CANOPY_WING_RIG_V261 = source;
type Point = { x: number; y: number };
export type CanopyWingTriangleV261 = { source: readonly Point[]; target: readonly Point[] };
const clamp = (n: number) => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
const point = (p: readonly number[]): Point => ({ x: p[0], y: p[1] });
const polar = (origin: Point, radius: number, angle: number): Point => ({ x: origin.x + radius * Math.cos(angle), y: origin.y + radius * Math.sin(angle) });

export function canopyWingSourceReadyV261(image: Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'> | null): boolean {
  return !!image && image.complete && image.naturalWidth === source.sourceSize[0] && image.naturalHeight === source.sourceSize[1];
}

/** Monotone angular compression preserves ordering and radial rib lengths.
 * It is a presentation pose, driven by the existing simulation-tick clock. */
export function canopyWingMeshV261(wingIndex: number, progress: number): readonly CanopyWingTriangleV261[] {
  const wing = source.wings[wingIndex];
  if (!wing) return [];
  const opening = clamp(progress), spread = wing.foldSpread + (1 - wing.foldSpread) * opening;
  const hinge = point(wing.hinge), triangles: CanopyWingTriangleV261[] = [];
  const angleAt = (index: number) => wing.angleMin + (wing.angleMax - wing.angleMin) * index / source.angularSteps;
  const pair = (radius: number, angle: number) => ({
    source: polar(hinge, radius, angle),
    target: polar(hinge, radius, wing.foldAxis + (angle - wing.foldAxis) * spread),
  });
  for (let row = 1; row < source.radialStops.length; row++) {
    for (let column = 0; column < source.angularSteps; column++) {
      const a = pair(source.radialStops[row - 1], angleAt(column));
      const b = pair(source.radialStops[row], angleAt(column));
      const c = pair(source.radialStops[row], angleAt(column + 1));
      const d = pair(source.radialStops[row - 1], angleAt(column + 1));
      triangles.push({ source: [a.source, b.source, c.source], target: [a.target, b.target, c.target] });
      if (row > 1) triangles.push({ source: [a.source, c.source, d.source], target: [a.target, c.target, d.target] });
    }
  }
  return triangles;
}

function trace(g: CanvasRenderingContext2D, points: readonly Point[]) {
  points.forEach((p, index) => index ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
  g.closePath();
}

/** Use the identical intersection for the source mask and the hole in the fixed
 * body. Source pixels outside the textured sector must remain on the body. */
export function clipCanopyMovingWingV261(g: CanvasRenderingContext2D, wing: typeof source.wings[number]) {
  g.beginPath(); trace(g, wing.mask.map(point)); g.clip();
  g.beginPath(); g.moveTo(wing.hinge[0], wing.hinge[1]);
  g.arc(wing.hinge[0], wing.hinge[1], source.radialStops[source.radialStops.length - 1], wing.angleMin, wing.angleMax);
  g.closePath(); g.clip();
  for (const fixed of wing.fixed) {
    g.beginPath(); g.rect(0, 0, source.sourceSize[0], source.sourceSize[1]); trace(g, fixed.map(point)); g.clip('evenodd');
  }
  g.beginPath(); g.rect(0, 0, source.sourceSize[0], source.sourceSize[1]);
  g.moveTo(wing.hinge[0] + wing.jointRadius, wing.hinge[1]);
  g.arc(wing.hinge[0], wing.hinge[1], wing.jointRadius, 0, Math.PI * 2); g.closePath(); g.clip('evenodd');
}

export type CanopyWingLayerV261 = { canvas: HTMLCanvasElement; x: number; y: number };
type WingLayer = CanopyWingLayerV261;
const layers = new WeakMap<HTMLImageElement, readonly WingLayer[]>();
export function canopyWingLayersV261(image: HTMLImageElement): readonly WingLayer[] | null {
  const existing = layers.get(image); if (existing) return existing;
  const created: WingLayer[] = [];
  for (const wing of source.wings) {
    const polygon = wing.mask.map(point), x = Math.floor(Math.min(...polygon.map(p => p.x))) - 2;
    const y = Math.floor(Math.min(...polygon.map(p => p.y))) - 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(Math.max(...polygon.map(p => p.x))) - x + 2;
    canvas.height = Math.ceil(Math.max(...polygon.map(p => p.y))) - y + 2;
    const g = canvas.getContext('2d'); if (!g) return null;
    g.translate(-x, -y); clipCanopyMovingWingV261(g, wing); g.drawImage(image, 0, 0);
    created.push({ canvas, x, y });
  }
  layers.set(image, created); return created;
}

export function drawCanopyWingTriangleV261(g: CanvasRenderingContext2D, layer: WingLayer, triangle: CanopyWingTriangleV261,
  rasterScale: number = source.rasterScale) {
  const [a, b, c] = triangle.source, [p, q, r] = triangle.target;
  const sx = b.x - a.x, sy = b.y - a.y, tx = c.x - a.x, ty = c.y - a.y, determinant = sx * ty - tx * sy;
  if (Math.abs(determinant) < 1e-8) return;
  const aa = ((q.x - p.x) * ty - (r.x - p.x) * sy) / determinant;
  const ab = ((q.y - p.y) * ty - (r.y - p.y) * sy) / determinant;
  const ac = (sx * (r.x - p.x) - tx * (q.x - p.x)) / determinant;
  const ad = (sx * (r.y - p.y) - tx * (q.y - p.y)) / determinant;
  const left = Math.max(layer.x, Math.floor(Math.min(a.x, b.x, c.x)) - 1);
  const top = Math.max(layer.y, Math.floor(Math.min(a.y, b.y, c.y)) - 1);
  const width = Math.min(layer.x + layer.canvas.width, Math.ceil(Math.max(a.x, b.x, c.x)) + 1) - left;
  const height = Math.min(layer.y + layer.canvas.height, Math.ceil(Math.max(a.y, b.y, c.y)) + 1) - top;
  if (width <= 0 || height <= 0) return;
  g.save();
  // Half a raster pixel of clip overlap hides antialias cracks without moving UVs.
  const center = { x: (p.x + q.x + r.x) / 3, y: (p.y + q.y + r.y) / 3 };
  g.beginPath(); trace(g, triangle.target.map(v => {
    const length = Math.hypot(v.x - center.x, v.y - center.y) || 1;
    return { x: v.x + (v.x - center.x) / length * .5 / rasterScale, y: v.y + (v.y - center.y) / length * .5 / rasterScale };
  })); g.clip();
  g.transform(aa, ab, ac, ad, p.x - aa * a.x - ac * a.y, p.y - ab * a.x - ad * a.y);
  g.drawImage(layer.canvas, left - layer.x, top - layer.y, width, height, left, top, width, height);
  g.restore();
}

type Composite = { canvas: HTMLCanvasElement; image: HTMLImageElement; progress: number };
const composites = new WeakMap<object, Composite>();
/** One reusable visible surface per owner; cropped wing masks are shared per decoded image. */
export function canopyWingImageV261(owner: object, image: HTMLImageElement, progress: number): CanvasImageSource {
  const opening = clamp(progress);
  if (opening === 1) return image;
  let cached = composites.get(owner);
  if (!cached) {
    const canvas = document.createElement('canvas');
    canvas.width = source.sourceSize[0] * source.rasterScale; canvas.height = source.sourceSize[1] * source.rasterScale;
    cached = { canvas, image, progress: -1 }; composites.set(owner, cached);
  }
  if (cached.image === image && cached.progress === opening) return cached.canvas;
  const wingImages = canopyWingLayersV261(image), g = cached.canvas.getContext('2d');
  if (!wingImages || !g) return image;
  g.clearRect(0, 0, cached.canvas.width, cached.canvas.height);
  g.save(); g.scale(source.rasterScale, source.rasterScale);
  g.drawImage(image, 0, 0);
  for (const wing of source.wings) {
    g.save(); clipCanopyMovingWingV261(g, wing); g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.restore();
  }
  for (let index = 0; index < source.wings.length; index++) {
    for (const triangle of canopyWingMeshV261(index, opening)) drawCanopyWingTriangleV261(g, wingImages[index], triangle);
  }
  // The actual joint collars cover the deformation seam; the harness and station never move.
  for (const wing of source.wings) {
    g.save(); g.beginPath(); for (const fixed of wing.fixed) trace(g, fixed.map(point));
    g.clip(); g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.drawImage(image, 0, 0); g.restore();
    g.save(); g.beginPath(); g.arc(wing.hinge[0], wing.hinge[1], wing.jointRadius, 0, Math.PI * 2); g.clip();
    g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.drawImage(image, 0, 0); g.restore();
  }
  g.restore();
  cached.image = image; cached.progress = opening; return cached.canvas;
}
