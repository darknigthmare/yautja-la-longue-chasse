import data from "../data/fpsReferenceViewmodelsV1.json";
import type { FpsHandFamilyV1 } from "./fpsHandAssetsV1";
import type { FpsActiveItemV1, FpsArsenalItemV1 } from "./fpsArsenalV1";
import type { FpsHandsPointV1, FpsHandsQuadV1 } from "./fpsHandsV1";

const referenceModes = [
  "rifle", "netgun", "combistick", "polearm", "sword", "smart-disc", "shuriken",
  "wrist-computer", "wristblades", "wrist-rest", "wrist-cannon", "wrist-shield", "wrist-gauntlet", "medicomp",
] as const;
export type FpsReferenceModeV1 = typeof referenceModes[number];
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
    !["classic", "avp", "feral"].includes(entry.family) || !referenceModes.includes(entry.mode) ||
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
    if (entry.mode === "wristblades" || entry.mode === "wrist-rest")
      return active.kind === "weapon" && active.id === "wristblades" && selection.mounts[0] === "wrist-blades";
    // A released projectile leaves the hardware on the wrist. Its mount, visual
    // and state must still all match, even for an item with just one illustration.
    if (entry.mode === "wrist-shield" || entry.mode === "wrist-gauntlet" || entry.mode === "wrist-cannon")
      return active.kind === "weapon" && active.id === entry.mode && selection.mounts[0] === entry.mode;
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
    if (entry.itemIds && !entry.itemIds.includes(model.id)) return false;
    return model.mainVisualIds.some(id => entry.visualIds?.includes(id));
  }).map(entry => entry.src);
}
interface ScreenPoint { readonly x: number; readonly y: number }
interface ScreenHand { readonly grip: ScreenPoint; readonly cut: readonly ScreenPoint[] }
const frameMargin = (camera: Camera) => 8 * Math.min(camera.width / 390, camera.height / 520) + .01;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** A cut can pass around a viewport corner. Test complete segments against
 * the padded rectangle on its two axes and the segment's normal. Uniform
 * scale moves the cut outward from the pivot, so the first separating axis
 * gives the minimum scale. Both grips bound it from above.
 */
function fitScale(camera: Camera, anchor: ScreenPoint, hands: readonly ScreenHand[],
  preferred: number, limit: number): number | undefined {
  const { width, height } = camera;
  const margin = frameMargin(camera);
  if (anchor.x < margin || anchor.x > width - margin || anchor.y < margin || anchor.y > height - margin) return;
  let lower = 0, upper = limit;
  for (const { grip, cut } of hands) {
    for (let i = 1; i < cut.length; i++) {
      const a = cut[i - 1], b = cut[i];
      const bottom = Math.min(a.y, b.y), left = -Math.max(a.x, b.x), right = Math.min(a.x, b.x);
      const nx = b.y - a.y, ny = a.x - b.x, distance = nx * a.x + ny * a.y;
      let normal = Infinity;
      if (distance !== 0) {
        // Normalise so both endpoints project to 1. Only the farthest
        // viewport corner can then limit separation along this normal.
        const x = nx / distance, y = ny / distance;
        normal = x * ((x < 0 ? -margin : width + margin) - anchor.x) +
          y * ((y < 0 ? -margin : height + margin) - anchor.y);
      }
      lower = Math.max(lower, Math.min(
        bottom > 0 ? (height + margin - anchor.y) / bottom : Infinity,
        left > 0 ? (anchor.x + margin) / left : Infinity,
        right > 0 ? (width + margin - anchor.x) / right : Infinity,
        normal,
      ));
    }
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
  let allowed = [{ low: -.5, high: .5 }];
  for (const hand of hands) {
    const cuts = hand.cut.map(point => projections(point, margin));
    for (let i = 1; i < cuts.length; i++) {
      const next = [];
      for (let edge = 0; edge < 3; edge++) {
        let low = -.5, high = .5;
        for (const cut of [cuts[i - 1], cuts[i]]) {
          const [start, slope] = cut[edge];
          for (const [g, dg] of grips) {
            const intercept = g - start, rate = slope - dg;
            if (rate > 0) low = Math.max(low, intercept / rate);
            else if (rate < 0) high = Math.min(high, intercept / rate);
            else if (intercept > 0) low = Infinity;
          }
        }
        for (const range of allowed) {
          const lo = Math.max(low, range.low), hi = Math.min(high, range.high);
          if (hi > lo) next.push({ low: lo, high: hi });
        }
      }
      allowed = next;
      if (!allowed.length) return 0;
    }
  }
  let nearest = Infinity;
  for (const { low, high } of allowed) {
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
  const computer = entry.mode === "wrist-computer" || entry.mode === "wrist-gauntlet";
  const staff = entry.mode === "combistick" || entry.mode === "polearm";
  let rotationRadians = entry.rotationRadians ?? (computer ? -.2 : 0);
  // A wider gate gives the elbow space to open out. Ease up to 6.6 degrees
  // of the portrait roll, leaving room below the firing hand in landscape.
  if (entry.sourceBore) rotationRadians -= clamp(rotationRadians, -.115, .115) * (1 - portrait);
  if (entry.mode === "wrist-cannon") {
    // The launcher sits on the left forearm. As the screen narrows below
    // the sight, roll it toward the centre to retain the free right hand.
    const narrow = clamp(2 * (height - aimPixels.y) / width - 1, 0, 1);
    rotationRadians += narrow * clamp(aim.x - .28, 0, .44);
  }
  if (staff) rotationRadians -= .135 * pulse;
  if (entry.mode === "smart-disc") rotationRadians += .11 * pulse;
  if (entry.mode === "shuriken") {
    // The high and low grips turn in opposite directions, keeping the
    // outer points inside the right edge during the gesture.
    const raised = entry.hands.right.grip[1] < entry.hands.left.grip[1];
    rotationRadians += (raised ? -.045 : .04) * pulse;
  }
  if (entry.mode === "wrist-shield") rotationRadians -= .085 * pulse;
  if (entry.mode === "sword") rotationRadians += .075 - .10 * pulse;
  let c = Math.cos(rotationRadians), s = Math.sin(rotationRadians);
  // When the sight moves toward the near hand, shorten the visible gap
  // along the painted line before increasing roll. Never move past the tip.
  let [pivotX, pivotY] = entry.sourceAim;
  if (entry.sourceBore) {
    const [x, y] = entry.sourceBore.muzzle;
    const side = x < pivotX ? 1 - aim.x : aim.x;
    // The wider launcher has a longer painted lead and less room between
    // the two hands. Use that space before turning the whole pose.
    const shift = entry.mode === "netgun" ? clamp((side - .5) * 4.8, 0, .8)
      : clamp((side - .53) * 3.1, 0, .58) * (.28 + .72 * portrait);
    pivotX += (x - pivotX) * shift;
    pivotY += (y - pivotY) * shift;
  }
  const delta = (p: FpsReferenceSourcePointV1) => {
    const x = p[0] - pivotX, y = p[1] - pivotY;
    return { x: c * x - s * y, y: s * x + c * y };
  };
  const projectHands = () => [entry.hands.left, entry.hands.right].map(hand => ({ grip: delta(hand.grip), cut: hand.cutBoundary.map(delta) }));
  const hands = projectHands();
  const aligned = (entry.mode === "rifle" || entry.mode === "netgun" || entry.mode === "wrist-cannon") && entry.sourceBore;
  const bodyY = .3 * (bodyAnchor.y - .44);
  let anchorPixels = aimPixels;
  let base = gateWidth / cw;
  if (computer) {
    // The top of the free thumb on the wrist computer must also clear the
    // centred Isles reticle, which sits lower than the hunt horizon.
    const lift = entry.mode === "wrist-computer" ? .02 : .1;
    anchorPixels = { x: bodyAnchor.x * width - gateWidth * (.155 - .115 * portrait),
      y: height * (.5 - lift * portrait + bodyY) };
    base = height / ch * 1.01;
  } else if (entry.mode === "medicomp") {
    // Both phases meet at the raised pose. The host owns the treatment clock.
    const action = selection.medicalAction;
    const raised = action ? Math.sin((action.phase === "prepare" ? action.progress : 1 - action.progress) * Math.PI / 2) : 1;
    anchorPixels = { x: bodyAnchor.x * width, y: height * (.446 + .06 * portrait + bodyY + .15 * (1 - raised)) };
    base = Math.min(height / ch * 1.38, width / cw * 1.33);
  } else if (staff) {
    // The source anchor is midway between the palms. Keep both ends inside
    // the 4:3 gate at rest and let the shaft continue past portrait edges.
    anchorPixels = { x: bodyAnchor.x * width + .018 * gateWidth * pulse, y: height * (.78 + bodyY - .09 * pulse) };
    base = .94 * gateWidth / cw * (1 - .06 * pulse);
  } else if (entry.mode === "sword") {
    // The tall blade rises beside the sight, with room below its pommel.
    anchorPixels = { x: bodyAnchor.x * width + gateWidth * (.05 - .025 * pulse - .01 * portrait),
      y: height * (.73 + bodyY + .10 * portrait - (.045 - .02 * portrait) * pulse) };
    base = (.7 + .075 * pulse) * gateWidth / cw;
  } else if (entry.mode === "wrist-shield") {
    const folded = selection.state === "folded";
    anchorPixels = { x: bodyAnchor.x * width + .02 * gateWidth * pulse,
      y: height * (.74 + bodyY + .08 * portrait - (.055 - .025 * portrait) * pulse) };
    base = (folded ? .69 : .75) * gateWidth / cw;
  } else if (entry.mode === "shuriken") {
    // The open points extend far above and below the right fist.
    anchorPixels = { x: bodyAnchor.x * width + gateWidth * (.065 + .025 * pulse - .035 * portrait),
      y: height * (.745 + bodyY + .085 * portrait - .033 * pulse) };
    base = .7 * gateWidth / cw;
  } else if (entry.mode === "smart-disc") {
    // Move the raised disc and the free hand together until release.
    anchorPixels = { x: bodyAnchor.x * width + gateWidth * (.015 - .03 * pulse),
      y: height * (.767 + bodyY + .03 * portrait - (.075 - .04 * portrait) * pulse) };
    base = .69 * gateWidth / cw * (1 - .055 * pulse);
  } else if (entry.mode === "wristblades" || entry.mode === "wrist-rest") {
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
    const clearance = clamp(Math.max((space - .46) / .54, (available - .5) * 3.2), 0, 1);
    base = height / ch * 1.08;
    if (distance > 0) {
      // Even a narrow gate can absorb part of the recoil along the bore.
      // Let fitScale bound the travel while keeping the rear cut outside.
      const recoil = Math.min(width, height) * .028 * pulse * (entry.mode === "rifle" ? 1 : entry.mode === "wrist-cannon" ? clearance : .42);
      const advance = Math.max(0, depth * .355 / distance - base) * clearance + recoil / distance;
      anchorPixels = { x: aimPixels.x + muzzle.x * advance, y: aimPixels.y + muzzle.y * advance };
    }
  }
  // Reserve the bottom eighth for the nearest wrist where source length
  // permits. fitScale still keeps visible cuts outside the viewport.
  if (aligned) base = Math.min(base, (height * .875 - anchorPixels.y) / Math.max(1, hands[0].grip.y, hands[1].grip.y));
  const limit = 2.75 * width / cw;
  let fitted = fitScale(camera, anchorPixels, hands, base, limit);
  if (fitted === undefined && aligned) {
    // A full advance may carry a grip past the bezel. Retain the largest
    // feasible fraction on the sight line instead of snapping back to zero.
    const desired = anchorPixels;
    anchorPixels = aimPixels;
    fitted = fitScale(camera, anchorPixels, hands, base, limit);
    let low = 0, high = 1;
    if (fitted !== undefined) {
      for (let i = 0; i < 9; i++) {
        const t = (low + high) / 2;
        const candidate = { x: aimPixels.x + t * (desired.x - aimPixels.x), y: aimPixels.y + t * (desired.y - aimPixels.y) };
        const value = fitScale(camera, candidate, hands, base, limit);
        if (value === undefined) high = t;
        else { low = t; anchorPixels = candidate; fitted = value; }
      }
    } else {
      // The rectangular edge constraints provide a safe angular bound.
      // Refine against the exact cut normals so a hand rounds the corner
      // continuously, even where the nearest horizontal/vertical exit flips.
      const correction = fitRoll(camera, anchorPixels, hands);
      for (let i = 0; correction && i < 9; i++) {
        const t = (low + high) / 2;
        c = Math.cos(rotationRadians + t * correction);
        s = Math.sin(rotationRadians + t * correction);
        if (fitScale(camera, anchorPixels, projectHands(), base, limit) === undefined) low = t;
        else high = t;
      }
      rotationRadians += high * correction;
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
