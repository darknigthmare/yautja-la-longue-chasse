import type { HunterRigFrame, RigPoint } from '../hunterRig.ts';
import {
  isHuntFieldWorkV281, type HuntFieldWorkPresentationV281,
} from './huntFieldworkPresentationV281.ts';
import { huntRiteTechniqueIndexV281, type HuntRiteMethodV281 } from './huntRiteMethodsV281.ts';
import type { RiteCorpseV77, RiteOperationV77 } from './ritesOfHuntV77.ts';

/** These images adapt the supplied comic panels. They are individual Skinner
 * props, not a new clan practice or a second specimen/inventory system. */
export const SKINNER_TROPHY_ART_V1 = Object.freeze({
  face: '/assets/comics/spiderman-skinner/human-face-mask.png',
  coveredBiomask: '/assets/comics/spiderman-skinner/human-face-biomask.png',
  lairSuspensions: '/assets/comics/spiderman-skinner/hanging-trophies.png',
});
/** Alpha > 10 bounds of the retained 1199 × 1312 PNG, measured read-only.
 * Pixel data and the source file are unchanged. */
export const SKINNER_FACE_SOURCE_V1 = Object.freeze({ x: 81, y: 38, width: 1037, height: 1221 });

export type SkinnerTrophyModeV1 = 'face' | 'whole' | 'suspended';
export interface SkinnerTrophyPresentationV1 {
  readonly corpseId: string;
  readonly mode: SkinnerTrophyModeV1;
  readonly method: HuntRiteMethodV281;
  readonly variation: 0 | 1;
  readonly releaseProgress: number;
  readonly presentationProgress: number;
  readonly faceInHand: boolean;
  readonly reducedGore: boolean;
  readonly reducedMotion: boolean;
  readonly opacity: number;
  readonly rotation: number;
}
export type SkinnerFieldWorkV1 = HuntFieldWorkPresentationV281 & {
  skinnerTrophyV1: SkinnerTrophyPresentationV1;
};
export interface SkinnerTrophyInputV1 {
  actorVariantId: unknown;
  operation: Pick<RiteOperationV77, 'corpseId' | 'action' | 'methodV281' | 'techniqueV281'> | null;
  corpse: Pick<RiteCorpseV77, 'id' | 'sourceEnemyId' | 'kind' | 'erased' | 'supportId' | 'claimedBy'>;
  source: {
    id: string; archetype: string; alive: boolean; active: boolean; health: number;
    authoredActorIdV1?: string;
  };
  /** Supplied by the existing blood/anatomy resolver. A humanoid silhouette
   * or a display name alone never establishes human anatomy. */
  bloodProfileId: string;
  player: { x: number; y: number; width: number; height: number };
  reducedGore?: boolean;
  reducedMotion?: boolean;
}
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pointFinite = (point: RigPoint) => Number.isFinite(point.x) && Number.isFinite(point.y);

export function isSkinnerVariantV1(variantId: unknown): boolean {
  return variantId === 'spiderman-skinner' || variantId === 'spiderman-skinner-rat-outfit';
}

/** The admitted V77 operation remains authoritative. This presentation only
 * changes the post-release pose; all contact points, cuts, duration, body state,
 * honor, receipts and specimen capacity still belong to the existing rite.
 *
 * Quick work briefly presents the face prop. Careful work keeps attention on
 * the whole source body. A real hanging source uses the suspension variant.
 * These are authored game poses, not a reconstruction of an unseen procedure. */
export function withSkinnerTrophyPresentationV1(
  work: HuntFieldWorkPresentationV281 | null, input: SkinnerTrophyInputV1,
): HuntFieldWorkPresentationV281 | SkinnerFieldWorkV1 | null {
  const { operation, corpse, source, player } = input;
  if (!work || !isHuntFieldWorkV281(work) || !isSkinnerVariantV1(input.actorVariantId) ||
    !operation || operation.action !== 'flay' || work.action !== 'flay' || operation.corpseId !== corpse.id ||
    operation.methodV281 !== work.methodV281 || operation.techniqueV281 !== work.techniqueV281 ||
    corpse.erased || corpse.claimedBy !== undefined || corpse.kind !== 'human' || input.bloodProfileId !== 'human' ||
    source.id !== corpse.id || source.archetype !== corpse.sourceEnemyId || source.alive || !source.active ||
    source.health !== 0 || source.authoredActorIdV1 ||
    ![player.x, player.y, player.width, player.height, work.progress, work.releaseProgress].every(Number.isFinite) ||
    player.width <= 0 || player.height <= 0 || work.releaseProgress <= 0 || work.releaseProgress >= 1 ||
    !pointFinite(work.frontGripTargetV281) || !pointFinite(work.incisionPoint)) return work;
  const variation = huntRiteTechniqueIndexV281(work.action, work.methodV281, work.techniqueV281);
  if (variation === null) return work;
  const reducedGore = input.reducedGore === true;
  const reducedMotion = input.reducedMotion === true;
  const mode: SkinnerTrophyModeV1 = corpse.supportId ? 'suspended' : work.methodV281 === 'quick' ? 'face' : 'whole';
  const presentationProgress = smooth((work.progress - work.releaseProgress) / (.94 - work.releaseProgress));
  const faceInHand = work.methodV281 === 'quick' && work.progress >= work.releaseProgress;
  const settleBack = 1 - smooth((work.progress - .96) / .04);
  const amount = presentationProgress * settleBack;
  const faceTarget = {
    x: work.playerCenterX + work.facing * player.width * (variation === 0 ? .50 : .57),
    y: player.y + player.height * (mode === 'suspended' ? .48 : .56),
  };
  // Whole-body presentation stays at the real worksite. No fabricated full
  // hide is drawn in the hands and no second corpse appears in the scene.
  const target = faceInHand ? faceTarget : {
    x: work.incisionPoint.x + work.facing * player.width * .08,
    y: work.incisionPoint.y - player.height * (mode === 'suspended' ? .08 : .05),
  };
  const rotation = work.facing * (variation === 0 ? -.08 : .10) +
    (reducedMotion ? 0 : work.facing * .07 * Math.sin(Math.PI * presentationProgress));
  const presentation: SkinnerTrophyPresentationV1 = {
    corpseId: corpse.id, mode, method: work.methodV281, variation,
    releaseProgress: work.releaseProgress, presentationProgress, faceInHand,
    reducedGore, reducedMotion, opacity: settleBack, rotation,
  };
  if (work.progress < work.releaseProgress) return { ...work, skinnerTrophyV1: presentation };
  const frontGripTarget = {
    x: mix(work.frontGripTargetV281.x, target.x, amount),
    y: mix(work.frontGripTargetV281.y, target.y, amount),
  };
  return {
    ...work,
    label: mode === 'face' ? 'Skinner · Présentation du visage' : mode === 'whole'
      ? 'Skinner · Présentation du corps' : 'Skinner · Présentation sur support',
    workPoint: { ...frontGripTarget }, frontGripTargetV281: frontGripTarget,
    pull: faceInHand ? amount * .72 : work.pull,
    bodyPoseV281: { ...work.bodyPoseV281, head: work.bodyPoseV281.head - amount * (faceInHand ? .13 : .05) },
    skinnerTrophyV1: presentation,
  };
}

export function skinnerTrophyPresentationV1(work: HuntFieldWorkPresentationV281): SkinnerTrophyPresentationV1 | null {
  return 'skinnerTrophyV1' in work ? (work as SkinnerFieldWorkV1).skinnerTrophyV1 : null;
}

export interface SkinnerFaceArtV1 {
  image: HTMLImageElement;
  /** A measured source rectangle, in source-image pixels. Optional means use
   * the complete supplied image, never guess a cell from an unrelated atlas. */
  sourceRect?: { x: number; y: number; width: number; height: number };
}

/** Drawn under the real front hand, in the dead source's vision pass. Gore
 * reduction substitutes an opaque bundled prop without anatomical features;
 * it does not erase the existing objective/rite state. No blood is emitted. */
export function drawSkinnerFaceInHandV1(
  context: CanvasRenderingContext2D, art: SkinnerFaceArtV1 | null,
  work: HuntFieldWorkPresentationV281, frame: HunterRigFrame,
  options: { reducedGore?: boolean } = {},
): boolean {
  const presentation = skinnerTrophyPresentationV1(work);
  if (!presentation?.faceInHand || work.action !== 'flay' || work.progress < presentation.releaseProgress ||
    presentation.opacity <= 0 || !pointFinite(frame.anchors.handGrip)) return false;
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  if (!Number.isFinite(scale) || scale <= 0) return false;
  const height = Math.max(9, Math.min(34, 60 * scale));
  const source = art?.sourceRect ?? (art ? {
    x: 0, y: 0, width: art.image.naturalWidth, height: art.image.naturalHeight,
  } : null);
  const drawable = art && source &&
    [source.x, source.y, source.width, source.height, art.image.naturalWidth, art.image.naturalHeight].every(Number.isFinite) &&
    source.x >= 0 && source.y >= 0 && source.width > 0 && source.height > 0 &&
    source.x + source.width <= art.image.naturalWidth && source.y + source.height <= art.image.naturalHeight;
  context.save();
  context.translate(frame.anchors.handGrip.x, frame.anchors.handGrip.y);
  context.rotate(presentation.rotation);
  context.scale(work.facing, 1);
  context.globalAlpha *= presentation.opacity;
  if (!presentation.reducedGore && options.reducedGore !== true && drawable) {
    const width = height * source.width / source.height;
    context.drawImage(art.image, source.x, source.y, source.width, source.height, -width * .5, -height * .08, width, height);
  } else {
    // Missing art and reduced gore share the same contained nonexplicit prop.
    const width = height * .64;
    context.fillStyle = '#514b42'; context.strokeStyle = '#aaa18a'; context.lineWidth = Math.max(.6, scale * 2);
    context.beginPath(); context.moveTo(-width * .36, 0); context.lineTo(width * .36, 0);
    context.lineTo(width * .5, height * .8); context.lineTo(-width * .5, height * .8);
    context.closePath(); context.fill(); context.stroke();
    context.beginPath(); context.moveTo(-width * .36, height * .12); context.lineTo(width * .36, height * .12); context.stroke();
  }
  context.restore();
  return true;
}
