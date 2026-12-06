import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, findPathWarRts25dV234,
  elevationWarRts25dV234, visiblePointWarRts25dV234, visionWarRts25dV234, sightWarRts25dV234, terrainWarRtsUnitV234, distanceWarRts25dV234,
  type WarRtsPointV234, type WarRtsUnitV234, type WarRtsFormationV234, type WarRtsTerrainV234, type WarRtsRestorePolicyV234,
} from "./clanWarRts25dV234";
import {
  createWarRts25dV235, commandWarRts25dV235, stepWarRts25dV235, copyWarRtsStateV235,
  serializeWarRts25dV235, restoreWarRts25dV235, warRtsPostContestedV235, warRtsLogisticsBalanceV235, settleWarRtsLogisticsV235, relocateWarRtsDepotV235,
  type WarRtsStateV235, type WarRtsCommandV235,
} from "./clanWarRtsLogisticsV235";

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
type Point = WarRtsPointV234;
export type WarRtsStanceV236 = "defensive" | "aggressive" | "hold-fire";
export type WarRtsStructureIdV236 = "W3-S01" | "W3-S06" | "W3-S07";
/** All geometry, HP, seconds and maintenance windows below are authored
 * exercise balance. W3 prices, operators and build-turn counts stay literal. */
export const WAR_RTS_TACTICAL_BALANCE_V236 = { maximumWorks: 4, pickupSeconds: 2, maintenanceSeconds: 12, observationBonus: 150, guardRadius: 210, patrolLeash: 180 } as const;
export interface WarRtsWorkDefinitionV236 {
  structureId: WarRtsStructureIdV236; name: string; costRav: number; upkeepRav: number;
  requiredSeconds: number; operatorUnitId: string; radius: number; maxHp: number; effect: string;
}
export interface WarRtsTacticalOrderV236 {
  id: string; kind: "formation" | "guard" | "patrol"; unitIds: string[]; points: Point[];
  waypointIndex: number; formation: WarRtsFormationV234; facing: number; slots: Record<string, Point>;
}
export interface WarRtsStructureV236 extends WarRtsWorkDefinitionV236, Point {
  id: string; facing: number; approach: Point;
  phase: "reserved" | "fetching" | "carrying" | "building" | "ready" | "destroyed" | "cancelled";
  builderId: string | null; progress: number; fetchProgress: number; hp: number;
  kit: Point & { state: "depot" | "carried" | "ground" | "site" | "installed" | "lost"; carrierId: string | null };
  refunded: boolean; paidAt: number; commissionedAt: number | null; maintenancePaid: number; activeUntil: number;
}
export interface WarRtsEnemyPlanV236 {
  squadId: string; role: "guard" | "raider"; home: Point; goal: Point;
  task: "watch" | "intercept" | "retreat" | "raid"; targetId: string | null;
}
export interface WarRtsTacticsV236 {
  version: 236; orders: WarRtsTacticalOrderV236[]; structures: WarRtsStructureV236[];
  stances: Record<string, WarRtsStanceV236>; enemyPlans: WarRtsEnemyPlanV236[];
  knownEnemyPosts: string[]; nextId: number; nextAiAt: number;
  sourceCatalog: WarRtsWorkDefinitionV236[]; baseTerrain: WarRtsTerrainV234;
}
export interface WarRtsStateV236 extends WarRtsStateV235 { tacticsV236: WarRtsTacticsV236 }
export type WarRtsCommandV236 = WarRtsCommandV235
  | { kind: "patrol"; unitIds: string[]; points: Point[]; formation?: WarRtsFormationV234; facing?: number }
  | { kind: "formation"; unitIds: string[]; point: Point; formation: WarRtsFormationV234; facing: number }
  | { kind: "guard-position"; unitIds: string[]; point: Point; facing: number; formation?: WarRtsFormationV234 }
  | { kind: "set-stance"; unitIds: string[]; stance: WarRtsStanceV236 }
  | { kind: "build-structure"; structureId: WarRtsStructureIdV236; point: Point; facing: number; unitIds: string[] }
  | { kind: "resume-build"; buildId: string; unitIds: string[] }
  | { kind: "cancel-build"; buildId: string };
export interface WarRtsUpdateV236 { state: WarRtsStateV236; accepted: boolean; message: string }
export type WarRts25dStateV236 = WarRtsStateV236;
export type WarRts25dCommandV236 = WarRtsCommandV236;
const alive = (u: WarRtsUnitV234) => u.status === "active" && u.hp > 0;
const allies = (s: WarRtsStateV235) => s.units.filter(u => u.side === "ally" && alive(u));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Point): Point => ({ x: p.x, y: p.y });
const finite = (p: unknown): p is Point => !!p && typeof p === "object" && Number.isFinite((p as Point).x) && Number.isFinite((p as Point).y);
const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
const round = (n: number) => Math.round(n * 1000) / 1000;
const base = (s: WarRtsStateV235) => s.logisticsV235.posts.find(p => p.kind === "depot")!;
const operational = (b: WarRtsStructureV236) => !["destroyed", "cancelled"].includes(b.phase);
const solid = (b: WarRtsStructureV236) => b.hp > 0 && ["building", "ready"].includes(b.phase);
function halt(u: WarRtsUnitV234) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: WarRtsStateV236, message: string) { s.lastMessage = message; s.log = [...s.log, `${Math.floor(s.time)} s · ${message}`].slice(-30); }
function id(s: WarRtsStateV236, kind: string) { return `W236-${s.mission.id}-${kind}-${s.tacticsV236.nextId++}`; }
function copy(s: WarRtsStateV236): WarRtsStateV236 {
  const t = s.tacticsV236;
  return { ...copyWarRtsStateV235(s), tacticsV236: { ...t, stances: { ...t.stances }, knownEnemyPosts: [...t.knownEnemyPosts],
    orders: t.orders.map(o => ({ ...o, unitIds: [...o.unitIds], points: o.points.map(pt), slots: Object.fromEntries(Object.entries(o.slots).map(([k, p]) => [k, pt(p)])) })),
    structures: t.structures.map(b => ({ ...b, approach: pt(b.approach), kit: { ...b.kit } })),
    enemyPlans: t.enemyPlans.map(p => ({ ...p, home: pt(p.home), goal: pt(p.goal) })) } };
}
export const copyWarRtsStateV236 = copy;
export function settleWarRtsStateV236(s: WarRtsStateV236) { release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id))); if (s.phase !== "active") settleWorks(s); settleWarRtsLogisticsV235(s); rebuildTerrain(s); rebuildModifiers(s); }
function catalog(rules: Rules): WarRtsWorkDefinitionV236[] {
  return ([['W3-S01', 'W3-U02', 16, 20], ['W3-S06', 'W3-U13', 22, 28], ['W3-S07', 'W3-U07', 24, 34]] as const).map(([structureId, operator, radius, maxHp]) => {
    const row = rules.entries.find(e => e.id === structureId && e.sheet === "Structures de guerre");
    const f = (column: string) => row?.fields.find(f => f.column === column)?.value;
    const cost = f('D'), upkeep = f('E'), turns = f('F');
    if (!row || f('G') !== operator || ![cost, upkeep, turns].every(v => typeof v === "number" && Number.isSafeInteger(v) && v > 0 && v <= 100) || !rules.units.some(u => u.id === operator)) throw new Error(`Ouvrage source invalide : ${structureId}`);
    return { structureId, name: String(row.title), costRav: cost as number, upkeepRav: upkeep as number, requiredSeconds: (turns as number) * 3, operatorUnitId: operator, radius, maxHp, effect: String(f('H')) };
  });
}
function attach(s: WarRtsStateV235, rules: Rules): WarRtsStateV236 {
  const originalEnemies = createWarRts25dV235(s.mission.id, rules).units.filter(u => u.side === "enemy");
  const squads = [...new Set(originalEnemies.map(u => u.squadId))];
  const state: WarRtsStateV236 = { ...s, tacticsV236: { version: 236, orders: [], structures: [], stances: {},
    enemyPlans: squads.map((squadId, i) => { const u = originalEnemies.find(u => u.squadId === squadId)!; return { squadId, role: i % 2 ? "raider" : "guard", home: pt(u), goal: pt(u), task: "watch", targetId: null }; }),
    knownEnemyPosts: [], nextId: 1, nextAiAt: s.time, sourceCatalog: catalog(rules), baseTerrain: s.terrain } };
  rebuildModifiers(state); return state;
}
export function createWarRts25dV236(missionId: string, rules: Rules): WarRtsStateV236 { return attach(createWarRts25dV235(missionId, rules), rules); }
export function warRtsBuildOptionsV236(s: WarRtsStateV236) {
  return s.tacticsV236.sourceCatalog.map(d => {
    const reason = s.phase !== "active" ? "Mandat terminé" : s.tacticsV236.structures.filter(operational).length >= 4 ? "Quatre ouvrages déjà engagés" :
      s.ravRemaining < d.costRav ? "RAV disponibles insuffisants" : base(s).owner !== "ally" || warRtsPostContestedV235(s, base(s).id) ? "Dépôt non sécurisé" :
        !allies(s).some(u => u.unitId === d.operatorUnitId) ? `Opérateur ${d.operatorUnitId} requis` : "";
    return { ...d, available: !reason, reason, maintenanceSeconds: WAR_RTS_TACTICAL_BALANCE_V236.maintenanceSeconds };
  });
}
export function previewWarRtsBuildV236(s: WarRtsStateV236, structureId: string, point: Point, facing: number, unitIds?: string[]) {
  const d = s.tacticsV236.sourceCatalog.find(d => d.structureId === structureId), safe = finite(point) ? pt(point) : { x: 0, y: 0 };
  const radius = d?.radius ?? 20, a = Number.isFinite(facing) ? angle(facing) : 0;
  const approach = { x: safe.x - Math.cos(a) * (radius + 28), y: safe.y - Math.sin(a) * (radius + 28) };
  const result = (reason: string) => ({ valid: !reason, reason, point: safe, approach, radius, costRav: d?.costRav ?? 0, requiredSeconds: d?.requiredSeconds ?? 0, operatorUnitId: d?.operatorUnitId ?? "" });
  const option = warRtsBuildOptionsV236(s).find(d => d.structureId === structureId);
  if (!d || !option?.available) return result(option?.reason ?? "Ouvrage inconnu");
  if (!finite(point) || !Number.isFinite(facing) || Math.abs(facing) > Math.PI * 2) return result("Point ou orientation invalide");
  if (!visiblePointWarRts25dV234(s, point)) return result("Reconnaissez le site avant de poser l'ouvrage");
  if (!canStandWarRts25dV234(s.terrain, point, radius + 4, s.power) || !canStandWarRts25dV234(s.terrain, approach, 8, s.power)) return result("Appuis ou accès de chantier bloqués");
  if (d.structureId === "W3-S01" && elevationWarRts25dV234(s.terrain, point) < 12) return result("Le poste de veille exige un terrain surélevé");
  if (s.logisticsV235.posts.some(p => dist(p, point) < p.radius + radius + 12) || s.objectives.some(o => dist(o, point) < radius + 75)) return result("Gardez libres le dépôt, les réserves et les accès aux objectifs");
  if (s.tacticsV236.structures.some(b => operational(b) && dist(b, point) < b.radius + radius + 30)) return result("Trop proche d'un autre chantier");
  if (s.units.some(u => alive(u) && dist(u, point) < u.radius + radius + 4)) return result("L'emprise est occupée par un combattant");
  const builder = allies(s).find(u => u.unitId === d.operatorUnitId && (!unitIds || unitIds.includes(u.id)));
  if (!builder) return result(`Sélectionnez l'opérateur ${d.operatorUnitId}`);
  if (!findPathWarRts25dV234(s.terrain, builder, base(s), builder.radius, s.power) || !findPathWarRts25dV234(s.terrain, base(s), approach, builder.radius, s.power, [{ ...point, radius }])) return result("Les pièces ne peuvent pas rejoindre ce chantier");
  for (const goal of [...s.objectives, ...s.logisticsV235.posts.filter(p => p.kind === "cache"), ...s.tacticsV236.orders.flatMap(o => o.points)]) {
    if (!findPathWarRts25dV234(s.terrain, s.terrain.extraction, goal, 8, s.power, [{ ...point, radius }])) return result("L'ouvrage condamnerait une route nécessaire au mandat");
  }
  return result("");
}
function release(s: WarRtsStateV236, selected: Set<string>) {
  const t = s.tacticsV236;
  for (const o of t.orders) { o.unitIds = o.unitIds.filter(id => !selected.has(id)); for (const id of selected) delete o.slots[id]; }
  t.orders = t.orders.filter(o => o.unitIds.length);
  for (const b of t.structures) if (b.builderId && selected.has(b.builderId) && b.phase !== "ready") {
    const u = s.units.find(u => u.id === b.builderId);
    if (b.kit.state === "carried" && u) { b.kit = { ...pt(u), state: "ground", carrierId: null }; b.phase = "reserved"; b.fetchProgress = 0; }
    if (b.phase === "fetching") { b.phase = "reserved"; b.fetchProgress = 0; }
    b.builderId = null;
  }
}
function route(s: WarRtsStateV236, u: WarRtsUnitV234, point: Point, aggressive = false): boolean {
  const path = findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), u, point, u.radius, s.power);
  if (!path) return false;
  u.order = { kind: aggressive ? "attack-move" : "move", point: pt(point) }; u.path = path; u.queue = []; u.repathAt = s.time + .2; return true;
}
function assignLeg(s: WarRtsStateV236, o: WarRtsTacticalOrderV236, initial = false): boolean {
  const ids = o.unitIds.filter(id => s.units.some(u => u.id === id && alive(u)));
  if (!ids.length) return false;
  const target = o.points[o.waypointIndex], prior = o.points[(o.waypointIndex - 1 + o.points.length) % o.points.length];
  if (o.kind === "patrol" && !initial) o.facing = Math.atan2(target.y - prior.y, target.x - prior.x);
  const moved = commandWarRts25dV235(s, { kind: o.kind === "patrol" ? "attack-move" : "move", point: target, formation: o.formation, facing: o.facing, unitIds: ids });
  if (!moved.accepted) return false;
  s.units = moved.state.units; s.logisticsV235 = moved.state.logisticsV235;
  o.unitIds = ids; o.slots = Object.fromEntries(ids.map(id => [id, pt(s.units.find(u => u.id === id)!.order.point!)])); return true;
}
const extraCommands = new Set(["patrol", "formation", "guard-position", "set-stance", "build-structure", "resume-build", "cancel-build"]);
export function commandWarRts25dV236(current: WarRtsStateV236, command: WarRtsCommandV236): WarRtsUpdateV236 {
  const fail = (message: string): WarRtsUpdateV236 => ({ state: current, accepted: false, message });
  if (!command || current.phase !== "active") return fail("Le mandat est terminé.");
  if (!extraCommands.has(command.kind)) {
    const r = commandWarRts25dV235(current, command as WarRtsCommandV235); if (!r.accepted) return fail(r.message);
    const s = copy(r.state as WarRtsStateV236);
    if ("unitIds" in command && !["power", "stabilize"].includes(command.kind)) release(s, new Set(command.unitIds));
    if (s.phase !== "active") settleWorks(s);
    rebuildModifiers(s); return { ...r, state: s };
  }
  let s = copy(current); const t = s.tacticsV236;
  if (t.nextId > 9999) return fail("Carnet tactique plein.");
  if (command.kind === "cancel-build") {
    const b = t.structures.find(b => b.id === command.buildId);
    if (!b || ["ready", "cancelled", "destroyed"].includes(b.phase)) return fail("Ce chantier n'est plus annulable.");
    cancelWork(s, b); note(s, b.refunded ? "Réservation annulée, pièces encore au dépôt remboursées une seule fois." : "Chantier abandonné. Les pièces déjà acheminées sont consommées.");
  } else {
    if (!("unitIds" in command) || !Array.isArray(command.unitIds) || !command.unitIds.length || command.unitIds.length > 100) return fail("Sélectionnez des combattants actifs.");
    const selected = new Set(command.unitIds), units = allies(s).filter(u => selected.has(u.id));
    if (units.length !== selected.size) return fail("La sélection contient un combattant indisponible.");
    if (command.kind === "set-stance") {
      if (!["defensive", "aggressive", "hold-fire"].includes(command.stance)) return fail("Discipline de tir inconnue.");
      for (const u of units) t.stances[u.id] = command.stance;
      note(s, command.stance === "hold-fire" ? "Feu automatique suspendu. Un ordre de cible explicite reste prioritaire." : command.stance === "defensive" ? "Défense de position, sans poursuite automatique." : "Engagement offensif dans les limites du secteur assigné.");
    } else if (command.kind === "build-structure") {
      if (t.structures.length >= 64) return fail("Registre des chantiers plein.");
      const preview = previewWarRtsBuildV236(s, command.structureId, command.point, command.facing, command.unitIds);
      if (!preview.valid) return fail(preview.reason);
      const d = t.sourceCatalog.find(d => d.structureId === command.structureId)!;
      const builder = units.find(u => u.unitId === d.operatorUnitId)!;
      const stopped = commandWarRts25dV235(s, { kind: "hold", unitIds: [builder.id] }); s = { ...stopped.state, tacticsV236: t }; release(s, new Set([builder.id]));
      const b: WarRtsStructureV236 = { ...d, ...preview.point, id: id(s, "WORK"), facing: angle(command.facing), approach: preview.approach,
        phase: "fetching", builderId: builder.id, progress: 0, fetchProgress: 0, hp: d.maxHp, kit: { ...pt(base(s)), state: "depot", carrierId: null },
        refunded: false, paidAt: s.time, commissionedAt: null, maintenancePaid: 0, activeUntil: 0 };
      t.structures.push(b); s.ravRemaining = round(s.ravRemaining - d.costRav); s.logisticsV235.engineeringSpent = round((s.logisticsV235.engineeringSpent ?? 0) + d.costRav);
      route(s, s.units.find(u => u.id === builder.id)!, base(s)); note(s, `${d.name} : pièces réservées (${d.costRav} RAV). L'opérateur les prend au dépôt avant de rejoindre le chantier.`);
    } else if (command.kind === "resume-build") {
      const b = t.structures.find(b => b.id === command.buildId), builder = b && units.find(u => u.unitId === b.operatorUnitId);
      if (!b || !builder || ["ready", "destroyed", "cancelled"].includes(b.phase) || b.builderId) return fail("Chantier en attente et opérateur source disponible requis.");
      const stopped = commandWarRts25dV235(s, { kind: "hold", unitIds: [builder.id] }); s = { ...stopped.state, tacticsV236: t }; release(s, new Set([builder.id]));
      const target = b.kit.state === "site" ? b.approach : b.kit;
      if (!route(s, s.units.find(u => u.id === builder.id)!, target)) return fail("L'opérateur ne peut pas rejoindre les pièces.");
      b.builderId = builder.id; if (b.kit.state !== "site") b.phase = "fetching";
      note(s, "Reprise du chantier avec les pièces déjà payées. Aucun nouvel achat.");
    } else if (command.kind === "patrol" || command.kind === "formation" || command.kind === "guard-position") {
      const points = command.kind === "patrol" ? command.points : [command.point], formation = command.formation ?? "line";
      if (!Array.isArray(points) || points.length < (command.kind === "patrol" ? 2 : 1) || points.length > 6 || !points.every(p => finite(p) && units.every(u => canStandWarRts25dV234(terrainWarRtsUnitV234(s, u), p, 8, s.power))) || !["line", "wedge", "column"].includes(formation)) return fail("Points de patrouille ou formation invalides.");
      if (command.kind === "patrol" && points.some((p, i) => i > 0 && dist(p, points[i - 1]) < 36)) return fail("Espacez les repères de patrouille d'au moins 36 unités.");
      if (command.kind === "patrol" && points.some((p, i) => units.some(u => !findPathWarRts25dV234(terrainWarRtsUnitV234(s, u), p, points[(i + 1) % points.length], 8, s.power)))) return fail("Un trajet de la boucle est impraticable.");
      const facing = command.facing ?? Math.atan2(points.at(-1)!.y - points[0].y, points.at(-1)!.x - points[0].x);
      if (!Number.isFinite(facing) || Math.abs(facing) > Math.PI * 2) return fail("Orientation invalide.");
      release(s, selected);
      const o: WarRtsTacticalOrderV236 = { id: id(s, "ORDER"), kind: command.kind === "guard-position" ? "guard" : command.kind, unitIds: [...selected], points: points.map(pt), waypointIndex: 0, formation, facing: angle(facing), slots: {} };
      if (!assignLeg(s, o, true)) return fail("La formation ne peut pas rejoindre le repère.");
      t.orders.push(o);
      note(s, o.kind === "patrol" ? "Patrouille engagée : repères parcourus en boucle et reprise après contact." : o.kind === "guard" ? "Position défensive orientée assignée. Le secteur de tir suit la direction choisie." : "Formation orientée en déplacement.");
    } else return fail("Ordre tactique inconnu.");
  }
  rebuildTerrain(s); rebuildModifiers(s); return { state: s, accepted: true, message: s.lastMessage };
}

function cancelWork(s: WarRtsStateV236, b: WarRtsStructureV236) {
  if (["ready", "cancelled", "destroyed"].includes(b.phase)) return;
  if (b.builderId) { const u = s.units.find(u => u.id === b.builderId); if (u && alive(u)) halt(u); }
  if (b.kit.state === "depot" && !b.refunded) {
    b.refunded = true; s.ravRemaining = round(s.ravRemaining + b.costRav);
    s.logisticsV235.engineeringSpent = round((s.logisticsV235.engineeringSpent ?? 0) - b.costRav);
  }
  b.phase = "cancelled"; b.builderId = null; b.kit.state = "lost"; b.kit.carrierId = null;
}
function settleWorks(s: WarRtsStateV236) {
  for (const b of s.tacticsV236.structures) cancelWork(s, b);
  s.tacticsV236.orders = [];
}
function rebuildTerrain(s: WarRtsStateV236, force = false) {
  const works = s.tacticsV236.structures.filter(solid), existing = s.terrain.obstacles.filter(o => o.id.startsWith(`W236-${s.mission.id}-WORK-`));
  if (!force && works.length === existing.length && works.every(b => existing.some(o => o.id === b.id && o.x === b.x && o.y === b.y && o.radius === b.radius))) return;
  s.terrain = works.length ? { ...s.tacticsV236.baseTerrain, obstacles: [...s.tacticsV236.baseTerrain.obstacles, ...works.map(b => ({ id: b.id, kind: "rock" as const, shape: "circle" as const,
    x: b.x, y: b.y, width: b.radius * 2, height: b.radius * 2, radius: b.radius, elevation: b.structureId === "W3-S01" ? 30 : 12, opaque: false }))] } : s.tacticsV236.baseTerrain;
  for (const u of s.units.filter(alive)) {
    let previous: Point = u;
    const terrain = terrainWarRtsUnitV234(s, u);
    const invalid = u.path.some(p => { const blocked = !clearSegmentWarRts25dV234(terrain, previous, p, u.radius, s.power); previous = p; return blocked; });
    if (invalid) u.path = u.order.point ? findPathWarRts25dV234(terrain, u, u.order.point, u.radius, s.power) ?? [] : [];
  }
  s.nextFogAt = s.time;
}
/** Replace source-authored scenario geometry without dropping paid works. */
export function replaceWarRtsBaseTerrainV236(s: WarRtsStateV236, terrain: WarRtsTerrainV234) { if (s.tacticsV236.baseTerrain !== terrain) { s.tacticsV236.baseTerrain = terrain; rebuildTerrain(s, true); } }
function observed(s: WarRtsStateV236, u: WarRtsUnitV234, p: Point) {
  return dist(u, p) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, p);
}
function occupied(s: WarRtsStateV236, b: WarRtsStructureV236) {
  return allies(s).filter(u => u.unitId === b.operatorUnitId && (s.scenarioControl?.unitLevels?.[u.id] ?? 0) === 0 && !s.scenarioControl?.suspendedUnitIds?.includes(u.id) && dist(u, b) <= b.radius + 52 && clearSegmentWarRts25dV234(s.terrain, b, u, 0, s.power, true));
}
export function warRtsStructureActiveV236(s: WarRtsStateV236, b: WarRtsStructureV236): boolean {
  return b.phase === "ready" && b.hp > 0 && b.activeUntil > s.time && occupied(s, b).length > 0 && !workContested(s, b);
}
const closestOnSegment = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x, dy = b.y - a.y, dd = dx * dx + dy * dy, k = dd ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / dd)) : 0;
  return { x: a.x + dx * k, y: a.y + dy * k };
};
function rebuildModifiers(s: WarRtsStateV236) {
  s.combatModifiers = { visionBonus: {}, stances: { ...s.tacticsV236.stances }, guardZones: {}, priorities: {}, covers: [] };
  const m = s.combatModifiers;
  for (const b of s.tacticsV236.structures) if (warRtsStructureActiveV236(s, b)) {
    const operators = occupied(s, b);
    if (b.structureId === "W3-S01") for (const u of operators) m.visionBonus[u.id] = WAR_RTS_TACTICAL_BALANCE_V236.observationBonus;
    else m.covers.push({ id: b.id, side: "ally", x: b.x, y: b.y, radius: b.radius + 52, facing: b.facing, arc: Math.PI * .9, flat: b.structureId === "W3-S06" ? 1 : 0, defense: b.structureId === "W3-S07" ? .15 : 0 });
  }
  for (const o of s.tacticsV236.orders) for (const uid of o.unitIds) {
    const u = s.units.find(u => u.id === uid && alive(u)); if (!u) continue;
    if (o.kind === "guard") m.guardZones[uid] = { anchor: o.slots[uid], radius: Math.max(WAR_RTS_TACTICAL_BALANCE_V236.guardRadius, u.range + 40), facing: o.facing, arc: Math.PI * 2 / 3 };
    else if (o.kind === "patrol") m.guardZones[uid] = { anchor: closestOnSegment(u, o.points[(o.waypointIndex - 1 + o.points.length) % o.points.length], o.points[o.waypointIndex]), radius: WAR_RTS_TACTICAL_BALANCE_V236.patrolLeash, facing: o.facing, arc: Math.PI * 2 };
  }
  for (const p of s.tacticsV236.enemyPlans) for (const u of s.units.filter(u => u.squadId === p.squadId && alive(u))) {
    if (p.role === "guard" && p.task !== "retreat") m.guardZones[u.id] = { anchor: p.home, radius: 300, facing: 0, arc: Math.PI * 2 };
    if (p.targetId) m.priorities[u.id] = [p.targetId];
  }
}
function controlOrders(s: WarRtsStateV236) {
  const t = s.tacticsV236;
  for (const o of [...t.orders]) {
    o.unitIds = o.unitIds.filter(id => s.units.some(u => u.id === id && alive(u)));
    for (const id of Object.keys(o.slots)) if (!o.unitIds.includes(id)) delete o.slots[id];
    if (!o.unitIds.length) continue;
    const members = o.unitIds.map(id => s.units.find(u => u.id === id)!);
    const tolerance = o.kind === "patrol" ? 12 : 4;
    const contactFor = (u: WarRtsUnitV234) => { const zone = s.combatModifiers?.guardZones[u.id]; return s.units.some(e => e.side !== u.side && alive(e) && observed(s, u, e) &&
      (!zone || dist(zone.anchor, e) <= zone.radius && Math.abs(angle(Math.atan2(e.y - u.y, e.x - u.x) - zone.facing)) <= zone.arc / 2)); };
    if (members.every(u => dist(u, o.slots[u.id]) <= tolerance)) {
      if (o.kind === "patrol") { const next = (o.waypointIndex + 1) % o.points.length, previous = o.waypointIndex; o.waypointIndex = next; if (!assignLeg(s, o)) o.waypointIndex = previous; }
      else {
        for (const u of members) {
          const pursuing = o.kind === "guard" && t.stances[u.id] === "aggressive" && contactFor(u) && u.order.kind !== "move";
          if (!pursuing) { halt(u); if (u.cooldown < .2) u.facing = o.facing; }
        }
        if (o.kind === "formation") t.orders = t.orders.filter(x => x.id !== o.id);
      }
    } else for (const u of members) {
      const stance = t.stances[u.id] ?? "defensive", contact = contactFor(u);
      if (o.kind === "guard" && (!contact || stance !== "aggressive") && dist(u, o.slots[u.id]) > tolerance && (!u.path.length || u.order.kind !== "move")) route(s, u, o.slots[u.id]);
      if (o.kind === "patrol" && !u.path.length && dist(u, o.slots[u.id]) > 12) route(s, u, o.slots[u.id], true);
    }
  }
  t.orders = t.orders.filter(o => o.unitIds.length);
}
function workContested(s: WarRtsStateV236, point: Point, radius = 115) {
  return s.units.some(u => u.side === "enemy" && alive(u) && !s.scenarioControl?.nonCombatantIds?.includes(u.id) && (s.scenarioControl?.unitLevels?.[u.id] ?? 0) === 0 && dist(u, point) <= radius && clearSegmentWarRts25dV234(s.terrain, u, point, 0, s.power, true));
}
function processWorks(s: WarRtsStateV236, dt: number) {
  for (const b of s.tacticsV236.structures) {
    if (!operational(b)) continue;
    if (b.phase === "ready") {
      if (occupied(s, b).length && !workContested(s, b) && b.activeUntil <= s.time && s.ravRemaining >= b.upkeepRav) {
        b.maintenancePaid++; b.activeUntil = s.time + WAR_RTS_TACTICAL_BALANCE_V236.maintenanceSeconds;
        s.ravRemaining = round(s.ravRemaining - b.upkeepRav); s.logisticsV235.engineeringSpent = round((s.logisticsV235.engineeringSpent ?? 0) + b.upkeepRav);
      }
      continue;
    }
    const u = s.units.find(u => u.id === b.builderId && alive(u));
    if (!u) { if (b.builderId) release(s, new Set([b.builderId])); continue; }
    if (b.kit.state === "carried") { b.kit.x = u.x; b.kit.y = u.y; }
    if (b.phase === "fetching") {
      const atDepot = b.kit.state === "depot", target = atDepot ? base(s) : b.kit;
      if (dist(u, target) > (atDepot ? 85 : 24) || !clearSegmentWarRts25dV234(s.terrain, u, target, u.radius, s.power)) {
        if (!u.path.length && s.time >= u.repathAt) { route(s, u, target); u.repathAt = s.time + .7; }
        continue;
      }
      halt(u);
      if (workContested(s, target) || atDepot && base(s).owner !== "ally") continue;
      b.fetchProgress = Math.min(2, b.fetchProgress + dt);
      if (b.fetchProgress + 1e-8 >= 2) { b.kit = { ...pt(u), state: "carried", carrierId: u.id }; b.phase = "carrying"; route(s, u, b.approach); note(s, `${b.name} : pièces chargées, acheminement vers le site.`); }
    } else if (b.phase === "carrying" || b.phase === "building") {
      if (dist(u, b.approach) > 12) { if (!u.path.length && s.time >= u.repathAt) { route(s, u, b.approach); u.repathAt = s.time + .7; } continue; }
      halt(u); if (workContested(s, b)) continue;
      if (b.phase === "carrying") {
        if (s.units.some(v => alive(v) && dist(v, b) < v.radius + b.radius + .5)) continue;
        b.kit = { x: b.x, y: b.y, state: "site", carrierId: null }; b.phase = "building"; rebuildTerrain(s);
      }
      b.progress = Math.min(b.requiredSeconds, b.progress + dt);
      if (b.progress + 1e-8 >= b.requiredSeconds) {
        b.progress = b.requiredSeconds; b.phase = "ready"; b.kit.state = "installed"; b.builderId = null; b.commissionedAt = s.time;
        note(s, `${b.name} terminé. L'effet exige son opérateur présent et ${b.upkeepRav} RAV par fenêtre de 12 s.`);
      }
    }
  }
}
function enemyAi(s: WarRtsStateV236) {
  const t = s.tacticsV236;
  if (s.time < t.nextAiAt) return; t.nextAiAt = s.time + .8;
  const foes = s.units.filter(u => u.side === "enemy" && alive(u) && !s.scenarioControl?.scriptedEnemyIds.includes(u.id));
  for (const post of s.logisticsV235.posts) if (!t.knownEnemyPosts.includes(post.id) && foes.some(u => observed(s, u, post))) t.knownEnemyPosts.push(post.id);
  for (const plan of t.enemyPlans) {
    const members = foes.filter(u => u.squadId === plan.squadId); if (!members.length) continue;
    const leader = members[0], contacts = allies(s).filter(a => (plan.role !== "guard" || dist(plan.home, a) <= 300) && members.some(u => observed(s, u, a)));
    contacts.sort((a, b) => Number(s.scenarioControl?.enemyPriorityUnitIds?.includes(b.id)) - Number(s.scenarioControl?.enemyPriorityUnitIds?.includes(a.id)) || Number((s.logisticsV235.carriedRav[b.id] ?? 0) > 0 || t.structures.some(w => w.kit.carrierId === b.id)) - Number((s.logisticsV235.carriedRav[a.id] ?? 0) > 0 || t.structures.some(w => w.kit.carrierId === a.id)) || a.hp / a.maxHp - b.hp / b.maxHp || dist(leader, a) - dist(leader, b));
    const wounded = members.reduce((n, u) => n + u.hp, 0) / members.reduce((n, u) => n + u.maxHp, 0) < .3;
    if (wounded) {
      if (plan.task !== "retreat" || contacts.length && dist(leader, plan.goal) < 35) {
        const away = contacts.length ? Math.atan2(leader.y - contacts[0].y, leader.x - contacts[0].x) : Math.atan2(plan.home.y - leader.y, plan.home.x - leader.x);
        const retreat = [0, .5, -.5, 1, -1].map(turn => ({ x: leader.x + Math.cos(away + turn) * 160, y: leader.y + Math.sin(away + turn) * 160 }))
          .find(p => canStandWarRts25dV234(s.terrain, p, 8, s.power) && !!findPathWarRts25dV234(s.terrain, leader, p, 8, s.power));
        plan.goal = retreat ?? pt(plan.home);
      }
      plan.task = "retreat"; plan.targetId = null;
    }
    else if (contacts.length) { plan.task = "intercept"; plan.targetId = contacts[0].id; plan.goal = pt(contacts[0]); }
    else {
      const target = plan.role === "raider" ? s.logisticsV235.posts.filter(p => t.knownEnemyPosts.includes(p.id) && p.owner !== "enemy")
        .sort((a, b) => (b.reserve + (b.kind === "depot" ? 10 : 0)) / (100 + dist(leader, b)) - (a.reserve + (a.kind === "depot" ? 10 : 0)) / (100 + dist(leader, a)))[0] : null;
      plan.task = target ? "raid" : "watch"; plan.targetId = null; plan.goal = pt(target ?? plan.home);
    }
    for (const [i, u] of members.entries()) {
      if (plan.task === "intercept") { u.order = { kind: "attack", targetId: plan.targetId!, point: pt(plan.goal) }; u.repathAt = Math.min(u.repathAt, s.time); }
      else if (dist(u, plan.goal) > (plan.task === "raid" ? 65 : 35)) {
        const desired = { x: plan.goal.x + (i % 3 - 1) * 24, y: plan.goal.y + Math.floor(i / 3) * 24 };
        if (canStandWarRts25dV234(s.terrain, desired, u.radius, s.power)) route(s, u, desired, plan.task !== "retreat");
      } else halt(u);
    }
  }
}
function assaultWorks(s: WarRtsStateV236) {
  for (const u of s.units.filter(u => u.side === "enemy" && alive(u) && u.cooldown <= 0 && !s.scenarioControl?.passiveUnitIds.includes(u.id))) {
    const target = s.tacticsV236.structures.filter(b => operational(b) && (solid(b) || b.kit.state === "ground"))
      .map(b => ({ b, point: b.kit.state === "ground" ? b.kit : b }))
      .filter(v => distanceWarRts25dV234(s, u, v.point) <= u.range && observed(s, u, v.point)).sort((a, b) => distanceWarRts25dV234(s, u, a.point) - distanceWarRts25dV234(s, u, b.point))[0];
    if (!target) continue;
    target.b.hp = Math.max(0, target.b.hp - u.attack); u.cooldown = u.range > 70 ? 1.45 : .95; u.facing = Math.atan2(target.point.y - u.y, target.point.x - u.x);
    s.effects.push({ id: s.nextEffect++, kind: "shot", ...pt(u), toX: target.point.x, toY: target.point.y, side: "enemy", sourceId: u.id, targetId: target.b.id, life: .22 },
      { id: s.nextEffect++, kind: "impact", ...pt(target.point), side: "ally", sourceId: u.id, targetId: target.b.id, life: .22 });
    if (target.b.hp === 0) {
      const b = target.b; if (b.builderId) { const builder = s.units.find(u => u.id === b.builderId); if (builder && alive(builder)) halt(builder); }
      b.phase = "destroyed"; b.builderId = null; b.kit.state = "lost"; b.kit.carrierId = null; b.activeUntil = 0;
      note(s, `${b.name} détruit. Les pièces ne peuvent pas être remboursées.`); rebuildTerrain(s);
    }
  }
  if (s.effects.length > 150) s.effects = s.effects.slice(-150);
}
export function stepWarRts25dV236(current: WarRtsStateV236, seconds: number): WarRtsStateV236 {
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  let s = copy(current);
  const duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let n = 0; n < count && s.phase === "active"; n++) {
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
    rebuildModifiers(s); controlOrders(s); enemyAi(s); rebuildModifiers(s);
    s = stepWarRts25dV235(s, dt) as WarRtsStateV236;
    release(s, new Set(s.units.filter(u => !alive(u)).map(u => u.id)));
    if (s.phase === "active") { processWorks(s, dt); assaultWorks(s); }
    else settleWorks(s);
    rebuildTerrain(s); rebuildModifiers(s);
  }
  return s;
}

export function serializeWarRts25dV236(s: WarRtsStateV236): string {
  return JSON.stringify({ version: 236, field: JSON.parse(serializeWarRts25dV235(s)),
    tacticsV236: { ...s.tacticsV236, sourceCatalog: undefined, baseTerrain: undefined } });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isSafeInteger(v);
const equal = (a: Point, b: Point) => dist(a, b) < 1e-6;
/** Load source profiles first; validate the complete works ledger before the
 * V235 resource validator accepts its additional engineering expenditure. */
export function restoreWarRts25dV236(raw: unknown, rules: Rules, policy?: WarRtsRestorePolicyV234): WarRtsStateV236 | null {
  try {
    if (typeof raw === "string" && raw.length > 1000000) return null;
    const saved: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record(saved)) return null;
    if (saved.version === 234 || saved.version === 235) { const field = restoreWarRts25dV235(saved, rules); return field ? attach(field, rules) : null; }
    if (saved.version !== 236 || !record(saved.field) || saved.field.version !== 235 || !record(saved.field.field) ||
      !record(saved.tacticsV236) || saved.tacticsV236.version !== 236 || typeof saved.field.field.missionId !== "string" || !num(saved.field.field.time, 0, 259200)) return null;
    const data = saved.tacticsV236, time = saved.field.field.time, original = createWarRts25dV236(saved.field.field.missionId, rules), template = original.tacticsV236;
    if (policy?.terrain) { template.baseTerrain = policy.terrain; original.terrain = policy.terrain; }
    if (policy?.missionDepotPoint) relocateWarRtsDepotV235(original, policy.missionDepotPoint);
    if (!Array.isArray(data.structures) || data.structures.length > 64 || !integer(data.nextId, 1, 20000) || !num(data.nextAiAt, 0, time + 1)) return null;
    const ids = new Set<string>(); let greatest = 0;
    function identity(v: unknown, kind: string): v is string {
      if (typeof v !== "string" || ids.has(v) || !new RegExp(`^W236-${original.mission.id}-${kind}-[1-9][0-9]{0,4}$`).test(v)) return false;
      ids.add(v); greatest = Math.max(greatest, Number(v.slice(v.lastIndexOf('-') + 1))); return true;
    }
    const structures: WarRtsStructureV236[] = [];
    for (const value of data.structures) {
      if (!record(value) || !identity(value.id, "WORK") || typeof value.structureId !== "string" || !finite(value) || !num(value.facing, -Math.PI, Math.PI) || !finite(value.approach) || !record(value.kit) || !finite(value.kit)) return null;
      const d = template.sourceCatalog.find(d => d.structureId === value.structureId); if (!d) return null;
      if (Object.entries(d).some(([k, expected]) => value[k] !== expected) || !["reserved", "fetching", "carrying", "building", "ready", "destroyed", "cancelled"].includes(String(value.phase)) ||
        value.builderId !== null && typeof value.builderId !== "string" || !num(value.progress, 0, d.requiredSeconds) || !num(value.fetchProgress, 0, 2) || !num(value.hp, 0, d.maxHp) ||
        typeof value.refunded !== "boolean" || !num(value.paidAt, 0, time) || value.commissionedAt !== null && !num(value.commissionedAt, value.paidAt + d.requiredSeconds + 2 - 1e-6, time) ||
        !integer(value.maintenancePaid, 0, Math.floor(original.initialRav / d.upkeepRav)) || !num(value.activeUntil, 0, time + 12 + 1e-6) ||
        !["depot", "carried", "ground", "site", "installed", "lost"].includes(String(value.kit.state)) || value.kit.carrierId !== null && typeof value.kit.carrierId !== "string") return null;
      if (!canStandWarRts25dV234(template.baseTerrain, value, d.radius + 4, true) || !canStandWarRts25dV234(template.baseTerrain, value.approach, 8, true) ||
        !equal(value.approach, { x: value.x - Math.cos(value.facing) * (d.radius + 28), y: value.y - Math.sin(value.facing) * (d.radius + 28) }) ||
        original.logisticsV235.posts.some(p => dist(p, value) < p.radius + d.radius + 12) || original.objectives.some(o => dist(o, value) < d.radius + 75) ||
        d.structureId === "W3-S01" && elevationWarRts25dV234(template.baseTerrain, value) < 12) return null;
      const b = { ...value, ...d, approach: pt(value.approach), kit: { ...value.kit } } as unknown as WarRtsStructureV236;
      if ((b.hp === 0) !== (b.phase === "destroyed") || b.refunded && (b.phase !== "cancelled" || b.progress !== 0 || b.maintenancePaid !== 0) ||
        b.maintenancePaid === 0 && b.activeUntil !== 0 || b.maintenancePaid > 0 && b.commissionedAt === null ||
        b.phase === "ready" && (b.progress !== b.requiredSeconds || b.kit.state !== "installed" || b.builderId !== null || b.commissionedAt === null) ||
        b.phase === "building" && (b.progress >= b.requiredSeconds || b.kit.state !== "site") ||
        ["reserved", "fetching", "carrying"].includes(b.phase) && (b.progress !== 0 || b.commissionedAt !== null || b.maintenancePaid !== 0) ||
        b.phase === "reserved" && (b.builderId !== null || !["depot", "ground"].includes(b.kit.state)) ||
        b.phase === "fetching" && (!b.builderId || !["depot", "ground"].includes(b.kit.state)) ||
        b.phase === "carrying" && (!b.builderId || b.kit.state !== "carried" || b.kit.carrierId !== b.builderId || b.fetchProgress !== 2) ||
        ["cancelled", "destroyed"].includes(b.phase) && (b.kit.state !== "lost" || b.builderId !== null || b.activeUntil !== 0) ||
        b.kit.state !== "carried" && b.kit.carrierId !== null ||
        ["site", "installed"].includes(b.kit.state) && !equal(b.kit, b) || b.kit.state === "depot" && !equal(b.kit, base(original))) return null;
      structures.push(b);
    }
    const present = structures.filter(operational);
    if (present.length > 4 || present.some((b, i) => present.slice(i + 1).some(other => dist(b, other) < b.radius + other.radius + 30))) return null;
    const paid = round(structures.reduce((n, b) => n + (b.refunded ? 0 : b.costRav) + b.maintenancePaid * b.upkeepRav, 0));
    const field = restoreWarRts25dV235(saved.field, rules, paid, policy); if (!field) return null;
    const s = attach(field, rules), t = s.tacticsV236;
    t.structures = structures; t.nextId = data.nextId; t.nextAiAt = data.nextAiAt;
    // Rebuild geometry without repairing paths: a load must reject an invalid
    // path, rather than silently replacing the saved tactical order.
    const originals = new Map(s.units.map(u => [u.id, u.path.map(pt)])); rebuildTerrain(s);
    const restoreTerrain = (u: WarRtsUnitV234) => {
      const plane = policy?.unitTerrain?.[u.id];
      return plane ? { ...plane, obstacles: [...plane.obstacles, ...s.terrain.obstacles.filter(o => o.id.startsWith(`W236-${s.mission.id}-WORK-`) && (policy?.unitLevels?.[u.id] ?? 0) === 0)] } : s.terrain;
    };
    for (const u of s.units) {
      u.path = originals.get(u.id)!;
      const terrain = restoreTerrain(u);
      if (!(policy?.downInDynamicSolids && u.status === "down") && !canStandWarRts25dV234(terrain, u, u.radius, s.power || u.status === "down")) return null;
      let prior: Point = u;
      for (const p of u.path) { if (!clearSegmentWarRts25dV234(terrain, prior, p, u.radius, s.power)) return null; prior = p; }
    }
    const assigned = new Set<string>();
    for (const b of structures) {
      if (b.builderId) {
        const u = allies(s).find(u => u.id === b.builderId && u.unitId === b.operatorUnitId);
        if (!u || assigned.has(u.id) || s.logisticsV235.jobs.some(j => j.unitId === u.id || j.patientId === u.id)) return null;
        assigned.add(u.id);
      }
      if (b.kit.state === "carried") { const u = allies(s).find(u => u.id === b.kit.carrierId); if (!u || !equal(u, b.kit)) return null; }
      if (b.kit.state === "ground" && !canStandWarRts25dV234(s.terrain, b.kit, 0, true)) return null;
    }
    if (!record(data.stances) || !Array.isArray(data.orders) || data.orders.length > s.units.length) return null;
    t.stances = {};
    for (const [uid, stance] of Object.entries(data.stances)) {
      if (!s.units.some(u => u.id === uid && u.side === "ally") || !["defensive", "aggressive", "hold-fire"].includes(String(stance))) return null;
      t.stances[uid] = stance as WarRtsStanceV236;
    }
    t.orders = [];
    for (const value of data.orders) {
      if (!record(value) || !identity(value.id, "ORDER") || !["formation", "guard", "patrol"].includes(String(value.kind)) ||
        !Array.isArray(value.unitIds) || !value.unitIds.length || value.unitIds.length > 100 || new Set(value.unitIds).size !== value.unitIds.length ||
        !Array.isArray(value.points) || value.points.length < (value.kind === "patrol" ? 2 : 1) || value.points.length > (value.kind === "patrol" ? 6 : 1) ||
        !value.points.every(p => finite(p)) || !integer(value.waypointIndex, 0, value.points.length - 1) ||
        !["line", "wedge", "column"].includes(String(value.formation)) || !num(value.facing, -Math.PI, Math.PI) || !record(value.slots) || Object.keys(value.slots).length !== value.unitIds.length) return null;
      const o = value as unknown as WarRtsTacticalOrderV236;
      for (const uid of o.unitIds) {
        const u = allies(s).find(u => u.id === uid), slot = o.slots[uid];
        if (!u || assigned.has(uid) || !finite(slot) || !canStandWarRts25dV234(restoreTerrain(u), slot, u.radius, true) || !o.points.every(p => canStandWarRts25dV234(restoreTerrain(u), p, u.radius, true)) || dist(slot, o.points[o.waypointIndex]) > o.unitIds.length * 34 + 160 ||
          s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid)) return null;
        assigned.add(uid);
      }
      t.orders.push({ id: o.id, kind: o.kind, unitIds: [...o.unitIds], points: o.points.map(pt), waypointIndex: o.waypointIndex, formation: o.formation, facing: o.facing,
        slots: Object.fromEntries(Object.entries(o.slots).map(([id, p]) => [id, pt(p)])) });
    }
    if (!Array.isArray(data.knownEnemyPosts) || new Set(data.knownEnemyPosts).size !== data.knownEnemyPosts.length || !data.knownEnemyPosts.every(id => s.logisticsV235.posts.some(p => p.id === id)) ||
      !Array.isArray(data.enemyPlans) || data.enemyPlans.length !== t.enemyPlans.length) return null;
    t.knownEnemyPosts = [...data.knownEnemyPosts] as string[];
    for (let i = 0; i < t.enemyPlans.length; i++) {
      const value = data.enemyPlans[i], original = t.enemyPlans[i];
      if (!record(value) || value.squadId !== original.squadId || value.role !== original.role || !finite(value.home) || !equal(value.home, original.home) || !finite(value.goal) ||
        !canStandWarRts25dV234(t.baseTerrain, value.goal, 8, true) || !["watch", "intercept", "retreat", "raid"].includes(String(value.task)) ||
        value.targetId !== null && !s.units.some(u => u.side === "ally" && u.id === value.targetId) || (value.task === "intercept") !== (value.targetId !== null)) return null;
      t.enemyPlans[i] = { ...original, goal: pt(value.goal), task: value.task as WarRtsEnemyPlanV236["task"], targetId: value.targetId as string | null };
    }
    if (t.nextId <= greatest || s.phase !== "active" && (t.orders.length || t.structures.some(b => operational(b) && b.phase !== "ready")) || !warRtsLogisticsBalanceV235(s).balanced) return null;
    rebuildModifiers(s); return s;
  } catch { return null; }
}
