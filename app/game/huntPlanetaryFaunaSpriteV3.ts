import type { HuntAuthoredSpriteV1 } from './systems/huntAuthoredObjectivesV1';

/** Two existing cargo-borne identities. Frames are reused unchanged from S2;
 * a new individual or palette never counts as a new species or animation. */
export const HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3 = [
  'common--interplanetary-scavenger',
  'common--spore-tick',
] as const;
export type HuntPlanetaryFaunaRosterIdV3 = (typeof HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3)[number];

export const HUNT_PLANETARY_FAUNA_FRAME_ORDER_V3 = [
  'idle', 'move-a', 'move-b', 'attack', 'hurt', 'death',
] as const;

export interface HuntPlanetaryFaunaSheetV3 {
  readonly src: string;
  readonly width: 1536;
  readonly height: 192;
  readonly frameWidth: 256;
  readonly frameHeight: 192;
  readonly sourceFacing: 1;
  readonly pivot: Readonly<{ x: 128; y: 185 }>;
  readonly referenceBodyHeight: 185;
  readonly animationFps: number;
  /** Alpha >=16 bounds relative to each 256x192 cell; QA, never per-frame scaling. */
  readonly alphaBounds: readonly (readonly [number, number, number, number])[];
  readonly sourceGitSha: string;
  readonly sourceSha256: string;
}

export const HUNT_PLANETARY_FAUNA_SHEETS_V3 = {
  'common--interplanetary-scavenger': {
    src: '/game/sprites/v8/ecology/common/interplanetary-scavenger-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 8,
    alphaBounds: [[46, 24, 158, 160], [43, 33, 164, 152], [39, 26, 172, 159],
      [14, 63, 221, 122], [48, 23, 154, 162], [20, 117, 209, 67]],
    sourceGitSha: 'd5ff834fb2add9b4ebaafecc4d7aecc664944b64',
    sourceSha256: '3134ce89c4f0f078c94e99cdf2762dffabf3709c3bdb5ab447b5db35c8c19a3e',
  },
  'common--spore-tick': {
    src: '/game/sprites/v8/ecology/common/spore-tick-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 7,
    alphaBounds: [[29, 80, 204, 104], [37, 76, 187, 108], [30, 81, 202, 104],
      [21, 91, 220, 94], [46, 58, 169, 127], [23, 108, 216, 77]],
    sourceGitSha: '74341e553192f6c8b7a0cea2711e9dad56087ef3',
    sourceSha256: 'bfe1c21b36ab0b25ae33b7b33cef422def6d06fa5f0711a038db006bc1d33093',
  },
} as const satisfies Readonly<Record<HuntPlanetaryFaunaRosterIdV3, HuntPlanetaryFaunaSheetV3>>;

/** Structural subset of the native EnemyState, not a second actor simulation. */
export interface HuntPlanetaryFaunaAnimationStateV3 {
  readonly alive: boolean;
  readonly velocityX: number;
  readonly telegraph: number;
  readonly pendingAttackId?: string | null;
  readonly hitFlash?: number;
  readonly hitStunSeconds?: number;
  /** Native authored contact keeps the impact pose briefly after its windup. */
  readonly authoredAttackAtV1?: number;
}

const IDLE_V3: HuntPlanetaryFaunaAnimationStateV3 = {
  alive: true, velocityX: 0, telegraph: 0,
};

export function huntPlanetaryFaunaSheetV3(
  rosterId: string | null | undefined,
): HuntPlanetaryFaunaSheetV3 | null {
  return typeof rosterId === 'string' &&
    Object.prototype.hasOwnProperty.call(HUNT_PLANETARY_FAUNA_SHEETS_V3, rosterId)
    ? HUNT_PLANETARY_FAUNA_SHEETS_V3[rosterId as HuntPlanetaryFaunaRosterIdV3] : null;
}

function frameForV3(sheet: HuntPlanetaryFaunaSheetV3, enemy: HuntPlanetaryFaunaAnimationStateV3,
  elapsed: number, reducedMotion: boolean): number {
  if (!enemy.alive) return 5;
  if ((enemy.hitFlash ?? 0) > 0 || (enemy.hitStunSeconds ?? 0) > 0) return 4;
  const now = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const recentImpact = enemy.authoredAttackAtV1 !== undefined &&
    now >= enemy.authoredAttackAtV1 && now - enemy.authoredAttackAtV1 < .18;
  if (enemy.telegraph > 0 || enemy.pendingAttackId || recentImpact) return 3;
  if (Math.abs(enemy.velocityX) > 18) {
    return reducedMotion || Math.floor(now * sheet.animationFps) % 2 === 0 ? 1 : 2;
  }
  return 0;
}

/** Consumed by drawHuntAuthoredSpriteV1. Full cells share one pivot/scale;
 * transparent padding cannot pull the feet away from the native support.
 * Unknown identities return null rather than borrowing a human or another species. */
export function huntPlanetaryFaunaSpriteV3(
  rosterId: string | null | undefined,
  enemy: HuntPlanetaryFaunaAnimationStateV3 = IDLE_V3,
  elapsed = 0,
  reducedMotion = false,
): HuntAuthoredSpriteV1 | null {
  const sheet = huntPlanetaryFaunaSheetV3(rosterId);
  if (!sheet) return null;
  const sourceX = frameForV3(sheet, enemy, elapsed, reducedMotion) * sheet.frameWidth;
  return {
    src: sheet.src, width: sheet.width, height: sheet.height, facing: sheet.sourceFacing,
    bounds: { x: sourceX, y: 0, width: sheet.frameWidth, height: sheet.frameHeight },
    pivot: { x: sourceX + sheet.pivot.x, y: sheet.pivot.y },
    referenceBodyHeight: sheet.referenceBodyHeight,
  };
}
