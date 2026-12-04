import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visibleWarRts25dEnemiesV234,
  visionWarRts25dV234, elevationWarRts25dV234,
  type WarRtsPointV234, type WarRtsUnitV234, type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import {
  commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236,
  copyWarRtsStateV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236,
} from "./clanWarRtsTacticsV236";
import {
  createWarRts25dV239, commandWarRts25dV239, stepWarRts25dV239, serializeWarRts25dV239, restoreWarRts25dV239,
  warRtsMissionContractV239, warRtsMissionActionsV239, warRtsMissionTargetsV239, warRtsMissionObjectivesV239,
  warRtsMissionExitV239, warRtsMissionCanRetreatV239, warRtsMissionSignalActiveV239,
  warRtsUnitLevelV239, warRtsUnitStateV239, warRtsPointElevationV239, warRtsVisiblePointV239,
  WAR_RTS_PHYSICAL_MISSION_IDS_V239,
  type WarRtsStateV239, type WarRtsCommandV239, type WarRtsCommonMissionV239,
  type WarRtsMissionObjectV239, type WarRtsMissionDeviceV239, type WarRtsMissionActionV239,
  type WarRtsMissionObjectiveV239, type WarRtsMissionTargetV239, type WarRtsBoardingV239,
  type WarRtsWalkRectV239, type WarRtsLevelIdV239,
} from "./clanWarRtsTraversalMissionsV239";
import type { WarRtsMissionOrderV238 } from "./clanWarRtsExtendedMissionsV238";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
export type { WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
export type WarRtsCommandV240 = WarRtsCommandV239;
export type WarRts25dCommandV240 = WarRtsCommandV240;
export type WarRtsMissionActionV240 = WarRtsMissionActionV239;
export type WarRtsMissionObjectiveV240 = WarRtsMissionObjectiveV239;
export type WarRtsMissionTargetV240 = WarRtsMissionTargetV239;
export interface WarRtsCargoLotV240 extends WarRtsMissionObjectV239 {
  origin: Point; aligned: boolean; alignment: number; hauled: number; recovered: boolean;
  /** All three named lots are finite contents of the source heavy container. */
  quantity: number; unloaded: number;
}
export interface WarRtsCargoOrderV240 extends WarRtsMissionOrderV238 {
  operation: "install" | "align" | "haul" | "guard" | "board" | "disembark";
  workStage: "fetch" | "carry" | "site";
}
export interface WarRtsCargoPresentationV240 {
  lots: WarRtsCargoLotV240[]; winch: WarRtsMissionDeviceV239; kit: WarRtsMissionObjectV239;
  enemyBoat: WarRtsBoardingV239 | null;
  highRoute: Point & { radius: number; operatorIds: string[]; active: boolean };
  loadingStopped: boolean;
}
export interface WarRtsCommonMissionV240 extends Omit<WarRtsCommonMissionV239, "version"> {
  version: 237 | 238 | 239 | 240;
  cargo: WarRtsCargoPresentationV240 | null;
}
export interface WarRtsCargoMissionV240 extends Omit<WarRtsCommonMissionV240, "version" | "objects" | "devices" | "orders" | "boarding" | "cargo"> {
  version: 240; mode: "physical"; objects: WarRtsMissionObjectV239[]; devices: WarRtsMissionDeviceV239[];
  orders: WarRtsCargoOrderV240[]; boarding: WarRtsBoardingV239;
  lots: WarRtsCargoLotV240[]; kit: WarRtsMissionObjectV239; winch: WarRtsMissionDeviceV239;
  enemyBoat: WarRtsBoardingV239; enemyLaunched: boolean;
  highRoute: Point & { radius: number; operatorIds: string[]; active: boolean };
  loadingStopped: boolean; nextEnemyAt: number; nextBoatHitAt: number;
  originalTerrain: WarRtsTerrainV234;
}
export interface WarRtsStateV240 extends WarRtsStateV239 { missionV240: WarRtsCargoMissionV240 | null }
export type WarRts25dStateV240 = WarRtsStateV240;
export interface WarRtsUpdateV240 { state: WarRtsStateV240; accepted: boolean; message: string }
export const WAR_RTS_PHYSICAL_MISSION_IDS_V240 = [...WAR_RTS_PHYSICAL_MISSION_IDS_V239, "W3-RTS14"] as const;
export const isWarRtsPhysicalMissionV240 = (id: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V240 as readonly string[]).includes(id);
/** W3 supplies the contract and source roster. All geometry, seconds, cargo
 * partitions and boat capacities below are explicit authored exercise balance. */
export const WAR_RTS_CARGO_BALANCE_V240 = {
  interactionRadius: 58, exitRadius: 95, installSeconds: 5, fetchSeconds: 2,
  alignSeconds: 4, haulSeconds: 10, boardSeconds: 1.8, unloadSeconds: 3,
  boatCapacity: 18, boatHp: 64, enemyBoatHp: 40, boatSpeed: 94,
  tideLowSeconds: 64, tideWarningSeconds: 12, tideHighSeconds: 34,
  guardCount: 2, guardRadius: 105, boatAttackInterval: 2,
} as const;
const B = WAR_RTS_CARGO_BALANCE_V240;
const SOURCE = "W3-RTS14";
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const sid = (key: string) => `W240-${SOURCE}-${key}`;
const round = (n: number) => Math.round(n * 1000) / 1000;
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV240, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
const boats = (s: WarRtsStateV240) => s.missionV240 ? [s.missionV240.boarding, s.missionV240.enemyBoat] : [];
const boatOf = (s: WarRtsStateV240, uid: string) => boats(s).find(b => b.passengerIds.includes(uid));
const transitOf = (s: WarRtsStateV240, uid: string) => s.missionV240?.transits.find(t => t.unitId === uid);
const available = (s: WarRtsStateV240, u: WarRtsUnitV234) => alive(u) && !boatOf(s, u.id) && !transitOf(s, u.id);
const allies = (s: WarRtsStateV240) => s.units.filter(u => u.side === "ally" && alive(u));
const bodyLoad = (s: WarRtsStateV240, u: WarRtsUnitV234) => ["W3-U17", "W3-U19", "W3-U26"].includes(u.unitId) || (s.logisticsV235.carriedRav[u.id] ?? 0) > 0 ? 2 : 1;
function rect(key: string, r: WarRtsWalkRectV239, opaque = false, kind: WarRtsObstacleV234["kind"] = "rock"): WarRtsObstacleV234 {
  return { id: sid(key), ...r, kind, shape: "rect", radius: 0, elevation: opaque ? 45 : 0, opaque };
}
function inside(p: Point, r: WarRtsWalkRectV239, margin = 0) { return p.x >= r.x - margin && p.x <= r.x + r.width + margin && p.y >= r.y - margin && p.y <= r.y + r.height + margin; }
function complement(w: number, h: number, regions: WarRtsWalkRectV239[]) {
  const xs = [...new Set([0, w, ...regions.flatMap(r => [r.x, r.x + r.width])])].sort((a, b) => a - b);
  const ys = [...new Set([0, h, ...regions.flatMap(r => [r.y, r.y + r.height])])].sort((a, b) => a - b);
  const result: WarRtsObstacleV234[] = [];
  for (let y = 0; y + 1 < ys.length; y++) for (let x = 0; x + 1 < xs.length; x++) {
    if (!regions.some(r => inside({ x: (xs[x] + xs[x + 1]) / 2, y: (ys[y] + ys[y + 1]) / 2 }, r))) result.push(rect(`water-${x}-${y}`, { x: xs[x], y: ys[y], width: xs[x + 1] - xs[x], height: ys[y + 1] - ys[y] }, false, "water"));
  }
  return result;
}
function free(t: WarRtsTerrainV234, p: Point, occupied: Point[] = [], radius = 8): Point {
  for (let ring = 0; ring < 24; ring++) for (let k = 0; k < (ring ? 20 : 1); k++) {
    const q = { x: p.x + Math.cos(k * Math.PI / 10) * ring * 14, y: p.y + Math.sin(k * Math.PI / 10) * ring * 14 };
    if (canStandWarRts25dV234(t, q, radius, false) && occupied.every(v => dist(v, q) >= radius * 2 + 5)) return q;
  }
  throw new Error("Aucun emplacement praticable pour le mandat de chargement.");
}
function object(key: string, label: string, p: Point, roles: string[]): WarRtsMissionObjectV239 {
  return { id: sid(key), label, kind: "cargo", ...pt(p), level: 0, status: "ground", carrierId: null, identified: true, sourceId: SOURCE, load: 2, eligibleRoleIds: roles, destinationId: null };
}
function makeBoat(key: string, label: string, p: Point, capacity: number, hp: number, berths: WarRtsBoardingV239["berths"], people: string[]): WarRtsBoardingV239 {
  return { id: sid(key), label, ...pt(p), phase: "moored", capacity, passengerIds: [...people], lostPassengerIds: [], integrity: hp, maxIntegrity: hp, berthId: berths[0].id, destinationId: null, fromBerthId: berths[0].id, path: [], waypointIndex: 0, berths, plannedUnitIds: [...people], landedUnitIds: [], load: 0 };
}
export function createWarRts25dV240(missionId: string, rules: Rules): WarRtsStateV240 {
  const s: WarRtsStateV240 = { ...createWarRts25dV239(missionId, rules), missionV240: null };
  if (missionId !== SOURCE) return s;
  const entry = rules.entries.find(e => e.id === SOURCE && e.sheet === "Scénarios RTS"), map = rules.entries.find(e => e.id === "W3-MAP07" && e.sheet === "Cartes des escarmouches");
  if (!entry || !map || entry.fields.find(f => f.column === "C")?.value !== "W3-MAP07" || s.terrain.width !== 2592 || s.terrain.height !== 1728) throw new Error("Contrat source RTS14/MAP07 incompatible.");
  const land: WarRtsWalkRectV239[] = [{ x: 16, y: 16, width: 2560, height: 984 }, { x: 640, y: 980, width: 420, height: 290 }, { x: 1750, y: 980, width: 330, height: 480 }, { x: 90, y: 1420, width: 470, height: 280 }];
  const walls = [rect("wall-west", { x: 1140, y: 760, width: 100, height: 240 }, true), rect("wall-east", { x: 1570, y: 430, width: 90, height: 330 }, true), rect("stranded-hull", { x: 2150, y: 800, width: 200, height: 110 }, true)];
  const terrain = { ...s.tacticsV236.baseTerrain, start: { x: 800, y: 1030 }, obstacles: [...walls, ...complement(2592, 1728, land)], hazards: [] };
  replaceWarRtsBaseTerrainV236(s, terrain);
  const occupied: Point[] = [];
  for (const [i, u] of allies(s).entries()) { Object.assign(u, free(s.terrain, { x: 700 + i % 4 * 42, y: 1030 + Math.floor(i / 4) * 55 }, occupied)); occupied.push(pt(u)); halt(u); }
  const raid = s.units.filter(u => u.side === "enemy" && u.unitId === "W3-U26");
  if (raid.length !== 3 || allies(s).length !== 8 || allies(s).filter(u => u.unitId === "W3-U20").length !== 2) throw new Error("Effectifs source RTS14 incompatibles.");
  for (const [i, u] of s.units.filter(u => u.side === "enemy" && !raid.includes(u)).entries()) { Object.assign(u, free(s.terrain, { x: 1820 + i % 3 * 40, y: 620 + Math.floor(i / 3) * 60 }, occupied)); occupied.push(pt(u)); halt(u); }
  const dock = { id: sid("dock"), label: "Ponton du treuil", kind: "dock" as const, x: 800, y: 1350, land: { x: 800, y: 1230 } };
  const home = { id: sid("home"), label: "Rive de retour", kind: "home" as const, x: 252, y: 1330, land: { x: 252, y: 1460 } };
  const offshore = { id: sid("rival-offshore"), label: "Approche rivale au large", kind: "beach" as const, x: 2380, y: 1590, land: { x: 1980, y: 1420 } };
  const rivalDock = { id: sid("rival-dock"), label: "Quai secondaire", kind: "dock" as const, x: 1884, y: 1535, land: { x: 1884, y: 1405 } };
  const kit = object("winch-kit", "Kit fini du treuil", { x: 650, y: 920 }, ["W3-U20"]);
  const winch: WarRtsMissionDeviceV239 = { id: sid("winch"), label: "Treuil de chargement", kind: "marker", x: 795, y: 1150, level: 0, radius: B.interactionRadius, phase: "idle", progress: 0, required: B.installSeconds, integrity: 1, maxIntegrity: 1, operatorIds: [], sourceId: SOURCE };
  const lots: WarRtsCargoLotV240[] = [
    { ...object("lot-1", "Caisse lourde · matériel du ponton", { x: 920, y: 1130 }, ["W3-U19"]), origin: { x: 920, y: 1130 }, aligned: false, alignment: 0, hauled: 0, recovered: false, quantity: 1, unloaded: 0 },
    { ...object("lot-2", "Lot de pièces scellées", { x: 980, y: 1040 }, ["W3-U19"]), origin: { x: 980, y: 1040 }, aligned: false, alignment: 0, hauled: 0, recovered: false, quantity: 1, unloaded: 0 },
    { ...object("lot-3", "Lot de réserves identifiées", { x: 1000, y: 1190 }, ["W3-U19"]), origin: { x: 1000, y: 1190 }, aligned: false, alignment: 0, hauled: 0, recovered: false, quantity: 1, unloaded: 0 },
  ];
  if (s.escort) Object.assign(s.escort, pt(lots[0]));
  s.missionV240 = {
    version: 240, mode: "physical", sourceId: SOURCE,
    sourceCells: [...entry.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M", "N"].includes(f.column)).map(f => f.cell), ...map.fields.filter(f => ["F", "G", "H", "I", "J", "K", "L"].includes(f.column)).map(f => `W3-MAP07:${f.cell}`)],
    objects: [kit, ...lots], devices: [winch], orders: [], extraction: { ...terrain.extraction, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    weather: { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] },
    report: { result: "active", summary: "Chargement physique en cours.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false },
    routes: [], hazards: [], transports: [], groups: [], levels: [{ id: 0, label: "Quais, voie haute et rive de retour", elevation: 0, walkableRects: land }], connections: [], unitLevels: {}, transits: [],
    boarding: makeBoat("boat", "Transport de retour", dock, B.boatCapacity, B.boatHp, [dock, home], []),
    enemyBoat: makeBoat("rival-boat", "Transport d'abordage rival", offshore, 6, B.enemyBoatHp, [offshore, rivalDock], raid.map(u => u.id)), enemyLaunched: false,
    tide: { phase: "low", remaining: B.tideLowSeconds, cave: { x: 1070, y: 1000, width: 230, height: 180 } }, separated: null, prey: null,
    lots, kit, winch, highRoute: { x: 1230, y: 630, radius: B.guardRadius, operatorIds: [], active: false }, loadingStopped: false, nextEnemyAt: 0, nextBoatHitAt: 0, originalTerrain: terrain,
  };
  s.missionV240.boarding.plannedUnitIds = allies(s).map(u => u.id);
  sync(s); controls(s); s.explored = []; s.nextFogAt = 0;
  note(s, "Installez le kit du treuil avec les artisans, alignez les lots avec les porteurs et gardez la voie haute. Chaque personne et chaque lot doit voyager réellement dans le transport.");
  return s;
}
function clone(s: WarRtsStateV240): WarRtsStateV240 {
  if (!s.missionV240) return { ...s };
  const old = s.missionV240, m = structuredClone({ ...old, originalTerrain: undefined }) as unknown as WarRtsCargoMissionV240;
  m.originalTerrain = old.originalTerrain; m.objects = [m.kit, ...m.lots]; m.devices = [m.winch];
  return { ...copyWarRtsStateV236(s), missionV237: s.missionV237, missionV238: s.missionV238, missionV239: s.missionV239, missionV240: m };
}
function loadedLots(s: WarRtsStateV240) { return s.missionV240!.lots.filter(l => l.status === "delivered"); }
function boatLoad(s: WarRtsStateV240, b: WarRtsBoardingV239) {
  return b.passengerIds.reduce((n, uid) => n + bodyLoad(s, s.units.find(u => u.id === uid)!), 0) + (b === s.missionV240!.boarding ? loadedLots(s).reduce((n, l) => n + l.load, 0) : 0);
}
const cache = new WeakMap<WarRtsTerrainV234, { open: WarRtsTerrainV234; water: WarRtsTerrainV234 }>();
function terrains(s: WarRtsStateV240) {
  let value = cache.get(s.terrain);
  if (!value) { value = { open: { ...s.terrain, obstacles: [] }, water: { ...s.terrain, obstacles: s.missionV240!.levels[0].walkableRects.map((r, i) => rect(`shore-${i}`, r)) } }; cache.set(s.terrain, value); }
  return value;
}
function contested(s: WarRtsStateV240, p: Point, radius = 100) { return s.units.some(u => u.side === "enemy" && available(s, u) && dist(u, p) <= radius && sightWarRts25dV234(s, u, p)); }
function near(s: WarRtsStateV240, u: WarRtsUnitV234, p: Point, radius: number = B.interactionRadius) { return available(s, u) && dist(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, 0, s.power); }
function freeHands(s: WarRtsStateV240, u: WarRtsUnitV234) { return s.missionV240!.kit.carrierId !== u.id && !(s.logisticsV235.carriedRav[u.id] > 0) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id); }
function route(s: WarRtsStateV240, u: WarRtsUnitV234, p: Point, attack = false) {
  const path = findPathWarRts25dV234(s.terrain, u, p, u.radius, s.power); if (!path) return false;
  u.order = { kind: attack ? "attack-move" : "move", point: pt(p) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true;
}
function release(s: WarRtsStateV240, ids: Set<string>) {
  const m = s.missionV240!;
  m.orders = m.orders.filter(o => {
    if (["board", "disembark"].includes(o.operation)) {
      o.unitIds = o.unitIds.filter(uid => !ids.has(uid));
      o.slots = Object.fromEntries(Object.entries(o.slots).filter(([uid]) => !ids.has(uid)));
      return o.unitIds.length > 0;
    }
    return !o.unitIds.some(uid => ids.has(uid));
  });
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
}
function controls(s: WarRtsStateV240) {
  const m = s.missionV240!, suspended = [...boats(s).flatMap(b => b.passengerIds), ...m.transits.map(t => t.unitId)];
  const workers = m.orders.filter(o => o.phase !== "approach" && o.operation !== "guard").flatMap(o => o.unitIds);
  const movementScale: Record<string, number> = {}; if (m.kit.carrierId) movementScale[m.kit.carrierId] = .65;
  const unitTerrain: Record<string, WarRtsTerrainV234> = {};
  for (const u of s.units) if (suspended.includes(u.id) || u.status === "down" && !canStandWarRts25dV234(s.terrain, u, 0, true)) unitTerrain[u.id] = terrains(s).open;
  s.scenarioControl = { managed: true, visionLimit: null, sightScreens: [], passiveUnitIds: [...suspended, ...workers], scriptedEnemyIds: s.units.filter(u => u.side === "enemy").map(u => u.id), movementScale, suspendedUnitIds: suspended, visionDisabledUnitIds: suspended, nonCombatantIds: suspended, unitTerrain };
}
function updateTide(s: WarRtsStateV240) {
  const tide = s.missionV240!.tide!, cycle = B.tideLowSeconds + B.tideWarningSeconds + B.tideHighSeconds, beat = s.time % cycle;
  tide.phase = beat < B.tideLowSeconds ? "low" : beat < B.tideLowSeconds + B.tideWarningSeconds ? "warning" : "high";
  tide.remaining = (tide.phase === "low" ? B.tideLowSeconds : tide.phase === "warning" ? B.tideLowSeconds + B.tideWarningSeconds : cycle) - beat;
}
function sync(s: WarRtsStateV240) {
  const m = s.missionV240!;
  updateTide(s);
  for (const b of boats(s)) {
    b.passengerIds = b.passengerIds.filter(uid => alive(s.units.find(u => u.id === uid)!));
    for (const [i, uid] of b.passengerIds.entries()) {
      const u = s.units.find(u => u.id === uid)!; if (transitOf(s, uid)) continue;
      Object.assign(u, { x: b.x + (i % 3 - 1) * 19, y: b.y + (Math.floor(i / 3) - 1) * 20 }); halt(u);
    }
    b.load = boatLoad(s, b);
  }
  for (const l of m.lots) if (l.status === "delivered" && l.unloaded === 0) Object.assign(l, pt(m.boarding));
  if (m.kit.carrierId) {
    const u = s.units.find(u => u.id === m.kit.carrierId)!; Object.assign(m.kit, pt(u));
    if (!alive(u)) { m.kit.status = u.status === "evacuated" ? "extracted" : "ground"; m.kit.carrierId = null; }
  }
  m.highRoute.operatorIds = m.orders.filter(o => o.operation === "guard" && o.phase === "maintain").flatMap(o => o.unitIds).filter(uid => { const u = s.units.find(u => u.id === uid)!; return near(s, u, m.highRoute, B.guardRadius); });
  m.highRoute.active = m.highRoute.operatorIds.length >= B.guardCount && !contested(s, m.highRoute, B.guardRadius);
  m.winch.operatorIds = m.orders.filter(o => ["install", "haul"].includes(o.operation) && o.phase === "working").flatMap(o => o.unitIds);
  const e = m.extraction; e.nominatedUnitIds = s.units.filter(u => u.side === "ally").map(u => u.id);
  e.extractedUnitIds = e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated");
  e.lostUnitIds = e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down");
  e.leftBehindUnitIds = s.phase === "active" ? [] : e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "active");
  e.requestedUnitIds = e.requestedUnitIds.filter(uid => allies(s).some(u => u.id === uid));
  m.report = { result: s.phase, summary: s.phase === "active" ? `${m.lots.filter(l => l.recovered).length}/${m.lots.length} lots revenus ; seules les charges acheminées sont comptées.` : s.lastMessage, extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.lots.filter(l => l.recovered).map(l => l.id), campaignApplied: false };
}
interface Action { id: string; label: string; targetId: string; operation: WarRtsCargoOrderV240["operation"] | "sail" | "stop-loading" | "attack-boat" | "close-loss"; point: Point; seconds: number; roles: string[]; count: number; destinationId?: string }
function specs(s: WarRtsStateV240): Action[] {
  const m = s.missionV240!, b = m.boarding, berth = b.berths.find(p => p.id === b.berthId);
  const out: Action[] = [
    { id: sid("install"), label: "Acheminer le kit et installer le treuil", targetId: m.winch.id, operation: "install", point: m.kit.status === "carried" ? m.winch : m.kit, seconds: B.installSeconds, roles: ["W3-U20"], count: 1 },
    { id: sid("guard"), label: "Garder la voie haute avec deux personnes", targetId: sid("high-route"), operation: "guard", point: m.highRoute, seconds: 0, roles: [], count: 2 },
    { id: sid("board"), label: "Embarquer les personnes sélectionnées", targetId: b.id, operation: "board", point: berth?.land ?? b, seconds: B.boardSeconds, roles: [], count: 100 },
    { id: sid("disembark"), label: "Débarquer les passagers sélectionnés", targetId: b.id, operation: "disembark", point: berth?.land ?? b, seconds: B.boardSeconds, roles: [], count: 100 },
    { id: sid("stop-loading"), label: m.loadingStopped ? "Reprendre le chargement" : "Cesser le chargement et libérer les opérateurs", targetId: m.winch.id, operation: "stop-loading", point: m.winch, seconds: 0, roles: [], count: 0 },
    { id: sid("attack-boat"), label: "Tirer sur la coque d'abordage visible", targetId: m.enemyBoat.id, operation: "attack-boat", point: m.enemyBoat, seconds: 0, roles: [], count: 1 },
    { id: sid("close-loss"), label: "Clore le mandat après perte du transport", targetId: b.id, operation: "close-loss", point: b, seconds: 0, roles: [], count: 0 },
  ];
  for (const l of m.lots) {
    out.push({ id: sid("align-" + l.id), label: `Aligner et sangler : ${l.label}`, targetId: l.id, operation: "align", point: l, seconds: B.alignSeconds, roles: ["W3-U19"], count: 2 });
    out.push({ id: sid("haul-" + l.id), label: `Treuiller à bord : ${l.label}`, targetId: l.id, operation: "haul", point: m.winch, seconds: B.haulSeconds, roles: ["W3-U20", "W3-U19"], count: 2 });
  }
  for (const dest of b.berths) out.push({ id: sid("sail-" + dest.kind), label: `Naviguer : ${dest.label}`, targetId: b.id, operation: "sail", point: dest, seconds: 0, roles: [], count: 0, destinationId: dest.id });
  return out;
}
function selected(s: WarRtsStateV240, a: Action, ids: readonly string[]) {
  const chosen = s.units.filter(u => u.side === "ally" && alive(u) && ids.includes(u.id) && (a.operation === "disembark" ? s.missionV240!.boarding.passengerIds.includes(u.id) && !transitOf(s, u.id) : available(s, u)) && (!a.roles.length || a.roles.includes(u.unitId)));
  if (a.operation === "haul") return [chosen.find(u => u.unitId === "W3-U20"), chosen.find(u => u.unitId === "W3-U19")].filter((u): u is WarRtsUnitV234 => !!u);
  return chosen.slice(0, a.count);
}
function reservedLoad(s: WarRtsStateV240, except?: string) {
  const m = s.missionV240!;
  const incoming = [...new Set(m.orders.filter(o => o.operation === "board" && o.actionId !== except).flatMap(o => o.unitIds))].filter(uid => !m.boarding.passengerIds.includes(uid));
  const cargo = m.orders.filter(o => o.operation === "haul" && o.actionId !== except).map(o => m.lots.find(l => l.id === o.targetId)!).filter(l => l.status !== "delivered");
  return m.boarding.load + incoming.reduce((n, uid) => n + bodyLoad(s, s.units.find(u => u.id === uid)!), 0) + cargo.reduce((n, l) => n + l.load, 0);
}
function reason(s: WarRtsStateV240, a: Action, ids: readonly string[]) {
  const m = s.missionV240!, b = m.boarding, people = selected(s, a, ids);
  if (s.phase !== "active") return "Mandat terminé";
  if (m.orders.some(o => o.actionId === a.id)) return "Cette opération est déjà engagée";
  if (a.operation === "stop-loading") return "";
  if (a.operation === "close-loss") return b.phase === "destroyed" ? "" : "Le transport reste utilisable";
  if (a.operation === "sail") {
    if (b.phase !== "moored") return "La coque doit être amarrée et en état";
    if (b.berthId === a.destinationId) return "Transport déjà à cet amarrage";
    if (b.berthId === sid("home") && loadedLots(s).length) return "Le dépôt physique des lots sur la rive est encore en cours";
    if (m.transits.some(t => t.connectionId === b.id) || m.orders.some(o => ["board", "disembark", "haul"].includes(o.operation))) return "Terminez ou annulez les transferts et le treuillage avant de partir";
    return "";
  }
  if (!people.length || ["align", "haul", "guard"].includes(a.operation) && people.length !== a.count) return a.operation === "haul" ? "Sélectionnez un artisan U20 et un porteur U19 disponibles" : a.operation === "align" ? "Sélectionnez deux porteurs U19 disponibles" : a.operation === "guard" ? "Sélectionnez deux personnes disponibles" : a.operation === "disembark" ? "Sélectionnez des passagers à bord" : "Sélectionnez une personne du rôle requis disponible à pied";
  if (["install", "align", "haul", "guard"].includes(a.operation) && people.some(u => !freeHands(s, u) && !(a.operation === "install" && m.kit.carrierId === u.id))) return "Les opérateurs doivent libérer leurs mains";
  if (["install", "align", "haul"].includes(a.operation) && m.loadingStopped) return "Le chargement est suspendu : reprenez-le explicitement";
  if (a.operation === "install") {
    if (m.winch.phase === "ready") return "Treuil déjà installé";
    if (!["ground", "carried"].includes(m.kit.status)) return "Le kit n'est plus disponible sur le terrain";
    if (m.kit.carrierId && m.kit.carrierId !== people[0].id) return "Reprenez l'installation avec le porteur du kit";
  }
  if (a.operation === "align" || a.operation === "haul") {
    const lot = m.lots.find(l => l.id === a.targetId)!;
    if (lot.status !== "ground") return "Ce lot est déjà chargé, revenu ou perdu";
    if (a.operation === "align" && lot.aligned) return "Lot déjà aligné et sanglé";
    if (a.operation === "haul") {
      if (!lot.aligned || m.winch.phase !== "ready") return "Alignez le lot et installez d'abord le treuil";
      if (m.orders.some(o => o.operation === "haul")) return "Le treuil traite déjà un lot";
      if (b.phase !== "moored" || b.berthId !== sid("dock")) return "Amarrez le transport au ponton du treuil";
      if (reservedLoad(s) + lot.load > b.capacity) return "Charge du transport dépassée, réservations comprises";
      if (!m.highRoute.active) return "Deux personnes doivent garder physiquement la voie haute";
      if (m.tide?.phase === "high") return "Le courant haut suspend le treuillage";
    }
  }
  if (a.operation === "board" || a.operation === "disembark") {
    if (b.phase !== "moored") return "Transport non amarré";
    const berth = b.berths.find(v => v.id === b.berthId)!;
    if (contested(s, berth.land)) return "La passerelle est contestée";
    if (a.operation === "board" && people.some(u => !freeHands(s, u) && m.kit.carrierId === u.id)) return "Posez le kit du treuil avant d'embarquer";
    if (a.operation === "board" && reservedLoad(s) + people.filter(u => !m.orders.some(o => o.operation === "board" && o.unitIds.includes(u.id))).reduce((n, u) => n + bodyLoad(s, u), 0) > b.capacity) return "Capacité insuffisante, personnes et lots réservés compris";
  }
  if (a.operation === "attack-boat") {
    const u = people[0], e = m.enemyBoat;
    if (e.phase === "destroyed" || !warRtsVisiblePointV240(s, e)) return "Coque rivale hors de vue ou déjà perdue";
    if (dist(u, e) > u.range || !sightWarRts25dV234(s, u, e)) return "La coque n'est pas à portée de ce combattant";
    if (u.cooldown > 0) return "Arme en récupération";
    if (u.range > 70 && s.ravRemaining < .2) return "RAV de tir insuffisant";
  }
  return "";
}
function stopPeople(s: WarRtsStateV240, people: WarRtsUnitV234[]) {
  const r = commandWarRts25dV236(s, { kind: "hold", unitIds: people.map(u => u.id) });
  if (!r.accepted) return s;
  const next = { ...r.state, missionV237: s.missionV237, missionV238: s.missionV238, missionV239: s.missionV239, missionV240: s.missionV240 };
  release(next, new Set(people.map(u => u.id))); return next;
}
function sail(s: WarRtsStateV240, b: WarRtsBoardingV239, destinationId: string) {
  const dest = b.berths.find(p => p.id === destinationId)!, path = findPathWarRts25dV234(terrains(s).water, b, dest, 28, false);
  if (!path?.length) return false;
  b.fromBerthId = b.berthId!; b.berthId = null; b.destinationId = dest.id; b.phase = "sailing"; b.path = path; b.waypointIndex = 0; return true;
}
function sink(s: WarRtsStateV240, b: WarRtsBoardingV239) {
  const m = s.missionV240!; b.phase = "destroyed"; b.integrity = 0; b.path = []; b.waypointIndex = 0; b.destinationId = null;
  b.lostPassengerIds = [...b.passengerIds];
  for (const uid of b.passengerIds) { const u = s.units.find(u => u.id === uid)!; u.hp = 0; u.status = "down"; halt(u); }
  m.transits = m.transits.filter(t => !b.lostPassengerIds.includes(t.unitId));
  for (const t of m.transits.filter(t => t.connectionId === b.id && t.kind === "board")) t.returning = true;
  b.passengerIds = []; b.load = 0;
  if (b.id === m.boarding.id) for (const l of loadedLots(s)) { l.status = "lost"; l.carrierId = null; Object.assign(l, pt(b)); }
  note(s, b.id === m.boarding.id ? "Le transport de retour est perdu. Occupants et lots embarqués gardent leurs identités dans les pertes." : "La coque rivale est perdue. Seuls ses occupants encore embarqués sont perdus ; les personnes déjà débarquées restent sur le quai.");
}
export function commandWarRts25dV240(current: WarRtsStateV240, command: WarRtsCommandV240): WarRtsUpdateV240 {
  if (!current.missionV240) { const r = commandWarRts25dV239(current, command); return { ...r, state: { ...r.state, missionV240: null } }; }
  const fail = (message: string): WarRtsUpdateV240 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (command.kind === "mission-action") {
    const a = specs(current).find(v => v.id === command.actionId);
    if (!a || !Array.isArray(command.unitIds)) return fail("Action de chargement inconnue.");
    const why = reason(current, a, command.unitIds); if (why) return fail(why);
    let s = clone(current); const people = selected(s, a, command.unitIds), m = s.missionV240!;
    if (a.operation === "sail") {
      if (!sail(s, m.boarding, a.destinationId!)) return fail("Aucun trajet aquatique praticable pour cette coque.");
      note(s, `Transport en route : ${m.boarding.passengerIds.length} personne(s), ${loadedLots(s).length} lot(s). Les personnes et lots du quai ne sont pas ajoutés au manifeste.`);
    } else if (a.operation === "close-loss") {
      finish(s, m.extraction.extractedUnitIds.length ? "retreat" : "defeat");
    } else if (a.operation === "stop-loading") {
      m.loadingStopped = !m.loadingStopped;
      if (m.loadingStopped) {
        const busy = m.orders.filter(o => ["install", "align", "haul"].includes(o.operation)).flatMap(o => o.unitIds);
        release(s, new Set(busy)); for (const uid of busy) halt(s.units.find(u => u.id === uid)!);
      }
      note(s, m.loadingStopped ? "Manœuvre interrompue, frein du treuil serré. Les lots restent à leur position ; les opérateurs sont libres de se retirer." : "Chargement de nouveau autorisé. Les opérations reprennent depuis le travail et les positions conservés.");
    } else if (a.operation === "attack-boat") {
      const u = people[0], e = m.enemyBoat, cost = u.range > 70 ? .2 : 0;
      s.ravRemaining = round(s.ravRemaining - cost); s.logisticsV235.ammunitionSpent = round(s.logisticsV235.ammunitionSpent + cost);
      u.cooldown = u.range > 70 ? 1.45 : .95; u.facing = Math.atan2(e.y - u.y, e.x - u.x); e.integrity = Math.max(0, e.integrity - u.attack);
      s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(u), toX: e.x, toY: e.y, side: "ally", sourceId: u.id, targetId: e.id, life: .22 }, { id: s.nextEffect++, kind: "impact", ...pt(e), side: "enemy", sourceId: u.id, targetId: e.id, life: .22 });
      if (!e.integrity) sink(s, e); else note(s, "Tir réel sur le transport rival ; portée, cadence et munitions respectées.");
    } else {
      if (a.operation !== "disembark") s = stopPeople(s, people);
      const ms = s.missionV240!, chosen = people.map(u => s.units.find(v => v.id === u.id)!), slots: Record<string, Point> = {}, used: Point[] = [];
      for (const [i, u] of chosen.entries()) {
        const point = free(s.terrain, { x: a.point.x + (i % 3 - (chosen.length > 1 ? 1 : 0)) * 27, y: a.point.y + Math.floor(i / 3) * 27 }, used, u.radius);
        if (dist(point, a.point) > (a.operation === "guard" ? B.guardRadius : B.interactionRadius) + chosen.length * 22) return fail("Le point d'intervention est occupé.");
        if (a.operation !== "disembark" && !route(s, u, point)) return fail("Pas de chemin terrestre vers cette intervention ; utilisez le transport pour changer de rive.");
        slots[u.id] = point; used.push(point);
      }
      ms.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, unitIds: chosen.map(u => u.id), phase: a.operation === "disembark" ? "working" : "approach", progress: 0, required: a.seconds, slots, workStage: a.operation === "install" && ms.kit.status !== "carried" ? "fetch" : a.operation === "install" ? "carry" : "site" });
      note(s, `${a.label} : déplacement puis intervention sur place.`);
    }
    sync(s); controls(s); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-drop") {
    if (command.objectId !== current.missionV240.kit.id || current.missionV240.kit.status !== "carried") return fail("Seul le kit porté peut être déposé ; les caisses lourdes restent au treuil.");
    const uid = current.missionV240.kit.carrierId!, u = current.units.find(u => u.id === uid)!;
    if (!available(current, u)) return fail("Le porteur doit être disponible à pied.");
    const s = clone(current), m = s.missionV240!; release(s, new Set([uid])); halt(s.units.find(v => v.id === uid)!); m.kit.status = "ground"; m.kit.carrierId = null; Object.assign(m.kit, pt(u));
    sync(s); controls(s); note(s, "Kit déposé à l'emplacement réel du porteur."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length) return fail("Sélectionnez les personnes à ramener.");
    let s = clone(current); const people = s.units.filter(u => command.unitIds.includes(u.id) && u.side === "ally" && available(s, u));
    if (people.length !== new Set(command.unitIds).size) return fail("Les personnes doivent d'abord débarquer sur la rive de retour.");
    if (people.some(u => s.missionV240!.kit.carrierId === u.id)) return fail("Posez le kit avant l'évacuation.");
    s = stopPeople(s, people); const used: Point[] = [];
    for (const old of people) { const u = s.units.find(v => v.id === old.id)!, p = free(s.terrain, s.missionV240!.extraction, used, u.radius); if (dist(p, s.missionV240!.extraction) > B.exitRadius || !route(s, u, p)) return fail("La sortie se trouve sur la rive de retour : embarquez puis débarquez réellement."); used.push(p); }
    s.missionV240!.extraction.requestedUnitIds.push(...people.map(u => u.id)); sync(s); controls(s); note(s, "Retour nominatif en marche vers la sortie réelle."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV240(current)) return fail("Une personne doit atteindre la rive de retour pour clore un repli.");
    const s = clone(current), m = s.missionV240!;
    for (const u of allies(s)) if (near(s, u, m.extraction, B.exitRadius) && !contested(s, m.extraction)) evacuate(s, u);
    finish(s, "retreat"); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier de chargement et son retour physique.");
  if (command.kind === "recover-drop") { const drop = current.logisticsV235.drops.find(d => d.id === command.dropId); if (drop && !canStandWarRts25dV234(current.terrain, drop, 0, true)) return fail("RAV immergés : aucun plongeur ni récupération gratuite n'est disponible ici."); }
  if ("unitIds" in command) {
    const people = current.units.filter(u => command.unitIds.includes(u.id));
    if (people.length !== new Set(command.unitIds).size || !people.length || people.some(u => u.side !== "ally" || !available(current, u))) return fail("Sélection non disponible à pied : transport, transfert ou perte.");
    if (["haul-rav", "recover-drop", "build-medical", "heal-post", "build-structure", "resume-build"].includes(command.kind) && people.some(u => current.missionV240!.kit.carrierId === u.id)) return fail("Posez le kit du treuil avant de travailler ou de charger du ravitaillement.");
    if ("queued" in command && command.queued && current.missionV240.orders.some(o => o.unitIds.some(uid => command.unitIds.includes(uid)))) return fail("Terminez ou annulez l'intervention avant une chaîne d'ordres.");
    if ("point" in command && command.point.level !== undefined && command.point.level !== 0) return fail("Ce mandat utilise les quais et la côte sur un seul plan de marche.");
  }
  const r = commandWarRts25dV236(current, command); if (!r.accepted) return fail(r.message);
  const s = clone({ ...r.state, missionV237: current.missionV237, missionV238: current.missionV238, missionV239: null, missionV240: current.missionV240 });
  if ("unitIds" in command && !("queued" in command && command.queued)) release(s, new Set(command.unitIds));
  sync(s); controls(s); return { ...r, state: s };
}
function completedOrder(s: WarRtsStateV240, o: WarRtsCargoOrderV240) { s.missionV240!.orders = s.missionV240!.orders.filter(v => v !== o); }
function startTransit(s: WarRtsStateV240, u: WarRtsUnitV234, b: WarRtsBoardingV239, kind: "board" | "disembark", target: Point) {
  halt(u); s.missionV240!.transits.push({ unitId: u.id, connectionId: b.id, kind, from: { ...pt(u), level: 0 }, to: { ...pt(target), level: 0 }, progress: 0, required: B.boardSeconds });
}
function processOrders(s: WarRtsStateV240, dt: number) {
  const m = s.missionV240!;
  for (const o of [...m.orders]) {
    const people = o.unitIds.map(uid => s.units.find(u => u.id === uid)!);
    if (people.some(u => !alive(u))) { completedOrder(s, o); continue; }
    if (["board", "disembark"].includes(o.operation)) {
      const b = m.boarding, berth = b.berths.find(p => p.id === b.berthId);
      if (b.phase !== "moored" || !berth) { completedOrder(s, o); continue; }
      for (const u of people) {
        if (transitOf(s, u.id)) continue;
        if (o.operation === "board" && b.passengerIds.includes(u.id) || o.operation === "disembark" && !b.passengerIds.includes(u.id)) { o.unitIds = o.unitIds.filter(uid => uid !== u.id); delete o.slots[u.id]; continue; }
        if (contested(s, berth.land)) continue;
        if (o.operation === "board" && near(s, u, o.slots[u.id], 18)) {
          if (reservedLoad(s, o.actionId) + people.filter(p => !b.passengerIds.includes(p.id)).reduce((n, p) => n + bodyLoad(s, p), 0) > b.capacity) continue;
          startTransit(s, u, b, "board", b);
        } else if (o.operation === "disembark") {
          const landing = o.slots[u.id];
          if (s.units.some(v => v.id !== u.id && available(s, v) && dist(v, landing) < v.radius + u.radius + 3) || m.transits.some(t => t.unitId !== u.id && t.kind === "disembark" && dist(t.to, landing) < u.radius * 2 + 3)) continue;
          startTransit(s, u, b, "disembark", landing);
        }
      }
      if (!o.unitIds.length) completedOrder(s, o); continue;
    }
    if (people.some(u => !available(s, u))) { completedOrder(s, o); continue; }
    if (o.phase === "approach") {
      if (!people.every(u => near(s, u, o.slots[u.id], 20))) continue;
      o.phase = o.operation === "guard" ? "maintain" : "working"; for (const u of people) halt(u);
    }
    if (o.operation === "guard") continue;
    if (!people.every(u => near(s, u, o.slots[u.id], B.interactionRadius)) || contested(s, people[0], 95)) continue;
    if (o.operation === "install") {
      if (o.workStage === "fetch") {
        o.progress = Math.min(B.fetchSeconds, o.progress + dt);
        if (o.progress < B.fetchSeconds) continue;
        m.kit.status = "carried"; m.kit.carrierId = people[0].id; Object.assign(m.kit, pt(people[0]));
        const point = free(s.terrain, { x: m.winch.x - 26, y: m.winch.y - 20 });
        if (!route(s, people[0], point)) { completedOrder(s, o); continue; }
        o.slots[people[0].id] = point; o.workStage = "carry"; o.phase = "approach"; o.progress = 0;
      } else {
        m.winch.phase = "working"; m.winch.progress = Math.min(B.installSeconds, m.winch.progress + dt); o.progress = m.winch.progress;
        if (m.winch.progress >= B.installSeconds) { m.winch.phase = "ready"; m.kit.status = "delivered"; m.kit.carrierId = null; m.kit.destinationId = m.winch.id; Object.assign(m.kit, pt(m.winch)); completedOrder(s, o); note(s, "Kit acheminé et treuil installé sur ses appuis. Aucun matériel supplémentaire n'est créé."); }
      }
    } else if (o.operation === "align") {
      const l = m.lots.find(l => l.id === o.targetId)!;
      if (l.status !== "ground" || l.aligned) { completedOrder(s, o); continue; }
      l.alignment = Math.min(B.alignSeconds, l.alignment + dt); o.progress = l.alignment;
      if (l.alignment >= B.alignSeconds) { l.aligned = true; completedOrder(s, o); note(s, `${l.label} : points de traction alignés et sangles posées par les deux porteurs.`); }
    } else if (o.operation === "haul") {
      const l = m.lots.find(l => l.id === o.targetId)!, b = m.boarding;
      if (l.status !== "ground" || b.phase !== "moored" || b.berthId !== sid("dock")) { completedOrder(s, o); continue; }
      if (!m.highRoute.active || m.tide!.phase === "high" || contested(s, m.winch)) continue;
      l.hauled = Math.min(B.haulSeconds, l.hauled + dt); o.progress = l.hauled;
      const f = l.hauled / B.haulSeconds; Object.assign(l, { x: l.origin.x + (b.x - l.origin.x) * f, y: l.origin.y + (b.y - l.origin.y) * f });
      if (l.hauled >= B.haulSeconds) { l.status = "delivered"; l.destinationId = b.id; completedOrder(s, o); note(s, `${l.label} réellement chargée. ${loadedLots(s).length}/${m.lots.length} lots embarqués.`); }
    }
  }
}
function processTransits(s: WarRtsStateV240, dt: number) {
  const m = s.missionV240!;
  for (const t of [...m.transits]) {
    const u = s.units.find(u => u.id === t.unitId)!, b = boats(s).find(b => b.id === t.connectionId)!;
    if (!alive(u)) { m.transits = m.transits.filter(v => v !== t); continue; }
    const berth = b.berths.find(v => v.id === b.berthId);
    if (u.side === "ally" && (!berth || contested(s, berth.land)) || b.phase === "destroyed") t.returning = true;
    const next = Math.max(0, Math.min(t.required, t.progress + (t.returning ? -dt : dt))), f = next / t.required;
    const candidate = { x: t.from.x + (t.to.x - t.from.x) * f, y: t.from.y + (t.to.y - t.from.y) * f };
    const landing = t.returning ? t.from : t.to;
    const onLand = t.returning ? t.kind === "board" : t.kind === "disembark";
    if (onLand && (t.returning ? next === 0 : next === t.required) && s.units.some(v => v.id !== u.id && available(s, v) && dist(v, landing) < u.radius + v.radius + 2)) continue;
    t.progress = next; Object.assign(u, candidate);
    if (t.returning ? t.progress > 0 : t.progress < t.required) continue;
    m.transits = m.transits.filter(v => v !== t);
    if (!t.returning) {
      if (t.kind === "board") b.passengerIds.push(u.id);
      else { b.passengerIds = b.passengerIds.filter(uid => uid !== u.id); if (!b.landedUnitIds.includes(u.id)) b.landedUnitIds.push(u.id); }
    }
    if (u.side === "ally") {
      const order = m.orders.find(o => o.unitIds.includes(u.id) && ["board", "disembark"].includes(o.operation));
      if (order) { order.unitIds = order.unitIds.filter(uid => uid !== u.id); delete order.slots[u.id]; if (!order.unitIds.length) completedOrder(s, order); }
    }
    halt(u);
  }
}
function advanceBoat(s: WarRtsStateV240, b: WarRtsBoardingV239, dt: number) {
  if (b.phase !== "sailing") return;
  let budget = B.boatSpeed * dt;
  while (budget > 0 && b.waypointIndex < b.path.length) {
    const p = b.path[b.waypointIndex], d = dist(b, p), amount = Math.min(d, budget);
    if (d > 1e-8) { b.x += (p.x - b.x) / d * amount; b.y += (p.y - b.y) / d * amount; }
    budget -= amount; if (d <= amount + 1e-8) b.waypointIndex++; else break;
  }
  if (b.waypointIndex === b.path.length) { b.berthId = b.destinationId; b.destinationId = null; b.phase = "moored"; b.path = []; b.waypointIndex = 0; }
}
function enemies(s: WarRtsStateV240) {
  const m = s.missionV240!, b = m.enemyBoat;
  if (!m.enemyLaunched && s.time >= B.tideLowSeconds && b.phase !== "destroyed") {
    if (sail(s, b, sid("rival-dock"))) { m.enemyLaunched = true; note(s, "La montée d'eau ouvre l'approche du quai secondaire. Le détachement rival voyage dans sa coque ; il ne surgit pas sur le terrain."); }
  }
  if (b.phase === "moored" && b.berthId === sid("rival-dock")) {
    for (const uid of b.passengerIds) {
      if (transitOf(s, uid)) continue;
      const u = s.units.find(u => u.id === uid)!;
      const occupied = s.units.filter(v => available(s, v)).map(pt).concat(m.transits.filter(t => t.kind === "disembark").map(t => pt(t.to)));
      const landing = free(s.terrain, b.berths[1].land, occupied, u.radius);
      if (dist(landing, b.berths[1].land) <= 75) startTransit(s, u, b, "disembark", landing);
      break;
    }
  }
  if (s.time < m.nextEnemyAt) return;
  m.nextEnemyAt = s.time + .8;
  for (const u of s.units.filter(u => u.side === "enemy" && available(s, u))) {
    const observed = allies(s).filter(a => available(s, a) && dist(u, a) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, a)).sort((a, b) => dist(u, a) - dist(u, b));
    const target = observed[0] ?? (m.enemyLaunched ? m.highRoute : null);
    if (!target) continue;
    const goal = free(s.terrain, { x: target.x + 55, y: target.y + 35 }); route(s, u, goal, true);
  }
}
function attackBoat(s: WarRtsStateV240) {
  const m = s.missionV240!, b = m.boarding;
  if (b.phase === "destroyed" || b.berthId === sid("home") || s.time < m.nextBoatHitAt) return;
  const u = s.units.filter(u => u.side === "enemy" && available(s, u) && u.cooldown <= 0 && dist(u, b) <= u.range && sightWarRts25dV234(s, u, b)).sort((a, z) => dist(a, b) - dist(z, b))[0];
  if (!u) return;
  m.nextBoatHitAt = s.time + B.boatAttackInterval; u.cooldown = 1.45; b.integrity = Math.max(0, b.integrity - u.attack);
  s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(u), toX: b.x, toY: b.y, sourceId: u.id, targetId: b.id, side: "enemy", life: .22 }, { id: s.nextEffect++, kind: "impact", ...pt(b), sourceId: u.id, targetId: b.id, side: "ally", life: .22 });
  if (!b.integrity) sink(s, b);
}
function unloadLots(s: WarRtsStateV240, dt: number) {
  const m = s.missionV240!, b = m.boarding;
  if (b.phase !== "moored" || b.berthId !== sid("home")) return;
  for (const [i, l] of m.lots.entries()) if (l.status === "delivered") {
    l.unloaded = Math.min(B.unloadSeconds, l.unloaded + dt);
    const f = l.unloaded / B.unloadSeconds, end = { x: 360 + i * 48, y: 1450 };
    Object.assign(l, { x: b.x + (end.x - b.x) * f, y: b.y + (end.y - b.y) * f });
    if (l.unloaded >= B.unloadSeconds) { l.recovered = true; l.status = "extracted"; l.destinationId = sid("home"); note(s, `${l.label} déposée sur la rive de retour. Le manifeste ne compte que ce lot réellement déplacé.`); }
  }
}
function evacuate(s: WarRtsStateV240, u: WarRtsUnitV234) { u.status = "evacuated"; halt(u); release(s, new Set([u.id])); }
function finish(s: WarRtsStateV240, phase: "victory" | "retreat" | "defeat") {
  const m = s.missionV240!; s.phase = phase; m.orders = []; m.extraction.requestedUnitIds = []; m.winch.operatorIds = [];
  for (const u of s.units) halt(u);
  settleWarRtsStateV236(s);
  note(s, phase === "victory" ? "Les trois lots et les survivants ont réellement rejoint le retour. Pertes et dépenses restent celles du mandat ; aucun gain de campagne n'est appliqué." : phase === "retreat" ? "Repli enregistré avec les personnes et lots réellement revenus. Les charges et personnes restées au quai ne sont pas ajoutées au retour." : "Aucune personne encore disponible pour poursuivre ; les pertes et charges laissées restent enregistrées.");
  sync(s); controls(s);
}
function extraction(s: WarRtsStateV240) {
  const m = s.missionV240!;
  for (const uid of [...m.extraction.requestedUnitIds]) { const u = s.units.find(u => u.id === uid)!; if (near(s, u, m.extraction, B.exitRadius) && !contested(s, m.extraction)) evacuate(s, u); }
  if (!allies(s).length) {
    if (m.boarding.phase === "moored" && m.boarding.berthId === sid("home") && loadedLots(s).length) return;
    const returned = s.units.some(u => u.side === "ally" && u.status === "evacuated");
    finish(s, returned ? m.lots.every(l => l.recovered) ? "victory" : "retreat" : "defeat");
  }
}
export function stepWarRts25dV240(current: WarRtsStateV240, seconds: number): WarRtsStateV240 {
  if (!current.missionV240) return { ...stepWarRts25dV239(current, seconds), missionV240: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current); const duration = Math.min(.25, seconds), ticks = Math.ceil(duration * 30), dt = duration / ticks;
  for (let n = 0; n < ticks && s.phase === "active"; n++) {
    sync(s); controls(s);
    s = { ...stepWarRts25dV236(s, dt), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: s.missionV240 };
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
    sync(s); controls(s);
    processOrders(s, dt); processTransits(s, dt);
    for (const b of boats(s)) advanceBoat(s, b, dt);
    enemies(s); attackBoat(s); settleWarRtsStateV236(s);
    sync(s); unloadLots(s, dt); extraction(s); sync(s); controls(s);
  }
  return s;
}
export function warRtsUnitLevelV240(s: WarRtsStateV240, unit: WarRtsUnitV234 | string): WarRtsLevelIdV239 { return s.missionV240 ? 0 : warRtsUnitLevelV239(s, unit); }
export function warRtsUnitStateV240(s: WarRtsStateV240, unit: WarRtsUnitV234 | string): ReturnType<typeof warRtsUnitStateV239> {
  if (!s.missionV240) return warRtsUnitStateV239(s, unit);
  const u = typeof unit === "string" ? s.units.find(u => u.id === unit) : unit;
  if (!u || u.status === "down") return "down"; if (u.status === "evacuated") return "evacuated";
  return transitOf(s, u.id) ? "transiting" : boatOf(s, u.id) ? "boarded" : "available";
}
export function warRtsUnitAvailableV240(s: WarRtsStateV240, unit: WarRtsUnitV234 | string) { return warRtsUnitStateV240(s, unit) === "available"; }
export function warRtsPointElevationV240(s: WarRtsStateV240, p: Point, options: { unitId?: string; level?: number } = {}) { return s.missionV240 ? elevationWarRts25dV234(s.terrain, p) : warRtsPointElevationV239(s, p, options); }
export function warRtsVisiblePointV240(s: WarRtsStateV240, p: Point, level = p.level ?? 0) { return s.missionV240 ? visiblePointWarRts25dV234(s, p) : warRtsVisiblePointV239(s, p, level); }
export function warRtsMissionSignalActiveV240(s: WarRtsStateV240, id: string) { return !s.missionV240 ? warRtsMissionSignalActiveV239(s, id) : id === sid("high-route") ? s.missionV240.highRoute.active : id === s.missionV240.winch.id && s.missionV240.winch.phase === "ready"; }
export function warRtsMissionContractV240(s: WarRtsStateV240): WarRtsCommonMissionV240 {
  if (!s.missionV240) return { ...warRtsMissionContractV239(s), cargo: null };
  const m = s.missionV240!, known = new Set([...s.units.filter(u => u.side === "ally").map(u => u.id), ...visibleWarRts25dEnemiesV234(s).map(u => u.id)]);
  const boat = structuredClone(m.boarding), visibleEnemyBoat = warRtsVisiblePointV240(s, m.enemyBoat);
  return {
    version: 240, mode: "physical", sourceId: m.sourceId, sourceCells: [...m.sourceCells],
    objects: m.objects.map(o => ({ ...o })), devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })), orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: { ...o.slots } })),
    extraction: m.extraction, weather: m.weather, report: m.report, routes: [], hazards: [], transports: [], groups: [], levels: m.levels, connections: [], unitLevels: {},
    transits: m.transits.filter(t => known.has(t.unitId) || s.units.find(u => u.id === t.unitId)?.side === "enemy" && warRtsVisiblePointV240(s, s.units.find(u => u.id === t.unitId)!)).map(t => ({ ...t })),
    boarding: boat, tide: m.tide, separated: null, prey: null,
    cargo: { lots: m.lots.map(l => ({ ...l, origin: { ...l.origin } })), winch: { ...m.winch, operatorIds: [...m.winch.operatorIds] }, kit: { ...m.kit },
      enemyBoat: visibleEnemyBoat ? structuredClone(m.enemyBoat) : null, highRoute: { ...m.highRoute, operatorIds: [...m.highRoute.operatorIds] }, loadingStopped: m.loadingStopped },
  };
}
export function warRtsMissionActionsV240(s: WarRtsStateV240, selectedIds: readonly string[] = []): WarRtsMissionActionV240[] {
  if (!s.missionV240) return warRtsMissionActionsV239(s, selectedIds);
  return specs(s).filter(a => a.operation !== "attack-boat" || warRtsVisiblePointV240(s, s.missionV240!.enemyBoat)).map(a => { const why = reason(s, a, selectedIds); return { id: a.id, targetId: a.targetId, label: a.label, enabled: !why, reason: why || (a.operation === "haul" ? "Deux opérateurs occupés ; la garde, le courant et la capacité restent contrôlés" : "Trajet et intervention physiques"), requiredSeconds: a.seconds, costRav: a.operation === "attack-boat" && (selected(s, a, selectedIds)[0]?.range ?? 0) > 70 ? .2 : 0 }; });
}
export function warRtsMissionTargetsV240(s: WarRtsStateV240): WarRtsMissionTargetV240[] {
  if (!s.missionV240) return warRtsMissionTargetsV239(s);
  const m = s.missionV240!, targets: WarRtsMissionTargetV240[] = [], add = (t: WarRtsMissionTargetV240) => targets.push({ ...t, elevation: warRtsPointElevationV240(s, t) });
  const lotStatus = { ground: "Sur le quai", delivered: "À bord", extracted: "Déposée au retour", lost: "Perdue avec la coque", carried: "Portée", destroyed: "Détruite" };
  for (const l of m.lots) add({ id: l.id, label: l.label, kind: "object", ...pt(l), level: 0, known: true, sourceId: SOURCE, status: `${lotStatus[l.status]} · ${l.aligned ? "sangles posées" : "à aligner"} · ${Math.round(l.hauled / B.haulSeconds * 100)} % de traction`, progress: l.hauled || l.alignment, required: l.hauled ? B.haulSeconds : B.alignSeconds, visualId: ["delivered", "extracted"].includes(l.status) ? "mission-cargo-crate-secured" : "mission-cargo-crate-ground" });
  add({ id: m.winch.id, label: m.winch.label, kind: "device", ...pt(m.winch), level: 0, known: true, sourceId: SOURCE,
    status: m.winch.phase === "ready" ? `${m.loadingStopped ? "Manœuvre suspendue" : "Prêt"} · ${m.winch.operatorIds.length} opérateur(s)` : `Installation ${m.winch.progress.toFixed(1)}/${B.installSeconds} s`, progress: m.winch.progress, required: B.installSeconds,
    visualId: m.orders.some(o => o.operation === "haul" && o.phase === "working") && m.highRoute.active && m.tide!.phase !== "high" ? "mission-cargo-winch-active" : "mission-cargo-winch-idle" });
  if (m.kit.status !== "delivered") add({ id: m.kit.id, label: m.kit.label, kind: "object", ...pt(m.kit), level: 0, known: true, sourceId: SOURCE, status: m.kit.status === "carried" ? "Transporté par l'artisan" : "Au sol, à acheminer", carrierId: m.kit.carrierId, visualId: "mission-relay-box-intact" });
  add({ id: sid("high-route"), label: "Garde de la voie haute", kind: "device", ...pt(m.highRoute), level: 0, known: true, sourceId: SOURCE, status: m.highRoute.active ? "Deux personnes présentes, passage tenu" : `${m.highRoute.operatorIds.length}/${B.guardCount} gardes en poste ; le treuil attend`, progress: Math.min(B.guardCount, m.highRoute.operatorIds.length), required: B.guardCount, radius: m.highRoute.radius });
  for (const b of boats(s)) {
    if (b.id === m.enemyBoat.id && !warRtsVisiblePointV240(s, b)) continue;
    add({ id: b.id, label: b.label, kind: "transport", ...pt(b), level: 0, known: true, sourceId: SOURCE, status: `${b.phase === "sailing" ? "En navigation" : b.phase === "destroyed" ? "Coque perdue" : "Amarré"} · ${b.passengerIds.length} personne(s) · ${b.load}/${b.capacity} places`, progress: b.integrity, required: b.maxIntegrity, visualId: "mission-coastal-transport" });
  }
  for (const berth of m.boarding.berths) add({ id: berth.id, label: berth.label, kind: "route", ...pt(berth.land), level: 0, known: true, sourceId: SOURCE, status: berth.kind === "home" ? "Débarquement et retour des personnes" : "Embarquement des personnes et lots du treuil" });
  add({ id: sid("extraction"), label: "Sortie sur la rive de retour", kind: "extraction", ...pt(m.extraction), level: 0, known: true, sourceId: SOURCE, status: `${m.extraction.extractedUnitIds.length}/${m.extraction.nominatedUnitIds.length} personnes revenues`, radius: m.extraction.radius });
  return targets;
}
export function warRtsMissionObjectivesV240(s: WarRtsStateV240): WarRtsMissionObjectiveV240[] {
  if (!s.missionV240) return warRtsMissionObjectivesV239(s);
  const m = s.missionV240!, objective = (key: string, title: string, progress: number, required: number, status: string, targetId: string): WarRtsMissionObjectiveV240 => ({ id: sid(key), title, progress, required, completed: progress >= required, status, targetId });
  // The escort may board once loading is finished or explicitly abandoned.
  // A tactical pause or temporary high tide does not discharge the guard duty.
  const allLoaded = m.lots.every(l => l.hauled === B.haulSeconds);
  const guardRequired = !allLoaded && !m.loadingStopped && m.boarding.phase !== "destroyed";
  const guardStatus = !guardRequired ? allLoaded ? "Les lots sont chargés ; les gardes peuvent embarquer" : m.loadingStopped ? "Chargement suspendu volontairement ; les gardes peuvent rejoindre le retour" : "Coque perdue ; clore le compte des personnes" : m.highRoute.active ? "Garde maintenue par deux personnes" : "Le départ ou la perte d'un garde suspend la traction";
  return [
    objective("objective-winch", "Installer le treuil avec le kit réellement acheminé", m.winch.progress, B.installSeconds, "U20 transporte puis monte le kit existant", m.winch.id),
    objective("objective-guard", "Couvrir la voie haute pendant chaque treuillage", guardRequired ? m.highRoute.active ? B.guardCount : m.highRoute.operatorIds.length : 0, guardRequired ? B.guardCount : 0, guardStatus, sid("high-route")),
    objective("objective-cargo", "Ramener les trois lots finis sur la rive", m.lots.filter(l => l.recovered).length, m.lots.length, "Les lots interrompus ou laissés au quai n'entrent jamais dans l'inventaire de retour", m.boarding.id),
    objective("objective-people", "Ramener les survivants par le transport et la sortie", m.extraction.extractedUnitIds.length, m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, `${m.extraction.lostUnitIds.length} perte(s) enregistrée(s) ; le repli anticipé garde son résultat distinct`, sid("extraction")),
  ];
}
export function warRtsMissionExitV240(s: WarRtsStateV240, uid: string): (Point & { radius: number }) | null {
  if (!s.missionV240) return warRtsMissionExitV239(s, uid);
  const u = s.units.find(u => u.id === uid); return u && u.side === "ally" && available(s, u) ? { ...pt(s.missionV240.extraction), radius: B.exitRadius } : null;
}
export function warRtsMissionCanRetreatV240(s: WarRtsStateV240) {
  if (!s.missionV240) return warRtsMissionCanRetreatV239(s);
  const e = s.missionV240.extraction; return s.phase === "active" && (e.extractedUnitIds.length > 0 || !contested(s, e) && allies(s).some(u => near(s, u, e, B.exitRadius)));
}
function boatSnapshot(b: WarRtsBoardingV239) {
  return { id: b.id, x: b.x, y: b.y, phase: b.phase, passengerIds: b.passengerIds, lostPassengerIds: b.lostPassengerIds, integrity: b.integrity, berthId: b.berthId, destinationId: b.destinationId, fromBerthId: b.fromBerthId, path: b.path, waypointIndex: b.waypointIndex, landedUnitIds: b.landedUnitIds };
}
export function serializeWarRts25dV240(s: WarRtsStateV240): string {
  const m = s.missionV240;
  if (!m) return JSON.stringify({ version: 240, field: JSON.parse(serializeWarRts25dV239(s)), missionV240: null });
  return JSON.stringify({ version: 240, field: JSON.parse(serializeWarRts25dV236(s)), missionV240: {
    version: 240, sourceId: SOURCE,
    kit: { x: m.kit.x, y: m.kit.y, status: m.kit.status, carrierId: m.kit.carrierId, destinationId: m.kit.destinationId },
    winch: { phase: m.winch.phase, progress: m.winch.progress },
    lots: m.lots.map(l => ({ id: l.id, x: l.x, y: l.y, status: l.status, destinationId: l.destinationId, aligned: l.aligned, alignment: l.alignment, hauled: l.hauled, unloaded: l.unloaded, recovered: l.recovered })),
    boarding: boatSnapshot(m.boarding), enemyBoat: boatSnapshot(m.enemyBoat), enemyLaunched: m.enemyLaunched,
    orders: m.orders, transits: m.transits, loadingStopped: m.loadingStopped, nextEnemyAt: m.nextEnemyAt, nextBoatHitAt: m.nextBoatHitAt,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const list = (v: unknown, allowed: readonly string[], maximum = allowed.length): v is string[] => Array.isArray(v) && v.length <= maximum && new Set(v).size === v.length && v.every(uid => typeof uid === "string" && allowed.includes(uid));
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
function inherited(s: WarRtsStateV239): WarRtsStateV240 { if (s.mission.id === SOURCE) s.missionV237.mode = "legacy"; return { ...s, missionV240: null }; }
export function restoreWarRts25dV240(raw: unknown, rules: Rules): WarRtsStateV240 | null {
  try {
    if (typeof raw === "string" && raw.length > 2200000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237, 238, 239].includes(Number(saved.version))) { const old = restoreWarRts25dV239(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 240 || !record(saved.field)) return null;
    if (saved.missionV240 === null) { if (saved.field.version !== 239) return null; const old = restoreWarRts25dV239(saved.field, rules); return old ? inherited(old) : null; }
    const data = saved.missionV240;
    if (!record(data) || data.version !== 240 || data.sourceId !== SOURCE || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field)) return null;
    const rawField = saved.field.field.field;
    if (rawField.missionId !== SOURCE || !num(rawField.time, 0, 259200) || !Array.isArray(rawField.units) || rawField.units.length > 100 || !rawField.units.every(u => record(u) && typeof u.id === "string" && finite(u))) return null;
    const rawUnits = rawField.units as (Record<string, unknown> & Point & { id: string })[], ids = rawUnits.map(u => u.id), template = createWarRts25dV240(SOURCE, rules), m = template.missionV240!;
    if (new Set(ids).size !== ids.length) return null;
    template.time = rawField.time;
    function readBoat(value: unknown, boat: WarRtsBoardingV239, enemy: boolean) {
      if (!record(value) || value.id !== boat.id || !finite(value) || !["moored", "sailing", "destroyed"].includes(String(value.phase)) || !num(value.integrity, 0, boat.maxIntegrity) || (value.phase === "destroyed") !== (value.integrity === 0) || !list(value.passengerIds, ids, boat.capacity) || !list(value.lostPassengerIds, ids, boat.capacity) || !list(value.landedUnitIds, ids) || value.phase !== "destroyed" && value.lostPassengerIds.length || !boat.berths.some(p => p.id === value.fromBerthId) || !Array.isArray(value.path) || value.path.length > 100 || !value.path.every(finite) || !integer(value.waypointIndex, 0, value.path.length)) return false;
      if (enemy && [...value.passengerIds, ...value.lostPassengerIds, ...value.landedUnitIds].some(uid => !boat.plannedUnitIds.includes(uid))) return false;
      const start = boat.berths.find(p => p.id === value.fromBerthId)!;
      if (value.phase === "moored") { const berth = boat.berths.find(p => p.id === value.berthId); if (!berth || dist(berth, value) > 1e-5 || value.destinationId !== null || value.path.length || value.waypointIndex) return false; }
      if (value.phase === "sailing") {
        const destination = boat.berths.find(p => p.id === value.destinationId), expected = destination && findPathWarRts25dV234(terrains(template).water, start, destination, 28, false);
        if (!expected?.length || value.berthId !== null || JSON.stringify(expected) !== JSON.stringify(value.path) || value.waypointIndex >= expected.length) return false;
        const from = value.waypointIndex ? expected[value.waypointIndex - 1] : start, to = expected[value.waypointIndex];
        if (Math.abs(dist(from, value) + dist(value, to) - dist(from, to)) > 1e-5) return false;
        let traveled = dist(from, value), p: Point = start; for (let i = 0; i < value.waypointIndex; i++) { traveled += dist(p, expected[i]); p = expected[i]; }
        if (traveled > B.boatSpeed * template.time + 1e-5) return false;
      }
      if (value.phase === "destroyed" && (value.passengerIds.length || value.path.length || value.destinationId !== null || value.waypointIndex || value.berthId !== null && !boat.berths.some(p => p.id === value.berthId) || !canStandWarRts25dV234(terrains(template).water, value, 28, true))) return false;
      Object.assign(boat, pt(value), { phase: value.phase, integrity: value.integrity, passengerIds: [...value.passengerIds], lostPassengerIds: [...value.lostPassengerIds], landedUnitIds: [...value.landedUnitIds], berthId: value.berthId, destinationId: value.destinationId, fromBerthId: value.fromBerthId, path: value.path.map(pt), waypointIndex: value.waypointIndex });
      return true;
    }
    if (!readBoat(data.boarding, m.boarding, false) || !readBoat(data.enemyBoat, m.enemyBoat, true) || typeof data.enemyLaunched !== "boolean" || typeof data.loadingStopped !== "boolean" || !num(data.nextEnemyAt, 0, template.time + .8 + 1e-5) || !num(data.nextBoatHitAt, 0, template.time + B.boatAttackInterval + 1e-5)) return null;
    m.enemyLaunched = data.enemyLaunched; m.loadingStopped = data.loadingStopped; m.nextEnemyAt = data.nextEnemyAt; m.nextBoatHitAt = data.nextBoatHitAt;
    if (!m.enemyLaunched && template.time >= B.tideLowSeconds && m.enemyBoat.phase !== "destroyed" || m.enemyLaunched && template.time < B.tideLowSeconds || !m.enemyLaunched && (m.enemyBoat.phase === "sailing" || m.enemyBoat.berthId !== sid("rival-offshore") || m.enemyBoat.landedUnitIds.length)) return null;
    if (!Array.isArray(data.transits) || data.transits.length > ids.length) return null;
    m.transits = [];
    for (const v of data.transits) {
      if (!record(v) || typeof v.unitId !== "string" || !ids.includes(v.unitId) || m.transits.some(t => t.unitId === v.unitId) || !["board", "disembark"].includes(String(v.kind)) || !finite(v.from) || !finite(v.to) || v.from.level !== 0 || v.to.level !== 0 || !num(v.progress, 0, B.boardSeconds) || v.required !== B.boardSeconds || v.returning !== undefined && typeof v.returning !== "boolean") return null;
      const b = [m.boarding, m.enemyBoat].find(b => b.id === v.connectionId), u = rawUnits.find(u => u.id === v.unitId)!, f = v.progress / B.boardSeconds;
      if (!b || u.status !== "active" || b.phase !== "moored" && !(b.phase === "destroyed" && v.kind === "board" && v.returning) || Math.abs(u.x - (v.from.x + (v.to.x - v.from.x) * f)) > 1e-5 || Math.abs(u.y - (v.from.y + (v.to.y - v.from.y) * f)) > 1e-5) return null;
      const berth = b.berths.find(p => p.id === b.berthId); if (!berth) return null;
      if (v.kind === "board" ? b.passengerIds.includes(u.id) || dist(v.to, b) > 1e-5 || dist(v.from, berth.land) > 130 : !b.passengerIds.includes(u.id) || dist(v.from, b) > 90 || dist(v.to, berth.land) > 130 || !canStandWarRts25dV234(template.terrain, v.to, 8, true)) return null;
      m.transits.push({ unitId: v.unitId, connectionId: b.id, kind: v.kind as "board" | "disembark", from: { ...pt(v.from), level: 0 }, to: { ...pt(v.to), level: 0 }, progress: v.progress, required: B.boardSeconds, ...(v.returning !== undefined ? { returning: v.returning } : {}) });
    }
    const passengerIds = [m.boarding, m.enemyBoat].flatMap(b => b.passengerIds), lostIds = [m.boarding, m.enemyBoat].flatMap(b => b.lostPassengerIds), movingIds = m.transits.map(t => t.unitId);
    if (new Set(passengerIds).size !== passengerIds.length || new Set(lostIds).size !== lostIds.length) return null;
    const policyTerrain: Record<string, WarRtsTerrainV234> = {};
    for (const u of rawUnits) if (passengerIds.includes(u.id) || movingIds.includes(u.id) || lostIds.includes(u.id)) policyTerrain[u.id] = terrains(template).open;
    const field = restoreWarRts25dV236(saved.field, rules, { missionManaged: true, terrain: template.tacticsV236.baseTerrain, unitTerrain: policyTerrain, nonCollidingUnitIds: [...passengerIds, ...movingIds], downInDynamicSolids: true, buriedDropAreas: template.terrain.obstacles.filter(o => o.kind === "water" && o.shape === "rect") });
    if (!field || field.mission.id !== SOURCE || field.objectives.some(o => o.completed || o.progress !== 0) || field.escort && (field.escort.secured || field.escort.extracted || field.escort.carrierId !== null) || field.extractionRequested) return null;
    const s: WarRtsStateV240 = { ...field, missionV237: template.missionV237, missionV238: null, missionV239: null, missionV240: m };
    if (!same([...ids].sort(), s.units.map(u => u.id).sort())) return null;
    for (const b of boats(s)) {
      const side = b.id === m.boarding.id ? "ally" : "enemy";
      if ([...b.passengerIds, ...b.lostPassengerIds, ...b.landedUnitIds].some(uid => s.units.find(u => u.id === uid)?.side !== side) || b.passengerIds.some(uid => !alive(s.units.find(u => u.id === uid)!)) || b.lostPassengerIds.some(uid => s.units.find(u => u.id === uid)?.status !== "down")) return null;
      for (const [i, uid] of b.passengerIds.entries()) {
        if (movingIds.includes(uid)) continue; const u = s.units.find(u => u.id === uid)!;
        if (dist(u, { x: b.x + (i % 3 - 1) * 19, y: b.y + (Math.floor(i / 3) - 1) * 20 }) > 1e-5 || u.path.length || u.queue.length || u.order.kind !== "hold") return null;
      }
    }
    const k = data.kit, w = data.winch;
    if (!record(k) || !finite(k) || !["ground", "carried", "delivered"].includes(String(k.status)) || k.carrierId !== null && (typeof k.carrierId !== "string" || !ids.includes(k.carrierId)) || !record(w) || !["idle", "working", "ready"].includes(String(w.phase)) || !num(w.progress, 0, B.installSeconds) || (w.phase === "ready") !== (w.progress === B.installSeconds) || (k.status === "delivered") !== (w.phase === "ready") || w.phase === "idle" && w.progress !== 0) return null;
    if (k.status === "carried") { const u = s.units.find(u => u.id === k.carrierId); if (!u || !available(s, u) || u.side !== "ally" || u.unitId !== "W3-U20" || dist(u, k) > 1e-5 || k.destinationId !== null) return null; }
    else if (k.carrierId !== null || k.status === "ground" && (!canStandWarRts25dV234(s.terrain, k, 0, true) || k.destinationId !== null) || k.status === "delivered" && (dist(k, m.winch) > 1e-5 || k.destinationId !== m.winch.id)) return null;
    Object.assign(m.kit, pt(k), { status: k.status, carrierId: k.carrierId, destinationId: k.destinationId }); Object.assign(m.winch, { phase: w.phase, progress: w.progress });
    if (!Array.isArray(data.lots) || data.lots.length !== m.lots.length) return null;
    for (const [i, l] of m.lots.entries()) {
      const v = data.lots[i];
      if (!record(v) || v.id !== l.id || !finite(v) || !["ground", "delivered", "extracted", "lost"].includes(String(v.status)) || typeof v.aligned !== "boolean" || typeof v.recovered !== "boolean" || !num(v.alignment, 0, B.alignSeconds) || !num(v.hauled, 0, B.haulSeconds) || !num(v.unloaded, 0, B.unloadSeconds) || v.aligned !== (v.alignment === B.alignSeconds) || v.hauled > 0 && (!v.aligned || m.winch.phase !== "ready") || v.recovered !== (v.status === "extracted") || (v.status !== "ground") !== (v.hauled === B.haulSeconds) || (v.status === "extracted") !== (v.unloaded === B.unloadSeconds)) return null;
      if (v.status === "ground") { const dock = m.boarding.berths[0], f = v.hauled / B.haulSeconds; if (dist(v, { x: l.origin.x + (dock.x - l.origin.x) * f, y: l.origin.y + (dock.y - l.origin.y) * f }) > 1e-5 || v.destinationId !== null || v.unloaded !== 0) return null; }
      if (v.status === "delivered") { const f = v.unloaded / B.unloadSeconds; if (v.destinationId !== m.boarding.id || m.boarding.phase === "destroyed" || v.unloaded > 0 && m.boarding.berthId !== sid("home") || dist(v, { x: m.boarding.x + (360 + i * 48 - m.boarding.x) * f, y: m.boarding.y + (1450 - m.boarding.y) * f }) > 1e-5) return null; }
      if (v.status === "extracted" && (v.destinationId !== sid("home") || dist(v, { x: 360 + i * 48, y: 1450 }) > 1e-5)) return null;
      if (v.status === "lost" && (m.boarding.phase !== "destroyed" || v.destinationId !== m.boarding.id || dist(v, m.boarding) > 1e-5)) return null;
      Object.assign(l, pt(v), { status: v.status, destinationId: v.destinationId, aligned: v.aligned, alignment: v.alignment, hauled: v.hauled, unloaded: v.unloaded, recovered: v.recovered });
    }
    // A snapshot is not a full command replay, but physically impossible work
    // cannot be imported even when every individual flag was forged coherently.
    // Kit transport/installation precedes the single serial winch; alignments
    // may run in parallel and therefore contribute a maximum, not a sum.
    const initialKit = createWarRts25dV240(SOURCE, rules).missionV240!.kit;
    const initialOperators = template.units.filter(u => u.side === "ally" && u.unitId === "W3-U20");
    const maxSpeed = Math.max(...initialOperators.map(u => u.speed));
    const pickupMinimum = Math.max(0, Math.min(...initialOperators.map(u => dist(u, initialKit))) - B.interactionRadius) / maxSpeed + B.fetchSeconds;
    const carryMinimum = Math.max(0, dist(initialKit, m.winch) - B.interactionRadius * 2) / (maxSpeed * .65);
    const winchMinimum = pickupMinimum + carryMinimum + m.winch.progress;
    const hauledTotal = m.lots.reduce((sum, lot) => sum + lot.hauled, 0);
    const unloading = Math.max(...m.lots.map(lot => lot.unloaded));
    const travelMinimum = unloading > 0 ? dist(m.boarding.berths[0], m.boarding.berths[1]) / B.boatSpeed + unloading : 0;
    if (m.winch.progress > 0 && s.time + 1e-5 < winchMinimum || hauledTotal > 0 && s.time + 1e-5 < winchMinimum + hauledTotal + travelMinimum || m.lots.some(lot => lot.alignment > s.time + 1e-5)) return null;
    if (m.kit.status === "carried" && s.time + 1e-5 < pickupMinimum + Math.max(0, dist(initialKit, m.kit) - B.interactionRadius) / (maxSpeed * .65)) return null;
    if (!Array.isArray(data.orders) || data.orders.length > s.units.length) return null;
    m.orders = []; const assigned = new Set<string>(), actions = specs(s);
    for (const value of data.orders) {
      if (!record(value) || typeof value.actionId !== "string" || m.orders.some(o => o.actionId === value.actionId) || !["approach", "working", "maintain"].includes(String(value.phase)) || !["fetch", "carry", "site"].includes(String(value.workStage)) || !list(value.unitIds, ids) || !value.unitIds.length || !record(value.slots) || !same(Object.keys(value.slots).sort(), [...value.unitIds].sort())) return null;
      const a = actions.find(a => a.id === value.actionId);
      if (!a || ["sail", "stop-loading", "attack-boat", "close-loss"].includes(a.operation) || a.operation !== value.operation || a.targetId !== value.targetId || a.seconds !== value.required || !num(value.progress, 0, a.seconds) || value.phase === "maintain" && a.operation !== "guard" || a.operation === "guard" && value.phase === "working" || ["align", "haul", "guard"].includes(a.operation) && value.unitIds.length !== a.count || a.operation === "install" && value.unitIds.length !== 1) return null;
      const slots: Record<string, Point> = {};
      for (const uid of value.unitIds) {
        const u = s.units.find(u => u.id === uid)!, p = value.slots[uid];
        if (assigned.has(uid) || u.side !== "ally" || !alive(u) || !finite(p) || !canStandWarRts25dV234(s.terrain, p, u.radius, true) || a.roles.length && !a.roles.includes(u.unitId) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || s.tacticsV236.orders.some(o => o.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid)) return null;
        const target = a.operation === "install" && value.workStage === "carry" ? m.winch : a.point;
        if (dist(p, target) > (a.operation === "board" || a.operation === "disembark" ? 130 : B.interactionRadius + value.unitIds.length * 22)) return null;
        if (!["board", "disembark"].includes(a.operation) && !available(s, u)) return null;
        assigned.add(uid); slots[uid] = pt(p);
      }
      if (a.operation === "haul" && (!value.unitIds.some(uid => s.units.find(u => u.id === uid)!.unitId === "W3-U20") || !value.unitIds.some(uid => s.units.find(u => u.id === uid)!.unitId === "W3-U19") || m.lots.find(l => l.id === a.targetId)!.status !== "ground")) return null;
      if (m.loadingStopped && ["install", "align", "haul"].includes(a.operation)) return null;
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation as WarRtsCargoOrderV240["operation"], unitIds: [...value.unitIds], phase: value.phase as WarRtsCargoOrderV240["phase"], progress: value.progress, required: a.seconds, slots, workStage: value.workStage as WarRtsCargoOrderV240["workStage"] });
    }
    if (m.orders.filter(o => o.operation === "haul").length > 1 || m.transits.some(t => s.phase === "active" && s.units.find(u => u.id === t.unitId)!.side === "ally" && !m.orders.some(o => o.unitIds.includes(t.unitId) && o.operation === (t.kind === "board" ? "board" : "disembark")))) return null;
    const allyIds = s.units.filter(u => u.side === "ally").map(u => u.id), e = data.extraction;
    if (!record(e) || !same(e.nominatedUnitIds as string[] ?? [], allyIds) || !list(e.requestedUnitIds, allyIds) || !list(e.extractedUnitIds, allyIds) || !list(e.lostUnitIds, allyIds) || !list(e.leftBehindUnitIds, allyIds)) return null;
    if (!same(e.extractedUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated")) || !same(e.lostUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down")) || !same(e.leftBehindUnitIds, s.phase === "active" ? [] : allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "active")) || e.requestedUnitIds.some(uid => !available(s, s.units.find(u => u.id === uid)!))) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...allyIds], requestedUnitIds: [...e.requestedUnitIds], extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds] };
    for (const u of s.units) {
      if (u.status === "evacuated" && dist(u, m.extraction) > B.exitRadius + 1e-5 || u.status === "down" && !canStandWarRts25dV234(s.terrain, u, 0, true) && !lostIds.includes(u.id)) return null;
    }
    sync(s); controls(s);
    if (boats(s).some(b => b.load > b.capacity) || reservedLoad(s) > m.boarding.capacity || !warRtsLogisticsBalanceV235(s).balanced || s.phase === "victory" && (!m.lots.every(l => l.recovered) || allies(s).length || !m.extraction.extractedUnitIds.length) || s.phase === "defeat" && (allies(s).length && m.boarding.phase !== "destroyed" || m.extraction.extractedUnitIds.length) || s.phase === "retreat" && !m.extraction.extractedUnitIds.length || s.phase !== "active" && (m.orders.length || m.extraction.requestedUnitIds.length)) return null;
    return s;
  } catch { return null; }
}
