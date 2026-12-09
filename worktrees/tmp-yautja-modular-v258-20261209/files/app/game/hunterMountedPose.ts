import { HUNTER_RIG_BONE_ORDER, multiplyAffine, solveHunterRig, transformPoint,
  type AffineMatrix, type HunterRigBoneId, type HunterRigFacing, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { retargetUserHunterRigFrame, userHunterVariantParts } from "./userHunterVariants";
import footContacts from "./data/mountedHunterContactOffsets.json";
import { mountedGripHandSelections, mountedHunterUsesGrip } from "./mountedGripHands";
import { lasershotClawGripContactOffsetV254 } from "./hunterLasershotClawV254";
import { applyMountedBodyProfileAttachments, mountedBodyProfileAmount, mountedBodyProfileFor } from "./mountedBodyProfiles";
import type { HunterAppearance } from "./types";
import type { MountedRiderAction, UserMountAnchors } from "./userHunterMountAnimations";

export type HunterMountedLayerVisibility = "all" | "near" | "far" | "grip";
// The source bodies face the viewer in three-quarter view. Their left-hand
// cutouts (named Back in the standing rig) sit on the visible flank of a
// right-facing mount. Keep those identities; map saddle contacts to them.
export const MOUNTED_CONTACT_BONES = {
  saddle: "pelvis", handFront: "handBack", handBack: "handFront", footFront: "footBack", footBack: "footFront",
} as const satisfies Record<MountedRiderContact, HunterRigBoneId>;
const FAR_BONES = new Set<HunterRigBoneId>(["armFrontUpper", "armFrontLower", "legFrontUpper", "legFrontLower", "footFront",
  "casterShoulderMount", "casterUpperArm", "casterLowerArm", "casterYoke", "casterCannon", "casterBarrel", "casterMuzzle"]);
const GRIP_BONES = new Set<HunterRigBoneId>(["armBackUpper", "armBackLower", "handBack", "handFront"]);
export function hunterMountedBoneVisible(bone: HunterRigBoneId, pass: HunterMountedLayerVisibility): boolean {
  if (pass === "all") return true;
  if (pass === "far") return FAR_BONES.has(bone);
  if (pass === "grip") return GRIP_BONES.has(bone);
  return !FAR_BONES.has(bone) && !GRIP_BONES.has(bone);
}
const PARENTS: Readonly<Record<HunterRigBoneId, HunterRigBoneId | null>> = {
  root: null, pelvis: "root", torso: "pelvis", head: "torso",
  armBackUpper: "torso", armBackLower: "armBackUpper", handBack: "armBackLower",
  legBackUpper: "pelvis", legBackLower: "legBackUpper", footBack: "legBackLower",
  armFrontUpper: "torso", armFrontLower: "armFrontUpper", handFront: "armFrontLower",
  legFrontUpper: "pelvis", legFrontLower: "legFrontUpper", footFront: "legFrontLower",
  casterShoulderMount: "torso", casterUpperArm: "casterShoulderMount", casterLowerArm: "casterShoulderMount",
  casterYoke: "casterShoulderMount", casterCannon: "casterYoke", casterBarrel: "casterCannon", casterMuzzle: "casterBarrel",
};
const DEFAULT_CONTACT_OFFSETS = {
  saddle: { x: 0, y: 18 }, handFront: { x: 6, y: 13 }, handBack: { x: 2, y: 12 },
  footFront: { x: 4, y: 14 }, footBack: { x: 4, y: 14 },
} as const;
export type MountedRiderContact = keyof typeof DEFAULT_CONTACT_OFFSETS;
/** Planted feet use actual source-alpha pixels, including a selected boot override. */
export function mountedHunterContactOffsets(appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId" | "officialSelectionsV181">, gripping = false): Record<MountedRiderContact, RigPoint> {
  const offsets: Record<MountedRiderContact, RigPoint> = { ...DEFAULT_CONTACT_OFFSETS };
  const layers = userHunterVariantParts(appearance);
  if (layers.length) {
    for (const bone of ["footBack", "footFront"] as const) {
      const candidates = layers.filter(part => part.bone === bone).flatMap(part => {
        const point = (footContacts.parts as Record<string, RigPoint>)[part.id];
        return point ? [point] : [];
      });
      const sole = candidates.sort((a, b) => b.y - a.y)[0];
      if (sole) offsets[bone] = sole;
    }
  } else {
    const native = footContacts.native[appearance.bodyMorphId ?? "classic"];
    offsets.footBack = native.footBack;
    offsets.footFront = native.footFront;
  }
  if (gripping) for (const selection of mountedGripHandSelections(appearance)) offsets[selection.bone] = selection.asset.contactOffset;
  if (gripping) {
    const mechanical = lasershotClawGripContactOffsetV254(appearance,
      retargetUserHunterRigFrame(appearance, solveHunterRig({ pose: "idle", facing: 1, phase: 0 })));
    if (mechanical) offsets.handBack = mechanical;
  }
  return offsets;
}
export interface MountedHunterPoseInput {
  readonly appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId" | "officialSelectionsV181">;
  readonly anchors: UserMountAnchors;
  readonly riderScale: number;
  readonly canvasWidth: number;
  readonly facing?: HunterRigFacing;
  readonly action?: MountedRiderAction;
  readonly phase?: number;
  readonly seatAmount?: number;
  readonly hurtAmount?: number;
  /** Boards/decks keep a standing balance pose while retaining the same contact solver. */
  readonly stance?: 'seated' | 'standing';
  /** Explicit vehicle catalogue mode; animal reins keep their existing posture. */
  readonly vehicleStation?: boolean;
  /** Inspection can compare the original art with the complete owned profile. */
  readonly bodyProfile?: boolean;
}
export interface MountedHunterPose {
  readonly frame: HunterRigFrame;
  readonly contacts: Readonly<Record<MountedRiderContact, RigPoint>>;
  readonly targets: Readonly<Record<MountedRiderContact, RigPoint>>;
  readonly contactError: Readonly<Record<MountedRiderContact, number>>;
  readonly seatAmount: number;
  readonly bodyProfileId: string | null;
  readonly bodyProfileAmount: number;
  /** Bounded work counters for contact QA; no timing or rendering side effects. */
  readonly armSolve: { readonly fits: number; readonly reachEvaluations: number; readonly forwardVehicleControls: boolean;
    readonly bilateralVehicleControls: boolean; readonly initialLean: number; readonly lean: number };
}
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));
const smooth = (value: number): number => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a: RigPoint, b: RigPoint, t: number): RigPoint => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function rotateLocal(matrix: AffineMatrix, rotation: number): AffineMatrix {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return { ...matrix, a: cosine, b: sine, c: -sine, d: cosine };
}
function rebuild(frame: HunterRigFrame): void {
  for (const bone of HUNTER_RIG_BONE_ORDER) {
    const parent = PARENTS[bone];
    frame.bones[bone] = parent ? multiplyAffine(frame.bones[parent], frame.localMatrices[bone]) : { ...frame.localMatrices[bone] };
  }
}

/** Rotate the real palm contact inside the same bounded wrist cone used by IK. */
function reachableContactAngle(origin: RigPoint, target: RigPoint, contact: RigPoint, scale: number,
  reach: number, endAngle: number): number {
  const contactLength = Math.hypot(contact.x, contact.y) * scale;
  const targetDistance = Math.hypot(target.x - origin.x, target.y - origin.y);
  const initialX = target.x - (Math.cos(endAngle) * contact.x - Math.sin(endAngle) * contact.y) * scale;
  const initialY = target.y - (Math.sin(endAngle) * contact.x + Math.cos(endAngle) * contact.y) * scale;
  if (Math.hypot(initialX - origin.x, initialY - origin.y) > reach && targetDistance > .001 && contactLength > .001) {
    const center = Math.atan2(target.y - origin.y, target.x - origin.x) - Math.atan2(contact.y, contact.x);
    const tolerance = Math.acos(clamp((targetDistance * targetDistance + contactLength * contactLength
      - reach ** 2) / (2 * targetDistance * contactLength), -1, 1));
    const relative = Math.atan2(Math.sin(endAngle - center), Math.cos(endAngle - center));
    endAngle += clamp(clamp(relative, -tolerance, tolerance) - relative, -.75, .75);
  }
  return endAngle;
}

/** Solve joint rotations only. A target beyond the authored limbs is clamped and reported, never stretched. */
function solveLimb(frame: HunterRigFrame, upper: HunterRigBoneId, lower: HunterRigBoneId, end: HunterRigBoneId,
  target: RigPoint, contact: RigPoint, scale: number, bend: -1 | 1, endAngle: number, straightenForBranch = 0): void {
  const parent = PARENTS[upper]!;
  const parentAngle = Math.atan2(frame.bones[parent].b, frame.bones[parent].a);
  const origin = transformPoint(frame.bones[upper], { x: 0, y: 0 });
  const first = frame.localMatrices[lower], second = frame.localMatrices[end];
  const l1 = Math.hypot(first.e, first.f) * scale, l2 = Math.hypot(second.e, second.f) * scale;
  // A planted sole or rein grip may rotate at its own joint. Reach the registered
  // contact with that real segment before declaring it outside the limb's reach.
  // The bounded analytical correction is continuous and never changes bone lengths.
  endAngle = reachableContactAngle(origin, target, contact, scale, l1 + l2 - .001, endAngle);
  const cos = Math.cos(endAngle), sin = Math.sin(endAngle);
  const wrist = { x: target.x - (cos * contact.x - sin * contact.y) * scale,
    y: target.y - (sin * contact.x + cos * contact.y) * scale };
  const dx = wrist.x - origin.x, dy = wrist.y - origin.y;
  let distance = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .001, l1 + l2 - .001);
  const direction = Math.atan2(dy, dx);
  if (straightenForBranch > 0) {
    // During the initial approach, open fingers can move a little to let the
    // two IK branches meet at actual full extension. This changes their path,
    // never either segment length, and is finished before the saddle is held.
    distance += (l1 + l2 - distance) * clamp(straightenForBranch);
    target.x = origin.x + Math.cos(direction) * distance + (cos * contact.x - sin * contact.y) * scale;
    target.y = origin.y + Math.sin(direction) * distance + (sin * contact.x + cos * contact.y) * scale;
  }
  const shoulderOffset = Math.acos(clamp((l1 * l1 + distance * distance - l2 * l2) / (2 * l1 * distance), -1, 1));
  const firstAngle = direction - bend * shoulderOffset;
  const elbow = { x: origin.x + Math.cos(firstAngle) * l1, y: origin.y + Math.sin(firstAngle) * l1 };
  const clampedTarget = { x: origin.x + Math.cos(direction) * distance, y: origin.y + Math.sin(direction) * distance };
  const secondAngle = Math.atan2(clampedTarget.y - elbow.y, clampedTarget.x - elbow.x);
  const upperRotation = firstAngle - Math.atan2(first.f, first.e) - parentAngle;
  const lowerRotation = secondAngle - Math.atan2(second.f, second.e) - parentAngle - upperRotation;
  frame.localMatrices[upper] = rotateLocal(frame.localMatrices[upper], upperRotation);
  frame.localMatrices[lower] = rotateLocal(frame.localMatrices[lower], lowerRotation);
  frame.localMatrices[end] = rotateLocal(frame.localMatrices[end], endAngle - parentAngle - upperRotation - lowerRotation);
  rebuild(frame);
}

/**
 * Shared mounted skeleton for native bodies and user cutouts. The pelvis is attached to the
 * sampled saddle, four IK contacts use the same frame's registration, and equipment still
 * follows the original anatomical bones. Mount/dismount and rider flinch are procedural.
 */
export function solveMountedHunterPose(input: MountedHunterPoseInput): MountedHunterPose {
  const amount = Number.isFinite(input.seatAmount) ? clamp(input.seatAmount!) : 1;
  const boneOffsets = mountedHunterContactOffsets(input.appearance, mountedHunterUsesGrip(amount));
  const contactOffsets: Record<MountedRiderContact, RigPoint> = {
    saddle: boneOffsets.saddle, handFront: boneOffsets.handBack, handBack: boneOffsets.handFront,
    footFront: boneOffsets.footBack, footBack: boneOffsets.footFront,
  };
  const scale = Number.isFinite(input.riderScale) ? clamp(input.riderScale, .05, 20) : 1;
  const phase = Number.isFinite(input.phase) ? input.phase! : 0;
  const action = input.action ?? "idle";
  const hurt = Number.isFinite(input.hurtAmount) ? clamp(input.hurtAmount!) : 0;
  const cycle = phase * Math.PI * 2;
  // This owned retargeted frame keeps the existing retarget marker. Rendering must not
  // apply a variant's bind spacing twice after solving its contact constraints.
  const frame = retargetUserHunterRigFrame(input.appearance, solveHunterRig({ pose: "idle", facing: 1, phase: 0 }));
  const bodyProfile = input.bodyProfile === false ? null : mountedBodyProfileFor(input.appearance);
  const profileAmount = bodyProfile ? mountedBodyProfileAmount(amount) : 0;
  if (bodyProfile && profileAmount > 0) {
    applyMountedBodyProfileAttachments(frame, bodyProfile, profileAmount);
    rebuild(frame);
  }
  const { saddle, ground } = input.anchors;
  const standX = saddle.x - 130 * scale;
  const naturalSeatHeight = Math.max(
    frame.bones.footBack.f + boneOffsets.footBack.y - frame.bones.pelvis.f,
    frame.bones.footFront.f + boneOffsets.footFront.y - frame.bones.pelvis.f,
  ) - contactOffsets.saddle.y;
  const standingSeat = { x: standX, y: ground.y - naturalSeatHeight * scale };
  const seat = mix(standingSeat, saddle, amount);
  seat.y -= Math.sin(amount * Math.PI) * 28 * scale;
  const pelvis = frame.localMatrices.pelvis;
  frame.localMatrices.root = { a: scale, b: 0, c: 0, d: scale,
    e: seat.x - (pelvis.e + contactOffsets.saddle.x) * scale,
    f: seat.y - (pelvis.f + contactOffsets.saddle.y) * scale };
  const attack = action === "attack" ? Math.sin(clamp(phase) * Math.PI) : 0;
  const lean = amount * ((input.stance === 'standing' ? action === "run" ? .1 : action === "walk" ? .06 : .015
    : action === "run" ? .23 : action === "walk" ? .12 : .08)
    + Math.sin(cycle) * (action === "run" ? .035 : action === "walk" ? .02 : .008) + hurt * .16 + attack * .12);
  frame.localMatrices.torso = rotateLocal(frame.localMatrices.torso, lean);
  frame.localMatrices.head = rotateLocal(frame.localMatrices.head, -lean * .65);
  rebuild(frame);
  const naturalHandBack = transformPoint(frame.bones.handFront, contactOffsets.handBack);
  const naturalHandFront = transformPoint(frame.bones.handBack, contactOffsets.handFront);
  const targets: Record<MountedRiderContact, RigPoint> = {
    saddle: seat,
    handBack: mix(naturalHandBack, input.anchors.handBack, smooth(amount * 1.9)),
    handFront: mix(naturalHandFront, input.anchors.handFront, smooth(amount * 1.8)),
    footBack: mix({ x: standX + 35 * scale, y: ground.y }, input.anchors.footBack, smooth((amount - .18) / .82)),
    footFront: mix({ x: standX - 25 * scale, y: ground.y }, input.anchors.footFront, smooth(amount * 1.35)),
  };
  let armFits = 0, reachEvaluations = 0, solvedLean = lean;
  const forwardVehicleControls = input.vehicleStation === true && input.stance !== 'standing'
    && input.anchors.handFront.x > saddle.x && input.anchors.handBack.x > saddle.x;
  const bilateralVehicleControls = input.vehicleStation === true && input.stance !== 'standing'
    && (input.anchors.handFront.x - saddle.x) * (input.anchors.handBack.x - saddle.x) < 0;
  const fitArms = (torsoLean: number): number => {
    armFits++;
    solvedLean = torsoLean;
    frame.localMatrices.torso = rotateLocal(frame.localMatrices.torso, torsoLean);
    frame.localMatrices.head = rotateLocal(frame.localMatrices.head, -torsoLean * .65);
    rebuild(frame);
    solveLimb(frame, "armBackUpper", "armBackLower", "handBack", targets.handFront, contactOffsets.handFront, scale, -1, -.12);
    // The projected far shoulder needs the elbow down beside the torso. Its
    // original near-straight standing arm passes through exact extension at
    // 3% of installation, then folds on that side. The same seat coordinate
    // reverses this path during dismount; there is no switch at the art blend.
    const farBend = bodyProfile && amount > .03 ? -1 : 1;
    const approachExtension = bodyProfile && amount > 0 && amount < .06 ? Math.sin(amount / .06 * Math.PI) ** 2 : 0;
    solveLimb(frame, "armFrontUpper", "armFrontLower", "handFront", targets.handBack, contactOffsets.handBack, scale,
      farBend, -.12, approachExtension);
    return Math.max(...(["handBack", "handFront"] as const).map(bone => {
      const point = transformPoint(frame.bones[MOUNTED_CONTACT_BONES[bone]], contactOffsets[bone]);
      return Math.hypot(point.x - targets[bone].x, point.y - targets[bone].y);
    }));
  };
  const initialArmError = fitArms(lean);
  if (amount > 0 && initialArmError > .000001 && (forwardVehicleControls || bilateralVehicleControls)) {
    // Test reach from the two shoulder points and the authored segment lengths.
    // This scalar check does not pose either arm or rebuild the skeleton. The
    // first feasible forward interval is refined before one final pair of fits.
    const arms = ([
      ['armBackUpper', 'armBackLower', 'handBack', 'handFront'],
      ['armFrontUpper', 'armFrontLower', 'handFront', 'handBack'],
    ] as const).map(([upper, lower, end, key]) => {
      const first = frame.localMatrices[lower], second = frame.localMatrices[end];
      const l1 = Math.hypot(first.e, first.f) * scale, l2 = Math.hypot(second.e, second.f) * scale;
      return { shoulder: frame.localMatrices[upper], minimum: Math.abs(l1 - l2) + .001,
        maximum: l1 + l2 - .001, target: targets[key], contact: contactOffsets[key] };
    });
    const pelvisWorld = frame.bones.pelvis;
    const torsoLocal = frame.localMatrices.torso;
    const reachError = (candidate: number): number => {
      reachEvaluations++;
      const torsoWorld = multiplyAffine(pelvisWorld, rotateLocal(torsoLocal, candidate));
      let error = 0;
      for (const arm of arms) {
        const origin = transformPoint(torsoWorld, { x: arm.shoulder.e, y: arm.shoulder.f });
        const angle = reachableContactAngle(origin, arm.target, arm.contact, scale, arm.maximum, -.12);
        const distance = Math.hypot(arm.target.x - origin.x - (Math.cos(angle) * arm.contact.x - Math.sin(angle) * arm.contact.y) * scale,
          arm.target.y - origin.y - (Math.sin(angle) * arm.contact.x + Math.cos(angle) * arm.contact.y) * scale);
        error = Math.max(error, arm.minimum - distance, distance - arm.maximum);
      }
      return error;
    };
    // Broad bilateral controls can require a small correction in either
    // direction. Visit equal deviations alternately instead of assuming that
    // every anatomy must lean forward or return towards upright. The range
    // grows continuously during boarding; there is no switch at 95% seated.
    const tolerance = .000001, steps = forwardVehicleControls ? 45 : 44;
    let chosenLean = lean, chosenError = initialArmError;
    // Forward: 45 candidates + 16 refinements. Bilateral: 22 candidates on
    // each side + 16 refinements. Full IK runs at most twice in either case.
    for (let step = 1; step <= steps; step++) {
      const direction = step % 2 ? -1 : 1, interval = Math.ceil(step / 2);
      const delta = forwardVehicleControls ? (.9 * amount - lean) / 45 : direction * .4 * amount / 22;
      const ordinal = forwardVehicleControls ? step : interval;
      const candidate = lean + delta * ordinal;
      const previous = lean + delta * (ordinal - 1);
      const error = reachError(candidate);
      if (error < chosenError) { chosenError = error; chosenLean = candidate; }
      if (error <= tolerance) {
        let low = previous, high = candidate;
        for (let iteration = 0; iteration < 16; iteration++) {
          const middle = (low + high) / 2;
          if (reachError(middle) <= tolerance) high = middle;
          else low = middle;
        }
        chosenLean = high;
        break;
      }
    }
    if (chosenLean !== lean) fitArms(chosenLean);
  } else if (amount > .95 && initialArmError > .001) {
    // Shorter authored arms reach the same rein by leaning the existing torso a
    // little. Solve the smallest bounded correction; keep the pelvis on the saddle.
    // The shortest authored arms need a deeper forward reaction to the rhino's
    // lowered attack pommel. Search the smallest reachable lean inside this
    // bound; the source torso and arm segments remain rigid.
    const leanLimit = input.stance === 'standing' || action === "attack" || action === "hurt" ? .4 : .14;
    let chosenLean = lean, chosenError = initialArmError;
    for (const direction of [1, -1]) {
      const limitError = fitArms(lean + direction * leanLimit);
      if (limitError >= chosenError) continue;
      let low = 0, high = leanLimit;
      if (limitError <= .00001) {
        for (let iteration = 0; iteration < 14; iteration++) {
          const middle = (low + high) / 2;
          if (fitArms(lean + direction * middle) <= .00001) high = middle;
          else low = middle;
        }
      }
      const candidate = lean + direction * high;
      const error = fitArms(candidate);
      if (error < chosenError - .000001 || error <= .00001 && Math.abs(candidate - lean) < Math.abs(chosenLean - lean)) {
        chosenLean = candidate; chosenError = error;
      }
    }
    fitArms(chosenLean);
  }
  // Park the articulated cannon above the mount's crest. Counter-rotate its
  // yoke against the rider's lean so a flinch cannot sweep the muzzle through
  // the mount's head; the shoulder supports keep their original rigid pose.
  const casterParent = frame.bones.casterShoulderMount;
  frame.localMatrices.casterYoke = rotateLocal(frame.localMatrices.casterYoke,
    -.6 * amount - Math.atan2(casterParent.b, casterParent.a));
  rebuild(frame);
  solveLimb(frame, "legBackUpper", "legBackLower", "footBack", targets.footFront, contactOffsets.footFront, scale, -1, -.04);
  solveLimb(frame, "legFrontUpper", "legFrontLower", "footFront", targets.footBack, contactOffsets.footBack, scale, 1, .06);
  if ((input.facing ?? 1) < 0) {
    const reflection = { a: -1, b: 0, c: 0, d: 1, e: input.canvasWidth, f: 0 };
    frame.localMatrices.root = multiplyAffine(reflection, frame.localMatrices.root);
    rebuild(frame);
    frame.facing = -1;
    for (const key of Object.keys(targets) as MountedRiderContact[]) targets[key] = transformPoint(reflection, targets[key]);
  }
  frame.anchors = {
    muzzle: transformPoint(frame.bones.casterMuzzle, { x: 0, y: 0 }),
    handGrip: transformPoint(frame.bones.handFront, boneOffsets.handFront),
    trophyCarry: transformPoint(frame.bones.handFront, boneOffsets.handFront),
    maskCenter: transformPoint(frame.bones.head, { x: 17, y: -34 }),
  };
  const contacts = Object.fromEntries((Object.keys(contactOffsets) as MountedRiderContact[]).map(key =>
    [key, transformPoint(frame.bones[MOUNTED_CONTACT_BONES[key]], contactOffsets[key])])) as Record<MountedRiderContact, RigPoint>;
  const contactError = Object.fromEntries((Object.keys(contacts) as MountedRiderContact[]).map(key =>
    [key, Math.hypot(contacts[key].x - targets[key].x, contacts[key].y - targets[key].y)])) as Record<MountedRiderContact, number>;
  return { frame, contacts, targets, contactError, seatAmount: amount,
    bodyProfileId: profileAmount > 0 ? bodyProfile!.id : null, bodyProfileAmount: profileAmount,
    armSolve: { fits: armFits, reachEvaluations, forwardVehicleControls, bilateralVehicleControls, initialLean: lean, lean: solvedLean } };
}
