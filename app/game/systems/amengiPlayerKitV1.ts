import { appearanceForPreset } from '../hunterLore';
import type { HunterAppearance, Loadout, PlayerInventory, SaveGame } from '../types';

export interface AmengiPlayerKitV1 {
  name: string;
  description: string;
  appearance: HunterAppearance;
  loadout: Loadout;
  inventory: PlayerInventory;
}

/** A memory borrows an isolated kit. No field from it is ever merged into the
 * present save: gear, ammunition, appearance, upgrades and injury stay local.
 * Pre-uprising clothing and tools are original adaptations; the modular body
 * remains an approximation, not an approved 1:1 animation of the NECA figure. */
export function amengiPlayerKitV1(save: Pick<SaveGame, 'appearance' | 'loadout' | 'inventory'>,
  missionKey: string): AmengiPlayerKitV1 {
  if (!missionKey.startsWith('AME-A-')) return {
    name: 'Ton chasseur', description: 'Ton équipement actuel accompagne cette sortie.',
    appearance: structuredClone(save.appearance), loadout: structuredClone(save.loadout),
    inventory: structuredClone(save.inventory),
  };
  const firstHunter = missionKey === 'AME-A-M10';
  const loadout: Loadout = {
    armorId: 'scout', weaponIds: firstHunter ? ['polearm', 'wristblades'] : ['combistick', 'hook'],
    gearIds: ['snare', 'netgun'],
  };
  const appearance: HunterAppearance = {
    ...appearanceForPreset('alpha'),
    biomaskId: firstHunter ? 'mask-edition-archive-phg-alpha-archive-a' : null,
    trophyAdornmentId: 'none', backpackIdV180: 'none', backArmorIdV180: 'none',
    dreadAdornmentIdV180: 'none',
    ...(firstHunter ? { producedArsenalSelections: {
      polearm: 'alpha-hunting-staff', wristblades: 'alpha-wrist-blades',
    } } : {}),
  };
  const zero = <T extends string>(source: Record<T, number>) =>
    Object.fromEntries(Object.keys(source).map(id => [id, 0])) as Record<T, 0>;
  const inventory: PlayerInventory = {
    fieldToolIds: [], unlockedWeaponIds: [...loadout.weaponIds],
    unlockedGearIds: [...loadout.gearIds], unlockedArmorIds: ['scout'],
    weaponUpgrades: zero(save.inventory.weaponUpgrades),
    gearUpgrades: zero(save.inventory.gearUpgrades), armorUpgrades: zero(save.inventory.armorUpgrades),
  };
  return { name: firstHunter ? 'Kaail · le Premier Chasseur' : 'Kaail · la révolte',
    description: firstHunter
      ? 'Le souvenir restitue les armes osseuses et le masque de l’Alpha. Les objets restent dans la mémoire.'
      : 'Un bâton, un crochet et des pièges récupérés accompagnent la révolte. Le masque final apparaît dans le dernier souvenir.',
    appearance, loadout, inventory };
}
