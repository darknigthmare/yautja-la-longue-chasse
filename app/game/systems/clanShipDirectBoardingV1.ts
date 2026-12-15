import { SPACE_BATTLE_CONFIG_V1 } from './clanShipSpaceBattleV1';
import { clanShipSpaceOrderAvailability, type ClanShipSpaceEncounter, type ClanShipSpaceOrder } from './clanShipSpaceEncounter';
import type { ShipBoardingResultV1 } from './shipBoardingV1';

export interface DirectBoardingV1 {
  key: string;
  kind: 'interception' | 'recovery';
  turn: number;
  seed: number;
}

/** A report belongs to one legal order, including the expedition and its replayable history. */
export function directBoardingV1(encounter: ClanShipSpaceEncounter,
  pilot?: { encounterId: string; seed: number }, allowed?: readonly ClanShipSpaceOrder[]): DirectBoardingV1 | null {
  if (!pilot?.encounterId || !Number.isSafeInteger(pilot.seed) || encounter.status !== 'active' ||
      encounter.kind === 'escort' || (allowed && !allowed.includes('board')) ||
      !clanShipSpaceOrderAvailability(encounter, 'board').available) return null;
  const { kind, turn, crewRoles, history } = encounter;
  return { kind, turn, seed: pilot.seed, key: JSON.stringify([pilot.encounterId, pilot.seed, kind, turn, crewRoles, history]) };
}

/** Route incidents can reward a safe evacuation. This particular order requires custody of the target. */
export function directBoardingRefusalV1(result: ShipBoardingResultV1): string | null {
  if (!Number.isSafeInteger(result.dishonour) || result.dishonour < 0 ||
      result.dishonour >= SPACE_BATTLE_CONFIG_V1.honour.victoryRefusedAtMarks)
    return 'Le conseil refuse la prise au nom du code d’honneur.';
  if (result.outcome === 'lost') return 'Équipe perdue. Le conseil attend un nouvel ordre.';
  if (result.outcome === 'withdrawn') return 'L’équipe s’est repliée sans revendiquer la coque.';
  if (result.outcome !== 'captured' || result.shipFate !== 'prize' || result.returnedToAirlock !== true ||
      result.aftermathV9 || result.reactorDisarmedV5 || result.sabotageMethod !== undefined)
    return 'Le contrat exige la prise du bâtiment et le retour au sas. Aucune prise enregistrée.';
  return null;
}
