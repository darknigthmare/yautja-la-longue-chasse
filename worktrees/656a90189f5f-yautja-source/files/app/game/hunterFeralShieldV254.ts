import spec from "./data/feralShieldV254.json";
import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type HunterRigInput, type RigPoint } from "./hunterRig";
import { PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset, type ProducedArsenalBounds } from "./producedArsenal";
import { normalizeHuntMeleeState, type HuntMeleeState } from "./systems/huntMeleeCombat";
import type { HunterAppearance } from "./types";

export const FERAL_SHIELD_V254 = spec;
export type FeralShieldStateV254 = "folded" | "deployed";
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;
export interface FeralShieldLayerV254 {
  readonly id: "feral-shield-v254";
  readonly role: "shield";
  readonly state: FeralShieldStateV254;
  readonly referenceId: string;
  readonly visual: ProducedArsenalAsset;
  readonly ownerBone: "armBackLower";
  readonly anatomicalSide: "left";
  readonly replacesUserSlot: "gauntlet-back";
  readonly suppressesWristbladeHousing: true;
  readonly suppressesExtendedBlades: boolean;
  readonly matrix: AffineMatrix;
  readonly placement: ProducedArsenalBounds;
  readonly sourceVisibleBounds: ProducedArsenalBounds;
  readonly clip: readonly RigPoint[];
  readonly attachment: RigPoint;
  readonly sourceScale: number;
  readonly z: number;
}

/** Both states belong to one left-arm assembly. No substitute asset is accepted. */
export function feralShieldSourcesV254(catalogue: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS):
  { folded: ProducedArsenalAsset; deployed: ProducedArsenalAsset } | null {
  const images: Partial<Record<FeralShieldStateV254, ProducedArsenalAsset>> = {};
  for (const state of ["folded", "deployed"] as const) {
    const source = spec.sources[state], matches = catalogue.filter(asset => asset.id === source.assetId);
    const image = matches[0];
    if (matches.length !== 1 || image.src !== source.src || image.sha256 !== source.sha256
      || image.width !== source.width || image.height !== source.height
      || !image.referenceIds.includes(spec.referenceIds[state]) || image.artStatus !== spec.artStatus
      || image.canonicalFidelity !== spec.canonicalFidelity) return null;
    images[state] = image;
  }
  return images as { folded: ProducedArsenalAsset; deployed: ProducedArsenalAsset };
}

export function feralShieldReferenceV254(referenceId: unknown): boolean {
  return (referenceId === spec.referenceIds.folded || referenceId === spec.referenceIds.deployed) && !!feralShieldSourcesV254();
}
export const feralShieldSelectedV254 = (appearance: Appearance): boolean =>
  feralShieldReferenceV254(appearance.officialSelectionsV181?.bouclier);

/** Existing cosmetic persistence only: never grants a weapon, gear item, defense or resource. */
export function selectFeralShieldV254(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!feralShieldReferenceV254(referenceId) || appearance.officialSelectionsV181?.bouclier === referenceId) return appearance;
  return { ...appearance, presetId: "custom", officialSelectionsV181: { ...appearance.officialSelectionsV181, bouclier: referenceId as string } };
}
export function clearFeralShieldV254(appearance: HunterAppearance): HunterAppearance {
  if (!feralShieldSelectedV254(appearance)) return appearance;
  const selections = { ...appearance.officialSelectionsV181 }; delete selections.bouclier;
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}
export function feralShieldAssetsV254(appearance: Appearance): readonly ProducedArsenalAsset[] {
  const sources = feralShieldSelectedV254(appearance) && feralShieldSourcesV254();
  return sources ? [sources.folded, sources.deployed] : [];
}

/** Presentation follows the real melee owner. The archived reference's state is
 * never treated as an active defense. Mounted/occupied hands keep the cuff shut.
 * Only an explicitly identified inspector may show either documentary state. */
export function feralShieldStateV254(appearance: Appearance, melee?: HuntMeleeState | null,
  options: { handsOccupied?: boolean; inspectionState?: FeralShieldStateV254 } = {}): FeralShieldStateV254 | null {
  if (!feralShieldSelectedV254(appearance)) return null;
  if (options.handsOccupied) return "folded";
  if (options.inspectionState === "folded" || options.inspectionState === "deployed") return options.inspectionState;
  return melee && normalizeHuntMeleeState(melee).defensePhase === "parry" ? "deployed" : "folded";
}

/** Inject before solveHunterRig/retargeting. The existing command owns timing;
 * this pose changes neither collisions nor the player's attack/defense state. */
export function feralShieldJointRotationsV254(state: FeralShieldStateV254 | null): HunterRigInput["jointRotations"] {
  return state === "deployed" ? { ...spec.parryPose } : undefined;
}

const rectangle = ({ x, y, width, height }: ProducedArsenalBounds): readonly RigPoint[] => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height },
];
const CLIPS = { folded: rectangle(spec.sources.folded.clipBounds), deployed: rectangle(spec.sources.deployed.clipBounds) };

/** The two original images share exactly the same forearm-owned mechanism
 * attachment. The folded wrist is also registered to the solved hand joint.
 * Uniform scaling retains each source's proportions; no second anatomical side
 * or unproduced lamella animation is synthesized. Frame is already retargeted. */
export function feralShieldV254(appearance: Appearance, frame: HunterRigFrame,
  requestedState: FeralShieldStateV254 = "folded"): FeralShieldLayerV254 | null {
  const sources = feralShieldSelectedV254(appearance) && feralShieldSourcesV254();
  if (!sources) return null;
  const wrist = frame.localMatrices.handBack, owner = frame.bones.armBackLower;
  if (![wrist.e, wrist.f, ...Object.values(owner)].every(Number.isFinite)) return null;
  const length = Math.hypot(wrist.e, wrist.f);
  if (length <= Number.EPSILON) return null;
  const state = frame.pose === "climb" || frame.pose === "extract" ? "folded" : requestedState;
  if (state !== "folded" && state !== "deployed") return null;
  const source = spec.sources[state], attachment = { x: wrist.e * spec.mount.hingeAlongForearm, y: wrist.f * spec.mount.hingeAlongForearm };
  const axis = state === "folded" ? spec.sources.folded.wristPoint : spec.sources.deployed.axisPoint;
  const angle = Math.atan2(wrist.f, wrist.e) - Math.atan2(axis.y - source.registrationPoint.y, axis.x - source.registrationPoint.x);
  const sourceScale = state === "folded"
    ? length * (1 - spec.mount.hingeAlongForearm) / Math.hypot(axis.x - source.registrationPoint.x, axis.y - source.registrationPoint.y)
    : length * spec.mount.deployedDiameterPerForearm / spec.sources.deployed.opaqueBounds.height;
  const a = Math.cos(angle) * sourceScale, b = Math.sin(angle) * sourceScale, c = -b, d = a;
  const registration = { a, b, c, d,
    e: attachment.x - a * source.registrationPoint.x - c * source.registrationPoint.y,
    f: attachment.y - b * source.registrationPoint.x - d * source.registrationPoint.y };
  return { id: "feral-shield-v254", role: "shield", state, referenceId: spec.referenceIds[state], visual: sources[state],
    ownerBone: "armBackLower", anatomicalSide: "left", replacesUserSlot: "gauntlet-back", suppressesWristbladeHousing: true,
    suppressesExtendedBlades: state === "deployed", matrix: multiplyAffine(owner, registration),
    placement: { x: 0, y: 0, width: source.width, height: source.height }, sourceVisibleBounds: source.clipBounds,
    clip: CLIPS[state], attachment: transformPoint(owner, attachment), sourceScale,
    z: state === "folded" ? spec.mount.foldedZ : spec.mount.deployedZ };
}

/** Caller shares the owner's cloak alpha and anatomical draw pass. */
export function drawFeralShieldLayerV254(context: CanvasRenderingContext2D, layer: FeralShieldLayerV254,
  image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  const m = layer.matrix; context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f); context.beginPath();
    layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath(); context.clip(); context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
