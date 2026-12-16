/** Local paths use the same floor union and swept collision as the instance simulation. */
import { instanceCollisionV241, instanceZoneV241, type InstanceZoneV241 } from './homeworldInstancesV241';
import type { Vec } from './homeworldOpenWorldV225';
import { eliteNavigationV242, eliteZoneV242 } from './homeworldEliteZonesV242';

export interface InstanceWaypointV241 extends Vec { label: string }
export interface InstanceNavigationIntentV241 { zoneId: string; target: InstanceWaypointV241 | null }
export interface InstanceRouteV241 {
  zoneId: string; target: InstanceWaypointV241; status: 'ready' | 'arrived' | 'blocked';
  points: readonly Vec[]; distance: number; message: string;
}
const GRID = 80, RADIUS = 12;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
interface Grid { cols: number; rows: number; points: Vec[]; walkable: Uint8Array }
const grids = new Map<string, Grid>();
function gridFor(zone: InstanceZoneV241, radius = RADIUS): Grid {
  const key = zone.id + ':' + radius;
  const cached = grids.get(key);
  if (cached) { grids.delete(key); grids.set(key, cached); return cached; }
  const cols = Math.ceil(zone.width / GRID), rows = Math.ceil(zone.height / GRID);
  const points: Vec[] = [], walkable = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const point = { x: x * GRID + GRID / 2, y: y * GRID + GRID / 2 };
    const id = y * cols + x; points.push(point);
    walkable[id] = Number(!instanceCollisionV241(zone, point, radius));
  }
  const grid = { cols, rows, points, walkable }; grids.set(key, grid);
  while (grids.size > 2) grids.delete(grids.keys().next().value!);
  return grid;
}
type HeapItem = { id: number; score: number; cost: number };
function push(heap: HeapItem[], item: HeapItem) {
  let at = heap.length; heap.push(item);
  while (at > 0) {
    const parent = Math.floor((at - 1) / 2);
    if (heap[parent].score <= item.score) break;
    heap[at] = heap[parent]; at = parent;
  }
  heap[at] = item;
}
function pop(heap: HeapItem[]): HeapItem {
  const result = heap[0], last = heap.pop()!;
  if (heap.length) {
    let at = 0;
    while (at * 2 + 1 < heap.length) {
      let child = at * 2 + 1;
      if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
      if (heap[child].score >= last.score) break;
      heap[at] = heap[child]; at = child;
    }
    heap[at] = last;
  }
  return result;
}
const routeLength = (points: readonly Vec[]) => points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
const clear = (zone: InstanceZoneV241, a: Vec, b: Vec, radius = RADIUS) => !instanceCollisionV241(zone, b, radius, a);

export function planInstanceRouteV241(zoneId: string, from: Vec, target: InstanceWaypointV241, radius = RADIUS, mode: 'foot' | 'vehicle' | 'mount' | 'fauna' = 'foot'): InstanceRouteV241 {
  const result: InstanceRouteV241 = { zoneId, target: { ...target }, status: 'blocked', points: [], distance: 0,
    message: 'Aucun passage praticable vers ce repère.' };
  const zone = instanceZoneV241(zoneId);
  if (zone?.kind === 'elite-wilds') return eliteNavigationV242(eliteZoneV242(zoneId)!, from, target, mode, radius);
  if (!zone || ![from.x, from.y, target.x, target.y].every(Number.isFinite)
    || !Number.isFinite(radius) || radius < 4 || radius > 160
    || instanceCollisionV241(zone, from, radius) || instanceCollisionV241(zone, target, radius)) return result;
  let path: Vec[];
  if (clear(zone, from, target, radius)) path = [{ ...from }, { x: target.x, y: target.y }];
  else {
    const grid = gridFor(zone, radius), total = grid.points.length;
    const costs = new Float64Array(total).fill(Infinity), previous = new Int32Array(total).fill(-1);
    const done = new Uint8Array(total), heap: HeapItem[] = [];
    for (let id = 0; id < total; id++) {
      if (!grid.walkable[id]) continue;
      const step = distance(from, grid.points[id]);
      if (step <= GRID * 2.2 && clear(zone, from, grid.points[id], radius)) {
        costs[id] = step; push(heap, { id, cost: step, score: step + distance(grid.points[id], target) });
      }
    }
    let found = -1;
    while (heap.length) {
      const current = pop(heap), id = current.id;
      if (done[id] || current.cost !== costs[id]) continue;
      done[id] = 1;
      const point = grid.points[id];
      if (distance(point, target) <= GRID * 2.2 && clear(zone, point, target, radius)) { found = id; break; }
      const x = id % grid.cols, y = Math.floor(id / grid.cols);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy || x + dx < 0 || y + dy < 0 || x + dx >= grid.cols || y + dy >= grid.rows) continue;
        const nextId = (y + dy) * grid.cols + x + dx;
        if (done[nextId] || !grid.walkable[nextId]) continue;
        const next = grid.points[nextId], cost = costs[id] + distance(point, next);
        if (cost >= costs[nextId] || !clear(zone, point, next, radius)) continue;
        costs[nextId] = cost; previous[nextId] = id;
        push(heap, { id: nextId, cost, score: cost + distance(next, target) });
      }
    }
    if (found < 0) return result;
    const reversed: Vec[] = [{ x: target.x, y: target.y }];
    for (let id = found; id >= 0; id = previous[id]) reversed.push(grid.points[id]);
    reversed.push({ ...from }); reversed.reverse();
    // Shortcut only after swept collision proves the whole segment remains on a floor.
    path = [reversed[0]];
    for (let i = 0; i < reversed.length - 1;) {
      let next = reversed.length - 1;
      while (next > i + 1 && !clear(zone, reversed[i], reversed[next], radius)) next--;
      path.push(reversed[next]); i = next;
    }
  }
  const length = routeLength(path), arrived = length <= 100;
  return { ...result, points: path, distance: length, status: arrived ? 'arrived' : 'ready',
    message: arrived ? 'Approche le repère et utilise E.' : 'Suis les galeries et les passages dégagés.' };
}

/** Quest journeys can resume hard against a wall after a pursuit. A wider
 * comfort margin must not strand a pedestrian whose real 10-unit footprint
 * fits. Keep the historical planner and its checks for every attempt. */
export function planLocalJourneyV245(zoneId: string, from: Vec & { mode: 'foot' | 'vehicle' | 'mount'; questVersion?: 244 | 245 },
  target: InstanceWaypointV241, margin: 12 | 30 | 40 = 12): InstanceRouteV241 {
  const preferred = planInstanceRouteV241(zoneId, from, target, from.mode === 'foot' ? margin : 22, from.mode);
  if (preferred.status !== 'blocked' || from.mode !== 'foot' || from.questVersion !== 245) return preferred;
  if (margin > RADIUS) {
    const regular = planInstanceRouteV241(zoneId, from, target, RADIUS);
    if (regular.status !== 'blocked') return regular;
  }
  return planInstanceRouteV241(zoneId, from, target, 10);
}

export function advanceInstanceRouteV241(route: InstanceRouteV241, point: Vec, zoneId: string) {
  const blocked = { status: 'blocked' as const, distance: 0, next: null, message: 'Ce repère appartient à un autre niveau.' };
  if (route.zoneId !== zoneId) return blocked;
  if (route.status === 'blocked' || route.points.length < 2) return { ...blocked, message: route.message };
  const zone = instanceZoneV241(zoneId);
  if (distance(point, route.target) <= 100 && zone && clear(zone, point, route.target)) return { status: 'arrived' as const, distance: distance(point, route.target), next: null, message: 'Approche le repère et utilise E.' };
  let best = Infinity, at = 0, fraction = 0;
  for (let i = 0; i < route.points.length - 1; i++) {
    const a = route.points[i], b = route.points[i + 1], dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const gap = Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
    if (gap < best) { best = gap; at = i; fraction = t; }
  }
  if (best > 150) return { status: 'off-route' as const, distance: 0, next: null, message: 'Recalcul du passage depuis ta position.' };
  const remaining = distance(route.points[at], route.points[at + 1]) * (1 - fraction) + routeLength(route.points.slice(at + 1));
  return { status: 'ready' as const, distance: remaining, next: route.points[at + 1], message: 'Suis le passage indiqué dans ce niveau.' };
}

/** Local intent is optional presentation data, never an instruction to the simulation. */
export function cloneInstanceNavigationIntentV241(value: unknown): InstanceNavigationIntentV241 | null {
  if (!value || typeof value !== 'object') return null;
  const input = value as Partial<InstanceNavigationIntentV241>;
  if (typeof input.zoneId !== 'string') return null;
  const zone = instanceZoneV241(input.zoneId); if (!zone) return null;
  if (input.target === null) return { zoneId: zone.id, target: null };
  const target = input.target;
  if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y) || typeof target.label !== 'string'
    || !target.label.trim() || target.label.length > 180 || instanceCollisionV241(zone, target, RADIUS)) return null;
  return { zoneId: zone.id, target: { x: target.x, y: target.y, label: target.label } };
}
