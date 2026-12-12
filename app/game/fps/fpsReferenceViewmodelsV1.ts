import data from "../data/fpsReferenceViewmodelsV1.json";
import type { FpsHandFamilyV1 } from "./fpsHandAssetsV1";
import type { FpsActiveItemV1 } from "./fpsArsenalV1";
import type { FpsHandsPointV1, FpsHandsQuadV1 } from "./fpsHandsV1";

export type FpsReferenceModeV1 = "rifle" | "wrist-computer" | "wristblades" | "medicomp";
export interface FpsMedicalActionV1 { readonly kind: "medicomp"; readonly phase: "prepare" | "apply"; readonly progress: number }
export type FpsReferenceSourcePointV1 = readonly [number, number];
interface ReferenceHand {
  readonly grip: FpsReferenceSourcePointV1;
  readonly wrist: FpsReferenceSourcePointV1;
  readonly cutBoundary: readonly FpsReferenceSourcePointV1[];
}
/** A complete foreground is newly authored art, never an alias to inventory art.
 * Pixels include both hands and their object. They cannot be counted separately.
 */
export interface FpsReferenceViewmodelRegistrationV1 {
  readonly id: string;
  readonly family: FpsHandFamilyV1;
  readonly mode: FpsReferenceModeV1;
  readonly visualIds?: readonly string[];
  readonly mount?: "shoulder-cannon";
  readonly itemIds?: readonly string[];
  readonly states: readonly string[];
  readonly medicalPhases?: readonly FpsMedicalActionV1["phase"][];
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly crop: readonly [number, number, number, number];
  readonly sourceAim: FpsReferenceSourcePointV1;
  /** One authored pose roll, applied to the complete image without deformation. */
  readonly rotationRadians?: number;
  readonly sourceBore?: Readonly<{ rear: FpsReferenceSourcePointV1; muzzle: FpsReferenceSourcePointV1; uncertaintyPx: number }>;
  readonly hands: Readonly<{ left: ReferenceHand; right: ReferenceHand }>;
  readonly status: "generated-unvalidated";
  readonly depiction: "original-viewmodel-study-not-certified-1to1";
}
export interface FpsReferenceViewmodelSelectionV1 {
  readonly family: FpsHandFamilyV1;
  readonly activeItem: FpsActiveItemV1;
  readonly visualIds: readonly string[];
  readonly mounts: readonly string[];
  readonly state: string;
  readonly held: boolean;
  readonly medicalAction?: FpsMedicalActionV1 | null;
}
interface Camera { readonly width: number; readonly height: number; readonly focal: number }
export interface FpsReferenceForegroundV1 {
  readonly id: string;
  readonly mode: FpsReferenceModeV1;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly crop: readonly [number, number, number, number];
  readonly sourceVisualIds: readonly string[];
  readonly presentation: "authored-viewmodel-study";
  readonly status: "generated-unvalidated";
  readonly depiction: "original-viewmodel-study-not-certified-1to1";
  readonly sourceAim: FpsReferenceSourcePointV1;
  readonly sourceBore: FpsReferenceViewmodelRegistrationV1["sourceBore"] | null;
  readonly aimPixels: Readonly<{ x: number; y: number }>;
  /** Body-relative controllers/medical tools do not chase an enemy reticle. */
  readonly anchorPixels: Readonly<{ x: number; y: number }>;
  readonly transform: Readonly<{ scale: number; rotationRadians: number; translateX: number; translateY: number }>;
  readonly quad: FpsHandsQuadV1;
  readonly hands: Readonly<{ left: Readonly<{ grip: FpsHandsPointV1; wrist: FpsHandsPointV1; cutBoundary: readonly FpsHandsPointV1[] }>;
    right: Readonly<{ grip: FpsHandsPointV1; wrist: FpsHandsPointV1; cutBoundary: readonly FpsHandsPointV1[] }> }>;
  readonly boreRear: FpsHandsPointV1 | null;
  readonly muzzle: FpsHandsPointV1 | null;
  readonly framingStatus: "ready" | "unresolved";
  /** Whole source mapping; only source measurements define an aim or a bore. */
  readonly sourcePoint: (x: number, y: number) => FpsHandsPointV1;
}

export const FPS_REFERENCE_VIEWMODEL_ART_V1: readonly FpsReferenceViewmodelRegistrationV1[] =
  (data as unknown as { entries: readonly FpsReferenceViewmodelRegistrationV1[] }).entries;
const finitePair = (p: FpsReferenceSourcePointV1 | undefined) => !!p && p.length === 2 && p.every(Number.isFinite);
function usable(entry: FpsReferenceViewmodelRegistrationV1): boolean {
  if (!entry || !entry.id || typeof entry.src !== "string" || !/^\/game\/assets\/fps\/[a-zA-Z0-9._/-]+\.(?:png|webp)$/.test(entry.src) ||
    entry.src.split("/").some(part => part === "." || part === "..") || !(entry.width > 0) || !(entry.height > 0) ||
    !["classic", "avp", "feral"].includes(entry.family) || !["rifle", "wrist-computer", "wristblades", "medicomp"].includes(entry.mode) ||
    !Array.isArray(entry.crop) || entry.crop.length !== 4 || !Array.isArray(entry.states) ||
    entry.status !== "generated-unvalidated" || entry.depiction !== "original-viewmodel-study-not-certified-1to1" || !finitePair(entry.sourceAim) ||
    !Number.isFinite(entry.rotationRadians ?? 0) || Math.abs(entry.rotationRadians ?? 0) > Math.PI / 2) return false;
  const [x, y, w, h] = entry.crop;
  if (![x, y, w, h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > entry.width || y + h > entry.height) return false;
  for (const hand of [entry.hands?.left, entry.hands?.right]) {
    if (!hand || !finitePair(hand.grip) || !finitePair(hand.wrist) || !Array.isArray(hand.cutBoundary) || hand.cutBoundary.length < 2 || !hand.cutBoundary.every(finitePair)) return false;
    for (const p of [hand.grip, hand.wrist, ...hand.cutBoundary]) if (p[0] < x || p[0] > x + w || p[1] < y || p[1] > y + h) return false;
  }
  return !entry.sourceBore || finitePair(entry.sourceBore.rear) && finitePair(entry.sourceBore.muzzle) && entry.sourceBore.uncertaintyPx >= 0;
}
export function selectFpsReferenceViewmodelV1(selection: FpsReferenceViewmodelSelectionV1,
  entries: readonly FpsReferenceViewmodelRegistrationV1[] = FPS_REFERENCE_VIEWMODEL_ART_V1): FpsReferenceViewmodelRegistrationV1 | null {
  const medical = selection.medicalAction;
  return entries.find(entry => {
    if (entry.family !== selection.family || !usable(entry)) return false;
    if (entry.mode === "medicomp") return !!medical && medical.kind === "medicomp" && Number.isFinite(medical.progress) && medical.progress >= 0 && medical.progress <= 1 &&
      (entry.medicalPhases ?? ["prepare", "apply"]).includes(medical.phase);
    if (medical || !entry.states.includes(selection.state)) return false;
    if (entry.mode === "wrist-computer") return selection.activeItem.kind === "weapon" &&
      !!entry.itemIds?.includes(selection.activeItem.id) && entry.mount === "shoulder-cannon" && selection.mounts.includes(entry.mount);
    if (entry.mode === "wristblades" && (selection.activeItem.kind !== "weapon" || selection.activeItem.id !== "wristblades" || !selection.mounts.includes("wrist-blades"))) return false;
    if (entry.mode === "rifle" && (!selection.held || selection.activeItem.kind !== "weapon" || !["rifle", "energy-rifle", "spear-gun"].includes(selection.activeItem.id) || !selection.mounts.includes("hand-grip"))) return false;
    return !!entry.visualIds?.length && selection.visualIds.some(id => entry.visualIds!.includes(id));
  }) ?? null;
}
export function fpsReferenceViewmodelPathsV1(family: FpsHandFamilyV1): readonly string[] {
  return [...new Set(FPS_REFERENCE_VIEWMODEL_ART_V1.filter(entry => entry.family === family && usable(entry)).map(entry => entry.src))];
}
/** Uniform old-school psprite placement. The authored offensive anchor follows
 * the real host aim; controls and medical tools keep their body-relative anchor.
 * Measured palm contacts and all cut vertices move together.
 * A format with no honest fit is reported as unresolved, never certified by crop.
 */
export function layoutFpsReferenceViewmodelV1(entry: FpsReferenceViewmodelRegistrationV1, selection: FpsReferenceViewmodelSelectionV1,
  camera: Camera, aim: Readonly<{ x: number; y: number }>, bodyAnchor: Readonly<{ x: number; y: number }> = { x: .5, y: .44 },
  attack = 0): FpsReferenceForegroundV1 {
  const aimPixels = { x: aim.x * camera.width, y: aim.y * camera.height };
  const anchored = entry.mode === "wrist-computer" || entry.mode === "medicomp";
  const anchorPixels = anchored ? { x: bodyAnchor.x * camera.width, y: bodyAnchor.y * camera.height } : aimPixels;
  const margin = 8 * Math.min(camera.width / 390, camera.height / 520);
  const [cx, cy, cw, ch] = entry.crop;
  const base = camera.width / cw * (anchored ? 1 : 1 - .06 * Math.sin(Math.max(0, Math.min(1, attack)) * Math.PI));
  const rotationRadians = entry.rotationRadians ?? 0, c = Math.cos(rotationRadians), s = Math.sin(rotationRadians);
  const delta = (p: FpsReferenceSourcePointV1) => { const x = p[0] - entry.sourceAim[0], y = p[1] - entry.sourceAim[1]; return { x: c * x - s * y, y: s * x + c * y }; };
  const sourceHands = [entry.hands.left, entry.hands.right];
  const screen = (p: FpsReferenceSourcePointV1, scale: number) => { const d = delta(p); return { x: anchorPixels.x + d.x * scale, y: anchorPixels.y + d.y * scale }; };
  const outside = (hand: ReferenceHand, scale: number) => {
    const points = hand.cutBoundary.map(p => screen(p, scale));
    return points.every(p => p.y > camera.height + margin) || points.every(p => p.x < -margin) || points.every(p => p.x > camera.width + margin);
  };
  const visible = (hand: ReferenceHand, scale: number) => { const p = screen(hand.grip, scale); return p.x > margin && p.x < camera.width - margin && p.y > margin && p.y < camera.height - margin; };
  const candidates = new Set<number>([base]);
  for (const hand of sourceHands) {
    const minY = Math.min(...hand.cutBoundary.map(p => delta(p).y));
    if (minY > 0) candidates.add((camera.height + margin + .01 - anchorPixels.y) / minY);
    const grip = delta(hand.grip);
    for (const [component, origin, lo, hi] of [[grip.x, anchorPixels.x, margin, camera.width - margin], [grip.y, anchorPixels.y, margin, camera.height - margin]] as const) {
      if (Math.abs(component) > 1e-8) for (const edge of [lo + .01, hi - .01]) candidates.add((edge - origin) / component);
    }
  }
  for (let i = 0; i <= 92; i++) candidates.add(base * (.2 + i * .025));
  const sorted = [...candidates].filter(s => Number.isFinite(s) && s > 0 && s >= base * .2 && s <= base * 2.5).sort((a, b) => Math.abs(a - base) - Math.abs(b - base));
  const fitted = sorted.find(s => sourceHands.every(hand => outside(hand, s) && visible(hand, s)));
  const scale = fitted ?? base;
  const transform = { scale, rotationRadians, translateX: anchorPixels.x - (c * entry.sourceAim[0] - s * entry.sourceAim[1]) * scale,
    translateY: anchorPixels.y - (s * entry.sourceAim[0] + c * entry.sourceAim[1]) * scale };
  const sourcePoint = (x: number, y: number): FpsHandsPointV1 => ({ x: (transform.translateX + (c * x - s * y) * scale - camera.width * .5) / camera.focal,
    y: (camera.height * .53 - transform.translateY - (s * x + c * y) * scale) / camera.focal, z: 1 });
  const hand = (h: ReferenceHand) => ({ grip: sourcePoint(...h.grip), wrist: sourcePoint(...h.wrist), cutBoundary: h.cutBoundary.map(p => sourcePoint(...p)) });
  return { id: entry.id, mode: entry.mode, src: entry.src, width: entry.width, height: entry.height, crop: entry.crop,
    sourceVisualIds: [...selection.visualIds], presentation: "authored-viewmodel-study", status: entry.status, depiction: entry.depiction,
    sourceAim: entry.sourceAim, sourceBore: entry.sourceBore ?? null, aimPixels, anchorPixels, transform,
    quad: [sourcePoint(cx, cy), sourcePoint(cx + cw, cy), sourcePoint(cx + cw, cy + ch), sourcePoint(cx, cy + ch)],
    hands: { left: hand(entry.hands.left), right: hand(entry.hands.right) },
    boreRear: entry.sourceBore ? sourcePoint(...entry.sourceBore.rear) : null, muzzle: entry.sourceBore ? sourcePoint(...entry.sourceBore.muzzle) : null,
    framingStatus: fitted ? "ready" : "unresolved", sourcePoint };
}
