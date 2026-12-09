import spec from "./data/feralMedicalV257.json";
import { PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset } from "./producedArsenal";
import { mountedGripHandSelections, type MountedGripHandSelection } from "./mountedGripHands";
import { MEDICOMP_PHASE_SECONDS_V270, sampleMedicompV270, type MedicompTreatmentV270 } from "./systems/medicompPresentationV270";
import type { HunterAppearance } from "./types";

export const FERAL_MEDICAL_V257 = spec;
type Appearance = Pick<HunterAppearance, "officialSelectionsV181" | "bodyMorphId" | "userVariant">;
export interface FeralMedicalAssetV257 {
  readonly id: string; readonly src: string; readonly width: number; readonly height: number;
}
export interface FeralMedicalUseV257 {
  readonly phase: MedicompTreatmentV270["phase"];
  /** Progress of the existing phase, never a new animation clock. */
  readonly progress: number;
  readonly reach: number;
  readonly visibility: number;
}

/** Preserve the exact retained source, its reference and its review status. */
export function feralMedicalSourceV257(catalogue: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS): ProducedArsenalAsset | null {
  const matches = catalogue.filter(asset => asset.id === spec.source.assetId);
  if (matches.length !== 1) return null;
  const asset = matches[0];
  return asset.src === spec.source.src && asset.width === spec.source.width && asset.height === spec.source.height &&
    asset.sha256 === spec.source.sha256 && asset.referenceIds.includes(spec.referenceId) &&
    asset.artStatus === spec.artStatus && asset.canonicalFidelity === spec.canonicalFidelity ? asset : null;
}
export function feralMedicalReferenceV257(referenceId: unknown): boolean {
  return referenceId === spec.referenceId && !!feralMedicalSourceV257();
}
export function feralMedicalSelectedV257(appearance: Pick<HunterAppearance, "officialSelectionsV181">): boolean {
  return appearance.officialSelectionsV181?.gadget === spec.referenceId && !!feralMedicalSourceV257();
}

/** Use the highest visible selected hand/glove. An unmeasured borrowed glove
 * cannot acquire a generic grip, nor can a different modular body borrow one. */
export function feralMedicalHandV257(appearance: Pick<HunterAppearance, "bodyMorphId" | "userVariant">): MountedGripHandSelection | null {
  if (appearance.userVariant) {
    if (!spec.modularOwners.includes(appearance.userVariant.variantId)) return null;
  } else if (!spec.nativeOwners.includes(appearance.bodyMorphId)) return null;
  const hand = mountedGripHandSelections(appearance).find(selection => selection.bone === "handFront");
  if (!hand || (appearance.userVariant ? !hand.asset.sourcePartId || !spec.modularOwners.includes(hand.asset.ownerId)
    : !!hand.asset.sourcePartId || hand.asset.ownerId !== appearance.bodyMorphId)) return null;
  return hand;
}
export function feralMedicalCompatibleV257(appearance: Appearance): boolean {
  return !!feralMedicalSourceV257() && !!feralMedicalHandV257(appearance);
}
export function selectFeralMedicalV257(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!feralMedicalReferenceV257(referenceId) || feralMedicalSelectedV257(appearance)) return appearance;
  return { ...appearance, presetId: "custom", officialSelectionsV181: { ...appearance.officialSelectionsV181, gadget: spec.referenceId } };
}
export function clearFeralMedicalV257(appearance: HunterAppearance): HunterAppearance {
  if (appearance.officialSelectionsV181?.gadget !== spec.referenceId) return appearance;
  const selections = { ...appearance.officialSelectionsV181 }; delete selections.gadget;
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}
export function feralMedicalAssetsV257(appearance: Appearance): readonly FeralMedicalAssetV257[] {
  if (!feralMedicalSelectedV257(appearance)) return [];
  const source = feralMedicalSourceV257(), hand = feralMedicalHandV257(appearance);
  return source && hand ? [source, hand.asset] : [];
}
export type FeralMedicalImagesV257 = Partial<Record<string, { readonly naturalWidth: number; readonly naturalHeight: number } | null>>;
export function feralMedicalImagesReadyV257(appearance: Appearance, images: FeralMedicalImagesV257): boolean {
  const required = feralMedicalAssetsV257(appearance);
  return required.length === 2 && required.every(asset => images[asset.id]?.naturalWidth === asset.width && images[asset.id]?.naturalHeight === asset.height);
}
export function feralMedicalAssetFailuresV257(appearance: Appearance, images: FeralMedicalImagesV257): readonly string[] {
  return feralMedicalAssetsV257(appearance).filter(asset => images[asset.id]?.naturalWidth !== asset.width ||
    images[asset.id]?.naturalHeight !== asset.height).map(asset => asset.id);
}
const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
/** The actual Medicomp owns admission, interruption, dose and completion. This
 * interpreted prop projects its two existing phases without changing any state. */
export function sampleFeralMedicalUseV257(treatment?: MedicompTreatmentV270 | null, allowed = true): FeralMedicalUseV257 | null {
  if (!allowed || !sampleMedicompV270(treatment) || !treatment) return null;
  const progress = 1 - treatment.remainingSeconds / MEDICOMP_PHASE_SECONDS_V270[treatment.phase];
  const reach = treatment.phase === "preparation" ? smooth(progress)
    : 1 - smooth((progress - spec.mount.applicationReleaseStart) / (1 - spec.mount.applicationReleaseStart));
  return { phase: treatment.phase, progress, reach, visibility: treatment.phase === "preparation"
    ? smooth(progress / .22) : 1 - smooth((progress - .94) / .06) };
}
