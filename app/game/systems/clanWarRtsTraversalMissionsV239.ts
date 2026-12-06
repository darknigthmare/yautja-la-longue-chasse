import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visibleWarRts25dEnemiesV234,
  visionWarRts25dV234, terrainWarRtsUnitV234, elevationWarRts25dV234,
  type WarRtsPointV234, type WarRtsUnitV234, type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import { commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236, copyWarRtsStateV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236 } from "./clanWarRtsTacticsV236";
import type { WarRtsMissionExtractionV237, WarRtsMissionReportV237, WarRtsMissionWeatherV237 } from "./clanWarRtsMissionContractsV237";
import {
  createWarRts25dV238, commandWarRts25dV238, stepWarRts25dV238, serializeWarRts25dV238, restoreWarRts25dV238,
  warRtsMissionContractV238, warRtsMissionActionsV238, warRtsMissionTargetsV238, warRtsMissionObjectivesV238,
  warRtsMissionExitV238, warRtsMissionCanRetreatV238, warRtsMissionSignalActiveV238,
  WAR_RTS_PHYSICAL_MISSION_IDS_V238,
  type WarRtsStateV238, type WarRtsCommandV238, type WarRtsCommonMissionV238,
  type WarRtsMissionObjectV238, type WarRtsMissionDeviceV238, type WarRtsMissionOrderV238,
  type WarRtsMissionActionV238, type WarRtsMissionObjectiveV238, type WarRtsMissionTargetV238,
} from "./clanWarRtsExtendedMissionsV238";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
export type WarRtsLevelIdV239 = 0 | 1 | 2;
export interface WarRtsLevelPointV239 extends Point { level: WarRtsLevelIdV239 }
export interface WarRtsWalkRectV239 extends Point { width: number; height: number }
/** Rectangles use a north-west origin; level elevation is added to the existing
 * smooth ground elevation. Navigation remains continuous inside each plane. */
export interface WarRtsLevelV239 {
  id: WarRtsLevelIdV239; label: string; elevation: number;
  walkableRects: WarRtsWalkRectV239[];
}
export interface WarRtsConnectionV239 {
  id: string; label: string; kind: "stairs" | "anchor";
  from: WarRtsLevelPointV239; to: WarRtsLevelPointV239;
  capacity: number; permittedRoleIds: string[]; maxLoad: number;
  phase: "unsecured" | "secured" | "cut"; integrity: number; maxIntegrity: number;
  operatorIds: string[]; occupiedUnitIds: string[]; sabotageProgress: number;
}
export interface WarRtsTransitV239 {
  unitId: string; connectionId: string; kind: "connection" | "board" | "disembark"; from: WarRtsLevelPointV239; to: WarRtsLevelPointV239;
  progress: number; required: number;
  returning?: boolean;
}
export interface WarRtsBerthV239 extends Point {
  id: string; label: string; land: Point; kind: "home" | "beach" | "dock" | "shelter";
}
export interface WarRtsBoardingV239 extends Point {
  id: string; label: string; phase: "moored" | "sailing" | "destroyed";
  capacity: number; passengerIds: string[]; integrity: number; maxIntegrity: number;
  lostPassengerIds: string[];
  berthId: string | null; destinationId: string | null; fromBerthId: string;
  path: Point[]; waypointIndex: number; berths: WarRtsBerthV239[];
  plannedUnitIds: string[]; landedUnitIds: string[]; load: number;
}
export interface WarRtsMissionObjectV239 extends WarRtsMissionObjectV238 { level: WarRtsLevelIdV239 }
export interface WarRtsMissionDeviceV239 extends Omit<WarRtsMissionDeviceV238, "kind"> {
  kind: WarRtsMissionDeviceV238["kind"] | "dock-lever"; level: WarRtsLevelIdV239;
}
export interface WarRtsMissionOrderV239 extends WarRtsMissionOrderV238 {
  level: WarRtsLevelIdV239; operation: "secure" | "cross" | "recover" | "pickup" | "board" | "disembark" | "lever";
}
export interface WarRtsCommonMissionV239 extends Omit<WarRtsCommonMissionV238, "version" | "objects" | "devices" | "orders"> {
  version: 237 | 238 | 239;
  objects: WarRtsCommonMissionV238["objects"] | WarRtsMissionObjectV239[];
  devices: WarRtsCommonMissionV238["devices"] | WarRtsMissionDeviceV239[];
  orders: WarRtsMissionOrderV238[] | WarRtsMissionOrderV239[];
  levels: WarRtsLevelV239[]; connections: WarRtsConnectionV239[];
  unitLevels: Record<string, WarRtsLevelIdV239>; transits: WarRtsTransitV239[];
  boarding: WarRtsBoardingV239 | null;
  tide: { phase: "low" | "warning" | "high"; remaining: number; cave: WarRtsWalkRectV239 } | null;
  separated: { unitIds: string[]; recoveredUnitIds: string[]; woundedUnitId: string | null } | null;
  prey: { phase: "dormant" | "warning" | "crossing" | "gone"; x: number; y: number; remaining: number; hitUnitIds: string[] } | null;
}
export interface WarRtsTraversalMissionV239 extends WarRtsCommonMissionV239 {
  version: 239; mode: "physical"; objects: WarRtsMissionObjectV239[]; devices: WarRtsMissionDeviceV239[]; orders: WarRtsMissionOrderV239[];
  milestones: string[]; nextEnemyAt: number; nextBoatHitAt: number;
  noise: number; prey: { phase: "dormant" | "warning" | "crossing" | "gone"; x: number; y: number; remaining: number; hitUnitIds: string[] } | null;
  /** Source-derived geometry/cache, omitted from serialized checkpoints. */
  originalTerrain: WarRtsTerrainV234; planeTerrains: Record<number, WarRtsTerrainV234>; geometryKey: string;
}
export interface WarRtsStateV239 extends WarRtsStateV238 { missionV239: WarRtsTraversalMissionV239 | null }
export type WarRtsCommandV239 = WarRtsCommandV238;
export interface WarRtsUpdateV239 { state: WarRtsStateV239; accepted: boolean; message: string }
export type WarRts25dStateV239 = WarRtsStateV239;
export type WarRtsMissionActionV239 = WarRtsMissionActionV238;
export type WarRtsMissionObjectiveV239 = WarRtsMissionObjectiveV238;
export interface WarRtsMissionTargetV239 extends Omit<WarRtsMissionTargetV238, "kind"> {
  kind: WarRtsMissionTargetV238["kind"] | "connection";
  level?: number; elevation?: number;
}
export const WAR_RTS_PHYSICAL_MISSION_IDS_V239 = [...WAR_RTS_PHYSICAL_MISSION_IDS_V238, "W3-RTS09", "W3-RTS13"] as const;
export const isWarRtsPhysicalMissionV239 = (id: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V239 as readonly string[]).includes(id);
const OWN_IDS = ["W3-RTS09", "W3-RTS13"];
/** Source supplies roles, people, connections and conditions. Individual HP,
 * seconds, footprints, boat places and layer offsets below are authored balance. */
export const WAR_RTS_TRAVERSAL_BALANCE_V239 = {
  middleHeight: 110, upperHeight: 225, interactionRadius: 54, exitRadius: 90,
  anchorSeconds: 4, anchorHp: 10, sabotageSeconds: 8, transitSeconds: 3,
  recoverySeconds: 3, pickupSeconds: 2, boardingSeconds: 1.5, leverSeconds: 3,
  boatCapacity: 6, boatSpeed: 115, boatHp: 48, boatHitInterval: 2,
  tideLowSeconds: 38, tideWarningSeconds: 12, tideHighSeconds: 24,
  noiseThreshold: 10, preyWarningSeconds: 5, preySpeed: 90, preyDamage: 2,
} as const;
const B = WAR_RTS_TRAVERSAL_BALANCE_V239;
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const id = (s: WarRtsStateV238, key: string) => `W239-${s.mission.id}-${key}`;
const inside = (p: Point, r: WarRtsWalkRectV239, margin = 0) => p.x >= r.x - margin && p.x <= r.x + r.width + margin && p.y >= r.y - margin && p.y <= r.y + r.height + margin;
const allies = (s: WarRtsStateV239) => s.units.filter(u => u.side === "ally" && alive(u));
const has = (s: WarRtsStateV239, key: string) => s.missionV239!.milestones.includes(key);
const mark = (s: WarRtsStateV239, key: string) => { if (!has(s, key)) s.missionV239!.milestones.push(key); };
const level = (s: WarRtsStateV239, u: WarRtsUnitV234) => s.missionV239?.unitLevels[u.id] ?? 0;
const boarded = (s: WarRtsStateV239, u: WarRtsUnitV234) => !!s.missionV239?.boarding?.passengerIds.includes(u.id);
const transiting = (s: WarRtsStateV239, u: WarRtsUnitV234) => !!s.missionV239?.transits.some(t => t.unitId === u.id);
const isolated = (s: WarRtsStateV239, u: WarRtsUnitV234) => !!s.missionV239?.separated?.unitIds.includes(u.id) && !s.missionV239.separated.recoveredUnitIds.includes(u.id);
const controllable = (s: WarRtsStateV239, u: WarRtsUnitV234) => alive(u) && u.side === "ally" && !boarded(s, u) && !transiting(s, u) && !isolated(s, u);
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV239, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function rect(name: string, r: WarRtsWalkRectV239, opaque = false, kind: WarRtsObstacleV234["kind"] = "rock"): WarRtsObstacleV234 { return { id: name, ...r, kind, shape: "rect", radius: 0, elevation: opaque ? 36 : 0, opaque }; }
function free(t: WarRtsTerrainV234, p: Point, used: Point[] = [], radius = 8): Point {
  for (let ring = 0; ring < 24; ring++) for (let k = 0; k < (ring ? 20 : 1); k++) { const q = { x: p.x + Math.cos(k * Math.PI / 10) * ring * 14, y: p.y + Math.sin(k * Math.PI / 10) * ring * 14 }; if (canStandWarRts25dV234(t, q, radius, false) && used.every(v => dist(v, q) >= radius * 2 + 5)) return q; }
  throw new Error("Le plan de marche ne dispose pas d'une place physique.");
}
/** Exact rectangle complement, not a discrete gameplay grid. */
function outside(w: number, h: number, regions: WarRtsWalkRectV239[], key: string) {
  const xs = [...new Set([0, w, ...regions.flatMap(r => [r.x, r.x + r.width])])].sort((a, b) => a - b), ys = [...new Set([0, h, ...regions.flatMap(r => [r.y, r.y + r.height])])].sort((a, b) => a - b), obstacles: WarRtsObstacleV234[] = [];
  for (let y = 0; y + 1 < ys.length; y++) for (let x = 0; x + 1 < xs.length; x++) if (!regions.some(r => inside({ x: (xs[x] + xs[x + 1]) / 2, y: (ys[y] + ys[y + 1]) / 2 }, r))) obstacles.push(rect(`${key}-${x}-${y}`, { x: xs[x], y: ys[y], width: xs[x + 1] - xs[x], height: ys[y + 1] - ys[y] }));
  return obstacles;
}
function clone(s: WarRtsStateV239): WarRtsStateV239 {
  const m = s.missionV239;
  return { ...copyWarRtsStateV236(s), missionV237: s.missionV237, missionV238: s.missionV238, missionV239: m ? { ...m,
    objects: m.objects.map(o => ({ ...o, eligibleRoleIds: [...o.eligibleRoleIds] })), devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })),
    orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: Object.fromEntries(Object.entries(o.slots).map(([uid, p]) => [uid, pt(p)])) })),
    unitLevels: { ...m.unitLevels }, connections: m.connections.map(c => ({ ...c, from: { ...c.from }, to: { ...c.to }, operatorIds: [...c.operatorIds], occupiedUnitIds: [...c.occupiedUnitIds] })), transits: m.transits.map(t => ({ ...t, from: { ...t.from }, to: { ...t.to } })),
    milestones: [...m.milestones], separated: m.separated ? { ...m.separated, unitIds: [...m.separated.unitIds], recoveredUnitIds: [...m.separated.recoveredUnitIds] } : null,
    boarding: m.boarding ? { ...m.boarding, passengerIds: [...m.boarding.passengerIds], lostPassengerIds: [...m.boarding.lostPassengerIds], plannedUnitIds: [...m.boarding.plannedUnitIds], landedUnitIds: [...m.boarding.landedUnitIds], path: m.boarding.path.map(pt) } : null,
    tide: m.tide ? { ...m.tide } : null, prey: m.prey ? { ...m.prey, hitUnitIds: [...m.prey.hitUnitIds] } : null,
    extraction: { ...m.extraction, nominatedUnitIds: [...m.extraction.nominatedUnitIds], requestedUnitIds: [...m.extraction.requestedUnitIds], extractedUnitIds: [...m.extraction.extractedUnitIds], lostUnitIds: [...m.extraction.lostUnitIds], leftBehindUnitIds: [...m.extraction.leftBehindUnitIds] },
    report: { ...m.report, extractedUnitIds: [...m.report.extractedUnitIds], lostUnitIds: [...m.report.lostUnitIds], leftBehindUnitIds: [...m.report.leftBehindUnitIds], objectIds: [...m.report.objectIds] }, weather: { ...m.weather, screens: m.weather.screens.map(p => ({ ...p })) },
  } : null };
}
function makeConnection(s: WarRtsStateV239, key: string, label: string, kind: WarRtsConnectionV239["kind"], from: WarRtsLevelPointV239, to: WarRtsLevelPointV239): WarRtsConnectionV239 {
  return { id: id(s, key), label, kind, from, to, capacity: 1, permittedRoleIds: kind === "anchor" ? ["W3-U12"] : [], maxLoad: 1, phase: kind === "anchor" ? "unsecured" : "secured", integrity: B.anchorHp, maxIntegrity: B.anchorHp, operatorIds: [], occupiedUnitIds: [], sabotageProgress: 0 };
}
function makeObject(s: WarRtsStateV239, key: string, label: string, p: Point, roles: string[], carrier: WarRtsUnitV234 | null = null): WarRtsMissionObjectV239 {
  return { id: id(s, key), label, kind: "cargo", ...pt(carrier ?? p), level: carrier ? level(s, carrier) : 0, status: carrier ? "carried" : "ground", carrierId: carrier?.id ?? null, identified: true, sourceId: s.mission.id, load: 2, eligibleRoleIds: roles, destinationId: null };
}
function canopy(s: WarRtsStateV239) {
  const m = s.missionV239!, t = m.originalTerrain;
  m.levels = [
    { id: 0, label: "Sol humide", elevation: 0, walkableRects: [{ x: 16, y: 16, width: t.width - 32, height: t.height - 32 }] },
    { id: 1, label: "Passerelles moyennes", elevation: B.middleHeight, walkableRects: [{ x: 520, y: 470, width: 150, height: 1210 }, { x: 520, y: 1050, width: 1450, height: 170 }, { x: 1820, y: 470, width: 150, height: 1060 }] },
    { id: 2, label: "Branches hautes", elevation: B.upperHeight, walkableRects: [{ x: 550, y: 510, width: 1390, height: 100 }] },
  ];
  const trunks = [rect(id(s, "trunk-a"), { x: 920, y: 800, width: 110, height: 230 }, true), rect(id(s, "trunk-b"), { x: 1280, y: 1240, width: 130, height: 260 }, true), rect(id(s, "trunk-c"), { x: 1630, y: 670, width: 100, height: 250 }, true)];
  m.originalTerrain = { ...t, obstacles: trunks, hazards: [] };
  m.connections = [makeConnection(s, "stairs-west", "Accès bas aux passerelles", "stairs", { x: 470, y: 1600, level: 0 }, { x: 595, y: 1600, level: 1 }),
    makeConnection(s, "stairs-east", "Descente vers les racines", "stairs", { x: 1895, y: 1450, level: 1 }, { x: 2040, y: 1450, level: 0 }),
    makeConnection(s, "anchor-west", "Ancrage occidental", "anchor", { x: 595, y: 700, level: 1 }, { x: 595, y: 560, level: 2 }),
    makeConnection(s, "anchor-east", "Ancrage oriental", "anchor", { x: 1895, y: 700, level: 1 }, { x: 1895, y: 560, level: 2 })];
  rebuildTerrain(s);
  const team = allies(s).filter(u => u.unitId === "W3-U17"), used: Point[] = [];
  for (const [i, u] of team.entries()) { Object.assign(u, free(s.terrain, { x: 1790 + i * 27, y: 1370 }, used)); used.push(pt(u)); halt(u); }
  team[0].hp = Math.max(1, Math.floor(team[0].maxHp * .55));
  m.separated = { unitIds: team.map(u => u.id), recoveredUnitIds: [], woundedUnitId: team[0].id };
  m.objects.push(makeObject(s, "team-equipment", "Équipement de l'équipe séparée", team[1], ["W3-U17", "W3-U19"], team[1]));
  Object.assign(m.extraction, { x: 2196, y: 252 });
  const enemies = s.units.filter(u => u.side === "enemy"), climbers = enemies.filter(u => u.unitId === "W3-U12");
  for (const [i, u] of enemies.entries()) {
    const l: WarRtsLevelIdV239 = u.unitId === "W3-U12" ? 2 : u.unitId === "W3-U05" ? 1 : 0; m.unitLevels[u.id] = l;
    Object.assign(u, free(m.planeTerrains[l], l === 2 ? { x: 1530 + i * 40, y: 560 } : l === 1 ? { x: 1895, y: 1000 } : { x: 1600 + i * 34, y: 1570 }, enemies.filter(v => v !== u && level(s, v) === l)));
    halt(u);
  }
  if (climbers.length !== 2 || team.length !== 3) throw new Error("Composition source RTS09 incompatible.");
  m.prey = { phase: "dormant", x: 80, y: 1520, remaining: 0, hitUnitIds: [] };
}
function coast(s: WarRtsStateV239) {
  const m = s.missionV239!, t = m.originalTerrain;
  const land = [{ x: 16, y: 16, width: t.width - 32, height: 974 }, { x: 90, y: 1320, width: 470, height: 350 }, { x: 1790, y: 970, width: 190, height: 470 }];
  m.levels = [{ id: 0, label: "Quai et côte", elevation: 0, walkableRects: land }];
  const pillars = [rect(id(s, "pier-wall-a"), { x: 1090, y: 650, width: 100, height: 340 }, true), rect(id(s, "pier-wall-b"), { x: 1880, y: 400, width: 90, height: 330 }, true), rect(id(s, "hull"), { x: 2110, y: 790, width: 200, height: 90 }, true)];
  m.originalTerrain = { ...t, obstacles: pillars, hazards: [] };
  m.tide = { phase: "low", remaining: B.tideLowSeconds, cave: { x: 1030, y: 970, width: 260, height: 230 } };
  rebuildTerrain(s);
  const berths: WarRtsBerthV239[] = [
    { id: id(s, "home"), label: "Point de retour de la barque", kind: "home", x: 252, y: 1235, land: { x: 252, y: 1370 } },
    { id: id(s, "beach"), label: "Débarquement léger au bas de l'escalier", kind: "beach", x: 760, y: 1095, land: { x: 760, y: 950 } },
    { id: id(s, "dock"), label: "Quai du mécanisme", kind: "dock", x: 1745, y: 1095, land: { x: 1830, y: 1095 } },
    { id: id(s, "shelter"), label: "Amarrage derrière la coque", kind: "shelter", x: 2250, y: 1095, land: { x: 2250, y: 950 } },
  ];
  const initial = allies(s).filter(u => u.unitId !== "W3-U26"), planned = allies(s).filter(u => u.unitId === "W3-U26");
  if (initial.length !== 5 || planned.length !== 3) throw new Error("Composition source RTS13 incompatible.");
  m.boarding = { id: id(s, "boat"), label: "Transport côtier disponible", ...pt(berths[0]), phase: "moored", capacity: B.boatCapacity, passengerIds: initial.map(u => u.id), lostPassengerIds: [], integrity: B.boatHp, maxIntegrity: B.boatHp, berthId: berths[0].id, destinationId: null, fromBerthId: berths[0].id, path: [], waypointIndex: 0, berths, plannedUnitIds: planned.map(u => u.id), landedUnitIds: [], load: initial.length };
  for (const [i, u] of planned.entries()) { Object.assign(u, { x: 250 + i * 32, y: 1460 }); halt(u); }
  m.devices.push({ id: id(s, "lever"), label: "Levier du quai", kind: "dock-lever", x: 1720, y: 790, level: 0, radius: B.interactionRadius, phase: "idle", progress: 0, required: B.leverSeconds, integrity: 1, maxIntegrity: 1, operatorIds: [], sourceId: s.mission.id });
  m.objects.push(makeObject(s, "dock-cargo", "Charge du stockage de falaise", { x: 2160, y: 600 }, ["W3-U26", "W3-U17", "W3-U19"]));
  Object.assign(m.extraction, { x: 252, y: 1460 });
  for (const [i, u] of s.units.filter(u => u.side === "enemy").entries()) { Object.assign(u, free(s.terrain, i < 2 ? { x: 980 + i * 32, y: 820 } : i < 5 ? { x: 1650 + i * 30, y: 670 } : { x: 2200 + (i - 5) * 35, y: 380 })); halt(u); }
  syncPassengers(s);
  if (s.escort) Object.assign(s.escort, { x: 252, y: 1420 });
}
export function createWarRts25dV239(missionId: string, rules: Rules): WarRtsStateV239 {
  const s: WarRtsStateV239 = { ...createWarRts25dV238(missionId, rules), missionV239: null };
  if (!OWN_IDS.includes(missionId)) return s;
  const entry = rules.entries.find(e => e.id === missionId && e.sheet === "Scénarios RTS"), mapId = missionId === "W3-RTS09" ? "W3-MAP05" : "W3-MAP07";
  const sourceMap = rules.entries.find(e => e.id === mapId && e.sheet === "Cartes des escarmouches");
  if (!entry || !sourceMap || entry.fields.find(f => f.column === "C")?.value !== mapId || s.terrain.width !== (missionId === "W3-RTS09" ? 2448 : 2592) || s.terrain.height !== (missionId === "W3-RTS09" ? 2160 : 1728)) throw new Error("Contrat ou dimensions source V239 incompatibles.");
  const extraction: WarRtsMissionExtractionV237 = { ...s.terrain.extraction, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] };
  const report: WarRtsMissionReportV237 = { result: "active", summary: "Contrat physique en cours ; aucun résultat de campagne appliqué.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false };
  const weather: WarRtsMissionWeatherV237 = { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] };
  s.missionV239 = { version: 239, mode: "physical", sourceId: missionId, sourceCells: [...entry.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M"].includes(f.column)).map(f => f.cell), ...sourceMap.fields.filter(f => ["F", "G", "H", "I", "J", "K", "L"].includes(f.column)).map(f => `${mapId}:${f.cell}`)],
    objects: [], devices: [], orders: [], extraction, weather, report, levels: [], connections: [], unitLevels: Object.fromEntries(s.units.map(u => [u.id, 0])), transits: [], boarding: null, tide: null, separated: null, routes: [], hazards: [], transports: [], groups: [], milestones: [], nextEnemyAt: 0, nextBoatHitAt: 0, noise: 0, prey: null, originalTerrain: s.tacticsV236.baseTerrain, planeTerrains: {}, geometryKey: "" };
  if (missionId === "W3-RTS09") canopy(s); else coast(s);
  rebuildControl(s); syncReport(s); s.explored = []; s.nextFogAt = 0;
  note(s, missionId === "W3-RTS09" ? "Trois plans de marche. Les grimpeurs vérifient les ancrages ; l'équipe séparée attend parmi les racines." : "La petite équipe est déjà embarquée. Le groupe lourd attend au retour ; les places du transport sont finies.");
  return s;
}
const groundCaches = new WeakMap<WarRtsTerrainV234, Record<string, WarRtsTerrainV234>>();
function rebuildTerrain(s: WarRtsStateV239) {
  const m = s.missionV239!, key = m.levels.map(l => l.id).join(",");
  if (m.geometryKey === key) return;
  m.geometryKey = key;
  m.planeTerrains = Object.fromEntries(m.levels.map(l => [l.id, { ...m.originalTerrain, obstacles: [...m.originalTerrain.obstacles, ...outside(m.originalTerrain.width, m.originalTerrain.height, l.walkableRects, id(s, "plane-" + l.id)).map(o => s.mission.id === "W3-RTS13" ? { ...o, kind: "water" as const } : o)] }]));
  replaceWarRtsBaseTerrainV236(s, m.planeTerrains[0]);
}
function unitLoad(s: WarRtsStateV239, u: WarRtsUnitV234) { return Math.max(["W3-U17", "W3-U19", "W3-U26"].includes(u.unitId) ? 2 : 1, ...s.missionV239!.objects.filter(o => o.carrierId === u.id).map(o => o.load), (s.logisticsV235.carriedRav[u.id] ?? 0) > 0 ? 2 : 1); }
export function warRtsUnitLevelV239(s: WarRtsStateV239, unitOrId: WarRtsUnitV234 | string): WarRtsLevelIdV239 { return s.missionV239?.unitLevels[typeof unitOrId === "string" ? unitOrId : unitOrId.id] ?? 0; }
export function warRtsUnitStateV239(s: WarRtsStateV239, unitOrId: WarRtsUnitV234 | string): "available" | "boarded" | "transiting" | "isolated" | "down" | "evacuated" {
  const u = typeof unitOrId === "string" ? s.units.find(u => u.id === unitOrId) : unitOrId;
  if (!u || u.status === "down") return "down"; if (u.status === "evacuated") return "evacuated";
  return boarded(s, u) ? "boarded" : transiting(s, u) ? "transiting" : isolated(s, u) ? "isolated" : "available";
}
export function warRtsUnitAvailableV239(s: WarRtsStateV239, unitOrId: WarRtsUnitV234 | string) { return warRtsUnitStateV239(s, unitOrId) === "available"; }
export function warRtsPointElevationV239(s: WarRtsStateV239, p: Point, options: { unitId?: string; level?: number } = {}) {
  const uid = options.unitId ?? ("id" in p ? String(p.id) : ""), m = s.missionV239, transit = m?.transits.find(t => t.unitId === uid);
  const offset = (l: number) => m?.levels.find(v => v.id === l)?.elevation ?? 0;
  return elevationWarRts25dV234(s.terrain, p) + (transit ? offset(transit.from.level) + (offset(transit.to.level) - offset(transit.from.level)) * transit.progress / transit.required : offset(options.level ?? m?.unitLevels[uid] ?? p.level ?? 0));
}
export function warRtsVisiblePointV239(s: WarRtsStateV239, p: Point, atLevel = p.level ?? 0) { return visiblePointWarRts25dV234(s, { ...p, level: atLevel }); }
function rebuildControl(s: WarRtsStateV239) {
  const m = s.missionV239!, unitTerrain: Record<string, WarRtsTerrainV234> = {}, movementScale: Record<string, number> = {}, unitHeights: Record<string, number> = {};
  for (const c of m.connections) c.occupiedUnitIds = m.transits.filter(t => t.connectionId === c.id).map(t => t.unitId);
  let cache = groundCaches.get(s.terrain); if (!cache) { cache = {}; groundCaches.set(s.terrain, cache); }
  if (!cache.open) cache.open = { ...s.terrain, obstacles: [] };
  if (m.tide && !cache.swim) cache.swim = { ...s.terrain, obstacles: [...m.originalTerrain.obstacles, ...outside(s.terrain.width, s.terrain.height, [...m.levels[0].walkableRects, m.tide.cave], id(s, "swim")), ...s.terrain.obstacles.filter(o => o.id.startsWith(`W236-${s.mission.id}-WORK-`))] };
  for (const u of s.units) {
    if (m.unitLevels[u.id] === undefined) m.unitLevels[u.id] = 0;
    unitTerrain[u.id] = boarded(s, u) || transiting(s, u) || u.status === "down" && m.boarding?.phase === "destroyed" && dist(u, m.boarding) < 70 ? cache.open : level(s, u) ? m.planeTerrains[level(s, u)] : m.tide && u.unitId === "W3-U25" && (m.tide.phase !== "high" || inside(u, m.tide.cave)) ? cache.swim : s.terrain;
    if (m.objects.some(o => o.carrierId === u.id)) movementScale[u.id] = .68;
    if (m.separated?.woundedUnitId === u.id && u.hp < u.maxHp) movementScale[u.id] = .58;
    if (m.tide && inside(u, m.tide.cave)) movementScale[u.id] = .62;
    if (transiting(s, u)) unitHeights[u.id] = warRtsPointElevationV239(s, u, { unitId: u.id }) - elevationWarRts25dV234(s.terrain, u);
  }
  const trunks = m.originalTerrain.obstacles.filter(o => o.opaque).map(o => ({ x: o.x, y: o.y, width: o.width, height: o.height, minHeight: 0, maxHeight: s.mission.id === "W3-RTS09" ? 330 : 130 }));
  const foliage = s.mission.id === "W3-RTS09" ? [{ x: 780, y: 1000, width: 260, height: 270, minHeight: 65, maxHeight: 100 }, { x: 1380, y: 440, width: 210, height: 260, minHeight: 145, maxHeight: 210 }] : [];
  const passengers = m.boarding?.passengerIds ?? [], transitIds = m.transits.map(t => t.unitId), frozen = m.orders.filter(o => o.phase !== "approach").flatMap(o => o.unitIds);
  s.scenarioControl = { managed: true, visionLimit: null, sightScreens: [], passiveUnitIds: [...new Set([...frozen, ...passengers, ...transitIds])], scriptedEnemyIds: s.units.filter(u => u.side === "enemy").map(u => u.id), movementScale, unitTerrain,
    unitLevels: m.unitLevels, levelHeights: Object.fromEntries(m.levels.map(l => [l.id, l.elevation])), unitHeights,
    suspendedUnitIds: [...passengers, ...transitIds], visionDisabledUnitIds: [...passengers, ...transitIds, ...(m.separated?.unitIds.filter(uid => !m.separated!.recoveredUnitIds.includes(uid)) ?? [])], nonCombatantIds: passengers, sightVolumes: [...trunks, ...foliage] };
}
function syncPassengers(s: WarRtsStateV239) {
  const boat = s.missionV239!.boarding; if (!boat) return;
  for (const [i, uid] of boat.passengerIds.entries()) {
    const u = s.units.find(u => u.id === uid); if (!u || transiting(s, u)) continue;
    Object.assign(u, { x: boat.x + (i % 2 ? 12 : -12), y: boat.y + (Math.floor(i / 2) - 1) * 20 }); halt(u);
  }
  boat.load = boat.passengerIds.reduce((n, uid) => n + unitLoad(s, s.units.find(u => u.id === uid)!), 0);
}
function close(s: WarRtsStateV239, u: WarRtsUnitV234, p: Point, atLevel: number, radius: number = B.interactionRadius) {
  return level(s, u) === atLevel && !boarded(s, u) && !transiting(s, u) && dist(u, p) <= radius && clearSegmentWarRts25dV234(terrainWarRtsUnitV234(s, u), u, p, 0, s.power);
}
function hostile(s: WarRtsStateV239, p: Point, atLevel: number, radius = 105) {
  return s.units.some(u => u.side === "enemy" && alive(u) && !boarded(s, u) && level(s, u) === atLevel && dist(u, p) <= radius && sightWarRts25dV234(s, u, { ...p, level: atLevel }));
}
function boatBerth(s: WarRtsStateV239) { const b = s.missionV239!.boarding; return b?.berths.find(v => v.id === b.berthId) ?? null; }
function leverActive(s: WarRtsStateV239) {
  const m = s.missionV239!, d = m.devices[0];
  return !!d && d.phase === "ready" && !hostile(s, d, 0) && m.orders.some(o => o.operation === "lever" && o.phase === "maintain" && o.targetId === d.id && o.unitIds.some(uid => { const u = s.units.find(u => u.id === uid); return u && alive(u) && close(s, u, d, 0); }));
}
export function warRtsMissionSignalActiveV239(s: WarRtsStateV239, deviceId: string): boolean { return s.missionV239 ? s.missionV239.devices.some(d => d.id === deviceId && d.kind === "dock-lever") && leverActive(s) : warRtsMissionSignalActiveV238(s, deviceId); }
function mayDisembark(s: WarRtsStateV239, u: WarRtsUnitV234, berth: WarRtsBerthV239) {
  if (hostile(s, berth.land, 0, 100)) return false;
  return unitLoad(s, u) < 2 || berth.kind === "home" || (["dock", "shelter"].includes(berth.kind) && leverActive(s));
}
function hasFreeHands(s: WarRtsStateV239, u: WarRtsUnitV234) { return !s.missionV239!.objects.some(o => o.carrierId === u.id) && !(s.logisticsV235.carriedRav[u.id] > 0) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id); }
interface ActionSpec { id: string; label: string; targetId: string; operation: WarRtsMissionOrderV239["operation"] | "sail"; point: WarRtsLevelPointV239; seconds: number; roles: string[]; count: number; connectionId?: string; reverse?: boolean; destinationId?: string }
function specs(s: WarRtsStateV239): ActionSpec[] {
  const m = s.missionV239!, out: ActionSpec[] = [];
  for (const c of m.connections) {
    if (c.kind === "anchor") out.push({ id: id(s, "secure-" + c.id), label: "Vérifier et sécuriser l'ancrage", targetId: c.id, operation: "secure", point: c.from, seconds: B.anchorSeconds, roles: ["W3-U12"], count: 1, connectionId: c.id });
    for (const reverse of [false, true]) out.push({ id: id(s, (reverse ? "return-" : "cross-") + c.id), label: reverse ? `Passer vers ${m.levels.find(l => l.id === c.from.level)!.label}` : `Passer vers ${m.levels.find(l => l.id === c.to.level)!.label}`, targetId: c.id, operation: "cross", point: reverse ? c.to : c.from, seconds: B.transitSeconds, roles: c.permittedRoleIds, count: 99, connectionId: c.id, reverse });
  }
  if (m.separated) {
    const first = s.units.find(u => u.id === m.separated!.unitIds[0])!;
    out.push({ id: id(s, "recover-team"), label: "Rejoindre l'équipe et organiser son retour", targetId: id(s, "separated-team"), operation: "recover", point: { ...pt(first), level: 0 }, seconds: B.recoverySeconds, roles: [], count: 1 });
  }
  for (const o of m.objects) out.push({ id: id(s, "pickup-" + o.id), label: `Prendre ${o.label.toLocaleLowerCase("fr")}`, targetId: o.id, operation: "pickup", point: { ...pt(o), level: o.level }, seconds: B.pickupSeconds, roles: o.eligibleRoleIds, count: 1 });
  if (m.boarding) {
    const b = m.boarding, berth = boatBerth(s), lever = m.devices[0];
    out.push({ id: id(s, "hold-lever"), label: "Tenir le levier du quai", targetId: lever.id, operation: "lever", point: { ...pt(lever), level: 0 }, seconds: B.leverSeconds, roles: [], count: 1 });
    out.push({ id: id(s, "board"), label: "Embarquer la sélection", targetId: b.id, operation: "board", point: { ...pt(berth?.land ?? b), level: 0 }, seconds: B.boardingSeconds, roles: [], count: 99 });
    out.push({ id: id(s, "disembark"), label: "Débarquer les passagers admissibles", targetId: b.id, operation: "disembark", point: { ...pt(berth?.land ?? b), level: 0 }, seconds: B.boardingSeconds, roles: [], count: 99 });
    for (const dest of b.berths) out.push({ id: id(s, "sail-" + dest.kind), label: `Naviguer : ${dest.label}`, targetId: b.id, operation: "sail", point: { ...pt(dest), level: 0 }, seconds: 0, roles: [], count: 0, destinationId: dest.id });
  }
  return out;
}
function selection(s: WarRtsStateV239, a: ActionSpec, selectedIds: readonly string[]) {
  if (a.operation === "sail") return [];
  const b = s.missionV239!.boarding, berth = boatBerth(s);
  if (a.operation === "disembark") return b?.passengerIds.map(uid => s.units.find(u => u.id === uid)!).filter(u => alive(u) && !transiting(s, u) && berth && mayDisembark(s, u, berth)) ?? [];
  const chosen = s.units.filter(u => selectedIds.includes(u.id) && controllable(s, u) && (!a.roles.length || a.roles.includes(u.unitId)));
  return chosen.slice(0, a.count);
}
function reason(s: WarRtsStateV239, a: ActionSpec, selectedIds: readonly string[]) {
  const m = s.missionV239!, units = selection(s, a, selectedIds), b = m.boarding, berth = boatBerth(s);
  if (s.phase !== "active") return "Mandat terminé";
  if (m.orders.some(o => o.actionId === a.id)) return "Cet ordre est déjà engagé";
  if (a.operation === "sail") {
    if (!b || b.phase !== "moored") return "Le transport doit être à l'amarrage et en état";
    if (b.berthId === a.destinationId) return "Transport déjà à cet amarrage";
    if (m.transits.some(t => t.kind !== "connection") || m.orders.some(o => ["board", "disembark"].includes(o.operation))) return "Terminez ou annulez les transferts avant d'appareiller";
    return "";
  }
  if (!units.length) return a.operation === "disembark" ? "Aucun passager admissible ici : les lourds exigent un quai avec levier tenu" : a.roles.length ? `Sélectionnez un rôle admissible (${a.roles.join(", ")}) disponible à pied` : "Sélectionnez une personne disponible à pied";
  if (a.operation !== "disembark" && units.some(u => level(s, u) !== a.point.level)) return "Rejoignez d'abord le niveau de cet accès";
  if (a.operation === "cross") {
    const c = m.connections.find(c => c.id === a.connectionId)!;
    if (c.phase !== "secured") return c.phase === "cut" ? "L'ancrage est coupé : utilisez l'autre liaison ou le sol" : "Un grimpeur doit d'abord vérifier l'ancrage";
    if (units.some(u => unitLoad(s, u) > c.maxLoad)) return "Gabarit ou charge incompatible avec ce passage étroit";
  }
  if (a.operation === "secure") {
    const c = m.connections.find(c => c.id === a.connectionId)!;
    if (c.phase === "cut") return "Ancrage coupé, aucun kit de remplacement disponible dans ce mandat";
    if (c.phase === "secured") return "Ancrage déjà vérifié";
    if (!hasFreeHands(s, units[0])) return "Le grimpeur doit libérer ses mains";
  }
  if (a.operation === "recover") {
    if (m.separated!.recoveredUnitIds.length === m.separated!.unitIds.length) return "Équipe déjà retrouvée";
    if (!m.separated!.unitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return alive(u) && warRtsVisiblePointV239(s, u, 0); })) return "Retrouvez l'équipe dans votre champ de vision";
  }
  if (a.operation === "pickup") {
    const o = m.objects.find(o => o.id === a.targetId)!;
    if (o.status !== "ground") return o.status === "carried" ? "Objet déjà au porteur" : "Objet indisponible";
    if (!hasFreeHands(s, units[0])) return "Libérez d'abord les mains du porteur";
    if (!warRtsVisiblePointV239(s, o, o.level)) return "Objet hors du champ de vision";
  }
  if (a.operation === "board" || a.operation === "disembark") {
    if (!b || b.phase !== "moored" || !berth) return "Le transport doit être à l'amarrage";
    if (hostile(s, berth.land, 0, 100)) return "Le point de transfert est contesté";
    if (a.operation === "board") {
      if (units.some(u => !mayDisembark(s, u, berth))) return "Les lourds embarquent depuis le retour ou un quai sécurisé par le levier tenu";
      const reserved = m.orders.filter(o => o.operation === "board").flatMap(o => o.unitIds).filter(uid => !b.passengerIds.includes(uid));
      if (b.load + [...new Set([...reserved, ...units.map(u => u.id)])].reduce((n, uid) => n + unitLoad(s, s.units.find(u => u.id === uid)!), 0) > b.capacity) return "Capacité du transport insuffisante, réservations comprises";
    }
  }
  return "";
}
function route(s: WarRtsStateV239, u: WarRtsUnitV234, p: Point, aggressive = false) {
  const path = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), u, p, u.radius, s.power); if (!path) return false;
  u.order = { kind: aggressive ? "attack-move" : "move", point: pt(p) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true;
}
function release(s: WarRtsStateV239, ids: Set<string>) {
  const m = s.missionV239!;
  for (const o of m.orders) { o.unitIds = o.unitIds.filter(uid => !ids.has(uid)); o.slots = Object.fromEntries(Object.entries(o.slots).filter(([uid]) => !ids.has(uid))); }
  m.orders = m.orders.filter(o => o.unitIds.length);
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
  for (const d of m.devices) { d.operatorIds = d.operatorIds.filter(uid => !ids.has(uid)); if (!d.operatorIds.length) { d.phase = "idle"; d.progress = 0; } }
  for (const c of m.connections) c.operatorIds = c.operatorIds.filter(uid => !ids.has(uid));
}
function stopAssigned(s: WarRtsStateV239, units: WarRtsUnitV234[]) {
  if (!units.length) return s;
  const result = commandWarRts25dV236(s, { kind: "hold", unitIds: units.map(u => u.id) });
  if (!result.accepted) return s;
  const next = { ...result.state, missionV239: s.missionV239, missionV237: s.missionV237, missionV238: s.missionV238 };
  release(next, new Set(units.map(u => u.id))); return next;
}
function waterTerrain(s: WarRtsStateV239) {
  const m = s.missionV239!;
  let c = groundCaches.get(s.terrain); if (!c) { c = {}; groundCaches.set(s.terrain, c); }
  return c.water ?? (c.water = { ...s.terrain, obstacles: m.levels[0].walkableRects.map((r, i) => rect(id(s, "shore-" + i), r)) });
}
export function commandWarRts25dV239(current: WarRtsStateV239, command: WarRtsCommandV239): WarRtsUpdateV239 {
  if (!current.missionV239) { const r = commandWarRts25dV238(current, command); return { ...r, state: { ...r.state, missionV239: null } }; }
  const fail = (message: string): WarRtsUpdateV239 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (command.kind === "mission-action") {
    const a = specs(current).find(v => v.id === command.actionId); if (!a || !Array.isArray(command.unitIds)) return fail("Action de dossier inconnue.");
    const why = reason(current, a, command.unitIds); if (why) return fail(why);
    let s = clone(current); const units = selection(s, a, command.unitIds);
    if (a.operation === "sail") {
      const b = s.missionV239!.boarding!, dest = b.berths.find(v => v.id === a.destinationId)!, path = findPathWarRts25dV234(waterTerrain(s), b, dest, 28, false);
      if (!path?.length) return fail("La coque ne dispose pas d'un passage aquatique praticable.");
      b.fromBerthId = b.berthId!; b.berthId = null; b.destinationId = dest.id; b.phase = "sailing"; b.path = path; b.waypointIndex = 0;
      note(s, `Transport en route vers ${dest.label.toLocaleLowerCase("fr")}. ${b.passengerIds.length} personne(s), ${b.load}/${b.capacity} places.`);
    } else {
      if (a.operation !== "disembark") s = stopAssigned(s, units);
      const m = s.missionV239!, selected = units.map(u => s.units.find(v => v.id === u.id)!), slots: Record<string, Point> = {}, used: Point[] = [];
      for (const [i, u] of selected.entries()) {
        const terrain = a.operation === "disembark" ? s.terrain : terrainWarRtsUnitV234(s, u), target = free(terrain, { x: a.point.x + (a.operation === "cross" ? 0 : i * 22), y: a.point.y + (a.operation === "cross" ? i * 24 : 0) }, used, u.radius);
        if (dist(target, a.point) > B.interactionRadius + selected.length * 24) return fail("Le périmètre d'accès est occupé.");
        if (a.operation !== "disembark" && !route(s, u, target)) return fail("Aucun trajet sur le plan courant vers cet accès.");
        slots[u.id] = target; used.push(target);
      }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: a.point.level, unitIds: selected.map(u => u.id), phase: a.operation === "disembark" ? "working" : "approach", progress: 0, required: a.seconds, slots });
      note(s, `${a.label} : trajet et opération physique engagés.`);
    }
    rebuildControl(s); syncReport(s); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-drop") {
    const object = current.missionV239.objects.find(o => o.id === command.objectId), carrier = object && current.units.find(u => u.id === object.carrierId);
    if (!object || object.status !== "carried" || !carrier || !controllable(current, carrier)) return fail("Déposez l'objet depuis son porteur disponible à pied.");
    const s = clone(current), o = s.missionV239!.objects.find(o => o.id === object.id)!; o.status = "ground"; o.carrierId = null; o.level = level(s, carrier); Object.assign(o, pt(carrier)); rebuildControl(s); note(s, "Objet déposé sur le plan du porteur."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length) return fail("Sélectionnez les personnes à ramener.");
    let s = clone(current); const units = s.units.filter(u => command.unitIds.includes(u.id) && controllable(s, u));
    if (units.length !== new Set(command.unitIds).size || units.some(u => level(s, u) !== 0)) return fail("Revenez à pied au sol ; les passagers doivent d'abord débarquer au point de retour.");
    s = stopAssigned(s, units);
    const used: Point[] = [];
    for (const previous of units) { const u = s.units.find(v => v.id === previous.id)!, p = free(s.terrain, s.missionV239!.extraction, used, u.radius); if (dist(p, s.missionV239!.extraction) > s.missionV239!.extraction.radius || !route(s, u, p)) return fail("L'issue est sur une autre rive : utilisez le transport ou les connexions réelles."); used.push(p); }
    s.missionV239!.extraction.requestedUnitIds.push(...units.map(u => u.id)); rebuildControl(s); note(s, "Retour nominatif engagé. Les personnes sortiront quand l'issue sera atteinte et libre."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV239(current)) return fail("Ramenez une personne à une issue libre, ou clôturez avec celles déjà sorties.");
    const s = clone(current); for (const u of allies(s)) if (controllable(s, u) && close(s, u, s.missionV239!.extraction, 0, s.missionV239!.extraction.radius) && !hostile(s, s.missionV239!.extraction, 0)) evacuate(s, u);
    finish(s, "retreat"); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier de mission pour les accès, opérateurs et retours physiques.");
  if (command.kind === "recover-drop") { const drop = current.logisticsV235.drops.find(d => d.id === command.dropId); if (drop && !canStandWarRts25dV234(current.terrain, drop, 0, true)) return fail("Ce ravitaillement est immergé. Aucune récupération sous l'eau n'est disponible dans ce mandat."); }
  if ("unitIds" in command) {
    const selected = current.units.filter(u => command.unitIds.includes(u.id));
    if (!selected.length || selected.some(u => !controllable(current, u))) return fail("Sélection indisponible : transport, passage en cours ou équipe encore isolée.");
    if (new Set(selected.map(u => level(current, u))).size > 1) return fail("Donnez cet ordre à une seule strate à la fois.");
    if (["move", "attack-move", "formation", "guard-position"].includes(command.kind) && "point" in command && selected.some(u => command.point.level !== undefined && command.point.level !== level(current, u) || !canStandWarRts25dV234(terrainWarRtsUnitV234(current, u), command.point, u.radius, current.power))) return fail("Le point demandé n'appartient pas au plan de marche de la sélection.");
    if ("queued" in command && command.queued && current.missionV239.orders.some(o => o.unitIds.some(uid => command.unitIds.includes(uid)))) return fail("Terminez ou annulez l'opération physique avant d'enchaîner un autre ordre.");
    if (selected.some(u => level(current, u) !== 0) && !["move", "attack-move", "attack", "hold", "stop", "patrol", "formation", "guard-position", "set-stance"].includes(command.kind)) return fail("Les postes et chantiers logistiques s'utilisent depuis le sol.");
    if (current.missionV239.tide?.phase === "high" && "point" in command && inside(command.point, current.missionV239.tide.cave) && !canStandWarRts25dV234(current.terrain, command.point, 8, true)) return fail("La marée haute ferme la cavité ; rejoignez l'escalier resté ouvert.");
  }
  const r = commandWarRts25dV236(current, command); if (!r.accepted) return fail(r.message);
  const s = clone({ ...r.state, missionV237: current.missionV237, missionV238: current.missionV238, missionV239: current.missionV239 });
  if ("unitIds" in command && !("queued" in command && command.queued)) release(s, new Set(command.unitIds));
  if ("unitIds" in command) for (const effect of s.effects.filter(e => e.id >= current.nextEffect && e.kind === "order")) effect.level = current.missionV239.unitLevels[command.unitIds[0]] ?? 0;
  rebuildControl(s); syncReport(s); return { ...r, state: s };
}
function beginTransit(s: WarRtsStateV239, u: WarRtsUnitV234, connectionId: string, kind: WarRtsTransitV239["kind"], to: WarRtsLevelPointV239, required: number) {
  const m = s.missionV239!;
  m.transits.push({ unitId: u.id, connectionId, kind, from: { ...pt(u), level: level(s, u) }, to, progress: 0, required }); halt(u);
}
function connectionLanding(s: WarRtsStateV239, u: WarRtsUnitV234, end: WarRtsLevelPointV239): Point | null {
  const m = s.missionV239!, terrain = end.level ? m.planeTerrains[end.level] : s.terrain;
  const others = s.units.filter(v => v.id !== u.id && alive(v) && !boarded(s, v) && !transiting(s, v) && level(s, v) === end.level);
  const startZ = warRtsPointElevationV239(s, u, { unitId: u.id });
  for (let ring = 0; ring <= 3; ring++) for (let k = 0; k < (ring ? 20 : 1); k++) {
    const p = { x: end.x + Math.cos(k * Math.PI / 10) * ring * 14, y: end.y + Math.sin(k * Math.PI / 10) * ring * 14 };
    if (!canStandWarRts25dV234(terrain, p, u.radius, s.power)) continue;
    const endZ = warRtsPointElevationV239(s, p, { level: end.level }), dx = p.x - u.x, dy = p.y - u.y, dz = endZ - startZ, length2 = dx * dx + dy * dy + dz * dz;
    if (others.some(v => { const z = warRtsPointElevationV239(s, v, { unitId: v.id }), t = Math.max(0, Math.min(1, ((v.x - u.x) * dx + (v.y - u.y) * dy + (z - startZ) * dz) / Math.max(1e-8, length2))); return Math.hypot(u.x + dx * t - v.x, u.y + dy * t - v.y, startZ + dz * t - z) < u.radius + v.radius + 1; })) continue;
    return p;
  }
  return null;
}
function completeOrderUnit(s: WarRtsStateV239, uid: string) {
  const m = s.missionV239!;
  for (const o of m.orders) { o.unitIds = o.unitIds.filter(id => id !== uid); delete o.slots[uid]; }
  m.orders = m.orders.filter(o => o.unitIds.length);
}
function processTransits(s: WarRtsStateV239, dt: number) {
  const m = s.missionV239!;
  for (const t of [...m.transits]) {
    const u = s.units.find(u => u.id === t.unitId)!;
    if (!alive(u)) { m.transits = m.transits.filter(v => v !== t); completeOrderUnit(s, u.id); continue; }
    const connection = m.connections.find(c => c.id === t.connectionId), berth = boatBerth(s);
    if (connection?.phase === "cut" || t.kind !== "connection" && (!berth || !mayDisembark(s, u, berth)) || t.kind === "board" && m.boarding?.phase === "destroyed") t.returning = true;
    const progress = Math.max(0, Math.min(t.required, t.progress + (t.returning ? -dt : dt))), f = progress / t.required;
    const proposed = { x: t.from.x + (t.to.x - t.from.x) * f, y: t.from.y + (t.to.y - t.from.y) * f }, ending = t.returning ? t.from : t.to;
    const levelHeight = (l: number) => m.levels.find(p => p.id === l)?.elevation ?? 0;
    const z = elevationWarRts25dV234(s.terrain, proposed) + levelHeight(t.from.level) + (levelHeight(t.to.level) - levelHeight(t.from.level)) * f;
    const intoBoat = !t.returning && t.kind === "board" || t.returning && t.kind === "disembark";
    if (!intoBoat && (t.returning ? f < .3 : f > .7) && s.units.some(v => v.id !== u.id && alive(v) && !boarded(s, v) && !transiting(s, v) && level(s, v) === ending.level && Math.hypot(v.x - proposed.x, v.y - proposed.y, warRtsPointElevationV239(s, v, { unitId: v.id }) - z) < v.radius + u.radius + .5)) continue;
    t.progress = progress;
    Object.assign(u, { ...proposed, facing: Math.atan2(t.to.y - t.from.y, t.to.x - t.from.x) });
    if (t.returning ? t.progress > 0 : t.progress < t.required) continue;
    const at = t.returning ? t.from : t.to;
    const blocked = s.units.some(v => v.id !== u.id && alive(v) && !boarded(s, v) && !transiting(s, v) && level(s, v) === at.level && dist(v, at) < v.radius + u.radius + .5);
    if (blocked && t.kind !== "board" && !(t.returning && t.kind === "disembark")) continue;
    m.unitLevels[u.id] = at.level; halt(u);
    if (!t.returning && t.kind === "board") m.boarding!.passengerIds.push(u.id);
    if (!t.returning && t.kind === "disembark") {
      const b = m.boarding!; b.passengerIds = b.passengerIds.filter(uid => uid !== u.id);
      if (berth?.kind !== "home") mark(s, "first-landing");
      if (berth?.kind !== "home" && b.plannedUnitIds.includes(u.id) && !b.landedUnitIds.includes(u.id)) b.landedUnitIds.push(u.id);
      if (b.plannedUnitIds.every(uid => b.landedUnitIds.includes(uid)) && leverActive(s)) mark(s, "landing-window");
    }
    m.transits = m.transits.filter(v => v !== t); completeOrderUnit(s, u.id);
    if (t.returning && t.kind !== "connection") note(s, "Transfert interrompu : la personne est revenue physiquement à son point de départ.");
  }
  for (const c of m.connections) c.occupiedUnitIds = m.transits.filter(t => t.connectionId === c.id).map(t => t.unitId);
  syncPassengers(s);
}
function processOrders(s: WarRtsStateV239, dt: number) {
  const m = s.missionV239!;
  for (const o of [...m.orders]) {
    o.unitIds = o.unitIds.filter(uid => s.units.some(u => u.id === uid && alive(u))); if (!o.unitIds.length) continue;
    const a = specs(s).find(a => a.id === o.actionId); if (!a) continue;
    const units = o.unitIds.map(uid => s.units.find(u => u.id === uid)!);
    if (["cross", "board", "disembark"].includes(o.operation)) {
      for (const u of units) {
        if (transiting(s, u)) continue;
        const c = a.connectionId ? m.connections.find(c => c.id === a.connectionId)! : null;
        if (c) {
          if (c.phase !== "secured" || unitLoad(s, u) > c.maxLoad || c.permittedRoleIds.length && !c.permittedRoleIds.includes(u.unitId)) { completeOrderUnit(s, u.id); halt(u); continue; }
          if (!close(s, u, a.point, a.point.level, B.interactionRadius)) { if (!u.path.length) route(s, u, o.slots[u.id]); continue; }
          if (m.transits.filter(t => t.connectionId === c.id).length >= c.capacity || hostile(s, a.point, a.point.level, 75)) continue;
          const end = a.reverse ? c.from : c.to, target = connectionLanding(s, u, end); if (!target) continue;
          beginTransit(s, u, c.id, "connection", { ...target, level: end.level }, B.transitSeconds); o.phase = "working";
        } else {
          const b = m.boarding!, berth = boatBerth(s); if (!berth || b.phase !== "moored") { completeOrderUnit(s, u.id); continue; }
          if (hostile(s, berth.land, 0, 100)) continue;
          if (o.operation === "board") {
            if (!mayDisembark(s, u, berth)) continue;
            if (!close(s, u, o.slots[u.id], 0, 20)) { if (!u.path.length) route(s, u, o.slots[u.id]); continue; }
            const slot = b.passengerIds.length + m.transits.filter(t => t.kind === "board").length;
            beginTransit(s, u, b.id, "board", { x: b.x + (slot % 2 ? 12 : -12), y: b.y + (Math.floor(slot / 2) - 1) * 20, level: 0 }, B.boardingSeconds);
          } else {
            if (!mayDisembark(s, u, berth)) continue;
            const others = s.units.filter(v => alive(v) && !boarded(s, v) && !transiting(s, v)).map(pt);
            const target = free(s.terrain, o.slots[u.id], [...others, ...m.transits.filter(t => t.kind === "disembark").map(t => t.to)], u.radius);
            if (dist(target, berth.land) > 100) continue;
            beginTransit(s, u, b.id, "disembark", { ...target, level: 0 }, B.boardingSeconds);
          }
          o.phase = "working";
        }
      }
      continue;
    }
    const u = units[0];
    if (!controllable(s, u) || level(s, u) !== o.level) { completeOrderUnit(s, u.id); continue; }
    if (!close(s, u, a.point, o.level)) { o.phase = "approach"; o.progress = 0; if (!u.path.length) route(s, u, o.slots[u.id]); continue; }
    halt(u);
    if (hostile(s, a.point, o.level)) { o.progress = 0; o.phase = "working"; continue; }
    o.phase = o.operation === "lever" && o.progress >= o.required ? "maintain" : "working";
    o.progress = Math.min(o.required, o.progress + dt);
    if (o.operation === "lever") { const d = m.devices[0]; d.operatorIds = [u.id]; d.progress = o.progress; d.phase = o.progress >= o.required ? "ready" : "working"; if (o.progress >= o.required) { o.phase = "maintain"; mark(s, "lever-held"); } continue; }
    if (o.progress < o.required) continue;
    if (o.operation === "secure") { const c = m.connections.find(c => c.id === a.connectionId)!; if (c.phase !== "cut") { c.phase = "secured"; c.integrity = c.maxIntegrity; mark(s, "anchor-verified"); note(s, "Ancrage vérifié physiquement : liaison disponible aux grimpeurs, une personne à la fois."); } }
    else if (o.operation === "recover") {
      const group = m.separated!;
      for (const uid of group.unitIds) { const member = s.units.find(v => v.id === uid)!; if (alive(member) && level(s, member) === 0 && dist(member, u) < 120 && sightWarRts25dV234(s, u, member) && !group.recoveredUnitIds.includes(uid)) group.recoveredUnitIds.push(uid); }
      note(s, "Contact avec l'équipe séparée. Les personnes retrouvées redeviennent commandables, avec leurs blessures et leur équipement.");
    } else if (o.operation === "pickup") { const object = m.objects.find(v => v.id === o.targetId)!; if (object.status === "ground" && hasFreeHands(s, u)) { object.status = "carried"; object.carrierId = u.id; Object.assign(object, pt(u)); object.level = level(s, u); } }
    completeOrderUnit(s, u.id);
  }
  m.orders = m.orders.filter(o => o.unitIds.length);
  for (const d of m.devices) if (!m.orders.some(o => o.operation === "lever" && o.targetId === d.id && o.unitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return alive(u) && close(s, u, d, d.level) && !hostile(s, d, d.level); }))) { d.phase = "idle"; d.progress = 0; d.operatorIds = []; }
}
function processBoat(s: WarRtsStateV239, dt: number) {
  const b = s.missionV239!.boarding; if (!b || b.phase === "destroyed") return;
  if (b.phase === "sailing") {
    let remaining = B.boatSpeed * dt;
    while (remaining > 0 && b.waypointIndex < b.path.length) {
      const goal = b.path[b.waypointIndex], d = dist(b, goal), step = Math.min(remaining, d);
      if (d > 1e-8) { b.x += (goal.x - b.x) / d * step; b.y += (goal.y - b.y) / d * step; } remaining -= step;
      if (d <= step + 1e-8) b.waypointIndex++; else break;
    }
    if (b.waypointIndex === b.path.length) { b.berthId = b.destinationId; b.destinationId = null; b.phase = "moored"; b.path = []; b.waypointIndex = 0; note(s, "Transport amarré. Le débarquement dépend du gabarit et de la sécurité réelle du quai."); }
  }
  syncPassengers(s);
}
function syncObjects(s: WarRtsStateV239) {
  const m = s.missionV239!;
  for (const o of m.objects) if (o.carrierId) {
    const u = s.units.find(u => u.id === o.carrierId)!;
    Object.assign(o, pt(u)); o.level = level(s, u);
    if (!alive(u)) { o.status = u.status === "evacuated" ? "extracted" : m.boarding?.lostPassengerIds.includes(u.id) && !canStandWarRts25dV234(s.terrain, u, 0, true) ? "lost" : "ground"; o.carrierId = null; }
  }
}
function updateTide(s: WarRtsStateV239, dt: number) {
  const tide = s.missionV239!.tide; if (!tide) return;
  const cycle = B.tideLowSeconds + B.tideWarningSeconds + B.tideHighSeconds, beat = s.time % cycle;
  tide.phase = beat < B.tideLowSeconds ? "low" : beat < B.tideLowSeconds + B.tideWarningSeconds ? "warning" : "high";
  tide.remaining = (tide.phase === "low" ? B.tideLowSeconds : tide.phase === "warning" ? B.tideLowSeconds + B.tideWarningSeconds : cycle) - beat;
  if (tide.phase === "low") return;
  for (const u of s.units.filter(u => alive(u) && u.unitId === "W3-U25" && !boarded(s, u) && !transiting(s, u) && inside(u, tide.cave) && !canStandWarRts25dV234(s.terrain, u, u.radius, true))) {
    if (tide.phase === "high") { u.hp = Math.max(0, u.hp - dt * .7); if (!u.hp) { u.status = "down"; halt(u); continue; } }
    const destination = free(s.terrain, { x: u.x < 1160 ? 1000 : 1320, y: 940 });
    if (!u.path.length || !u.order.point || !canStandWarRts25dV234(s.terrain, u.order.point, u.radius, true)) route(s, u, destination);
  }
}
function enemyContract(s: WarRtsStateV239, dt: number) {
  const m = s.missionV239!;
  if (s.mission.id === "W3-RTS09") {
    for (const c of m.connections.filter(c => c.kind === "anchor" && c.phase !== "cut")) {
      const saboteurs = s.units.filter(u => u.side === "enemy" && alive(u) && u.unitId === "W3-U12" && close(s, u, c.to, c.to.level, 42));
      const defended = allies(s).some(u => !boarded(s, u) && dist(u, c.to) < 130 && sightWarRts25dV234(s, u, c.to));
      if (saboteurs.length && !defended) { c.sabotageProgress = Math.min(B.sabotageSeconds, c.sabotageProgress + dt); for (const u of saboteurs) halt(u); }
      else c.sabotageProgress = Math.max(0, c.sabotageProgress - dt * .4);
      if (c.sabotageProgress >= B.sabotageSeconds) { c.phase = "cut"; c.integrity = 0; note(s, "Un ancrage a été coupé. Les branches restent un plan physique, mais cette connexion est perdue."); }
    }
  }
  if (s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .8;
  for (const u of s.units.filter(u => u.side === "enemy" && alive(u) && !transiting(s, u))) {
    const observed = allies(s).filter(a => !boarded(s, a) && !isolated(s, a) && dist(u, a) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, a)).sort((a, b) => dist(u, a) - dist(u, b));
    if (observed[0] && level(s, observed[0]) !== level(s, u)) {
      const desiredLevel = level(s, observed[0]), choices = m.connections.filter(c => c.phase !== "cut" && unitLoad(s, u) <= c.maxLoad && (!c.permittedRoleIds.length || c.permittedRoleIds.includes(u.unitId))).flatMap(c => [{ c, from: c.from, to: c.to }, { c, from: c.to, to: c.from }]).filter(c => c.from.level === level(s, u) && Math.abs(c.to.level - desiredLevel) < Math.abs(c.from.level - desiredLevel)).sort((a, b) => dist(u, a.from) - dist(u, b.from));
      const crossing = choices[0];
      if (crossing) {
        if (dist(u, crossing.from) > 40) route(s, u, crossing.from, true);
        else if (!m.transits.some(t => t.connectionId === crossing.c.id)) {
          const end = connectionLanding(s, u, crossing.to);
          if (end) beginTransit(s, u, crossing.c.id, "connection", { ...end, level: crossing.to.level }, B.transitSeconds);
        }
        continue;
      }
    }
    if (s.mission.id === "W3-RTS09" && u.unitId === "W3-U12" && level(s, u) === 2) {
      const c = m.connections.filter(c => c.kind === "anchor" && c.phase !== "cut").sort((a, b) => dist(u, a.to) - dist(u, b.to))[0];
      if (c && dist(u, c.to) > 35) route(s, u, c.to, true);
      continue;
    }
    if (observed[0]) { if (level(s, u) === level(s, observed[0])) { const goal = free(terrainWarRtsUnitV234(s, u), { x: observed[0].x + 45, y: observed[0].y + 45 }); route(s, u, goal, true); } continue; }
    if (m.boarding && has(s, "lever-held")) {
      const target = leverActive(s) ? { x: Math.max(700, Math.min(s.terrain.width - 80, m.boarding.x)), y: 940 } : m.devices[0];
      route(s, u, free(terrainWarRtsUnitV234(s, u), target), true);
    }
  }
}
function attackBoat(s: WarRtsStateV239) {
  const m = s.missionV239!, b = m.boarding;
  if (!b || b.phase === "destroyed" || s.time < m.nextBoatHitAt) return;
  const sheltered = boatBerth(s)?.kind === "shelter";
  if (sheltered) return;
  const attacker = s.units.filter(u => u.side === "enemy" && alive(u) && u.cooldown <= 0 && dist(u, b) <= u.range && sightWarRts25dV234(s, u, b)).sort((left, right) => dist(left, b) - dist(right, b))[0];
  if (!attacker) return;
  m.nextBoatHitAt = s.time + B.boatHitInterval; attacker.cooldown = 1.45; b.integrity = Math.max(0, b.integrity - attacker.attack);
  s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(attacker), toX: b.x, toY: b.y, sourceId: attacker.id, targetId: b.id, side: "enemy", life: .22 }, { id: s.nextEffect++, kind: "impact", ...pt(b), sourceId: attacker.id, targetId: b.id, side: "ally", life: .22 });
  if (!b.integrity) {
    b.phase = "destroyed"; b.path = []; b.waypointIndex = 0; b.destinationId = null;
    b.lostPassengerIds = [...b.passengerIds];
    for (const uid of b.passengerIds) { const u = s.units.find(u => u.id === uid)!; u.hp = 0; u.status = "down"; halt(u); }
    b.passengerIds = []; b.load = 0; note(s, "Transport perdu sous le feu. Les personnes restées à bord sont comptées parmi les pertes ; aucun remplacement n'apparaît.");
    for (const t of m.transits) if (t.kind === "board") t.returning = true;
  }
}
function processPrey(s: WarRtsStateV239, dt: number, sinceEffect: number) {
  const m = s.missionV239!, p = m.prey; if (!p) return;
  m.noise = Math.max(0, Math.min(B.noiseThreshold, m.noise + s.effects.filter(e => e.id >= sinceEffect && e.kind === "shot").length * .85 - dt * .08));
  if (p.phase === "dormant" && m.noise >= B.noiseThreshold - 1e-6) { p.phase = "warning"; p.remaining = B.preyWarningSeconds; note(s, "Le bruit prolongé attire une proie au sol. Sa traversée est annoncée ; les passerelles restent à l'écart."); }
  if (p.phase === "warning") { p.remaining = Math.max(0, p.remaining - dt); if (!p.remaining) p.phase = "crossing"; }
  else if (p.phase === "crossing") {
    p.x = Math.min(s.terrain.width - 70, p.x + B.preySpeed * dt); p.remaining = Math.max(0, (s.terrain.width - 70 - p.x) / B.preySpeed);
    for (const u of s.units.filter(u => alive(u) && level(s, u) === 0 && !boarded(s, u) && !transiting(s, u) && dist(u, p) < 58 && !p.hitUnitIds.includes(u.id))) { u.hp = Math.max(0, u.hp - B.preyDamage); p.hitUnitIds.push(u.id); if (!u.hp) { u.status = "down"; halt(u); } }
    if (p.x >= s.terrain.width - 70) p.phase = "gone";
  }
}
function missionReady(s: WarRtsStateV239) {
  const m = s.missionV239!;
  return m.separated ? has(s, "anchor-verified") && m.separated.unitIds.every(uid => m.extraction.extractedUnitIds.includes(uid)) && m.objects.every(o => o.status === "extracted") : has(s, "landing-window") && m.objects.every(o => o.status === "extracted") && m.boarding!.integrity > 0 && m.boarding!.berthId === id(s, "home");
}
function syncReport(s: WarRtsStateV239) {
  const m = s.missionV239!, e = m.extraction;
  e.nominatedUnitIds = s.units.filter(u => u.side === "ally").map(u => u.id);
  e.extractedUnitIds = e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated");
  e.lostUnitIds = e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down");
  e.leftBehindUnitIds = s.phase === "active" ? [] : e.nominatedUnitIds.filter(uid => s.units.find(u => u.id === uid)!.status === "active");
  e.requestedUnitIds = e.requestedUnitIds.filter(uid => allies(s).some(u => u.id === uid));
  m.report = { result: s.phase, summary: s.phase === "active" ? "Parcours physique en cours. Effectifs, charges et pertes appartiennent à cet exercice ; aucun gain de campagne appliqué." : s.lastMessage, extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.objects.filter(o => o.status === "extracted").map(o => o.id), campaignApplied: false };
}
function evacuate(s: WarRtsStateV239, u: WarRtsUnitV234) {
  u.status = "evacuated"; halt(u); release(s, new Set([u.id]));
  for (const o of s.missionV239!.objects.filter(o => o.carrierId === u.id)) { o.status = "extracted"; o.carrierId = null; Object.assign(o, pt(u)); }
  syncReport(s);
}
function finish(s: WarRtsStateV239, result: "victory" | "defeat" | "retreat") {
  const m = s.missionV239!; s.phase = result; m.orders = []; m.extraction.requestedUnitIds = [];
  for (const d of m.devices) { d.operatorIds = []; d.phase = "idle"; d.progress = 0; }
  for (const c of m.connections) c.operatorIds = [];
  for (const u of s.units) halt(u);
  settleWarRtsStateV236(s); note(s, result === "victory" ? "Contrat accompli et retour physique achevé. Personnes, charges et pertes sont enregistrées dans cet exercice, sans gain de campagne." : result === "defeat" ? "Aucune personne disponible pour poursuivre. Les pertes et charges laissées restent enregistrées." : "Repli clôturé avec les personnes réellement sorties. Le reste du groupe et les charges non ramenées demeurent signalés.");
  rebuildControl(s); syncReport(s);
}
function processExtraction(s: WarRtsStateV239) {
  const m = s.missionV239!, e = m.extraction;
  for (const uid of [...e.requestedUnitIds]) { const u = s.units.find(u => u.id === uid)!; if (controllable(s, u) && close(s, u, e, 0, e.radius) && !hostile(s, e, 0)) evacuate(s, u); }
  if (!allies(s).length) finish(s, e.extractedUnitIds.length ? missionReady(s) ? "victory" : "retreat" : "defeat");
}
export function stepWarRts25dV239(current: WarRtsStateV239, seconds: number): WarRtsStateV239 {
  if (!current.missionV239) return { ...stepWarRts25dV238(current, seconds), missionV239: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current); const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let n = 0; n < count && s.phase === "active"; n++) {
    const effect = s.nextEffect; updateTide(s, 0); rebuildControl(s);
    s = { ...stepWarRts25dV236(s, dt), missionV237: s.missionV237, missionV238: s.missionV238, missionV239: s.missionV239 };
    processOrders(s, dt); processTransits(s, dt); processBoat(s, dt); updateTide(s, dt); rebuildControl(s);
    enemyContract(s, dt); attackBoat(s); processPrey(s, dt, effect);
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
    s.missionV239!.transits = s.missionV239!.transits.filter(t => alive(s.units.find(u => u.id === t.unitId)!));
    const dropsBefore = s.logisticsV235.drops.length; settleWarRtsStateV236(s);
    if (s.logisticsV235.drops.slice(dropsBefore).some(d => !canStandWarRts25dV234(s.terrain, d, 0, true))) note(s, "Le ravitaillement tombé dans l'eau reste compté dans le registre des pertes immergées.");
    syncObjects(s); processExtraction(s); syncReport(s); rebuildControl(s);
  }
  return s;
}
export function warRtsMissionContractV239(s: WarRtsStateV239): WarRtsCommonMissionV239 {
  if (!s.missionV239) return { ...warRtsMissionContractV238(s), levels: [], connections: [], unitLevels: {}, transits: [], boarding: null, tide: null, separated: null, prey: null };
  const m = s.missionV239, known = new Set([...s.units.filter(u => u.side === "ally").map(u => u.id), ...visibleWarRts25dEnemiesV234(s).map(u => u.id)]);
  return { version: 239, mode: "physical", sourceId: m.sourceId, sourceCells: [...m.sourceCells], objects: m.objects.map(o => ({ ...o })), devices: m.devices.map(d => ({ ...d, operatorIds: d.operatorIds.filter(uid => known.has(uid)) })), orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: { ...o.slots } })),
    extraction: m.extraction, weather: m.weather, report: m.report, routes: [], hazards: [], transports: [], groups: [], levels: m.levels,
    connections: m.connections.map(c => ({ ...c, operatorIds: c.operatorIds.filter(uid => known.has(uid)), occupiedUnitIds: c.occupiedUnitIds.filter(uid => known.has(uid)) })),
    unitLevels: Object.fromEntries(Object.entries(m.unitLevels).filter(([uid]) => known.has(uid))), transits: m.transits.filter(t => known.has(t.unitId)).map(t => ({ ...t })),
    boarding: m.boarding ? { ...m.boarding, passengerIds: [...m.boarding.passengerIds], lostPassengerIds: [...m.boarding.lostPassengerIds], landedUnitIds: [...m.boarding.landedUnitIds], plannedUnitIds: [...m.boarding.plannedUnitIds] } : null, tide: m.tide, separated: m.separated,
    prey: m.prey && (m.prey.phase === "warning" || m.prey.phase === "crossing" && warRtsVisiblePointV239(s, m.prey, 0)) ? { ...m.prey, hitUnitIds: m.prey.hitUnitIds.filter(uid => known.has(uid)) } : null };
}
export function warRtsMissionActionsV239(s: WarRtsStateV239, selectedIds: readonly string[] = []): WarRtsMissionActionV239[] {
  if (!s.missionV239) return warRtsMissionActionsV238(s, [...selectedIds]);
  return specs(s).map(a => { const why = reason(s, a, selectedIds); return { id: a.id, label: a.label, targetId: a.targetId, enabled: !why, reason: why || (a.operation === "sail" ? "Trajet réel de la coque" : a.operation === "disembark" ? `${selection(s, a, selectedIds).length} passager(s) admissible(s), transfert physique` : "Approche puis opération sur place"), requiredSeconds: a.seconds, costRav: 0 }; });
}
const objectStatus = { ground: "Au sol", carried: "Au porteur", delivered: "Livré", extracted: "Ramené", lost: "Perdu", destroyed: "Détruit" } as const;
export function warRtsMissionTargetsV239(s: WarRtsStateV239): WarRtsMissionTargetV239[] {
  if (!s.missionV239) return warRtsMissionTargetsV238(s);
  const m = s.missionV239, targets: WarRtsMissionTargetV239[] = [];
  const add = (t: WarRtsMissionTargetV239) => targets.push({ ...t, elevation: warRtsPointElevationV239(s, t, { level: t.level ?? 0 }) });
  for (const c of m.connections) add({ id: c.id, label: c.label, kind: "connection", ...pt(c.from), level: c.from.level, known: true, sourceId: m.sourceId,
    status: c.phase === "cut" ? "Connexion coupée" : c.phase === "secured" ? `Praticable · ${c.capacity} personne à la fois` : "À vérifier par un grimpeur", progress: c.phase === "secured" ? 1 : 0, required: 1, visualId: c.kind === "anchor" ? c.phase === "cut" ? "mission-canopy-anchor-cut" : "mission-canopy-anchor-intact" : "mission-canopy-platform" });
  for (const d of m.devices) add({ id: d.id, label: d.label, kind: "device", ...pt(d), level: d.level, known: true, sourceId: d.sourceId, progress: d.progress, required: d.required, status: leverActive(s) ? "Levier réellement tenu" : d.phase === "working" ? "Prise en cours" : "Sans garde active", visualId: leverActive(s) ? "mission-dock-lever-held" : "mission-dock-lever-idle" });
  for (const o of m.objects) {
    const carrier = s.units.find(u => u.id === o.carrierId), known = ["extracted", "lost"].includes(o.status) || !!carrier && !isolated(s, carrier) || warRtsVisiblePointV239(s, o, o.level);
    if (known) add({ id: o.id, label: o.label, kind: "object", ...pt(o), level: o.level, carrierId: o.carrierId, sourceId: o.sourceId, status: objectStatus[o.status], known: true });
  }
  if (m.separated) {
    const first = s.units.find(u => u.id === m.separated!.unitIds[0])!, known = m.separated.recoveredUnitIds.length > 0 || warRtsVisiblePointV239(s, first, 0);
    if (known) add({ id: id(s, "separated-team"), label: "Équipe séparée parmi les racines", kind: "unit", ...pt(first), level: 0, known: true, sourceId: m.sourceId, status: `${m.separated.recoveredUnitIds.length}/${m.separated.unitIds.length} personnes retrouvées`, progress: m.separated.recoveredUnitIds.length, required: m.separated.unitIds.length });
  }
  if (m.boarding) { const b = m.boarding;
    add({ id: b.id, label: b.label, kind: "transport", ...pt(b), level: 0, known: true, sourceId: m.sourceId, status: `${b.phase === "sailing" ? "En navigation" : b.phase === "destroyed" ? "Transport perdu" : "Amarré"} · ${b.passengerIds.length} personnes · ${b.load}/${b.capacity} places`, progress: b.integrity, required: b.maxIntegrity, visualId: "mission-coastal-transport" });
    for (const berth of b.berths) add({ id: berth.id, label: berth.label, kind: "route", ...pt(berth.land), level: 0, known: true, sourceId: m.sourceId, status: berth.kind === "home" ? "Retour et embarquement initial" : berth.kind === "beach" ? "Débarquement léger" : leverActive(s) ? "Gabarit lourd admissible si accès libre" : "Les lourds attendent une garde au levier" });
  }
  const prey = warRtsMissionContractV239(s).prey;
  if (prey) add({ id: id(s, "prey"), label: "Proie attirée par le bruit", kind: "hazard", x: prey.x, y: prey.y, level: 0, known: true, sourceId: m.sourceId, status: prey.phase === "warning" ? `Traversée annoncée dans ${Math.ceil(prey.remaining)} s` : "Traverse le sol humide", visualId: "understory-prey" });
  add({ id: id(s, "extraction"), label: s.mission.id === "W3-RTS09" ? "Clairière de retour" : "Point de retour de l'expédition", kind: "extraction", ...pt(m.extraction), level: 0, known: true, sourceId: m.sourceId, status: `${m.extraction.extractedUnitIds.length}/${m.extraction.nominatedUnitIds.length} personnes sorties`, radius: m.extraction.radius });
  return targets;
}
export function warRtsMissionObjectivesV239(s: WarRtsStateV239): WarRtsMissionObjectiveV239[] {
  if (!s.missionV239) return warRtsMissionObjectivesV238(s);
  const m = s.missionV239, objective = (key: string, title: string, progress: number, required: number, status: string, targetId?: string): WarRtsMissionObjectiveV239 => ({ id: id(s, key), title, completed: progress >= required, progress, required, status, targetId });
  if (m.separated) return [objective("objective-anchor", "Vérifier au moins un ancrage avec les grimpeurs", has(s, "anchor-verified") ? 1 : 0, 1, "Trois plans, accès limités par rôle et charge", m.connections[2].id),
    objective("objective-team", "Rejoindre réellement les personnes séparées", m.separated.recoveredUnitIds.length, m.separated.unitIds.length, "Le blessé conserve ses PV ; aucune personne ajoutée", id(s, "separated-team")),
    objective("objective-return", "Ramener l'équipe et son équipement par la clairière", m.separated.unitIds.filter(uid => m.extraction.extractedUnitIds.includes(uid)).length + m.objects.filter(o => o.status === "extracted").length, m.separated.unitIds.length + m.objects.length, "Chaque personne et chaque charge doivent atteindre le retour", id(s, "extraction"))];
  const b = m.boarding!;
  return [objective("objective-landing", "Déposer la petite équipe depuis le transport", has(s, "first-landing") ? 1 : 0, 1, "Les personnes initiales voyagent à bord de la coque", b.id),
    objective("objective-lever", "Prendre le levier et garder le mécanisme", has(s, "lever-held") ? 1 : 0, 1, leverActive(s) ? "Garde active et accès non contesté" : "Garde absente : débarquement lourd indisponible", m.devices[0].id),
    objective("objective-group", "Débarquer le groupe prévu pendant la garde", b.landedUnitIds.length, b.plannedUnitIds.length, has(s, "landing-window") ? "Toutes les personnes prévues ont débarqué sous la garde" : "Capacité et gabarit vérifiés pour chaque transfert", b.id),
    objective("objective-cargo", "Ramener la charge et conserver le transport de retour", m.objects.filter(o => o.status === "extracted").length + (b.integrity > 0 && b.berthId === id(s, "home") ? 1 : 0), m.objects.length + 1, "Navette et retour physiques, aucun renfort apparu au quai", id(s, "extraction"))];
}
export function warRtsMissionExitV239(s: WarRtsStateV239, unitId: string): (Point & { radius: number }) | null {
  if (!s.missionV239) return warRtsMissionExitV238(s, unitId);
  const u = s.units.find(u => u.id === unitId); if (!u || u.side !== "ally" || boarded(s, u) || transiting(s, u) || level(s, u) !== 0) return null;
  return { ...pt(s.missionV239.extraction), radius: s.missionV239.extraction.radius };
}
export function warRtsMissionCanRetreatV239(s: WarRtsStateV239) {
  if (!s.missionV239) return warRtsMissionCanRetreatV238(s);
  const e = s.missionV239.extraction;
  return s.phase === "active" && (e.extractedUnitIds.length > 0 || !hostile(s, e, 0) && allies(s).some(u => controllable(s, u) && close(s, u, e, 0, e.radius)));
}
export function serializeWarRts25dV239(s: WarRtsStateV239): string {
  const m = s.missionV239;
  if (!m) return JSON.stringify({ version: 239, field: JSON.parse(serializeWarRts25dV238(s)), missionV239: null });
  return JSON.stringify({ version: 239, field: JSON.parse(serializeWarRts25dV236(s)), missionV239: {
    version: 239, sourceId: m.sourceId, unitLevels: m.unitLevels,
    objects: m.objects.map(o => ({ id: o.id, x: o.x, y: o.y, level: o.level, status: o.status, carrierId: o.carrierId })),
    devices: m.devices.map(d => ({ id: d.id, phase: d.phase, progress: d.progress, operatorIds: d.operatorIds })),
    connections: m.connections.map(c => ({ id: c.id, phase: c.phase, integrity: c.integrity, sabotageProgress: c.sabotageProgress })),
    orders: m.orders, transits: m.transits, milestones: m.milestones,
    separated: m.separated ? { recoveredUnitIds: m.separated.recoveredUnitIds } : null,
    boarding: m.boarding ? { id: m.boarding.id, x: m.boarding.x, y: m.boarding.y, phase: m.boarding.phase, passengerIds: m.boarding.passengerIds, lostPassengerIds: m.boarding.lostPassengerIds, integrity: m.boarding.integrity, berthId: m.boarding.berthId, destinationId: m.boarding.destinationId, fromBerthId: m.boarding.fromBerthId, path: m.boarding.path, waypointIndex: m.boarding.waypointIndex, landedUnitIds: m.boarding.landedUnitIds } : null,
    noise: m.noise, prey: m.prey, nextEnemyAt: m.nextEnemyAt, nextBoatHitAt: m.nextBoatHitAt,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const list = (v: unknown, allowed: readonly string[], maximum = allowed.length): v is string[] => Array.isArray(v) && v.length <= maximum && new Set(v).size === v.length && v.every(uid => typeof uid === "string" && allowed.includes(uid));
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
function inherited(s: WarRtsStateV238): WarRtsStateV239 {
  if (OWN_IDS.includes(s.mission.id)) s.missionV237.mode = "legacy";
  return { ...s, missionV239: null };
}
export function restoreWarRts25dV239(raw: unknown, rules: Rules): WarRtsStateV239 | null {
  try {
    if (typeof raw === "string" && raw.length > 1800000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237, 238].includes(Number(saved.version))) { const old = restoreWarRts25dV238(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 239 || !record(saved.field)) return null;
    if (saved.missionV239 === null) { if (saved.field.version !== 238) return null; const old = restoreWarRts25dV238(saved.field, rules); return old ? inherited(old) : null; }
    const data = saved.missionV239;
    if (!record(data) || data.version !== 239 || typeof data.sourceId !== "string" || !OWN_IDS.includes(data.sourceId) || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field)) return null;
    const rawField = saved.field.field.field;
    if (!num(rawField.time, 0, 259200) || !Array.isArray(rawField.units) || rawField.units.length > 100 || !rawField.units.every(u => record(u) && typeof u.id === "string" && finite(u))) return null;
    const rawUnits = rawField.units as (Record<string, unknown> & Point & { id: string })[], ids = rawUnits.map(u => u.id), template = createWarRts25dV239(data.sourceId, rules), m = template.missionV239!;
    if (new Set(ids).size !== ids.length || !record(data.unitLevels) || !same(Object.keys(data.unitLevels).sort(), [...ids].sort())) return null;
    m.unitLevels = {};
    for (const [uid, l] of Object.entries(data.unitLevels)) { if (!integer(l, 0, m.levels.length - 1)) return null; m.unitLevels[uid] = l as WarRtsLevelIdV239; }
    template.time = rawField.time;
    if (!Array.isArray(data.connections) || data.connections.length !== m.connections.length) return null;
    for (const [i, c] of m.connections.entries()) {
      const v = data.connections[i];
      if (!record(v) || v.id !== c.id || !["unsecured", "secured", "cut"].includes(String(v.phase)) || !num(v.integrity, 0, c.maxIntegrity) || !num(v.sabotageProgress, 0, B.sabotageSeconds) || (v.phase === "cut") !== (v.integrity === 0) || v.phase !== "cut" && v.integrity !== c.maxIntegrity || v.phase === "cut" && v.sabotageProgress !== B.sabotageSeconds || c.kind === "stairs" && (v.phase !== "secured" || v.sabotageProgress !== 0)) return null;
      Object.assign(c, { phase: v.phase, integrity: v.integrity, sabotageProgress: v.sabotageProgress });
    }
    const rawBoat = data.boarding;
    if (m.boarding) {
      const b = m.boarding;
      if (!record(rawBoat) || rawBoat.id !== b.id || !finite(rawBoat) || !["moored", "sailing", "destroyed"].includes(String(rawBoat.phase)) || !num(rawBoat.integrity, 0, b.maxIntegrity) || (rawBoat.phase === "destroyed") !== (rawBoat.integrity === 0) || !list(rawBoat.passengerIds, ids, b.capacity) || !list(rawBoat.lostPassengerIds, ids, b.capacity) || rawBoat.phase !== "destroyed" && rawBoat.lostPassengerIds.length > 0 || !list(rawBoat.landedUnitIds, b.plannedUnitIds) || typeof rawBoat.fromBerthId !== "string" || !b.berths.some(v => v.id === rawBoat.fromBerthId) || !Array.isArray(rawBoat.path) || rawBoat.path.length > 100 || !rawBoat.path.every(finite) || !integer(rawBoat.waypointIndex, 0, rawBoat.path.length)) return null;
      const start = b.berths.find(v => v.id === rawBoat.fromBerthId)!;
      if (rawBoat.phase === "moored") { const berth = b.berths.find(v => v.id === rawBoat.berthId); if (!berth || dist(berth, rawBoat) > 1e-6 || rawBoat.destinationId !== null || rawBoat.path.length || rawBoat.waypointIndex !== 0) return null; }
      if (rawBoat.phase === "sailing") {
        const destination = b.berths.find(v => v.id === rawBoat.destinationId), expected = destination && findPathWarRts25dV234(waterTerrain(template), start, destination, 28, false);
        if (!destination || rawBoat.berthId !== null || !expected?.length || JSON.stringify(expected) !== JSON.stringify(rawBoat.path) || rawBoat.waypointIndex >= expected.length) return null;
        const from = rawBoat.waypointIndex ? expected[rawBoat.waypointIndex - 1] : start, to = expected[rawBoat.waypointIndex];
        if (Math.abs(dist(from, rawBoat) + dist(rawBoat, to) - dist(from, to)) > 1e-5) return null;
        let traveled = dist(from, rawBoat), previous: Point = start; for (let k = 0; k < rawBoat.waypointIndex; k++) { traveled += dist(previous, expected[k]); previous = expected[k]; }
        if (traveled > B.boatSpeed * template.time + 1e-4) return null;
      }
      if (rawBoat.phase === "destroyed" && (rawBoat.path.length || rawBoat.destinationId !== null || rawBoat.passengerIds.length || rawBoat.berthId !== null && !b.berths.some(v => v.id === rawBoat.berthId) || !canStandWarRts25dV234(waterTerrain(template), rawBoat, 28, false))) return null;
      Object.assign(b, pt(rawBoat), { phase: rawBoat.phase, integrity: rawBoat.integrity, passengerIds: [...rawBoat.passengerIds], lostPassengerIds: [...rawBoat.lostPassengerIds], landedUnitIds: [...rawBoat.landedUnitIds], berthId: rawBoat.berthId, destinationId: rawBoat.destinationId, fromBerthId: rawBoat.fromBerthId, path: rawBoat.path.map(pt), waypointIndex: rawBoat.waypointIndex });
    } else if (rawBoat !== null) return null;
    if (!Array.isArray(data.transits) || data.transits.length > ids.length) return null;
    m.transits = [];
    for (const v of data.transits) {
      if (!record(v) || typeof v.unitId !== "string" || !ids.includes(v.unitId) || m.transits.some(t => t.unitId === v.unitId) || typeof v.connectionId !== "string" || !["connection", "board", "disembark"].includes(String(v.kind)) || !finite(v.from) || !finite(v.to) || !integer(v.from.level, 0, m.levels.length - 1) || !integer(v.to.level, 0, m.levels.length - 1) || !num(v.progress, 0, v.kind === "connection" ? B.transitSeconds : B.boardingSeconds) || v.required !== (v.kind === "connection" ? B.transitSeconds : B.boardingSeconds) || v.returning !== undefined && typeof v.returning !== "boolean") return null;
      const required = v.kind === "connection" ? B.transitSeconds : B.boardingSeconds;
      const u = rawUnits.find(u => u.id === v.unitId)!, f = v.progress / required;
      if (u.status !== "active" || m.unitLevels[u.id] !== v.from.level || Math.abs(u.x - (v.from.x + (v.to.x - v.from.x) * f)) > 1e-5 || Math.abs(u.y - (v.from.y + (v.to.y - v.from.y) * f)) > 1e-5) return null;
      if (v.kind === "connection") {
        const c = m.connections.find(c => c.id === v.connectionId); if (!c) return null;
        const reverse = v.from.level === c.to.level, start = reverse ? c.to : c.from, end = reverse ? c.from : c.to;
        const enemy = template.units.some(unit => unit.id === v.unitId && unit.side === "enemy");
        if (v.from.level !== start.level || v.to.level !== end.level || dist(v.from, start) > B.interactionRadius + 1e-5 || dist(v.to, end) > 42 + 1e-5 || c.phase === "unsecured" && !enemy || c.phase === "cut" && !v.returning || !canStandWarRts25dV234(m.planeTerrains[start.level], v.from, 8, true) || !canStandWarRts25dV234(m.planeTerrains[end.level], v.to, 8, true)) return null;
      } else {
        const b = m.boarding!, berth = b && b.berths.find(p => p.id === b.berthId);
        if (!b || v.connectionId !== b.id || b.phase !== "moored" && !(b.phase === "destroyed" && v.kind === "board" && v.returning) || !berth || v.from.level !== 0 || v.to.level !== 0) return null;
        if (v.kind === "board" ? b.passengerIds.includes(u.id) || dist(v.to, b) > 45 || dist(v.from, berth.land) > 100 : !b.passengerIds.includes(u.id) || dist(v.from, b) > 45 || dist(v.to, berth.land) > 100) return null;
      }
      m.transits.push({ unitId: v.unitId, connectionId: v.connectionId, kind: v.kind as WarRtsTransitV239["kind"], from: { ...pt(v.from), level: v.from.level as WarRtsLevelIdV239 }, to: { ...pt(v.to), level: v.to.level as WarRtsLevelIdV239 }, progress: v.progress, required, ...(v.returning !== undefined ? { returning: v.returning } : {}) });
    }
    const transitIds = m.transits.map(t => t.unitId), passengers = m.boarding?.passengerIds ?? [], policyTerrain: Record<string, WarRtsTerrainV234> = {};
    updateTide(template, 0); rebuildControl(template);
    const reinforcementData = record(saved.field.field.logisticsV235) && Array.isArray(saved.field.field.logisticsV235.reinforcements) ? saved.field.field.logisticsV235.reinforcements : [];
    for (const u of rawUnits) {
      const unitId = template.units.find(v => v.id === u.id)?.unitId ?? reinforcementData.find(v => record(v) && typeof v.squadId === "string" && u.id.startsWith(v.squadId + "-M"))?.unitId;
      if (transitIds.includes(u.id) || passengers.includes(u.id) || u.status === "down" && m.boarding?.phase === "destroyed" && dist(u, m.boarding) < 70) policyTerrain[u.id] = { ...template.terrain, obstacles: [] };
      else if (m.unitLevels[u.id]) policyTerrain[u.id] = m.planeTerrains[m.unitLevels[u.id]];
      else if (unitId === "W3-U25" && m.tide && (m.tide.phase !== "high" || inside(u, m.tide.cave))) policyTerrain[u.id] = groundCaches.get(template.terrain)!.swim;
    }
    const field = restoreWarRts25dV236(saved.field, rules, { missionManaged: true, terrain: template.tacticsV236.baseTerrain, unitTerrain: policyTerrain, unitLevels: m.unitLevels, nonCollidingUnitIds: [...transitIds, ...passengers], downInDynamicSolids: true, buriedDropAreas: m.tide ? template.terrain.obstacles.filter(o => o.kind === "water" && o.shape === "rect") : [] });
    if (!field || field.mission.id !== data.sourceId) return null;
    const s: WarRtsStateV239 = { ...field, missionV237: template.missionV237, missionV238: null, missionV239: m }, allyIds = s.units.filter(u => u.side === "ally").map(u => u.id);
    if (!same([...ids].sort(), s.units.map(u => u.id).sort()) || s.objectives.some(o => o.completed || o.progress !== 0) || s.escort && (s.escort.secured || s.escort.extracted || s.escort.carrierId !== null) || s.extractionRequested || !num(data.nextEnemyAt, 0, s.time + .8 + 1e-5) || !num(data.nextBoatHitAt, 0, s.time + B.boatHitInterval + 1e-5) || !num(data.noise, 0, B.noiseThreshold)) return null;
    m.nextEnemyAt = data.nextEnemyAt; m.nextBoatHitAt = data.nextBoatHitAt; m.noise = data.noise;
    const allowedMilestones = m.separated ? ["anchor-verified"] : ["first-landing", "lever-held", "landing-window"];
    if (!list(data.milestones, allowedMilestones)) return null; m.milestones = [...data.milestones];
    if (m.separated) { if (!record(data.separated) || !list(data.separated.recoveredUnitIds, m.separated.unitIds)) return null; m.separated.recoveredUnitIds = [...data.separated.recoveredUnitIds]; }
    else if (data.separated !== null) return null;
    if (!record(data.extraction) || !same(data.extraction.nominatedUnitIds as string[] ?? [], allyIds) || !list(data.extraction.requestedUnitIds, allyIds) || !list(data.extraction.extractedUnitIds, allyIds) || !list(data.extraction.lostUnitIds, allyIds) || !list(data.extraction.leftBehindUnitIds, allyIds)) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...allyIds], requestedUnitIds: [...data.extraction.requestedUnitIds], extractedUnitIds: [...data.extraction.extractedUnitIds], lostUnitIds: [...data.extraction.lostUnitIds], leftBehindUnitIds: [...data.extraction.leftBehindUnitIds] };
    if (!same(m.extraction.extractedUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated")) || !same(m.extraction.lostUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down")) || !same(m.extraction.leftBehindUnitIds, s.phase === "active" ? [] : allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "active")) || m.extraction.requestedUnitIds.some(uid => !allies(s).some(u => u.id === uid))) return null;
    if (!Array.isArray(data.objects) || data.objects.length !== m.objects.length) return null;
    const carriers = new Set<string>();
    for (const [i, object] of m.objects.entries()) {
      const v = data.objects[i];
      if (!record(v) || v.id !== object.id || !finite(v) || !integer(v.level, 0, m.levels.length - 1) || !["ground", "carried", "extracted", "lost"].includes(String(v.status)) || v.carrierId !== null && typeof v.carrierId !== "string" || (v.status === "carried") !== (v.carrierId !== null)) return null;
      if (v.carrierId) { const u = s.units.find(u => u.id === v.carrierId); if (!u || u.side !== "ally" || !alive(u) || carriers.has(u.id) || !object.eligibleRoleIds.includes(u.unitId) || level(s, u) !== v.level || dist(u, v) > 1e-6 || (s.logisticsV235.carriedRav[u.id] ?? 0) > 0 || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id)) return null; carriers.add(u.id); }
      if (v.status === "ground" && !canStandWarRts25dV234(m.planeTerrains[v.level], v, 0, true) || v.status === "extracted" && (v.level !== 0 || dist(v, m.extraction) > m.extraction.radius + 1e-5 || !m.extraction.extractedUnitIds.length) || v.status === "lost" && (!m.boarding || m.boarding.phase !== "destroyed" || canStandWarRts25dV234(s.terrain, v, 0, true) || !m.boarding.lostPassengerIds.some(uid => { const u = s.units.find(u => u.id === uid); return u && u.status === "down" && object.eligibleRoleIds.includes(u.unitId) && dist(u, v) < 1e-6; }))) return null;
      Object.assign(object, pt(v), { level: v.level, status: v.status, carrierId: v.carrierId });
    }
    if (!Array.isArray(data.orders) || data.orders.length > allyIds.length || !Array.isArray(data.devices) || data.devices.length !== m.devices.length) return null;
    const definitions = specs(s), assigned = new Set<string>(), actionIds = new Set<string>(); m.orders = [];
    for (const v of data.orders) {
      if (!record(v) || actionIds.has(String(v.actionId))) return null;
      const a = definitions.find(a => a.id === v.actionId);
      if (!a || a.operation === "sail" || v.operation !== a.operation || v.targetId !== a.targetId || v.level !== a.point.level || !list(v.unitIds, allyIds, a.count) || !v.unitIds.length || !["approach", "working", "maintain"].includes(String(v.phase)) || v.phase === "maintain" && a.operation !== "lever" || v.required !== a.seconds || !num(v.progress, 0, a.seconds) || v.phase === "maintain" && v.progress !== a.seconds || !record(v.slots) || !same(Object.keys(v.slots).sort(), [...v.unitIds].sort())) return null;
      const slots: Record<string, Point> = {};
      for (const uid of v.unitIds) {
        const u = s.units.find(u => u.id === uid)!, p = v.slots[uid];
        if (!alive(u) || assigned.has(uid) || isolated(s, u) || a.roles.length && !a.roles.includes(u.unitId) || level(s, u) !== a.point.level || !finite(p) || dist(p, a.point) > B.interactionRadius + v.unitIds.length * 24 + 1e-5 || !canStandWarRts25dV234(a.operation === "disembark" ? s.terrain : policyTerrain[uid] ?? s.terrain, p, u.radius, true) || s.tacticsV236.orders.some(o => o.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || m.extraction.requestedUnitIds.includes(uid)) return null;
        if (a.operation === "disembark" ? !boarded(s, u) : boarded(s, u)) return null;
        assigned.add(uid); slots[uid] = pt(p);
      }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: a.point.level, unitIds: [...v.unitIds], phase: v.phase as WarRtsMissionOrderV239["phase"], progress: v.progress, required: a.seconds, slots }); actionIds.add(a.id);
    }
    for (const [i, d] of m.devices.entries()) {
      const v = data.devices[i]; if (!record(v) || v.id !== d.id || !["idle", "working", "ready"].includes(String(v.phase)) || !num(v.progress, 0, d.required) || v.phase === "ready" && v.progress !== d.required || !list(v.operatorIds, allyIds, 1)) return null;
      Object.assign(d, { phase: v.phase, progress: v.progress, operatorIds: [...v.operatorIds] });
    }
    if (m.prey) {
      const p = data.prey; if (!record(p) || !["dormant", "warning", "crossing", "gone"].includes(String(p.phase)) || !num(p.x, 80, s.terrain.width - 70) || p.y !== m.prey.y || !num(p.remaining, 0, s.terrain.width / B.preySpeed) || !list(p.hitUnitIds, ids) || p.phase === "dormant" && (p.x !== 80 || p.remaining !== 0 || p.hitUnitIds.length) || p.phase === "warning" && (p.x !== 80 || p.remaining > B.preyWarningSeconds || p.hitUnitIds.length) || p.phase === "gone" && p.x !== s.terrain.width - 70) return null;
      Object.assign(m.prey, { phase: p.phase, x: p.x, remaining: p.remaining, hitUnitIds: [...p.hitUnitIds] });
    } else if (data.prey !== null) return null;
    rebuildControl(s);
    for (const c of m.connections) { c.occupiedUnitIds = m.transits.filter(t => t.connectionId === c.id).map(t => t.unitId); if (c.occupiedUnitIds.length > c.capacity || c.occupiedUnitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return unitLoad(s, u) > c.maxLoad || c.permittedRoleIds.length && !c.permittedRoleIds.includes(u.unitId); })) return null; }
    for (const u of s.units) {
      const l = level(s, u), terrain = terrainWarRtsUnitV234(s, u);
      if (l === 2 && u.unitId !== "W3-U12" || l > 0 && unitLoad(s, u) > 1) return null;
      if (u.status !== "down" && !canStandWarRts25dV234(terrain, u, u.radius, s.power)) return null;
      let prev: Point = u; for (const p of u.path) { if (!clearSegmentWarRts25dV234(terrain, prev, p, u.radius, s.power)) return null; prev = p; }
      if (u.order.kind !== "attack" && u.order.point && !canStandWarRts25dV234(terrain, u.order.point, u.radius, true) || u.queue.some(o => o.kind !== "attack" && o.point && !canStandWarRts25dV234(terrain, o.point, u.radius, true))) return null;
      if (u.status === "evacuated" && (l !== 0 || dist(u, m.extraction) > m.extraction.radius + 1e-5) || isolated(s, u) && (u.path.length || u.queue.length || u.order.kind !== "hold")) return null;
      if (transiting(s, u) || boarded(s, u)) { if (u.order.kind !== "hold" || u.path.length || u.queue.length || boarded(s, u) && u.side !== "ally") return null; }
      if (m.transits.some(t => t.unitId === u.id && t.kind !== "connection") && u.side !== "ally") return null;
    }
    if (m.boarding) {
      const b = m.boarding; if (b.passengerIds.some(uid => !allies(s).some(u => u.id === uid)) || b.landedUnitIds.length && !has(s, "first-landing") || has(s, "landing-window") && (!has(s, "lever-held") || b.landedUnitIds.length !== b.plannedUnitIds.length)) return null;
      const berth = b.berths.find(p => p.id === b.berthId);
      if (b.lostPassengerIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return u.side !== "ally" || u.status !== "down" || level(s, u) !== 0 || dist(u, b) > 45 && (!berth || dist(u, b) + dist(u, berth.land) > dist(b, berth.land) + 160); })) return null;
      for (const [i, uid] of b.passengerIds.entries()) { const u = s.units.find(u => u.id === uid)!; if (!transiting(s, u) && dist(u, { x: b.x + (i % 2 ? 12 : -12), y: b.y + (Math.floor(i / 2) - 1) * 20 }) > 1e-5) return null; }
      b.load = b.passengerIds.reduce((n, uid) => n + unitLoad(s, s.units.find(u => u.id === uid)!), 0);
      const reserved = [...new Set(m.orders.filter(o => o.operation === "board").flatMap(o => o.unitIds))];
      if (b.load + reserved.reduce((n, uid) => n + unitLoad(s, s.units.find(u => u.id === uid)!), 0) > b.capacity) return null;
    }
    if (m.connections.some(c => c.phase === "secured" && c.kind === "anchor") && !has(s, "anchor-verified")) return null;
    for (const d of m.devices) if (d.operatorIds.some(uid => !m.orders.some(o => o.operation === "lever" && o.targetId === d.id && o.unitIds.includes(uid)) || !close(s, s.units.find(u => u.id === uid)!, d, 0)) || d.phase === "ready" && !leverActive(s) || d.phase === "idle" && (d.operatorIds.length || d.progress !== 0)) return null;
    if (s.phase !== "active" && (m.orders.length || m.extraction.requestedUnitIds.length || m.devices.some(d => d.operatorIds.length))) return null;
    if (s.phase === "victory" && (!missionReady(s) || allies(s).length || !m.extraction.extractedUnitIds.length) || s.phase === "defeat" && allies(s).length) return null;
    syncReport(s); if (!warRtsLogisticsBalanceV235(s).balanced) return null; return s;
  } catch { return null; }
}
