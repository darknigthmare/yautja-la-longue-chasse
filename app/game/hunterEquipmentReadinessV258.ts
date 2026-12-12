import { officialEquipmentImageReadyV258, type HunterOfficialEquipmentLayerV258,
  type OfficialEquipmentImageV258 } from './hunterOfficialEquipmentV258';
import { producedArsenalVisualsFor, producedArsenalWristbladeBone } from './producedArsenal';
import { modularWeaponKit } from './modularWeapons';
import type { HunterAppearance, WeaponId } from './types';

/** Loading and painting use the same wrist owner. Inactive cosmetic sources
 * cannot block another ready plate or the complete mounted composition. */
export function hunterWristComputerBlockedV258(appearance: HunterAppearance, weaponIds: readonly WeaponId[]): boolean {
  return weaponIds.includes('wrist-gauntlet') || weaponIds.includes('wrist-shield')
    || weaponIds.includes('wristblades') && producedArsenalVisualsFor(appearance, 'wristblades')
      .some(visual => producedArsenalWristbladeBone(visual) === 'armFrontLower' && !!modularWeaponKit(visual.id)?.includesHousing);
}

/** A cuff and its current lid are one visible assembly. An incomplete assembly
 * cannot remove the original equipment or leave a floating lid on the actor. */
export function readyOfficialEquipmentLayersV258(layers: readonly HunterOfficialEquipmentLayerV258[],
  imageFor: (source: OfficialEquipmentImageV258) => CanvasImageSource | null | undefined,
): readonly HunterOfficialEquipmentLayerV258[] {
  const unavailable = new Set(layers.filter(layer => !officialEquipmentImageReadyV258(imageFor(layer.visual), layer.visual))
    .map(layer => layer.referenceId));
  return layers.filter(layer => !unavailable.has(layer.referenceId));
}
