import data from "./data/wristComputersV254.json";
import { invertAffine, multiplyAffine, transformPoint,
  type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { gauntletByIdV132, DEFAULT_GAUNTLET_ID_V132 } from "./systems/clanWarGauntletCatalogV132";
import type { HunterAppearance } from "./types";

export type WristComputerIdV254 = "jungle-hunter" | "city-hunter";
export type WristComputerPartV254 = "base" | "lid-outer" | "lid-inner";
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;

export interface WristComputerAssetV254 {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
  readonly artStatus: "generated-unvalidated";
  readonly canonicalFidelity: "not-certified-1-to-1";
}

export interface WristComputerFaceV254 {
  readonly clip: readonly RigPoint[];
  /** Source pixels on the same physical hinge edge. */
  readonly hingeTop: RigPoint;
  readonly hingeBottom: RigPoint;
  /** Opposite top corner, used with the hinge to register this planar face. */
  readonly freeTop: RigPoint;
}

export interface WristComputerProfileV254 {
  readonly id: WristComputerIdV254;
  readonly referenceId: string;
  readonly label: string;
  readonly asset: WristComputerAssetV254;
  readonly sourceReferences: readonly { readonly assetId: string; readonly src: string; readonly sha256: string }[];
  readonly base: {
    readonly clip: readonly RigPoint[];
    readonly elbowSocket: RigPoint;
    readonly wristSocket: RigPoint;
    readonly hingeTop: RigPoint;
    readonly hingeBottom: RigPoint;
    readonly closedFreeTop: RigPoint;
  };
  readonly outer: WristComputerFaceV254;
  readonly inner: WristComputerFaceV254;
  readonly mount: {
    readonly elbowRatio: number;
    readonly wristRatio: number;
    readonly maximumOpenAngle: number;
    /** Orthographic depth projection along the hinge, per unit lid width.
     * Keeps both hinge endpoints fixed throughout opening. */
    readonly depthLiftRatio: number;
    readonly z: number;
  };
}

export interface WristComputerLayerV254 {
  readonly id: string;
  readonly profileId: WristComputerIdV254;
  readonly referenceId: string;
  readonly part: WristComputerPartV254;
  readonly visual: WristComputerAssetV254;
  readonly ownerBone: "armFrontLower";
  readonly matrix: AffineMatrix;
  readonly clip: readonly RigPoint[];
  readonly placement: { readonly x: 0; readonly y: 0; readonly width: number; readonly height: number };
  readonly z: number;
}

export interface WristComputerAssemblyV254 {
  readonly id: WristComputerIdV254;
  readonly referenceId: string;
  readonly ownerBone: "armFrontLower";
  readonly replacesUserSlot: "gauntlet-front";
  readonly openProgress: number;
  readonly openingAngle: number;
  readonly layers: readonly WristComputerLayerV254[];
  readonly elbowAttachment: RigPoint;
  readonly wristAttachment: RigPoint;
  readonly hingeTop: RigPoint;
  readonly hingeBottom: RigPoint;
  readonly sourceScale: number;
}

const REFERENCE_IDS: Readonly<Record<WristComputerIdV254, string>> = {
  "jungle-hunter": "gauntlet-necajungle-jungle-hunter-gauntlet-ouvrant",
  "city-hunter": "v183-city-gauntlet-city-hunter-gauntlet-ouvrant",
};
const finitePoint = (p: RigPoint): boolean => Number.isFinite(p.x) && Number.isFinite(p.y);
const pointDifference = (a: RigPoint, b: RigPoint): RigPoint => ({ x: a.x - b.x, y: a.y - b.y });
const length = (p: RigPoint): number => Math.hypot(p.x, p.y);
const cross = (a: RigPoint, b: RigPoint): number => a.x * b.y - a.y * b.x;

function validProfile(profile: WristComputerProfileV254): boolean {
  const { asset, base, mount } = profile;
  if (REFERENCE_IDS[profile.id] !== profile.referenceId
    || !asset.src.startsWith("/assets/produced-arsenal/") || !asset.src.endsWith("-parts-v254.png")
    || !/^[a-f0-9]{64}$/.test(asset.sha256)
    || !Number.isInteger(asset.width) || asset.width <= 0
    || !Number.isInteger(asset.height) || asset.height <= 0
    || asset.artStatus !== "generated-unvalidated" || asset.canonicalFidelity !== "not-certified-1-to-1"
    || !Number.isFinite(mount.depthLiftRatio) || !Number.isFinite(mount.z)
    || !(mount.elbowRatio >= 0 && mount.elbowRatio < mount.wristRatio && mount.wristRatio <= 1)
    || !(mount.maximumOpenAngle > Math.PI / 2 && mount.maximumOpenAngle <= Math.PI)) return false;
  const points = [base.elbowSocket, base.wristSocket, base.hingeTop, base.hingeBottom, base.closedFreeTop,
    ...base.clip, ...profile.outer.clip, ...profile.inner.clip];
  for (const face of [profile.outer, profile.inner]) {
    points.push(face.hingeTop, face.hingeBottom, face.freeTop);
    if (face.clip.length < 3 || Math.abs(cross(pointDifference(face.hingeBottom, face.hingeTop),
      pointDifference(face.freeTop, face.hingeTop))) < 1) return false;
  }
  return base.clip.length >= 3 && length(pointDifference(base.wristSocket, base.elbowSocket)) > 1
    && length(pointDifference(base.hingeBottom, base.hingeTop)) > 1
    && Math.abs(cross(pointDifference(base.hingeBottom, base.hingeTop), pointDifference(base.closedFreeTop, base.hingeTop))) > 1
    && points.every(p => finitePoint(p) && p.x >= 0 && p.x <= asset.width && p.y >= 0 && p.y <= asset.height);
}

/** Only complete, measured assemblies are equipable. Original study PNGs and
 * V139 vector prototypes are never silently relabelled as these new sources. */
export const WRIST_COMPUTER_PROFILES_V254: readonly WristComputerProfileV254[] =
  (data.profiles as unknown as readonly WristComputerProfileV254[]).filter(validProfile);

export function wristComputerProfileV254(referenceId: unknown): WristComputerProfileV254 | null {
  if (typeof referenceId !== "string") return null;
  const matches = WRIST_COMPUTER_PROFILES_V254.filter(profile => profile.referenceId === referenceId);
  return matches.length === 1 ? matches[0] : null;
}

export function wristComputerReferenceV254(referenceId: unknown): boolean {
  return !!wristComputerProfileV254(referenceId);
}

export function wristComputerSelectedV254(appearance: Appearance): boolean {
  return wristComputerReferenceV254(appearance.officialSelectionsV181?.gauntlet);
}

/** Persistence remains in the existing cosmetic selection. A draft does not
 * award/unlock a campaign gauntlet, alter anatomy, or replace a player's kit. */
export function selectWristComputerV254(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  const profile = wristComputerProfileV254(referenceId);
  if (!profile || appearance.officialSelectionsV181?.gauntlet === profile.referenceId) return appearance;
  return { ...appearance, presetId: "custom",
    officialSelectionsV181: { ...appearance.officialSelectionsV181, gauntlet: profile.referenceId } };
}

/** Call for an explicit modular-front-gauntlet or campaign-model choice.
 * Unrelated gauntlet references and all other slots remain owned by their systems. */
export function clearWristComputerV254(appearance: HunterAppearance): HunterAppearance {
  if (!wristComputerSelectedV254(appearance)) return appearance;
  const selections = { ...appearance.officialSelectionsV181 };
  delete selections.gauntlet;
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}

export function wristComputerAssetsV254(appearance: Appearance): readonly WristComputerAssetV254[] {
  const profile = wristComputerProfileV254(appearance.officialSelectionsV181?.gauntlet);
  return profile ? [profile.asset] : [];
}

export type WristComputerOwnerV254 =
  | { readonly kind: "registered-wrist-computer"; readonly profileId: WristComputerIdV254; readonly referenceId: string }
  | { readonly kind: "modular-gauntlet"; readonly slot: "gauntlet-front" }
  | { readonly kind: "campaign-gauntlet"; readonly modelId: string };

/** Rendering precedence only. The existing campaign archive still validates
 * rank, receipts and the currently equipped model before passing that ID here. */
export function resolveWristComputerOwnerV254(appearance: Appearance,
  options: { readonly equippedModelId?: string; readonly hasModularGauntlet?: boolean } = {}): WristComputerOwnerV254 {
  const profile = wristComputerProfileV254(appearance.officialSelectionsV181?.gauntlet);
  if (profile) return { kind: "registered-wrist-computer", profileId: profile.id, referenceId: profile.referenceId };
  if (options.hasModularGauntlet) return { kind: "modular-gauntlet", slot: "gauntlet-front" };
  return { kind: "campaign-gauntlet", modelId: gauntletByIdV132(options.equippedModelId ?? "")?.id ?? DEFAULT_GAUNTLET_ID_V132 };
}

export function normalizeWristComputerOpenV254(progress: number | boolean | undefined, handsOccupied = false): number {
  if (handsOccupied || progress === undefined) return 0;
  if (typeof progress === "boolean") return progress ? 1 : 0;
  return Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
}

/** Existing player.gauntletOpen remains the state owner. Exponential damping
 * has the same 11/s response at any frame rate; pause/invalid delta cannot jump. */
export function stepWristComputerOpenV254(current: number, deltaSeconds: number, targetOpen: boolean, handsOccupied = false): number {
  const start = normalizeWristComputerOpenV254(current, handsOccupied);
  if (handsOccupied || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return start;
  const target = targetOpen ? 1 : 0;
  return target + (start - target) * Math.exp(-11 * deltaSeconds);
}

/** Similarity transform: align two sockets without stretching the device. */
function socketRegistration(sourceA: RigPoint, sourceB: RigPoint, targetA: RigPoint, targetB: RigPoint): AffineMatrix | null {
  const source = pointDifference(sourceB, sourceA), target = pointDifference(targetB, targetA);
  const squared = source.x * source.x + source.y * source.y;
  if (squared < 1e-8 || length(target) < 1e-6) return null;
  const a = (target.x * source.x + target.y * source.y) / squared;
  const b = (target.y * source.x - target.x * source.y) / squared;
  return { a, b, c: -b, d: a, e: targetA.x - a * sourceA.x + b * sourceA.y,
    f: targetA.y - b * sourceA.x - a * sourceA.y };
}

const planeBasis = (top: RigPoint, bottom: RigPoint, free: RigPoint): AffineMatrix => ({
  a: bottom.x - top.x, b: bottom.y - top.y, c: free.x - top.x, d: free.y - top.y, e: top.x, f: top.y,
});

/** The two measured hinge endpoints stay fixed. Only the lid's perpendicular
 * extent rotates. The exterior/interior changes at edge-on, never by swapping
 * two complete gauntlet images in incompatible perspectives. */
export function wristComputerLidRegistrationV254(profile: WristComputerProfileV254, openProgress: number): {
  readonly part: "lid-outer" | "lid-inner";
  readonly matrix: AffineMatrix;
  readonly clip: readonly RigPoint[];
  readonly angle: number;
} | null {
  const angle = normalizeWristComputerOpenV254(openProgress) * profile.mount.maximumOpenAngle;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  if (Math.abs(cosine) < 1e-5) return null;
  const { hingeTop: top, hingeBottom: bottom, closedFreeTop: free } = profile.base;
  const along = pointDifference(bottom, top), hingeLength = length(along);
  const axis = { x: along.x / hingeLength, y: along.y / hingeLength };
  const closed = pointDifference(free, top), longitudinal = closed.x * axis.x + closed.y * axis.y;
  const across = { x: closed.x - longitudinal * axis.x, y: closed.y - longitudinal * axis.y };
  const lift = -length(across) * profile.mount.depthLiftRatio * sine;
  const movingFree = { x: top.x + axis.x * (longitudinal + lift) + across.x * cosine,
    y: top.y + axis.y * (longitudinal + lift) + across.y * cosine };
  const part = cosine > 0 ? "lid-outer" : "lid-inner";
  const face = cosine > 0 ? profile.outer : profile.inner;
  return { part, clip: face.clip, angle,
    matrix: multiplyAffine(planeBasis(top, bottom, movingFree), invertAffine(planeBasis(face.hingeTop, face.hingeBottom, face.freeTop))) };
}

/** Consume the fully retargeted/mounted frame once. The lower-arm matrix owns
 * rotation, mirroring, camera and morphology; the local hand translation gives
 * the current elbow-to-wrist span, independent of the hand's grip rotation. */
export function wristComputerV254(appearance: Appearance, frame: HunterRigFrame,
  options: { readonly openProgress?: number | boolean; readonly handsOccupied?: boolean } = {}): WristComputerAssemblyV254 | null {
  const profile = wristComputerProfileV254(appearance.officialSelectionsV181?.gauntlet);
  if (!profile) return null;
  const owner = frame.bones.armFrontLower, hand = frame.localMatrices.handFront;
  if (![...Object.values(owner), hand.e, hand.f].every(Number.isFinite)
    || Math.abs(owner.a * owner.d - owner.b * owner.c) < 1e-10) return null;
  const elbow = { x: hand.e * profile.mount.elbowRatio, y: hand.f * profile.mount.elbowRatio };
  const wrist = { x: hand.e * profile.mount.wristRatio, y: hand.f * profile.mount.wristRatio };
  const registration = socketRegistration(profile.base.elbowSocket, profile.base.wristSocket, elbow, wrist);
  if (!registration) return null;
  const matrix = multiplyAffine(owner, registration);
  const openProgress = normalizeWristComputerOpenV254(options.openProgress, options.handsOccupied);
  const lid = wristComputerLidRegistrationV254(profile, openProgress);
  const layer = (part: WristComputerPartV254, partMatrix: AffineMatrix, clip: readonly RigPoint[], z: number): WristComputerLayerV254 => ({
    id: `${profile.id}-wrist-computer-${part}-v254`, profileId: profile.id, referenceId: profile.referenceId,
    part, visual: profile.asset, ownerBone: "armFrontLower", matrix: partMatrix, clip,
    placement: { x: 0, y: 0, width: profile.asset.width, height: profile.asset.height }, z,
  });
  const layers: WristComputerLayerV254[] = [layer("base", matrix, profile.base.clip, profile.mount.z)];
  if (lid) layers.push(layer(lid.part, multiplyAffine(matrix, lid.matrix), lid.clip, profile.mount.z + .1));
  return { id: profile.id, referenceId: profile.referenceId, ownerBone: "armFrontLower", replacesUserSlot: "gauntlet-front",
    openProgress, openingAngle: openProgress * profile.mount.maximumOpenAngle, layers,
    elbowAttachment: transformPoint(owner, elbow), wristAttachment: transformPoint(owner, wrist),
    hingeTop: transformPoint(matrix, profile.base.hingeTop), hingeBottom: transformPoint(matrix, profile.base.hingeBottom),
    sourceScale: Math.hypot(registration.a, registration.b) };
}

/** Canvas/DOM share the same source, clip and matrix. Parent cloak alpha and
 * mounted near/far clipping remain authoritative, including exceptional draws. */
export function drawWristComputerLayerV254(context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  layer: WristComputerLayerV254, image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const size = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((size.naturalWidth ?? size.width) !== layer.visual.width || (size.naturalHeight ?? size.height) !== layer.visual.height) return false;
  const m = layer.matrix;
  context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.beginPath();
    layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath(); context.clip();
    context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}

type WristComputerSurfaceV254 = HTMLCanvasElement | OffscreenCanvas;
type SurfaceFactoryV254 = (width: number, height: number) => WristComputerSurfaceV254 | null;
interface CompositeV254 { readonly key: string; readonly surface: WristComputerSurfaceV254; readonly x: number; readonly y: number }
const composites = new WeakMap<object, CompositeV254[]>();
const identity: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function createSurface(width: number, height: number): WristComputerSurfaceV254 | null {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  return canvas;
}

/** Compose the opaque assembly before applying the owner's cloak alpha once.
 * Per-layer alpha would reveal the display through its closed metal cover.
 * Local-source composites are independent of pose/scale/facing and cached at
 * most twice per decoded atlas (normally one closed and one animated state). */
export function drawWristComputerAssemblyV254(context: CanvasRenderingContext2D,
  assembly: WristComputerAssemblyV254, image: CanvasImageSource | null | undefined,
  makeSurface: SurfaceFactoryV254 = createSurface): boolean {
  if (!image) return false;
  const baseLayer = assembly.layers[0], profile = wristComputerProfileV254(assembly.referenceId);
  if (!baseLayer || baseLayer.part !== "base" || !profile || profile.id !== assembly.id) return false;
  const size = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((size.naturalWidth ?? size.width) !== profile.asset.width || (size.naturalHeight ?? size.height) !== profile.asset.height) return false;
  const key = `${profile.asset.sha256}/${assembly.openProgress}`;
  const cache = composites.get(image) ?? [];
  let composite = cache.find(item => item.key === key);
  if (!composite) {
    const lid = wristComputerLidRegistrationV254(profile, assembly.openProgress);
    const localLayers: WristComputerLayerV254[] = [{ ...baseLayer, matrix: identity }];
    if (lid && assembly.layers[1]) localLayers.push({ ...assembly.layers[1], matrix: lid.matrix });
    const points = localLayers.flatMap(layer => layer.clip.map(point => transformPoint(layer.matrix, point)));
    const x = Math.floor(Math.min(...points.map(point => point.x))) - 1;
    const y = Math.floor(Math.min(...points.map(point => point.y))) - 1;
    const width = Math.ceil(Math.max(...points.map(point => point.x))) - x + 1;
    const height = Math.ceil(Math.max(...points.map(point => point.y))) - y + 1;
    const reuseIndex = cache.length >= 2 ? cache.findLastIndex(item => !item.key.endsWith("/0")) : -1;
    const reusable = reuseIndex >= 0 ? cache.splice(reuseIndex, 1)[0].surface : undefined;
    const surface = reusable ?? makeSurface(width, height);
    if (!surface) return false;
    surface.width = width; surface.height = height;
    const drawing = surface.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!drawing) return false;
    drawing.clearRect(0, 0, width, height);
    drawing.globalAlpha = 1; drawing.setTransform(1, 0, 0, 1, -x, -y);
    for (const layer of localLayers) drawWristComputerLayerV254(drawing, layer, image);
    composite = { key, surface, x, y }; cache.unshift(composite); composites.set(image, cache);
  }
  const matrix = baseLayer.matrix;
  context.save();
  try {
    // A cached canvas has no image mipmaps. Use a high-quality reduction so a
    // small worn prop retains the same material reading as the SVG image.
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    context.drawImage(composite.surface, composite.x, composite.y);
  } finally { context.restore(); }
  return true;
}
