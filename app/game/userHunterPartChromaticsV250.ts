import type { ChromaticChannelV113 } from './hunterChromaticsV113';
import { hunterFarGreaveColorPieceV178, type HunterPieceIdV146 } from './hunterPiecesV146';
import type { HunterAppearance } from './types';
import type { UserHunterSlot } from './userHunterVariants';

export interface UserHunterPartChromaticV250 {
  channel: ChromaticChannelV113;
  piece: HunterPieceIdV146;
}
const SKIN_SLOTS = new Set<UserHunterSlot>(['head', 'torso', 'pelvis', 'upper-arm-back', 'upper-arm-front',
  'forearm-back', 'forearm-front', 'hand-back', 'hand-front', 'thigh-back', 'thigh-front',
  'shin-back', 'shin-front', 'foot-back', 'foot-front']);
const EQUIPMENT: Partial<Record<UserHunterSlot, UserHunterPartChromaticV250>> = {
  mask: { channel: 'biomask', piece: 'biomask' }, dreads: { channel: 'dreads', piece: 'dreads' },
  'head-mark': { channel: 'skin', piece: 'skin-pattern' }, 'face-cover': { channel: 'outfit', piece: 'cape' },
  chest: { channel: 'armor', piece: 'chest' }, 'chest-accent': { channel: 'armor', piece: 'chest' },
  'shoulder-back': { channel: 'armor', piece: 'shoulder' }, 'shoulder-front': { channel: 'armor', piece: 'shoulder' },
  'upper-arm-armor-back': { channel: 'armor', piece: 'shoulder' }, 'upper-arm-armor-front': { channel: 'armor', piece: 'shoulder' },
  'gauntlet-back': { channel: 'armor', piece: 'gauntlet' }, 'gauntlet-front': { channel: 'armor', piece: 'gauntlet' },
  'glove-back': { channel: 'armor', piece: 'bracer' }, 'glove-front': { channel: 'armor', piece: 'bracer' },
  belt: { channel: 'armor', piece: 'belt' }, loincloth: { channel: 'outfit', piece: 'belt' },
  'hip-clothing': { channel: 'outfit', piece: 'belt' },
  'thigh-armor-back': { channel: 'armor', piece: 'thigh' }, 'thigh-armor-front': { channel: 'armor', piece: 'thigh' },
  'knee-back': { channel: 'armor', piece: 'knee' }, 'knee-front': { channel: 'armor', piece: 'knee' },
  'greave-front': { channel: 'armor', piece: 'shin' }, 'foot-armor-front': { channel: 'armor', piece: 'shin' },
  'thigh-clothing-back': { channel: 'outfit', piece: 'fishnet' }, 'thigh-clothing-front': { channel: 'outfit', piece: 'fishnet' },
  'shin-clothing-back': { channel: 'outfit', piece: 'fishnet' }, 'shin-clothing-front': { channel: 'outfit', piece: 'fishnet' },
  cape: { channel: 'outfit', piece: 'cape' }, 'neck-wrap': { channel: 'outfit', piece: 'cape' },
  trophies: { channel: 'outfit', piece: 'trophies' },
};

/** Only explicit V113/V146 colours/materials are consumed by the renderers.
 * No native skin/armour/dread preset filter is assigned to photographic cutouts.
 * Unknown accessory materials (for example a biological back appendage) keep
 * their source pixels instead of borrowing a metal or skin category.
 */
export function userHunterPartChromaticsV250(slot: UserHunterSlot,
  appearance: Pick<HunterAppearance, 'piecesV146'>): UserHunterPartChromaticV250 | undefined {
  if (SKIN_SLOTS.has(slot)) return { channel: 'skin', piece: 'skin' };
  if (slot === 'greave-back' || slot === 'foot-armor-back') return { channel: 'armor', piece: hunterFarGreaveColorPieceV178(appearance) };
  return EQUIPMENT[slot];
}
