import { HYDRA_HEADS, hydraHeadForAttack, type HydraHead, type HydraVitals } from './hydraHeads';

export const ADULT_HYDRA_ATLAS = '/game/bosses/v213/hydre-adulte.webp';
export type HydraMotion = 'veille' | 'nage' | 'emergence' | 'jaillissement' | 'balayage' | 'jet' | 'maree' | 'recul' | 'mort';
type TriggeredMotion = 'emergence' | 'jaillissement' | 'balayage' | 'jet' | 'maree';
export interface HydraMotionEvent { kind: TriggeredMotion; at: number }
export interface HydraSurfaceEvent { kind: 'emergence' | 'maree'; at: number }
export interface HydraActor {
  x: number; y: number; width: number; height: number; facing: -1 | 1;
  alive: boolean; velocityX: number; pendingAttackId: string | null; telegraph: number;
  hitFlash: number; hitStunSeconds: number; hydraHeads?: HydraVitals; hydraMotion?: HydraMotionEvent;
  hydraSurface?: HydraSurfaceEvent; hydraHitHead?: HydraHead;
}
export interface HydraCue { motion: HydraMotion; progress: number; winding: boolean }

const releaseSeconds: Record<TriggeredMotion, number> = { emergence: .85, jaillissement: .46, balayage: .47, jet: .34, maree: .8 };
const attackMotionByHead = { morsure: 'jaillissement', feinte: 'balayage', bile: 'jet' } as const;
export function hydraAttackMotion(id: string, elapsed: number): HydraMotionEvent | undefined {
  const head = hydraHeadForAttack(id);
  return head ? { kind: attackMotionByHead[head], at: elapsed } : undefined;
}
const unit = (value: number) => Math.max(0, Math.min(1, value));

export function adultHydraCue(actor: HydraActor, elapsed: number, windupSeconds: number, defeatedAt: number | null): HydraCue {
  if (!actor.alive) return { motion: 'mort', progress: defeatedAt === null ? 1 : unit((elapsed - defeatedAt) / .72), winding: false };
  const head = hydraHeadForAttack(actor.pendingAttackId);
  if (head && (!actor.hydraHeads || actor.hydraHeads[head] > 0) && actor.telegraph > 0) {
    return { motion: attackMotionByHead[head], progress: unit(1 - actor.telegraph / Math.max(.001, windupSeconds)), winding: true };
  }
  if (actor.hitFlash > 0 || actor.hitStunSeconds > 0) {
    return { motion: 'recul', progress: unit(Math.max(actor.hitFlash / .12, actor.hitStunSeconds)), winding: false };
  }
  for (const event of [actor.hydraMotion, actor.hydraSurface]) {
    if (!event || !Object.hasOwn(releaseSeconds, event.kind)) continue;
    const releasedHead = HYDRA_HEADS.find(head => attackMotionByHead[head] === event.kind);
    if (releasedHead && actor.hydraHeads?.[releasedHead] === 0) continue;
    const age = elapsed - event.at;
    if (age >= 0 && age < releaseSeconds[event.kind]) {
      return { motion: event.kind, progress: age / releaseSeconds[event.kind], winding: false };
    }
  }
  return { motion: Math.abs(actor.velocityX) > 18 ? 'nage' : 'veille', progress: elapsed, winding: false };
}

interface Joint { x: number; y: number; angle: number; scaleX: number; scaleY: number }
const joint = (x: number, y: number): Joint => ({ x, y, angle: 0, scaleX: 1, scaleY: 1 });
function poseFor(cue: HydraCue, elapsed: number, reducedMotion: boolean, actor: HydraActor) {
  const body = joint(300, 386), tail = joint(443, 309);
  const heads: Record<HydraHead, Joint> = { morsure: joint(242, 275), feinte: joint(298, 285), bile: joint(368, 271) };
  const ambientMotion = !reducedMotion && cue.motion !== 'jet' && cue.motion !== 'mort';
  const clock = ambientMotion ? elapsed : 0;
  for (const [i, head] of HYDRA_HEADS.entries()) {
    heads[head].angle = Math.sin(clock * (1.35 + i * .21) + i * 2.1) * (ambientMotion ? .025 : 0);
  }
  body.scaleY += Math.sin(clock * 1.8) * .008;
  tail.angle = Math.sin(clock * 1.66) * .025;
  const p = cue.progress;
  const thrust = cue.winding ? -(.16 + .70 * p) : Math.cos(p * Math.PI / 2) ** 2;
  const struckHead = actor.hydraHitHead ?? actor.hydraHeads?.target;
  switch (cue.motion) {
    case 'nage': {
      const stride = Math.sin(clock * 6);
      body.angle = stride * .024;
      body.scaleY -= .065 + .023 * Math.cos(clock * 12);
      tail.angle += stride * .16;
      heads.feinte.angle += stride * .07;
      heads.bile.angle -= stride * .09;
      break;
    }
    case 'jaillissement':
      body.angle -= thrust * .12;
      heads.morsure.angle -= thrust * .32;
      heads.morsure.scaleY += thrust * .16;
      heads.feinte.angle += thrust * .08;
      tail.angle -= thrust * .16;
      break;
    case 'balayage':
      heads.feinte.angle -= thrust * .32;
      heads.morsure.angle += thrust * .11;
      body.angle += thrust * .075;
      tail.angle -= thrust * .85;
      tail.scaleX += thrust * .22;
      break;
    case 'jet':
      heads.bile.angle -= thrust * .42;
      heads.bile.scaleX -= thrust * .11;
      heads.bile.scaleY += thrust * .11;
      body.angle -= thrust * .03;
      break;
    case 'recul':
      body.angle += p * .07;
      if (struckHead) heads[struckHead].angle += p * (struckHead === 'morsure' ? -.24 : .24);
      tail.angle += p * .11;
      break;
    case 'mort': {
      const fall = p * p * (3 - 2 * p);
      body.angle += fall * .09;
      body.scaleY -= fall * .46;
      tail.angle += fall * .32;
      break;
    }
  }
  // The phase surge and first surfacing are body actions. They can coincide
  // with a mouth winding up or releasing its attack in the same engine tick.
  const surface = actor.hydraSurface;
  const surfaceAge = surface ? elapsed - surface.at : -1;
  const visibleSurface = actor.alive && surface && surfaceAge >= 0 && surfaceAge < releaseSeconds[surface.kind];
  const surfaceMotion = visibleSurface ? surface.kind : cue.motion;
  const surfaceP = visibleSurface ? surfaceAge / releaseSeconds[surface.kind] : p;
  if (surfaceMotion === 'emergence') {
    const under = (1 - surfaceP) ** 2;
    body.scaleY -= under * .54;
    heads.morsure.angle -= under * .30;
    heads.bile.angle += under * .32;
    tail.angle += under * .3;
  } else if (surfaceMotion === 'maree') {
    const wave = Math.sin(Math.PI * surfaceP);
    body.scaleY -= wave * .17;
    heads.morsure.angle -= wave * .27;
    heads.feinte.scaleY += wave * .16;
    heads.bile.angle += wave * .23;
    tail.angle -= wave * .43;
  }
  return { body, tail, heads };
}

const scaleFor = (actor: HydraActor) => Math.min(actor.width * 1.15 / 545, actor.height / 380);
function transformJoint(context: CanvasRenderingContext2D, j: Joint) {
  context.translate(j.x, j.y);
  context.rotate(j.angle);
  context.scale(j.scaleX, j.scaleY);
  context.translate(-j.x, -j.y);
}
function jointPoint(j: Joint, x: number, y: number) {
  const dx = (x-j.x)*j.scaleX, dy = (y-j.y)*j.scaleY;
  return { x: j.x + dx*Math.cos(j.angle) - dy*Math.sin(j.angle), y: j.y + dx*Math.sin(j.angle) + dy*Math.cos(j.angle) };
}
/** The artwork faces left. Source (411, 134) is the lip immediately above the bile strand. */
export function adultHydraBileOrigin(actor: HydraActor, elapsed: number) {
  const pose = poseFor({ motion: 'jet', progress: 0, winding: false }, elapsed, false, actor);
  const lip = jointPoint(pose.heads.bile, 411, 134);
  const point = jointPoint(pose.body, lip.x, lip.y);
  const scale = scaleFor(actor);
  return { x: actor.x + actor.width / 2 - actor.facing * (point.x - 300) * scale, y: actor.y + actor.height + (point.y - 386) * scale };
}

/** Follow the same authored neck joint and body transform as the rendered atlas.
 * Local VFX attach above the selected joint; absent heads have no attachment. */
export function adultHydraBurnAttachmentV276(actor: HydraActor, head: HydraHead,
  elapsed: number, cue: HydraCue, reducedMotion: boolean) {
  if (!actor.alive || !actor.hydraHeads || !(actor.hydraHeads[head] > 0)) return null;
  const pose = poseFor(cue, elapsed, reducedMotion, actor), joint = pose.heads[head];
  const neck = jointPoint(joint, joint.x, joint.y - 42);
  const point = jointPoint(pose.body, neck.x, neck.y), scale = scaleFor(actor);
  const width = 70 * scale, height = 88 * scale;
  const centerX = actor.x + actor.width / 2 - actor.facing * (point.x - 300) * scale;
  const centerY = actor.y + actor.height + (point.y - 386) * scale;
  return { x: centerX - width / 2, y: centerY - height * .76, width, height };
}

export function drawAdultHydra(context: CanvasRenderingContext2D, atlas: HTMLImageElement, actor: HydraActor,
  elapsed: number, cue: HydraCue, alpha: number, reducedMotion: boolean) {
  const pose = poseFor(cue, elapsed, reducedMotion, actor);
  const layer = (cell: number, j?: Joint) => {
    context.save();
    if (j) transformJoint(context, j);
    context.drawImage(atlas, cell % 3 * 600, Math.floor(cell / 3) * 400, 600, 400, 0, 0, 600, 400);
    context.restore();
  };
  const scale = scaleFor(actor);
  context.save();
  context.globalAlpha *= alpha;
  context.translate(actor.x + actor.width / 2, actor.y + actor.height);
  context.scale(-actor.facing * scale, scale);
  context.translate(-300, -386);
  transformJoint(context, pose.body);
  layer(0, pose.tail);
  layer(1);
  const cells = { feinte: 2, morsure: 3, bile: 4 } as const;
  for (const head of ['feinte', 'morsure', 'bile'] as const) {
    if (actor.alive && (!actor.hydraHeads || actor.hydraHeads[head] > 0)) layer(cells[head], pose.heads[head]);
  }
  layer(5);
  context.restore();
}
