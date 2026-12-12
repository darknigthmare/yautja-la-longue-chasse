/** Native Canopy parts folded around their seat, with an original retaining kit. */
import spec from './data/canopyCompactRigV263.json';
import { CANOPY_WING_RIG_V261 as wingSpec, canopyWingLayersV261, canopyWingMeshV261,
  canopyWingSourceReadyV261, clipCanopyMovingWingV261, drawCanopyWingTriangleV261,
  type CanopyWingTriangleV261 } from './canopyWingRigV261';
import { canopyWingImageV262, canopyWingRasterScaleV262, type CanopyRasterScaleV262 } from './canopyWingRasterV262';

export const CANOPY_COMPACT_RIG_V263 = spec;
export type CompactPointV263 = { x: number; y: number };
export type CompactMatrixV263 = { a: number; b: number; c: number; d: number; e: number; f: number };
const identity: CompactMatrixV263 = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const point = (p: readonly number[]): CompactPointV263 => ({ x: p[0], y: p[1] });
const clamp = (n: number) => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const phase = (n: number, start: number, end: number) => smooth((n - start) / (end - start));
const distance = (a: CompactPointV263, b: CompactPointV263) => Math.hypot(b.x - a.x, b.y - a.y);
export function canopyCompactTransformV263(m: CompactMatrixV263, p: CompactPointV263): CompactPointV263 {
  return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}
function rigid(pivot: CompactPointV263, angle: number, target = pivot): CompactMatrixV263 {
  const a = Math.cos(angle), b = Math.sin(angle);
  return { a, b, c: -b, d: a, e: target.x - a * pivot.x + b * pivot.y, f: target.y - b * pivot.x - a * pivot.y };
}

/** All rigid pieces keep determinant 1. The seat and handling contacts are fixed. */
export function canopyCompactArmV263(index: number, progress: number): CompactMatrixV263 {
  const arm = spec.arms[index]; if (!arm) return identity;
  const p = clamp(progress), move = phase(p, 0, .55), angle = arm.angle * phase(p, .15, .9);
  const pivot = point(arm.pivot);
  return rigid(pivot, angle, { x: pivot.x + spec.coreTranslation[0] * move, y: pivot.y + spec.coreTranslation[1] * move });
}

/** The original radial lengths survive angular folding and both hinge rotations. */
export function canopyCompactWingMeshV263(index: number, progress: number): readonly CanopyWingTriangleV261[] {
  const wing = wingSpec.wings[index], arm = spec.arms[index]; if (!wing || !arm) return [];
  const p = clamp(progress), bundle = phase(p, 0, .4), spread = wing.foldSpread + (spec.bundleSpread - wing.foldSpread) * bundle;
  const hinge = point(wing.hinge), angle = arm.wingAngle * phase(p, .08, .72), matrix = canopyCompactArmV263(index, p);
  return canopyWingMeshV261(index, 0).map(triangle => ({ source: triangle.source, target: triangle.source.map(v => {
    const radius = distance(hinge, v);
    // Source sector angles must retain their unwrapped ordering around the far hinge.
    let theta = Math.atan2(v.y - hinge.y, v.x - hinge.x);
    while (theta < wing.angleMin - 1e-8) theta += Math.PI * 2;
    while (theta > wing.angleMax + 1e-8) theta -= Math.PI * 2;
    const folded = wing.foldAxis + (theta - wing.foldAxis) * spread + angle;
    return canopyCompactTransformV263(matrix, { x: hinge.x + radius * Math.cos(folded), y: hinge.y + radius * Math.sin(folded) });
  }) }));
}

/** Two rigid half-straps solve the shortened endpoint span without changing their length. */
export function canopyCompactStrapV263(index: number, progress: number) {
  const strap = spec.parts[index + 2], from = point(strap.from!), to = point(strap.to!);
  const sourceMiddle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const start = canopyCompactTransformV263(canopyCompactArmV263(strap.arm!, progress), from);
  const length = distance(from, to), span = distance(start, to), half = length / 2;
  const direction = Math.atan2(to.y - start.y, to.x - start.x), offset = Math.sqrt(Math.max(0, half * half - span * span / 4));
  const middle = { x: (start.x + to.x) / 2 - Math.sin(direction) * offset * strap.bend!,
    y: (start.y + to.y) / 2 + Math.cos(direction) * offset * strap.bend! };
  const sourceAngle = Math.atan2(to.y - from.y, to.x - from.x);
  const matrices = [rigid(from, Math.atan2(middle.y - start.y, middle.x - start.x) - sourceAngle, start),
    rigid(sourceMiddle, Math.atan2(to.y - middle.y, to.x - middle.x) - sourceAngle, middle)];
  return { from, to, sourceMiddle, start, middle, length, span, matrices, excess: Math.max(0, span - length) };
}

export function canopyCompactSourcesReadyV263(image: HTMLImageElement | null, auxiliary: HTMLImageElement | null): boolean {
  return canopyWingSourceReadyV261(image) && !!auxiliary && auxiliary.complete
    && auxiliary.naturalWidth === spec.auxiliarySize[0] && auxiliary.naturalHeight === spec.auxiliarySize[1];
}
function trace(g: CanvasRenderingContext2D, points: readonly (readonly number[])[]) {
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
}
function makeCanvas(scale: number) { const canvas = document.createElement('canvas');
  canvas.width = spec.sourceSize[0] * scale; canvas.height = spec.sourceSize[1] * scale; return canvas; }
type Layers = { rest: HTMLCanvasElement; parts: readonly HTMLCanvasElement[]; key: string };
const nativeLayers = new WeakMap<HTMLImageElement, Map<CanopyRasterScaleV262, Layers>>();
function layers(image: HTMLImageElement, scale: CanopyRasterScaleV262): Layers | null {
  const key = image.currentSrc || image.src; let family = nativeLayers.get(image);
  const prior = family?.get(scale); if (prior?.key === key) return prior;
  const body = makeCanvas(scale), bg = body.getContext('2d'); if (!bg) return null;
  bg.scale(scale, scale); bg.drawImage(image, 0, 0);
  for (const wing of wingSpec.wings) { bg.save(); clipCanopyMovingWingV261(bg, wing);
    bg.clearRect(0, 0, spec.sourceSize[0], spec.sourceSize[1]); bg.restore(); }
  const parts: HTMLCanvasElement[] = [];
  // Subtract all earlier masks from later ones: every source pixel has one owner.
  for (let i = 0; i < spec.parts.length; i++) {
    const canvas = makeCanvas(scale), g = canvas.getContext('2d'); if (!g) return null;
    g.scale(scale, scale); g.beginPath(); trace(g, spec.parts[i].mask); g.clip();
    for (let j = 0; j < i; j++) { g.beginPath(); g.rect(0, 0, spec.sourceSize[0], spec.sourceSize[1]); trace(g, spec.parts[j].mask); g.clip('evenodd'); }
    g.drawImage(body, 0, 0, spec.sourceSize[0], spec.sourceSize[1]); parts.push(canvas);
  }
  const rest = makeCanvas(scale), g = rest.getContext('2d'); if (!g) return null;
  g.drawImage(body, 0, 0); g.scale(scale, scale);
  for (const part of spec.parts) { g.save(); g.beginPath(); trace(g, part.mask); g.clip();
    g.clearRect(0, 0, spec.sourceSize[0], spec.sourceSize[1]); g.restore(); }
  const result = { rest, parts, key }; if (!family) { family = new Map(); nativeLayers.set(image, family); } family.set(scale, result); return result;
}
function drawPart(g: CanvasRenderingContext2D, canvas: HTMLCanvasElement, matrix: CompactMatrixV263) {
  g.save(); g.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
  g.drawImage(canvas, 0, 0, spec.sourceSize[0], spec.sourceSize[1]); g.restore();
}
function drawStrap(g: CanvasRenderingContext2D, layer: HTMLCanvasElement, index: number, progress: number) {
  const pose = canopyCompactStrapV263(index, progress), dx = pose.to.x - pose.from.x, dy = pose.to.y - pose.from.y;
  const length = pose.length, normal = { x: -dy / length * 2000, y: dx / length * 2000 }, direction = { x: dx / length * 2000, y: dy / length * 2000 };
  for (let half = 0; half < 2; half++) {
    const side = half ? 1 : -1, m = pose.matrices[half], middle = pose.sourceMiddle;
    g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.beginPath();
    trace(g, [[middle.x + normal.x, middle.y + normal.y], [middle.x - normal.x, middle.y - normal.y],
      [middle.x - normal.x + direction.x * side, middle.y - normal.y + direction.y * side],
      [middle.x + normal.x + direction.x * side, middle.y + normal.y + direction.y * side]]); g.clip();
    g.drawImage(layer, 0, 0, spec.sourceSize[0], spec.sourceSize[1]); g.restore();
  }
}
function accessory(g: CanvasRenderingContext2D, image: HTMLImageElement, id: keyof typeof spec.auxiliaryCrops,
  x: number, y: number, width: number, alpha = 1, angle = 0) {
  const [sx, sy, sw, sh] = spec.auxiliaryCrops[id], height = sh / sw * width;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(angle);
  g.drawImage(image, sx, sy, sw, sh, -width / 2, -height / 2, width, height); g.restore();
}
type Composite = { canvas: HTMLCanvasElement; image: HTMLImageElement; auxiliary: HTMLImageElement;
  imageKey: string; auxiliaryKey: string; progress: number; scale: CanopyRasterScaleV262 };
const composites = new WeakMap<object, Composite>();

/** One reusable surface per canvas owner; the old complete renderer is the fallback. */
export function canopyCompactImageV263(owner: object, image: HTMLImageElement, auxiliary: HTMLImageElement,
  progress: number, displayWidth = 768): CanvasImageSource | null {
  if (!canopyCompactSourcesReadyV263(image, auxiliary) || typeof document === 'undefined') return null;
  const p = clamp(progress); if (p === 0) return canopyWingImageV262(owner, image, 0, displayWidth);
  const scale = canopyWingRasterScaleV262(displayWidth), imageKey = image.currentSrc || image.src, auxiliaryKey = auxiliary.currentSrc || auxiliary.src;
  let cached = composites.get(owner);
  if (!cached) { cached = { canvas: makeCanvas(scale), image, auxiliary, imageKey, auxiliaryKey, progress: -1, scale }; composites.set(owner, cached); }
  if (cached.scale !== scale) { cached.canvas.width = spec.sourceSize[0] * scale; cached.canvas.height = spec.sourceSize[1] * scale; cached.progress = -1; }
  if (cached.image === image && cached.auxiliary === auxiliary && cached.imageKey === imageKey
    && cached.auxiliaryKey === auxiliaryKey && cached.progress === p && cached.scale === scale) return cached.canvas;
  const parts = layers(image, scale), wings = canopyWingLayersV261(image), g = cached.canvas.getContext('2d');
  if (!parts || !wings || !g) return null;
  g.clearRect(0, 0, cached.canvas.width, cached.canvas.height); g.save(); g.scale(scale, scale);
  const reveal = phase(p, .2, .85), core = phase(p, 0, .55);
  accessory(g, auxiliary, 'backplate', 529, 754 - 80 * reveal, 235, reveal);
  accessory(g, auxiliary, 'straps', 529, 740 - 30 * reveal, 180, reveal);
  for (let index = 0; index < 2; index++) for (const triangle of canopyCompactWingMeshV263(index, p)) drawCanopyWingTriangleV261(g, wings[index], triangle, scale);
  drawPart(g, parts.parts[4], canopyCompactArmV263(0, p)); drawPart(g, parts.parts[5], canopyCompactArmV263(1, p));
  drawPart(g, parts.parts[6], { ...identity, e: spec.coreTranslation[0] * core, f: spec.coreTranslation[1] * core });
  for (let index = 0; index < 2; index++) drawStrap(g, parts.parts[index + 2], index, p);
  for (let index = 0; index < 2; index++) {
    const part = spec.parts[index]; drawPart(g, parts.parts[index], rigid(point(part.pivot!), part.angle! * phase(p, .15, .78)));
    const hinge = canopyCompactTransformV263(canopyCompactArmV263(index, p), point(spec.arms[index].pivot));
    accessory(g, auxiliary, p < .8 ? 'hingeOpen' : 'hingeClosed', hinge.x, hinge.y, 55, reveal, index ? -.5 : .4);
  }
  accessory(g, auxiliary, p < .85 ? 'pocketOpen' : 'pocketClosed', 529, 810, 300, reveal);
  drawPart(g, parts.rest, identity);
  g.restore(); Object.assign(cached, { image, auxiliary, imageKey, auxiliaryKey, progress: p, scale }); return cached.canvas;
}
