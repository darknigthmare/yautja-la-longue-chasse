import type { WarRulesV6, WarTeamStateV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115, WarOperationsUpdateV115, WarPlayableMissionV115 } from "./clanWarOperationsV115";
import { warAssaultCanSeeActorV141, type WarAssaultContactPolicyV236 } from "./clanWarAssaultContactV141";
import { warAssaultActorDamageV237 } from "./clanWarAssaultReadinessV237";
import { commandWarAssaultMapOrderV238 } from "./clanWarAssaultMissionsV238";
import { warAssaultNavigationStatusV238 } from "./clanWarAssaultNavigationV238";
import { warAssaultLayoutV238, warAssaultActorPointV238, warAssaultDistanceV238, warAssaultTargetableV238,
  type WarAssaultLayoutIdV238 } from "./clanWarAssaultMapsV238";

/** Authored exercise geometry, pinned to the supplied territory. These are
 * battle positions, not extra canonical territories or sources of income. */
export interface WarAssaultPositionV236 {
  id: string; name: string; x: number; radius: number; integrity: number; kind: "cover" | "passage"; height?: number;
}
export type WarAssaultOrderKindV236 = "position" | "hold" | "push" | "retreat";
export interface WarAssaultOrderV236 { kind: WarAssaultOrderKindV236; targetX: number; positionId?: string; issuedAtTick: number }
export type WarAssaultSkillV236 = "lock" | "rupture" | "net";
export interface WarAssaultTacticsV236 {
  version: 236; territoryId: string;
  layoutIdV238?: WarAssaultLayoutIdV238;
  covers: { id: string; integrity: number }[];
  orders: Record<string, WarAssaultOrderV236>;
  skillUses: Record<string, { kind: WarAssaultSkillV236; issuedAtTick: number }>;
  lockedUntil: Record<string, number>;
  recoveringUntil: Record<string, number>;
  snares: Record<string, { sourceTeamId: string; until: number }>;
  reachedPositionIds: string[];
}
export interface WarAssaultTerrainEventV236 {
  kind: "cover-hit" | "cover-break" | "brace-hit" | "rupture" | "net" | "lock";
  actorId: string; targetId?: string; positionId?: string; amount?: number;
}
export interface WarAssaultIntentV236 {
  kind: "advance" | "cover" | "withdraw" | "press";
  label: string; targetX: number; positionId?: string; shoot: boolean;
}
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const sourceUnit = (rules: WarRulesV6, id: string) => rules.units.find(unit => unit.id === id);
const rangeFor = (rules: WarRulesV6, id: string) => clamp((sourceUnit(rules, id)?.range ?? 1) * 2 + 3, 5, 22);
const damageFor = (rules: WarRulesV6, id: string) => clamp(Math.ceil((sourceUnit(rules, id)?.attack ?? 3) / 3), 2, 15);
const reject = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: false, message });
const accepted = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: true, message });
const dictionary = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);

export function warAssaultPositionsV236(territoryId: string, rules: WarRulesV6, layoutId?: string): WarAssaultPositionV236[] {
  const territory = rules.territories.find(item => item.id === territoryId);
  if (!territory) return [];
  const map = warAssaultLayoutV238(layoutId);
  if (map) return map.nodes.filter(node => node.integrity > 0).map(node => ({ ...node, kind: node.kind === "passage" ? "passage" : "cover" }));
  const shift = (territory.column + territory.row) % 5 - 2;
  const durability = clamp(8 + Math.floor(territory.terrainDefense / 3), 8, 18);
  return [
    { id: "approach", name: "Abri d’approche", x: 25 + shift, radius: 4, integrity: durability, kind: "cover" },
    { id: "threshold", name: "Seuil central", x: 50 + shift, radius: 4, integrity: durability + 2, kind: "passage" },
    { id: "redoubt", name: "Redoute avancée", x: 75 + shift, radius: 4, integrity: durability, kind: "cover" },
  ];
}

export function createWarAssaultTacticsV236(territoryId: string, rules: WarRulesV6, layoutIdV238?: WarAssaultLayoutIdV238): WarAssaultTacticsV236 {
  return { version: 236, territoryId, ...(layoutIdV238 ? {layoutIdV238} : {}), covers: warAssaultPositionsV236(territoryId, rules, layoutIdV238).map(({ id, integrity }) => ({ id, integrity })),
    orders: {}, skillUses: {}, lockedUntil: {}, recoveringUntil: {}, snares: {}, reachedPositionIds: [] };
}

export function warAssaultCoverV236(actor: WarMissionActorV115, tactics: WarAssaultTacticsV236, rules: WarRulesV6) {
  return warAssaultPositionsV236(tactics.territoryId, rules, tactics.layoutIdV238).filter(position => warAssaultPositionDistanceV238(actor,position,tactics.layoutIdV238) <= position.radius &&
    (tactics.covers.find(cover => cover.id === position.id)?.integrity ?? 0) > 0)
    .sort((a, b) => warAssaultPositionDistanceV238(actor,a,tactics.layoutIdV238) - warAssaultPositionDistanceV238(actor,b,tactics.layoutIdV238) || a.id.localeCompare(b.id))[0] ?? null;
}
export function warAssaultPositionDistanceV238(actor: WarMissionActorV115, position: WarAssaultPositionV236, layoutId?: string): number {
  const point=warAssaultActorPointV238(actor,layoutId);
  return Math.hypot(point.x-position.x,point.height-(position.height??0));
}

export function warAssaultOrderLabelV236(order: WarAssaultOrderV236 | undefined, rules: WarRulesV6, territoryId: string): string {
  if (!order || order.kind === "push") return "Pousser vers le bastion";
  if (order.kind === "retreat") return "Repli continu vers l’extraction";
  if (order.kind === "hold") return `Tenir la position ${Math.round(order.targetX)}`;
  return `Occuper ${warAssaultPositionsV236(territoryId, rules).find(position => position.id === order.positionId)?.name ?? "la position"}`;
}

export function warAssaultOrderCostV236(kind: WarAssaultOrderKindV236) { return kind === "retreat" ? 8 : 4; }

export function warAssaultOrderStatusV236(actor: WarMissionActorV115, arena: WarAssaultV115, rules: WarRulesV6, tick: number) {
  if(arena.mapV238)return warAssaultNavigationStatusV238(arena,actor,rules);
  const tactics = arena.tacticsV236;
  if (!tactics) return "Progression automatique";
  const order = actor.teamId ? tactics.orders[actor.teamId] : undefined;
  if (actor.teamId && (tactics.recoveringUntil[actor.teamId] ?? -1) > tick)
    return `Refroidissement · ${tactics.recoveringUntil[actor.teamId] - tick} échange(s) sans tirer`;
  if (actor.teamId && (tactics.lockedUntil[actor.teamId] ?? -1) > tick)
    return `Seuil verrouillé · ${tactics.lockedUntil[actor.teamId] - tick} échange(s)`;
  const position = order?.kind === "position" ? warAssaultPositionsV236(tactics.territoryId, rules).find(item => item.id === order.positionId) : undefined;
  if (position && Math.abs(actor.x - position.x) <= position.radius) {
    const cover = tactics.covers.find(item => item.id === position.id)!;
    return cover.integrity > 0 ? `Position tenue · couvert ${cover.integrity}/${position.integrity}` : "Position tenue · couvert détruit, réorientez la formation";
  }
  if (order?.kind === "retreat" && actor.x <= 18) return "Zone d’extraction atteinte · extraction disponible";
  const targetX = order?.targetX ?? 94, direction = Math.sign(targetX - actor.x);
  const obstacle = arena.actors.filter(other => other.id !== actor.id && other.hp > 0 && (other.x - actor.x) * direction > 0 && Math.abs(other.x - actor.x) <= 1.6)
    .sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x))[0];
  if (obstacle) return obstacle.side === actor.side ? "Passage occupé par une formation alliée ; réorientez l’arrière" : "Progression bloquée par le contact adverse";
  return warAssaultOrderLabelV236(order, rules, tactics.territoryId);
}

export function commandWarAssaultOrderV236(state: WarOperationsStateV115, teamId: string,
  kind: WarAssaultOrderKindV236, rules: WarRulesV6, positionId?: string): WarOperationsUpdateV115 {
  if(state.active?.assault?.mapV238)return commandWarAssaultMapOrderV238(state,teamId,kind,rules,positionId);
  const mission = state.active, arena = mission?.assault, tactics = arena?.tacticsV236;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !tactics)
    return reject(state, "Les positions tactiques équipent les nouveaux mandats d’assaut.");
  if (!["position", "hold", "push", "retreat"].includes(kind) || !mission.teamIds.includes(teamId))
    return reject(state, "Ordre ou formation hors de ce mandat.");
  const actor = arena.actors.find(item => item.side === "ally" && item.teamId === teamId && item.hp > 0);
  if (!actor) return reject(state, "Déployez cette formation avant de lui attribuer une position.");
  if(arena.supportV237&&(arena.supportV237.rescueOrders[teamId]||arena.supportV237.medicalOrders[teamId]||arena.supportV237.retreatRequestedAtTick!==null))
    return reject(state,"Interrompez la prise en charge avant de changer de position ; le repli général reste prioritaire.");
  const position = warAssaultPositionsV236(mission.targetId, rules).find(item => item.id === positionId);
  if (kind === "position" && !position) return reject(state, "Cette position ne fait pas partie du front.");
  const targetX = kind === "position" ? position!.x : kind === "hold" ? actor.x : kind === "retreat" ? 12 : 94;
  const previous = tactics.orders[teamId];
  if ((previous?.kind === kind && Math.abs(previous.targetX - targetX) < .05) || (!previous && kind === "push"))
    return reject(state, "La formation exécute déjà cet ordre ; aucun AP supplémentaire n’est dépensé.");
  if (kind === "retreat" && actor.x <= 18) return reject(state, "La formation est déjà dans la zone d’extraction.");
  const cost = warAssaultOrderCostV236(kind);
  if (arena.ap < cost) return reject(state, `Cette réorientation exige ${cost} AP.`);
  const order: WarAssaultOrderV236 = { kind, targetX, issuedAtTick: mission.tick,
    ...(kind === "position" ? { positionId } : {}) };
  return accepted({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - cost,
    tacticsV236: { ...tactics, orders: { ...tactics.orders, [teamId]: order } } } } },
    `${warAssaultOrderLabelV236(order, rules, mission.targetId)} · ${cost} AP. Déplacement réel, arrêté par les formations sur le passage.`);
}

/** The rival reacts only to a living, perceived opponent. It neither heals
 * while withdrawing nor creates a hidden formation or a free skill use. */
export function warAssaultEnemyIntentV236(actor: WarMissionActorV115, arena: WarAssaultV115, rules: WarRulesV6): WarAssaultIntentV236 {
  const tactics = arena.tacticsV236;
  const defaultIntent: WarAssaultIntentV236 = { kind: "advance", label: "Avance adverse", targetX: 6, shoot: true };
  if (!tactics || actor.side !== "rival") return defaultIntent;
  const enemy = arena.actors.filter(other => other.side !== actor.side && other.hp > 0 && warAssaultCanSeeActorV141(actor, other))
    .sort((a, b) => Math.abs(actor.x - a.x) - Math.abs(actor.x - b.x) || a.id.localeCompare(b.id))[0];
  if (!enemy) return defaultIntent;
  const unit = sourceUnit(rules, actor.unitId), range = rangeFor(rules, actor.unitId), distance = Math.abs(actor.x - enemy.x);
  const maximumHp = actor.assaultSpawnHpV236 ?? clamp(Math.round((unit?.defense ?? 1) / 2) + (unit?.fullMembers ?? 1) * 2, 6, 45);
  const cover = warAssaultCoverV236(actor, tactics, rules);
  if (actor.hp <= maximumHp * .35 && distance <= range + 7) {
    if (cover) return { kind: "cover", label: "Protège sa retraite", targetX: actor.x, positionId: cover.id, shoot: true };
    const rear = warAssaultPositionsV236(tactics.territoryId, rules).find(position => position.x > actor.x + 1 &&
      (tactics.covers.find(item => item.id === position.id)?.integrity ?? 0) > 0);
    return { kind: "withdraw", label: "Repli adverse", targetX: rear?.x ?? 90, positionId: rear?.id, shoot: false };
  }
  if (cover && (unit?.range ?? 1) >= 3 && distance <= range)
    return { kind: "cover", label: "Tient son angle", targetX: actor.x, positionId: cover.id, shoot: true };
  if (enemy.hp <= damageFor(rules, actor.unitId) * 1.5)
    return { kind: "press", label: "Presse la formation affaiblie", targetX: 6, shoot: true };
  if (!cover && (unit?.range ?? 1) >= 3 && distance <= range + 5) {
    const reachable = warAssaultPositionsV236(tactics.territoryId, rules).filter(position =>
      Math.abs(position.x - actor.x) <= 8 && position.x > enemy.x + 1 &&
      (tactics.covers.find(item => item.id === position.id)?.integrity ?? 0) > 0)
      .sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x))[0];
    if (reachable) return { kind: "cover", label: "Gagne un couvert", targetX: reachable.x, positionId: reachable.id, shoot: Math.abs(reachable.x - actor.x) < 1 };
  }
  return defaultIntent;
}

/** Finite cover absorbs actual incoming damage. Close combat bypasses it;
 * one remaining point cannot protect multiple simultaneous shots. */
export function resolveWarAssaultTerrainHitV236(arena: WarAssaultV115, attacker: WarMissionActorV115,
  target: WarMissionActorV115, incoming: number, rules: WarRulesV6, tick: number, breach = false) {
  let tactics = arena.tacticsV236;
  const events: WarAssaultTerrainEventV236[] = [];
  let damage = incoming;
  if (!tactics) return { damage, tactics, events };
  const cover = warAssaultCoverV236(target, tactics, rules);
  if (cover && (breach || ((sourceUnit(rules, attacker.unitId)?.range ?? 1) >= 3 && warAssaultDistanceV238(attacker,target,tactics.layoutIdV238) > 3))) {
    const integrity = tactics.covers.find(item => item.id === cover.id)!.integrity;
    const loss = Math.min(integrity, breach ? 6 : Math.min(2, Math.max(0, damage - 1)));
    if (loss > 0) {
      tactics = { ...tactics, covers: tactics.covers.map(item => item.id === cover.id ? { ...item, integrity: item.integrity - loss } : item) };
      if (!breach) damage -= loss;
      events.push({ kind: integrity === loss ? "cover-break" : breach ? "rupture" : "cover-hit", actorId: attacker.id, targetId: target.id, positionId: cover.id, amount: loss });
    }
  }
  if (target.teamId && !target.assaultCloak?.active && (tactics.lockedUntil[target.teamId] ?? -1) >= tick &&
    attacker.x >= target.x && warAssaultDistanceV238(attacker,target,tactics.layoutIdV238) <= 9 && damage > 1) {
    damage -= 1;
    events.push({ kind: "brace-hit", actorId: attacker.id, targetId: target.id, amount: 1 });
  }
  return { damage, tactics, events };
}

export function prepareWarAssaultTerrainV236(arena: WarAssaultV115, rules: WarRulesV6, tick: number,
  overrideIntent?: (actor:WarMissionActorV115)=>{targetX:number;shoot:boolean;speedScale:number}|null) {
  let tactics = arena.tacticsV236!;
  const positions = warAssaultPositionsV236(tactics.territoryId, rules, tactics.layoutIdV238);
  const passage = positions.find(position => position.kind === "passage")!;
  const events: WarAssaultTerrainEventV236[] = [];
  // Every fighter decides from the same start-of-exchange snapshot. Damage
  // consumes a shared cover budget below, but a cover breaking earlier in
  // stable ID order cannot cancel a rival's already chosen retaliation.
  const rivalIntents = new Map(arena.actors.filter(actor => actor.side === "rival" && actor.hp > 0)
    .map(actor => [actor.id, warAssaultEnemyIntentV236(actor, arena, rules)] as const));
  const policy: WarAssaultContactPolicyV236 = {
    intentFor(actor) {
      const supportIntent=overrideIntent?.(actor);
      const order = actor.teamId ? tactics.orders[actor.teamId] : undefined;
      const enemyIntent = rivalIntents.get(actor.id);
      const locked = !!actor.teamId && (tactics.lockedUntil[actor.teamId] ?? -1) >= tick;
      const snared = (tactics.snares[actor.id]?.until ?? -1) >= tick;
      const position = order?.kind === "position" ? positions.find(item => item.id === order.positionId) : undefined;
      const occupying = !!position && Math.abs(actor.x - position.x) <= position.radius;
      const targetX = locked || snared || (occupying&&!supportIntent) ? actor.x : supportIntent?.targetX ?? enemyIntent?.targetX ?? order?.targetX ?? (actor.side === "ally" ? 94 : 6);
      const direction = Math.sign(targetX - actor.x);
      // The rough threshold taxes the actual segment being crossed, including
      // its entrance. Waiting at a position never incurs fictitious travel.
      const speed = clamp(2 + (sourceUnit(rules, actor.unitId)?.mobility ?? 1) * .25, 2, 5);
      const end = actor.x + direction * Math.min(speed, Math.abs(targetX - actor.x));
      const roughDistance = Math.max(0, Math.min(Math.max(actor.x, end), passage.x + 6) - Math.max(Math.min(actor.x, end), passage.x - 6));
      const terrainScale = 1 - roughDistance / speed * .45;
      const lockedEnemy = arena.actors.some(other => other.hp > 0 && other.side !== actor.side && other.teamId &&
        !other.assaultCloak?.active && warAssaultCanSeeActorV141(actor, other) &&
        (tactics.lockedUntil[other.teamId] ?? -1) >= tick && Math.abs(other.x - actor.x) <= 9 &&
        (other.x - actor.x) * direction > 0);
      const recovering = !!actor.teamId && (tactics.recoveringUntil[actor.teamId] ?? -1) >= tick;
      return { targetX, shoot: !recovering && (supportIntent?.shoot ?? enemyIntent?.shoot ?? (order?.kind !== "retreat" && (!position || occupying))),
        speedScale: (lockedEnemy ? .35 : terrainScale)*(supportIntent?.speedScale??1) };
    },
    damageFor(attacker, target, incoming) {
      const resolved = resolveWarAssaultTerrainHitV236({ ...arena, tacticsV236: tactics }, attacker, target, incoming, rules, tick);
      tactics = resolved.tactics!; events.push(...resolved.events);
      return resolved.damage;
    },
    canStrikeBase(actor) {
      if(overrideIntent?.(actor)?.shoot===false)return false;
      const order = actor.teamId ? tactics.orders[actor.teamId] : undefined;
      return (!actor.teamId || (tactics.recoveringUntil[actor.teamId] ?? -1) < tick) &&
        order?.kind !== "retreat" && (rivalIntents.get(actor.id)?.shoot ?? true);
    },
  };
  return { policy, finish(survivors: readonly WarMissionActorV115[]) {
    const liveTeams = new Set(survivors.filter(actor => actor.side === "ally" && actor.hp > 0).map(actor => actor.teamId!));
    const reached = positions.filter(position => survivors.some(actor => actor.side === "ally" && actor.hp > 0 && warAssaultPositionDistanceV238(actor,position,tactics.layoutIdV238) <= position.radius) &&
      !survivors.some(actor => actor.side === "rival" && actor.hp > 0 && warAssaultPositionDistanceV238(actor,position,tactics.layoutIdV238) <= position.radius + 1)).map(position => position.id);
    return { tactics: { ...tactics,
      orders: Object.fromEntries(Object.entries(tactics.orders).filter(([id]) => liveTeams.has(id))),
      lockedUntil: Object.fromEntries(Object.entries(tactics.lockedUntil).filter(([id, until]) => liveTeams.has(id) && until > tick)),
      recoveringUntil: Object.fromEntries(Object.entries(tactics.recoveringUntil).filter(([id, until]) => liveTeams.has(id) && until > tick)),
      snares: Object.fromEntries(Object.entries(tactics.snares).filter(([id, effect]) => effect.until > tick && survivors.some(actor => actor.id === id && actor.hp > 0))),
      reachedPositionIds: [...new Set([...tactics.reachedPositionIds, ...reached])],
    }, events };
  } };
}

export function warAssaultSkillV236(unitId: string) {
  if (unitId === "W3-U07") return { kind: "lock" as const, label: "Verrou de passage", cost: 18, detail: "Au seuil central : trois échanges de tenue, −1 dégât frontal et approche adverse ralentie. Une fois." };
  if (unitId === "W3-U14") return { kind: "rupture" as const, label: "Tir de rupture", cost: 24, detail: "Frappe réelle, 6 points de couvert brisés ; deux échanges sans tirer pour refroidir. Remplace le feu concentré." };
  if (unitId === "W3-U15") return { kind: "net" as const, label: "Filet d’arrêt", cost: 18, detail: "Immobilise la cible visible la plus proche pendant deux échanges. Elle peut encore tirer. Une fois." };
  return null;
}

export function commandWarAssaultSkillV236(state: WarOperationsStateV115, teamId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, tactics = arena?.tacticsV236;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !tactics || !mission.teamIds.includes(teamId))
    return reject(state, "Compétence indisponible sur ce mandat.");
  const actor = arena.actors.find(item => item.side === "ally" && item.teamId === teamId && item.hp > 0);
  if (!actor) return reject(state, "La formation doit être déployée et encore présente.");
  if(arena.supportV237&&(arena.supportV237.rescueOrders[teamId]||arena.supportV237.medicalOrders[teamId]||arena.supportV237.retreatRequestedAtTick!==null))
    return reject(state,"Cette formation reste mobilisée par une prise en charge ou le repli général.");
  const skill = warAssaultSkillV236(actor.unitId);
  if (!skill) return reject(state, "Ce profil n’a pas de compétence de terrain dans cet exercice.");
  if (tactics.skillUses[teamId] || (skill.kind === "rupture" && arena.usedSpecials?.includes(teamId)))
    return reject(state, "Cette compétence a déjà consommé son usage pour le mandat.");
  if (actor.assaultCloak?.active) return reject(state, "Révélez la formation avant cette action.");
  if (arena.ap < skill.cost) return reject(state, `Cette compétence exige ${skill.cost} AP.`);
  if(arena.mapV238&&(arena.mapV238.isolatedTeamIds.includes(teamId)||arena.mapV238.work[teamId]))return reject(state,"La formation isolée ou occupée sur un poste ne peut engager sa compétence.");
  if((arena.mapV238?.shotUntil[teamId]??0)>mission.tick)return reject(state,"Attendez l’échange suivant après le tir dirigé sur le relais.");
  const target = arena.actors.filter(other => other.side === "rival" && other.hp > 0 && (!arena.mapV238||warAssaultTargetableV238(arena,actor,other,rules)))
    .sort((a, b) => warAssaultDistanceV238(actor,a,tactics.layoutIdV238) - warAssaultDistanceV238(actor,b,tactics.layoutIdV238) || a.id.localeCompare(b.id))[0];
  if (skill.kind !== "lock" && (!target || !warAssaultCanSeeActorV141(actor, target) || warAssaultDistanceV238(actor,target,tactics.layoutIdV238) > rangeFor(rules, actor.unitId)))
    return reject(state, "Aucune cible visible à portée, devant les autres formations adverses.");
  const threshold = warAssaultPositionsV236(mission.targetId, rules, tactics.layoutIdV238).filter(position => position.kind === "passage")
    .sort((a,b)=>warAssaultPositionDistanceV238(actor,a,tactics.layoutIdV238)-warAssaultPositionDistanceV238(actor,b,tactics.layoutIdV238))[0];
  if (skill.kind === "lock" && warAssaultPositionDistanceV238(actor,threshold,tactics.layoutIdV238) > threshold.radius)
    return reject(state, "Rejoignez le seuil central pour verrouiller ce passage.");
  let nextTactics: WarAssaultTacticsV236 = { ...tactics, skillUses: { ...tactics.skillUses, [teamId]: { kind: skill.kind, issuedAtTick: mission.tick } } };
  let actors = arena.actors;
  const shots: { attackerId: string; targetId: string; damage: number }[] = [];
  let events: WarAssaultTerrainEventV236[] = [];
  if (skill.kind === "lock") {
    nextTactics = { ...nextTactics, lockedUntil: { ...tactics.lockedUntil, [teamId]: mission.tick + 3 } };
    events = [{ kind: "lock", actorId: actor.id, positionId: threshold.id }];
  } else if (skill.kind === "net") {
    if (tactics.snares[target!.id]) return reject(state, "Cette cible est déjà immobilisée ; conservez votre filet.");
    nextTactics = { ...nextTactics, snares: { ...tactics.snares, [target!.id]: { sourceTeamId: teamId, until: mission.tick + 2 } } };
    events = [{ kind: "net", actorId: actor.id, targetId: target!.id }];
  } else {
    const hit = resolveWarAssaultTerrainHitV236({ ...arena, tacticsV236: nextTactics }, actor, target!, warAssaultActorDamageV237(actor, rules) * 2, rules, mission.tick, true);
    nextTactics = { ...hit.tactics!, recoveringUntil: { ...tactics.recoveringUntil, [teamId]: mission.tick + 2 } };
    events = hit.events;
    actors = arena.actors.map(item => item.id === target!.id ? { ...item, hp: Math.max(0, item.hp - hit.damage) } : item);
    shots.push({ attackerId: actor.id, targetId: target!.id, damage: Math.min(target!.hp, hit.damage) });
  }
  const active = { ...mission, assault: { ...arena, ap: arena.ap - skill.cost, actors, tacticsV236: nextTactics,
    ...(arena.supportV237&&skill.kind!=="lock"?{supportV237:{...arena.supportV237,threatTeamIds:[...new Set([...arena.supportV237.threatTeamIds,teamId])]}}:{}),
    ...(skill.kind === "rupture" ? { usedSpecials: [...(arena.usedSpecials ?? []), teamId] } : {}) } };
  return { ...accepted({ ...state, active }, `${skill.label} · ${skill.cost} AP consommés. ${skill.detail}`),
    assaultStep: { field: active, shots, defeated: actors.filter(item => item.hp <= 0), terrainEvents: events } };
}

/** Optional extension: old archives retain their original exchange rules.
 * Saved geometry is never trusted; only bounded damage/orders are restored. */
export function validWarAssaultTacticsV236(value: unknown, mission: WarPlayableMissionV115, rules: WarRulesV6, teams: readonly WarTeamStateV6[]): value is WarAssaultTacticsV236 {
  if (!dictionary(value) || value.version !== 236 || value.territoryId !== mission.targetId) return false;
  const arena = mission.assault!;
  if(value.layoutIdV238!==arena.mapV238?.layoutId)return false;
  const positions = warAssaultPositionsV236(mission.targetId, rules, value.layoutIdV238 as string|undefined);
  const destinations = warAssaultLayoutV238(value.layoutIdV238)?.nodes.filter(node => node.kind !== "entry" && node.kind !== "rival") ?? positions;
  if (!Array.isArray(value.covers) || value.covers.length !== positions.length || new Set(value.covers.map(cover => cover?.id)).size !== positions.length ||
    value.covers.some(cover => !dictionary(cover) || !positions.some(position => position.id === cover.id && Number.isInteger(cover.integrity) && Number(cover.integrity) >= 0 && Number(cover.integrity) <= position.integrity))) return false;
  if (!Array.isArray(value.reachedPositionIds) || value.reachedPositionIds.length > positions.length || new Set(value.reachedPositionIds).size !== value.reachedPositionIds.length || value.reachedPositionIds.some(id => !positions.some(position => position.id === id))) return false;
  if (!dictionary(value.orders) || Object.keys(value.orders).length > 4 || Object.entries(value.orders).some(([id, order]) => {
    if (!arena.launched.includes(id) || !dictionary(order) || !["position", "hold", "push", "retreat"].includes(String(order.kind)) ||
      !Number.isInteger(order.issuedAtTick) || Number(order.issuedAtTick) < 0 || Number(order.issuedAtTick) > mission.tick || !Number.isFinite(order.targetX)) return true;
    if (order.kind === "position") return !destinations.some(position => position.id === order.positionId && position.x === order.targetX);
    if (own(order, "positionId")) return true;
    return order.kind === "push" ? order.targetX !== 94 : order.kind === "retreat" ? order.targetX !== 12 : Number(order.targetX) < 0 || Number(order.targetX) > 100;
  })) return false;
  if (!dictionary(value.skillUses) || Object.keys(value.skillUses).length > 4 || Object.entries(value.skillUses).some(([id, use]) =>
    !arena.launched.includes(id) || !dictionary(use) || !["lock", "rupture", "net"].includes(String(use.kind)) || warAssaultSkillV236(teams.find(team => team.id === id)?.unitId ?? "")?.kind !== use.kind ||
    (use.kind === "rupture" && !arena.usedSpecials?.includes(id)) ||
    !Number.isInteger(use.issuedAtTick) || Number(use.issuedAtTick) < 0 || Number(use.issuedAtTick) > mission.tick)) return false;
  const uses = value.skillUses;
  for (const [field, skill, duration] of [["lockedUntil", "lock", 3], ["recoveringUntil", "rupture", 2]] as const) {
    const effects = value[field];
    if (!dictionary(effects) || Object.keys(effects).length > 4 || Object.entries(effects).some(([id, until]) => {
      const use = uses[id];
      return !dictionary(use) || use.kind !== skill || !Number.isInteger(until) || Number(until) <= mission.tick || Number(until) !== Number(use.issuedAtTick) + duration;
    })) return false;
  }
  if (!dictionary(value.snares) || Object.keys(value.snares).length > 20 || Object.entries(value.snares).some(([id, effect]) => {
    if (!dictionary(effect) || typeof effect.sourceTeamId !== "string") return true;
    const use = uses[effect.sourceTeamId];
    return !dictionary(use) || use.kind !== "net" || !arena.actors.some(actor => actor.id === id && actor.side === "rival") ||
      !Number.isInteger(effect.until) || Number(effect.until) <= mission.tick || Number(effect.until) !== Number(use.issuedAtTick) + 2;
  })) return false;
  return true;
}
