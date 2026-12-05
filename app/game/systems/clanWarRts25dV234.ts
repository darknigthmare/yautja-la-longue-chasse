import type { WarRulesV6, WarUnitDefinitionV6 } from "./clanWarBibleV6";
import { createWarRtsMissionStateV129, type WarRtsMissionV129, type WarRtsStepKindV129, type WarRtsEscortKindV129 } from "./clanWarRtsSourceMissionsV129";
import type { WarSourceMapV128 } from "./clanWarSourceMapsV128";

/** Continuous RTS field. W3 names, composition limits and carried RAV come from
 * the selected V6 source. Geometry, seconds, weapon timing and individual HP are
 * authored game rules. This module never writes campaign data or awards XP. */
export const WAR_RTS_25D_VERSION_V234 = 234;
export const WAR_RTS_25D_CELL_V234 = 72;
const NAV = 24;
const FOG = 96;
const RADIUS = 8;
export interface WarRtsPointV234 { x: number; y: number; level?: number }
export type WarRtsFormationV234 = "line" | "wedge" | "column";
export interface WarRtsObstacleV234 extends WarRtsPointV234 {
  id: string; kind: "rock" | "water" | "lava" | "door"; shape: "circle" | "rect";
  width: number; height: number; radius: number; elevation: number; opaque: boolean;
}
export interface WarRtsTerrainV234 {
  width: number; height: number; cellSize: number; seed: number;
  obstacles: WarRtsObstacleV234[]; covers: (WarRtsPointV234 & { radius: number })[];
  start: WarRtsPointV234; extraction: WarRtsPointV234; observation: WarRtsPointV234;
  hazards: (WarRtsPointV234 & { radius: number })[];
}
export interface WarRtsOrderV234 {
  kind: "move" | "attack-move" | "attack" | "hold" | "interact" | "extract";
  point?: WarRtsPointV234; targetId?: string; objectiveId?: string;
}
export interface WarRtsUnitV234 extends WarRtsPointV234 {
  id: string; unitId: string; name: string; side: "ally" | "enemy"; squadId: string;
  hp: number; maxHp: number; attack: number; defense: number; range: number;
  speed: number; radius: number; vision: number; facing: number; cooldown: number;
  status: "active" | "down" | "evacuated"; order: WarRtsOrderV234;
  path: WarRtsPointV234[]; queue: WarRtsOrderV234[]; repathAt: number;
}
export interface WarRtsObjectiveV234 extends WarRtsPointV234 {
  id: string; title: string; kind: WarRtsStepKindV129; progress: number;
  required: number; completed: boolean; requiresPower?: boolean; requiresPressure?: boolean;
  requiresWindow?: "low-tide" | "clear-wind" | "stable-ice" | "cool-jets";
}
export interface WarRtsEscortV234 extends WarRtsPointV234 {
  id: string; kind: WarRtsEscortKindV129; hp: number; secured: boolean;
  extracted: boolean; isNeutral: boolean; carrierId: string | null;
}
export interface WarRtsEffectV234 extends WarRtsPointV234 {
  id: number; kind: "shot" | "impact" | "order"; toX?: number; toY?: number;
  sourceId?: string; targetId?: string;
  side: "ally" | "enemy"; life: number;
}
/** Derived tactical modifiers. V236 rebuilds these from paid, occupied works and
 * saved orders; this cache is never trusted or serialized as source statistics. */
export interface WarRtsCombatModifiersV234 {
  visionBonus: Record<string, number>;
  stances: Record<string, "defensive" | "aggressive" | "hold-fire">;
  guardZones: Record<string, { anchor: WarRtsPointV234; radius: number; facing: number; arc: number }>;
  priorities: Record<string, string[]>;
  covers: { id: string; side: "ally" | "enemy"; x: number; y: number; radius: number; facing: number; arc: number; flat: number; defense: number }[];
}
/** Derived V237 mission policy. Rebuilt from a validated mission contract;
 * never loaded from the V234 snapshot or treated as source unit statistics. */
export interface WarRtsScenarioControlV234 {
  managed: true; visionLimit: number | null;
  sightScreens: { x: number; y: number; width: number; height: number }[];
  passiveUnitIds: string[]; scriptedEnemyIds: string[];
  movementScale: Record<string, number>;
  /** Source-validated V238 geometry/gabarits, not serialized unit statistics. */
  unitTerrain?: Record<string, WarRtsTerrainV234>;
  movementGates?: { id: string; x: number; y: number; width: number; height: number; capacity: number; sharedLevels?: boolean }[];
  nonCombatantIds?: string[];
  enemyPriorityUnitIds?: string[];
  /** Source-validated V239 planes and controlled physical transfers. */
  unitLevels?: Record<string, number>; levelHeights?: Record<number, number>;
  unitHeights?: Record<string, number>; suspendedUnitIds?: string[];
  visionDisabledUnitIds?: string[];
  sightVolumes?: { x: number; y: number; width: number; height: number; minHeight: number; maxHeight: number }[];
}
/** A newer source-validated wrapper owns terminal and partial extraction
 * checks. Direct V234/235/236 loads retain their original strict checks. */
export interface WarRtsRestorePolicyV234 {
  missionManaged: true; terrain?: WarRtsTerrainV234;
  /** An explicit mission owner may replace this exact source tracked person
   * with its own physical state. A save cannot opt itself into this policy. */
  managedEscortId?: string;
  /** Source-owned return location. The immutable depot identity and ledger
   * remain V235's; a checkpoint cannot provide this policy value itself. */
  missionDepotPoint?: WarRtsPointV234;
  evacuatedEnemyIds?: readonly string[]; downInDynamicSolids?: boolean;
  buriedDropAreas?: readonly { x: number; y: number; width: number; height: number }[];
  unitTerrain?: Record<string, WarRtsTerrainV234>;
  unitLevels?: Record<string, number>; nonCollidingUnitIds?: readonly string[];
}
export interface WarRtsStateV234 {
  version: 234; mode: "free-exercise"; sourceSha: string;
  mission: WarRtsMissionV129; map: WarSourceMapV128; terrain: WarRtsTerrainV234;
  units: WarRtsUnitV234[]; objectives: WarRtsObjectiveV234[]; escort: WarRtsEscortV234 | null;
  phase: "active" | "victory" | "defeat" | "retreat"; paused: boolean; time: number;
  ravRemaining: number; initialRav: number; pcCommitted: number; pcMaximum: number;
  power: boolean; airlockStable: boolean; explored: string[]; effects: WarRtsEffectV234[];
  nextEffect: number; nextFogAt: number; extractionRequested: boolean;
  lastMessage: string; log: string[];
  combatModifiers?: WarRtsCombatModifiersV234;
  scenarioControl?: WarRtsScenarioControlV234;
}
export type WarRtsCommandV234 =
  | { kind: "move" | "attack-move"; unitIds: string[]; point: WarRtsPointV234; queued?: boolean; formation?: WarRtsFormationV234; facing?: number }
  | { kind: "attack"; unitIds: string[]; targetId: string; queued?: boolean }
  | { kind: "stop" | "hold" | "interact" | "extract" | "power" | "stabilize"; unitIds: string[] }
  | { kind: "pause"; paused: boolean }
  | { kind: "retreat" };
export interface WarRtsUpdateV234 { state: WarRtsStateV234; accepted: boolean; message: string }
type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const distance = (a: WarRtsPointV234, b: WarRtsPointV234) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const finitePoint = (p: unknown): p is WarRtsPointV234 => !!p && typeof p === "object" && Number.isFinite((p as WarRtsPointV234).x) && Number.isFinite((p as WarRtsPointV234).y);
const world = (p: WarRtsPointV234): WarRtsPointV234 => ({ x: (p.x + .5) * WAR_RTS_25D_CELL_V234, y: (p.y + .5) * WAR_RTS_25D_CELL_V234 });
const copyPoint = (p: WarRtsPointV234) => ({ x: p.x, y: p.y });
const copyOrder = (o: WarRtsOrderV234): WarRtsOrderV234 => ({ ...o, ...(o.point ? { point: copyPoint(o.point) } : {}) });
const activeAllies = (s: WarRtsStateV234) => s.units.filter(u => u.side === "ally" && alive(u));
const cargo = (e: WarRtsEscortV234) => ["heavy-cargo", "equipment", "beacon"].includes(e.kind);
function clone(s: WarRtsStateV234): WarRtsStateV234 {
  return { ...s, units: s.units.map(u => ({ ...u, order: copyOrder(u.order), path: u.path.map(copyPoint), queue: u.queue.map(copyOrder) })),
    objectives: s.objectives.map(o => ({ ...o })), escort: s.escort ? { ...s.escort } : null,
    effects: s.effects.map(e => ({ ...e })), explored: [...s.explored], log: [...s.log] };
}
function note(s: WarRtsStateV234, message: string) {
  s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30);
}
/** Smooth, deterministic terrain height, in presentation units. The internal
 * navigation samples never snap actors to cells or define discrete turns. */
export function elevationWarRts25dV234(t: WarRtsTerrainV234, p: WarRtsPointV234): number {
  const slope = (1 - p.y / t.height) * 38;
  const ridge = Math.sin(p.x / 390 + (t.seed % 13)) * Math.sin(p.y / 310) * 12;
  return Math.max(0, slope + ridge);
}
function circleRect(p: WarRtsPointV234, r: number, o: WarRtsObstacleV234) {
  return Math.hypot(p.x - clamp(p.x, o.x, o.x + o.width), p.y - clamp(p.y, o.y, o.y + o.height)) < r + .001;
}
export function canStandWarRts25dV234(t: WarRtsTerrainV234, p: WarRtsPointV234, radius = RADIUS, power = true): boolean {
  if (!finitePoint(p) || !Number.isFinite(radius) || radius < 0 || p.x < radius + 1 || p.y < radius + 1 || p.x > t.width - radius - 1 || p.y > t.height - radius - 1) return false;
  return !t.obstacles.some(o => o.kind !== "door" || !power ? o.shape === "circle" ? distance(p, o) < o.radius + radius + .001 : circleRect(p, radius, o) : false);
}
function segmentCircle(a: WarRtsPointV234, b: WarRtsPointV234, c: WarRtsPointV234, radius: number) {
  const dx = b.x - a.x, dy = b.y - a.y, dd = dx * dx + dy * dy;
  const t = dd ? clamp(((c.x - a.x) * dx + (c.y - a.y) * dy) / dd, 0, 1) : 0;
  return Math.hypot(a.x + dx * t - c.x, a.y + dy * t - c.y) < radius + .001;
}
function segmentRect(a: WarRtsPointV234, b: WarRtsPointV234, o: WarRtsObstacleV234, radius: number) {
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  const p = [-dx, dx, -dy, dy];
  const q = [a.x - o.x + radius, o.x + o.width + radius - a.x, a.y - o.y + radius, o.y + o.height + radius - a.y];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-10) { if (q[i] < 0) return false; }
    else { const r = q[i] / p[i]; if (p[i] < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return false; }
  }
  return true;
}
export function clearSegmentWarRts25dV234(t: WarRtsTerrainV234, a: WarRtsPointV234, b: WarRtsPointV234, radius = RADIUS, power = true, sight = false): boolean {
  if (!finitePoint(a) || !finitePoint(b)) return false;
  if (!sight && (!canStandWarRts25dV234(t, a, radius, power) || !canStandWarRts25dV234(t, b, radius, power))) return false;
  return !t.obstacles.some(o => {
    if (o.kind === "door" && power || sight && !o.opaque) return false;
    return o.shape === "circle" ? segmentCircle(a, b, o, o.radius + radius) : segmentRect(a, b, o, radius);
  });
}
const navigationCache = new WeakMap<WarRtsTerrainV234, Map<string, Uint8Array>>();
function navigation(t: WarRtsTerrainV234, radius: number, power: boolean) {
  let map = navigationCache.get(t); if (!map) { map = new Map(); navigationCache.set(t, map); }
  const key = radius + ":" + power, cols = Math.ceil(t.width / NAV), rows = Math.ceil(t.height / NAV);
  let cells = map.get(key);
  if (!cells) { cells = new Uint8Array(cols * rows); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells[y * cols + x] = canStandWarRts25dV234(t, { x: (x + .5) * NAV, y: (y + .5) * NAV }, radius, power) ? 1 : 0; map.set(key, cells); }
  return { cols, rows, cells };
}
/** A* uses a hidden spatial index, followed by swept-circle line smoothing.
 * Diagonal transitions are checked against the actual obstacles, including
 * both incident corners. The requested final coordinate is preserved. */
export function findPathWarRts25dV234(t: WarRtsTerrainV234, from: WarRtsPointV234, to: WarRtsPointV234, radius = RADIUS, power = true, blockers: readonly (WarRtsPointV234 & { radius: number })[] = []): WarRtsPointV234[] | null {
  // Temporary stationary bodies use the same swept geometry as terrain, but
  // leave the terrain's cached navigation cells intact. This permits an actor
  // to route around a compact group instead of oscillating at its near edge.
  const bodyFree = (p: WarRtsPointV234) => blockers.every(b => distance(p, b) >= radius + b.radius + .5);
  const clear = (a: WarRtsPointV234, b: WarRtsPointV234) => clearSegmentWarRts25dV234(t, a, b, radius, power) && blockers.every(o => !segmentCircle(a, b, o, radius + o.radius + .5));
  if (!canStandWarRts25dV234(t, from, radius, power) || !canStandWarRts25dV234(t, to, radius, power) || !bodyFree(from) || !bodyFree(to)) return null;
  if (clear(from, to)) return distance(from, to) < .1 ? [] : [copyPoint(to)];
  const { cols, rows, cells } = navigation(t, radius, power);
  const point = (index: number) => ({ x: (index % cols + .5) * NAV, y: (Math.floor(index / cols) + .5) * NAV });
  const open = (index: number) => cells[index] && bodyFree(point(index));
  const nearest = (p: WarRtsPointV234) => {
    const cx = Math.floor(p.x / NAV), cy = Math.floor(p.y / NAV); let best = -1, cost = Infinity;
    for (let y = Math.max(0, cy - 3); y <= Math.min(rows - 1, cy + 3); y++) for (let x = Math.max(0, cx - 3); x <= Math.min(cols - 1, cx + 3); x++) {
      const i = y * cols + x, d = distance(p, point(i));
      if (open(i) && d < cost && clear(p, point(i))) { cost = d; best = i; }
    }
    return best;
  };
  const start = nearest(from), goal = nearest(to); if (start < 0 || goal < 0) return null;
  const g = new Float64Array(cells.length); g.fill(Infinity); g[start] = 0;
  const parent = new Int32Array(cells.length); parent.fill(-1);
  const closed = new Uint8Array(cells.length), heap: { i: number; f: number }[] = [];
  function push(i: number, f: number) { let n = heap.length; heap.push({ i, f }); while (n > 0) { const p = (n - 1) >> 1; if (heap[p].f <= f) break; heap[n] = heap[p]; n = p; } heap[n] = { i, f }; }
  function pop() { const top = heap[0], last = heap.pop()!; if (heap.length) { let i = 0; heap[0] = last; for (;;) { const l = i * 2 + 1, r = l + 1; let small = i; if (l < heap.length && heap[l].f < heap[small].f) small = l; if (r < heap.length && heap[r].f < heap[small].f) small = r; if (small === i) break; [heap[i], heap[small]] = [heap[small], heap[i]]; i = small; } } return top; }
  push(start, distance(point(start), point(goal)));
  while (heap.length) {
    const at = pop().i; if (closed[at]) continue; if (at === goal) break; closed[at] = 1;
    const x = at % cols, y = Math.floor(at / cols), a = point(at);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy || x + dx < 0 || x + dx >= cols || y + dy < 0 || y + dy >= rows) continue;
      const ni = (y + dy) * cols + x + dx; if (!open(ni) || closed[ni]) continue;
      if (dx && dy && (!open(y * cols + x + dx) || !open((y + dy) * cols + x))) continue;
      const b = point(ni); if (!clear(a, b)) continue;
      const cost = g[at] + distance(a, b); if (cost >= g[ni]) continue;
      g[ni] = cost; parent[ni] = at; push(ni, cost + distance(b, point(goal)));
    }
  }
  if (!Number.isFinite(g[goal])) return null;
  const raw: WarRtsPointV234[] = [copyPoint(to)]; let current = goal;
  while (current !== start) { raw.push(point(current)); current = parent[current]; if (current < 0) return null; }
  raw.push(point(start)); raw.reverse();
  const path: WarRtsPointV234[] = []; let anchor = from, i = 0;
  while (i < raw.length) { let last = i; while (last + 1 < raw.length && clear(anchor, raw[last + 1])) last++; path.push(raw[last]); anchor = raw[last]; i = last + 1; }
  return path;
}
function freePoint(t: WarRtsTerrainV234, desired: WarRtsPointV234, used: WarRtsPointV234[] = [], radius = RADIUS, power = true): WarRtsPointV234 | null {
  const okay = (p: WarRtsPointV234) => canStandWarRts25dV234(t, p, radius, power) && used.every(q => distance(p, q) >= radius * 2.3);
  if (okay(desired)) return copyPoint(desired);
  for (let ring = 1; ring <= 12; ring++) for (let n = 0; n < ring * 8; n++) {
    const angle = n * Math.PI * 2 / (ring * 8), p = { x: desired.x + Math.cos(angle) * ring * 12, y: desired.y + Math.sin(angle) * ring * 12 };
    if (okay(p)) return p;
  }
  return null;
}
function makeTerrain(map: WarSourceMapV128): WarRtsTerrainV234 {
  const scale = WAR_RTS_25D_CELL_V234, t: WarRtsTerrainV234 = {
    width: map.width * scale, height: map.height * scale, cellSize: scale, seed: map.generatorSeed,
    obstacles: [], covers: [], start: world(map.start), extraction: world(map.extraction), observation: world(map.observation),
    hazards: map.hazards.map(p => ({ ...world(p), radius: 26 })),
  };
  for (const tile of map.tiles) {
    const at = world(tile), edge = tile.x === 0 || tile.y === 0 || tile.x === map.width - 1 || tile.y === map.height - 1;
    if (edge) continue;
    if (tile.cover) t.covers.push({ ...at, radius: 39 });
    if (!tile.solid && tile.kind !== "door") continue;
    const rock = tile.kind === "wall", kind = rock ? "rock" : tile.kind === "lava" ? "lava" : tile.kind === "door" ? "door" : "water";
    t.obstacles.push({ id: `terrain-${tile.x}-${tile.y}`, kind, shape: rock ? "circle" : "rect",
      x: rock ? at.x : at.x - 26, y: rock ? at.y : at.y - 26, width: 52, height: 52,
      radius: rock ? 18 + ((tile.x * 17 + tile.y * 11) % 8) : 0,
      elevation: tile.elevation * 18 + (rock ? 24 : 0), opaque: rock || kind === "door" });
  }
  return t;
}
export function makeWarRtsMembersV234(def: WarUnitDefinitionV6, squadId: string, side: "ally" | "enemy", origin: WarRtsPointV234, t: WarRtsTerrainV234, used: WarRtsPointV234[], power: boolean): WarRtsUnitV234[] {
  const count = Math.max(1, Math.min(100, Math.floor(def.fullMembers))), result: WarRtsUnitV234[] = [];
  for (let i = 0; i < count; i++) {
    const p = freePoint(t, { x: origin.x + i % 3 * 24, y: origin.y + Math.floor(i / 3) * 25 }, used, RADIUS, power);
    if (!p) throw new Error("Le terrain ne peut accueillir les membres du détachement.");
    used.push(p);
    const maxHp = clamp(14 + def.defense / 2, 16, 34);
    result.push({ ...p, id: `${squadId}-M${i + 1}`, unitId: def.id, name: def.name, side, squadId,
      hp: maxHp, maxHp, attack: clamp(Math.ceil(def.attack / Math.max(2, count)), 2, 8), defense: def.defense,
      range: clamp(def.range, 1, 5) * 52, speed: clamp(43 + def.mobility * 5, 48, 85), radius: RADIUS,
      vision: 340, facing: side === "ally" ? -.25 : Math.PI, cooldown: i * .12, status: "active",
      order: { kind: "hold" }, path: [], queue: [], repathAt: 0 });
  }
  return result;
}
export function createWarRts25dV234(id: string, rules: Rules): WarRtsStateV234 {
  const source = createWarRtsMissionStateV129(id, rules), { mission } = source, map = source.base.map;
  const terrain = makeTerrain(map), units: WarRtsUnitV234[] = [], used: WarRtsPointV234[] = [];
  let pcCommitted = 0, number = 0;
  const priority = [...new Set([...mission.suggestedV6Units, ...rules.units.filter(u => u.fullMembers > 0 && u.commandPoints > 0).sort((a, b) => a.commandPoints - b.commandPoints).map(u => u.id)])];
  for (const unitId of priority) {
    if (number >= 3) break;
    const def = rules.units.find(u => u.id === unitId);
    if (!def || def.commandPoints + pcCommitted > mission.pcMaximum) continue;
    units.push(...makeWarRtsMembersV234(def, `W234-${id}-ALLY-${number + 1}`, "ally", { x: terrain.start.x - 12 + number * 50, y: terrain.start.y + number * 38 }, terrain, used, source.base.power));
    pcCommitted += def.commandPoints; number++;
  }
  if (number < 2) throw new Error("Le plafond de commandement ne permet pas deux détachements.");
  for (let i = 0; i < source.base.enemies.length; i++) {
    const enemy = source.base.enemies[i], def = rules.units.find(u => u.id === enemy.unitId);
    if (!def) throw new Error("Profil W3 rival absent.");
    units.push(...makeWarRtsMembersV234(def, `W234-${id}-RIVAL-${i + 1}`, "enemy", world(enemy), terrain, used, source.base.power));
  }
  const state: WarRtsStateV234 = {
    version: 234, mode: "free-exercise", sourceSha: rules.metadata.sha256, mission, map, terrain, units,
    objectives: mission.tasks.map(task => ({ id: task.id, title: task.title, kind: task.kind, ...world(task.location), progress: 0,
      required: Math.max(2, (task.holdTurns ?? 1) * 3), completed: false,
      requiresPower: task.requiresPower, requiresPressure: task.requiresPressure, requiresWindow: task.requiresWindow })),
    escort: source.tracked ? { ...world(source.tracked), id: source.tracked.id, kind: source.tracked.kind, hp: source.tracked.hp,
      secured: false, extracted: false, isNeutral: source.tracked.isNeutral, carrierId: null } : null,
    phase: "active", paused: false, time: 0, ravRemaining: mission.initialRav, initialRav: mission.initialRav,
    pcCommitted, pcMaximum: mission.pcMaximum, power: source.base.power, airlockStable: source.base.airlockStable,
    explored: [], effects: [], nextEffect: 1, nextFogAt: 0, extractionRequested: false,
    lastMessage: "Détachements déployés. Reconnaissez le terrain et rejoignez le premier objectif.", log: [],
  };
  refreshFog(state); return state;
}
export function sightWarRts25dV234(s: WarRtsStateV234, a: WarRtsPointV234, b: WarRtsPointV234) {
  if (s.scenarioControl?.sightVolumes) {
    const az = heightWarRts25dV234(s, a) + 12, bz = heightWarRts25dV234(s, b) + 12;
    return !s.scenarioControl.sightVolumes.some(v => {
      let lo = 0, hi = 1;
      for (const [start, end, min, max] of [[a.x, b.x, v.x, v.x + v.width], [a.y, b.y, v.y, v.y + v.height], [az, bz, v.minHeight, v.maxHeight]]) {
        const d = end - start;
        if (Math.abs(d) < 1e-8) { if (start < min || start > max) return false; }
        else { const p = (min - start) / d, q = (max - start) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); if (lo > hi) return false; }
      }
      return hi > 0 && lo < 1;
    });
  }
  return clearSegmentWarRts25dV234(s.terrain, a, b, 0, s.power, true) &&
    !(s.scenarioControl?.sightScreens ?? []).some(screen => segmentRect(a, b, { ...screen, id: "steam", kind: "rock", shape: "rect", radius: 0, elevation: 0, opaque: true }, 0));
}
const sight = sightWarRts25dV234;
export function heightWarRts25dV234(s: WarRtsStateV234, p: WarRtsPointV234): number {
  const uid = "id" in p ? String(p.id) : "", c = s.scenarioControl;
  return elevationWarRts25dV234(s.terrain, p) + (c?.unitHeights?.[uid] ?? c?.levelHeights?.[c?.unitLevels?.[uid] ?? p.level ?? 0] ?? 0);
}
export function distanceWarRts25dV234(s: WarRtsStateV234, a: WarRtsPointV234, b: WarRtsPointV234): number { return s.scenarioControl?.unitLevels ? Math.hypot(a.x - b.x, a.y - b.y, heightWarRts25dV234(s, a) - heightWarRts25dV234(s, b)) : distance(a, b); }
function collides(s: WarRtsStateV234, a: WarRtsUnitV234, b: WarRtsUnitV234) { return !s.scenarioControl?.suspendedUnitIds?.includes(b.id) && (s.scenarioControl?.unitLevels?.[a.id] ?? 0) === (s.scenarioControl?.unitLevels?.[b.id] ?? 0); }
export const visionWarRts25dV234 = (s: WarRtsStateV234, u: WarRtsUnitV234) => s.scenarioControl?.nonCombatantIds?.includes(u.id) || s.scenarioControl?.visionDisabledUnitIds?.includes(u.id) ? 0 : Math.min(u.vision + (s.combatModifiers?.visionBonus[u.id] ?? 0), s.scenarioControl?.visionLimit ?? Infinity);
export function visibleWarRts25dEnemiesV234(s: WarRtsStateV234): WarRtsUnitV234[] {
  const allies = activeAllies(s);
  return s.units.filter(u => u.side === "enemy" && alive(u) && allies.some(a => visionWarRts25dV234(s, a) > 0 && distanceWarRts25dV234(s, a, u) <= visionWarRts25dV234(s, a) && sight(s, a, u)));
}
export function visiblePointWarRts25dV234(s: WarRtsStateV234, p: WarRtsPointV234): boolean {
  return activeAllies(s).some(u => visionWarRts25dV234(s, u) > 0 && distanceWarRts25dV234(s, u, p) <= visionWarRts25dV234(s, u) && sight(s, u, p));
}
function refreshFog(s: WarRtsStateV234) {
  const explored = new Set(s.explored), cols = Math.ceil(s.terrain.width / FOG), rows = Math.ceil(s.terrain.height / FOG);
  for (const unit of activeAllies(s)) {
    const vision = visionWarRts25dV234(s, unit), n = Math.ceil(vision / FOG), cx = Math.floor(unit.x / FOG), cy = Math.floor(unit.y / FOG);
    if (vision <= 0) continue;
    for (let y = Math.max(0, cy - n); y <= Math.min(rows - 1, cy + n); y++) for (let x = Math.max(0, cx - n); x <= Math.min(cols - 1, cx + n); x++) {
      const p = { x: (x + .5) * FOG, y: (y + .5) * FOG };
      if (distance(unit, p) <= vision && sight(s, unit, p)) explored.add(`${x},${y}`);
    }
  }
  s.explored = [...explored]; s.nextFogAt = s.time + .2;
}
export const WAR_RTS_FOG_SIZE_V234 = FOG;
export function terrainWarRtsUnitV234(s: WarRtsStateV234, u: WarRtsUnitV234): WarRtsTerrainV234 { return s.scenarioControl?.unitTerrain?.[u.id] ?? s.terrain; }
function planOrder(s: WarRtsStateV234, unit: WarRtsUnitV234, order: WarRtsOrderV234) {
  unit.order = copyOrder(order); unit.path = [];
  if (order.point) unit.path = findPathWarRts25dV234(terrainWarRtsUnitV234(s, unit), unit, order.point, unit.radius, s.power) ?? [];
  unit.repathAt = s.time + .65;
}
function finishOrder(s: WarRtsStateV234, u: WarRtsUnitV234) {
  const next = u.queue.shift(); if (next) planOrder(s, u, next); else { u.order = { kind: "hold" }; u.path = []; }
}
function emit(s: WarRtsStateV234, kind: WarRtsEffectV234["kind"], p: WarRtsPointV234, side: "ally" | "enemy", to?: WarRtsPointV234, sourceId?: string, targetId?: string) {
  s.effects.push({ id: s.nextEffect++, kind, ...copyPoint(p), ...(p.level !== undefined ? { level: p.level } : {}), side, life: kind === "order" ? .9 : .22, ...(to ? { toX: to.x, toY: to.y } : {}), ...(sourceId ? { sourceId } : {}), ...(targetId ? { targetId } : {}) });
  if (s.effects.length > 150) s.effects.splice(0, s.effects.length - 150);
}
export function commandWarRts25dV234(current: WarRtsStateV234, command: WarRtsCommandV234): WarRtsUpdateV234 {
  const fail = (message: string): WarRtsUpdateV234 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("La bataille est terminée.");
  if (current.scenarioControl?.managed && ["interact", "extract", "power", "stabilize", "retreat"].includes(command.kind)) return fail("Ce mandat utilise son dossier de mission : objets, opérateurs et extraction nommée.");
  if (command.kind === "pause") {
    if (typeof command.paused !== "boolean") return fail("Commande de pause invalide.");
    return { state: { ...current, paused: command.paused }, accepted: true, message: command.paused ? "Pause tactique." : "Bataille reprise." };
  }
  if (command.kind === "retreat") {
    if (!activeAllies(current).some(u => distance(u, current.terrain.extraction) <= 135)) return fail("Rejoignez le point d'extraction avant de replier les survivants.");
    const s = clone(current); s.phase = "retreat"; note(s, "Repli enregistré. Les combattants encore sur le terrain restent signalés.");
    return { state: s, accepted: true, message: s.lastMessage };
  }
  if (!("unitIds" in command) || !Array.isArray(command.unitIds) || !command.unitIds.length || command.unitIds.length > 100) return fail("Sélectionnez un ou plusieurs combattants.");
  const ids = new Set(command.unitIds), selected = current.units.filter(u => ids.has(u.id) && u.side === "ally" && alive(u));
  if (selected.length !== ids.size) return fail("La sélection contient un combattant indisponible.");
  if (command.kind === "move" || command.kind === "attack-move") {
    if (!finitePoint(command.point) || command.point.x < 0 || command.point.y < 0 || command.point.x > current.terrain.width || command.point.y > current.terrain.height) return fail("Le point demandé est hors du terrain.");
    if (command.formation && !["line", "wedge", "column"].includes(command.formation)) return fail("Formation inconnue.");
    if (command.facing !== undefined && (!Number.isFinite(command.facing) || Math.abs(command.facing) > Math.PI * 2)) return fail("Orientation invalide.");
    const center = selected.reduce((p, u) => ({ x: p.x + u.x / selected.length, y: p.y + u.y / selected.length }), { x: 0, y: 0 });
    const angle = command.facing ?? Math.atan2(command.point.y - center.y, command.point.x - center.x), cos = Math.cos(angle), sin = Math.sin(angle);
    const used: WarRtsPointV234[] = activeAllies(current).filter(u => !ids.has(u.id) && selected.some(v => collides(current, v, u))).map(copyPoint);
    const orders: { id: string; order: WarRtsOrderV234; path: WarRtsPointV234[] }[] = [];
    for (let i = 0; i < selected.length; i++) {
      const unit = selected[i], formation = command.formation ?? "wedge";
      const lateral = formation === "column" ? (i % 2 - .5) * 23 : formation === "line" ? (i - (selected.length - 1) / 2) * 24 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 21;
      const back = formation === "column" ? Math.floor(i / 2) * 26 : formation === "line" ? 0 : Math.ceil(i / 2) * 20;
      const desired = { x: command.point.x - cos * back - sin * lateral, y: command.point.y - sin * back + cos * lateral };
      const terrain = terrainWarRtsUnitV234(current, unit), goal = freePoint(terrain, desired, used, unit.radius, current.power);
      if (!goal || command.queued && unit.queue.length >= 8) return fail("Destination bloquée ou file de huit ordres déjà pleine.");
      const start = command.queued ? unit.queue.at(-1)?.point ?? unit.order.point ?? unit : unit;
      const path = findPathWarRts25dV234(terrain, start, goal, unit.radius, current.power);
      if (!path) return fail("Aucun passage praticable pour toute la formation.");
      used.push(goal); orders.push({ id: unit.id, order: { kind: command.kind, point: goal }, path });
    }
    const s = clone(current);
    for (const prepared of orders) {
      const unit = s.units.find(u => u.id === prepared.id)!;
      if (command.queued && (unit.path.length || unit.order.kind !== "hold")) unit.queue.push(prepared.order);
      else { unit.order = prepared.order; unit.path = prepared.path; if (!command.queued) unit.queue = []; }
    }
    emit(s, "order", command.point, "ally"); note(s, `${selected.length} combattant(s) : ${command.kind === "attack-move" ? "progression offensive" : "déplacement"}${command.queued ? " enchaîné" : ""}.`);
    return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "attack") {
    const target = visibleWarRts25dEnemiesV234(current).find(u => u.id === command.targetId);
    if (!target || current.scenarioControl?.nonCombatantIds?.includes(target.id)) return fail("La cible doit être hostile, vivante et réellement visible.");
    if (command.queued && selected.some(u => u.queue.length >= 8)) return fail("La file d'ordres est pleine.");
    const s = clone(current);
    for (const u of s.units.filter(u => ids.has(u.id))) {
      const order: WarRtsOrderV234 = { kind: "attack", targetId: target.id, point: copyPoint(target) };
      if (command.queued && u.order.kind !== "hold") u.queue.push(order); else { planOrder(s, u, order); u.queue = []; }
    }
    note(s, "Cible marquée. Les unités se placent à portée selon leur ligne de vue."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "power" || command.kind === "stabilize") {
    const goal = world(current.map.goal), near = selected.some(u => distance(u, goal) <= 216);
    if (!near || command.kind === "power" && !["W3-MAP02", "W3-MAP10", "W3-MAP11", "W3-MAP12"].includes(current.map.id)) return fail("Rejoignez le circuit du secteur pour l'actionner.");
    if (command.kind === "stabilize" && (current.map.id !== "W3-MAP12" || !current.power)) return fail("La stabilisation exige le sas orbital alimenté.");
    if (command.kind === "power" && current.power && current.units.some(u => alive(u) && current.terrain.obstacles.some(o => o.kind === "door" && circleRect(u, u.radius, o)))) return fail("Une unité traverse la porte : attendez avant de couper le circuit.");
    const s = clone(current);
    if (command.kind === "power") { s.power = !s.power; for (const u of s.units) if (u.order.point) planOrder(s, u, u.order); }
    else s.airlockStable = true;
    note(s, command.kind === "power" ? s.power ? "Circuit alimenté, portes ouvertes." : "Circuit coupé, portes fermées." : "Pression du sas stabilisée.");
    return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "stop" || command.kind === "hold") {
    const s = clone(current); for (const u of s.units.filter(u => ids.has(u.id))) { u.order = { kind: "hold" }; u.queue = []; u.path = []; }
    note(s, command.kind === "stop" ? "Ordres annulés. Les unités défendent leur position." : "Position tenue. Tir défensif à portée."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "interact" || command.kind === "extract") {
    const objective = current.objectives.find(o => !o.completed);
    if (command.kind === "interact" && !objective) return fail("Les objectifs sont accomplis. Rassemblez les survivants à l'extraction.");
    if (command.kind === "extract" && objective) return fail("Les trois objectifs doivent être accomplis avant l'extraction.");
    const target = command.kind === "interact" ? objective! : current.terrain.extraction;
    const s = clone(current), used: WarRtsPointV234[] = activeAllies(current).filter(u => !ids.has(u.id)).map(copyPoint);
    for (const unit of s.units.filter(u => ids.has(u.id))) {
      const p = freePoint(s.terrain, target, used, unit.radius, s.power);
      if (!p || distance(p, target) > 85) return fail("Le périmètre de l'objectif est occupé.");
      const path = findPathWarRts25dV234(s.terrain, unit, p, unit.radius, s.power);
      if (!path) return fail("Aucun passage vers l'objectif.");
      used.push(p); unit.queue = []; unit.path = path;
      unit.order = { kind: command.kind, point: p, ...(objective ? { objectiveId: objective.id } : {}) };
    }
    if (command.kind === "extract") s.extractionRequested = true;
    emit(s, "order", target, "ally"); note(s, command.kind === "interact" ? "Approche de l'objectif. L'opération commence sur place." : "Retour vers la zone d'extraction. Chaque survivant et l'escorte doivent y parvenir.");
    return { state: s, accepted: true, message: s.lastMessage };
  }
  return fail("Ordre inconnu.");
}
function moveUnit(s: WarRtsStateV234, u: WarRtsUnitV234, dt: number) {
  const terrain = terrainWarRtsUnitV234(s, u);
  while (u.path.length && distance(u, u.path[0]) < 1) u.path.shift();
  let goal = u.path[0]; if (!goal) return;
  if (s.time >= u.repathAt) {
    const stationary = s.units.filter(o => o.id !== u.id && alive(o) && collides(s, u, o) && !o.path.length && distance(o, u) < 160);
    const length = distance(u, goal), fraction = Math.min(1, 8 / length), ahead = { x: u.x + (goal.x - u.x) * fraction, y: u.y + (goal.y - u.y) * fraction };
    if (stationary.some(o => segmentCircle(u, ahead, o, u.radius + o.radius + .5))) {
      const detour = findPathWarRts25dV234(terrain, u, goal, u.radius, s.power, stationary);
      u.repathAt = s.time + .7;
      if (detour?.length) { u.path = [...detour, ...u.path.slice(1)]; goal = u.path[0]; }
    }
  }
  const d = distance(u, goal), amount = Math.min(d, u.speed * (s.scenarioControl?.movementScale[u.id] ?? 1) * dt), base = Math.atan2(goal.y - u.y, goal.x - u.x);
  const others = s.units.filter(o => o.id !== u.id && alive(o) && collides(s, u, o) && distance(o, u) < 70);
  for (const turn of [0, .45, -.45, .85, -.85, 1.25, -1.25, 1.6, -1.6, 2.1, -2.1]) {
    const angle = base + turn, p = { x: u.x + Math.cos(angle) * amount, y: u.y + Math.sin(angle) * amount };
    const gateFull = s.scenarioControl?.movementGates?.some(g => {
      const within = (v: WarRtsPointV234, r = 0) => v.x >= g.x - r && v.x <= g.x + g.width + r && v.y >= g.y - r && v.y <= g.y + g.height + r;
      return !within(u, u.radius) && within(p, u.radius) && s.units.filter(v => alive(v) && v.id !== u.id && (g.sharedLevels || collides(s, u, v)) && within(v, v.radius)).length >= g.capacity;
    });
    if (gateFull || !clearSegmentWarRts25dV234(terrain, u, p, u.radius, s.power) || others.some(o => distance(p, o) < u.radius + o.radius + .5)) continue;
    u.x = p.x; u.y = p.y; u.facing = angle;
    if (distance(u, goal) < 1) u.path.shift();
    else if (turn && !clearSegmentWarRts25dV234(terrain, u, goal, u.radius, s.power)) {
      const remainder = findPathWarRts25dV234(terrain, u, goal, u.radius, s.power);
      if (remainder) u.path = [...remainder, ...u.path.slice(1)];
    }
    return;
  }
}
function attackTarget(s: WarRtsStateV234, u: WarRtsUnitV234): WarRtsUnitV234 | null {
  if (s.scenarioControl?.passiveUnitIds.includes(u.id)) return null;
  if (u.order.kind === "move" || u.order.kind === "extract") return null;
  const stance = s.combatModifiers?.stances[u.id], zone = s.combatModifiers?.guardZones[u.id];
  if (stance === "hold-fire" && u.order.kind !== "attack") return null;
  const vision = visionWarRts25dV234(s, u);
  const enemies = s.units.filter(v => v.side !== u.side && alive(v) && !s.scenarioControl?.nonCombatantIds?.includes(v.id) && distanceWarRts25dV234(s, u, v) <= vision && sight(s, u, v) &&
    (u.order.kind === "attack" || !zone || distance(zone.anchor, v) <= zone.radius && Math.abs(Math.atan2(Math.sin(Math.atan2(v.y - u.y, v.x - u.x) - zone.facing), Math.cos(Math.atan2(v.y - u.y, v.x - u.x) - zone.facing))) <= zone.arc / 2));
  if (u.order.kind === "attack") return enemies.find(v => v.id === u.order.targetId) ?? null;
  const priority = [...(u.side === "enemy" ? s.scenarioControl?.enemyPriorityUnitIds ?? [] : []), ...(s.combatModifiers?.priorities[u.id] ?? [])];
  const rank = (v: WarRtsUnitV234) => { const i = priority.indexOf(v.id); return i < 0 ? 1000 : i; };
  return enemies.filter(v => distanceWarRts25dV234(s, u, v) <= (u.side === "enemy" || u.order.kind === "attack-move" || stance === "aggressive" ? vision : u.range))
    .sort((a, b) => rank(a) - rank(b) || distance(u, a) - distance(u, b) || a.id.localeCompare(b.id))[0] ?? null;
}
function attack(s: WarRtsStateV234, u: WarRtsUnitV234, target: WarRtsUnitV234) {
  const ranged = u.range > 70, cost = ranged ? .2 : 0;
  if (u.cooldown > 0 || u.side === "ally" && s.ravRemaining + .00001 < cost) return;
  const covered = s.terrain.covers.some(p => distance(p, target) < p.radius);
  const height = heightWarRts25dV234(s, u) - heightWarRts25dV234(s, target);
  const works = (s.combatModifiers?.covers ?? []).filter(p => p.side === target.side && distance(p, target) <= p.radius && height <= 18 &&
    clearSegmentWarRts25dV234(s.terrain, p, target, 0, s.power, true) && Math.abs(Math.atan2(Math.sin(Math.atan2(u.y - p.y, u.x - p.x) - p.facing), Math.cos(Math.atan2(u.y - p.y, u.x - p.x) - p.facing))) <= p.arc / 2);
  const flat = Math.max(0, ...works.map(p => p.flat)), defense = Math.max(0, ...works.map(p => p.defense));
  const damage = Math.round(Math.max(1, (u.attack - Math.max(covered ? 1 : 0, flat) + (height > 18 ? 1 : 0)) / (1 + defense)) * 1000) / 1000;
  if (u.side === "ally") s.ravRemaining = Math.max(0, Math.round((s.ravRemaining - cost) * 1000) / 1000);
  u.cooldown = ranged ? 1.45 : .95; u.facing = Math.atan2(target.y - u.y, target.x - u.x);
  target.hp = Math.max(0, target.hp - damage);
  emit(s, "shot", u, u.side, target, u.id, target.id); emit(s, "impact", target, target.side, undefined, u.id, target.id);
  if (target.hp === 0) { target.status = "down"; target.path = []; target.queue = []; target.order = { kind: "hold" }; }
}
function windowBlocked(s: WarRtsStateV234, o: WarRtsObjectiveV234) {
  return !!o.requiresWindow && Math.floor(s.time / 3) % 8 >= 3 && Math.floor(s.time / 3) % 8 <= 4;
}
function processObjectives(s: WarRtsStateV234, dt: number) {
  const objective = s.objectives.find(o => !o.completed); if (!objective) return;
  const operators = activeAllies(s).filter(u => u.order.kind === "interact" && u.order.objectiveId === objective.id && distance(u, objective) <= 90);
  if (!operators.length) { objective.progress = 0; return; }
  if (objective.requiresPower && !s.power || objective.requiresPressure && !s.airlockStable || windowBlocked(s, objective)) return;
  const contested = s.units.some(u => u.side === "enemy" && alive(u) && distance(u, objective) < 115 && sight(s, u, objective));
  if (contested) { if (["hold", "protect", "secure", "route"].includes(objective.kind)) objective.progress = 0; return; }
  objective.progress = Math.min(objective.required, objective.progress + dt);
  if (objective.progress < objective.required) return;
  objective.completed = true;
  if (s.objectives.indexOf(objective) === 1 && s.escort) {
    const carrier = operators.slice().sort((a, b) => distance(a, s.escort!) - distance(b, s.escort!))[0];
    if (distance(carrier, s.escort) > 95) { objective.completed = false; objective.progress = objective.required; return; }
    s.escort.secured = true; s.escort.carrierId = carrier.id;
  }
  for (const u of operators) finishOrder(s, u);
  note(s, `Objectif accompli : ${objective.title}.`);
}
function processEscort(s: WarRtsStateV234, dt: number) {
  const escort = s.escort; if (!escort || !escort.secured || escort.extracted) return;
  let carrier = s.units.find(u => u.id === escort.carrierId && alive(u));
  if (!carrier) {
    escort.carrierId = null;
    carrier = activeAllies(s).filter(u => distance(u, escort) <= 55).sort((a, b) => distance(a, escort) - distance(b, escort))[0];
    if (!carrier) return; escort.carrierId = carrier.id;
  }
  if (cargo(escort)) { escort.x = carrier.x; escort.y = carrier.y; return; }
  if (distance(carrier, escort) <= 26) return;
  const path = findPathWarRts25dV234(s.terrain, escort, carrier, 7, s.power); if (!path?.length) return;
  const target = path[0], d = distance(escort, target), step = Math.min(d, 78 * dt);
  escort.x += (target.x - escort.x) / d * step; escort.y += (target.y - escort.y) / d * step;
}
function update(s: WarRtsStateV234, dt: number) {
  const previousEnvironmentBeat = Math.floor((s.time + 1e-8) / 3);
  s.time += dt;
  for (const effect of s.effects) effect.life -= dt;
  s.effects = s.effects.filter(e => e.life > 0);
  for (const u of s.units) {
    if (!alive(u)) continue; u.cooldown = Math.max(0, u.cooldown - dt);
    if (s.scenarioControl?.suspendedUnitIds?.includes(u.id)) continue;
    const target = attackTarget(s, u);
    if (target && distanceWarRts25dV234(s, u, target) <= u.range && sight(s, u, target)) { attack(s, u, target); continue; }
    const pursue = target && (u.side === "enemy" || u.order.kind === "attack" || u.order.kind === "attack-move" || s.combatModifiers?.stances[u.id] === "aggressive") && (s.scenarioControl?.unitLevels?.[u.id] ?? 0) === (s.scenarioControl?.unitLevels?.[target.id] ?? 0);
    if (pursue && s.time >= u.repathAt) {
      const angle = Math.atan2(u.y - target.y, u.x - target.x), desired = { x: target.x + Math.cos(angle) * u.range * .76, y: target.y + Math.sin(angle) * u.range * .76 };
      const terrain = terrainWarRtsUnitV234(s, u), goal = freePoint(terrain, desired, [], u.radius, s.power);
      if (goal) u.path = findPathWarRts25dV234(terrain, u, goal, u.radius, s.power) ?? [];
      u.repathAt = s.time + .7;
      if (u.order.kind === "attack") u.order.point = copyPoint(target);
    }
    if (u.order.kind === "attack" && !target && !u.path.length) { finishOrder(s, u); continue; }
    moveUnit(s, u, dt);
    if (!u.path.length && !pursue) {
      if (u.order.kind === "move") finishOrder(s, u);
      else if (u.order.kind === "attack-move") {
        if (u.order.point && distance(u, u.order.point) > 5 && s.time >= u.repathAt) { u.path = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), u, u.order.point, u.radius, s.power) ?? []; u.repathAt = s.time + .7; }
        else if (!u.order.point || distance(u, u.order.point) <= 5) finishOrder(s, u);
      }
    }
  }
  const environmentBeat = Math.floor((s.time + 1e-8) / 3);
  if (!s.scenarioControl?.managed && environmentBeat > previousEnvironmentBeat && [3, 4].includes(environmentBeat % 8)) {
    for (const u of s.units) if (alive(u) && s.terrain.hazards.some(p => distance(p, u) <= p.radius)) {
      u.hp = Math.max(0, u.hp - 2); emit(s, "impact", u, u.side, undefined, undefined, u.id);
      if (u.hp === 0) { u.status = "down"; u.path = []; u.queue = []; u.order = { kind: "hold" }; }
    }
    if (!s.scenarioControl?.managed && s.escort?.secured && s.terrain.hazards.some(p => distance(p, s.escort!) <= p.radius)) s.escort.hp = Math.max(0, s.escort.hp - 2);
  }
  if (!s.scenarioControl?.managed) { processObjectives(s, dt); processEscort(s, dt); }
  if (!s.scenarioControl?.managed && !activeAllies(s).length) { s.phase = "defeat"; note(s, "Tous les combattants sont hors de combat."); }
  else if (!s.scenarioControl?.managed && s.escort && s.escort.hp <= 0) { s.phase = "defeat"; note(s, "L'escorte a été perdue dans le danger régional."); }
  if (!s.scenarioControl?.managed && s.phase === "active" && s.extractionRequested && activeAllies(s).length > 0 && s.objectives.every(o => o.completed) && activeAllies(s).every(u => distance(u, s.terrain.extraction) <= 140) &&
    (!s.escort || s.escort.secured && s.escort.hp > 0 && distance(s.escort, s.terrain.extraction) <= 95 && (!cargo(s.escort) || s.units.some(u => u.id === s.escort?.carrierId && alive(u))))) {
    s.phase = "victory"; if (s.escort) s.escort.extracted = true;
    for (const u of activeAllies(s)) { u.status = "evacuated"; u.path = []; u.queue = []; }
    note(s, "Objectifs accomplis et survivants extraits. Mission terminée.");
  }
  if (s.time >= s.nextFogAt) refreshFog(s);
}
/** dt is seconds. Long suspension gaps are capped at 250 ms; callers should
 * pause on hidden tabs. Integration uses substeps <= 1/30 s for swept collision. */
export function stepWarRts25dV234(current: WarRtsStateV234, seconds: number): WarRtsStateV234 {
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), s = clone(current);
  for (let i = 0; i < count && s.phase === "active"; i++) update(s, duration / count);
  return s;
}

export type WarRts25dStateV234 = WarRtsStateV234;
export type WarRts25dUnitV234 = WarRtsUnitV234;
export type WarRts25dCommandV234 = WarRtsCommandV234;
export type WarRts25dPointV234 = WarRtsPointV234;
export const currentWarRtsObjectiveV234 = (s: WarRtsStateV234) => s.objectives.find(o => !o.completed) ?? null;
export function warRtsEnvironmentalWindowV234(s: WarRtsStateV234) {
  const beat = Math.floor((s.time + 1e-8) / 3);
  return { active: [3, 4].includes(beat % 8), secondsUntilChange: 3 - s.time % 3, cycle: beat % 8 };
}
export function warRtsObjectiveStatusV234(s: WarRtsStateV234): string {
  const o = currentWarRtsObjectiveV234(s);
  if (!o) return "Objectifs accomplis : rassemblez les survivants et l'escorte à l'extraction.";
  if (o.requiresPower && !s.power) return "Rétablissez le circuit près de l'objectif.";
  if (o.requiresPressure && !s.airlockStable) return "Stabilisez la pression du sas alimenté.";
  if (windowBlocked(s, o)) return "Fenêtre environnementale fermée : maintenez la position.";
  if (s.units.some(u => u.side === "enemy" && alive(u) && distance(u, o) < 115 && visibleWarRts25dEnemiesV234(s).some(e => e.id === u.id))) return "Objectif contesté : sécurisez son périmètre.";
  return o.progress > 0 ? `Opération en cours : ${Math.floor(o.progress)} / ${o.required} s.` : "Rejoignez le repère et donnez l'ordre Objectif.";
}

/** A dedicated exercise snapshot. Immutable stats, the selected source workbook
 * and terrain are rebuilt at load; no serialized value can replace those data. */
export function serializeWarRts25dV234(s: WarRtsStateV234): string {
  return JSON.stringify({ version: 234, mode: "free-exercise", sourceSha: s.sourceSha, missionId: s.mission.id,
    phase: s.phase, paused: s.paused, time: s.time, ravRemaining: s.ravRemaining, power: s.power,
    airlockStable: s.airlockStable, extractionRequested: s.extractionRequested,
    units: s.units.map(u => ({ id: u.id, x: u.x, y: u.y, hp: u.hp, facing: u.facing, cooldown: u.cooldown,
      status: u.status, order: u.order, path: u.path, queue: u.queue, repathAt: u.repathAt })),
    objectives: s.objectives.map(o => ({ id: o.id, progress: o.progress, completed: o.completed })),
    escort: s.escort, explored: s.explored, lastMessage: s.lastMessage, log: s.log });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const bounded = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
export function restoreWarRts25dV234(raw: unknown, rules: Rules, reinforcementRoster: readonly { unitId: string; squadId: string }[] = [], policy?: WarRtsRestorePolicyV234): WarRtsStateV234 | null {
  try {
    if (typeof raw === "string" && raw.length > 500000) return null;
    const v: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(v) || v.version !== 234 || v.mode !== "free-exercise" || v.sourceSha !== rules.metadata.sha256 || typeof v.missionId !== "string") return null;
    const s = createWarRts25dV234(v.missionId, rules);
    if (policy?.terrain) s.terrain = policy.terrain;
    // V235 may restore paid arrivals, using source-derived profiles only. The
    // caller validates its payment ledger; snapshots never provide unit stats.
    if (reinforcementRoster.length > 16 || new Set(reinforcementRoster.map(r => r.squadId)).size !== reinforcementRoster.length) return null;
    const used = s.units.map(copyPoint);
    for (const entry of reinforcementRoster) {
      const def = rules.units.find(u => u.id === entry.unitId);
      if (!def || !new RegExp(`^W235-${s.mission.id}-RENFORT-[1-9][0-9]{0,4}$`).test(entry.squadId)) return null;
      s.units.push(...makeWarRtsMembersV234(def, entry.squadId, "ally", s.terrain.extraction, s.terrain, used, s.power));
    }
    if (!["active", "victory", "defeat", "retreat"].includes(String(v.phase)) || typeof v.paused !== "boolean" || !bounded(v.time, 0, 259200) || !bounded(v.ravRemaining, 0, s.initialRav) ||
      typeof v.power !== "boolean" || typeof v.airlockStable !== "boolean" || typeof v.extractionRequested !== "boolean") return null;
    s.phase = v.phase as WarRtsStateV234["phase"]; s.paused = v.paused; s.time = v.time; s.ravRemaining = v.ravRemaining;
    s.power = v.power; s.airlockStable = v.airlockStable; s.extractionRequested = v.extractionRequested;
    if (!Array.isArray(v.units) || v.units.length !== s.units.length || new Set(v.units.map(u => record(u) ? u.id : null)).size !== s.units.length) return null;
    const ids = new Set(s.units.map(u => u.id));
    function validOrder(value: unknown, terrain = s.terrain): value is WarRtsOrderV234 {
      if (!record(value) || !["move", "attack-move", "attack", "hold", "interact", "extract"].includes(String(value.kind))) return false;
      if ((value.kind !== "hold" || value.point !== undefined) && (!finitePoint(value.point) || !canStandWarRts25dV234(value.kind === "attack" ? s.terrain : terrain, value.point, RADIUS, true))) return false;
      if (value.kind === "attack" && (typeof value.targetId !== "string" || !ids.has(value.targetId))) return false;
      if (value.kind === "interact" && !s.objectives.some(o => o.id === value.objectiveId)) return false;
      return true;
    }
    for (const original of s.units) {
      const u = v.units.find((item: unknown) => record(item) && item.id === original.id);
      const terrain = policy?.unitTerrain?.[original.id] ?? s.terrain;
      if (!record(u) || !finitePoint(u) || (!(policy?.downInDynamicSolids && u.status === "down" && u.x >= 0 && u.y >= 0 && u.x <= s.terrain.width && u.y <= s.terrain.height) && !canStandWarRts25dV234(terrain, u, original.radius, s.power || u.status === "down")) || !bounded(u.hp, 0, original.maxHp) ||
        !bounded(u.facing, -Math.PI * 2, Math.PI * 2) || !bounded(u.cooldown, 0, 10) || !bounded(u.repathAt, 0, s.time + 10) ||
        !["active", "down", "evacuated"].includes(String(u.status)) || (u.hp === 0) !== (u.status === "down") ||
        u.status === "evacuated" && (original.side !== "ally" && !policy?.evacuatedEnemyIds?.includes(original.id) || !policy?.missionManaged && s.phase !== "victory") ||
        !validOrder(u.order, terrain) || !Array.isArray(u.path) || u.path.length > 1000 || !Array.isArray(u.queue) || u.queue.length > 8 || !u.queue.every(o => validOrder(o, terrain))) return null;
      let previous: WarRtsPointV234 = u;
      for (const p of u.path) {
        if (!finitePoint(p) || !clearSegmentWarRts25dV234(terrain, previous, p, original.radius, s.power)) return null;
        previous = p;
      }
      Object.assign(original, { x: u.x, y: u.y, hp: u.hp, facing: u.facing, cooldown: u.cooldown, status: u.status,
        order: copyOrder(u.order), path: (u.path as WarRtsPointV234[]).map(copyPoint), queue: (u.queue as WarRtsOrderV234[]).map(copyOrder), repathAt: u.repathAt });
    }
    const living = s.units.filter(alive);
    for (let i = 0; i < living.length; i++) for (let j = i + 1; j < living.length; j++) if (!policy?.nonCollidingUnitIds?.includes(living[i].id) && !policy?.nonCollidingUnitIds?.includes(living[j].id) && (policy?.unitLevels?.[living[i].id] ?? 0) === (policy?.unitLevels?.[living[j].id] ?? 0) && distance(living[i], living[j]) < living[i].radius + living[j].radius - .05) return null;
    if (!Array.isArray(v.objectives) || v.objectives.length !== s.objectives.length) return null;
    let incomplete = false;
    for (let i = 0; i < s.objectives.length; i++) {
      const saved = v.objectives[i], objective = s.objectives[i];
      if (!record(saved) || saved.id !== objective.id || !bounded(saved.progress, 0, objective.required) || typeof saved.completed !== "boolean" ||
        saved.completed && (incomplete || saved.progress !== objective.required) || incomplete && saved.progress !== 0) return null;
      objective.completed = saved.completed; objective.progress = saved.progress; if (!saved.completed) incomplete = true;
    }
    if (s.escort && policy?.managedEscortId === s.escort.id && v.escort === null) s.escort = null;
    if (s.escort) {
      const e = v.escort;
      if (!record(e) || e.id !== s.escort.id || e.kind !== s.escort.kind || e.isNeutral !== s.escort.isNeutral || !finitePoint(e) ||
        !canStandWarRts25dV234(s.terrain, e, 7, s.power) || !bounded(e.hp, 0, 8) || typeof e.secured !== "boolean" || typeof e.extracted !== "boolean" ||
        e.carrierId !== null && (typeof e.carrierId !== "string" || !s.units.some(u => u.id === e.carrierId && u.side === "ally")) ||
        e.secured !== s.objectives[1].completed || e.extracted && (s.phase !== "victory" || !e.secured)) return null;
      Object.assign(s.escort, { x: e.x, y: e.y, hp: e.hp, secured: e.secured, extracted: e.extracted, carrierId: e.carrierId });
    } else if (v.escort !== null) return null;
    const cols = Math.ceil(s.terrain.width / FOG), rows = Math.ceil(s.terrain.height / FOG);
    if (!Array.isArray(v.explored) || v.explored.length > cols * rows || new Set(v.explored).size !== v.explored.length ||
      !v.explored.every((key: unknown) => typeof key === "string" && /^\d{1,3},\d{1,3}$/.test(key) && Number(key.split(",")[0]) < cols && Number(key.split(",")[1]) < rows) ||
      typeof v.lastMessage !== "string" || v.lastMessage.length > 1000 || !Array.isArray(v.log) || v.log.length > 30 || !v.log.every((x: unknown) => typeof x === "string" && x.length <= 1200)) return null;
    if (!policy?.missionManaged && s.phase === "victory" && (s.objectives.some(o => !o.completed) || s.units.some(u => u.side === "ally" && u.status === "active") || s.escort && !s.escort.extracted)) return null;
    if (!policy?.missionManaged && s.phase === "defeat" && activeAllies(s).length && (!s.escort || s.escort.hp > 0)) return null;
    s.explored = [...v.explored] as string[]; s.log = [...v.log] as string[]; s.lastMessage = v.lastMessage; s.nextFogAt = s.time;
    return s;
  } catch { return null; }
}
