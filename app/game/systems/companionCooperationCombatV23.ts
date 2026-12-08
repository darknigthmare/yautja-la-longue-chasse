import type { SaveGame } from "../types";
import type { ShipId } from "../shipCatalogue";
import {
  evaluateCompanionResidenceCampaign, inspectCompanionResidence,
  companionHasRecruitment, sameCompanionHost,
} from "./companionResidence";
import {
  companionLoyaltyContractV1, loyaltyExperienceV1,
  loyaltyCooperationLevelV1, type LoyaltyArcV1,
} from "./companionLoyaltyContractsV1";
import {
  expeditionMemberIds, expeditionTrioReady, normalizePlanetInsertionPlan,
  type ExpeditionMemberId, type PlanetInsertionPlan,
} from "./planetInsertion";
import { historicalFilmFateV1, galacticChronologyV1 } from "./galacticChronologyV1";

/**
 * V23: existing *accepted*, physically recorded loyalty experience becomes
 * small combat mastery. This is intentionally a projection, never a second
 * XP register or a transfer of legendary film equipment.
 *
 * The V1 pledge strike bonus (+2) is deliberately kept separate.
 * No maximum health, attack cooldown, checkpoint format or roster stat changes.
 */
export const COOPERATION_MASTERIES_V23 = [
  { chapters: 2, minimumXp: 375, bonusDamage: 1 },
  { chapters: 4, minimumXp: 900, bonusDamage: 2 },
  { chapters: 6, minimumXp: 1500, bonusDamage: 3 },
] as const;

export interface CompanionMasteryV23 {
  id: ExpeditionMemberId;
  confirmedChapters: number;
  confirmedXp: number;
  cooperationLevel: number;
  bonusDamage: 0 | 1 | 2 | 3;
  /** Existing pledge bonus is applied elsewhere and is not included here. */
  includesPledgeBonus: false;
}

/** Valid arcs are accepted only from inspectCompanionResidence on the actual
 * save. This function merely projects accepted receipts; a pending field run
 * must wait for the real archival debrief before changing combat stats. */
export function confirmedCooperationMasteryV23(
  arc: LoyaltyArcV1 | null | undefined,
): Pick<CompanionMasteryV23, "confirmedChapters"|"confirmedXp"|"cooperationLevel"|"bonusDamage"> {
  if (!arc || !companionLoyaltyContractV1(arc.id) ||
      !Number.isInteger(arc.chapterIndex) || arc.chapterIndex < 0 ||
      arc.chapterIndex > 6 || !Array.isArray(arc.receipts) ||
      arc.receipts.length < arc.chapterIndex || arc.status === "independent")
    return { confirmedChapters: 0, confirmedXp: 0, cooperationLevel: 1, bonusDamage: 0 };

  // Pending debrief receipts were earned in the field but are not accepted
  // loyalty choices. Do not count the unfinished chapter in mastery.
  const closed = { ...arc, receipts: arc.receipts.slice(0, arc.chapterIndex) };
  const confirmedXp = loyaltyExperienceV1(closed);
  const cooperationLevel = loyaltyCooperationLevelV1(closed);
  const stage = [...COOPERATION_MASTERIES_V23].reverse().find(item =>
    arc.chapterIndex >= item.chapters && confirmedXp >= item.minimumXp);
  return {
    confirmedChapters: arc.chapterIndex,
    confirmedXp,
    cooperationLevel,
    bonusDamage: (stage?.bonusDamage ?? 0) as 0 | 1 | 2 | 3,
  };
}

/**
 * The caller must pass the real ship and the exact physical insertion plan.
 * This is a read-only, defensive dispatch list for the *two* selected pilots.
 * Failed/foreign/future campaign ledgers, cancelled agreements, absent berths,
 * wounded crews and film departures cannot gain any passive bonus.
 */
export function companionCooperationForHuntV23(
  save: SaveGame, plan: PlanetInsertionPlan | null | undefined, shipId: ShipId,
): readonly CompanionMasteryV23[] {
  const validPlan = normalizePlanetInsertionPlan(plan);
  if (!validPlan || validPlan.team !== "triad" ||
      !expeditionTrioReady(save.expeditionRoster, save.createdAt, shipId, validPlan))
    return [];

  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (inspected.status !== "valid" || !inspected.state ||
      !evaluateCompanionResidenceCampaign(inspected.state, save).allowed)
    return [];

  const host = {kind: "personal" as const, shipId};
  const year = galacticChronologyV1(save).year;
  const profiles: CompanionMasteryV23[] = [];
  for (const id of expeditionMemberIds(validPlan)) {
    const member = inspected.state.members.find(candidate => candidate.id === id);
    const arc = inspected.state.loyalty?.find(candidate => candidate.id === id);
    const historical = historicalFilmFateV1(id);
    if (!member || !arc || !companionHasRecruitment(save, id) ||
        member.relation !== "active" || !member.installation ||
        !sameCompanionHost(member.assignment, host) ||
        !sameCompanionHost(member.installation.host, host) ||
        member.refit || (historical && (year === null || year >= historical.fateYear)))
      continue;
    const bonus = confirmedCooperationMasteryV23(arc);
    if (!bonus.bonusDamage) continue;
    profiles.push({ id, ...bonus, includesPledgeBonus: false });
  }
  return profiles;
}

/** Never trust arbitrary scene inputs as combat multipliers. */
export function normalizeCooperationBonusV23(raw: unknown): number {
  return typeof raw === "number" && Number.isInteger(raw) &&
    raw >= 0 && raw <= COOPERATION_MASTERIES_V23.at(-1)!.bonusDamage ? raw : 0;
}
