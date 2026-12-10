import { nurseryClipFrame, type NurseryActorAtlas, type NurseryArtFrame } from '../nurseryRendering';
import type { ChildhoodCommandV3, ChildhoodSceneV3, ChildhoodViewV3 } from './childhoodChaptersV3';

export type ChildhoodGestureKindV4 = 'observe' | 'signal' | 'take' | 'secure' | 'deliver' | 'rest' | 'report';
export interface ChildhoodGestureV4 {
  kind: ChildhoodGestureKindV4;
  sceneId: string;
  task: number;
  age: number;
  duration: number;
  partnerReceived: boolean;
  carryingBefore: boolean;
  carryingAfter: boolean;
}
const durations: Record<ChildhoodGestureKindV4, number> = {
  observe: 48, signal: 60, take: 38, secure: 54, deliver: 38, rest: 66, report: 48,
};

/** Called only AFTER the campaign writer accepts a command. Playback is local
 * presentation: it never changes the V3 journal or supplies missing evidence. */
export function childhoodGestureForCommandV4(scene: ChildhoodSceneV3, before: ChildhoodViewV3,
  after: ChildhoodViewV3, command: ChildhoodCommandV3): ChildhoodGestureV4 | null {
  const objective = scene.tasks[before.task];
  const kind: ChildhoodGestureKindV4 | null = command === 'prepare-route' ? 'secure' : command === 'observe' ? 'observe' : command === 'signal' ? 'signal'
    : command === 'wait' ? 'rest' : command === 'report' ? 'report'
      : command === 'act' && objective?.kind === 'take' ? 'take'
        : command === 'act' && objective?.kind === 'secure' ? 'secure'
          : command === 'act' && objective?.kind === 'deliver' ? 'deliver'
            : command === 'act' && objective?.kind === 'inspect' ? 'observe' : null;
  if (!kind || before.chapter !== after.chapter) return null;
  return { kind, sceneId: scene.id, task: before.task, age: 0, duration: durations[kind],
    partnerReceived: command === 'signal' && before.allyX !== null && (after.allyX !== before.allyX || after.fieldV5?.allyLane !== before.fieldV5?.allyLane),
    carryingBefore: before.carrying, carryingAfter: after.carrying };
}
export function advanceChildhoodGestureV4(gesture: ChildhoodGestureV4 | null, deltaTicks: number,
  paused: boolean, atAppui: boolean): ChildhoodGestureV4 | null {
  if (!gesture || paused || !atAppui || !Number.isFinite(deltaTicks) || deltaTicks <= 0) return gesture;
  const age = gesture.age + Math.min(3, deltaTicks);
  return age >= gesture.duration ? null : { ...gesture, age };
}
/** The recipient answers before taking the next step. Save authority remains
 * unchanged; only the interpolation waits for that visible acknowledgment. */
export function childhoodPartnerMayMoveV4(gesture: ChildhoodGestureV4 | null, reducedMotion: boolean): boolean {
  return reducedMotion || !gesture?.partnerReceived || gesture.age >= 28;
}

export function childhoodActorFrameV4(atlas: NurseryActorAtlas, gesture: ChildhoodGestureV4 | null,
  walking: boolean, tick: number, reducedMotion: boolean, carrying: boolean, recipient = false): NurseryArtFrame {
  if (recipient) {
    if (gesture?.partnerReceived && (reducedMotion || gesture.age >= 14 && gesture.age < 28)) return atlas.clips.ready.frames[1];
    return nurseryClipFrame(atlas.clips[walking && !reducedMotion ? 'walk' : 'idle'], reducedMotion ? 0 : tick);
  }
  if (walking && !reducedMotion) return nurseryClipFrame(atlas.clips.walk, tick);
  if (gesture) {
    const part = gesture.age / gesture.duration;
    if (gesture.kind === 'signal') return atlas.clips.ready.frames[reducedMotion || part >= .2 && part < .83 ? 1 : 0];
    // These are actual reviewed atlas cells: the first KO cell is kneeling,
    // never the lying-down cell. No injury or death state is entered.
    if (gesture.kind === 'observe' || gesture.kind === 'secure') return atlas.clips.ko.frames[0];
    if (gesture.kind === 'take') return atlas.clips[!reducedMotion && part < .35 ? 'ko' : 'throw'].frames[0];
    if (gesture.kind === 'deliver') return atlas.clips[!reducedMotion && part < .35 ? 'throw' : 'ko'].frames[0];
    if (gesture.kind === 'rest' && gesture.carryingAfter) return atlas.clips.ko.frames[0];
    if (gesture.kind === 'report') return atlas.clips.throw.frames[0];
  }
  // The open-handed source cell supports the prop at rest. Walking retains
  // the authored locomotion, using its measured hand anchor on every drawing.
  return carrying ? atlas.clips.throw.frames[0] : nurseryClipFrame(atlas.clips.idle, reducedMotion ? 0 : tick);
}

export function childhoodCargoPositionV4(gesture: ChildhoodGestureV4 | null, carrying: boolean,
  hand: { x: number; y: number }, ground: { x: number; y: number }, reducedMotion: boolean): { x: number; y: number } | null {
  if (!carrying && !(gesture?.kind === 'deliver' && gesture.carryingBefore)) return null;
  let lift = 1;
  if (gesture && !reducedMotion) {
    const t = Math.max(0, Math.min(1, gesture.age / gesture.duration));
    if (gesture.kind === 'take') lift = Math.min(1, t / .7);
    else if (gesture.kind === 'deliver') lift = 1 - Math.min(1, t / .7);
    else if (gesture.kind === 'rest') lift = t < .2 ? 1 - t / .2 : t > .75 ? (t - .75) / .25 : 0;
  } else if (gesture?.kind === 'deliver') lift = 0;
  else if (gesture?.kind === 'rest') lift = 0;
  const eased = lift * lift * (3 - 2 * lift);
  return { x: ground.x + (hand.x - ground.x) * eased, y: ground.y + (hand.y - ground.y) * eased };
}
