import type { MissionId, SaveGame } from "../types";
import type { ShipId } from "../shipCatalogue";
import {
  companionHasRecruitment, evaluateCompanionResidenceCampaign,
  inspectCompanionResidence, sameCompanionHost,
} from "./companionResidence";
import {
  companionLoyaltyContractV1, loyaltyCooperationLevelV1, loyaltyExperienceV1,
  type LoyaltyArcV1,
} from "./companionLoyaltyContractsV1";
import {
  expeditionMemberIds, expeditionTrioReady, normalizePlanetInsertionPlan,
  type ExpeditionMemberId, type PlanetInsertionPlan,
} from "./planetInsertion";
import { galacticChronologyV1, historicalFilmFateV1 } from "./galacticChronologyV1";
import { isCompanionMasteryEligibleV22, validCompanionMasteryRecordV22,
  type CompanionMasteryRecordV22 } from "./companionMasteryV22";
import { companionDeathResumeAllowedV4 } from "./companionDeathCampaignV4";

/**
 * V26 — reconciles the older loyalty work of PR #281 with the real
 * V22 field-mastery progression and capped V25.1 combat engine.
 *
 * It introduces NO second mutable XP register. An extra completed field
 * receipt becomes eligible only AFTER its real debrief at the archives.
 * XP thresholds are design values, not the social Yautja ranks.
 */
export const LOYALTY_MASTERY_MILESTONES_V26 = [
  { chapters: 2, minimumXp: 375, bonusDamage: 1 },
  { chapters: 4, minimumXp: 900, bonusDamage: 2 },
  { chapters: 6, minimumXp: 1500, bonusDamage: 3 },
] as const;

export interface LoyaltyMasteryReadoutV26 {
  confirmedChapters: number;
  confirmedXp: number;
  cooperationLevel: number;
  /** A 0–3 earned-skill candidate; never added directly to V22 mastery. */
  damageCandidate: 0 | 1 | 2 | 3;
  /** Separate *already existing* V1 pledge, not an extra item reward. */
  pledged: boolean;
  awaitingDebrief: boolean;
}

export interface VerifiedLoyaltyCombatMemberV26 extends LoyaltyMasteryReadoutV26 {
  id: ExpeditionMemberId;
}

export interface VerifiedLoyaltyCombatV26 {
  /** Exactly the physically selected/validated actors, never codex names. */
  members: readonly VerifiedLoyaltyCombatMemberV26[];
  /** Identical to members with pledged=true; not a new clan ownership list. */
  pledgedIds: readonly ExpeditionMemberId[];
  /** Only truly owned, current-vessel V22 records; not the whole raw save. */
  fieldRecords: readonly CompanionMasteryRecordV22[];
  /** The input is used only at mission start and never persisted. */
  proof: "companion-residence-field-receipts";
}

const EMPTY: VerifiedLoyaltyCombatV26 = Object.freeze({
  members: [], pledgedIds: [], fieldRecords: [], proof: "companion-residence-field-receipts",
});

const BLANK: LoyaltyMasteryReadoutV26 = Object.freeze({
  confirmedChapters:0, confirmedXp:0, cooperationLevel:1,
  damageCandidate:0, pledged:false, awaitingDebrief:false,
});

/**
 * Readout also serves the quarters. The caller must use an arc from a
 * successful residence inspection when granting anything in battle.
 * Locally refuse malformed counts / endings before computing XP.
 */
export function loyaltyMasteryReadoutV26(arc:LoyaltyArcV1|null|undefined):LoyaltyMasteryReadoutV26 {
  const chapters=arc?.chapterIndex;
  if (!arc || !companionLoyaltyContractV1(arc.id) ||
      typeof chapters !== "number" || !Number.isSafeInteger(chapters) || chapters < 0 || chapters > 6 ||
      !Array.isArray(arc.receipts) ||
      !["active","awaiting-debrief","pledged","independent"].includes(arc.status) ||
      (arc.status==="awaiting-debrief" && chapters===6) ||
      arc.receipts.length !== chapters+(arc.status==="awaiting-debrief"?1:0) ||
      (["pledged","independent"].includes(arc.status) && chapters!==6) ||
      (arc.status==="active" && chapters===6) ||
      (arc.status==="pledged" && arc.lastChoiceId!=="pledged") ||
      (arc.status==="independent" && arc.lastChoiceId!=="independent") ||
      (arc.status==="awaiting-debrief" && arc.lastChoiceId!==null))
    return BLANK;

  const closed={...arc, receipts:arc.receipts.slice(0,chapters)};
  const confirmedXp=loyaltyExperienceV1(closed);
  const cooperationLevel=loyaltyCooperationLevelV1(closed);
  if (arc.status==="independent") return {
    confirmedChapters:6, confirmedXp, cooperationLevel,
    damageCandidate:0, pledged:false, awaitingDebrief:false,
  };
  const milestone=[...LOYALTY_MASTERY_MILESTONES_V26].reverse()
    .find(stage=>chapters>=stage.chapters && confirmedXp>=stage.minimumXp);
  return {
    confirmedChapters:chapters,confirmedXp,cooperationLevel,
    damageCandidate:(milestone?.bonusDamage??0) as 0|1|2|3,
    pledged:arc.status==="pledged",
    awaitingDebrief:arc.status==="awaiting-debrief",
  };
}

/**
 * Read-only mission preflight, not a way to recruit a historical character
 * or mint a stat by copying receipts. The existing residence's serializer
 * validates the source owner, real scores, completed missions, stage,
 * physical cabin/lease and recorded recruitment.
 *
 * During a resumed mission, the actual mission binding is allowed when
 * its mission/run/ship still match. A stale deployment can never lend
 * another expedition a free pledge or mastery.
 */
export function verifiedLoyaltyCombatForHuntV26(
  save:SaveGame,
  plan:PlanetInsertionPlan|null|undefined,
  shipId:ShipId,
  session?: {missionId:MissionId;encounterRun:number;runId?:string},
):VerifiedLoyaltyCombatV26 {
  const normalized=normalizePlanetInsertionPlan(plan);
  if (!normalized || normalized.team!=="triad" ||
      !expeditionTrioReady(save.expeditionRoster,save.createdAt,shipId,normalized) &&
      !(session?.runId && companionDeathResumeAllowedV4(save,session.runId,shipId,normalized) &&
        save.planetArrival?.missionId === session.missionId && save.planetArrival.encounterRun === session.encounterRun))
    return EMPTY;

  if (session && (!Number.isSafeInteger(session.encounterRun) ||
      session.encounterRun<0 ||
      save.missionProgress[session.missionId]?.attempts!==session.encounterRun))
    return EMPTY;

  const checked=inspectCompanionResidence(save.companionResidence,save.createdAt);
  if (checked.status!=="valid" || !checked.state ||
      !evaluateCompanionResidenceCampaign(checked.state,save).allowed)
    return EMPTY;

  const host={kind:"personal" as const,shipId};
  const year=galacticChronologyV1(save).year;
  const members:VerifiedLoyaltyCombatMemberV26[]=[];
  const fieldRecords:CompanionMasteryRecordV22[]=[];
  for(const id of expeditionMemberIds(normalized)) {
    if (save.expeditionRoster?.members.some(member=>member.id===id && member.availability==='dead')) continue;
    const member=checked.state.members.find(candidate=>candidate.id===id);
    const arc=checked.state.loyalty?.find(candidate=>candidate.id===id);
    const film=historicalFilmFateV1(id);
    if (!member || !companionHasRecruitment(save,id) ||
        member.relation!=="active" || !member.installation ||
        !sameCompanionHost(member.assignment,host) ||
        !sameCompanionHost(member.installation.host,host) ||
        member.refit || arc?.status==="independent" ||
        (film && (year===null || year>=film.fateYear)))
      continue;
    if (member.deployment && (
        member.deployment.shipId!==shipId || !session ||
        member.deployment.missionId!==session.missionId ||
        member.deployment.encounterRun!==session.encounterRun))
      continue;

    // Original-Yautja field mastery is earned by physical extraction even
    // WITHOUT accepting a personal loyalty story. Never remove this path.
    const record=checked.state.masteryV22?.find(candidate=>candidate.id===id);
    if (record && isCompanionMasteryEligibleV22(id) &&
        validCompanionMasteryRecordV22(record))
      fieldRecords.push(record);

    if (!arc)continue;
    const progress=loyaltyMasteryReadoutV26(arc);
    if (!progress.damageCandidate && !progress.pledged)continue;
    members.push({id,...progress});
  }
  return {
    members,
    pledgedIds:members.filter(entry=>entry.pledged).map(entry=>entry.id),
    fieldRecords,
    proof:"companion-residence-field-receipts",
  };
}
