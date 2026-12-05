import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visionWarRts25dV234,
  elevationWarRts25dV234, type WarRtsPointV234, type WarRtsUnitV234,
  type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import { commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236,
  copyWarRtsStateV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236 } from "./clanWarRtsTacticsV236";
import {
  createWarRts25dV241, commandWarRts25dV241, stepWarRts25dV241, serializeWarRts25dV241, restoreWarRts25dV241,
  warRtsMissionContractV241, warRtsMissionActionsV241, warRtsMissionTargetsV241, warRtsMissionObjectivesV241,
  warRtsMissionExitV241, warRtsMissionCanRetreatV241, warRtsMissionSignalActiveV241,
  warRtsUnitLevelV241, warRtsUnitStateV241, warRtsPointElevationV241, warRtsVisiblePointV241,
  WAR_RTS_PHYSICAL_MISSION_IDS_V241, type WarRtsStateV241, type WarRtsCommandV241,
  type WarRtsCommonMissionV241, type WarRtsMissionActionV241, type WarRtsMissionTargetV241, type WarRtsMissionObjectiveV241,
} from "./clanWarRtsBeaconMissionsV241";
import type { WarRtsMissionObjectV239, WarRtsMissionDeviceV239, WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
import type { WarRtsMissionOrderV238 } from "./clanWarRtsExtendedMissionsV238";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
export type { WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
export type WarRtsCommandV242 = WarRtsCommandV241;
export type WarRts25dCommandV242 = WarRtsCommandV242;
export type WarRtsMissionActionV242 = WarRtsMissionActionV241;
export type WarRtsMissionTargetV242 = WarRtsMissionTargetV241;
export type WarRtsMissionObjectiveV242 = WarRtsMissionObjectiveV241;
export interface WarRtsPassageTraceV242 extends WarRtsMissionDeviceV239 {
  trackKind: "human" | "prey"; identifiedAt: number | null;
}
export interface WarRtsTravelerV242 extends Point {
  id: string; label: string; visualId: "human-traveler-a" | "human-traveler-b";
  phase: "walking" | "waiting" | "arrived"; facing: number; moving: boolean; motionSeconds: number;
  path: Point[]; waypointIndex: number; distanceTravelled: number; crossedAt: number | null; arrivedAt: number | null;
  waitingReason: "departure" | "trap" | "obstruction" | "danger" | null;
}
export interface WarRtsTravelerSightingV242 extends Point {
  id: string; label: string; observedAt: number; phase: WarRtsTravelerV242["phase"];
}
export interface WarRtsPassageTrapV242 extends WarRtsMissionObjectV239 {
  placement: "on-path" | "folded" | "carried" | "armed" | "spent" | "returned";
  disarmedAt: number | null; armedAt: number | null; triggeredBy: string | null; triggeredAt: number | null;
}
export interface WarRtsPassagePresentationV242 {
  mandate: string;
  traces: { id: string; label: string; x: number; y: number; known: boolean; identified: boolean; trackKind: "human" | "prey" | null; progress: number; required: number }[];
  travelers: WarRtsTravelerV242[];
  lastSeen: WarRtsTravelerSightingV242[];
  observedArrivals: string[];
  observation: { x: number; y: number; id: string; current: boolean; observedAt: number | null; crossingCount: number | null; observerIds: string[] };
  trap: WarRtsPassageTrapV242 | null; trapVisible: boolean; trapObservedAt: number | null;
  defense: { choice: "bank" | "rocks" | null; x: number; y: number; progress: number; required: number; occupiedUnitIds: string[]; securedAt: number | null };
  passageOpen: boolean; witnessedCrossings: string[];
  rivals: { id: string; x: number; y: number }[];
}
export interface WarRtsCommonMissionV242 extends Omit<WarRtsCommonMissionV241, "version"> {
  version: 237 | 238 | 239 | 240 | 241 | 242; ford: WarRtsPassagePresentationV242 | null;
}
export interface WarRtsPassageOrderV242 extends WarRtsMissionOrderV238 {
  operation: "identify" | "disarm" | "pickup" | "arm" | "watch" | "defend"; level: 0;
}
interface RivalPlanV242 {
  unitId: string; approach: "bridge" | "ford" | "south" | "retreat"; waypoint: number;
  lastContact: (Point & { unitId: string; observedAt: number }) | null;
  guardObservedAt: number | null;
}
export interface WarRtsPassageMissionV242 extends Omit<WarRtsCommonMissionV242, "version" | "ford" | "objects" | "devices" | "orders"> {
  version: 242; mode: "physical"; objects: WarRtsPassageTrapV242[]; devices: WarRtsMissionDeviceV239[]; orders: WarRtsPassageOrderV242[];
  traces: WarRtsPassageTraceV242[]; trap: WarRtsPassageTrapV242; trapSighting: { trap: WarRtsPassageTrapV242; observedAt: number } | null; travelers: WarRtsTravelerV242[];
  lastSeen: WarRtsTravelerSightingV242[]; observedArrivals: string[]; witnessedCrossings: string[];
  observation: WarRtsMissionDeviceV239; observedAt: number | null; crossingCount: number | null;
  defense: WarRtsPassagePresentationV242["defense"];
  rivalPlans: RivalPlanV242[]; nextEnemyAt: number; originalTerrain: WarRtsTerrainV234;
}
export interface WarRtsStateV242 extends WarRtsStateV241 { missionV242: WarRtsPassageMissionV242 | null }
export type WarRts25dStateV242 = WarRtsStateV242;
export interface WarRtsUpdateV242 { state: WarRtsStateV242; accepted: boolean; message: string }
export const WAR_RTS_PHYSICAL_MISSION_IDS_V242 = [...WAR_RTS_PHYSICAL_MISSION_IDS_V241, "W3-RTS11"] as const;
export const isWarRtsPhysicalMissionV242 = (id: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V242 as readonly string[]).includes(id);
/** W3 supplies the mandate, MAP06 and five allied / seven rival people. The
 * two adult travelers, geometry, timings and single reusable trap are authored
 * exercise parameters, not named canonical people or universal Yautja law. */
export const WAR_RTS_PASSAGE_BALANCE_V242 = {
  interactionRadius: 52, exitRadius: 100, identifySeconds: 3, disarmSeconds: 4, pickupSeconds: 2,
  armSeconds: 4, defenseSeconds: 16, travelerSpeed: 34, departureAt: 15,
  carryingSpeed: .72, fordSpeed: .7, deepFordSpeed: .45, probeAt: 45, snareSeconds: 5,
} as const;
const B = WAR_RTS_PASSAGE_BALANCE_V242, SOURCE = "W3-RTS11";
const id = (name: string) => `W242-${SOURCE}-${name}`;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV242) => s.units.filter(u => u.side === "ally" && alive(u));
const within = (p: Point, r: Point & { width: number; height: number }, margin = 0) => p.x >= r.x - margin && p.x <= r.x + r.width + margin && p.y >= r.y - margin && p.y <= r.y + r.height + margin;
const HUMAN_CORRIDOR = { x: 460, y: 982, width: 1760, height: 100 };
const BANK = { x: 850, y: 730 }, ROCKS = { x: 1500, y: 1300 }, WATCH = { x: 950, y: 920 };
const TRAP_BANK = { x: 940, y: 665 }, TRAP_ROCKS = { x: 1440, y: 1240 };
const EXIT = { x: 252, y: 1260 }, FORD_VIEW = [{ x: 1000, y: 1020 }, { x: 1240, y: 1020 }];
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV242, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function rect(key: string, r: Point & { width: number; height: number }, kind: "water" | "rock" = "rock", opaque = true): WarRtsObstacleV234 { return { id: id(key), ...r, kind, shape: "rect", radius: 0, elevation: opaque ? 60 : 0, opaque }; }
function free(t: WarRtsTerrainV234, p: Point, used: Point[] = [], radius = 8): Point {
  for (let ring = 0; ring < 18; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) { const q = { x: p.x + Math.cos(k * Math.PI / 8) * ring * 15, y: p.y + Math.sin(k * Math.PI / 8) * ring * 15 }; if (canStandWarRts25dV234(t, q, radius, false) && used.every(u => dist(u, q) >= radius * 2 + 5)) return q; }
  throw new Error("Accès physique indisponible au gué.");
}
function device(key: string, label: string, p: Point, seconds: number): WarRtsMissionDeviceV239 { return { id: id(key), label, kind: "observation", ...p, level: 0, radius: B.interactionRadius, phase: "idle", progress: 0, required: seconds, integrity: 1, maxIntegrity: 1, operatorIds: [], sourceId: SOURCE }; }
export function createWarRts25dV242(missionId: string, rules: Rules): WarRtsStateV242 {
  const s: WarRtsStateV242 = { ...createWarRts25dV241(missionId, rules), missionV242: null };
  if (missionId !== SOURCE) return s;
  const source = rules.entries.find(e => e.id === SOURCE), map = rules.entries.find(e => e.id === "W3-MAP06");
  if (!source || !map || source.fields.find(f => f.column === "C")?.value !== "W3-MAP06" || s.terrain.width !== 2304 || s.terrain.height !== 1728) throw new Error("Source RTS11/MAP06 incompatible.");
  const ground: WarRtsTerrainV234 = { ...s.tacticsV236.baseTerrain, start: EXIT, extraction: EXIT, observation: WATCH, hazards: [],
    covers: [{ ...BANK, radius: 70 }, { ...ROCKS, radius: 75 }, { x: 1320, y: 730, radius: 45 }],
    obstacles: [rect("river-north", { x: 1000, y: 0, width: 200, height: 520 }, "water", false),
      rect("river-middle", { x: 1000, y: 592, width: 200, height: 360 }, "water", false),
      rect("river-south", { x: 1000, y: 1112, width: 200, height: 328 }, "water", false),
      rect("river-end", { x: 1000, y: 1548, width: 200, height: 180 }, "water", false),
      rect("west-tree", { x: 720, y: 470, width: 90, height: 120 }), rect("east-rock", { x: 1545, y: 800, width: 160, height: 130 }),
      rect("south-rock", { x: 1550, y: 1170, width: 120, height: 90 }), rect("reed-root", { x: 620, y: 1380, width: 100, height: 100 })] };
  replaceWarRtsBaseTerrainV236(s, ground);
  for (const plan of s.tacticsV236.enemyPlans) { plan.goal = free(ground, plan.goal); }
  const used: Point[] = [];
  for (const [i, u] of allies(s).entries()) { Object.assign(u, free(ground, { x: 460 + i * 27, y: 1180 }, used)); used.push(pt(u)); halt(u); }
  const foes = s.units.filter(u => u.side === "enemy");
  for (const [i, u] of foes.entries()) { Object.assign(u, free(ground, { x: 1630 + i * 32, y: 580 + i % 2 * 35 }, used)); used.push(pt(u)); halt(u); }
  if (allies(s).length !== 5 || foes.length !== 7) throw new Error("Effectif source RTS11 incompatible.");
  const traces: WarRtsPassageTraceV242[] = [
    { ...device("human-tracks", "Empreintes du chemin de rive", { x: 735, y: 1008 }, B.identifySeconds), trackKind: "human", identifiedAt: null },
    { ...device("prey-tracks", "Empreintes près des dalles", { x: 790, y: 868 }, B.identifySeconds), trackKind: "prey", identifiedAt: null },
  ];
  const trap: WarRtsPassageTrapV242 = { id: id("trap"), label: "Piège identifié du passage", kind: "cargo", x: 970, y: 1032, level: 0, status: "ground", carrierId: null, identified: false, sourceId: SOURCE, load: 1, eligibleRoleIds: ["W3-U16"], destinationId: null, placement: "on-path", disarmedAt: null, armedAt: null, triggeredBy: null, triggeredAt: null };
  const travelers: WarRtsTravelerV242[] = [0, 1].map(n => { const p = { x: 540 - n * 42, y: 1014 + n * 40 }; return { id: id(`traveler-${n + 1}`), label: `Voyageur adulte ${n + 1}`, visualId: n ? "human-traveler-b" : "human-traveler-a", ...p, phase: "waiting", facing: 0, moving: false, motionSeconds: 0, path: [p, { x: 2170, y: p.y }], waypointIndex: 1, distanceTravelled: 0, crossedAt: null, arrivedAt: null, waitingReason: "departure" }; });
  const observation = device("watch", "Observatoire de la berge", WATCH, 0);
  s.missionV242 = { version: 242, mode: "physical", sourceId: SOURCE, sourceCells: [...source.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M", "N"].includes(f.column)).map(f => f.cell), ...map.fields.filter(f => ["F", "G", "H", "I", "J", "K", "L"].includes(f.column)).map(f => `W3-MAP06:${f.cell}`)],
    objects: [trap], devices: [...traces, observation], orders: [], traces, trap, trapSighting: null, travelers, lastSeen: [], observedArrivals: [], witnessedCrossings: [], observation, observedAt: null, crossingCount: null,
    defense: { choice: null, ...BANK, progress: 0, required: B.defenseSeconds, occupiedUnitIds: [], securedAt: null },
    extraction: { ...EXIT, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    report: { result: "active", summary: "Distinguer les pistes, libérer le gué et tenir le passage annoncé.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false },
    weather: { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] },
    routes: [{ id: id("bridge"), label: "Pont de racines · un passage à la fois", kind: "bridge", x: 1000, y: 520, width: 200, height: 72, capacity: 1, maxLoad: 1, entry: { x: 955, y: 556 }, exit: { x: 1245, y: 556 }, occupiedUnitIds: [], crossedUnitIds: [] },
      { id: id("ford"), label: "Gué des voyageurs", kind: "ford", x: 1000, y: 952, width: 200, height: 160, capacity: 3, maxLoad: 3, entry: { x: 950, y: 1032 }, exit: { x: 1250, y: 1032 }, occupiedUnitIds: [], crossedUnitIds: [] },
      { id: id("deep-ford"), label: "Détour sud · eau profonde", kind: "ford", x: 1000, y: 1440, width: 200, height: 108, capacity: 2, maxLoad: 3, entry: { x: 955, y: 1494 }, exit: { x: 1245, y: 1494 }, occupiedUnitIds: [], crossedUnitIds: [] }],
    hazards: [], transports: [], groups: [], levels: [{ id: 0, label: "Berges, racines et gués", elevation: 0, walkableRects: [{ x: 0, y: 0, width: 1000, height: 1728 }, { x: 1200, y: 0, width: 1104, height: 1728 }, { x: 1000, y: 520, width: 200, height: 72 }, { x: 1000, y: 952, width: 200, height: 160 }, { x: 1000, y: 1440, width: 200, height: 108 }] }],
    connections: [], unitLevels: Object.fromEntries(s.units.map(u => [u.id, 0])), transits: [], boarding: null, tide: null, separated: null, prey: null, cargo: null, beacon: null,
    rivalPlans: foes.map(u => ({ unitId: u.id, approach: "bridge", waypoint: 0, lastContact: null, guardObservedAt: null })), nextEnemyAt: 0, originalTerrain: ground };
  sync(s); controls(s); s.explored = []; s.nextFogAt = 0;
  note(s, "Mandat du clan : assurer cette traversée et repousser la force rivale. Les voyageurs suivent leur trajet ; ils ne sont ni des cibles ni des recrues.");
  return s;
}
function clone(s: WarRtsStateV242): WarRtsStateV242 {
  const old = s.missionV242!, m = structuredClone({ ...old, originalTerrain: undefined }) as unknown as WarRtsPassageMissionV242;
  m.originalTerrain = old.originalTerrain; m.objects = [m.trap]; m.devices = [...m.traces, m.observation];
  return { ...copyWarRtsStateV236(s), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: m };
}
function seen(s: WarRtsStateV242, u: WarRtsUnitV234, p: Point) { return alive(u) && dist(u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p); }
function near(s: WarRtsStateV242, u: WarRtsUnitV234, p: Point, radius: number = B.interactionRadius) { return alive(u) && dist(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, 0, s.power); }
function contested(s: WarRtsStateV242, p: Point, radius = 100) { return s.units.some(u => u.side === "enemy" && alive(u) && dist(u, p) < radius && sightWarRts25dV234(s, u, p)); }
function emptyHands(s: WarRtsStateV242, u: WarRtsUnitV234) { return s.missionV242!.trap.carrierId !== u.id && !(s.logisticsV235.carriedRav[u.id] > 0) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id); }
function route(s: WarRtsStateV242, u: WarRtsUnitV234, p: Point) { const path = findPathWarRts25dV234(s.terrain, u, p, u.radius, s.power); if (!path) return false; u.order = { kind: "move", point: pt(p) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true; }
function watchers(s: WarRtsStateV242) { const m = s.missionV242!; return m.orders.filter(o => o.operation === "watch" && o.phase === "maintain").flatMap(o => o.unitIds).filter(uid => { const u = s.units.find(v => v.id === uid); return u && near(s, u, m.observation) && emptyHands(s, u) && FORD_VIEW.every(p => seen(s, u, p)); }); }
function passageOpen(s: WarRtsStateV242) { const m = s.missionV242!; return m.trap.placement !== "on-path" && !(m.trap.placement === "armed" && within(m.trap, HUMAN_CORRIDOR, 55)) && m.travelers.every(t => !!findPathWarRts25dV234(s.terrain, t.path[0], t.path[1], 9, s.power)); }
function segmentDistance(p: Point, a: Point, b: Point) { const dx = b.x - a.x, dy = b.y - a.y, dd = dx * dx + dy * dy, f = dd ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / dd)) : 0; return dist(p, { x: a.x + dx * f, y: a.y + dy * f }); }
function controls(s: WarRtsStateV242) {
  const m = s.missionV242!, frozen = m.orders.filter(o => o.phase !== "approach" && o.operation !== "defend").flatMap(o => o.unitIds), movementScale: Record<string, number> = {};
  for (const u of s.units) {
    const crossing = m.routes.find(r => r.kind === "ford" && within(u, r));
    let scale = m.trap.carrierId === u.id ? B.carryingSpeed : 1;
    if (crossing) scale *= crossing.id.endsWith("deep-ford") ? B.deepFordSpeed : B.fordSpeed;
    if (m.trap.triggeredBy === u.id && m.trap.triggeredAt !== null && s.time < m.trap.triggeredAt + B.snareSeconds) scale *= .12;
    const next = u.path[0];
    if (next && m.travelers.some(t => t.phase !== "arrived" && segmentDistance(t, u, { x: u.x + (next.x - u.x) / Math.max(1, dist(u, next)) * 13, y: u.y + (next.y - u.y) / Math.max(1, dist(u, next)) * 13 }) < u.radius + 10)) scale = 0;
    movementScale[u.id] = scale;
    // The local rules of engagement require a clear line around travelers.
    // Neither side receives their coordinates as an attack target.
    const target = u.order.kind === "attack" ? s.units.find(v => v.id === u.order.targetId && alive(v)) : s.units.filter(v => v.side !== u.side && alive(v) && seen(s, u, v)).sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (target && m.travelers.some(t => t.phase !== "arrived" && segmentDistance(t, u, target) < 22 && dist(t, u) < dist(target, u))) frozen.push(u.id);
  }
  if (m.trap.carrierId) frozen.push(m.trap.carrierId);
  s.scenarioControl = { managed: true, visionLimit: null, sightScreens: [], passiveUnitIds: [...new Set(frozen)], scriptedEnemyIds: s.units.filter(u => u.side === "enemy").map(u => u.id), movementScale,
    movementGates: m.routes.map(r => ({ id: r.id, x: r.x, y: r.y, width: r.width, height: r.height, capacity: r.capacity })), unitLevels: m.unitLevels, levelHeights: { 0: 0 } };
}
function release(s: WarRtsStateV242, ids: Set<string>) {
  const m = s.missionV242!;
  m.orders = m.orders.map(o => ({ ...o, unitIds: o.unitIds.filter(uid => !ids.has(uid)), slots: Object.fromEntries(Object.entries(o.slots).filter(([uid]) => !ids.has(uid))) })).filter(o => o.unitIds.length);
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
}
function sync(s: WarRtsStateV242) {
  const m = s.missionV242!, e = m.extraction;
  for (const u of s.units) m.unitLevels[u.id] ??= 0;
  if (m.trap.carrierId) { const u = s.units.find(u => u.id === m.trap.carrierId)!; Object.assign(m.trap, pt(u)); if (!alive(u)) { m.trap.carrierId = null; m.trap.placement = u.status === "evacuated" ? "returned" : "folded"; m.trap.status = u.status === "evacuated" ? "extracted" : "ground"; } }
  m.trap.identified = m.traces.every(t => t.identifiedAt !== null);
  if (m.trap.carrierId !== null || m.trap.placement === "returned" || visiblePointWarRts25dV234(s, m.trap)) m.trapSighting = { trap: structuredClone(m.trap), observedAt: s.time };
  for (const d of m.devices) d.operatorIds = m.orders.filter(o => o.targetId === d.id && o.phase !== "approach").flatMap(o => o.unitIds);
  m.defense.occupiedUnitIds = m.orders.filter(o => o.operation === "defend").flatMap(o => o.unitIds).filter(uid => { const u = s.units.find(v => v.id === uid); return u && near(s, u, m.defense, 85) && emptyHands(s, u); });
  for (const r of m.routes) r.occupiedUnitIds = s.units.filter(u => alive(u) && within(u, r)).map(u => u.id);
  e.nominatedUnitIds = s.units.filter(u => u.side === "ally").map(u => u.id); e.extractedUnitIds = s.units.filter(u => u.side === "ally" && u.status === "evacuated").map(u => u.id); e.lostUnitIds = s.units.filter(u => u.side === "ally" && u.status === "down").map(u => u.id); e.leftBehindUnitIds = s.phase === "active" ? [] : allies(s).map(u => u.id);
  e.requestedUnitIds = e.requestedUnitIds.filter(uid => s.units.some(u => u.id === uid && alive(u)));
  m.report = { result: s.phase, summary: s.phase === "victory" ? "Pistes distinguées, traversée constatée et survivants réellement revenus ; aucun territoire supplémentaire revendiqué." : s.phase === "retreat" ? "Repli enregistré ; voyageurs, piège et personnes laissées sur place conservent leurs positions." : s.phase === "defeat" ? "Aucun combattant n’a rejoint le retour ; le terrain conserve ses conséquences." : m.defense.securedAt !== null ? "Passage constaté ; le retour nominatif reste à effectuer." : "Identifier les pistes, déplacer le piège et tenir la traversée annoncée.", extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.trap.placement === "returned" ? [m.trap.id] : [], campaignApplied: false };
}
type Action = { id: string; targetId: string; label: string; operation: WarRtsPassageOrderV242["operation"]; point: Point; roles: string[]; count: number; seconds: number; choice?: "bank" | "rocks" };
function specs(s: WarRtsStateV242): Action[] {
  const m = s.missionV242!;
  return [...m.traces.map(t => ({ id: `${t.id}-identify`, targetId: t.id, label: `Lire les empreintes · ${t.label}`, operation: "identify" as const, point: t, roles: ["W3-U01"], count: 1, seconds: B.identifySeconds })),
    { id: id("disarm"), targetId: m.trap.id, label: "Désarmer et replier le piège du chemin", operation: "disarm", point: m.trap, roles: ["W3-U16"], count: 1, seconds: B.disarmSeconds },
    { id: id("pickup"), targetId: m.trap.id, label: "Reprendre le piège replié", operation: "pickup", point: m.trap, roles: ["W3-U16"], count: 1, seconds: B.pickupSeconds },
    { id: id("watch-ford"), targetId: m.observation.id, label: "Observer actuellement la traversée", operation: "watch", point: m.observation, roles: ["W3-U01", "W3-U05"], count: 1, seconds: 0 },
    ...(["bank", "rocks"] as const).flatMap(choice => [{ id: id(`arm-${choice}`), targetId: id(`trap-${choice}`), label: `Installer le piège hors piste · ${choice === "bank" ? "approche du pont" : "dalles rocheuses"}`, operation: "arm" as const, point: choice === "bank" ? TRAP_BANK : TRAP_ROCKS, roles: ["W3-U16"], count: 1, seconds: B.armSeconds, choice },
      { id: id(`defend-${choice}`), targetId: id(`defense-${choice}`), label: `Tenir à deux · ${choice === "bank" ? "ligne de berge" : "dalles hors du gué"}`, operation: "defend" as const, point: choice === "bank" ? BANK : ROCKS, roles: [], count: 5, seconds: B.defenseSeconds, choice }])];
}
function chosen(s: WarRtsStateV242, a: Action, ids: readonly string[]) { return allies(s).filter(u => ids.includes(u.id) && (!a.roles.length || a.roles.includes(u.unitId))).slice(0, a.count); }
function reason(s: WarRtsStateV242, a: Action, ids: readonly string[]) {
  const m = s.missionV242!, people = chosen(s, a, ids);
  if (s.phase !== "active") return "Mandat terminé";
  if (!people.length) return a.roles.length ? `Sélectionnez ${a.roles.map(r => r.replace("W3-", "")).join(" ou ")}` : "Sélectionnez des personnes disponibles";
  if (a.operation === "identify" && m.traces.find(t => t.id === a.targetId)!.identifiedAt !== null) return "Ces empreintes sont déjà identifiées";
  if (["disarm", "arm", "defend"].includes(a.operation) && !m.trap.identified) return "Distinguez d’abord les deux pistes avec U01";
  if (a.operation === "disarm" && m.trap.placement !== "on-path") return "Le piège a déjà été retiré du chemin";
  if (a.operation === "pickup" && m.trap.placement !== "folded") return "Aucun piège replié au sol à reprendre";
  if (a.operation === "arm" && (m.trap.placement !== "carried" || m.trap.carrierId !== people[0].id)) return "Le U16 sélectionné doit porter le même piège replié";
  if (a.operation !== "arm" && people.some(u => !emptyHands(s, u))) return "Libérez les mains avant cette intervention";
  if (a.operation === "defend" && people.length < 2) return "Deux combattants aux mains libres sont nécessaires";
  if (m.orders.some(o => o.actionId === a.id)) return "Cette opération est déjà engagée";
  return "";
}
function stopPeople(s: WarRtsStateV242, ids: string[]) { const r = commandWarRts25dV236(s, { kind: "hold", unitIds: ids }); const next = r.accepted ? { ...r.state, missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: s.missionV242 } : s; release(next, new Set(ids)); return next; }
export function commandWarRts25dV242(current: WarRtsStateV242, command: WarRtsCommandV242): WarRtsUpdateV242 {
  if (!current.missionV242) { const r = commandWarRts25dV241(current, command); return { ...r, state: { ...r.state, missionV242: null } }; }
  const fail = (message: string): WarRtsUpdateV242 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (command.kind === "mission-action") {
    const a = specs(current).find(v => v.id === command.actionId); if (!a || !Array.isArray(command.unitIds)) return fail("Action du gué inconnue.");
    const why = reason(current, a, command.unitIds); if (why) return fail(why);
    let s = clone(current); const ids = chosen(s, a, command.unitIds).map(u => u.id); s = stopPeople(s, ids); const m = s.missionV242!;
    if (a.operation === "defend") { release(s, new Set(m.orders.filter(o => o.operation === "defend").flatMap(o => o.unitIds))); if (m.defense.choice !== a.choice && m.defense.securedAt === null) m.defense.progress = 0; Object.assign(m.defense, a.point, { choice: a.choice }); }
    const slots: Record<string, Point> = {}, used: Point[] = [];
    for (const uid of ids) { const u = s.units.find(u => u.id === uid)!, p = free(s.terrain, a.point, [...used, ...s.units.filter(v => v.id !== uid && alive(v) && !ids.includes(v.id))], u.radius); if (dist(p, a.point) > B.interactionRadius + 25 || !route(s, u, p)) return fail("Le poste n’a pas d’approche physique libre."); slots[uid] = p; used.push(p); }
    const progress = a.operation === "identify" ? m.traces.find(t => t.id === a.targetId)!.progress : a.operation === "defend" ? m.defense.progress : 0;
    m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: 0, unitIds: ids, phase: "approach", progress, required: a.seconds, slots });
    sync(s); controls(s); note(s, `${a.label} : déplacement puis présence sur le terrain.`); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-drop") {
    const t = current.missionV242.trap, u = current.units.find(u => u.id === t.carrierId);
    if (command.objectId !== t.id || t.placement !== "carried" || !u || !alive(u)) return fail("Aucun piège replié porté à déposer.");
    const s = stopPeople(clone(current), [u.id]); Object.assign(s.missionV242!.trap, pt(u), { placement: "folded", status: "ground", carrierId: null }); sync(s); controls(s); note(s, "Le même piège replié reste à la position réelle du porteur."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length || new Set(command.unitIds).size !== command.unitIds.length || command.unitIds.some(uid => !current.units.some(u => u.id === uid && u.side === "ally" && alive(u)))) return fail("Sélectionnez les combattants disponibles à ramener.");
    const s = stopPeople(clone(current), command.unitIds); const used: Point[] = [];
    for (const uid of command.unitIds) { const u = s.units.find(u => u.id === uid)!, p = free(s.terrain, EXIT, used, u.radius); if (dist(p, EXIT) > B.exitRadius || !route(s, u, p)) return fail("Le retour n’est pas praticable."); used.push(p); }
    s.missionV242!.extraction.requestedUnitIds.push(...command.unitIds); sync(s); controls(s); note(s, "Retour nominatif en marche ; les voyageurs ne sont pas inclus dans les troupes."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV242(current)) return fail("Une personne doit atteindre le retour pour clore un repli.");
    const s = clone(current); for (const u of allies(s)) if (near(s, u, EXIT, B.exitRadius) && !contested(s, EXIT)) evacuate(s, u); finish(s, "retreat"); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier physique du gué.");
  if ("unitIds" in command) {
    if (!Array.isArray(command.unitIds) || command.unitIds.some(uid => !current.units.some(u => u.id === uid && u.side === "ally" && alive(u)))) return fail("Les voyageurs autonomes ne reçoivent pas les ordres des troupes.");
    const carrierSelected = command.unitIds.includes(current.missionV242.trap.carrierId ?? "");
    if (carrierSelected && ["attack", "attack-move", "haul-rav", "recover-drop", "build-medical", "heal-post", "build-structure", "resume-build"].includes(command.kind)) return fail("Posez le piège replié avant de combattre ou de travailler.");
    if ("point" in command && command.point.level !== undefined && command.point.level !== 0) return fail("Cette destination est hors du plan de marche du gué.");
    if ("queued" in command && command.queued && current.missionV242.orders.some(o => o.unitIds.some(uid => command.unitIds.includes(uid)))) return fail("Terminez ou annulez l’intervention avant une chaîne d’ordres.");
  }
  if (command.kind === "build-structure" && within(command.point, HUMAN_CORRIDOR, 90)) return fail("Le mandat garde le chemin des voyageurs libre de pièges et d’ouvrages.");
  const r = commandWarRts25dV236(current, command); if (!r.accepted) return fail(r.message);
  const s = clone({ ...r.state, missionV237: current.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: current.missionV242 });
  if ("unitIds" in command && !("queued" in command && command.queued)) release(s, new Set(command.unitIds));
  sync(s); controls(s); return { ...r, state: s };
}
function processOrders(s: WarRtsStateV242, dt: number) {
  const m = s.missionV242!;
  for (const o of [...m.orders]) {
    const a = specs(s).find(v => v.id === o.actionId)!; o.unitIds = o.unitIds.filter(uid => s.units.some(u => u.id === uid && alive(u))); o.slots = Object.fromEntries(Object.entries(o.slots).filter(([uid]) => o.unitIds.includes(uid)));
    if (!o.unitIds.length) { m.orders = m.orders.filter(v => v !== o); continue; }
    const people = o.unitIds.map(uid => s.units.find(u => u.id === uid)!);
    if (people.some(u => !near(s, u, a.point, o.operation === "defend" ? 85 : o.operation === "watch" ? 8 : B.interactionRadius))) { o.phase = "approach"; for (const u of people) if (!u.path.length) route(s, u, o.slots[u.id]); continue; }
    for (const u of people) halt(u);
    if (o.operation === "watch") { o.phase = "maintain"; continue; }
    if (o.operation === "defend") {
      o.phase = "maintain";
      if (people.length >= 2 && people.every(u => emptyHands(s, u)) && !contested(s, a.point, 100) && watchers(s).length && m.trap.disarmedAt !== null && s.time >= m.trap.disarmedAt + dt - 1e-8 && passageOpen(s)) { m.defense.progress = Math.min(B.defenseSeconds, m.defense.progress + dt); o.progress = m.defense.progress; }
      continue;
    }
    if (contested(s, a.point)) { o.phase = "approach"; continue; }
    o.phase = "working"; o.progress = Math.min(o.required, o.progress + dt);
    if (o.operation === "identify") { const t = m.traces.find(v => v.id === o.targetId)!; t.progress = o.progress; t.phase = "working"; }
    if (o.progress + 1e-8 < o.required) continue;
    if (o.operation === "identify") { const t = m.traces.find(v => v.id === o.targetId)!; t.progress = t.required; t.phase = "ready"; t.identifiedAt = s.time; note(s, t.trackKind === "human" ? "Empreintes humaines identifiées ; leur existence ne prouve pas une présence actuelle." : "Empreintes de proie distinguées du passage humain ; aucune personne n’est reclassée comme proie."); }
    if (o.operation === "disarm" || o.operation === "pickup") { Object.assign(m.trap, pt(people[0]), { placement: "carried", status: "carried", carrierId: people[0].id }); if (o.operation === "disarm") m.trap.disarmedAt = s.time; note(s, "Piège replié réellement porté ; mains occupées et marche ralentie."); }
    if (o.operation === "arm") { Object.assign(m.trap, pt(a.point), { placement: "armed", status: "ground", carrierId: null, armedAt: s.time }); note(s, "Le même piège est installé hors de la piste humaine. Sa seule charge reste finie."); }
    m.orders = m.orders.filter(v => v !== o);
  }
}
function processTravelers(s: WarRtsStateV242, dt: number) {
  const m = s.missionV242!;
  for (const t of m.travelers) {
    t.moving = false; if (t.phase === "arrived") continue;
    let wait: WarRtsTravelerV242["waitingReason"] = s.time < B.departureAt ? "departure" : null;
    const goal = t.path[t.waypointIndex], delta = Math.min(dist(t, goal), B.travelerSpeed * dt), p = { x: t.x + (goal.x - t.x) / Math.max(.0000001, dist(t, goal)) * delta, y: t.y + (goal.y - t.y) / Math.max(.0000001, dist(t, goal)) * delta };
    if (m.trap.placement === "on-path" && p.x >= m.trap.x - 55 && t.x < 1200) wait = "trap";
    else if (!clearSegmentWarRts25dV234(s.terrain, t, p, 9, s.power) || s.units.some(u => alive(u) && dist(u, p) < u.radius + 10) || m.travelers.some(v => v.id !== t.id && v.phase !== "arrived" && dist(v, p) < 21)) wait = "obstruction";
    else if (s.units.some(u => u.side === "enemy" && alive(u) && dist(u, t) < 145 && clearSegmentWarRts25dV234(s.terrain, t, u, 0, s.power, true)) || s.effects.some(e => e.kind === "shot" && (dist(e, t) < 140 || Number.isFinite(e.toX) && dist({ x: e.toX!, y: e.toY! }, t) < 140))) wait = "danger";
    t.waitingReason = wait;
    if (wait) { t.phase = "waiting"; continue; }
    t.phase = "walking"; t.facing = Math.atan2(goal.y - t.y, goal.x - t.x); Object.assign(t, p); t.distanceTravelled += delta; t.motionSeconds += delta / B.travelerSpeed; t.moving = delta > 0;
    if (t.x >= 1240 && t.crossedAt === null) t.crossedAt = s.time;
    if (dist(t, goal) < .001) { t.phase = "arrived"; t.arrivedAt = s.time; t.waypointIndex = t.path.length; t.moving = false; }
  }
}
function observe(s: WarRtsStateV242) {
  const m = s.missionV242!;
  for (const t of m.travelers) if (allies(s).some(u => seen(s, u, t))) {
    const sighting = { id: t.id, label: t.label, ...pt(t), observedAt: s.time, phase: t.phase }; const old = m.lastSeen.findIndex(v => v.id === t.id); if (old < 0) m.lastSeen.push(sighting); else m.lastSeen[old] = sighting;
    if (t.phase === "arrived" && !m.observedArrivals.includes(t.id)) m.observedArrivals.push(t.id);
    if (t.crossedAt !== null && !m.witnessedCrossings.includes(t.id)) m.witnessedCrossings.push(t.id);
  }
  if (watchers(s).length) { m.observedAt = s.time; m.crossingCount = m.travelers.filter(t => t.phase !== "arrived" && t.x >= 960 && t.x <= 1240 && watchers(s).some(uid => seen(s, s.units.find(u => u.id === uid)!, t))).length; }
  if (m.defense.securedAt === null && m.trap.identified && m.defense.progress >= B.defenseSeconds && m.witnessedCrossings.length === m.travelers.length && (m.rivalPlans.some(p => p.guardObservedAt !== null && s.units.some(u => u.id === p.unitId && alive(u) && visiblePointWarRts25dV234(s, u))) || !s.units.some(u => u.side === "enemy" && alive(u))) && passageOpen(s) && m.defense.occupiedUnitIds.length >= 2 && watchers(s).length && !s.units.some(u => u.side === "enemy" && alive(u) && within(u, { x: 900, y: 900, width: 410, height: 270 }))) { m.defense.securedAt = s.time; note(s, "Les deux traversées ont été constatées et la force rivale est tenue hors du gué. Le mandat de passage est rempli ; le retour reste physique."); }
}
const APPROACH = {
  bridge: [{ x: 1280, y: 556 }, { x: 920, y: 556 }, { ...BANK }],
  ford: [{ x: 1320, y: 860 }, { x: 1300, y: 1090 }, { x: 910, y: 1090 }, { x: 850, y: 890 }],
  south: [{ x: 1380, y: 1494 }, { x: 930, y: 1494 }, { x: 850, y: 1300 }],
  retreat: [{ x: 2100, y: 610 }],
};
function enemies(s: WarRtsStateV242) {
  const m = s.missionV242!; if (s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .7;
  for (const p of m.rivalPlans) {
    const u = s.units.find(v => v.id === p.unitId)!; if (!alive(u)) continue;
    const contacts = allies(s).filter(a => seen(s, u, a)).sort((a, b) => dist(u, a) - dist(u, b));
    if (contacts.length) p.lastContact = { unitId: contacts[0].id, ...pt(contacts[0]), observedAt: s.time };
    if (p.approach === "bridge" && contacts.some(a => a.x < 1000 && a.y > 640 && a.y < 940)) { p.approach = "ford"; p.waypoint = 0; p.guardObservedAt = s.time; if (visiblePointWarRts25dV234(s, u)) note(s, "Un rival qui a vu la sentinelle modifie son approche vers le gué."); }
    if (p.approach === "ford" && contacts.some(a => a.x >= 1200 && a.y > 1150)) { p.approach = "south"; p.waypoint = 0; }
    // Only observed loss or immediate outnumbering makes this individual withdraw.
    const seenFallen = s.units.some(v => v.side === "enemy" && v.status === "down" && dist(u, v) < u.vision && sightWarRts25dV234(s, u, v));
    if (u.hp < u.maxHp * .35 || seenFallen && contacts.length >= 3) { p.approach = "retreat"; p.waypoint = 0; }
    if (p.approach === "retreat" && dist(u, APPROACH.retreat[0]) < 45) { u.status = "evacuated"; halt(u); continue; }
    if (s.time < B.probeAt) { halt(u); continue; }
    if (contacts.length && dist(u, contacts[0]) <= u.range && p.approach !== "retreat") { u.order = { kind: "attack", targetId: contacts[0].id, point: pt(contacts[0]) }; u.path = []; u.queue = []; u.repathAt = s.time; continue; }
    const path = APPROACH[p.approach]; while (p.waypoint < path.length - 1 && dist(u, path[p.waypoint]) < 65) p.waypoint++;
    const goal = free(s.terrain, path[p.waypoint], s.units.filter(v => v.id !== u.id && alive(v) && dist(v, path[p.waypoint]) < 75), u.radius);
    if (!u.path.length || !u.order.point || dist(u.order.point, goal) > 30 || u.order.kind === "attack") route(s, u, goal);
  }
  if (m.trap.placement === "armed") { const victim = s.units.find(u => u.side === "enemy" && alive(u) && dist(u, m.trap) < 52); if (victim) { m.trap.placement = "spent"; m.trap.triggeredBy = victim.id; m.trap.triggeredAt = s.time; if (visiblePointWarRts25dV234(s, m.trap)) note(s, "Un rival déclenche l’unique piège hors piste ; son passage est brièvement ralenti."); } }
}
function evacuate(s: WarRtsStateV242, u: WarRtsUnitV234) { u.status = "evacuated"; halt(u); release(s, new Set([u.id])); }
function success(s: WarRtsStateV242) { return s.missionV242!.defense.securedAt !== null && passageOpen(s); }
function finish(s: WarRtsStateV242, phase: "victory" | "retreat" | "defeat") { s.phase = phase; s.missionV242!.orders = []; s.missionV242!.extraction.requestedUnitIds = []; for (const u of s.units) halt(u); settleWarRtsStateV236(s); sync(s); controls(s); note(s, s.missionV242!.report.summary); }
function extraction(s: WarRtsStateV242) { for (const uid of [...s.missionV242!.extraction.requestedUnitIds]) { const u = s.units.find(v => v.id === uid)!; if (near(s, u, EXIT, B.exitRadius) && !contested(s, EXIT)) evacuate(s, u); } if (!allies(s).length) finish(s, s.units.some(u => u.side === "ally" && u.status === "evacuated") ? success(s) ? "victory" : "retreat" : "defeat"); }
export function stepWarRts25dV242(current: WarRtsStateV242, seconds: number): WarRtsStateV242 {
  if (!current.missionV242) return { ...stepWarRts25dV241(current, seconds), missionV242: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current); const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let i = 0; i < count && s.phase === "active"; i++) {
    sync(s); controls(s); s = { ...stepWarRts25dV236(s, dt), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: s.missionV242 };
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id))); sync(s); processOrders(s, dt); processTravelers(s, dt); enemies(s); settleWarRtsStateV236(s); sync(s); observe(s); extraction(s); sync(s); controls(s);
  }
  return s;
}
export function warRtsUnitLevelV242(s: WarRtsStateV242, unit: WarRtsUnitV234 | string): WarRtsLevelIdV239 { return s.missionV242 ? 0 : warRtsUnitLevelV241(s, unit); }
export function warRtsUnitStateV242(s: WarRtsStateV242, unit: WarRtsUnitV234 | string): ReturnType<typeof warRtsUnitStateV241> { return warRtsUnitStateV241(s, unit); }
export function warRtsUnitAvailableV242(s: WarRtsStateV242, unit: WarRtsUnitV234 | string) { return warRtsUnitStateV242(s, unit) === "available"; }
export function warRtsPointElevationV242(s: WarRtsStateV242, p: Point, options: { unitId?: string; level?: number } = {}) { return s.missionV242 ? elevationWarRts25dV234(s.terrain, p) : warRtsPointElevationV241(s, p, options); }
export function warRtsVisiblePointV242(s: WarRtsStateV242, p: Point, atLevel = p.level ?? 0) { return s.missionV242 ? atLevel === 0 && visiblePointWarRts25dV234(s, p) : warRtsVisiblePointV241(s, p, atLevel); }
export function warRtsMissionSignalActiveV242(s: WarRtsStateV242, targetId: string) { return s.missionV242 ? targetId === s.missionV242.observation.id && watchers(s).length > 0 : warRtsMissionSignalActiveV241(s, targetId); }
export function warRtsMissionContractV242(s: WarRtsStateV242): WarRtsCommonMissionV242 {
  if (!s.missionV242) return { ...warRtsMissionContractV241(s), ford: null };
  const m = s.missionV242!, travelers = m.travelers.filter(t => allies(s).some(u => seen(s, u, t))), visibleTrap = m.trap.carrierId !== null || m.trap.placement === "returned" || visiblePointWarRts25dV234(s, m.trap), knownTrap = visibleTrap ? m.trap : m.trapSighting?.trap ?? null, observers = watchers(s);
  const ford: WarRtsPassagePresentationV242 = { mandate: "Mandat du clan : reconnaître la piste humaine, dégager la traversée et contenir les rivaux.",
    traces: m.traces.map(t => ({ id: t.id, label: t.identifiedAt === null ? t.label : t.trackKind === "human" ? "Piste humaine identifiée" : "Piste de proie identifiée", ...pt(t), known: true, identified: t.identifiedAt !== null, trackKind: t.identifiedAt === null ? null : t.trackKind, progress: t.progress, required: t.required })),
    travelers: travelers.map(t => structuredClone(t)), lastSeen: m.lastSeen.filter(t => !travelers.some(v => v.id === t.id)).map(t => ({ ...t })), observedArrivals: [...m.observedArrivals],
    observation: { ...pt(m.observation), id: m.observation.id, current: observers.length > 0 && m.observedAt !== null && s.time - m.observedAt < .1, observedAt: m.observedAt, crossingCount: m.crossingCount, observerIds: observers },
    trap: knownTrap ? { ...knownTrap, eligibleRoleIds: [...knownTrap.eligibleRoleIds] } : null, trapVisible: visibleTrap, trapObservedAt: visibleTrap ? s.time : m.trapSighting?.observedAt ?? null, defense: { ...m.defense, occupiedUnitIds: [...m.defense.occupiedUnitIds] }, passageOpen: passageOpen(s), witnessedCrossings: [...m.witnessedCrossings],
    rivals: m.rivalPlans.filter(p => { const u = s.units.find(v => v.id === p.unitId)!; return alive(u) && visiblePointWarRts25dV234(s, u); }).map(p => ({ id: p.unitId, ...pt(s.units.find(u => u.id === p.unitId)!) })) };
  return { version: 242, mode: m.mode, sourceId: m.sourceId, sourceCells: [...m.sourceCells], objects: knownTrap ? [{ ...knownTrap }] : [], devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })), orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: { ...o.slots } })), extraction: m.extraction, report: m.report, weather: m.weather,
    routes: m.routes.map(r => ({ ...r, occupiedUnitIds: r.occupiedUnitIds.filter(uid => s.units.find(u => u.id === uid)?.side === "ally" || ford.rivals.some(p => p.id === uid)) })), hazards: [], transports: [], groups: [], levels: m.levels, connections: [], unitLevels: m.unitLevels, transits: [], boarding: null, tide: null, separated: null, prey: null, cargo: null, beacon: null, ford };
}
export function warRtsMissionActionsV242(s: WarRtsStateV242, ids: readonly string[] = []): WarRtsMissionActionV242[] { if (!s.missionV242) return warRtsMissionActionsV241(s, ids); return specs(s).map(a => { const why = reason(s, a, ids); return { id: a.id, targetId: a.targetId, label: a.label, enabled: !why, reason: why || "Trajet, mains libres et présence physique vérifiés", requiredSeconds: a.seconds, costRav: 0 }; }); }
export function warRtsMissionTargetsV242(s: WarRtsStateV242): WarRtsMissionTargetV242[] {
  if (!s.missionV242) return warRtsMissionTargetsV241(s); const m = s.missionV242!, f = warRtsMissionContractV242(s).ford!, out: WarRtsMissionTargetV242[] = [];
  const add = (t: WarRtsMissionTargetV242) => out.push({ ...t, level: 0, elevation: warRtsPointElevationV242(s, t), sourceId: SOURCE });
  for (const t of f.traces) add({ ...pt(t), id: t.id, label: t.label, kind: "device", known: true, status: t.identified ? "Identification acquise ; présence actuelle à vérifier séparément" : "Lecture au contact par U01", progress: t.progress, required: t.required, visualId: m.traces.find(v => v.id === t.id)!.trackKind === "human" ? "mission-human-tracks" : "mission-prey-tracks" });
  if (f.trap) add({ ...pt(f.trap), id: f.trap.id, label: f.trap.label, kind: "object", known: true, carrierId: f.trap.carrierId, status: `${f.trapVisible ? "" : `Dernier constat à ${f.trapObservedAt!.toFixed(1)} s · `}${({ "on-path": "Ferme encore le passage humain", folded: "Replié au sol", carried: "Porté, mains occupées", armed: "Installé hors piste", spent: "Charge déclenchée et consommée", returned: "Ramené" })[f.trap.placement]}`, visualId: ["on-path", "armed", "spent"].includes(f.trap.placement) ? "mission-trap-set" : "mission-trap-folded" });
  add({ ...WATCH, id: m.observation.id, label: m.observation.label, kind: "device", known: true, status: f.observation.current ? `Vue actuelle : ${f.observation.crossingCount} voyageur(s) vu(s) dans le gué` : m.observedAt === null ? "Aucune observation actuelle" : `Dernière vue à ${m.observedAt.toFixed(1)} s ; présence actuelle inconnue` });
  for (const choice of ["bank", "rocks"] as const) { add({ ...(choice === "bank" ? BANK : ROCKS), id: id(`defense-${choice}`), label: choice === "bank" ? "Ligne courte de berge" : "Dalles rocheuses hors gué", kind: "device", known: true, status: "Deux combattants libres et une observation actuelle", progress: m.defense.choice === choice ? m.defense.progress : 0, required: B.defenseSeconds }); add({ ...(choice === "bank" ? TRAP_BANK : TRAP_ROCKS), id: id(`trap-${choice}`), label: "Ancrage hors piste du piège", kind: "device", known: true, status: "Installation manuelle avec le même piège porté" }); }
  for (const r of m.routes) add({ ...r, id: r.id, label: r.label, kind: "route", known: true, status: `${r.capacity} passage(s) simultané(s) · ${r.kind === "bridge" ? "pont étroit" : "courant ralentissant"}` });
  add({ ...EXIT, id: id("extraction"), label: "Retour des combattants", kind: "extraction", known: true, radius: B.exitRadius, status: `${m.extraction.extractedUnitIds.length}/${m.extraction.nominatedUnitIds.length} personne(s) revenue(s)` }); return out;
}
export function warRtsMissionObjectivesV242(s: WarRtsStateV242): WarRtsMissionObjectiveV242[] {
  if (!s.missionV242) return warRtsMissionObjectivesV241(s); const m = s.missionV242!;
  const objective = (key: string, title: string, progress: number, required: number, status: string, targetId?: string): WarRtsMissionObjectiveV242 => ({ id: id(key), title, progress, required, completed: progress >= required, status, targetId });
  return [objective("objective-traces", "Distinguer les traces humaines et la piste de proie", m.traces.filter(t => t.identifiedAt !== null).length, 2, "Deux lectures physiques par U01 ; aucune cible humaine attribuée", m.traces[0].id),
    objective("objective-trap", "Retirer le piège du chemin des voyageurs", m.trap.disarmedAt === null ? 0 : 1, 1, "Le même objet est porté, déposé ou installé hors piste", m.trap.id),
    objective("objective-passage", "Tenir la traversée annoncée hors de l’affrontement", m.defense.securedAt === null ? Math.min(m.defense.progress, B.defenseSeconds - .01) : B.defenseSeconds, B.defenseSeconds, `${m.witnessedCrossings.length}/2 traversée(s) constatée(s) ; garde et observation actuelles nécessaires`, m.observation.id),
    objective("objective-people", "Ramener les combattants survivants", m.extraction.extractedUnitIds.length, m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, `${m.extraction.lostUnitIds.length} perte(s) enregistrée(s) ; les voyageurs gardent leur propre route`, id("extraction"))];
}
export function warRtsMissionExitV242(s: WarRtsStateV242, uid: string): (Point & { radius: number }) | null { if (!s.missionV242) return warRtsMissionExitV241(s, uid); return s.units.some(u => u.id === uid && u.side === "ally" && alive(u)) ? { ...EXIT, radius: B.exitRadius } : null; }
export function warRtsMissionCanRetreatV242(s: WarRtsStateV242) { return !s.missionV242 ? warRtsMissionCanRetreatV241(s) : s.phase === "active" && (s.missionV242.extraction.extractedUnitIds.length > 0 || !contested(s, EXIT) && allies(s).some(u => near(s, u, EXIT, B.exitRadius))); }

export function serializeWarRts25dV242(s: WarRtsStateV242): string {
  const m = s.missionV242;
  if (!m) return JSON.stringify({ version: 242, field: JSON.parse(serializeWarRts25dV241(s)), missionV242: null });
  const field = JSON.parse(serializeWarRts25dV236(s));
  // Explored tiles are a set. Canonical order keeps saves identical when a
  // checkpoint refreshes the inherited fog schedule between the same commands.
  field.field.field.explored.sort();
  return JSON.stringify({ version: 242, field, missionV242: {
    version: 242, sourceId: SOURCE,
    traces: m.traces.map(t => ({ id: t.id, progress: t.progress, phase: t.phase, identifiedAt: t.identifiedAt })),
    trap: { x: m.trap.x, y: m.trap.y, placement: m.trap.placement, status: m.trap.status, carrierId: m.trap.carrierId, disarmedAt: m.trap.disarmedAt, armedAt: m.trap.armedAt, triggeredBy: m.trap.triggeredBy, triggeredAt: m.trap.triggeredAt },
    trapSighting: m.trapSighting,
    travelers: m.travelers.map(t => ({ id: t.id, x: t.x, y: t.y, phase: t.phase, facing: t.facing, moving: t.moving, motionSeconds: t.motionSeconds, waypointIndex: t.waypointIndex, distanceTravelled: t.distanceTravelled, crossedAt: t.crossedAt, arrivedAt: t.arrivedAt, waitingReason: t.waitingReason })),
    lastSeen: m.lastSeen, observedArrivals: m.observedArrivals, witnessedCrossings: m.witnessedCrossings, observedAt: m.observedAt, crossingCount: m.crossingCount,
    defense: { choice: m.defense.choice, progress: m.defense.progress, securedAt: m.defense.securedAt }, rivalPlans: m.rivalPlans, nextEnemyAt: m.nextEnemyAt, orders: m.orders,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const list = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length && new Set(v).size === v.length && v.every(uid => typeof uid === "string" && allowed.includes(uid));
function inherited(s: WarRtsStateV241): WarRtsStateV242 { if (s.mission.id === SOURCE) s.missionV237.mode = "legacy"; return { ...s, missionV242: null }; }
export function restoreWarRts25dV242(raw: unknown, rules: Rules): WarRtsStateV242 | null {
  try {
    if (typeof raw === "string" && raw.length > 2300000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237, 238, 239, 240, 241].includes(Number(saved.version))) { const old = restoreWarRts25dV241(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 242 || !record(saved.field)) return null;
    if (saved.missionV242 === null) { if (saved.field.version !== 241) return null; const old = restoreWarRts25dV241(saved.field, rules); return old ? inherited(old) : null; }
    const data = saved.missionV242;
    if (!record(data) || data.version !== 242 || data.sourceId !== SOURCE || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field)) return null;
    const rawField = saved.field.field.field;
    if (rawField.missionId !== SOURCE || !num(rawField.time, 0, 259200) || !Array.isArray(rawField.units) || rawField.units.length > 100 || !rawField.units.every(u => record(u) && typeof u.id === "string" && finite(u))) return null;
    const template = createWarRts25dV242(SOURCE, rules), m = template.missionV242!, enemyIds = template.units.filter(u => u.side === "enemy").map(u => u.id), rawUnits = rawField.units as (Record<string, unknown> & Point & { id: string })[];
    const escaped = rawUnits.filter(u => u.status === "evacuated" && enemyIds.includes(u.id)).map(u => u.id);
    if (escaped.some(uid => dist(rawUnits.find(u => u.id === uid)!, APPROACH.retreat[0]) > 45 + 1e-5)) return null;
    const field = restoreWarRts25dV236(saved.field, rules, { missionManaged: true, terrain: m.originalTerrain, evacuatedEnemyIds: escaped });
    if (!field || field.mission.id !== SOURCE || field.objectives.some(o => o.completed || o.progress !== 0) || field.escort !== null || field.extractionRequested) return null;
    const s: WarRtsStateV242 = { ...field, missionV237: template.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: m }, time = s.time;
    const stamp = (v: unknown): v is number | null => v === null || num(v, 0, time), allyIds = s.units.filter(u => u.side === "ally").map(u => u.id), ids = s.units.map(u => u.id);
    if (!Array.isArray(data.traces) || data.traces.length !== m.traces.length) return null;
    for (const [i, t] of m.traces.entries()) {
      const v = data.traces[i];
      if (!record(v) || v.id !== t.id || !num(v.progress, 0, t.required) || v.progress > time + 1e-5 || !stamp(v.identifiedAt) || !["idle", "working", "ready"].includes(String(v.phase)) || v.phase === "idle" && v.progress !== 0 || (v.phase === "ready") !== (v.identifiedAt !== null) || (v.progress === t.required) !== (v.identifiedAt !== null) || v.identifiedAt !== null && v.identifiedAt < t.required - 1e-5) return null;
      Object.assign(t, { progress: v.progress, phase: v.phase, identifiedAt: v.identifiedAt });
    }
    const trap = data.trap;
    if (!record(trap) || !finite(trap) || !["on-path", "folded", "carried", "armed", "spent", "returned"].includes(String(trap.placement)) || !["ground", "carried", "extracted"].includes(String(trap.status)) || !stamp(trap.disarmedAt) || !stamp(trap.armedAt) || !stamp(trap.triggeredAt) || trap.carrierId !== null && (typeof trap.carrierId !== "string" || !allyIds.includes(trap.carrierId)) || trap.triggeredBy !== null && (typeof trap.triggeredBy !== "string" || !enemyIds.includes(trap.triggeredBy))) return null;
    if ((trap.placement === "on-path") !== (trap.disarmedAt === null) || (trap.placement === "carried") !== (trap.carrierId !== null) || trap.status !== (trap.placement === "carried" ? "carried" : trap.placement === "returned" ? "extracted" : "ground") || (trap.placement === "spent") !== (trap.triggeredBy !== null && trap.triggeredAt !== null) || (trap.triggeredBy === null) !== (trap.triggeredAt === null) || ["armed", "spent"].includes(String(trap.placement)) !== (trap.armedAt !== null)) return null;
    if (trap.placement === "on-path" && dist(trap, m.trap) > 1e-5 || trap.disarmedAt !== null && (m.traces.some(t => t.identifiedAt === null) || trap.disarmedAt < Math.max(...m.traces.map(t => t.identifiedAt!)) + B.disarmSeconds - 1e-5) || trap.armedAt !== null && (trap.armedAt < trap.disarmedAt! + B.armSeconds - 1e-5 || Math.min(dist(trap, TRAP_BANK), dist(trap, TRAP_ROCKS)) > 1e-5) || trap.triggeredAt !== null && trap.triggeredAt < trap.armedAt!) return null;
    if (trap.placement === "carried") { const u = s.units.find(u => u.id === trap.carrierId)!; if (!alive(u) || u.unitId !== "W3-U16" || dist(trap, u) > 1e-5 || s.logisticsV235.carriedRav[u.id] > 0 || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id)) return null; }
    if (!canStandWarRts25dV234(s.terrain, trap, 0, true) || trap.placement === "returned" && !s.units.some(u => u.side === "ally" && u.status === "evacuated" && dist(u, trap) < 1e-5)) return null;
    Object.assign(m.trap, pt(trap), { placement: trap.placement, status: trap.status, carrierId: trap.carrierId, disarmedAt: trap.disarmedAt, armedAt: trap.armedAt, triggeredBy: trap.triggeredBy, triggeredAt: trap.triggeredAt });
    if (data.trapSighting !== null) {
      const sighting = data.trapSighting;
      if (!record(sighting) || !record(sighting.trap) || !num(sighting.observedAt, 0, time)) return null;
      const v = sighting.trap, observedAt = sighting.observedAt;
      if (!finite(v) || !canStandWarRts25dV234(s.terrain, v, 0, true) || !["on-path", "folded", "carried", "armed", "spent", "returned"].includes(String(v.placement)) || v.id !== m.trap.id || v.label !== m.trap.label || v.kind !== "cargo" || v.level !== 0 || v.load !== 1 || v.sourceId !== SOURCE || v.destinationId !== null || typeof v.identified !== "boolean" || !Array.isArray(v.eligibleRoleIds) || !same(v.eligibleRoleIds, ["W3-U16"]) || !stamp(v.disarmedAt) || !stamp(v.armedAt) || !stamp(v.triggeredAt) || [v.disarmedAt, v.armedAt, v.triggeredAt].some(t => t !== null && t > observedAt)) return null;
      if (v.status !== (v.placement === "carried" ? "carried" : v.placement === "returned" ? "extracted" : "ground") || (v.placement === "carried") !== (v.carrierId !== null) || v.carrierId !== null && (typeof v.carrierId !== "string" || !allyIds.includes(v.carrierId)) || (v.placement === "on-path") !== (v.disarmedAt === null) || v.disarmedAt !== null && v.disarmedAt !== m.trap.disarmedAt || v.armedAt !== null && v.armedAt !== m.trap.armedAt || (v.placement === "spent") !== (v.triggeredBy !== null && v.triggeredAt !== null) || v.triggeredBy !== null && (v.triggeredBy !== m.trap.triggeredBy || v.triggeredAt !== m.trap.triggeredAt) || ["armed", "spent"].includes(String(v.placement)) !== (v.armedAt !== null) || v.placement === "on-path" && dist(v, { x: 970, y: 1032 }) > 1e-5 || v.placement === "returned" && m.trap.placement !== "returned") return null;
      m.trapSighting = { trap: structuredClone(v) as unknown as WarRtsPassageTrapV242, observedAt };
    } else m.trapSighting = null;
    if (!Array.isArray(data.travelers) || data.travelers.length !== m.travelers.length) return null;
    for (const [i, t] of m.travelers.entries()) {
      const v = data.travelers[i], start = t.path[0], end = t.path[1], length = dist(start, end);
      if (!record(v) || v.id !== t.id || !finite(v) || !num(v.x, start.x, end.x) || Math.abs(v.y - start.y) > 1e-5 || !["walking", "waiting", "arrived"].includes(String(v.phase)) || v.facing !== 0 || typeof v.moving !== "boolean" || !num(v.motionSeconds, 0, time) || !num(v.distanceTravelled, 0, length + 1e-5) || Math.abs(v.distanceTravelled - (v.x - start.x)) > 1e-4 || Math.abs(v.motionSeconds * B.travelerSpeed - v.distanceTravelled) > 1e-4 || v.distanceTravelled > Math.max(0, time - B.departureAt + 1 / 30) * B.travelerSpeed + 1e-4 || !stamp(v.crossedAt) || !stamp(v.arrivedAt) || ![null, "departure", "trap", "obstruction", "danger"].includes(v.waitingReason as null) || !canStandWarRts25dV234(s.terrain, v, 9, s.power)) return null;
      if ((v.phase === "arrived") !== (v.arrivedAt !== null) || (v.phase === "waiting") !== (v.waitingReason !== null) || v.moving && v.phase !== "walking" || v.waypointIndex !== (v.phase === "arrived" ? 2 : 1) || (v.x >= 1240) !== (v.crossedAt !== null) || v.crossedAt !== null && v.crossedAt < B.departureAt + (1240 - start.x) / B.travelerSpeed - 1 / 30 - 1e-5 || v.arrivedAt !== null && (dist(v, end) > 1e-5 || v.arrivedAt < B.departureAt + length / B.travelerSpeed - 1 / 30 - 1e-5) || v.distanceTravelled > 0 && trap.placement === "on-path" && v.x > trap.x - 55 + 1e-5) return null;
      Object.assign(t, pt(v), { phase: v.phase, facing: v.facing, moving: v.moving, motionSeconds: v.motionSeconds, waypointIndex: v.waypointIndex, distanceTravelled: v.distanceTravelled, crossedAt: v.crossedAt, arrivedAt: v.arrivedAt, waitingReason: v.waitingReason });
    }
    const travelerIds = m.travelers.map(t => t.id);
    if (!Array.isArray(data.lastSeen) || data.lastSeen.length > travelerIds.length || new Set(data.lastSeen.map(v => record(v) ? v.id : null)).size !== data.lastSeen.length || !list(data.observedArrivals, travelerIds) || !list(data.witnessedCrossings, travelerIds) || !stamp(data.observedAt) || (data.observedAt === null) !== (data.crossingCount === null) || data.crossingCount !== null && !integer(data.crossingCount, 0, travelerIds.length)) return null;
    m.lastSeen = [];
    for (const v of data.lastSeen) {
      if (!record(v) || typeof v.id !== "string" || !finite(v) || !num(v.observedAt, 0, time) || !["walking", "waiting", "arrived"].includes(String(v.phase))) return null;
      const t = m.travelers.find(t => t.id === v.id); if (!t || v.label !== t.label || v.x < t.path[0].x || v.x > t.x + 1e-5 || v.y !== t.y || v.phase === "arrived" && (t.arrivedAt === null || v.observedAt < t.arrivedAt - 1e-5 || dist(v, t.path[1]) > 1e-5) || v.x - t.path[0].x > Math.max(0, v.observedAt - B.departureAt + 1 / 30) * B.travelerSpeed + 1e-4) return null;
      m.lastSeen.push({ id: t.id, label: t.label, ...pt(v), observedAt: v.observedAt, phase: v.phase as WarRtsTravelerV242["phase"] });
    }
    if (data.observedArrivals.some(uid => !m.lastSeen.some(t => t.id === uid && t.phase === "arrived")) || data.witnessedCrossings.some(uid => !m.lastSeen.some(t => t.id === uid && t.x >= 1240 && m.travelers.find(v => v.id === uid)!.crossedAt !== null))) return null;
    m.observedArrivals = [...data.observedArrivals]; m.witnessedCrossings = [...data.witnessedCrossings]; m.observedAt = data.observedAt; m.crossingCount = data.crossingCount as number | null;
    const d = data.defense;
    if (!record(d) || ![null, "bank", "rocks"].includes(d.choice as null) || !num(d.progress, 0, B.defenseSeconds) || !stamp(d.securedAt)) return null;
    const securedAt = d.securedAt;
    if (d.choice === null && d.progress !== 0 || d.progress > 0 && (m.trap.disarmedAt === null || time < m.trap.disarmedAt + d.progress - 1e-5) || securedAt !== null && (d.progress !== B.defenseSeconds || m.witnessedCrossings.length !== travelerIds.length || !passageOpen(s) || securedAt < m.trap.disarmedAt! + B.defenseSeconds - 1e-5 || m.travelers.some(t => t.crossedAt === null || t.crossedAt > securedAt + 1e-5))) return null;
    Object.assign(m.defense, d.choice === "rocks" ? ROCKS : BANK, { choice: d.choice, progress: d.progress, securedAt });
    if (!Array.isArray(data.rivalPlans) || data.rivalPlans.length !== m.rivalPlans.length || !num(data.nextEnemyAt, 0, time + .7 + 1e-5)) return null;
    for (const [i, p] of m.rivalPlans.entries()) {
      const v = data.rivalPlans[i]; if (!record(v) || v.unitId !== p.unitId || !["bridge", "ford", "south", "retreat"].includes(String(v.approach)) || !integer(v.waypoint, 0, APPROACH[v.approach as keyof typeof APPROACH].length - 1) || !stamp(v.guardObservedAt)) return null;
      let lastContact: RivalPlanV242["lastContact"] = null;
      if (v.lastContact !== null) {
        const contact = v.lastContact;
        if (!record(contact) || !finite(contact) || typeof contact.unitId !== "string" || !allyIds.includes(contact.unitId) || !num(contact.observedAt, 0, time) || !canStandWarRts25dV234(s.terrain, contact, 8, true)) return null;
        lastContact = { ...pt(contact), unitId: contact.unitId, observedAt: contact.observedAt };
      }
      if (["ford", "south"].includes(String(v.approach)) && v.guardObservedAt === null || v.guardObservedAt !== null && (lastContact === null || lastContact.observedAt < v.guardObservedAt) || escaped.includes(p.unitId) && v.approach !== "retreat") return null;
      Object.assign(p, { approach: v.approach, waypoint: v.waypoint, guardObservedAt: v.guardObservedAt, lastContact });
    }
    m.nextEnemyAt = data.nextEnemyAt; sync(s); controls(s);
    if (!Array.isArray(data.orders) || data.orders.length > ids.length) return null;
    const assigned = new Set<string>(); m.orders = [];
    for (const o of data.orders) {
      if (!record(o) || typeof o.actionId !== "string" || m.orders.some(v => v.actionId === o.actionId) || !list(o.unitIds, allyIds) || !o.unitIds.length || !record(o.slots) || !same(Object.keys(o.slots).sort(), [...o.unitIds].sort()) || !["approach", "working", "maintain"].includes(String(o.phase))) return null;
      const a = specs(s).find(v => v.id === o.actionId);
      if (!a || o.operation !== a.operation || o.level !== 0 || o.targetId !== a.targetId || o.required !== a.seconds || !num(o.progress, 0, a.seconds) || o.progress > time + 1e-5 || o.unitIds.length > a.count || o.phase === "maintain" && !["watch", "defend"].includes(a.operation) || o.phase === "working" && ["watch", "defend"].includes(a.operation)) return null;
      if (a.operation === "identify" && m.traces.find(t => t.id === a.targetId)!.identifiedAt !== null || a.operation === "disarm" && m.trap.placement !== "on-path" || a.operation === "pickup" && m.trap.placement !== "folded" || a.operation === "arm" && (m.trap.placement !== "carried" || m.trap.carrierId !== o.unitIds[0]) || a.operation === "defend" && m.defense.choice !== a.choice) return null;
      if (["disarm", "arm", "defend"].includes(a.operation) && !m.trap.identified || a.operation === "identify" && o.progress !== m.traces.find(t => t.id === a.targetId)!.progress || a.operation === "defend" && o.progress !== m.defense.progress) return null;
      const slots: Record<string, Point> = {};
      for (const uid of o.unitIds) { const u = s.units.find(v => v.id === uid)!, p = o.slots[uid]; if (assigned.has(uid) || !alive(u) || a.roles.length && !a.roles.includes(u.unitId) || !finite(p) || dist(p, a.point) > B.interactionRadius + 25 + 1e-5 || !canStandWarRts25dV234(s.terrain, p, u.radius, true) || a.operation !== "arm" && !emptyHands(s, u) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || s.tacticsV236.orders.some(t => t.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid)) return null; assigned.add(uid); slots[uid] = pt(p); }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: 0, unitIds: [...o.unitIds], slots, phase: o.phase as WarRtsPassageOrderV242["phase"], progress: o.progress, required: a.seconds });
    }
    const e = data.extraction;
    if (!record(e) || !list(e.nominatedUnitIds, allyIds) || !same(e.nominatedUnitIds, allyIds) || !list(e.requestedUnitIds, allyIds) || !list(e.extractedUnitIds, allyIds) || !list(e.lostUnitIds, allyIds) || !list(e.leftBehindUnitIds, allyIds) || !same(e.extractedUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated")) || !same(e.lostUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down")) || !same(e.leftBehindUnitIds, s.phase === "active" ? [] : allies(s).map(u => u.id)) || e.requestedUnitIds.some(uid => assigned.has(uid) || !s.units.some(u => u.id === uid && alive(u)))) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...allyIds], requestedUnitIds: [...e.requestedUnitIds], extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds] };
    if (s.units.some(u => u.side === "ally" && u.status === "evacuated" && dist(u, EXIT) > B.exitRadius + 1e-5) || s.tacticsV236.structures.some(b => within(b, HUMAN_CORRIDOR, 90))) return null;
    if (!warRtsLogisticsBalanceV235(s).balanced || s.phase === "victory" && (!success(s) || allies(s).length || !e.extractedUnitIds.length) || s.phase === "retreat" && !e.extractedUnitIds.length || s.phase === "defeat" && (allies(s).length || e.extractedUnitIds.length) || s.phase !== "active" && (m.orders.length || e.requestedUnitIds.length)) return null;
    sync(s); controls(s);
    if (JSON.stringify(m.trapSighting) !== JSON.stringify(data.trapSighting)) return null;
    return s;
  } catch { return null; }
}
