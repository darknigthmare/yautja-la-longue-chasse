import manifest from '../data/clanWarDirectionalArtV236.json';
import type { CombatFrameV235 } from './clanWarCombatArtV235';

export type RtsSpriteDirectionV236 = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE';
export interface DirectionalArtV236 {
  unitId: string; label: string; direction: RtsSpriteDirectionV236; motion: 'idle';
  fps: number; referenceBodyHeight: number; provenance: string; frames: CombatFrameV235[];
}
const directions: RtsSpriteDirectionV236[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export const CLAN_WAR_DIRECTIONAL_ART_V236 = manifest.entries as unknown as DirectionalArtV236[];

/** Heading is in continuous world space. Project its ground vector before
 * choosing a view; selecting by the world angle would rotate the art 45°. */
export function rtsSpriteDirectionV236(facing: number): RtsSpriteDirectionV236 {
  if (!Number.isFinite(facing)) return 'SE';
  const x = Math.cos(facing), y = Math.sin(facing);
  const projectedAngle = Math.atan2((x + y) * .38, (x - y) * .74);
  return directions[(Math.round(projectedAngle / (Math.PI / 4)) + 8) % 8];
}

export function resolveDirectionalArtV236(unitId: string, facing: number): DirectionalArtV236 | null {
  const direction = rtsSpriteDirectionV236(facing);
  return CLAN_WAR_DIRECTIONAL_ART_V236.find(entry => entry.unitId === unitId && entry.direction === direction) ?? null;
}
