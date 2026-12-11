import type { ReservePreyDefinitionV1 } from './reserveHuntCatalogueV1';

/** Display envelopes relative to the 198 px hunter rig. These are game scale
 * choices, not claims of canonical creature measurements. Atlas aspect ratios
 * and foot pivots remain authoritative inside each envelope. */
export function reserveHuntPreyDimensionsV3(prey: ReservePreyDefinitionV1) {
  if (prey.species === 'human') return { width: 240, maxHeight: 176 };
  if (prey.species === 'synthetic') return { width: 248, maxHeight: 184 };
  if (prey.species === 'yautja') return { width: 278, maxHeight: 210 };
  if (prey.species === 'flora') return { width: 218, maxHeight: 160 };
  if (prey.transport === 'heavy') return { width: 356, maxHeight: 270 };
  if (prey.cargo >= 3) return { width: 280, maxHeight: 215 };
  return { width: 218, maxHeight: 158 };
}
export function reserveHuntSupportDimensionsV3(kind: 'mount' | 'hound' | 'acolyte') {
  return kind === 'mount' ? { width: 340, maxHeight: 238 }
    : kind === 'hound' ? { width: 178, maxHeight: 122 } : { width: 122, maxHeight: 183 };
}
