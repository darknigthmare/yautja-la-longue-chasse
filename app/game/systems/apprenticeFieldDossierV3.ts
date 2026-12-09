import type { SaveGame } from '../types';
import { apprenticeDepartureGateV3 } from './apprenticeDepartureV3';
import { isNativeApprenticeV3, nativeApprenticeV3 } from './apprenticeNativeV3';
import { companionHasRecruitment, companionResidenceAvailability, inspectCompanionResidence } from './companionResidence';
import { companionMasterySnapshotV22 } from './companionMasteryV22';

/** Read the SAME field-history, person and medical state as the native
 * expedition. A successful mentor hunt without this individual's extraction
 * never appears among these receipts. No new mutable XP owner is introduced. */
export function apprenticeFieldDossierV3(save: SaveGame, id: string) {
  if (!isNativeApprenticeV3(id)) return null;
  const inspection = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const state = inspection.state, member = state?.members.find(entry => entry.id === id);
  const record = state?.masteryV22?.find(entry => entry.id === id);
  const mastery = companionMasterySnapshotV22(id, record);
  const contact = state?.contacts.find(entry => entry.id === id);
  const gate = apprenticeDepartureGateV3(save, id);
  return { id, profile: nativeApprenticeV3(id)!, gate,
    protected: inspection.status === 'future-version' || inspection.status === 'invalid-save',
    recruited: companionHasRecruitment(save, id), contactStage: contact?.stage ?? null,
    availability: member ? companionResidenceAvailability(save, member) : 'camp' as const,
    deployed: !!member?.deployment, installed: !!member?.installation,
    mastery, receipts: record?.receipts ?? [],
  };
}
