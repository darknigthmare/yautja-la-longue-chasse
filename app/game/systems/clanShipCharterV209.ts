import type { ClanShipContractId, ClanShipNpcId, ClanShipOperationsState } from './clanShipOperations';
import type { ClanShipRoomId } from './clanShipDocking';

export interface ClanShipCharter {
  version: 1;
  provisions: number;
  materials: number;
  hull: number;
  morale: number;
  fatigue: Partial<Record<ClanShipNpcId, number>>;
}
export type CharterOrder =
  | { kind: 'unload' | 'repair' | 'share' }
  | { kind: 'relieve'; member: ClanShipNpcId };

export const CHARTER_LIMIT = 100;
export const CREW_REST_LIMIT = 75;
const clamp = (n: number) => Math.min(CHARTER_LIMIT, Math.max(0, n));
const deduction = (contract: ClanShipContractId) => contract === 'space-collective-escort' ? 14 : 8;
const integerPercent = (v: unknown) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= CHARTER_LIMIT;
const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Campaign tuning of the original clan; balances are only materialised after a real action. */
export function charterOf(state: Pick<ClanShipOperationsState, 'charter'>): ClanShipCharter {
  return state.charter ?? { version: 1, provisions: 64, materials: 48, hull: 86, morale: 66, fatigue: {} };
}

export function inspectCharter(raw: unknown, recruited: readonly unknown[]): 'valid' | 'invalid' | 'future' {
  if (object(raw) && Number.isSafeInteger(raw.version) && Number(raw.version) > 1) return 'future';
  if (!object(raw) || raw.version !== 1 || Object.keys(raw).length !== 6 ||
      ![raw.provisions, raw.materials, raw.hull, raw.morale].every(integerPercent) || !object(raw.fatigue)) return 'invalid';
  return Object.entries(raw.fatigue).every(([id, fatigue]) => recruited.includes(id) && integerPercent(fatigue)) ? 'valid' : 'invalid';
}

export function charterDepartureIssue(charter: ClanShipCharter, id: ClanShipContractId): string | null {
  if (charter.provisions < deduction(id)) return 'Vivres insuffisants. Décharge un lot de ravitaillement au hangar.';
  if (charter.hull < (id === 'space-interception' || id === 'space-collective-escort' ? 50 : 25))
    return 'Le bord suspend ce départ. Consolide la coque au hangar.';
  if (charter.morale < 25) return 'L’équipage demande une halte. Partage les vivres à la table du conseil.';
  return null;
}

export function charterOnDeparture(charter: ClanShipCharter, id: ClanShipContractId, crew: readonly ClanShipNpcId[]): ClanShipCharter {
  const fatigue = { ...charter.fatigue };
  for (const member of crew) fatigue[member] = clamp((fatigue[member] ?? 0) + 18);
  return { ...charter, provisions: clamp(charter.provisions - deduction(id)), hull: clamp(charter.hull - 3), fatigue };
}

export function charterOnReturn(charter: ClanShipCharter, outcome: 'victory' | 'defeat' | 'withdrawn',
  turns: number, crew: readonly ClanShipNpcId[]): ClanShipCharter {
  const fatigue = { ...charter.fatigue };
  for (const member of crew) fatigue[member] = clamp((fatigue[member] ?? 0) + Math.min(18, turns * 2));
  return { ...charter, morale: clamp(charter.morale + (outcome === 'victory' ? 9 : outcome === 'defeat' ? -14 : -6)),
    hull: clamp(charter.hull - (outcome === 'defeat' ? 8 : 1)), fatigue };
}

export function charterOrder(state: ClanShipOperationsState, order: CharterOrder, room: ClanShipRoomId, available: readonly ClanShipNpcId[]):
  { value: ClanShipCharter; message: string } | { issue: string } {
  const charter = charterOf(state);
  if (!state.mandateAccepted) return { issue: 'Le conseil doit d’abord te confier son mandat.' };
  if (state.spaceEncounter?.status === 'active') return { issue: 'Attends le retour de la formation avant de réaffecter le bord.' };
  if (room !== (order.kind === 'share' ? 'conseil' : order.kind === 'relieve' ? 'soins' : 'hangar'))
    return { issue: 'Rejoins le poste indiqué pour effectuer ce travail.' };
  switch (order.kind) {
    case 'unload':
      if (charter.provisions === 100 && charter.materials === 100) return { issue: 'Les deux soutes sont pleines.' };
      return { value: { ...charter, provisions: clamp(charter.provisions + 24), materials: clamp(charter.materials + 16) },
        message: 'Le lot de ravitaillement est déchargé dans les soutes collectives.' };
    case 'repair':
      if (charter.materials < 12 || charter.hull === 100) return { issue: 'La réparation demande une coque usée et 12 unités de matériaux.' };
      return { value: { ...charter, materials: charter.materials - 12, hull: clamp(charter.hull + 20) },
        message: 'Les renforts ont été posés. La coque du navire est consolidée.' };
    case 'share':
      if (charter.provisions < 8 || charter.morale === 100) return { issue: 'La halte demande 8 unités de vivres et un équipage à soutenir.' };
      return { value: { ...charter, provisions: charter.provisions - 8, morale: clamp(charter.morale + 15) },
        message: 'À la table de charte, les membres du bord ont partagé leurs rations.' };
    case 'relieve': {
      const before = charter.fatigue[order.member] ?? 0;
      if (!state.recruitedNpcIds.includes(order.member) || !available.includes(order.member) || before <= 0 || charter.provisions < 4)
        return { issue: 'La relève exige un membre fatigué présent à bord et 4 unités de vivres.' };
      return { value: { ...charter, provisions: charter.provisions - 4,
        fatigue: { ...charter.fatigue, [order.member]: clamp(before - 40) } }, message: 'Le membre rejoint les couchettes après son passage aux soins.' };
    }
  }
}
