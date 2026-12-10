import type { SaveGame } from '../types';
import { apprenticeDepartureGateV3 } from './apprenticeDepartureV3';
import { apprenticeProfileV2 } from './apprenticeRosterV2';
import { companionHasRecruitment, companionResidenceAvailability, inspectCompanionResidence } from './companionResidence';
import { companionMasterySnapshotV22 } from './companionMasteryV22';
import { companionLoyaltyContractV1, loyaltyChapterForV1 } from './companionLoyaltyContractsV1';
import { expeditionMember, EXPEDITION_MEMBER_ATTACK, EXPEDITION_MEMBER_HEALTH, inspectExpeditionRoster } from './planetInsertion';
import { apprenticeTrialRecordForV5 } from './apprenticeTrialV5';

/** Read the SAME field-history, person and medical state as the native
 * expedition. A successful mentor hunt without this individual's extraction
 * never appears among these receipts. No new mutable XP owner is introduced. */
export function apprenticeFieldDossierV3(save: SaveGame, id: string) {
  const learner = apprenticeProfileV2(id), actor = expeditionMember(id);
  if (!learner || !actor) return null;
  const inspection = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const expedition = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  const state = inspection.state, member = state?.members.find(entry => entry.id === id);
  const record = state?.masteryV22?.find(entry => entry.id === id);
  const mastery = companionMasterySnapshotV22(actor.id, record);
  const contact = state?.contacts.find(entry => entry.id === id);
  const death = expedition.state?.members.find(entry => entry.id === id)?.deathV4 ?? null;
  const loyalty = state?.loyalty?.find(entry => entry.id === id) ?? null;
  const trial = apprenticeTrialRecordForV5(save, id);
  const gate = death ? 'Cet apprenti est mort. Ses enseignements et ses retours restent conservés dans le dossier.'
    : loyalty?.status === 'independent' ? 'Cet apprenti a choisi de poursuivre sa route hors de la triade. Son histoire reste conservée.'
      : apprenticeDepartureGateV3(save, id);
  return { id: actor.id, profile: { ...actor, health: EXPEDITION_MEMBER_HEALTH[actor.id], attack: EXPEDITION_MEMBER_ATTACK[actor.id] }, gate,
    protected: [inspection.status, expedition.status].some(status => status === 'future-version' || status === 'invalid-save'),
    recruited: companionHasRecruitment(save, actor.id), contactStage: contact?.stage ?? null,
    availability: member ? companionResidenceAvailability(save, member) : 'camp' as const,
    deployed: !!member?.deployment, installed: !!member?.installation,
    mastery, receipts: record?.receipts ?? [], death, loyalty, trial,
    rank: trial?.status === 'blooded' ? 'Blooded' : 'Unblooded',
    loyaltyContract: companionLoyaltyContractV1(id) ?? null,
    loyaltyChapter: loyalty ? loyaltyChapterForV1(loyalty) : null,
  };
}
