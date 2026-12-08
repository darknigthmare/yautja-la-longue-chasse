/**
 * Mission-local reconnaissance. Film/licensed identities are separate from our
 * balancing rules; none of these scouts owns an attack or deals damage.
 * Coordinates are world-space centres, positive y points down. Only simulation
 * time advances observations, resources and flight. A caller keeps one state
 * per owned model; changing equipment must not construct fresh reserves.
 */
export type HuntScoutKindV1 = "falconer-drone" | "witch-scout-drone-phg" | "clan-wing-scout-original";
export type HuntScoutPhaseV1 = "docked" | "deploying" | "following" | "holding" | "scouting" | "patrolling" | "returning" | "landed" | "damaged" | "spent";
export interface HuntScoutPointV1 { x: number; y: number }
export interface HuntScoutObstacleV1 extends HuntScoutPointV1 { width: number; height: number }
export interface HuntScoutTargetV1 extends HuntScoutPointV1 { id: string; alive: boolean }
export interface HuntScoutWorldV1 {
  owner: HuntScoutPointV1 & { facing: -1 | 1 };
  targets: readonly HuntScoutTargetV1[];
  obstacles: readonly HuntScoutObstacleV1[];
  groundY?: number;
  bounds?: { minX: number; maxX: number; minY: number; maxY: number };
  signalJammed?: boolean;
  ownerAlive?: boolean;
}
export interface HuntScoutProfileV1 {
  readonly id: HuntScoutKindV1;
  readonly label: string;
  readonly provenance: "film-and-licensed-design" | "official-game" | "original-game-design";
  readonly technology: boolean;
  readonly reusable: boolean;
  readonly confirmedCapabilities: readonly string[];
  readonly adaptation: string;
  readonly speed: number;
  readonly acceleration: number;
  readonly radius: number;
  readonly sensorRange: number;
  readonly linkRange: number;
  readonly pulseInterval: number;
  readonly observationLifetime: number;
  readonly enduranceSeconds: number;
  readonly returnThreshold: number;
  readonly maxHealth: number;
  readonly maxObservations: number;
}
export const HUNT_SCOUT_PROFILES_V1: Readonly<Record<HuntScoutKindV1, HuntScoutProfileV1>> = Object.freeze({
  "falconer-drone": Object.freeze({
    id: "falconer-drone", label: "Drone Falconer", provenance: "film-and-licensed-design", technology: true, reusable: true,
    confirmedCapabilities: Object.freeze(["reconnaissance", "dispositif mécanique non armé"]),
    adaptation: "Batterie, portée radio, ordres, rappel et relevés temporaires sont équilibrés pour La Longue Chasse.",
    speed: 250, acceleration: 900, radius: 9, sensorRange: 360, linkRange: 840,
    pulseInterval: 0.9, observationLifetime: 3, enduranceSeconds: 36, returnThreshold: 0.24, maxHealth: 35, maxObservations: 6,
  }),
  "witch-scout-drone-phg": Object.freeze({
    id: "witch-scout-drone-phg", label: "Drone de la Sorcière", provenance: "official-game", technology: true, reusable: false,
    confirmedCapabilities: Object.freeze(["jetable", "camouflage après déploiement", "impulsion de marquage temporaire"]),
    adaptation: "Deux charges par mission par défaut ; durées, ligne de vue, batterie et ordres sont des choix du jeu.",
    speed: 210, acceleration: 780, radius: 9, sensorRange: 250, linkRange: 700,
    pulseInterval: 1.4, observationLifetime: 3.2, enduranceSeconds: 14, returnThreshold: 0, maxHealth: 20, maxObservations: 8,
  }),
  "clan-wing-scout-original": Object.freeze({
    id: "clan-wing-scout-original", label: "Éclaireur ailé de clan", provenance: "original-game-design", technology: false, reusable: true,
    confirmedCapabilities: Object.freeze([]),
    adaptation: "Animal original, sans attribution canonique : observation visuelle, lien de dressage, fatigue et repos au perchoir.",
    speed: 235, acceleration: 650, radius: 12, sensorRange: 310, linkRange: 620,
    pulseInterval: 1.1, observationLifetime: 2.5, enduranceSeconds: 30, returnThreshold: 0.28, maxHealth: 55, maxObservations: 4,
  }),
});

export interface HuntScoutObservationV1 extends HuntScoutPointV1 {
  targetId: string;
  observedAt: number;
  expiresAt: number;
}
export interface HuntScoutStateV1 extends HuntScoutPointV1 {
  version: 1;
  kind: HuntScoutKindV1;
  phase: HuntScoutPhaseV1;
  deploymentSerial: number;
  facing: -1 | 1;
  velocityX: number;
  velocityY: number;
  /** Fraction of remaining battery or endurance. Technology never recharges in flight/dock. */
  resource: number;
  /** Cumulative endurance actually recovered by native perched simulation; absent in historical snapshots. */
  restedResourceV1?: number;
  health: number;
  /** Spare consumable units, spent once at accepted Witch deployment. Zero for reusable scouts. */
  charges: number;
  cloaked: boolean;
  elapsedSeconds: number;
  accumulatorSeconds: number;
  phaseSeconds: number;
  pulseRemainingSeconds: number;
  pulseVisualSeconds: number;
  linkLostSeconds: number;
  blockedSeconds: number;
  repathRemainingSeconds: number;
  goal: HuntScoutPointV1;
  patrolCenter: HuntScoutPointV1 | null;
  patrolSide: -1 | 1;
  route: HuntScoutPointV1[];
  /** Shared observations are immutable positions, not pointers into the enemy array. */
  observations: HuntScoutObservationV1[];
}
export type HuntScoutCommandV1 = { type: "deploy" | "recall" | "hold" | "follow" | "recover" }
  | { type: "scout" | "patrol"; point: HuntScoutPointV1 };
export type HuntScoutEventV1 =
  | { type: "deployed"; kind: HuntScoutKindV1; deploymentSerial: number }
  | { type: "pulse"; kind: HuntScoutKindV1; observations: HuntScoutObservationV1[] }
  | { type: "returned" | "link-lost" | "landed" | "spent" | "damaged"; kind: HuntScoutKindV1 };
export type HuntScoutRejectionV1 = "invalid-world" | "already-deployed" | "no-charges" | "needs-repair" | "exhausted" | "return-reserve" | "not-deployed" | "link-lost" | "deploying" | "blocked" | "too-far" | "invalid-order";
export interface HuntScoutCommandResultV1 {
  state: HuntScoutStateV1;
  accepted: boolean;
  reason: HuntScoutRejectionV1 | null;
  events: HuntScoutEventV1[];
}

const STEP = 1 / 60;
const EPS = 1e-8;
const REPATH_SECONDS = 0.6;
const RETURN_MARGIN_SECONDS = 1.2;
const MAX_COORDINATE = 1e7;
const PHASES: readonly HuntScoutPhaseV1[] = ["docked", "deploying", "following", "holding", "scouting", "patrolling", "returning", "landed", "damaged", "spent"];
const flying = (phase: HuntScoutPhaseV1) => ["deploying", "following", "holding", "scouting", "patrolling", "returning"].includes(phase);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const point = (value: unknown): value is HuntScoutPointV1 => record(value) && finite(value.x) && finite(value.y) && Math.abs(value.x) <= MAX_COORDINATE && Math.abs(value.y) <= MAX_COORDINATE;
const count = (value: unknown, maximum: number) => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= maximum;
const numberBetween = (value: unknown, min: number, max: number): value is number => finite(value) && value >= min && value <= max;
const distance = (a: HuntScoutPointV1, b: HuntScoutPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const validId = (id: unknown): id is string => typeof id === "string" && id.length > 0 && id.length <= 160 && !/[\u0000-\u001f]/.test(id);
const copyPoint = (value: HuntScoutPointV1): HuntScoutPointV1 => ({ x: value.x, y: value.y });

export function isHuntScoutKindV1(value: unknown): value is HuntScoutKindV1 {
  return typeof value === "string" && Object.hasOwn(HUNT_SCOUT_PROFILES_V1, value);
}

/** Fail closed on restore; never recreate a fresh charged scout from malformed state. */
export function isHuntScoutSnapshotV1(raw: unknown): raw is HuntScoutStateV1 {
  if (!record(raw) || raw.version !== 1 || !isHuntScoutKindV1(raw.kind) || !PHASES.includes(raw.phase as HuntScoutPhaseV1) || !point(raw)) return false;
  const profile = HUNT_SCOUT_PROFILES_V1[raw.kind];
  if(raw.restedResourceV1!==undefined&&(!numberBetween(raw.restedResourceV1,0,Number(raw.elapsedSeconds)/18+EPS)||profile.technology&&raw.restedResourceV1!==0))return false;
  if (!count(raw.deploymentSerial, 1_000_000) || ![-1, 1].includes(raw.facing as number) || ![-1, 1].includes(raw.patrolSide as number) ||
    !numberBetween(raw.velocityX, -1000, 1000) || !numberBetween(raw.velocityY, -1000, 1000) || !numberBetween(raw.resource, 0, 1) ||
    !numberBetween(raw.health, 0, profile.maxHealth) || !count(raw.charges, 6) || (profile.reusable && raw.charges !== 0) ||
    typeof raw.cloaked !== "boolean" || (raw.cloaked && (raw.kind !== "witch-scout-drone-phg" || !flying(raw.phase as HuntScoutPhaseV1) || raw.phase === "deploying")) ||
    !numberBetween(raw.elapsedSeconds, 0, 1e8) || !numberBetween(raw.accumulatorSeconds, 0, STEP + EPS) ||
    !numberBetween(raw.phaseSeconds, 0, 1e8) || !numberBetween(raw.pulseRemainingSeconds, 0, profile.pulseInterval) ||
    !numberBetween(raw.pulseVisualSeconds, 0, 0.3) || !numberBetween(raw.linkLostSeconds, 0, 1e8) ||
    !numberBetween(raw.blockedSeconds, 0, 10) || !numberBetween(raw.repathRemainingSeconds, 0, 0.6) ||
    !point(raw.goal) || raw.patrolCenter !== null && !point(raw.patrolCenter) || !Array.isArray(raw.route) || raw.route.length > 66 || !raw.route.every(point) ||
    !Array.isArray(raw.observations) || raw.observations.length > profile.maxObservations) return false;
  if (flying(raw.phase as HuntScoutPhaseV1) && (raw.health <= 0 || raw.deploymentSerial === 0)) return false;
  if (raw.phase === "damaged" && raw.health !== 0) return false;
  const seen = new Set<string>();
  for (const observation of raw.observations) {
    if (!point(observation) || !record(observation) || !validId(observation.targetId) || seen.has(observation.targetId) ||
      !numberBetween(observation.observedAt, 0, raw.elapsedSeconds + EPS) || !finite(observation.expiresAt) ||
      observation.expiresAt <= raw.elapsedSeconds || Math.abs(observation.expiresAt - observation.observedAt - profile.observationLifetime) > 1e-6) return false;
    seen.add(observation.targetId);
  }
  return true;
}

export function cloneHuntScoutV1(state: HuntScoutStateV1): HuntScoutStateV1 {
  return { ...state, goal: copyPoint(state.goal), patrolCenter: state.patrolCenter ? copyPoint(state.patrolCenter) : null,
    route: state.route.map(copyPoint), observations: state.observations.map(observation => ({ ...observation })) };
}
export function restoreHuntScoutV1(raw: unknown): HuntScoutStateV1 | null {
  return isHuntScoutSnapshotV1(raw) ? cloneHuntScoutV1(raw) : null;
}

export function createHuntScoutV1(kind: HuntScoutKindV1, owner: HuntScoutWorldV1["owner"], options: { charges?: number } = {}): HuntScoutStateV1 {
  if (!isHuntScoutKindV1(kind) || !point(owner) || ![-1, 1].includes(owner.facing)) throw new TypeError("Invalid scout identity or owner anchor");
  const profile = HUNT_SCOUT_PROFILES_V1[kind];
  return { version: 1, kind, phase: "docked", deploymentSerial: 0, x: owner.x, y: owner.y, facing: owner.facing,
    velocityX: 0, velocityY: 0, resource: 1, restedResourceV1: 0, health: profile.maxHealth,
    charges: profile.reusable ? 0 : count(options.charges, 6) ? options.charges! : 2,
    cloaked: false, elapsedSeconds: 0, accumulatorSeconds: 0, phaseSeconds: 0, pulseRemainingSeconds: 0,
    pulseVisualSeconds: 0, linkLostSeconds: 0, blockedSeconds: 0, repathRemainingSeconds: 0,
    goal: copyPoint(owner), patrolCenter: null, patrolSide: 1, route: [], observations: [] };
}

function validWorld(world: HuntScoutWorldV1): boolean {
  return point(world.owner) && [-1, 1].includes(world.owner.facing) && Array.isArray(world.targets) && Array.isArray(world.obstacles) &&
    world.obstacles.every(rect => point(rect) && "width" in rect && "height" in rect && numberBetween(rect.width, 0.01, MAX_COORDINATE) && numberBetween(rect.height, 0.01, MAX_COORDINATE)) &&
    (world.groundY === undefined || numberBetween(world.groundY, -MAX_COORDINATE, MAX_COORDINATE)) &&
    (world.bounds === undefined || numberBetween(world.bounds.minX, -MAX_COORDINATE, MAX_COORDINATE) && numberBetween(world.bounds.maxX, world.bounds.minX + 30, MAX_COORDINATE) &&
      numberBetween(world.bounds.minY, -MAX_COORDINATE, MAX_COORDINATE) && numberBetween(world.bounds.maxY, world.bounds.minY + 30, MAX_COORDINATE));
}
function boundedPoint(p: HuntScoutPointV1, world: HuntScoutWorldV1, radius: number): HuntScoutPointV1 {
  const b = world.bounds;
  return b ? { x: clamp(p.x, b.minX + radius, b.maxX - radius), y: clamp(p.y, b.minY + radius, b.maxY - radius) } : copyPoint(p);
}
function inObstacle(p: HuntScoutPointV1, rect: HuntScoutObstacleV1, radius = 0): boolean {
  return p.x > rect.x - radius + EPS && p.x < rect.x + rect.width + radius - EPS &&
    p.y > rect.y - radius + EPS && p.y < rect.y + rect.height + radius - EPS;
}
function segmentBlocked(a: HuntScoutPointV1, b: HuntScoutPointV1, rect: HuntScoutObstacleV1, radius = 0): boolean {
  const minX = rect.x - radius + EPS, maxX = rect.x + rect.width + radius - EPS;
  const minY = rect.y - radius + EPS, maxY = rect.y + rect.height + radius - EPS;
  let low = 0, high = 1;
  for (const [start, change, min, max] of [[a.x, b.x - a.x, minX, maxX], [a.y, b.y - a.y, minY, maxY]]) {
    if (Math.abs(change) < EPS) { if (start < min || start > max) return false; }
    else {
      const first = (min - start) / change, last = (max - start) / change;
      low = Math.max(low, Math.min(first, last)); high = Math.min(high, Math.max(first, last));
      if (low > high) return false;
    }
  }
  return high > EPS && low < 1 - EPS;
}
export function huntScoutLineOfSightV1(from: HuntScoutPointV1, to: HuntScoutPointV1, obstacles: readonly HuntScoutObstacleV1[]): boolean {
  return point(from) && point(to) && !obstacles.some(rect => segmentBlocked(from, to, rect));
}
export function huntScoutHasLinkV1(state: HuntScoutStateV1, world: HuntScoutWorldV1): boolean {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  return world.ownerAlive !== false && (!profile.technology || !world.signalJammed) && distance(state, world.owner) <= profile.linkRange;
}

/** Bounded local visibility graph. Collision checks always include ALL obstacles.
 * At most 16 nearby obstacles contribute routing corners; no safe route means
 * waiting/return/landing, never phasing through a dense map or teleporting home.
 */
export function planHuntScoutRouteV1(from: HuntScoutPointV1, to: HuntScoutPointV1, world: HuntScoutWorldV1, radius: number): HuntScoutPointV1[] | null {
  const clear = (a: HuntScoutPointV1, b: HuntScoutPointV1) => !world.obstacles.some(rect => segmentBlocked(a, b, rect, radius));
  if (world.obstacles.some(rect => inObstacle(from, rect, radius) || inObstacle(to, rect, radius))) return null;
  if (clear(from, to)) return [copyPoint(to)];
  const candidates = [...world.obstacles].sort((a, b) => distance(from, { x: a.x + a.width / 2, y: a.y + a.height / 2 }) - distance(from, { x: b.x + b.width / 2, y: b.y + b.height / 2 })).slice(0, 16);
  const nodes: HuntScoutPointV1[] = [copyPoint(from), copyPoint(to)];
  for (const rect of candidates) for (const x of [rect.x - radius - 1, rect.x + rect.width + radius + 1]) for (const y of [rect.y - radius - 1, rect.y + rect.height + radius + 1]) {
    const p = { x, y }, bounded = boundedPoint(p, world, radius);
    if (distance(p, bounded) < EPS && !world.obstacles.some(obstacle => inObstacle(p, obstacle, radius))) nodes.push(p);
  }
  const costs = nodes.map(() => Infinity), previous = nodes.map(() => -1), visited = new Set<number>(); costs[0] = 0;
  for (let step = 0; step < nodes.length; step++) {
    let current = -1;
    for (let index = 0; index < nodes.length; index++) if (!visited.has(index) && (current < 0 || costs[index] < costs[current])) current = index;
    if (current < 0 || !Number.isFinite(costs[current])) return null;
    if (current === 1) {
      const route: HuntScoutPointV1[] = []; let at = 1;
      while (at !== 0 && at >= 0) { route.unshift(copyPoint(nodes[at])); at = previous[at]; }
      return route;
    }
    visited.add(current);
    for (let next = 0; next < nodes.length; next++) if (!visited.has(next) && clear(nodes[current], nodes[next])) {
      const cost = costs[current] + distance(nodes[current], nodes[next]);
      if (cost < costs[next]) { costs[next] = cost; previous[next] = current; }
    }
  }
  return null;
}

/** A read-only order preview. All coordinates and routes are copies; neither a
 * preview nor a refusal spends battery, stock, time or a deployment serial.
 * Patrol estimates include one sweep through both ends, then a safe return for
 * reusable scouts. A disposable Witch needs only the sweep and a report pulse.
 * This is a conservative planning budget, not a promise about moving terrain
 * or a bearer who subsequently runs away. No V4 data enters V1 checkpoints.
 */
export interface HuntScoutOrderPreviewV4 {
  accepted: boolean;
  reason: HuntScoutRejectionV1 | null;
  point: HuntScoutPointV1 | null;
  route: HuntScoutPointV1[];
  returnRoute: HuntScoutPointV1[];
  patrolPoints: HuntScoutPointV1[];
  outboundSeconds: number | null;
  returnSeconds: number | null;
  requiredResource: number | null;
}
export type HuntScoutPointCommandV4 = Extract<HuntScoutCommandV1, { type: "scout" | "patrol" }>;

/** Budget acceleration and braking at every corner, plus the time needed to
 * reverse an existing velocity. A straight-line distance alone misses both
 * long obstacle detours and the cost of a sharply changed order.
 */
function travelSecondsV4(from: HuntScoutPointV1, route: readonly HuntScoutPointV1[], profile: HuntScoutProfileV1): number {
  let seconds = 0, previous = from;
  for (const next of route) {
    const length = distance(previous, next);
    if (length > EPS) seconds += length <= profile.speed * profile.speed / profile.acceleration
      ? 2 * Math.sqrt(length / profile.acceleration)
      : length / profile.speed + profile.speed / profile.acceleration;
    previous = next;
  }
  return seconds + (seconds > 0 ? 2 * profile.speed / profile.acceleration : 0);
}
function orderRejectionV4(state: HuntScoutStateV1, world: HuntScoutWorldV1): HuntScoutRejectionV1 | null {
  if (!validWorld(world) || world.ownerAlive === false) return "invalid-world";
  if (!flying(state.phase)) return "not-deployed";
  if (!huntScoutHasLinkV1(state, world)) return "link-lost";
  if (state.phase === "deploying") return "deploying";
  return state.resource <= HUNT_SCOUT_PROFILES_V1[state.kind].returnThreshold ? "exhausted" : null;
}
function planOrderV4(state: HuntScoutStateV1, command: HuntScoutPointCommandV4, world: HuntScoutWorldV1): HuntScoutOrderPreviewV4 {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  const preview: HuntScoutOrderPreviewV4 = { accepted: false, reason: null, point: null, route: [], returnRoute: [],
    patrolPoints: [], outboundSeconds: null, returnSeconds: null, requiredResource: null };
  const reject = (reason: HuntScoutRejectionV1) => ({ ...preview, accepted: false, reason });
  if (!point(command.point)) return reject("invalid-order");
  const goal = boundedPoint(command.point, world, profile.radius);
  preview.point = goal;
  preview.patrolPoints = command.type === "patrol" ? [-1, 1].map(side =>
    boundedPoint({ x: goal.x + side * 70, y: goal.y }, world, profile.radius)) : [];
  const stops = [goal, ...preview.patrolPoints];
  if (stops.some(stop => distance(stop, world.owner) > profile.linkRange - 40)) return reject("too-far");
  let previous: HuntScoutPointV1 = state, outboundSeconds = 0, returnSeconds = 0, requiredSeconds = 0;
  for (const [index, stop] of stops.entries()) {
    const route = planHuntScoutRouteV1(previous, stop, world, profile.radius);
    if (!route) return reject("blocked");
    if (index === 0) preview.route = route;
    // The link disk is convex: if all route vertices fit, the straight flight
    // legs fit too. A nearby destination can still require an out-of-link
    // detour, which would otherwise abort the supposedly accepted order.
    if (route.some(waypoint => distance(waypoint, world.owner) > profile.linkRange - 40)) return reject("too-far");
    outboundSeconds += travelSecondsV4(previous, route, profile);
    let returnReserveSeconds = 0;
    if (profile.reusable) {
      const returnRoute = planHuntScoutRouteV1(stop, boundedPoint(world.owner, world, profile.radius), world, profile.radius);
      if (!returnRoute) return reject("blocked");
      const duration = travelSecondsV4(stop, returnRoute, profile);
      if (duration >= returnSeconds) { returnSeconds = duration; preview.returnRoute = returnRoute; }
      returnReserveSeconds = Math.max(profile.returnThreshold * profile.enduranceSeconds, duration + RETURN_MARGIN_SECONDS);
    }
    requiredSeconds = Math.max(requiredSeconds, outboundSeconds + profile.pulseInterval + returnReserveSeconds);
    previous = stop;
  }
  preview.outboundSeconds = outboundSeconds;
  preview.returnSeconds = returnSeconds;
  preview.requiredResource = requiredSeconds / profile.enduranceSeconds;
  if (state.resource + EPS < preview.requiredResource) return reject("return-reserve");
  return { ...preview, accepted: true };
}
export function previewHuntScoutOrderV4(state: HuntScoutStateV1, command: HuntScoutPointCommandV4,
  world: HuntScoutWorldV1): HuntScoutOrderPreviewV4 {
  const reason = orderRejectionV4(state, world);
  if (reason) return { accepted: false, reason, point: null, route: [], returnRoute: [], patrolPoints: [],
    outboundSeconds: null, returnSeconds: null, requiredResource: null };
  return planOrderV4(state, command, world);
}

function assignFlightGoalV4(state: HuntScoutStateV1, goal: HuntScoutPointV1, route: HuntScoutPointV1[] = []): void {
  state.goal = copyPoint(goal); state.route = route.map(copyPoint);
  state.repathRemainingSeconds = route.length ? REPATH_SECONDS : 0; state.blockedSeconds = 0;
}

function setPhase(state: HuntScoutStateV1, phase: HuntScoutPhaseV1): void {
  if (state.phase !== phase) { state.phase = phase; state.phaseSeconds = 0; state.repathRemainingSeconds = 0; state.route = []; state.blockedSeconds = 0; }
  if (!flying(phase) || phase === "deploying") state.cloaked = false;
}
function followGoal(state: HuntScoutStateV1, world: HuntScoutWorldV1): HuntScoutPointV1 {
  return boundedPoint({ x: world.owner.x + world.owner.facing * 125, y: world.owner.y - 72 }, world, HUNT_SCOUT_PROFILES_V1[state.kind].radius);
}
export function commandHuntScoutV1(raw: HuntScoutStateV1, command: HuntScoutCommandV1, world: HuntScoutWorldV1): HuntScoutCommandResultV1 {
  const state = cloneHuntScoutV1(raw), profile = HUNT_SCOUT_PROFILES_V1[state.kind], events: HuntScoutEventV1[] = [];
  const reject = (reason: HuntScoutRejectionV1): HuntScoutCommandResultV1 => ({ state: cloneHuntScoutV1(raw), accepted: false, reason, events: [] });
  if (!validWorld(world) || world.ownerAlive === false) return reject("invalid-world");
  if (command.type === "deploy") {
    if (state.phase !== "docked" && !(state.phase === "spent" && !profile.reusable)) return reject("already-deployed");
    if (!profile.reusable && state.charges === 0) return reject("no-charges");
    if (profile.reusable && state.health <= 0) return reject("needs-repair");
    if (profile.reusable && state.resource < profile.returnThreshold + 0.1) return reject("exhausted");
    const goal = followGoal(state, world);
    const launch = planOrderV4({ ...state, x: world.owner.x, y: world.owner.y, resource: profile.reusable ? state.resource : 1 },
      { type: "scout", point: goal }, world);
    if (!launch.accepted) return reject(launch.reason!);
    if (!profile.reusable) { state.charges--; state.resource = 1; state.health = profile.maxHealth; }
    state.x = world.owner.x; state.y = world.owner.y; state.velocityX = 0; state.velocityY = 0; state.facing = world.owner.facing;
    state.deploymentSerial++; state.patrolCenter = null; state.linkLostSeconds = 0;
    state.pulseRemainingSeconds = 0.35; setPhase(state, "deploying");
    assignFlightGoalV4(state, goal, launch.route);
    events.push({ type: "deployed", kind: state.kind, deploymentSerial: state.deploymentSerial });
  } else if (command.type === "recover") {
    if (!["landed", "damaged"].includes(state.phase)) return reject("not-deployed");
    if (distance(state, world.owner) > 52 || !huntScoutLineOfSightV1(state, world.owner, world.obstacles)) return reject("too-far");
    if (!profile.reusable) { setPhase(state, "spent"); events.push({ type: "spent", kind: state.kind }); }
    else { setPhase(state, "docked"); state.x = world.owner.x; state.y = world.owner.y; events.push({ type: "returned", kind: state.kind }); }
    state.velocityX = 0; state.velocityY = 0;
  } else {
    if (!flying(state.phase)) return reject("not-deployed");
    if (!huntScoutHasLinkV1(state, world)) return reject("link-lost");
    if (command.type === "recall") {
      if (!profile.reusable) { setPhase(state, "spent"); state.velocityX = 0; state.velocityY = 0; events.push({ type: "spent", kind: state.kind }); }
      else { setPhase(state, "returning"); assignFlightGoalV4(state, boundedPoint(world.owner, world, profile.radius)); }
    } else {
      if (state.phase === "deploying") return reject("deploying");
      if (state.resource <= profile.returnThreshold) return reject("exhausted");
      if (command.type === "hold") {
        setPhase(state, "holding"); assignFlightGoalV4(state, state); state.patrolCenter = null; state.velocityX = 0; state.velocityY = 0;
      } else if (command.type === "follow") {
        const goal = followGoal(state, world), plan = planOrderV4(state, { type: "scout", point: goal }, world);
        if (!plan.accepted) return reject(plan.reason!);
        setPhase(state, "following"); assignFlightGoalV4(state, goal, plan.route); state.patrolCenter = null;
      }
      else if (command.type === "scout" || command.type === "patrol") {
        const plan = previewHuntScoutOrderV4(state, command, world);
        if (!plan.accepted) return reject(plan.reason!);
        const goal = plan.point!;
        setPhase(state, command.type === "scout" ? "scouting" : "patrolling");
        assignFlightGoalV4(state, goal, plan.route); state.patrolCenter = command.type === "patrol" ? copyPoint(goal) : null;
        if (command.type === "patrol") state.patrolSide = 1;
      } else return reject("invalid-order");
    }
  }
  return { state, accepted: true, reason: null, events };
}

function observe(state: HuntScoutStateV1, world: HuntScoutWorldV1, events: HuntScoutEventV1[]): void {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  if (state.phase === "deploying" || state.phase === "returning" || !flying(state.phase) || !huntScoutHasLinkV1(state, world) || state.pulseRemainingSeconds > EPS) return;
  state.pulseRemainingSeconds = profile.pulseInterval; state.pulseVisualSeconds = 0.3;
  const seen = new Set<string>();
  const visible = world.targets.filter(target => {
    if (!validId(target.id) || !point(target) || !target.alive || seen.has(target.id)) return false;
    seen.add(target.id);
    return distance(state, target) <= profile.sensorRange && huntScoutLineOfSightV1(state, target, world.obstacles);
  }).sort((a, b) => distance(state, a) - distance(state, b) || a.id.localeCompare(b.id)).slice(0, profile.maxObservations);
  const refreshed = visible.map(target => ({ targetId: target.id, x: target.x, y: target.y,
    observedAt: state.elapsedSeconds, expiresAt: state.elapsedSeconds + profile.observationLifetime }));
  const newIds = new Set(refreshed.map(observation => observation.targetId));
  state.observations = [...refreshed, ...state.observations.filter(observation => !newIds.has(observation.targetId))].slice(0, profile.maxObservations);
  events.push({ type: "pulse", kind: state.kind, observations: refreshed.map(observation => ({ ...observation })) });
}
function land(state: HuntScoutStateV1, events: HuntScoutEventV1[]): void {
  setPhase(state, "landed"); state.velocityX = 0; state.velocityY = 0; events.push({ type: "landed", kind: state.kind });
}
function fall(state: HuntScoutStateV1, world: HuntScoutWorldV1): void {
  const radius = HUNT_SCOUT_PROFILES_V1[state.kind].radius;
  const floor = Math.min(world.groundY ?? world.owner.y + 48, world.bounds?.maxY ?? Infinity) - radius;
  state.velocityX = 0; state.velocityY = Math.min(350, state.velocityY + 680 * STEP);
  const next = { x: state.x, y: Math.min(floor, state.y + state.velocityY * STEP) };
  for (const rect of world.obstacles) if (state.x > rect.x - radius && state.x < rect.x + rect.width + radius &&
    state.y <= rect.y - radius + EPS && next.y >= rect.y - radius) next.y = Math.min(next.y, rect.y - radius);
  if (next.y <= state.y + EPS || next.y >= floor - EPS) state.velocityY = 0;
  state.y = Math.max(state.y, next.y);
}
function move(state: HuntScoutStateV1, world: HuntScoutWorldV1): boolean {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  if (state.repathRemainingSeconds <= EPS) {
    state.route = planHuntScoutRouteV1(state, state.goal, world, profile.radius) ?? [];
    state.repathRemainingSeconds = REPATH_SECONDS;
  }
  while (state.route.length > 1 && distance(state, state.route[0]) < 4) state.route.shift();
  const target = state.route[0];
  if (!target) { state.velocityX = 0; state.velocityY = 0; state.blockedSeconds = Math.min(10, state.blockedSeconds + STEP); return false; }
  const length = distance(state, target), speed = Math.min(profile.speed, Math.sqrt(2 * profile.acceleration * length));
  const desiredX = length > EPS ? (target.x - state.x) / length * speed : 0;
  const desiredY = length > EPS ? (target.y - state.y) / length * speed : 0;
  const difference = Math.hypot(desiredX - state.velocityX, desiredY - state.velocityY);
  const blend = difference > EPS ? Math.min(1, profile.acceleration * STEP / difference) : 1;
  state.velocityX += (desiredX - state.velocityX) * blend; state.velocityY += (desiredY - state.velocityY) * blend;
  const travel = Math.hypot(state.velocityX, state.velocityY) * STEP;
  const factor = travel > length && travel > EPS ? length / travel : 1;
  const next = boundedPoint({ x: state.x + state.velocityX * STEP * factor, y: state.y + state.velocityY * STEP * factor }, world, profile.radius);
  if (world.obstacles.some(rect => segmentBlocked(state, next, rect, profile.radius))) {
    state.velocityX = 0; state.velocityY = 0; state.repathRemainingSeconds = 0; state.route = [];
    state.blockedSeconds = Math.min(10, state.blockedSeconds + STEP); return false;
  }
  if (Math.abs(next.x - state.x) > 0.02) state.facing = next.x < state.x ? -1 : 1;
  state.x = next.x; state.y = next.y; state.blockedSeconds = 0;
  return distance(state, state.goal) <= 5;
}
function tickStep(state: HuntScoutStateV1, world: HuntScoutWorldV1, events: HuntScoutEventV1[]): void {
  const profile = HUNT_SCOUT_PROFILES_V1[state.kind];
  state.elapsedSeconds += STEP; state.phaseSeconds += STEP;
  state.pulseRemainingSeconds = Math.max(0, state.pulseRemainingSeconds - STEP);
  state.pulseVisualSeconds = Math.max(0, state.pulseVisualSeconds - STEP);
  state.repathRemainingSeconds = Math.max(0, state.repathRemainingSeconds - STEP);
  state.observations = state.observations.filter(observation => observation.expiresAt > state.elapsedSeconds);
  if (state.phase === "docked") {
    state.x = world.owner.x; state.y = world.owner.y; state.goal = copyPoint(world.owner); state.facing = world.owner.facing;
    state.velocityX = 0; state.velocityY = 0;
    if (!profile.technology && state.health > 0) {
      const recovered=Math.min(1-state.resource,STEP/18);
      state.resource+=recovered;state.restedResourceV1=(state.restedResourceV1??0)+recovered;
    }
    return;
  }
  if (state.phase === "landed" || state.phase === "damaged") { fall(state, world); return; }
  if (state.phase === "spent") return;
  if (world.ownerAlive === false) { land(state, events); return; }
  state.resource = Math.max(0, state.resource - STEP / profile.enduranceSeconds);
  if (state.resource <= EPS) {
    if (profile.reusable) land(state, events);
    else { setPhase(state, "spent"); state.velocityX = 0; state.velocityY = 0; events.push({ type: "spent", kind: state.kind }); }
    return;
  }
  const linked = huntScoutHasLinkV1(state, world), previousLost = state.linkLostSeconds;
  state.linkLostSeconds = linked ? 0 : state.linkLostSeconds + STEP;
  if (!linked && previousLost === 0) events.push({ type: "link-lost", kind: state.kind });
  if (profile.reusable && state.phase !== "returning") {
    let returnRoute: HuntScoutPointV1[] | null = null;
    let returnRequired = state.resource <= profile.returnThreshold || state.linkLostSeconds >= 0.75;
    // Re-evaluate the *physical* route at the same bounded cadence as flight
    // planning. The margin covers the next check and the initial reversal.
    if (!returnRequired && state.repathRemainingSeconds <= EPS) {
      returnRoute = planHuntScoutRouteV1(state, boundedPoint(world.owner, world, profile.radius), world, profile.radius);
      returnRequired = !returnRoute || state.resource * profile.enduranceSeconds <=
        travelSecondsV4(state, returnRoute, profile) + RETURN_MARGIN_SECONDS;
    }
    if (returnRequired) {
      setPhase(state, "returning");
      assignFlightGoalV4(state, boundedPoint(world.owner, world, profile.radius), returnRoute ?? []);
    }
  }
  if (!profile.reusable && state.linkLostSeconds >= 2) { setPhase(state, "spent"); state.velocityX = 0; state.velocityY = 0; events.push({ type: "spent", kind: state.kind }); return; }
  if (state.phase === "following") state.goal = followGoal(state, world);
  if (state.phase === "returning") state.goal = boundedPoint(world.owner, world, profile.radius);
  const reached = move(state, world);
  if (state.phase === "deploying" && reached) {
    setPhase(state, profile.reusable ? "following" : "holding"); state.cloaked = !profile.reusable;
  } else if (state.phase === "returning" && distance(state, world.owner) < 14 && huntScoutLineOfSightV1(state, world.owner, world.obstacles)) {
    setPhase(state, "docked"); state.x = world.owner.x; state.y = world.owner.y; state.velocityX = 0; state.velocityY = 0;
    events.push({ type: "returned", kind: state.kind });
  } else if (state.phase === "scouting" && reached) setPhase(state, "holding");
  else if (state.phase === "patrolling" && reached && state.patrolCenter) {
    state.patrolSide = state.patrolSide === 1 ? -1 : 1;
    state.goal = boundedPoint({ x: state.patrolCenter.x + state.patrolSide * 70, y: state.patrolCenter.y }, world, profile.radius);
    state.repathRemainingSeconds = 0;
  }
  if (state.blockedSeconds >= 3 && state.phase !== "returning") {
    if (profile.reusable) setPhase(state, "returning"); else land(state, events);
  } else if (state.blockedSeconds >= 6 && state.phase === "returning") land(state, events);
  observe(state, world, events);
}

/** Each call consumes at most 0.25 simulation seconds. Long suspension is not
 * treated as off-screen flight, scanning or battery drain. Pause uses delta=0.
 */
export function tickHuntScoutV1(raw: HuntScoutStateV1, deltaSeconds: number, world: HuntScoutWorldV1): { state: HuntScoutStateV1; events: HuntScoutEventV1[] } {
  const state = cloneHuntScoutV1(raw), events: HuntScoutEventV1[] = [];
  if (!finite(deltaSeconds) || deltaSeconds <= 0 || !validWorld(world)) return { state, events };
  state.accumulatorSeconds += Math.min(0.25, deltaSeconds);
  for (let step = 0; step < 15 && state.accumulatorSeconds + EPS >= STEP; step++) {
    state.accumulatorSeconds = Math.max(0, state.accumulatorSeconds - STEP); tickStep(state, world, events);
  }
  return { state, events };
}
/** Called only after a real enemy contact/projectile hit; no outgoing damage exists. */
export function damageHuntScoutV1(raw: HuntScoutStateV1, damage: number): { state: HuntScoutStateV1; events: HuntScoutEventV1[] } {
  const state = cloneHuntScoutV1(raw), events: HuntScoutEventV1[] = [];
  if (!finite(damage) || damage <= 0 || ["docked", "damaged", "spent"].includes(state.phase)) return { state, events };
  state.health = Math.max(0, state.health - damage);
  if (state.health === 0) { setPhase(state, "damaged"); state.velocityX = 0; state.velocityY = 0; events.push({ type: "damaged", kind: state.kind }); }
  return { state, events };
}

export function huntScoutCommandMessageV1(reason: HuntScoutRejectionV1 | null): string {
  const messages: Record<HuntScoutRejectionV1, string> = {
    "invalid-world": "Ordre indisponible dans cette situation.", "already-deployed": "Cet éclaireur est déjà déployé.",
    "no-charges": "Aucun drone jetable en réserve.", "needs-repair": "Réparation ou soins nécessaires avant un nouveau départ.",
    exhausted: "Réserve insuffisante pour ce départ ; seul l’animal récupère au repos pendant la chasse.",
    "return-reserve": "Réserve insuffisante pour terminer cet ordre en sécurité, retour compris pour un éclaireur réutilisable.",
    "not-deployed": "Aucun éclaireur déployé pour cet ordre.",
    "link-lost": "Liaison perdue : retour autonome ou attente de reconnexion.", deploying: "Déploiement en cours.",
    blocked: "Aucun passage aérien dégagé pour cet ordre.", "too-far": "Rapproche-toi de l’éclaireur ou de son point de reconnaissance.",
    "invalid-order": "Point de reconnaissance invalide.",
  };
  return reason ? messages[reason] : "Ordre reçu.";
}
