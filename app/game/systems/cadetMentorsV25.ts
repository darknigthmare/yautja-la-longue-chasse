import type { AcolyteCandidateIdV1 } from './acolyteProfilesV1';
import { CLAN_SHIP_CREW_NAMES } from './clanShipCrewNames';

/** These original instructors already have their own recruitment agreements.
 * This catalogue describes a lesson; it never grants an agreement, a berth,
 * presence, a social rank or a second source of progression. */
export const CADET_SPARRING_MENTORS_V25 = [
  {
    id: 'lance-fendue',
    name: 'Lance-Fendue',
    role: 'Vétéran instructeur',
    summary: 'Accompagne la lecture de piste et le retour du groupe après son accord de terrain.',
  },
  {
    id: 'ash-scar',
    name: CLAN_SHIP_CREW_NAMES['ash-scar'],
    role: 'Vétéran des exercices',
    summary: 'Reprend la trace et le geste avec le cadet après son recrutement et son installation à bord.',
  },
] as const;

export type CadetSparringMentorIdV25 = typeof CADET_SPARRING_MENTORS_V25[number]['id'];

export const isCadetSparringMentorV25 = (id: unknown): id is CadetSparringMentorIdV25 =>
  CADET_SPARRING_MENTORS_V25.some(mentor => mentor.id === id);

export const cadetSparringMentorV25 = (id: unknown) =>
  CADET_SPARRING_MENTORS_V25.find(mentor => mentor.id === id);

const COACHING: Record<CadetSparringMentorIdV25, Record<AcolyteCandidateIdV1, readonly [string, string, string]>> = {
  'lance-fendue': {
    'cadet-sable': [
      'Lis la trace avant de choisir la poursuite. Le retour commence par ce que tu observes ici.',
      'Garde une vue dégagée sur le signal. Une cible cachée ne justifie pas un geste aveugle.',
      'Reste assez près du partenaire pour le guider ; vérifie son retour avant de conclure.',
    ],
    'cadet-cendre': [
      'Rejoins ton poste avant d’engager la protection du couloir.',
      'Observe chaque avertissement et pare au bon moment. Maintenir le geste ne suffit pas.',
      'Le dernier chasseur ferme le passage après le retour de son partenaire.',
    ],
  },
  'ash-scar': {
    'cadet-sable': [
      'Commence par le relevé : ton déplacement doit répondre à ce que tu as observé.',
      'Change d’angle avant d’agir. L’écran masque la cible, il ne la rend pas sûre.',
      'Ralentis pour le partenaire. Une piste réussie doit aussi ramener le vivant.',
    ],
    'cadet-cendre': [
      'Prends ta place dans la formation : le passage doit rester couvert.',
      'Compte les deux pulsations et reprends ta garde entre elles. Le rythme protège la retraite.',
      'Vérifie le dernier passage, puis rejoins le sas. Le trophée attendra le retour du groupe.',
    ],
  },
};

/** Presentation only. All instructors use the unchanged V24 movement rules,
 * input tape and replay; their words do not alter rewards or success. */
export function cadetSparringCoachingV25(
  mentorId: CadetSparringMentorIdV25, cadetId: AcolyteCandidateIdV1, phase: 0 | 1 | 2,
): string {
  return COACHING[mentorId][cadetId][phase];
}
