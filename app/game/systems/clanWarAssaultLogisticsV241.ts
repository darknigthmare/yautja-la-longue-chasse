import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115, WarOperationsUpdateV115 } from "./clanWarOperationsV115";
import { validWarAssaultPositionV238, warAssaultActorPointV238, warAssaultAtExitV238, warAssaultDistanceV238,
  warAssaultLayoutV238, warAssaultLineOfSightV238, warAssaultMapActorVisibleV238, warAssaultNodePositionV238, warAssaultPointV238, warAssaultEdgeLengthV238,
  type WarAssaultCargoStateV241, type WarAssaultMapEventV238, type WarAssaultMapStateV238,
  type WarAssaultPositionV238, type WarAssaultStrandedSiteV238,
} from "./clanWarAssaultMapsV238";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const fail = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: false, message });
const pending = (cargo?: WarAssaultCargoStateV241) => cargo?.lots.some(lot => lot.phase === "waiting" || lot.phase === "carried") ?? false;
export const warAssaultCargoPendingV241 = pending;
export function warAssaultCarriedCargoV241(arena: WarAssaultV115, teamId: string | null | undefined) {
  return teamId ? arena.mapV238?.cargoV241?.lots.find(lot => lot.phase === "carried" && lot.carrierTeamId === teamId) : undefined;
}
export function createWarAssaultCargoV241(layoutId: string): WarAssaultCargoStateV241 | undefined {
  const map = warAssaultLayoutV238(layoutId);
  return map?.cargoV241 ? { lots: map.cargoV241.sourceNodes.map((nodeId, index) => ({
    id: `portage-lot-${index + 1}`, phase: "waiting", position: warAssaultNodePositionV238(map, nodeId), carrierTeamId: null,
    returnedByTeamId: null, lostWithTeamId: null, proofProgress: 0, checkedAtElapsed: null,
  })) } : undefined;
}
/** A physical pickup/drop. The source lot and its coordinates survive every
 * interruption; selecting this command neither spawns a carrier nor credits RAV. */
export function commandWarAssaultCargoV241(state: WarOperationsStateV115, teamId: string, cargoId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238, cargo = field?.cargoV241;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !field || !cargo) return fail(state, "Aucun portage matériel sur ce terrain.");
  const actor = arena.actors.find(item => item.side === "ally" && item.teamId === teamId && item.hp > 0);
  const lot = cargo.lots.find(item => item.id === cargoId);
  if (!actor || actor.unitId !== "W3-U19" || !mission.teamIds.includes(teamId) || field.isolatedTeamIds.includes(teamId))
    return fail(state, "Une formation U19 vivante et rejointe doit prendre la charge ; aucun porteur n’apparaît sur place.");
  if (!lot || lot.phase === "returned" || lot.phase === "lost") return fail(state, "Cette charge est déjà revenue ou perdue ; elle ne se recrée pas.");
  if (actor.assaultCloak?.active || field.work[teamId] || arena.supportV237?.rescueOrders[teamId] || arena.supportV237?.medicalOrders[teamId])
    return fail(state, "La formation doit être visible et libérée de son intervention avant la prise de charge.");
  const dropping = lot.phase === "carried" && lot.carrierTeamId === teamId;
  if (!dropping && (lot.phase !== "waiting" || warAssaultCarriedCargoV241(arena, teamId))) return fail(state, "Une formation porte un seul lot et une charge possède un seul porteur.");
  const map = warAssaultLayoutV238(field.layoutId)!, point = warAssaultPointV238(map, lot.position);
  const target: WarMissionActorV115 = { id: lot.id, teamId: null, unitId: "", side: "ally", hp: 1, x: point.x, assaultPositionV238: lot.position };
  if (!dropping && (warAssaultDistanceV238(actor, target, map.id) > 2 || !warAssaultLineOfSightV238(arena, actor, target)))
    return fail(state, "Rejoignez physiquement la charge à moins de deux unités avant de la prendre.");
  if (!dropping && arena.ap < 4) return fail(state, "Sangler et prendre la charge exige 4 AP.");
  const lots = cargo.lots.map(item => item.id === cargoId ? { ...item, phase: dropping ? "waiting" as const : "carried" as const,
    carrierTeamId: dropping ? null : teamId, position: { ...actor.assaultPositionV238! } } : item);
  const orders = { ...field.orders }; delete orders[teamId];
  const active = { ...mission, assault: { ...arena, ap: arena.ap - (dropping ? 0 : 4),
    tacticsV236: arena.tacticsV236 ? { ...arena.tacticsV236, orders: { ...arena.tacticsV236.orders, [teamId]: { kind: "hold" as const, targetX: actor.x, issuedAtTick: mission.tick } } } : arena.tacticsV236,
    mapV238: { ...field, cargoV241: { lots }, orders } } };
  return { state: { ...state, active }, accepted: true,
    message: dropping ? "Charge déposée à la position réelle ; son contrôle et son identité sont conservés." : "Charge prise : vitesse réduite, tirs suspendus et gabarit augmenté de 2 PC jusqu’au dépôt.",
    assaultStep: { field: active, shots: [], defeated: [], mapEventsV238: [{ kind: dropping ? "cargo-dropped" : "cargo-picked", actorId: actor.id, cargoId }] } };
}

export function warAssaultPostIssueV241(field: WarAssaultMapStateV238, postId: string): string | null {
  const contract = warAssaultLayoutV238(field.layoutId)?.interdictV241;
  if (!contract) return null;
  if (field.scenarioId !== "CW120-A-OR-019" && !field.interdictV241?.observed) return "Un allié doit d’abord observer la réserve réellement sortie du bord adverse.";
  return postId === "secondary-gate" && (field.elapsedV239 ?? 0) < contract.opensAt ? "La seconde porte ne s’est pas encore ouverte ; sa commande reste inaccessible." : null;
}
/** Existing, finite source waves use one of the visible edge entrances. A
 * closed pair holds unissued reserves outside; it never erases deployed enemies. */
export function warAssaultReserveEntryV241(arena: WarAssaultV115): string | null {
  const field = arena.mapV238, map = warAssaultLayoutV238(field?.layoutId);
  if (!field || !map?.interdictV241) return "rival";
  if (!field.posts.some(post => post.id === "main-gate" && post.done)) return "rival";
  if ((field.elapsedV239 ?? 0) >= map.interdictV241.opensAt && !field.posts.some(post => post.id === "secondary-gate" && post.done)) return "rival-upper";
  return null;
}
export function warAssaultLogisticsFailureV241(arena: WarAssaultV115): string | null {
  const field = arena.mapV238;
  if (!field || field.scenarioId === "CW120-A-OR-019") return null;
  if (field.cargoV241?.lots.some(lot => lot.phase === "lost")) return "Une formation porteuse est tombée avec sa charge. Le lot perdu et les survivants restent enregistrés sur le terrain.";
  const contract = warAssaultLayoutV238(field.layoutId)?.interdictV241, closedAt = field.interdictV241?.closedAtElapsed;
  return contract && (field.elapsedV239 ?? 0) >= contract.deadlineAt && (closedAt == null || closedAt >= contract.deadlineAt)
    ? "La fenêtre s’est refermée avec une sortie de renfort encore ouverte. Les équipes déjà engagées gardent leurs positions pour le secours." : null;
}
export function stepWarAssaultLogisticsV241(before: WarAssaultV115, after: WarAssaultV115, field: WarAssaultMapStateV238,
  fallenActors: readonly WarMissionActorV115[], rules: WarRulesV6): { field: WarAssaultMapStateV238; events: WarAssaultMapEventV238[] } {
  const map = warAssaultLayoutV238(field.layoutId)!, elapsed = field.elapsedV239 ?? 0, events: WarAssaultMapEventV238[] = [];
  let next = field;
  if (map.interdictV241 && field.interdictV241) {
    let observed = field.interdictV241.observed;
    if (!observed) {
      const rival = after.actors.find(actor => actor.side === "rival" && actor.hp > 0 && warAssaultMapActorVisibleV238(after, actor, rules));
      const observer = rival && after.actors.find(actor => actor.side === "ally" && actor.hp > 0 && actor.teamId &&
        warAssaultMapActorVisibleV238({ ...after, actors: [actor, rival] }, rival, rules));
      if (rival && observer) { observed = { rivalId: rival.id, observerTeamId: observer.teamId!, elapsed }; events.push({ kind: "reserve-observed", actorId: observer.id }); }
    }
    const closed = map.interdictV241.gatePosts.every(id => field.posts.some(post => post.id === id && post.done));
    const closedAtElapsed = field.interdictV241.closedAtElapsed ?? (closed ? elapsed : null);
    if (closedAtElapsed !== null && field.interdictV241.closedAtElapsed === null) events.push({ kind: "gates-closed" });
    if (elapsed === map.interdictV241.opensAt) events.push({ kind: "secondary-opened", edgeId: "secondary-door" });
    next = { ...next, interdictV241: { observed, closedAtElapsed } };
  }
  if (map.cargoV241 && field.cargoV241) {
    const proof = map.nodes.find(node => node.id === map.cargoV241!.proofNodeId)!, guard = map.nodes.find(node => node.id === map.cargoV241!.guardNodeId)!;
    const guardPresent = after.actors.some(actor => actor.side === "ally" && actor.hp > 0 && actor.teamId &&
      !actor.assaultCloak?.active && !warAssaultCarriedCargoV241(after, actor.teamId) && !field.work[actor.teamId] &&
      !after.supportV237?.medicalOrders[actor.teamId] && !after.supportV237?.rescueOrders[actor.teamId] &&
      Math.hypot(warAssaultActorPointV238(actor, map.id).x - guard.x, warAssaultActorPointV238(actor, map.id).height - guard.height) <= 4);
    const contested = after.actors.some(actor => actor.side === "rival" && actor.hp > 0 &&
      Math.hypot(warAssaultActorPointV238(actor, map.id).x - proof.x, warAssaultActorPointV238(actor, map.id).height - proof.height) <= 6);
    const lots = field.cargoV241.lots.map(lot => {
      if (lot.phase !== "carried") return { ...lot, position: { ...lot.position } };
      const carrier = after.actors.find(actor => actor.side === "ally" && actor.teamId === lot.carrierTeamId && actor.hp > 0);
      if (!carrier) {
        if (!before.actors.some(actor => actor.teamId === lot.carrierTeamId) && !fallenActors.some(actor => actor.teamId === lot.carrierTeamId)) return { ...lot, position: { ...lot.position } };
        const fallen = fallenActors.find(actor => actor.teamId === lot.carrierTeamId) ?? before.actors.find(actor => actor.teamId === lot.carrierTeamId);
        events.push({ kind: "cargo-lost", actorId: fallen?.id, cargoId: lot.id });
        return { ...lot, phase: "lost" as const, carrierTeamId: null, lostWithTeamId: lot.carrierTeamId, position: { ...(fallen?.assaultPositionV238 ?? lot.position) } };
      }
      const position = { ...carrier.assaultPositionV238! }, point = warAssaultPointV238(map, position);
      const prior = before.actors.find(actor => actor.teamId === carrier.teamId);
      const working = lot.checkedAtElapsed === null && guardPresent && !contested && prior?.hp === carrier.hp && same(prior.assaultPositionV238, position) && Math.hypot(point.x - proof.x, point.height - proof.height) <= 2;
      const proofProgress = working ? Math.min(2, lot.proofProgress + 1) : lot.proofProgress;
      const checkedAtElapsed = lot.checkedAtElapsed ?? (proofProgress === 2 ? elapsed : null);
      if (working && proofProgress < 2) events.push({ kind: "cargo-work", actorId: carrier.id, cargoId: lot.id });
      if (checkedAtElapsed !== null && lot.checkedAtElapsed === null) events.push({ kind: "cargo-checked", actorId: carrier.id, cargoId: lot.id });
      return { ...lot, position, proofProgress, checkedAtElapsed };
    });
    next = { ...next, cargoV241: { lots } };
  }
  return { field: next, events };
}
export function extractWarAssaultCargoV241(arena: WarAssaultV115, teamId: string): WarAssaultCargoStateV241 | undefined {
  const cargo = arena.mapV238?.cargoV241, actor = arena.actors.find(item => item.teamId === teamId && item.hp > 0);
  if (!cargo) return undefined;
  return { lots: cargo.lots.map(lot => lot.phase === "carried" && lot.carrierTeamId === teamId && actor && warAssaultAtExitV238(arena, actor)
    ? { ...lot, phase: "returned", carrierTeamId: null, returnedByTeamId: teamId, position: { ...actor.assaultPositionV238! } }
    : { ...lot, position: { ...lot.position } }) };
}

type FieldRecord = Pick<WarAssaultMapStateV238, "layoutId" | "elapsedV239" | "posts" | "cargoV241" | "interdictV241">;
/** Validate physical relationships, not just a JSON shape. An archive is not
 * a signed command transcript; these checks do not certify every historic move. */
export function validWarAssaultLogisticsV241(field: FieldRecord, state: WarOperationsStateV115, rules: WarRulesV6, arena?: WarAssaultV115): boolean {
  const map = warAssaultLayoutV238(field.layoutId); if (!map) return false;
  const elapsed = field.elapsedV239 ?? 0, cargo = field.cargoV241;
  if (!map.cargoV241) { if (cargo !== undefined) return false; }
  else {
    if (!object(cargo) || !Array.isArray(cargo.lots) || cargo.lots.length !== map.cargoV241.sourceNodes.length ||
      new Set(cargo.lots.map(lot => lot?.id)).size !== cargo.lots.length) return false;
    const carriers = new Set<string>();
    for (const lot of cargo.lots) {
      if (!object(lot) || !map.cargoV241.sourceNodes.some((_id, index) => lot.id === `portage-lot-${index + 1}`) ||
        !["waiting", "carried", "returned", "lost"].includes(String(lot.phase)) || !validWarAssaultPositionV238(map, lot.position) ||
        !Number.isInteger(lot.proofProgress) || Number(lot.proofProgress) < 0 || Number(lot.proofProgress) > 2 ||
        (lot.proofProgress === 2 ? !Number.isSafeInteger(lot.checkedAtElapsed) || Number(lot.checkedAtElapsed) < 2 || Number(lot.checkedAtElapsed) > elapsed : lot.checkedAtElapsed !== null)) return false;
      const carrier = lot.carrierTeamId, returned = lot.returnedByTeamId, lost = lot.lostWithTeamId;
      for (const id of [carrier, returned, lost]) if (id !== null && (typeof id !== "string" || !state.teams.some(team => team.id === id && team.unitId === "W3-U19"))) return false;
      if (lot.phase === "carried") {
        if (typeof carrier !== "string" || returned !== null || lost !== null || carriers.has(carrier)) return false;
        carriers.add(carrier);
        const actor = arena?.actors.find(item => item.teamId === carrier && item.side === "ally" && item.hp > 0) ??
          state.strandedFormationsV238?.find(item => item.layoutId === map.id && item.actor.teamId === carrier)?.actor;
        if (!actor || !same(actor.assaultPositionV238, lot.position) || actor.assaultCloak?.active || arena?.mapV238?.work[carrier] ||
          arena?.supportV237?.medicalOrders[carrier] || arena?.supportV237?.rescueOrders[carrier]) return false;
      } else if (carrier !== null) return false;
      if (lot.phase === "waiting" && (returned !== null || lost !== null) || lot.phase === "lost" && (typeof lost !== "string" || returned !== null) ||
        lot.phase === "returned" && (typeof returned !== "string" || lost !== null)) return false;
      if (lot.phase === "returned") {
        const point = warAssaultPointV238(map, lot.position as WarAssaultPositionV238), exit = map.nodes.find(node => node.id === "entry")!;
        if (Math.hypot(point.x - exit.x, point.height - exit.height) > 3) return false;
        // Prior receipts from a saved site belong to its earlier sortie.
        const old = state.strandedAssaultSitesV238?.find(site => site.layoutId === map.id && site.territoryId === state.active?.targetId)?.cargoV241?.lots.find(item => item.id === lot.id);
        if (arena && !arena.extractedIds?.includes(String(returned)) && !same(lot, old)) return false;
      }
    }
  }
  if (arena && cargo) {
    const heavyByEdge = new Map<string, number>();
    for (const actor of arena.actors.filter(actor => actor.hp > 0)) {
      const position = actor.assaultPositionV238, path = map.edges.find(edge => edge.id === position?.edgeId);
      if (!position || !path || position.offset <= .001 || position.offset >= warAssaultEdgeLengthV238(map, path) - .001) continue;
      const sourcePc = rules.units.find(unit => unit.id === actor.unitId)?.commandPoints ?? 99;
      const loaded = cargo.lots.some(lot => lot.phase === "carried" && lot.carrierTeamId === actor.teamId);
      if (loaded && sourcePc + 2 > path.maxPc) return false;
      if (path.exclusiveHeavyV241 && (loaded || sourcePc > 3)) {
        const count = (heavyByEdge.get(path.id) ?? 0) + 1; heavyByEdge.set(path.id, count); if (count > 1) return false;
      }
    }
  }
  const gate = field.interdictV241;
  if (!map.interdictV241) return gate === undefined;
  if (!object(gate) || !Object.hasOwn(gate, "observed") || !Object.hasOwn(gate, "closedAtElapsed")) return false;
  if (gate.observed !== null) {
    if (!object(gate.observed) || typeof gate.observed.rivalId !== "string" || !/^rival-[1-9][0-9]*$/.test(gate.observed.rivalId) ||
      typeof gate.observed.observerTeamId !== "string" || !state.teams.some(team => team.id === gate.observed!.observerTeamId) ||
      !Number.isSafeInteger(gate.observed.elapsed) || Number(gate.observed.elapsed) < Number(gate.observed.rivalId.slice(6)) || Number(gate.observed.elapsed) > elapsed ||
      arena?.mapV238?.scenarioId === "CW120-A-OR-002" && (!arena.launched.includes(gate.observed.observerTeamId) || !arena.spawnedWaves?.length)) return false;
  }
  const closed = map.interdictV241.gatePosts.every(id => field.posts.some(post => post.id === id && post.done));
  if (closed ? !Number.isSafeInteger(gate.closedAtElapsed) || Number(gate.closedAtElapsed) < map.interdictV241.opensAt + map.posts.find(post => post.id === "secondary-gate")!.work || Number(gate.closedAtElapsed) > elapsed : gate.closedAtElapsed !== null) return false;
  return !(arena?.mapV238?.scenarioId !== "CW120-A-OR-019" && field.posts.some(post => post.progress > 0) && gate.observed === null);
}
export function warAssaultLogisticsRescueMonotoneV241(field: WarAssaultMapStateV238, site: WarAssaultStrandedSiteV238): boolean {
  if (site.cargoV241 && (!field.cargoV241 || site.cargoV241.lots.some(old => {
    const now = field.cargoV241!.lots.find(lot => lot.id === old.id);
    return !now || now.proofProgress < old.proofProgress || old.checkedAtElapsed !== null && now.checkedAtElapsed !== old.checkedAtElapsed ||
      (old.phase === "returned" || old.phase === "lost") && !same(now, old);
  }))) return false;
  if (site.interdictV241 && (!field.interdictV241 || site.interdictV241.observed && !same(field.interdictV241.observed, site.interdictV241.observed) ||
    site.interdictV241.closedAtElapsed !== null && field.interdictV241.closedAtElapsed !== site.interdictV241.closedAtElapsed)) return false;
  return true;
}
