import { HUNTER_RIG_CANVAS, solveHunterRig, type HunterRigFrame, type HunterRigInput, type RigPoint } from '../hunterRig.ts';
import {
  HUNT_FIELD_TOOL_LENGTH_V112, huntFieldWorkReachableV112,
  type HuntFieldWorkInputV112, type HuntFieldWorkRigOptionsV112,
} from './huntFieldPresentationV112.ts';
import {
  describeHuntFieldWorkV272, drawHuntFieldWorkV272, huntFieldWorkCutEventsV272,
  type HuntFieldWorkV272, type HuntFieldWorkCutEventV272,
} from './huntFieldworkPresentationV272.ts';
import { resolveHuntFieldWorkPoseV282 } from './huntFieldworkPresentationV282.ts';
import type { HuntTrophyShapeV282 } from './huntAnatomyPoseV282.ts';
import {
  huntRiteTechniqueIndexV281, huntRiteWorkFamilyV281,
  type HuntRiteMethodV281, type HuntRiteTechniqueV281, type HuntRiteWorkFamilyV281,
} from './huntRiteMethodsV281.ts';

type WorkAction = HuntFieldWorkV272['action'];
type BodyPose = NonNullable<HuntFieldWorkRigOptionsV112['bodyPose']>;
export type HuntHeldPartV281 = 'skull-spine' | 'head' | 'spine' | 'limb';
interface CutV281 { start: number; end: number }
export interface HuntFieldWorkTimingV281 {
  cuts: readonly CutV281[];
  /** The source body and held piece switch ownership at this same boundary. */
  releaseProgress: number;
  bladeStowStart: number;
  liftEnd: number;
  inspectStart: number;
}
interface ChoreographyV281 extends HuntFieldWorkTimingV281 {
  bodyPose: BodyPose;
  bladePitch: number;
  strokeSlope: number;
  braceX: number;
  braceY: number;
  liftX: number;
  liftY: number;
  heldRotation: number;
}
export interface HuntFieldWorkOptionsV281 {
  methodV281?: HuntRiteMethodV281;
  techniqueV281?: HuntRiteTechniqueV281;
  reducedMotion?: boolean;
  suspendedV281?: boolean;
  /** Optional points supplied by the actual source-body renderer, never by a
   * guessed universal human skeleton. Admission remains owned by the rite. */
  incisionPointV281?: RigPoint;
  bracePointV281?: RigPoint;
  anatomySpeciesIdV282?: string;
  anatomyPartIdV282?: string;
  heldShapeV282?: HuntTrophyShapeV282;
}
export interface HuntFieldWorkV281 extends HuntFieldWorkV272 {
  methodV281: HuntRiteMethodV281;
  techniqueV281: HuntRiteTechniqueV281;
  phaseV281: 'approach' | 'brace' | 'cut' | 'reset' | 'separate' | 'lift' | 'inspect' | 'secure';
  releaseProgress: number;
  heldPartV281: HuntHeldPartV281 | null;
  heldRotationV281: number;
  inspectionV281: number;
  bodyPoseV281: BodyPose;
  frontGripTargetV281: RigPoint;
  supportReferenceV281: RigPoint;
  anatomySpeciesIdV282?: string;
  anatomyPartIdV282?: string;
  heldShapeV282: HuntTrophyShapeV282 | null;
  liftProgressV282: number;
  secureProgressV282: number;
  releaseBraceWeightV282: number;
}
export type HuntFieldWorkPresentationV281 = HuntFieldWorkV272 | HuntFieldWorkV281;
export interface HuntFieldWorkObservationV281 { corpseId: string; work: HuntFieldWorkPresentationV281 }

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const finitePoint = (point: RigPoint | undefined): point is RigPoint =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y);

/** These are authored adaptations for this campaign's field work. The native
 * Yautja anatomy, equipment attachments and art are retained for every pose.
 * Neither these timings nor a limb trophy establish a universal clan custom. */
const familyDirection: Readonly<Record<HuntRiteWorkFamilyV281, {
  pitch: number; slope: number; liftX: number; liftY: number; rotation: number;
}>> = {
  flay: { pitch: .14, slope: -.35, liftX: .66, liftY: .72, rotation: 0 },
  hide: { pitch: -.08, slope: .42, liftX: .78, liftY: .67, rotation: 0 },
  tissue: { pitch: .24, slope: .12, liftX: .62, liftY: .66, rotation: -.12 },
  bone: { pitch: .36, slope: -.55, liftX: .71, liftY: .62, rotation: .22 },
  skull: { pitch: .16, slope: -.26, liftX: .70, liftY: .42, rotation: -.05 },
  head: { pitch: -.12, slope: .32, liftX: .63, liftY: .54, rotation: .18 },
  spine: { pitch: .28, slope: -.42, liftX: .75, liftY: .35, rotation: -.14 },
  limb: { pitch: .36, slope: .55, liftX: .84, liftY: .61, rotation: .62 },
  finger: { pitch: .08, slope: -.18, liftX: .34, liftY: .48, rotation: .22 },
  ear: { pitch: -.18, slope: .20, liftX: .30, liftY: .43, rotation: -.20 },
  eye: { pitch: -.28, slope: -.12, liftX: .28, liftY: .41, rotation: .08 },
  tooth: { pitch: .30, slope: -.28, liftX: .32, liftY: .44, rotation: -.32 },
  hand: { pitch: .32, slope: .38, liftX: .50, liftY: .56, rotation: .38 },
  mandible: { pitch: .20, slope: -.44, liftX: .46, liftY: .48, rotation: -.24 },
  claw: { pitch: .34, slope: -.16, liftX: .34, liftY: .46, rotation: -.46 },
  horn: { pitch: .40, slope: .46, liftX: .48, liftY: .42, rotation: -.18 },
  jaw: { pitch: .22, slope: .32, liftX: .50, liftY: .50, rotation: .18 },
  component: { pitch: -.06, slope: .14, liftX: .44, liftY: .55, rotation: -.08 },
};
const stance: Readonly<Record<HuntRiteMethodV281, readonly [BodyPose, BodyPose]>> = {
  quick: [
    { rootX: 15, rootY: 60, pelvis: -.05, torso: .40, head: .10 },
    { rootX: 8, rootY: 64, pelvis: -.09, torso: .48, head: .16 },
  ],
  careful: [
    { rootX: 10, rootY: 67, pelvis: -.04, torso: .36, head: .18 },
    { rootX: 16, rootY: 61, pelvis: -.08, torso: .45, head: .08 },
  ],
};
const authoredCuts: Readonly<Record<HuntRiteMethodV281, readonly [readonly CutV281[], readonly CutV281[]]>> = {
  quick: [
    [{ start: .20, end: .36 }],
    [{ start: .18, end: .26 }, { start: .30, end: .40 }],
  ],
  careful: [
    [{ start: .18, end: .30 }, { start: .36, end: .49 }, { start: .55, end: .67 }],
    [{ start: .17, end: .25 }, { start: .31, end: .40 }, { start: .46, end: .55 }, { start: .61, end: .69 }],
  ],
};
const profiles = new Map<HuntRiteTechniqueV281, ChoreographyV281>();
for (const family of Object.keys(familyDirection) as HuntRiteWorkFamilyV281[]) {
  for (const method of ['quick', 'careful'] as const) for (const index of [0, 1] as const) {
    const direction = familyDirection[family];
    const releaseProgress = method === 'quick' ? .44 + index * .04 : .74 + index * .02;
    const cuts = authoredCuts[method][index];
    profiles.set(`${family}-${method}-${index}`, {
      cuts, releaseProgress, bladeStowStart: cuts[cuts.length - 1].end,
      liftEnd: method === 'quick' ? .76 + index * .02 : .86 + index * .02,
      inspectStart: method === 'careful' ? .86 : .90,
      bodyPose: stance[method][index],
      bladePitch: direction.pitch + (index === 0 ? 0 : -.24),
      strokeSlope: index === 0 ? direction.slope : -direction.slope,
      braceX: index === 0 ? 0 : 2,
      braceY: index === 0 ? 0 : 3,
      liftX: direction.liftX + (index === 0 ? 0 : .08),
      liftY: direction.liftY + (index === 0 ? 0 : .07),
      heldRotation: direction.rotation + (index === 0 ? 0 : -.24),
    });
  }
}
function profileFor(action: string, method: HuntRiteMethodV281 | undefined,
  technique: HuntRiteTechniqueV281 | undefined): ChoreographyV281 | null {
  if (!method || huntRiteTechniqueIndexV281(action, method, technique) === null) return null;
  return profiles.get(technique!) ?? null;
}
export function huntFieldWorkTimingV281(action: string, method: HuntRiteMethodV281 | undefined,
  technique: HuntRiteTechniqueV281 | undefined): HuntFieldWorkTimingV281 | null {
  return profileFor(action, method, technique);
}
export function isHuntFieldWorkV281(work: HuntFieldWorkPresentationV281): work is HuntFieldWorkV281 {
  return 'techniqueV281' in work && profileFor(work.action, work.methodV281, work.techniqueV281) !== null;
}
export function huntFieldWorkReleaseProgressV281(work: HuntFieldWorkPresentationV281): number {
  return isHuntFieldWorkV281(work) ? work.releaseProgress : .44;
}
function heldPart(action: WorkAction): HuntHeldPartV281 | null {
  return action === 'harvest-skull' ? 'skull-spine' : action === 'harvest-head' ? 'head' :
    action === 'harvest-spine' ? 'spine' : action === 'harvest-limb' ? 'limb' : null;
}
function heldShape(family: HuntRiteWorkFamilyV281): HuntTrophyShapeV282 | null {
  if (family === 'flay') return null;
  if (family === 'skull') return 'heavy';
  if (family === 'head') return 'head';
  if (family === 'spine' || family === 'limb' || family === 'horn' || family === 'mandible' || family === 'bone') return 'elongated';
  if (family === 'hide' || family === 'hand' || family === 'jaw') return 'heavy';
  return 'small';
}
function cutPose(profile: ChoreographyV281, progress: number) {
  let previousEnd = .12;
  for (let index = 0; index < profile.cuts.length; index++) {
    const cut = profile.cuts[index];
    if (progress < cut.start) return {
      stroke: mix(index === 0 ? 0 : -1, 1, smooth((progress - previousEnd) / (cut.start - previousEnd))),
      contact: false, index: null, progress: 0,
    };
    if (progress < cut.end) {
      const phase = clamp((progress - cut.start) / (cut.end - cut.start));
      return { stroke: 1 - 2 * smooth(phase), contact: true, index, progress: phase };
    }
    previousEnd = cut.end;
  }
  return { stroke: -1 + smooth((progress - previousEnd) / .05), contact: false, index: null, progress: 1 };
}

/** Only the persisted method/technique selects a choreography. No render RNG,
 * wall clock or new gameplay state is introduced. Legacy saves still use V272. */
export function describeHuntFieldWorkV281(input: HuntFieldWorkInputV112,
  options: HuntFieldWorkOptionsV281 = {},
): HuntFieldWorkPresentationV281 | null {
  const base = describeHuntFieldWorkV272(input, options);
  if (!base) return null;
  const profile = profileFor(base.action, options.methodV281, options.techniqueV281);
  if (!profile) return base;
  const progress = base.progress, facing = base.facing, family = huntRiteWorkFamilyV281(base.action)!;
  const reducedMotion = options.reducedMotion === true;
  const shape = options.heldShapeV282 ?? heldShape(family);
  // A detached specimen remains in the same resolved hand through the receipt.
  // The short native victory/secure state owns its subsequent return to idle.
  const settle = smooth(progress / .12) * (shape ? 1 : 1 - smooth((progress - .94) / .06));
  const cut = cutPose(profile, progress);
  const incisionPoint = finitePoint(options.incisionPointV281) ? { ...options.incisionPointV281 } : { ...base.incisionPoint };
  // An inspected death cell can remain kneeling or curled. Its measured
  // incision may sit as high as a hanging body's: choose the working stance
  // from that real height, instead of crouching below every grounded source.
  const upright = options.suspendedV281 || finitePoint(options.incisionPointV281)
    ? smooth((input.player.y + input.player.height * .76 - incisionPoint.y) / (input.player.height * .34)) : 0;
  const bodyWidth = clamp(Number.isFinite(input.corpse.width) ? input.corpse.width! : 48, 20, 180);
  const supportReference = finitePoint(options.bracePointV281) ? { ...options.bracePointV281 } : {
    x: incisionPoint.x - facing * (Math.max(6, bodyWidth * .22) + profile.braceX),
    y: incisionPoint.y + 1 + profile.braceY,
  };
  const bladeVisibility = 1 - smooth((progress - profile.bladeStowStart) /
    (profile.releaseProgress - profile.bladeStowStart));
  const lift = smooth((progress - profile.releaseProgress) / (profile.liftEnd - profile.releaseProgress));
  const part = heldPart(base.action);
  // Peeling and small specimen handling remain at the body. Only an admitted
  // anatomical trophy raises the arm to the upper carrying position.
  const liftPoint = part ? {
    x: base.playerCenterX + facing * input.player.width * profile.liftX,
    y: input.player.y + input.player.height * profile.liftY,
  } : {
    x: incisionPoint.x + facing * (family === 'hide' ? 8 : family === 'flay' ? 3 : 5),
    y: incisionPoint.y - (family === 'hide' ? 9 : family === 'flay' ? 3 : 6),
  };
  const inspection = options.methodV281 === 'careful'
    ? smooth((progress - profile.inspectStart) / .04) * (1 - smooth((progress - .94) / .06)) : 0;
  const stroke = reducedMotion ? 0 : cut.stroke * facing * settle * bladeVisibility;
  const workPoint = {
    x: mix(incisionPoint.x, liftPoint.x, lift) + stroke * 2,
    y: mix(incisionPoint.y, liftPoint.y, lift) + (reducedMotion ? 0 : cut.stroke * profile.strokeSlope * 1.4 * bladeVisibility),
  };
  // The actual 13-unit knife stays in the same hand, with the surface inside
  // its working edge as in V112. It clears before that hand takes the detached
  // piece; the lifted piece cannot emit a later cut.
  // An elevated work site is approached from above. Reusing the ground-level
  // blade angle would put the grip inside the arm's minimum folding radius
  // when the suspended neck is level with the shoulder.
  const bladePitch = mix(profile.bladePitch, .9 + profile.bladePitch * .2, upright);
  const frontGripTarget = {
    x: workPoint.x - facing * Math.cos(bladePitch) * HUNT_FIELD_TOOL_LENGTH_V112 * .76 * bladeVisibility,
    y: workPoint.y - Math.sin(bladePitch) * HUNT_FIELD_TOOL_LENGTH_V112 * .76 * bladeVisibility,
  };
  const braceWeight = settle * (1 - smooth((progress - profile.bladeStowStart) /
    (profile.releaseProgress - profile.bladeStowStart + .02)));
  const phaseV281: HuntFieldWorkV281['phaseV281'] = progress < .12 ? 'approach' :
    progress < profile.cuts[0].start ? 'brace' : cut.contact ? 'cut' :
    progress < profile.bladeStowStart ? 'reset' : progress < profile.releaseProgress ? 'separate' :
    progress < profile.liftEnd ? 'lift' : options.methodV281 === 'careful' && progress < .94 ? 'inspect' : 'secure';
  return {
    ...base, settle, stroke, incisionPoint, workPoint, bracePoint: { ...supportReference }, braceWeight,
    bladeVisibility, contact: cut.contact && bladeVisibility > .5, cutIndex: cut.index, cutProgress: cut.progress,
    pull: lift * (part ? 1 : .22), reducedMotion,
    methodV281: options.methodV281!, techniqueV281: options.techniqueV281!, phaseV281,
    releaseProgress: profile.releaseProgress, heldPartV281: part,
    heldRotationV281: facing * (profile.heldRotation + (reducedMotion ? 0 : inspection * .16)),
    inspectionV281: inspection,
    bodyPoseV281: {
      rootX: profile.bodyPose.rootX * (1 - upright * .65),
      // The upright stance still bends its knees slightly: a lateral weight
      // shift over fully straight legs would lift the rear sole off the floor.
      rootY: mix(profile.bodyPose.rootY, 10, upright),
      pelvis: profile.bodyPose.pelvis * (1 - upright * .8),
      torso: profile.bodyPose.torso * (1 - upright * .8),
      head: profile.bodyPose.head * (1 - upright * .5) - inspection * .15,
    },
    frontGripTargetV281: frontGripTarget, supportReferenceV281: supportReference,
    anatomySpeciesIdV282: options.anatomySpeciesIdV282, anatomyPartIdV282: options.anatomyPartIdV282,
    heldShapeV282: shape, liftProgressV282: lift,
    secureProgressV282: smooth((progress - .94) / .06),
    releaseBraceWeightV282: 1 - smooth((profile.releaseProgress - profile.bladeStowStart) /
      (profile.releaseProgress - profile.bladeStowStart + .02)),
  };
}

/** Retarget first, then solve the authored stance against that body's real
 * limb lengths. Both original soles stay planted throughout all variants. */
export function solveHuntFieldWorkRigV281(input: HunterRigInput, work: HuntFieldWorkPresentationV281,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): HunterRigFrame {
  return resolveHuntFieldWorkPoseV282(input, work, retargetFrame).frame;
}

/** Admission for a selected method and the real source-body contact. The
 * authored cuts share one bounded path, so its two ends and middle cover the
 * entire cutting envelope without checking other techniques or anatomies.
 * This is especially needed on a suspended body: its actual neck can be
 * farther away than the older near-rim work site. It never stretches a limb. */
export function huntFieldWorkReachableV281(
  site: Pick<HuntFieldWorkInputV112, 'action' | 'player' | 'corpse'>,
  options: HuntFieldWorkOptionsV281 = {},
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): boolean {
  if (options.methodV281 === undefined && options.techniqueV281 === undefined)
    return huntFieldWorkReachableV112(site, retargetFrame);
  const profile = profileFor(site.action, options.methodV281, options.techniqueV281);
  if (!profile) return false;
  const firstCut = profile.cuts[0];
  let standing: HunterRigFrame | undefined;
  for (const progress of [firstCut.start, (firstCut.start + firstCut.end) / 2, firstCut.end]) {
    // Admission always covers the complete path, even when decorative motion
    // is reduced. Switching accessibility settings cannot change eligibility.
    const work = describeHuntFieldWorkV281({ ...site, elapsed: progress, duration: 1 }, { ...options, reducedMotion: false });
    if (!work) return false;
    const input: HunterRigInput = {
      pose: 'idle', phase: 0, facing: work.facing,
      worldX: site.player.x + site.player.width / 2 - HUNTER_RIG_CANVAS.width / 2,
      worldY: site.player.y + site.player.height - HUNTER_RIG_CANVAS.groundY,
      scale: site.player.height / HUNTER_RIG_CANVAS.height,
    };
    standing ??= retargetFrame(solveHunterRig(input));
    const frame = solveHuntFieldWorkRigV281(input, work, retargetFrame);
    if (Math.hypot(frame.anchors.handGrip.x - work.workPoint.x, frame.anchors.handGrip.y - work.workPoint.y) >
      HUNT_FIELD_TOOL_LENGTH_V112 - .1) return false;
    for (const foot of ['footFront', 'footBack'] as const) if (Math.hypot(
      frame.bones[foot].e - standing.bones[foot].e, frame.bones[foot].f - standing.bones[foot].f) > 1e-6) return false;
  }
  return true;
}

export function drawHuntFieldWorkV281(context: CanvasRenderingContext2D, work: HuntFieldWorkPresentationV281,
  frame: HunterRigFrame, options: { reducedMotion?: boolean } = {},
): void {
  if (!isHuntFieldWorkV281(work)) return drawHuntFieldWorkV272(context, work, frame, options);
  drawHuntFieldWorkV272(context, work, frame, { ...options, suppressIncision: work.progress >= work.releaseProgress });
}

/** Shared simulation markers for audio and blood. Repeated frames, reversal,
 * a restored operation or another technique cannot replay an earlier accent. */
export function huntFieldWorkCueProgressV281(action: string, method: HuntRiteMethodV281 | undefined,
  technique: HuntRiteTechniqueV281 | undefined): readonly { kind: 'cut' | 'release'; index: number; progress: number }[] {
  const profile = profileFor(action, method, technique);
  if (!profile) return [];
  const cues = profile.cuts.map((cut, index) => ({ kind: 'cut' as 'cut' | 'release', index, progress: (cut.start + cut.end) / 2 }));
  const family = huntRiteWorkFamilyV281(action);
  if (heldPart(action as WorkAction) || family && !['flay', 'hide', 'tissue', 'bone'].includes(family))
    cues.push({ kind: 'release', index: cues.length, progress: profile.releaseProgress });
  return cues;
}
export function huntFieldWorkCutEventsV281(before: HuntFieldWorkObservationV281 | null,
  after: HuntFieldWorkObservationV281 | null,
): HuntFieldWorkCutEventV272[] {
  if (!before || !after) return [];
  const first = before.work, last = after.work;
  if (!isHuntFieldWorkV281(first) && !isHuntFieldWorkV281(last)) return huntFieldWorkCutEventsV272(before, after);
  if (!isHuntFieldWorkV281(first) || !isHuntFieldWorkV281(last) ||
    before.corpseId !== after.corpseId || first.action !== last.action || first.techniqueV281 !== last.techniqueV281 ||
    first.methodV281 !== last.methodV281 || ![first.progress, last.progress, first.incisionPoint.x, first.incisionPoint.y].every(Number.isFinite) ||
    first.progress < 0 || last.progress > 1 || last.progress <= first.progress) return [];
  return huntFieldWorkCueProgressV281(first.action, first.methodV281, first.techniqueV281)
    .filter(cue => first.progress < cue.progress && last.progress >= cue.progress)
    .map(cue => ({ ...cue, point: { ...first.incisionPoint } }));
}
