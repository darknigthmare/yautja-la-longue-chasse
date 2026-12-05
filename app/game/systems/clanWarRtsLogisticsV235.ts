import type { WarRulesV6, WarUnitDefinitionV6 } from "./clanWarBibleV6";
import {
  createWarRts25dV234, commandWarRts25dV234, stepWarRts25dV234,
  serializeWarRts25dV234, restoreWarRts25dV234, makeWarRtsMembersV234,
  canStandWarRts25dV234, clearSegmentWarRts25dV234,
  type WarRtsStateV234, type WarRtsUnitV234, type WarRtsPointV234, type WarRtsCommandV234, type WarRtsRestorePolicyV234,
} from "./clanWarRts25dV234";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
/** Source prices and PC remain literal. Seconds, carrying capacities, capture
 * duration and finite treatment charges are authored tactical balance, not
 * film canon. The reserve is partitioned from the source mission starting RAV. */
export const WAR_RTS_LOGISTICS_BALANCE_V235 = {
  secondsPerTurn: 3, captureSeconds: 6, gatheringSeconds: 2,
  carrierCapacity: 6, otherCapacity: 2, medicalCharges: 3, healSeconds: 6, healHp: 6,
} as const;
export interface WarRtsMedicalV235 {
  phase: "none" | "building" | "ready"; progress: number; required: number; charges: number;
  treatments: { id: string; patientId: string; costRav: number; healed: number; status: "active" | "completed" | "interrupted" }[];
}
export interface WarRtsPostV235 extends WarRtsPointV234 {
  id: string; name: string; kind: "depot" | "cache"; radius: number;
  owner: "ally" | "enemy" | "neutral"; captureProgress: number; captureRequired: number; enemyProgress: number;
  reserve: number; initialReserve: number; medical: WarRtsMedicalV235;
}
export interface WarRtsReinforcementV235 {
  id: string; unitId: string; squadId: string; costRav: number; commandPoints: number;
  orderedAt: number; readyAt: number; status: "pending" | "arrived" | "cancelled";
}
export interface WarRtsLogisticsJobV235 {
  id: string; kind: "capture" | "haul" | "build-medical" | "heal";
  unitId: string; postId: string; phase: "to-post" | "working" | "to-depot" | "to-drop";
  progress: number; required: number; patientId?: string; dropId?: string; treatmentId?: string;
}
export interface WarRtsLogisticsV235 {
  version: 235; posts: WarRtsPostV235[]; reserveInitial: number; reserveCollected: number;
  recruitmentSpent: number; constructionSpent: number; medicalSpent: number; ammunitionSpent: number;
  /** Optional V236 ledger, checked against source-priced works by its wrapper. */
  engineeringSpent?: number;
  reinforcements: WarRtsReinforcementV235[]; jobs: WarRtsLogisticsJobV235[];
  carriedRav: Record<string, number>; drops: (WarRtsPointV234 & { id: string; rav: number })[];
  nextOrder: number; catalog: WarUnitDefinitionV6[];
  source: { medicalCost: number; medicalUpkeep: number; medicalDelayTurns: number; medicalOperator: string; cacheCapacity: number };
}
/** V234 field version retained so renderers and archived exercise data stay
 * compatible. The optional logistics extension and its save envelope are V235. */
export interface WarRtsStateV235 extends WarRtsStateV234 { logisticsV235: WarRtsLogisticsV235 }
export type WarRtsCommandV235 = WarRtsCommandV234
  | { kind: "capture-post" | "haul-rav" | "build-medical" | "heal-post"; postId: string; unitIds: string[] }
  | { kind: "deliver-rav"; unitIds: string[] }
  | { kind: "recover-drop"; dropId: string; unitIds: string[] }
  | { kind: "recruit"; unitId: string }
  | { kind: "cancel-recruit"; orderId: string };
export interface WarRtsUpdateV235 { state: WarRtsStateV235; accepted: boolean; message: string }
const distance = (a: WarRtsPointV234, b: WarRtsPointV234) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV234) => s.units.filter(u => u.side === "ally" && alive(u));
const copyPoint = (p: WarRtsPointV234) => ({ x: p.x, y: p.y });
const round = (n: number) => Math.round(n * 1000) / 1000;
const capacity = (u: WarRtsUnitV234) => u.unitId === "W3-U19" ? WAR_RTS_LOGISTICS_BALANCE_V235.carrierCapacity : WAR_RTS_LOGISTICS_BALANCE_V235.otherCapacity;
const depot = (s: WarRtsStateV235) => s.logisticsV235.posts.find(p => p.kind === "depot")!;
const withinReach = (s: WarRtsStateV234, u: WarRtsUnitV234, p: WarRtsPointV234, radius: number) =>
  !s.scenarioControl?.suspendedUnitIds?.includes(u.id) && (s.scenarioControl?.unitLevels?.[u.id] ?? 0) === (p.level ?? 0) && distance(u, p) <= radius && clearSegmentWarRts25dV234(s.terrain, u, p, u.radius, s.power);
function clone(s: WarRtsStateV235): WarRtsStateV235 {
  const l = s.logisticsV235;
  return { ...s, units: s.units.map(u => ({ ...u, path: u.path.map(copyPoint), queue: u.queue.map(o => ({ ...o, ...(o.point ? { point: copyPoint(o.point) } : {}) })), order: { ...u.order, ...(u.order.point ? { point: copyPoint(u.order.point) } : {}) } })),
    log: [...s.log], logisticsV235: { ...l, posts: l.posts.map(p => ({ ...p, medical: { ...p.medical, treatments: p.medical.treatments.map(r => ({ ...r })) } })),
      reinforcements: l.reinforcements.map(r => ({ ...r })), jobs: l.jobs.map(j => ({ ...j })), carriedRav: { ...l.carriedRav }, drops: l.drops.map(d => ({ ...d })) } };
}
function note(s: WarRtsStateV235, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function identity(s: WarRtsStateV235, prefix: string) { return `W235-${s.mission.id}-${prefix}-${s.logisticsV235.nextOrder++}`; }
function legalPoint(s: WarRtsStateV234, requested: WarRtsPointV234): WarRtsPointV234 {
  // Place authored posts against closed doors so toggling power or restoring a
  // checkpoint never changes their physical location.
  if (canStandWarRts25dV234(s.terrain, requested, 8, false)) return copyPoint(requested);
  for (let ring = 1; ring <= 12; ring++) for (let n = 0; n < 16; n++) {
    const p = { x: requested.x + Math.cos(n / 16 * Math.PI * 2) * ring * 12, y: requested.y + Math.sin(n / 16 * Math.PI * 2) * ring * 12 };
    if (canStandWarRts25dV234(s.terrain, p, 8, false)) return p;
  }
  throw new Error("Aucun emplacement praticable pour le poste logistique.");
}
function sourceTerms(rules: Rules): WarRtsLogisticsV235["source"] {
  const row = rules.entries.find(e => e.id === "W3-S11" && e.sheet === "Structures de guerre");
  const value = (column: string) => row?.fields.find(f => f.column === column)?.value;
  const medicalCost = value("D"), medicalUpkeep = value("E"), medicalDelayTurns = value("F"), medicalOperator = value("G");
  const cache = rules.entries.find(e => e.id === "W3-S03" && e.sheet === "Structures de guerre");
  if (![medicalCost, medicalUpkeep, medicalDelayTurns].every(v => typeof v === "number" && Number.isSafeInteger(v) && v >= 1 && v <= 100) ||
    medicalOperator !== "W3-U18" || !rules.units.some(u => u.id === medicalOperator) || !String(cache?.fields.find(f => f.column === "H")?.value).includes("vingt RAV identifiées")) throw new Error("Sources W3-S03/S11 de logistique absentes ou incompatibles.");
  return { medicalCost: medicalCost as number, medicalUpkeep: medicalUpkeep as number, medicalDelayTurns: medicalDelayTurns as number, medicalOperator, cacheCapacity: 20 };
}
function attach(s: WarRtsStateV234, rules: Rules, partition: boolean): WarRtsStateV235 {
  const terms = sourceTerms(rules), each = partition ? Math.min(terms.cacheCapacity, Math.floor(s.initialRav / 6)) : 0;
  const points = [s.terrain.extraction, ...s.map.landmarks.slice(0, 2).map(p => legalPoint(s, { x: (p.at.x + .5) * s.terrain.cellSize + 48, y: (p.at.y + .5) * s.terrain.cellSize + 35 }))];
  const posts: WarRtsPostV235[] = points.map((p, index) => ({ ...p, id: `W235-${s.mission.id}-${index === 0 ? "DEPOT" : `CACHE-${index}`}`,
    name: index === 0 ? "Dépôt de retour" : index === 1 ? "Réserve de l'approche" : "Réserve du passage", kind: index === 0 ? "depot" : "cache", radius: 100,
    owner: index === 0 ? "ally" : "neutral", captureProgress: 0, captureRequired: 6, enemyProgress: 0,
    reserve: index === 0 ? 0 : each, initialReserve: index === 0 ? 0 : each,
    medical: { phase: "none", progress: 0, required: terms.medicalDelayTurns * 3, charges: 0, treatments: [] } }));
  const state: WarRtsStateV235 = { ...s, ravRemaining: s.ravRemaining - each * 2, logisticsV235: {
    version: 235, posts, reserveInitial: each * 2, reserveCollected: 0, recruitmentSpent: 0, constructionSpent: 0,
    medicalSpent: 0, ammunitionSpent: partition ? 0 : round(s.initialRav - s.ravRemaining), reinforcements: [], jobs: [], carriedRav: {}, drops: [], nextOrder: 1,
    catalog: rules.units.map(u => ({ ...u })), source: terms,
  } };
  state.pcCommitted = commandPoints(state); return state;
}
export function createWarRts25dV235(id: string, rules: Rules): WarRtsStateV235 { return attach(createWarRts25dV234(id, rules), rules, true); }
/** A physical mission may place the same return depot at its source-owned
 * refuge. This changes neither its identity nor any reserve or expenditure. */
export function relocateWarRtsDepotV235(s: WarRtsStateV235, point: WarRtsPointV234) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !canStandWarRts25dV234(s.terrain, point, 8, true)) throw new Error("Le refuge du dépôt n’a pas d’appui praticable.");
  const post = depot(s); post.x = point.x; post.y = point.y;
}
export function warRtsPostContestedV235(s: WarRtsStateV235, postId: string): boolean {
  const p = s.logisticsV235.posts.find(p => p.id === postId); if (!p) return false;
  return s.units.some(u => u.side === "enemy" && alive(u) && !s.scenarioControl?.nonCombatantIds?.includes(u.id) && withinReach(s, u, p, p.radius));
}
function commandPoints(s: WarRtsStateV235) {
  const squads = new Map(allies(s).map(u => [u.squadId, u.unitId]));
  return [...squads.values()].reduce((sum, id) => sum + (s.logisticsV235.catalog.find(u => u.id === id)?.commandPoints ?? 0), 0)
    + s.logisticsV235.reinforcements.filter(r => r.status === "pending").reduce((n, r) => n + r.commandPoints, 0);
}
export function warRtsLogisticsBalanceV235(s: WarRtsStateV235) {
  const l = s.logisticsV235, inCaches = l.posts.reduce((n, p) => n + p.reserve, 0), carried = Object.values(l.carriedRav).reduce((a, b) => a + b, 0), dropped = l.drops.reduce((n, d) => n + d.rav, 0);
  const spent = l.recruitmentSpent + l.constructionSpent + l.medicalSpent + l.ammunitionSpent + (l.engineeringSpent ?? 0);
  return { initial: s.initialRav, available: s.ravRemaining, inCaches, carried, dropped, spent, total: round(s.ravRemaining + inCaches + carried + dropped + spent), balanced: Math.abs(s.initialRav - s.ravRemaining - inCaches - carried - dropped - spent) < .002,
    commandPoints: commandPoints(s), commandMaximum: s.pcMaximum, reservedCommand: l.reinforcements.filter(r => r.status === "pending").reduce((n, r) => n + r.commandPoints, 0) };
}
export function warRtsRecruitOptionsV235(s: WarRtsStateV235) {
  const base = depot(s), committed = commandPoints(s), pending = s.logisticsV235.reinforcements.filter(r => r.status === "pending").length;
  return s.logisticsV235.catalog.map(u => {
    const reason = s.phase !== "active" ? "Mandat terminé" : base.owner !== "ally" || warRtsPostContestedV235(s, base.id) ? "Dépôt non sécurisé" :
      committed + u.commandPoints > s.pcMaximum ? "Plafond PC atteint" : s.ravRemaining < u.recruitmentRav ? "RAV disponibles insuffisants" : pending >= 3 ? "Trois arrivées déjà réservées" :
        s.logisticsV235.reinforcements.filter(r => r.status !== "cancelled").length >= 16 || s.logisticsV235.reinforcements.length >= 128 ? "Limite de suivi des renforts atteinte" : "";
    return { unitId: u.id, name: u.name, costRav: u.recruitmentRav, commandPoints: u.commandPoints, pc: u.commandPoints, members: u.fullMembers, seconds: u.delayTurns * 3, available: !reason, reason };
  });
}
function removeJobs(s: WarRtsStateV235, ids: Set<string>) {
  const removed = s.logisticsV235.jobs.filter(j => ids.has(j.unitId) || !!j.patientId && ids.has(j.patientId));
  for (const j of removed) if (j.treatmentId) {
    const receipt = s.logisticsV235.posts.find(p => p.id === j.postId)?.medical.treatments.find(r => r.id === j.treatmentId);
    if (receipt?.status === "active") receipt.status = "interrupted";
  }
  s.logisticsV235.jobs = s.logisticsV235.jobs.filter(j => !removed.includes(j));
}
function route(s: WarRtsStateV235, unit: WarRtsUnitV234, point: WarRtsPointV234): boolean {
  const result = commandWarRts25dV234(s, { kind: "move", unitIds: [unit.id], point, formation: "line" });
  if (!result.accepted) return false;
  const moved = result.state.units.find(u => u.id === unit.id)!;
  unit.order = moved.order; unit.path = moved.path; unit.queue = [];
  return true;
}
function job(s: WarRtsStateV235, kind: WarRtsLogisticsJobV235["kind"], unitId: string, postId: string, phase: WarRtsLogisticsJobV235["phase"], required: number, extra: Partial<WarRtsLogisticsJobV235> = {}) {
  const value: WarRtsLogisticsJobV235 = { id: identity(s, "JOB"), kind, unitId, postId, phase, progress: 0, required, ...extra };
  s.logisticsV235.jobs.push(value); return value;
}
const extraKinds = new Set(["capture-post", "haul-rav", "deliver-rav", "recover-drop", "recruit", "cancel-recruit", "build-medical", "heal-post"]);
export function commandWarRts25dV235(current: WarRtsStateV235, cmd: WarRtsCommandV235): WarRtsUpdateV235 {
  const reject = (message: string): WarRtsUpdateV235 => ({ state: current, accepted: false, message });
  if (!cmd || current.phase !== "active") return reject("Le mandat est terminé.");
  if (!extraKinds.has(cmd.kind)) {
    if (cmd.kind === "extract" && (depot(current).owner !== "ally" || warRtsPostContestedV235(current, depot(current).id))) return reject("Sécurisez le dépôt avant l'extraction.");
    const result = commandWarRts25dV234(current, cmd as WarRtsCommandV234);
    if (!result.accepted) return reject(result.message);
    const s = clone(result.state as WarRtsStateV235);
    if ("unitIds" in cmd && !["power", "stabilize"].includes(cmd.kind)) removeJobs(s, new Set(cmd.unitIds));
    if (s.phase !== "active") settlePending(s);
    return { ...result, state: s };
  }
  const s = clone(current), l = s.logisticsV235;
  if (l.nextOrder > 9999) return reject("Le carnet logistique de ce mandat est plein.");
  if (cmd.kind === "recruit") {
    const offer = warRtsRecruitOptionsV235(s).find(o => o.unitId === cmd.unitId);
    if (!offer?.available) return reject(offer?.reason ?? "Unité W3 inconnue.");
    if (l.reinforcements.length >= 128 || l.reinforcements.filter(r => r.status === "arrived").length >= 16) return reject("Limite de suivi des renforts atteinte.");
    const id = identity(s, "RENFORT");
    l.reinforcements.push({ id, squadId: id, unitId: offer.unitId, costRav: offer.costRav, commandPoints: offer.commandPoints, orderedAt: s.time, readyAt: s.time + offer.seconds, status: "pending" });
    s.ravRemaining = round(s.ravRemaining - offer.costRav); l.recruitmentSpent += offer.costRav;
    s.pcCommitted = commandPoints(s); note(s, `${offer.name} : ${offer.costRav} RAV et ${offer.commandPoints} PC réservés. Arrivée dans ${offer.seconds} s au dépôt sécurisé.`);
  } else if (cmd.kind === "cancel-recruit") {
    const ticket = l.reinforcements.find(r => r.id === cmd.orderId);
    if (!ticket || ticket.status !== "pending") return reject("Cette arrivée n'est plus annulable.");
    ticket.status = "cancelled"; s.ravRemaining = round(s.ravRemaining + ticket.costRav); l.recruitmentSpent -= ticket.costRav; s.pcCommitted = commandPoints(s);
    note(s, "Arrivée annulée, réservation RAV et PC restituée une seule fois.");
  } else {
    if (!("unitIds" in cmd) || !Array.isArray(cmd.unitIds) || !cmd.unitIds.length || cmd.unitIds.length > 100) return reject("Sélectionnez un combattant actif.");
    const ids = new Set(cmd.unitIds), selected = allies(s).filter(u => ids.has(u.id));
    if (selected.length !== ids.size) return reject("La sélection contient un combattant indisponible.");
    const p = "postId" in cmd ? l.posts.find(p => p.id === cmd.postId) : depot(s);
    if (!p) return reject("Poste logistique inconnu.");
    if (cmd.kind === "capture-post") {
      if (p.owner === "ally") return reject("Ce poste est déjà contrôlé.");
      removeJobs(s, ids);
      for (const u of selected) { if (!route(s, u, p)) return reject("Aucun passage vers le poste."); job(s, "capture", u.id, p.id, "to-post", p.captureRequired, { progress: p.captureProgress }); }
      note(s, "Prise de poste ordonnée. Le contrôle exige une présence réelle sans adversaire dans le périmètre.");
    } else if (cmd.kind === "haul-rav") {
      if (p.kind !== "cache" || p.owner !== "ally" || p.reserve <= 0) return reject("La réserve doit être contrôlée et contenir du ravitaillement.");
      removeJobs(s, ids);
      for (const u of selected) {
        const carrying = (l.carriedRav[u.id] ?? 0) > 0, target = carrying ? depot(s) : p;
        if (!route(s, u, target)) return reject("Aucun trajet praticable pour l'acheminement.");
        job(s, "haul", u.id, p.id, carrying ? "to-depot" : "to-post", 2);
      }
      note(s, "Acheminement engagé : chargement fini, retour physique au dépôt, puis nouvelle rotation tant que la réserve reste accessible.");
    } else if (cmd.kind === "deliver-rav") {
      const carriers = selected.filter(u => (l.carriedRav[u.id] ?? 0) > 0);
      if (!carriers.length) return reject("Aucun ravitaillement porté par la sélection.");
      removeJobs(s, new Set(carriers.map(u => u.id)));
      for (const u of carriers) { if (!route(s, u, depot(s))) return reject("Le dépôt est inaccessible."); job(s, "haul", u.id, depot(s).id, "to-depot", 2); }
      note(s, "Les porteurs reviennent décharger leur lot au dépôt.");
    } else if (cmd.kind === "recover-drop") {
      const drop = l.drops.find(d => d.id === cmd.dropId && d.rav > 0);
      if (!drop) return reject("Aucun lot récupérable à cet emplacement.");
      removeJobs(s, ids);
      for (const u of selected) { if (!route(s, u, drop)) return reject("Le lot est inaccessible."); job(s, "haul", u.id, depot(s).id, "to-drop", 2, { dropId: drop.id }); }
      note(s, "Récupération du lot tombé, puis acheminement au dépôt.");
    } else if (cmd.kind === "build-medical") {
      if (p.kind !== "depot" || p.owner !== "ally" || warRtsPostContestedV235(s, p.id)) return reject("Le poste de soin se monte au dépôt sécurisé, auprès de ses pièces.");
      const medic = selected.find(u => u.unitId === l.source.medicalOperator && withinReach(s, u, p, p.radius));
      if (!medic) return reject("Un soigneur W3-U18 doit être physiquement présent au dépôt.");
      if (p.medical.phase === "ready") return reject("Le poste de soin est déjà opérationnel.");
      if (l.jobs.some(j => j.kind === "build-medical" && j.postId === p.id)) return reject("Un soigneur travaille déjà sur ce poste.");
      if (p.medical.phase === "none") {
        if (s.ravRemaining < l.source.medicalCost) return reject("RAV insuffisants pour le kit W3-S11.");
        s.ravRemaining -= l.source.medicalCost; l.constructionSpent += l.source.medicalCost; p.medical.phase = "building";
      }
      removeJobs(s, new Set([medic.id])); halt(medic); job(s, "build-medical", medic.id, p.id, "working", p.medical.required, { progress: p.medical.progress });
      note(s, "Montage W3-S11 en cours par le soigneur présent. Son absence ou une attaque suspend le travail.");
    } else if (cmd.kind === "heal-post") {
      if (p.kind !== "depot" || p.owner !== "ally" || p.medical.phase !== "ready" || p.medical.charges < 1 || warRtsPostContestedV235(s, p.id)) return reject("Poste de soin sécurisé et consommable disponible requis.");
      if (l.jobs.some(j => j.kind === "heal" && j.postId === p.id)) return reject("Le lit de stabilisation est occupé.");
      const medic = allies(s).find(u => u.unitId === l.source.medicalOperator && withinReach(s, u, p, p.radius));
      const patient = selected.filter(u => u.hp < u.maxHp && withinReach(s, u, p, p.radius)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (!medic || !patient) return reject("Soigneur et patient vivant blessé doivent rejoindre le dépôt.");
      if (s.ravRemaining < l.source.medicalUpkeep) return reject("RAV insuffisants pour les consommables du soin.");
      removeJobs(s, new Set([medic.id, patient.id])); halt(medic); halt(patient);
      s.ravRemaining -= l.source.medicalUpkeep; l.medicalSpent += l.source.medicalUpkeep; p.medical.charges--;
      const treatmentId = identity(s, "SOIN"); p.medical.treatments.push({ id: treatmentId, patientId: patient.id, costRav: l.source.medicalUpkeep, healed: 0, status: "active" });
      job(s, "heal", medic.id, p.id, "working", 6, { patientId: patient.id, treatmentId });
      note(s, "Stabilisation engagée : un consommable, un patient vivant, six secondes de présence.");
    } else return reject("Ordre logistique inconnu.");
  }
  return { state: s, accepted: true, message: s.lastMessage };
}

function finishJob(s: WarRtsStateV235, j: WarRtsLogisticsJobV235) {
  s.logisticsV235.jobs = s.logisticsV235.jobs.filter(item => item.id !== j.id);
  const u = s.units.find(u => u.id === j.unitId); if (u && alive(u)) halt(u);
}
function settlePending(s: WarRtsStateV235) {
  const l = s.logisticsV235;
  for (const ticket of l.reinforcements) if (ticket.status === "pending") {
    ticket.status = "cancelled"; s.ravRemaining = round(s.ravRemaining + ticket.costRav); l.recruitmentSpent -= ticket.costRav;
  }
  removeJobs(s, new Set(l.jobs.flatMap(j => [j.unitId, ...(j.patientId ? [j.patientId] : [])])));
  s.pcCommitted = commandPoints(s);
}
function droppedCargo(s: WarRtsStateV235) {
  const l = s.logisticsV235;
  for (const [id, rav] of Object.entries(l.carriedRav)) {
    const u = s.units.find(u => u.id === id);
    if (!u || u.status !== "down") continue;
    l.drops.push({ id: identity(s, "LOT"), x: u.x, y: u.y, rav }); delete l.carriedRav[id];
    note(s, "Un porteur est tombé. Son ravitaillement reste récupérable à sa position.");
  }
  removeJobs(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
}
function controlPosts(s: WarRtsStateV235, dt: number) {
  const l = s.logisticsV235;
  for (const p of l.posts) {
    const nearAllies = allies(s).filter(u => withinReach(s, u, p, p.radius)), enemy = warRtsPostContestedV235(s, p.id);
    if (enemy && !nearAllies.length && p.owner !== "enemy") {
      p.enemyProgress = Math.min(p.captureRequired, p.enemyProgress + dt); p.captureProgress = 0;
      if (p.enemyProgress + 1e-8 >= p.captureRequired) {
        p.owner = "enemy"; p.enemyProgress = 0; note(s, `${p.name} perdu : un adversaire occupe le périmètre.`);
      }
    } else p.enemyProgress = 0;
    if (p.owner === "ally") { p.captureProgress = 0; continue; }
    const assigned = l.jobs.filter(j => j.kind === "capture" && j.postId === p.id);
    const working = assigned.filter(j => nearAllies.some(u => u.id === j.unitId));
    for (const j of working) { j.phase = "working"; const u = nearAllies.find(u => u.id === j.unitId)!; halt(u); }
    if (working.length && !enemy) {
      p.captureProgress = Math.min(p.captureRequired, p.captureProgress + dt);
      for (const j of assigned) j.progress = p.captureProgress;
      if (p.captureProgress + 1e-8 >= p.captureRequired) {
        p.owner = "ally"; p.captureProgress = 0; p.enemyProgress = 0;
        for (const j of assigned) finishJob(s, j);
        note(s, `${p.name} contrôlé${p.reserve > 0 ? ` : ${p.reserve} RAV restent à acheminer physiquement.` : "."}`);
      }
    } else if (!working.length) { p.captureProgress = 0; for (const j of assigned) j.progress = 0; }
  }
}
function processHaul(s: WarRtsStateV235, j: WarRtsLogisticsJobV235, u: WarRtsUnitV234, dt: number) {
  const l = s.logisticsV235, base = depot(s), p = l.posts.find(p => p.id === j.postId)!;
  if (j.phase === "to-depot") {
    if (!withinReach(s, u, base, base.radius)) {
      if (!u.path.length && s.time >= u.repathAt) { route(s, u, base); u.repathAt = s.time + 1; }
      return;
    }
    halt(u);
    if (base.owner !== "ally" || warRtsPostContestedV235(s, base.id)) return;
    const delivered = l.carriedRav[u.id] ?? 0;
    if (delivered > 0) {
      s.ravRemaining = round(s.ravRemaining + delivered); l.reserveCollected = round(l.reserveCollected + delivered); delete l.carriedRav[u.id];
      note(s, `${delivered} RAV livrés au dépôt. La réserve totale reste finie.`);
    }
    if (p.kind === "cache" && p.owner === "ally" && p.reserve > 0 && route(s, u, p)) { j.phase = "to-post"; j.progress = 0; }
    else finishJob(s, j);
    return;
  }
  const drop = j.dropId ? l.drops.find(d => d.id === j.dropId) : undefined;
  const target = j.dropId ? drop : p;
  if (!target || (j.dropId ? (drop?.rav ?? 0) <= 0 : p.reserve <= 0)) {
    if ((l.carriedRav[u.id] ?? 0) > 0 && route(s, u, base)) { j.phase = "to-depot"; j.progress = 0; }
    else finishJob(s, j);
    return;
  }
  if (!withinReach(s, u, target, j.dropId ? 36 : 65)) {
    if (!u.path.length && s.time >= u.repathAt) { route(s, u, target); u.repathAt = s.time + 1; }
    return;
  }
  halt(u); j.phase = "working";
  if (!j.dropId && (p.owner !== "ally" || warRtsPostContestedV235(s, p.id))) return;
  if (j.dropId && s.units.some(e => e.side === "enemy" && alive(e) && !s.scenarioControl?.nonCombatantIds?.includes(e.id) && withinReach(s, e, target, 70))) return;
  j.progress = Math.min(j.required, j.progress + dt);
  if (j.progress + 1e-8 < j.required) return;
  const carried = l.carriedRav[u.id] ?? 0, stock = drop ? drop.rav : p.reserve, amount = Math.min(capacity(u) - carried, stock);
  if (amount > 0) {
    if (drop) { drop.rav = round(drop.rav - amount); if (drop.rav <= 0) l.drops = l.drops.filter(d => d.id !== drop.id); }
    else p.reserve = round(p.reserve - amount);
    l.carriedRav[u.id] = round(carried + amount);
  }
  j.phase = "to-depot"; j.progress = 0; route(s, u, base);
}
function processJobs(s: WarRtsStateV235, dt: number) {
  const l = s.logisticsV235;
  for (const j of [...l.jobs]) {
    const u = s.units.find(u => u.id === j.unitId), p = l.posts.find(p => p.id === j.postId);
    if (!u || !alive(u) || !p) continue;
    if (j.kind === "haul") { processHaul(s, j, u, dt); continue; }
    if (j.kind === "capture") continue;
    if (u.unitId !== l.source.medicalOperator || !withinReach(s, u, p, p.radius) || p.owner !== "ally" || warRtsPostContestedV235(s, p.id)) continue;
    halt(u);
    if (j.kind === "build-medical") {
      p.medical.progress = Math.min(p.medical.required, p.medical.progress + dt); j.progress = p.medical.progress;
      if (p.medical.progress + 1e-8 >= p.medical.required) {
        p.medical.phase = "ready"; p.medical.progress = p.medical.required; p.medical.charges = WAR_RTS_LOGISTICS_BALANCE_V235.medicalCharges;
        finishJob(s, j); note(s, "Poste W3-S11 opérationnel : trois traitements finis, sous surveillance d'un soigneur présent.");
      }
    } else {
      const patient = s.units.find(u => u.id === j.patientId), receipt = p.medical.treatments.find(r => r.id === j.treatmentId);
      if (!patient || !alive(patient) || !receipt) { removeJobs(s, new Set([u.id])); continue; }
      if (!withinReach(s, patient, p, p.radius)) continue;
      halt(patient); j.progress = Math.min(j.required, j.progress + dt);
      if (j.progress + 1e-8 >= j.required) {
        receipt.healed = Math.min(WAR_RTS_LOGISTICS_BALANCE_V235.healHp, patient.maxHp - patient.hp);
        patient.hp += receipt.healed; receipt.status = "completed"; finishJob(s, j);
        note(s, `${patient.name} stabilisé : ${round(receipt.healed)} PV restaurés. ${p.medical.charges} traitement(s) restent.`);
      }
    }
  }
}
function arrive(s: WarRtsStateV235) {
  const l = s.logisticsV235, base = depot(s);
  if (base.owner !== "ally" || warRtsPostContestedV235(s, base.id)) return;
  for (const ticket of l.reinforcements) {
    if (ticket.status !== "pending" || ticket.readyAt > s.time + 1e-8) continue;
    const def = l.catalog.find(u => u.id === ticket.unitId); if (!def) continue;
    try {
      const members = makeWarRtsMembersV234(def, ticket.squadId, "ally", base, s.terrain, s.units.filter(alive).map(copyPoint), s.power);
      if (members.some(u => distance(u, base) > base.radius)) continue;
      s.units.push(...members); ticket.status = "arrived";
      note(s, `${def.name} a rejoint le dépôt : ${members.length} combattant(s), ${ticket.commandPoints} PC déjà réservés.`);
    } catch { /* A physically crowded depot postpones arrival without losing or duplicating payment. */ }
  }
}
/** Simulation remains continuous, paused with the battlefield, and bounded to
 * 250 ms. Logistics shares each <=1/30 s field step, so an enemy entering the
 * depot cannot grant an extraction/arrival before its presence is evaluated. */
export function stepWarRts25dV235(current: WarRtsStateV235, seconds: number): WarRtsStateV235 {
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = clone(current);
  const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let n = 0; n < count && s.phase === "active"; n++) {
    const baseBefore = depot(s), secured = baseBefore.owner === "ally" && !warRtsPostContestedV235(s, baseBefore.id);
    // The field's geometric extraction test knows no post ownership. Suppress
    // it until this extension has evaluated the exact same updated positions.
    const requested = s.extractionRequested; s.extractionRequested = false;
    const beforeRav = s.ravRemaining, previousLog = s.log, previousMessage = s.lastMessage;
    s = stepWarRts25dV234(s, dt) as WarRtsStateV235;
    s.extractionRequested = requested && secured;
    s.logisticsV235.ammunitionSpent = round(s.logisticsV235.ammunitionSpent + beforeRav - s.ravRemaining);
    droppedCargo(s); controlPosts(s, dt);
    const pending = s.logisticsV235.reinforcements.some(r => r.status === "pending");
    if (s.phase === "defeat" && (!s.escort || s.escort.hp > 0) && pending && depot(s).owner === "ally") {
      s.phase = "active"; s.log = previousLog; s.lastMessage = previousMessage;
    }
    if (s.phase === "active") {
      processJobs(s, dt); arrive(s);
      if (!s.scenarioControl?.managed && !allies(s).length && (!s.logisticsV235.reinforcements.some(r => r.status === "pending") || depot(s).owner !== "ally")) {
        s.phase = "defeat"; note(s, "Aucun survivant ni renfort encore déployable.");
      }
      if (!s.scenarioControl?.managed && s.phase === "active" && s.extractionRequested && depot(s).owner === "ally" && !warRtsPostContestedV235(s, depot(s).id) && allies(s).length > 0 &&
        s.objectives.every(o => o.completed) && allies(s).every(u => distance(u, s.terrain.extraction) <= 140) &&
        (!s.escort || s.escort.secured && s.escort.hp > 0 && distance(s.escort, s.terrain.extraction) <= 95 &&
          (!["heavy-cargo", "equipment", "beacon"].includes(s.escort.kind) || allies(s).some(u => u.id === s.escort?.carrierId)))) {
        s.phase = "victory"; if (s.escort) s.escort.extracted = true;
        for (const u of allies(s)) { u.status = "evacuated"; u.path = []; u.queue = []; }
        note(s, "Objectifs accomplis : survivants et escorte extraits depuis le dépôt sécurisé.");
      }
    }
    if (s.phase !== "active") settlePending(s);
    s.pcCommitted = commandPoints(s);
  }
  return s;
}

export type WarRts25dStateV235 = WarRtsStateV235;
export type WarRts25dCommandV235 = WarRtsCommandV235;
/** Copy the mutable field/logistics layers for later exercise extensions. */
export const copyWarRtsStateV235 = clone;
/** Settle only existing paid reservations after an external mission outcome. */
export function settleWarRtsLogisticsV235(s: WarRtsStateV235) { droppedCargo(s); if (s.phase !== "active") settlePending(s); s.pcCommitted = commandPoints(s); }

/** Only dynamic exercise data is stored. The workbook, prices, terrain and all
 * combat profiles are reconstructed from the matching source on restore. */
export function serializeWarRts25dV235(s: WarRtsStateV235): string {
  return JSON.stringify({ version: 235, field: JSON.parse(serializeWarRts25dV234(s)),
    logisticsV235: { ...s.logisticsV235, catalog: undefined, source: undefined } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const number = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => number(v, min, max) && Number.isSafeInteger(v);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** Accepts archived V234 snapshots without introducing fresh stock: their new
 * caches start empty and prior ranged expenditure becomes the opening ledger.
 * V235 restores are transactional; an invalid ledger, order or identity rejects
 * the entire checkpoint and cannot partially alter the caller's current game. */
export function restoreWarRts25dV235(raw: unknown, rules: Rules, checkedEngineeringSpent = 0, policy?: WarRtsRestorePolicyV234): WarRtsStateV235 | null {
  try {
    if (typeof raw === "string" && raw.length > 750000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if (saved.version === 234) { const field = restoreWarRts25dV234(saved, rules); return field ? attach(field, rules, false) : null; }
    if (saved.version !== 235 || !record(saved.field) || !record(saved.logisticsV235) || saved.logisticsV235.version !== 235 ||
      typeof saved.field.missionId !== "string" || !number(saved.field.time, 0, 259200)) return null;
    const data = saved.logisticsV235, initial = createWarRts25dV235(saved.field.missionId, rules), original = initial.logisticsV235;
    if (policy?.missionDepotPoint) { if (policy.terrain) initial.terrain = policy.terrain; relocateWarRtsDepotV235(initial, policy.missionDepotPoint); }
    if (!Array.isArray(data.reinforcements) || data.reinforcements.length > 128 || !integer(data.nextOrder, 1, 20000)) return null;
    const identifiers = new Set<string>(); let greatestId = 0;
    function validId(value: unknown, kind: string): value is string {
      if (typeof value !== "string" || identifiers.has(value) || !new RegExp(`^W235-${initial.mission.id}-${kind}-[1-9][0-9]{0,4}$`).test(value)) return false;
      identifiers.add(value); greatestId = Math.max(greatestId, Number(value.slice(value.lastIndexOf("-") + 1))); return true;
    }
    const tickets: WarRtsReinforcementV235[] = [];
    for (const r of data.reinforcements) {
      if (!record(r) || !validId(r.id, "RENFORT") || r.squadId !== r.id || typeof r.unitId !== "string") return null;
      const def = original.catalog.find(u => u.id === r.unitId);
      if (!def || r.costRav !== def.recruitmentRav || r.commandPoints !== def.commandPoints || !number(r.orderedAt, 0, saved.field.time) ||
        !number(r.readyAt, r.orderedAt, saved.field.time + 300) || !close(r.readyAt - r.orderedAt, def.delayTurns * 3) ||
        !["pending", "arrived", "cancelled"].includes(String(r.status)) || r.status === "arrived" && r.readyAt > saved.field.time + 1e-6) return null;
      tickets.push({ id: r.id, squadId: r.id, unitId: def.id, costRav: def.recruitmentRav, commandPoints: def.commandPoints,
        orderedAt: r.orderedAt, readyAt: r.readyAt, status: r.status as WarRtsReinforcementV235["status"] });
    }
    if (tickets.filter(r => r.status === "pending").length > 3 || tickets.filter(r => r.status !== "cancelled").length > 16) return null;
    const field = restoreWarRts25dV234(saved.field, rules, tickets.filter(r => r.status === "arrived"), policy);
    if (!field) return null;
    const s = attach(field, rules, false), l = s.logisticsV235;
    if (policy?.missionDepotPoint) relocateWarRtsDepotV235(s, policy.missionDepotPoint);
    if (!number(checkedEngineeringSpent, 0, s.initialRav) || (data.engineeringSpent ?? 0) !== checkedEngineeringSpent) return null;
    if (data.engineeringSpent !== undefined) l.engineeringSpent = checkedEngineeringSpent;
    l.reinforcements = tickets; l.nextOrder = data.nextOrder;
    for (const key of ["reserveInitial", "reserveCollected", "recruitmentSpent", "constructionSpent", "medicalSpent", "ammunitionSpent"] as const) {
      if (!number(data[key], 0, s.initialRav)) return null;
      l[key] = data[key];
    }
    if (![0, original.reserveInitial].includes(l.reserveInitial) || !integer(l.reserveCollected, 0, l.reserveInitial) ||
      !close(l.recruitmentSpent, tickets.filter(r => r.status !== "cancelled").reduce((n, r) => n + r.costRav, 0))) return null;
    if (!Array.isArray(data.posts) || data.posts.length !== original.posts.length) return null;
    for (let i = 0; i < original.posts.length; i++) {
      const p = data.posts[i], immutable = original.posts[i];
      const initialReserve = l.reserveInitial === 0 ? 0 : immutable.initialReserve;
      if (!record(p) || p.id !== immutable.id || p.name !== immutable.name || p.kind !== immutable.kind || p.x !== immutable.x || p.y !== immutable.y || p.radius !== immutable.radius ||
        p.captureRequired !== immutable.captureRequired || !["ally", "enemy", "neutral"].includes(String(p.owner)) || !number(p.captureProgress, 0, immutable.captureRequired) ||
        !number(p.enemyProgress, 0, immutable.captureRequired) || !integer(p.reserve, 0, initialReserve) || p.initialReserve !== initialReserve || !record(p.medical)) return null;
      const m = p.medical;
      if (!["none", "building", "ready"].includes(String(m.phase)) || m.required !== immutable.medical.required || !number(m.progress, 0, immutable.medical.required) ||
        !integer(m.charges, 0, 3) || !Array.isArray(m.treatments) || m.treatments.length > 3 ||
        (immutable.kind !== "depot" || m.phase === "none") && (m.phase !== "none" || m.progress !== 0 || m.charges !== 0 || m.treatments.length !== 0) ||
        m.phase === "building" && (m.progress >= immutable.medical.required || m.charges !== 0 || m.treatments.length !== 0) ||
        m.phase === "ready" && (m.progress !== immutable.medical.required || m.charges !== 3 - m.treatments.length)) return null;
      const treatments: WarRtsMedicalV235["treatments"] = [];
      for (const r of m.treatments) {
        if (!record(r) || !validId(r.id, "SOIN") || typeof r.patientId !== "string" || !s.units.some(u => u.side === "ally" && u.id === r.patientId) ||
          r.costRav !== l.source.medicalUpkeep || !number(r.healed, 0, 6) || !["active", "completed", "interrupted"].includes(String(r.status)) || r.status !== "completed" && r.healed !== 0) return null;
        treatments.push({ id: r.id, patientId: r.patientId, costRav: r.costRav, healed: r.healed, status: r.status as WarRtsMedicalV235["treatments"][number]["status"] });
      }
      l.posts[i] = { ...immutable, owner: p.owner as WarRtsPostV235["owner"], captureProgress: p.captureProgress, enemyProgress: p.enemyProgress,
        reserve: p.reserve, initialReserve, medical: { phase: m.phase as WarRtsMedicalV235["phase"], required: immutable.medical.required, progress: m.progress, charges: m.charges, treatments } };
    }
    const base = depot(s);
    if (l.constructionSpent !== (base.medical.phase === "none" ? 0 : l.source.medicalCost) ||
      l.medicalSpent !== base.medical.treatments.length * l.source.medicalUpkeep) return null;
    if (!record(data.carriedRav) || !Array.isArray(data.drops) || data.drops.length > 100) return null;
    l.carriedRav = {};
    for (const [id, amount] of Object.entries(data.carriedRav)) {
      const u = s.units.find(u => u.id === id && u.side === "ally" && u.status !== "down");
      if (!u || !integer(amount, 1, capacity(u))) return null; l.carriedRav[id] = amount;
    }
    l.drops = [];
    for (const d of data.drops) {
      if (!record(d) || !validId(d.id, "LOT") || !number(d.x, 0, s.terrain.width) || !number(d.y, 0, s.terrain.height) ||
        (!canStandWarRts25dV234(s.terrain, { x: d.x, y: d.y }, 0, true) && !policy?.buriedDropAreas?.some(p => Number(d.x) >= p.x && Number(d.x) <= p.x + p.width && Number(d.y) >= p.y && Number(d.y) <= p.y + p.height)) || !integer(d.rav, 1, 6)) return null;
      l.drops.push({ id: d.id, x: d.x, y: d.y, rav: d.rav });
    }
    if (!Array.isArray(data.jobs) || data.jobs.length > s.units.length) return null;
    l.jobs = []; const assigned = new Set<string>();
    for (const j of data.jobs) {
      if (!record(j) || !validId(j.id, "JOB") || typeof j.unitId !== "string" || typeof j.postId !== "string" ||
        !["capture", "haul", "build-medical", "heal"].includes(String(j.kind)) || !["to-post", "working", "to-depot", "to-drop"].includes(String(j.phase))) return null;
      const u = allies(s).find(u => u.id === j.unitId), p = l.posts.find(p => p.id === j.postId);
      const required = j.kind === "capture" ? 6 : j.kind === "haul" ? 2 : j.kind === "heal" ? 6 : l.source.medicalDelayTurns * 3;
      if (!u || !p || assigned.has(u.id) || j.required !== required || !number(j.progress, 0, required)) return null;
      assigned.add(u.id);
      if (j.kind === "capture" && (!["to-post", "working"].includes(String(j.phase)) || p.owner === "ally" || !close(j.progress, p.captureProgress))) return null;
      if (j.kind === "haul") {
        if (j.phase === "to-depot" && !(l.carriedRav[u.id] > 0) || j.phase === "to-post" && (p.kind !== "cache" || j.dropId !== undefined) ||
          j.phase === "to-drop" && typeof j.dropId !== "string" || j.dropId !== undefined && (typeof j.dropId !== "string" || !new RegExp(`^W235-${s.mission.id}-LOT-[1-9][0-9]{0,4}$`).test(j.dropId) ||
            j.phase !== "to-depot" && !l.drops.some(d => d.id === j.dropId))) return null;
        if (j.phase === "working" && j.dropId === undefined && p.kind !== "cache") return null;
      }
      if (j.kind === "build-medical" && (j.phase !== "working" || p.kind !== "depot" || p.medical.phase !== "building" || u.unitId !== l.source.medicalOperator || !close(j.progress, p.medical.progress))) return null;
      if (j.kind === "heal") {
        const patient = allies(s).find(u => u.id === j.patientId), receipt = p.medical.treatments.find(r => r.id === j.treatmentId);
        if (j.phase !== "working" || p.kind !== "depot" || p.medical.phase !== "ready" || u.unitId !== l.source.medicalOperator || !patient ||
          patient.id !== u.id && assigned.has(patient.id) || !receipt || receipt.status !== "active" || receipt.patientId !== patient.id) return null;
        assigned.add(patient.id);
      }
      if (j.kind !== "heal" && (j.patientId !== undefined || j.treatmentId !== undefined) || j.kind !== "haul" && j.dropId !== undefined) return null;
      l.jobs.push({ id: j.id, kind: j.kind as WarRtsLogisticsJobV235["kind"], unitId: u.id, postId: p.id, phase: j.phase as WarRtsLogisticsJobV235["phase"], progress: j.progress, required,
        ...(typeof j.patientId === "string" ? { patientId: j.patientId } : {}), ...(typeof j.treatmentId === "string" ? { treatmentId: j.treatmentId } : {}), ...(typeof j.dropId === "string" ? { dropId: j.dropId } : {}) });
    }
    if (base.medical.treatments.some(r => r.status === "active" && l.jobs.filter(j => j.treatmentId === r.id).length !== 1) ||
      l.jobs.filter(j => j.kind === "heal").length > 1 || l.jobs.filter(j => j.kind === "build-medical").length > 1 || l.nextOrder <= greatestId) return null;
    const balance = warRtsLogisticsBalanceV235(s);
    if (!balance.balanced || !close(l.reserveInitial, balance.inCaches + balance.carried + balance.dropped + l.reserveCollected) ||
      balance.commandPoints > s.pcMaximum || s.phase !== "active" && (l.jobs.length || tickets.some(r => r.status === "pending")) ||
      s.phase === "active" && !allies(s).length && (!tickets.some(r => r.status === "pending") || base.owner !== "ally")) return null;
    s.pcCommitted = balance.commandPoints; return s;
  } catch { return null; }
}
