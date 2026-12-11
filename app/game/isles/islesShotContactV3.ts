/** Localised enemy hitscan contacts in Isles world metres (x/z ground, +y up).
 * A contact is produced by a ray/volume intersection before health is changed.
 * It is never inferred from an aggregated damage value or a second headshot roll. */
import { HUNTER_RIG_BIND_POINTS, HUNTER_RIG_CANVAS } from "../hunterRig";
import { groundAtV1, heightAtV1, isShrubKindV1, kindAtV1, type IslesMapV1 } from "./islesMapV1";
import { sweepIslesGroundMaskV5, type IslesGroundMaskContactV5, type IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";

export interface IslesShotPointV3 { x: number; y: number; z: number }
export type IslesShotZoneV3 = "head" | "torso" | "legs" | "unresolved";
export interface IslesShotVolumeV3 {
  zone: IslesShotZoneV3;
  center: IslesShotPointV3;
  /** Local right/up/forward radii, in metres; yaw rotates right/forward. */
  radii: IslesShotPointV3;
  yaw: number;
}
export interface IslesShotTargetV3 {
  profile: "registered-native-upright-v3" | "unresolved-body-v3";
  feet: IslesShotPointV3;
  height: number;
  volumes: IslesShotVolumeV3[];
}
export interface IslesShotContactV3 {
  version: 3;
  kind: "hitscan";
  sourceId: string;
  targetId?: string;
  zone: IslesShotZoneV3;
  origin: IslesShotPointV3;
  point: IslesShotPointV3;
  normal: IslesShotPointV3;
  /** Unit ray direction and travelled distance, both before any feedback. */
  direction: IslesShotPointV3;
  distance: number;
  range: number;
  targetFeet: IslesShotPointV3;
  targetHeight: number;
  targetProfile: IslesShotTargetV3["profile"];
  /** Exact collision volume used, copied for audit rather than referenced live. */
  targetVolume: IslesShotVolumeV3;
}
export interface IslesShotResultV3 {
  hit: boolean;
  contact: IslesShotContactV3 | null;
  reason: "hit" | "miss" | "range" | "cover" | "invalid" | "ground-object";
  groundContactV5?: IslesGroundMaskShotContactV5;
}
export interface IslesGroundMaskShotContactV5 extends IslesGroundMaskContactV5 {
  kind: "hitscan"; sourceId: string; origin: IslesShotPointV3; direction: IslesShotPointV3; range: number;
}
export interface IslesShotCoverV3 {
  /** Same vegetation heights as the active rules. No visual mesh is invented. */
  shrubHeight?: number;
  plantHeights?: Readonly<Record<string, number>>;
  barePlants?: boolean;
}
export interface IslesShotInputV3 {
  map: IslesMapV1;
  sourceId: string;
  targetId?: string;
  origin: IslesShotPointV3;
  aimPoint: IslesShotPointV3;
  range: number;
  target: IslesShotTargetV3;
  groundBiomaskV5?: IslesGroundMaskSurfaceV5 | null;
  cover?: IslesShotCoverV3;
}
export interface IslesEnemyShotInputV3 extends Omit<IslesShotInputV3, "aimPoint"> {
  /** Existing cloak/range accuracy becomes spatial dispersion, not a hit bit. */
  accuracy: number;
  /** One existing seeded RNG draw. Its two 16-bit halves sample the aim plane. */
  roll: number;
}

export const ISLES_HUMAN_MUZZLE_HEIGHT_V3 = 1.35;
export const ISLES_DOWNED_MUZZLE_HEIGHT_V3 = .45;
/** The native billboard is 512 pixels over 3.2 m. The head anchor and mask
 * registration (-34 px above the head anchor) ground this upright proxy in the
 * existing rig. Ellipsoid widths/depths are explicit gameplay envelopes, not
 * per-asset mesh measurements or a certification of all morphologies. */
export const ISLES_CONTACT_PIXELS_PER_METRE_V3 = 160;
const HEAD_HEIGHT = (HUNTER_RIG_CANVAS.groundY - HUNTER_RIG_BIND_POINTS.head.y + 34) / ISLES_CONTACT_PIXELS_PER_METRE_V3;
const BODY_HEIGHT = HEAD_HEIGHT + .27;
const EPS = 1e-7;
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const point = (p: IslesShotPointV3 | null | undefined): p is IslesShotPointV3 => !!p && finite(p.x) && finite(p.y) && finite(p.z);
const copy = (p: IslesShotPointV3): IslesShotPointV3 => ({ x: p.x, y: p.y, z: p.z });
const cloneVolume = (v: IslesShotVolumeV3): IslesShotVolumeV3 => ({ zone: v.zone, center: copy(v.center), radii: copy(v.radii), yaw: v.yaw });
const length = (p: IslesShotPointV3): number => Math.hypot(p.x, p.y, p.z);
const noContact = (reason: Exclude<IslesShotResultV3["reason"], "hit">): IslesShotResultV3 => ({ hit: false, contact: null, reason });

/** Only the standing/grounded actor has a registered head proxy in this slice.
 * Jumping, climbing, swimming and callers without pose metadata retain a body
 * envelope for health but emit `unresolved`, never a guessed head contact. */
export function islesShotTargetV3(actor: IslesShotPointV3 & {
  facing?: number; grounded?: boolean; climbing?: boolean; swimming?: boolean;
}, scale = 1): IslesShotTargetV3 {
  const s = finite(scale) && scale >= .5 && scale <= 2 ? scale : 1;
  const feet = copy(actor), yaw = finite(actor.facing) ? actor.facing : 0;
  const volume = (zone: IslesShotZoneV3, height: number, radii: IslesShotPointV3, ahead = 0): IslesShotVolumeV3 => ({
    zone, center: { x: feet.x + Math.sin(yaw) * ahead * s, y: feet.y + height * s, z: feet.z + Math.cos(yaw) * ahead * s },
    radii: { x: radii.x * s, y: radii.y * s, z: radii.z * s }, yaw,
  });
  const upright = actor.grounded === true && !actor.climbing && !actor.swimming;
  return { profile: upright ? "registered-native-upright-v3" : "unresolved-body-v3", feet, height: BODY_HEIGHT * s,
    volumes: upright ? [
      volume("head", HEAD_HEIGHT, { x: .25, y: .27, z: .25 }, .12),
      volume("torso", 1.25, { x: .37, y: .55, z: .30 }),
      volume("legs", .50, { x: .30, y: .50, z: .28 }),
    ] : [volume("unresolved", BODY_HEIGHT / 2, { x: .40, y: BODY_HEIGHT / 2, z: .35 })] };
}

/** A stale target snapshot cannot make the actor get hit at an old position. */
export function islesShotTargetAtV3(feet: IslesShotPointV3, supplied?: IslesShotTargetV3): IslesShotTargetV3 {
  return supplied && point(supplied.feet) && Math.hypot(supplied.feet.x - feet.x, supplied.feet.y - feet.y, supplied.feet.z - feet.z) < EPS
    ? supplied : islesShotTargetV3(feet);
}

/** Traverse every crossed tile interval, including the shooter's and target's
 * tiles. The segment may clear a low column at head height while its torso ray
 * is blocked. Sampling every N metres could skip a thin corner of a wall. */
export function islesShotLineClearV3(map: IslesMapV1, from: IslesShotPointV3, to: IslesShotPointV3,
  cover: IslesShotCoverV3 = {}): boolean {
  if (!point(from) || !point(to) || !finite(map.tileMeters) || map.tileMeters <= 0) return false;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, tile = map.tileMeters;
  let x = Math.floor(from.x / tile), z = Math.floor(from.z / tile), at = 0;
  const endX = Math.floor(to.x / tile), endZ = Math.floor(to.z / tile);
  const sx = Math.sign(dx), sz = Math.sign(dz), tx = dx ? tile / Math.abs(dx) : Infinity, tz = dz ? tile / Math.abs(dz) : Infinity;
  let nextX = dx ? ((sx > 0 ? x + 1 : x) * tile - from.x) / dx : Infinity;
  let nextZ = dz ? ((sz > 0 ? z + 1 : z) * tile - from.z) / dz : Infinity;
  const maximum = Math.abs(endX - x) + Math.abs(endZ - z) + 4;
  // Real weapon ranges are tens of metres. Refuse hostile/unbounded geometry.
  if (maximum > 8192) return false;
  for (let count = 0; count < maximum; count++) {
    const until = Math.min(1, nextX, nextZ);
    if (until > at + EPS) {
      const kind = kindAtV1(map, x, z), ownPlant = cover.plantHeights?.[kind];
      const plant = ownPlant !== undefined ? ownPlant : isShrubKindV1(kind) ? cover.shrubHeight ?? 1.1 : undefined;
      const top = plant === undefined ? heightAtV1(map, x, z) : groundAtV1(map, x, z) + (cover.barePlants ? 0 : plant);
      if (!finite(top) || Math.min(from.y + dy * at, from.y + dy * until) < top - EPS) return false;
    }
    if (until >= 1 - EPS) return true;
    const crossX = nextX <= nextZ + EPS, crossZ = nextZ <= nextX + EPS;
    if (crossX) { x += sx; nextX += tx; }
    if (crossZ) { z += sz; nextZ += tz; }
    at = until;
  }
  return false;
}

function localVector(v: IslesShotPointV3, yaw: number): IslesShotPointV3 {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c };
}
function worldVector(v: IslesShotPointV3, yaw: number): IslesShotPointV3 { return localVector(v, -yaw); }
function intersect(origin: IslesShotPointV3, direction: IslesShotPointV3, v: IslesShotVolumeV3): number | null {
  const p = localVector({ x: origin.x - v.center.x, y: origin.y - v.center.y, z: origin.z - v.center.z }, v.yaw);
  const d = localVector(direction, v.yaw), r = v.radii;
  const a = (d.x / r.x) ** 2 + (d.y / r.y) ** 2 + (d.z / r.z) ** 2;
  const b = 2 * (p.x * d.x / r.x ** 2 + p.y * d.y / r.y ** 2 + p.z * d.z / r.z ** 2);
  const c = (p.x / r.x) ** 2 + (p.y / r.y) ** 2 + (p.z / r.z) ** 2 - 1;
  if (c <= 0) return 0;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0 || a <= EPS) return null;
  const entry = (-b - Math.sqrt(discriminant)) / (2 * a);
  return entry >= 0 ? entry : null;
}

/** Resolve the first body surface met by the explicit shot ray, then check the
 * whole segment to that surface against actual terrain/cover columns. */
export function resolveIslesShotV3(input: IslesShotInputV3): IslesShotResultV3 {
  const { origin, aimPoint, target, range } = input;
  if (!point(origin) || !point(aimPoint) || !target || !point(target.feet) || !finite(target.height) || target.height <= 0 ||
    !finite(range) || range <= 0 || range > 4096 || !Array.isArray(target.volumes) || target.volumes.length < 1 || target.volumes.length > 8 ||
    !target.volumes.every(v => point(v.center) && point(v.radii) && finite(v.yaw) && v.radii.x > 0 && v.radii.y > 0 && v.radii.z > 0)) return noContact("invalid");
  const vector = { x: aimPoint.x - origin.x, y: aimPoint.y - origin.y, z: aimPoint.z - origin.z }, size = length(vector);
  if (size <= EPS || !finite(size)) return noContact("invalid");
  const direction = { x: vector.x / size, y: vector.y / size, z: vector.z / size };
  let chosen: IslesShotVolumeV3 | null = null, distance = Infinity;
  for (const volume of target.volumes) {
    const hit = intersect(origin, direction, volume);
    if (hit !== null && hit < distance) { chosen = volume; distance = hit; }
  }
  const ground = sweepIslesGroundMaskV5(origin, { x: origin.x + direction.x * range,
    y: origin.y + direction.y * range, z: origin.z + direction.z * range }, 0, input.groundBiomaskV5, distance / range);
  if (ground) {
    if (!islesShotLineClearV3(input.map, origin, ground.point, input.cover)) return noContact("cover");
    return { hit: false, contact: null, reason: "ground-object", groundContactV5: { ...ground, kind: "hitscan", sourceId: input.sourceId,
      origin: copy(origin), direction, range } };
  }
  if (!chosen) return noContact("miss");
  if (distance > range + EPS) return noContact("range");
  const hit = { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance, z: origin.z + direction.z * distance };
  if (!islesShotLineClearV3(input.map, origin, hit, input.cover)) return noContact("cover");
  const local = localVector({ x: hit.x - chosen.center.x, y: hit.y - chosen.center.y, z: hit.z - chosen.center.z }, chosen.yaw);
  const gradient = worldVector({ x: local.x / chosen.radii.x ** 2, y: local.y / chosen.radii.y ** 2, z: local.z / chosen.radii.z ** 2 }, chosen.yaw);
  const magnitude = length(gradient);
  const normal = magnitude > EPS ? { x: gradient.x / magnitude, y: gradient.y / magnitude, z: gradient.z / magnitude }
    : { x: -direction.x, y: -direction.y, z: -direction.z };
  return { hit: true, reason: "hit", contact: { version: 3, kind: "hitscan", sourceId: input.sourceId,
    ...(input.targetId ? { targetId: input.targetId } : {}), zone: chosen.zone, origin: copy(origin), point: hit, normal, direction, distance, range,
    targetFeet: copy(target.feet), targetHeight: target.height, targetProfile: target.profile, targetVolume: cloneVolume(chosen) } };
}

/** A single seeded sample yields horizontal/vertical aim error around centre
 * mass. Only the resulting ray can hit a head; there is no region lottery.
 * Accuracy 1 gives centre mass, 0 always misses. Intermediate accuracy controls
 * a Gaussian ellipse; its old scalar hit percentage is not promised unchanged. */
export function fireIslesEnemyShotV3(input: IslesEnemyShotInputV3): IslesShotResultV3 {
  if (!finite(input.accuracy) || !finite(input.roll) || input.roll < 0 || input.roll >= 1 || !point(input.origin) ||
    !input.target || !point(input.target.feet) || !finite(input.target.height) || input.target.height <= 0) return noContact("invalid");
  if (input.accuracy <= 0) return noContact("miss");
  const accuracy = Math.min(1, input.accuracy), bits = Math.floor(input.roll * 0x100000000);
  const u = ((bits & 0xffff) + .5) / 65536, angle = (((bits >>> 16) & 0xffff) + .5) / 65536 * Math.PI * 2;
  const sigma = accuracy >= 1 ? 0 : 1 / Math.sqrt(-2 * Math.log(1 - accuracy));
  const radius = Math.sqrt(-2 * Math.log(u)) * sigma, scale = input.target.height / BODY_HEIGHT;
  const lateral = Math.cos(angle) * radius * .37 * scale, vertical = Math.sin(angle) * radius * .55 * scale;
  const dx = input.target.feet.x - input.origin.x, dz = input.target.feet.z - input.origin.z, horizontal = Math.hypot(dx, dz);
  const rightX = horizontal > EPS ? dz / horizontal : 1, rightZ = horizontal > EPS ? -dx / horizontal : 0;
  const aimPoint = { x: input.target.feet.x + rightX * lateral, y: input.target.feet.y + 1.25 * scale + vertical,
    z: input.target.feet.z + rightZ * lateral };
  return resolveIslesShotV3({ ...input, aimPoint });
}
