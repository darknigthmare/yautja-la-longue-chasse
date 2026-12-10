/**
 * Independent ground locomotion for the traversal companions.
 *
 * This revision is opt-in in the departure recording. Old command replays keep
 * their historical positions and outcomes. Trail points come from travelled
 * positions; turning on the spot never rotates a formation around the hunter.
 */
export interface CompanionPointV246 { x: number; y: number }
export interface CompanionTrailPointV246 extends CompanionPointV246 { distance: number }
export interface CompanionTrailV246 {
  points: CompanionTrailPointV246[];
  head: CompanionTrailPointV246;
}
export interface CompanionMotionV246 {
  vx: number; vy: number; heading: number; speed: number; distance: number;
  /** Progress along the actual ground trace, independent of the player's gaze. */
  trailDistance: number;
  anchor: CompanionPointV246;
  moving: boolean;
  blockedTicks: number;
  biteUntil?: number;
}
export interface MovingCompanionV246 extends CompanionPointV246 {
  kind: 'hound' | 'recruit';
  motionV246?: CompanionMotionV246;
}
export interface CompanionPoseV246 {
  heading: number; distance: number; speed: number; moving: boolean;
}

const EPS = .00001;
const TRAIL_SPACING = 12;
const MAX_TRAIL_POINTS = 384;
const distance = (a: CompanionPointV246, b: CompanionPointV246) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function createCompanionMotionV246(point: CompanionPointV246, heading = Math.PI / 2): CompanionMotionV246 {
  return { vx: 0, vy: 0, heading, speed: 0, distance: 0, trailDistance: 0,
    anchor: { x: point.x, y: point.y }, moving: false, blockedTicks: 0 };
}

export function createCompanionTrailV246(point: CompanionPointV246): CompanionTrailV246 {
  const head = { x: point.x, y: point.y, distance: 0 };
  return { points: [{ ...head }], head };
}

/** No wall clock, heading, or frame count enters this trace. The memory bound
 * changes which old point can be sought, never an actor's physical position. */
export function advanceCompanionTrailV246(previous: CompanionTrailV246, point: CompanionPointV246): CompanionTrailV246 {
  const travelled = distance(previous.head, point);
  if (travelled < EPS) return previous;
  const head = { x: point.x, y: point.y, distance: previous.head.distance + travelled };
  const tail = previous.points[previous.points.length - 1];
  const points = head.distance - tail.distance >= TRAIL_SPACING
    ? [...previous.points, head].slice(-MAX_TRAIL_POINTS) : previous.points;
  return { points, head };
}

function pointOnTrail(trail: CompanionTrailV246, progress: number): CompanionPointV246 {
  const points = trail.points;
  if (progress <= points[0].distance) return points[0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1], b = points[i] ?? trail.head;
    if (progress > b.distance) continue;
    const fraction = clamp((progress - a.distance) / Math.max(EPS, b.distance - a.distance), 0, 1);
    return { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
  }
  return trail.head;
}

/** Follow a bounded look-ahead on the travelled route. Seeking the nearest
 * player-relative offset would cut every corner and orbit a stationary player. */
export function companionFollowGoalV246(actor: MovingCompanionV246, trail: CompanionTrailV246, index: number): CompanionPointV246 {
  const motion = actor.motionV246 ?? (actor.motionV246 = createCompanionMotionV246(actor));
  const lag = 84 + 64 * index;
  if (trail.head.distance < lag) return motion.anchor;
  const allowed = trail.head.distance - lag;
  const minimum = trail.points[0].distance;
  let progress = Math.max(minimum, motion.trailDistance), nearest = Infinity;
  const searchFrom = progress - 16, searchUntil = Math.min(allowed, progress + 140);
  for (let i = 1; i <= trail.points.length; i++) {
    const a = trail.points[i - 1], b = trail.points[i] ?? trail.head;
    if (b.distance < searchFrom || a.distance > searchUntil) continue;
    const dx = b.x - a.x, dy = b.y - a.y, square = dx * dx + dy * dy;
    if (square < EPS) continue;
    const t = clamp(((actor.x - a.x) * dx + (actor.y - a.y) * dy) / square, 0, 1);
    const along = a.distance + (b.distance - a.distance) * t;
    if (along > allowed || along < motion.trailDistance) continue;
    const d = Math.hypot(actor.x - a.x - dx * t, actor.y - a.y - dy * t);
    if (d < nearest) { nearest = d; progress = along; }
  }
  motion.trailDistance = Math.max(motion.trailDistance, progress);
  return pointOnTrail(trail, Math.min(allowed, Math.max(minimum, motion.trailDistance) + 48));
}

/** The supplied mover is the scene's native collision/terrain authority. It may
 * refuse or slide the proposed step. Gait and facing use only the accepted move. */
export function stepCompanionMotionV246(actor: MovingCompanionV246, target: CompanionPointV246, options: {
  dt: number;
  leader: CompanionPointV246;
  pursuit?: boolean;
  move: (actor: CompanionPointV246, target: CompanionPointV246, maxStep: number, radius: number) => void;
}): CompanionPoseV246 {
  const motion = actor.motionV246 ?? (actor.motionV246 = createCompanionMotionV246(actor));
  const dt = clamp(Number.isFinite(options.dt) ? options.dt : 0, 0, 1 / 20);
  if (dt === 0) return companionPoseV246(actor);
  const hound = actor.kind === 'hound';
  const d = distance(actor, target), remaining = Math.max(0, d - (options.pursuit ? 6 : 12));
  const catchup = clamp((distance(actor, options.leader) - 260) / 420, 0, 1);
  const maximumSpeed = hound ? 220 + 200 * catchup : 175 + 140 * catchup;
  const acceleration = hound ? 650 : 480, braking = hound ? 950 : 720;
  // Hysteresis stops a settled companion making tiny corrections every frame.
  const shouldMove = remaining > (motion.moving ? .5 : 12);
  const desiredSpeed = shouldMove ? Math.min(maximumSpeed, Math.sqrt(2 * braking * remaining)) : 0;
  const desiredX = d > EPS ? (target.x - actor.x) / d * desiredSpeed : 0;
  const desiredY = d > EPS ? (target.y - actor.y) / d * desiredSpeed : 0;
  const changeX = desiredX - motion.vx, changeY = desiredY - motion.vy;
  const change = Math.hypot(changeX, changeY);
  const allowance = (desiredSpeed < motion.speed ? braking : acceleration) * dt;
  const fraction = change > EPS ? Math.min(1, allowance / change) : 0;
  const vx = motion.vx + changeX * fraction, vy = motion.vy + changeY * fraction;
  const proposed = Math.min(remaining, Math.hypot(vx, vy) * dt);
  const before = { x: actor.x, y: actor.y };
  if (proposed > EPS) options.move(actor, { x: actor.x + vx * dt, y: actor.y + vy * dt }, proposed, hound ? 8 : 10);
  const dx = actor.x - before.x, dy = actor.y - before.y, moved = Math.hypot(dx, dy);
  motion.vx = dx / dt; motion.vy = dy / dt;
  motion.speed = moved / dt;
  motion.distance += moved;
  motion.moving = motion.speed > 5;
  motion.blockedTicks = proposed > .05 && moved < .005 ? motion.blockedTicks + 1 : 0;
  if (moved > .01) {
    const heading = Math.atan2(dy, dx);
    const delta = Math.atan2(Math.sin(heading - motion.heading), Math.cos(heading - motion.heading));
    motion.heading += clamp(delta, -6.5 * dt, 6.5 * dt);
    motion.heading = Math.atan2(Math.sin(motion.heading), Math.cos(motion.heading));
  }
  return companionPoseV246(actor);
}

/** Legacy actors have no independent clock. A held pose is preferable to
 * falsely copying the player's footsteps and orientation into another body. */
export function companionPoseV246(actor: MovingCompanionV246): CompanionPoseV246 {
  const motion = actor.motionV246;
  return motion ? { heading: motion.heading, distance: motion.distance, speed: motion.speed, moving: motion.moving }
    : { heading: Math.PI / 2, distance: 0, speed: 0, moving: false };
}
