/** Rigid native footplates, with an explicit original floor and articulated support kit. */
import source from './data/homeworldUtilityFootplatesV262.json';
import type { traversalTransportGeometryV246 } from './homeworldTraversalRiderV246';

type Point = { x: number; y: number };
type Geometry = ReturnType<typeof traversalTransportGeometryV246>;
type Registration = typeof source.profiles[number];
type Plate = Registration['plates'][number];
type Image = Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'>;
export const UTILITY_ACTUATOR_V262 = source.actuator;

export interface UtilityFootplateUnitV262 {
  readonly plate: Plate;
  readonly delta: Point;
  readonly sourceContact: Point;
  readonly targetContact: Point;
  readonly sourceWorld: Point;
  readonly targetWorld: Point;
  readonly displacement: number;
  readonly moved: boolean;
}
export interface UtilityFootplatePoseV262 {
  readonly registration: Registration;
  readonly geometry: Geometry;
  readonly units: readonly UtilityFootplateUnitV262[];
  readonly moved: boolean;
}

export function traversalUtilityFootplatesV262(modelId: string, mode: 'vehicle' | 'mount'): Registration | null {
  return mode === 'vehicle' ? source.profiles.find(profile => profile.id === modelId) ?? null : null;
}

/** No partially loaded sheet may remove pixels from the complete V261 vehicle. */
export function utilityFootplateSourcesReadyV262(registration: Registration | null,
  master: Image | null, floor: Image | null, actuator: Image | null): boolean {
  const ready = (image: Image | null, dimensions: readonly number[]) => !!image && image.complete
    && image.naturalWidth === dimensions[0] && image.naturalHeight === dimensions[1];
  return !!registration && ready(master, registration.dimensions) && ready(floor, registration.dimensions)
    && ready(actuator, source.actuator.dimensions);
}

/** Surface vertices only translate. Body pose and the source/request/fitted diagnostics remain untouched. */
export function utilityFootplatePoseV262(registration: Registration, geometry: Geometry,
  contacts: Readonly<Record<'footFront' | 'footBack', Point>>): UtilityFootplatePoseV262 | null {
  const units = registration.plates.map(plate => {
    const sourceContact = { x: plate.sourceContact[0], y: plate.sourceContact[1] };
    const sourceWorld = geometry.point({ x: sourceContact.x / registration.dimensions[0], y: sourceContact.y / registration.dimensions[1] });
    const targetWorld = contacts[plate.contact as 'footFront' | 'footBack'];
    const displacement = Math.hypot(targetWorld.x - sourceWorld.x, targetWorld.y - sourceWorld.y);
    const delta = {
      x: (targetWorld.x - sourceWorld.x) * registration.dimensions[0] / (geometry.width * geometry.zoom * geometry.flip),
      y: (targetWorld.y - sourceWorld.y) * registration.dimensions[1] / (geometry.height * geometry.zoom),
    };
    return { plate, sourceContact, sourceWorld, targetWorld: { ...targetWorld }, delta, displacement,
      targetContact: { x: sourceContact.x + delta.x, y: sourceContact.y + delta.y }, moved: displacement > 1e-7 };
  });
  return units.every(unit => Number.isFinite(unit.delta.x) && Number.isFinite(unit.delta.y))
    ? { registration, geometry, units, moved: units.some(unit => unit.moved) } : null;
}

function trace(g: CanvasRenderingContext2D, polygon: readonly (readonly number[])[], delta: Point = { x: 0, y: 0 }) {
  // Uniform winding lets the ordinary nonzero rule represent a union of overlapping footprints.
  const area = polygon.reduce((sum, p, index) => {
    const next = polygon[(index + 1) % polygon.length]; return sum + p[0] * next[1] - next[0] * p[1];
  }, 0);
  const points = area < 0 ? [...polygon].reverse() : polygon;
  points.forEach(([x, y], index) => { if (!index) g.moveTo(x + delta.x, y + delta.y); else g.lineTo(x + delta.x, y + delta.y); });
  g.closePath();
}
function sourceSpace(g: CanvasRenderingContext2D, pose: UtilityFootplatePoseV262) {
  const { geometry, registration } = pose, corner = geometry.point({ x: 0, y: 0 });
  g.transform(geometry.width * geometry.zoom * geometry.flip / registration.dimensions[0], 0,
    0, geometry.height * geometry.zoom / registration.dimensions[1], corner.x, corner.y);
}
function exclude(g: CanvasRenderingContext2D, polygon: readonly (readonly number[])[], dimensions: readonly number[], delta?: Point) {
  g.beginPath(); g.rect(-dimensions[0], -dimensions[1], dimensions[0] * 3, dimensions[1] * 3);
  trace(g, polygon, delta); g.clip('evenodd');
}
function footprint(unit: UtilityFootplateUnitV262) { return [unit.plate.surface, ...unit.plate.removedBrackets]; }
function bounds(polygons: readonly (readonly (readonly number[])[])[]) {
  const points = polygons.flat();
  const x = Math.floor(Math.min(...points.map(point => point[0]))), y = Math.floor(Math.min(...points.map(point => point[1])));
  return { x, y, width: Math.ceil(Math.max(...points.map(point => point[0]))) - x,
    height: Math.ceil(Math.max(...points.map(point => point[1]))) - y };
}

/** Cover only vacated source footprints; ordinary alpha compositing preserves antialiased chassis edges. */
export function drawUtilityFootplateBaseV262(g: CanvasRenderingContext2D, master: CanvasImageSource,
  floor: CanvasImageSource, pose: UtilityFootplatePoseV262) {
  const moved = pose.units.filter(unit => unit.moved), dimensions = pose.registration.dimensions;
  g.save(); sourceSpace(g, pose);
  g.drawImage(master, 0, 0, dimensions[0], dimensions[1]);
  if (!moved.length) { g.restore(); return; }
  g.save(); g.beginPath();
  for (const unit of moved) for (const polygon of footprint(unit)) trace(g, polygon);
  g.clip();
  // A floor pixel is not introduced under a still occupied native surface.
  for (const unit of pose.units) exclude(g, unit.plate.surface, dimensions, unit.delta);
  const box = bounds(moved.flatMap(footprint));
  g.drawImage(floor, box.x, box.y, box.width, box.height, box.x, box.y, box.width, box.height);
  g.restore(); g.restore();
}

function drawEye(g: CanvasRenderingContext2D, image: CanvasImageSource,
  eye: typeof source.actuator.fixedEye, x: number, y: number) {
  const [sx, sy, width, height] = eye.rect, scale = source.actuator.eyeScale;
  g.drawImage(image, sx, sy, width, height, x + (sx - eye.pivot[0]) * scale,
    y + (sy - eye.pivot[1]) * scale, width * scale, height * scale);
}
function drawActuator(g: CanvasRenderingContext2D, image: CanvasImageSource, fixed: readonly number[], dock: readonly number[], delta: Point) {
  const dx = dock[0] + delta.x - fixed[0], dy = dock[1] + delta.y - fixed[1], length = Math.hypot(dx, dy);
  if (length < 1e-6) return;
  const [rx, ry, rw, rh] = source.actuator.rod, [sx, sy, sw, sh] = source.actuator.sleeve;
  g.save(); g.translate(fixed[0], fixed[1]); g.rotate(Math.atan2(dy, dx));
  // Only the visible axial stroke changes. The two eyes stay rigid and rotate about their fixed centres.
  // The sleeve occludes the entering rod, so the two illustrated pieces visibly overlap telescopically.
  const start = 5, end = Math.max(start, length - 5);
  g.drawImage(image, rx, ry, rw, rh, start, -source.actuator.rodHeight / 2, end - start, source.actuator.rodHeight);
  g.drawImage(image, sx, sy, sw, sh, start, -source.actuator.sleeveHeight / 2,
    Math.max(0, (end - start) * .58), source.actuator.sleeveHeight);
  drawEye(g, image, source.actuator.fixedEye, 0, 0);
  drawEye(g, image, source.actuator.movingEye, length, 0);
  g.restore();
}

/** Far support/body/rim and near support/body/rim are separate depth passes. */
export function drawUtilityFootplatePassV262(g: CanvasRenderingContext2D, master: CanvasImageSource,
  actuator: CanvasImageSource, pose: UtilityFootplatePoseV262,
  pass: 'far' | 'far-rim' | 'near' | 'near-rim') {
  if (!pose.moved) return;
  const unit = pose.units.find(item => item.plate.contact === (pass.startsWith('far') ? 'footBack' : 'footFront'))!;
  const rim = pass.endsWith('rim');
  if (!rim && !unit.moved) return;
  g.save(); sourceSpace(g, pose);
  if (!rim) for (const support of unit.plate.supports) drawActuator(g, actuator, support.fixed, support.dock, unit.delta);
  g.translate(unit.delta.x, unit.delta.y);
  const polygon = rim ? unit.plate.rim : unit.plate.surface;
  g.beginPath(); trace(g, polygon); g.clip();
  const box = bounds([polygon]);
  // Use normal sprite compositing. Canvas "copy" with an antialiased clip would cut holes along the rim.
  g.drawImage(master, box.x, box.y, box.width, box.height, box.x, box.y, box.width, box.height);
  g.restore();
}
