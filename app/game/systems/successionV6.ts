import type { SaveGame } from '../types';
import { MISSION_BY_ID } from '../data';
import { getLifePathViewV1, inspectLifePathsV1 } from './lifePathsV1';
import { hardcoreStatusV155, normalizeHardcoreV155 } from './hardcoreV155';
import { blackGodStatusV162, normalizeBlackGodV162 } from './blackGodV162';
import { HERITAGE_BONUS_HONOR_V152, heritageMaskLabelV152, heritageWeaponLabelV152,
  isFutureHeritageV152, normalizeHeritageV152, type HeritageTestamentV152 } from './heritageV152';
import { inspectApprenticeMentorshipV2 } from './apprenticeMentorshipV2';
import { companionResidenceAvailability, inspectCompanionResidence } from './companionResidence';
import { expeditionMember } from './planetInsertion';

/** A read-only view of the existing owners of death, retirement and inheritance.
 * It is never a write capability, a second testament or an inferred death.
 * The slot service binds a reviewed view to its actual stored preimages. */
export interface SuccessionClosureV6 {
  kind: 'elder-retirement' | 'hardcore-death' | 'black-god-sacrifice';
  at: string; label: string;
}
export interface SuccessionSourceGateV6 {
  allowed: boolean; status: 'unsealed' | 'active' | 'closed' | 'protected'; reason: string;
  testament: HeritageTestamentV152 | null; closure: SuccessionClosureV6 | null;
}
export interface SuccessionApprenticeMemoryV6 {
  id: string; name: string; stage: string; trust: number;
  priorCourse?: { stage: string; trust: number };
  personalRite: 'none' | 'prepared' | 'awaiting-ceremony' | 'blooded';
  proof: { mission: string; returnedAt: string; witness: string; ceremony: 'shared' | 'quiet' | null } | null;
  availability: string | null;
}
export interface SuccessionReadoutV6 extends SuccessionSourceGateV6 {
  ownerCreatedAt: string; hunterName: string; rank: string; origin: string; birthClan: string | null;
  historicalRoles: string[]; apprentices: SuccessionApprenticeMemoryV6[]; memoryWarning: string | null;
  maskLabel: string; weaponLabel: string; bonusHonor: typeof HERITAGE_BONUS_HONOR_V152;
}
const milliseconds = (value: string) => Date.parse(value);
const status = (state: SuccessionSourceGateV6['status'], reason: string,
  testament: HeritageTestamentV152 | null = null, closure: SuccessionClosureV6 | null = null): SuccessionSourceGateV6 =>
  ({ allowed: state === 'closed', status: state, reason, testament, closure });

/** Sealing a choice does not close its hunter. The original owner of the end
 * must attest it. Already received V152 inheritances remain completely intact. */
export function successionSourceGateV6(save: SaveGame): SuccessionSourceGateV6 {
  const life = inspectLifePathsV1(save.lifePathsV1, save.createdAt);
  const hardcoreStatus = hardcoreStatusV155(save), blackGodStatus = blackGodStatusV162(save);
  if (isFutureHeritageV152(save.heritageV152) || life.status === 'future-version' ||
      hardcoreStatus === 'future' || blackGodStatus === 'future')
    return status('protected', 'Un registre de cette chronique provient d’une version plus récente. La transmission attend sa lecture.');
  const heritage = save.heritageV152 == null ? null : normalizeHeritageV152(save.heritageV152, save.createdAt);
  if (save.heritageV152 != null && !heritage || life.status === 'invalid-save' ||
      hardcoreStatus === 'invalid' || blackGodStatus === 'invalid')
    return status('protected', 'Le legs ou le registre de clôture est illisible. La chronique reste conservée.');
  const testament = heritage?.testament ?? null;
  if (!testament) return status('unsealed', 'Ce chasseur n’a pas scellé de legs pour une nouvelle chronique.');
  const ownerAt = milliseconds(save.createdAt), sealedAt = milliseconds(testament.sealedAt);
  if (!Number.isFinite(ownerAt) || !Number.isFinite(sealedAt) || sealedAt < ownerAt)
    return status('protected', 'La date du legs ne correspond pas à la vie de ce chasseur.', testament);
  const retirement = life.state?.retirement ?? null;
  const death = normalizeHardcoreV155(save.hardcoreV155, save.createdAt)?.death ?? null;
  const blackGod = normalizeBlackGodV162(save.blackGodV162, save.createdAt);
  const sacrifice = blackGod?.sacrifice ?? null;
  if ([!!retirement, !!death, !!sacrifice].filter(Boolean).length > 1)
    return status('protected', 'Plusieurs fins incompatibles figurent dans cette chronique. Aucun héritier n’est créé.', testament);
  let closure: SuccessionClosureV6;
  if (retirement) {
    if (retirement.testamentId !== testament.id || testament.trigger !== 'elder-retirement' ||
        milliseconds(retirement.at) < sealedAt)
      return status('protected', 'La retraite ne correspond pas au legs scellé de ce chasseur.', testament);
    closure = { kind: 'elder-retirement', at: retirement.at, label: 'Retraite volontaire confirmée' };
  } else if (death) {
    if (milliseconds(death.diedAt) < ownerAt || death.closedAt && milliseconds(death.closedAt) < milliseconds(death.diedAt))
      return status('protected', 'Les dates de la mort et de sa clôture ne concordent pas.', testament);
    if (!death.closedAt) return status('active', 'La mort Hardcore est inscrite. Confirme d’abord la clôture de cette chronique.', testament);
    if (!['hardcore-death', 'elder-retirement'].includes(testament.trigger) || sealedAt > milliseconds(death.closedAt) ||
        testament.trigger === 'hardcore-death' && sealedAt < milliseconds(death.diedAt))
      return status('protected', 'La clôture Hardcore ne confirme pas ce legs.', testament);
    // V155 explicitly keeps a testament previously sealed by a living Elder.
    closure = { kind: 'hardcore-death', at: death.closedAt, label: 'Mort Hardcore · chronique close' };
  } else if (sacrifice) {
    if (!blackGod?.victoryAt || milliseconds(blackGod.victoryAt) < ownerAt ||
        milliseconds(sacrifice.sacrificedAt) < milliseconds(blackGod.victoryAt) ||
        sealedAt > milliseconds(sacrifice.sacrificedAt) ||
        !['black-god-sacrifice', 'elder-retirement'].includes(testament.trigger) ||
        testament.trigger === 'black-god-sacrifice' && sealedAt < milliseconds(blackGod.victoryAt))
      return status('protected', 'Le sacrifice et le legs ne suivent pas la victoire enregistrée.', testament);
    // V162 likewise preserves the prior testament instead of rewriting it.
    closure = { kind: 'black-god-sacrifice', at: sacrifice.sacrificedAt, label: 'Sacrifice du Black God · récit propre à la campagne' };
  } else {
    return status('active', testament.trigger === 'bad-blood-e2'
      ? 'Cette fin Bad Blood n’a pas encore de clôture jouable attestée. Son inscription seule ne transmet pas le legs.'
      : 'Le legs est préparé, mais cette vie reste active. Confirme sa clôture avant de créer le descendant.', testament);
  }
  return status('closed', 'La clôture et le legs concordent. La nouvelle chronique peut recevoir cet héritage une seule fois.', testament, closure);
}

/** Facts shown at review time. None of these people, titles or acquired proofs
 * is copied to the heir. The testament retains its original sealing snapshot. */
export function successionReadoutV6(save: SaveGame): SuccessionReadoutV6 {
  const gate = successionSourceGateV6(save), life = getLifePathViewV1(save);
  const mentorship = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const memoryWarning = mentorship.status === 'future-version' || residence.status === 'future-version'
    ? 'Un registre de compagnons provient d’une version plus récente ; ses personnes ne sont pas interprétées.'
    : mentorship.status === 'invalid-save' || residence.status === 'invalid-save'
      ? 'Un registre de compagnons est illisible ; les faits qui en dépendent restent à vérifier.' : null;
  const apprentices: SuccessionApprenticeMemoryV6[] = life.apprentices.map(pupil => {
    const record = mentorship.state?.records.find(row => row.id === pupil.id), trial = record?.trialV5;
    const member = residence.state?.members.find(row => row.id === pupil.id);
    const availability = member ? ({ ready: 'Disponible au dernier relevé', recovering: 'Soins au dernier relevé',
      missing: 'Disparu au dernier relevé', suspended: 'Accord suspendu au dernier relevé', dead: 'Mort consignée' } as const)[companionResidenceAvailability(save, member)] : null;
    const stage = trial?.status === 'blooded' ? 'Blooded · reconnaissance personnelle confirmée'
      : trial?.status === 'awaiting-ceremony' ? 'Épreuve revenue · reconnaissance encore à accomplir'
        : trial?.status === 'prepared' ? 'Épreuve proposée · aucun retour personnel validé' : pupil.stage;
    const proof = trial?.receipt ? { mission: MISSION_BY_ID[trial.receipt.native.intent.missionId].title,
      returnedAt: trial.receipt.completedAt,
      witness: expeditionMember(trial.receipt.native.intent.witnessId)?.name ?? 'Témoin enregistré',
      ceremony: trial.ceremony?.kind ?? null } : null;
    return { id: pupil.id, name: pupil.name, stage, trust: pupil.trust,
      ...(pupil.priorCourse ? { priorCourse: pupil.priorCourse } : {}), personalRite: trial?.status ?? 'none', proof, availability };
  });
  return { ...gate, ownerCreatedAt: save.createdAt, hunterName: save.profile.hunterName.trim() || 'Chasseur sans nom',
    rank: life.identity.rank, origin: life.identity.origin, birthClan: life.identity.birthClan,
    historicalRoles: [...new Set(life.identity.roles.map(role => role.startsWith('Enforcer') ? 'Enforcer'
      : role.startsWith('Fédération') ? 'Chef de fédération' : role.startsWith('Mentor') ? 'Mentor' : role))],
    apprentices, memoryWarning, maskLabel: heritageMaskLabelV152(gate.testament?.maskId ?? null),
    weaponLabel: heritageWeaponLabelV152(gate.testament?.weaponId ?? null), bonusHonor: HERITAGE_BONUS_HONOR_V152 };
}
