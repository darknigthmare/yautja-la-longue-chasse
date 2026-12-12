import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
import { resolveCombatArtV235, combatFrameV235, resolveClanWarFaunaV239, clanWarFaunaFrameV239,
  type CombatFrameV235 } from './clanWarCombatArtV235';
import { HOMEWORLD_YOUTH_MOTION_ART_V74, homeworldYouthDirectionV74, homeworldYouthFrameV74 } from './homeworldYouthMotionV74';
import { ENEMY_V7_DEFINITIONS } from '../enemyRosterV7';
import { RESERVE_LIVE_CAPTURE_POSE_OVERRIDES_V5 } from './reserveHuntLiveCapturePosesV5';
import { RESERVE_ORIGINAL_FAUNA_LIVING_POSES_V6, reserveOriginalFaunaMotionV6, reserveOriginalFaunaSourcePivotV6 } from './reserveOriginalFaunaMotionV6';
import { reserveOriginalFaunaActionsV7, selectReserveOriginalFaunaActionV7,
  type ReserveFaunaAttackPhaseV7 } from './reserveOriginalFaunaActionsV7';
import { reserveIslesNativeArtFallbackV9, reserveIslesNativeArtModelV9, reserveIslesNativeArtSourcesV9,
  type ReserveIslesNativeViewV9 } from './reserveIslesNativeArtV9';

export type ReserveArtPoseV5 = 'idle' | 'walk' | 'attack' | 'hurt' | 'restrained' | 'stasis' | 'dead';
export type ReserveArtOriginV5 = NonNullable<ReserveArtV1['origin']>;
export interface ReserveLivingPoseFrameV5 {
  src: string; sourceWidth: number; sourceHeight: number;
  rect: readonly [number, number, number, number];
  pivot?: readonly [number, number]; referenceBodyHeight?: number; referenceBodyWidth?: number;
}
/** Extensions bind a pose to its exact source image, never to a species bucket. */
export type ReserveArtPoseOverridesV5 = Readonly<Record<string, {
  poses: Partial<Record<ReserveArtPoseV5, ReserveLivingPoseFrameV5>>;
  origin?: ReserveArtOriginV5; artisticStatus?: string;
}>>;
export interface ReserveHuntArtPresentationInputV5 {
  art: ReserveArtV1;
  definitionId?: string; profileSource?: string; sourceDefinitionId?: string;
  pose: ReserveArtPoseV5; facing: -1 | 1; tick: number; reducedMotion?: boolean;
  /** A true native projection, independent of the actor's simulation state. */
  view?: ReserveIslesNativeViewV9;
  /** Projected look/motion direction, not an unprojected isometric world vector. */
  direction?: { x: number; y: number };
  attackAgeTicks?: number; attackKind?: string;
  /** Visual ages derived from observed simulation events, never wall time. */
  attackPhase?: ReserveFaunaAttackPhaseV7; attackWindupTicks?: number;
  impactAgeTicks?: number; deathAgeTicks?: number;
  poseOverrides?: ReserveArtPoseOverridesV5;
}
export interface ReserveHuntArtPresentationV5 {
  art: ReserveArtV1; frameIndex: number; flipX: -1 | 1; pose: ReserveArtPoseV5;
  clipId: string; animated: boolean; fallback: string | null;
  origin: ReserveArtOriginV5; artisticStatus?: string;
  /** Pivot is relative to the selected source rectangle. */
  pivot?: readonly [number, number]; referenceWidth?: number; referenceHeight?: number;
  /** Isles GLB projection uses the adapter's existing 60 world units/metre. */
  nativeWorldUnitsPerPixel?: number;
}
const nativeV7Fps = new Map(ENEMY_V7_DEFINITIONS.map(entry => [entry.sheetPath, entry.animationFps]));
const defaultLivingPoses: ReserveArtPoseOverridesV5 = Object.freeze({
  ...RESERVE_LIVE_CAPTURE_POSE_OVERRIDES_V5, ...RESERVE_ORIGINAL_FAUNA_LIVING_POSES_V6,
});
const unitSources = new Map(Array.from({ length: 30 }, (_, index) => {
  const id = `W3-U${String(index + 1).padStart(2, '0')}`;
  return [resolveCombatArtV235(id, 'right', 'idle')!.frames[0].src, id] as const;
}));
const faunaSource = resolveClanWarFaunaV239('understory-prey', 'right')!.frames[0].src;
const youthIdle = homeworldYouthFrameV74({ seconds: 0, moving: false, lastDirection: 'e' });
const living = (pose: ReserveArtPoseV5) => pose === 'restrained' || pose === 'stasis';
const origin = (art: ReserveArtV1): ReserveArtOriginV5 => art.origin ?? (art.src.startsWith('data:') ? 'procedural' : 'native');
const finite = (value: number | undefined) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
const exactYouth = (art: ReserveArtV1) => art.src === youthIdle.source.src
  && art.nativeFrame?.rect.join(':') === youthIdle.frame.rect.join(':');
const poseOverride = (input: ReserveHuntArtPresentationInputV5): {
  frame: ReserveLivingPoseFrameV5; origin: ReserveArtOriginV5; artisticStatus?: string;
} | undefined => {
  const entry = (input.poseOverrides ?? defaultLivingPoses)[input.art.src];
  const frame = entry?.poses[input.pose] ?? (input.pose === 'stasis' ? entry?.poses.restrained : undefined);
  return frame ? { frame, origin: entry.origin ?? origin(input.art), artisticStatus: entry.artisticStatus ?? input.art.artisticStatus } : undefined;
};

export function reserveHuntArtSourceFrameV5(art: ReserveArtV1, frameIndex = art.frame ?? 0): NonNullable<ReserveArtV1['nativeFrame']> | null {
  if (art.nativeFrame) return art.nativeFrame;
  if (art.kind !== 'sheet') return null;
  const columns = Math.max(1, art.columns ?? 1), rows = Math.max(1, art.rows ?? 1);
  const width = art.frameWidth ?? 256, height = art.frameHeight ?? 192;
  const index = Math.max(0, Math.min(columns * rows - 1, Math.floor(finite(frameIndex))));
  return { sourceWidth: width * columns, sourceHeight: height * rows,
    rect: [(index % columns) * width, Math.floor(index / columns) * height, width, height] };
}

function nativeFrame(art: ReserveArtV1, frame: CombatFrameV235, referenceHeight: number,
  pose: ReserveArtPoseV5, clipId: string, animated: boolean, fallback: string | null): ReserveHuntArtPresentationV5 {
  const base = art.nativeFrame?.rect;
  const bodyHeight = frame.referenceBodyHeight ?? referenceHeight;
  return { art: { src: frame.src, kind: 'image', nativeFrame: { sourceWidth: frame.width, sourceHeight: frame.height, rect: frame.rect } },
    frameIndex: 0, flipX: 1, pose, clipId, animated, fallback, origin: origin(art), artisticStatus: art.artisticStatus,
    pivot: frame.pivot,
    referenceWidth: base ? base[2] / base[3] * (bodyHeight || base[3]) : undefined,
    referenceHeight: bodyHeight || base?.[3] };
}

function originalFrameV7(frame: ReserveLivingPoseFrameV5, input: ReserveHuntArtPresentationInputV5,
  nativeFacing: -1 | 1, frameIndex: number, clipId: string, animated: boolean, artisticStatus: string): ReserveHuntArtPresentationV5 {
  return { art: { src: frame.src, kind: 'image', nativeFrame: {
    sourceWidth: frame.sourceWidth, sourceHeight: frame.sourceHeight, rect: frame.rect } },
    frameIndex, flipX: (input.facing * nativeFacing) as -1 | 1, pose: input.pose,
    clipId, animated, fallback: null, origin: 'generated-original', artisticStatus,
    pivot: frame.pivot, referenceWidth: frame.referenceBodyWidth, referenceHeight: frame.referenceBodyHeight };
}

/** Pure selection from the existing simulation tick. Missing native actions
 * remain explicitly held poses, and a living captive never selects death. */
export function resolveReserveHuntArtPresentationV5(input: ReserveHuntArtPresentationInputV5): ReserveHuntArtPresentationV5 {
  const { art, pose, facing, reducedMotion } = input, tick = finite(input.tick);
  const isles = reserveIslesNativeArtModelV9(art, input);
  if (isles) {
    const view = input.view ?? 'side', frame = isles.views[view];
    const missingPose = pose === 'dead' ? 'death' : pose === 'restrained' ? 'restraint' : pose;
    return { art: { ...art, src: frame.src, nativeFacing: frame.nativeFacing, nativeFrame: {
      sourceWidth: frame.sourceWidth, sourceHeight: frame.sourceHeight, rect: frame.rect } },
      frameIndex: 0, flipX: (facing * frame.nativeFacing) as -1 | 1, pose,
      clipId: `isles-v9:${isles.id}:${view}:held`, animated: false,
      fallback: pose === 'idle' ? null : `${living(pose) ? 'living-' : ''}native-held-no-${missingPose}-pose`,
      origin: 'native', artisticStatus: 'human-review-pending', pivot: frame.pivot,
      referenceWidth: frame.referenceBodyWidth, referenceHeight: frame.referenceBodyHeight,
      nativeWorldUnitsPerPixel: 60 / frame.pixelsPerMetre };
  }
  // A caller which supplies a different profile identity cannot borrow these
  // native pixels merely by keeping another animal's art object.
  if (art.nativeProjection && reserveIslesNativeArtFallbackV9(art))
    return { ...reserveHuntArtFallbackPresentationV5(input), fallback: 'native-isles-identity-mismatch' };
  const originalV7 = reserveOriginalFaunaActionsV7(art.src, art.nativeFrame?.rect), motionV7 = originalV7?.motion;
  if (originalV7 && motionV7 && !input.poseOverrides && living(pose)) {
    const frame = pose === 'stasis' ? motionV7.stasis : motionV7.restrained;
    return originalFrameV7(frame, input, originalV7.nativeFacing, 0, `original-v7:${originalV7.id}:${pose}`, false, motionV7.artisticStatus);
  }
  const extension = poseOverride(input), override = extension?.frame;
  if (override && extension) return { art: { src: override.src, kind: 'image', nativeFrame: {
    sourceWidth: override.sourceWidth, sourceHeight: override.sourceHeight, rect: override.rect } },
    frameIndex: 0, flipX: (facing * (art.nativeFacing ?? 1)) as -1 | 1, pose,
    clipId: `source-pose:${pose}`, animated: false, fallback: null, pivot: override.pivot,
    origin: extension.origin, artisticStatus: extension.artisticStatus,
    referenceHeight: override.referenceBodyHeight,
    referenceWidth: override.referenceBodyWidth ?? (() => {
      const base = reserveHuntArtSourceFrameV5(art);
      return base && override.referenceBodyHeight ? base.rect[2] / base.rect[3] * override.referenceBodyHeight : undefined;
    })() };
  const actionV7 = selectReserveOriginalFaunaActionV7(originalV7, input);
  if (originalV7 && actionV7) return originalFrameV7(actionV7.frame, input, originalV7.nativeFacing,
    actionV7.frameIndex, `original-v7:${originalV7.id}:${actionV7.clip}`, actionV7.animated, actionV7.artisticStatus);
  if (originalV7 && motionV7 && pose === 'walk') {
    const frameIndex = reducedMotion ? 0 : Math.floor(tick / 30 * motionV7.fps) % motionV7.walk.length;
    return originalFrameV7(motionV7.walk[frameIndex], input, originalV7.nativeFacing, frameIndex,
      `original-v7:${originalV7.id}:walk`, !reducedMotion, motionV7.artisticStatus);
  }
  const original = reserveOriginalFaunaMotionV6(art.src);
  if (original && pose === 'walk') {
    const frameIndex = reducedMotion ? 0 : Math.floor(tick / 30 * original.fps) % original.walk.length;
    const frame = original.walk[frameIndex];
    return { art: { src: frame.src, kind: 'image', nativeFrame: {
      sourceWidth: frame.sourceWidth, sourceHeight: frame.sourceHeight, rect: frame.rect } },
      frameIndex, flipX: (facing * original.nativeFacing) as -1 | 1, pose,
      clipId: `original-v6:${original.id}:walk`, animated: !reducedMotion, fallback: null,
      origin: 'generated-original', artisticStatus: original.artisticStatus, pivot: frame.pivot,
      referenceWidth: frame.referenceBodyWidth, referenceHeight: frame.referenceBodyHeight };
  }
  const unitId = unitSources.get(art.src);
  const side = facing === -1 ? 'left' : 'right';
  if (unitId) {
    const desired = pose === 'walk' ? 'walk' : pose === 'attack' ? 'attack' : 'idle';
    let clip = resolveCombatArtV235(unitId, side, desired)!;
    // A named throw or weapon action may only accompany that actual action.
    // Generic Reserve shots cannot silently borrow a disc/net animation.
    const semanticMatches = !clip.actionSemantic || input.attackKind === clip.actionSemantic
      || input.attackKind === 'net' && clip.actionSemantic === 'net-launch';
    if (desired === 'attack' && !semanticMatches) clip = resolveCombatArtV235(unitId, side, 'idle')!;
    const active = !reducedMotion && (pose === 'idle' && clip.motion === 'idle' && !clip.derivedStill
      || pose === 'walk' && clip.motion === 'walk'
      || pose === 'attack' && clip.motion === 'attack' && semanticMatches);
    const seconds = active ? (pose === 'attack' ? finite(input.attackAgeTicks) : tick) / 30 : 0;
    const frame = combatFrameV235(clip, seconds);
    const fallback = living(pose) ? 'living-native-idle' : pose === 'dead' ? 'native-idle-no-death-pose'
      : desired !== clip.motion ? 'native-action-unavailable' : clip.derivedStill ? 'native-held-idle' : null;
    return nativeFrame(art, frame, clip.referenceBodyHeight, pose, `war:${unitId}:${side}:${clip.motion}`, active && clip.frames.length > 1, fallback);
  }
  if (art.src === faunaSource) {
    const clip = resolveClanWarFaunaV239('understory-prey', side)!;
    const active = pose === 'walk' && !reducedMotion;
    return nativeFrame(art, clanWarFaunaFrameV239(clip, active ? tick / 30 : 0), clip.referenceBodyHeight,
      pose, `war-fauna:understory-prey:${side}:${active ? 'walk' : 'held'}`, active,
      living(pose) ? 'living-native-held' : pose === 'dead' ? 'native-held-no-death-pose' : pose === 'attack' ? 'native-action-unavailable' : null);
  }
  if (exactYouth(art)) {
    const remembered = facing === -1 ? 'w' : 'e';
    const length = input.direction ? Math.hypot(input.direction.x, input.direction.y) : 0;
    const direction = input.direction && length > .0001 ? homeworldYouthDirectionV74({
      x: input.direction.x / length * 20, y: input.direction.y / length * 20 }, remembered, true) : remembered;
    const active = pose === 'walk' && !reducedMotion;
    const sampled = homeworldYouthFrameV74({ seconds: active ? tick / 30 : 0, moving: active, lastDirection: direction });
    return { art: { src: sampled.source.src, kind: 'image', nativeFrame: { sourceWidth: sampled.source.sourceWidth,
      sourceHeight: sampled.source.sourceHeight, rect: sampled.frame.rect as [number, number, number, number] } },
      frameIndex: sampled.index, flipX: 1, pose, clipId: `homeworld-v74:${direction}:${sampled.clipId}`, animated: active,
      origin: origin(art), artisticStatus: art.artisticStatus,
      fallback: living(pose) ? 'living-native-idle' : pose === 'dead' ? 'native-idle-no-death-pose' : pose === 'attack' ? 'native-action-unavailable' : null,
      pivot: sampled.frame.pivot as [number, number],
      referenceWidth: youthIdle.frame.rect[2] * sampled.frame.bodyHeight / youthIdle.frame.bodyHeight,
      referenceHeight: youthIdle.frame.rect[3] * sampled.frame.bodyHeight / youthIdle.frame.bodyHeight };
  }
  const isSheet = art.kind === 'sheet', fps = art.animationFps ?? nativeV7Fps.get(art.src) ?? 6;
  const frameIndex = isSheet ? pose === 'dead' ? 5 : living(pose) || pose === 'hurt' ? 4
    : pose === 'attack' ? 3 : pose === 'walk' && !reducedMotion ? 1 + Math.floor(tick / 30 * fps) % 2 : 0 : 0;
  return { art, frameIndex, flipX: (facing * (art.nativeFacing ?? 1)) as -1 | 1, pose,
    clipId: isSheet ? `native-sheet:${frameIndex}` : 'native-still', animated: isSheet && pose === 'walk' && !reducedMotion,
    pivot: reserveOriginalFaunaSourcePivotV6(art.src, art.nativeFrame?.rect),
    origin: origin(art), artisticStatus: art.artisticStatus,
    fallback: living(pose) ? isSheet ? 'living-native-hurt' : 'living-native-still' : pose === 'dead' && !isSheet ? 'native-still-no-death-pose'
      : original && (pose === 'attack' || pose === 'hurt') ? 'native-action-unavailable' : null };
}

/** Display this while a newly selected native PNG is still loading. Original
 * pixels remain available; a restraint fallback is never the death cell. */
export function reserveHuntArtFallbackPresentationV5(input: ReserveHuntArtPresentationInputV5): ReserveHuntArtPresentationV5 {
  const { pose, facing } = input;
  const islesFallback = reserveIslesNativeArtFallbackV9(input.art), art = islesFallback ?? input.art;
  return { art, pose, frameIndex: art.kind === 'sheet' ? pose === 'dead' ? 5 : living(pose) || pose === 'hurt' ? 4 : 0 : 0,
    flipX: (facing * (art.nativeFacing ?? 1)) as -1 | 1, clipId: 'native-source-fallback', animated: false,
    pivot: reserveOriginalFaunaSourcePivotV6(art.src, art.nativeFrame?.rect),
    origin: origin(art), artisticStatus: art.artisticStatus,
    fallback: islesFallback ? 'native-isles-source-loading'
      : living(pose) ? art.kind === 'sheet' ? 'living-native-hurt' : 'living-native-still' : 'native-source-loading' };
}

/** A slow native projection must not replace its available source body in a
 * required-assets gate. No terrain, cargo or support resource is exempted. */
export function reserveHuntArtRequiredSourceV5(input: Pick<ReserveHuntArtPresentationInputV5, 'art'>): string {
  return reserveIslesNativeArtFallbackV9(input.art)?.src ?? input.art.src;
}

/** Shared DOM/Canvas layout: uniform source scale and the actual native foot
 * pivot. The outer footprint stays stable while an arm or stride grows wider. */
export function reserveHuntArtGeometryV5(presentation: ReserveHuntArtPresentationV5, width: number, maxHeight = 160) {
  const frame = reserveHuntArtSourceFrameV5(presentation.art, presentation.frameIndex);
  if (!frame) return null;
  const [, , sw, sh] = frame.rect;
  const referenceWidth = presentation.referenceWidth ?? sw, referenceHeight = presentation.referenceHeight ?? sh;
  const scale = Math.min(width / referenceWidth, maxHeight / referenceHeight);
  const boxWidth = referenceWidth * scale, boxHeight = referenceHeight * scale;
  const pivot = presentation.pivot ?? [sw / 2, sh];
  return { frame, scale, width: boxWidth, height: boxHeight,
    left: boxWidth / 2 - pivot[0] * scale, top: boxHeight - pivot[1] * scale,
    spriteWidth: sw * scale, spriteHeight: sh * scale };
}

/** The preload is limited to this identity. No bulk bestiary download. */
export function reserveHuntArtPresentationSourcesV5(input: Pick<ReserveHuntArtPresentationInputV5,
  'art' | 'definitionId' | 'profileSource' | 'sourceDefinitionId' | 'poseOverrides'>): string[] {
  const paths = new Set([reserveHuntArtRequiredSourceV5(input), input.art.src]), id = unitSources.get(input.art.src);
  for (const src of reserveIslesNativeArtSourcesV9(input.art)) paths.add(src);
  if (id) for (const facing of ['left', 'right'] as const) for (const pose of ['idle', 'walk', 'attack'] as const)
    resolveCombatArtV235(id, facing, pose)?.frames.forEach(frame => paths.add(frame.src));
  if (input.art.src === faunaSource) for (const facing of ['left', 'right'] as const)
    resolveClanWarFaunaV239('understory-prey', facing)?.frames.forEach(frame => paths.add(frame.src));
  if (exactYouth(input.art)) for (const entry of Object.values(HOMEWORLD_YOUTH_MOTION_ART_V74.sources)) paths.add(entry.src);
  const newer = reserveOriginalFaunaActionsV7(input.art.src, input.art.nativeFrame?.rect);
  const original = reserveOriginalFaunaMotionV6(input.art.src);
  if (newer?.motion) paths.add(newer.motion.src);
  else if (original) paths.add(original.src);
  if (newer?.actions) paths.add(newer.actions.src);
  if (!newer?.motion || input.poseOverrides) {
    for (const frame of Object.values((input.poseOverrides ?? defaultLivingPoses)[input.art.src]?.poses ?? {})) if (frame) paths.add(frame.src);
  }
  return [...paths];
}
