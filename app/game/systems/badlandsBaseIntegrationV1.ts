import type { SaveGame } from '../types';
import { usesHomeworldYouthAppearanceV69 } from './homeworldAccessV69';
import { canEnterHomeworldRegionV68 } from './homeworldRegionsV68';
import { homeworldRegionHuntLockedReasonV1 } from './homeworldRegionHuntV1';
import { nearestHomeworldPointV77 } from './homeworldWorldV77';
export { BADLANDS_NATIVE_ARSENAL_IDS_V1, badlandsEquipmentEraV1 } from './badlandsEquipmentEraV1';

/** A coastal trail belonging to the existing desert, not an eleventh region.
 * Names, access rules and the route are original La Longue Chasse content. */
export const BADLANDS_HOMEWORLD_TRAIL_V1 = Object.freeze({
  id: 'badlands-prime-coast-native-v1',
  parentRegionId: 'glass-desert',
  label: 'Littoral des Strates',
  contact: 'Vek’shan',
  contactRole: 'Pisteur du Village des Citernes',
  request: 'Les porteurs ont quitté le rivage après deux charges près des dalles. Relève les traces, dégage leur passage et reviens avec ce que tu as vu.',
  brief: 'Une piste du Désert de Verre descend jusqu’aux salines et aux falaises maritimes. La côte reste sur Yautja Prime ; Genna est un autre monde.',
} as const);

export function atBadlandsDesertThresholdV1(save: Pick<SaveGame, 'homeworld' | 'createdAt'>): boolean {
  const place = save.homeworld.locationV77;
  return !!place && place.ownerCreatedAt === save.createdAt && !place.interiorId &&
    nearestHomeworldPointV77(place.levelId, place.exterior)?.regionId === BADLANDS_HOMEWORLD_TRAIL_V1.parentRegionId;
}

export function badlandsBaseDepartureRefusalV1(save: SaveGame): string | null {
  if (usesHomeworldYouthAppearanceV69(save)) return 'Le littoral se parcourt seul après le rite Blooded. Rejoins d’abord ton maître.';
  const region = canEnterHomeworldRegionV68(save, BADLANDS_HOMEWORLD_TRAIL_V1.parentRegionId);
  if (!region.allowed) return region.reason;
  const reason = homeworldRegionHuntLockedReasonV1(BADLANDS_HOMEWORLD_TRAIL_V1.parentRegionId, save.homeworld.expeditions);
  if (reason) return reason;
  if (save.homeworldPassageV67 && save.homeworldPassageV67.status !== 'at-city') return 'Reviens au seuil de la cité par le passage engagé avant de partir vers le littoral.';
  if (save.homeworldRegionV68 && save.homeworldRegionV68.status !== 'at-city') return 'Achève ton retour du village avant de rejoindre le littoral.';
  if (save.spaceRoutesV159?.trip) return 'Achève ton trajet spatial avant de rejoindre le littoral du monde natal.';
  if (save.clanShipDocking && save.clanShipDocking.status !== 'free-flight') return 'Retourne dans ton vaisseau et désamarre du Clan Ship avant cette sortie sur le monde natal.';
  if (save.mobilityV1?.active || save.mountRidesV156?.active) return 'Ramène ton véhicule ou ta monture avant la sortie à pied.';
  return null;
}
