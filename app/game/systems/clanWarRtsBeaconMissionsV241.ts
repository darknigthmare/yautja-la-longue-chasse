import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visibleWarRts25dEnemiesV234,
  visionWarRts25dV234, elevationWarRts25dV234, distanceWarRts25dV234,
  type WarRtsPointV234, type WarRtsUnitV234, type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import {
  commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236,
  copyWarRtsStateV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236,
} from "./clanWarRtsTacticsV236";
import {
  createWarRts25dV240, commandWarRts25dV240, stepWarRts25dV240, serializeWarRts25dV240, restoreWarRts25dV240,
  warRtsMissionContractV240, warRtsMissionActionsV240, warRtsMissionTargetsV240, warRtsMissionObjectivesV240,
  warRtsMissionExitV240, warRtsMissionCanRetreatV240, warRtsMissionSignalActiveV240,
  warRtsUnitLevelV240, warRtsUnitStateV240, warRtsPointElevationV240, warRtsVisiblePointV240,
  WAR_RTS_PHYSICAL_MISSION_IDS_V240,
  type WarRtsStateV240, type WarRtsCommandV240, type WarRtsCommonMissionV240,
  type WarRtsMissionActionV240, type WarRtsMissionObjectiveV240, type WarRtsMissionTargetV240,
} from "./clanWarRtsCargoMissionsV240";
import type { WarRtsMissionObjectV239, WarRtsMissionDeviceV239, WarRtsLevelIdV239, WarRtsLevelPointV239, WarRtsWalkRectV239 } from "./clanWarRtsTraversalMissionsV239";
import type { WarRtsMissionOrderV238 } from "./clanWarRtsExtendedMissionsV238";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
type Level = WarRtsLevelIdV239;
export type { WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
export type WarRtsCommandV241 = WarRtsCommandV240;
export type WarRts25dCommandV241 = WarRtsCommandV241;
export type WarRtsMissionActionV241 = WarRtsMissionActionV240;
export type WarRtsMissionTargetV241 = WarRtsMissionTargetV240;
export type WarRtsMissionObjectiveV241 = WarRtsMissionObjectiveV240;
export interface WarRtsBeaconLensV241 extends WarRtsMissionObjectV239 {
  placement: "mounted" | "ground" | "carried" | "escaped" | "recovered" | "destroyed";
  integrity: number; maxIntegrity: number;
}
export interface WarRtsBeaconPresentationV241 {
  tower: WarRtsMissionDeviceV239;
  lens: WarRtsBeaconLensV241 | null;
  observed: boolean; signal: "false" | "off";
  towerState: "available" | "damaged" | "disputed" | "abandoned";
  returnBeacon: WarRtsMissionDeviceV239;
  ammunition: { visible: boolean; cache: number | null; spent: number | null; total: number | null; x: number; y: number; level: Level };
  retreat: "holding" | "packing" | "withdrawing" | "gone";
}
export interface WarRtsCommonMissionV241 extends Omit<WarRtsCommonMissionV240, "version"> {
  version: 237 | 238 | 239 | 240 | 241;
  beacon: WarRtsBeaconPresentationV241 | null;
}
export interface WarRtsBeaconOrderV241 extends WarRtsMissionOrderV238 {
  operation: "observe" | "disable" | "relight" | "pickup" | "cross" | "block";
  level: Level;
}
export interface WarRtsBeaconMissionV241 extends Omit<WarRtsCommonMissionV241, "version" | "beacon" | "objects" | "devices" | "orders"> {
  version: 241; mode: "physical"; objects: WarRtsBeaconLensV241[]; devices: WarRtsMissionDeviceV239[]; orders: WarRtsBeaconOrderV241[];
  lens: WarRtsBeaconLensV241; tower: WarRtsMissionDeviceV239; observation: WarRtsMissionDeviceV239; returnBeacon: WarRtsMissionDeviceV239;
  observed: boolean; observedAt: number | null; disabledAt: number | null; relitAt: number | null;
  signal: "false" | "off"; towerState: WarRtsBeaconPresentationV241["towerState"];
  ammunition: { x: number; y: number; level: Level; initial: number; cache: number; magazines: Record<string, number>; spent: number; reload: Record<string, number> };
  retreat: "holding" | "packing" | "withdrawing" | "gone"; retreatProgress: number; retreatStartedAt: number | null; lensRunnerId: string;
  escapedEnemyIds: string[]; enemyExit: Point; nextEnemyAt: number;
  /** Source-authored geometry only; never trusted from a save. */
  originalTerrain: WarRtsTerrainV234; planeTerrains: Record<number, WarRtsTerrainV234>;
}
export interface WarRtsStateV241 extends WarRtsStateV240 { missionV241: WarRtsBeaconMissionV241 | null }
export type WarRts25dStateV241 = WarRtsStateV241;
export interface WarRtsUpdateV241 { state: WarRtsStateV241; accepted: boolean; message: string }
export const WAR_RTS_PHYSICAL_MISSION_IDS_V241 = [...WAR_RTS_PHYSICAL_MISSION_IDS_V240, "W3-RTS15"] as const;
export const isWarRtsPhysicalMissionV241 = (id: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V241 as readonly string[]).includes(id);
/** W3 supplies the mission, MAP08 and roster. Distances, seconds, ammunition
 * partitions and integrity here are explicit exercise tuning. */
export const WAR_RTS_BEACON_BALANCE_V241 = {
  interactionRadius: 55, exitRadius: 100, observeSeconds: 3, disableSeconds: 5,
  relightSeconds: 4, pickupSeconds: 2, transitSeconds: 4, lensHp: 24,
  magazine: 3, cacheRounds: 12, reloadSeconds: 3, packSeconds: 3,
  windClear: 13, windWarning: 4, windActive: 6, longAimDistance: 144,
  highElevation: 156, carryingSpeed: .68,
} as const;
const B = WAR_RTS_BEACON_BALANCE_V241, SOURCE = "W3-RTS15";
const id = (key: string) => `W241-${SOURCE}-${key}`;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV241) => s.units.filter(u => u.side === "ally" && alive(u));
const level = (s: WarRtsStateV241, u: WarRtsUnitV234 | string): Level => s.missionV241!.unitLevels[typeof u === "string" ? u : u.id] ?? 0;
const transit = (s: WarRtsStateV241, uid: string) => s.missionV241!.transits.find(t => t.unitId === uid);
const available = (s: WarRtsStateV241, u: WarRtsUnitV234) => alive(u) && !transit(s, u.id);
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV241, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function rect(key: string, r: WarRtsWalkRectV239, opaque = false, kind: WarRtsObstacleV234["kind"] = "rock"): WarRtsObstacleV234 {
  return { id: id(key), ...r, kind, shape: "rect", radius: 0, elevation: opaque ? B.highElevation : 0, opaque };
}
const inside = (p: Point, r: WarRtsWalkRectV239) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
function outside(w: number, h: number, land: WarRtsWalkRectV239[], key: string, kind: WarRtsObstacleV234["kind"] = "rock") {
  const xs = [...new Set([0, w, ...land.flatMap(r => [r.x, r.x + r.width])])].sort((a, b) => a - b);
  const ys = [...new Set([0, h, ...land.flatMap(r => [r.y, r.y + r.height])])].sort((a, b) => a - b);
  const out: WarRtsObstacleV234[] = [];
  for (let y = 0; y + 1 < ys.length; y++) for (let x = 0; x + 1 < xs.length; x++) if (!land.some(r => inside({ x: (xs[x] + xs[x + 1]) / 2, y: (ys[y] + ys[y + 1]) / 2 }, r))) out.push(rect(`${key}-${x}-${y}`, { x: xs[x], y: ys[y], width: xs[x + 1] - xs[x], height: ys[y + 1] - ys[y] }, false, kind));
  return out;
}
function free(t: WarRtsTerrainV234, p: Point, used: Point[] = [], radius = 8): Point {
  for (let r = 0; r < 20; r++) for (let k = 0; k < (r ? 20 : 1); k++) {
    const q = { x: p.x + Math.cos(k * Math.PI / 10) * r * 13, y: p.y + Math.sin(k * Math.PI / 10) * r * 13 };
    if (canStandWarRts25dV234(t, q, radius, false) && used.every(u => dist(u, q) >= radius * 2 + 5)) return q;
  }
  throw new Error("Aucun emplacement praticable au phare.");
}
function device(key: string, label: string, kind: WarRtsMissionDeviceV239["kind"], p: WarRtsLevelPointV239, seconds: number): WarRtsMissionDeviceV239 {
  return { id: id(key), label, kind, ...p, radius: B.interactionRadius, phase: "idle", progress: 0, required: seconds, integrity: 1, maxIntegrity: 1, operatorIds: [], sourceId: SOURCE };
}
export function createWarRts25dV241(missionId: string, rules: Rules): WarRtsStateV241 {
  const s: WarRtsStateV241 = { ...createWarRts25dV240(missionId, rules), missionV241: null };
  if (missionId !== SOURCE) return s;
  const source = rules.entries.find(e => e.id === SOURCE && e.sheet === "Scénarios RTS"), map = rules.entries.find(e => e.id === "W3-MAP08" && e.sheet === "Cartes des escarmouches");
  if (!source || !map || source.fields.find(f => f.column === "C")?.value !== "W3-MAP08" || s.terrain.width !== 2160 || s.terrain.height !== 2160) throw new Error("Source RTS15/MAP08 incompatible.");
  const west = { x: 750, y: 760, width: 430, height: 330 }, east = { x: 1280, y: 760, width: 460, height: 420 };
  const bridge = { x: 1170, y: 860, width: 120, height: 80 }, shore = { x: 45, y: 45, width: 2070, height: 2070 };
  const ruin = rect("ruin", { x: 1545, y: 770, width: 65, height: 110 }, true), base = { ...s.tacticsV236.baseTerrain, hazards: [], covers: [{ x: 1120, y: 905, radius: 60 }, { x: 1460, y: 1000, radius: 65 }, { x: 1820, y: 1320, radius: 70 }] };
  const ground: WarRtsTerrainV234 = { ...base, obstacles: [...outside(2160, 2160, [shore], "water", "water"), rect("west-cliff", west, true), rect("east-cliff", east, true), rect("gorge-rock", { x: 930, y: 1240, width: 170, height: 130 }, true)] };
  const upper: WarRtsTerrainV234 = { ...base, obstacles: [...outside(2160, 2160, [west, east, bridge], "upper-edge"), ruin, rect("tower-base", { x: 1425, y: 860, width: 65, height: 75 }, true)] };
  replaceWarRtsBaseTerrainV236(s, ground);
  // The generic tactical planner is suspended by this contract, but its saved
  // last goals still have to be legal ground coordinates in the common reader.
  for (const plan of s.tacticsV236.enemyPlans) plan.goal = free(ground, plan.goal);
  const used: Point[] = [];
  for (const [i, u] of allies(s).entries()) { Object.assign(u, free(ground, { x: 300 + i * 36, y: 1500 }, used)); used.push(pt(u)); halt(u); }
  const foes = s.units.filter(u => u.side === "enemy"), elevated = foes.filter(u => ["W3-U13", "W3-U05"].includes(u.unitId));
  const levels: Record<string, Level> = Object.fromEntries(s.units.map(u => [u.id, elevated.includes(u) ? 1 : 0]));
  for (const [i, u] of elevated.entries()) { Object.assign(u, free(upper, [{ x: 1505, y: 920 }, { x: 1540, y: 1030 }, { x: 1470, y: 1090 }][i] ?? { x: 1600, y: 1000 }, used)); used.push(pt(u)); halt(u); }
  for (const [i, u] of foes.filter(u => !elevated.includes(u)).entries()) { Object.assign(u, free(ground, { x: 1810 + i * 55, y: 1290 }, used)); used.push(pt(u)); halt(u); }
  const runner = elevated.find(u => u.unitId === "W3-U05"); if (!runner || allies(s).length !== 4 || foes.length !== 5) throw new Error("Effectifs source RTS15 incompatibles.");
  const tower = device("tower", "Faux phare · console de la lentille", "signal", { x: 1395, y: 950, level: 1 }, B.disableSeconds);
  const observation = device("observation", "Observatoire du piton ouest", "observation", { x: 1135, y: 930, level: 1 }, B.observeSeconds);
  const returnBeacon = device("return-beacon", "Repère de retour sur la plage", "marker", { x: 490, y: 1440, level: 0 }, B.relightSeconds);
  const lens: WarRtsBeaconLensV241 = { id: id("lens"), label: "Lentille identifiée du faux phare", kind: "cargo", x: tower.x, y: tower.y, level: 1, status: "ground", placement: "mounted", carrierId: null, identified: false, sourceId: SOURCE, load: 1, eligibleRoleIds: [], destinationId: null, integrity: B.lensHp, maxIntegrity: B.lensHp };
  const magazines = Object.fromEntries(foes.filter(u => u.range > 70).map(u => [u.id, B.magazine]));
  s.missionV241 = {
    version: 241, mode: "physical", sourceId: SOURCE, sourceCells: [...source.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M", "N"].includes(f.column)).map(f => f.cell), ...map.fields.filter(f => ["F", "G", "H", "I", "J", "K", "L"].includes(f.column)).map(f => `W3-MAP08:${f.cell}`)],
    objects: [lens], devices: [tower, observation, returnBeacon], orders: [], extraction: { ...base.extraction, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    report: { result: "active", summary: "Reconnaître le faux feu, l'éteindre puis rallumer le repère du retour.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false },
    weather: { kind: "wind", phase: "clear", remaining: B.windClear, visionLimit: null, screens: [] }, routes: [], hazards: [], transports: [], groups: [],
    levels: [{ id: 0, label: "Plage et gorge", elevation: 0, walkableRects: [shore] }, { id: 1, label: "Pitons et passerelle", elevation: B.highElevation, walkableRects: [west, bridge, east] }],
    connections: [{ id: id("west-stairs"), label: "Escaliers du piton ouest", kind: "stairs", from: { x: 700, y: 1040, level: 0 }, to: { x: 795, y: 1015, level: 1 }, capacity: 1, permittedRoleIds: [], maxLoad: 3, phase: "secured", integrity: 1, maxIntegrity: 1, operatorIds: [], occupiedUnitIds: [], sabotageProgress: 0 },
      { id: id("east-stairs"), label: "Escaliers du phare", kind: "stairs", from: { x: 1795, y: 1130, level: 0 }, to: { x: 1680, y: 1110, level: 1 }, capacity: 1, permittedRoleIds: [], maxLoad: 3, phase: "secured", integrity: 1, maxIntegrity: 1, operatorIds: [], occupiedUnitIds: [], sabotageProgress: 0 }],
    unitLevels: levels, transits: [], boarding: null, tide: null, separated: null, prey: null, cargo: null,
    lens, tower, observation, returnBeacon, observed: false, observedAt: null, disabledAt: null, relitAt: null, signal: "false", towerState: "disputed",
    ammunition: { x: 1620, y: 1120, level: 1, initial: Object.keys(magazines).length * B.magazine + B.cacheRounds, cache: B.cacheRounds, magazines, spent: 0, reload: {} },
    retreat: "holding", retreatProgress: 0, retreatStartedAt: null, lensRunnerId: runner.id, escapedEnemyIds: [], enemyExit: { x: 2000, y: 1450 }, nextEnemyAt: 0,
    originalTerrain: ground, planeTerrains: { 0: ground, 1: upper },
  };
  sync(s); controls(s); s.explored = []; s.nextFogAt = 0;
  note(s, "Deux approches mènent au phare : reconnaître le piton, éteindre le faux feu puis rallumer le repère de la plage. La lentille et les munitions des gardes sont finies.");
  return s;
}
function clone(s: WarRtsStateV241): WarRtsStateV241 {
  const old = s.missionV241!;
  const m = structuredClone({ ...old, originalTerrain: undefined, planeTerrains: undefined }) as unknown as WarRtsBeaconMissionV241;
  m.originalTerrain = old.originalTerrain; m.planeTerrains = old.planeTerrains; m.objects = [m.lens]; m.devices = [m.tower, m.observation, m.returnBeacon];
  return { ...copyWarRtsStateV236(s), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: m };
}
function terrain(s: WarRtsStateV241, l: Level) { return l === 0 ? s.terrain : s.missionV241!.planeTerrains[l]; }
function near(s: WarRtsStateV241, u: WarRtsUnitV234, p: Point, l: Level, radius: number = B.interactionRadius) {
  return available(s, u) && level(s, u) === l && dist(u, p) <= radius && clearSegmentWarRts25dV234(terrain(s, l), u, p, 0, s.power);
}
function seen(s: WarRtsStateV241, u: WarRtsUnitV234, p: Point) { return available(s, u) && distanceWarRts25dV234(s, u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p); }
function contested(s: WarRtsStateV241, p: Point, l: Level, radius = 110) { return s.units.some(u => u.side === "enemy" && available(s, u) && level(s, u) === l && dist(u, p) < radius && sightWarRts25dV234(s, u, { ...p, level: l })); }
function route(s: WarRtsStateV241, u: WarRtsUnitV234, p: Point, attack = false) {
  const path = findPathWarRts25dV234(terrain(s, level(s, u)), u, p, u.radius, s.power); if (!path) return false;
  u.order = { kind: attack ? "attack-move" : "move", point: pt(p) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true;
}
const openTerrains = new WeakMap<WarRtsTerrainV234, WarRtsTerrainV234>();
function openTerrain(s: WarRtsStateV241) { let t = openTerrains.get(s.missionV241!.originalTerrain); if (!t) { t = { ...s.missionV241!.originalTerrain, obstacles: [] }; openTerrains.set(s.missionV241!.originalTerrain, t); } return t; }
function windBlocked(s: WarRtsStateV241, u: WarRtsUnitV234) {
  if (s.missionV241!.weather.phase !== "active" || u.range <= B.longAimDistance) return false;
  const target = u.order.kind === "attack" ? s.units.find(v => v.id === u.order.targetId && alive(v)) : s.units.filter(v => v.side !== u.side && alive(v) && seen(s, u, v)).sort((a, b) => distanceWarRts25dV234(s, u, a) - distanceWarRts25dV234(s, u, b))[0];
  return !target || distanceWarRts25dV234(s, u, target) > B.longAimDistance;
}
function controls(s: WarRtsStateV241) {
  const m = s.missionV241!, unitTerrain: Record<string, WarRtsTerrainV234> = {}, movementScale: Record<string, number> = {}, unitHeights: Record<string, number> = {};
  for (const u of s.units) {
    m.unitLevels[u.id] ??= 0; const t = transit(s, u.id);
    unitTerrain[u.id] = t ? openTerrain(s) : terrain(s, level(s, u));
    if (m.lens.carrierId === u.id) movementScale[u.id] = B.carryingSpeed;
    if (t) unitHeights[u.id] = (t.from.level + (t.to.level - t.from.level) * t.progress / t.required) * B.highElevation;
  }
  const transiting = m.transits.map(t => t.unitId), frozen = m.orders.filter(o => o.phase !== "approach" && o.operation !== "block").flatMap(o => o.unitIds);
  const passive = s.units.filter(u => windBlocked(s, u) || u.side === "enemy" && (m.ammunition.magazines[u.id] === 0 || m.ammunition.reload[u.id] !== undefined || u.id === m.lensRunnerId && ["packing", "withdrawing"].includes(m.retreat))).map(u => u.id);
  const solids = m.originalTerrain.obstacles.filter(o => o.opaque).map(o => ({ x: o.x, y: o.y, width: o.width, height: o.height, minHeight: 0, maxHeight: o.id.endsWith("cliff") ? B.highElevation - 10 : 120 }));
  solids.push(...m.planeTerrains[1].obstacles.filter(o => o.opaque).map(o => ({ x: o.x, y: o.y, width: o.width, height: o.height, minHeight: B.highElevation, maxHeight: B.highElevation + 100 })));
  s.scenarioControl = { managed: true, visionLimit: null, sightScreens: [], passiveUnitIds: [...new Set([...transiting, ...frozen, ...passive])], scriptedEnemyIds: s.units.filter(u => u.side === "enemy").map(u => u.id), movementScale, unitTerrain, unitLevels: m.unitLevels, levelHeights: { 0: 0, 1: B.highElevation }, unitHeights, suspendedUnitIds: transiting, visionDisabledUnitIds: transiting, sightVolumes: solids };
  for (const c of m.connections) c.occupiedUnitIds = m.transits.filter(t => t.connectionId === c.id && alive(s.units.find(u => u.id === t.unitId)!)).map(t => t.unitId);
}
function release(s: WarRtsStateV241, ids: Set<string>) {
  const m = s.missionV241!;
  m.orders = m.orders.map(o => ({ ...o, unitIds: o.unitIds.filter(uid => !ids.has(uid)), slots: Object.fromEntries(Object.entries(o.slots).filter(([uid]) => !ids.has(uid))) })).filter(o => o.unitIds.length);
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
}
function sync(s: WarRtsStateV241) {
  const m = s.missionV241!, e = m.extraction, lens = m.lens;
  const beat = s.time % (B.windClear + B.windWarning + B.windActive);
  m.weather.phase = beat < B.windClear ? "clear" : beat < B.windClear + B.windWarning ? "warning" : "active";
  m.weather.remaining = (m.weather.phase === "clear" ? B.windClear : m.weather.phase === "warning" ? B.windClear + B.windWarning : B.windClear + B.windWarning + B.windActive) - beat;
  for (const u of s.units) m.unitLevels[u.id] ??= 0;
  if (lens.carrierId) {
    const u = s.units.find(u => u.id === lens.carrierId)!;
    Object.assign(lens, pt(u), { level: level(s, u) });
    if (!alive(u)) { lens.carrierId = null; lens.placement = u.status === "evacuated" ? u.side === "ally" ? "recovered" : "escaped" : "ground"; lens.status = u.status === "evacuated" ? u.side === "ally" ? "extracted" : "lost" : "ground"; }
  }
  if (lens.placement !== "mounted" || m.tower.phase === "ready") m.signal = "off";
  lens.identified = m.observed;
  e.nominatedUnitIds = s.units.filter(u => u.side === "ally").map(u => u.id);
  e.extractedUnitIds = s.units.filter(u => u.side === "ally" && u.status === "evacuated").map(u => u.id);
  e.lostUnitIds = s.units.filter(u => u.side === "ally" && u.status === "down").map(u => u.id);
  e.leftBehindUnitIds = s.phase === "active" ? [] : allies(s).map(u => u.id);
  e.requestedUnitIds = e.requestedUnitIds.filter(uid => { const u = s.units.find(u => u.id === uid); return u && available(s, u); });
  m.escapedEnemyIds = s.units.filter(u => u.side === "enemy" && u.status === "evacuated").map(u => u.id);
  for (const uid of Object.keys(m.ammunition.reload)) { const u = s.units.find(u => u.id === uid); if (!u || !available(s, u) || level(s, u) !== 1 || dist(u, m.ammunition) > B.interactionRadius) delete m.ammunition.reload[uid]; }
  const towerContested = contested(s, m.tower, 1, 200), held = allies(s).some(u => near(s, u, m.tower, 1, 130));
  m.towerState = lens.placement === "destroyed" ? "damaged" : towerContested ? "disputed" : held && m.signal === "off" ? "available" : "abandoned";
  m.report = { result: s.phase, summary: s.phase === "active" ? m.signal === "false" ? "Le faux feu reste actif." : "Faux feu éteint ; repère et retour physique restent à assurer." : s.phase === "victory" ? "Faux feu éteint, repère allumé, survivants réellement revenus." : s.phase === "retreat" ? "Repli partiel enregistré depuis les positions réelles." : "Aucun survivant disponible ; objets et pertes restent localisés.", extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: lens.placement === "recovered" ? [lens.id] : [], campaignApplied: false };
  for (const d of m.devices) d.operatorIds = m.orders.filter(o => o.targetId === d.id && o.phase !== "approach").flatMap(o => o.unitIds);
}
type Action = { id: string; targetId: string; label: string; operation: WarRtsBeaconOrderV241["operation"] | "shoot"; point: WarRtsLevelPointV239; roles: string[]; count: number; seconds: number; connectionId?: string };
function specs(s: WarRtsStateV241): Action[] {
  const m = s.missionV241!;
  const out: Action[] = [
    { id: id("observe"), targetId: m.observation.id, label: "Reconnaître le faux signal depuis le piton", operation: "observe", point: m.observation, roles: ["W3-U02", "W3-U05", "W3-U01"], count: 1, seconds: B.observeSeconds },
    { id: id("disable"), targetId: m.tower.id, label: "Couper le signal en préservant la tour", operation: "disable", point: m.tower, roles: ["W3-U05", "W3-U20"], count: 1, seconds: B.disableSeconds },
    { id: id("shoot"), targetId: m.tower.id, label: "Tirer sur l’optique depuis la position actuelle", operation: "shoot", point: m.tower, roles: [], count: 1, seconds: 0 },
    { id: id("pickup"), targetId: m.lens.placement === "mounted" ? m.tower.id : m.lens.id, label: "Récupérer la lentille identifiée", operation: "pickup", point: m.lens, roles: [], count: 1, seconds: B.pickupSeconds },
    { id: id("relight"), targetId: m.returnBeacon.id, label: "Rallumer le repère du retour", operation: "relight", point: m.returnBeacon, roles: ["W3-U02", "W3-U05", "W3-U20"], count: 1, seconds: B.relightSeconds },
    { id: id("block"), targetId: id("escape-route"), label: "Tenir l’approche du repli adverse", operation: "block", point: { x: 1850, y: 1430, level: 0 }, roles: [], count: 100, seconds: 0 },
  ];
  for (const c of m.connections) for (const reverse of [false, true]) out.push({ id: `${c.id}-${reverse ? "down" : "up"}`, targetId: c.id, label: `${reverse ? "Descendre" : "Monter"} · ${c.label}`, operation: "cross", point: reverse ? c.to : c.from, roles: [], count: 100, seconds: B.transitSeconds, connectionId: c.id });
  return out;
}
function selected(s: WarRtsStateV241, a: Action, ids: readonly string[]) { return s.units.filter(u => u.side === "ally" && available(s, u) && ids.includes(u.id) && level(s, u) === a.point.level && (!a.roles.length || a.roles.includes(u.unitId))).slice(0, a.count); }
function reason(s: WarRtsStateV241, a: Action, ids: readonly string[]) {
  const m = s.missionV241!, units = selected(s, a, ids);
  if (s.phase !== "active") return "Mandat terminé";
  if (m.orders.some(o => o.actionId === a.id)) return "Cette opération est déjà engagée";
  if (!units.length) return a.roles.length ? `Sélectionnez ${a.roles.map(r => r.replace("W3-", "")).join(" ou ")} au bon étage` : "Sélectionnez des personnes disponibles au bon étage";
  if (a.operation === "observe" && m.observed) return "Signal déjà reconnu";
  if (a.operation === "disable" && (!m.observed || m.lens.placement !== "mounted" || m.signal === "off")) return !m.observed ? "Reconnaissez d’abord le signal depuis le piton" : "Le faux signal est déjà éteint ou sa lentille déplacée";
  if (a.operation === "relight" && (m.signal !== "off" || m.returnBeacon.phase === "ready")) return m.signal !== "off" ? "Éteignez le faux feu avant d’allumer le repère" : "Repère déjà allumé";
  if (a.operation === "pickup" && (!m.observed || !["ground", "mounted"].includes(m.lens.placement) || m.lens.placement === "mounted" && m.signal === "false")) return "La lentille doit être identifiée et accessible, hors émission";
  if (a.operation === "pickup" && units.some(u => (s.logisticsV235.carriedRav[u.id] ?? 0) > 0 || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id))) return "Libérez les mains du porteur";
  if (["observe", "disable", "relight"].includes(a.operation) && units.some(u => m.lens.carrierId === u.id)) return "Posez la lentille avant l’intervention";
  if (a.operation === "shoot") {
    if (!m.observed || m.lens.placement !== "mounted" || m.lens.integrity <= 0) return "L’optique montée doit être identifiée et intacte";
    const u = units[0];
    if (u.range <= 70 || u.cooldown > 0 || s.ravRemaining < .2) return "Tireur prêt et 0,2 RAV requis";
    if (!seen(s, u, m.tower) || distanceWarRts25dV234(s, u, m.tower) > u.range) return "Rejoignez une position de tir avec une ligne de vue réelle";
    if (m.weather.phase === "active" && distanceWarRts25dV234(s, u, m.tower) > B.longAimDistance) return "La rafale interrompt cette visée longue";
  }
  return "";
}
function stopPeople(s: WarRtsStateV241, ids: string[]) {
  const r = commandWarRts25dV236(s, { kind: "hold", unitIds: ids });
  const next = r.accepted ? { ...r.state, missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: s.missionV241 } : s;
  release(next, new Set(ids)); return next;
}
export function commandWarRts25dV241(current: WarRtsStateV241, command: WarRtsCommandV241): WarRtsUpdateV241 {
  if (!current.missionV241) { const r = commandWarRts25dV240(current, command); return { ...r, state: { ...r.state, missionV241: null } }; }
  const fail = (message: string): WarRtsUpdateV241 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (command.kind === "mission-action") {
    const a = specs(current).find(v => v.id === command.actionId); if (!a || !Array.isArray(command.unitIds)) return fail("Action du phare inconnue.");
    const why = reason(current, a, command.unitIds); if (why) return fail(why);
    let s = clone(current), m = s.missionV241!; const chosenIds = selected(s, a, command.unitIds).map(u => u.id);
    if (a.operation === "shoot") {
      const u = s.units.find(u => u.id === chosenIds[0])!;
      s.ravRemaining = Math.round((s.ravRemaining - .2) * 1000) / 1000; s.logisticsV235.ammunitionSpent = Math.round((s.logisticsV235.ammunitionSpent + .2) * 1000) / 1000;
      u.cooldown = 1.45; u.facing = Math.atan2(m.tower.y - u.y, m.tower.x - u.x); m.lens.integrity = Math.max(0, m.lens.integrity - u.attack);
      s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(u), level: level(s, u), toX: m.tower.x, toY: m.tower.y, side: "ally", sourceId: u.id, targetId: m.tower.id, life: .22 }, { id: s.nextEffect++, kind: "impact", ...pt(m.tower), level: m.tower.level, side: "enemy", sourceId: u.id, targetId: m.tower.id, life: .22 });
      if (!m.lens.integrity) { m.lens.placement = "destroyed"; m.lens.status = "destroyed"; m.tower.phase = "damaged"; m.signal = "off"; m.disabledAt ??= s.time; release(s, new Set(m.orders.filter(o => o.operation === "disable").flatMap(o => o.unitIds))); }
      note(s, m.lens.integrity ? "Impact réel sur l’optique ; cadence et ravitaillement consommés." : "L’optique est détruite. Le faux signal cesse ; la tour restera endommagée.");
    } else {
      s = stopPeople(s, chosenIds); m = s.missionV241!; const slots: Record<string, Point> = {}, used: Point[] = [];
      for (const uid of chosenIds) { const u = s.units.find(u => u.id === uid)!, p = free(terrain(s, a.point.level), a.point, used, u.radius); if (dist(p, a.point) > B.interactionRadius + 80 || !route(s, u, p)) return fail("Aucun accès praticable à ce poste depuis cet étage."); slots[uid] = p; used.push(p); }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: a.point.level, unitIds: chosenIds, phase: "approach", progress: a.operation === "observe" ? m.observation.progress : a.operation === "disable" ? m.tower.progress : a.operation === "relight" ? m.returnBeacon.progress : 0, required: a.seconds, slots });
      note(s, `${a.label} : déplacement puis intervention physique.`);
    }
    sync(s); controls(s); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-drop") {
    const old = current.missionV241.lens, u = current.units.find(u => u.id === old.carrierId);
    if (command.objectId !== old.id || old.placement !== "carried" || !u || u.side !== "ally" || !available(current, u)) return fail("Aucune lentille portée disponible à déposer.");
    const s = clone(current), lens = s.missionV241!.lens; Object.assign(lens, pt(u), { level: level(s, u), placement: "ground", status: "ground", carrierId: null });
    sync(s); controls(s); note(s, "Lentille déposée à la position et à l’étage réels du porteur."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length) return fail("Sélectionnez les personnes à ramener.");
    let s = clone(current); const people = s.units.filter(u => command.unitIds.includes(u.id) && u.side === "ally" && available(s, u) && level(s, u) === 0);
    if (people.length !== new Set(command.unitIds).size) return fail("Descendez les escaliers avant de rejoindre la plage du retour.");
    s = stopPeople(s, people.map(u => u.id)); const used: Point[] = [];
    for (const old of people) { const u = s.units.find(u => u.id === old.id)!, p = free(s.terrain, s.missionV241!.extraction, used, u.radius); if (dist(p, s.missionV241!.extraction) > B.exitRadius || !route(s, u, p)) return fail("La route de retour n’est pas praticable."); used.push(p); }
    s.missionV241!.extraction.requestedUnitIds.push(...people.map(u => u.id)); sync(s); controls(s); note(s, "Retour nominatif en marche vers la plage."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV241(current)) return fail("Une personne doit atteindre la plage pour clore un repli.");
    const s = clone(current); for (const u of allies(s)) if (near(s, u, s.missionV241!.extraction, 0, B.exitRadius) && !contested(s, s.missionV241!.extraction, 0)) evacuate(s, u);
    finish(s, "retreat"); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier du phare et ses accès physiques.");
  if ("unitIds" in command) {
    if (!Array.isArray(command.unitIds)) return fail("Sélection invalide.");
    const people = current.units.filter(u => command.unitIds.includes(u.id));
    if (!people.length || people.length !== new Set(command.unitIds).size || people.some(u => u.side !== "ally" || !available(current, u))) return fail("Personne indisponible ou en transition d’étage.");
    if ("point" in command && people.some(u => command.point.level !== undefined && command.point.level !== level(current, u) || !canStandWarRts25dV234(terrain(current, level(current, u)), command.point, u.radius, true))) return fail("Destination hors du plan de marche ; empruntez les escaliers indiqués.");
    if (["haul-rav", "recover-drop", "build-medical", "heal-post", "build-structure", "resume-build"].includes(command.kind) && people.some(u => level(current, u) !== 0 || current.missionV241!.lens.carrierId === u.id)) return fail("Ces travaux demandent les mains libres sur le plan de la plage.");
    if ("queued" in command && command.queued && current.missionV241.orders.some(o => o.unitIds.some(uid => command.unitIds.includes(uid)))) return fail("Terminez ou annulez l’intervention avant une chaîne d’ordres.");
  }
  const r = commandWarRts25dV236(current, command); if (!r.accepted) return fail(r.message);
  const s = clone({ ...r.state, missionV237: current.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: current.missionV241 });
  if ("unitIds" in command && !("queued" in command && command.queued)) release(s, new Set(command.unitIds));
  sync(s); controls(s); return { ...r, state: s };
}
function beginTransit(s: WarRtsStateV241, u: WarRtsUnitV234, connectionId: string, reverse: boolean) {
  const m = s.missionV241!, c = m.connections.find(c => c.id === connectionId)!, from = reverse ? c.to : c.from, to = reverse ? c.from : c.to;
  if (!near(s, u, from, from.level, B.interactionRadius + 35) || m.transits.some(t => t.connectionId === c.id && alive(s.units.find(v => v.id === t.unitId)!))) return false;
  const end = free(terrain(s, to.level), to, s.units.filter(v => v.id !== u.id && alive(v) && level(s, v) === to.level && !transit(s, v.id)), u.radius);
  if (dist(end, to) > 80) return false;
  m.transits.push({ unitId: u.id, connectionId, kind: "connection", from: { ...pt(u), level: from.level }, to: { ...end, level: to.level }, progress: 0, required: B.transitSeconds }); halt(u); return true;
}
function processTransits(s: WarRtsStateV241, dt: number) {
  const m = s.missionV241!;
  for (const t of [...m.transits]) {
    const u = s.units.find(u => u.id === t.unitId)!; if (!alive(u)) continue;
    t.progress = Math.min(t.required, t.progress + dt); const f = t.progress / t.required;
    Object.assign(u, { x: t.from.x + (t.to.x - t.from.x) * f, y: t.from.y + (t.to.y - t.from.y) * f });
    if (t.progress + 1e-8 >= t.required) { Object.assign(u, pt(t.to)); m.unitLevels[u.id] = t.to.level; m.transits = m.transits.filter(v => v !== t); halt(u); }
  }
}
function processOrders(s: WarRtsStateV241, dt: number) {
  const m = s.missionV241!;
  for (const o of [...m.orders]) {
    o.unitIds = o.unitIds.filter(uid => { const u = s.units.find(u => u.id === uid)!; return alive(u); });
    o.slots = Object.fromEntries(Object.entries(o.slots).filter(([uid]) => o.unitIds.includes(uid)));
    if (!o.unitIds.length) { m.orders = m.orders.filter(v => v !== o); continue; }
    const a = specs(s).find(a => a.id === o.actionId)!;
    if (o.operation === "cross") {
      for (const uid of [...o.unitIds]) {
        const u = s.units.find(u => u.id === uid)!;
        if (level(s, u) !== o.level && !transit(s, uid)) { o.unitIds = o.unitIds.filter(v => v !== uid); delete o.slots[uid]; continue; }
        if (transit(s, uid)) continue;
        if (!beginTransit(s, u, a.connectionId!, o.level === 1) && !u.path.length) route(s, u, o.slots[uid]);
      }
      if (!o.unitIds.length) m.orders = m.orders.filter(v => v !== o);
      continue;
    }
    const people = o.unitIds.map(uid => s.units.find(u => u.id === uid)!);
    if (people.some(u => !near(s, u, a.point, a.point.level, o.operation === "block" ? 110 : B.interactionRadius))) { for (const u of people) if (!u.path.length && available(s, u)) route(s, u, o.slots[u.id]); continue; }
    for (const u of people) halt(u);
    if (o.operation === "block") { o.phase = "maintain"; continue; }
    if (contested(s, a.point, a.point.level)) { o.phase = "approach"; continue; }
    if (o.operation === "observe" && !people.some(u => seen(s, u, m.tower))) continue;
    if (o.operation === "disable" && (m.signal === "off" || m.lens.placement !== "mounted")) { m.orders = m.orders.filter(v => v !== o); continue; }
    if (o.operation === "pickup" && !["mounted", "ground"].includes(m.lens.placement)) { m.orders = m.orders.filter(v => v !== o); continue; }
    o.phase = "working"; o.progress = Math.min(o.required, o.progress + dt);
    const d = o.operation === "observe" ? m.observation : o.operation === "disable" ? m.tower : o.operation === "relight" ? m.returnBeacon : null;
    if (d) { d.progress = o.progress; d.phase = "working"; }
    if (o.progress + 1e-8 < o.required) continue;
    o.progress = o.required;
    if (o.operation === "observe") { m.observed = true; m.observedAt = s.time; m.observation.phase = "ready"; m.observation.progress = B.observeSeconds; note(s, "Faux signal reconnu depuis le piton ; la tour et sa lentille sont identifiées."); }
    if (o.operation === "disable") { m.signal = "off"; m.disabledAt ??= s.time; m.tower.phase = "ready"; m.tower.progress = B.disableSeconds; note(s, "Signal coupé sur sa console ; la tour et la lentille restent intactes."); }
    if (o.operation === "relight") { m.returnBeacon.phase = "ready"; m.returnBeacon.progress = B.relightSeconds; m.relitAt = s.time; note(s, "Le repère de la plage est allumé par l’équipe présente. Le retour reste à effectuer."); }
    if (o.operation === "pickup") Object.assign(m.lens, pt(people[0]), { placement: "carried", status: "carried", carrierId: people[0].id, level: level(s, people[0]) });
    m.orders = m.orders.filter(v => v !== o);
  }
}
function steerAcross(s: WarRtsStateV241, u: WarRtsUnitV234, goal: Point, targetLevel: Level) {
  if (!available(s, u)) return;
  if (level(s, u) === targetLevel) { if (!u.path.length || !u.order.point || dist(u.order.point, goal) > 30) route(s, u, free(terrain(s, targetLevel), goal, [], u.radius)); return; }
  const c = s.missionV241!.connections.slice().sort((a, b) => dist(u, level(s, u) ? a.to : a.from) + dist(goal, targetLevel ? a.to : a.from) - dist(u, level(s, u) ? b.to : b.from) - dist(goal, targetLevel ? b.to : b.from))[0];
  const p = level(s, u) ? c.to : c.from;
  if (!beginTransit(s, u, c.id, level(s, u) === 1) && (!u.path.length || !u.order.point || dist(u.order.point, p) > 30)) route(s, u, p);
}
function enemyContract(s: WarRtsStateV241, dt: number) {
  const m = s.missionV241!, foes = s.units.filter(u => u.side === "enemy" && alive(u)), runner = s.units.find(u => u.id === m.lensRunnerId)!;
  for (const u of foes) if (m.ammunition.magazines[u.id] === 0 && available(s, u) && u.id !== m.lens.carrierId) {
    if (m.ammunition.cache > 0 && near(s, u, m.ammunition, 1)) {
      halt(u); m.ammunition.reload[u.id] = (m.ammunition.reload[u.id] ?? 0) + dt;
      if (m.ammunition.reload[u.id] + 1e-8 >= B.reloadSeconds) { const rounds = Math.min(B.magazine, m.ammunition.cache); m.ammunition.magazines[u.id] += rounds; m.ammunition.cache -= rounds; delete m.ammunition.reload[u.id]; }
    } else delete m.ammunition.reload[u.id];
  }
  const exitThreat = foes.some(u => allies(s).some(a => seen(s, u, a) && (dist(a, m.connections[1].from) < 280 || dist(a, m.ammunition) < 190)));
  const stockEmpty = m.ammunition.cache === 0 && Object.values(m.ammunition.magazines).every(n => n === 0);
  if (m.retreat === "holding" && m.signal === "false" && m.lens.placement === "mounted" && alive(runner) && (exitThreat || stockEmpty)) {
    m.retreat = "packing"; m.retreatStartedAt = s.time; m.retreatProgress = 0;
    if (seen(s, runner, m.tower) && warRtsVisiblePointV241(s, runner, level(s, runner))) note(s, "Un garde quitte sa position pour retirer la lentille avant le repli.");
  }
  if (m.retreat === "packing") {
    if (!alive(runner) || m.lens.placement !== "mounted" || m.signal === "off") { m.retreat = "holding"; m.retreatProgress = 0; }
    else if (near(s, runner, m.tower, 1)) {
      halt(runner); m.retreatProgress = Math.min(B.packSeconds, m.retreatProgress + dt);
      if (m.retreatProgress + 1e-8 >= B.packSeconds) { m.retreatProgress = B.packSeconds; Object.assign(m.lens, pt(runner), { placement: "carried", status: "carried", carrierId: runner.id, level: level(s, runner) }); m.retreat = "withdrawing"; m.signal = "off"; m.disabledAt ??= s.time; }
    }
  }
  if (m.retreat === "withdrawing" && !alive(runner)) m.retreat = runner.status === "evacuated" ? "gone" : "holding";
  for (const u of foes) if (["withdrawing", "gone"].includes(m.retreat) && available(s, u) && level(s, u) === 0 && dist(u, m.enemyExit) < 45) { u.status = "evacuated"; halt(u); }
  if (m.retreat === "withdrawing" && runner.status === "evacuated") m.retreat = "gone";
  if (s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .7;
  for (const u of foes) {
    if (!available(s, u)) continue;
    if (m.retreat === "packing" && u.id === runner.id) { if (!near(s, u, m.tower, 1)) steerAcross(s, u, m.tower, 1); continue; }
    if (["withdrawing", "gone"].includes(m.retreat)) { steerAcross(s, u, m.enemyExit, 0); continue; }
    if (m.ammunition.magazines[u.id] === 0) { if (m.ammunition.cache > 0) steerAcross(s, u, m.ammunition, 1); else halt(u); continue; }
    const contacts = allies(s).filter(a => seen(s, u, a)).sort((a, b) => dist(u, a) - dist(u, b));
    if (contacts.length && (level(s, contacts[0]) === level(s, u) || distanceWarRts25dV234(s, u, contacts[0]) <= u.range)) {
      const target = contacts[0];
      // This contract owns guard decisions. A current, actually seen target
      // is an explicit attack order, so the generic scenario's old home leash
      // cannot silently make the relocated source guard unable to defend.
      if (u.order.kind !== "attack" || u.order.targetId !== target.id) { u.order = { kind: "attack", targetId: target.id, point: pt(target) }; u.path = []; u.queue = []; u.repathAt = 0; }
    } else if (u.order.kind === "attack" || u.order.kind === "attack-move") halt(u);
  }
}
function evacuate(s: WarRtsStateV241, u: WarRtsUnitV234) { u.status = "evacuated"; halt(u); release(s, new Set([u.id])); }
function success(s: WarRtsStateV241) { return s.missionV241!.observed && s.missionV241!.signal === "off" && s.missionV241!.returnBeacon.phase === "ready"; }
function finish(s: WarRtsStateV241, result: "victory" | "retreat" | "defeat") {
  s.phase = result; s.missionV241!.orders = []; s.missionV241!.extraction.requestedUnitIds = []; for (const u of s.units) halt(u);
  settleWarRtsStateV236(s); sync(s); controls(s); note(s, s.missionV241!.report.summary);
}
function extraction(s: WarRtsStateV241) {
  const m = s.missionV241!;
  for (const uid of [...m.extraction.requestedUnitIds]) { const u = s.units.find(u => u.id === uid)!; if (near(s, u, m.extraction, 0, B.exitRadius) && !contested(s, m.extraction, 0)) evacuate(s, u); }
  if (!allies(s).length) finish(s, s.units.some(u => u.side === "ally" && u.status === "evacuated") ? success(s) ? "victory" : "retreat" : "defeat");
}
export function stepWarRts25dV241(current: WarRtsStateV241, seconds: number): WarRtsStateV241 {
  if (!current.missionV241) return { ...stepWarRts25dV240(current, seconds), missionV241: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current); const duration = Math.min(.25, seconds), ticks = Math.ceil(duration * 30), dt = duration / ticks;
  for (let i = 0; i < ticks && s.phase === "active"; i++) {
    sync(s); controls(s); const firstEffect = s.nextEffect;
    s = { ...stepWarRts25dV236(s, dt), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: s.missionV241 };
    const m = s.missionV241!;
    for (const effect of s.effects.filter(e => e.id >= firstEffect && e.kind === "shot" && e.side === "enemy" && e.sourceId)) if (m.ammunition.magazines[effect.sourceId!] !== undefined) { m.ammunition.magazines[effect.sourceId!] = Math.max(0, m.ammunition.magazines[effect.sourceId!] - 1); m.ammunition.spent++; }
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
    sync(s); controls(s); processTransits(s, dt); processOrders(s, dt); enemyContract(s, dt); settleWarRtsStateV236(s);
    sync(s); extraction(s); sync(s); controls(s);
  }
  return s;
}
export function warRtsUnitLevelV241(s: WarRtsStateV241, unit: WarRtsUnitV234 | string): Level { return s.missionV241 ? level(s, unit) : warRtsUnitLevelV240(s, unit); }
export function warRtsUnitStateV241(s: WarRtsStateV241, unit: WarRtsUnitV234 | string): ReturnType<typeof warRtsUnitStateV240> {
  if (!s.missionV241) return warRtsUnitStateV240(s, unit); const u = typeof unit === "string" ? s.units.find(u => u.id === unit) : unit;
  return !u || u.status === "down" ? "down" : u.status === "evacuated" ? "evacuated" : transit(s, u.id) ? "transiting" : "available";
}
export function warRtsUnitAvailableV241(s: WarRtsStateV241, unit: WarRtsUnitV234 | string) { return warRtsUnitStateV241(s, unit) === "available"; }
export function warRtsPointElevationV241(s: WarRtsStateV241, p: Point, options: { unitId?: string; level?: number } = {}) {
  if (!s.missionV241) return warRtsPointElevationV240(s, p, options);
  let uid = options.unitId ?? ("id" in p ? String(p.id) : "");
  if (uid === s.missionV241.lens.id) uid = s.missionV241.lens.carrierId ?? s.missionV241.transits.find(t => s.units.find(u => u.id === t.unitId)?.status === "down" && dist(s.units.find(u => u.id === t.unitId)!, p) < 1e-5)?.unitId ?? uid;
  const t = transit(s, uid);
  return elevationWarRts25dV234(s.terrain, p) + (t ? t.from.level + (t.to.level - t.from.level) * t.progress / t.required : options.level ?? s.missionV241.unitLevels[uid] ?? p.level ?? 0) * B.highElevation;
}
export function warRtsVisiblePointV241(s: WarRtsStateV241, p: Point, atLevel = p.level ?? 0) { return s.missionV241 ? visiblePointWarRts25dV234(s, { ...p, level: atLevel }) : warRtsVisiblePointV240(s, p, atLevel); }
export function warRtsMissionSignalActiveV241(s: WarRtsStateV241, targetId: string) { return !s.missionV241 ? warRtsMissionSignalActiveV240(s, targetId) : targetId === s.missionV241.tower.id ? s.missionV241.signal === "false" : targetId === s.missionV241.returnBeacon.id && s.missionV241.returnBeacon.phase === "ready"; }
export function warRtsMissionContractV241(s: WarRtsStateV241): WarRtsCommonMissionV241 {
  if (!s.missionV241) return { ...warRtsMissionContractV240(s), beacon: null };
  const m = s.missionV241!, knownEnemies = new Set(visibleWarRts25dEnemiesV234(s).map(u => u.id));
  const visibleLens = m.observed && (m.lens.placement === "mounted" || m.lens.placement === "destroyed" || m.lens.placement === "recovered" || m.lens.carrierId && s.units.find(u => u.id === m.lens.carrierId)?.side === "ally" || warRtsVisiblePointV241(s, m.lens, m.lens.level));
  const ammoVisible = warRtsVisiblePointV241(s, m.ammunition, 1);
  return { version: 241, mode: "physical", sourceId: m.sourceId, sourceCells: [...m.sourceCells],
    objects: visibleLens ? [{ ...m.lens }] : [], devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })), orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: { ...o.slots } })),
    extraction: m.extraction, weather: m.weather, report: m.report, routes: [], hazards: [], transports: [], groups: [], levels: m.levels, connections: m.connections.map(c => ({ ...c, occupiedUnitIds: c.occupiedUnitIds.filter(uid => s.units.find(u => u.id === uid)?.side === "ally" || knownEnemies.has(uid)) })), unitLevels: m.unitLevels, transits: m.transits.filter(t => s.units.find(u => u.id === t.unitId)?.side === "ally" || knownEnemies.has(t.unitId)), boarding: null, tide: null, separated: null, prey: null, cargo: null,
    beacon: { tower: m.tower, lens: visibleLens ? { ...m.lens } : null, observed: m.observed, signal: m.signal, towerState: m.towerState, returnBeacon: m.returnBeacon, ammunition: { visible: ammoVisible, cache: ammoVisible ? m.ammunition.cache : null, spent: ammoVisible ? m.ammunition.spent : null, total: ammoVisible ? m.ammunition.initial : null, ...pt(m.ammunition), level: 1 }, retreat: m.retreat === "holding" || visibleLens ? m.retreat : "holding" },
  };
}
export function warRtsMissionActionsV241(s: WarRtsStateV241, selectedIds: readonly string[] = []): WarRtsMissionActionV241[] {
  if (!s.missionV241) return warRtsMissionActionsV240(s, selectedIds);
  return specs(s).filter(a => a.operation !== "pickup" || warRtsMissionContractV241(s).beacon!.lens !== null).map(a => { const why = reason(s, a, selectedIds); return { id: a.id, targetId: a.targetId, label: a.label, enabled: !why, reason: why || (a.operation === "shoot" ? "Tir réel : portée, ligne de vue, vent, cadence et munitions" : "Trajet et intervention physiques sur cet étage"), requiredSeconds: a.seconds, costRav: a.operation === "shoot" ? .2 : 0 }; });
}
export function warRtsMissionTargetsV241(s: WarRtsStateV241): WarRtsMissionTargetV241[] {
  if (!s.missionV241) return warRtsMissionTargetsV240(s);
  const m = s.missionV241!, presentation = warRtsMissionContractV241(s).beacon!, out: WarRtsMissionTargetV241[] = [];
  const add = (t: WarRtsMissionTargetV241) => out.push({ ...t, elevation: warRtsPointElevationV241(s, t) });
  add({ id: m.observation.id, label: m.observation.label, ...pt(m.observation), level: 1, kind: "device", known: true, sourceId: SOURCE, status: m.observed ? "Faux signal reconnu" : "Une observation actuelle depuis le piton est nécessaire", progress: m.observation.progress, required: B.observeSeconds });
  add({ id: m.tower.id, label: m.tower.label, ...pt(m.tower), level: 1, kind: "device", known: true, sourceId: SOURCE, status: `${m.signal === "false" ? "Faux feu actif" : "Faux feu éteint"} · ${{ available: "disponible", damaged: "endommagée", disputed: "disputée", abandoned: "abandonnée" }[m.towerState]}`, progress: m.tower.progress, required: B.disableSeconds, visualId: m.lens.placement === "destroyed" ? "mission-beacon-tower-damaged" : m.lens.placement !== "mounted" ? "mission-beacon-tower-empty" : m.signal === "false" ? "mission-beacon-tower-active" : "mission-beacon-tower-off" });
  if (presentation.lens && m.lens.placement !== "mounted") add({ id: m.lens.id, label: m.lens.label, ...pt(m.lens), level: m.lens.level, kind: "object", known: true, sourceId: SOURCE, carrierId: m.lens.carrierId, status: { mounted: "Montée dans le phare", ground: "Au sol", carried: "Portée physiquement", escaped: "Partie avec le garde", recovered: "Ramenée", destroyed: "Optique détruite" }[m.lens.placement], visualId: "mission-beacon-lens" });
  add({ id: m.returnBeacon.id, label: m.returnBeacon.label, ...pt(m.returnBeacon), level: 0, kind: "device", known: true, sourceId: SOURCE, status: m.returnBeacon.phase === "ready" ? "Repère allumé" : "À rallumer sur place après extinction du faux feu", progress: m.returnBeacon.progress, required: B.relightSeconds, visualId: "mission-portable-beacon" });
  if (presentation.ammunition.visible) add({ id: id("ammunition"), label: "Réserve de munitions des gardes", ...pt(m.ammunition), level: 1, kind: "device", known: true, sourceId: SOURCE, status: `${m.ammunition.cache} projectile(s) dans la réserve ; ${m.ammunition.spent} tir(s) consommés`, progress: m.ammunition.cache, required: B.cacheRounds, visualId: "mission-cargo-crate-ground" });
  add({ id: id("escape-route"), label: "Approche du repli adverse", x: 1850, y: 1430, level: 0, kind: "route", known: true, sourceId: SOURCE, status: "Un groupe visible ici peut provoquer le repli du garde avec la lentille" });
  for (const c of m.connections) add({ id: c.id, label: c.label, ...pt(c.from), level: c.from.level, kind: "connection", known: true, sourceId: SOURCE, status: "Un passage physique à la fois ; commandes Monter / Descendre" });
  add({ id: id("extraction"), label: "Plage du retour", ...pt(m.extraction), level: 0, kind: "extraction", known: true, sourceId: SOURCE, status: `${m.extraction.extractedUnitIds.length}/${m.extraction.nominatedUnitIds.length} personne(s) revenues`, radius: B.exitRadius });
  return out;
}
export function warRtsMissionObjectivesV241(s: WarRtsStateV241): WarRtsMissionObjectiveV241[] {
  if (!s.missionV241) return warRtsMissionObjectivesV240(s); const m = s.missionV241!;
  const make = (key: string, title: string, progress: number, required: number, status: string, targetId: string): WarRtsMissionObjectiveV241 => ({ id: id(key), title, progress, required, completed: progress >= required, status, targetId });
  return [make("objective-observe", "Reconnaître le faux signal depuis le piton", m.observation.progress, B.observeSeconds, "U02, U05 ou U01 présents à l’observatoire", m.observation.id),
    make("objective-signal", "Éteindre le faux feu et conserver l’état de la tour", m.signal === "off" ? 1 : 0, 1, "Prise intacte, optique neutralisée ou lentille retirée ont des conséquences distinctes", m.tower.id),
    make("objective-return", "Rallumer le repère de la plage", m.returnBeacon.progress, B.relightSeconds, "Intervention réelle après extinction du faux signal", m.returnBeacon.id),
    make("objective-people", "Ramener les survivants par les escaliers et la plage", m.extraction.extractedUnitIds.length, m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, `${m.extraction.lostUnitIds.length} perte(s) enregistrée(s) ; la lentille ne revient que si elle est portée`, id("extraction"))];
}
export function warRtsMissionExitV241(s: WarRtsStateV241, uid: string): (Point & { radius: number }) | null {
  if (!s.missionV241) return warRtsMissionExitV240(s, uid); const u = s.units.find(u => u.id === uid); return u && u.side === "ally" && available(s, u) && level(s, u) === 0 ? { ...pt(s.missionV241.extraction), radius: B.exitRadius } : null;
}
export function warRtsMissionCanRetreatV241(s: WarRtsStateV241) { if (!s.missionV241) return warRtsMissionCanRetreatV240(s); const e = s.missionV241.extraction; return s.phase === "active" && (e.extractedUnitIds.length > 0 || !contested(s, e, 0) && allies(s).some(u => near(s, u, e, 0, B.exitRadius))); }

export function serializeWarRts25dV241(s: WarRtsStateV241): string {
  const m = s.missionV241;
  if (!m) return JSON.stringify({ version: 241, field: JSON.parse(serializeWarRts25dV240(s)), missionV241: null });
  return JSON.stringify({ version: 241, field: JSON.parse(serializeWarRts25dV236(s)), missionV241: {
    version: 241, sourceId: SOURCE, unitLevels: m.unitLevels,
    lens: { x: m.lens.x, y: m.lens.y, level: m.lens.level, placement: m.lens.placement, status: m.lens.status, carrierId: m.lens.carrierId, integrity: m.lens.integrity },
    devices: m.devices.map(d => ({ id: d.id, phase: d.phase, progress: d.progress })),
    observed: m.observed, observedAt: m.observedAt, signal: m.signal, disabledAt: m.disabledAt, relitAt: m.relitAt,
    ammunition: { cache: m.ammunition.cache, magazines: m.ammunition.magazines, spent: m.ammunition.spent, reload: m.ammunition.reload },
    retreat: m.retreat, retreatProgress: m.retreatProgress, retreatStartedAt: m.retreatStartedAt, nextEnemyAt: m.nextEnemyAt,
    orders: m.orders, transits: m.transits,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const list = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length && new Set(v).size === v.length && v.every(uid => typeof uid === "string" && allowed.includes(uid));
function inherited(s: WarRtsStateV240): WarRtsStateV241 { if (s.mission.id === SOURCE) s.missionV237.mode = "legacy"; return { ...s, missionV241: null }; }
export function restoreWarRts25dV241(raw: unknown, rules: Rules): WarRtsStateV241 | null {
  try {
    if (typeof raw === "string" && raw.length > 2300000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237, 238, 239, 240].includes(Number(saved.version))) { const old = restoreWarRts25dV240(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 241 || !record(saved.field)) return null;
    if (saved.missionV241 === null) { if (saved.field.version !== 240) return null; const old = restoreWarRts25dV240(saved.field, rules); return old ? inherited(old) : null; }
    const data = saved.missionV241;
    if (!record(data) || data.version !== 241 || data.sourceId !== SOURCE || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field)) return null;
    const rawField = saved.field.field.field;
    if (rawField.missionId !== SOURCE || !num(rawField.time, 0, 259200) || !Array.isArray(rawField.units) || rawField.units.length > 100 || !rawField.units.every(u => record(u) && typeof u.id === "string" && finite(u))) return null;
    const rawUnits = rawField.units as (Record<string, unknown> & Point & { id: string })[], ids = rawUnits.map(u => u.id), template = createWarRts25dV241(SOURCE, rules), m = template.missionV241!;
    if (new Set(ids).size !== ids.length || !record(data.unitLevels) || !same(Object.keys(data.unitLevels).sort(), [...ids].sort()) || !Object.values(data.unitLevels).every(n => n === 0 || n === 1)) return null;
    m.unitLevels = { ...data.unitLevels } as Record<string, Level>; template.time = rawField.time;
    if (!Array.isArray(data.transits) || data.transits.length > ids.length) return null;
    m.transits = [];
    for (const t of data.transits) {
      if (!record(t) || typeof t.unitId !== "string" || !ids.includes(t.unitId) || m.transits.some(v => v.unitId === t.unitId) || t.kind !== "connection" || !finite(t.from) || !finite(t.to) || ![0, 1].includes(Number(t.from.level)) || ![0, 1].includes(Number(t.to.level)) || t.from.level === t.to.level || !num(t.progress, 0, B.transitSeconds) || t.required !== B.transitSeconds || t.returning !== undefined) return null;
      const c = m.connections.find(c => c.id === t.connectionId), u = rawUnits.find(u => u.id === t.unitId)!;
      if (!c || !["active", "down"].includes(String(u.status)) || m.unitLevels[u.id] !== t.from.level || t.progress > template.time + 1e-5) return null;
      const from = t.from.level ? c.to : c.from, to = t.to.level ? c.to : c.from, f = t.progress / t.required;
      if (dist(t.from, from) > B.interactionRadius + 35 + 1e-5 || dist(t.to, to) > 80 + 1e-5 || !canStandWarRts25dV234(m.planeTerrains[from.level], t.from, 8, true) || !canStandWarRts25dV234(m.planeTerrains[to.level], t.to, 8, true) || Math.abs(u.x - (t.from.x + (t.to.x - t.from.x) * f)) > 1e-5 || Math.abs(u.y - (t.from.y + (t.to.y - t.from.y) * f)) > 1e-5) return null;
      m.transits.push({ unitId: t.unitId, connectionId: c.id, kind: "connection", from: { ...pt(t.from), level: from.level }, to: { ...pt(t.to), level: to.level }, progress: t.progress, required: B.transitSeconds });
    }
    for (const c of m.connections) if (m.transits.filter(t => t.connectionId === c.id && rawUnits.find(u => u.id === t.unitId)!.status === "active").length > c.capacity) return null;
    const enemyIds = template.units.filter(u => u.side === "enemy").map(u => u.id), escaped = rawUnits.filter(u => u.status === "evacuated" && enemyIds.includes(u.id)).map(u => u.id);
    if (escaped.some(uid => m.unitLevels[uid] !== 0 || dist(rawUnits.find(u => u.id === uid)!, m.enemyExit) > 45 + 1e-5)) return null;
    const policyTerrain: Record<string, WarRtsTerrainV234> = {};
    for (const u of rawUnits) policyTerrain[u.id] = m.transits.some(t => t.unitId === u.id) ? openTerrain(template) : m.planeTerrains[m.unitLevels[u.id]];
    // V234 validates an attack's last-known point against the ground plane.
    // Validate it against this mission's actual planes first, then adapt only
    // that legacy coordinate during the common read. Restore it unchanged
    // afterwards; paths, identities, target IDs and every other field still
    // pass through the common validator. Never mutate the caller's archive.
    const portableField = structuredClone(saved.field) as typeof saved.field & { field: { field: { units: typeof rawUnits } } };
    for (const u of portableField.field.field.units) {
      for (const o of [u.order, ...(Array.isArray(u.queue) ? u.queue : [])]) if (record(o) && o.kind === "attack") {
        if (typeof o.targetId !== "string" || !ids.includes(o.targetId) || enemyIds.includes(u.id) === enemyIds.includes(o.targetId) || !finite(o.point)) return null;
        const p = o.point;
        if (!Object.values(m.planeTerrains).some(t => canStandWarRts25dV234(t, p, 8, true)) && !m.transits.some(t => dist(rawUnits.find(v => v.id === t.unitId)!, p) < 1e-5)) return null;
        o.point = pt(m.extraction);
      }
    }
    const field = restoreWarRts25dV236(portableField, rules, { missionManaged: true, terrain: m.originalTerrain, unitTerrain: policyTerrain, unitLevels: m.unitLevels, nonCollidingUnitIds: m.transits.map(t => t.unitId), evacuatedEnemyIds: escaped, downInDynamicSolids: true, buriedDropAreas: m.connections.map(c => ({ x: Math.min(c.from.x, c.to.x) - 100, y: Math.min(c.from.y, c.to.y) - 100, width: Math.abs(c.from.x - c.to.x) + 200, height: Math.abs(c.from.y - c.to.y) + 200 })) });
    if (!field || field.mission.id !== SOURCE || field.objectives.some(o => o.completed || o.progress !== 0) || field.escort && (field.escort.secured || field.escort.extracted || field.escort.carrierId !== null) || field.extractionRequested || !same(field.units.map(u => u.id).sort(), [...ids].sort())) return null;
    for (const u of field.units) {
      const original = rawUnits.find(v => v.id === u.id)!;
      if (u.order.kind === "attack" && record(original.order) && finite(original.order.point)) u.order.point = { ...original.order.point };
      for (const [i, o] of u.queue.entries()) if (o.kind === "attack" && Array.isArray(original.queue) && record(original.queue[i]) && finite(original.queue[i].point)) o.point = { ...original.queue[i].point };
    }
    const s: WarRtsStateV241 = { ...field, missionV237: template.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: m };
    const time = s.time, timestamp = (v: unknown): v is number | null => v === null || num(v, 0, time);
    if (typeof data.observed !== "boolean" || !timestamp(data.observedAt) || !timestamp(data.disabledAt) || !timestamp(data.relitAt) || !timestamp(data.retreatStartedAt) || !["false", "off"].includes(String(data.signal)) || !["holding", "packing", "withdrawing", "gone"].includes(String(data.retreat)) || !num(data.retreatProgress, 0, B.packSeconds) || !num(data.nextEnemyAt, 0, time + .7 + 1e-5)) return null;
    Object.assign(m, { observed: data.observed, observedAt: data.observedAt, signal: data.signal, disabledAt: data.disabledAt, relitAt: data.relitAt, retreat: data.retreat, retreatProgress: data.retreatProgress, retreatStartedAt: data.retreatStartedAt, nextEnemyAt: data.nextEnemyAt });
    if (m.observed !== (m.observedAt !== null) || (m.signal === "off") !== (m.disabledAt !== null) || m.observedAt !== null && m.observedAt < B.observeSeconds - 1e-5 || m.relitAt !== null && (m.disabledAt === null || m.relitAt < m.disabledAt + B.relightSeconds - 1e-5)) return null;
    if (!Array.isArray(data.devices) || data.devices.length !== m.devices.length) return null;
    for (const [i, d] of m.devices.entries()) {
      const v = data.devices[i]; if (!record(v) || v.id !== d.id || !["idle", "working", "ready", "damaged"].includes(String(v.phase)) || !num(v.progress, 0, d.required) || v.progress > time + 1e-5 || v.phase === "idle" && v.progress !== 0 || v.phase === "ready" && v.progress !== d.required || v.phase === "working" && v.progress >= d.required || v.phase === "damaged" && d !== m.tower) return null;
      Object.assign(d, { phase: v.phase, progress: v.progress });
    }
    if ((m.observation.phase === "ready") !== m.observed || (m.returnBeacon.phase === "ready") !== (m.relitAt !== null) || m.returnBeacon.progress > 0 && m.signal !== "off" || m.tower.phase === "ready" && (!m.observed || m.signal !== "off" || m.disabledAt! < m.observedAt! + B.disableSeconds - 1e-5)) return null;
    const lens = data.lens;
    if (!record(lens) || !finite(lens) || ![0, 1].includes(Number(lens.level)) || !["mounted", "ground", "carried", "escaped", "recovered", "destroyed"].includes(String(lens.placement)) || !["ground", "carried", "lost", "extracted", "destroyed"].includes(String(lens.status)) || !num(lens.integrity, 0, B.lensHp) || lens.carrierId !== null && (typeof lens.carrierId !== "string" || !ids.includes(lens.carrierId))) return null;
    const statusByPlacement = { mounted: "ground", ground: "ground", carried: "carried", escaped: "lost", recovered: "extracted", destroyed: "destroyed" };
    if (lens.status !== statusByPlacement[lens.placement as keyof typeof statusByPlacement] || (lens.placement === "destroyed") !== (lens.integrity === 0) || (lens.placement === "carried") !== (lens.carrierId !== null) || lens.placement !== "mounted" && m.signal !== "off") return null;
    if (["mounted", "destroyed"].includes(String(lens.placement)) && (lens.level !== 1 || dist(lens, m.tower) > 1e-5)) return null;
    if (lens.placement === "destroyed" && (m.tower.phase !== "damaged" || !m.observed || m.disabledAt! < m.observedAt! - 1e-5) || m.tower.phase === "damaged" && lens.placement !== "destroyed") return null;
    if (lens.placement === "carried") { const u = s.units.find(u => u.id === lens.carrierId)!; if (!alive(u) || m.unitLevels[u.id] !== lens.level || dist(lens, u) > 1e-5 || u.side === "enemy" && (u.id !== m.lensRunnerId || m.retreat !== "withdrawing") || u.side === "ally" && ((s.logisticsV235.carriedRav[u.id] ?? 0) > 0 || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id))) return null; }
    if (lens.placement === "ground" && !canStandWarRts25dV234(m.planeTerrains[Number(lens.level)], lens, 0, true) && !m.transits.some(t => { const u = s.units.find(u => u.id === t.unitId)!; return u.status === "down" && dist(u, lens) < 1e-5; })) return null;
    if (lens.placement === "escaped" && (!escaped.includes(m.lensRunnerId) || lens.level !== 0 || dist(lens, s.units.find(u => u.id === m.lensRunnerId)!) > 1e-5 || m.retreat !== "gone")) return null;
    if (lens.placement === "recovered" && (lens.level !== 0 || dist(lens, m.extraction) > B.exitRadius + 1e-5 || !s.units.some(u => u.side === "ally" && u.status === "evacuated" && dist(u, lens) < 1e-5))) return null;
    Object.assign(m.lens, pt(lens), { level: lens.level, placement: lens.placement, status: lens.status, carrierId: lens.carrierId, integrity: lens.integrity });
    if (m.retreat !== "holding" && m.retreatStartedAt === null || m.retreat === "packing" && (!alive(s.units.find(u => u.id === m.lensRunnerId)!) || m.lens.placement !== "mounted" || m.signal !== "false") || m.retreat === "withdrawing" && m.lens.carrierId !== m.lensRunnerId || m.retreat === "gone" && m.lens.placement !== "escaped") return null;
    if (m.retreatProgress > 0 && (m.retreatStartedAt === null || time < m.retreatStartedAt + m.retreatProgress - 1e-5) || ["withdrawing", "gone"].includes(m.retreat) && m.retreatProgress !== B.packSeconds) return null;
    const ammo = data.ammunition, shooters = Object.keys(m.ammunition.magazines);
    if (!record(ammo) || !integer(ammo.cache, 0, B.cacheRounds) || !integer(ammo.spent, 0, m.ammunition.initial) || !record(ammo.magazines) || !same(Object.keys(ammo.magazines).sort(), [...shooters].sort()) || !Object.values(ammo.magazines).every(n => integer(n, 0, B.magazine)) || !record(ammo.reload) || Object.entries(ammo.reload).some(([uid, n]) => !shooters.includes(uid) || !num(n, 0, B.reloadSeconds) || (ammo.magazines as Record<string, unknown>)[uid] !== 0)) return null;
    if (ammo.cache + ammo.spent + (Object.values(ammo.magazines) as number[]).reduce((a, b) => a + b, 0) !== m.ammunition.initial) return null;
    m.ammunition.cache = ammo.cache; m.ammunition.spent = ammo.spent; m.ammunition.magazines = { ...ammo.magazines } as Record<string, number>; m.ammunition.reload = { ...ammo.reload } as Record<string, number>;
    controls(s);
    for (const uid of Object.keys(m.ammunition.reload)) if (!near(s, s.units.find(u => u.id === uid)!, m.ammunition, 1)) return null;
    if (!Array.isArray(data.orders) || data.orders.length > ids.length) return null;
    const assigned = new Set<string>(); m.orders = [];
    for (const o of data.orders) {
      if (!record(o) || typeof o.actionId !== "string" || m.orders.some(v => v.actionId === o.actionId) || !list(o.unitIds, ids) || !o.unitIds.length || !record(o.slots) || !same(Object.keys(o.slots).sort(), [...o.unitIds].sort()) || !["approach", "working", "maintain"].includes(String(o.phase))) return null;
      const a = specs(s).find(a => a.id === o.actionId);
      if (!a || a.operation === "shoot" || o.operation !== a.operation || o.level !== a.point.level || o.targetId !== a.targetId || o.required !== a.seconds || !num(o.progress, 0, a.seconds) || o.progress > time + 1e-5 || o.unitIds.length > a.count || o.phase === "maintain" && a.operation !== "block" || a.operation === "cross" && (o.progress !== 0 || o.phase !== "approach")) return null;
      if (a.operation === "observe" && m.observed || a.operation === "disable" && (m.signal === "off" || m.lens.placement !== "mounted" || !m.observed) || a.operation === "relight" && (m.signal !== "off" || m.returnBeacon.phase === "ready") || a.operation === "pickup" && !["ground", "mounted"].includes(m.lens.placement)) return null;
      const slots: Record<string, Point> = {};
      for (const uid of o.unitIds) {
        const u = s.units.find(u => u.id === uid)!, p = o.slots[uid];
        if (assigned.has(uid) || !alive(u) || u.side !== "ally" || level(s, u) !== a.point.level || a.operation !== "cross" && transit(s, uid) || a.roles.length && !a.roles.includes(u.unitId) || !finite(p) || dist(p, a.point) > B.interactionRadius + 80 + 1e-5 || !canStandWarRts25dV234(terrain(s, a.point.level), p, u.radius, true) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || s.tacticsV236.orders.some(t => t.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid)) return null;
        assigned.add(uid); slots[uid] = pt(p);
      }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: a.point.level, unitIds: [...o.unitIds], slots, phase: o.phase as WarRtsBeaconOrderV241["phase"], progress: o.progress, required: a.seconds });
    }
    for (const t of m.transits) { const u = s.units.find(u => u.id === t.unitId)!; if (s.phase === "active" && u.side === "ally" && alive(u) && !m.orders.some(o => o.operation === "cross" && o.unitIds.includes(u.id))) return null; }
    const allyIds = s.units.filter(u => u.side === "ally").map(u => u.id), e = data.extraction;
    if (!record(e) || !list(e.nominatedUnitIds, allyIds) || !same(e.nominatedUnitIds, allyIds) || !list(e.requestedUnitIds, allyIds) || !list(e.extractedUnitIds, allyIds) || !list(e.lostUnitIds, allyIds) || !list(e.leftBehindUnitIds, allyIds)) return null;
    if (!same(e.extractedUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated")) || !same(e.lostUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down")) || !same(e.leftBehindUnitIds, s.phase === "active" ? [] : allies(s).map(u => u.id)) || e.requestedUnitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return !available(s, u) || level(s, u) !== 0 || assigned.has(uid); })) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...allyIds], requestedUnitIds: [...e.requestedUnitIds], extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds] };
    if (s.units.some(u => u.side === "ally" && u.status === "evacuated" && (level(s, u) !== 0 || dist(u, m.extraction) > B.exitRadius + 1e-5))) return null;
    if (!warRtsLogisticsBalanceV235(s).balanced || s.phase === "victory" && (!success(s) || allies(s).length || !e.extractedUnitIds.length) || s.phase === "retreat" && !e.extractedUnitIds.length || s.phase === "defeat" && (allies(s).length || e.extractedUnitIds.length) || s.phase !== "active" && (m.orders.length || e.requestedUnitIds.length)) return null;
    // Work timestamps are consistency bounds, not a signed provenance log.
    // They reject all-completed-at-time-zero archives even if flags agree.
    if (m.returnBeacon.progress > 0 && time < m.disabledAt! + m.returnBeacon.progress - 1e-5 || m.tower.progress > 0 && time < m.observedAt! + m.tower.progress - 1e-5) return null;
    sync(s); controls(s); return s;
  } catch { return null; }
}
