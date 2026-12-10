/** Version dispatch for the same campaign extension. Existing V1 sorties keep
 * their original scene and checkpoint until their confirmed return. */
import { normalizePlanetaryExpeditionsV1, type PlanetaryExpeditionsV1,
  type PlanetaryExpeditionActiveV1 } from './planetaryExpeditionV1';
import { normalizePlanetaryExpeditionsV2, type PlanetaryExpeditionsV2,
  type PlanetaryExpeditionActiveV2 } from './planetaryExpeditionV2';

export type PlanetaryExpeditionJournalV2 = PlanetaryExpeditionsV1 | PlanetaryExpeditionsV2;
export type PlanetaryActiveSceneV2 = PlanetaryExpeditionActiveV1 | PlanetaryExpeditionActiveV2;

export function normalizePlanetaryExpeditionJournalV2(raw: unknown, ownerCreatedAt: string): PlanetaryExpeditionJournalV2 | null {
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'version' in raw && raw.version === 2)
    return normalizePlanetaryExpeditionsV2(raw, ownerCreatedAt);
  return normalizePlanetaryExpeditionsV1(raw, ownerCreatedAt);
}

export function isPlanetaryExpeditionActiveV2(active: PlanetaryActiveSceneV2): active is PlanetaryExpeditionActiveV2 {
  return 'allocatedCampKit' in active;
}
