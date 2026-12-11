import { clipMissingHumanPartsV282 } from './huntHumanPartMasksV282.ts';
import type { RiteCorpseV77, RiteOperationV77 } from './ritesOfHuntV77';
import { huntBloodProfileV270, type HuntBloodProfileV270 } from './huntBloodV270.ts';
import { huntSuspensionLiftProgressV279 } from './huntSuspensionTimingV279.ts';
import { currentCanvasVision } from '../visionCanvas.ts';

/** Presentation only. The existing rite owns its real support, collision,
 * duration, honour and stock. No animation callback can complete a rite. */
export interface RitualPointV270 { x: number; y: number }
export interface RitualOccluderV277 extends RitualPointV270 { width: number; height: number }
export type HuntCorpseRenderPassV277 = 'rear' | 'front';
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
const pointValid = (p: RitualPointV270) => Number.isFinite(p.x) && Number.isFinite(p.y);
const MIN_SUSPENSION_CABLE_V280 = 12;

/** An attached body remains legible when the hunter finishes under its hook.
 * Tool work keeps its target behind the hunter's existing hand/tool composite;
 * neither the attachment nor any collision/reward authority changes layers. */
export function huntCorpseRenderPassV277(
  corpse: Pick<RiteCorpseV77, 'id' | 'erased' | 'supportId' | 'hangingAt'>,
  operation?: Pick<RiteOperationV77, 'corpseId' | 'action'> | null,
): HuntCorpseRenderPassV277 {
  if (corpse.erased || !corpse.supportId || !corpse.hangingAt || !pointValid(corpse.hangingAt)) return 'rear';
  const toolWork = operation?.corpseId === corpse.id &&
    (operation.action === 'flay' || operation.action === 'hang' || operation.action.startsWith('harvest-'));
  return toolWork ? 'rear' : 'front';
}
export interface SuspendedCorpseV270 {
  anchor: RitualPointV270;
  ankles: RitualPointV270;
  head: RitualPointV270;
  neck: RitualPointV270;
  /** Rotation of the inverted body from the cable's actual ankle point. */
  rotation: number;
  cableLength: number;
  cableSlack: number;
  bodyHeight: number;
  bodyWidth: number;
  limbSway: number;
  hoisting: boolean;
  opacity: number;
}
export interface SuspendedCorpseInputV270 {
  corpse: Pick<RiteCorpseV77, 'x' | 'y' | 'erased' | 'supportId' | 'hangingAt' | 'defeatedAt' | 'suspendedAtV270'>;
  width: number; height: number; elapsed: number; reducedMotion?: boolean;
  /** Only the confirmed, current hang operation may supply this preview. */
  hoist?: { support: RitualPointV270; progress: number; dropHeight?: number };
}
/** An exact anchor and constant pendulum length, sampled solely from simulation
 * time. Restoring a legacy corpse never starts a fresh violent swing. */
export function describeSuspendedCorpseV270(input: SuspendedCorpseInputV270): SuspendedCorpseV270 | null {
  const { corpse } = input;
  if (corpse.erased || !pointValid(corpse) || ![input.width, input.height, input.elapsed].every(Number.isFinite) ||
    input.width <= 0 || input.height <= 0 || input.elapsed < 0) return null;
  const support = corpse.supportId && corpse.hangingAt ? corpse.hangingAt : input.hoist?.support;
  if (!support || !pointValid(support)) return null;
  const hoisting = !corpse.supportId && !!input.hoist;
  const progress = hoisting ? huntSuspensionLiftProgressV279(input.hoist!.progress) : 1;
  const dropHeight = hoisting ? clamp(Number.isFinite(input.hoist?.dropHeight) ? input.hoist!.dropHeight! : 82, 50, 180)
    : clamp(corpse.y - support.y, 50, 180);
  // Use the available hanging space before shrinking the registered anatomy.
  const bodyHeight = clamp(Math.min(input.height * .8, dropHeight - MIN_SUSPENSION_CABLE_V280), 30, 78);
  const bodyWidth = clamp(input.width * .42, 13, bodyHeight * .58);
  const finalLength = Math.max(MIN_SUSPENSION_CABLE_V280, dropHeight - bodyHeight);
  const age = Number.isFinite(corpse.suspendedAtV270) ? Math.max(0, input.elapsed - corpse.suspendedAtV270!) : 60;
  const swing = input.reducedMotion || hoisting ? 0 :
    Math.sin(age * 2.45) * .105 * Math.exp(-age * .42) + Math.sin(age * .71) * .012 * smooth(age / 4);
  const end = { x: support.x + Math.sin(swing) * finalLength, y: support.y + Math.cos(swing) * finalLength };
  const start = { x: corpse.x, y: corpse.y - bodyHeight };
  const ankles = { x: start.x + (end.x - start.x) * progress, y: start.y + (end.y - start.y) * progress };
  const rotation = -swing + (input.reducedMotion ? 0 : hoisting && progress < 1 ? Math.sin(progress * Math.PI) * .16 : 0);
  const headY = bodyHeight * .88;
  return { anchor: { ...support }, ankles,
    head: { x: ankles.x - Math.sin(rotation) * headY, y: ankles.y + Math.cos(rotation) * headY },
    neck: { x: ankles.x - Math.sin(rotation) * bodyHeight * .75, y: ankles.y + Math.cos(rotation) * bodyHeight * .75 },
    rotation, cableLength: Math.hypot(ankles.x - support.x, ankles.y - support.y),
    cableSlack: hoisting ? (1 - progress) * 9 : 0,
    // Both sides of the hoist/attached boundary start at rest. In particular,
    // a preview without suspendedAt must not sample a fictitious 60 s arm pose.
    bodyHeight, bodyWidth, limbSway: input.reducedMotion ? 0 : hoisting
      ? progress >= 1 ? 0 : -Math.sin(progress * Math.PI) * .035
      : Math.sin(age * 2.45) * .045 * Math.exp(-age * .3),
    hoisting, opacity: hoisting ? smooth(progress / .18) : 1,
  };
}

/** Conservative world-space bounds include the whole cable curve, crimp and
 * articulated body. Used only for subtractive clipping, never collision. */
export function suspendedCorpseVisualBoundsV277(pose: SuspendedCorpseV270,
  registeredBodyBounds?:RitualOccluderV277): RitualOccluderV277 {
  const extentX = Math.max(pose.bodyWidth, pose.bodyHeight * .35) + 4;
  const local = [
    { x: -extentX, y: -4 }, { x: extentX, y: -4 },
    { x: -extentX, y: pose.bodyHeight * 1.13 + 4 }, { x: extentX, y: pose.bodyHeight * 1.13 + 4 },
  ];
  const cosine = Math.cos(pose.rotation), sine = Math.sin(pose.rotation);
  const points = [pose.anchor, pose.ankles,
    { x: (pose.anchor.x + pose.ankles.x) / 2 + pose.cableSlack, y: (pose.anchor.y + pose.ankles.y) / 2 },
    ...local.map(p => ({ x: pose.ankles.x + p.x * cosine - p.y * sine, y: pose.ankles.y + p.x * sine + p.y * cosine }))];
  // An inspected, curled source can be wider than the old neutral silhouette.
  // Its real corners participate in visual clipping, never collision or range.
  if(registeredBodyBounds&&[registeredBodyBounds.x,registeredBodyBounds.y,registeredBodyBounds.width,
    registeredBodyBounds.height,registeredBodyBounds.x+registeredBodyBounds.width,
    registeredBodyBounds.y+registeredBodyBounds.height].every(Number.isFinite)
    &&registeredBodyBounds.width>0&&registeredBodyBounds.height>0){
    points.push({x:registeredBodyBounds.x,y:registeredBodyBounds.y},
      {x:registeredBodyBounds.x+registeredBodyBounds.width,y:registeredBodyBounds.y+registeredBodyBounds.height});
  }
  const x = Math.min(...points.map(p => p.x)) - 4, y = Math.min(...points.map(p => p.y)) - 4;
  return { x, y, width: Math.max(...points.map(p => p.x)) + 4 - x, height: Math.max(...points.map(p => p.y)) + 4 - y };
}

function clipSuspendedCorpseOccludersV277(context: CanvasRenderingContext2D, pose: SuspendedCorpseV270,
  occluders?: readonly RitualOccluderV277[],registeredBodyBounds?:RitualOccluderV277): void {
  if (!occluders?.length) return;
  const bounds = suspendedCorpseVisualBoundsV277(pose,registeredBodyBounds);
  for (const obstacle of occluders) {
    if (![obstacle.x, obstacle.y, obstacle.width, obstacle.height, obstacle.x + obstacle.width,
      obstacle.y + obstacle.height].every(Number.isFinite) || obstacle.width <= 0 || obstacle.height <= 0) continue;
    const x = Math.max(bounds.x, obstacle.x), y = Math.max(bounds.y, obstacle.y);
    const right = Math.min(bounds.x + bounds.width, obstacle.x + obstacle.width);
    const bottom = Math.min(bounds.y + bounds.height, obstacle.y + obstacle.height);
    if (right <= x || bottom <= y) continue;
    // Intersect one subtraction at a time: a single even-odd path containing
    // overlapping obstacles would incorrectly reveal their shared interior.
    context.beginPath(); context.rect(bounds.x, bounds.y, bounds.width, bounds.height);
    context.rect(x, y, right - x, bottom - y); context.clip('evenodd');
  }
}

/** Draws restrained inverted anatomy at gameplay scale. This is a procedural
 * fallback, not an approved character sprite or a claim of film-exact anatomy.
 * Species-specific artwork may be supplied by the caller through drawBody. */
export function drawSuspendedCorpseV270(context: CanvasRenderingContext2D, pose: SuspendedCorpseV270,
  options: { kind: 'human' | 'beast' | 'yautja'; flayed: boolean; reducedGore?: boolean;
    skullRemoved?: boolean;
    limbRemoved?: boolean;
    removedPartIds?: readonly string[];
    profile?: HuntBloodProfileV270;
    /** Real solid platforms/covers only. Do not mask the mounting support's art. */
    occluders?: readonly RitualOccluderV277[];
    /** Exact source-cell world bounds, when a native raw body is supplied. */
    bodyBounds?: RitualOccluderV277;
    /** Reviewed alpha sprite, human only; never substituted for alien fauna. */
    humanImage?: CanvasImageSource | null;
    drawBody?: (context: CanvasRenderingContext2D, bounds: { x: number; y: number; width: number; height: number }) => void }): void {
  const { anchor, ankles } = pose;
  context.save();
  try {
  clipSuspendedCorpseOccludersV277(context, pose, options.occluders,options.bodyBounds);
  context.lineCap = 'round'; context.lineJoin = 'round';
  context.strokeStyle = '#141a1a'; context.lineWidth = 3.3;
  context.beginPath(); context.moveTo(anchor.x, anchor.y);
  context.quadraticCurveTo((anchor.x + ankles.x) / 2 + pose.cableSlack, (anchor.y + ankles.y) / 2, ankles.x, ankles.y); context.stroke();
  context.strokeStyle = '#a4aaa0'; context.lineWidth = 1.15;
  context.stroke();
  // Small metallic crimp at the fixed point; the support itself is not moved.
  context.fillStyle = '#485551'; context.fillRect(anchor.x - 3.5, anchor.y - 2, 7, 5);
  context.translate(ankles.x, ankles.y); context.rotate(pose.rotation);
  context.globalAlpha *= pose.opacity;
  const h = pose.bodyHeight, w = pose.bodyWidth;
  const profile = options.profile ?? huntBloodProfileV270({ kind: options.kind });
  const nativeHuman = options.kind === 'human' && profile.id === 'human' && options.flayed && !options.reducedGore && options.humanImage;
  if (nativeHuman) {
    // The attachment is the metal eyelet (510,30), not the top-left of its
    // transparent 1024×1536 canvas. Preserve the measured aspect ratio.
    drawFlayedHumanBodyV270(context, nativeHuman, h, options.skullRemoved, pose.limbSway, options.limbRemoved,options.removedPartIds);
  }
  else if (options.drawBody) options.drawBody(context, { x: -w / 2, y: 1, width: w, height: h });
  else {
    const explicit = options.flayed && !options.reducedGore && profile.id !== 'synthetic' && profile.id !== 'mechanical';
    const flesh = explicit ? options.kind === 'yautja' ? '#4d6337' : '#762631' : '#26332f';
    const light = explicit ? options.kind === 'yautja' ? '#7c9657' : '#b25a58' : '#48574d';
    const dark = explicit ? '#35171b' : '#15231d';
    const segment = (x1: number, y1: number, x2: number, y2: number, thickness: number, color = flesh) => {
      context.lineWidth = thickness; context.strokeStyle = color; context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
      context.lineWidth = Math.max(.6, thickness * .17); context.strokeStyle = light;
      context.beginPath(); context.moveTo(x1 - thickness * .2, y1 + 1); context.lineTo(x2 - thickness * .2, y2 - 1); context.stroke();
    };
    if (options.kind === 'beast') {
      // Unknown fauna never gets a humanoid muscle layout: a compact neutral
      // carcass silhouette remains until its own authored body is supplied.
      context.fillStyle = '#27312b'; context.strokeStyle = '#72816b'; context.lineWidth = 1;
      context.beginPath(); context.ellipse(0, h * .53, w * .5, h * .38, 0, 0, Math.PI * 2); context.fill(); context.stroke();
    } else {
      const kneeY = h * .24, hipY = h * .43, shoulderY = h * .68;
      for (const side of [-1, 1]) {
        segment(side * w * .10, 4, side * w * .23, kneeY, w * .20);
        segment(side * w * .23, kneeY, side * w * .18, hipY, w * .29);
      }
      context.fillStyle = flesh; context.strokeStyle = dark; context.lineWidth = 1;
      context.beginPath(); context.moveTo(-w * .25, hipY - 2); context.quadraticCurveTo(-w * .38, h * .57, -w * .40, shoulderY);
      context.quadraticCurveTo(0, h * .78, w * .40, shoulderY); context.quadraticCurveTo(w * .38, h * .57, w * .25, hipY - 2);
      context.closePath(); context.fill(); context.stroke();
      for (const side of [-1, 1]) {
        const elbowX = side * w * (.50 + pose.limbSway), elbowY = h * .81;
        segment(side * w * .37, shoulderY, elbowX, elbowY, w * .16);
        if (side === -1 && options.limbRemoved) continue;
        segment(elbowX, elbowY, side * w * .40 + pose.limbSway * h, h * .96, w * .12);
      }
      segment(0, h * .75, 0, h * .80, w * .20, dark);
      if (!options.skullRemoved) {
        context.fillStyle = flesh; context.beginPath(); context.ellipse(0, h * .88, w * .24, h * .10, -.03, 0, Math.PI * 2); context.fill();
        context.fillStyle = dark;
        for (const side of [-1, 1]) { context.beginPath(); context.ellipse(side * w * .08, h * .90, w * .045, h * .014, 0, 0, Math.PI * 2); context.fill(); }
      }
      if (options.kind === 'yautja' && !options.skullRemoved) {
        context.strokeStyle = '#1c2620'; context.lineWidth = 1.6;
        for (let i = -2; i <= 2; i++) { context.beginPath(); context.moveTo(i * w * .08, h * .87);
          context.quadraticCurveTo(i * w * .16, h, i * w * .18 + pose.limbSway * h, h * 1.08); context.stroke(); }
      }
      if (explicit) {
        // Fine muscle striations read at normal scale without filling the whole screen.
        context.strokeStyle = light; context.lineWidth = .65;
        for (const side of [-1, 1]) for (let line = 0; line < 4; line++) {
          context.beginPath(); context.moveTo(side * w * .05, h * (.52 + line * .043));
          context.quadraticCurveTo(side * w * .19, h * (.53 + line * .045), side * w * .31, h * (.51 + line * .044)); context.stroke();
        }
        context.strokeStyle = '#d1b3a0'; context.lineWidth = .65;
        context.beginPath(); context.moveTo(0, h * .46); context.lineTo(0, h * .72); context.stroke();
        context.fillStyle = profile.color; context.shadowColor = profile.color; context.shadowBlur = profile.glow * .5;
        for (const [x, y] of [[-.16, .56], [.20, .70], [-.10, .84]]) {
          context.beginPath(); context.ellipse(x * w, y * h, 1.3, 2.7, .18, 0, Math.PI * 2); context.fill();
        }
        context.shadowBlur = 0;
      }
    }
  }
  // Lashing always encircles the same ankles, including the hoist transition.
  if (!nativeHuman) {
    context.strokeStyle = '#a3a99b'; context.lineWidth = 1.8;
    for (const y of [2, 5]) { context.beginPath(); context.moveTo(-w * .18, y); context.lineTo(w * .18, y + 1); context.stroke(); }
  }
  }finally{context.restore();}
}

export interface FlayedHumanForearmV273 {
  id: 'left' | 'right';
  pivot: RitualPointV270;
  angle: number;
  tip: RitualPointV270;
  length: number;
  source: { left: number; top: number; width: number; height: number };
  /** Local atlas masks exclude the neck/head and overlap the elbow by 22 px. */
  clip: RitualPointV270[];
  cutout: RitualPointV270[];
}
const HUMAN_FOREARMS_V273 = [
  { id: 'left', pivot: { x: 358, y: 1200 }, tip: { x: 400, y: 1498 }, weight: 1,
    source: { left: 323, top: 1180, width: 112, height: 334 },
    outline: [[323, 1180], [410, 1180], [410, 1340], [435, 1380], [435, 1514], [323, 1514]] },
  { id: 'right', pivot: { x: 650, y: 1200 }, tip: { x: 605, y: 1514 }, weight: .86,
    source: { left: 568, top: 1180, width: 119, height: 334 },
    outline: [[600, 1180], [687, 1180], [687, 1514], [568, 1514], [568, 1380], [600, 1340]] },
] as const;
/** Fixed-length forearms from the existing human alpha sprite. Their small
 * rotation opposes the body's initial swing; no extra idle clock is sampled. */
export function describeFlayedHumanForearmsV273(height: number, limbSway: number): FlayedHumanForearmV273[] {
  if (!Number.isFinite(height) || height <= 0) return [];
  const scale = height / (1514 - 30);
  const local = (x: number, y: number): RitualPointV270 => ({ x: (x - 510) * scale, y: (y - 30) * scale });
  const sway = Number.isFinite(limbSway) ? clamp(limbSway * 3.2, -.14, .14) : 0;
  return HUMAN_FOREARMS_V273.map(arm => {
    const pivot = local(arm.pivot.x, arm.pivot.y), angle = sway * arm.weight;
    const restTip = local(arm.tip.x, arm.tip.y), dx = restTip.x - pivot.x, dy = restTip.y - pivot.y;
    return { id: arm.id, pivot, angle, tip: {
      x: pivot.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: pivot.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    }, length: Math.hypot(dx, dy), source: { ...arm.source },
    clip: arm.outline.map(([x, y]) => local(x, y)),
    cutout: arm.outline.map(([x, y]) => local(x, y === 1180 ? 1202 : y)) };
  });
}
const traceRitualPolygonV273 = (context: CanvasRenderingContext2D, points: readonly RitualPointV270[]) => {
  context.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
  context.closePath();
};

/** Same registered human body on the ground or cable. A completed anatomical
 * receipt removes only its head region. Suspended forearms rotate at their
 * measured elbows; the ground path and reduced motion retain the intact image. */
export function drawFlayedHumanBodyV270(context: CanvasRenderingContext2D, image: CanvasImageSource,
  height: number, skullRemoved = false, limbSway = 0, limbRemoved = false,removedPartIds:readonly string[]=[]): void {
  if (!Number.isFinite(height) || height <= 0) return;
  context.save();
  if (currentCanvasVision(context) === 'normal') {
    const inherited = typeof context.filter === 'string' && context.filter !== 'none' ? `${context.filter} ` : '';
    context.filter = `${inherited}brightness(1.4)`;
  }
  const scale = height / (1514 - 30);
  const forearms = Number.isFinite(limbSway) && Math.abs(limbSway) > 1e-8
    ? describeFlayedHumanForearmsV273(height, limbSway).filter(arm=>!limbRemoved||arm.id!=='left') : [];
  context.save();
  clipMissingHumanPartsV282(context,height,removedPartIds);
  if (skullRemoved || limbRemoved || forearms.length) {
    context.beginPath(); context.rect(-height, -height, height * 3, height * 3);
    if (skullRemoved) context.rect((410 - 510) * scale, (1144 - 30) * scale, 190 * scale, 195 * scale);
    if (limbRemoved) traceRitualPolygonV273(context, describeFlayedHumanForearmsV273(height, 0)[0].clip);
    for (const arm of forearms) traceRitualPolygonV273(context, arm.cutout);
    context.clip('evenodd');
  }
  context.drawImage(image, 323, 7, 364, 1507, (323 - 510) * scale, (7 - 30) * scale,
    364 * scale, 1507 * scale);
  context.restore();
  for (const arm of forearms) {
    context.save(); context.translate(arm.pivot.x, arm.pivot.y); context.rotate(arm.angle);
    context.translate(-arm.pivot.x, -arm.pivot.y);
    clipMissingHumanPartsV282(context,height,removedPartIds);
    context.beginPath(); traceRitualPolygonV273(context, arm.clip); context.clip();
    const { left, top, width, height: sourceHeight } = arm.source;
    context.drawImage(image, left, top, width, sourceHeight, (left - 510) * scale, (top - 30) * scale,
      width * scale, sourceHeight * scale);
    context.restore();
  }
  context.restore();
}

export interface TrophySpineJointV270 extends RitualPointV270 { angle: number; length: number }
export interface TrophySpineV270 { root: RitualPointV270; joints: TrophySpineJointV270[]; tip: RitualPointV270 }
/** Continuous chain with fixed lengths. Every distal slice begins exactly at
 * its parent's endpoint; the skull is a separately held rigid attachment. */
export function solveTrophySpineV270(input: { anchor: RitualPointV270; length: number; elapsed: number;
  progress?: number; facing?: -1 | 1; reducedMotion?: boolean; segments?: number; rotation?: number; floorY?:number }): TrophySpineV270 | null {
  if (!pointValid(input.anchor) || ![input.length, input.elapsed].every(Number.isFinite) || input.length <= 0 || input.elapsed < 0) return null;
  const count = clamp(Math.floor(input.segments ?? 8), 3, 12);
  const length = clamp(input.length, 6, 180) / count;
  const progress = clamp(input.progress ?? 1, 0, 1);
  const facing = input.facing === -1 ? -1 : 1;
  const bend = input.reducedMotion ? 0 : (1 - smooth((progress - .55) / .45)) * .18 + .035;
  let x = input.anchor.x, y = input.anchor.y;
  const joints: TrophySpineJointV270[] = [];
  for (let index = 0; index < count; index++) {
    const followThrough = input.reducedMotion ? 0 : Math.sin(input.elapsed * 6.2 - index * .38) * bend * (index + 1) / count;
    let angle = clamp((Number.isFinite(input.rotation) ? input.rotation! : 0) * (1 - index / count) + followThrough * facing, -.72, .72);
    // Steer continuously before contact, then keep the resting bend on one
    // stable side. Choosing the sign from a time-varying sway at contact can
    // flip the chain across the floor when that sway crosses zero. A small
    // approach angle also avoids the vertical-contact acos singularity.
    // The hand/neck anchor must itself be on or above the supplied floor.
    if (Number.isFinite(input.floorY)) {
      const clearance = (input.floorY! - y) / length;
      const approach = smooth(2 - clearance);
      angle += (facing * .18 - angle) * approach;
      if (y + Math.cos(angle) * length > input.floorY!) {
        angle = Math.acos(clamp(clearance, -1, 1)) * facing;
      }
    }
    joints.push({ x, y, angle, length });
    x -= Math.sin(angle) * length; y += Math.cos(angle) * length;
  }
  return { root: { ...input.anchor }, joints, tip: { x, y } };
}
export interface TrophyRigImagesV270 { skull: CanvasImageSource | null; spine: CanvasImageSource | null }
export const HUMAN_SKULL_ART_V270 = Object.freeze({
  source: { left: 250, top: 96, width: 746, height: 1060 },
  neckSource: { x: 642, y: 1114 },
});
/** Uses the two genuine existing registered sprite layers; source rectangles
 * are their inspected alpha bounds (256×384 sheets), not invented new assets. */
export function drawArticulatedTrophyV270(context: CanvasRenderingContext2D, images: TrophyRigImagesV270,
  input: { anchor: RitualPointV270; size: number; elapsed: number; progress: number; facing: -1 | 1;
    rotation?: number; reducedMotion?: boolean; reducedGore?: boolean; partId?: string; floorY?:number;
    /** Exact named head alpha bounds, when a real human skull is available. */
    skullSource?: { left: number; top: number; width: number; height: number };
    neckSource?: RitualPointV270 }): boolean {
  if (!images.skull || input.partId === 'mask' || input.partId === 'insignia' || !pointValid(input.anchor) ||
    !Number.isFinite(input.size) || input.size <= 0) return false;
  const source = input.skullSource ?? { left: 47, top: 237, width: 76, height: 60 };
  if (![source.left, source.top, source.width, source.height].every(Number.isFinite) ||
    source.left < 0 || source.top < 0 || source.width <= 0 || source.height <= 0) return false;
  const size = clamp(input.size, 12, 180), headHeight = size * .34, headWidth = headHeight * source.width / source.height;
  const neck = input.neckSource ?? (input.skullSource
    ? { x: source.left + source.width * .5, y: source.top + source.height * .94 }
    : { x: 66, y: 272 });
  if (!pointValid(neck)) return false;
  const angle = Number.isFinite(input.rotation) ? input.rotation! : 0;
  context.save();
  if (input.partId !== 'skull' && images.spine) {
    // The skull stays rigid in the grip; its registered neck is transformed
    // into the caller's world space before solving the hanging chain. Solving
    // inside the skull transform would rotate gravity with the wrist and apply
    // the facing twice, leaving both facings with the same lateral sway.
    const neckX = input.facing * (-headWidth / 2 + (neck.x - source.left) / source.width * headWidth);
    const neckY = -headHeight * .72 + (neck.y - source.top) / source.height * headHeight;
    const spine = solveTrophySpineV270({ anchor: {
      x: input.anchor.x + Math.cos(angle) * neckX - Math.sin(angle) * neckY,
      y: input.anchor.y + Math.sin(angle) * neckX + Math.cos(angle) * neckY },
      length: size * .66, elapsed: input.elapsed, progress: input.progress, facing: input.facing,
      rotation: angle, reducedMotion: input.reducedMotion, floorY:input.floorY });
    if (spine) {
      const sliceHeight = 115 / spine.joints.length;
      for (const [index, joint] of spine.joints.entries()) {
        context.save(); context.translate(joint.x, joint.y); context.rotate(joint.angle); context.scale(input.facing, 1);
        const width = 42 / 115 * size * .66;
        context.drawImage(images.spine, 65, 210 + index * sliceHeight, 42, sliceHeight,
          -width / 2, -.3, width, joint.length + .6); context.restore();
      }
    }
  }
  // Skull neck covers the first vertebral attachment, so no gap opens under motion.
  context.translate(input.anchor.x, input.anchor.y); context.rotate(angle); context.scale(input.facing, 1);
  context.drawImage(images.skull, source.left, source.top, source.width, source.height,
    -headWidth / 2, -headHeight * .72, headWidth, headHeight);
  context.restore();
  return true;
}

/** The inspected Cryostalker source really contains a skull and a long spine.
 * Hydra is three joined skulls, and Leviathan is a single bony fan: their
 * catalogue labels alone do not authorize inventing a human vertebral chain. */
export const CAMPAIGN_TROPHY_RIGS_V270 = Object.freeze({
  'trophy-cryostalker': {
    bounds: [66, 141, 1632, 849] as const,
    splitX: 570,
    joints: [[570, 430], [710, 405], [850, 430], [990, 480], [1130, 555],
      [1270, 605], [1410, 635], [1540, 645], [1633, 650]] as readonly (readonly [number, number])[],
  },
});
/** The head and all eight spine slices retain the exact named trophy texture.
 * At reduced motion the source is reconstructed with its original silhouette.
 * Attachment points are measured artistic registrations, not gameplay bones. */
export function drawRiggedCampaignTrophyV270(context: CanvasRenderingContext2D, image: CanvasImageSource,
  definitionId: string, input: { anchor: RitualPointV270; size: number; elapsed: number; progress: number;
    facing: -1 | 1; rotation?: number; reducedMotion?: boolean }): boolean {
  if (definitionId !== 'trophy-cryostalker' || !pointValid(input.anchor) ||
    ![input.size, input.elapsed, input.progress].every(Number.isFinite) || input.size <= 0) return false;
  const rig = CAMPAIGN_TROPHY_RIGS_V270[definitionId];
  const [left, top, right, bottom] = rig.bounds;
  const fullWidth = right - left + 1, fullHeight = bottom - top + 1;
  const scale = input.size / Math.max(fullWidth, fullHeight);
  const progress = clamp(input.progress, 0, 1);
  context.save(); context.translate(input.anchor.x, input.anchor.y);
  context.rotate(Number.isFinite(input.rotation) ? input.rotation! : 0); context.scale(input.facing * scale, scale);
  context.translate(-left - fullWidth * .5, -top - fullHeight * .58);
  context.drawImage(image, left, top, rig.splitX - left, fullHeight, left, top, rig.splitX - left, fullHeight);
  context.translate(rig.joints[0][0], rig.joints[0][1]);
  for (let index = 0; index < rig.joints.length - 1; index++) {
    const [x, y] = rig.joints[index], [nextX, nextY] = rig.joints[index + 1];
    const rotation = input.reducedMotion ? 0 :
      Math.sin(input.elapsed * 5.2 - index * .43) * (.022 + (1 - smooth(progress)) * .026);
    context.rotate(rotation);
    context.drawImage(image, x, top, nextX - x, fullHeight, 0, top - y, nextX - x + .65, fullHeight);
    context.translate(nextX - x, nextY - y);
  }
  context.restore();
  return true;
}
