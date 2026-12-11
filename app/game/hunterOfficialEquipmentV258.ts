import manifest from "./data/officialEquipmentV258.json";
import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigBoneId,
  type HunterRigFrame, type RigPoint } from "./hunterRig";
import { PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset, type ProducedArsenalBounds } from "./producedArsenal";
import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";

export interface OfficialEquipmentImageV258 {
  readonly kind: "produced-arsenal" | "archive-recovery" | "generated-supplement";
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
  readonly bytes: number;
  readonly artStatus: "generated-unvalidated";
  readonly canonicalFidelity: "not-certified-1-to-1";
  readonly provenanceManifest?: string;
}

export interface HunterOfficialEquipmentSpecV258 {
  readonly id: string;
  readonly referenceId: string;
  readonly officialSlot: HunterOfficialSlotV181;
  readonly label: string;
  readonly kind: "chest" | "wrist-computer";
  readonly source: OfficialEquipmentImageV258;
  readonly sourceReferenceIds: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly registrationPoint: RigPoint;
  readonly clip: readonly (readonly [number, number])[];
  readonly lidClip?: readonly (readonly [number, number])[];
  /** A separately sourced exterior can cover the inside when the lid faces the
   * viewer. It maps onto the same source plane; it never replaces the cuff. */
  readonly closedFace?: {
    readonly source: OfficialEquipmentImageV258;
    readonly clip: readonly (readonly [number, number])[];
    readonly sourceToLid: AffineMatrix;
  };
  readonly hinge?: { readonly start: RigPoint; readonly end: RigPoint; readonly closedPerpendicularScale: number };
  readonly mount: {
    readonly ownerBone: "torso" | "armFrontLower";
    readonly heightReference: number;
    readonly heightRatio: number;
    readonly shoulderOffsetRatio?: number;
    readonly forearmOffsetRatio?: number;
    readonly nativeZ: number;
    readonly modularZ: number;
  };
  readonly requiresGauntletId?: "jungle-hunter" | "city-hunter";
  readonly replacesUserSlots: readonly string[];
  readonly replacesNativeSlots: readonly string[];
  readonly applyLabel: string;
  readonly removeLabel: string;
  readonly note: string;
  readonly limits: readonly string[];
}

export const HUNTER_OFFICIAL_EQUIPMENT_V258 = manifest.items as unknown as readonly HunterOfficialEquipmentSpecV258[];
type Appearance = Pick<HunterAppearance, "officialSelectionsV181" | "userVariant">;

function finitePoint(point: RigPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function validImage(image: OfficialEquipmentImageV258): boolean {
  return image.src.startsWith("/") && !image.src.includes("..")
    && Number.isSafeInteger(image.width) && image.width > 0
    && Number.isSafeInteger(image.height) && image.height > 0
    && /^[a-f0-9]{64}$/.test(image.sha256) && Number.isSafeInteger(image.bytes) && image.bytes > 0
    && image.artStatus === "generated-unvalidated" && image.canonicalFidelity === "not-certified-1-to-1";
}

/** Original archive metadata stays an archive. Only its explicitly measured
 * adapter is new; no rigReady or human validation flag is changed at the source. */
export function hunterOfficialEquipmentSourceV258(spec: HunterOfficialEquipmentSpecV258,
  assets: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS): OfficialEquipmentImageV258 | null {
  return verifiedSource(spec, spec.source, assets);
}

function verifiedSource(spec: HunterOfficialEquipmentSpecV258, image: OfficialEquipmentImageV258,
  assets: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS): OfficialEquipmentImageV258 | null {
  if (!validImage(image)) return null;
  if (image.kind !== "produced-arsenal") return image;
  const found = assets.filter(asset => asset.id === image.id);
  if (found.length !== 1) return null;
  const source = found[0];
  return source.src === image.src && source.sha256 === image.sha256
    && source.width === image.width && source.height === image.height
    && source.bytes === image.bytes && source.referenceIds.includes(spec.referenceId)
    && source.artStatus === image.artStatus && source.canonicalFidelity === image.canonicalFidelity
    ? image : null;
}

export function hunterOfficialEquipmentV258(referenceId: unknown): HunterOfficialEquipmentSpecV258 | null {
  const matches = HUNTER_OFFICIAL_EQUIPMENT_V258.filter(spec => spec.referenceId === referenceId);
  return matches.length === 1 && hunterOfficialEquipmentSourceV258(matches[0]) ? matches[0] : null;
}

export function hunterOfficialEquipmentSelectedV258(appearance: Appearance, referenceId: unknown): boolean {
  const spec = hunterOfficialEquipmentV258(referenceId);
  return !!spec && appearance.officialSelectionsV181?.[spec.officialSlot] === spec.referenceId;
}

/** The current appearance draft owns this choice. Its normalizer already knows
 * these exact source IDs; selecting art neither equips a locked gauntlet nor
 * creates an inventory item, stat modifier, anatomy or new save owner. */
export function selectHunterOfficialEquipmentV258(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  const spec = hunterOfficialEquipmentV258(referenceId);
  if (!spec || hunterOfficialEquipmentSelectedV258(appearance, referenceId)) return appearance;
  return { ...appearance, presetId: "custom", officialSelectionsV181: {
    ...appearance.officialSelectionsV181, [spec.officialSlot]: spec.referenceId,
  } };
}

export function clearHunterOfficialEquipmentV258(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  const spec = hunterOfficialEquipmentV258(referenceId);
  if (!spec || !hunterOfficialEquipmentSelectedV258(appearance, referenceId)) return appearance;
  const selections = { ...appearance.officialSelectionsV181 };
  delete selections[spec.officialSlot];
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}

export interface HunterOfficialEquipmentContextV258 {
  /** The actually equipped V134 campaign model, not the desired appearance ID. */
  readonly gauntletVariantId?: string;
  readonly gauntletOpen?: number | boolean;
  readonly showGauntlet?: boolean;
  readonly showArmor?: boolean;
  /** A real shield/weapon may own the same wrist for this frame. */
  readonly blockGauntlet?: boolean;
  readonly modularBody?: boolean;
}

function active(spec: HunterOfficialEquipmentSpecV258, appearance: Appearance,
  context: HunterOfficialEquipmentContextV258): boolean {
  if (!hunterOfficialEquipmentSelectedV258(appearance, spec.referenceId)) return false;
  if (spec.kind === "chest") return context.showArmor !== false;
  return context.showGauntlet !== false && !context.blockGauntlet
    && (context.gauntletVariantId ?? "jungle-hunter") === spec.requiresGauntletId;
}

/** Preload only selected sources; callers may supply their actual scene gates.
 * A hidden original modular plate is not an extra requirement of this image. */
export function hunterOfficialEquipmentAssetsV258(appearance: Appearance,
  context?: HunterOfficialEquipmentContextV258): readonly OfficialEquipmentImageV258[] {
  return HUNTER_OFFICIAL_EQUIPMENT_V258.flatMap(spec => {
    if (!hunterOfficialEquipmentSelectedV258(appearance, spec.referenceId) || context && !active(spec, appearance, context)) return [];
    return [spec.source, ...(spec.closedFace && verifiedSource(spec, spec.closedFace.source) ? [spec.closedFace.source] : [])];
  });
}

export interface HunterOfficialEquipmentLayerV258 {
  readonly id: string;
  readonly referenceId: string;
  readonly role: "chest" | "cuff" | "lid" | "knee";
  readonly visual: OfficialEquipmentImageV258;
  readonly ownerBone: HunterRigBoneId;
  readonly matrix: AffineMatrix;
  readonly placement: ProducedArsenalBounds;
  readonly sourceVisibleBounds: ProducedArsenalBounds;
  readonly clip: readonly RigPoint[];
  readonly attachment: RigPoint;
  readonly sourceScale: number;
  readonly z: number;
  readonly replacesUserSlots: readonly string[];
  readonly replacesNativeSlots: readonly string[];
  readonly lidFace?: "interior" | "exterior" | "unverified-reverse";
}

const polygon = (points: readonly (readonly [number, number])[]): readonly RigPoint[] => points.map(([x, y]) => ({ x, y }));
function bounds(points: readonly RigPoint[]): ProducedArsenalBounds {
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Orthographic fold about the measured hinge, with no free translation.
 * Points ON the hinge are invariant, including at the edge-on instant. */
export function officialEquipmentHingeMatrixV258(start: RigPoint, end: RigPoint, factor: number): AffineMatrix | null {
  if (!finitePoint(start) || !finitePoint(end) || !Number.isFinite(factor)) return null;
  const dx = end.x - start.x, dy = end.y - start.y, length = Math.hypot(dx, dy);
  if (length < 1e-8) return null;
  const ux = dx / length, uy = dy / length;
  const a = ux * ux + factor * uy * uy, b = ux * uy * (1 - factor);
  const c = b, d = uy * uy + factor * ux * ux;
  return { a, b, c, d, e: start.x - a * start.x - c * start.y,
    f: start.y - b * start.x - d * start.y };
}

function baseRegistration(spec: HunterOfficialEquipmentSpecV258, frame: HunterRigFrame): {
  matrix: AffineMatrix; sourceScale: number; attachment: RigPoint;
} | null {
  const bone = frame.bones[spec.mount.ownerBone];
  if (!Object.values(bone).every(Number.isFinite)) return null;
  let local: RigPoint, sourceScale: number, angle = 0;
  if (spec.kind === "chest") {
    const back = frame.localMatrices.armBackUpper, front = frame.localMatrices.armFrontUpper;
    if (![back.e, back.f, front.e, front.f].every(Number.isFinite)) return null;
    const shoulderY = (back.f + front.f) / 2;
    const height = Math.abs(shoulderY);
    if (height < 1e-8) return null;
    local = { x: (back.e + front.e) / 2, y: shoulderY + height * (spec.mount.shoulderOffsetRatio ?? 0) };
    sourceScale = height * spec.mount.heightRatio / spec.mount.heightReference;
  } else {
    const wrist = frame.localMatrices.handFront;
    if (![wrist.e, wrist.f].every(Number.isFinite)) return null;
    const length = Math.hypot(wrist.e, wrist.f);
    if (length < 1e-8) return null;
    const ratio = spec.mount.forearmOffsetRatio ?? .5;
    local = { x: wrist.e * ratio, y: wrist.f * ratio };
    sourceScale = length * spec.mount.heightRatio / spec.mount.heightReference;
    angle = Math.atan2(wrist.f, wrist.e) - Math.PI / 2;
  }
  const a = Math.cos(angle) * sourceScale, b = Math.sin(angle) * sourceScale, c = -b, d = a;
  const registration: AffineMatrix = { a, b, c, d,
    e: local.x - a * spec.registrationPoint.x - c * spec.registrationPoint.y,
    f: local.y - b * spec.registrationPoint.x - d * spec.registrationPoint.y };
  return { matrix: multiplyAffine(bone, registration), sourceScale, attachment: transformPoint(bone, local) };
}

/** Consume the FINAL retargeted rig. The source follows that anatomy, breathing,
 * mounted contacts and world reflection; no body segment is stretched for it. */
export function hunterOfficialEquipmentLayersV258(appearance: Appearance, frame: HunterRigFrame,
  context: HunterOfficialEquipmentContextV258 = {}): readonly HunterOfficialEquipmentLayerV258[] {
  const result: HunterOfficialEquipmentLayerV258[] = [];
  for (const spec of HUNTER_OFFICIAL_EQUIPMENT_V258) {
    if (!active(spec, appearance, context)) continue;
    const registration = baseRegistration(spec, frame);
    if (!registration) continue;
    const z = (context.modularBody ?? !!appearance.userVariant) ? spec.mount.modularZ : spec.mount.nativeZ;
    const clip = polygon(spec.clip);
    const shared = { referenceId: spec.referenceId, ownerBone: spec.mount.ownerBone, sourceScale: registration.sourceScale,
      replacesUserSlots: spec.replacesUserSlots, replacesNativeSlots: spec.replacesNativeSlots };
    result.push({ ...shared, id: `${spec.id}-body`, role: spec.kind === "chest" ? "chest" : "cuff",
      visual: spec.source, matrix: registration.matrix, clip, sourceVisibleBounds: bounds(clip),
      placement: { x: 0, y: 0, width: spec.source.width, height: spec.source.height }, attachment: registration.attachment, z });
    if (!spec.hinge || !spec.lidClip) continue;
    const input = typeof context.gauntletOpen === "boolean" ? Number(context.gauntletOpen) : context.gauntletOpen ?? 0;
    const opening = Number.isFinite(input) ? Math.min(1, Math.max(0, input)) : 0;
    const cosine = Math.cos((1 - opening) * Math.PI);
    const factor = cosine < 0 ? cosine * spec.hinge.closedPerpendicularScale : cosine;
    const fold = officialEquipmentHingeMatrixV258(spec.hinge.start, spec.hinge.end, factor);
    if (!fold) continue;
    const exterior = factor < 0 && spec.closedFace && verifiedSource(spec, spec.closedFace.source) ? spec.closedFace : null;
    const visual = exterior?.source ?? spec.source, lidClip = polygon(exterior?.clip ?? spec.lidClip);
    const matrix = multiplyAffine(registration.matrix, exterior ? multiplyAffine(fold, exterior.sourceToLid) : fold);
    result.push({ ...shared, id: `${spec.id}-lid`, role: "lid", visual, matrix, clip: lidClip,
      sourceVisibleBounds: bounds(lidClip), placement: { x: 0, y: 0, width: visual.width, height: visual.height },
      attachment: transformPoint(registration.matrix, spec.hinge.start), z: z + .01,
      lidFace: factor >= 0 ? "interior" : exterior ? "exterior" : "unverified-reverse" });
  }
  return result;
}

export function officialEquipmentImageReadyV258(image: CanvasImageSource | null | undefined,
  source: OfficialEquipmentImageV258): boolean {
  if (!image) return false;
  const size = image as { complete?: boolean; naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  return size.complete !== false && (size.naturalWidth ?? size.width) === source.width
    && (size.naturalHeight ?? size.height) === source.height;
}

/** The actor owns camouflage and vision alpha. Missing art must not hide the
 * old plate: the caller only suppresses old layers after this readiness gate. */
export function drawHunterOfficialEquipmentLayerV258(context: CanvasRenderingContext2D,
  layer: HunterOfficialEquipmentLayerV258, image: CanvasImageSource | null | undefined): boolean {
  if (!officialEquipmentImageReadyV258(image, layer.visual)) return false;
  const m = layer.matrix;
  context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.beginPath();
    layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath(); context.clip();
    context.drawImage(image!, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
