import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visibleWarRts25dEnemiesV234,
  visionWarRts25dV234, terrainWarRtsUnitV234,
  type WarRtsPointV234, type WarRtsUnitV234, type WarRtsTerrainV234, type WarRtsObstacleV234,
} from "./clanWarRts25dV234";
import { warRtsPostContestedV235, warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import { commandWarRts25dV236, stepWarRts25dV236, serializeWarRts25dV236, restoreWarRts25dV236, replaceWarRtsBaseTerrainV236, settleWarRtsStateV236, type WarRtsCommandV236 } from "./clanWarRtsTacticsV236";
import {
  createWarRts25dV237, commandWarRts25dV237, stepWarRts25dV237, serializeWarRts25dV237, restoreWarRts25dV237, copyWarRtsStateV237,
  warRtsMissionActionsV237, warRtsMissionTargetsV237, warRtsMissionObjectivesV237,
  type WarRtsStateV237, type WarRtsCommandV237, type WarRtsMissionObjectV237, type WarRtsMissionDeviceV237,
  type WarRtsMissionExtractionV237, type WarRtsMissionWeatherV237, type WarRtsMissionReportV237,
  type WarRtsMissionActionV237, type WarRtsMissionObjectiveV237, type WarRtsMissionTargetV237,
} from "./clanWarRtsMissionContractsV237";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
export const WAR_RTS_PHYSICAL_MISSION_IDS_V238 = ["W3-RTS01", "W3-RTS02", "W3-RTS03", "W3-RTS04", "W3-RTS05", "W3-RTS06", "W3-RTS07", "W3-RTS08", "W3-RTS12", "W3-RTS16"] as const;
export const isWarRtsPhysicalMissionV238 = (id: string) => (WAR_RTS_PHYSICAL_MISSION_IDS_V238 as readonly string[]).includes(id);
const OWN_IDS = ["W3-RTS07", "W3-RTS08", "W3-RTS12", "W3-RTS16"];
/** W3 supplies the events, roles, finite objects and success distinctions.
 * These distances, individual HP, capacities and seconds are authored balance. */
export const WAR_RTS_EXTENDED_BALANCE_V238 = {
  workSeconds: 2, disableSeconds: 6, recoverSeconds: 4, captureSeconds: 3,
  installSeconds: 6, interactionRadius: 56, exitRadius: 100,
  panelHp: 18, antennaHp: 32, signalHp: 12, transportSpeed: 82, transportDeadline: 180,
  collapseWarningAt: 35, collapseAt: 50, bridgeCapacity: 1, fordCapacity: 3,
  lightLoad: 1, heavyLoad: 2, bridgeMaxLoad: 1, fordMaxLoad: 3,
  lightCarryingSpeed: .86, heavyCarryingSpeed: .62, fordSpeed: .7,
  windBeat: 3, windVision: 144,
} as const;
export interface WarRtsMissionObjectV238 extends Omit<WarRtsMissionObjectV237, "kind" | "status"> {
  kind: WarRtsMissionObjectV237["kind"] | "relay-box" | "material" | "signal-kit";
  status: WarRtsMissionObjectV237["status"] | "destroyed";
  load: number; destinationId: string | null; eligibleRoleIds: string[];
}
export interface WarRtsMissionDeviceV238 extends Omit<WarRtsMissionDeviceV237, "kind"> {
  kind: WarRtsMissionDeviceV237["kind"] | "relay" | "antenna" | "panel" | "signal" | "marker";
  width?: number; height?: number;
}
export interface WarRtsMissionOrderV238 {
  actionId: string; targetId: string; unitIds: string[];
  phase: "approach" | "working" | "maintain"; progress: number; required: number;
  slots: Record<string, Point>; stage?: "entry" | "crossing";
}
export interface WarRtsCrossingV238 extends Point {
  id: string; label: string; kind: "bridge" | "ford";
  entry: Point; exit: Point; width: number; height: number; capacity: number; maxLoad: number;
  occupiedUnitIds: string[]; crossedUnitIds: string[];
}
export interface WarRtsCollapseV238 extends Point {
  id: string; label: string; phase: "stable" | "warning" | "collapsed";
  width: number; height: number; warnAt: number; collapseAt: number;
}
export interface WarRtsMissionGroupV238 {
  id: string; label: string; unitIds: string[]; exit: Point;
  extractedUnitIds: string[]; lostUnitIds: string[]; leftBankUnitIds: string[]; rightBankUnitIds: string[]; crossingUnitIds: string[];
}
export interface WarRtsMissionTransportV238 extends Point {
  id: string; label: string; phase: "approaching" | "holding" | "arrived" | "missed";
  path: Point[]; waypointIndex: number; deadline: number; requiredSignalIds: string[];
}
export interface WarRtsCommonMissionV238 {
  version: 237 | 238; mode: "physical" | "legacy" | "baseline";
  sourceId: string; sourceCells: string[];
  objects: (WarRtsMissionObjectV237 | WarRtsMissionObjectV238)[];
  devices: (WarRtsMissionDeviceV237 | WarRtsMissionDeviceV238)[];
  orders: WarRtsMissionOrderV238[];
  extraction: WarRtsMissionExtractionV237; weather: WarRtsMissionWeatherV237; report: WarRtsMissionReportV237;
  routes: WarRtsCrossingV238[]; hazards: WarRtsCollapseV238[]; transports: WarRtsMissionTransportV238[]; groups: WarRtsMissionGroupV238[];
}
export interface WarRtsExtendedMissionV238 extends WarRtsCommonMissionV238 {
  version: 238; mode: "physical";
  objects: WarRtsMissionObjectV238[]; devices: WarRtsMissionDeviceV238[];
  milestones: string[]; exitAssignments: Record<string, string>; nextEnemyAt: number;
  relay: { operatorId: string; phase: "working" | "fleeing" | "captured" | "escaped" | "extracted" | "down"; escortId: string | null; emission: "broadcasting" | "disabled" | "destroyed"; escapePoint: Point } | null;
  sabotageProgress: Record<string, number>;
  /** Rebuilt from the matching source, never accepted from a checkpoint. */
  originalTerrain: WarRtsTerrainV234; geometryKey: string;
}
export interface WarRtsStateV238 extends WarRtsStateV237 { missionV238: WarRtsExtendedMissionV238 | null }
export type WarRtsCommandV238 = WarRtsCommandV237;
export interface WarRtsUpdateV238 { state: WarRtsStateV238; accepted: boolean; message: string }
export type WarRts25dStateV238 = WarRtsStateV238;
export type WarRtsMissionActionV238 = WarRtsMissionActionV237;
export type WarRtsMissionObjectiveV238 = WarRtsMissionObjectiveV237;
export interface WarRtsMissionTargetV238 extends Omit<WarRtsMissionTargetV237, "kind"> {
  kind: WarRtsMissionTargetV237["kind"] | "route" | "hazard" | "transport";
  visualId?: string; radius?: number; width?: number; height?: number;
}

const B = WAR_RTS_EXTENDED_BALANCE_V238;
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV237) => s.units.filter(u => u.side === "ally" && alive(u));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const id = (s: WarRtsStateV237, name: string) => `W238-${s.mission.id}-${name}`;
const has = (s: WarRtsStateV238, name: string) => s.missionV238!.milestones.includes(id(s, name));
const mark = (s: WarRtsStateV238, name: string) => { if (!has(s, name)) s.missionV238!.milestones.push(id(s, name)); };
const within = (p: Point, r: Point & { width: number; height: number }, margin = 0) => p.x >= r.x - margin && p.x <= r.x + r.width + margin && p.y >= r.y - margin && p.y <= r.y + r.height + margin;
const near = (s: WarRtsStateV238, u: WarRtsUnitV234, p: Point, radius: number) => dist(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, 0, s.power);
const seen = (s: WarRtsStateV238, u: WarRtsUnitV234, p: Point) => dist(u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p);
const hostileNear = (s: WarRtsStateV238, p: Point, radius = 105) => s.units.some(u => u.side === "enemy" && alive(u) && !s.scenarioControl?.nonCombatantIds?.includes(u.id) && dist(u, p) <= radius && sightWarRts25dV234(s, u, p));
function note(s: WarRtsStateV238, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function clone(s: WarRtsStateV238): WarRtsStateV238 {
  const m = s.missionV238;
  return { ...copyWarRtsStateV237(s), missionV238: m ? { ...m, objects: m.objects.map(o => ({ ...o, eligibleRoleIds: [...o.eligibleRoleIds] })), devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })),
    orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: Object.fromEntries(Object.entries(o.slots).map(([k, p]) => [k, pt(p)])) })), milestones: [...m.milestones], exitAssignments: { ...m.exitAssignments }, sabotageProgress: { ...m.sabotageProgress },
    extraction: { ...m.extraction, nominatedUnitIds: [...m.extraction.nominatedUnitIds], requestedUnitIds: [...m.extraction.requestedUnitIds], extractedUnitIds: [...m.extraction.extractedUnitIds], lostUnitIds: [...m.extraction.lostUnitIds], leftBehindUnitIds: [...m.extraction.leftBehindUnitIds] },
    routes: m.routes.map(r => ({ ...r, entry: pt(r.entry), exit: pt(r.exit), occupiedUnitIds: [...r.occupiedUnitIds], crossedUnitIds: [...r.crossedUnitIds] })), hazards: m.hazards.map(h => ({ ...h })),
    transports: m.transports.map(t => ({ ...t, path: t.path.map(pt), requiredSignalIds: [...t.requiredSignalIds] })), groups: m.groups.map(g => ({ ...g, unitIds: [...g.unitIds], exit: pt(g.exit), extractedUnitIds: [...g.extractedUnitIds], lostUnitIds: [...g.lostUnitIds], leftBankUnitIds: [...g.leftBankUnitIds], rightBankUnitIds: [...g.rightBankUnitIds], crossingUnitIds: [...g.crossingUnitIds] })),
    relay: m.relay ? { ...m.relay, escapePoint: pt(m.relay.escapePoint) } : null,
    weather: { ...m.weather, screens: m.weather.screens.map(p => ({ ...p })) }, report: { ...m.report, extractedUnitIds: [...m.report.extractedUnitIds], lostUnitIds: [...m.report.lostUnitIds], leftBehindUnitIds: [...m.report.leftBehindUnitIds], objectIds: [...m.report.objectIds] } } : null };
}
function rect(name: string, p: Point & { width: number; height: number }, kind: WarRtsObstacleV234["kind"] = "rock", opaque = true): WarRtsObstacleV234 { return { id: name, ...p, kind, opaque, shape: "rect", radius: 0, elevation: opaque ? 24 : 0 }; }
function free(t: WarRtsTerrainV234, p: Point, used: Point[] = [], radius = 8): Point {
  for (let ring = 0; ring < 20; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) { const q = { x: p.x + Math.cos(k * Math.PI / 8) * ring * 14, y: p.y + Math.sin(k * Math.PI / 8) * ring * 14 }; if (canStandWarRts25dV234(t, q, radius, false) && used.every(u => dist(u, q) >= radius * 2 + 5)) return q; }
  throw new Error("Aucun accès physique au contrat source.");
}
function dev(s: WarRtsStateV238, key: string, label: string, kind: WarRtsMissionDeviceV238["kind"], point: Point, hp = 1, required: number = B.workSeconds): WarRtsMissionDeviceV238 {
  return { id: id(s, key), label, kind, ...free(s.terrain, point), radius: B.interactionRadius, phase: "idle", progress: 0, required, integrity: hp, maxIntegrity: hp, operatorIds: [], sourceId: s.mission.id };
}
function obj(s: WarRtsStateV238, key: string, label: string, kind: WarRtsMissionObjectV238["kind"], point: Point, load: number, eligible: string[], carrier: WarRtsUnitV234 | null = null, destinationId: string | null = null): WarRtsMissionObjectV238 {
  return { id: id(s, key), label, kind, ...pt(carrier ?? free(s.terrain, point)), status: carrier ? "carried" : "ground", carrierId: carrier?.id ?? null, identified: true, sourceId: s.mission.id, load, eligibleRoleIds: eligible, destinationId };
}
function group(s: WarRtsStateV238, key: string, label: string, unitIds: string[], exit: Point): WarRtsMissionGroupV238 { return { id: id(s, key), label, unitIds, exit: pt(exit), extractedUnitIds: [], lostUnitIds: [], leftBankUnitIds: [], rightBankUnitIds: [], crossingUnitIds: [] }; }

function prepareRiver(s: WarRtsStateV238) {
  const m = s.missionV238!, t = m.originalTerrain, x = t.width / 2 - 60;
  m.routes = [{ id: id(s, "bridge"), label: "Pont de racines · passage léger", kind: "bridge", x, y: s.objectives[0].y - 22, width: 120, height: 44, capacity: B.bridgeCapacity, maxLoad: B.bridgeMaxLoad, entry: { x: x - 76, y: s.objectives[0].y }, exit: { x: x + 196, y: s.objectives[0].y }, occupiedUnitIds: [], crossedUnitIds: [] },
    { id: id(s, "ford"), label: "Gué large · passage des porteurs", kind: "ford", x, y: s.objectives[1].y - 66, width: 120, height: 132, capacity: B.fordCapacity, maxLoad: B.fordMaxLoad, entry: { x: x - 76, y: s.objectives[1].y }, exit: { x: x + 196, y: s.objectives[1].y }, occupiedUnitIds: [], crossedUnitIds: [] }];
  const corridors = m.routes.map(r => ({ x: r.x - 110, y: r.y - 36, width: r.width + 220, height: r.height + 72 }));
  const touches = (o: WarRtsObstacleV234, c: typeof corridors[number]) => o.shape === "circle" ? o.x + o.radius > c.x && o.x - o.radius < c.x + c.width && o.y + o.radius > c.y && o.y - o.radius < c.y + c.height : o.x + o.width > c.x && o.x < c.x + c.width && o.y + o.height > c.y && o.y < c.y + c.height;
  const [bridge, ford] = m.routes;
  m.originalTerrain = { ...t, obstacles: [...t.obstacles.filter(o => !corridors.some(c => touches(o, c))),
    rect(id(s, "river-north"), { x, y: 0, width: 120, height: bridge.y }, "water", false),
    rect(id(s, "river-middle"), { x, y: bridge.y + bridge.height, width: 120, height: ford.y - bridge.y - bridge.height }, "water", false),
    rect(id(s, "river-south"), { x, y: ford.y + ford.height, width: 120, height: t.height - ford.y - ford.height }, "water", false)] };
  s.terrain = m.originalTerrain; s.tacticsV236.baseTerrain = m.originalTerrain;
  const a = allies(s), lightExit = free(s.terrain, { x: s.objectives[2].x, y: bridge.entry.y }), heavyExit = free(s.terrain, s.objectives[1]);
  m.groups = [group(s, "light-group", "Marqueurs légers", a.filter(u => u.unitId === "W3-U06").map(u => u.id), lightExit), group(s, "cargo-group", "Équipe des récupérateurs", a.filter(u => u.unitId === "W3-U19").map(u => u.id), heavyExit)];
  Object.assign(m.extraction, free(s.terrain, s.objectives[2]));
}
function prepareCollapse(s: WarRtsStateV238) {
  const m = s.missionV238!, t = m.originalTerrain, origin = free(t, s.objectives[1]), path = findPathWarRts25dV234(t, origin, t.extraction) ?? [];
  const points = [origin, ...path]; let total = 0; for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  let length = 0, center = { x: (origin.x + t.extraction.x) / 2, y: (origin.y + t.extraction.y) / 2 };
  for (let i = 1; i < points.length; i++) { const d = dist(points[i - 1], points[i]); if (length + d >= total / 2) { const f = (total / 2 - length) / d; center = { x: points[i - 1].x + (points[i].x - points[i - 1].x) * f, y: points[i - 1].y + (points[i].y - points[i - 1].y) * f }; break; } length += d; }
  for (const [width, height] of [[192, 144], [144, 96], [96, 72], [48, 48]]) {
    const h: WarRtsCollapseV238 = { id: id(s, "courtyard-collapse"), label: "Toiture fragilisée de la cour", x: center.x - width / 2, y: center.y - height / 2, width, height, phase: "stable", warnAt: B.collapseWarningAt, collapseAt: B.collapseAt };
    const test = { ...t, obstacles: [...t.obstacles, rect(h.id, h)] };
    if (s.logisticsV235.posts.every(p => !within(p, h, p.radius + 32)) && [origin, ...s.objectives].every(p => canStandWarRts25dV234(test, p) && findPathWarRts25dV234(test, p, t.extraction))) { m.hazards.push(h); return; }
  }
  throw new Error("L'effondrement source doit conserver un détour réel.");
}

export function createWarRts25dV238(missionId: string, rules: Rules): WarRtsStateV238 {
  const base = createWarRts25dV237(missionId, rules), s: WarRtsStateV238 = { ...base, missionV238: null };
  if (!OWN_IDS.includes(missionId)) return s;
  const entry = rules.entries.find(e => e.id === missionId && e.sheet === "Scénarios RTS"), mapId = missionId === "W3-RTS12" ? "W3-MAP06" : missionId === "W3-RTS16" ? "W3-MAP08" : "W3-MAP04";
  if (!entry || entry.fields.find(f => f.column === "C")?.value !== mapId) throw new Error("Contrat RTS V238 ou carte source incompatible.");
  const m: WarRtsExtendedMissionV238 = { version: 238, mode: "physical", sourceId: missionId, sourceCells: entry.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M"].includes(f.column)).map(f => f.cell), objects: [], devices: [], orders: [], routes: [], hazards: [], transports: [], groups: [], milestones: [], exitAssignments: {}, nextEnemyAt: 0, relay: null, sabotageProgress: {},
    extraction: { ...s.terrain.extraction, radius: B.exitRadius, nominatedUnitIds: allies(s).map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    weather: { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] }, report: { result: "active", summary: "Contrat physique en cours ; aucun résultat de campagne appliqué.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false }, originalTerrain: s.tacticsV236.baseTerrain, geometryKey: "" };
  s.missionV238 = m;
  const a = allies(s), sites = s.objectives;
  if (missionId === "W3-RTS07") {
    const operator = s.units.find(u => u.side === "enemy" && u.unitId === "W3-U05")!;
    const relay = dev(s, "relay", "Relais hostile et boîtier", "relay", sites[2], 1, B.disableSeconds), antenna = dev(s, "antenna", "Antenne du signal hostile", "antenna", { x: sites[2].x + 70, y: sites[2].y - 70 }, B.antennaHp);
    const p1 = dev(s, "panel-a", "Panneau d'accès à la cour", "panel", { x: sites[1].x - 130, y: sites[1].y - 70 }, B.panelHp), p2 = dev(s, "panel-b", "Panneau de protection du relais", "panel", { x: sites[2].x - 120, y: sites[2].y }, B.panelHp);
    for (const d of [p1, p2]) { d.width = 24; d.height = 112; }
    m.devices.push(relay, antenna, p1, p2); m.objects.push(obj(s, "relay-box", "Boîtier intact du relais", "relay-box", relay, 1, []));
    m.relay = { operatorId: operator.id, phase: "working", escortId: null, emission: "broadcasting", escapePoint: free(s.terrain, { x: s.terrain.width - 55, y: 60 }) };
  } else if (missionId === "W3-RTS08") {
    prepareCollapse(s);
    m.devices.push(dev(s, "exit-a", "Issue balisée du tunnel", "marker", m.extraction), dev(s, "exit-b", "Issue du détour de toiture", "marker", { x: s.terrain.start.x + 80, y: s.terrain.start.y - 340 }));
    m.devices[0].phase = "ready"; m.devices[0].progress = m.devices[0].required;
    m.objects.push(obj(s, "light-lot-a", "Lot de pièces légères A", "material", { x: sites[1].x - 65, y: sites[1].y + 60 }, 1, []), obj(s, "light-lot-b", "Lot de pièces légères B", "material", { x: sites[2].x - 65, y: sites[2].y + 65 }, 1, []), obj(s, "heavy-lot", "Stock lourd identifié", "material", { x: sites[1].x + 70, y: sites[1].y + 60 }, 2, ["W3-U19"]));
    const courtyard = a.filter(u => u.unitId === "W3-U17").slice(1), roof = a.filter(u => u.unitId === "W3-U06").slice(1), used = s.units.filter(u => !courtyard.includes(u) && !roof.includes(u)).map(pt);
    for (const [i, u] of [...courtyard, ...roof].entries()) { Object.assign(u, free(s.terrain, i < courtyard.length ? { x: sites[1].x + i * 26, y: sites[1].y - 45 } : { x: sites[2].x, y: sites[2].y + 55 }, used)); used.push(pt(u)); halt(u); }
    m.groups.push(group(s, "courtyard-team", "Personnes isolées dans la cour", courtyard.map(u => u.id), m.extraction), group(s, "roof-team", "Éclaireur de la toiture", roof.map(u => u.id), m.devices[1]));
  } else if (missionId === "W3-RTS12") prepareRiver(s);
  else {
    const signalA = dev(s, "signal-a", "Premier feu · couronne de plage", "signal", sites[1], B.signalHp, B.installSeconds), signalB = dev(s, "signal-b", "Second feu · piton du retour", "signal", sites[2], B.signalHp, B.installSeconds);
    m.devices.push(signalA, signalB);
    const engineers = a.filter(u => u.unitId === "W3-U20");
    m.objects.push(obj(s, "signal-kit-a", "Pièces du premier feu", "signal-kit", s.terrain.start, 1, ["W3-U20", "W3-U19"], engineers[0], signalA.id), obj(s, "signal-kit-b", "Pièces du second feu", "signal-kit", s.terrain.start, 1, ["W3-U20", "W3-U19"], engineers[1], signalB.id));
    const h = s.terrain.height, w = s.terrain.width;
    m.transports = [{ id: id(s, "transport-a"), label: "Transport côtier A", x: 45, y: 70, phase: "approaching", path: [{ x: 45, y: h - 55 }, { x: signalA.x, y: h - 55 }, { x: signalA.x, y: h - 155 }], waypointIndex: 0, deadline: B.transportDeadline, requiredSignalIds: [signalA.id, signalB.id] },
      { id: id(s, "transport-b"), label: "Transport côtier B", x: w - 45, y: 60, phase: "approaching", path: [{ x: w - 45, y: signalB.y - 180 }, { x: w - 75, y: signalB.y + 80 }, { x: w - 150, y: signalB.y + 80 }], waypointIndex: 0, deadline: B.transportDeadline, requiredSignalIds: [signalA.id, signalB.id] }];
  }
  rebuildTerrain(s); rebuildControl(s); updateReport(s); return s;
}

const heavyTerrain = new WeakMap<WarRtsTerrainV234, WarRtsTerrainV234>();
function rebuildTerrain(s: WarRtsStateV238) {
  const m = s.missionV238!;
  const solids = [...m.devices.filter(d => d.kind === "panel" && d.integrity > 0).map(d => rect(d.id, { x: d.x - d.width! / 2, y: d.y - d.height! / 2, width: d.width!, height: d.height! })),
    ...m.hazards.filter(h => h.phase === "collapsed").map(h => rect(h.id, h))];
  const key = "v238:" + solids.map(o => o.id).join("|");
  if (m.geometryKey === key) return;
  m.geometryKey = key;
  replaceWarRtsBaseTerrainV236(s, solids.length ? { ...m.originalTerrain, obstacles: [...m.originalTerrain.obstacles, ...solids] } : m.originalTerrain);
}
function load(s: WarRtsStateV238, u: WarRtsUnitV234) { return Math.max(u.unitId === "W3-U19" ? B.heavyLoad : B.lightLoad, ...s.missionV238!.objects.filter(o => o.carrierId === u.id).map(o => o.load)); }
function rebuildControl(s: WarRtsStateV238) {
  const m = s.missionV238!, operator = m.relay && s.units.find(u => u.id === m.relay!.operatorId && alive(u));
  if (s.mission.id === "W3-RTS16") {
    const beat = Math.floor((s.time + 1e-8) / B.windBeat) % 4, phase = beat === 2 ? "active" : beat === 1 ? "warning" : "clear";
    m.weather = { kind: "wind", phase, remaining: Math.max(0, B.windBeat - s.time % B.windBeat), visionLimit: phase === "active" ? B.windVision : null, screens: [] };
  }
  const passive = m.orders.filter(o => o.phase !== "approach" || o.actionId === id(s, "capture-operator")).flatMap(o => o.unitIds);
  const scripted = s.mission.id === "W3-RTS16" ? s.units.filter(u => u.side === "enemy" && alive(u)).map(u => u.id) : operator ? [operator.id] : [];
  const unitTerrain: Record<string, WarRtsTerrainV234> = {}, movementScale: Record<string, number> = {};
  const bridge = m.routes.find(r => r.kind === "bridge");
  if (bridge) {
    let blocked = heavyTerrain.get(s.terrain);
    if (!blocked) { blocked = { ...s.terrain, obstacles: [...s.terrain.obstacles, rect(bridge.id + "-gabarit", bridge, "water", false)] }; heavyTerrain.set(s.terrain, blocked); }
    for (const u of s.units) if (load(s, u) > bridge.maxLoad) unitTerrain[u.id] = blocked;
  }
  for (const u of s.units) {
    const cargo = m.objects.find(o => o.carrierId === u.id);
    const ford = m.routes.some(r => r.kind === "ford" && within(u, r));
    if (cargo || ford) movementScale[u.id] = (cargo ? cargo.load > 1 ? B.heavyCarryingSpeed : B.lightCarryingSpeed : 1) * (ford ? B.fordSpeed : 1);
  }
  s.scenarioControl = { managed: true, visionLimit: m.weather.visionLimit, sightScreens: [], passiveUnitIds: [...new Set([...passive, ...(operator ? [operator.id] : [])])], scriptedEnemyIds: scripted,
    movementScale, unitTerrain, movementGates: m.routes.map(r => ({ id: r.id, x: r.x, y: r.y, width: r.width, height: r.height, capacity: r.capacity })),
    nonCombatantIds: operator && m.relay?.phase === "captured" ? [operator.id] : [],
    enemyPriorityUnitIds: [...new Set([...m.objects.filter(o => o.carrierId).map(o => o.carrierId!), ...m.devices.filter(d => d.kind === "signal").flatMap(d => d.operatorIds)])] };
}
function target(s: WarRtsStateV238, key: string): Point | undefined { const m = s.missionV238!; return m.objects.find(o => o.id === key) ?? m.devices.find(d => d.id === key) ?? m.routes.find(r => r.id === key) ?? s.units.find(u => u.id === key); }
function emptyHands(s: WarRtsStateV238, u: WarRtsUnitV234) { return !s.missionV238!.objects.some(o => o.carrierId === u.id) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) && !(s.logisticsV235.carriedRav[u.id] > 0); }
function operatorKnown(s: WarRtsStateV238) { const r = s.missionV238!.relay; return !!r && (r.phase === "captured" || r.phase === "extracted" || visibleWarRts25dEnemiesV234(s).some(u => u.id === r.operatorId)); }
function cancel(s: WarRtsStateV238, ids: Set<string>) {
  const m = s.missionV238!;
  m.orders = m.orders.filter(o => !o.unitIds.some(uid => ids.has(uid)));
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(uid => !ids.has(uid));
  for (const uid of ids) if (s.units.find(u => u.id === uid)?.status !== "evacuated") delete m.exitAssignments[uid];
  for (const d of m.devices) { d.operatorIds = d.operatorIds.filter(uid => !ids.has(uid)); if (d.kind === "signal" && !d.operatorIds.length && d.phase !== "destroyed") { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; if (has(s, "install-" + (d.id.endsWith("-a") ? "a" : "b"))) d.progress = 0; } }
}
function route(s: WarRtsStateV238, u: WarRtsUnitV234, point: Point, aggressive = false) {
  const path = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), u, point, u.radius, s.power); if (!path) return false;
  u.order = { kind: aggressive ? "attack-move" : "move", point: pt(point) }; u.path = path; u.queue = []; u.repathAt = s.time + .7; return true;
}
function approach(s: WarRtsStateV238, u: WarRtsUnitV234, point: Point, used: Point[] = [], radius: number = B.interactionRadius): Point | null {
  const terrain = terrainWarRtsUnitV234(s, u), occupied = [...s.units.filter(v => v.id !== u.id && alive(v)).map(pt), ...used];
  if (near(s, u, point, radius) && !used.some(p => dist(p, u) < 20)) return pt(u);
  for (let ring = 1; ring <= Math.ceil(radius / 16); ring++) for (let k = 0; k < 16; k++) {
    const p = { x: point.x + Math.cos(k * Math.PI / 8) * ring * 16, y: point.y + Math.sin(k * Math.PI / 8) * ring * 16 };
    if (dist(p, point) > radius || !canStandWarRts25dV234(terrain, p, u.radius, s.power) || occupied.some(q => dist(p, q) < 21) || !clearSegmentWarRts25dV234(s.terrain, p, point, 0, s.power, true)) continue;
    if (findPathWarRts25dV234(terrain, u, p, u.radius, s.power)) return p;
  }
  return null;
}

type ActionKind = "pickup" | "disable" | "attack" | "capture" | "escort" | "mark" | "cross" | "install" | "operate";
interface ActionSpec { id: string; label: string; targetId: string; kind: ActionKind; roles: readonly string[]; required: number; count: number }
function specs(s: WarRtsStateV238): ActionSpec[] {
  const m = s.missionV238!, list: ActionSpec[] = [];
  const add = (name: string, label: string, targetId: string, kind: ActionKind, roles: readonly string[] = [], required: number = B.workSeconds, count = 1) => list.push({ id: id(s, name), label, targetId, kind, roles, required, count });
  for (const o of m.objects) add("pickup-" + o.id.slice(id(s, "").length), "Récupérer : " + o.label, o.id, "pickup", o.eligibleRoleIds, o.kind === "relay-box" ? B.recoverSeconds : B.workSeconds);
  if (m.relay) {
    add("disable-relay", "Couper proprement l'émission · U20", id(s, "relay"), "disable", ["W3-U20"], B.disableSeconds);
    add("destroy-antenna", "Détruire l'antenne · boîtier sacrifié", id(s, "antenna"), "attack", [], 0);
    for (const suffix of ["a", "b"]) add("destroy-panel-" + suffix, "Détruire le panneau " + suffix.toUpperCase(), id(s, "panel-" + suffix), "attack", [], 0);
    add("capture-operator", "Immobiliser l'opérateur · deux personnes", m.relay.operatorId, "capture", [], B.captureSeconds, 2);
    add("escort-operator", "Escorter l'opérateur capturé", m.relay.operatorId, "escort");
  }
  for (const d of m.devices.filter(d => d.kind === "marker")) add("mark-" + d.id.slice(id(s, "").length), "Baliser : " + d.label + " · U06", d.id, "mark", ["W3-U06"]);
  for (const r of m.routes) add("cross-" + r.kind, "Franchir : " + r.label, r.id, "cross", [], 0);
  for (const suffix of ["a", "b"]) if (m.devices.some(d => d.id === id(s, "signal-" + suffix))) {
    add("install-" + suffix, "Installer le feu " + suffix.toUpperCase() + " avec ses pièces · U20", id(s, "signal-" + suffix), "install", ["W3-U20"], B.installSeconds);
    add("operate-" + suffix, "Maintenir le feu " + suffix.toUpperCase() + " · U06 / U28", id(s, "signal-" + suffix), "operate", ["W3-U06", "W3-U28"]);
  }
  return list;
}
function eligible(s: WarRtsStateV238, a: ActionSpec, ids: readonly string[]) {
  return allies(s).filter(u => ids.includes(u.id) && (!a.roles.length || a.roles.includes(u.unitId)) &&
    (a.kind !== "pickup" || emptyHands(s, u)) && (a.kind !== "install" || s.missionV238!.objects.some(o => o.carrierId === u.id && o.destinationId === a.targetId)));
}
function reason(s: WarRtsStateV238, a: ActionSpec, ids: readonly string[]): string {
  const m = s.missionV238!, units = eligible(s, a, ids), d = m.devices.find(d => d.id === a.targetId), o = m.objects.find(o => o.id === a.targetId);
  if (s.phase !== "active") return "Le mandat est terminé.";
  if (units.length < a.count) return a.kind === "capture" ? "Sélectionnez deux personnes actives distinctes." : a.kind === "install" ? "Sélectionnez un U20 qui porte les pièces destinées à ce feu." : a.kind === "pickup" ? "Un porteur admissible doit avoir les mains libres." : a.roles.length ? `Rôle requis : ${a.roles.join(" / ")}.` : "Sélectionnez une personne alliée active.";
  if (d?.phase === "destroyed") return "Ce dispositif est détruit.";
  if (a.kind === "pickup" && (o?.status !== "ground" || o.kind === "relay-box" && m.relay?.emission !== "disabled")) return o?.kind === "relay-box" && m.relay?.emission === "broadcasting" ? "Un U20 doit d'abord couper proprement le relais." : "Cette charge n'est pas disponible au sol.";
  if (a.kind === "disable" && m.relay?.emission !== "broadcasting") return "L'émission est déjà interrompue.";
  if (a.kind === "capture" && (!operatorKnown(s) || !["working", "fleeing"].includes(m.relay!.phase))) return "L'opérateur doit être réellement visible et encore libre.";
  if (a.kind === "escort" && m.relay?.phase !== "captured") return "L'opérateur doit être capturé vivant.";
  if (a.kind === "mark" && d?.phase === "ready") return "Cette issue est déjà balisée.";
  if (a.kind === "install" && has(s, a.id.slice(id(s, "").length))) return "Les pièces de ce feu sont déjà installées.";
  if (a.kind === "operate" && !has(s, "install-" + (a.id.endsWith("-a") ? "a" : "b"))) return "Les pièces doivent d'abord être acheminées et installées.";
  if (a.kind === "cross") { const r = m.routes.find(r => r.id === a.targetId)!; if (units.some(u => load(s, u) > r.maxLoad)) return "Ce gabarit dépasse la capacité du pont : empruntez le gué large."; if (units.every(u => u.x > r.x + r.width)) return "Ces personnes se trouvent déjà sur la rive d'arrivée."; }
  return "";
}
export function warRtsMissionActionsV238(s: WarRtsStateV238, selectedIds: readonly string[] = []): WarRtsMissionActionV238[] {
  if (!s.missionV238) return warRtsMissionActionsV237(s, selectedIds);
  return specs(s).filter(a => !["capture", "escort"].includes(a.kind) || operatorKnown(s)).map(a => { const why = reason(s, a, selectedIds); return { id: a.id, label: a.label, targetId: a.targetId, enabled: !why, reason: why, requiredSeconds: a.required, costRav: 0 }; });
}

function exitOptions(s: WarRtsStateV238, uid: string): { id: string; x: number; y: number; radius: number }[] {
  const m = s.missionV238!, g = m.groups.find(g => g.unitIds.includes(uid));
  if (s.mission.id === "W3-RTS12" && g) return [{ id: g.id, ...g.exit, radius: m.extraction.radius }];
  if (s.mission.id === "W3-RTS08") return m.devices.filter(d => d.kind === "marker" && d.phase === "ready").map(d => ({ id: d.id, ...pt(d), radius: m.extraction.radius }));
  return [{ id: id(s, "extraction"), ...pt(m.extraction), radius: m.extraction.radius }];
}
function exitBlocked(s: WarRtsStateV238, exit: Point & { radius: number }) {
  const depot = s.logisticsV235.posts.find(p => p.kind === "depot")!;
  return (dist(exit, depot) < 1 && (depot.owner !== "ally" || warRtsPostContestedV235(s, depot.id))) || hostileNear(s, exit, exit.radius);
}
export function warRtsMissionExitV238(s: WarRtsStateV238, unitId: string): { x: number; y: number; radius: number } | null {
  const u = s.units.find(u => u.id === unitId && u.side === "ally"); if (!u) return null;
  if (!s.missionV238) return s.missionV237.mode === "physical" ? { ...pt(s.missionV237.extraction), radius: s.missionV237.extraction.radius } : { ...pt(s.terrain.extraction), radius: 135 };
  const options = exitOptions(s, unitId), assigned = options.find(e => e.id === s.missionV238!.exitAssignments[unitId]);
  const exit = assigned ?? options.sort((a, b) => dist(a, u) - dist(b, u))[0]; return exit ? { ...pt(exit), radius: exit.radius } : null;
}
export function warRtsMissionCanRetreatV238(s: WarRtsStateV238): boolean {
  if (s.phase !== "active") return false;
  if (!s.missionV238) {
    if (s.missionV237.mode !== "physical") return allies(s).some(u => dist(u, s.terrain.extraction) <= 135);
    const e = s.missionV237.extraction, depot = s.logisticsV235.posts.find(p => p.kind === "depot")!;
    return !!e.extractedUnitIds.length || (dist(e, depot) >= 1 || depot.owner === "ally" && !warRtsPostContestedV235(s, depot.id)) && !s.units.some(u => u.side === "enemy" && alive(u) && dist(u, e) <= e.radius && sightWarRts25dV234(s, u, e)) && allies(s).some(u => dist(u, e) <= e.radius && clearSegmentWarRts25dV234(s.terrain, u, e, 0, s.power));
  }
  return !!s.missionV238.extraction.extractedUnitIds.length || allies(s).some(u => exitOptions(s, u.id).some(e => !exitBlocked(s, e) && near(s, u, e, e.radius)));
}

function deviceSight(s: WarRtsStateV238, u: Point, d: WarRtsMissionDeviceV238) {
  return clearSegmentWarRts25dV234(d.kind === "panel" ? { ...s.terrain, obstacles: s.terrain.obstacles.filter(o => o.id !== d.id) } : s.terrain, u, d, 0, s.power, true);
}
function firingPoint(s: WarRtsStateV238, u: WarRtsUnitV234, d: WarRtsMissionDeviceV238, used: Point[]): Point | null {
  const range = Math.min(u.range, visionWarRts25dV234(s, u));
  if (dist(u, d) <= range && deviceSight(s, u, d) && !used.some(p => dist(p, u) < 21)) return pt(u);
  const terrain = terrainWarRtsUnitV234(s, u), base = Math.atan2(u.y - d.y, u.x - d.x);
  for (const scale of [.85, .55, .3]) for (let k = 0; k < 16; k++) {
    const angle = base + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 8, p = { x: d.x + Math.cos(angle) * range * scale, y: d.y + Math.sin(angle) * range * scale };
    if (canStandWarRts25dV234(terrain, p, u.radius, s.power) && used.every(q => dist(p, q) >= 21) && deviceSight(s, p, d) && findPathWarRts25dV234(terrain, u, p, u.radius, s.power)) return p;
  }
  return null;
}
export function commandWarRts25dV238(current: WarRtsStateV238, command: WarRtsCommandV238): WarRtsUpdateV238 {
  const fail = (message: string): WarRtsUpdateV238 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (!current.missionV238) { const result = commandWarRts25dV237(current, command); return { ...result, state: result.accepted ? inherited(result.state) : current }; }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier Mission : ses objets, ses opérateurs et ses sorties physiques commandent ce mandat.");
  if (command.kind === "build-structure" && current.missionV238.hazards.some(h => within(command.point, h, 90))) return fail("Cette toiture est fragilisée : implantez l'ouvrage hors du périmètre d'effondrement annoncé.");
  if (command.kind === "recover-drop") { const drop = current.logisticsV235.drops.find(d => d.id === command.dropId); if (drop && current.missionV238.hazards.some(h => h.phase === "collapsed" && within(drop, h))) return fail("Ce lot de RAV reste enseveli sous les décombres ; aucun transfert à travers le sol n'est possible."); }
  if (command.kind === "mission-drop") {
    const original = current.missionV238.objects.find(o => o.id === command.objectId), carrier = allies(current).find(u => u.id === original?.carrierId);
    if (!original || original.status !== "carried" || !carrier) return fail("Une charge portée par une personne alliée active est nécessaire.");
    const s = clone(current), o = s.missionV238!.objects.find(o => o.id === original.id)!;
    Object.assign(o, pt(carrier), { status: "ground", carrierId: null }); cancel(s, new Set([carrier.id])); rebuildControl(s); updateReport(s);
    note(s, `${o.label} déposées à la position réelle du porteur.`); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    if (!warRtsMissionCanRetreatV238(current)) return fail("Une personne doit atteindre une sortie admissible et sécurisée avant de clôturer le repli.");
    const s = clone(current);
    for (const u of allies(s)) { const exit = exitOptions(s, u.id).find(e => !exitBlocked(s, e) && near(s, u, e, e.radius)); if (exit) { s.missionV238!.exitAssignments[u.id] = exit.id; u.status = "evacuated"; halt(u); } }
    followObjects(s); s.phase = "retreat"; finish(s, "Repli clôturé : chaque personne et lot restés sur le terrain sont conservés dans le bilan local.");
    return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-action" || command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length || command.unitIds.length > 100 || new Set(command.unitIds).size !== command.unitIds.length || command.unitIds.some(uid => !allies(current).some(u => u.id === uid))) return fail("Sélectionnez des personnes alliées actives et distinctes.");
    let s = clone(current);
    if (command.kind === "mission-evacuate") {
      const stopped = commandWarRts25dV236(s, { kind: "stop", unitIds: command.unitIds }); if (!stopped.accepted) return fail(stopped.message);
      s = clone(stopped.state as WarRtsStateV238); cancel(s, new Set(command.unitIds)); rebuildControl(s);
      const used: Point[] = [];
      for (const uid of command.unitIds) {
        const u = s.units.find(u => u.id === uid)!, exits = exitOptions(s, uid).filter(e => !exitBlocked(s, e)).sort((a, b) => dist(a, u) - dist(b, u));
        let accepted = false;
        for (const e of exits) { const p = approach(s, u, e, used, e.radius - 12); if (p && route(s, u, p)) { used.push(p); s.missionV238!.exitAssignments[uid] = e.id; accepted = true; break; } }
        if (!accepted) return fail("La sortie de ce groupe est contestée ou aucun trajet physique n'est disponible.");
      }
      s.missionV238!.extraction.requestedUnitIds.push(...command.unitIds);
      note(s, `${command.unitIds.length} personne(s) se dirigent vers leur sortie admissible. L'arrivée de chacune sera vérifiée.`);
    } else {
      const a = specs(s).find(a => a.id === command.actionId); if (!a) return fail("Action de mission inconnue.");
      const why = reason(s, a, command.unitIds); if (why) return fail(why);
      let chosen = eligible(s, a, command.unitIds);
      if (a.kind === "cross") { const r = s.missionV238!.routes.find(r => r.id === a.targetId)!; chosen = chosen.filter(u => u.x <= r.x + r.width); }
      else if (a.kind !== "attack") chosen = chosen.slice(0, a.count);
      const old = s.missionV238!.orders.find(o => o.actionId === a.id), ids = [...new Set([...chosen.map(u => u.id), ...(old?.unitIds ?? [])])];
      const stopped = commandWarRts25dV236(s, { kind: "stop", unitIds: ids }); if (!stopped.accepted) return fail(stopped.message);
      s = clone(stopped.state as WarRtsStateV238); cancel(s, new Set(ids)); rebuildControl(s);
      const slots: Record<string, Point> = {}, t = target(s, a.targetId)!;
      for (const [index, original] of chosen.entries()) {
        const u = s.units.find(u => u.id === original.id)!;
        if (a.kind === "cross") {
          const r = s.missionV238!.routes.find(r => r.id === a.targetId)!, p = free(terrainWarRtsUnitV234(s, u), { x: r.exit.x + 30 + index * 25, y: r.exit.y }, Object.values(slots), u.radius);
          const first = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), u, r.entry, u.radius, s.power), second = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), r.entry, p, u.radius, s.power);
          if (!first || !second) return fail("Ce passage ne possède pas de trajet admissible pour la personne sélectionnée.");
          u.order = { kind: "move", point: pt(p) }; u.path = [...first, ...second]; u.queue = []; u.repathAt = s.time + .7; slots[u.id] = p;
        } else {
          const p = a.kind === "attack" ? firingPoint(s, u, t as WarRtsMissionDeviceV238, Object.values(slots)) : approach(s, u, t, Object.values(slots));
          if (!p || !route(s, u, p)) return fail("Aucun accès physique au dispositif. Dégagez son périmètre."); slots[u.id] = p;
        }
      }
      s.missionV238!.orders.push({ actionId: a.id, targetId: a.targetId, unitIds: chosen.map(u => u.id), phase: "approach", progress: a.kind === "install" ? s.missionV238!.devices.find(d => d.id === a.targetId)!.progress : 0, required: a.required, slots });
      note(s, `${a.label} : déplacement puis action réelle sur place.`);
    }
    rebuildControl(s); updateReport(s); return { state: s, accepted: true, message: s.lastMessage };
  }
  if ("unitIds" in command && ["build-structure", "resume-build", "haul-rav", "recover-drop", "build-medical", "heal-post"].includes(command.kind) && command.unitIds.some(uid => current.missionV238!.objects.some(o => o.carrierId === uid))) return fail("Déposez ou livrez la charge de mission avant de transporter un autre lot ou un kit.");
  const result = commandWarRts25dV236(current, command as WarRtsCommandV236); if (!result.accepted) return fail(result.message);
  const s = clone(result.state as WarRtsStateV238);
  if ("unitIds" in command && command.kind !== "set-stance") cancel(s, new Set(command.unitIds));
  rebuildControl(s); updateReport(s); return { ...result, state: s };
}

function followObjects(s: WarRtsStateV238) {
  for (const o of s.missionV238!.objects) {
    if (!o.carrierId) continue;
    const u = s.units.find(u => u.id === o.carrierId); if (!u) continue;
    Object.assign(o, pt(u));
    if (u.status === "down") { o.status = canStandWarRts25dV234(s.terrain, o, 0, true) ? "ground" : "lost"; o.carrierId = null; note(s, `${o.label} : ${o.status === "lost" ? "ensevelies sous les décombres" : "au sol à la position du porteur"}.`); }
    else if (u.status === "evacuated") { o.status = "extracted"; o.carrierId = null; }
  }
}
function fireOnDevice(s: WarRtsStateV238, u: WarRtsUnitV234, d: WarRtsMissionDeviceV238) {
  const cost = u.range > 70 ? .2 : 0;
  if (u.cooldown > 0 || s.ravRemaining + 1e-8 < cost || dist(u, d) > Math.min(u.range, visionWarRts25dV234(s, u)) || !deviceSight(s, u, d)) return false;
  u.cooldown = u.range > 70 ? 1.45 : .95; u.facing = Math.atan2(d.y - u.y, d.x - u.x);
  s.ravRemaining = Math.round((s.ravRemaining - cost) * 1000) / 1000; s.logisticsV235.ammunitionSpent = Math.round((s.logisticsV235.ammunitionSpent + cost) * 1000) / 1000;
  d.integrity = Math.max(0, d.integrity - Math.max(1, u.attack)); d.phase = d.integrity ? "damaged" : "destroyed";
  s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(u), toX: d.x, toY: d.y, sourceId: u.id, targetId: d.id, side: "ally", life: .22 }, { id: s.nextEffect++, kind: "impact", ...pt(d), sourceId: u.id, targetId: d.id, side: "enemy", life: .22 });
  if (s.effects.length > 150) s.effects.splice(0, s.effects.length - 150);
  if (!d.integrity) {
    d.operatorIds = [];
    if (d.kind === "antenna") { const unsafe = s.missionV238!.relay!.emission === "broadcasting"; s.missionV238!.relay!.emission = "destroyed"; const box = s.missionV238!.objects.find(o => o.kind === "relay-box")!; if (unsafe && box.status === "ground") { box.status = "destroyed"; box.carrierId = null; } note(s, box.status === "destroyed" ? "Antenne détruite : émission coupée, boîtier de renseignements sacrifié." : "Antenne détruite après la coupure propre du relais ; le boîtier détaché est préservé."); }
    else note(s, `${d.label} détruit : son volume de collision libère réellement le passage.`);
    rebuildTerrain(s);
  }
  return true;
}
export function warRtsMissionSignalActiveV238(s: WarRtsStateV238, deviceId: string): boolean {
  const m = s.missionV238, d = m?.devices.find(d => d.id === deviceId && d.kind === "signal");
  return !!m && !!d && d.integrity > 0 && d.phase === "ready" && !hostileNear(s, d) && d.operatorIds.some(uid => {
    const u = allies(s).find(u => u.id === uid); return !!u && ["W3-U06", "W3-U28"].includes(u.unitId) && near(s, u, d, d.radius) && m.orders.some(o => o.targetId === d.id && o.phase === "maintain" && o.unitIds.includes(uid));
  });
}
function processOrders(s: WarRtsStateV238, dt: number) {
  const m = s.missionV238!, definitions = specs(s);
  for (const d of m.devices) { d.operatorIds = []; if (d.kind === "signal" && d.phase !== "destroyed" && has(s, "install-" + (d.id.endsWith("-a") ? "a" : "b"))) { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; d.progress = 0; } }
  for (const order of [...m.orders]) {
    const a = definitions.find(a => a.id === order.actionId), t = target(s, order.targetId), units = order.unitIds.map(uid => allies(s).find(u => u.id === uid)).filter((u): u is WarRtsUnitV234 => !!u);
    if (!a || !t || units.length !== order.unitIds.length || units.length < a.count) { m.orders = m.orders.filter(o => o !== order); for (const u of units) halt(u); continue; }
    const d = m.devices.find(d => d.id === a.targetId), object = m.objects.find(o => o.id === a.targetId);
    if (d?.phase === "destroyed" || a.kind === "pickup" && object?.status !== "ground" || a.kind === "capture" && !["working", "fleeing"].includes(m.relay!.phase) || a.kind === "escort" && m.relay?.phase !== "captured") { m.orders = m.orders.filter(o => o !== order); for (const u of units) halt(u); continue; }
    if (["capture", "escort"].includes(a.kind) && !operatorKnown(s)) { order.phase = "approach"; order.progress = 0; for (const u of units) halt(u); continue; }
    if (a.kind === "cross") {
      const r = m.routes.find(r => r.id === a.targetId)!;
      if (units.every(u => r.crossedUnitIds.includes(u.id) && dist(u, order.slots[u.id]) < 20)) { mark(s, a.id.slice(id(s, "").length)); m.orders = m.orders.filter(o => o !== order); for (const u of units) halt(u); }
      else for (const u of units) if (!u.path.length && dist(u, order.slots[u.id]) >= 20 && s.time >= u.repathAt) { route(s, u, order.slots[u.id]); u.repathAt = s.time + .8; }
      continue;
    }
    if (a.kind === "attack") {
      order.phase = "working";
      for (const u of units) {
        if (dist(u, d!) <= Math.min(u.range, visionWarRts25dV234(s, u)) && deviceSight(s, u, d!)) { halt(u); if (d!.integrity > 0) fireOnDevice(s, u, d!); }
        else { order.phase = "approach"; if (!u.path.length && s.time >= u.repathAt) { const p = firingPoint(s, u, d!, []); if (p) { route(s, u, p); order.slots[u.id] = p; } u.repathAt = s.time + .8; } }
      }
      if (!d!.integrity) { mark(s, a.id.slice(id(s, "").length)); m.orders = m.orders.filter(o => o !== order); }
      continue;
    }
    const inPlace = units.every(u => near(s, u, t, B.interactionRadius));
    const contested = hostileNear(s, t, a.kind === "capture" ? 90 : 105);
    const captureContested = a.kind === "capture" && s.units.some(u => u.side === "enemy" && alive(u) && u.id !== m.relay!.operatorId && dist(u, t) <= 90 && sightWarRts25dV234(s, u, t));
    const allowed = inPlace && (a.kind === "capture" ? !captureContested : !contested) && (a.kind !== "pickup" || emptyHands(s, units[0])) && (a.kind !== "install" || m.objects.some(o => o.carrierId === units[0].id && o.destinationId === a.targetId));
    if (!allowed) {
      order.phase = "approach"; if (a.kind === "capture" || a.kind === "operate") order.progress = 0;
      for (const u of units) if (!near(s, u, t, B.interactionRadius) && s.time >= u.repathAt && (!u.path.length || ["capture", "escort"].includes(a.kind))) { const p = approach(s, u, t, Object.entries(order.slots).filter(([uid]) => uid !== u.id).map(([, p]) => p)); if (p) { route(s, u, p); order.slots[u.id] = p; } u.repathAt = s.time + .8; }
      continue;
    }
    for (const u of units) halt(u);
    if (d) d.operatorIds = units.map(u => u.id);
    if (order.phase !== "maintain") { order.phase = "working"; order.progress = Math.min(order.required, order.progress + dt); }
    if (d && ["disable", "mark", "install", "operate"].includes(a.kind)) { d.phase = "working"; d.progress = a.kind === "operate" ? order.progress / order.required * d.required : order.progress; }
    if (order.progress + 1e-8 < order.required) continue;
    order.progress = order.required;
    if (a.kind === "pickup") Object.assign(object!, pt(units[0]), { status: "carried", carrierId: units[0].id });
    else if (a.kind === "disable") { m.relay!.emission = "disabled"; d!.phase = "ready"; d!.progress = d!.required; }
    else if (a.kind === "capture") { const u = s.units.find(u => u.id === m.relay!.operatorId)!; m.relay!.phase = "captured"; halt(u); note(s, "L'opérateur existant est capturé vivant. Une escorte doit maintenant le conduire à la sortie."); }
    else if (a.kind === "escort") m.relay!.escortId = units[0].id;
    else if (a.kind === "mark") { d!.phase = "ready"; d!.progress = d!.required; }
    else if (a.kind === "install") { const kit = m.objects.find(o => o.carrierId === units[0].id && o.destinationId === d!.id)!; Object.assign(kit, pt(d!), { status: "delivered", carrierId: null }); d!.phase = "idle"; d!.progress = 0; }
    else if (a.kind === "operate") { d!.phase = "ready"; d!.progress = d!.required; order.phase = "maintain"; }
    if (a.kind !== "pickup") mark(s, a.id.slice(id(s, "").length));
    if (a.kind !== "operate") { if (d) d.operatorIds = []; m.orders = m.orders.filter(o => o !== order); }
  }
}
function enemyContract(s: WarRtsStateV238) {
  const m = s.missionV238!, r = m.relay;
  const restrained = r && m.orders.some(o => o.actionId === id(s, "capture-operator") && o.unitIds.length === 2 && o.unitIds.every(uid => { const u = allies(s).find(u => u.id === uid), operator = s.units.find(u => u.id === r.operatorId); return !!u && !!operator && near(s, u, operator, B.interactionRadius); }));
  if (r) {
    const operator = s.units.find(u => u.id === r.operatorId)!;
    if (operator.status === "down") { r.phase = "down"; r.escortId = null; }
    if (alive(operator) && r.phase === "working" && allies(s).some(u => seen(s, operator, u) && dist(u, operator) < 240)) { r.phase = "fleeing"; if (operatorKnown(s)) note(s, "L'opérateur menacé se replie physiquement vers la toiture."); }
    if (alive(operator) && r.phase === "fleeing" && dist(operator, r.escapePoint) < 30) { r.phase = "escaped"; r.escortId = null; operator.status = "evacuated"; halt(operator); if (visiblePointWarRts25dV234(s, operator)) note(s, "L'opérateur a franchi sa sortie. Le boîtier reste une voie de récupération distincte."); }
    if (alive(operator) && r.phase === "fleeing" && restrained) halt(operator);
    if (alive(operator) && r.phase === "captured") {
      const escort = allies(s).find(u => u.id === r.escortId);
      if (!escort) { r.escortId = null; halt(operator); }
      else if (dist(operator, escort) <= 34) halt(operator);
      else if (s.time >= operator.repathAt) { const p = approach(s, operator, escort, [], 48); if (p) route(s, operator, p); operator.repathAt = s.time + .5; }
    }
  }
  if (s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .8;
  if (r) { const operator = s.units.find(u => u.id === r.operatorId)!; if (alive(operator) && r.phase === "working") halt(operator); if (alive(operator) && r.phase === "fleeing" && !restrained) route(s, operator, r.escapePoint); }
  if (s.mission.id === "W3-RTS16") {
    const signals = m.devices.filter(d => d.kind === "signal");
    for (const u of s.units.filter(u => u.side === "enemy" && alive(u))) {
      const d = signals[u.squadId.endsWith("RIVAL-2") ? 1 : 0];
      if (d.integrity <= 0) continue;
      if (allies(s).some(a => seen(s, u, a) && dist(u, a) <= u.range)) continue;
      if (near(s, u, d, 50)) { halt(u); continue; }
      if (!u.path.length || !u.order.point || dist(u.order.point, d) > B.interactionRadius) { const p = approach(s, u, d); if (p) route(s, u, p, true); }
    }
  }
}
function collapseTerrain(s: WarRtsStateV238) {
  const m = s.missionV238!;
  for (const h of m.hazards) {
    if (h.phase === "stable" && s.time + 1e-8 >= h.warnAt) { h.phase = "warning"; note(s, `La toiture cède dans ${Math.round(h.collapseAt - s.time)} s. Le secteur est marqué ; un détour restera praticable.`); }
    if (h.phase === "collapsed" || s.time + 1e-8 < h.collapseAt) continue;
    h.phase = "collapsed";
    for (const u of s.units.filter(alive)) if (within(u, h, u.radius)) { u.hp = 0; u.status = "down"; halt(u); cancel(s, new Set([u.id])); }
    for (const o of m.objects) if (["ground", "carried"].includes(o.status) && within(o, h)) { o.status = "lost"; o.carrierId = null; }
    rebuildTerrain(s); rebuildControl(s);
    for (const order of [...s.tacticsV236.orders]) if (order.points.some(p => !canStandWarRts25dV234(s.terrain, p)) || Object.values(order.slots).some(p => !canStandWarRts25dV234(s.terrain, p))) { for (const uid of order.unitIds) { const u = s.units.find(u => u.id === uid); if (u) halt(u); } s.tacticsV236.orders = s.tacticsV236.orders.filter(o => o !== order); }
    for (const u of s.units.filter(alive)) if (u.order.point && !canStandWarRts25dV234(terrainWarRtsUnitV234(s, u), u.order.point, u.radius, s.power)) halt(u);
    for (const u of s.units.filter(alive)) u.queue = u.queue.filter(o => !o.point || canStandWarRts25dV234(terrainWarRtsUnitV234(s, u), o.point, u.radius, s.power));
    for (const p of s.tacticsV236.enemyPlans) if (!canStandWarRts25dV234(s.terrain, p.goal)) { const u = s.units.find(u => u.squadId === p.squadId && alive(u)); p.goal = u ? pt(u) : free(s.terrain, p.home); p.task = "watch"; p.targetId = null; }
    note(s, "Effondrement effectif : la toiture bloque les trajets et la vue. Les personnes et lots pris dessous restent perdus ; le détour est ouvert.");
  }
}
function updateRoutes(s: WarRtsStateV238, before?: Map<string, Point>) {
  const m = s.missionV238!;
  for (const r of m.routes) {
    r.occupiedUnitIds = s.units.filter(u => alive(u) && within(u, r, u.radius)).map(u => u.id);
    if (before) for (const u of s.units.filter(u => u.side === "ally" && alive(u))) { const p = before.get(u.id); if (p && p.x <= r.x + r.width && u.x > r.x + r.width && p.y >= r.y && p.y <= r.y + r.height && !r.crossedUnitIds.includes(u.id)) r.crossedUnitIds.push(u.id); }
  }
}
function processSignals(s: WarRtsStateV238, dt: number) {
  const m = s.missionV238!;
  for (const d of m.devices.filter(d => d.kind === "signal" && d.integrity > 0)) {
    if (hostileNear(s, d, 70)) {
      m.sabotageProgress[d.id] = (m.sabotageProgress[d.id] ?? 0) + dt;
      if (m.sabotageProgress[d.id] + 1e-8 >= 3) { m.sabotageProgress[d.id] = 0; d.integrity = Math.max(0, d.integrity - 1); d.phase = d.integrity ? "damaged" : "destroyed"; d.progress = 0; d.operatorIds = []; for (const o of m.orders.filter(o => o.targetId === d.id)) { o.progress = 0; o.phase = "approach"; } note(s, `${d.label} saboté par une présence hostile sur place · intégrité ${d.integrity}/${d.maxIntegrity}.`); }
    } else m.sabotageProgress[d.id] = 0;
  }
  for (const t of m.transports) {
    if (["arrived", "missed"].includes(t.phase)) continue;
    if (s.time + 1e-8 >= t.deadline) { t.phase = "missed"; note(s, `${t.label} : fenêtre d'approche manquée. Aucun débarquement ni renfort n'a été créé.`); continue; }
    if (t.waypointIndex === t.path.length - 1 && !t.requiredSignalIds.every(uid => warRtsMissionSignalActiveV238(s, uid))) { t.phase = "holding"; continue; }
    t.phase = "approaching";
    const goal = t.path[t.waypointIndex], d = dist(t, goal), amount = Math.min(d, B.transportSpeed * dt);
    if (d > 0) { t.x += (goal.x - t.x) / d * amount; t.y += (goal.y - t.y) / d * amount; }
    if (amount + 1e-8 >= d) { Object.assign(t, pt(goal)); if (t.waypointIndex === t.path.length - 1) { t.phase = "arrived"; mark(s, t.id.slice(id(s, "").length) + "-arrived"); note(s, `${t.label} a réellement atteint sa zone d'approche sous les deux feux tenus.`); } else t.waypointIndex++; }
  }
}

function syncRoster(s: WarRtsStateV238) {
  const m = s.missionV238!, e = m.extraction, a = s.units.filter(u => u.side === "ally");
  e.nominatedUnitIds = a.map(u => u.id); e.extractedUnitIds = a.filter(u => u.status === "evacuated").map(u => u.id); e.lostUnitIds = a.filter(u => u.status === "down").map(u => u.id);
  e.leftBehindUnitIds = s.phase === "active" ? [] : a.filter(alive).map(u => u.id); e.requestedUnitIds = e.requestedUnitIds.filter(uid => a.some(u => u.id === uid && alive(u)));
  for (const g of m.groups) {
    g.extractedUnitIds = g.unitIds.filter(uid => e.extractedUnitIds.includes(uid)); g.lostUnitIds = g.unitIds.filter(uid => e.lostUnitIds.includes(uid));
    const active = a.filter(u => g.unitIds.includes(u.id) && alive(u)), crossing = m.routes[0];
    g.leftBankUnitIds = crossing ? active.filter(u => u.x < crossing.x).map(u => u.id) : [];
    g.rightBankUnitIds = crossing ? active.filter(u => u.x > crossing.x + crossing.width).map(u => u.id) : [];
    g.crossingUnitIds = crossing ? active.filter(u => u.x >= crossing.x && u.x <= crossing.x + crossing.width).map(u => u.id) : [];
  }
  updateRoutes(s);
}
function missionReady(s: WarRtsStateV238) {
  const m = s.missionV238!;
  if (m.relay) return m.relay.emission === "destroyed" || m.relay.emission === "disabled" && (m.objects.some(o => o.kind === "relay-box" && o.status === "extracted") || m.relay.phase === "extracted");
  if (s.mission.id === "W3-RTS08") return m.devices.filter(d => d.kind === "marker").every(d => d.phase === "ready") && m.groups.every(g => g.extractedUnitIds.length === g.unitIds.length) && m.objects.every(o => o.status === "extracted");
  if (s.mission.id === "W3-RTS12") return m.groups.every(g => g.unitIds.every(uid => g.extractedUnitIds.includes(uid) && m.routes.some(r => r.crossedUnitIds.includes(uid))));
  return m.transports.length === 2 && m.transports.every(t => t.phase === "arrived");
}
function updateReport(s: WarRtsStateV238) {
  if (!s.missionV238) return;
  syncRoster(s); const m = s.missionV238!, e = m.extraction;
  m.report = { result: s.phase, summary: s.phase === "active" ? "Contrat physique en cours. Les personnes, pièces et pertes appartiennent à cet exercice ; aucun gain de campagne appliqué." : s.lastMessage,
    extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.objects.filter(o => ["delivered", "extracted"].includes(o.status)).map(o => o.id), campaignApplied: false };
}
function finish(s: WarRtsStateV238, message: string) {
  const m = s.missionV238!; m.orders = []; m.extraction.requestedUnitIds = []; if (m.relay) m.relay.escortId = null;
  for (const d of m.devices) { d.operatorIds = []; if (d.kind === "signal" && d.phase !== "destroyed") { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; d.progress = 0; } }
  for (const u of s.units.filter(alive)) halt(u);
  settleWarRtsStateV236(s); note(s, message); rebuildControl(s); updateReport(s);
}
function processExtraction(s: WarRtsStateV238) {
  const m = s.missionV238!, e = m.extraction, r = m.relay;
  if (r?.phase === "captured") {
    const operator = s.units.find(u => u.id === r.operatorId)!, escort = allies(s).find(u => u.id === r.escortId);
    if (escort && e.requestedUnitIds.includes(escort.id)) { const exit = warRtsMissionExitV238(s, escort.id)!; if (!exitBlocked(s, exit) && near(s, operator, exit, exit.radius) && near(s, escort, exit, exit.radius)) { operator.status = "evacuated"; halt(operator); r.phase = "extracted"; r.escortId = null; note(s, "L'opérateur capturé a atteint physiquement la sortie avec son escorte."); } }
  }
  for (const uid of [...e.requestedUnitIds]) {
    const u = allies(s).find(u => u.id === uid), exit = warRtsMissionExitV238(s, uid); if (!u || !exit || exitBlocked(s, exit)) continue;
    if (near(s, u, exit, exit.radius)) {
      if (m.relay?.phase === "captured" && m.relay.escortId === uid) {
        if (near(s, u, exit, exit.radius - 50)) halt(u);
        else if (!u.path.length || !u.order.point || dist(u.order.point, exit) > exit.radius - 50) { const p = approach(s, u, exit, [], exit.radius - 50); if (p) route(s, u, p); }
        continue;
      }
      u.status = "evacuated"; halt(u); cancel(s, new Set([uid])); note(s, `${u.name} (${u.id}) a atteint sa sortie assignée.`);
    } else if (!u.path.length && s.time >= u.repathAt) { const p = approach(s, u, exit, [], exit.radius - 12); if (p) route(s, u, p); u.repathAt = s.time + .8; }
  }
  followObjects(s); syncRoster(s); settleWarRtsStateV236(s);
  if (allies(s).length || s.phase !== "active") return;
  if (!e.extractedUnitIds.length && s.logisticsV235.reinforcements.some(r => r.status === "pending") && s.logisticsV235.posts[0].owner === "ally") return;
  const success = missionReady(s) && e.extractedUnitIds.length > 0;
  s.phase = success ? "victory" : e.extractedUnitIds.length ? "retreat" : "defeat";
  const recovered = m.objects.filter(o => o.status === "extracted").length;
  finish(s, `${success ? "Contrat accompli" : e.extractedUnitIds.length ? "Repli partiel, contrat incomplet" : "Aucune personne encore récupérable"} : ${e.extractedUnitIds.length} personne(s) sorties, ${e.lostUnitIds.length} perte(s), ${recovered} lot(s) ramené(s). ${m.objects.some(o => o.kind === "relay-box" && o.status === "destroyed") ? "Émission neutralisée par destruction ; aucun renseignement du boîtier. " : ""}Résultat local uniquement.`);
}
export function stepWarRts25dV238(current: WarRtsStateV238, seconds: number): WarRtsStateV238 {
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  if (!current.missionV238) return inherited(stepWarRts25dV237(current, seconds));
  let s = clone(current);
  const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let n = 0; n < count && s.phase === "active"; n++) {
    followObjects(s); rebuildControl(s); enemyContract(s);
    const before = new Map(s.units.map(u => [u.id, pt(u)]));
    s = stepWarRts25dV236(s, dt) as WarRtsStateV238;
    followObjects(s); collapseTerrain(s); followObjects(s); updateRoutes(s, before); rebuildControl(s); processOrders(s, dt); processSignals(s, dt); enemyContract(s);
    if (s.phase === "active") processExtraction(s);
    rebuildControl(s); updateReport(s);
  }
  return s;
}

/** Public projection: hidden hostiles never leak through route occupancy,
 * mission orders or a moving target's previous/current coordinates. */
export function warRtsMissionContractV238(s: WarRtsStateV238): WarRtsCommonMissionV238 {
  const m = s.missionV238;
  if (!m) return { ...s.missionV237, routes: [], hazards: [], transports: [], groups: [] };
  const visible = new Set(visibleWarRts25dEnemiesV234(s).map(u => u.id)), known = (uid: string) => s.units.some(u => u.id === uid && u.side === "ally") || visible.has(uid);
  return { version: 238, mode: "physical", sourceId: m.sourceId, sourceCells: [...m.sourceCells], objects: m.objects, devices: m.devices,
    orders: m.orders.filter(o => o.targetId !== m.relay?.operatorId || operatorKnown(s)), extraction: m.extraction, weather: m.weather, report: m.report,
    routes: m.routes.map(r => ({ ...r, occupiedUnitIds: r.occupiedUnitIds.filter(known) })), hazards: m.hazards, transports: m.transports, groups: m.groups };
}
export function warRtsMissionTargetsV238(s: WarRtsStateV238): WarRtsMissionTargetV238[] {
  if (!s.missionV238) return warRtsMissionTargetsV237(s);
  const m = s.missionV238, phases = { idle: "En attente", working: "Travail sur place", ready: "Opérationnel", damaged: "Endommagé", destroyed: "Détruit" }, objects = { ground: "Au sol", carried: "Transporté", delivered: "Installé sur place", extracted: "Ramené", lost: "Enseveli ou perdu", destroyed: "Détruit" };
  const out: WarRtsMissionTargetV238[] = m.devices.map(d => ({ id: d.id, label: d.label, kind: "device", ...pt(d), known: true, sourceId: d.sourceId, progress: d.progress, required: d.required, radius: d.radius, width: d.width, height: d.height,
    status: d.kind === "signal" ? `${warRtsMissionSignalActiveV238(s, d.id) ? "Feu maintenu" : has(s, "install-" + (d.id.endsWith("-a") ? "a" : "b")) ? "Feu éteint ou non tenu" : "Pièces à installer"} · intégrité ${d.integrity}/${d.maxIntegrity}` : d.kind === "panel" || d.kind === "antenna" ? `${phases[d.phase]} · intégrité ${d.integrity}/${d.maxIntegrity}` : phases[d.phase],
    visualId: d.kind === "signal" ? warRtsMissionSignalActiveV238(s, d.id) ? "beacon-active" : "beacon-disabled" : d.kind === "panel" ? d.integrity > 0 ? "mission-relay-panel-intact" : "mission-relay-panel-broken" : d.kind === "relay" ? m.relay?.emission === "broadcasting" ? "relay-active" : "relay-disabled" : undefined }));
  for (const o of m.objects) out.push({ id: o.id, label: o.kind === "relay-box" && o.status === "destroyed" ? "Boîtier du relais détruit" : o.label, kind: "object", ...pt(o), status: objects[o.status], known: true, carrierId: o.carrierId, sourceId: o.sourceId, visualId: o.kind === "relay-box" ? o.status === "destroyed" ? "mission-relay-box-broken" : "mission-relay-box-intact" : undefined });
  if (m.relay && operatorKnown(s)) { const u = s.units.find(u => u.id === m.relay!.operatorId)!; const phase = { working: "Opérateur en service", fleeing: "Repli observé vers la toiture", captured: "Capturé vivant · escorte requise", escaped: "Sorti du terrain", extracted: "Ramené avec son escorte", down: "Hors de combat" }; out.push({ id: u.id, label: "Opérateur du relais", kind: "unit", ...pt(u), status: phase[m.relay.phase], known: true, sourceId: u.unitId }); }
  for (const r of warRtsMissionContractV238(s).routes) out.push({ id: r.id, label: r.label, kind: "route", x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width, height: r.height, known: true, sourceId: s.mission.id, status: `${r.occupiedUnitIds.length} présence(s) connue(s) · capacité ${r.capacity} · gabarit ${r.maxLoad}`, visualId: r.kind === "bridge" ? "mission-root-bridge" : undefined });
  for (const h of m.hazards) out.push({ id: h.id, label: h.label, kind: "hazard", x: h.x + h.width / 2, y: h.y + h.height / 2, width: h.width, height: h.height, known: true, sourceId: s.mission.id, status: h.phase === "collapsed" ? "Effondré · détour praticable" : h.phase === "warning" ? `Effondrement dans ${Math.max(0, Math.ceil(h.collapseAt - s.time))} s` : `Toiture fragile · avertissement à ${h.warnAt} s`, visualId: h.phase === "collapsed" ? "mission-collapse-rubble" : undefined });
  for (const t of m.transports) out.push({ id: t.id, label: t.label, kind: "transport", ...pt(t), known: true, sourceId: s.mission.id, status: t.phase === "arrived" ? "Approche achevée sous les deux feux" : t.phase === "missed" ? "Fenêtre manquée · repli disponible" : t.phase === "holding" ? "En attente des deux feux tenus" : `En route · fenêtre restante ${Math.max(0, Math.ceil(t.deadline - s.time))} s`, visualId: "mission-coastal-transport" });
  if (s.mission.id === "W3-RTS12") for (const g of m.groups) out.push({ id: g.id, label: "Sortie : " + g.label, kind: "extraction", ...g.exit, radius: m.extraction.radius, known: true, status: exitBlocked(s, { ...g.exit, radius: m.extraction.radius }) ? "Sortie contestée" : "Sortie propre à ce groupe", progress: g.extractedUnitIds.length, required: g.unitIds.length, sourceId: s.mission.id });
  out.push({ id: id(s, "extraction"), label: s.mission.id === "W3-RTS12" ? "Sortie du soutien et des renforts" : "Sortie des personnes nommées", kind: "extraction", ...pt(m.extraction), radius: m.extraction.radius, known: true, status: exitBlocked(s, m.extraction) ? "Sortie contestée" : "Retour physique disponible ; le bilan dépend des objectifs", progress: m.extraction.extractedUnitIds.length, required: m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, sourceId: s.mission.id });
  for (const g of m.groups) for (const uid of g.unitIds) { const u = s.units.find(u => u.id === uid)!; out.push({ id: u.id, label: u.name + " · " + g.label, kind: "unit", ...pt(u), known: true, status: u.status === "down" ? "Perte nommée" : u.status === "evacuated" ? "Personne sortie" : "Personne encore sur le terrain", sourceId: u.unitId }); }
  return out;
}
export function warRtsMissionObjectivesV238(s: WarRtsStateV238): WarRtsMissionObjectiveV238[] {
  if (!s.missionV238) return warRtsMissionObjectivesV237(s);
  const m = s.missionV238, out: WarRtsMissionObjectiveV238[] = [];
  const add = (name: string, title: string, progress: number, required: number, targetId: string, status = "À accomplir physiquement") => out.push({ id: id(s, "objective-" + name), title, progress, required, completed: progress >= required, targetId, status: progress >= required ? "Accompli physiquement" : status });
  if (m.relay) {
    add("emission", "Faire cesser l'émission hostile", Number(m.relay.emission !== "broadcasting"), 1, id(s, "relay"));
    const box = m.objects.find(o => o.kind === "relay-box")!, recovered = box.status === "extracted" || m.relay.phase === "extracted", destruction = m.relay.emission === "destroyed";
    add("return-info", "Rentrer avec le boîtier / l'opérateur, ou assumer la destruction rapide", Number(recovered || destruction), 1, id(s, "relay-box"), destruction ? "Destruction rapide : renseignements sacrifiés" : "Le boîtier intact ou l'opérateur doit réellement sortir");
    if (box.status === "destroyed") out[out.length - 1].status = "Destruction rapide : aucun renseignement du boîtier";
    else if (destruction && !recovered) out[out.length - 1].status = "Émission détruite après coupure propre ; boîtier préservé sur le terrain";
  } else if (s.mission.id === "W3-RTS08") {
    add("exits", "Baliser les deux issues avant le retour", m.devices.filter(d => d.kind === "marker" && d.phase === "ready").length, 2, id(s, "exit-b"));
    add("people", "Ramener les personnes déjà isolées dans la cour et sur la toiture", m.groups.reduce((n, g) => n + g.extractedUnitIds.length, 0), m.groups.reduce((n, g) => n + g.unitIds.length, 0), m.groups[0].unitIds[0]);
    add("lots", "Ramener les deux lots légers et le stock lourd avec U19", m.objects.filter(o => o.status === "extracted").length, 3, id(s, "heavy-lot"), m.objects.some(o => o.status === "lost") ? "Lot perdu : repli partiel encore possible" : "Chaque lot reste attaché à son porteur réel");
  } else if (s.mission.id === "W3-RTS12") for (const g of m.groups) add(g.id, "Faire atteindre leur sortie aux " + g.label.toLowerCase(), g.extractedUnitIds.filter(uid => m.routes.some(r => r.crossedUnitIds.includes(uid))).length, g.unitIds.length, g.id, `${g.leftBankUnitIds.length} sur la rive de départ · ${g.rightBankUnitIds.length} sur la rive d'arrivée · ${g.crossingUnitIds.length} en traversée · ${g.lostUnitIds.length} perte(s)`);
  else {
    add("install", "Acheminer et installer les deux kits déjà confiés aux artisans", Number(has(s, "install-a")) + Number(has(s, "install-b")), 2, id(s, "signal-a"));
    const arrived = m.transports.filter(t => t.phase === "arrived").length, active = m.devices.filter(d => warRtsMissionSignalActiveV238(s, d.id)).length;
    add("signals", "Tenir simultanément les deux feux pendant l'approche", arrived === 2 ? 2 : active, 2, id(s, "signal-b"), "Deux opérateurs distincts doivent rester présents, hors contestation");
    add("transports", "Faire parvenir les deux transports déjà en route", arrived, 2, id(s, "transport-a"), m.transports.some(t => t.phase === "missed") ? "Fenêtre d'approche manquée ; aucun détournement vers une halte fictive" : "Déplacements réels, dernière approche conditionnée aux deux feux");
  }
  add("extraction", "Faire sortir les survivants nommés par leurs issues admissibles", m.extraction.extractedUnitIds.length, Math.max(1, m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length), id(s, "extraction"));
  out[out.length - 1].completed = s.phase === "victory"; out[out.length - 1].status = s.phase === "victory" ? "Retour enregistré localement" : s.phase === "retreat" ? "Repli enregistré, contrat incomplet" : "Les sorties individuelles n'achèvent pas les objectifs manquants";
  return out;
}

/** Dynamic data only. Source geometry, route capacities, object roles, labels,
 * transport paths, source cells and reports are reconstructed on restore. */
export function serializeWarRts25dV238(s: WarRtsStateV238): string {
  const m = s.missionV238;
  if (!m) return JSON.stringify({ version: 238, field: JSON.parse(serializeWarRts25dV237(s)), missionV238: null });
  return JSON.stringify({ version: 238, field: JSON.parse(serializeWarRts25dV236(s)), missionV238: {
    version: 238, sourceId: m.sourceId,
    objects: m.objects.map(o => ({ id: o.id, x: o.x, y: o.y, status: o.status, carrierId: o.carrierId })),
    devices: m.devices.map(d => ({ id: d.id, phase: d.phase, progress: d.progress, integrity: d.integrity, operatorIds: d.operatorIds })),
    orders: m.orders, milestones: m.milestones, nextEnemyAt: m.nextEnemyAt, exitAssignments: m.exitAssignments, sabotageProgress: m.sabotageProgress,
    relay: m.relay ? { operatorId: m.relay.operatorId, phase: m.relay.phase, escortId: m.relay.escortId, emission: m.relay.emission } : null,
    hazards: m.hazards.map(h => ({ id: h.id, phase: h.phase })), routes: m.routes.map(r => ({ id: r.id, crossedUnitIds: r.crossedUnitIds })),
    transports: m.transports.map(t => ({ id: t.id, x: t.x, y: t.y, phase: t.phase, waypointIndex: t.waypointIndex })),
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const number = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => number(v, min, max) && Number.isSafeInteger(v);
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const list = (v: unknown, allowed: readonly string[], maximum = allowed.length): v is string[] => Array.isArray(v) && v.length <= maximum && new Set(v).size === v.length && v.every(x => typeof x === "string" && allowed.includes(x));
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
function inherited(s: WarRtsStateV237): WarRtsStateV238 {
  if (OWN_IDS.includes(s.mission.id)) { s.missionV237.mode = "legacy"; s.missionV237.report.summary = "Session antérieure conservée sans objet, groupe, pont ni ressource ajoutés. Relancez ce mandat pour son contrat physique V238."; }
  return { ...s, missionV238: null };
}
function dynamicSourceValid(s: WarRtsStateV238) {
  const m = s.missionV238!, r = m.relay;
  if (r) {
    const operator = s.units.find(u => u.id === r.operatorId)!, relay = m.devices.find(d => d.kind === "relay")!, antenna = m.devices.find(d => d.kind === "antenna")!, box = m.objects[0];
    if ((r.phase === "down") !== (operator.status === "down") || (["escaped", "extracted"].includes(r.phase)) !== (operator.status === "evacuated")) return false;
    if (r.phase === "escaped" && dist(operator, r.escapePoint) > 30 + 1e-6 || r.phase === "extracted" && (!has(s, "capture-operator") || !has(s, "escort-operator") || dist(operator, m.extraction) > m.extraction.radius + 1e-6)) return false;
    if (r.phase === "captured" && !has(s, "capture-operator") || r.escortId && (r.phase !== "captured" || !allies(s).some(u => u.id === r.escortId) || !has(s, "escort-operator"))) return false;
    if ((antenna.integrity === 0) !== (r.emission === "destroyed") || r.emission === "disabled" && !has(s, "disable-relay") || has(s, "disable-relay") !== (relay.phase === "ready")) return false;
    if ((antenna.integrity === 0) !== has(s, "destroy-antenna")) return false;
    if (box.status === "destroyed" && (r.emission !== "destroyed" || has(s, "disable-relay")) || r.emission === "broadcasting" && box.status !== "ground" || !has(s, "disable-relay") && r.emission === "destroyed" && box.status !== "destroyed") return false;
    if (["carried", "extracted"].includes(box.status) && !has(s, "disable-relay")) return false;
  }
  for (const d of m.devices) {
    if (d.kind === "panel" && (d.integrity === 0) !== has(s, "destroy-panel-" + (d.id.endsWith("-a") ? "a" : "b"))) return false;
    if (d.kind === "marker" && (d.phase === "ready") !== (d.id.endsWith("exit-a") || has(s, "mark-exit-b"))) return false;
    if (d.kind === "signal") {
      const suffix = d.id.endsWith("-a") ? "a" : "b", kit = m.objects.find(o => o.destinationId === d.id)!;
      if ((kit.status === "delivered") !== has(s, "install-" + suffix) || has(s, "operate-" + suffix) && !has(s, "install-" + suffix)) return false;
      if (d.phase === "ready" && !m.orders.some(o => o.targetId === d.id && o.phase === "maintain")) return false;
    }
  }
  for (const t of m.transports) if ((t.phase === "arrived") !== has(s, t.id.slice(id(s, "").length) + "-arrived")) return false;
  return true;
}
export function restoreWarRts25dV238(raw: unknown, rules: Rules): WarRtsStateV238 | null {
  try {
    if (typeof raw === "string" && raw.length > 1600000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236, 237].includes(Number(saved.version))) { const old = restoreWarRts25dV237(saved, rules); return old ? inherited(old) : null; }
    if (saved.version !== 238 || !record(saved.field)) return null;
    if (saved.missionV238 === null) { if (saved.field.version !== 237) return null; const old = restoreWarRts25dV237(saved.field, rules); return old ? inherited(old) : null; }
    const d = saved.missionV238;
    if (!record(d) || d.version !== 238 || typeof d.sourceId !== "string" || !OWN_IDS.includes(d.sourceId) || saved.field.version !== 236 || !record(saved.field.field) || !record(saved.field.field.field) || !number(saved.field.field.field.time, 0, 259200)) return null;
    const template = createWarRts25dV238(d.sourceId, rules), original = template.missionV238!, time = saved.field.field.field.time;
    if (!Array.isArray(d.devices) || d.devices.length !== original.devices.length || !Array.isArray(d.hazards) || d.hazards.length !== original.hazards.length) return null;
    // Validate source-owned dynamic solids before the older layers validate
    // saved people, navigation and paid works against this terrain.
    for (let n = 0; n < original.devices.length; n++) {
      const v = d.devices[n], device = original.devices[n];
      if (!record(v) || v.id !== device.id || !["idle", "working", "ready", "damaged", "destroyed"].includes(String(v.phase)) || !number(v.progress, 0, device.required) || !number(v.integrity, 0, device.maxIntegrity) || (v.integrity === 0) !== (v.phase === "destroyed") || v.phase === "ready" && v.progress !== device.required) return null;
      if (!["panel", "antenna", "signal"].includes(device.kind) && v.integrity !== device.maxIntegrity) return null;
      Object.assign(device, { phase: v.phase, progress: v.progress, integrity: v.integrity });
    }
    for (let n = 0; n < original.hazards.length; n++) {
      const v = d.hazards[n], h = original.hazards[n], expected = time + 1e-8 >= h.collapseAt ? "collapsed" : time + 1e-8 >= h.warnAt ? "warning" : "stable";
      if (!record(v) || v.id !== h.id || v.phase !== expected) return null; h.phase = expected;
    }
    original.geometryKey = ""; rebuildTerrain(template);
    const field = restoreWarRts25dV236(saved.field, rules, { missionManaged: true, terrain: template.tacticsV236.baseTerrain, evacuatedEnemyIds: original.relay ? [original.relay.operatorId] : [], downInDynamicSolids: true, buriedDropAreas: original.hazards.filter(h => h.phase === "collapsed") });
    if (!field || field.mission.id !== d.sourceId) return null;
    const s: WarRtsStateV238 = { ...field, missionV237: template.missionV237, missionV238: original }, m = s.missionV238!, unitIds = s.units.filter(u => u.side === "ally").map(u => u.id);
    if (s.objectives.some(o => o.completed || o.progress !== 0) || s.escort && (s.escort.secured || s.escort.extracted || s.escort.carrierId !== null) || s.extractionRequested || !number(d.nextEnemyAt, 0, s.time + .8 + 1e-6)) return null;
    if (s.tacticsV236.structures.some(b => m.hazards.some(h => within(b, h, 90)))) return null;
    m.nextEnemyAt = d.nextEnemyAt;
    if (!record(d.extraction) || !list(d.extraction.nominatedUnitIds, unitIds) || !same(d.extraction.nominatedUnitIds, unitIds) || !list(d.extraction.requestedUnitIds, unitIds) || !list(d.extraction.extractedUnitIds, unitIds) || !list(d.extraction.lostUnitIds, unitIds) || !list(d.extraction.leftBehindUnitIds, unitIds) || !record(d.exitAssignments)) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...unitIds], requestedUnitIds: [...d.extraction.requestedUnitIds], extractedUnitIds: [...d.extraction.extractedUnitIds], lostUnitIds: [...d.extraction.lostUnitIds], leftBehindUnitIds: [...d.extraction.leftBehindUnitIds] };
    if (!same(m.extraction.extractedUnitIds, unitIds.filter(uid => s.units.find(u => u.id === uid)?.status === "evacuated")) || !same(m.extraction.lostUnitIds, unitIds.filter(uid => s.units.find(u => u.id === uid)?.status === "down")) || !same(m.extraction.leftBehindUnitIds, s.phase === "active" ? [] : unitIds.filter(uid => s.units.find(u => u.id === uid)?.status === "active")) || m.extraction.requestedUnitIds.some(uid => !allies(s).some(u => u.id === uid))) return null;
    for (const [uid, value] of Object.entries(d.exitAssignments)) { if (!unitIds.includes(uid) || typeof value !== "string" || !exitOptions(s, uid).some(e => e.id === value)) return null; m.exitAssignments[uid] = value; }
    if (m.extraction.requestedUnitIds.some(uid => !m.exitAssignments[uid]) || m.extraction.extractedUnitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return !m.exitAssignments[uid] || !exitOptions(s, uid).some(e => e.id === m.exitAssignments[uid] && near(s, u, e, e.radius)); })) return null;
    const definitions = specs(s), milestoneIds = [...definitions.filter(a => a.kind !== "pickup").map(a => a.id), ...m.transports.map(t => t.id + "-arrived")];
    if (!list(d.milestones, milestoneIds)) return null; m.milestones = [...d.milestones];
    if (!Array.isArray(d.objects) || d.objects.length !== m.objects.length || !Array.isArray(d.orders) || d.orders.length > s.units.length || !Array.isArray(d.routes) || d.routes.length !== m.routes.length || !Array.isArray(d.transports) || d.transports.length !== m.transports.length || !record(d.sabotageProgress)) return null;
    const carrying = new Set<string>();
    for (let n = 0; n < m.objects.length; n++) {
      const v = d.objects[n], object = m.objects[n];
      if (!record(v) || v.id !== object.id || !finite(v) || !number(v.x, 0, s.terrain.width) || !number(v.y, 0, s.terrain.height) || !["ground", "carried", "delivered", "extracted", "lost", "destroyed"].includes(String(v.status)) || v.carrierId !== null && typeof v.carrierId !== "string") return null;
      if ((v.status === "carried") !== (v.carrierId !== null) || v.status === "delivered" && object.kind !== "signal-kit" || v.status === "destroyed" && object.kind !== "relay-box") return null;
      if (!canStandWarRts25dV234(s.terrain, v, 0, true) && !(v.status === "lost" && m.hazards.some(h => h.phase === "collapsed" && within(v, h)))) return null;
      if (v.status === "lost" && !m.hazards.some(h => h.phase === "collapsed" && within(v, h))) return null;
      if (v.carrierId) { const u = allies(s).find(u => u.id === v.carrierId); if (!u || carrying.has(u.id) || dist(u, v) > 1e-6 || object.eligibleRoleIds.length && !object.eligibleRoleIds.includes(u.unitId) || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) || (s.logisticsV235.carriedRav[u.id] ?? 0) > 0) return null; carrying.add(u.id); }
      if (v.status === "delivered" && !m.devices.some(device => device.id === object.destinationId && dist(device, v) < 1e-6) || v.status === "extracted" && !m.extraction.extractedUnitIds.some(uid => exitOptions(s, uid).some(e => dist(v, e) <= e.radius + 1e-6))) return null;
      Object.assign(object, pt(v), { status: v.status, carrierId: v.carrierId });
    }
    if (m.relay) {
      const v = d.relay;
      if (!record(v) || v.operatorId !== m.relay.operatorId || !["working", "fleeing", "captured", "escaped", "extracted", "down"].includes(String(v.phase)) || !["broadcasting", "disabled", "destroyed"].includes(String(v.emission)) || v.escortId !== null && (typeof v.escortId !== "string" || !unitIds.includes(v.escortId))) return null;
      Object.assign(m.relay, { phase: v.phase, escortId: v.escortId, emission: v.emission });
    } else if (d.relay !== null) return null;
    const assigned = new Set<string>(), actions = new Set<string>(); m.orders = [];
    for (const v of d.orders) {
      if (!record(v) || typeof v.actionId !== "string" || actions.has(v.actionId)) return null;
      const a = definitions.find(a => a.id === v.actionId);
      if (!a || v.targetId !== a.targetId || !list(v.unitIds, unitIds, ["attack", "cross"].includes(a.kind) ? unitIds.length : a.count) || v.unitIds.length < a.count || !["approach", "working", "maintain"].includes(String(v.phase)) || v.phase === "maintain" && a.kind !== "operate" || v.required !== a.required || !number(v.progress, 0, a.required) || v.phase === "maintain" && v.progress !== a.required || !record(v.slots) || Object.keys(v.slots).length !== v.unitIds.length) return null;
      const slots: Record<string, Point> = {};
      for (const uid of v.unitIds) {
        const u = allies(s).find(u => u.id === uid), p = v.slots[uid];
        if (!u || assigned.has(uid) || a.roles.length && !a.roles.includes(u.unitId) || !finite(p) || !canStandWarRts25dV234(s.terrain, p, u.radius, true) || s.tacticsV236.orders.some(o => o.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || m.extraction.requestedUnitIds.includes(uid)) return null;
        if (a.kind === "install" && !m.objects.some(o => o.carrierId === uid && o.destinationId === a.targetId) || a.kind === "cross" && load(s, u) > m.routes.find(r => r.id === a.targetId)!.maxLoad) return null;
        assigned.add(uid); slots[uid] = pt(p);
      }
      actions.add(a.id); m.orders.push({ actionId: a.id, targetId: a.targetId, unitIds: [...v.unitIds], phase: v.phase as WarRtsMissionOrderV238["phase"], progress: v.progress, required: a.required, slots });
    }
    for (let n = 0; n < m.devices.length; n++) {
      const v = d.devices[n] as Record<string, unknown>, device = m.devices[n];
      if (!list(v.operatorIds, unitIds) || v.operatorIds.some(uid => { const u = allies(s).find(u => u.id === uid); return !u || !near(s, u, device, device.radius) || !m.orders.some(o => o.targetId === device.id && o.unitIds.includes(uid)); })) return null;
      device.operatorIds = [...v.operatorIds];
    }
    for (let n = 0; n < m.routes.length; n++) { const v = d.routes[n], r = m.routes[n]; if (!record(v) || v.id !== r.id || !list(v.crossedUnitIds, unitIds) || v.crossedUnitIds.some(uid => { const u = s.units.find(u => u.id === uid)!; return load(s, u) > r.maxLoad; })) return null; r.crossedUnitIds = [...v.crossedUnitIds]; }
    for (let n = 0; n < m.transports.length; n++) {
      const v = d.transports[n], t = m.transports[n], start = { ...pt(t) };
      if (!record(v) || v.id !== t.id || !finite(v) || !integer(v.waypointIndex, 0, t.path.length - 1) || !["approaching", "holding", "arrived", "missed"].includes(String(v.phase))) return null;
      const from = v.waypointIndex ? t.path[v.waypointIndex - 1] : start, to = t.path[v.waypointIndex], length = dist(from, to);
      if (Math.abs(dist(from, v) + dist(v, to) - length) > 1e-5 || v.phase === "holding" && v.waypointIndex !== t.path.length - 1 || v.phase === "arrived" && (v.waypointIndex !== t.path.length - 1 || dist(v, to) > 1e-6) || v.phase === "missed" && s.time + 1e-8 < t.deadline || s.time >= t.deadline && !["arrived", "missed"].includes(String(v.phase))) return null;
      let traveled = dist(from, v), previous = start; for (let k = 0; k < v.waypointIndex; k++) { traveled += dist(previous, t.path[k]); previous = t.path[k]; }
      if (traveled > B.transportSpeed * s.time + 1e-4) return null;
      Object.assign(t, pt(v), { phase: v.phase, waypointIndex: v.waypointIndex });
    }
    for (const [key, value] of Object.entries(d.sabotageProgress)) { if (!m.devices.some(device => device.id === key && device.kind === "signal") || !number(value, 0, 3)) return null; m.sabotageProgress[key] = value; }
    rebuildControl(s); syncRoster(s);
    for (const u of s.units) {
      const terrain = terrainWarRtsUnitV234(s, u);
      if (u.status === "down") { if (!canStandWarRts25dV234(s.terrain, u, u.radius, true) && !m.hazards.some(h => h.phase === "collapsed" && within(u, h, u.radius))) return null; continue; }
      if (!canStandWarRts25dV234(terrain, u, u.radius, s.power)) return null;
      let previous: Point = u; for (const p of u.path) { if (!clearSegmentWarRts25dV234(terrain, previous, p, u.radius, s.power)) return null; previous = p; }
      if (u.order.kind !== "attack" && u.order.point && !canStandWarRts25dV234(terrain, u.order.point, u.radius, true)) return null;
      if (u.queue.some(o => o.kind !== "attack" && o.point && !canStandWarRts25dV234(terrain, o.point, u.radius, true))) return null;
    }
    if (m.routes.some(r => r.occupiedUnitIds.length > r.capacity) || !dynamicSourceValid(s) || s.phase !== "active" && (m.orders.length || m.extraction.requestedUnitIds.length || m.devices.some(device => device.operatorIds.length))) return null;
    if (s.phase === "victory" && (!missionReady(s) || allies(s).length || !m.extraction.extractedUnitIds.length) || s.phase === "defeat" && allies(s).length) return null;
    updateReport(s); if (!warRtsLogisticsBalanceV235(s).balanced) return null; return s;
  } catch { return null; }
}
