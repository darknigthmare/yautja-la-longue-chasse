/** Departure-only equipment policy. Replay keeps the recorded V262 boolean;
 * loading or failing an image never changes possession or frees a dorsal slot. */
import type { HunterAppearance, WeaponId } from '../types';
import { WEAPON_BY_ID } from '../data';
import { HUNTER_BACKPACKS_V180 } from '../hunterCustomizationV180';
import { officialVariantByIdV181 } from '../hunterOfficialVariantsV181';
import { hunterOfficialModularPartV250 } from '../hunterOfficialModularPartsV250';
import { userHunterVariantParts } from '../userHunterVariants';
import { mountedHunterCarryLayers } from '../hunterMountedCarry';
import { FERAL_BACKPACK_V253, feralBackpackSelectedV253 } from '../hunterFeralBackpackV253';
import { goldenAngelScabbardV252 } from '../hunterGoldenAngelScabbardV252';
import { selectedProducedArsenal } from '../producedArsenal';
import { solveHunterRig } from '../hunterRig';

export interface CanopyCarryBlockerV265 {
  readonly kind: 'backpack' | 'module' | 'scabbard' | 'weapon';
  readonly id: string;
  readonly label: string;
}
export interface CanopyCarryEquipmentV265 {
  readonly blocked: boolean;
  readonly blockers: readonly CanopyCarryBlockerV265[];
  /** References retained in the workshop which do not add an active dorsal layer. */
  readonly rememberedReferences: readonly { readonly id: string; readonly label: string }[];
}

const bind = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });

/** Use the same selected sources and replacement rules as traversal. An archive
 * reference alone does not equip its unillustrated model. Explicit V180 packs
 * remain reserved even though their current rear view is only a diagram. */
export function canopyCarryEquipmentV265(appearance: HunterAppearance,
  weaponIds: readonly WeaponId[] = []): CanopyCarryEquipmentV265 {
  const blockers: CanopyCarryBlockerV265[] = [];
  const sources = new Set<string>(), activeReferences = new Set<string>();
  const add = (source: string, blocker: CanopyCarryBlockerV265) => {
    if (!sources.has(source)) { sources.add(source); blockers.push(blocker); }
  };
  const pack = HUNTER_BACKPACKS_V180.find(item => item.id === appearance.backpackIdV180 && item.id !== 'none');
  if (pack) add('selection:' + pack.id, { kind: 'backpack', id: pack.id, label: pack.label });

  const feral = feralBackpackSelectedV253(appearance);
  if (feral) {
    add(FERAL_BACKPACK_V253.source.src, { kind: 'backpack', id: FERAL_BACKPACK_V253.source.assetId,
      label: FERAL_BACKPACK_V253.label });
    activeReferences.add(FERAL_BACKPACK_V253.referenceId);
  }
  // The actual Feral layer replaces the modular backpack; it does not remove
  // that remembered module from the appearance or replace any other equipment.
  const modules = userHunterVariantParts(appearance).filter(part => part.slot === 'backpack' && !feral);
  for (const part of modules) add(part.src, { kind: 'module', id: part.id, label: part.name });

  const scabbard = goldenAngelScabbardV252(appearance, weaponIds, bind, { handsOccupied: true });
  if (scabbard) {
    const sheath = scabbard.layers.find(layer => layer.role === 'sheath')!;
    add(sheath.visual.src, { kind: 'scabbard', id: sheath.visual.id,
      label: officialVariantByIdV181(scabbard.referenceId)?.label ?? 'Fourreau dorsal Golden Angel' });
    activeReferences.add(scabbard.referenceId);
    // Its stowed hilt and the generic sword are components of this one assembly.
    for (const layer of scabbard.layers) sources.add(layer.visual.src);
  }
  const carried = mountedHunterCarryLayers(appearance,
    scabbard ? weaponIds.filter(id => id !== 'sword') : weaponIds, bind);
  for (const layer of carried) if (layer.position === 'back') {
    const entry = selectedProducedArsenal(appearance, layer.equipmentId);
    add(layer.src, { kind: 'weapon', id: entry?.id ?? layer.equipmentId,
      label: entry?.label ?? WEAPON_BY_ID[layer.equipmentId].name });
  }

  const rememberedReferences = (['dos', 'dos-ornement'] as const).flatMap(slot => {
    const reference = officialVariantByIdV181(appearance.officialSelectionsV181?.[slot]);
    if (!reference || reference.slot !== slot || activeReferences.has(reference.id)) return [];
    const link = hunterOfficialModularPartV250(reference.id);
    if (link?.parts.some(part => modules.some(active => active.id === part.id && active.src === part.src))) return [];
    return [{ id: reference.id, label: reference.label }];
  });
  return { blocked: blockers.length > 0, blockers, rememberedReferences };
}
