import manifest from "./data/mountedHunterBodyProfiles.json";
import { invertAffine, multiplyAffine, type AffineMatrix, type HunterRigBoneId, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { USER_HUNTER_PARTS, userHunterVariantById, userHunterVariantParts, type UserHunterLayer, type UserHunterSlot } from "./userHunterVariants";
import type { HunterAppearance } from "./types";

export interface MountedBodyProfileLayer {
  readonly sourcePartId: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly placement: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly sha256: string;
}
const ATTACHMENTS = ["head", "armBackUpper", "armFrontUpper", "legBackUpper", "legFrontUpper"] as const;
const SOURCE_POINTS = ["pelvis", "torso", ...ATTACHMENTS, "armBackLower", "armFrontLower"] as const;
type ProfilePoint = typeof SOURCE_POINTS[number];
export interface MountedBodyProfile {
  readonly id: string;
  readonly ownerId: string;
  readonly sourceFacing: "right";
  readonly sourceBindPoints: Readonly<Record<ProfilePoint, RigPoint>>;
  readonly layers: readonly MountedBodyProfileLayer[];
}
/** Each view is an atomic owner bundle. Native owners can be added by a separate
 * source adapter when their corresponding art exists; their current path is untouched. */
const REQUIRED_SLOTS: Readonly<Record<string, readonly UserHunterSlot[]>> = {
  "series02-biomech-rider": ["torso", "pelvis", "head", "dreads", "chest", "belt", "shoulder-back", "shoulder-front"],
  "series02-rhino-rider": ["torso", "pelvis", "head", "mask", "dreads", "chest", "neck-wrap", "belt", "loincloth",
    "shoulder-back", "shoulder-front", "upper-arm-armor-back", "upper-arm-armor-front"],
};
const PROFILE_BONES = new Set<HunterRigBoneId>(["head", "torso", "pelvis", "armBackUpper", "armFrontUpper"]);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const point = (value: unknown): value is RigPoint => record(value) && finite(value.x) && finite(value.y);
const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** Incomplete or mismatched art cannot activate a partial perspective. */
export function compileMountedBodyProfiles(raw: unknown): readonly MountedBodyProfile[] {
  if (!record(raw) || raw.schemaVersion !== 1 || raw.artStatus !== "generated-unvalidated" || !Array.isArray(raw.profiles)) return [];
  const profiles: MountedBodyProfile[] = [];
  for (const candidate of raw.profiles) {
    if (!record(candidate) || typeof candidate.id !== "string" || !candidate.id || typeof candidate.ownerId !== "string"
      || candidate.sourceFacing !== "right" || !Array.isArray(candidate.layers) || !record(candidate.sourceBindPoints)) continue;
    const required = REQUIRED_SLOTS[candidate.ownerId], owner = userHunterVariantById(candidate.ownerId);
    if (!required || !owner?.bindPoints || profiles.some(profile => profile.id === candidate.id || profile.ownerId === candidate.ownerId)) continue;
    const points = candidate.sourceBindPoints;
    if (SOURCE_POINTS.some(key => !point(points[key]))) continue;
    const bind = points as Record<ProfilePoint, RigPoint>;
    if (Math.hypot(bind.pelvis.x - 128, bind.pelvis.y - 177.9) > .01
      || Math.hypot(bind.torso.x - bind.pelvis.x, bind.torso.y - bind.pelvis.y) > .01
      || ATTACHMENTS.some(key => !owner.bindPoints?.[key]
        || Math.hypot(bind[key].x - owner.bindPoints[key]!.x, bind[key].y - owner.bindPoints[key]!.y) > 32)) continue;
    const layers: MountedBodyProfileLayer[] = [];
    for (const value of candidate.layers) {
      if (!record(value) || typeof value.sourcePartId !== "string" || typeof value.src !== "string"
        || !value.src.startsWith(`/assets/mounted-body-profiles/${candidate.ownerId}/`)
        || !finite(value.width) || !Number.isInteger(value.width) || value.width < 1
        || !finite(value.height) || !Number.isInteger(value.height) || value.height < 1
        || !record(value.placement) || !point(value.placement) || !finite(value.placement.width) || value.placement.width <= 0
        || !finite(value.placement.height) || value.placement.height <= 0
        || Math.abs(value.placement.width / value.width - value.placement.height / value.height) > .00005
        || typeof value.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(value.sha256)) continue;
      const source = USER_HUNTER_PARTS.find(part => part.id === value.sourcePartId);
      if (!source || source.variantId !== candidate.ownerId || !required.includes(source.slot)
        || layers.some(layer => layer.sourcePartId === value.sourcePartId)) continue;
      layers.push(value as unknown as MountedBodyProfileLayer);
    }
    if (layers.length !== required.length || candidate.layers.length !== required.length
      || required.some(slot => !layers.some(layer => USER_HUNTER_PARTS.find(part => part.id === layer.sourcePartId)?.slot === slot))) continue;
    profiles.push({ id: candidate.id, ownerId: candidate.ownerId, sourceFacing: "right", sourceBindPoints: bind, layers });
  }
  return profiles;
}
export const MOUNTED_BODY_PROFILES = compileMountedBodyProfiles(manifest);

/** Unsupported borrowed torso/head equipment retains the complete existing view,
 * including a Falmer mask. No saved part is hidden, replaced or reassigned. */
export function mountedBodyProfileFor(appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId">): MountedBodyProfile | null {
  const profile = MOUNTED_BODY_PROFILES.find(item => item.ownerId === appearance.userVariant?.variantId);
  if (!profile) return null;
  const parts = userHunterVariantParts(appearance);
  const affected = parts.filter(part => PROFILE_BONES.has(part.bone)
    && part.slot !== "upper-arm-back" && part.slot !== "upper-arm-front");
  if (affected.some(part => !profile.layers.some(layer => layer.sourcePartId === part.id))) return null;
  return profile;
}

/** The original view is exact on foot. One continuous weight owns both the art
 * blend and the projected trunk attachments during mount/dismount. */
export function mountedBodyProfileAmount(seatAmount: number): number {
  const t = Number.isFinite(seatAmount) ? clamp((seatAmount - .62) / .38) : 0;
  return t * t * (3 - 2 * t);
}

/** Only trunk attachment points change. Elbow, wrist, knee and ankle translations
 * stay authored, so the existing IK still uses exactly the same segment lengths. */
export function applyMountedBodyProfileAttachments(frame: HunterRigFrame, profile: MountedBodyProfile, amount: number): void {
  const weight = clamp(amount), points = profile.sourceBindPoints;
  const oldShoulder = { x: frame.localMatrices.armBackUpper.e, y: frame.localMatrices.armBackUpper.f };
  for (const bone of ATTACHMENTS) {
    const parent = bone.startsWith("leg") ? points.pelvis : points.torso;
    const local = frame.localMatrices[bone];
    local.e += (points[bone].x - parent.x - local.e) * weight;
    local.f += (points[bone].y - parent.y - local.f) * weight;
  }
  const caster = frame.localMatrices.casterShoulderMount;
  caster.e += frame.localMatrices.armBackUpper.e - oldShoulder.x;
  caster.f += frame.localMatrices.armBackUpper.f - oldShoulder.y;
}

function profileSourceMatrix(profile: MountedBodyProfile, bone: HunterRigBoneId): AffineMatrix {
  const origin = profile.sourceBindPoints[bone as ProfilePoint];
  let angle = 0;
  if (bone === "armBackUpper" || bone === "armFrontUpper") {
    const lower = bone === "armBackUpper" ? "armBackLower" : "armFrontLower";
    const next = profile.sourceBindPoints[lower], original = userHunterVariantById(profile.ownerId)!.bindPoints!;
    angle = Math.atan2(next.y - origin.y, next.x - origin.x)
      - Math.atan2(original[lower]!.y - original[bone]!.y, original[lower]!.x - original[bone]!.x);
  }
  return { a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: origin.x, f: origin.y };
}

export interface MountedProfileRenderLayer extends UserHunterLayer { readonly opacity: number; readonly renderKey: string }
export function mountedBodyProfileLayers(layers: readonly UserHunterLayer[], frame: HunterRigFrame,
  profile: MountedBodyProfile | null, amount: number): readonly MountedProfileRenderLayer[] {
  const weight = clamp(amount);
  return layers.flatMap(layer => {
    const asset = profile && weight > 0 ? profile.layers.find(item => item.sourcePartId === layer.part.id) : null;
    const original = { ...layer, opacity: asset ? 1 - weight : 1, renderKey: `${layer.part.id}:original` };
    if (!asset || !profile) return [original];
    const projected = { part: { ...layer.part, src: asset.src, placement: asset.placement },
      matrix: multiplyAffine(frame.bones[layer.part.bone], invertAffine(profileSourceMatrix(profile, layer.part.bone))),
      opacity: weight, renderKey: `${layer.part.id}:mounted-three-quarter` };
    return weight === 1 ? [projected] : [original, projected];
  });
}

export function mountedBodyProfileAssets(appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId">): readonly MountedBodyProfileLayer[] {
  const profile = mountedBodyProfileFor(appearance);
  if (!profile) return [];
  const ids = new Set(userHunterVariantParts(appearance).map(part => part.id));
  return profile.layers.filter(layer => ids.has(layer.sourcePartId));
}
