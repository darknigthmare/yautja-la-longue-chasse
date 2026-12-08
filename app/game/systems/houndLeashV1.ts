/**
 * Optional hunting-hound tether. Distances are world pixels, time is seconds.
 * This is a bounded 2D game constraint, not a reconstruction of animal anatomy.
 * The controller limits actor motion before combat; the chain itself never deals
 * damage, earns bond, changes health, or writes to the campaign save.
 */

export interface HoundLeashPointV1 { x: number; y: number }
export interface HoundLeashObstacleV1 { x: number; y: number; width: number; height: number }
export interface HoundLeashNodeV1 extends HoundLeashPointV1 { previousX: number; previousY: number }

export const HOUND_LEASH_V1 = Object.freeze({
  length: 220, minLength: 100, maxLength: 360, attachDistance: 86,
  segments: 24, fixedStep: 1 / 120, maxFrame: 0.1, iterations: 12,
  gravity: 480, damping: 0.985, radius: 2, obstacleLimit: 32,
});

export interface HoundLeashStateV1 {
  version: 1;
  houndId: string;
  attached: boolean;
  length: number;
  hand: HoundLeashPointV1;
  collar: HoundLeashPointV1;
  nodes: HoundLeashNodeV1[];
  carrySeconds: number;
  /** 0 = slack, 1 = fully extended. Not a real-world force measurement. */
  tension: number;
  obstructed: boolean;
}

export interface HoundLeashEnvironmentV1 {
  hand: HoundLeashPointV1;
  /** Offset from the hound's foot position; the caller owns sprite proportions. */
  collarOffset?: HoundLeashPointV1;
  obstacles?: readonly HoundLeashObstacleV1[];
}

const EPS = 0.00001;
const point = (p: HoundLeashPointV1): HoundLeashPointV1 => ({ x: p.x, y: p.y });
const distance = (a: HoundLeashPointV1, b: HoundLeashPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: HoundLeashPointV1, b: HoundLeashPointV1, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const validPoint = (v: unknown): v is HoundLeashPointV1 => record(v) && finite(v.x) && finite(v.y) && Math.abs(v.x) < 1e7 && Math.abs(v.y) < 1e7;
const validLength = (n: unknown): n is number => finite(n) && n >= HOUND_LEASH_V1.minLength && n <= HOUND_LEASH_V1.maxLength;
const inside = (p: HoundLeashPointV1, r: HoundLeashObstacleV1) => p.x > r.x + EPS && p.x < r.x + r.width - EPS && p.y > r.y + EPS && p.y < r.y + r.height - EPS;

function expanded(r: HoundLeashObstacleV1, margin: number): HoundLeashObstacleV1 {
  return { x: r.x - margin, y: r.y - margin, width: r.width + margin * 2, height: r.height + margin * 2 };
}

/** Segment against the open rectangle interior; touching an edge is allowed. */
function hits(a: HoundLeashPointV1, b: HoundLeashPointV1, r: HoundLeashObstacleV1): boolean {
  let low = 0, high = 1;
  for (const [start, delta, min, max] of [
    [a.x, b.x - a.x, r.x + EPS, r.x + r.width - EPS],
    [a.y, b.y - a.y, r.y + EPS, r.y + r.height - EPS],
  ]) {
    if (Math.abs(delta) < EPS) { if (start < min || start > max) return false; }
    else {
      const t0 = (min - start) / delta, t1 = (max - start) / delta;
      low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
      if (low >= high) return false;
    }
  }
  return high > 0 && low < 1;
}

function localObstacles(a: HoundLeashPointV1, b: HoundLeashPointV1, length: number, raw: readonly HoundLeashObstacleV1[]): HoundLeashObstacleV1[] | null {
  const result: HoundLeashObstacleV1[] = [];
  for (const r of raw) {
    if (![r?.x, r?.y, r?.width, r?.height].every(finite) || r.width <= 0 || r.height <= 0) return null;
    // Outside this box no chain of the permitted length can reach the obstacle.
    if (r.x > Math.max(a.x, b.x) + length || r.x + r.width < Math.min(a.x, b.x) - length ||
        r.y > Math.max(a.y, b.y) + length || r.y + r.height < Math.min(a.y, b.y) - length) continue;
    result.push(expanded(r, HOUND_LEASH_V1.radius));
    // Refuse the movement rather than silently ignoring collision geometry.
    if (result.length > HOUND_LEASH_V1.obstacleLimit) return null;
  }
  return result;
}

const clear = (a: HoundLeashPointV1, b: HoundLeashPointV1, obstacles: readonly HoundLeashObstacleV1[]) => !obstacles.some(r => hits(a, b, r));
const routeLength = (route: readonly HoundLeashPointV1[]) => route.slice(1).reduce((sum, p, i) => sum + distance(route[i], p), 0);

/** Small visibility graph, used only when a straight chain meets an obstacle. */
function route(a: HoundLeashPointV1, b: HoundLeashPointV1, obstacles: readonly HoundLeashObstacleV1[]): HoundLeashPointV1[] | null {
  if (obstacles.some(r => inside(a, r) || inside(b, r))) return null;
  if (clear(a, b, obstacles)) return [point(a), point(b)];
  const corners = obstacles.flatMap(r => [
    { x: r.x - EPS, y: r.y - EPS }, { x: r.x + r.width + EPS, y: r.y - EPS },
    { x: r.x + r.width + EPS, y: r.y + r.height + EPS }, { x: r.x - EPS, y: r.y + r.height + EPS },
  ]).filter(p => !obstacles.some(r => inside(p, r)));
  const vertices = [a, b, ...corners];
  const cost = vertices.map(() => Infinity), previous = vertices.map(() => -1), visited = new Set<number>();
  cost[0] = 0;
  for (let iteration = 0; iteration < vertices.length; iteration++) {
    let nearest = -1;
    for (let i = 0; i < vertices.length; i++) if (!visited.has(i) && (nearest === -1 || cost[i] < cost[nearest])) nearest = i;
    if (nearest < 0 || !Number.isFinite(cost[nearest])) break;
    if (nearest === 1) {
      const path: HoundLeashPointV1[] = [];
      for (let i = 1; i !== -1; i = previous[i]) path.push(point(vertices[i]));
      return path.reverse();
    }
    visited.add(nearest);
    for (let i = 1; i < vertices.length; i++) {
      if (visited.has(i)) continue;
      const candidate = cost[nearest] + distance(vertices[nearest], vertices[i]);
      if (candidate + EPS < cost[i] && clear(vertices[nearest], vertices[i], obstacles)) { cost[i] = candidate; previous[i] = nearest; }
    }
  }
  return null;
}

/** Public collision predicate for bites and the renderer's inspection tools. */
export function isHoundLeashSegmentClearV1(a: HoundLeashPointV1, b: HoundLeashPointV1, obstacles: readonly HoundLeashObstacleV1[] = []): boolean {
  if (!validPoint(a) || !validPoint(b)) return false;
  const local = localObstacles(a, b, HOUND_LEASH_V1.maxLength, obstacles);
  return !!local && clear(a, b, local);
}

function permittedMotion(from: HoundLeashPointV1, to: HoundLeashPointV1, anchor: HoundLeashPointV1, length: number, raw: readonly HoundLeashObstacleV1[]) {
  if (!validPoint(from) || !validPoint(to) || !validPoint(anchor)) return { position: point(from), blocked: true };
  const obstacles = localObstacles(anchor, to, length, raw);
  if (!obstacles) return { position: point(from), blocked: true };
  const before = route(anchor, from, obstacles);
  if (!before) return { position: point(from), blocked: true };
  // An externally moved anchor is allowed to recover gradually, never snap the dog.
  const limit = Math.max(length, routeLength(before));
  const allowed = (p: HoundLeashPointV1) => {
    if (!clear(from, p, obstacles)) return false;
    const path = route(anchor, p, obstacles);
    return !!path && path.length <= HOUND_LEASH_V1.segments + 1 && routeLength(path) <= limit + EPS;
  };
  if (allowed(to)) return { position: point(to), blocked: false };
  let low = 0, high = 1;
  for (let i = 0; i < 16; i++) {
    const middle = (low + high) / 2;
    if (allowed(lerp(from, to, middle))) low = middle; else high = middle;
  }
  return { position: lerp(from, to, low), blocked: true };
}

/** A grounded owner's hand keeps its actual height; the body cannot sink into the floor. */
function horizontalHandMotion(state: HoundLeashStateV1, desired: HoundLeashPointV1, raw: readonly HoundLeashObstacleV1[]) {
  if (!validPoint(desired)) return { position: point(state.hand), blocked: true };
  const obstacles = localObstacles(state.collar, desired, state.length, raw);
  if (!obstacles) return { position: point(state.hand), blocked: true };
  const dy = desired.y - state.collar.y;
  if (Math.abs(dy) > state.length) return { position: point(state.hand), blocked: true };
  const fits = (p: HoundLeashPointV1) => {
    const path = route(state.collar, p, obstacles);
    return !!path && path.length <= HOUND_LEASH_V1.segments + 1 && routeLength(path) <= state.length + EPS;
  };
  if (fits(desired)) return { position: point(desired), blocked: false };
  const radius = Math.max(0, Math.sqrt(state.length ** 2 - dy ** 2) - EPS * 2);
  const edgeX = Math.max(state.collar.x - radius, Math.min(state.collar.x + radius, desired.x));
  // The direct circle bound handles ordinary ground movement. Around a solid,
  // consider a bounded number of shorter routes, without crossing that solid.
  for (const fraction of [0, 0.125, 0.25, 0.5, 1]) {
    const candidate = { x: edgeX + (state.collar.x - edgeX) * fraction, y: desired.y };
    if (!fits(candidate) || !clear(desired, candidate, obstacles)) continue;
    let low = 0, high = 1;
    for (let i = 0; i < 16; i++) {
      const middle = (low + high) / 2;
      if (fits(lerp(candidate, desired, middle))) low = middle; else high = middle;
    }
    return { position: lerp(candidate, desired, low), blocked: true };
  }
  return { position: point(state.hand), blocked: true };
}

/** The caller applies the returned hand delta to the hunter before/during its tick. */
export function constrainHoundLeashHandV1(state: HoundLeashStateV1, desired: HoundLeashPointV1,
  obstacles: readonly HoundLeashObstacleV1[] = [], motion: "both" | "horizontal" = "both") {
  if (!state.attached) return { position: point(desired), blocked: false };
  return motion === "horizontal" ? horizontalHandMotion(state, desired, obstacles)
    : permittedMotion(state.hand, desired, state.collar, state.length, obstacles);
}

/** The foot controller subtracts its collar offset from the permitted result. */
export function constrainHoundLeashCollarV1(state: HoundLeashStateV1, from: HoundLeashPointV1, desired: HoundLeashPointV1, hand: HoundLeashPointV1, obstacles: readonly HoundLeashObstacleV1[] = []) {
  return state.attached ? permittedMotion(from, desired, hand, state.length, obstacles)
    : { position: point(desired), blocked: false };
}

/** Samples every route corner explicitly; no segment cuts diagonally through it. */
function routeNodes(path: readonly HoundLeashPointV1[], length: number, obstacles: readonly HoundLeashObstacleV1[], sag: boolean): HoundLeashNodeV1[] {
  const lengths = path.slice(1).map((p, i) => distance(path[i], p));
  const total = lengths.reduce((a, b) => a + b, 0), parts = lengths.map(() => 1);
  for (let remaining = HOUND_LEASH_V1.segments - parts.length; remaining > 0; remaining--) {
    let longest = 0;
    for (let i = 1; i < parts.length; i++) if (lengths[i] / parts[i] > lengths[longest] / parts[longest]) longest = i;
    parts[longest]++;
  }
  const points: HoundLeashPointV1[] = [point(path[0])];
  const droop = sag && path.length === 2 ? Math.min(60, Math.sqrt(Math.max(0, length * length - total * total)) * 0.3) : 0;
  for (let i = 0; i < parts.length; i++) for (let j = 1; j <= parts[i]; j++) {
    const p = lerp(path[i], path[i + 1], j / parts[i]);
    if (droop) p.y += Math.sin(j / parts[i] * Math.PI) * droop;
    points.push(p);
  }
  if (sag && points.some((p, i) => i > 0 && !clear(points[i - 1], p, obstacles))) return routeNodes(path, length, obstacles, false);
  return points.map(p => ({ ...p, previousX: p.x, previousY: p.y }));
}

export function createHoundLeashV1(houndId: string, hand: HoundLeashPointV1, collar: HoundLeashPointV1, length: number = HOUND_LEASH_V1.length, obstacles: readonly HoundLeashObstacleV1[] = []): HoundLeashStateV1 | null {
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(houndId) || !validPoint(hand) || !validPoint(collar) || !validLength(length) ||
      distance(hand, collar) > HOUND_LEASH_V1.attachDistance) return null;
  const local = localObstacles(hand, collar, length, obstacles);
  if (!local || !clear(hand, collar, local)) return null;
  return {
    version: 1, houndId, attached: true, length, hand: point(hand), collar: point(collar),
    nodes: routeNodes([hand, collar], length, local, true), carrySeconds: 0,
    tension: 0, obstructed: false,
  };
}

export function snapshotHoundLeashV1(state: HoundLeashStateV1): HoundLeashStateV1 {
  return { ...state, hand: point(state.hand), collar: point(state.collar), nodes: state.nodes.map(n => ({ ...n })) };
}

/**
 * After the hunter's full collision body resolves a tether correction, use its
 * actual rig hand. Rebuilding contact geometry does not advance physics time or
 * move either actor. Null means the new endpoints are embedded in solid geometry;
 * the caller must keep/recover the last safe actor position instead of faking a
 * chain endpoint. A route longer than the available chain is rejected too: a
 * render reanchor must never turn a rig pose change into extra physical length.
 */
export function reanchorHoundLeashV1(current: HoundLeashStateV1, hand: HoundLeashPointV1,
  collar: HoundLeashPointV1, rawObstacles: readonly HoundLeashObstacleV1[] = []): HoundLeashStateV1 | null {
  if (!validPoint(hand) || !validPoint(collar)) return null;
  const obstacles = localObstacles(hand, collar, current.length, rawObstacles);
  if (!obstacles) return null;
  const path = route(hand, collar, obstacles);
  if (!path || path.length > HOUND_LEASH_V1.segments + 1 || routeLength(path) > current.length + EPS) return null;
  const state = snapshotHoundLeashV1(current);
  const span = routeLength(path);
  state.hand = point(hand); state.collar = point(collar);
  state.nodes = routeNodes(path, state.length, obstacles, true);
  state.tension = Math.max(0, Math.min(1, (span / state.length - 0.7) / 0.3));
  state.obstructed = path.length > 2 || span > state.length + 0.5;
  return state;
}

export type HoundLeashResizeRefusalV1 = "not-attached" | "invalid-length" | "blocked" | "too-short";

/** Take in or let out the chain at its actual anchors. A shorter setting must
 * already fit the collision route: this action never moves either actor, advances
 * time, grants an attack or drags the hound through an obstacle. */
export function resizeHoundLeashV1(current: HoundLeashStateV1, length: number, input: {
  hand: HoundLeashPointV1; collar: HoundLeashPointV1; obstacles?: readonly HoundLeashObstacleV1[];
}): { ok: true; state: HoundLeashStateV1 } | { ok: false; reason: HoundLeashResizeRefusalV1 } {
  if (!current.attached) return { ok: false, reason: "not-attached" };
  if (!validLength(length)) return { ok: false, reason: "invalid-length" };
  if (!validPoint(input.hand) || !validPoint(input.collar)) return { ok: false, reason: "blocked" };
  const obstacles = localObstacles(input.hand, input.collar, length, input.obstacles ?? []);
  const path = obstacles ? route(input.hand, input.collar, obstacles) : null;
  if (!path || path.length > HOUND_LEASH_V1.segments + 1) return { ok: false, reason: "blocked" };
  const span = routeLength(path);
  if (span > length + EPS) return { ok: false, reason: "too-short" };
  return { ok: true, state: {
    ...current, length, hand: point(input.hand), collar: point(input.collar),
    nodes: routeNodes(path, length, obstacles!, true),
    tension: Math.max(0, Math.min(1, (span / length - 0.7) / 0.3)),
    obstructed: path.length > 2,
  } };
}

export function restoreHoundLeashV1(raw: unknown, houndId: string): HoundLeashStateV1 | null {
  if (!record(raw) || raw.version !== 1 || raw.houndId !== houndId || typeof raw.attached !== "boolean" || !validLength(raw.length) ||
      !validPoint(raw.hand) || !validPoint(raw.collar) || !finite(raw.carrySeconds) || raw.carrySeconds < 0 || raw.carrySeconds >= HOUND_LEASH_V1.fixedStep + EPS ||
      !finite(raw.tension) || raw.tension < 0 || raw.tension > 1 || typeof raw.obstructed !== "boolean" ||
      !Array.isArray(raw.nodes) || raw.nodes.length !== HOUND_LEASH_V1.segments + 1) return null;
  const nodes: HoundLeashNodeV1[] = [];
  for (const n of raw.nodes) {
    if (!validPoint(n) || !record(n) || !finite(n.previousX) || !finite(n.previousY) ||
        Math.hypot(n.x - n.previousX, n.y - n.previousY) > HOUND_LEASH_V1.maxLength * 2) return null;
    nodes.push({ x: n.x, y: n.y, previousX: n.previousX, previousY: n.previousY });
  }
  if (distance(nodes[0], raw.hand) > EPS || distance(nodes[nodes.length - 1], raw.collar) > EPS || routeLength(nodes) > HOUND_LEASH_V1.maxLength * 4) return null;
  return { version: 1, houndId, attached: raw.attached, length: raw.length, hand: point(raw.hand), collar: point(raw.collar), nodes,
    carrySeconds: raw.carrySeconds, tension: raw.tension, obstructed: raw.obstructed };
}

function projectOutside(node: HoundLeashNodeV1, obstacle: HoundLeashObstacleV1): void {
  if (!inside(node, obstacle)) return;
  const options = [
    { x: obstacle.x, y: node.y }, { x: obstacle.x + obstacle.width, y: node.y },
    { x: node.x, y: obstacle.y }, { x: node.x, y: obstacle.y + obstacle.height },
  ].sort((a, b) => distance(a, node) - distance(b, node));
  node.x = options[0].x; node.y = options[0].y;
}

/** Fixed-step Verlet/PBD chain; actual actor constraints are applied separately. */
export function stepHoundLeashV1(current: HoundLeashStateV1, input: {
  dt: number; hand: HoundLeashPointV1; collar: HoundLeashPointV1; obstacles?: readonly HoundLeashObstacleV1[];
}): HoundLeashStateV1 {
  const state = snapshotHoundLeashV1(current);
  if (!state.attached || !finite(input.dt) || input.dt <= 0 || !validPoint(input.hand) || !validPoint(input.collar)) return state;
  const obstacles = localObstacles(input.hand, input.collar, state.length, input.obstacles ?? []);
  if (!obstacles) { state.obstructed = true; return state; }
  const path = route(input.hand, input.collar, obstacles);
  if (!path || path.length > HOUND_LEASH_V1.segments + 1) { state.obstructed = true; return state; }
  const span = routeLength(path), dt = Math.min(input.dt, HOUND_LEASH_V1.maxFrame);
  state.hand = point(input.hand); state.collar = point(input.collar);
  state.tension = Math.max(0, Math.min(1, (span / state.length - 0.7) / 0.3));
  state.obstructed = path.length > 2 || span > state.length + 0.5;
  state.carrySeconds += dt;
  const rest = state.length / HOUND_LEASH_V1.segments;
  const pin = () => {
    Object.assign(state.nodes[0], state.hand, { previousX: state.hand.x, previousY: state.hand.y });
    Object.assign(state.nodes[state.nodes.length - 1], state.collar, { previousX: state.collar.x, previousY: state.collar.y });
  };
  pin();
  for (let step = 0; step < 13 && state.carrySeconds + EPS >= HOUND_LEASH_V1.fixedStep; step++) {
    state.carrySeconds = Math.max(0, state.carrySeconds - HOUND_LEASH_V1.fixedStep);
    for (const n of state.nodes.slice(1, -1)) {
      const dx = (n.x - n.previousX) * HOUND_LEASH_V1.damping, dy = (n.y - n.previousY) * HOUND_LEASH_V1.damping;
      n.previousX = n.x; n.previousY = n.y;
      n.x += Math.max(-12, Math.min(12, dx)); n.y += Math.max(-12, Math.min(12, dy)) + HOUND_LEASH_V1.gravity * HOUND_LEASH_V1.fixedStep ** 2;
    }
    for (let iteration = 0; iteration < HOUND_LEASH_V1.iterations; iteration++) {
      for (let i = 0; i < state.nodes.length - 1; i++) {
        const a = state.nodes[i], b = state.nodes[i + 1], d = distance(a, b);
        if (d < EPS) continue;
        const correction = (d - rest) / d, ax = b.x - a.x, ay = b.y - a.y;
        const aShare = i === 0 ? 0 : i === state.nodes.length - 2 ? 1 : 0.5;
        const bShare = i === state.nodes.length - 2 ? 0 : i === 0 ? 1 : 0.5;
        a.x += ax * correction * aShare; a.y += ay * correction * aShare;
        b.x -= ax * correction * bShare; b.y -= ay * correction * bShare;
      }
      for (const n of state.nodes.slice(1, -1)) for (const r of obstacles) projectOutside(n, r);
      pin();
    }
  }
  // Fast movement can put a whole segment across a thin obstacle even when its
  // end nodes are outside. Re-route the bounded chain at every such contact.
  if (state.nodes.some((n, i) => i > 0 && !clear(state.nodes[i - 1], n, obstacles)) || routeLength(state.nodes) > Math.max(state.length * 1.15, span + 1)) {
    state.nodes = routeNodes(path, state.length, obstacles, true);
    state.obstructed ||= path.length > 2;
  }
  return state;
}

/** Every returned link has its own midpoint/rotation for the real chain bitmap. */
export function houndLeashLinksV1(state: HoundLeashStateV1): { x: number; y: number; angle: number; length: number }[] {
  if (!state.attached) return [];
  return state.nodes.slice(1).map((n, i) => ({
    x: (n.x + state.nodes[i].x) / 2, y: (n.y + state.nodes[i].y) / 2,
    angle: Math.atan2(n.y - state.nodes[i].y, n.x - state.nodes[i].x), length: distance(n, state.nodes[i]),
  }));
}
