import manifest from '../data/clanWarDirectionalArtV236.json';
import motionManifest from '../data/clanWarDirectionalMotionV244.json';
import type { CombatFrameV235 } from './clanWarCombatArtV235';

export type RtsSpriteDirectionV236 = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE';
export interface DirectionalArtV236 {
  unitId: string; label: string; direction: RtsSpriteDirectionV236; motion: 'idle';
  fps: number; referenceBodyHeight: number; provenance: string; frames: CombatFrameV235[];
}
const directions: RtsSpriteDirectionV236[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export const CLAN_WAR_DIRECTIONAL_ART_V236 = manifest.entries as unknown as DirectionalArtV236[];

/** Newly drawn motion frames retain the same character and screen-space
 * direction as the V236 turnaround. A still is never returned as a walk. */
export interface DirectionalMotionArtV244 {
  unitId: string; label: string; direction: RtsSpriteDirectionV236; motion: 'walk';
  fps: number; referenceBodyHeight: number; provenance: string;
  identityFamily: string; strideWorld?: number; frames: CombatFrameV235[];
}
export const CLAN_WAR_DIRECTIONAL_MOTION_V244 = motionManifest.entries as unknown as DirectionalMotionArtV244[];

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

export function resolveDirectionalMotionV244(unitId: string, facing: number): DirectionalMotionArtV244 | null {
  const direction = rtsSpriteDirectionV236(facing);
  return CLAN_WAR_DIRECTIONAL_MOTION_V244.find(entry => entry.unitId === unitId && entry.direction === direction && entry.frames.length > 1) ?? null;
}

/** Simulation time freezes the cycle during pause. Reduced motion selects
 * its first pose without changing the character's direction. */
export function directionalMotionFrameV244(art: DirectionalMotionArtV244, seconds: number, reducedMotion = false): CombatFrameV235 {
  const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return art.frames[reducedMotion ? 0 : Math.floor(time * Math.max(1, art.fps)) % art.frames.length];
}

export interface DirectionalTravelV244 {
  time: number; x: number; y: number; level: number; distance: number; moving: boolean;
}

/** Presentation-only travel. Waiting on a route never advances the gait, and
 * repositioning on load or between levels does not animate a long stride. */
export function updateDirectionalTravelV244(previous: DirectionalTravelV244 | undefined,
  position: { time: number; x: number; y: number; level?: number }): DirectionalTravelV244 {
  const { time, x, y } = position, level = position.level ?? 0;
  const fresh = { time, x, y, level, distance: 0, moving: false };
  if (!previous || ![time, x, y].every(Number.isFinite) || time < previous.time || level !== previous.level) return fresh;
  if (time === previous.time && x === previous.x && y === previous.y) return previous;
  const delta = Math.hypot(x - previous.x, y - previous.y), elapsed = time - previous.time;
  if (elapsed <= 0 || elapsed > 1 || delta > Math.max(64, elapsed * 120)) return fresh;
  return { ...fresh, distance: previous.distance + delta, moving: delta > .001 };
}

export function directionalTravelFrameV244(art: DirectionalMotionArtV244, distance: number, reducedMotion = false): CombatFrameV235 {
  const travel = Number.isFinite(distance) ? Math.max(0, distance) : 0;
  const stride = Math.max(1, art.strideWorld ?? 36);
  return art.frames[reducedMotion ? 0 : Math.floor(travel / stride * art.frames.length) % art.frames.length];
}
