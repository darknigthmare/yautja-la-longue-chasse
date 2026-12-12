import data from "../data/fpsReferenceViewmodelsV1.json";
import type { FpsHandFamilyV1 } from "./fpsHandAssetsV1";
import type { FpsActiveItemV1, FpsArsenalItemV1 } from "./fpsArsenalV1";
import type { FpsHandsPointV1, FpsHandsQuadV1 } from "./fpsHandsV1";

export type FpsReferenceModeV1 = "rifle" | "netgun" | "combistick" | "sword" | "smart-disc" | "wrist-computer" | "wristblades" | "medicomp";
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
    !["classic", "avp", "feral"].includes(entry.family) || !["rifle", "netgun", "combistick", "sword", "smart-disc", "wrist-computer", "wristblades", "medicomp"].includes(entry.mode) ||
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
// Validate the built-in register once. A session can display only one family
// at a time, and the hand painter is invoked on every presentation frame.
const familyViews = new Map<FpsHandFamilyV1, FpsReferenceViewmodelRegistrationV1[]>();
for (const entry of FPS_REFERENCE_VIEWMODEL_ART_V1) {
  if (!usable(entry)) continue;
  const views = familyViews.get(entry.family) ?? [];
  views.push(entry);
  familyViews.set(entry.family, views);
}
export function selectFpsReferenceViewmodelV1(selection: FpsReferenceViewmodelSelectionV1,
  entries?: readonly FpsReferenceViewmodelRegistrationV1[]): FpsReferenceViewmodelRegistrationV1 | null {
  const medical = selection.medicalAction;
  const candidates = entries ?? familyViews.get(selection.family) ?? [];
  return candidates.find(entry => {
    if (entry.family !== selection.family || (entries && !usable(entry))) return false;
    if (entry.mode === "medicomp") return !!medical && medical.kind === "medicomp" && Number.isFinite(medical.progress) && medical.progress >= 0 && medical.progress <= 1 &&
      (entry.medicalPhases ?? ["prepare", "apply"]).includes(medical.phase);
    if (medical || !entry.states.includes(selection.state)) return false;
    if (entry.mode === "wrist-computer") return selection.activeItem.kind === "weapon" &&
      !!entry.itemIds?.includes(selection.activeItem.id) && entry.mount === "shoulder-cannon" && selection.mounts.includes(entry.mount);
    if (entry.itemIds && !entry.itemIds.includes(selection.activeItem.id)) return false;
    if (!entry.visualIds?.includes(selection.visualIds[0])) return false;
    const active = selection.activeItem;
    if (entry.mode === "wristblades") return active.kind === "weapon" && active.id === "wristblades" && selection.mounts[0] === "wrist-blades";
    if (!selection.held || selection.mounts[0] !== "hand-grip") return false;
    if (entry.mode === "netgun") return active.kind === "gear" && active.id === "netgun";
    if (active.kind !== "weapon") return false;
    return entry.mode === "rifle" ? ["rifle", "energy-rifle", "spear-gun"].includes(active.id) : active.id === entry.mode;
  }) ?? null;
}
/** The medical pose can interrupt any item. Each other pose belongs to the
 * resolved model (all deployment states) or to a shoulder-mounted caster.
 * Avoid decoding every other large two-arm image on entering a hunt. */
export function fpsReferenceViewmodelPathsV1(family: FpsHandFamilyV1, model?: FpsArsenalItemV1 | null): readonly string[] {
  return (familyViews.get(family) ?? []).filter(entry => {
    if (model === undefined || entry.mode === "medicomp") return true;
    if (!model) return false;
    if (entry.mode === "wrist-computer") return entry.itemIds?.includes(model.id) &&
      model.visuals.some(v => v.registration.anchor === entry.mount);
    if (entry.mode === "wristblades") return model.id === "wristblades" && (!model.modelId || entry.visualIds?.includes(model.modelId));
    if (entry.mode === "combistick") return model.id === "combistick" && !model.modelId;
    return model.visuals.some(v => entry.visualIds?.includes(v.id));
  }).map(entry => entry.src);
}
interface ScreenPoint { readonly x: number; readonly y: number }
interface ScreenHand { readonly grip: ScreenPoint; readonly cut: readonly ScreenPoint[] }
const frameMargin = (camera: Camera) => 8 * Math.min(camera.width / 390, camera.height / 520) + .01;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Each cut must leave through a single edge. Since the origin is in the
 * viewport and scaling is uniform, the last point to leave determines the
 * minimum scale for that edge. The first grip to leave sets the upper bound.
 * Solving these limits directly avoids zoom steps as aim or aspect changes.
 */
function fitScale(camera: Camera, anchor: ScreenPoint, hands: readonly ScreenHand[],
  preferred: number, limit: number): number | undefined {
  const { width, height } = camera;
  const margin = frameMargin(camera);
  if (anchor.x < margin || anchor.x > width - margin || anchor.y < margin || anchor.y > height - margin) return;
  let lower = 0, upper = limit;
  for (const { grip, cut } of hands) {
    let bottom = Infinity, left = Infinity, right = Infinity;
    for (const point of cut) {
      bottom = Math.min(bottom, point.y);
      left = Math.min(left, -point.x);
      right = Math.min(right, point.x);
    }
    const exit = Math.min(
      bottom > 0 ? (height + margin - anchor.y) / bottom : Infinity,
      left > 0 ? (anchor.x + margin) / left : Infinity,
      right > 0 ? (width + margin - anchor.x) / right : Infinity,
    );
    lower = Math.max(lower, exit);
    if (grip.x > 0) upper = Math.min(upper, (width - margin - anchor.x) / grip.x);
    if (grip.x < 0) upper = Math.min(upper, (margin - anchor.x) / grip.x);
    if (grip.y > 0) upper = Math.min(upper, (height - margin - anchor.y) / grip.y);
    if (grip.y < 0) upper = Math.min(upper, (margin - anchor.y) / grip.y);
  }
  return lower <= upper && lower > 0 ? clamp(preferred, lower, upper) : undefined;
}

/** In a narrow portrait with an off-centre aim, even the smallest usable
 * pose can put a grip outside the screen. Find the smallest safe change
 * of roll about the sight, preserving collinearity. For t = tan(roll),
 * a rotated point is proportional to [x - y*t, y + x*t]. Each exit must
 * travel further than both grips relative to the available distances.
 * These are linear inequalities in t, so no per-frame angle grid is needed.
 */
function fitRoll(camera: Camera, anchor: ScreenPoint, hands: readonly ScreenHand[]): number {
  const { width, height } = camera;
  const margin = frameMargin(camera);
  const x = anchor.x, y = anchor.y;
  if (x <= margin || x >= width - margin || y <= margin || y >= height - margin) return 0;
  const projections = ({ x: dx, y: dy }: ScreenPoint, pad: number) => [
    [dy / (height - y + pad), dx / (height - y + pad)],
    [-dx / (x + pad), dy / (x + pad)],
    [dx / (width - x + pad), -dy / (width - x + pad)],
    [-dy / (y + pad), -dx / (y + pad)],
  ];
  const grips = hands.flatMap(hand => projections(hand.grip, -margin));
  const angles = hands.map(hand => {
    const cuts = hand.cut.map(point => projections(point, margin));
    return [0, 1, 2].map(edge => {
      let low = -.5, high = .5;
      for (const cut of cuts) {
        const [start, slope] = cut[edge];
        for (const [g, dg] of grips) {
          const intercept = g - start, rate = slope - dg;
          if (rate > 0) low = Math.max(low, intercept / rate);
          else if (rate < 0) high = Math.min(high, intercept / rate);
          else if (intercept > 0) return null;
          if (low >= high) return null;
        }
      }
      return { low, high };
    });
  });
  let nearest = Infinity;
  for (const left of angles[0]) for (const right of angles[1]) {
    if (!left || !right) continue;
    const low = Math.max(left.low, right.low), high = Math.min(left.high, right.high);
    if (high <= low) continue;
    const inset = Math.min((high - low) / 2, .0001);
    const t = clamp(0, low + inset, high - inset);
    if (Math.abs(t) < Math.abs(nearest)) nearest = t;
  }
  return Number.isFinite(nearest) ? Math.atan(nearest) : 0;
}

/** Compose in a centred 4:3 gate. Extra horizontal field of view reveals
 * scenery instead of magnifying the forearms. Portrait limits the spread
 * of the two hands. The real host aim remains independent of the art anchor.
 */
export function layoutFpsReferenceViewmodelV1(entry: FpsReferenceViewmodelRegistrationV1, selection: FpsReferenceViewmodelSelectionV1,
  camera: Camera, aim: Readonly<{ x: number; y: number }>, bodyAnchor: Readonly<{ x: number; y: number }> = { x: .5, y: .44 },
  attack = 0): FpsReferenceForegroundV1 {
  const { width, height } = camera;
  const aimPixels = { x: aim.x * width, y: aim.y * height };
  const [cx, cy, cw, ch] = entry.crop;
  const gateWidth = Math.min(width, height * 4 / 3);
  const portrait = clamp((height / width - .75) / .8, 0, 1);
  const pulse = Number.isFinite(attack) ? Math.sin(clamp(attack, 0, 1) * Math.PI) : 0;
  let rotationRadians = entry.rotationRadians ?? (entry.mode === "wrist-computer" ? -.2 : 0);
  // A wider gate gives the elbow space to open out. Ease up to 6.6 degrees
  // of the portrait roll, leaving room below the firing hand in landscape.
  if (entry.sourceBore) rotationRadians -= clamp(rotationRadians, -.115, .115) * (1 - portrait);
  if (entry.mode === "combistick") rotationRadians -= .135 * pulse;
  if (entry.mode === "smart-disc") rotationRadians += .11 * pulse;
  if (entry.mode === "sword") rotationRadians += .075 - .10 * pulse;
  let c = Math.cos(rotationRadians), s = Math.sin(rotationRadians);
  // When the sight moves toward the near hand, shorten the visible gap
  // along the painted line before increasing roll. Never move past the tip.
  let [pivotX, pivotY] = entry.sourceAim;
  if (entry.sourceBore) {
    const [x, y] = entry.sourceBore.muzzle;
    const side = x < pivotX ? 1 - aim.x : aim.x;
    const shift = clamp((side - .53) * 3.1, 0, .58) * (.28 + .72 * portrait);
    pivotX += (x - pivotX) * shift;
    pivotY += (y - pivotY) * shift;
  }
  const delta = (p: FpsReferenceSourcePointV1) => {
    const x = p[0] - pivotX, y = p[1] - pivotY;
    return { x: c * x - s * y, y: s * x + c * y };
  };
  const projectHands = () => [entry.hands.left, entry.hands.right].map(hand => ({ grip: delta(hand.grip), cut: hand.cutBoundary.map(delta) }));
  const hands = projectHands();
  const aligned = (entry.mode === "rifle" || entry.mode === "netgun") && entry.sourceBore;
  const bodyY = .3 * (bodyAnchor.y - .44);
  let anchorPixels = aimPixels;
  let base = gateWidth / cw;
  if (entry.mode === "wrist-computer") {
    // Roll the panel towards the viewer and leave room for the tapping hand.
    anchorPixels = { x: bodyAnchor.x * width - gateWidth * (.155 - .115 * portrait),
      y: height * (.5 - .1 * portrait + bodyY) };
    base = height / ch * 1.01;
  } else if (entry.mode === "medicomp") {
    // Both phases meet at the raised pose. The host owns the treatment clock.
    const action = selection.medicalAction;
    const raised = action ? Math.sin((action.phase === "prepare" ? action.progress : 1 - action.progress) * Math.PI / 2) : 1;
    anchorPixels = { x: bodyAnchor.x * width, y: height * (.446 + .06 * portrait + bodyY + .15 * (1 - raised)) };
    base = Math.min(height / ch * 1.38, width / cw * 1.33);
  } else if (entry.mode === "combistick") {
    // The source anchor is midway between the palms. Keep both ends inside
    // the 4:3 gate at rest and let the shaft continue past portrait edges.
    anchorPixels = { x: bodyAnchor.x * width + .018 * gateWidth * pulse, y: height * (.78 + bodyY - .09 * pulse) };
    base = .94 * gateWidth / cw * (1 - .06 * pulse);
  } else if (entry.mode === "sword") {
    // The tall blade rises beside the sight, with room below its pommel.
    anchorPixels = { x: bodyAnchor.x * width + gateWidth * (.05 - .025 * pulse - .01 * portrait),
      y: height * (.73 + bodyY + .10 * portrait - (.045 - .02 * portrait) * pulse) };
    base = (.7 + .075 * pulse) * gateWidth / cw;
  } else if (entry.mode === "smart-disc") {
    // Move the raised disc and the free hand together until release.
    anchorPixels = { x: bodyAnchor.x * width + gateWidth * (.015 - .03 * pulse),
      y: height * (.767 + bodyY + .03 * portrait - (.075 - .04 * portrait) * pulse) };
    base = .69 * gateWidth / cw * (1 - .055 * pulse);
  } else if (entry.mode === "wristblades") {
    // Keep the resting tips below and right of the sight. During the strike
    // the whole gauntlet advances, including the fist and both blade roots.
    anchorPixels = {
      x: clamp(aim.x * width + gateWidth * (.064 - .035 * pulse), width * .35, width * .69),
      y: height * clamp(.61 + (aim.y - .44) * .35 - .1 * pulse, .44, .7),
    };
    base = Math.min(height / ch * 1.26, width / cw * 1.46) * (1 - .04 * pulse);
  } else if (aligned) {
    // Slide only along the painted perspective line. A new rifle can have
    // its own crop, roll and apparent axis without sharing any pixel offsets.
    const muzzle = delta(aligned.muzzle);
    const distance = Math.hypot(muzzle.x, muzzle.y);
    const depth = Math.max(0, height - aimPixels.y);
    const available = muzzle.x < 0 ? aim.x : 1 - aim.x;
    const space = available * width / Math.max(1, depth);
    const clearance = clamp(Math.max((space - .46) / .54, (available - .5) * 2.35), 0, 1);
    base = height / ch * 1.08 * (1 - .045 * pulse);
    if (distance > 0) {
      const advance = Math.max(0, depth * (.355 + .025 * pulse) / distance - base) * clearance;
      anchorPixels = { x: aimPixels.x + muzzle.x * advance, y: aimPixels.y + muzzle.y * advance };
    }
  }
  // Reserve the bottom eighth for the nearest wrist where source length
  // permits. fitScale still keeps visible cuts outside the viewport.
  if (aligned) base = Math.min(base, (height * .875 - anchorPixels.y) / Math.max(1, hands[0].grip.y, hands[1].grip.y));
  const limit = 2.75 * width / cw;
  let fitted = fitScale(camera, anchorPixels, hands, base, limit);
  if (fitted === undefined && aligned) {
    // A very narrow aperture can require less clearance. Keep the same line.
    anchorPixels = aimPixels;
    fitted = fitScale(camera, anchorPixels, hands, base, limit);
    if (fitted === undefined) {
      rotationRadians += fitRoll(camera, anchorPixels, hands);
      c = Math.cos(rotationRadians);
      s = Math.sin(rotationRadians);
      fitted = fitScale(camera, anchorPixels, projectHands(), base, limit);
    }
  }
  const scale = fitted ?? base;
  const offset = delta(entry.sourceAim);
  anchorPixels = { x: anchorPixels.x + offset.x * scale, y: anchorPixels.y + offset.y * scale };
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
