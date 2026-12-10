import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115 } from "./clanWarOperationsV115";
import { validWarAssaultPositionV238, warAssaultActorPointV238, warAssaultDistanceV238, warAssaultLayoutV238,
  warAssaultLineOfSightV238, warAssaultNodePositionV238, warAssaultPointV238, warAssaultVisibleV238,
  type WarAssaultDiversionStateV243, type WarAssaultArsenalStateV243, type WarAssaultMapStateV238,
  type WarAssaultMapEventV238, type WarAssaultStrandedSiteV238,
} from "./clanWarAssaultMapsV238";

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const done = (field: Pick<WarAssaultMapStateV238, "posts">, id: string) => field.posts.some(post => post.id === id && post.done);
export const createWarAssaultDiversionV243 = (): WarAssaultDiversionStateV243 => ({ patrolId: null, patrolUnitId: null,
  placedAtElapsed: null, placedByTeamId: null, noticedAtElapsed: null, noticedFrom: null, displacedAtElapsed: null,
  observedDisplacement: null, exposedAtElapsed: null });
export const createWarAssaultArsenalV243 = (): WarAssaultArsenalStateV243 => ({ inspectedAtElapsed: null, inspectedByTeamId: null,
  distributionStoppedAtElapsed: null, cutByTeamId: null, guardedAtElapsed: null, guardedByTeamId: null, explodedAtElapsed: null });

function nodeActor(arena: WarAssaultV115, nodeId: string): WarMissionActorV115 {
  const map = warAssaultLayoutV238(arena.mapV238!.layoutId)!, position = warAssaultNodePositionV238(map, nodeId);
  return { id: "terrain:" + nodeId, unitId: "", teamId: null, side: "rival", hp: 1,
    x: warAssaultPointV238(map, position).x, assaultPositionV238: position };
}
/** Planned posts are known from the briefing. Their live prop and condition
 * are presented only when a living member can currently see their contact point. */
export function warAssaultPostVisibleV243(arena: WarAssaultV115, nodeId: string, rules: WarRulesV6): boolean {
  if (!arena.mapV238) return false;
  const target = nodeActor(arena, nodeId);
  return arena.actors.some(actor => actor.side === "ally" && actor.hp > 0 && warAssaultVisibleV238(arena, actor, target, rules));
}
/** This alters only an existing source patrol's destination. Visible opponents
 * take priority in the normal navigation owner; no unseen player target is used. */
export function warAssaultDiversionIntentV243(arena: WarAssaultV115, actor: WarMissionActorV115) {
  const field = arena.mapV238, map = warAssaultLayoutV238(field?.layoutId), state = field?.diversionV243;
  if (!field || field.scenarioId === "CW120-A-OR-019" || !map?.diversionV243 || !state || actor.side !== "rival") return null;
  const patrolId = state.patrolId ?? arena.actors.filter(item => item.side === "rival" && item.hp > 0).sort((a, b) => a.id.localeCompare(b.id))[0]?.id;
  if (actor.id !== patrolId || done(field, map.diversionV243.disablePostId)) return null;
  const nodeId = state.noticedAtElapsed !== null ? map.diversionV243.lureNodeId
    : (field.elapsedV239 ?? 0) >= map.diversionV243.patrolLeavesAt ? map.diversionV243.lookoutNodeId : map.diversionV243.guardNodeId;
  return { goal: warAssaultNodePositionV238(map, nodeId), shoot: true, speed: 1, label: "Ronde sur un passage connu" };
}
export function warAssaultDistributionOpenV243(arena: WarAssaultV115): boolean {
  return !arena.mapV238?.arsenalV243 || arena.mapV238.arsenalV243.distributionStoppedAtElapsed === null && arena.mapV238.arsenalV243.explodedAtElapsed === null;
}
/** A scheduled source detachment waits for this depot’s announced dispatch.
 * Its unit, members, PC budget and original wave record are left intact. */
export function warAssaultArsenalReserveReadyV243(arena: WarAssaultV115): boolean {
  const field = arena.mapV238, cfg = warAssaultLayoutV238(field?.layoutId)?.arsenalV243;
  return !field || !cfg || warAssaultDistributionOpenV243(arena) && !done(field, cfg.depotPostId) && (field.elapsedV239 ?? 0) + 1 >= cfg.distributionAt;
}
export function warAssaultPostIssueV243(field: WarAssaultMapStateV238, postId: string): string | null {
  const cfg = warAssaultLayoutV238(field.layoutId)?.diversionV243;
  if (field.scenarioId === "CW120-A-OR-019" && postId === "clear-life-ruins" && field.arsenalV243?.explodedAtElapsed === null)
    return "Le chenal est encore intact ; aucun déblaiement n’est nécessaire.";
  if (cfg && postId === cfg.disablePostId && !field.diversionV243?.observedDisplacement)
    return "Un membre du détachement doit d’abord voir la patrouille s’écarter après la découverte du leurre. Une position supposée ne suffit pas.";
  return null;
}
export function warAssaultObjectivesV243(arena: WarAssaultV115): boolean | null {
  const field = arena.mapV238, map = warAssaultLayoutV238(field?.layoutId);
  if (!field || field.scenarioId === "CW120-A-OR-019") return null;
  if (map?.diversionV243 && field.diversionV243) return !!field.diversionV243.observedDisplacement &&
    field.diversionV243.exposedAtElapsed === null && arena.fallen.length === 0 && done(field, map.diversionV243.disablePostId);
  if (field.arsenalV243) return field.arsenalV243.explodedAtElapsed === null && field.arsenalV243.guardedAtElapsed !== null;
  return null;
}
export function warAssaultFailureV243(arena: WarAssaultV115): string | null {
  const field = arena.mapV238; if (!field || field.scenarioId === "CW120-A-OR-019") return null;
  if (field.diversionV243?.exposedAtElapsed !== null && field.diversionV243?.exposedAtElapsed !== undefined)
    return "La fabrication du leurre a été vue avant le déplacement de la patrouille. Le guet a donné l’alerte ; le mandat de diversion échoue.";
  if (field.diversionV243 && arena.fallen.length) return "Une équipe a été perdue pendant la diversion. Les personnes localisées restent récupérables par un secours distinct.";
  if (field.diversionV243?.patrolId && field.diversionV243.displacedAtElapsed === null && !arena.actors.some(actor => actor.id === field.diversionV243!.patrolId && actor.hp > 0))
    return "La patrouille a été neutralisée avant son détournement. Aucun nouvel éclaireur n’est créé pour remplacer cette occasion perdue.";
  if (field.arsenalV243?.explodedAtElapsed !== null && field.arsenalV243?.explodedAtElapsed !== undefined)
    return "Le dépôt a explosé : le chenal de vie est condamné et les personnes proches ont subi le souffle. Le mandat de surveillance a échoué.";
  return null;
}

/** Blast damage uses the same physical bodies and occlusion as the exchange.
 * It is applied once before casualty processing; destruction also closes the
 * real life-crossing edge and activates the rubble volume in the map owner. */
export function fireWarAssaultArsenalV243(arena: WarAssaultV115, actors: readonly WarMissionActorV115[]) {
  const field = arena.mapV238, map = warAssaultLayoutV238(field?.layoutId), cfg = map?.arsenalV243;
  const shots: { attackerId: string; targetId: string; damage: number }[] = [];
  if (!field?.arsenalV243 || !cfg || field.scenarioId === "CW120-A-OR-019" || field.arsenalV243.explodedAtElapsed !== null || !done(field, cfg.depotPostId)) return { actors: [...actors], shots };
  const source = nodeActor(arena, map.posts.find(post => post.id === cfg.depotPostId)!.nodeId);
  return { actors: actors.map(actor => {
    if (actor.hp <= 0 || warAssaultDistanceV238(actor, source, map.id) > cfg.blastRadius || !warAssaultLineOfSightV238(arena, source, actor)) return actor;
    const damage = Math.min(actor.hp, cfg.blastDamage); shots.push({ attackerId: cfg.depotPostId, targetId: actor.id, damage });
    return { ...actor, hp: actor.hp - damage };
  }), shots };
}

export function stepWarAssaultDiversionV243(before: WarAssaultV115, after: WarAssaultV115, field: WarAssaultMapStateV238,
  events: readonly WarAssaultMapEventV238[], rules: WarRulesV6, fallenActors: readonly WarMissionActorV115[] = []): { field: WarAssaultMapStateV238; events: WarAssaultMapEventV238[] } {
  if (field.scenarioId === "CW120-A-OR-019") return { field, events: [] };
  const map = warAssaultLayoutV238(field.layoutId)!, elapsed = field.elapsedV239 ?? 0, emitted: WarAssaultMapEventV238[] = [];
  let next = field;
  if (map.diversionV243 && field.diversionV243) {
    const cfg = map.diversionV243, saved = { ...field.diversionV243 };
    if (saved.patrolId === null) {
      const patrol = [...after.actors, ...fallenActors].filter(actor => actor.side === "rival").sort((a, b) => a.id.localeCompare(b.id))[0];
      if (patrol) { saved.patrolId = patrol.id; saved.patrolUnitId = patrol.unitId; }
    }
    const patrol = after.actors.find(actor => actor.id === saved.patrolId && actor.hp > 0);
    const working = Object.entries(before.mapV238?.work ?? {}).find(([, order]) => order.postId === cfg.lurePostId);
    const maker = working && after.actors.find(actor => actor.teamId === working[0] && actor.hp > 0);
    if (patrol && maker && saved.displacedAtElapsed === null && warAssaultVisibleV238(after, patrol, maker, rules)) {
      saved.exposedAtElapsed ??= elapsed;
      emitted.push({ kind: "lure-exposed", actorId: maker.id, postId: cfg.lurePostId });
    }
    const placed = events.find(event => event.kind === "post-done" && event.postId === cfg.lurePostId);
    if (placed && saved.placedAtElapsed === null) {
      saved.placedAtElapsed = elapsed; saved.placedByTeamId = placed.actorId!;
      emitted.push({ kind: "false-trail-laid", actorId: placed.actorId, postId: cfg.lurePostId });
    }
    if (patrol && saved.placedAtElapsed !== null && saved.noticedAtElapsed === null &&
      warAssaultVisibleV238(after, patrol, nodeActor(after, cfg.lureNodeId), rules)) {
      saved.noticedAtElapsed = elapsed; saved.noticedFrom = { ...patrol.assaultPositionV238! };
    }
    if (patrol && saved.noticedFrom && saved.noticedAtElapsed !== null && elapsed > saved.noticedAtElapsed) {
      const point = warAssaultActorPointV238(patrol, map.id), from = warAssaultPointV238(map, saved.noticedFrom), watch = map.nodes.find(node => node.id === cfg.guardNodeId)!, lure = map.nodes.find(node => node.id === cfg.lureNodeId)!;
      if (Math.hypot(point.x - from.x, point.height - from.height) >= 5 && Math.hypot(point.x - watch.x, point.height - watch.height) >= 10 &&
        Math.hypot(point.x - lure.x, point.height - lure.height) <= Math.hypot(from.x - lure.x, from.height - lure.height) - 4)
        saved.displacedAtElapsed ??= elapsed;
      if (saved.displacedAtElapsed !== null && !saved.observedDisplacement) {
        const observer = after.actors.filter(actor => actor.side === "ally" && actor.hp > 0 && actor.teamId && warAssaultVisibleV238(after, actor, patrol, rules))
          .sort((a, b) => a.id.localeCompare(b.id))[0];
        if (observer) {
          saved.observedDisplacement = { observerTeamId: observer.teamId!, rivalId: patrol.id, elapsed, position: { ...patrol.assaultPositionV238! } };
          emitted.push({ kind: "patrol-displacement-observed", actorId: observer.id, targetTeamId: patrol.id });
        }
      }
    }
    next = { ...next, diversionV243: saved };
  }
  if (map.arsenalV243 && field.arsenalV243) {
    const cfg = map.arsenalV243, saved = { ...field.arsenalV243 };
    for (const event of events.filter(event => event.kind === "post-done")) {
      if (event.postId === cfg.inspectPostId && saved.inspectedAtElapsed === null) {
        saved.inspectedAtElapsed = elapsed; saved.inspectedByTeamId = event.actorId!;
        emitted.push({ kind: "arsenal-inspected", actorId: event.actorId, postId: event.postId });
      }
      if (event.postId === cfg.cutPostId && saved.distributionStoppedAtElapsed === null) {
        saved.distributionStoppedAtElapsed = elapsed; saved.cutByTeamId = event.actorId!;
        emitted.push({ kind: "distribution-stopped", actorId: event.actorId, postId: event.postId });
      }
      if (event.postId === cfg.guardPostId && saved.guardedAtElapsed === null) {
        saved.guardedAtElapsed = elapsed; saved.guardedByTeamId = event.actorId!;
        emitted.push({ kind: "arsenal-guarded", actorId: event.actorId, postId: event.postId });
      }
    }
    if (saved.explodedAtElapsed === null && done(field, cfg.depotPostId)) {
      saved.explodedAtElapsed = elapsed; emitted.push({ kind: "arsenal-explosion", postId: cfg.depotPostId, edgeId: "life-crossing", amount: cfg.blastDamage });
    }
    next = { ...next, arsenalV243: saved };
  }
  return { field: next, events: emitted };
}

type RecordV243 = Pick<WarAssaultMapStateV238, "layoutId" | "elapsedV239" | "posts" | "diversionV243" | "arsenalV243">;
export function validWarAssaultDiversionV243(field: RecordV243, state: WarOperationsStateV115, rules: WarRulesV6, arena?: WarAssaultV115): boolean {
  const map = warAssaultLayoutV238(field.layoutId); if (!map) return false;
  const elapsed = field.elapsedV239 ?? 0, d = field.diversionV243, a = field.arsenalV243;
  const time = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0 && Number(value) <= elapsed;
  const team = (value: unknown): value is string => typeof value === "string" && state.teams.some(team => team.id === value);
  const role = (value: unknown, allowed: readonly string[]) => team(value) && allowed.includes(state.teams.find(team => team.id === value)!.unitId);
  const launched = (value: string | null) => !arena || arena.mapV238?.scenarioId === "CW120-A-OR-019" || value === null || arena.launched.includes(value);
  if (!map.diversionV243) { if (d !== undefined) return false; }
  else {
    const cfg = map.diversionV243;
    if (!object(d) || !(d.patrolId === null && d.patrolUnitId === null || typeof d.patrolId === "string" && /^rival-\d+$/.test(d.patrolId) && rules.units.some(unit => unit.id === d.patrolUnitId))) return false;
    if (done(field, cfg.lurePostId) ? !time(d.placedAtElapsed) || d.placedAtElapsed < 3 || !role(d.placedByTeamId, ["W3-U01"]) : d.placedAtElapsed !== null || d.placedByTeamId !== null) return false;
    if (!launched(d.placedByTeamId)) return false;
    if (d.noticedAtElapsed === null ? d.noticedFrom !== null || d.displacedAtElapsed !== null || d.observedDisplacement !== null :
      !time(d.noticedAtElapsed) || d.placedAtElapsed === null || d.noticedAtElapsed < d.placedAtElapsed || !d.patrolId || !validWarAssaultPositionV238(map, d.noticedFrom)) return false;
    if (d.displacedAtElapsed !== null && (!time(d.displacedAtElapsed) || d.noticedAtElapsed === null || d.displacedAtElapsed <= d.noticedAtElapsed)) return false;
    if (d.observedDisplacement !== null) {
      const seen = d.observedDisplacement;
      if (!object(seen) || !team(seen.observerTeamId) || !launched(seen.observerTeamId) || seen.rivalId !== d.patrolId || !time(seen.elapsed) ||
        d.displacedAtElapsed === null || seen.elapsed < d.displacedAtElapsed || !validWarAssaultPositionV238(map, seen.position)) return false;
    }
    if (done(field, cfg.disablePostId) && (!d.observedDisplacement || field.posts.find(post => post.id === cfg.disablePostId)!.progress !== 3)) return false;
    if (d.exposedAtElapsed !== null && !time(d.exposedAtElapsed)) return false;
    if (d.patrolId !== null && (!Number.isSafeInteger(Number(d.patrolId.slice(6))) || Number(d.patrolId.slice(6)) < 1 || Number(d.patrolId.slice(6)) > elapsed)) return false;
    if (arena && arena.mapV238?.scenarioId !== "CW120-A-OR-019" && d.patrolId !== null && !arena.spawnedWaves?.some(wave => wave.unitId === d.patrolUnitId && wave.turn <= Number(d.patrolId!.slice(6)))) return false;
    if (arena && arena.mapV238?.scenarioId !== "CW120-A-OR-019" && d.patrolId === null && arena.actors.some(actor => actor.side === "rival")) return false;
    const actual = arena?.actors.find(actor => actor.id === d.patrolId);
    if (actual && actual.unitId !== d.patrolUnitId) return false;
  }
  if (!map.arsenalV243) return a === undefined;
  if (!object(a)) return false;
  const cfg = map.arsenalV243;
  if (done(field, cfg.inspectPostId) ? !time(a.inspectedAtElapsed) || a.inspectedAtElapsed < 3 || !role(a.inspectedByTeamId, ["W3-U01", "W3-U05"]) : a.inspectedAtElapsed !== null || a.inspectedByTeamId !== null) return false;
  if (done(field, cfg.cutPostId) ? !time(a.distributionStoppedAtElapsed) || a.inspectedAtElapsed === null || a.distributionStoppedAtElapsed < a.inspectedAtElapsed + 4 || !role(a.cutByTeamId, ["W3-U20"]) : a.distributionStoppedAtElapsed !== null || a.cutByTeamId !== null) return false;
  if (done(field, cfg.guardPostId) ? !time(a.guardedAtElapsed) || a.distributionStoppedAtElapsed === null || a.guardedAtElapsed < a.distributionStoppedAtElapsed + 4 || !team(a.guardedByTeamId) : a.guardedAtElapsed !== null || a.guardedByTeamId !== null) return false;
  if (![a.inspectedByTeamId, a.cutByTeamId, a.guardedByTeamId].every(launched)) return false;
  if (a.explodedAtElapsed === null && done(field, cfg.depotPostId)) return !!arena && arena.mapV238?.scenarioId === "CW120-A-OR-024" &&
    Object.values(arena.mapV238.shotUntil ?? {}).some(until => until === elapsed + 1);
  return a.explodedAtElapsed === null || time(a.explodedAtElapsed) && done(field, cfg.depotPostId);
}
export function warAssaultDiversionRescueMonotoneV243(field: WarAssaultMapStateV238, site: WarAssaultStrandedSiteV238): boolean {
  return same(field.diversionV243, site.diversionV243) && same(field.arsenalV243, site.arsenalV243);
}
