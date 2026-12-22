/** Bounded shell motion in the lifecycle's world pixels (160 px/m in Isles).
 * Ground ownership, condition, pickup and terrain remain the host's authority.
 * The coefficients are original gameplay tuning, not measured film physics. */
import type { BiomaskPointV1 } from './systems/biomaskLifecycleV1.ts';

export interface BiomaskGroundMotionV6 {
  version: 6;
  vx: number; vy: number;
  /** Height above the admitted ground anchor, positive upwards. */
  lift: number; vz: number;
  /** Rotation relative to the normal ground pose, retained when asleep. */
  angle: number; spin: number;
  age: number;
  /** Unconsumed simulation seconds; retained by a mid-flight save. */
  remainder: number;
}
export interface BiomaskGroundMotionResolutionV6 {
  point: BiomaskPointV1;
  blocked?: boolean;
  /** Outward terrain normal in the host's movement plane. */
  normal?: BiomaskPointV1;
}
export interface BiomaskGroundMotionContactV6 {
  kind: 'bounce' | 'settle' | 'wall';
  point: BiomaskPointV1;
  speed: number;
  intensity: number;
}
export interface BiomaskGroundMotionStepV6 {
  ground: BiomaskPointV1;
  motion: BiomaskGroundMotionV6 | null;
  contacts: BiomaskGroundMotionContactV6[];
  changed: boolean;
  accepted: boolean;
  reason?: 'invalid-ground' | 'invalid-motion' | 'invalid-clock';
}
export const BIOMASK_GROUND_MOTION_V6 = Object.freeze({
  step: 1 / 120, maxDelta: .25, maxAge: 3,
  maxSpeed: 180, maxLift: 48, maxVerticalSpeed: 600, maxSpin: 8,
  gravity: 1600, restitution: .24,
  /** Upward kick of an admitted hit (px/s). An ordinary blow must clear a full
   * screen pixel; the ceiling keeps the hop under five. */
  impactLiftSpeed: 60, impactLiftPerDamage: .9, maxImpactLiftSpeed: 120,
  /** Permits the side-view host to follow a small floor-height correction.
   * Larger drops/steps must be refused by its actual terrain query. */
  maxSupportCorrection: 8,
});
const EPS = 1e-10;
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const point = (p: BiomaskPointV1 | null | undefined): p is BiomaskPointV1 => !!p &&
  finite(p.x) && finite(p.y) && Math.abs(p.x) <= 1e7 && Math.abs(p.y) <= 1e7;
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
function record(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return (prototype === Object.prototype || prototype === null) &&
      Object.values(Object.getOwnPropertyDescriptors(value)).every(d => 'value' in d);
  } catch { return false; }
}

/** Absence belongs to older saves. Invalid supplied motion is distinguishable
 * through isBiomaskGroundMotionDataV6 and must not silently erase item wear. */
export function normalizeBiomaskGroundMotionV6(value: unknown): BiomaskGroundMotionV6 | null {
  if (!record(value) || value.version !== 6) return null;
  const { vx, vy, lift, vz, angle: rotation, spin, age, remainder } = value;
  if (!finite(vx) || !finite(vy) || !finite(lift) || !finite(vz) || !finite(rotation) ||
    !finite(spin) || !finite(age) || !finite(remainder) ||
    Math.hypot(vx, vy) > BIOMASK_GROUND_MOTION_V6.maxSpeed + EPS ||
    lift < 0 || lift > BIOMASK_GROUND_MOTION_V6.maxLift ||
    Math.abs(vz) > BIOMASK_GROUND_MOTION_V6.maxVerticalSpeed ||
    Math.abs(rotation) > Math.PI || Math.abs(spin) > BIOMASK_GROUND_MOTION_V6.maxSpin ||
    age < 0 || age > BIOMASK_GROUND_MOTION_V6.maxAge ||
    remainder < 0 || remainder >= BIOMASK_GROUND_MOTION_V6.step) return null;
  return { version: 6, vx, vy, lift, vz, angle: rotation, spin, age, remainder };
}
export function isBiomaskGroundMotionDataV6(value: unknown): boolean {
  return value === undefined || value === null || normalizeBiomaskGroundMotionV6(value) !== null;
}
export function isBiomaskGroundMotionMovingV6(motion: BiomaskGroundMotionV6 | null | undefined): boolean {
  return !!motion && (motion.vx !== 0 || motion.vy !== 0 || motion.lift !== 0 || motion.vz !== 0 || motion.spin !== 0);
}
function still(): BiomaskGroundMotionV6 {
  return { version: 6, vx: 0, vy: 0, lift: 0, vz: 0, angle: 0, spin: 0, age: 0, remainder: 0 };
}

/** Called only after an admitted material hit. Zero planar direction is an
 * explicit centred/vertical impulse: it cannot invent horizontal movement.
 * There is no condition test here: a broken physical shell can still move. */
export function impulseBiomaskGroundV6(motion: BiomaskGroundMotionV6 | null,
  direction: BiomaskPointV1, amount: number): BiomaskGroundMotionV6 | null {
  if (motion !== null && !normalizeBiomaskGroundMotionV6(motion) ||
    !point(direction) || !finite(amount) || amount <= 0) return motion;
  const next = motion ? { ...motion } : still(), length = Math.hypot(direction.x, direction.y);
  const strength = Math.min(140, 12 + Math.min(amount, 100) * 1.6);
  if (length > EPS) { next.vx += direction.x / length * strength; next.vy += direction.y / length * strength; }
  const speed = Math.hypot(next.vx, next.vy);
  if (speed > BIOMASK_GROUND_MOTION_V6.maxSpeed) {
    next.vx *= BIOMASK_GROUND_MOTION_V6.maxSpeed / speed;
    next.vy *= BIOMASK_GROUND_MOTION_V6.maxSpeed / speed;
  }
  next.vz = Math.max(next.vz, Math.min(BIOMASK_GROUND_MOTION_V6.maxImpactLiftSpeed,
    BIOMASK_GROUND_MOTION_V6.impactLiftSpeed + Math.min(amount, 100) * BIOMASK_GROUND_MOTION_V6.impactLiftPerDamage));
  const sign = length <= EPS ? 1 : Math.sign(direction.x - direction.y) || 1;
  next.spin = clamp(next.spin + sign * Math.min(4, .4 + Math.min(amount, 100) * .045),
    -BIOMASK_GROUND_MOTION_V6.maxSpin, BIOMASK_GROUND_MOTION_V6.maxSpin);
  next.age = 0;
  return next;
}

/** Host resolution is mandatory. A refused, throwing or implausibly displaced
 * result stops translation at the last admitted point. It does not fabricate a
 * floor, a fall, damage or a collision sound. Known walls may return a normal. */
export function stepBiomaskGroundMotionV6(ground: BiomaskPointV1,
  motion: BiomaskGroundMotionV6 | null, delta: number, options: {
    paused?: boolean;
    resolve(from: BiomaskPointV1, candidate: BiomaskPointV1, lift: number): BiomaskGroundMotionResolutionV6 | null;
  }): BiomaskGroundMotionStepV6 {
  const unchanged = (reason?: BiomaskGroundMotionStepV6['reason']): BiomaskGroundMotionStepV6 =>
    ({ ground, motion, contacts: [], changed: false, accepted: !reason, ...(reason ? { reason } : {}) });
  if (!point(ground)) return unchanged('invalid-ground');
  if (motion !== null && !normalizeBiomaskGroundMotionV6(motion)) return unchanged('invalid-motion');
  if (!finite(delta) || delta < 0 || delta > BIOMASK_GROUND_MOTION_V6.maxDelta) return unchanged('invalid-clock');
  if (!motion || options.paused || delta === 0 || !isBiomaskGroundMotionMovingV6(motion)) return unchanged();
  let nextGround = { ...ground };
  const next = { ...motion }, contacts: BiomaskGroundMotionContactV6[] = [];
  const emit = (kind: BiomaskGroundMotionContactV6['kind'], speed: number) => {
    if (speed >= 12) contacts.push({ kind, point: { ...nextGround }, speed, intensity: clamp(speed / 120, 0, 1) });
  };
  const h = BIOMASK_GROUND_MOTION_V6.step;
  next.remainder += delta;
  // maxDelta and the strictly sub-step remainder bound the catch-up work.
  for (let steps = 0; next.remainder + EPS >= h && steps < 31; steps++) {
    next.remainder = Math.max(0, next.remainder - h);
    const flying = next.lift > 0 || next.vz > 0;
    const drag = flying ? 1.8 : 5.2, decay = Math.exp(-drag * h);
    const travel = (1 - decay) / drag;
    const candidate = { x: nextGround.x + next.vx * travel, y: nextGround.y + next.vy * travel };
    let resolved: BiomaskGroundMotionResolutionV6 | null = null;
    if (next.vx !== 0 || next.vy !== 0) {
      try { resolved = options.resolve?.({ ...nextGround }, candidate, next.lift) ?? null; } catch { /* conservative stop */ }
      const maximum = Math.hypot(candidate.x - nextGround.x, candidate.y - nextGround.y) + BIOMASK_GROUND_MOTION_V6.maxSupportCorrection;
      if (!resolved || !point(resolved.point) ||
        Math.hypot(resolved.point.x - nextGround.x, resolved.point.y - nextGround.y) > maximum + EPS) {
        next.vx = 0; next.vy = 0;
      } else {
        nextGround = { ...resolved.point };
        if (resolved.blocked) {
          const speed = Math.hypot(next.vx, next.vy), normal = resolved.normal;
          if (point(normal) && Math.hypot(normal.x, normal.y) > EPS) {
            const length = Math.hypot(normal.x, normal.y), nx = normal.x / length, ny = normal.y / length;
            const inward = next.vx * nx + next.vy * ny;
            if (inward < 0) {
              next.vx = (next.vx - 1.24 * inward * nx) * .65;
              next.vy = (next.vy - 1.24 * inward * ny) * .65;
            } else { next.vx = 0; next.vy = 0; }
            emit('wall', speed);
          } else { next.vx = 0; next.vy = 0; }
          next.spin *= .6;
        }
        next.vx *= decay; next.vy *= decay;
      }
    }
    const spinDrag = flying ? 2.4 : 7, spinDecay = Math.exp(-spinDrag * h);
    next.angle = angle(next.angle + next.spin * (1 - spinDecay) / spinDrag);
    next.spin *= spinDecay;
    if (next.lift > 0 || next.vz !== 0) {
      const newLift = next.lift + next.vz * h - .5 * BIOMASK_GROUND_MOTION_V6.gravity * h * h;
      next.vz = Math.max(-BIOMASK_GROUND_MOTION_V6.maxVerticalSpeed, next.vz - BIOMASK_GROUND_MOTION_V6.gravity * h);
      if (newLift <= 0) {
        const speed = Math.max(0, -next.vz);
        next.lift = 0;
        if (speed >= 26 && next.age < 2) { next.vz = speed * BIOMASK_GROUND_MOTION_V6.restitution; emit('bounce', speed); }
        else { next.vz = 0; emit('settle', speed); }
        next.vx *= .65; next.vy *= .65; next.spin *= .6;
      } else next.lift = Math.min(BIOMASK_GROUND_MOTION_V6.maxLift, newLift);
    }
    next.age = Math.min(BIOMASK_GROUND_MOTION_V6.maxAge, next.age + h);
    if (Math.hypot(next.vx, next.vy) < .5) { next.vx = 0; next.vy = 0; }
    if (Math.abs(next.spin) < .015) next.spin = 0;
    if (next.age >= BIOMASK_GROUND_MOTION_V6.maxAge - EPS) {
      next.vx = 0; next.vy = 0; next.lift = 0; next.vz = 0; next.spin = 0;
    }
    if (!isBiomaskGroundMotionMovingV6(next)) { next.remainder = 0; break; }
  }
  // Remove only a floating-point boundary residue; never accept an oversized
  // imported accumulator or process a long suspended-tab catch-up.
  if (next.remainder >= h && next.remainder - h < EPS) next.remainder = 0;
  return { ground: nextGround, motion: next, contacts, changed: true, accepted: true };
}
