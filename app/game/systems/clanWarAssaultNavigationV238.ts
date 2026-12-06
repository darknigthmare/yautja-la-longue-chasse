import { warAssaultDiversionIntentV243 } from "./clanWarAssaultDiversionV243";
import { warAssaultCarriedCargoV241 } from "./clanWarAssaultLogisticsV241";
import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115 } from "./clanWarOperationsV115";
import type { WarAssaultContactPolicyV236 } from "./clanWarAssaultContactV141";
import { warAssaultActorMaxHpV237 } from "./clanWarAssaultReadinessV237";
import { warAssaultActorPointV238, warAssaultDistanceV238, warAssaultEdgeLengthV238, warAssaultEdgeOpenV238, warAssaultEdgeBlockedV239,
  warAssaultLayoutV238, warAssaultLineOfSightV238, warAssaultNodePositionV238, warAssaultPointV238, warAssaultTargetableV238, warAssaultVisibleV238,
  type WarAssaultLayoutV238, type WarAssaultMapStateV238, type WarAssaultPositionV238,
} from "./clanWarAssaultMapsV238";

export interface WarAssaultRouteLegV238 { edgeId: string; from: number; to: number }
export interface WarAssaultRouteV238 { legs: WarAssaultRouteLegV238[]; cost: number }
/** Time-weighted graph search. It never substitutes horizontal distance for
 * a ramp, crosses a closed gate or admits an oversized source formation. */
export function warAssaultRouteV238(mapState: WarAssaultMapStateV238, actor: WarMissionActorV115,
  goal: WarAssaultPositionV238, rules: WarRulesV6): WarAssaultRouteV238 | null {
  const map = warAssaultLayoutV238(mapState.layoutId)!, start = actor.assaultPositionV238;
  if (!start) return null;
  const first = map.edges.find(edge => edge.id === start.edgeId)!, last = map.edges.find(edge => edge.id === goal.edgeId)!;
  if(!first||!last)return null;
  const firstLength=warAssaultEdgeLengthV238(map,first),lastLength=warAssaultEdgeLengthV238(map,last);
  const firstOpen=warAssaultEdgeOpenV238(mapState,first,actor,rules),lastOpen=warAssaultEdgeOpenV238(mapState,last,actor,rules);
  // Closing a grid blocks crossing its centre, not withdrawing from a
  // corridor already occupied on either side. Keep the actual position and
  // permit approach/egress on that same side; the one window stays consumed.
  // The flooded or rubble-filled centre of the salt channel uses the same
  // rule, keeping stranded bodies reachable from their actual bank.
  const closedGridSide = (path: typeof first, offset: number) => (path.crossingGateV242 && mapState.crossingV242?.closedAtElapsed != null || path.salinePassageV243 && warAssaultEdgeBlockedV239(mapState, path))
    ? offset <= warAssaultEdgeLengthV238(map, path) / 2 ? path.from : path.to : null;
  const firstSide = closedGridSide(first, start.offset), lastSide = closedGridSide(last, goal.offset);
  const direct = first.id === last.id && (firstOpen||Math.abs(goal.offset-start.offset)<.00001||firstSide !== null && firstSide === lastSide)
    ? { legs: [{ edgeId: first.id, from: start.offset, to: goal.offset }], cost: Math.abs(goal.offset - start.offset) / first.speed } : null;
  const frontier = new Map<string, WarAssaultRouteV238>(), visited = new Set<string>();
  // An endpoint belongs to the junction, even if its canonical edge is gated
  // or too narrow. Reaching that same node via another edge crosses no gate.
  if(firstOpen||start.offset<.00001||firstSide === first.from)frontier.set(first.from, { legs: [{ edgeId: first.id, from: start.offset, to: 0 }], cost: start.offset / first.speed });
  if(firstOpen||Math.abs(start.offset-firstLength)<.00001||firstSide === first.to)frontier.set(first.to, { legs: [{ edgeId: first.id, from: start.offset, to: firstLength }], cost: (firstLength - start.offset) / first.speed });
  let best: WarAssaultRouteV238 | null = direct;
  while (frontier.size) {
    const [at, route] = [...frontier].sort((a, b) => a[1].cost - b[1].cost || a[0].localeCompare(b[0]))[0];
    frontier.delete(at); if (visited.has(at)) continue; visited.add(at);
    if ((at === last.from || at === last.to)&&(lastOpen||Math.abs(goal.offset-(at===last.from?0:lastLength))<.00001||lastSide === at)) {
      const offset = at === last.from ? 0 : warAssaultEdgeLengthV238(map, last);
      const candidate = { legs: [...route.legs, { edgeId: last.id, from: offset, to: goal.offset }], cost: route.cost + Math.abs(goal.offset - offset) / last.speed };
      if (!best || candidate.cost < best.cost) best = candidate;
    }
    for (const edge of map.edges.filter(edge => (edge.from === at || edge.to === at) && warAssaultEdgeOpenV238(mapState, edge, actor, rules))) {
      const next = edge.from === at ? edge.to : edge.from;
      if (visited.has(next)) continue;
      const length = warAssaultEdgeLengthV238(map, edge), from = edge.from === at ? 0 : length, to = edge.from === at ? length : 0;
      const cost = route.cost + length / edge.speed;
      if (!frontier.has(next) || cost < frontier.get(next)!.cost)
        frontier.set(next, { legs: [...route.legs, { edgeId: edge.id, from, to }], cost });
    }
  }
  return best ? { ...best, legs: best.legs.filter(leg => Math.abs(leg.to - leg.from) > .00001) } : null;
}
function goalFor(arena: WarAssaultV115, actor: WarMissionActorV115, rules: WarRulesV6) {
  const state = arena.mapV238!, map = warAssaultLayoutV238(state.layoutId)!, id = actor.teamId;
  const current = actor.assaultPositionV238!;
  if (state.liaisonV242?.garrisonId === actor.id)
    return { goal: current, shoot: true, speed: 0, label: "Guet local autonome · défense selon les contacts visibles" };
  if (actor.side === "ally" && id) {
    if (state.isolatedTeamIds.includes(id)) return { goal: current, shoot: !arena.supportV237?.rescueOrders[id], speed: 1, label: "Formation isolée · rendez-vous requis" };
    if (state.work[id]) return { goal: current, shoot: false, speed: 1, label: "Intervention sur le poste" };
    if (arena.supportV237?.medicalOrders[id]) return { goal: current, shoot: false, speed: 1, label: "Stabilisation" };
    const patient = arena.supportV237?.patients.find(item => item.id === arena.supportV237?.rescueOrders[id]);
    if (patient?.phase === "carried") return { goal: warAssaultNodePositionV238(map, "entry"), shoot: false, speed: .6, label: "Portage vers la sortie" };
    if (patient?.phase === "waiting" && patient.positionV238) {
      const point = warAssaultPointV238(map, patient.positionV238);
      const patientPosition={...actor,id:patient.id,x:point.x,assaultPositionV238:patient.positionV238};
      const near = warAssaultDistanceV238(actor,patientPosition,map.id)<=3&&warAssaultLineOfSightV238(arena,actor,patientPosition);
      return { goal: near ? current : patient.positionV238, shoot: false, speed: 1, label: "Rejoindre le blessé" };
    }
    if (warAssaultCarriedCargoV241(arena, id)) {
      const retreating = arena.supportV237?.retreatRequestedAtTick != null || arena.tacticsV236?.orders[id]?.kind === "retreat";
      const ordered = state.orders[id], held = arena.tacticsV236?.orders[id]?.kind === "hold";
      return { goal: retreating ? warAssaultNodePositionV238(map, "entry") : held ? current : ordered ? warAssaultNodePositionV238(map, ordered.nodeId) : current,
        shoot: false, speed: .6, label: retreating ? "Charge transportée vers le goulet" : "Portage matériel · tirs suspendus" };
    }
    if (arena.supportV237?.retreatRequestedAtTick != null || arena.tacticsV236?.orders[id]?.kind === "retreat")
      return { goal: warAssaultNodePositionV238(map, "entry"), shoot: false, speed: 1, label: "Retour par les passages praticables" };
    if (arena.tacticsV236?.orders[id]?.kind === "hold") return { goal: current, shoot: true, speed: 1, label: "Tenir la position" };
    const ordered = state.orders[id];
    if (ordered?.cargoIdV241) {
      const lot = state.cargoV241?.lots.find(item => item.id === ordered.cargoIdV241);
      return { goal: lot?.phase === "waiting" ? lot.position : current, shoot: false, speed: 1, label: "Rejoindre la charge conservée" };
    }
    if (ordered) {
      const goal = warAssaultNodePositionV238(map, ordered.nodeId), point = warAssaultPointV238(map, goal);
      const reached = warAssaultDistanceV238(actor, { x: point.x, assaultPositionV238: goal }, map.id) <= .3;
      return { goal, shoot: reached, speed: 1, label: reached ? "Position occupée" : "Progression vers " + map.nodes.find(node => node.id === ordered.nodeId)!.name };
    }
    return { goal: warAssaultNodePositionV238(map, "rival"), shoot: true, speed: 1, label: "Pousser par le passage praticable" };
  }
  const visible = arena.actors.filter(other => other.side !== actor.side && other.hp > 0 && warAssaultVisibleV238(arena, actor, other, rules))
    .sort((a, b) => warAssaultDistanceV238(actor, a, map.id) - warAssaultDistanceV238(actor, b, map.id) || a.id.localeCompare(b.id));
  const nearest = visible[0];
  if (nearest && actor.hp <= warAssaultActorMaxHpV237(actor, rules) * .3) {
    const cover = map.nodes.filter(node => node.integrity > 0 && node.x >= actor.x && (arena.tacticsV236?.covers.find(item => item.id === node.id)?.integrity ?? 0) > 0)
      .sort((a, b) => Math.hypot(a.x - actor.x, a.height - warAssaultActorPointV238(actor, map.id).height) - Math.hypot(b.x - actor.x, b.height - warAssaultActorPointV238(actor, map.id).height))[0];
    if (cover) return { goal: warAssaultNodePositionV238(map, cover.id), shoot: false, speed: .85, label: "Repli adverse vers un couvert réel" };
  }
  if (nearest) return { goal: nearest.assaultPositionV238!, shoot: true, speed: 1, label: "Réaction au contact visible" };
  const diversion = warAssaultDiversionIntentV243(arena, actor); if (diversion) return diversion;
  const post = map.posts.find(item => !state.posts.find(saved => saved.id === item.id)?.done);
  const defend = post && Number(actor.id.replace(/\D/g, "")) % 2 === 0;
  return { goal: warAssaultNodePositionV238(map, defend ? post!.nodeId : "entry"), shoot: true, speed: 1,
    label: defend ? "Garde du poste militaire" : "Progression vers la brèche alliée" };
}
function advance(arena: WarAssaultV115, map: WarAssaultLayoutV238, movers: readonly { actor: WarMissionActorV115; speed: number }[],
  routes: Map<string, WarAssaultRouteV238 | null>, rules: WarRulesV6) {
  const plans = new Map<string, { leg: WarAssaultRouteLegV238; to: number }>();
  const alive = arena.actors.filter(actor => actor.hp > 0);
  const heavy = (actor: WarMissionActorV115) => !!warAssaultCarriedCargoV241(arena, actor.teamId) || (rules.units.find(unit => unit.id === actor.unitId)?.commandPoints ?? 0) > 3;
  const heavyClaims = new Map<string, string>();
  for (const actor of alive) {
    const position = actor.assaultPositionV238!, path = map.edges.find(edge => edge.id === position.edgeId)!;
    if (path.exclusiveHeavyV241 && heavy(actor) && position.offset > .001 && position.offset < warAssaultEdgeLengthV238(map, path) - .001) heavyClaims.set(path.id, actor.id);
  }
  // Two allied branches may reach a merge within the formation clearance at
  // the same time. Give one branch priority and make the other physically
  // yield on its own edge. This spends normal movement, preserves all actors
  // and never permits opposing formations to cross through one another.
  const incoming = new Map<string, { actor: WarMissionActorV115; speed: number; leg: WarAssaultRouteLegV238; distance: number }[]>();
  for (const mover of movers) {
    const legs = routes.get(mover.actor.id)?.legs; if (!legs || legs.length < 2) continue;
    const leg = legs[0], path = map.edges.find(edge => edge.id === leg.edgeId)!, length = warAssaultEdgeLengthV238(map, path);
    const nodeId = leg.to < .00001 ? path.from : Math.abs(leg.to - length) < .00001 ? path.to : null;
    const distance = Math.abs(leg.to - leg.from); if (!nodeId || distance > 1.6) continue;
    const key = `${mover.actor.side}:${nodeId}:${legs[1].edgeId}`;
    incoming.set(key, [...(incoming.get(key) ?? []), { ...mover, leg, distance }]);
  }
  const yielding = new Map<string, { leg: WarAssaultRouteLegV238; to: number }>();
  for (const group of incoming.values()) {
    const fronts = [...group].sort((a, b) => a.distance - b.distance || a.actor.id.localeCompare(b.actor.id))
      .filter((item, index, list) => list.findIndex(other => other.leg.edgeId === item.leg.edgeId) === index);
    if (fronts.length < 2 || fronts[0].actor.side !== "ally") continue;
    for (const priority of fronts) {
      const candidates = new Map<string, { leg: WarAssaultRouteLegV238; to: number }>(); let possible = true;
      for (const other of fronts.filter(item => item !== priority)) {
        const path = map.edges.find(edge => edge.id === other.leg.edgeId)!, direction = -Math.sign(other.leg.to - other.leg.from), endOffset = other.leg.to;
        // A four-group return may have two queues at the same junction. Move
        // the needed tail with its front, never compress it into another unit.
        const queue = alive.filter(actor => actor.side === other.actor.side && actor.assaultPositionV238?.edgeId === path.id)
          .map(actor => ({ actor, distance: Math.abs(actor.assaultPositionV238!.offset - endOffset) }))
          .filter(item => item.distance >= other.distance - .00001).sort((a, b) => a.distance - b.distance || a.actor.id.localeCompare(b.actor.id));
        let clearance = 1.6;
        for (const queued of queue) {
          if (queued.distance >= clearance - .00001) break;
          const mover = movers.find(item => item.actor.id === queued.actor.id), legs = routes.get(queued.actor.id)?.legs;
          const distance = clearance - queued.distance, to = endOffset + direction * clearance;
          if (!mover || !legs || legs[0]?.edgeId !== path.id || legs[0].to !== endOffset ||
            legs[1]?.edgeId !== routes.get(other.actor.id)?.legs[1]?.edgeId || distance > mover.speed * path.speed + .00001 ||
            to < 0 || to > warAssaultEdgeLengthV238(map, path)) { possible = false; break; }
          candidates.set(queued.actor.id, { leg: { ...legs[0], to }, to }); clearance += .75;
        }
        if (!possible) break;
      }
      if (possible) for (const [id, plan] of candidates) {
        const start = warAssaultPointV238(map, { edgeId: plan.leg.edgeId, offset: plan.leg.from }), end = warAssaultPointV238(map, { edgeId: plan.leg.edgeId, offset: plan.to });
        const distance = Math.hypot(end.x - start.x, end.height - start.height); if (distance < .00001) continue;
        if (alive.some(actor => {
          if (actor.id === id) return false;
          const moving = candidates.get(actor.id), point = moving ? warAssaultPointV238(map, { edgeId: moving.leg.edgeId, offset: moving.to }) : warAssaultActorPointV238(actor, map.id);
          const ux = (end.x - start.x) / distance, uy = (end.height - start.height) / distance, ahead = (point.x - start.x) * ux + (point.height - start.height) * uy;
          return ahead > .001 && ahead < distance + .75 - .00001 && Math.abs((point.x - start.x) * uy - (point.height - start.height) * ux) < .7;
        })) { possible = false; break; }
      }
      if (possible) { for (const [id, plan] of candidates) yielding.set(id, plan); break; }
    }
  }
  for (const { actor, speed } of [...movers].sort((a, b) => a.actor.id.localeCompare(b.actor.id))) {
    if (yielding.has(actor.id)) { plans.set(actor.id, yielding.get(actor.id)!); continue; }
    const leg = routes.get(actor.id)?.legs[0]; if (!leg) continue;
    const path = map.edges.find(edge => edge.id === leg.edgeId)!, direction = Math.sign(leg.to - leg.from);
    if (path.exclusiveHeavyV241 && heavy(actor)) {
      const owner = heavyClaims.get(path.id);
      if (owner && owner !== actor.id) continue;
      heavyClaims.set(path.id, actor.id);
    }
    let distance = Math.min(Math.abs(leg.to - leg.from), speed * path.speed);
    const start = warAssaultPointV238(map, { edgeId: leg.edgeId, offset: leg.from });
    const end = warAssaultPointV238(map, { edgeId: leg.edgeId, offset: leg.from + direction * distance });
    const length = Math.hypot(end.x - start.x, end.height - start.height);
    if (!length) continue;
    const ux = (end.x - start.x) / length, uy = (end.height - start.height) / length;
    for (const other of alive) {
      if (other.id === actor.id) continue;
      const yieldPlan = yielding.get(other.id);
      const point = yieldPlan ? warAssaultPointV238(map, { edgeId: yieldPlan.leg.edgeId, offset: yieldPlan.to }) : warAssaultActorPointV238(other, map.id), ahead = (point.x - start.x) * ux + (point.height - start.height) * uy;
      const perpendicular = Math.abs((point.x - start.x) * uy - (point.height - start.height) * ux);
      if (ahead > .001 && ahead <= distance + .75 && perpendicular < .7) distance = Math.max(0, Math.min(distance, ahead - .75));
    }
    plans.set(actor.id, { leg, to: leg.from + direction * distance });
  }
  const values = [...plans.entries()];
  for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) {
    const a = values[i][1], b = values[j][1]; if (a.leg.edgeId !== b.leg.edgeId) continue;
    const left = a.leg.from <= b.leg.from ? a : b, right = left === a ? b : a;
    const first = Math.max(0, left.to - left.leg.from), second = Math.max(0, right.leg.from - right.to);
    const available = Math.max(0, right.leg.from - left.leg.from - .75);
    if (first + second > available + 1e-8 && first + second > 0) {
      const factor = available / (first + second);
      // Only clip travel CLOSING this gap. A leader leaving the gap must not
      // lose its forward motion because its follower reached the clearance.
      if (first > 0) left.to = left.leg.from + first * factor;
      if (second > 0) right.to = right.leg.from - second * factor;
    }
  }
  const result = new Map<string, { x: number; assaultPositionV238: WarAssaultPositionV238 }>();
  const occupied = alive.filter(actor => !plans.has(actor.id)).map(actor => warAssaultActorPointV238(actor, map.id));
  for (const [id, plan] of values.sort((a, b) => Number(yielding.has(b[0])) - Number(yielding.has(a[0])) || a[0].localeCompare(b[0]))) {
    let offset = plan.to;
    let point = warAssaultPointV238(map, { edgeId: plan.leg.edgeId, offset });
    const direction = Math.sign(offset - plan.leg.from);
    while (direction && Math.abs(offset - plan.leg.from) > .001 && occupied.some(other => Math.hypot(other.x - point.x, other.height - point.height) < .7)) {
      offset -= direction * Math.min(.25, Math.abs(offset - plan.leg.from));
      point = warAssaultPointV238(map, { edgeId: plan.leg.edgeId, offset });
    }
    occupied.push(point); result.set(id, { x: point.x, assaultPositionV238: { edgeId: plan.leg.edgeId, offset } });
  }
  return result;
}
export function prepareWarAssaultNavigationV238(arena: WarAssaultV115, rules: WarRulesV6, tick: number, terrain: WarAssaultContactPolicyV236): WarAssaultContactPolicyV236 {
  const mapState = arena.mapV238!, map = warAssaultLayoutV238(mapState.layoutId)!;
  const goals = new Map(arena.actors.filter(actor => actor.hp > 0).map(actor => [actor.id, goalFor(arena, actor, rules)]));
  const routes = new Map(arena.actors.filter(actor => actor.hp > 0).map(actor => [actor.id, warAssaultRouteV238(mapState, actor, goals.get(actor.id)!.goal, rules)]));
  return {
    ...terrain,
    distanceFor: (a, b) => warAssaultDistanceV238(a, b, map.id),
    canTarget: (a, b) => warAssaultTargetableV238(arena, a, b, rules),
    moveActors: (_actors, movers) => advance(arena, map, movers, routes, rules),
    intentFor(actor) {
      const goal = goals.get(actor.id)!, route = routes.get(actor.id);
      const id = actor.teamId, tactics = arena.tacticsV236!;
      const stopped = !!id && (tactics.lockedUntil[id] ?? -1) >= tick || (tactics.snares[actor.id]?.until ?? -1) >= tick;
      const cooling = !!id && ((tactics.recoveringUntil[id] ?? -1) >= tick || (mapState.shotUntil[id] ?? -1) >= tick);
      const slowed=actor.side==="rival"&&arena.actors.some(guard=>guard.side==="ally"&&guard.hp>0&&guard.teamId&&!guard.assaultCloak?.active&&
        (tactics.lockedUntil[guard.teamId]??-1)>=tick&&actor.x>=guard.x&&warAssaultDistanceV238(actor,guard,map.id)<=9&&warAssaultLineOfSightV238(arena,actor,guard));
      const target = warAssaultPointV238(map, goal.goal);
      return { targetX: target.x, moving: !stopped && !!route?.legs.length, shoot: !cooling && goal.shoot, speedScale: goal.speed*(slowed?.35:1) };
    },
    canStrikeBase(actor) {
      // The scripted military devices are separate objectives. A hidden
      // generic enemy-base counter cannot close one of these contracts.
      if (actor.side === "ally") return false;
      const end = map.nodes.find(node => node.id === "entry")!, point = warAssaultActorPointV238(actor, map.id);
      return Math.hypot(point.x - end.x, point.height - end.height) < .25 && terrain.canStrikeBase(actor);
    },
  };
}
export function warAssaultNavigationStatusV238(arena: WarAssaultV115, actor: WarMissionActorV115, rules: WarRulesV6): string {
  if (!arena.mapV238) return "";
  const target = goalFor(arena, actor, rules), route = warAssaultRouteV238(arena.mapV238, actor, target.goal, rules);
  if (!route) return "Aucun passage praticable pour ce gabarit ou ces verrous";
  return target.label + (route.legs.length ? ` · ${Math.ceil(route.cost)} unités de trajet pondéré` : "");
}
