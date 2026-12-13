import manifest from '../data/reserveOriginalFaunaMotionV6.json';
import type { ReserveArtPoseOverridesV5, ReserveLivingPoseFrameV5 } from './reserveHuntArtPresentationV5';

/** These are generated adaptations of six exact original V5 sprites. They
 * supply four walk drawings and two held living poses, never a new creature,
 * permission, attack, death clip, or claim of canonical art approval. */
export interface ReserveOriginalFaunaMotionV6 {
  id: string;
  sourceSprite: string;
  sourceRect: readonly [number, number, number, number];
  sourcePivot: readonly [number, number];
  src: string;
  nativeFacing: -1 | 1;
  fps: number;
  artisticStatus: string;
  walk: readonly ReserveLivingPoseFrameV5[];
  restrained: ReserveLivingPoseFrameV5;
  stasis: ReserveLivingPoseFrameV5;
}

export const RESERVE_ORIGINAL_FAUNA_MOTION_V6: readonly ReserveOriginalFaunaMotionV6[] = Object.freeze(
  manifest.entries.map(entry => {
    const frame = (value: { rect: number[]; pivot: number[] }): ReserveLivingPoseFrameV5 => Object.freeze({
      src: entry.src, sourceWidth: entry.sourceWidth, sourceHeight: entry.sourceHeight,
      rect: Object.freeze([...value.rect]) as unknown as readonly [number, number, number, number],
      pivot: Object.freeze([...value.pivot]) as unknown as readonly [number, number],
      referenceBodyWidth: entry.referenceBodyWidth, referenceBodyHeight: entry.referenceBodyHeight,
    });
    return Object.freeze({ id: entry.id, sourceSprite: entry.sourceSprite, src: entry.src,
      sourceRect: Object.freeze([...entry.sourceRect]) as unknown as readonly [number, number, number, number],
      sourcePivot: Object.freeze([...entry.sourcePivot]) as unknown as readonly [number, number],
      nativeFacing: entry.nativeFacing as -1 | 1, fps: entry.fps, artisticStatus: entry.artisticStatus,
      walk: Object.freeze(entry.frames.walk.map(frame)), restrained: frame(entry.frames.restrained), stasis: frame(entry.frames.stasis) });
  }),
);

const bySource = new Map(RESERVE_ORIGINAL_FAUNA_MOTION_V6.map(entry => [entry.sourceSprite, entry]));
/** Exact source URL binding prevents a shared name or gameplay family from
 * silently borrowing one of these original anatomies. */
export const reserveOriginalFaunaMotionV6 = (sourceSprite: string) => bySource.get(sourceSprite);

/** Match the original solid foot, not its transparent bottom margin, while
 * the original idle is displayed or an optional atlas is still loading.
 * A different crop of the same PNG does not inherit this registration. */
export function reserveOriginalFaunaSourcePivotV6(sourceSprite: string, rect?: readonly [number, number, number, number]) {
  const entry = bySource.get(sourceSprite);
  return entry && rect && entry.sourceRect.every((value, index) => value === rect[index]) ? entry.sourcePivot : undefined;
}

export const RESERVE_ORIGINAL_FAUNA_LIVING_POSES_V6: ReserveArtPoseOverridesV5 = Object.freeze(Object.fromEntries(
  RESERVE_ORIGINAL_FAUNA_MOTION_V6.map(entry => [entry.sourceSprite, Object.freeze({
    poses: Object.freeze({ restrained: entry.restrained, stasis: entry.stasis }),
    origin: 'generated-original' as const, artisticStatus: entry.artisticStatus,
  })]),
));
