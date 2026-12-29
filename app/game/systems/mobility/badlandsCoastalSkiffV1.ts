import type { SaveGame } from '../../types';
import { confirmedMainlineYearV1 } from '../galacticChronologyV1';

import {BADLANDS_COASTAL_SKIFF_V1} from './coastalModelV1';
export {BADLANDS_COASTAL_SKIFF_V1};

export function badlandsCoastalSkiffRefusalV1(
  save: Pick<SaveGame, 'createdAt'> & Partial<Pick<SaveGame, 'spaceRoutesV159'>>,
): string | null {
  const year = confirmedMainlineYearV1({
    createdAt: save.createdAt, spaceRoutesV159: save.spaceRoutesV159 ?? null,
  });
  return year !== null && year >= BADLANDS_COASTAL_SKIFF_V1.minimumYear
    ? null
    : 'Ce skiff de la côte appartient à l’âge lointain. Les voyages confirmés de ta chronologie doivent avoir atteint cette époque.';
}
