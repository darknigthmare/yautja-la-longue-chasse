/** Version dispatch for the same campaign extension. Existing V1 sorties keep
 * their original scene and checkpoint until their confirmed return. */
import { normalizePlanetaryExpeditionsV1, type PlanetaryExpeditionsV1,
  type PlanetaryExpeditionActiveV1 } from './planetaryExpeditionV1';
import { normalizePlanetaryExpeditionsV2, type PlanetaryExpeditionsV2,
  type PlanetaryExpeditionActiveV2 } from './planetaryExpeditionV2';
import { normalizePlanetaryExpeditionsV3, type PlanetaryExpeditionsV3,
  type PlanetaryExpeditionActiveV3 } from './planetaryExpeditionV3';
import { normalizePlanetaryExpeditionsV4, type PlanetaryExpeditionsV4,
  type PlanetaryExpeditionActiveV4 } from './planetaryExpeditionV4';

export type PlanetaryExpeditionJournalV2 = PlanetaryExpeditionsV1 | PlanetaryExpeditionsV2 | PlanetaryExpeditionsV3 | PlanetaryExpeditionsV4;
export type PlanetaryActiveSceneV2 = PlanetaryExpeditionActiveV1 | PlanetaryExpeditionActiveV2 | PlanetaryExpeditionActiveV3 | PlanetaryExpeditionActiveV4;

export function normalizePlanetaryExpeditionJournalV2(raw: unknown, ownerCreatedAt: string): PlanetaryExpeditionJournalV2 | null {
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'version' in raw && raw.version === 4)
    return normalizePlanetaryExpeditionsV4(raw, ownerCreatedAt);
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'version' in raw && raw.version === 3)
    return normalizePlanetaryExpeditionsV3(raw, ownerCreatedAt);
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'version' in raw && raw.version === 2)
    return normalizePlanetaryExpeditionsV2(raw, ownerCreatedAt);
  return normalizePlanetaryExpeditionsV1(raw, ownerCreatedAt);
}

export function isPlanetaryExpeditionActiveV2(active: PlanetaryActiveSceneV2): active is PlanetaryExpeditionActiveV2 | PlanetaryExpeditionActiveV3 | PlanetaryExpeditionActiveV4 {
  return 'allocatedCampKit' in active;
}

export function isPlanetaryExpeditionActiveV3(active: PlanetaryActiveSceneV2): active is PlanetaryExpeditionActiveV3 {
  return 'encounterVersion' in active && active.encounterVersion === 3;
}

export function isPlanetaryExpeditionActiveV4(active: PlanetaryActiveSceneV2): active is PlanetaryExpeditionActiveV4 {
  return 'encounterVersion' in active && active.encounterVersion === 4;
}
