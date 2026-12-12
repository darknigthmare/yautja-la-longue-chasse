import { DEFAULT_HUNTER_APPEARANCE } from '../../app/game/save';
import { USER_HUNTER_VARIANTS, selectUserHunterVariant } from '../../app/game/userHunterVariants';
import type { HunterAppearance } from '../../app/game/types';
export { solveCanopyCarryPoseV264, canopyCompactBottomV264, CANOPY_CARRY_FIT_V264,
  canopyDorsalLiftV264, drawCanopyCarriedV264 } from '../../app/game/homeworldCanopyCarryPresentationV264';
export { solveCanopyCarryPoseV262, drawCanopyCarriedV262, canopyCarryFootFrameV262 } from '../../app/game/homeworldCanopyCarryPresentationV262';
export { createCanopyCarryV262 } from '../../app/game/systems/homeworldCanopyCarryModelV262';
export { invertAffine, transformPoint } from '../../app/game/hunterRig';
export { mountedHunterContactOffsets } from '../../app/game/hunterMountedPose';
export { traversalAvatarLayersV246, traversalInspectionAppearanceV260 } from '../../app/game/homeworldTraversalAvatarV246';
export const CARRY_BODIES_V264 = ['classic', 'elder', 'super', 'feral', 'huntress', 'young',
  'series03-bone-crown-lineart', 'observations-spiked-tail'] as const;
export function carryVisualV264(id: string, inspection = true) {
  const base = { ...DEFAULT_HUNTER_APPEARANCE, trophyAdornmentId: 'none' as const };
  const appearance = USER_HUNTER_VARIANTS.some(v => v.id === id) ? selectUserHunterVariant(base, id)
    : { ...base, bodyMorphId: id as HunterAppearance['bodyMorphId'] };
  return { appearance, armorId: 'scout' as const, weaponIds: [], inspectionHideEquipmentV260: inspection };
}
