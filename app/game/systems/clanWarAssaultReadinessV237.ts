import { estimateWarTeamV6, warTeamExperienceV6, type WarRulesV6, type WarTeamStateV6 } from "./clanWarBibleV6";
import type { WarMissionActorV115 } from "./clanWarOperationsV115";

/** W3-R11/R12/R15 and UP09. A deployment snapshots the actual paid formation;
 * an older actor without this optional record keeps its historical HP/damage. */
export interface WarAssaultReadinessV237 {
  version: 237; memberIds: string[]; xp: number; fatigue: number;
  attack: number; defense: number; maxHp: number; damage: number;
}
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function warAssaultReadinessV237(team: WarTeamStateV6, rules: WarRulesV6): WarAssaultReadinessV237 | null {
  const unit = rules.units.find(item => item.id === team.unitId);
  const memberIds = team.members.filter(member => member.status === "fit" && member.assignmentId === team.id).map(member => member.id);
  if (!unit || !memberIds.length) return null;
  const xp = warTeamExperienceV6(team);
  // The mandate has already reserved this upkeep. A later purchase must not
  // retroactively ration the supplies issued to an existing formation.
  const estimate = estimateWarTeamV6({ unitId: team.unitId, xp, fatigue: team.fatigue,
    deployableMembers: memberIds.length, availableRav: unit.upkeepRav, frontNeedRav: unit.upkeepRav,
    terrainBonus: 0, nextObjectiveXp: 0 }, rules);
  if (!estimate.valid || estimate.attack === null || estimate.defense === null) return null;
  return { version: 237, memberIds, xp, fatigue: team.fatigue, attack: estimate.attack, defense: estimate.defense,
    maxHp: clamp(Math.round(estimate.defense / 2) + memberIds.length * 2, 1, 45),
    damage: clamp(Math.ceil(estimate.attack / 3), 1, 15) };
}

export function warAssaultActorDamageV237(actor: WarMissionActorV115, rules: WarRulesV6): number {
  return actor.assaultReadinessV237?.damage ?? clamp(Math.ceil((rules.units.find(unit => unit.id === actor.unitId)?.attack ?? 3) / 3), 2, 15);
}
export function warAssaultActorMaxHpV237(actor: WarMissionActorV115, rules: WarRulesV6): number {
  const unit = rules.units.find(item => item.id === actor.unitId);
  return actor.assaultReadinessV237?.maxHp ?? actor.assaultSpawnHpV236 ??
    clamp(Math.round((unit?.defense ?? 4) / 2) + (unit?.fullMembers ?? 1) * 2, 6, 45);
}

export function validWarAssaultReadinessV237(actor: WarMissionActorV115, team: WarTeamStateV6 | undefined, rules: WarRulesV6): boolean {
  const saved = actor.assaultReadinessV237;
  if (saved === undefined) return true;
  if (!team || actor.side !== "ally" || actor.unitId !== team.unitId || !saved || typeof saved !== "object" || Array.isArray(saved)) return false;
  const expected = warAssaultReadinessV237(team, rules);
  return !!expected && saved.version === 237 && Array.isArray(saved.memberIds) &&
    saved.memberIds.length === expected.memberIds.length && saved.memberIds.every((id, index) => id === expected.memberIds[index]) &&
    (["xp", "fatigue", "attack", "defense", "maxHp", "damage"] as const).every(key => saved[key] === expected[key]) &&
    actor.hp <= saved.maxHp;
}
