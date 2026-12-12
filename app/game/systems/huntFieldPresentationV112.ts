import { anatomyPartsV112, anatomyPartEligibleV112 } from './anatomyHarvestV112.ts';
import type { AnatomyActionV112 } from './anatomyHarvestV112';
import type { HuntRiteActionV77, RiteCorpseV77 } from './ritesOfHuntV77';
import {
  HUNTER_RIG_CANVAS, invertAffine, solveHunterRig, transformPoint,
  type HunterRigFrame, type HunterRigInput, type RigPoint,
} from '../hunterRig.ts';

/** Presentation of confirmed field work. Its only clock is the real operation;
 * it never grants a part, progresses a rite or changes the collision body. */
export interface HuntFieldWorkInputV112 {
  action: HuntRiteActionV77;
  elapsed: number;
  duration: number;
  player: { x: number; y: number; width: number; height: number; grounded: boolean; climbing: boolean };
  corpse: { x: number; y: number; width?: number; height?: number };
}
export interface HuntFieldWorkV112 {
  action: 'flay' | AnatomyActionV112;
  label: string;
  progress: number;
  elapsed: number;
  duration: number;
  phase: 'approach' | 'work' | 'secure';
  /** Bounded intent point on the visible body, not a new hit/collision point. */
  workPoint: RigPoint;
  playerCenterX: number;
  facing: -1 | 1;
  settle: number;
  stroke: number;
  /** A real skull rite rises from incision to a held anatomical attachment. */
  pull?: number;
}
/** World-space length used by BOTH the actual drawn tool and its reach check. */
export const HUNT_FIELD_TOOL_LENGTH_V112 = 13;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const ease = (value: number) => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };
const labels = {
  flay: 'Préparer la peau',
  'harvest-hide': 'Détacher la peau',
  'harvest-tissue': 'Isoler le tissu',
  'harvest-bone': 'Dégager l’os secondaire',
  'harvest-skull': 'Extraire le crâne et la colonne',
  'harvest-head': 'Prélever la tête',
  'harvest-spine': 'Prélever la colonne',
  'harvest-limb': 'Prélever l’avant-bras',
  'harvest-finger': 'Prélever le doigt',
  'harvest-ear': 'Prélever l’oreille',
  'harvest-eye': 'Prélever l’œil ou l’optique',
  'harvest-tooth': 'Prélever la dent',
  'harvest-hand': 'Prélever la main',
  'harvest-mandible': 'Prélever la mandibule',
  'harvest-claw': 'Prélever la griffe',
  'harvest-horn': 'Prélever la corne',
  'harvest-jaw': 'Prélever la mâchoire',
  'harvest-component': 'Démonter le composant',
} as const;

export function describeHuntFieldWorkV112(input: HuntFieldWorkInputV112): HuntFieldWorkV112 | null {
  if (!Object.hasOwn(labels, input.action) || !input.player.grounded || input.player.climbing ||
    ![input.elapsed, input.duration, input.player.x, input.player.y, input.player.width, input.player.height,
      input.corpse.x, input.corpse.y].every(Number.isFinite) || input.duration <= 0 || input.elapsed < 0 ||
    input.player.width <= 0 || input.player.height <= 0) return null;
  const action = input.action as HuntFieldWorkV112['action'];
  const progress = clamp(input.elapsed / input.duration, 0, 1);
  const centerX = input.player.x + input.player.width / 2;
  const facing = input.corpse.x < centerX ? -1 : 1;
  const corpseWidth = clamp(Number.isFinite(input.corpse.width) ? input.corpse.width! : 48, 20, 180);
  const corpseHeight = clamp(Number.isFinite(input.corpse.height) ? input.corpse.height! : 40, 10, 180);
  // Work on the near edge rather than reaching through the whole dead actor.
  const nearEdge = input.corpse.x - facing * corpseWidth * .24;
  const edgeX = facing > 0 ? Math.max(centerX + 6, nearEdge) : Math.min(centerX - 6, nearEdge);
  const settle = ease(progress / .12) * (1 - ease((progress - .92) / .08));
  const active = progress > .12 && progress < .92;
  const pull = action === 'harvest-skull' ? ease((progress - .38) / .48) : 0;
  const stroke = active ? Math.sin(input.elapsed * (action === 'harvest-bone' || action === 'harvest-skull' ? 9 : 13)) * settle * (1 - pull) : 0;
  const nearY = input.corpse.y - 7 - corpseHeight * .12;
  const liftX = centerX + facing * input.player.width * .72;
  const liftY = input.player.y + input.player.height * .45;
  return {
    action, label: labels[action], progress, elapsed: input.elapsed, duration: input.duration,
    phase: progress < .12 ? 'approach' : progress < .92 ? 'work' : 'secure',
    workPoint: { x: edgeX + (liftX - edgeX) * pull + stroke * 2, y: nearY + (liftY - nearY) * pull },
    playerCenterX: centerX, facing, settle, stroke, pull,
  };
}

/** Solve two existing limb segments; their lengths and image registrations are
 * unchanged. A distant work point is clamped to natural reach, never stretched. */
function twoBone(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  const distance = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-9, a + b);
  const elbow = Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const upper = Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: upper - firstAngle, lower: elbow + firstAngle - secondAngle };
}
const at = (frame: HunterRigFrame, bone: keyof HunterRigFrame['bones']) => transformPoint(frame.bones[bone], { x: 0, y: 0 });

/** Optional support-hand contact used by newer authored field gestures.
 * Without this option the original V112 admission and pose remain unchanged. */
export interface HuntFieldWorkRigOptionsV112 {
  backPalmTarget: RigPoint;
  backPalmWeight: number;
  backPalmOffset: RigPoint;
  /** A tool can reach farther than a bare supporting hand. A body outside
   * natural palm reach keeps that arm in its authored relaxed pose. */
  allowFreeHand?: boolean;
  /** Authored stance, in the same canonical coordinates as the loaded rig.
   * Foot contacts and segment lengths are still solved from that anatomy. */
  bodyPose?: { rootX: number; rootY: number; pelvis: number; torso: number; head: number };
  /** The existing hand grip can replace the blade contact while carrying a
   * newly detached part. This never changes the tool's actual length. */
  frontGripTarget?: RigPoint;
  /** Stable body-rim reference when the support hand subsequently releases. */
  supportReference?: RigPoint;
}

/** The original articulated body, armor, dreadlocks and equipment all consume
 * this same frame. No replacement character or fabricated sprite clip exists. */
export function solveHuntFieldWorkRigV112(input: HunterRigInput, work: HuntFieldWorkV112,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
  supportHand?: HuntFieldWorkRigOptionsV112,
): HunterRigFrame {
  // Measure the selected anatomy before solving contacts. Retargeting a native
  // solved pose afterward would move both feet and the blade off the body.
  const solve = (pose: HunterRigInput) => retargetFrame(solveHunterRig(pose));
  const base: HunterRigInput = { ...input, pose: 'idle', phase: 0, facing: work.facing,
    aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined, recoil: 0, jointRotations: undefined,
    rootOffset: undefined, rootRotation: 0 };
  const standing = solve(base);
  const posture = supportHand?.bodyPose ?? { rootX: 12, rootY: 60, pelvis: -.06, torso: .42, head: .12 };
  const localPoint = (bone: keyof HunterRigFrame['bones']): RigPoint => ({
    x: standing.localMatrices[bone].e, y: standing.localMatrices[bone].f,
  });
  const kneel = work.settle * (1 - (work.pull ?? 0) * .62);
  const joints: NonNullable<HunterRigInput['jointRotations']> = {
    pelvis: posture.pelvis * kneel, torso: posture.torso * kneel, head: posture.head * kneel,
  };
  const posed: HunterRigInput = { ...base, rootOffset: { x: posture.rootX * kneel, y: posture.rootY * kneel }, jointRotations: joints };
  const pull = work.pull ?? 0;
  // The blade occupies its real 13 world units between grip and work site.
  // During skull lifting the front hand itself becomes the attachment point.
  const frontTarget = supportHand?.frontGripTarget ?? {
    x: work.workPoint.x - work.facing * HUNT_FIELD_TOOL_LENGTH_V112 * .76 * (1 - pull),
    y: work.workPoint.y - 2 * (1 - pull) };
  const backTarget = supportHand?.backPalmTarget ?? { x: work.workPoint.x - work.facing * 6, y: work.workPoint.y + 1 };
  let body = solve(posed);
  const scale = Math.hypot(body.bones.root.a, body.bones.root.b);
  const upperArm = localPoint('armFrontLower'), grip = localPoint('handFront');
  grip.x += 6; grip.y += 13;
  const reach = (Math.hypot(upperArm.x, upperArm.y) + Math.hypot(grip.x, grip.y)) * scale * .98;
  const shoulder = at(body, 'armFrontUpper');
  // A shorter-armed anatomy crouches farther instead of stretching its arm.
  // Use the entire cut's horizontal span so the root does not chase each stroke.
  const horizontal = Math.abs(frontTarget.x - work.stroke * 2 - shoulder.x) + 2 * (1 - pull);
  let lowerBy = 0;
  if (scale > 0 && frontTarget.y > shoulder.y && horizontal < reach) {
    lowerBy = clamp((frontTarget.y - Math.sqrt(reach * reach - horizontal * horizontal) - shoulder.y) / scale, 0, 30);
  }
  let freeSupportHand = false;
  if (supportHand && scale > 0) {
    const upper = localPoint('armBackLower'), palm = localPoint('handBack');
    palm.x += supportHand.backPalmOffset.x; palm.y += supportHand.backPalmOffset.y;
    const backReach = (Math.hypot(upper.x, upper.y) + Math.hypot(palm.x, palm.y)) * scale * .98;
    if (supportHand.allowFreeHand) {
      // Choose the support from the fully settled incision pose, independently
      // of entry, stroke and skull lift. The hand cannot abruptly switch between
      // supported and free as the same operation stands up or resumes.
      const braceBody = kneel === 1 ? body : solve({ ...base, rootOffset: { x: posture.rootX, y: posture.rootY },
        jointRotations: { pelvis: posture.pelvis, torso: posture.torso, head: posture.head } });
      const referenceShoulder = at(braceBody, 'armBackUpper');
      const referenceTarget = supportHand.supportReference ?? backTarget;
      const horizontalReach = Math.abs(referenceTarget.x - referenceShoulder.x);
      const minimumLowering = horizontalReach < backReach
        ? (referenceTarget.y - Math.sqrt(backReach * backReach - horizontalReach * horizontalReach) - referenceShoulder.y) / scale
        : Infinity;
      freeSupportHand = minimumLowering > 80;
      if (!freeSupportHand) {
        // A two-bone arm also has a minimum radius: a high body very close to
        // the elbow cannot be forced into contact by folding the forearm away.
        const referenceDistance = Math.hypot(horizontalReach,
          referenceTarget.y - referenceShoulder.y - Math.max(0, minimumLowering) * scale);
        const minimumReach = Math.abs(Math.hypot(upper.x, upper.y) - Math.hypot(palm.x, palm.y)) * scale;
        freeSupportHand = referenceDistance < minimumReach + 1e-6;
      }
      if (!freeSupportHand && minimumLowering > 30) {
        const crouched = solve({ ...base, rootOffset: { x: posture.rootX, y: posture.rootY + minimumLowering },
          jointRotations: { pelvis: posture.pelvis, torso: posture.torso, head: posture.head } });
        const inverse = invertAffine(crouched.bones.pelvis);
        // A shorter leg can reach its folding limit before the rear arm reaches
        // the body. Prefer a free hand over lifting either planted foot.
        for (const [upperLeg, lowerLeg, foot] of [
          ['legFrontUpper', 'legFrontLower', 'footFront'], ['legBackUpper', 'legBackLower', 'footBack'],
        ] as const) {
          const hip = localPoint(upperLeg), first = localPoint(lowerLeg), second = localPoint(foot);
          const target = transformPoint(inverse, at(standing, foot));
          const radius = Math.hypot(target.x - hip.x, target.y - hip.y);
          const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
          if (radius < Math.abs(a - b) + 1e-6 || radius > a + b) freeSupportHand = true;
        }
      }
    }
    const backShoulder = at(body, 'armBackUpper'), backHorizontal = Math.abs(backTarget.x - backShoulder.x);
    if (!freeSupportHand && supportHand.backPalmWeight > 0 && backTarget.y > backShoulder.y && backHorizontal < backReach) {
      // The supporting hand is independent of the lifted head. As it releases,
      // its demand for a deeper crouch fades, so it cannot pull the torso down.
      const backLower = (backTarget.y - Math.sqrt(backReach * backReach - backHorizontal * backHorizontal) - backShoulder.y) / scale;
      lowerBy = Math.max(lowerBy, Math.max(0, backLower) * clamp(supportHand.backPalmWeight, 0, 1));
    }
  }
  if (lowerBy > 0) {
    posed.rootOffset = { x: posture.rootX * kneel, y: (posture.rootY + clamp(lowerBy, 0, supportHand && !freeSupportHand ? 80 : 30)) * kneel };
    body = solve(posed);
  }
  const pelvisInverse = invertAffine(body.bones.pelvis);
  // Knees bend, while both original foot pivots remain planted at their idle
  // world positions. This affects artwork only; the PlayerState never moves.
  for (const [upper, lower, foot, bend] of [
    ['legFrontUpper', 'legFrontLower', 'footFront', 1],
    ['legBackUpper', 'legBackLower', 'footBack', -1],
  ] as const) {
    const hip = localPoint(upper), first = localPoint(lower), second = localPoint(foot);
    const target = transformPoint(pelvisInverse, at(standing, foot));
    const angles = twoBone({ x: target.x - hip.x, y: target.y - hip.y }, first, second, bend);
    joints[upper] = angles.upper; joints[lower] = angles.lower;
    // Counter the leg rotations so the soles retain their original orientation.
    joints[foot] = -(joints.pelvis ?? 0) - angles.upper - angles.lower;
  }
  const torsoInverse = invertAffine(body.bones.torso);
  for (const [upper, lower, hand, bend, worldTarget] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, frontTarget],
    ['armBackUpper', 'armBackLower', 'handBack', 1, backTarget],
  ] as const) {
    const shoulder = localPoint(upper), first = localPoint(lower), second = localPoint(hand);
    if (hand === 'handFront') { second.x += 6; second.y += 13; }
    else if (supportHand) { second.x += supportHand.backPalmOffset.x; second.y += supportHand.backPalmOffset.y; }
    const point = transformPoint(torsoInverse, worldTarget);
    const angles = twoBone({ x: point.x - shoulder.x, y: point.y - shoulder.y }, first, second, bend);
    // Enter/leave the pose continuously, including a restored mid-operation.
    const weight = hand === 'handBack' && supportHand ? freeSupportHand ? 0 : clamp(supportHand.backPalmWeight, 0, 1) : work.settle;
    joints[upper] = angles.upper * weight;
    joints[lower] = angles.lower * weight;
  }
  return solve(posed);
}

/** Admission uses the same original rig and real tool as the work renderer.
 * The feet stay planted, no segment stretches, and the complete ±2 px stroke
 * must stay in contact. Inspect/analyze ranges and collision remain independent.
 * Only the settled work phase needs contact; approach/secure are transitions. */
export function huntFieldWorkReachableV112(site: Pick<HuntFieldWorkInputV112, 'player' | 'corpse'>,
  retargetFrame?: (frame: HunterRigFrame) => HunterRigFrame,
): boolean {
  const work = describeHuntFieldWorkV112({ ...site, action: 'flay', elapsed: 1.6, duration: 3.2 });
  if (!work) return false;
  const input: HunterRigInput = {
    pose: 'idle', phase: 0, facing: work.facing,
    worldX: site.player.x + site.player.width / 2 - HUNTER_RIG_CANVAS.width / 2,
    worldY: site.player.y + site.player.height - HUNTER_RIG_CANVAS.groundY,
    scale: site.player.height / HUNTER_RIG_CANVAS.height,
  };
  const center = work.workPoint.x - work.stroke * 2;
  for (const stroke of [-1, 0, 1]) {
    const sample = { ...work, stroke, workPoint: { x: center + stroke * 2, y: work.workPoint.y } };
    const frame = solveHuntFieldWorkRigV112(input, sample, retargetFrame);
    if (Math.hypot(frame.anchors.handGrip.x - sample.workPoint.x, frame.anchors.handGrip.y - sample.workPoint.y) >
      HUNT_FIELD_TOOL_LENGTH_V112 - .1) return false;
  }
  return true;
}

export interface PreparedCorpsePresentationV112 {
  id: string; x: number; y: number; prepared: boolean;
  parts: { action: AnatomyActionV112; label: string; harvested: boolean }[];
}
export function describePreparedCorpseV112(
  corpse: Pick<RiteCorpseV77, 'id' | 'sourceEnemyId' | 'x' | 'y' | 'flayed'> &
    Partial<Pick<RiteCorpseV77, 'kind' | 'worthy' | 'protectedPrey'>>,
  completedEventIds: readonly string[],
): PreparedCorpsePresentationV112 {
  return { id: corpse.id, x: corpse.x, y: corpse.y, prepared: corpse.flayed,
    parts: anatomyPartsV112(corpse.sourceEnemyId).filter(part => anatomyPartEligibleV112(part, {
      kind: corpse.kind ?? '', worthy: corpse.worthy === true, protectedPrey: corpse.protectedPrey !== false,
    })).map(part => ({ action: part.action, label: part.label,
      harvested: completedEventIds.includes(`${part.action}:${corpse.id}`) })) };
}

/** Non-explicit preparation marks sit over the original, species-correct dead
 * sprite. Small stock glyphs reflect the canonical finite harvest ledger. */
export function drawPreparedCorpseV112(
  context: CanvasRenderingContext2D, corpse: PreparedCorpsePresentationV112,
  bounds: { x: number; y: number; width: number; height: number } = { x: corpse.x - 24, y: corpse.y - 20, width: 48, height: 20 },
): void {
  if (!corpse.prepared && !corpse.parts.some(part => part.harvested)) return;
  const width = clamp(bounds.width, 20, 160), height = clamp(bounds.height, 10, 70);
  const centerX = bounds.x + bounds.width / 2, centerY = bounds.y + bounds.height * .6;
  context.save();
  if (corpse.prepared) {
    context.fillStyle = '#b7a27444'; context.strokeStyle = '#e4c899'; context.lineWidth = 1.2;
    context.beginPath(); context.ellipse(centerX, centerY, width * .39, height * .22, -.06, 0, Math.PI * 2); context.fill(); context.stroke();
    // A controlled preparation seam, without adding blood or a generic organ.
    context.beginPath(); context.moveTo(centerX - width * .3, centerY);
    context.quadraticCurveTo(centerX, centerY + height * .1, centerX + width * .3, centerY); context.stroke();
    for (let index = -1; index <= 1; index++) {
      const x = centerX + index * width * .18;
      context.beginPath(); context.moveTo(x - 2, centerY - 3); context.lineTo(x + 2, centerY + 3); context.stroke();
    }
  }
  if(corpse.parts.length>5){
    // Expanded anatomy stays legible at world scale. The full part-by-part
    // inventory belongs to the interaction menu, not a row across the hunter.
    const remaining=corpse.parts.filter(part=>!part.harvested).length;
    const label=`Prises ${remaining}/${corpse.parts.length}`;
    context.font='600 9px system-ui, sans-serif';context.textAlign='center';context.textBaseline='middle';
    const badgeWidth=Math.min(98,context.measureText(label).width+14),badgeY=bounds.y-8;
    context.fillStyle='#10201de6';context.fillRect(centerX-badgeWidth/2,badgeY-7,badgeWidth,14);
    context.fillStyle=remaining?'#f0d19d':'#8b9690';context.fillText(label,centerX,badgeY);
    context.restore();return;
  }
  const startX = centerX - (corpse.parts.length - 1) * 8;
  corpse.parts.forEach((part, index) => {
    const x = startX + index * 16, y = bounds.y - 8;
    context.strokeStyle = part.harvested ? '#8b9690' : '#f0d19d'; context.fillStyle = '#10201de6'; context.lineWidth = 1.2;
    context.beginPath(); context.arc(x, y, 6, 0, Math.PI * 2); context.fill(); context.stroke();
    if (part.harvested) {
      context.beginPath(); context.moveTo(x - 3, y); context.lineTo(x - 1, y + 2); context.lineTo(x + 3, y - 2); context.stroke();
    } else {
      context.beginPath();
      if (part.action === 'harvest-hide') {
        context.moveTo(x - 3, y - 3); context.lineTo(x, y - 2); context.lineTo(x + 3, y - 3);
        context.lineTo(x + 2, y); context.lineTo(x + 3, y + 3); context.lineTo(x, y + 2);
        context.lineTo(x - 3, y + 3); context.lineTo(x - 2, y); context.closePath();
      } else if (part.action === 'harvest-tissue') context.ellipse(x, y, 3, 2, -.4, 0, Math.PI * 2);
      else { context.moveTo(x - 3, y + 2); context.lineTo(x + 3, y - 2); }
      context.stroke();
    }
  });
  context.restore();
}

/** Tool motion is tied to the rig's real hand anchor. The work point is an
 * intent mark on the real corpse; neither one is a gameplay/hit-test proxy. */
export function drawHuntFieldWorkV112(
  context: CanvasRenderingContext2D, work: HuntFieldWorkV112, frame: HunterRigFrame,
  options: { reducedMotion?: boolean } = {},
): void {
  const hand = frame.anchors.handGrip;
  const dx = work.workPoint.x - hand.x, dy = work.workPoint.y - hand.y;
  const angle = Math.atan2(dy, dx), toolLength = HUNT_FIELD_TOOL_LENGTH_V112;
  const toolVisibility = work.action === 'harvest-skull' ? 1 - ease((work.progress - .31) / .13) : 1;
  context.save(); context.globalAlpha = .95 * work.settle * toolVisibility;
  context.translate(hand.x, hand.y); context.rotate(angle);
  context.fillStyle = '#413c2d'; context.strokeStyle = '#ccb98d'; context.lineWidth = 1;
  context.fillRect(-4, -2.5, 7, 5); context.strokeRect(-4, -2.5, 7, 5);
  context.fillStyle = '#dce0cb'; context.beginPath(); context.moveTo(3, -2); context.lineTo(toolLength, -1);
  context.lineTo(toolLength - 3, 2); context.lineTo(3, 2); context.closePath(); context.fill();
  context.restore();
  // The lifted head is the work attachment. A second intent line or meter at
  // this moving point would cross its face; the existing rite HUD owns progress.
  if (work.action === 'harvest-skull' && work.progress >= .38) return;
  context.save();
  context.strokeStyle = '#eed6a3'; context.lineWidth = 1.3;
  const span = 4 + work.progress * 10;
  context.setLineDash(work.phase === 'work' ? [] : [2, 3]);
  context.beginPath(); context.moveTo(work.workPoint.x - span, work.workPoint.y);
  context.lineTo(work.workPoint.x + span, work.workPoint.y); context.stroke();
  if (work.phase === 'work' && !options.reducedMotion) {
    // Two quiet material flecks follow the operation clock, not render time.
    const cycle = (work.elapsed * 3) % 1;
    context.globalAlpha = (1 - cycle) * .65; context.fillStyle = '#c6b687';
    for (const direction of [-1, 1]) context.fillRect(work.workPoint.x + direction * cycle * 7,
      work.workPoint.y - Math.sin(cycle * Math.PI) * 5, 1.5, 1.5);
  }
  context.setLineDash([]); context.fillStyle = '#091813df';
  context.fillRect(work.workPoint.x - 30, work.workPoint.y - 20, 60, 4);
  context.fillStyle = '#d6c18e'; context.fillRect(work.workPoint.x - 30, work.workPoint.y - 20, 60 * work.progress, 4);
  context.restore();
}
