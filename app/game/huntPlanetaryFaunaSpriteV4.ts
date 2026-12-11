import type { HuntAuthoredSpriteV1 } from './systems/huntAuthoredObjectivesV1';
import { HUNT_PLANETARY_FAUNA_SHEETS_V3, huntPlanetaryFaunaSpriteV3,
  type HuntPlanetaryFaunaAnimationStateV3, type HuntPlanetaryFaunaSheetV3 } from './huntPlanetaryFaunaSpriteV3.ts';

/** Existing V8 travelling identities, not six new species. Every source sheet
 * keeps its original bytes, six poses, shared scale and feet registration. */
export const HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4 = [
  'common--interplanetary-scavenger', 'common--spore-tick',
  'common--colonial-patrol', 'common--weyland-security-synth',
  'common--wandering-xeno-drone', 'common--bad-blood-scout',
] as const;
export type HuntPlanetaryFaunaRosterIdV4 = (typeof HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4)[number];
export type HuntPlanetaryFaunaSheetV4 = HuntPlanetaryFaunaSheetV3;

export const HUNT_PLANETARY_FAUNA_SHEETS_V4 = {
  ...HUNT_PLANETARY_FAUNA_SHEETS_V3,
  'common--colonial-patrol': {
    src: '/game/sprites/v8/ecology/common/colonial-patrol-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 8,
    alphaBounds: [[53, 7, 151, 177], [67, 7, 124, 178], [58, 7, 142, 178],
      [22, 9, 213, 175], [47, 18, 164, 166], [13, 120, 233, 65]],
    sourceGitSha: '2b9d7b9d8ad4caa5cd15475a8017574caf2b7cec',
    sourceSha256: '8dad30a111f3f2af5c35611d9b89c4b7955042548dc49375408d47b25eb34a03',
  },
  'common--weyland-security-synth': {
    src: '/game/sprites/v8/ecology/common/weyland-security-synth-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 7,
    alphaBounds: [[84, 8, 95, 176], [82, 9, 100, 176], [76, 9, 111, 176],
      [48, 10, 167, 175], [82, 7, 99, 178], [78, 57, 108, 128]],
    sourceGitSha: '3f6afe7772e8c83df96d117703d0e4e1d6971894',
    sourceSha256: '2140ca707d2e3c9ae488cbe29de88e88ab41cfc881b3bd58fddf726cd96ecef8',
  },
  'common--wandering-xeno-drone': {
    src: '/game/sprites/v8/ecology/common/wandering-xeno-drone-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 9,
    alphaBounds: [[57, 10, 143, 174], [25, 22, 209, 163], [34, 24, 190, 161],
      [12, 39, 234, 146], [57, 7, 144, 178], [20, 113, 217, 72]],
    sourceGitSha: '16322c007c9c4d467f95bc65244f78396b631fd7',
    sourceSha256: '6e2998625c3065eda68f18deb0335a502017cfe2461efa15118a51cf71d90861',
  },
  'common--bad-blood-scout': {
    src: '/game/sprites/v8/ecology/common/bad-blood-scout-sheet.png',
    width: 1536, height: 192, frameWidth: 256, frameHeight: 192, sourceFacing: 1,
    pivot: { x: 128, y: 185 }, referenceBodyHeight: 185, animationFps: 8,
    alphaBounds: [[60, 37, 137, 148], [63, 44, 131, 141], [64, 43, 130, 142],
      [12, 52, 234, 133], [65, 52, 129, 133], [28, 114, 201, 71]],
    sourceGitSha: 'd6cf2ac5af1cc3ab5b99a04bc497da1ec3d2b77d',
    sourceSha256: '170729b9eb2d576901f645ff0642981d7316b47dbd79bfe3f7d1dd16cb0a932f',
  },
} as const satisfies Readonly<Record<HuntPlanetaryFaunaRosterIdV4, HuntPlanetaryFaunaSheetV4>>;

export function huntPlanetaryFaunaSheetV4(rosterId: string | null | undefined): HuntPlanetaryFaunaSheetV4 | null {
  return typeof rosterId === 'string' && Object.hasOwn(HUNT_PLANETARY_FAUNA_SHEETS_V4, rosterId)
    ? HUNT_PLANETARY_FAUNA_SHEETS_V4[rosterId as HuntPlanetaryFaunaRosterIdV4] : null;
}

const IDLE: HuntPlanetaryFaunaAnimationStateV3 = { alive: true, velocityX: 0, telegraph: 0 };

export function huntPlanetaryFaunaSpriteV4(rosterId: string | null | undefined,
  enemy: HuntPlanetaryFaunaAnimationStateV3 = IDLE, elapsed = 0, reducedMotion = false): HuntAuthoredSpriteV1 | null {
  const legacy = huntPlanetaryFaunaSpriteV3(rosterId, enemy, elapsed, reducedMotion);
  if (legacy) return legacy;
  const sheet = huntPlanetaryFaunaSheetV4(rosterId);
  if (!sheet) return null;
  const now = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const impact = enemy.authoredAttackAtV1 !== undefined && now >= enemy.authoredAttackAtV1 && now - enemy.authoredAttackAtV1 < .18;
  const firearm = rosterId === 'common--colonial-patrol' || rosterId === 'common--weyland-security-synth';
  // Both rifle sheets include the muzzle flash in frame 3. Display that frame
  // only after the native attack executes, never during an uncompleted windup.
  const frame = !enemy.alive ? 5 : (enemy.hitFlash ?? 0) > 0 || (enemy.hitStunSeconds ?? 0) > 0 ? 4
    : impact || !firearm && (enemy.telegraph > 0 || !!enemy.pendingAttackId) ? 3
    : Math.abs(enemy.velocityX) > 18 ? reducedMotion || Math.floor(now * sheet.animationFps) % 2 === 0 ? 1 : 2 : 0;
  const x = frame * sheet.frameWidth;
  return { src: sheet.src, width: sheet.width, height: sheet.height, facing: sheet.sourceFacing,
    bounds: { x, y: 0, width: sheet.frameWidth, height: sheet.frameHeight },
    pivot: { x: x + sheet.pivot.x, y: sheet.pivot.y }, referenceBodyHeight: sheet.referenceBodyHeight };
}
