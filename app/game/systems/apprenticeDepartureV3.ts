import type { SaveGame } from '../types';
import { chronicleRankAtLeast, getChronicleRank } from './clanChronicle';
import { inspectApprenticeMentorshipV2 } from './apprenticeMentorshipV2';
import { getHunterSocialStandingV1 } from './hunterSocialStandingV1';
import { isNativeApprenticeV3 } from './apprenticeNativeV3';

export type ApprenticeDepartureSourceV3 = Pick<SaveGame, 'createdAt' | 'profile' | 'prologue'> &
  Partial<Pick<SaveGame, 'apprenticeMentorshipV2' | 'justice' | 'tribunalV147' | 'lifePathsV1' | 'hardcoreV155' | 'blackGodV162'>>;

/** The catalogue is pure. This runtime gate checks the existing replayed
 * mentorship journal when a NEW undertaking/departure is requested; it never
 * removes an old contract, its berth or an injured partner's right to care. */
export function apprenticeDepartureGateV3(save: ApprenticeDepartureSourceV3, id: unknown): string | null {
  if (!isNativeApprenticeV3(id)) return null;
  if (save.lifePathsV1?.retirement || save.hardcoreV155?.death || save.blackGodV162?.sacrifice)
    return 'Cette vie de mentor est close ; le dossier de l’apprenti reste conservé.';
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
  if (!chronicleRankAtLeast(rank, 'blooded')) return 'Le mentor doit avoir fait reconnaître son propre rite Blooded.';
  const standing = getHunterSocialStandingV1(save);
  if (!standing.clanTrainingAllowed) return 'L’encadrement officiel de cet apprenti est suspendu : ' + standing.reasons.join(' ');
  const inspected = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version')
    return 'Le registre de mentorat doit être récupéré avant cet engagement de terrain.';
  const state = inspected.state, record = state?.records.find(candidate => candidate.id === id);
  if (record?.trialV5?.status === 'blooded') return state?.active
    ? 'Termine l’exercice du camp avant de préparer une nouvelle sortie.' : null;
  if (!record || record.lessons.length !== 3)
    return 'Les trois enseignements réellement accomplis au camp sont requis avant sa première sortie supervisée.';
  if (state?.activeId !== id) return 'Reprends l’accord personnel de cet apprenti avant de préparer sa sortie supervisée.';
  if (state.active) return 'Termine ou replie la séance du camp avant de préparer la sortie.';
  return null;
}
