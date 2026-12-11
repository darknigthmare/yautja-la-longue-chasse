/** Resolve the departure's selected dorsal equipment at the UI/save boundary.
 * Replay receives only the recorded boolean; it never loads the art catalogue. */
import { userHunterVariantParts } from '../userHunterVariants';
import { mountedHunterCarryLayers } from '../hunterMountedCarry';
import { goldenAngelScabbardSelectedV252 } from '../hunterGoldenAngelScabbardV252';
import { solveHunterRig } from '../hunterRig';
import type { HunterAppearance, WeaponId } from '../types';

const bind = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
export function canopyCarryBackBlockedV262(appearance: HunterAppearance, weaponIds: readonly WeaponId[] = []): boolean {
  return !!appearance.officialSelectionsV181?.dos
    || !!appearance.backpackIdV180 && appearance.backpackIdV180 !== 'none'
    || userHunterVariantParts(appearance).some(part => part.slot === 'backpack')
    || weaponIds.includes('sword') && goldenAngelScabbardSelectedV252(appearance)
    || mountedHunterCarryLayers(appearance, weaponIds, bind).some(layer => layer.position === 'back');
}
