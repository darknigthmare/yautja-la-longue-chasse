import type { WarRulesV6 } from "./clanWarBibleV6";
import {
  canStandWarRts25dV234, clearSegmentWarRts25dV234, elevationWarRts25dV234,
  findPathWarRts25dV234, sightWarRts25dV234, visiblePointWarRts25dV234, visionWarRts25dV234,
  type WarRtsPointV234 as Point, type WarRtsUnitV234 as Unit, type WarRtsTerrainV234 as Terrain,
} from "./clanWarRts25dV234";
import { relocateWarRtsDepotV235 } from "./clanWarRtsLogisticsV235";
import {
  commandWarRts25dV236, copyWarRtsStateV236, replaceWarRtsBaseTerrainV236,
  restoreWarRts25dV236, serializeWarRts25dV236, settleWarRtsStateV236, stepWarRts25dV236,
} from "./clanWarRtsTacticsV236";
import type { WarRtsMissionOrderV238 } from "./clanWarRtsExtendedMissionsV238";
import type { WarRtsMissionDeviceV239, WarRtsMissionObjectV239 } from "./clanWarRtsTraversalMissionsV239";
import {
  createWarRts25dV243, commandWarRts25dV243, stepWarRts25dV243, serializeWarRts25dV243, restoreWarRts25dV243,
  warRtsMissionContractV243, warRtsMissionActionsV243, warRtsMissionTargetsV243, warRtsMissionObjectivesV243,
  warRtsMissionExitV243, warRtsMissionCanRetreatV243, warRtsPointElevationV243,
  WAR_RTS_PHYSICAL_MISSION_IDS_V243, type WarRtsStateV243, type WarRtsCommandV243,
  type WarRtsCommonMissionV243, type WarRtsMissionActionV243, type WarRtsMissionTargetV243, type WarRtsMissionObjectiveV243,
} from "./clanWarRtsIceMissionsV243";
import { FIELD_PLANS_V244, fieldPlanV244, type FieldChoice, type FieldTask } from "./clanWarRtsFieldPlansV244";

export { warRtsUnitLevelV243, warRtsUnitAvailableV243, warRtsUnitStateV243, warRtsVisiblePointV243 } from "./clanWarRtsIceMissionsV243";
export type { WarRtsCommandV243, WarRtsLevelIdV239, WarRtsMissionTargetV243 } from "./clanWarRtsIceMissionsV243";
export const WAR_RTS_PHYSICAL_MISSION_IDS_V244: readonly string[] = [...WAR_RTS_PHYSICAL_MISSION_IDS_V243, ...Object.keys(FIELD_PLANS_V244)];
export const isWarRtsPhysicalMissionV244 = (id: string) => WAR_RTS_PHYSICAL_MISSION_IDS_V244.includes(id);

type Rules = Pick<WarRulesV6, "metadata" | "entries" | "units">;
interface FieldLoad extends WarRtsMissionObjectV239 {
  key: string;
  hp: number | null;
  pickedAt: number | null;
  arrivedAt: number | null;
}
interface FieldParty extends Point {
  id: string;
  key: string;
  hp: number;
  startedAt: number | null;
  arrivedAt: number | null;
  path: Point[];
}
interface FieldJob extends WarRtsMissionOrderV238 { key: string }
interface FieldMission {
  sourceId: string;
  sourceCells: string[];
  choice: FieldChoice | null;
  choiceAt: number | null;
  done: Record<string, number>;
  jobs: FieldJob[];
  loads: FieldLoad[];
  parties: FieldParty[];
  returning: string[];
  liftSeconds: number;
  danger: number;
  nextProbe: number;
}
export interface WarRtsStateV244 extends WarRtsStateV243 { missionV244: FieldMission | null }
type State = WarRtsStateV244;
type Update = { state: State; accepted: boolean; message: string };
type View = Omit<WarRtsCommonMissionV243, "version"> & { version: WarRtsCommonMissionV243["version"] | 244 };
const EXIT_RADIUS = 115;
const CONTACT = 45;
const LIFT_SECONDS = 8;
const LIFT_LANDING = { x: 1420, y: 1215 };
const plan = (s: State) => fieldPlanV244(s.mission.id)!;
const pt = (p: Point) => ({ x: p.x, y: p.y });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = (u: Unit) => u.status === "active" && u.hp > 0;
const allies = (s: State) => s.units.filter(u => u.side === "ally" && alive(u));
const foes = (s: State) => s.units.filter(u => u.side === "enemy" && alive(u));
const keyId = (s: State, key: string) => "W244-" + s.mission.id + "-" + key;
const applies = (m: FieldMission, spec: { branch?: FieldChoice }) => spec.branch === undefined || spec.branch === m.choice;
const has = (m: FieldMission, key: string) => Object.hasOwn(m.done, key);
const loadByKey = (m: FieldMission, key: string) => m.loads.find(o => o.key === key)!;
const held = (m: FieldMission, key: string) => m.jobs.some(o => o.key === key && o.phase === "maintain");
const partySpec = (s: State, key: string) => plan(s).waves.find(w => w.key === key)!;
const task = (s: State, key: string) => plan(s).tasks.find(t => t.key === key)!;
const target = (m: FieldMission, t: FieldTask) => t.action === "carry" ? loadByKey(m, t.key) : t;
const contested = (s: State, p: Point) => foes(s).some(u => dist(u, p) < 82 && sightWarRts25dV234(s, u, p));
const near = (s: State, u: Point, p: Point, range = CONTACT) =>
  dist(u, p) <= range && clearSegmentWarRts25dV234(s.terrain, u, p, 0, true, true);
function halt(u: Unit) { u.order = { kind: "hold" }; u.path = []; u.queue = []; }
function note(s: State, message: string) {
  s.lastMessage = message;
  s.log = [...s.log, Math.floor(s.time) + " s · " + message].slice(-30);
}
function clone(s: State): State {
  return { ...s, ...copyWarRtsStateV236(s), missionV244: structuredClone(s.missionV244) };
}
function ready(s: State, key: string): boolean {
  const m = s.missionV244!;
  if (key === "waves") return m.parties.every(w => !applies(m, partySpec(s, w.key)) || w.arrivedAt !== null);
  if (key === "home") return plan(s).items.every(o => !applies(m, o) || loadByKey(m, o.key).arrivedAt !== null);
  return task(s, key).maintain ? held(m, key) : has(m, key);
}
function achieved(s: State) {
  const m = s.missionV244!;
  return m.choice !== null && ready(s, "waves") && ready(s, "home") && m.danger < 1 &&
    plan(s).tasks.every(t => !applies(m, t) || has(m, t.key));
}

function ground(s: State): Terrain {
  const p = plan(s), m = s.missionV244!;
  const obstacles = p.walls.flatMap((w, index) => {
    if (w.opens && (w.opens === "wind" ? s.time >= 22 : has(m, w.opens))) return [];
    return [{ ...pt(w), width: w.width, height: w.height, radius: 0, opaque: true, elevation: 44,
      id: keyId(s, "wall-" + index), shape: "rect" as const, kind: "rock" as const }];
  });
  return { ...s.terrain, start: pt(p.exit), extraction: pt(p.exit), observation: pt(p.tasks[0]), obstacles, hazards: [],
    covers: p.tasks.filter(t => t.maintain).map(t => ({ ...pt(t), radius: 54 })) };
}
function weather(s: State): View["weather"] {
  const wind = s.mission.id === "W3-RTS18", steam = plan(s).map === "W3-MAP10";
  if (!wind && !steam) return { kind: "none", phase: "clear", remaining: 0, visionLimit: null, screens: [] };
  const cycle = wind ? 36 : 18, start = wind ? 22 : 13, time = s.time % cycle;
  const phase = time < start - 4 ? "clear" : time < start ? "warning" : "active";
  return { kind: wind ? "wind" : "steam", phase, remaining: (phase === "clear" ? start - 4 : phase === "warning" ? start : cycle) - time,
    visionLimit: phase === "active" ? wind ? 170 : 220 : null,
    screens: steam ? [{ x: 645, y: 890, width: 440, height: 110 }] : [] };
}
// One continuous collision plane. The two landings differ in elevation and
// the sloped paths are traversable without a level switch.
function deck(s: State, p: Point) {
  if (plan(s).map === "W3-MAP11") return 108 * Math.max(0, Math.min(1, (p.x - 1120) / 300));
  if (plan(s).map === "W3-MAP10") return 54 * Math.max(0, Math.min(1, (810 - p.y) / 350));
  return 0;
}
export function warRtsPointElevationV244(s: State, p: Point, options: { unitId?: string; level?: number } = {}) {
  return s.missionV244 ? elevationWarRts25dV234(s.terrain, p) + deck(s, p) : warRtsPointElevationV243(s, p, options);
}
function controls(s: State) {
  const m = s.missionV244!, w = weather(s), p = plan(s);
  s.airlockStable = p.map !== "W3-MAP12" || has(m, "pressure");
  const passive = m.jobs.filter(o => o.phase === "working").flatMap(o => o.unitIds);
  // A single challenger may approach under the local truce. The other
  // hunters must stay out of the circle. An attack ends the truce.
  const challenge = m.jobs.find(j => j.key === "challenge");
  const duelist = challenge?.unitIds[0], circle = p.tasks.find(t => t.key === "challenge");
  if (circle && duelist && s.mission.id !== "W3-RTS23" &&
      !allies(s).some(u => u.id !== duelist && dist(u, circle) < 225) && !foes(s).some(u => u.hp < u.maxHp)) {
    passive.push(...foes(s).filter(u => dist(u, circle) < 460).map(u => u.id));
  }
  const movementScale: Record<string, number> = {}, unitHeights: Record<string, number> = {};
  for (const u of s.units) {
    const cargo = m.loads.find(o => o.carrierId === u.id);
    if (cargo) passive.push(u.id);
    let scale = cargo ? 1 - .14 * cargo.load : 1;
    if (w.kind === "wind") scale *= w.phase === "active" ? .62 : u.x > 1240 ? .8 : 1.08;
    if (w.kind === "steam" && w.phase === "active" && u.x > 635 && u.x < 1095 && Math.abs(u.y - 945) < 66) scale *= .35;
    if (s.mission.id === "W3-RTS23" && !has(m, "scout") && u.unitId === "W3-U17" && u.x > 660 && (u.path[0]?.x ?? u.x) > u.x) scale = 0;
    movementScale[u.id] = scale;
    unitHeights[u.id] = deck(s, u);
  }
  const movementGates = [];
  if (p.map === "W3-MAP12") movementGates.push({ id: "hatch", x: 690, y: 705, width: 68, height: 176, capacity: 2 });
  if (p.map === "W3-MAP11") movementGates.push({ id: "stairs", x: 1230, y: 1100, width: 70, height: 250, capacity: 2 });
  s.scenarioControl = { managed: true, visionLimit: w.visionLimit, sightScreens: w.phase === "active" ? w.screens : [],
    scriptedEnemyIds: foes(s).map(u => u.id), movementScale, passiveUnitIds: passive, movementGates, unitLevels: {}, unitHeights,
    enemyPriorityUnitIds: m.loads.flatMap(o => o.carrierId ? [o.carrierId] : []) };
}

export function createWarRts25dV244(id: string, rules: Rules): State {
  const s: State = { ...createWarRts25dV243(id, rules), missionV244: null };
  const p = fieldPlanV244(id);
  if (!p) return s;
  const row = rules.entries.find(e => e.id === id), map = rules.entries.find(e => e.id === p.map), escort = s.escort;
  const tracked = [...p.items, ...p.waves].filter(o => o.tracked);
  if (!row || !map || s.mission.mapId !== p.map || tracked.length !== Number(!!escort) ||
    !p.tasks.every(t => allies(s).some(u => u.unitId === t.role))) throw new Error("Composition ou carte W3 incompatible avec " + id);
  s.missionV244 = {
    sourceId: id, sourceCells: [...row.fields.map(f => f.cell), ...map.fields.map(f => p.map + ":" + f.cell)],
    choice: null, choiceAt: null, done: {}, jobs: [], returning: [], danger: 0, liftSeconds: 0, nextProbe: p.probeAt,
    loads: p.items.map(o => ({ ...pt(o), id: o.tracked ? escort!.id : keyId(s, o.key), key: o.key, label: o.label,
      kind: o.key === "relay" ? "relay-box" : "cargo", status: "ground", level: 0, identified: id !== "W3-RTS24",
      sourceId: id, load: o.load, destinationId: null, eligibleRoleIds: [task(s, o.key).role], carrierId: null,
      hp: o.person ? escort!.hp : null, pickedAt: null, arrivedAt: null })),
    parties: p.waves.map(w => ({ ...pt(w), id: w.tracked ? escort!.id : keyId(s, w.key), key: w.key,
      hp: w.tracked ? escort!.hp : 8, startedAt: null, arrivedAt: null, path: [] })),
  };
  s.escort = null;
  replaceWarRtsBaseTerrainV236(s, ground(s));
  relocateWarRtsDepotV235(s, p.exit);
  for (const entry of s.tacticsV236.enemyPlans) entry.goal = pt(p.rivals);
  for (const [i, u] of allies(s).entries()) {
    Object.assign(u, { x: p.exit.x - 66 + (i % 5) * 32, y: p.exit.y - 48 + Math.floor(i / 5) * 42 });
    halt(u);
  }
  for (const [i, u] of foes(s).entries()) {
    Object.assign(u, { x: p.rivals.x + (i % 4) * 31, y: p.rivals.y - Math.floor(i / 4) * 40 });
    halt(u);
  }
  s.explored = []; s.nextFogAt = 0;
  controls(s); note(s, p.briefing);
  return s;
}

function dependencies(s: State, t: FieldTask) {
  const m = s.missionV244!, needs = [...t.after];
  if (t.key === "test" && s.mission.id === "W3-RTS19") needs.push(m.choice === 0 ? "short" : "detour");
  if (t.key === "install") needs.push(m.choice === 0 ? "lift" : "porter");
  if (t.key === "close" && m.choice === 0) needs.push("seal");
  return needs;
}
function operator(s: State, t: FieldTask, ids: readonly string[]) {
  const m = s.missionV244!;
  return allies(s).find(u => u.unitId === t.role && ids.includes(u.id) &&
    !m.jobs.some(o => o.unitIds.includes(u.id)) && !m.returning.includes(u.id) &&
    !(s.logisticsV235.carriedRav[u.id] > 0) && !s.tacticsV236.structures.some(b => b.builderId === u.id) &&
    (t.cargo ? loadByKey(m, t.cargo).carrierId === u.id : !m.loads.some(o => o.carrierId === u.id)));
}
function reason(s: State, t: FieldTask, ids: readonly string[]) {
  const m = s.missionV244!;
  if (s.phase !== "active" || m.choice === null || !applies(m, t)) return "Annoncez la priorité du mandat.";
  if (m.jobs.some(o => o.key === t.key)) return "Une équipe est déjà affectée.";
  if (t.action === "lift" && m.liftSeconds > 0) return "Le lot est déjà embarqué.";
  if (t.action === "carry") {
    if (loadByKey(m, t.key).status !== "ground") return "La prise est déjà assurée.";
    if (t.key === "relay" && m.liftSeconds > 0 && !has(m, "lift")) return "La plateforme est encore en mouvement.";
  } else if (has(m, t.key) && !t.maintain) return "Intervention terminée.";
  const missing = dependencies(s, t).find(k => !ready(s, k));
  if (missing) return missing === "waves" ? "Attendez les personnes annoncées à la sortie." : missing === "home"
    ? "Évacuez d’abord les porteurs avec leur charge." : "Préalable · " + task(s, missing).label;
  if (!operator(s, t, ids)) return "Sélectionnez un " + t.role.slice(3) + (t.cargo ? " portant la charge." : " disponible.");
  return "";
}

function release(m: FieldMission, ids: string[]) {
  m.jobs = m.jobs.filter(j => !ids.includes(j.unitIds[0]));
  m.returning = m.returning.filter(id => !ids.includes(id));
}
function route(s: State, u: Unit, goal: Point) {
  let path = findPathWarRts25dV234(s.terrain, u, goal, u.radius, s.power);
  const m = s.missionV244!;
  if (s.mission.id === "W3-RTS21" && m.choice === 1 && u.x < 1230 && goal.x > 1300 && loadByKey(m, "relay").carrierId === u.id) {
    const bend = { x: 1260, y: 210 };
    const first = findPathWarRts25dV234(s.terrain, u, bend, u.radius, s.power);
    const second = findPathWarRts25dV234(s.terrain, bend, goal, u.radius, s.power);
    path = first && second ? [...first, ...second] : null;
  }
  if (!path) return false;
  halt(u); u.order = { kind: "move", point: pt(goal) }; u.path = path; u.repathAt = s.time;
  return true;
}
function approach(s: State, u: Unit, goal: Point, used: Point[]) {
  const spots = [pt(goal), ...Array.from({ length: 10 }, (_, n) =>
    ({ x: goal.x + Math.cos(n * .628) * 33, y: goal.y + Math.sin(n * .628) * 33 }))];
  for (const p of spots) {
    if (used.some(q => dist(q, p) < 19) || !near(s, p, goal) || !route(s, u, p)) continue;
    used.push(p); return p;
  }
  return null;
}
function drop(o: FieldLoad) { o.status = "ground"; o.carrierId = null; }
function returnUnit(s: State, u: Unit) {
  const m = s.missionV244!, cargo = m.loads.find(o => o.carrierId === u.id);
  if (cargo) {
    if (["relay", "part"].includes(cargo.key)) drop(cargo);
    else Object.assign(cargo, { carrierId: null, status: "extracted", arrivedAt: s.time, destinationId: keyId(s, "exit") });
  }
  release(m, [u.id]); u.status = "evacuated"; halt(u);
}
function finish(s: State, phase: State["phase"]) {
  const m = s.missionV244!;
  s.phase = phase; m.jobs = []; m.returning = [];
  for (const u of s.units) halt(u);
  for (const o of m.loads) if (o.carrierId) drop(o);
  settleWarRtsStateV236(s);
  note(s, phase === "victory" ? "Mandat rempli. Le registre conserve les retours et les pertes." :
    phase === "retreat" ? "Repli partiel. Les personnes et les lots laissés restent localisés." : "Aucun chasseur n’est revenu.");
}

export function commandWarRts25dV244(current: State, cmd: WarRtsCommandV243): Update {
  if (!current.missionV244) {
    const r = commandWarRts25dV243(current, cmd);
    return { ...r, state: { ...r.state, missionV244: null } };
  }
  const fail = (message: string): Update => ({ state: current, accepted: false, message });
  if (!cmd || current.phase !== "active") return fail("Mandat clos.");
  const s = clone(current), m = s.missionV244!, p = plan(s);
  if ("unitIds" in cmd && (!Array.isArray(cmd.unitIds) || new Set(cmd.unitIds).size !== cmd.unitIds.length ||
    cmd.unitIds.some(id => !allies(s).some(u => u.id === id)))) return fail("Sélection indisponible.");
  if (cmd.kind === "mission-action") {
    const choice = p.choices.findIndex((_, i) => keyId(s, "choice-" + i) === cmd.actionId);
    if (choice >= 0) {
      if (m.choice !== null) return fail("La priorité est déjà annoncée.");
      m.choice = choice as FieldChoice; m.choiceAt = s.time;
      note(s, p.choices[choice]);
    } else {
      const t = p.tasks.find(a => keyId(s, a.key) === cmd.actionId);
      if (!t || !Array.isArray(cmd.unitIds)) return fail("Intervention inconnue.");
      const why = reason(s, t, cmd.unitIds);
      if (why) return fail(why);
      const u = operator(s, t, cmd.unitIds)!;
      const stopped = commandWarRts25dV236(s, { kind: "hold", unitIds: [u.id] });
      if (!stopped.accepted) return fail(stopped.message);
      Object.assign(s, stopped.state);
      const member = allies(s).find(v => v.id === u.id)!;
      const slot = approach(s, member, target(m, t), s.units.filter(v => alive(v) && v.id !== u.id));
      if (!slot) return fail("Aucun chemin libre pour cet opérateur.");
      m.jobs.push({ key: t.key, actionId: cmd.actionId, targetId: targetId(s, t), unitIds: [u.id],
        slots: { [u.id]: slot }, progress: 0, required: t.seconds, phase: "approach" });
      note(s, t.label + " · approche en cours.");
    }
  } else if (cmd.kind === "mission-drop") {
    const cargo = m.loads.find(o => o.id === cmd.objectId && o.carrierId);
    if (!cargo) return fail("Personne ne transporte cette charge.");
    const u = allies(s).find(v => v.id === cargo.carrierId)!;
    halt(u); release(m, [u.id]); drop(cargo);
    note(s, cargo.label + " · déposé sur place.");
  } else if (cmd.kind === "mission-evacuate") {
    if (!Array.isArray(cmd.unitIds) || !cmd.unitIds.length) return fail("Choisissez des personnes à évacuer.");
    const stopped = commandWarRts25dV236(s, { kind: "hold", unitIds: cmd.unitIds });
    if (!stopped.accepted) return fail(stopped.message);
    Object.assign(s, stopped.state);
    const used: Point[] = [];
    for (const uid of cmd.unitIds) {
      const u = allies(s).find(v => v.id === uid)!;
      if (!approach(s, u, p.exit, used)) return fail("Le retour n’a pas de voie praticable.");
    }
    release(m, cmd.unitIds); m.returning.push(...cmd.unitIds);
    note(s, "Retour par la sortie du mandat.");
  } else if (cmd.kind === "retreat") {
    if (!warRtsMissionCanRetreatV244(s)) return fail("Rejoignez une sortie libre.");
    for (const u of allies(s)) if (near(s, u, p.exit, EXIT_RADIUS) && !contested(s, p.exit)) returnUnit(s, u);
    finish(s, "retreat");
  } else {
    if (["interact", "extract", "power", "stabilize", "recruit", "cancel-recruit"].includes(cmd.kind))
      return fail("Utilisez les ordres du mandat et les détachements de départ.");
    if ("unitIds" in cmd) {
      if (m.loads.some(o => o.carrierId && cmd.unitIds.includes(o.carrierId)) && !["hold", "stop", "move", "set-stance"].includes(cmd.kind))
        return fail("Déposez la charge avant une autre affectation.");
      if ("queued" in cmd && cmd.queued && (m.jobs.some(j => cmd.unitIds.includes(j.unitIds[0])) || m.returning.some(uid => cmd.unitIds.includes(uid))))
        return fail("Interrompez d’abord le travail ou le retour.");
      if (cmd.kind !== "set-stance") release(m, cmd.unitIds);
    }
    const r = commandWarRts25dV236(s, cmd);
    if (!r.accepted) return fail(r.message);
    Object.assign(s, r.state);
    s.missionV244 = m;
    controls(s);
    return { ...r, state: s };
  }
  s.missionV244 = m; controls(s);
  return { state: s, accepted: true, message: s.lastMessage };
}

function complete(s: State, t: FieldTask, u: Unit) {
  const m = s.missionV244!;
  if (t.action === "carry") {
    const o = loadByKey(m, t.key);
    o.pickedAt ??= s.time;
    Object.assign(o, pt(u), { status: "carried", carrierId: u.id });
  }
  if (t.action === "deliver") {
    const o = loadByKey(m, t.cargo!);
    Object.assign(o, pt(t), { status: "delivered", carrierId: null, destinationId: keyId(s, t.key), arrivedAt: s.time });
  }
  if (t.action === "lift") {
    const o = loadByKey(m, "relay");
    drop(o); Object.assign(o, pt(t));
    m.liftSeconds = Number.EPSILON;
    note(s, "Relais à bord. Le treuil et le balcon doivent rester occupés pendant la montée.");
    return;
  }
  if (t.key === "inventory") for (const o of m.loads) o.identified = true;
  m.done[t.key] ??= s.time;
  if (plan(s).walls.some(w => w.opens === t.key)) replaceWarRtsBaseTerrainV236(s, ground(s));
  note(s, t.label + (t.maintain ? " · poste occupé." : " · terminé."));
}
function work(s: State, dt: number) {
  const m = s.missionV244!;
  for (const o of m.loads) {
    if (!o.carrierId) continue;
    const carrier = s.units.find(u => u.id === o.carrierId)!;
    Object.assign(o, pt(carrier));
    if (!alive(carrier)) drop(o);
  }
  release(m, s.units.filter(u => !alive(u)).map(u => u.id));
  for (const job of [...m.jobs]) {
    const t = task(s, job.key), u = allies(s).find(v => v.id === job.unitIds[0])!;
    if (!near(s, u, target(m, t))) {
      job.phase = "approach"; job.progress = 0;
      if (!u.path.length) route(s, u, job.slots[u.id]);
      continue;
    }
    if (job.phase === "maintain") continue;
    halt(u); job.phase = "working";
    const phase = weather(s).phase;
    if (dependencies(s, t).some(k => !ready(s, k)) || t.action === "cool" && phase === "active" ||
        t.action === "calm" && phase !== "clear" || t.action !== "challenge" && contested(s, u)) continue;
    if (t.action === "challenge") {
      const leader = s.units.find(v => v.side === "enemy")!;
      if (alive(leader) && (!sightWarRts25dV234(s, u, leader) || dist(u, leader) > visionWarRts25dV234(s, u))) continue;
    }
    job.progress = Math.min(t.seconds, job.progress + dt);
    if (job.progress + 1e-7 < t.seconds) continue;
    job.progress = t.seconds;
    complete(s, t, u);
    if (t.maintain) job.phase = "maintain";
    else m.jobs = m.jobs.filter(other => other !== job);
  }
}

function liftPosition(seconds: number) {
  const r = Math.min(1, seconds / LIFT_SECONDS), mid = { x: 1200, y: 1230 };
  const [a, b, t] = r < .5 ? [{ x: 1120, y: 1430 }, mid, r * 2] as const : [mid, LIFT_LANDING, 2 * r - 1] as const;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
function advanceLift(s: State, dt: number) {
  const m = s.missionV244!;
  if (m.liftSeconds <= 0 || has(m, "lift") || !held(m, "watch") || !held(m, "winch") || contested(s, task(s, "winch"))) return;
  const seconds = Math.min(LIFT_SECONDS, m.liftSeconds + dt), p = liftPosition(seconds);
  const o = loadByKey(m, "relay");
  if (!clearSegmentWarRts25dV234(s.terrain, o, p, 12, true)) return;
  m.liftSeconds = seconds; Object.assign(o, p);
  if (seconds === LIFT_SECONDS) {
    m.done.lift = s.time;
    note(s, "Relais au palier haut. Un récupérateur peut le reprendre pour le porter au port.");
  }
}

function advanceParties(s: State, dt: number) {
  const m = s.missionV244!, exit = plan(s).exit;
  for (const party of m.parties) {
    const spec = partySpec(s, party.key);
    if (!applies(m, spec) || party.arrivedAt !== null || spec.after.some(k => !ready(s, k)) ||
        s.time < Math.max(...spec.after.map(k => m.done[k])) + spec.delay || contested(s, party)) continue;
    if (!party.path.length) party.path = findPathWarRts25dV234(s.terrain, party, exit, 9, s.power) ?? [];
    const goal = party.path[0];
    if (!goal) continue;
    party.startedAt ??= s.time;
    const step = Math.min(1, dt * (weather(s).phase === "active" ? 27 : 52) / Math.max(.001, dist(party, goal)));
    const next = { x: party.x + (goal.x - party.x) * step, y: party.y + (goal.y - party.y) * step };
    if (!clearSegmentWarRts25dV234(s.terrain, party, next, 9, s.power)) { party.path = []; continue; }
    Object.assign(party, next);
    if (step === 1) party.path.shift();
    if (near(s, party, exit, EXIT_RADIUS) && !contested(s, exit)) {
      party.path = []; party.arrivedAt = s.time;
      note(s, spec.label + " · passage confirmé à la sortie.");
    }
  }
}

function pressure(s: State, dt: number) {
  const p = plan(s), m = s.missionV244!;
  if (s.mission.id === "W3-RTS18" && s.time >= 22 && s.time - dt < 22) {
    replaceWarRtsBaseTerrainV236(s, ground(s));
    note(s, "Le souffle a dégagé l’approche est pour les deux camps.");
  }
  if (s.mission.id === "W3-RTS20" && has(m, "inner") && !has(m, "close") && m.danger < 1) {
    const exposed = !held(m, "outer") || !held(m, "inner");
    m.danger = Math.max(0, Math.min(1, m.danger + (exposed ? dt / 15 : -dt / 30)));
    if (m.danger === 1) note(s, "Le cordon a cédé. Le secteur reste dangereux, repliez-vous.");
  }
  if (s.time < m.nextProbe) return;
  m.nextProbe = s.time + 4;
  // Only the forward pair leaves its assigned ground. V234 acquires targets
  // locally and can interrupt their route when contact is made.
  for (const [i, u] of foes(s).slice(1, 3).entries()) {
    const contacts = allies(s).filter(a => dist(a, u) <= visionWarRts25dV234(s, u) && sightWarRts25dV234(s, u, a));
    if (s.mission.id === "W3-RTS22" && contacts.length > 2) route(s, u, p.rivals);
    else if (contacts.length) halt(u);
    else if (!u.path.length && dist(u, p.probe) > 55) route(s, u, { x: p.probe.x, y: p.probe.y + i * 30 });
  }
}
function extraction(s: State) {
  const m = s.missionV244!, p = plan(s);
  for (const uid of [...m.returning]) {
    const u = allies(s).find(a => a.id === uid)!;
    if (near(s, u, p.exit, EXIT_RADIUS) && !contested(s, p.exit)) returnUnit(s, u);
  }
  if (!allies(s).length) {
    const back = s.units.some(u => u.side === "ally" && u.status === "evacuated");
    finish(s, !back ? "defeat" : achieved(s) ? "victory" : "retreat");
  }
}
export function stepWarRts25dV244(current: State, seconds: number): State {
  if (!current.missionV244) return { ...stepWarRts25dV243(current, seconds), missionV244: null };
  if (current.paused || current.phase !== "active" || !Number.isFinite(seconds) || seconds <= 0) return current;
  const s = clone(current), duration = Math.min(.25, seconds), count = Math.ceil(duration * 30), dt = duration / count;
  for (let i = 0; i < count && s.phase === "active"; i++) {
    controls(s);
    Object.assign(s, stepWarRts25dV236(s, dt));
    work(s, dt); advanceLift(s, dt); advanceParties(s, dt); pressure(s, dt); extraction(s);
    settleWarRtsStateV236(s); controls(s);
  }
  return s;
}

const targetId = (s: State, t: FieldTask) => t.action === "carry" ? loadByKey(s.missionV244!, t.key).id : keyId(s, t.key);
const activeTasks = (s: State) => plan(s).tasks.filter(t => applies(s.missionV244!, t));
export function warRtsMissionExitV244(s: State, id: string) {
  if (!s.missionV244) return warRtsMissionExitV243(s, id);
  return allies(s).some(u => u.id === id) ? { ...plan(s).exit, radius: EXIT_RADIUS } : null;
}
export function warRtsMissionCanRetreatV244(s: State) {
  if (!s.missionV244) return warRtsMissionCanRetreatV243(s);
  const exit = plan(s).exit;
  return s.phase === "active" && (s.units.some(u => u.side === "ally" && u.status === "evacuated") ||
    !contested(s, exit) && allies(s).some(u => near(s, u, exit, EXIT_RADIUS)));
}

export function warRtsMissionContractV244(s: State): View {
  const m = s.missionV244;
  if (!m) return warRtsMissionContractV243(s);
  const p = plan(s), roster = s.units.filter(u => u.side === "ally");
  const extractedUnitIds = roster.filter(u => u.status === "evacuated").map(u => u.id);
  const lostUnitIds = roster.filter(u => u.status === "down").map(u => u.id);
  const leftBehindUnitIds = s.phase === "active" ? [] : allies(s).map(u => u.id);
  const devices = activeTasks(s).filter(t => t.action !== "carry").map((t): WarRtsMissionDeviceV239 => {
    const job = m.jobs.find(j => j.key === t.key), done = ready(s, t.key);
    return { ...pt(t), id: targetId(s, t), label: t.label, kind: t.kind ?? "marker", sourceId: m.sourceId,
      radius: CONTACT, phase: done ? "ready" : job ? "working" : "idle", level: 0, progress: done ? t.seconds : job?.progress ?? 0,
      required: t.seconds, integrity: 1, maxIntegrity: 1, operatorIds: job?.unitIds ?? [] };
  });
  return { version: 244, mode: "physical", sourceId: m.sourceId, sourceCells: [...m.sourceCells],
    objects: m.loads.map(o => ({ ...o })), devices, orders: m.jobs, weather: weather(s),
    extraction: { ...p.exit, radius: EXIT_RADIUS, nominatedUnitIds: roster.map(u => u.id), requestedUnitIds: [...m.returning],
      extractedUnitIds, lostUnitIds, leftBehindUnitIds },
    report: { result: s.phase, summary: s.phase === "active" ? p.briefing : s.lastMessage, extractedUnitIds, lostUnitIds,
      leftBehindUnitIds, objectIds: m.loads.filter(o => o.arrivedAt !== null && o.hp === null).map(o => o.id), campaignApplied: false },
    levels: [], routes: [], hazards: [], transports: [], groups: [], connections: [], unitLevels: {}, transits: [],
    boarding: null, tide: null, separated: null, prey: null, cargo: null, beacon: null, ford: null, ice: null };
}
export function warRtsMissionActionsV244(s: State, ids: readonly string[] = []): WarRtsMissionActionV243[] {
  const m = s.missionV244;
  if (!m) return warRtsMissionActionsV243(s, ids);
  if (m.choice === null) return plan(s).choices.map((label, i) => ({ id: keyId(s, "choice-" + i), label,
    targetId: keyId(s, "exit"), requiredSeconds: 0, costRav: 0, enabled: s.phase === "active", reason: "Priorité pour ce départ" }));
  return activeTasks(s).flatMap(t => {
    if (m.jobs.some(o => o.key === t.key) || has(m, t.key) && !t.maintain && t.action !== "carry") return [];
    if (t.action === "carry" && loadByKey(m, t.key).status !== "ground") return [];
    const why = reason(s, t, ids);
    return [{ id: keyId(s, t.key), label: t.label + " · " + t.role.slice(3), targetId: targetId(s, t),
      requiredSeconds: t.seconds, costRav: 0, enabled: !why, reason: why }];
  });
}
function status(s: State, t: FieldTask) {
  const m = s.missionV244!, job = m.jobs.find(j => j.key === t.key);
  if (t.action === "carry") {
    const o = loadByKey(m, t.key);
    if (o.arrivedAt !== null) return o.status === "extracted" ? "Revenu à la sortie" : "Livré sur place";
    if (o.carrierId) return "En transport · charge " + o.load;
    if (t.key === "relay" && m.liftSeconds > 0 && !has(m, "lift")) return "Sur la plateforme";
  }
  if (job?.phase === "maintain") return "Poste occupé · gardez la position";
  if (job?.phase === "approach") return "En approche";
  if (job && dependencies(s, t).some(k => !ready(s, k))) return "En attente des autres postes";
  if (job && (t.action === "cool" && weather(s).phase === "active" || t.action === "calm" && weather(s).phase !== "clear"))
    return "Travail suspendu jusqu’à l’accalmie";
  if (job && t.action !== "challenge" && contested(s, t)) return "Poste disputé";
  if (job) return "Intervention en cours";
  if (t.action === "lift" && m.liftSeconds > 0 && !has(m, "lift")) return "Montée · maintenez le treuil et le balcon";
  return ready(s, t.key) ? "Acquis" : t.role.slice(3) + " · " + t.seconds + " s sur place";
}
export function warRtsMissionTargetsV244(s: State): WarRtsMissionTargetV243[] {
  const m = s.missionV244;
  if (!m) return warRtsMissionTargetsV243(s);
  const p = plan(s);
  const out: WarRtsMissionTargetV243[] = [{ id: keyId(s, "exit"), ...p.exit, kind: "extraction", known: true, radius: EXIT_RADIUS,
    label: m.choice === null ? "Annoncer la priorité" : p.choices[m.choice], status: p.briefing }];
  for (const t of activeTasks(s)) {
    const o = t.action === "carry" ? loadByKey(m, t.key) : null;
    const job = m.jobs.find(j => j.key === t.key);
    const lift = t.action === "lift" && m.liftSeconds > 0;
    out.push({ ...pt(target(m, t)), id: targetId(s, t), kind: o ? o.hp === null ? "object" : "unit" : "device",
      label: o?.label ?? t.label, known: true, carrierId: o?.carrierId, status: status(s, t),
      progress: lift ? m.liftSeconds : job?.progress ?? (ready(s, t.key) ? t.seconds : 0), required: lift ? LIFT_SECONDS : t.seconds });
  }
  for (const w of m.parties) {
    const spec = partySpec(s, w.key);
    if (!applies(m, spec)) continue;
    const visible = w.arrivedAt !== null || visiblePointWarRts25dV234(s, w);
    out.push({ ...pt(visible ? w : spec), id: w.id, kind: "unit", label: spec.label, known: true,
      status: w.arrivedAt !== null ? "Revenu à la sortie" : !visible ? "Départ annoncé · hors de vue" :
        w.startedAt === null ? "En attente" : spec.after.every(k => ready(s, k)) ? "En route" : "Garde interrompue" });
  }
  return out;
}
export function warRtsMissionObjectivesV244(s: State): WarRtsMissionObjectiveV243[] {
  const m = s.missionV244;
  if (!m) return warRtsMissionObjectivesV243(s);
  const p = plan(s);
  const out: WarRtsMissionObjectiveV243[] = [{ id: keyId(s, "priority"), title: m.choice === null ? "Annoncer la priorité" : p.choices[m.choice],
    completed: m.choice !== null, progress: Number(m.choice !== null), required: 1, targetId: keyId(s, "exit"), status: p.briefing }];
  for (const t of activeTasks(s)) {
    const done = has(m, t.key), lift = t.action === "lift" && m.liftSeconds > 0;
    out.push({ id: keyId(s, "objective-" + t.key), title: t.label, completed: done, targetId: targetId(s, t),
      progress: lift ? m.liftSeconds : done ? t.seconds : m.jobs.find(j => j.key === t.key)?.progress ?? 0,
      required: lift ? LIFT_SECONDS : t.seconds, status: status(s, t) });
  }
  const waves = m.parties.filter(w => applies(m, partySpec(s, w.key)));
  if (waves.length) out.push({ id: keyId(s, "waves"), title: "Laisser passer les personnes annoncées", completed: ready(s, "waves"),
    progress: waves.filter(w => w.arrivedAt !== null).length, required: waves.length, status: "Gardez les postes jusqu’au dernier retour." });
  const loads = m.loads.filter(o => applies(m, p.items.find(v => v.key === o.key)!));
  if (loads.length) out.push({ id: keyId(s, "loads"), title: "Livrer les charges et ramener les personnes", completed: ready(s, "home"),
    progress: loads.filter(o => o.arrivedAt !== null).length, required: loads.length, status: "Les personnes portées rentrent avec leur porteur." });
  if (s.mission.id === "W3-RTS20") out.push({ id: keyId(s, "danger"), title: "Contenir la menace", completed: has(m, "close") && m.danger < 1,
    progress: 1 - m.danger, required: 1, status: m.danger >= 1 ? "Secteur envahi · repli uniquement" : "Cordon · " + Math.floor(100 * (1 - m.danger)) + " %" });
  const back = s.units.filter(u => u.side === "ally" && u.status === "evacuated").length;
  out.push({ id: keyId(s, "return"), title: "Ramener les détachements survivants", completed: back > 0 && !allies(s).length,
    progress: back, required: Math.max(1, allies(s).length + back), status: "Évacuez par la sortie du mandat.", targetId: keyId(s, "exit") });
  return out;
}

export function serializeWarRts25dV244(s: State): string {
  // Retain original envelopes, even for an old generic save of a new contract.
  if (!s.missionV244) return serializeWarRts25dV243(s);
  const field = JSON.parse(serializeWarRts25dV236(s));
  field.field.field.explored.sort();
  return JSON.stringify({ version: 244, field, missionV244: s.missionV244 });
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const bounded = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const point = (v: unknown): v is Point => record(v) && Number.isFinite(v.x) && Number.isFinite(v.y);
function sameSource(current: object, original: object, mutable: string[]) {
  if (!record(current) || !record(original) || Object.keys(current).length !== Object.keys(original).length) return false;
  return Object.keys(original).every(k => Object.hasOwn(current, k) && (mutable.includes(k) || JSON.stringify(current[k]) === JSON.stringify(original[k])));
}
function validLoads(s: State, source: FieldMission) {
  const m = s.missionV244!, carriers = new Set<string>();
  if (!Array.isArray(m.loads) || m.loads.length !== source.loads.length) return false;
  for (const [i, o] of m.loads.entries()) {
    const initial = source.loads[i];
    if (!sameSource(o, initial, ["x", "y", "status", "carrierId", "identified", "destinationId", "pickedAt", "arrivedAt"]) ||
        !point(o) || !canStandWarRts25dV234(s.terrain, o, 0, true) ||
        o.identified !== (initial.identified || has(m, "inventory")) ||
        (o.pickedAt ?? undefined) !== m.done[o.key] || o.pickedAt === null && dist(o, initial) > 1e-6 ||
        o.pickedAt !== null && dist(o, initial) > 46 + (s.time - o.pickedAt) * 100) return false;
    if (o.key === "relay" && m.liftSeconds > 0 && !has(m, "lift") &&
      (o.status !== "ground" || dist(o, liftPosition(m.liftSeconds)) > 1e-6 || o.pickedAt === null)) return false;
    if (o.status === "ground" || o.status === "carried") {
      if (o.arrivedAt !== null || o.destinationId !== null) return false;
      if (o.status === "ground") {
        if (o.carrierId !== null) return false;
      } else {
        const u = allies(s).find(v => v.id === o.carrierId && v.unitId === initial.eligibleRoleIds[0]);
        if (!u || o.pickedAt === null || carriers.has(u.id) || dist(u, o) > 1e-6 || s.phase !== "active" ||
            s.logisticsV235.carriedRav[u.id] > 0 || s.tacticsV236.structures.some(b => b.builderId === u.id)) return false;
        carriers.add(u.id);
      }
    } else {
      if (o.pickedAt === null || o.carrierId !== null || !bounded(o.arrivedAt, o.pickedAt, s.time)) return false;
      const delivery = plan(s).tasks.find(t => t.cargo === o.key && t.action === "deliver");
      if (delivery) {
        if (o.status !== "delivered" || o.destinationId !== keyId(s, delivery.key) || o.arrivedAt !== m.done[delivery.key] || dist(o, delivery) > 1e-6) return false;
      } else if (o.status !== "extracted" || o.destinationId !== keyId(s, "exit") || !near(s, o, plan(s).exit, EXIT_RADIUS) ||
        !s.units.some(u => u.side === "ally" && u.unitId === initial.eligibleRoleIds[0] && u.status === "evacuated" && dist(o, u) < 1e-6)) return false;
    }
  }
  return plan(s).tasks.every(t => t.action !== "deliver" || has(m, t.key) === (loadByKey(m, t.cargo!).status === "delivered"));
}
function validParties(s: State, source: FieldMission) {
  const m = s.missionV244!;
  if (!Array.isArray(m.parties) || m.parties.length !== source.parties.length) return false;
  for (const [i, w] of m.parties.entries()) {
    const initial = source.parties[i], spec = partySpec(s, initial.key);
    if (!sameSource(w, initial, ["x", "y", "startedAt", "arrivedAt", "path"]) ||
        !point(w) || !canStandWarRts25dV234(s.terrain, w, 9, true) || !Array.isArray(w.path) || w.path.length > 200) return false;
    if (w.startedAt === null) {
      if (dist(w, initial) > 1e-6 || w.arrivedAt !== null || w.path.length) return false;
      continue;
    }
    if (!applies(m, spec) || spec.after.some(k => !has(m, k) || m.done[k] + spec.delay > w.startedAt!) ||
      !bounded(w.startedAt, m.choiceAt ?? 0, s.time) || dist(initial, w) > 52 * ((w.arrivedAt ?? s.time) - w.startedAt + .034)) return false;
    let previous: Point = w;
    for (const to of w.path) {
      if (!point(to) || !clearSegmentWarRts25dV234(s.terrain, previous, to, 9, true)) return false;
      previous = to;
    }
    if (w.path.length && dist(previous, plan(s).exit) > 1e-6) return false;
    if (w.arrivedAt !== null && (!bounded(w.arrivedAt, w.startedAt, s.time) || !near(s, w, plan(s).exit, EXIT_RADIUS) || w.path.length)) return false;
  }
  return true;
}
function validJobs(s: State) {
  const m = s.missionV244!, assigned = new Set<string>(), active = allies(s);
  if (!Array.isArray(m.jobs) || m.jobs.length > active.length || !Array.isArray(m.returning) || m.returning.length > active.length ||
    s.phase !== "active" && (m.returning.length || m.jobs.length) || m.choice === null && m.jobs.length) return false;
  for (const uid of m.returning) {
    if (!active.some(u => u.id === uid) || assigned.has(uid)) return false;
    assigned.add(uid);
  }
  const keys = new Set<string>();
  for (const j of m.jobs) {
    const t = activeTasks(s).find(a => a.key === j.key);
    if (!t || !Array.isArray(j.unitIds) || j.unitIds.length !== 1 || j.actionId !== keyId(s, t.key) || j.targetId !== targetId(s, t) ||
      j.required !== t.seconds || !bounded(j.progress, 0, Math.min(t.seconds, s.time + .001)) ||
      !["approach", "working", "maintain"].includes(j.phase) || keys.has(j.key) ||
      j.phase === "maintain" && (!t.maintain || !has(m, t.key) || j.progress !== t.seconds) ||
      j.phase === "approach" && j.progress !== 0 || j.phase === "working" && j.progress >= t.seconds ||
      t.action === "carry" && loadByKey(m, t.key).status !== "ground" ||
      !t.maintain && t.action !== "carry" && has(m, t.key)) return false;
    const u = active.find(v => v.id === j.unitIds[0] && v.unitId === t.role);
    if (!u || assigned.has(u.id) || !record(j.slots) || Object.keys(j.slots).length !== 1 || !point(j.slots[u.id]) ||
      !near(s, j.slots[u.id], target(m, t)) || !canStandWarRts25dV234(s.terrain, j.slots[u.id], u.radius, true) ||
      j.phase !== "approach" && !near(s, u, target(m, t)) ||
      (t.cargo ? loadByKey(m, t.cargo).carrierId !== u.id : m.loads.some(o => o.carrierId === u.id))) return false;
    assigned.add(u.id); keys.add(t.key);
  }
  return ![...assigned].some(uid => s.tacticsV236.orders.some(o => o.unitIds.includes(uid)) ||
    s.logisticsV235.jobs.some(j => j.unitId === uid || j.patientId === uid));
}

export function restoreWarRts25dV244(raw: unknown, rules: Rules): State | null {
  try {
    if (typeof raw === "string" && raw.length > 2400000) return null;
    const value: unknown = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
    if (!record(value)) return null;
    if (value.version !== 244) {
      const previous = restoreWarRts25dV243(value, rules);
      if (!previous) return null;
      if (fieldPlanV244(previous.mission.id)) previous.missionV237.mode = "legacy";
      return { ...previous, missionV244: null };
    }
    if (!record(value.field) || value.field.version !== 236 || !record(value.field.field) || !record(value.field.field.field) ||
      !record(value.missionV244) || typeof value.missionV244.sourceId !== "string") return null;
    const field = value.field.field.field, id = value.missionV244.sourceId, p = fieldPlanV244(id);
    if (!p || field.missionId !== id || !bounded(field.time, 0, 259200) || field.escort !== null) return null;
    const s = createWarRts25dV244(id, rules), source = s.missionV244!;
    const m = value.missionV244 as unknown as FieldMission;
    if (!sameSource(m, source, ["done", "jobs", "choice", "choiceAt", "loads", "parties", "danger", "nextProbe", "liftSeconds", "returning"]) ||
      !record(m.done) || ![null, 0, 1].includes(m.choice) ||
      (m.choice === null ? m.choiceAt !== null || Object.keys(m.done).length > 0 : !bounded(m.choiceAt, 0, field.time)) ||
      !bounded(m.danger, 0, 1) || id !== "W3-RTS20" && m.danger !== 0 ||
      !bounded(m.nextProbe, p.probeAt, Math.max(p.probeAt, field.time + 4.001)) ||
      !bounded(m.liftSeconds, 0, LIFT_SECONDS) || m.liftSeconds > 0 && (id !== "W3-RTS21" || m.choice !== 0 || !has(m, "winch") || !has(m, "stairs")) ||
      (m.liftSeconds === LIFT_SECONDS) !== has(m, "lift")) return null;
    s.missionV244 = m; s.time = field.time;
    for (const [key, at] of Object.entries(m.done)) {
      const t = activeTasks(s).find(a => a.key === key);
      if (!t || !bounded(at, (m.choiceAt ?? 0) + t.seconds - .001, s.time)) return null;
      for (const dep of [...dependencies(s, t), ...(t.cargo ? [t.cargo] : [])]) {
        if (dep === "waves" || dep === "home") continue;
        if (!has(m, dep) || m.done[dep] + t.seconds - .035 > at) return null;
      }
    }
    const sourceEscort = source.loads.find(o => p.items.some(v => v.tracked && v.key === o.key)) ??
      source.parties.find(w => partySpec(s, w.key).tracked);
    const restored = restoreWarRts25dV236(value.field, rules, { missionManaged: true, terrain: ground(s),
      missionDepotPoint: p.exit, managedEscortId: sourceEscort?.id });
    if (!restored || restored.logisticsV235.reinforcements.length || restored.extractionRequested ||
      restored.power !== s.power || restored.airlockStable !== (p.map !== "W3-MAP12" || has(m, "pressure")) ||
      restored.objectives.some(o => o.completed || o.progress)) return null;
    Object.assign(s, restored);
    if (!validLoads(s, source) || !validParties(s, source) || !validJobs(s)) return null;
    for (const t of p.tasks.filter(a => has(m, a.key))) {
      if (t.after.some(k => (k === "waves" || k === "home") && !ready(s, k))) return null;
    }
    const returned = s.units.filter(u => u.side === "ally" && u.status === "evacuated");
    if (returned.some(u => !near(s, u, p.exit, EXIT_RADIUS)) ||
      s.phase === "active" && !allies(s).length || s.phase === "victory" && (!returned.length || allies(s).length || !achieved(s)) ||
      s.phase === "retreat" && !returned.length || s.phase === "defeat" && (returned.length || allies(s).length)) return null;
    controls(s);
    return s;
  } catch { return null; }
}
