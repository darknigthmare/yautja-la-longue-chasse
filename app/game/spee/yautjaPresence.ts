import * as T from 'three';
import {bend, poses, type Pose} from './ExoBannedView';
import {lifted, maskAt, moodOf, roar, unmask} from './yautjaHunter';
import {pull} from './yautjaHoses';
import {linger, stepLength, stride} from './yautjaGait';
import {handTo} from './yautjaReach';
import type {PostureId} from './exoPresence';

const {lerp, smoothstep, damp} = T.MathUtils, {sin, PI} = Math;
const REST = poses.rest, pose = (p: Partial<Pose>): Pose => ({...REST, ...p});
const keys = Object.keys(REST) as (keyof Pose)[];
export const mix = (a: Pose, b: Pose, k: number): Pose => Object.fromEntries(keys.map(n => [n, lerp(a[n], b[n], k)])) as Pose;
/** Moments of a gesture: seconds, then the whole body. Between two of them the weight eases. */
type Key = [at: number, pose: Pose];
const crouch = pose({lean: -.62, head: .34, rx: .95, ry: -.1, rz: .3, re: .75, lx: .55, ly: .1, lz: -.5, le: .25, hr: 1.62, kr: -1.95, hl: 1.05, kl: -2.1});
const low = pose({lean: -.38, head: .2, rx: .55, ry: -.3, rz: .95, re: .75, lx: .55, ly: .3, lz: -.95, le: .75, hr: .55, kr: -.8, hl: -.12, kl: -.72});
const wide = pose({lean: .2, head: .42, rx: .42, ry: -.35, rz: 1.12, re: .62, lx: .42, ly: .35, lz: -1.12, le: .62, hr: -.12, kr: -.2, hl: .24, kl: -.26});
const high = pose({lean: .1, twist: -.12, head: .36, rx: 2.82, ry: 0, rz: .12, re: .08, lx: .12, lz: -.42, le: .4, hr: -.12, kr: -.1, hl: .22, kl: -.18});
const chest = pose({lean: -.02, rx: .92, ry: -.95, rz: .05, re: 1.72, lx: .02, lz: -.22, le: .2});
export const gestures: Record<PostureId, readonly Key[]> = {
  roar: [[0, REST], [.34, {...low, lean: -.52, head: -.1}], [.78, wide], [2.15, {...wide, lean: .24, head: .5, rz: 1.2, lz: -1.2}], [2.9, REST]],
  raise: [[0, REST], [.4, pose({lean: -.12, rx: .7, re: 1.2, lz: -.35, le: .4})], [1.05, high], [2.7, {...high, lean: .13, head: .44}], [3.4, REST]],
  blades: [[0, REST], [.3, pose({lean: -.18, rx: 1.1, ry: -.8, rz: 0, re: 1.7, lx: 1.1, ly: .8, lz: 0, le: 1.7, hr: .1, kr: -.35, hl: .3, kl: -.4})], [.72, low], [1.9, {...low, lean: -.44}], [2.4, REST]],
  tilt: [[0, REST], [.5, pose({lean: -.2, twist: -.1, head: .02, rx: .12, re: .4, lx: .06, le: .35, hl: .22, kl: -.24})], [2.05, pose({lean: -.24, twist: .1, head: .04, rx: .12, re: .42, lx: .06, le: .35, hl: .22, kl: -.24})], [2.6, REST]],
  laugh: [[0, REST], [.5, pose({lean: .02, head: .12, rx: .1, rz: .34, re: .5, lx: .1, lz: -.34, le: .5})], [3.1, pose({lean: .12, head: .34, rx: .12, rz: .48, re: .62, lx: .12, lz: -.48, le: .62})], [3.6, REST]],
  salute: [[0, REST], [.55, chest], [1.1, {...chest, lean: -.2, head: -.42}], [2.0, {...chest, lean: -.2, head: -.42}], [2.8, REST]],
  perch: [[0, REST], [.6, crouch]],
};
export function gestureAt(id: PostureId, t: number): Pose {
  const list = gestures[id]; let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [a, from] = list[i], [b, to] = list[i + 1]; return mix(from, to, smoothstep(t, a, b));
}

export type PresenceInput = {dt: number; time: number; pace: number; stealth: boolean; /** Something else owns the arms or the legs. */ busy: boolean; posture?: {id: PostureId; t: number}; /** Share of the way to a bare face, and the direction of travel. */ off: number; leaving?: boolean; wary: boolean};
/** One body between two gestures. */
export class Presence {
  private phase = 0; private go = 0; private hide = 0; private still = 0; private k = 0; private last?: PostureId; private cry = ''; private off = 0; private spot = new T.Vector3(); private edge = new T.Vector3();
  constructor(private readonly body: T.Group) { body.userData.present = true; }
  /** Called once the usual walk is laid down, before weapons take the arms. */
  walk(i: PresenceInput) {
    const trunk = this.body.children[0], moving = i.pace > .3;
    this.go = damp(this.go, Number(moving), 9, i.dt); this.hide = damp(this.hide, Number(i.stealth && i.pace < 5), 4, i.dt); this.still = damp(this.still, Number(!moving && !i.busy && !i.wary && !i.posture), moving ? 12 : 1.6, i.dt);
    this.phase = (this.phase + i.dt * PI * i.pace / stepLength(i.pace)) % (2 * PI);
    trunk.position.x = trunk.rotation.z = 0; trunk.getObjectByName('planet-neck')!.rotation.set(0, 0, 0);
    for (const s of [1, -1]) { trunk.getObjectByName('hip' + s)!.rotation.z = 0; }
    if (this.go > .01) stride(trunk, this.phase, i.pace, this.go, this.hide, i.time);
    else if (this.hide > .01) bend(trunk, mix(REST, pose({lean: -.34, head: .1, rx: .5, rz: .34, re: .85, lx: .5, lz: -.34, le: .85, hr: .5, kr: -.75, hl: .1, kl: -.55}), this.hide), 0, i.time);
    if (this.still > .01) linger(trunk, i.time, this.still);
    moodOf(this.body, i.wary ? 'alert' : 'calm');
  }
  /** A posture owns the whole body. */
  act(i: PresenceInput) {
    const trunk = this.body.children[0], p = i.posture; this.k = damp(this.k, Number(!!p), p ? 16 : 7, i.dt); if (p) this.last = p.id;
    if (this.k > .01 && this.last) {
      const t = p ? p.t : 99, goal = p ? gestureAt(p.id, t) : REST; bend(trunk, goal, 0, i.time);
      const neck = trunk.getObjectByName('planet-neck')!;
      if (p?.id === 'tilt') neck.rotation.z = .42 * sin(smoothstep(t, .35, .8) * PI / 2) * (t < 1.35 ? 1 : lerp(1, -.75, smoothstep(t, 1.35, 1.75))) * (1 - smoothstep(t, 2.1, 2.6));
      if (p?.id === 'salute') handTo(trunk, 1, this.edge.set(-.06, .52, -.2), smoothstep(t, .2, .6) * (1 - smoothstep(t, 2.1, 2.7)));
      if (p?.id === 'laugh') { const h = smoothstep(t, .4, .8) * (1 - smoothstep(t, 3, 3.5)); trunk.rotation.x += h * .035 * sin(t * 19); neck.rotation.x += h * .06 * sin(t * 19 + 1); }
      if (p?.id === 'roar') { const h = smoothstep(t, .7, .95) * (1 - smoothstep(t, 2, 2.5)); trunk.rotation.z += h * .012 * sin(t * 47); neck.rotation.z += h * .05 * sin(t * 31); }
      const mark = p ? p.id : ''; if (mark !== this.cry && (mark === 'roar' || mark === 'laugh') && t > .5) { this.cry = mark; roar(this.body, mark === 'roar' ? 1.9 : 2.6, mark === 'laugh' ? .45 : 1); } if (!mark) this.cry = '';
    }
  }
  /** Taking the mask off or putting it back: the last word on both arms. */
  mask(i: PresenceInput) {
    const trunk = this.body.children[0];
    if (i.off <= 0 && !i.leaving && !this.off) return;
    this.off = i.off; unmask(this.body, i.off);
    // The left hand takes the two hoses off, one after the other.
    const neck = trunk.getObjectByName('planet-neck')!, plate = lifted(i.off), tug = trunk.getObjectByName('mask-hoses') ? pull(i.off, this.spot) : 0;
    if (tug > .01) { this.edge.copy(this.spot).applyQuaternion(neck.quaternion).add(neck.position); handTo(trunk, -1, this.edge, tug); }
    // Both hands to the edges of the mask, then the right one alone lays it at the belt.
    const near = smoothstep(i.off, .2, .32), reach = near * (1 - smoothstep(plate, .93, 1)); if (reach < .01) return;
    maskAt(this.body, this.spot); const {x, y, z} = this.spot, pair = 1 - smoothstep(plate, .3, .5);
    handTo(trunk, 1, this.edge.set(x + .085, y - .02, z + .01), reach); if (pair > .01 && tug < .5) handTo(trunk, -1, this.edge.set(x - .085, y - .02, z + .01), reach * pair * (1 - tug));
  }
}
