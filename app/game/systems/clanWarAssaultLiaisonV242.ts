import { createWarTeamV6, type WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115 } from "./clanWarOperationsV115";
import { warAssaultActorMaxHpV237 } from "./clanWarAssaultReadinessV237";
import { warAssaultActorPointV238, warAssaultLayoutV238, warAssaultNodePositionV238, warAssaultPointV238, warAssaultVisibleV238,
  type WarAssaultMapStateV238, type WarAssaultMapEventV238, type WarAssaultLiaisonStateV242, type WarAssaultStrandedSiteV238,
} from "./clanWarAssaultMapsV238";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const done = (field: Pick<WarAssaultMapStateV238, "posts">, id: string) => field.posts.some(post => post.id === id && post.done);
export function createWarAssaultLiaisonV242(rules: WarRulesV6): WarAssaultLiaisonStateV242 | null {
  const team = createWarTeamV6("W3-U05", "or015-local-guet", rules);
  if (!team) return null;
  return { garrisonId: "or015-local-guet", unitId: "W3-U05", memberIds: team.members.map(member => member.id),
    hp: warAssaultActorMaxHpV237({ unitId: "W3-U05" } as WarMissionActorV115, rules),
    contactedAtElapsed: null, contactedByTeamId: null, emittedAtElapsed: null, receivedAtElapsed: null, receivedByTeamId: null };
}
/** Local people are injected only into the simultaneous combat exchange.
 * Their persistent owner is liaisonV242, never the player roster or deployment queue. */
function localActorV242(arena: WarAssaultV115): WarMissionActorV115 | null {
  const field = arena.mapV238, map = warAssaultLayoutV238(field?.layoutId), local = field?.liaisonV242;
  if (!map?.liaisonV242 || !local) return null;
  const position = warAssaultNodePositionV238(map, map.liaisonV242.garrisonNodeId), point = warAssaultPointV238(map, position);
  return { id: local.garrisonId, unitId: local.unitId, side: "ally", teamId: null, hp: local.hp, x: point.x, assaultPositionV238: position };
}
export function warAssaultLocalActorsV242(arena: WarAssaultV115): WarMissionActorV115[] {
  const local = localActorV242(arena);
  return local && local.hp > 0 ? [local] : [];
}
export function warAssaultLocalVisibleV242(arena: WarAssaultV115, rules: WarRulesV6): boolean {
  // The actual position may be observed after a death, but no corpse can
  // fight. Historic contact never substitutes for this current line of sight.
  const local = localActorV242(arena);
  return !!local && arena.actors.some(observer => observer.side === "ally" && observer.hp > 0 && !!observer.teamId && warAssaultVisibleV238(arena, observer, local, rules));
}
export function warAssaultPostIssueV242(field: WarAssaultMapStateV238, postId: string, arena?: WarAssaultV115): string | null {
  const map = warAssaultLayoutV238(field.layoutId)!;
  if (map.liaisonV242 && field.liaisonV242) {
    const link = field.liaisonV242, cfg = map.liaisonV242;
    if ([cfg.contactPostId, cfg.emitPostId, cfg.receivePostId].includes(postId) && link.hp <= 0) return "Le guet est hors de combat ; aucun interlocuteur de remplacement n’est créé.";
    if (postId === cfg.receivePostId && (link.emittedAtElapsed === null || (field.elapsedV239 ?? 0) < link.emittedAtElapsed + cfg.signalDelay))
      return "Le relais ne peut recevoir qu’un message réellement émis et arrivé après son délai de propagation.";
  }
  if (map.crossingV242 && field.crossingV242) {
    const window = field.crossingV242, cfg = map.crossingV242;
    if (postId === cfg.maintenancePostId && (field.scenarioId !== "CW120-A-OR-019" || window.closedAtElapsed === null))
      return "La maintenance est réservée au secours après fermeture de la fenêtre ; elle ne permet pas de contourner le mandat initial.";
    if (postId === cfg.openPostId) {
      if (window.openedAtElapsed !== null) return "La fenêtre a déjà été ouverte ; elle ne peut pas être réarmée.";
      if (!window.requiredTeamIds.length || window.requiredTeamIds.some(id => !window.musteredTeamIds.includes(id)))
        return "Toutes les formations affectées doivent rejoindre réellement le point des survivants avant l’ouverture.";
      if (arena && window.requiredTeamIds.some(id => !arena.actors.some(actor => actor.teamId === id && actor.hp > 0 && warAssaultActorPointV238(actor, map.id).x >= 44)))
        return "Chaque formation attendue doit être vivante et présente du côté des filtres ; les réserves et les retours ne comptent pas.";
    }
  }
  return null;
}
export function warAssaultFailureV242(arena: WarAssaultV115): string | null {
  const field = arena.mapV238;
  if (!field || field.scenarioId === "CW120-A-OR-019") return null;
  if (field.liaisonV242?.hp === 0) return "Les guetteurs locaux sont hors de combat. Le mandat de liaison a échoué ; aucun recrutement ni remplacement ne compense leur perte.";
  const cfg = warAssaultLayoutV238(field.layoutId)?.crossingV242, window = field.crossingV242;
  if (cfg && window?.requiredTeamIds.some(id => arena.fallen.includes(id))) return "Une formation attendue ne peut plus traverser avec ses membres aptes. Le mandat de dernière traversée a échoué ; les blessés identifiés restent récupérables par un secours distinct.";
  if (cfg && window?.closedAtElapsed !== null && window?.openedAtElapsed !== null &&
    window?.requiredTeamIds.some(id => !arena.extractedIds?.includes(id)))
    return "La dernière fenêtre s’est fermée avant le retour de toutes les formations attendues. Les personnes restées sur place conservent leurs positions pour le secours.";
  return null;
}
export function warAssaultObjectivesV242(arena: WarAssaultV115): boolean | null {
  const field = arena.mapV238; if (!field || field.scenarioId === "CW120-A-OR-019") return null;
  if (field.liaisonV242) return field.liaisonV242.hp > 0 && field.liaisonV242.receivedAtElapsed !== null;
  if (field.crossingV242) return field.crossingV242.openedAtElapsed !== null && field.crossingV242.closedAtElapsed === null &&
    field.crossingV242.requiredTeamIds.length > 0 && field.crossingV242.requiredTeamIds.every(id => arena.extractedIds?.includes(id));
  return null;
}
export function stepWarAssaultLiaisonV242(before: WarAssaultV115, after: WarAssaultV115, field: WarAssaultMapStateV238,
  events: readonly WarAssaultMapEventV238[]): { field: WarAssaultMapStateV238; events: WarAssaultMapEventV238[] } {
  const map = warAssaultLayoutV238(field.layoutId)!, elapsed = field.elapsedV239 ?? 0, emitted: WarAssaultMapEventV238[] = [];
  let next = field;
  if (map.liaisonV242 && field.liaisonV242) {
    const cfg = map.liaisonV242, link = { ...field.liaisonV242 };
    for (const event of events.filter(event => event.kind === "post-done")) {
      if (event.postId === cfg.contactPostId && link.contactedAtElapsed === null) {
        link.contactedAtElapsed = elapsed; link.contactedByTeamId = event.actorId!; emitted.push({ kind: "garrison-contact", actorId: event.actorId, postId: event.postId });
      }
      if (event.postId === cfg.emitPostId && link.emittedAtElapsed === null) {
        link.emittedAtElapsed = elapsed; emitted.push({ kind: "link-emitted", actorId: event.actorId, postId: event.postId });
      }
      if (event.postId === cfg.receivePostId && link.receivedAtElapsed === null) {
        link.receivedAtElapsed = elapsed; link.receivedByTeamId = event.actorId!; emitted.push({ kind: "link-received", actorId: event.actorId, postId: event.postId });
      }
    }
    next = { ...next, liaisonV242: link };
  }
  if (map.crossingV242 && field.crossingV242) {
    const cfg = map.crossingV242, window = { ...field.crossingV242, musteredTeamIds: [...field.crossingV242.musteredTeamIds] };
    const node = map.nodes.find(node => node.id === "survivors")!;
    if (field.scenarioId !== "CW120-A-OR-019" && window.openedAtElapsed === null) for (const id of window.requiredTeamIds) {
      const actor = after.actors.find(actor => actor.teamId === id && actor.hp > 0);
      if (!actor || window.musteredTeamIds.includes(id)) continue;
      const point = warAssaultActorPointV238(actor, map.id);
      if (Math.hypot(point.x - node.x, point.height - node.height) <= 3) window.musteredTeamIds.push(id);
    }
    if (window.openedAtElapsed === null && done(field, cfg.openPostId)) {
      window.openedAtElapsed = elapsed; emitted.push({ kind: "crossing-opened", postId: cfg.openPostId });
    }
    if (window.openedAtElapsed !== null && window.closedAtElapsed === null && elapsed >= window.openedAtElapsed + cfg.duration) {
      window.closedAtElapsed = window.openedAtElapsed + cfg.duration; emitted.push({ kind: "crossing-closed", edgeId: "return-grid" });
    }
    next = { ...next, crossingV242: window };
  }
  return { field: next, events: emitted };
}

type RecordV242 = Pick<WarAssaultMapStateV238, "layoutId" | "elapsedV239" | "posts" | "liaisonV242" | "crossingV242">;
export function validWarAssaultLiaisonV242(field: RecordV242, state: WarOperationsStateV115, rules: WarRulesV6, arena?: WarAssaultV115): boolean {
  const map = warAssaultLayoutV238(field.layoutId); if (!map) return false;
  const elapsed = field.elapsedV239 ?? 0, link = field.liaisonV242, window = field.crossingV242;
  const time = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0 && Number(value) <= elapsed;
  const team = (value: unknown) => typeof value === "string" && state.teams.some(team => team.id === value);
  if (!map.liaisonV242) { if (link !== undefined) return false; }
  else {
    const expected = createWarAssaultLiaisonV242(rules), cfg = map.liaisonV242;
    if (!expected || !object(link) || link.garrisonId !== expected.garrisonId || link.unitId !== expected.unitId || !same(link.memberIds, expected.memberIds) ||
      !Number.isInteger(link.hp) || link.hp < 0 || link.hp > expected.hp) return false;
    if (done(field, cfg.contactPostId) ? !time(link.contactedAtElapsed) || link.contactedAtElapsed! < 2 || !team(link.contactedByTeamId) : link.contactedAtElapsed !== null || link.contactedByTeamId !== null) return false;
    if (link.contactedByTeamId !== null && !map.posts.find(post => post.id === cfg.contactPostId)?.unitIdsV240?.includes(
      state.teams.find(team => team.id === link.contactedByTeamId)?.unitId ?? "")) return false;
    if (done(field, cfg.emitPostId) ? !time(link.emittedAtElapsed) || link.contactedAtElapsed === null || link.emittedAtElapsed! < link.contactedAtElapsed + 3 : link.emittedAtElapsed !== null) return false;
    if (done(field, cfg.receivePostId) ? !time(link.receivedAtElapsed) || !team(link.receivedByTeamId) || link.emittedAtElapsed === null ||
      link.receivedAtElapsed! < link.emittedAtElapsed + cfg.signalDelay + 2 : link.receivedAtElapsed !== null || link.receivedByTeamId !== null) return false;
    if (arena?.mapV238?.scenarioId !== "CW120-A-OR-019" && arena && [link.contactedByTeamId, link.receivedByTeamId].some(id => id !== null && !arena.launched.includes(id))) return false;
  }
  if (!map.crossingV242) return window === undefined;
  if (!object(window) || !Array.isArray(window.requiredTeamIds) || !window.requiredTeamIds.length || window.requiredTeamIds.length > 4 ||
    new Set(window.requiredTeamIds).size !== window.requiredTeamIds.length || !window.requiredTeamIds.every(team) ||
    !Array.isArray(window.musteredTeamIds) || new Set(window.musteredTeamIds).size !== window.musteredTeamIds.length ||
    window.musteredTeamIds.some(id => !window.requiredTeamIds.includes(id))) return false;
  if (arena?.mapV238?.scenarioId === "CW120-A-OR-009" && (!same(window.requiredTeamIds, state.active?.teamIds) || window.musteredTeamIds.some(id => !arena.launched.includes(id)))) return false;
  if (done(field, map.crossingV242.openPostId) ? !time(window.openedAtElapsed) || window.openedAtElapsed! < 3 || window.musteredTeamIds.length !== window.requiredTeamIds.length : window.openedAtElapsed !== null) return false;
  const expired = window.openedAtElapsed !== null && elapsed >= window.openedAtElapsed + map.crossingV242.duration;
  return expired ? window.closedAtElapsed === window.openedAtElapsed! + map.crossingV242.duration : window.closedAtElapsed === null;
}
export function warAssaultLiaisonRescueMonotoneV242(field: WarAssaultMapStateV238, site: WarAssaultStrandedSiteV238): boolean {
  if (site.liaisonV242 && (!field.liaisonV242 || field.liaisonV242.hp > site.liaisonV242.hp ||
    !same({ ...field.liaisonV242, hp: site.liaisonV242.hp }, site.liaisonV242))) return false;
  if (site.crossingV242 && (!field.crossingV242 || !same(field.crossingV242.requiredTeamIds, site.crossingV242.requiredTeamIds) ||
    !same(field.crossingV242.musteredTeamIds, site.crossingV242.musteredTeamIds) || field.crossingV242.openedAtElapsed !== site.crossingV242.openedAtElapsed ||
    site.crossingV242.closedAtElapsed !== null && field.crossingV242.closedAtElapsed !== site.crossingV242.closedAtElapsed)) return false;
  return true;
}
