import type { FpsActiveItemV1 } from "./fpsArsenalV1";
import { resolveFpsGripProfileV1, type FpsGripHandV1, type FpsGripRoleV1 } from "./fpsGripProfilesV1";
import type { FpsHandPoseV1, FpsHandSideV1 } from "./fpsHandAssetsV1";
import { fpsFingerReachV1, type FpsFingerPoseV1 } from "./fpsFingerPoseV1";
import type { FpsHandsFrameV1 } from "./fpsHandsV1";

type HeldPose = Pick<FpsHandsFrameV1, "weaponId" | "modelId" | "bladeExtension" | "held"> & {
  readonly activeItem: FpsActiveItemV1;
};
export interface FpsGripGestureV1 {
  readonly trigger: "equip" | "release" | "recover";
  readonly startedAt: number;
  readonly previous: HeldPose;
  readonly selected: FpsActiveItemV1;
}
interface History { at: number; last: HeldPose; gesture: FpsGripGestureV1 | null }
const sessions = new WeakMap<object, History>();
const duration = { equip: .48, release: .32, recover: .38 } as const;
const equipRaise = .68;

export function clearFpsGripV1(owner: object): void {
  sessions.delete(owner);
}

const same = (a: FpsActiveItemV1, b: FpsActiveItemV1) =>
  a.kind === b.kind && a.id === b.id && (a.modelId ?? null) === (b.modelId ?? null);

function interrupted(frame: FpsHandsFrameV1) {
  return frame.surface?.reducedMotion || frame.immersion || frame.medicalAction || frame.charge > 0 ||
    frame.aim?.locked || (frame.targetingPose && frame.targetingPose.phase !== "off");
}

/** Observe committed display selections only, never raw keys, projectiles or
 * cosmetic frame labels. Holding the same slot, changing deployment state or
 * repainting the same instant cannot restart a gesture. This short-lived record
 * does not enter game state or a campaign archive. */
export function observeFpsGripV1(owner: object, frame: FpsHandsFrameV1, transient = false): FpsGripGestureV1 | null {
  const item = frame.activeItem, now = frame.seconds;
  if (!item || !Number.isFinite(now) || transient || interrupted(frame)) {
    sessions.delete(owner);
    return null;
  }
  const memory = sessions.get(owner);
  const last: HeldPose = { activeItem: item, weaponId: frame.weaponId, modelId: frame.modelId,
    held: frame.held !== false, bladeExtension: frame.bladeExtension };
  if (!memory || memory.at > now) {
    sessions.set(owner, { at: now, last, gesture: null });
    return null;
  }
  const previous = memory.last;
  memory.at = now;
  memory.last = last;
  const trigger = !same(previous.activeItem, item) ? "equip"
    : previous.held === last.held ? null : last.held ? "recover" : "release";
  // A real action takes precedence. Losing the last object, however, must
  // open the hand immediately without ever redisplaying the departed object.
  if (frame.attack > 0 && last.held) memory.gesture = null;
  else if (trigger === "equip" && memory.gesture?.trigger === "equip" &&
      now - memory.gesture.startedAt < duration.equip * equipRaise) {
    // Cycling while the hands are still empty must not lower a model that
    // never reached them. Keep the current withdrawal and aim for the last slot.
    memory.gesture = { ...memory.gesture, selected: item };
  } else if (trigger) memory.gesture = { trigger, previous, selected: item, startedAt: now };
  else if (memory.gesture && now - memory.gesture.startedAt >= duration[memory.gesture.trigger] - 1e-8)
    memory.gesture = null;
  return memory.gesture;
}

const ease = (n: number) => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};
function closePose(hand?: FpsGripHandV1): FpsHandPoseV1 {
  if (!hand) return "open";
  if (hand.role === "wrist-braced-fist") return "fist";
  if (hand.role === "wrist-control") return hand.fallbackPose;
  if (hand.role === "palm-device" || hand.socket === "pinch") return "pinch";
  if (hand.contact === "none") return "open";
  return hand.fallbackPose;
}

export interface FpsGripMotionV1 {
  readonly phase: "lower" | "reach" | "clasp" | "raise";
  readonly trigger: FpsGripGestureV1["trigger"];
  readonly progress: number;
  readonly elapsed: number;
  readonly previousId: string;
  readonly selectedId: string;
  readonly dropPixels: number;
  readonly poses: Readonly<Record<FpsHandSideV1, FpsHandPoseV1>> | null;
  readonly fingers: Readonly<Record<FpsHandSideV1, FpsFingerPoseV1>>;
  readonly roles: Readonly<Record<FpsHandSideV1, FpsGripRoleV1>>;
  readonly profileId?: string;
  readonly lead: FpsHandSideV1;
  readonly reach: number;
}

/** Lower the old assembly, open the claws, form the next grip, then bring
 * the complete registered item into view. Each half of the operation uses the
 * real item with its own contacts; the empty interval contains no held model. */
export function sampleFpsGripV1(frame: FpsHandsFrameV1, width: number, height: number): FpsGripMotionV1 | null {
  const change = frame.gesture;
  if (!change || interrupted(frame) || !frame.activeItem || !same(change.selected, frame.activeItem) ||
      (frame.attack > 0 && frame.held !== false)) return null;
  const { trigger, startedAt, previous, selected } = change;
  if ((trigger === "release" && frame.held !== false) || (trigger === "recover" && frame.held === false)) return null;
  const elapsed = frame.seconds - startedAt, progress = elapsed / duration[trigger];
  if (!Number.isFinite(progress) || progress < 0 || progress >= 1 - 1e-8) return null;
  const profile = resolveFpsGripProfileV1(frame.activeItem, frame.appearance);
  const lead = profile?.primarySide ?? (profile?.hands.left.role === "wrist-braced-fist" ? "left" : "right");
  const lowerEnd = trigger === "equip" && previous.held ? .22 : 0;
  const raiseStart = trigger === "release" ? .79 : trigger === "recover" ? .60 : equipRaise;
  const reach = Math.min(1, Math.max(0, (progress - lowerEnd) / (raiseStart - lowerEnd)));
  const phase = progress < lowerEnd ? "lower" : progress >= raiseStart ? "raise" : reach < .50 ? "reach" : "clasp";
  // Accelerate through the bottom of the view instead of pausing there
  // with both wrists out of frame. The resting arm has a shorter silhouette.
  const drop = phase === "lower" ? (progress / lowerEnd) ** 2
    : phase === "raise" ? ((1 - progress) / (1 - raiseStart)) ** 2 : 0;
  const displayed = phase === "lower" ? previous.activeItem : frame.activeItem;
  const distance = displayed.id === "wristblades" && displayed.state === "folded" ? .36 : .54;
  const pose = (side: FpsHandSideV1): FpsHandPoseV1 => {
    const t = reach - (side === lead ? 0 : .16);
    if (t < .07) return side === lead ? "grip" : "open";
    if (t < .49 || frame.held === false) return "open";
    // The folded legacy view keeps its right fist closed inside the cuff.
    const target = side === "right" && profile?.sourceVisualId === "legacy-blades-folded"
      ? "fist" : closePose(profile?.hands[side]);
    if (target !== "open" && t < .69) return "pinch";
    return target;
  };
  const role = (side: FpsHandSideV1): FpsGripRoleV1 => {
    if (frame.held === false) return "free-open";
    if (profile?.mount === "shoulder-cannon") return side === "right" ? "wrist-control" : "wrist-braced-fist";
    if (side === "right" && profile?.sourceVisualId === "legacy-blades-folded") return "wrist-braced-fist";
    return profile?.hands[side].role ?? "free-open";
  };
  const roles = { left: role("left"), right: role("right") };
  const fingerPose = (side: FpsHandSideV1) => fpsFingerReachV1(
    trigger === "release" ? profile?.hands[side].role ?? "free-open" : roles[side],
    reach - (side === lead ? 0 : .16), trigger === "release" || frame.held === false);
  return { roles, profileId: profile?.id, fingers: { left: fingerPose("left"), right: fingerPose("right") },
    trigger, phase, progress, elapsed, previousId: previous.activeItem.id, selectedId: selected.id, lead, reach,
    dropPixels: drop * (trigger === "release" ? Math.min(height, width * .75) * .16 : height * distance),
    poses: phase === "reach" || phase === "clasp" ? { left: pose("left"), right: pose("right") } : null };
}

/** Wrist path in camera-gate units. The off hand arrives later. Neither
 * finger pose nor crop size changes the wrist trajectory. */
export function fpsGripWristV1(motion: FpsGripMotionV1, side: FpsHandSideV1) {
  const lead = motion.lead === side, sign = side === "left" ? -1 : 1;
  const t = ease(motion.reach);
  const approach = ease((motion.reach - (lead ? 0 : .06)) / (lead ? .42 : .44));
  const retract = ease((motion.reach - (lead ? .63 : .73)) / (lead ? .37 : .27));
  const lift = approach * (1 - retract);
  const start = motion.trigger === "equip" ? -.161 : .035;
  return { x: sign * (.36 - (lead ? .145 : .072) * lift),
    above: (start + ((lead ? .119 : .08) - start) * approach) * (1 - retract) - .161 * retract,
    roll: -sign * (.05 + lift * (lead ? .24 : .13) + t * .09),
    depth: (lead ? .76 : .82) - lift * .092 };
}
