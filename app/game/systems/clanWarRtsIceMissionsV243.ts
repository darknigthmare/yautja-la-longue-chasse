import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visionWarRts25dV234, distanceWarRts25dV234,
  elevationWarRts25dV234, type WarRtsPointV234, type WarRtsUnitV234,
  type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsLogisticsBalanceV235, relocateWarRtsDepotV235 } from "./clanWarRtsLogisticsV235";
import {
  commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236,
  copyWarRtsStateV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236,
} from "./clanWarRtsTacticsV236";
import {
  createWarRts25dV242, commandWarRts25dV242, stepWarRts25dV242, serializeWarRts25dV242, restoreWarRts25dV242,
  warRtsMissionContractV242, warRtsMissionActionsV242, warRtsMissionTargetsV242, warRtsMissionObjectivesV242,
  warRtsMissionExitV242, warRtsMissionCanRetreatV242, warRtsMissionSignalActiveV242,
  warRtsUnitLevelV242, warRtsUnitStateV242, warRtsPointElevationV242, warRtsVisiblePointV242,
  WAR_RTS_PHYSICAL_MISSION_IDS_V242, type WarRtsStateV242, type WarRtsCommandV242,
  type WarRtsCommonMissionV242, type WarRtsMissionActionV242, type WarRtsMissionTargetV242, type WarRtsMissionObjectiveV242,
} from "./clanWarRtsPassageMissionsV242";
import type { WarRtsMissionObjectV239, WarRtsMissionDeviceV239, WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
import type { WarRtsMissionOrderV238 } from "./clanWarRtsExtendedMissionsV238";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
type Rect = Point & { width: number; height: number };
export type { WarRtsLevelIdV239 } from "./clanWarRtsTraversalMissionsV239";
export type WarRtsCommandV243 = WarRtsCommandV242;
export type WarRts25dCommandV243 = WarRtsCommandV243;
export type WarRtsMissionActionV243 = WarRtsMissionActionV242;
export type WarRtsMissionTargetV243 = WarRtsMissionTargetV242;
export type WarRtsMissionObjectiveV243 = WarRtsMissionObjectiveV242;
export interface WarRtsIcePlateV243 extends Rect {
  id: string; label: string; phase: "sound" | "cracked" | "broken" | "braced";
  capacity: number; load: number; stress: number; probeProgress: number; braceProgress: number;
  probedAt: number | null; bracedAt: number | null; warningAt: number | null; brokenAt: number | null;
}
export interface WarRtsIcePlateViewV243 extends Omit<WarRtsIcePlateV243, "phase" | "capacity" | "load" | "stress" | "bracedAt" | "warningAt" | "brokenAt"> {
  phase: "unknown" | WarRtsIcePlateV243["phase"]; capacity: number | null; load: number | null; stress: number | null;
  visible: boolean; known: boolean; observedAt: number | null;
}
export interface WarRtsIceSledV243 extends WarRtsMissionObjectV239 {
  phase: "stuck" | "ready" | "hauling" | "released" | "returned" | "lost";
  operatorIds: string[]; facing: number; moving: boolean; distanceTravelled: number; totalDistance: number;
  attachedAt: number | null; returnedAt: number | null; lostAt: number | null;
}
export interface WarRtsIceSurvivorV243 extends Point {
  id: string; label: string; visualRoleId: "W3-U19"; hp: number; initialHp: number;
  phase: "stranded" | "carried" | "waiting" | "safe" | "lost"; carrierId: string | null;
  facing: number; moving: boolean; motionSeconds: number; distanceTravelled: number;
  securedAt: number | null; returnedAt: number | null; lostAt: number | null;
}
export interface WarRtsIceCrackV243 { id: string; at: number; heardByUnitIds: string[] }
interface CrackInternalV243 extends WarRtsIceCrackV243 { plateId: string; stage: "warning" | "broken" }
interface Sighting<T> { value: T; observedAt: number }
interface RivalPlanV243 {
  unitId: string; approach: "ledge" | "moraine" | "contact" | "withdraw"; waypoint: number;
  lastContact: (Point & { unitId: string; observedAt: number }) | null;
  knownBrokenPlateIds: string[];
}
export interface WarRtsIcePresentationV243 {
  mandate: string; choice: "people" | "cargo" | null;
  plates: WarRtsIcePlateViewV243[];
  sled: WarRtsIceSledV243 | null; sledVisible: boolean; sledObservedAt: number | null;
  survivor: WarRtsIceSurvivorV243 | null; survivorVisible: boolean; survivorObservedAt: number | null;
  support: WarRtsMissionDeviceV239; refuge: Point & { radius: number };
  guard: Point & { radius: number; operatorIds: string[] };
  wind: { phase: "clear" | "warning" | "active"; remaining: number };
  routes: WarRtsCommonMissionV242["routes"]; cracks: WarRtsIceCrackV243[];
}
export interface WarRtsCommonMissionV243 extends Omit<WarRtsCommonMissionV242, "version"> {
  version: 237 | 238 | 239 | 240 | 241 | 242 | 243; ice: WarRtsIcePresentationV243 | null;
}
export interface WarRtsIceOrderV243 extends WarRtsMissionOrderV238 {
  operation: "probe" | "brace" | "rescue" | "haul" | "guard"; level: 0;
}
export interface WarRtsIceMissionV243 extends Omit<WarRtsCommonMissionV243, "version" | "ice" | "objects" | "devices" | "orders"> {
  version: 243; mode: "physical"; objects: WarRtsMissionObjectV239[]; devices: WarRtsMissionDeviceV239[]; orders: WarRtsIceOrderV243[];
  choice: "people" | "cargo" | null; choiceAt: number | null;
  plates: WarRtsIcePlateV243[]; plateSightings: Sighting<WarRtsIcePlateV243>[];
  sled: WarRtsIceSledV243; sledSighting: Sighting<WarRtsIceSledV243> | null;
  survivor: WarRtsIceSurvivorV243; survivorSighting: Sighting<WarRtsIceSurvivorV243> | null;
  braceKit: WarRtsMissionObjectV239; support: WarRtsMissionDeviceV239;
  guard: Point & { radius: number; operatorIds: string[] };
  cracks: CrackInternalV243[]; nextCrack: number; rivalPlans: RivalPlanV243[]; nextEnemyAt: number;
  originalTerrain: WarRtsTerrainV234;
}
export interface WarRtsStateV243 extends WarRtsStateV242 { missionV243: WarRtsIceMissionV243 | null }
export type WarRts25dStateV243 = WarRtsStateV243;
export interface WarRtsUpdateV243 { state: WarRtsStateV243; accepted: boolean; message: string }
export const WAR_RTS_PHYSICAL_MISSION_IDS_V243 = [...WAR_RTS_PHYSICAL_MISSION_IDS_V242, "W3-RTS17"] as const;
export const isWarRtsPhysicalMissionV243 = (missionId: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V243 as readonly string[]).includes(missionId);
/** W3 supplies the source people, one wounded tracked person and the mandate.
 * Distances, loads, wind timings, one sled and its finite brace kit are authored
 * exercise parameters, not universal biology or a canonical Yautja ritual. */
export const WAR_RTS_ICE_BALANCE_V243 = {
  interactionRadius: 52, exitRadius: 100, probeSeconds: 3, braceSeconds: 6, rescueSeconds: 4, attachSeconds: 2,
  haulSpeed: 22, carriedPatientSpeed: .62, moraineSpeed: .6, iceSpeed: 1.15,
  windClearSeconds: 40, windWarningSeconds: 10, windActiveSeconds: 20, windVision: 180,
  crackSeconds: 3, hearingRadius: 480, ledgeHeight: 76, enemyProbeAt: 42,
  sledLoad: 3, porterLoad: 2, patientLoad: 2, bracedCapacity: 8,
} as const;
const B = WAR_RTS_ICE_BALANCE_V243, SOURCE = "W3-RTS17";
const id = (key: string) => `W243-${SOURCE}-${key}`;
const EXIT = { x: 1112, y: 1760 }, CONVOY = { x: 1112, y: 730 }, SLED_END = { x: 1112, y: 1680 };
const MORAINE = { x: 160, y: 900, width: 210, height: 360 };
const LEDGE = { x: 1770, y: 900, width: 80, height: 360 };
const LEDGE_GATE = { x: 1760, y: 800, width: 100, height: 560 };
const ICE = { x: 1040, y: 900, width: 144, height: 360 };
const SUPPORT = { x: 1112, y: 838 }, GUARD = { x: 1670, y: 1370 };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV243) => s.units.filter(u => u.side === "ally" && alive(u));
const within = (p: Point, r: Rect, margin = 0) => p.x >= r.x - margin && p.x <= r.x + r.width + margin && p.y >= r.y - margin && p.y <= r.y + r.height + margin;
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV243, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function rect(key: string, r: Rect, opaque = false, kind: WarRtsObstacleV234["kind"] = "water"): WarRtsObstacleV234 { return { id: id(key), ...r, kind, shape: "rect", radius: 0, elevation: opaque ? 70 : 0, opaque }; }
function free(t: WarRtsTerrainV234, p: Point, used: Point[] = [], radius = 8): Point {
  for (let ring = 0; ring < 22; ring++) for (let k = 0; k < (ring ? 20 : 1); k++) { const q = { x: p.x + Math.cos(k * Math.PI / 10) * ring * 14, y: p.y + Math.sin(k * Math.PI / 10) * ring * 14 }; if (canStandWarRts25dV234(t, q, radius, false) && used.every(v => dist(v, q) >= radius * 2 + 5)) return q; }
  throw new Error("Aucun appui praticable dans le convoi de glace.");
}
function device(key: string, label: string, p: Point, seconds: number): WarRtsMissionDeviceV239 { return { id: id(key), label, kind: "observation", ...p, level: 0, radius: B.interactionRadius, phase: "idle", progress: 0, required: seconds, integrity: 1, maxIntegrity: 1, operatorIds: [], sourceId: SOURCE }; }
function object(key: string, label: string, p: Point, load: number): WarRtsMissionObjectV239 { return { id: id(key), label, kind: "cargo", ...p, level: 0, status: "ground", carrierId: null, identified: true, sourceId: SOURCE, load, eligibleRoleIds: ["W3-U19"], destinationId: null }; }
function wind(time: number) {
  const cycle = B.windClearSeconds + B.windWarningSeconds + B.windActiveSeconds, beat = time % cycle;
  return { phase: beat < B.windClearSeconds ? "clear" as const : beat < B.windClearSeconds + B.windWarningSeconds ? "warning" as const : "active" as const,
    remaining: (beat < B.windClearSeconds ? B.windClearSeconds : beat < B.windClearSeconds + B.windWarningSeconds ? B.windClearSeconds + B.windWarningSeconds : cycle) - beat };
}
function ledgeHeight(p: Point) {
  if (!within(p, LEDGE_GATE)) return 0;
  return B.ledgeHeight * Math.max(0, Math.min(1, (p.y - 800) / 100, (1360 - p.y) / 100));
}
function bodyLoad(s: WarRtsStateV243, u: WarRtsUnitV234) {
  return (u.unitId === "W3-U19" ? B.porterLoad : 1) + (s.missionV243!.survivor.carrierId === u.id ? B.patientLoad : 0) + ((s.logisticsV235.carriedRav[u.id] ?? 0) > 0 ? 1 : 0) + (s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) ? 1 : 0);
}
const groundCache = new WeakMap<WarRtsTerrainV234, Map<string, WarRtsTerrainV234>>();
function terrain(s: WarRtsStateV243) {
  const m = s.missionV243!, key = m.plates.filter(p => p.brokenAt !== null).map(p => p.id).join("|");
  let variants = groundCache.get(m.originalTerrain); if (!variants) { variants = new Map(); groundCache.set(m.originalTerrain, variants); }
  let t = variants.get(key); if (!t) { t = { ...m.originalTerrain, obstacles: [...m.originalTerrain.obstacles, ...m.plates.filter(p => p.brokenAt !== null).map(p => rect(p.id + "-hole", p))] }; variants.set(key, t); }
  return t;
}
const unitTerrainCache = new WeakMap<WarRtsTerrainV234, Map<string, WarRtsTerrainV234>>();
function unitTerrain(s: WarRtsStateV243, u: WarRtsUnitV234) {
  const m = s.missionV243!, load = bodyLoad(s, u), blocked = m.plates.filter(p => p.brokenAt === null && load > (p.bracedAt !== null ? 2 : p.id.endsWith("north-plate") ? 1 : 2));
  const key = `${load > 1 ? "ledge" : "light"}|${blocked.map(p => p.id).join("|")}`;
  let variants = unitTerrainCache.get(s.terrain); if (!variants) { variants = new Map(); unitTerrainCache.set(s.terrain, variants); }
  let t = variants.get(key); if (!t) { t = { ...s.terrain, obstacles: [...s.terrain.obstacles, ...(load > 1 ? [rect("heavy-ledge", LEDGE_GATE)] : []), ...blocked.map(p => rect(p.id + "-load", p))] }; variants.set(key, t); }
  return t;
}
function seen(s: WarRtsStateV243, u: WarRtsUnitV234, p: Point) { return alive(u) && distanceWarRts25dV234(s, u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p); }
function visible(s: WarRtsStateV243, p: Point) { return allies(s).some(u => seen(s, u, p)); }
function near(s: WarRtsStateV243, u: WarRtsUnitV234, p: Point, radius: number = B.interactionRadius) { return alive(u) && dist(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, 0, s.power); }
function contested(s: WarRtsStateV243, p: Point, radius = 110) { return s.units.some(u => u.side === "enemy" && alive(u) && dist(u, p) < radius && sightWarRts25dV234(s, u, p)); }
function emptyHands(s: WarRtsStateV243, u: WarRtsUnitV234) { const m = s.missionV243!; return m.survivor.carrierId !== u.id && !m.sled.operatorIds.includes(u.id) && !(s.logisticsV235.carriedRav[u.id] > 0) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id); }
function route(s: WarRtsStateV243, u: WarRtsUnitV234, p: Point) { const path = findPathWarRts25dV234(unitTerrain(s, u), u, p, u.radius, s.power); if (!path) return false; u.order = { kind: "move", point: pt(p) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true; }
function scaffold(s: WarRtsStateV242, mission: WarRtsIceMissionV243): WarRtsStateV243 { return { ...s, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null, missionV243: mission }; }
export function createWarRts25dV243(missionId: string, rules: Rules): WarRtsStateV243 {
  const s: WarRtsStateV243 = { ...createWarRts25dV242(missionId, rules), missionV243: null };
  if (missionId !== SOURCE) return s;
  const source = rules.entries.find(e => e.id === SOURCE), map = rules.entries.find(e => e.id === "W3-MAP09"), escort = s.escort;
  if (!source || !map || source.fields.find(f => f.column === "C")?.value !== "W3-MAP09" || s.terrain.width !== 2304 || s.terrain.height !== 2016 || !escort || escort.kind !== "wounded-ally") throw new Error("Source RTS17/MAP09 incompatible.");
  const ground: WarRtsTerrainV234 = { ...s.tacticsV236.baseTerrain, start: EXIT, extraction: EXIT, observation: SUPPORT, hazards: [],
    covers: [{ ...GUARD, radius: 70 }, { x: 760, y: 1380, radius: 75 }, { x: 1350, y: 690, radius: 55 }],
    obstacles: [rect("chasm-west", { x: 0, y: 900, width: 160, height: 360 }), rect("chasm-middle-west", { x: 370, y: 900, width: 670, height: 360 }), rect("chasm-middle-east", { x: 1184, y: 900, width: 586, height: 360 }), rect("chasm-east", { x: 1850, y: 900, width: 454, height: 360 }),
      rect("needle-north-west", { x: 780, y: 640, width: 110, height: 130 }, true, "rock"), rect("needle-south", { x: 1260, y: 1330, width: 100, height: 130 }, true, "rock"), rect("needle-north-east", { x: 1460, y: 500, width: 120, height: 190 }, true, "rock")] };
  replaceWarRtsBaseTerrainV236(s, ground);
  relocateWarRtsDepotV235(s, EXIT);
  for (const plan of s.tacticsV236.enemyPlans) plan.goal = free(ground, plan.goal);
  const used: Point[] = [];
  for (const [i, u] of allies(s).entries()) { Object.assign(u, free(ground, { x: 960 + i * 36, y: 1670 + i % 2 * 36 }, used)); used.push(pt(u)); halt(u); }
  for (const [i, u] of s.units.filter(u => u.side === "enemy").entries()) { Object.assign(u, free(ground, { x: 1730 + i * 28, y: 340 + i % 2 * 34 }, used)); used.push(pt(u)); halt(u); }
  if (allies(s).length !== 8 || s.units.filter(u => u.side === "enemy").length !== 7 || allies(s).filter(u => u.unitId === "W3-U24").length !== 2 || allies(s).filter(u => u.unitId === "W3-U17").length !== 3 || allies(s).filter(u => u.unitId === "W3-U19").length !== 3) throw new Error("Effectifs source RTS17 incompatibles.");
  const plates: WarRtsIcePlateV243[] = [
    { id: id("north-plate"), label: "Plaque sous le convoi", x: ICE.x, y: 900, width: ICE.width, height: 180, phase: "cracked", capacity: 3, load: 0, stress: 0, probeProgress: 0, braceProgress: 0, probedAt: null, bracedAt: null, warningAt: null, brokenAt: null },
    { id: id("south-plate"), label: "Appui vers le refuge", x: ICE.x, y: 1080, width: ICE.width, height: 180, phase: "sound", capacity: 8, load: 0, stress: 0, probeProgress: 0, braceProgress: 0, probedAt: null, bracedAt: null, warningAt: null, brokenAt: null },
  ];
  const sled: WarRtsIceSledV243 = { ...object("sled", "Charge principale du convoi", CONVOY, B.sledLoad), phase: "stuck", operatorIds: [], facing: Math.PI / 2, moving: false, distanceTravelled: 0, totalDistance: SLED_END.y - CONVOY.y, attachedAt: null, returnedAt: null, lostAt: null };
  const survivor: WarRtsIceSurvivorV243 = { id: escort.id, label: "Blessé identifié du convoi", visualRoleId: "W3-U19", x: 1240, y: 730, hp: escort.hp, initialHp: escort.hp, phase: "stranded", carrierId: null, facing: Math.PI / 2, moving: false, motionSeconds: 0, distanceTravelled: 0, securedAt: null, returnedAt: null, lostAt: null };
  const support = device("support", "Appui à renforcer avec le kit arrimé", SUPPORT, B.braceSeconds), braceKit = object("brace-kit", "Kit fini de l’appui du convoi", { x: 1160, y: 820 }, 1);
  s.missionV243 = { version: 243, mode: "physical", sourceId: SOURCE, sourceCells: [...source.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M", "N"].includes(f.column)).map(f => f.cell), ...map.fields.filter(f => ["F", "G", "H", "I", "J", "K", "L"].includes(f.column)).map(f => `W3-MAP09:${f.cell}`)],
    choice: null, choiceAt: null, plates, plateSightings: [], sled, sledSighting: null, survivor, survivorSighting: null, braceKit, support, objects: [sled, braceKit], devices: [support], orders: [],
    extraction: { ...EXIT, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    weather: { kind: "wind", phase: "clear", remaining: B.windClearSeconds, visionLimit: null, screens: [] },
    report: { result: "active", summary: "Le convoi attend au nord ; le refuge est au sud.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false },
    routes: [{ id: id("moraine"), label: "Moraine · blessés et charges lourdes", kind: "ford", ...MORAINE, entry: { x: 265, y: 1370 }, exit: { x: 265, y: 790 }, capacity: 5, maxLoad: 4, occupiedUnitIds: [], crossedUnitIds: [] }, { id: id("ledge"), label: "Corniche supérieure · une personne légère", kind: "bridge", ...LEDGE_GATE, entry: { x: 1810, y: 1390 }, exit: { x: 1810, y: 770 }, capacity: 1, maxLoad: 1, occupiedUnitIds: [], crossedUnitIds: [] }],
    hazards: [], transports: [], groups: [], levels: [{ id: 0, label: "Refuge, moraine et glace centrale", elevation: 0, walkableRects: [{ x: 0, y: 0, width: 2304, height: 900 }, { x: 0, y: 1260, width: 2304, height: 756 }, MORAINE, ICE] }, { id: 1, label: "Corniche et rampes", elevation: B.ledgeHeight, walkableRects: [LEDGE_GATE] }],
    connections: [{ id: id("ramp-north"), label: "Rampe du convoi", kind: "stairs", from: { x: 1810, y: 800, level: 0 }, to: { x: 1810, y: 900, level: 1 }, capacity: 1, permittedRoleIds: [], maxLoad: 1, phase: "secured", integrity: 1, maxIntegrity: 1, operatorIds: [], occupiedUnitIds: [], sabotageProgress: 0 }, { id: id("ramp-south"), label: "Rampe du refuge", kind: "stairs", from: { x: 1810, y: 1360, level: 0 }, to: { x: 1810, y: 1260, level: 1 }, capacity: 1, permittedRoleIds: [], maxLoad: 1, phase: "secured", integrity: 1, maxIntegrity: 1, operatorIds: [], occupiedUnitIds: [], sabotageProgress: 0 }],
    unitLevels: {}, transits: [], boarding: null, tide: null, separated: null, prey: null, cargo: null, beacon: null, ford: null,
    guard: { ...GUARD, radius: 95, operatorIds: [] }, cracks: [], nextCrack: 1,
    rivalPlans: s.units.filter(u => u.side === "enemy").map(u => ({ unitId: u.id, approach: u.unitId === "W3-U24" ? "ledge" : "moraine", waypoint: 0, lastContact: null, knownBrokenPlateIds: [] })), nextEnemyAt: 0, originalTerrain: ground };
  s.escort = null; s.explored = []; s.nextFogAt = 0;
  sync(s); controls(s); observe(s);
  note(s, "Le convoi immobilisé est au nord, le refuge au sud. Annoncez la priorité, faites sonder les deux plaques par U24 et ramenez le blessé source avec U17 ; les récupérateurs peuvent renforcer puis tirer la charge unique.");
  return s;
}

function clone(s: WarRtsStateV243): WarRtsStateV243 {
  if (!s.missionV243) return { ...s };
  const old = s.missionV243, m = structuredClone({ ...old, originalTerrain: undefined }) as unknown as WarRtsIceMissionV243;
  m.originalTerrain = old.originalTerrain; m.objects = [m.sled, m.braceKit]; m.devices = [m.support];
  return { ...copyWarRtsStateV236(s), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null, missionV243: m };
}
function release(s: WarRtsStateV243, ids: Set<string>) {
  const m = s.missionV243!;
  const oldHaul = m.orders.find(o => o.operation === "haul" && o.unitIds.some(uid => ids.has(uid)));
  if (oldHaul) { m.sled.operatorIds = []; if (m.sled.phase === "hauling") m.sled.phase = "released"; m.sled.moving = false; }
  m.orders = m.orders.map(o => ({ ...o, unitIds: o.unitIds.filter(uid => !ids.has(uid)), slots: Object.fromEntries(Object.entries(o.slots).filter(([uid]) => !ids.has(uid))) })).filter(o => o.unitIds.length && !(oldHaul && o.operation === "haul"));
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
}
function capacity(s: WarRtsStateV243, p: WarRtsIcePlateV243) { return p.brokenAt !== null ? 0 : p.bracedAt !== null ? B.bracedCapacity : p.id.endsWith("north-plate") ? wind(s.time).phase === "active" ? 2 : 3 : 8; }
function plateLoad(s: WarRtsStateV243, p: WarRtsIcePlateV243) {
  const m = s.missionV243!;
  return s.units.filter(u => alive(u) && within(u, p)).reduce((n, u) => n + bodyLoad(s, u), 0)
    + (m.sled.phase !== "lost" && m.sled.phase !== "returned" && within(m.sled, p) ? m.sled.load : 0)
    + (!m.survivor.carrierId && ["stranded", "waiting"].includes(m.survivor.phase) && within(m.survivor, p) ? B.patientLoad : 0);
}
function sync(s: WarRtsStateV243) {
  const m = s.missionV243!, e = m.extraction, w = wind(s.time), patient = m.survivor;
  m.weather = { kind: "wind", phase: w.phase, remaining: w.remaining, visionLimit: w.phase === "active" ? B.windVision : null, screens: [] };
  for (const p of m.plates) { p.capacity = capacity(s, p); p.load = plateLoad(s, p); p.phase = p.brokenAt !== null ? "broken" : p.bracedAt !== null ? "braced" : p.stress > 0 || p.id.endsWith("north-plate") ? "cracked" : "sound"; }
  replaceWarRtsBaseTerrainV236(s, terrain(s));
  for (const u of s.units) m.unitLevels[u.id] = within(u, LEDGE) ? 1 : 0;
  for (const c of m.connections) c.occupiedUnitIds = s.units.filter(u => alive(u) && within(u, LEDGE_GATE)).map(u => u.id);
  if (patient.carrierId) {
    const u = s.units.find(v => v.id === patient.carrierId)!;
    if (!alive(u)) { patient.carrierId = null; patient.phase = u.status === "evacuated" ? "safe" : "waiting"; if (patient.phase === "safe") patient.returnedAt = s.time; }
  }
  if (m.sled.operatorIds.some(uid => !s.units.some(u => u.id === uid && alive(u)))) release(s, new Set(m.sled.operatorIds));
  m.support.operatorIds = m.orders.filter(o => o.operation === "brace" && o.phase !== "approach").flatMap(o => o.unitIds);
  m.guard.operatorIds = m.orders.filter(o => o.operation === "guard").flatMap(o => o.unitIds).filter(uid => { const u = s.units.find(v => v.id === uid); return u && near(s, u, m.guard, m.guard.radius) && emptyHands(s, u); });
  for (const r of m.routes) r.occupiedUnitIds = s.units.filter(u => alive(u) && within(u, r)).map(u => u.id);
  e.nominatedUnitIds = s.units.filter(u => u.side === "ally").map(u => u.id); e.extractedUnitIds = s.units.filter(u => u.side === "ally" && u.status === "evacuated").map(u => u.id); e.lostUnitIds = s.units.filter(u => u.side === "ally" && u.status === "down").map(u => u.id); e.leftBehindUnitIds = s.phase === "active" ? [] : allies(s).map(u => u.id);
  e.requestedUnitIds = e.requestedUnitIds.filter(uid => s.units.some(u => u.id === uid && alive(u)));
  const objective = success(s);
  m.report = { result: s.phase, summary: s.phase === "victory" ? `Le blessé source est au refuge${m.sled.phase === "returned" ? " avec la même charge" : " ; la charge reste localisée"}. Les personnes revenues et les pertes sont enregistrées, sans prise de territoire.` : s.phase === "retreat" ? "Repli enregistré ; le blessé, la charge et les plaques conservent leurs états et positions." : s.phase === "defeat" ? "Aucun chasseur n’a rejoint le refuge ; les conséquences restent enregistrées." : objective ? "La priorité annoncée est remplie ; les autres survivants doivent encore rentrer." : "Sonder les appuis, dégager le blessé et tenir un retour praticable.", extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.sled.phase === "returned" ? [m.sled.id] : [], campaignApplied: false };
}
function nextPoint(u: WarRtsUnitV234, distance = 12) { const p = u.path[0]; return p ? { x: u.x + (p.x - u.x) / Math.max(1, dist(u, p)) * distance, y: u.y + (p.y - u.y) / Math.max(1, dist(u, p)) * distance } : pt(u); }
function controls(s: WarRtsStateV243) {
  const m = s.missionV243!, passive = m.orders.filter(o => o.phase !== "approach" && o.operation !== "guard").flatMap(o => o.unitIds), movementScale: Record<string, number> = {}, terrains: Record<string, WarRtsTerrainV234> = {}, heights: Record<string, number> = {};
  for (const u of s.units) {
    let scale = m.survivor.carrierId === u.id ? B.carriedPatientSpeed : 1;
    if (within(u, MORAINE)) scale *= B.moraineSpeed;
    if (within(u, ICE)) scale *= B.iceSpeed * (m.weather.phase === "active" ? .65 : 1);
    if (within(u, LEDGE_GATE) && m.weather.phase === "active") scale *= .45;
    if (m.sled.operatorIds.includes(u.id)) scale = 0;
    const next = nextPoint(u);
    if (!m.sled.operatorIds.includes(u.id) && !["returned", "lost"].includes(m.sled.phase) && dist(next, m.sled) < 34 && dist(u, m.sled) >= 34) scale = 0;
    if (!m.survivor.carrierId && ["stranded", "waiting"].includes(m.survivor.phase) && dist(next, m.survivor) < 19 && dist(u, m.survivor) >= 19) scale = 0;
    movementScale[u.id] = scale; terrains[u.id] = unitTerrain(s, u); heights[u.id] = ledgeHeight(u);
  }
  if (m.survivor.carrierId) passive.push(m.survivor.carrierId);
  s.scenarioControl = { managed: true, visionLimit: m.weather.visionLimit, sightScreens: [], passiveUnitIds: [...new Set(passive)], scriptedEnemyIds: s.units.filter(u => u.side === "enemy").map(u => u.id), movementScale, unitTerrain: terrains,
    movementGates: [{ id: id("ledge-capacity"), ...LEDGE_GATE, capacity: 1, sharedLevels: true }, { id: id("moraine-capacity"), ...MORAINE, capacity: 5 }], unitLevels: m.unitLevels, unitHeights: heights, levelHeights: { 0: 0, 1: B.ledgeHeight } };
}
function observe(s: WarRtsStateV243) {
  const m = s.missionV243!;
  for (const p of m.plates) if (visible(s, { x: p.x + p.width / 2, y: p.y + p.height / 2 })) {
    const sighting = { value: structuredClone(p), observedAt: s.time }, old = m.plateSightings.findIndex(v => v.value.id === p.id);
    if (old < 0) m.plateSightings.push(sighting); else m.plateSightings[old] = sighting;
  }
  if (m.sled.operatorIds.length || m.sled.phase === "returned" || visible(s, m.sled)) m.sledSighting = { value: structuredClone(m.sled), observedAt: s.time };
  if (m.survivor.carrierId || m.survivor.phase === "safe" || visible(s, m.survivor)) m.survivorSighting = { value: structuredClone(m.survivor), observedAt: s.time };
}
type Action = { id: string; targetId: string; label: string; operation: WarRtsIceOrderV243["operation"] | "choose-people" | "choose-cargo"; point: Point; roles: string[]; count: number; minimum: number; seconds: number };
const probePoint = (p: WarRtsIcePlateV243) => ({ x: p.x + p.width / 2, y: p.id.endsWith("north-plate") ? p.y - 36 : p.y + p.height + 36 });
const towSlot = (sled: WarRtsIceSledV243, index: number) => ({ x: sled.x + (index ? 26 : -26), y: sled.y + 54 });
function specs(s: WarRtsStateV243): Action[] {
  const m = s.missionV243!;
  return [{ id: id("choose-people"), targetId: m.survivor.id, label: "Annoncer : ramener les personnes d’abord", operation: "choose-people", point: EXIT, roles: [], count: 0, minimum: 0, seconds: 0 },
    { id: id("choose-cargo"), targetId: m.sled.id, label: "Annoncer : ramener le blessé et la charge", operation: "choose-cargo", point: EXIT, roles: [], count: 0, minimum: 0, seconds: 0 },
    ...m.plates.map(p => ({ id: p.id + "-probe", targetId: p.id, label: `Sonder avec U24 · ${p.label}`, operation: "probe" as const, point: probePoint(p), roles: ["W3-U24"], count: 1, minimum: 1, seconds: B.probeSeconds })),
    { id: id("brace"), targetId: m.support.id, label: "Renforcer l’appui avec le kit arrimé · U19", operation: "brace", point: m.support, roles: ["W3-U19"], count: 1, minimum: 1, seconds: B.braceSeconds },
    { id: id("rescue"), targetId: m.survivor.id, label: "Prendre le blessé identifié · un U17", operation: "rescue", point: m.survivor, roles: ["W3-U17"], count: 1, minimum: 1, seconds: B.rescueSeconds },
    { id: id("haul"), targetId: m.sled.id, label: "Tirer ensemble la charge jusqu’au refuge · deux U19", operation: "haul", point: m.sled, roles: ["W3-U19"], count: 2, minimum: 2, seconds: B.attachSeconds },
    { id: id("guard"), targetId: id("guard-post"), label: "Couvrir le retour de la corniche", operation: "guard", point: m.guard, roles: [], count: 8, minimum: 1, seconds: 0 }];
}
function chosen(s: WarRtsStateV243, a: Action, ids: readonly string[]) { return allies(s).filter(u => ids.includes(u.id) && (!a.roles.length || a.roles.includes(u.unitId))).slice(0, a.count); }
function reason(s: WarRtsStateV243, a: Action, ids: readonly string[]) {
  const m = s.missionV243!, people = chosen(s, a, ids);
  if (s.phase !== "active") return "Mandat terminé";
  if (a.operation.startsWith("choose-")) return m.choice !== null ? "La priorité est déjà annoncée ; un repli conserve ses conséquences" : "";
  if (!m.choice) return "Annoncez d’abord la priorité de ce départ";
  if (people.length < a.minimum) return a.minimum > 1 ? "Sélectionnez deux récupérateurs U19 disponibles" : `Sélectionnez ${a.roles.length ? a.roles.map(r => r.replace("W3-", "")).join(" ou ") : "une personne disponible"}`;
  if (people.some(u => !emptyHands(s, u))) return "Libérez les mains avant cette intervention";
  if (m.orders.some(o => o.actionId === a.id)) return "Cette intervention est déjà en cours";
  if (a.operation === "probe") { const p = m.plates.find(v => v.id === a.targetId)!; if (p.probedAt !== null) return "Cet appui a déjà été sondé ; son état courant dépend encore de la vue"; if (p.brokenAt !== null && visible(s, { x: p.x + p.width / 2, y: p.y + p.height / 2 })) return "La plaque rompue ne peut plus porter le convoi"; }
  if (a.operation === "brace" && (m.plates[0].probedAt === null || m.plates[1].probedAt === null)) return "Les deux appuis doivent être sondés avant le renforcement";
  if (a.operation === "brace" && m.support.phase === "ready") return "Le kit fini est déjà installé";
  if (a.operation === "brace" && m.plates[0].brokenAt !== null && visible(s, { x: m.plates[0].x + m.plates[0].width / 2, y: m.plates[0].y + m.plates[0].height / 2 })) return "Le support ne répare pas une plaque disparue";
  if (a.operation === "rescue" && !visible(s, m.survivor)) return "Rejoignez une vue actuelle du blessé avant la prise";
  if (a.operation === "rescue" && !["stranded", "waiting"].includes(m.survivor.phase)) return "Le blessé est déjà porté, revenu ou perdu";
  if (a.operation === "haul" && !visible(s, m.sled)) return "Rejoignez une vue actuelle de la charge avant la traction";
  if (a.operation === "haul" && !["ready", "released"].includes(m.sled.phase)) return m.sled.phase === "stuck" ? "Renforcez l’appui avant de tirer la charge" : "La charge est déjà en mouvement, revenue ou perdue";
  if (a.operation === "haul" && m.plates.some(p => p.brokenAt !== null && visible(s, { x: p.x + p.width / 2, y: p.y + p.height / 2 }))) return "La ligne de traction a une rupture constatée";
  return "";
}
function stopPeople(s: WarRtsStateV243, ids: string[]) { const r = commandWarRts25dV236(s, { kind: "hold", unitIds: ids }); const next = r.accepted ? scaffold({ ...r.state, missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null }, s.missionV243!) : s; release(next, new Set(ids)); return next; }
export function commandWarRts25dV243(current: WarRtsStateV243, command: WarRtsCommandV243): WarRtsUpdateV243 {
  if (!current.missionV243) { const r = commandWarRts25dV242(current, command); return { ...r, state: { ...r.state, missionV243: null } }; }
  const fail = (message: string): WarRtsUpdateV243 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (command.kind === "mission-action") {
    const a = specs(current).find(v => v.id === command.actionId); if (!a || !Array.isArray(command.unitIds)) return fail("Action du convoi inconnue.");
    const why = reason(current, a, command.unitIds); if (why) return fail(why);
    let s = clone(current); const ids = chosen(s, a, command.unitIds).map(u => u.id); s = stopPeople(s, ids); const m = s.missionV243!;
    if (a.operation === "choose-people" || a.operation === "choose-cargo") { m.choice = a.operation === "choose-people" ? "people" : "cargo"; m.choiceAt = s.time; sync(s); controls(s); note(s, m.choice === "people" ? "Priorité annoncée : ramener le blessé et les chasseurs ; la charge laissée restera localisée." : "Priorité annoncée : ramener le blessé, les chasseurs et la charge identifiée."); return { state: s, accepted: true, message: s.lastMessage }; }
    const slots: Record<string, Point> = {}, used: Point[] = [];
    for (const [i, uid] of ids.entries()) {
      const u = s.units.find(v => v.id === uid)!, at = a.operation === "haul" ? towSlot(m.sled, i) : a.operation === "rescue" ? { x: a.point.x - 26, y: a.point.y + 26 } : a.point;
      const p = free(unitTerrain(s, u), at, [...used, ...s.units.filter(v => v.id !== uid && alive(v) && !ids.includes(v.id))], u.radius);
      if (dist(p, at) > (a.operation === "haul" ? 2 : B.interactionRadius) || !route(s, u, p)) return fail("Le poste n’a pas d’approche physique libre pour cette charge."); slots[uid] = p; used.push(p);
    }
    const progress = a.operation === "probe" ? m.plates.find(p => p.id === a.targetId)!.probeProgress : a.operation === "brace" ? m.support.progress : 0;
    m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation, level: 0, unitIds: ids, slots, phase: "approach", progress, required: a.seconds });
    sync(s); controls(s); note(s, `${a.label} : déplacement puis travail au contact.`); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-drop") {
    const m = current.missionV243;
    if (command.objectId === m.survivor.id && m.survivor.carrierId) {
      const s = stopPeople(clone(current), [m.survivor.carrierId]), patient = s.missionV243!.survivor, u = s.units.find(v => v.id === patient.carrierId)!;
      const p = free(s.terrain, { x: u.x + 23, y: u.y }, s.units.filter(v => alive(v)), 9); if (dist(p, u) > B.interactionRadius) return fail("Aucun appui libre pour déposer le blessé sans déplacement forcé.");
      Object.assign(patient, p, { phase: "waiting", carrierId: null, moving: false }); sync(s); controls(s); observe(s); note(s, "Le même blessé est déposé sur l’appui libre au contact ; son état reste conservé."); return { state: s, accepted: true, message: s.lastMessage };
    }
    if (command.objectId === m.sled.id && m.sled.operatorIds.length) { const s = stopPeople(clone(current), m.sled.operatorIds); sync(s); controls(s); observe(s); note(s, "La traction s’arrête ; la même charge reste à sa position réelle."); return { state: s, accepted: true, message: s.lastMessage }; }
    return fail("Aucune charge ou personne actuellement portée à déposer.");
  }
  if (command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length || new Set(command.unitIds).size !== command.unitIds.length || command.unitIds.some(uid => !current.units.some(u => u.id === uid && u.side === "ally" && alive(u)))) return fail("Sélectionnez les chasseurs disponibles à ramener.");
    const s = stopPeople(clone(current), command.unitIds), used: Point[] = [];
    for (const uid of command.unitIds) { const u = s.units.find(v => v.id === uid)!, p = free(unitTerrain(s, u), EXIT, used, u.radius); if (dist(p, EXIT) > B.exitRadius || !route(s, u, p)) return fail("Le refuge n’a plus de trajet praticable pour ce gabarit."); used.push(p); }
    s.missionV243!.extraction.requestedUnitIds.push(...command.unitIds); sync(s); controls(s); note(s, "Retour nominatif en marche ; le blessé reste avec son porteur réel."); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV243(current)) return fail("Un chasseur doit atteindre le refuge pour clore un repli.");
    const s = clone(current); for (const u of allies(s)) if (near(s, u, EXIT, B.exitRadius) && !contested(s, EXIT)) evacuate(s, u); finish(s, "retreat"); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier physique du convoi.");
  if (["recruit", "cancel-recruit"].includes(command.kind)) return fail("Ce départ conserve les huit chasseurs du détachement source ; aucun renfort n’est mandaté.");
  if ("unitIds" in command) {
    if (!Array.isArray(command.unitIds) || command.unitIds.some(uid => !current.units.some(u => u.id === uid && u.side === "ally" && alive(u)))) return fail("Seuls les chasseurs de votre détachement reçoivent ces ordres.");
    if (command.unitIds.includes(current.missionV243.survivor.carrierId ?? "") && ["attack", "attack-move", "haul-rav", "recover-drop", "build-medical", "heal-post", "build-structure", "resume-build"].includes(command.kind)) return fail("Déposez le blessé avant de combattre ou de travailler.");
    if ("point" in command && command.point.level !== undefined && command.point.level !== (within(command.point, LEDGE) ? 1 : 0)) return fail("La destination ne correspond pas au plan de marche de cette hauteur.");
    if ("queued" in command && command.queued && current.missionV243.orders.some(o => o.unitIds.some(uid => command.unitIds.includes(uid)))) return fail("Terminez ou annulez l’intervention avant une chaîne d’ordres.");
  }
  if (command.kind === "build-structure" && (within(command.point, ICE, 85) || within(command.point, LEDGE_GATE, 85) || within(command.point, MORAINE, 85))) return fail("Le mandat conserve les passages de charge et la moraine libres d’ouvrages.");
  const r = commandWarRts25dV236(current, command); if (!r.accepted) return fail(r.message);
  const s = clone(scaffold({ ...r.state, missionV237: current.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null }, current.missionV243));
  if ("unitIds" in command && !("queued" in command && command.queued)) release(s, new Set(command.unitIds));
  sync(s); controls(s); return { ...r, state: s };
}

function processOrders(s: WarRtsStateV243, dt: number) {
  const m = s.missionV243!;
  for (const o of [...m.orders]) {
    const a = specs(s).find(v => v.id === o.actionId)!;
    const people = o.unitIds.map(uid => s.units.find(u => u.id === uid)!).filter(alive);
    if (people.length < a.minimum) { release(s, new Set(o.unitIds)); continue; }
    if (o.operation === "haul" && o.phase === "maintain") continue;
    const close = people.every(u => near(s, u, o.slots[u.id], o.operation === "haul" ? 5 : o.operation === "guard" ? 15 : 12));
    if (!close) { o.phase = "approach"; for (const u of people) if (!u.path.length) route(s, u, o.slots[u.id]); continue; }
    for (const u of people) halt(u);
    if (o.operation === "guard") { o.phase = "maintain"; continue; }
    if (contested(s, a.point)) { o.phase = "approach"; continue; }
    if (o.operation === "probe" && m.plates.find(p => p.id === o.targetId)!.brokenAt !== null || o.operation === "brace" && (m.plates[0].brokenAt !== null || m.braceKit.status !== "ground") || o.operation === "rescue" && !["stranded", "waiting"].includes(m.survivor.phase) || o.operation === "haul" && !["ready", "released"].includes(m.sled.phase)) { release(s, new Set(o.unitIds)); continue; }
    o.phase = "working"; o.progress = Math.min(o.required, o.progress + dt);
    if (o.operation === "probe") m.plates.find(p => p.id === o.targetId)!.probeProgress = o.progress;
    if (o.operation === "brace") { m.support.progress = o.progress; m.support.phase = "working"; m.plates[0].braceProgress = o.progress; }
    if (o.progress + 1e-8 < o.required) continue;
    if (o.operation === "probe") { const p = m.plates.find(p => p.id === o.targetId)!; p.probeProgress = B.probeSeconds; p.probedAt = s.time; note(s, `${p.label} sondée au contact ; l’état observé reste daté et peut changer.`); }
    if (o.operation === "brace") { const p = m.plates[0]; p.bracedAt = s.time; p.braceProgress = B.braceSeconds; m.support.phase = "ready"; m.support.progress = B.braceSeconds; m.braceKit.status = "delivered"; m.braceKit.destinationId = p.id; m.sled.phase = "ready"; note(s, "Le kit fini est installé sur l’appui. Deux U19 peuvent prendre la même charge en traction."); }
    if (o.operation === "rescue") { const u = people[0]; Object.assign(m.survivor, pt(u), { phase: "carried", carrierId: u.id, facing: u.facing, moving: false }); m.survivor.securedAt ??= s.time; note(s, "Le même blessé est pris par un U17 : mains occupées, marche ralentie et retour par la moraine."); }
    if (o.operation === "haul") { m.sled.phase = "hauling"; m.sled.operatorIds = [...o.unitIds]; m.sled.attachedAt ??= s.time; o.phase = "maintain"; continue; }
    m.orders = m.orders.filter(v => v !== o);
  }
}
function processPatient(s: WarRtsStateV243, dt: number) {
  const p = s.missionV243!.survivor; p.moving = false;
  if (!p.carrierId) return;
  const u = s.units.find(v => v.id === p.carrierId)!;
  const distance = dist(u, p); p.distanceTravelled += distance; if (distance > 1e-8) p.motionSeconds += dt;
  Object.assign(p, pt(u)); p.facing = u.facing; p.moving = distance > 1e-8 && alive(u);
  if (!alive(u)) { p.carrierId = null; p.phase = u.status === "evacuated" ? "safe" : "waiting"; if (p.phase === "safe") p.returnedAt = s.time; }
}
function processHaul(s: WarRtsStateV243, dt: number) {
  const m = s.missionV243!, sled = m.sled; sled.moving = false;
  if (sled.phase !== "hauling") return;
  const people = sled.operatorIds.map(uid => s.units.find(u => u.id === uid)!);
  if (people.length !== 2 || people.some(u => !alive(u))) { release(s, new Set(sled.operatorIds)); return; }
  const speed = B.haulSpeed * (within(sled, ICE) && m.weather.phase === "active" ? .65 : 1), dy = Math.min(SLED_END.y - sled.y, speed * dt), next = { x: sled.x, y: sled.y + dy }, others = s.units.filter(u => alive(u) && !sled.operatorIds.includes(u.id));
  if (!clearSegmentWarRts25dV234(s.terrain, sled, next, 27, s.power) || others.some(u => dist(u, next) < u.radius + 29) || !m.survivor.carrierId && ["stranded", "waiting"].includes(m.survivor.phase) && dist(next, m.survivor) < 38) return;
  if (people.some(u => { const p = { x: u.x, y: u.y + dy }; return !clearSegmentWarRts25dV234(unitTerrain(s, u), u, p, u.radius, s.power) || others.some(v => dist(v, p) < u.radius + v.radius + .5); })) return;
  sled.y = next.y; sled.distanceTravelled = sled.y - CONVOY.y; sled.moving = dy > 0;
  for (const u of people) { u.y += dy; u.facing = Math.PI / 2; halt(u); }
  const order = m.orders.find(o => o.operation === "haul")!; for (const u of people) order.slots[u.id] = pt(u);
  if (sled.y >= SLED_END.y - 1e-7) { sled.phase = "returned"; sled.status = "extracted"; sled.returnedAt = s.time; release(s, new Set(sled.operatorIds)); note(s, "La charge unique a parcouru toute la ligne et rejoint l’aire du refuge ; les porteurs doivent encore rentrer."); }
}
function crack(s: WarRtsStateV243, p: WarRtsIcePlateV243, stage: CrackInternalV243["stage"]) {
  const m = s.missionV243!, point = { x: p.x + p.width / 2, y: p.y + p.height / 2 };
  const heardByUnitIds = s.units.filter(u => alive(u) && dist(u, point) <= B.hearingRadius).map(u => u.id);
  m.cracks = [...m.cracks, { id: id(`crack-${m.nextCrack++}`), at: s.time, heardByUnitIds, plateId: p.id, stage }].slice(-64);
  if (heardByUnitIds.some(uid => s.units.find(u => u.id === uid)?.side === "ally")) note(s, stage === "warning" ? "Un craquement a été entendu à portée. Le son ne mesure ni la charge ni la stabilité d’un appui hors de vue." : "Un fracas de glace a été entendu à portée ; il faut une vue actuelle pour constater la rupture.");
}
function processIce(s: WarRtsStateV243, dt: number) {
  const m = s.missionV243!;
  for (const p of m.plates) {
    if (p.brokenAt !== null) continue;
    p.load = plateLoad(s, p); p.capacity = capacity(s, p);
    if (p.load > p.capacity) { if (p.stress <= 1e-8) { p.warningAt = s.time; crack(s, p, "warning"); } p.stress = Math.min(B.crackSeconds, p.stress + dt); }
    else p.stress = Math.max(0, p.stress - dt * .5);
    if (p.stress < B.crackSeconds - 1e-8) continue;
    p.stress = B.crackSeconds; p.brokenAt = s.time; p.phase = "broken"; p.capacity = 0; crack(s, p, "broken");
    for (const u of s.units.filter(u => alive(u) && within(u, p))) { u.hp = 0; u.status = "down"; halt(u); }
    if (within(m.survivor, p) && m.survivor.phase !== "safe") { Object.assign(m.survivor, { hp: 0, phase: "lost", carrierId: null, moving: false, lostAt: s.time }); }
    if (within(m.sled, p) && m.sled.phase !== "returned") { release(s, new Set(m.sled.operatorIds)); Object.assign(m.sled, { phase: "lost", status: "lost", operatorIds: [], moving: false, lostAt: s.time }); }
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
  }
}
const APPROACH = { ledge: [{ x: 1810, y: 770 }, { x: 1810, y: 1390 }, { x: 1490, y: 1510 }, { x: 1112, y: 1550 }], moraine: [{ x: 265, y: 790 }, { x: 265, y: 1370 }, { x: 1112, y: 1550 }], withdraw: [{ x: 2070, y: 330 }] } as const;
function enemies(s: WarRtsStateV243) {
  const m = s.missionV243!; if (s.time < B.enemyProbeAt || s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .6;
  for (const p of m.rivalPlans) {
    const u = s.units.find(v => v.id === p.unitId)!; if (!alive(u)) continue;
    for (const plate of m.plates) if (plate.brokenAt !== null && seen(s, u, { x: plate.x + plate.width / 2, y: plate.y + plate.height / 2 }) && !p.knownBrokenPlateIds.includes(plate.id)) p.knownBrokenPlateIds.push(plate.id);
    const contacts = allies(s).filter(a => seen(s, u, a)).sort((a, b) => dist(u, a) - dist(u, b));
    if (u.hp < u.maxHp * .25 && contacts.length >= 2) { p.approach = "withdraw"; p.waypoint = 0; }
    if (p.approach === "withdraw") { if (near(s, u, APPROACH.withdraw[0], 38)) { u.status = "evacuated"; halt(u); } else if (!u.path.length || u.order.kind !== "move") route(s, u, APPROACH.withdraw[0]); continue; }
    if (contacts.length) { const target = contacts[0]; p.lastContact = { ...pt(target), unitId: target.id, observedAt: s.time }; p.approach = "contact"; u.order = { kind: "attack", targetId: target.id, point: pt(target) }; if (dist(u, target) > u.range) { const q = free(unitTerrain(s, u), target, [], u.radius); u.path = findPathWarRts25dV234(unitTerrain(s, u), u, q, u.radius, s.power) ?? []; } continue; }
    if (p.approach === "contact" && p.lastContact && s.time - p.lastContact.observedAt < 12 && dist(u, p.lastContact) > 24) { route(s, u, p.lastContact); continue; }
    if (p.approach === "contact") { p.approach = u.unitId === "W3-U24" ? "ledge" : "moraine"; p.waypoint = u.y > 1360 ? 2 : 0; }
    const way = APPROACH[p.approach]; if (dist(u, way[p.waypoint]) < 30 && p.waypoint < way.length - 1) p.waypoint++;
    if (!u.path.length || u.order.kind !== "move") route(s, u, way[p.waypoint]);
  }
}
function evacuate(s: WarRtsStateV243, u: WarRtsUnitV234) {
  const p = s.missionV243!.survivor;
  if (p.carrierId === u.id) { Object.assign(p, pt(u), { phase: "safe", carrierId: null, returnedAt: s.time, moving: false }); }
  u.status = "evacuated"; halt(u); release(s, new Set([u.id]));
}
function success(s: WarRtsStateV243) { const m = s.missionV243!; return m.choice !== null && m.plates.every(p => p.probedAt !== null) && m.survivor.phase === "safe" && (m.choice === "people" || m.sled.phase === "returned"); }
function finish(s: WarRtsStateV243, phase: "victory" | "retreat" | "defeat") { const m = s.missionV243!; release(s, new Set(m.sled.operatorIds)); s.phase = phase; m.orders = []; m.extraction.requestedUnitIds = []; for (const u of s.units) halt(u); m.survivor.moving = false; settleWarRtsStateV236(s); sync(s); controls(s); observe(s); note(s, m.report.summary); }
function extraction(s: WarRtsStateV243) { for (const uid of [...s.missionV243!.extraction.requestedUnitIds]) { const u = s.units.find(v => v.id === uid)!; if (near(s, u, EXIT, B.exitRadius) && !contested(s, EXIT)) evacuate(s, u); } if (!allies(s).length) finish(s, s.units.some(u => u.side === "ally" && u.status === "evacuated") ? success(s) ? "victory" : "retreat" : "defeat"); }
export function stepWarRts25dV243(current: WarRtsStateV243, seconds: number): WarRtsStateV243 {
  if (!current.missionV243) return { ...stepWarRts25dV242(current, seconds), missionV243: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current); const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let i = 0; i < count && s.phase === "active"; i++) {
    sync(s); controls(s); s = { ...stepWarRts25dV236(s, dt), missionV237: s.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null, missionV243: s.missionV243 };
    processPatient(s, dt); release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id))); sync(s); processOrders(s, dt); processHaul(s, dt); processIce(s, dt); enemies(s); settleWarRtsStateV236(s); sync(s); observe(s); extraction(s); sync(s); controls(s);
  }
  return s;
}
export function warRtsUnitLevelV243(s: WarRtsStateV243, unit: WarRtsUnitV234 | string): WarRtsLevelIdV239 { const u = typeof unit === "string" ? s.units.find(u => u.id === unit) : unit; return s.missionV243 ? u && within(u, LEDGE) ? 1 : 0 : warRtsUnitLevelV242(s, unit); }
export function warRtsUnitStateV243(s: WarRtsStateV243, unit: WarRtsUnitV234 | string): ReturnType<typeof warRtsUnitStateV242> { return warRtsUnitStateV242(s, unit); }
export function warRtsUnitAvailableV243(s: WarRtsStateV243, unit: WarRtsUnitV234 | string) { return warRtsUnitStateV243(s, unit) === "available"; }
export function warRtsPointElevationV243(s: WarRtsStateV243, p: Point, options: { unitId?: string; level?: number } = {}) { return s.missionV243 ? elevationWarRts25dV234(s.terrain, p) + ledgeHeight(p) : warRtsPointElevationV242(s, p, options); }
export function warRtsVisiblePointV243(s: WarRtsStateV243, p: Point, atLevel = p.level ?? 0) { return s.missionV243 ? (atLevel === 0 || atLevel === 1 && within(p, LEDGE)) && visiblePointWarRts25dV234(s, { ...p, level: atLevel }) : warRtsVisiblePointV242(s, p, atLevel); }
export function warRtsMissionSignalActiveV243(s: WarRtsStateV243, targetId: string) { return s.missionV243 ? false : warRtsMissionSignalActiveV242(s, targetId); }
const plateText: Record<WarRtsIcePlateViewV243["phase"], string> = { unknown: "sondage nécessaire", sound: "surface intacte", cracked: "surface fissurée", broken: "plaque rompue", braced: "appui renforcé" };
const sledText: Record<WarRtsIceSledV243["phase"], string> = { stuck: "immobilisée", ready: "prête à la traction", hauling: "en traction", released: "traction interrompue", returned: "ramenée au refuge", lost: "perdue dans la rupture" };
const survivorText: Record<WarRtsIceSurvivorV243["phase"], string> = { stranded: "bloqué au convoi", carried: "porté", waiting: "déposé sur un appui", safe: "revenu au refuge", lost: "perdu dans la rupture" };
export function warRtsMissionContractV243(s: WarRtsStateV243): WarRtsCommonMissionV243 {
  if (!s.missionV243) return { ...warRtsMissionContractV242(s), ice: null };
  const m = s.missionV243!, isKnownUnit = (uid: string) => { const u = s.units.find(u => u.id === uid)!; return u.side === "ally" || visible(s, u); };
  const sledVisible = m.sled.operatorIds.length > 0 || m.sled.phase === "returned" || visible(s, m.sled), survivorVisible = m.survivor.carrierId !== null || m.survivor.phase === "safe" || visible(s, m.survivor);
  const sled = sledVisible ? m.sled : m.sledSighting?.value ?? null, survivor = survivorVisible ? m.survivor : m.survivorSighting?.value ?? null;
  const routes = m.routes.map(r => ({ ...r, occupiedUnitIds: r.occupiedUnitIds.filter(isKnownUnit), crossedUnitIds: r.crossedUnitIds.filter(isKnownUnit) }));
  const ice: WarRtsIcePresentationV243 = { mandate: "Mandat local : ramener les personnes du convoi ; la charge n’est tirée que si ses appuis sont préparés.", choice: m.choice,
    plates: m.plates.map(p => { const current = visible(s, { x: p.x + p.width / 2, y: p.y + p.height / 2 }), old = m.plateSightings.find(v => v.value.id === p.id), v = current ? p : old?.value, measured = v?.probedAt !== null && v?.probedAt !== undefined; return { id: p.id, label: p.label, ...pt(p), width: p.width, height: p.height, probeProgress: p.probeProgress, braceProgress: p.braceProgress, probedAt: p.probedAt, phase: v?.phase ?? "unknown", capacity: measured ? v!.capacity : null, load: measured ? v!.load : null, stress: measured ? v!.stress : null, visible: current, known: !!v, observedAt: current ? s.time : old?.observedAt ?? null }; }),
    sled: sled ? structuredClone(sled) : null, sledVisible, sledObservedAt: sledVisible ? s.time : m.sledSighting?.observedAt ?? null,
    survivor: survivor ? structuredClone(survivor) : null, survivorVisible, survivorObservedAt: survivorVisible ? s.time : m.survivorSighting?.observedAt ?? null,
    support: { ...m.support, operatorIds: [...m.support.operatorIds] }, refuge: { ...EXIT, radius: B.exitRadius }, guard: { ...m.guard, operatorIds: [...m.guard.operatorIds] }, wind: { phase: m.weather.phase, remaining: m.weather.remaining }, routes,
    cracks: m.cracks.map(c => ({ id: c.id, at: c.at, heardByUnitIds: c.heardByUnitIds.filter(uid => s.units.find(u => u.id === uid)?.side === "ally") })).filter(c => c.heardByUnitIds.length) };
  return { version: 243, mode: m.mode, sourceId: m.sourceId, sourceCells: [...m.sourceCells], objects: [...(sled ? [structuredClone(sled)] : []), { ...m.braceKit }], devices: [ice.support], orders: structuredClone(m.orders), extraction: structuredClone(m.extraction), report: structuredClone(m.report), weather: structuredClone(m.weather), routes, hazards: [], transports: [], groups: [], levels: m.levels, connections: m.connections.map(c => ({ ...c, occupiedUnitIds: c.occupiedUnitIds.filter(isKnownUnit) })), unitLevels: Object.fromEntries(Object.entries(m.unitLevels).filter(([uid]) => isKnownUnit(uid))), transits: [], boarding: null, tide: null, separated: null, prey: null, cargo: null, beacon: null, ford: null, ice };
}
export function warRtsMissionActionsV243(s: WarRtsStateV243, ids: readonly string[] = []): WarRtsMissionActionV243[] { if (!s.missionV243) return warRtsMissionActionsV242(s, ids); return specs(s).map(a => { const why = reason(s, a, ids); return { id: a.id, targetId: a.targetId, label: a.label, enabled: !why, reason: why || "Trajet, rôle, mains libres et contact physique vérifiés", requiredSeconds: a.seconds, costRav: 0 }; }); }
export function warRtsMissionTargetsV243(s: WarRtsStateV243): WarRtsMissionTargetV243[] {
  if (!s.missionV243) return warRtsMissionTargetsV242(s);
  const m = s.missionV243!, ice = warRtsMissionContractV243(s).ice!, out: WarRtsMissionTargetV243[] = [], add = (t: WarRtsMissionTargetV243) => out.push({ ...t, level: t.level ?? 0, elevation: warRtsPointElevationV243(s, t), sourceId: SOURCE });
  for (const p of ice.plates) add({ id: p.id, label: p.label, x: p.x + p.width / 2, y: p.y + p.height / 2, width: p.width, height: p.height, kind: "hazard", known: true, status: `${p.visible ? "Vue actuelle" : p.observedAt === null ? "État encore inconnu" : `Dernière vue à ${p.observedAt.toFixed(1)} s`} · ${plateText[p.phase]}`, progress: p.probeProgress, required: B.probeSeconds, ...(p.phase === "unknown" ? {} : { visualId: `mission-ice-${p.phase === "braced" ? "sound" : p.phase}` }) });
  add({ ...pt(m.support), id: m.support.id, label: m.support.label, kind: "device", known: true, status: m.support.phase === "ready" ? "Kit fini installé" : "U19 au contact après les deux sondages", progress: m.support.progress, required: m.support.required, ...(m.support.phase === "ready" ? { visualId: "mission-ice-support-braced" } : {}) });
  if (ice.sled) add({ ...pt(ice.sled), id: ice.sled.id, label: ice.sled.label, kind: "object", known: true, status: `${ice.sledVisible ? "" : `Dernier constat à ${ice.sledObservedAt!.toFixed(1)} s · `}${sledText[ice.sled.phase]}`, visualId: `mission-convoy-sled-${Math.cos(ice.sled.facing) - Math.sin(ice.sled.facing) < 0 ? "left" : "right"}`, progress: ice.sled.distanceTravelled, required: ice.sled.totalDistance });
  if (ice.survivor) add({ ...pt(ice.survivor), id: ice.survivor.id, label: ice.survivor.label, kind: "unit", known: true, status: `${ice.survivorVisible ? "" : `Dernier constat à ${ice.survivorObservedAt!.toFixed(1)} s · `}${survivorText[ice.survivor.phase]}`, carrierId: ice.survivor.carrierId });
  add({ ...GUARD, id: id("guard-post"), label: "Garde mobile du retour", kind: "device", known: true, radius: m.guard.radius, status: `${m.guard.operatorIds.length} garde(s) présente(s)` });
  for (const r of ice.routes) add({ ...r, kind: "route", known: true, status: `${r.capacity} passage(s) · charge individuelle ${r.maxLoad} au plus` });
  for (const c of m.connections) add({ ...pt(c.from), id: c.id, label: c.label, kind: "connection", known: true, status: "Rampe physique ; corniche limitée à une personne légère" });
  add({ ...EXIT, id: id("extraction"), label: "Refuge au sud", kind: "extraction", known: true, radius: B.exitRadius, status: `${m.extraction.extractedUnitIds.length}/${m.extraction.nominatedUnitIds.length} chasseur(s) revenu(s)` }); return out;
}
export function warRtsMissionObjectivesV243(s: WarRtsStateV243): WarRtsMissionObjectiveV243[] {
  if (!s.missionV243) return warRtsMissionObjectivesV242(s); const m = s.missionV243!, ice = warRtsMissionContractV243(s).ice!;
  const objective = (key: string, title: string, progress: number, required: number, status: string, targetId?: string): WarRtsMissionObjectiveV243 => ({ id: id(key), title, progress, required, completed: progress >= required, status, targetId });
  return [objective("objective-choice", "Annoncer la priorité locale du départ", m.choice ? 1 : 0, 1, m.choice === "people" ? "Personnes d’abord ; les objets laissés restent localisés" : m.choice === "cargo" ? "Personnes et charge principale" : "Deux issues physiques, choisies avant les travaux"),
    objective("objective-probe", "Faire sonder les deux plaques par U24", m.plates.filter(p => p.probedAt !== null).length, 2, "Sondage acquis ; état courant soumis à la vue et à la charge", m.plates[0].id),
    objective("objective-patient", "Ramener le blessé source avec U17", ice.survivor?.phase === "safe" ? 1 : 0, 1, ice.survivor ? `${ice.survivorVisible ? "État actuel" : "Dernier état constaté"} : ${survivorText[ice.survivor.phase]}` : "Rejoindre le convoi pour constater son état", m.survivor.id),
    ...(m.choice === "cargo" ? [objective("objective-sled", "Ramener la même charge avec deux U19", ice.sled?.phase === "returned" ? 1 : 0, 1, "Kit fini, traction continue et appuis sous charge réelle", m.sled.id)] : []),
    objective("objective-return", "Ramener les chasseurs survivants", m.extraction.extractedUnitIds.length, m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, `${m.extraction.lostUnitIds.length} perte(s) enregistrée(s) ; aucune compensation automatique`, id("extraction"))];
}
export function warRtsMissionExitV243(s: WarRtsStateV243, uid: string): (Point & { radius: number }) | null { return !s.missionV243 ? warRtsMissionExitV242(s, uid) : s.units.some(u => u.id === uid && u.side === "ally" && alive(u)) ? { ...EXIT, radius: B.exitRadius } : null; }
export function warRtsMissionCanRetreatV243(s: WarRtsStateV243) { return !s.missionV243 ? warRtsMissionCanRetreatV242(s) : s.phase === "active" && (s.missionV243.extraction.extractedUnitIds.length > 0 || !contested(s, EXIT) && allies(s).some(u => near(s, u, EXIT, B.exitRadius))); }

export function serializeWarRts25dV243(s: WarRtsStateV243): string {
  const m = s.missionV243;
  if (!m) return JSON.stringify({ version: 243, field: JSON.parse(serializeWarRts25dV242(s)), missionV243: null });
  const field = JSON.parse(serializeWarRts25dV236(s)); field.field.field.explored.sort();
  return JSON.stringify({ version: 243, field, missionV243: {
    version: 243, sourceId: SOURCE, choice: m.choice, choiceAt: m.choiceAt, plates: m.plates, plateSightings: m.plateSightings,
    sled: m.sled, sledSighting: m.sledSighting, survivor: m.survivor, survivorSighting: m.survivorSighting,
    support: { phase: m.support.phase, progress: m.support.progress }, braceKit: { status: m.braceKit.status, destinationId: m.braceKit.destinationId },
    cracks: m.cracks, nextCrack: m.nextCrack, rivalPlans: m.rivalPlans, nextEnemyAt: m.nextEnemyAt, orders: m.orders,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const list = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length && new Set(v).size === v.length && v.every(uid => typeof uid === "string" && allowed.includes(uid));
function constants(v: Record<string, unknown>, template: object, mutable: string[]) { const base = template as Record<string, unknown>; return same(Object.keys(v).sort(), Object.keys(base).sort()) && Object.keys(base).every(k => mutable.includes(k) || JSON.stringify(v[k]) === JSON.stringify(base[k])); }
function inherited(s: WarRtsStateV242): WarRtsStateV243 { if (s.mission.id === SOURCE) s.missionV237.mode = "legacy"; return { ...s, missionV243: null }; }
export function restoreWarRts25dV243(raw: unknown, rules: Rules): WarRtsStateV243 | null {
  try {
    if (typeof raw === "string" && raw.length > 2400000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237, 238, 239, 240, 241, 242].includes(Number(saved.version))) { const old = restoreWarRts25dV242(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 243 || !record(saved.field)) return null;
    if (saved.missionV243 === null) { if (saved.field.version !== 242) return null; const old = restoreWarRts25dV242(saved.field, rules); return old ? inherited(old) : null; }
    const data = saved.missionV243;
    if (!record(data) || data.version !== 243 || data.sourceId !== SOURCE || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field)) return null;
    const rawField = saved.field.field.field;
    if (rawField.missionId !== SOURCE || !num(rawField.time, 0, 259200) || !Array.isArray(rawField.units) || rawField.units.length > 100 || !rawField.units.every(u => record(u) && typeof u.id === "string" && finite(u))) return null;
    const template = createWarRts25dV243(SOURCE, rules), m = template.missionV243!, time = rawField.time, stamp = (v: unknown, at = time): v is number | null => v === null || num(v, 0, at);
    const rawUnits = rawField.units as (Record<string, unknown> & Point & { id: string })[], allyIds = template.units.filter(u => u.side === "ally").map(u => u.id), enemyIds = template.units.filter(u => u.side === "enemy").map(u => u.id), ids = template.units.map(u => u.id);
    if (![null, "people", "cargo"].includes(data.choice as null) || !stamp(data.choiceAt) || (data.choice === null) !== (data.choiceAt === null)) return null;
    m.choice = data.choice as typeof m.choice; m.choiceAt = data.choiceAt;
    const validPlate = (v: unknown, p: WarRtsIcePlateV243, at: number): v is WarRtsIcePlateV243 => {
      if (!record(v) || !constants(v, p, ["phase", "capacity", "load", "stress", "probeProgress", "braceProgress", "probedAt", "bracedAt", "warningAt", "brokenAt"]) || !num(v.load, 0, 40) || !num(v.stress, 0, B.crackSeconds) || !num(v.probeProgress, 0, B.probeSeconds) || !num(v.braceProgress, 0, B.braceSeconds) || v.probeProgress > at + 1e-5 || v.braceProgress > at + 1e-5 || !stamp(v.probedAt, at) || !stamp(v.bracedAt, at) || !stamp(v.warningAt, at) || !stamp(v.brokenAt, at)) return false;
      if ((v.probedAt !== null) !== (v.probeProgress === B.probeSeconds) || v.probedAt !== null && v.probedAt < (m.choiceAt ?? 0) + B.probeSeconds - 1e-5 || v.bracedAt !== null && (p.id !== m.plates[0].id || v.braceProgress !== B.braceSeconds || v.probedAt === null || v.bracedAt < v.probedAt + B.braceSeconds - 1e-5) || p.id !== m.plates[0].id && (v.braceProgress !== 0 || v.bracedAt !== null) || v.brokenAt !== null && (v.warningAt === null || v.brokenAt < v.warningAt + B.crackSeconds - 1 / 30 - 1e-5 || v.stress !== B.crackSeconds)) return false;
      const expectedPhase = v.brokenAt !== null ? "broken" : v.bracedAt !== null ? "braced" : v.stress > 0 || p.id === m.plates[0].id ? "cracked" : "sound", expectedCapacity = v.brokenAt !== null ? 0 : v.bracedAt !== null ? B.bracedCapacity : p.id === m.plates[0].id ? wind(at).phase === "active" ? 2 : 3 : 8;
      return v.phase === expectedPhase && v.capacity === expectedCapacity;
    };
    if (!Array.isArray(data.plates) || data.plates.length !== 2) return null;
    for (const [i, p] of m.plates.entries()) { const v = data.plates[i]; if (!validPlate(v, p, time)) return null; Object.assign(p, v); }
    if (m.choice === null && m.plates.some(p => p.probeProgress > 0 || p.braceProgress > 0) || m.plates[0].bracedAt !== null && m.plates.some(p => p.probedAt === null || p.probedAt > m.plates[0].bracedAt! - B.braceSeconds + 1e-5)) return null;
    const escaped = rawUnits.filter(u => u.status === "evacuated" && enemyIds.includes(u.id)).map(u => u.id);
    if (escaped.some(uid => dist(rawUnits.find(u => u.id === uid)!, APPROACH.withdraw[0]) > 38 + 1e-5)) return null;
    const field = restoreWarRts25dV236(saved.field, rules, { missionManaged: true, managedEscortId: m.survivor.id, missionDepotPoint: EXIT, terrain: terrain(template), evacuatedEnemyIds: escaped, downInDynamicSolids: true, buriedDropAreas: m.plates.filter(p => p.brokenAt !== null), unitLevels: Object.fromEntries(rawUnits.map(u => [u.id, within(u, LEDGE) ? 1 : 0])) });
    if (!field || field.mission.id !== SOURCE || field.units.length !== template.units.length || field.logisticsV235.reinforcements.length || field.objectives.some(o => o.completed || o.progress !== 0) || field.escort !== null || field.extractionRequested) return null;
    const s: WarRtsStateV243 = { ...field, missionV237: template.missionV237, missionV238: null, missionV239: null, missionV240: null, missionV241: null, missionV242: null, missionV243: m };
    const validSled = (v: unknown, at: number): v is WarRtsIceSledV243 => {
      if (!record(v) || !finite(v) || !constants(v, m.sled, ["x", "y", "phase", "status", "operatorIds", "moving", "distanceTravelled", "attachedAt", "returnedAt", "lostAt"]) || !["stuck", "ready", "hauling", "released", "returned", "lost"].includes(String(v.phase)) || !list(v.operatorIds, allyIds.filter(uid => s.units.find(u => u.id === uid)?.unitId === "W3-U19")) || typeof v.moving !== "boolean" || !num(v.distanceTravelled, 0, m.sled.totalDistance) || !stamp(v.attachedAt, at) || !stamp(v.returnedAt, at) || !stamp(v.lostAt, at)) return false;
      if (v.x !== CONVOY.x || Math.abs(v.y - CONVOY.y - v.distanceTravelled) > 1e-5 || v.distanceTravelled > Math.max(0, at - (v.attachedAt ?? at) + 1 / 30) * B.haulSpeed + 1e-4 || (v.phase === "hauling") !== (v.operatorIds.length === 2) || v.phase !== "hauling" && v.operatorIds.length !== 0 || v.moving && v.phase !== "hauling" || (v.phase === "returned") !== (v.returnedAt !== null) || (v.phase === "lost") !== (v.lostAt !== null) || v.status !== (v.phase === "returned" ? "extracted" : v.phase === "lost" ? "lost" : "ground")) return false;
      if (["stuck", "ready"].includes(String(v.phase)) && (v.distanceTravelled !== 0 || v.attachedAt !== null) || ["hauling", "released", "returned"].includes(String(v.phase)) && v.attachedAt === null || v.attachedAt !== null && (m.plates[0].bracedAt === null || v.attachedAt < m.plates[0].bracedAt + B.attachSeconds - 1e-5) || v.phase === "stuck" && m.plates[0].bracedAt !== null && at >= m.plates[0].bracedAt || v.phase === "returned" && Math.abs(v.y - SLED_END.y) > 1e-5 || v.phase === "lost" && !m.plates.some(p => p.brokenAt !== null && p.brokenAt === v.lostAt && within(v, p))) return false;
      return true;
    };
    const validPatient = (v: unknown, at: number): v is WarRtsIceSurvivorV243 => {
      if (!record(v) || !finite(v) || !constants(v, m.survivor, ["x", "y", "hp", "phase", "carrierId", "facing", "moving", "motionSeconds", "distanceTravelled", "securedAt", "returnedAt", "lostAt"]) || !["stranded", "carried", "waiting", "safe", "lost"].includes(String(v.phase)) || !num(v.hp, 0, m.survivor.initialHp) || !num(v.facing, -Math.PI * 2, Math.PI * 2) || typeof v.moving !== "boolean" || !num(v.motionSeconds, 0, at) || !num(v.distanceTravelled, 0, at * 100) || !stamp(v.securedAt, at) || !stamp(v.returnedAt, at) || !stamp(v.lostAt, at) || v.carrierId !== null && (typeof v.carrierId !== "string" || !allyIds.includes(v.carrierId) || s.units.find(u => u.id === v.carrierId)?.unitId !== "W3-U17")) return false;
      if ((v.phase === "carried") !== (v.carrierId !== null) || v.moving && v.phase !== "carried" || (v.phase === "safe") !== (v.returnedAt !== null) || (v.phase === "lost") !== (v.lostAt !== null) || (v.hp === 0) !== (v.phase === "lost") || v.securedAt === null && (v.phase !== "stranded" || dist(v, { x: 1240, y: 730 }) > 1e-5 || v.distanceTravelled !== 0 || v.motionSeconds !== 0) || v.securedAt !== null && (v.securedAt < (m.choiceAt ?? 0) + B.rescueSeconds - 1e-5 || v.phase === "stranded") || v.returnedAt !== null && (v.securedAt === null || v.returnedAt < v.securedAt || dist(v, EXIT) > B.exitRadius + 1e-5) || v.phase === "lost" && !m.plates.some(p => p.brokenAt !== null && p.brokenAt === v.lostAt && within(v, p))) return false;
      return num(v.x, 0, s.terrain.width) && num(v.y, 0, s.terrain.height);
    };
    if (!validSled(data.sled, time) || !validPatient(data.survivor, time)) return null;
    Object.assign(m.sled, data.sled); Object.assign(m.survivor, data.survivor);
    if (m.survivor.carrierId) { const u = s.units.find(u => u.id === m.survivor.carrierId)!; if (!alive(u) || dist(u, m.survivor) > 1e-5 || s.logisticsV235.carriedRav[u.id] > 0 || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id)) return null; }
    if (m.survivor.phase !== "lost" && !canStandWarRts25dV234(s.terrain, m.survivor, 0, true) || m.survivor.phase === "safe" && !s.units.some(u => u.side === "ally" && u.status === "evacuated" && dist(u, m.survivor) < 1e-5)) return null;
    if (!record(data.support) || !["idle", "working", "ready"].includes(String(data.support.phase)) || !num(data.support.progress, 0, B.braceSeconds) || data.support.progress !== m.plates[0].braceProgress || (data.support.phase === "ready") !== (m.plates[0].bracedAt !== null) || data.support.phase === "idle" && data.support.progress !== 0 || !record(data.braceKit) || data.braceKit.status !== (m.plates[0].bracedAt === null ? "ground" : "delivered") || data.braceKit.destinationId !== (m.plates[0].bracedAt === null ? null : m.plates[0].id)) return null;
    Object.assign(m.support, data.support); Object.assign(m.braceKit, data.braceKit);
    if (!Array.isArray(data.plateSightings) || data.plateSightings.length > 2 || new Set(data.plateSightings.map(v => record(v) && record(v.value) ? v.value.id : null)).size !== data.plateSightings.length) return null;
    m.plateSightings = [];
    for (const v of data.plateSightings) { if (!record(v) || !record(v.value) || !num(v.observedAt, 0, time)) return null; const value = v.value, p = m.plates.find(p => p.id === value.id); if (!p || !validPlate(value, p, v.observedAt) || value.probeProgress > p.probeProgress || value.braceProgress > p.braceProgress || (["probedAt", "bracedAt", "brokenAt"] as const).some(k => value[k] !== null && value[k] !== p[k])) return null; m.plateSightings.push({ value: structuredClone(value), observedAt: v.observedAt }); }
    if (data.sledSighting !== null) { const v = data.sledSighting; if (!record(v) || !num(v.observedAt, 0, time) || !validSled(v.value, v.observedAt) || v.value.distanceTravelled > m.sled.distanceTravelled || v.value.attachedAt !== null && v.value.attachedAt !== m.sled.attachedAt) return null; m.sledSighting = { value: structuredClone(v.value), observedAt: v.observedAt }; }
    if (data.survivorSighting !== null) { const v = data.survivorSighting; if (!record(v) || !num(v.observedAt, 0, time) || !validPatient(v.value, v.observedAt) || v.value.distanceTravelled > m.survivor.distanceTravelled || v.value.securedAt !== null && v.value.securedAt !== m.survivor.securedAt) return null; m.survivorSighting = { value: structuredClone(v.value), observedAt: v.observedAt }; }
    if (!Array.isArray(data.cracks) || data.cracks.length > 64 || !integer(data.nextCrack, 1, 1000000)) return null;
    m.cracks = []; let previousAt = 0, previousId = 0;
    for (const c of data.cracks) { if (!record(c) || typeof c.id !== "string" || !num(c.at, previousAt, time) || !list(c.heardByUnitIds, ids) || !["warning", "broken"].includes(String(c.stage))) return null; const number = Number(c.id.slice(id("crack-").length)), plate = m.plates.find(p => p.id === c.plateId); if (c.id !== id(`crack-${number}`) || !integer(number, previousId + 1, data.nextCrack - 1) || !plate || c.stage === "broken" && plate.brokenAt !== c.at) return null; m.cracks.push({ id: c.id, at: c.at, heardByUnitIds: [...c.heardByUnitIds], plateId: plate.id, stage: c.stage as CrackInternalV243["stage"] }); previousAt = c.at; previousId = number; }
    m.nextCrack = data.nextCrack;
    if (!Array.isArray(data.rivalPlans) || data.rivalPlans.length !== m.rivalPlans.length || !num(data.nextEnemyAt, 0, time + .6 + 1e-5)) return null;
    for (const [i, p] of m.rivalPlans.entries()) { const v = data.rivalPlans[i]; if (!record(v) || v.unitId !== p.unitId || !["ledge", "moraine", "contact", "withdraw"].includes(String(v.approach)) || !integer(v.waypoint, 0, v.approach === "withdraw" ? 0 : v.approach === "moraine" ? 2 : 3) || !list(v.knownBrokenPlateIds, m.plates.filter(p => p.brokenAt !== null).map(p => p.id))) return null; let lastContact: RivalPlanV243["lastContact"] = null; if (v.lastContact !== null) { const c = v.lastContact; if (!record(c) || !finite(c) || typeof c.unitId !== "string" || !allyIds.includes(c.unitId) || !num(c.observedAt, B.enemyProbeAt, time) || !canStandWarRts25dV234(m.originalTerrain, c, 0, true)) return null; lastContact = { ...pt(c), unitId: c.unitId, observedAt: c.observedAt }; } if (v.approach === "contact" && !lastContact || escaped.includes(p.unitId) && v.approach !== "withdraw") return null; Object.assign(p, { approach: v.approach, waypoint: v.waypoint, lastContact, knownBrokenPlateIds: [...v.knownBrokenPlateIds] }); }
    m.nextEnemyAt = data.nextEnemyAt; sync(s); controls(s);
    if (s.units.some(u => alive(u) && !canStandWarRts25dV234(unitTerrain(s, u), u, u.radius, s.power) || u.status === "down" && !canStandWarRts25dV234(m.originalTerrain, u, 0, true))) return null;
    if (s.units.filter(u => alive(u) && within(u, LEDGE_GATE)).length > 1) return null;
    if (!Array.isArray(data.orders) || data.orders.length > allyIds.length) return null;
    const assigned = new Set<string>(); m.orders = [];
    for (const o of data.orders) {
      if (!record(o) || typeof o.actionId !== "string" || m.orders.some(v => v.actionId === o.actionId) || !list(o.unitIds, allyIds) || !record(o.slots) || !same(Object.keys(o.slots).sort(), [...o.unitIds].sort()) || !["approach", "working", "maintain"].includes(String(o.phase))) return null;
      const a = specs(s).find(v => v.id === o.actionId);
      if (!a || a.operation.startsWith("choose-") || o.operation !== a.operation || o.level !== 0 || o.targetId !== a.targetId || o.required !== a.seconds || !num(o.progress, 0, a.seconds) || o.progress > time + 1e-5 || o.unitIds.length < a.minimum || o.unitIds.length > a.count || o.phase === "maintain" && !["haul", "guard"].includes(a.operation) || o.phase === "working" && a.operation === "guard") return null;
      if (a.operation === "probe" && (m.plates.find(p => p.id === a.targetId)!.probedAt !== null || o.progress !== m.plates.find(p => p.id === a.targetId)!.probeProgress) || a.operation === "brace" && (m.plates[0].bracedAt !== null || o.progress !== m.support.progress) || a.operation === "rescue" && !["stranded", "waiting"].includes(m.survivor.phase) || a.operation === "haul" && ((o.phase === "maintain") !== (m.sled.phase === "hauling") || o.phase === "maintain" && (!same(o.unitIds, m.sled.operatorIds) || o.progress !== B.attachSeconds))) return null;
      const slots: Record<string, Point> = {};
      for (const [i, uid] of o.unitIds.entries()) { const u = s.units.find(u => u.id === uid)!, p = o.slots[uid], at = a.operation === "haul" ? towSlot(m.sled, i) : a.point; if (assigned.has(uid) || !alive(u) || a.roles.length && !a.roles.includes(u.unitId) || !finite(p) || dist(p, at) > (a.operation === "haul" ? 5 : B.interactionRadius + 1e-5) || !canStandWarRts25dV234(unitTerrain(s, u), p, u.radius, true) || (a.operation !== "haul" || o.phase !== "maintain") && !emptyHands(s, u) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || s.tacticsV236.orders.some(t => t.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid) || a.operation === "haul" && o.phase === "maintain" && dist(u, p) > 1e-5) return null; assigned.add(uid); slots[uid] = pt(p); }
      m.orders.push({ actionId: a.id, targetId: a.targetId, operation: a.operation as WarRtsIceOrderV243["operation"], level: 0, unitIds: [...o.unitIds], slots, phase: o.phase as WarRtsIceOrderV243["phase"], progress: o.progress, required: a.seconds });
    }
    if (m.sled.phase === "hauling" && !m.orders.some(o => o.operation === "haul" && o.phase === "maintain")) return null;
    const e = data.extraction;
    if (!record(e) || !list(e.nominatedUnitIds, allyIds) || !same(e.nominatedUnitIds, allyIds) || !list(e.requestedUnitIds, allyIds) || !list(e.extractedUnitIds, allyIds) || !list(e.lostUnitIds, allyIds) || !list(e.leftBehindUnitIds, allyIds) || !same(e.extractedUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "evacuated")) || !same(e.lostUnitIds, allyIds.filter(uid => s.units.find(u => u.id === uid)!.status === "down")) || !same(e.leftBehindUnitIds, s.phase === "active" ? [] : allies(s).map(u => u.id)) || e.requestedUnitIds.some(uid => assigned.has(uid) || !s.units.some(u => u.id === uid && alive(u)))) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...allyIds], requestedUnitIds: [...e.requestedUnitIds], extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds] };
    if (s.units.some(u => u.side === "ally" && u.status === "evacuated" && dist(u, EXIT) > B.exitRadius + 1e-5) || s.tacticsV236.structures.some(b => within(b, ICE, 85) || within(b, LEDGE_GATE, 85) || within(b, MORAINE, 85))) return null;
    if (!warRtsLogisticsBalanceV235(s).balanced || s.phase === "victory" && (!success(s) || allies(s).length || !e.extractedUnitIds.length) || s.phase === "retreat" && !e.extractedUnitIds.length || s.phase === "defeat" && (allies(s).length || e.extractedUnitIds.length) || s.phase !== "active" && (m.orders.length || e.requestedUnitIds.length)) return null;
    const savedLoads = data.plates.map(p => (p as WarRtsIcePlateV243).load); sync(s); controls(s);
    if (m.plates.some((p, i) => p.load !== savedLoads[i])) return null;
    return s;
  } catch { return null; }
}
