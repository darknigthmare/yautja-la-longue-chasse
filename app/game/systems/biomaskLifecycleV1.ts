/** One physical biomask in a hunt. Identity is chosen by the campaign; this
 * module never grants a replacement, a repair, a score or a new appearance.
 * Timings and condition thresholds are adaptations for La Longue Chasse,
 * not frame measurements of the films. All clocks are simulation seconds. */
import { isBiomaskGroundMotionDataV6, isBiomaskGroundMotionMovingV6,
  normalizeBiomaskGroundMotionV6, type BiomaskGroundMotionV6 } from '../biomaskGroundMotionV6.ts';
export interface BiomaskPointV1 { x: number; y: number }
export type BiomaskLocationV1 = 'worn' | 'stowed' | 'ground';
export interface BiomaskOperationV1 {
  kind: 'remove' | 'equip' | 'recover';
  elapsed: number;
  destination: 'stowed' | 'ground';
  forced: boolean;
  /** A carried mask starts from its stow point, never from the face. */
  fromStowed?: true;
  /** Fixed ground contact retained even after a pickup transfers ownership. */
  ground?: BiomaskPointV1;
  /** Resting shell angle carried through the hand's pickup gesture. */
  groundAngleV6?: number;
}
export interface BiomaskLifecycleV1 {
  version: 1;
  maskId: string;
  location: BiomaskLocationV1;
  condition: number;
  ground: BiomaskPointV1 | null;
  operation: BiomaskOperationV1 | null;
  /** Optional for legacy saves. This is the same deposited item, not a projectile. */
  groundMotionV6?: BiomaskGroundMotionV6;
}
export interface BiomaskLifecycleProfileV1 {
  readonly id: 'sealed' | 'open-bone' | 'standard';
  readonly hoses: boolean;
  readonly remove: Readonly<{ disconnect: number; detach: number; release: number; duration: number }>;
  readonly equip: Readonly<{ seat: number; connect: number; boot: number; duration: number }>;
  readonly recover: Readonly<{ pickup: number; duration: number }>;
}
/** Hoses are attributed only to the classic reference. A new named mask does
 * not acquire plumbing merely because its silhouette covers the face. */
const STANDARD_PROFILE: BiomaskLifecycleProfileV1 = Object.freeze({
  id: 'standard', hoses: false,
  remove: Object.freeze({ disconnect: .42, detach: .94, release: 1.42, duration: 1.75 }),
  equip: Object.freeze({ seat: .72, connect: 1.08, boot: 1.4, duration: 1.65 }),
  recover: Object.freeze({ pickup: .48, duration: .85 }),
});
const SEALED_PROFILE: BiomaskLifecycleProfileV1 = Object.freeze({ ...STANDARD_PROFILE, id: 'sealed', hoses: true });
const FERAL_PROFILE: BiomaskLifecycleProfileV1 = Object.freeze({
  id: 'open-bone', hoses: false,
  remove: Object.freeze({ disconnect: .28, detach: .62, release: .96, duration: 1.2 }),
  equip: Object.freeze({ seat: .55, connect: .72, boot: 1.05, duration: 1.3 }),
  recover: Object.freeze({ pickup: .48, duration: .85 }),
});
export function biomaskLifecycleProfileV1(maskId: string | null | undefined): BiomaskLifecycleProfileV1 {
  if (maskId === 'feral') return FERAL_PROFILE;
  if (maskId === 'jungle' || maskId === 'classic') return SEALED_PROFILE;
  return STANDARD_PROFILE;
}

export type BiomaskEventTypeV1 = 'seal-release' | 'air-release' | 'detach' | 'stow' |
  'attach' | 'connect' | 'boot' | 'ground-impact' | 'ground-damage' | 'ground-failure' |
  'pickup' | 'failure' | 'impact' | 'interrupted';
export interface BiomaskEventV1 {
  type: BiomaskEventTypeV1;
  /** Position on the operation clock; impact/failure may occur between ticks. */
  at: number;
  x?: number;
  y?: number;
}
export type BiomaskReasonV1 = 'busy' | 'moving' | 'unavailable' | 'airborne' | 'climbing' | 'obstructed' |
  'too-far' | 'not-on-ground' | 'not-carried' | 'already-worn' | 'already-stowed' | 'broken' |
  'not-worn' | 'not-head-hit' | 'invalid-damage' | 'invalid-clock' | 'invalid-position';
export interface BiomaskResultV1 {
  state: BiomaskLifecycleV1;
  events: BiomaskEventV1[];
  accepted: boolean;
  reason?: BiomaskReasonV1;
}
export interface BiomaskContextV1 extends BiomaskPointV1 {
  /** x is the actor centre; y is the world-space foot contact. */
  alive: boolean;
  grounded: boolean;
  /** Another action occupies the hands. Do not include this mask operation. */
  busy?: boolean;
  climbing?: boolean;
  /** The caller checks real terrain occlusion, including at the pickup tick. */
  obstructed?: boolean;
  facing?: -1 | 1;
  /** Resolved world contact for a dropped mask, supplied by scene collision. */
  dropPosition?: BiomaskPointV1;
}
export interface BiomaskCommandV1 { type: 'toggle' | 'remove' | 'stow' | 'drop' | 'equip' | 'recover' }
export const BIOMASK_RECOVERY_RANGE_V1 = 72;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const validCoordinate = (value: unknown): value is number => finite(value) && Math.abs(value) <= 1e7;
const validPoint = (value: unknown): value is BiomaskPointV1 => record(value) &&
  validCoordinate(value.x) && validCoordinate(value.y);
const validMaskId = (value: unknown): value is string => typeof value === 'string' &&
  value.length > 0 && value.length <= 256 && value.trim() === value;

/** Save input must be inert JSON data. Accessors/prototype tricks are not
 * consulted while validating an imported checkpoint. */
function record(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Object.values(Object.getOwnPropertyDescriptors(value)).every(descriptor => 'value' in descriptor);
}
function clone(state: BiomaskLifecycleV1): BiomaskLifecycleV1 {
  return { ...state, ground: state.ground ? { ...state.ground } : null,
    ...(state.groundMotionV6 ? { groundMotionV6: { ...state.groundMotionV6 } } : {}),
    operation: state.operation ? { ...state.operation,
      ...(state.operation.ground ? { ground: { ...state.operation.ground } } : {}) } : null };
}
function result(state: BiomaskLifecycleV1, events: BiomaskEventV1[] = [], reason?: BiomaskReasonV1): BiomaskResultV1 {
  return reason ? { state, events, accepted: false, reason } : { state, events, accepted: true };
}
function groundPoint(context: BiomaskContextV1): BiomaskPointV1 {
  return context.dropPosition ? { ...context.dropPosition } : {
    x: context.x + 24 * (context.facing === -1 ? -1 : 1), y: context.y,
  };
}
function contextReason(context: BiomaskContextV1): BiomaskReasonV1 | undefined {
  if (!validCoordinate(context.x) || !validCoordinate(context.y) ||
    context.dropPosition !== undefined && !validPoint(context.dropPosition)) return 'invalid-position';
  if (!context.alive) return 'unavailable';
  if (context.climbing) return 'climbing';
  if (!context.grounded) return 'airborne';
  if (context.busy) return 'busy';
  return undefined;
}
function recoveryReason(state: BiomaskLifecycleV1, context: BiomaskContextV1): BiomaskReasonV1 | undefined {
  if (state.location !== 'ground' || !state.ground) return 'not-on-ground';
  if (isBiomaskGroundMotionMovingV6(state.groundMotionV6)) return 'moving';
  if (context.obstructed) return 'obstructed';
  if (Math.hypot(context.x - state.ground.x, context.y - state.ground.y) > BIOMASK_RECOVERY_RANGE_V1) return 'too-far';
  return undefined;
}

export function createBiomaskLifecycleV1(maskId: string | null | undefined, worn = true): BiomaskLifecycleV1 | null {
  return validMaskId(maskId) ? { version: 1, maskId, location: worn ? 'worn' : 'stowed',
    condition: 100, ground: null, operation: null } : null;
}

/** Strict round-trip reader. Missing legacy state must be migrated explicitly
 * by the caller; a malformed/different mask never becomes a repaired one. */
export function normalizeBiomaskLifecycleV1(value: unknown, expectedMaskId?: string): BiomaskLifecycleV1 | null {
  if (!record(value) || value.version !== 1 || !validMaskId(value.maskId) ||
    expectedMaskId !== undefined && value.maskId !== expectedMaskId ||
    !finite(value.condition) || value.condition < 0 || value.condition > 100 ||
    value.location !== 'worn' && value.location !== 'stowed' && value.location !== 'ground') return null;
  if (value.location === 'ground' ? !validPoint(value.ground) : value.ground !== null) return null;
  if (!isBiomaskGroundMotionDataV6(value.groundMotionV6)) return null;
  const motion = normalizeBiomaskGroundMotionV6(value.groundMotionV6);
  if (motion && value.location !== 'ground') return null;
  let operation: BiomaskOperationV1 | null = null;
  if (value.operation !== null) {
    const op = value.operation;
    if (!record(op) || op.kind !== 'remove' && op.kind !== 'equip' && op.kind !== 'recover' ||
      !finite(op.elapsed) || op.elapsed < 0 || typeof op.forced !== 'boolean' ||
      op.destination !== 'stowed' && op.destination !== 'ground') return null;
    const profile = biomaskLifecycleProfileV1(value.maskId);
    if (op.elapsed >= profile[op.kind].duration || op.ground !== undefined && !validPoint(op.ground) ||
      op.groundAngleV6 !== undefined && (op.kind !== 'recover' || !finite(op.groundAngleV6) || Math.abs(op.groundAngleV6) > Math.PI) ||
      op.fromStowed !== undefined && op.fromStowed !== true ||
      op.fromStowed === true && (op.kind !== 'remove' || op.destination !== 'ground' || op.elapsed < profile.remove.detach)) return null;
    if (op.kind === 'remove') {
      if (op.forced && value.condition !== 0 || op.destination === 'ground' && !validPoint(op.ground)) return null;
      const location = op.elapsed < profile.remove.detach ? 'worn'
        : op.elapsed < profile.remove.release ? 'stowed' : op.destination;
      if (value.location !== location) return null;
      if (value.location === 'ground' && validPoint(op.ground) && validPoint(value.ground) &&
        (value.ground.x !== op.ground.x || value.ground.y !== op.ground.y)) return null;
    } else {
      if (op.destination !== 'stowed' || op.forced) return null;
      if (op.kind === 'equip') {
        if (value.condition === 0 || op.ground !== undefined ||
          value.location !== (op.elapsed < profile.equip.seat ? 'stowed' : 'worn')) return null;
      } else {
        if (!validPoint(op.ground) || value.location !== (op.elapsed < profile.recover.pickup ? 'ground' : 'stowed')) return null;
        if (value.location === 'ground' && validPoint(value.ground) &&
          (value.ground.x !== op.ground.x || value.ground.y !== op.ground.y)) return null;
      }
    }
    operation = { kind: op.kind, elapsed: op.elapsed, destination: op.destination, forced: op.forced,
      ...(finite(op.groundAngleV6) ? { groundAngleV6: op.groundAngleV6 } : {}),
      ...(op.fromStowed === true ? { fromStowed: true } : {}),
      ...(validPoint(op.ground) ? { ground: { x: op.ground.x, y: op.ground.y } } : {}) };
  }
  if (operation && isBiomaskGroundMotionMovingV6(motion)) return null;
  if (operation?.kind === 'recover' && motion && (operation.groundAngleV6 ?? 0) !== motion.angle) return null;
  // A critically failed mask cannot be silently reloaded as a stable worn mask.
  if (value.condition === 0 && value.location === 'worn' && (!operation || operation.kind !== 'remove' || !operation.forced)) return null;
  return { version: 1, maskId: value.maskId, condition: value.condition, location: value.location,
    ground: validPoint(value.ground) ? { x: value.ground.x, y: value.ground.y } : null, operation,
    ...(motion ? { groundMotionV6: motion } : {}) };
}

export function biomaskWornV1(state: BiomaskLifecycleV1 | null | undefined): boolean {
  return state?.location === 'worn';
}
export function biomaskOnlineV1(state: BiomaskLifecycleV1 | null | undefined): boolean {
  if (!state || !biomaskWornV1(state) || state.condition <= 0) return false;
  const op = state.operation, profile = biomaskLifecycleProfileV1(state.maskId);
  if (op?.kind === 'remove') return op.elapsed < profile.remove.disconnect;
  if (op?.kind === 'equip') return op.elapsed >= profile.equip.boot;
  return true;
}
/** Shared archive boundary for the ordinary hunt, reserve and boarding
 * decoders. Undefined denotes an old checkpoint; null explicitly has no mask. */
export function isBiomaskRuntimeConsistentV1(value: unknown, online: unknown): boolean {
  if (typeof online !== 'boolean') return false;
  if (value === undefined) return true;
  if (value === null) return !online;
  const state = normalizeBiomaskLifecycleV1(value);
  return state !== null && biomaskOnlineV1(state) === online;
}
export function biomaskConditionLabelV1(state: BiomaskLifecycleV1 | null | undefined): string {
  if (!state) return 'Sans biomask';
  if (state.condition <= 0) return 'Biomask hors service';
  if (state.condition <= 25) return 'Biomask très endommagé';
  if (state.condition <= 60) return 'Biomask fissuré';
  if (state.condition < 100) return 'Biomask marqué';
  return 'Biomask intact';
}

export function commandBiomaskV1(state: BiomaskLifecycleV1, command: BiomaskCommandV1,
  context: BiomaskContextV1): BiomaskResultV1 {
  const blocked = contextReason(context);
  if (blocked) return result(state, [], blocked);
  if (state.operation) return result(state, [], 'busy');
  const type = command.type === 'toggle'
    ? state.location === 'worn' ? 'remove' : state.location === 'ground' ? 'recover' : 'equip' : command.type;
  const next = clone(state);
  if (type === 'recover') {
    const reason = recoveryReason(state, context);
    if (reason) return result(state, [], reason);
    next.operation = { kind: 'recover', elapsed: 0, destination: 'stowed', forced: false, ground: { ...state.ground! },
      ...(state.groundMotionV6 ? { groundAngleV6: state.groundMotionV6.angle } : {}) };
  } else if (type === 'equip') {
    if (state.location === 'ground') return result(state, [], 'not-carried');
    if (state.condition === 0) return result(state, [], 'broken');
    if (state.location === 'worn') return result(state, [], 'already-worn');
    next.operation = { kind: 'equip', elapsed: 0, destination: 'stowed', forced: false };
  } else {
    if (state.location === 'ground') return result(state, [], 'not-carried');
    if (type !== 'drop' && state.location === 'stowed') return result(state, [], 'already-stowed');
    const destination = type === 'drop' ? 'ground' : 'stowed';
    next.operation = { kind: 'remove', elapsed: state.location === 'stowed' ? biomaskLifecycleProfileV1(state.maskId).remove.detach : 0,
      destination, forced: state.condition === 0, ...(state.location === 'stowed' ? { fromStowed: true } : {}),
      ...(destination === 'ground' ? { ground: groundPoint(context) } : {}) };
  }
  return result(next);
}

/** A dodge/hit cannot reconnect a released cable, calibrate an interrupted
 * installation or snatch a ground item remotely. Completed transfers stay
 * completed; the one object settles at its last physically reached location. */
export function interruptBiomaskV1(state: BiomaskLifecycleV1, context: BiomaskContextV1): BiomaskResultV1 {
  const op = state.operation;
  if (!op) return result(state);
  if (!validCoordinate(context.x) || !validCoordinate(context.y) ||
    context.dropPosition !== undefined && !validPoint(context.dropPosition)) return result(state, [], 'invalid-position');
  const next = clone(state), profile = biomaskLifecycleProfileV1(state.maskId);
  const events: BiomaskEventV1[] = [{ type: 'interrupted', at: op.elapsed }];
  if (op.kind === 'remove') {
    if (op.forced && state.location !== 'ground') {
      const point = groundPoint(context);
      next.location = 'ground'; next.ground = point;
      if (state.location === 'worn') events.push({ type: 'detach', at: op.elapsed });
      events.push({ type: 'ground-impact', at: op.elapsed, ...point });
    } else if (op.elapsed >= profile.remove.disconnect && op.elapsed < profile.remove.release) {
      next.location = 'stowed'; next.ground = null;
      if (state.location === 'worn') events.push({ type: 'detach', at: op.elapsed });
      events.push({ type: 'stow', at: op.elapsed });
    }
  } else if (op.kind === 'equip' && op.elapsed < profile.equip.boot) {
    next.location = 'stowed'; next.ground = null;
    if (state.location === 'worn') events.push({ type: 'detach', at: op.elapsed });
    events.push({ type: 'stow', at: op.elapsed });
  }
  next.operation = null;
  if (next.location !== 'ground') delete next.groundMotionV6;
  return result(next, events);
}

export function stepBiomaskV1(state: BiomaskLifecycleV1, delta: number,
  context: BiomaskContextV1): BiomaskResultV1 {
  if (!finite(delta) || delta < 0) return result(state, [], 'invalid-clock');
  if (!state.operation || delta === 0) return result(state);
  const blocked = contextReason(context);
  if (blocked === 'invalid-position') return result(state, [], blocked);
  if (blocked) {
    // Failure cuts electronics immediately; wait for usable hands/appuis to
    // perform the forced gesture rather than reconnecting on the next tick.
    if (state.operation.forced && blocked !== 'unavailable') return result(state, [], blocked);
    return interruptBiomaskV1(state, context);
  }
  const previous = state.operation.elapsed, profile = biomaskLifecycleProfileV1(state.maskId);
  const next = clone(state), op = next.operation!;
  op.elapsed = Math.min(previous + delta, profile[op.kind].duration);
  const crosses = (marker: number) => previous < marker && op.elapsed >= marker;
  const events: BiomaskEventV1[] = [];
  if (op.kind === 'remove') {
    if (crosses(profile.remove.disconnect)) {
      events.push({ type: 'seal-release', at: profile.remove.disconnect });
      if (profile.hoses) events.push({ type: 'air-release', at: profile.remove.disconnect });
    }
    if (crosses(profile.remove.detach)) {
      next.location = 'stowed'; next.ground = null;
      events.push({ type: 'detach', at: profile.remove.detach });
    }
    if (crosses(profile.remove.release)) {
      next.location = op.destination;
      next.ground = op.destination === 'ground' ? { ...op.ground! } : null;
      events.push(next.ground ? { type: 'ground-impact', at: profile.remove.release, ...next.ground }
        : { type: 'stow', at: profile.remove.release });
    }
  } else if (op.kind === 'equip') {
    if (crosses(profile.equip.seat)) {
      next.location = 'worn';
      events.push({ type: 'attach', at: profile.equip.seat });
    }
    if (crosses(profile.equip.connect)) events.push({ type: 'connect', at: profile.equip.connect });
    if (crosses(profile.equip.boot)) events.push({ type: 'boot', at: profile.equip.boot });
  } else if (crosses(profile.recover.pickup)) {
    const reason = recoveryReason(state, context);
    if (reason) {
      const interrupted = interruptBiomaskV1(state, context);
      return result(interrupted.state, interrupted.events, reason);
    }
    next.location = 'stowed'; next.ground = null;
    events.push({ type: 'pickup', at: profile.recover.pickup, ...op.ground! });
  }
  if (op.elapsed >= profile[op.kind].duration) next.operation = null;
  if (next.location !== 'ground') delete next.groundMotionV6;
  return result(next, events);
}

/** Only an actual head hit against the physically worn item damages it.
 * Values are gameplay condition points, separate from player HP/armour. */
export function damageBiomaskV1(state: BiomaskLifecycleV1,
  damage: { amount: number; hit: 'head' | 'body' }, context: BiomaskContextV1): BiomaskResultV1 {
  if (!finite(damage.amount) || damage.amount < 0) return result(state, [], 'invalid-damage');
  if (damage.hit !== 'head') return result(state, [], 'not-head-hit');
  if (!biomaskWornV1(state)) return result(state, [], 'not-worn');
  if (!validCoordinate(context.x) || !validCoordinate(context.y) ||
    context.dropPosition !== undefined && !validPoint(context.dropPosition)) return result(state, [], 'invalid-position');
  if (damage.amount === 0 || state.condition === 0) return result(state);
  const next = clone(state), at = state.operation?.elapsed ?? 0;
  next.condition = Math.max(0, state.condition - damage.amount);
  const events: BiomaskEventV1[] = [{ type: 'impact', at }];
  if (next.condition === 0) {
    const profile = biomaskLifecycleProfileV1(state.maskId);
    // Preserve the release cursor on an already running removal. If an
    // installation has not connected the pipes yet, do not release fake gas.
    const elapsed = state.operation?.kind === 'remove' ? state.operation.elapsed
      : state.operation?.kind === 'equip' && state.operation.elapsed < profile.equip.connect ? profile.remove.disconnect : 0;
    next.operation = { kind: 'remove', elapsed, destination: 'ground', forced: true, ground: groundPoint(context) };
    events.push({ type: 'failure', at });
  }
  return result(next, events);
}

/** A confirmed physical contact against the deposited item. Amount is in
 * condition points, not health/armour damage. The caller supplies the identity
 * and ground position captured by its collision query, so a stale contact
 * cannot damage an item which has since been picked up or moved.
 *
 * Breaking an already detached item neither tears off another mask nor vents
 * disconnected hoses. A broken shell stays solid and recoverable; subsequent
 * positive impacts produce only their physical impact cue, never failure again.
 * A recovery gesture keeps its cursor: before pickup the item is on the ground,
 * after the transfer this API refuses the contact. */
export function damageGroundBiomaskV4(state: BiomaskLifecycleV1,
  damage: { amount: number; maskId: string; ground: BiomaskPointV1 }): BiomaskResultV1 {
  if (!finite(damage.amount) || damage.amount < 0) return result(state, [], 'invalid-damage');
  if (state.location !== 'ground' || !state.ground) return result(state, [], 'not-on-ground');
  if (damage.maskId !== state.maskId) return result(state, [], 'unavailable');
  if (!validPoint(damage.ground) || !validPoint(state.ground) ||
    damage.ground.x !== state.ground.x || damage.ground.y !== state.ground.y) return result(state, [], 'invalid-position');
  if (damage.amount === 0) return result(state);
  const at = state.operation?.elapsed ?? 0;
  const events: BiomaskEventV1[] = [{ type: 'ground-damage', at, ...state.ground }];
  if (state.condition === 0) return result(state, events);
  const next = clone(state);
  next.condition = Math.max(0, state.condition - damage.amount);
  if (next.condition === 0) events.push({ type: 'ground-failure', at, ...state.ground });
  return result(next, events);
}
