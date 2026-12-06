import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  sightWarRts25dV234, visiblePointWarRts25dV234, visionWarRts25dV234,
  type WarRtsPointV234, type WarRtsUnitV234,
} from "./clanWarRts25dV234";
import { warRtsPostContestedV235, warRtsLogisticsBalanceV235 } from "./clanWarRtsLogisticsV235";
import {
  createWarRts25dV236, commandWarRts25dV236, stepWarRts25dV236,
  copyWarRtsStateV236, settleWarRtsStateV236, serializeWarRts25dV236, restoreWarRts25dV236,
  type WarRtsStateV236, type WarRtsCommandV236,
} from "./clanWarRtsTacticsV236";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
/** W3 source prose supplies the roles, named cargo, two valve operators and
 * success conditions. Geometry, seconds and individual carrying speed below
 * are authored exercise balance, not additional Bible or film statistics. */
export const WAR_RTS_MISSION_BALANCE_V237 = {
  actionSeconds: 2, repairSeconds: 6, reliefSeconds: 9, defenseSeconds: 12,
  circuitIntegrity: 3, circuitHitSeconds: 3, interactionRadius: 58,
  extractionRadius: 100, contestRadius: 105, carryingSpeed: .8,
  weatherPeriod: 12, weatherBeat: 3, windVision: 144,
} as const;
export interface WarRtsMissionObjectV237 extends Point {
  id: string; label: string; kind: "cargo" | "regulator" | "beacon" | "decoy";
  status: "ground" | "carried" | "delivered" | "extracted" | "lost";
  carrierId: string | null; identified: boolean; sourceId: string;
}
export interface WarRtsMissionDeviceV237 extends Point {
  id: string; label: string; kind: "observation" | "guard-post" | "filter" | "valve" | "circuit";
  radius: number; phase: "idle" | "working" | "ready" | "damaged" | "destroyed";
  progress: number; required: number; integrity: number; maxIntegrity: number;
  operatorIds: string[]; sourceId: string;
}
export interface WarRtsMissionOrderV237 {
  actionId: string; targetId: string; unitIds: string[];
  phase: "approach" | "working" | "maintain";
  progress: number; required: number; slots: Record<string, Point>;
}
export interface WarRtsMissionExtractionV237 extends Point {
  radius: number; nominatedUnitIds: string[]; requestedUnitIds: string[];
  extractedUnitIds: string[]; lostUnitIds: string[]; leftBehindUnitIds: string[];
}
export interface WarRtsMissionWeatherV237 {
  kind: "none" | "wind" | "steam"; phase: "clear" | "warning" | "active";
  remaining: number; visionLimit: number | null;
  screens: { x: number; y: number; width: number; height: number }[];
}
export interface WarRtsMissionReportV237 {
  result: "active" | "victory" | "defeat" | "retreat"; summary: string;
  extractedUnitIds: string[]; lostUnitIds: string[]; leftBehindUnitIds: string[];
  objectIds: string[]; campaignApplied: false;
}
export interface WarRtsMissionContractV237 {
  version: 237; mode: "physical" | "legacy" | "baseline";
  sourceId: string; sourceCells: string[];
  objects: WarRtsMissionObjectV237[]; devices: WarRtsMissionDeviceV237[];
  orders: WarRtsMissionOrderV237[]; extraction: WarRtsMissionExtractionV237;
  weather: WarRtsMissionWeatherV237; report: WarRtsMissionReportV237;
  milestones: string[]; reliefUnitIds: string[]; isolatedUnitIds: string[];
  enemyAlerted: boolean; nextEnemyAt: number; nextCircuitHitAt: number;
}
export interface WarRtsStateV237 extends WarRtsStateV236 { missionV237: WarRtsMissionContractV237 }
export type WarRtsCommandV237 = WarRtsCommandV236
  | { kind: "mission-action"; actionId: string; unitIds: string[] }
  | { kind: "mission-drop"; objectId: string }
  | { kind: "mission-evacuate"; unitIds: string[] };
export interface WarRtsMissionActionV237 {
  id: string; label: string; targetId: string; enabled: boolean; reason: string;
  requiredSeconds: number; costRav: number;
}
export interface WarRtsMissionTargetV237 extends Point {
  id: string; label: string; kind: "object" | "device" | "extraction" | "unit";
  status: string; known: boolean; progress?: number; required?: number;
  carrierId?: string | null; sourceId?: string;
}
export interface WarRtsMissionObjectiveV237 {
  id: string; title: string; completed: boolean; progress: number; required: number;
  status: string; targetId?: string;
}
export interface WarRtsUpdateV237 { state: WarRtsStateV237; accepted: boolean; message: string }
export type WarRts25dStateV237 = WarRtsStateV237;
export type WarRts25dCommandV237 = WarRtsCommandV237;

const B = WAR_RTS_MISSION_BALANCE_V237;
const SCOUTS = ["W3-U01", "W3-U02", "W3-U05", "W3-U06"];
const PORTERS = ["W3-U17", "W3-U19"];
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV236) => s.units.filter(u => u.side === "ally" && alive(u));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const near = (s: WarRtsStateV237, u: WarRtsUnitV234, p: Point, radius: number) => dist(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, 0, s.power);
const seen = (s: WarRtsStateV237, u: WarRtsUnitV234, p: Point) => dist(u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p);
const physicalId = (id: string) => /^W3-RTS0[1-6]$/.test(id);
const mid = (s: WarRtsStateV236, name: string) => `W237-${s.mission.id}-${name}`;
const has = (s: WarRtsStateV237, name: string) => s.missionV237.milestones.includes(name);
function mark(s: WarRtsStateV237, name: string) { if (!has(s, name)) s.missionV237.milestones.push(name); }
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV237, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function copy(s: WarRtsStateV237): WarRtsStateV237 {
  const m = s.missionV237;
  return { ...copyWarRtsStateV236(s), missionV237: { ...m, objects: m.objects.map(o => ({ ...o })), devices: m.devices.map(d => ({ ...d, operatorIds: [...d.operatorIds] })),
    orders: m.orders.map(o => ({ ...o, unitIds: [...o.unitIds], slots: Object.fromEntries(Object.entries(o.slots).map(([id, p]) => [id, pt(p)])) })),
    extraction: { ...m.extraction, nominatedUnitIds: [...m.extraction.nominatedUnitIds], requestedUnitIds: [...m.extraction.requestedUnitIds], extractedUnitIds: [...m.extraction.extractedUnitIds], lostUnitIds: [...m.extraction.lostUnitIds], leftBehindUnitIds: [...m.extraction.leftBehindUnitIds] },
    milestones: [...m.milestones], reliefUnitIds: [...m.reliefUnitIds], isolatedUnitIds: [...m.isolatedUnitIds],
    weather: { ...m.weather, screens: m.weather.screens.map(p => ({ ...p })) }, report: { ...m.report, extractedUnitIds: [...m.report.extractedUnitIds], lostUnitIds: [...m.report.lostUnitIds], leftBehindUnitIds: [...m.report.leftBehindUnitIds], objectIds: [...m.report.objectIds] } } };
}
export const copyWarRtsStateV237 = copy;
function legal(s: WarRtsStateV236, desired: Point, used: Point[] = []): Point {
  for (let ring = 0; ring < 18; ring++) for (let i = 0; i < (ring ? 16 : 1); i++) {
    const p = { x: desired.x + Math.cos(i / 16 * Math.PI * 2) * ring * 14, y: desired.y + Math.sin(i / 16 * Math.PI * 2) * ring * 14 };
    if (canStandWarRts25dV234(s.tacticsV236.baseTerrain, p, 8, false) && used.every(q => dist(p, q) >= 24)) return p;
  }
  throw new Error("Le contrat de mission ne dispose pas d'un accès physique.");
}
function device(s: WarRtsStateV236, name: string, label: string, kind: WarRtsMissionDeviceV237["kind"], point: Point, required: number = B.actionSeconds): WarRtsMissionDeviceV237 {
  return { id: mid(s, name), label, kind, ...legal(s, point), radius: B.interactionRadius, phase: "idle", progress: 0, required,
    integrity: kind === "circuit" ? B.circuitIntegrity : 1, maxIntegrity: kind === "circuit" ? B.circuitIntegrity : 1, operatorIds: [], sourceId: s.mission.id };
}
function object(s: WarRtsStateV236, name: string, label: string, kind: WarRtsMissionObjectV237["kind"], carrier: WarRtsUnitV234 | null, point: Point, identified = true): WarRtsMissionObjectV237 {
  return { id: mid(s, name), label, kind, ...pt(carrier ?? point), status: carrier ? "carried" : "ground", carrierId: carrier?.id ?? null, identified, sourceId: s.mission.id };
}
function attach(s: WarRtsStateV236, rules: Rules, mode: WarRtsMissionContractV237["mode"]): WarRtsStateV237 {
  const entry = rules.entries.find(e => e.id === s.mission.id && e.sheet === "Scénarios RTS");
  if (!entry || physicalId(s.mission.id) && entry.fields.find(f => f.column === "C")?.value !== (Number(s.mission.id.slice(-2)) <= 2 ? "W3-MAP01" : Number(s.mission.id.slice(-2)) <= 4 ? "W3-MAP02" : "W3-MAP03")) throw new Error("Contrat W3 ou carte source incompatible.");
  const m: WarRtsMissionContractV237 = { version: 237, mode, sourceId: s.mission.id,
    sourceCells: entry.fields.filter(f => ["C", "E", "F", "I", "J", "K", "L", "M"].includes(f.column)).map(f => f.cell),
    objects: [], devices: [], orders: [], milestones: [], reliefUnitIds: [], isolatedUnitIds: [], enemyAlerted: false, nextEnemyAt: s.time, nextCircuitHitAt: s.time,
    extraction: { ...s.terrain.extraction, radius: B.extractionRadius, nominatedUnitIds: s.units.filter(u => u.side === "ally").map(u => u.id), requestedUnitIds: [], extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [] },
    weather: { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] },
    report: { result: s.phase, summary: "Contrat en cours, résultat local uniquement.", extractedUnitIds: [], lostUnitIds: [], leftBehindUnitIds: [], objectIds: [], campaignApplied: false } };
  const state: WarRtsStateV237 = { ...s, missionV237: m };
  if (mode !== "physical") { updateReport(state); return state; }
  const a = allies(s), points = s.objectives;
  if (s.mission.id === "W3-RTS01") {
    m.objects.push(object(s, "cargo", "Charge désignée du pont", "cargo", a.find(u => PORTERS.includes(u.unitId))!, s.terrain.start));
    m.devices.push(device(s, "watch", "Guet principal", "observation", points[0]), device(s, "bridge-near", "Garde de l'entrée du pont", "guard-post", { x: points[1].x - 90, y: points[1].y }), device(s, "bridge-far", "Garde de la sortie du pont", "guard-post", { x: points[1].x + 90, y: points[1].y }));
    Object.assign(m.extraction, legal(s, points[2]));
  } else if (s.mission.id === "W3-RTS02") {
    m.devices.push(device(s, "post", "Poste de guet à relever", "guard-post", points[2], B.reliefSeconds));
    m.reliefUnitIds = a.filter(u => u.unitId === "W3-U28").map(u => u.id);
  } else if (s.mission.id === "W3-RTS03") {
    const site = legal(s, points[2]);
    m.objects.push(object(s, "regulator", "Régulateur identifié", "regulator", a.find(u => u.unitId === "W3-U19")!, s.terrain.start));
    m.devices.push(device(s, "filter", "Filtre et circuit court", "filter", site, B.repairSeconds), device(s, "valve-a", "Vanne amont", "valve", { x: site.x - 100, y: site.y + 110 }), device(s, "valve-b", "Vanne aval", "valve", { x: site.x + 100, y: site.y + 110 }));
  } else if (s.mission.id === "W3-RTS04") {
    m.devices.push(device(s, "steam-watch", "Observation du cycle de vapeur", "observation", points[0]), device(s, "circuit", "Levier du circuit ouvert", "circuit", points[2], B.defenseSeconds));
  } else if (s.mission.id === "W3-RTS05") {
    const carrier = s.units.find(u => u.side === "enemy")!;
    m.objects.push(object(s, "beacon", "Balise à identifier", "beacon", carrier, carrier, false), object(s, "decoy", "Émetteur au fond du cratère", "decoy", null, legal(s, points[1]), false));
    m.devices.push(device(s, "beacon-watch", "Guet sur le passage du porteur", "observation", s.terrain.observation));
  } else if (s.mission.id === "W3-RTS06") {
    m.devices.push(device(s, "ridge", "Arête du retour", "observation", s.terrain.observation), device(s, "isolated", "Rendez-vous du groupe isolé", "guard-post", points[1]));
    m.isolatedUnitIds = a.filter(u => u.unitId === "W3-U07").map(u => u.id);
    const used = s.units.filter(u => !m.isolatedUnitIds.includes(u.id)).map(pt);
    for (const [i, uid] of m.isolatedUnitIds.entries()) { const u = state.units.find(u => u.id === uid)!; Object.assign(u, legal(s, { x: points[1].x + (i - 1) * 28, y: points[1].y + 60 }, used)); used.push(pt(u)); halt(u); }
  }
  rebuildControl(state); updateReport(state); return state;
}
export function createWarRts25dV237(id: string, rules: Rules): WarRtsStateV237 { return attach(createWarRts25dV236(id, rules), rules, physicalId(id) ? "physical" : "baseline"); }

type ActionKind = "observe" | "guard" | "cross" | "relief" | "pickup" | "deliver" | "operate" | "repair" | "verify" | "identify" | "rendezvous";
interface ActionSpec { id: string; label: string; targetId: string; kind: ActionKind; roles: readonly string[]; required: number; persistent?: boolean }
function specs(s: WarRtsStateV237): ActionSpec[] {
  const list: ActionSpec[] = [], add = (name: string, label: string, target: string, kind: ActionKind, roles: readonly string[], required: number = B.actionSeconds, persistent = false) => list.push({ id: mid(s, name), label, targetId: mid(s, target), kind, roles, required, persistent });
  if (s.mission.id === "W3-RTS01") {
    add("scout", "Reconnaître le guet · éclaireur", "watch", "observe", SCOUTS);
    add("guard-near", "Garder l'entrée du pont · U07", "bridge-near", "guard", ["W3-U07"], B.actionSeconds, true);
    add("guard-far", "Garder la sortie du pont · U07", "bridge-far", "guard", ["W3-U07"], B.actionSeconds, true);
    add("cross", "Faire traverser la charge désignée", "bridge-far", "cross", PORTERS);
  } else if (s.mission.id === "W3-RTS02") {
    add("hold-post", "Tenir le poste jusqu'à la relève · U07", "post", "guard", ["W3-U07"], B.reliefSeconds, true);
    add("relief", "Acheminer la relève déjà déployée · U28", "post", "relief", ["W3-U28"]);
  } else if (s.mission.id === "W3-RTS03") {
    add("deliver", "Livrer le régulateur au filtre · U19", "filter", "deliver", ["W3-U19"]);
    add("valve-a", "Maintenir la vanne amont", "valve-a", "operate", [], B.actionSeconds, true);
    add("valve-b", "Maintenir la vanne aval", "valve-b", "operate", [], B.actionSeconds, true);
    add("repair", "Monter le circuit court · U20", "filter", "repair", ["W3-U20"], B.repairSeconds);
    add("verify", "Vérifier et relier le filtre · U20", "filter", "verify", ["W3-U20"]);
  } else if (s.mission.id === "W3-RTS04") {
    add("steam-watch", "Relever le cycle de vapeur · U20", "steam-watch", "observe", ["W3-U20"]);
    add("defend", "Défendre le levier ouvert · U07", "circuit", "guard", ["W3-U07"], B.defenseSeconds, true);
  } else if (s.mission.id === "W3-RTS05") {
    add("beacon-watch", "Reconnaître le passage du porteur · U01", "beacon-watch", "observe", ["W3-U01"]);
    add("identify-beacon", "Identifier l'émetteur visible · U01", "beacon", "identify", ["W3-U01"]);
    add("identify-decoy", "Vérifier l'émetteur du cratère · U01", "decoy", "identify", ["W3-U01"]);
  } else if (s.mission.id === "W3-RTS06") {
    add("ridge", "Confirmer l'arête de retour · U02", "ridge", "observe", ["W3-U02"]);
    add("rendezvous", "Rejoindre le groupe isolé · U17", "isolated", "rendezvous", ["W3-U17"]);
  }
  for (const o of s.missionV237.objects.filter(o => o.kind !== "decoy")) add(`pickup-${o.kind}`, `Reprendre ${o.label.toLowerCase()}`, o.id.slice(mid(s, "").length), "pickup", o.kind === "beacon" ? ["W3-U04", "W3-U21"] : o.kind === "regulator" ? ["W3-U19"] : PORTERS);
  return list;
}
function target(s: WarRtsStateV237, id: string): WarRtsMissionObjectV237 | WarRtsMissionDeviceV237 | undefined { return s.missionV237.objects.find(o => o.id === id) ?? s.missionV237.devices.find(d => d.id === id); }
function isKnown(s: WarRtsStateV237, o: WarRtsMissionObjectV237) {
  const carrier = s.units.find(u => u.id === o.carrierId);
  return o.kind !== "beacon" || (carrier?.side === "enemy" ? visiblePointWarRts25dV234(s, carrier) : o.identified || visiblePointWarRts25dV234(s, o));
}
function selection(s: WarRtsStateV237, ids: readonly string[], a: ActionSpec) {
  return allies(s).filter(u => ids.includes(u.id) && (!a.roles.length || a.roles.includes(u.unitId))).sort((u, v) => u.id.localeCompare(v.id));
}
function reason(s: WarRtsStateV237, a: ActionSpec, ids: readonly string[]) {
  if (s.phase !== "active") return "Mandat terminé.";
  if (s.missionV237.mode !== "physical") return "Relancez ce mandat pour activer le contrat physique V237.";
  const t = target(s, a.targetId), chosen = selection(s, ids, a), cargo = s.missionV237.objects.find(o => o.kind !== "decoy");
  if (!t) return "Cible absente.";
  if ("carrierId" in t && !isKnown(s, t)) return "L'émetteur doit être réellement visible ; sa position n'est pas transmise sous le brouillard.";
  if (!chosen.length) return a.roles.length ? `Sélectionnez un combattant actif ${a.roles.join(" / ")}.` : "Sélectionnez un opérateur actif.";
  if (has(s, a.id) && !a.persistent) return "Action déjà accomplie.";
  if (["cross", "deliver"].includes(a.kind) && (!cargo?.carrierId || !chosen.some(u => u.id === cargo.carrierId))) return "Sélectionnez le porteur réel de la charge.";
  if (a.kind === "cross" && !has(s, mid(s, "scout"))) return "Un éclaireur doit d'abord reconnaître le guet.";
  if (a.kind === "pickup" && (!("carrierId" in t) || t.status !== "ground")) return "L'objet doit être au sol ; déposez-le avant un transfert.";
  if (a.kind === "pickup" && "identified" in t && !t.identified) return "La vraie balise doit être identifiée par U01 avant récupération.";
  if (a.kind === "pickup" && chosen.every(u => s.missionV237.objects.some(o => o.carrierId === u.id) || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) || (s.logisticsV235.carriedRav[u.id] ?? 0) > 0)) return "Le porteur doit avoir les mains libres de charge, kit et lot RAV.";
  if (a.kind === "deliver" && cargo?.status === "delivered") return "Le régulateur est déjà livré.";
  if (a.kind === "repair" && !has(s, mid(s, "deliver"))) return "Livrez d'abord le régulateur avec U19.";
  if (a.kind === "verify" && !has(s, mid(s, "repair"))) return "Le circuit doit être monté avant vérification.";
  if (a.kind === "identify" && "identified" in t && t.identified) return "Émetteur déjà identifié.";
  if (a.kind === "relief" && !chosen.some(u => s.missionV237.reliefUnitIds.includes(u.id))) return "La relève est le détachement U28 nommé au départ, pas une équipe créée en cours d'action.";
  return "";
}
export function warRtsMissionActionsV237(s: WarRtsStateV237, selectedIds: readonly string[] = []): WarRtsMissionActionV237[] {
  if (s.missionV237.mode !== "physical") return [];
  return specs(s).map(a => { const why = reason(s, a, selectedIds); return { id: a.id, label: a.label, targetId: a.targetId, enabled: !why, reason: why, requiredSeconds: a.required, costRav: 0 }; });
}

function weather(s: WarRtsStateV237): WarRtsMissionWeatherV237 {
  const kind = ["W3-RTS03", "W3-RTS04"].includes(s.mission.id) ? "steam" : s.mission.id === "W3-RTS06" ? "wind" : "none";
  if (kind === "none" || s.missionV237.mode !== "physical") return { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] };
  const beat = Math.floor((s.time + 1e-8) / B.weatherBeat) % 4, phase = beat === 2 ? "active" : beat === 1 ? "warning" : "clear";
  return { kind, phase, remaining: Math.max(0, B.weatherBeat - s.time % B.weatherBeat), visionLimit: kind === "wind" && phase === "active" ? B.windVision : null,
    screens: kind === "steam" && phase === "active" ? [{ x: s.terrain.width * 4 / 9, y: s.terrain.height / 6, width: s.terrain.width * 2 / 9, height: s.terrain.height / 3 }] : [] };
}
function rebuildControl(s: WarRtsStateV237) {
  const m = s.missionV237;
  if (m.mode !== "physical") { delete s.scenarioControl; return; }
  m.weather = weather(s);
  const passive = m.orders.filter(o => ["working", "maintain"].includes(o.phase) && !specs(s).some(a => a.id === o.actionId && a.kind === "guard")).flatMap(o => o.unitIds);
  const carrier = m.objects.find(o => o.kind === "beacon")?.carrierId;
  const fleeing = s.units.find(u => u.id === carrier && u.side === "enemy" && alive(u));
  const raiders = s.mission.id === "W3-RTS04" ? s.units.filter(u => u.side === "enemy" && u.squadId.endsWith("RIVAL-2")).map(u => u.id) : [];
  s.scenarioControl = { managed: true, visionLimit: m.weather.visionLimit, sightScreens: m.weather.screens.map(p => ({ ...p })),
    passiveUnitIds: [...new Set([...passive, ...(fleeing ? [fleeing.id] : [])])], scriptedEnemyIds: [...raiders, ...(fleeing ? [fleeing.id] : [])],
    movementScale: Object.fromEntries(m.objects.filter(o => o.carrierId && ["cargo", "regulator"].includes(o.kind)).map(o => [o.carrierId!, B.carryingSpeed])) };
}
function contested(s: WarRtsStateV237, point: Point, radius: number = B.contestRadius) {
  return s.units.some(u => u.side === "enemy" && alive(u) && dist(u, point) <= radius && sightWarRts25dV234(s, u, point));
}
function activeDevice(s: WarRtsStateV237, name: string) {
  const d = s.missionV237.devices.find(d => d.id === mid(s, name));
  return !!d && d.phase === "ready" && d.operatorIds.some(id => { const u = s.units.find(u => u.id === id); return u && alive(u) && near(s, u, d, d.radius); }) && !contested(s, d);
}
function objectsFollowCarriers(s: WarRtsStateV237) {
  for (const o of s.missionV237.objects) {
    if (!o.carrierId) continue;
    const u = s.units.find(u => u.id === o.carrierId);
    if (!u) continue;
    o.x = u.x; o.y = u.y;
    if (u.status === "down") { o.status = "ground"; o.carrierId = null; note(s, `${o.identified ? o.label : "Un émetteur"} est au sol à la position de son porteur.`); }
    else if (u.status === "evacuated") { o.status = "extracted"; o.carrierId = null; }
  }
}
function cancelAssignments(s: WarRtsStateV237, ids: Set<string>) {
  const m = s.missionV237;
  m.orders = m.orders.filter(o => !o.unitIds.some(id => ids.has(id)));
  m.extraction.requestedUnitIds = m.extraction.requestedUnitIds.filter(id => !ids.has(id));
  for (const d of m.devices) {
    d.operatorIds = d.operatorIds.filter(id => !ids.has(id));
    if (!d.operatorIds.length && specs(s).some(a => a.targetId === d.id && a.persistent) && d.phase !== "destroyed") { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; d.progress = 0; }
  }
}
function route(s: WarRtsStateV237, u: WarRtsUnitV234, point: Point, aggressive = false) {
  const path = findPathWarRts25dV234(s.terrain, u, point, u.radius, s.power); if (!path) return false;
  u.order = { kind: aggressive ? "attack-move" : "move", point: pt(point) }; u.path = path; u.queue = []; u.repathAt = s.time + .6; return true;
}
function approach(s: WarRtsStateV237, u: WarRtsUnitV234, point: Point, occupied: Point[] = []): Point | null {
  const used = [...s.units.filter(v => v.id !== u.id && alive(v)).map(pt), ...occupied];
  for (let ring = 0; ring < 4; ring++) for (let i = 0; i < (ring ? 12 : 1); i++) {
    const p = { x: point.x + Math.cos(i * Math.PI / 6) * ring * 16, y: point.y + Math.sin(i * Math.PI / 6) * ring * 16 };
    if (canStandWarRts25dV234(s.terrain, p, u.radius, s.power) && used.every(q => dist(p, q) >= 20) && findPathWarRts25dV234(s.terrain, u, p, u.radius, s.power)) return p;
  }
  return near(s, u, point, B.interactionRadius) ? pt(u) : null;
}
function missionReady(s: WarRtsStateV237): boolean {
  if (s.mission.id === "W3-RTS01") return has(s, mid(s, "cross"));
  if (s.mission.id === "W3-RTS02") return has(s, mid(s, "relief"));
  if (s.mission.id === "W3-RTS03") return has(s, mid(s, "verify"));
  if (s.mission.id === "W3-RTS04") return has(s, mid(s, "defend")) && s.missionV237.devices.find(d => d.kind === "circuit")!.integrity > 0;
  if (s.mission.id === "W3-RTS05") { const o = s.missionV237.objects.find(o => o.kind === "beacon")!; return o.identified && (o.status === "extracted" || s.units.some(u => u.id === o.carrierId && u.side === "ally" && alive(u))); }
  return has(s, mid(s, "ridge")) && has(s, mid(s, "rendezvous"));
}
function extractionAccessReason(s: WarRtsStateV237) {
  const e = s.missionV237.extraction, depot = s.logisticsV235.posts.find(p => p.kind === "depot")!;
  if (dist(e, depot) < 1 && (depot.owner !== "ally" || warRtsPostContestedV235(s, depot.id))) return "Le débarcadère doit être repris et sécurisé.";
  if (contested(s, e, e.radius)) return "La sortie est contestée : dégagez son périmètre.";
  return "";
}
function extractionReason(s: WarRtsStateV237) { return extractionAccessReason(s) || (missionReady(s) ? "" : "Repli disponible ; les objectifs du contrat restent à accomplir."); }
export function commandWarRts25dV237(current: WarRtsStateV237, command: WarRtsCommandV237): WarRtsUpdateV237 {
  const fail = (message: string): WarRtsUpdateV237 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  const own = ["mission-action", "mission-drop", "mission-evacuate"].includes(command.kind);
  if (current.missionV237.mode !== "physical") {
    if (own) return fail("Cette session conserve son contrat antérieur. Relancez un mandat RTS01–06 pour V237.");
    const r = commandWarRts25dV236(current, command as WarRtsCommandV236);
    if (!r.accepted) return fail(r.message);
    const s = copy(r.state as WarRtsStateV237); updateReport(s); return { ...r, state: s };
  }
  if (["interact", "extract", "power", "stabilize"].includes(command.kind)) return fail("Utilisez le dossier Mission : cette action exige ses objets et ses opérateurs réels.");
  if (command.kind === "mission-drop") {
    const original = current.missionV237.objects.find(o => o.id === command.objectId), carrier = current.units.find(u => u.id === original?.carrierId);
    if (!original || original.status !== "carried" || !carrier || carrier.side !== "ally" || !alive(carrier)) return fail("Seule une charge réellement portée par un allié actif peut être déposée.");
    const s = copy(current), o = s.missionV237.objects.find(o => o.id === original.id)!;
    Object.assign(o, pt(carrier), { status: "ground", carrierId: null }); cancelAssignments(s, new Set([carrier.id])); rebuildControl(s);
    note(s, `${o.label} déposée. Aucun transfert automatique ; un porteur admissible doit la reprendre sur place.`); return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "retreat") {
    const e = current.missionV237.extraction;
    if (!e.extractedUnitIds.length && !allies(current).some(u => near(current, u, e, e.radius))) return fail("Une personne doit atteindre la vraie sortie avant de clôturer le repli.");
    const blocked = extractionAccessReason(current);
    if (blocked && !e.extractedUnitIds.length) return fail(blocked);
    const s = copy(current);
    if (!blocked) for (const u of allies(s).filter(u => near(s, u, s.missionV237.extraction, e.radius))) { u.status = "evacuated"; halt(u); }
    objectsFollowCarriers(s); s.phase = "retreat"; finish(s, "Repli clôturé : les personnes encore sur le terrain sont nommées dans le rapport local.");
    return { state: s, accepted: true, message: s.lastMessage };
  }
  if (command.kind === "mission-action" || command.kind === "mission-evacuate") {
    if (!Array.isArray(command.unitIds) || !command.unitIds.length || command.unitIds.length > 100 || new Set(command.unitIds).size !== command.unitIds.length || command.unitIds.some(id => !allies(current).some(u => u.id === id))) return fail("Sélectionnez des personnes alliées actives et distinctes.");
    let s = copy(current);
    if (command.kind === "mission-evacuate") {
      const why = extractionAccessReason(s); if (why) return fail(why);
      const r = commandWarRts25dV236(s, { kind: "move", unitIds: command.unitIds, point: pt(s.missionV237.extraction), formation: "line" });
      if (!r.accepted) return fail(r.message); s = copy(r.state as WarRtsStateV237);
      cancelAssignments(s, new Set(command.unitIds)); s.missionV237.extraction.requestedUnitIds.push(...command.unitIds);
      note(s, `${command.unitIds.length} personne(s) en route vers la sortie. Chacune doit réellement atteindre le périmètre.`);
    } else {
      const a = specs(s).find(a => a.id === command.actionId); if (!a) return fail("Action de mission inconnue.");
      const why = reason(s, a, command.unitIds); if (why) return fail(why);
      let eligible = selection(s, command.unitIds, a);
      if (["cross", "deliver"].includes(a.kind)) eligible = eligible.filter(u => s.missionV237.objects.some(o => o.carrierId === u.id));
      if (a.kind === "relief") eligible = eligible.filter(u => s.missionV237.reliefUnitIds.includes(u.id));
      if (a.kind === "pickup") eligible = eligible.filter(u => !s.missionV237.objects.some(o => o.carrierId === u.id) && !s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) && !(s.logisticsV235.carriedRav[u.id] > 0));
      const uid = eligible[0].id, t = target(s, a.targetId)!;
      const stopped = commandWarRts25dV236(s, { kind: "stop", unitIds: [uid] }); if (!stopped.accepted) return fail(stopped.message);
      s = copy(stopped.state as WarRtsStateV237); cancelAssignments(s, new Set([uid]));
      const u = s.units.find(u => u.id === uid)!;
      const destination = a.kind === "identify" && seen(s, u, t) ? pt(u) : approach(s, u, t);
      if (!destination || !route(s, u, destination)) return fail("Aucun accès physique au dispositif. Dégagez son périmètre.");
      s.missionV237.orders = s.missionV237.orders.filter(o => o.actionId !== a.id);
      s.missionV237.orders.push({ actionId: a.id, targetId: a.targetId, unitIds: [uid], phase: "approach", progress: a.kind === "repair" ? (target(s, a.targetId) as WarRtsMissionDeviceV237).progress : 0, required: a.required, slots: { [uid]: destination } });
      note(s, `${a.label} : ${u.name} se rend sur place ; le travail exige sa présence.`);
    }
    rebuildControl(s); updateReport(s); return { state: s, accepted: true, message: s.lastMessage };
  }
  if ("unitIds" in command && ["build-structure", "resume-build", "haul-rav", "recover-drop", "build-medical", "heal-post"].includes(command.kind) && command.unitIds.some(id => current.missionV237.objects.some(o => o.carrierId === id))) return fail("Déposez ou livrez d'abord la charge de mission : une personne ne peut porter simultanément un kit ou un autre lot.");
  const r = commandWarRts25dV236(current, command as WarRtsCommandV236); if (!r.accepted) return fail(r.message);
  const s = copy(r.state as WarRtsStateV237);
  if ("unitIds" in command && command.kind !== "set-stance") cancelAssignments(s, new Set(command.unitIds));
  rebuildControl(s); updateReport(s); return { ...r, state: s };
}

function workingAllowed(s: WarRtsStateV237, a: ActionSpec, u: WarRtsUnitV234, t: WarRtsMissionDeviceV237 | WarRtsMissionObjectV237): boolean {
  if (a.kind === "identify") return "identified" in t && isKnown(s, t) && seen(s, u, t);
  if (!near(s, u, t, B.interactionRadius)) return false;
  if (contested(s, t)) return false;
  if (a.kind === "cross") return activeDevice(s, "bridge-near") && activeDevice(s, "bridge-far") && s.missionV237.objects.some(o => o.kind === "cargo" && o.carrierId === u.id);
  if (a.kind === "relief") return activeDevice(s, "post") && has(s, mid(s, "hold-post"));
  if (a.kind === "repair" || a.kind === "verify") return activeDevice(s, "valve-a") && activeDevice(s, "valve-b");
  if (a.kind === "rendezvous") return s.missionV237.isolatedUnitIds.some(id => { const person = s.units.find(v => v.id === id); return person && alive(person) && near(s, person, t, 125); });
  if (a.kind === "pickup") return "status" in t && t.status === "ground" && t.identified;
  if (a.kind === "deliver") return s.missionV237.objects.some(o => o.kind === "regulator" && o.carrierId === u.id);
  return true;
}
function completeAction(s: WarRtsStateV237, a: ActionSpec, o: WarRtsMissionOrderV237, u: WarRtsUnitV234) {
  const t = target(s, a.targetId)!;
  if (a.kind === "pickup" && "carrierId" in t) { t.carrierId = u.id; t.status = "carried"; Object.assign(t, pt(u)); }
  if (a.kind === "deliver") { const cargo = s.missionV237.objects.find(o => o.kind === "regulator")!; cargo.status = "delivered"; cargo.carrierId = null; Object.assign(cargo, pt(t)); }
  if (a.kind === "identify" && "identified" in t) { t.identified = true; t.label = t.kind === "decoy" ? "Leurre reconnu — aucune balise" : "Vraie balise identifiée"; if (t.kind === "beacon") s.missionV237.enemyAlerted = true; }
  if (a.kind !== "pickup") mark(s, a.id);
  if ("phase" in t && a.kind !== "deliver") { t.phase = "ready"; t.progress = t.required; }
  if (a.kind === "verify") mark(s, mid(s, "circuit-connected"));
  if (a.persistent) o.phase = "maintain";
  else { s.missionV237.orders = s.missionV237.orders.filter(j => j !== o); if ("operatorIds" in t) t.operatorIds = t.operatorIds.filter(id => id !== u.id); halt(u); }
  note(s, `${a.label} : action accomplie sur le terrain${a.persistent ? ", présence maintenue" : ""}.`);
}
function processOrders(s: WarRtsStateV237, dt: number) {
  const m = s.missionV237;
  for (const d of m.devices) {
    d.operatorIds = [];
    if (specs(s).some(a => a.targetId === d.id && a.persistent) && d.phase !== "destroyed") { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; if (d.kind !== "circuit" || !has(s, mid(s, "defend"))) d.progress = 0; }
  }
  // Establish occupancy before progress: command-array order cannot make a
  // repair use yesterday's valve operator or let a single person cover both.
  for (const o of m.orders) {
    const a = specs(s).find(a => a.id === o.actionId), t = target(s, o.targetId), u = s.units.find(u => u.id === o.unitIds[0]);
    if (!a || !t || !u || !alive(u) || a.roles.length && !a.roles.includes(u.unitId)) continue;
    if ("phase" in t && near(s, u, t, t.radius)) { t.operatorIds.push(u.id); if (a.persistent && o.progress >= o.required && !contested(s, t)) { t.phase = "ready"; t.progress = t.required; } }
  }
  for (const o of [...m.orders]) {
    const a = specs(s).find(a => a.id === o.actionId), t = target(s, o.targetId), u = s.units.find(u => u.id === o.unitIds[0]);
    if (!a || !t || !u || !alive(u)) { m.orders = m.orders.filter(j => j !== o); continue; }
    if (!workingAllowed(s, a, u, t)) {
      o.phase = "approach";
      if (["guard", "operate"].includes(a.kind)) { o.progress = 0; if ("phase" in t) t.progress = 0; }
      if (a.kind === "identify" && "identified" in t && !isKnown(s, t)) { halt(u); continue; }
      if (!near(s, u, t, a.kind === "identify" ? visionWarRts25dV234(s, u) : B.interactionRadius) && !u.path.length && s.time >= u.repathAt) {
        const destination = approach(s, u, t); if (destination) { route(s, u, destination); o.slots[u.id] = destination; } u.repathAt = s.time + 1;
      }
      continue;
    }
    halt(u);
    if (o.phase === "maintain") continue;
    o.phase = "working";
    o.progress = Math.min(o.required, o.progress + dt);
    if ("phase" in t && !["deliver", "relief", "verify"].includes(a.kind)) { t.phase = "working"; t.progress = o.progress; }
    if (o.progress + 1e-8 >= o.required) { o.progress = o.required; completeAction(s, a, o, u); }
  }
}
function enemyContract(s: WarRtsStateV237) {
  const m = s.missionV237;
  if (s.time < m.nextEnemyAt) return; m.nextEnemyAt = s.time + .8;
  if (s.mission.id === "W3-RTS05") {
    const beacon = m.objects.find(o => o.kind === "beacon")!, u = s.units.find(u => u.id === beacon.carrierId && u.side === "enemy" && alive(u));
    if (!u) return;
    const observed = allies(s).filter(a => seen(s, u, a));
    if (observed.some(a => dist(a, u) < 145) || beacon.identified) m.enemyAlerted = true;
    if (!m.enemyAlerted) { halt(u); return; }
    const exits = [legal(s, { x: 65, y: s.terrain.height - 110 }), legal(s, { x: s.terrain.width - 65, y: s.terrain.height - 110 })];
    const choices = exits.map(p => { const path = findPathWarRts25dV234(s.terrain, u, p, u.radius, s.power); let length = 0, prior: Point = u; for (const q of path ?? []) { length += dist(prior, q); prior = q; } return { p, path, cost: length + observed.reduce((n, a) => n + (dist(a, p) < 420 ? 1400 : 0), 0) }; }).filter(p => p.path !== null).sort((a, b) => a.cost - b.cost);
    if (!choices.length) { halt(u); return; }
    if (dist(u, choices[0].p) < 38) { beacon.status = "lost"; beacon.carrierId = null; s.phase = "defeat"; finish(s, "Le porteur rival a quitté le terrain avec la vraie balise."); return; }
    route(s, u, choices[0].p);
  } else if (s.mission.id === "W3-RTS04") {
    const circuit = m.devices.find(d => d.kind === "circuit")!;
    if (allies(s).some(u => near(s, u, circuit, 160))) m.enemyAlerted = true;
    for (const u of s.units.filter(u => u.side === "enemy" && alive(u) && u.squadId.endsWith("RIVAL-2"))) {
      if (!m.enemyAlerted) { halt(u); continue; }
      if (!allies(s).some(a => seen(s, u, a))) { const p = approach(s, u, circuit); if (p) route(s, u, p, true); }
    }
  }
}
function processCircuit(s: WarRtsStateV237) {
  if (s.mission.id !== "W3-RTS04") return;
  const m = s.missionV237, circuit = m.devices.find(d => d.kind === "circuit")!;
  const guarded = allies(s).some(u => u.unitId === "W3-U07" && near(s, u, circuit, circuit.radius));
  if (!contested(s, circuit, 80) || guarded) { m.nextCircuitHitAt = s.time + B.circuitHitSeconds; return; }
  if (s.time + 1e-8 < m.nextCircuitHitAt) return;
  circuit.integrity = Math.max(0, circuit.integrity - 1); circuit.phase = circuit.integrity ? "damaged" : "destroyed"; m.nextCircuitHitAt = s.time + B.circuitHitSeconds;
  note(s, `Levier non défendu : intégrité du circuit ${circuit.integrity}/${circuit.maxIntegrity}.`);
  if (!circuit.integrity) { s.phase = "defeat"; finish(s, "Le circuit a été détruit après la prise effective du levier."); }
}
function syncRoster(s: WarRtsStateV237) {
  const e = s.missionV237.extraction;
  for (const u of s.units.filter(u => u.side === "ally")) if (!e.nominatedUnitIds.includes(u.id)) e.nominatedUnitIds.push(u.id);
  e.extractedUnitIds = e.nominatedUnitIds.filter(id => s.units.find(u => u.id === id)?.status === "evacuated");
  e.lostUnitIds = e.nominatedUnitIds.filter(id => s.units.find(u => u.id === id)?.status === "down");
  e.leftBehindUnitIds = s.phase === "active" ? [] : e.nominatedUnitIds.filter(id => s.units.find(u => u.id === id)?.status === "active");
  e.requestedUnitIds = e.requestedUnitIds.filter(id => s.units.some(u => u.id === id && alive(u)));
}
function updateReport(s: WarRtsStateV237) {
  syncRoster(s); const m = s.missionV237, e = m.extraction;
  m.report = { result: s.phase, summary: m.mode === "legacy" ? "Session antérieure conservée. Relancez pour le contrat physique V237 ; aucun objet ou gain ajouté." : m.mode === "baseline" ? "Adaptation V236 : ce mandat ne possède pas encore son contrat physique complet." : s.phase === "active" ? "Contrat physique en cours. Les personnes, charges et pertes restent propres à cet exercice." : s.lastMessage,
    extractedUnitIds: [...e.extractedUnitIds], lostUnitIds: [...e.lostUnitIds], leftBehindUnitIds: [...e.leftBehindUnitIds], objectIds: m.objects.filter(o => ["extracted", "delivered"].includes(o.status)).map(o => o.id), campaignApplied: false };
}
function finish(s: WarRtsStateV237, message: string) {
  s.missionV237.orders = []; s.missionV237.extraction.requestedUnitIds = [];
  for (const d of s.missionV237.devices) {
    d.operatorIds = [];
    if (specs(s).some(a => a.targetId === d.id && a.persistent) && d.phase !== "destroyed") { d.phase = d.integrity < d.maxIntegrity ? "damaged" : "idle"; d.progress = 0; }
  }
  for (const u of s.units) if (alive(u)) halt(u);
  settleWarRtsStateV236(s); note(s, message); rebuildControl(s); updateReport(s);
}
function processExtraction(s: WarRtsStateV237) {
  const m = s.missionV237, e = m.extraction;
  if (!extractionAccessReason(s)) {
    for (const uid of [...e.requestedUnitIds]) {
      const u = s.units.find(u => u.id === uid); if (!u || !alive(u)) continue;
      if (!near(s, u, e, e.radius)) {
        // A wide formation can initially place outer slots beyond the exit.
        // Once space is freed, each remaining named person takes a real path
        // inside; reaching a formation slot alone never counts as extraction.
        if (!u.path.length && s.time >= u.repathAt) { const p = approach(s, u, e); if (p) route(s, u, p); u.repathAt = s.time + 1; }
        continue;
      }
      u.status = "evacuated"; halt(u); cancelAssignments(s, new Set([uid])); note(s, `${u.name} (${u.id}) a atteint la sortie.`);
    }
  }
  objectsFollowCarriers(s); syncRoster(s); settleWarRtsStateV236(s);
  if (allies(s).length || s.phase !== "active") return;
  if (s.logisticsV235.reinforcements.some(r => r.status === "pending") && s.logisticsV235.posts[0].owner === "ally" && !e.extractedUnitIds.length) return;
  const cargo = m.objects.find(o => o.kind === "cargo" || o.kind === "beacon");
  const engineerReturned = s.mission.id !== "W3-RTS03" || e.extractedUnitIds.some(id => s.units.find(u => u.id === id)?.unitId === "W3-U20");
  const isolatedReturned = s.mission.id !== "W3-RTS06" || m.isolatedUnitIds.some(id => e.extractedUnitIds.includes(id));
  const success = missionReady(s) && e.extractedUnitIds.length > 0 && (!cargo || cargo.status === "extracted") && engineerReturned && isolatedReturned;
  s.phase = success ? "victory" : e.extractedUnitIds.length ? "retreat" : "defeat";
  finish(s, success ? "Contrat accompli : les survivants nommés ont atteint la sortie, avec la charge requise. Résultat local, sans transfert campagne." : e.extractedUnitIds.length ? "Repli physique achevé : les survivants sont sortis, mais le contrat est incomplet. Aucun résultat de victoire ni gain campagne." : "Le contrat ne peut plus être accompli : aucune personne active et aucun renfort encore déployable.");
}
/** Each <=1/30 s update shares the real field, logistics and tactical state.
 * Objective progress cannot run in parallel in the generic V234 layer. */
export function stepWarRts25dV237(current: WarRtsStateV237, seconds: number): WarRtsStateV237 {
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  if (current.missionV237.mode !== "physical") { const s = copy(stepWarRts25dV236(current, seconds) as WarRtsStateV237); updateReport(s); return s; }
  let s = copy(current);
  const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let i = 0; i < count && s.phase === "active"; i++) {
    objectsFollowCarriers(s); rebuildControl(s); enemyContract(s); if (s.phase !== "active") break;
    s = stepWarRts25dV236(s, dt) as WarRtsStateV237;
    objectsFollowCarriers(s); rebuildControl(s); processOrders(s, dt); processCircuit(s);
    if (s.phase === "active") processExtraction(s);
    rebuildControl(s); updateReport(s);
  }
  return s;
}

export function warRtsMissionTargetsV237(s: WarRtsStateV237): WarRtsMissionTargetV237[] {
  if (s.missionV237.mode !== "physical") return [];
  const phases = { idle: "En attente", working: "Travail en cours", ready: "Opérationnel", damaged: "Endommagé", destroyed: "Détruit" };
  const objectPhases = { ground: "Au sol", carried: "Transporté", delivered: "Livré", extracted: "Sorti", lost: "Perdu" };
  const m = s.missionV237, result: WarRtsMissionTargetV237[] = m.devices.map(d => ({ id: d.id, label: d.label, kind: "device", ...pt(d),
    status: d.kind === "circuit" ? `${phases[d.phase]} · intégrité ${d.integrity}/${d.maxIntegrity}` : phases[d.phase], known: true, progress: d.progress, required: d.required, sourceId: d.sourceId }));
  for (const o of m.objects) {
    if (!isKnown(s, o)) continue;
    result.push({ id: o.id, label: o.identified ? o.label : "Émetteur à identifier", kind: "object", ...pt(o), status: objectPhases[o.status], known: true, carrierId: o.carrierId, sourceId: o.sourceId });
  }
  result.push({ id: mid(s, "extraction"), label: "Sortie des personnes nommées", kind: "extraction", ...pt(m.extraction), status: extractionReason(s) || "Sortie disponible", known: true,
    progress: m.extraction.extractedUnitIds.length, required: m.extraction.nominatedUnitIds.length - m.extraction.lostUnitIds.length, sourceId: s.mission.id });
  for (const uid of m.isolatedUnitIds) { const u = s.units.find(u => u.id === uid); if (u) result.push({ id: u.id, label: u.name, kind: "unit", ...pt(u), status: u.status === "active" ? "Sur le terrain" : u.status === "down" ? "Hors de combat" : "Sorti", known: true, sourceId: u.unitId }); }
  return result;
}
export function warRtsMissionObjectivesV237(s: WarRtsStateV237): WarRtsMissionObjectiveV237[] {
  if (s.missionV237.mode !== "physical") return s.objectives.map(o => ({ id: o.id, title: o.title, completed: o.completed, progress: o.progress, required: o.required, status: o.completed ? "Accompli" : "Adaptation V236", targetId: o.id }));
  const result: WarRtsMissionObjectiveV237[] = [], m = s.missionV237;
  const add = (name: string, title: string, action: string, targetName: string) => {
    const a = specs(s).find(a => a.id === mid(s, action)), completed = has(s, mid(s, action)), order = m.orders.find(o => o.actionId === a?.id);
    const required = a?.required ?? 1, progress = completed ? required : order?.progress ?? 0;
    result.push({ id: mid(s, `objective-${name}`), title, completed, progress, required, status: completed ? "Accompli physiquement" : order?.phase === "approach" ? "Approche ou condition de terrain en attente" : order?.phase === "working" ? "Travail sur place" : "À accomplir", targetId: mid(s, targetName) });
  };
  if (s.mission.id === "W3-RTS01") { add("watch", "Reconnaître le guet avec un éclaireur admissible", "scout", "watch"); add("bridge", "Traverser avec la charge et un U07 à chaque extrémité", "cross", "bridge-far"); }
  else if (s.mission.id === "W3-RTS02") { add("hold", "Maintenir un U07 au poste pendant la relève", "hold-post", "post"); add("relief", "Faire arriver la relève U28 déjà déployée", "relief", "post"); }
  else if (s.mission.id === "W3-RTS03") { add("delivery", "Livrer le régulateur transporté par U19", "deliver", "filter"); add("repair", "Monter le circuit avec U20 et deux opérateurs aux vannes", "repair", "filter"); add("verify", "Vérifier le filtre et sa liaison à la source", "verify", "filter"); }
  else if (s.mission.id === "W3-RTS04") { add("circuit", "Tenir le levier avec U07 sans perdre l'intégrité du circuit", "defend", "circuit"); }
  else if (s.mission.id === "W3-RTS05") {
    const o = m.objects.find(o => o.kind === "beacon")!, recovered = o.status === "extracted" || s.units.some(u => u.id === o.carrierId && u.side === "ally");
    result.push({ id: mid(s, "objective-beacon"), title: "Identifier la vraie balise avec U01, puis la reprendre avec U04/U21", completed: o.identified && recovered, progress: Number(o.identified) + Number(recovered), required: 2, status: o.status === "lost" ? "Balise échappée" : o.identified ? recovered ? "Balise reprise" : "Vraie balise identifiée" : "Observation réelle requise", targetId: isKnown(s, o) ? o.id : mid(s, "beacon-watch") });
  } else { add("ridge", "Confirmer l'arête avec U02 malgré les rafales", "ridge", "ridge"); add("group", "Rejoindre réellement le groupe isolé avec U17", "rendezvous", "isolated"); }
  const e = m.extraction, required = Math.max(1, e.nominatedUnitIds.length - e.lostUnitIds.length), completed = s.phase === "victory";
  result.push({ id: mid(s, "objective-extraction"), title: "Faire atteindre la sortie à chaque survivant nommé et à la charge requise", completed, progress: e.extractedUnitIds.length, required, status: completed ? "Extraction enregistrée localement" : extractionReason(s) || "Donnez les ordres d'extraction par personnes", targetId: mid(s, "extraction") });
  return result;
}

/** Only dynamic mission data are written; weather, source cells, labels,
 * geometry and the report are rebuilt. V234–236 snapshots migrate as legacy
 * sessions without spawning a new regulator, carrier, isolated team or RAV. */
export function serializeWarRts25dV237(s: WarRtsStateV237): string {
  const m = s.missionV237;
  return JSON.stringify({ version: 237, field: JSON.parse(serializeWarRts25dV236(s)), missionV237: {
    version: 237, mode: m.mode, sourceId: m.sourceId,
    objects: m.objects.map(o => ({ id: o.id, x: o.x, y: o.y, status: o.status, carrierId: o.carrierId, identified: o.identified })),
    devices: m.devices.map(d => ({ id: d.id, phase: d.phase, progress: d.progress, integrity: d.integrity, operatorIds: d.operatorIds })),
    orders: m.orders, milestones: m.milestones, enemyAlerted: m.enemyAlerted,
    nextEnemyAt: m.nextEnemyAt, nextCircuitHitAt: m.nextCircuitHitAt,
    extraction: { nominatedUnitIds: m.extraction.nominatedUnitIds, requestedUnitIds: m.extraction.requestedUnitIds, extractedUnitIds: m.extraction.extractedUnitIds, lostUnitIds: m.extraction.lostUnitIds, leftBehindUnitIds: m.extraction.leftBehindUnitIds },
  } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const number = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const finite = (v: unknown): v is Point => record(v) && typeof v.x === "number" && Number.isFinite(v.x) && typeof v.y === "number" && Number.isFinite(v.y);
const stringList = (v: unknown, allowed: readonly string[], maximum = allowed.length): v is string[] => Array.isArray(v) && v.length <= maximum && new Set(v).size === v.length && v.every(x => typeof x === "string" && allowed.includes(x));
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
function validMilestones(s: WarRtsStateV237): boolean {
  const m = s.missionV237, names = m.milestones;
  if (has(s, mid(s, "cross")) && !has(s, mid(s, "scout"))) return false;
  if (has(s, mid(s, "relief")) && !has(s, mid(s, "hold-post"))) return false;
  if (has(s, mid(s, "repair")) && !has(s, mid(s, "deliver")) || has(s, mid(s, "verify")) && !has(s, mid(s, "repair"))) return false;
  if (names.includes(mid(s, "circuit-connected")) !== has(s, mid(s, "verify"))) return false;
  const regulator = m.objects.find(o => o.kind === "regulator");
  if (regulator && (regulator.status === "delivered") !== has(s, mid(s, "deliver"))) return false;
  for (const o of m.objects.filter(o => ["beacon", "decoy"].includes(o.kind))) if (o.identified !== has(s, mid(s, `identify-${o.kind}`))) return false;
  return true;
}
export function restoreWarRts25dV237(raw: unknown, rules: Rules): WarRtsStateV237 | null {
  try {
    if (typeof raw === "string" && raw.length > 1300000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if ([234, 235, 236].includes(Number(saved.version))) { const field = restoreWarRts25dV236(saved, rules); return field ? attach(field, rules, "legacy") : null; }
    if (saved.version !== 237 || !record(saved.field) || saved.field.version !== 236 || !record(saved.missionV237)) return null;
    const d = saved.missionV237;
    if (d.version !== 237 || !["physical", "legacy", "baseline"].includes(String(d.mode)) || typeof d.sourceId !== "string" || d.mode === "physical" && !physicalId(d.sourceId) || d.mode === "baseline" && physicalId(d.sourceId)) return null;
    const field = restoreWarRts25dV236(saved.field, rules, d.mode === "physical" ? { missionManaged: true } : undefined);
    if (!field || field.mission.id !== d.sourceId) return null;
    const template = d.mode === "physical" ? createWarRts25dV237(d.sourceId, rules) : attach(createWarRts25dV236(d.sourceId, rules), rules, d.mode as "legacy" | "baseline");
    const s: WarRtsStateV237 = { ...field, missionV237: template.missionV237 }, m = s.missionV237;
    const unitIds = s.units.filter(u => u.side === "ally").map(u => u.id);
    if (!record(d.extraction) || !stringList(d.extraction.nominatedUnitIds, unitIds) || !sameList(d.extraction.nominatedUnitIds, unitIds) ||
      !stringList(d.extraction.requestedUnitIds, unitIds) || !stringList(d.extraction.extractedUnitIds, unitIds) || !stringList(d.extraction.lostUnitIds, unitIds) || !stringList(d.extraction.leftBehindUnitIds, unitIds) ||
      typeof d.enemyAlerted !== "boolean" || !number(d.nextEnemyAt, 0, s.time + .8 + 1e-6) || !number(d.nextCircuitHitAt, 0, s.time + B.circuitHitSeconds + 1e-6)) return null;
    m.extraction = { ...m.extraction, nominatedUnitIds: [...unitIds], requestedUnitIds: [...d.extraction.requestedUnitIds], extractedUnitIds: [...d.extraction.extractedUnitIds], lostUnitIds: [...d.extraction.lostUnitIds], leftBehindUnitIds: [...d.extraction.leftBehindUnitIds] };
    if (!sameList(m.extraction.extractedUnitIds, unitIds.filter(id => s.units.find(u => u.id === id)?.status === "evacuated")) || !sameList(m.extraction.lostUnitIds, unitIds.filter(id => s.units.find(u => u.id === id)?.status === "down")) ||
      !sameList(m.extraction.leftBehindUnitIds, s.phase === "active" ? [] : unitIds.filter(id => s.units.find(u => u.id === id)?.status === "active")) ||
      m.extraction.requestedUnitIds.some(id => !allies(s).some(u => u.id === id))) return null;
    if (!Array.isArray(d.objects) || d.objects.length !== m.objects.length || !Array.isArray(d.devices) || d.devices.length !== m.devices.length || !Array.isArray(d.orders) || d.orders.length > s.units.length) return null;
    const actionSpecs = specs(s), milestoneIds = actionSpecs.filter(a => a.kind !== "pickup").map(a => a.id);
    if (s.mission.id === "W3-RTS03") milestoneIds.push(mid(s, "circuit-connected"));
    if (!stringList(d.milestones, m.mode === "physical" ? milestoneIds : [])) return null;
    m.milestones = [...d.milestones]; m.enemyAlerted = d.enemyAlerted; m.nextEnemyAt = d.nextEnemyAt; m.nextCircuitHitAt = d.nextCircuitHitAt;
    const carrying = new Set<string>();
    for (let i = 0; i < m.objects.length; i++) {
      const v = d.objects[i], o = m.objects[i];
      if (!record(v) || v.id !== o.id || !finite(v) || !canStandWarRts25dV234(s.terrain, v, 0, true) || !["ground", "carried", "delivered", "extracted", "lost"].includes(String(v.status)) || typeof v.identified !== "boolean" || v.carrierId !== null && typeof v.carrierId !== "string") return null;
      if ((v.status === "carried") !== (v.carrierId !== null) || o.kind === "decoy" && v.status !== "ground" || o.kind !== "regulator" && v.status === "delivered" || ["cargo", "regulator"].includes(o.kind) && !v.identified) return null;
      if (v.carrierId) {
        const u = s.units.find(u => u.id === v.carrierId && alive(u));
        const roles = o.kind === "cargo" ? PORTERS : o.kind === "regulator" ? ["W3-U19"] : ["W3-U04", "W3-U21"];
        if (!u || carrying.has(u.id) || dist(u, v) > 1e-6 || u.side === "ally" && (!roles.includes(u.unitId) || !v.identified || s.tacticsV236.structures.some(b => b.kit.carrierId === u.id) || (s.logisticsV235.carriedRav[u.id] ?? 0) > 0) || u.side === "enemy" && (o.kind !== "beacon" || u.id !== template.missionV237.objects.find(x => x.kind === "beacon")?.carrierId)) return null;
        carrying.add(u.id);
      }
      if (v.status === "extracted" && (dist(v, m.extraction) > m.extraction.radius + 1e-6 || !m.extraction.extractedUnitIds.length) || v.status === "lost" && (o.kind !== "beacon" || s.phase !== "defeat") || v.status === "delivered" && dist(v, m.devices.find(d => d.kind === "filter")!) > 1e-6) return null;
      Object.assign(o, pt(v), { status: v.status, carrierId: v.carrierId, identified: v.identified });
      if (o.identified && ["beacon", "decoy"].includes(o.kind)) o.label = o.kind === "beacon" ? "Vraie balise identifiée" : "Leurre reconnu — aucune balise";
    }
    for (let i = 0; i < m.devices.length; i++) {
      const v = d.devices[i], device = m.devices[i];
      if (!record(v) || v.id !== device.id || !["idle", "working", "ready", "damaged", "destroyed"].includes(String(v.phase)) || !number(v.progress, 0, device.required) || !Number.isSafeInteger(v.integrity) || !number(v.integrity, 0, device.maxIntegrity) || !stringList(v.operatorIds, unitIds) || v.operatorIds.some(id => !allies(s).some(u => u.id === id))) return null;
      if ((v.integrity === 0) !== (v.phase === "destroyed") || device.kind !== "circuit" && v.integrity !== device.maxIntegrity || v.phase === "ready" && v.progress !== device.required) return null;
      Object.assign(device, { phase: v.phase, progress: v.progress, integrity: v.integrity, operatorIds: [...v.operatorIds] });
    }
    const assigned = new Set<string>(), assignedActions = new Set<string>(); m.orders = [];
    for (const v of d.orders) {
      if (!record(v) || typeof v.actionId !== "string" || assignedActions.has(v.actionId)) return null;
      const a = actionSpecs.find(a => a.id === v.actionId);
      if (!a || v.targetId !== a.targetId || !stringList(v.unitIds, unitIds, 1) || v.unitIds.length !== 1 || !["approach", "working", "maintain"].includes(String(v.phase)) || v.required !== a.required || !number(v.progress, 0, a.required) || !record(v.slots) || Object.keys(v.slots).length !== 1 || v.phase === "maintain" && (!a.persistent || v.progress !== a.required)) return null;
      const uid = v.unitIds[0], u = allies(s).find(u => u.id === uid), p = v.slots[uid];
      if (!u || assigned.has(uid) || a.roles.length && !a.roles.includes(u.unitId) || !finite(p) || !canStandWarRts25dV234(s.terrain, p, u.radius, true) || s.tacticsV236.orders.some(o => o.unitIds.includes(uid)) || s.tacticsV236.structures.some(b => b.builderId === uid) || s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid) || m.extraction.requestedUnitIds.includes(uid)) return null;
      assigned.add(uid); assignedActions.add(a.id); m.orders.push({ actionId: a.id, targetId: a.targetId, unitIds: [uid], phase: v.phase as WarRtsMissionOrderV237["phase"], progress: v.progress, required: a.required, slots: { [uid]: pt(p) } });
    }
    if (m.mode !== "physical" && (m.objects.length || m.devices.length || m.orders.length || m.milestones.length || m.enemyAlerted || m.extraction.requestedUnitIds.length)) return null;
    if (m.mode === "physical") {
      if (s.objectives.some(o => o.completed || o.progress !== 0) || s.escort && (s.escort.secured || s.escort.extracted || s.escort.carrierId !== null) || s.extractionRequested || !validMilestones(s)) return null;
      if (m.devices.some(d => d.operatorIds.some(uid => !m.orders.some(o => o.targetId === d.id && o.unitIds.includes(uid))))) return null;
      if (s.phase !== "active" && (m.orders.length || m.extraction.requestedUnitIds.length)) return null;
      if (s.phase === "victory" && (!missionReady(s) || !m.extraction.extractedUnitIds.length || allies(s).length || m.objects.some(o => ["cargo", "beacon"].includes(o.kind) && o.status !== "extracted") || s.mission.id === "W3-RTS03" && !s.units.some(u => u.unitId === "W3-U20" && u.status === "evacuated") || s.mission.id === "W3-RTS06" && !m.isolatedUnitIds.some(id => m.extraction.extractedUnitIds.includes(id)))) return null;
      if (s.phase === "defeat" && allies(s).length && !m.objects.some(o => o.status === "lost") && !m.devices.some(d => d.integrity === 0)) return null;
      for (const uid of m.extraction.extractedUnitIds) if (dist(s.units.find(u => u.id === uid)!, m.extraction) > m.extraction.radius + 1e-6) return null;
    }
    rebuildControl(s); updateReport(s); if (!warRtsLogisticsBalanceV235(s).balanced) return null;
    return s;
  } catch { return null; }
}
