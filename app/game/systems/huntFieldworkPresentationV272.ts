import type { HunterRigFrame, HunterRigInput, RigPoint } from '../hunterRig';
import {
  describeHuntFieldWorkV112, solveHuntFieldWorkRigV112, HUNT_FIELD_TOOL_LENGTH_V112,
  type HuntFieldWorkInputV112, type HuntFieldWorkV112,
} from './huntFieldPresentationV112.ts';
import { CANOPY_BACK_HAND_GRIP_V112 } from './canopyGripPresentationV112.ts';

/** Additional presentation channels for an already admitted field operation.
 * V112 remains the source of duration, admission, front-hand contact and feet. */
export interface HuntFieldWorkV272 extends HuntFieldWorkV112 {
  /** Fixed incision on the body. A lifted skull is never a new cut emitter. */
  incisionPoint: RigPoint;
  /** Body-rim intent. Out-of-reach sites keep the supporting arm relaxed. */
  bracePoint: RigPoint;
  braceWeight: number;
  bladeVisibility: number;
  contact: boolean;
  cutIndex: number | null;
  cutProgress: number;
  reducedMotion: boolean;
}
type WorkAction = HuntFieldWorkV112['action'];
interface Cut { start: number; end: number }
const CUTS: Readonly<Record<WorkAction, readonly Cut[]>> = {
  flay: [{ start: .18, end: .34 }, { start: .40, end: .56 }, { start: .62, end: .80 }],
  'harvest-hide': [{ start: .18, end: .39 }, { start: .48, end: .76 }],
  'harvest-tissue': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-bone': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-skull': [{ start: .15, end: .22 }, { start: .25, end: .31 }],
  'harvest-head': [{ start: .15, end: .22 }, { start: .25, end: .31 }],
  'harvest-spine': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-limb': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-finger': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-ear': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-eye': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-tooth': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-hand': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-mandible': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-claw': [{ start: .22, end: .38 }, { start: .52, end: .72 }],
  'harvest-horn': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-jaw': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
  'harvest-component': [{ start: .18, end: .30 }, { start: .40, end: .52 }, { start: .64, end: .78 }],
};
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

/** Deliberate cuts with eased recovery, driven by normalized operation time.
 * A worn tool stretches the same authored gesture, not a faster wrist saw. */
function cuttingStroke(action: WorkAction, progress: number) {
  const cuts = CUTS[action];
  let previousEnd = .12;
  for (let index = 0; index < cuts.length; index++) {
    const cut = cuts[index];
    if (progress < cut.start) {
      const start = index === 0 ? 0 : -1;
      return { stroke: start + (1 - start) * smooth((progress - previousEnd) / (cut.start - previousEnd)),
        contact: false, index: null, progress: 0 };
    }
    if (progress < cut.end) {
      const phase = clamp((progress - cut.start) / (cut.end - cut.start));
      return { stroke: 1 - 2 * smooth(phase), contact: true, index, progress: phase };
    }
    previousEnd = cut.end;
  }
  return { stroke: -1 + smooth((progress - previousEnd) / .08), contact: false, index: null, progress: 1 };
}

/** No admission or simulation state is created here. The original descriptor
 * provides the validated site, normalized progress and skull lift trajectory. */
export function describeHuntFieldWorkV272(input: HuntFieldWorkInputV112,
  options: { reducedMotion?: boolean } = {},
): HuntFieldWorkV272 | null {
  const base = describeHuntFieldWorkV112(input);
  if (!base) return null;
  const site = describeHuntFieldWorkV112({ ...input, action: 'flay' })!;
  const incisionPoint = { x: site.workPoint.x - site.stroke * 2, y: site.workPoint.y };
  const cut = cuttingStroke(base.action, base.progress);
  const reducedMotion = options.reducedMotion === true;
  const stroke = reducedMotion ? 0 : cut.stroke * base.facing * base.settle * (1 - (base.pull ?? 0));
  const bladeVisibility = base.action === 'harvest-skull' ? 1 - smooth((base.progress - .31) / .13) : 1;
  const braceWeight = base.settle * (base.action === 'harvest-skull' ? 1 - smooth((base.progress - .38) / .22) : 1);
  const bodyWidth = clamp(Number.isFinite(input.corpse.width) ? input.corpse.width! : 48, 20, 180);
  // The supporting hand rests on the near rim of the same visible body. It
  // need not reach across to the knife's incision or through the lifted head.
  const braceInset = Math.max(6, bodyWidth * .22);
  return { ...base, stroke,
    workPoint: { x: base.workPoint.x - base.stroke * 2 + stroke * 2, y: base.workPoint.y },
    incisionPoint, bracePoint: { x: incisionPoint.x - base.facing * braceInset, y: incisionPoint.y + 1 },
    braceWeight, bladeVisibility, contact: cut.contact && bladeVisibility > .5,
    cutIndex: cut.index, cutProgress: cut.progress, reducedMotion };
}

/** The common solver measures the loaded anatomy before settling both feet.
 * Its optional support-hand contact lowers the crouch for the shorter arm;
 * the rear palm then releases independently of the lifted front-hand skull. */
export function solveHuntFieldWorkRigV272(input: HunterRigInput, work: HuntFieldWorkV272,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): HunterRigFrame {
  return solveHuntFieldWorkRigV112(input, work, retargetFrame, {
    backPalmTarget: work.bracePoint, backPalmWeight: work.braceWeight, backPalmOffset: CANOPY_BACK_HAND_GRIP_V112,
    allowFreeHand: true,
  });
}

export interface HuntFieldWorkObservationV272 { corpseId: string; work: HuntFieldWorkV272 }
export interface HuntFieldWorkCutEventV272 { kind: 'cut' | 'release'; index: number; progress: number; point: RigPoint }

/** Crossings are determined from the simulation's before/after snapshots.
 * Rendering, a repeated frame, pause, rollback or switching corpse cannot emit
 * an event. Completion may supply progress 1 only when the rite accepted it. */
export function huntFieldWorkCutEventsV272(before: HuntFieldWorkObservationV272 | null,
  after: HuntFieldWorkObservationV272 | null,
): HuntFieldWorkCutEventV272[] {
  if (!before || !after || before.corpseId !== after.corpseId || before.work.action !== after.work.action ||
    ![before.work.progress, after.work.progress, before.work.incisionPoint.x, before.work.incisionPoint.y].every(Number.isFinite) ||
    before.work.progress < 0 || after.work.progress > 1 || after.work.progress <= before.work.progress) return [];
  const events: HuntFieldWorkCutEventV272[] = CUTS[before.work.action].flatMap((cut, index) => {
    const progress = (cut.start + cut.end) / 2;
    return before.work.progress < progress && after.work.progress >= progress
      ? [{ kind: 'cut' as const, index, progress, point: { ...before.work.incisionPoint } }] : [];
  });
  // The head clears the body when the knife is stowed. This presentation
  // accent is not a second harvest receipt and does not wait until inventory.
  if (before.work.action === 'harvest-skull' && before.work.progress < .44 && after.work.progress >= .44) {
    events.push({ kind: 'release', index: CUTS['harvest-skull'].length, progress: .44,
      point: { ...before.work.incisionPoint } });
  }
  return events;
}

/** The production hand owns the tool. Flecks occur only on a visible cut,
 * not during approach, reset, skull lift or tool withdrawal. */
export function drawHuntFieldWorkV272(context: CanvasRenderingContext2D, work: HuntFieldWorkV272,
  frame: HunterRigFrame, options: { reducedMotion?: boolean; suppressIncision?: boolean } = {},
): void {
  const hand = frame.anchors.handGrip;
  const angle = Math.atan2(work.workPoint.y - hand.y, work.workPoint.x - hand.x);
  context.save(); context.globalAlpha *= .95 * work.settle * work.bladeVisibility;
  context.translate(hand.x, hand.y); context.rotate(angle);
  context.fillStyle = '#413c2d'; context.strokeStyle = '#ccb98d'; context.lineWidth = 1;
  context.fillRect(-4, -2.5, 7, 5); context.strokeRect(-4, -2.5, 7, 5);
  context.fillStyle = '#dce0cb'; context.beginPath(); context.moveTo(3, -2); context.lineTo(HUNT_FIELD_TOOL_LENGTH_V112, -1);
  context.lineTo(HUNT_FIELD_TOOL_LENGTH_V112 - 3, 2); context.lineTo(3, 2); context.closePath(); context.fill();
  context.restore();
  if (options.suppressIncision ?? (work.action === 'harvest-skull' && work.progress >= .38)) return;
  context.save(); context.globalAlpha *= work.settle;
  context.strokeStyle = '#eed6a3'; context.lineWidth = 1.3;
  const span = 4 + work.progress * 10;
  context.setLineDash(work.contact ? [] : [2, 3]);
  context.beginPath(); context.moveTo(work.incisionPoint.x - span, work.incisionPoint.y);
  context.lineTo(work.incisionPoint.x + span, work.incisionPoint.y); context.stroke();
  if (work.contact && !work.reducedMotion && !options.reducedMotion) {
    const cycle = smooth(work.cutProgress);
    context.globalAlpha *= Math.sin(cycle * Math.PI) * .65; context.fillStyle = '#c6b687';
    for (const direction of [-1, 1]) context.fillRect(work.workPoint.x + direction * cycle * 7,
      work.workPoint.y - Math.sin(cycle * Math.PI) * 5, 1.5, 1.5);
  }
  context.restore();
}
