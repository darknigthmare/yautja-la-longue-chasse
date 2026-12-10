import type { SaveGame } from '../types';
import { MISSION_BY_ID } from '../data';
import { inspectApprenticeMentorshipV2 } from './apprenticeMentorshipV2';
import { companionResidenceAvailability, inspectCompanionResidence } from './companionResidence';
import { expeditionMember, inspectExpeditionRoster } from './planetInsertion';

export interface ApprenticeLifeHistoryV8 {
  id: string; name: string; stage: string; trust: number;
  priorCourse?: { stage: string; trust: number };
}
export interface ApprenticeLifeReadoutV8 extends ApprenticeLifeHistoryV8 {
  personalRite: 'none' | 'prepared' | 'awaiting-ceremony' | 'blooded';
  proof: { mission: string; returnedAt: string; witness: string; ceremony: 'shared' | 'quiet' | null } | null;
  availability: string | null;
}

/** Read the owners of formation, recognition and loss independently. A later
 * injury, suspension or death cannot undo an earned rite; a field return alone
 * cannot grant it. No person, rank, clock, receipt or save is written here. */
export function apprenticeLifeReadoutV8(save: SaveGame, history: readonly ApprenticeLifeHistoryV8[]): {
  apprentices: ApprenticeLifeReadoutV8[]; memoryWarning: string | null;
} {
  const mentorship = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  const inspections = [mentorship, residence, roster];
  const memoryWarning = inspections.some(record => record.status === 'future-version')
    ? 'Un registre de compagnons provient d’une version plus récente ; les faits qui en dépendent attendent sa lecture.'
    : inspections.some(record => record.status === 'invalid-save')
      ? 'Un registre de compagnons est illisible ; les faits qui en dépendent restent à vérifier.' : null;
  const rosterProtected = roster.status === 'future-version' || roster.status === 'invalid-save';
  const apprentices = history.map<ApprenticeLifeReadoutV8>(pupil => {
    const trial = mentorship.state?.records.find(record => record.id === pupil.id)?.trialV5;
    const member = residence.state?.members.find(record => record.id === pupil.id);
    const availability = !member ? null : rosterProtected ? 'État du compagnon à vérifier'
      : ({ ready: 'Disponible au dernier relevé', recovering: 'Soins au dernier relevé',
        missing: 'Disparu au dernier relevé', suspended: 'Accord suspendu au dernier relevé',
        dead: 'Mort consignée' } as const)[companionResidenceAvailability(save, member)];
    const stage = trial?.status === 'blooded' ? 'Blooded · reconnaissance personnelle confirmée'
      : trial?.status === 'awaiting-ceremony' ? 'Épreuve revenue · reconnaissance encore à accomplir'
        : trial?.status === 'prepared' ? 'Épreuve proposée · aucun retour personnel validé' : pupil.stage;
    const proof = trial?.receipt ? { mission: MISSION_BY_ID[trial.receipt.native.intent.missionId].title,
      returnedAt: trial.receipt.completedAt,
      witness: expeditionMember(trial.receipt.native.intent.witnessId)?.name ?? 'Témoin enregistré',
      ceremony: trial.ceremony?.kind ?? null } : null;
    return { id: pupil.id, name: pupil.name, stage, trust: pupil.trust,
      ...(pupil.priorCourse ? { priorCourse: { ...pupil.priorCourse } } : {}),
      personalRite: trial?.status ?? 'none', proof, availability };
  });
  return { apprentices, memoryWarning };
}
