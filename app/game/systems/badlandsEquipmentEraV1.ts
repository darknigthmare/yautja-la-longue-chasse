import type { SaveGame } from '../types';
import { confirmedMainlineYearV1 } from './galacticChronologyV1';

/** Shared by the general armory writer, coastal preparation and its UI.
 * Model selection does not grant inventory; old saved choices stay intact.
 */
export const BADLANDS_NATIVE_ARSENAL_IDS_V1 = [
  'dek-training-wrist-blades', 'dek-combistick-badlands', 'dek-sword-badlands',
  'dek-bow-badlands', 'dek-whip-neca', 'kwei-combi-sword-neca', 'kwei-shield-badlands',
] as const;

export function isBadlandsArsenalModelV1(id: string): boolean {
  return BADLANDS_NATIVE_ARSENAL_IDS_V1.some(model => model === id);
}

/** 2400 is the project's proposed far-future milestone, not a film date. */
export function badlandsEquipmentEraV1(save: Pick<SaveGame, 'createdAt' | 'spaceRoutesV159'>) {
  const year = confirmedMainlineYearV1(save);
  const available = year !== null && year >= 2400;
  return { available, year,
    label: available ? 'Équipement de l’âge lointain disponible' : 'Modèles de l’âge lointain',
    detail: available
      ? 'Les modèles Badlands peuvent être préparés avec les familles que tu possèdes déjà.'
      : 'Le comptoir conserve ces formes pour l’âge lointain de ta chronologie. Tu peux explorer la côte dès maintenant avec ton équipement actuel.',
  };
}
