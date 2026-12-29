import * as T from 'three';
import {glare, stir, veilOf} from './yautjaHunter';
import {linger, stride} from './yautjaGait';
import {hunterLook} from './yautjaRoster';
const {sin,cos}=Math;
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
/** `pace` in metres per second gives a body of flesh the walk of a hunter; without it the plain one. A body with its own `Presence` walks by it. */
export function animateHunter(group: T.Group, time: number, moving: boolean, cloaked: boolean, pace?: number) {
  const phase = time * 10, step = moving ? sin(phase) : 0;
  const body = group.children[0], flesh = !!group.userData.live, arms = flesh ? .21 : .124;
  stir(group, time, moving);
  // Keep the planted boot level, with the pelvis supported by the straight leg.
  body.position.y = .075 + .89*cos(.49*step);
  body.rotation.y = .075 * step;
  body.rotation.x = moving ? -.09 : -.02 + .014*sin(3*time);
  for (const s of [-1, 1]) {
    const bend = moving ? .8 * Math.max(0, s*cos(phase)) : 0;
    body.getObjectByName('hip' + s)!.rotation.set(s*.49*step + bend*.5 - body.rotation.x, 0, 0);
    body.getObjectByName('knee' + s)!.rotation.x = -bend;
    body.getObjectByName('ankle' + s)!.rotation.x = -s*.49*step + bend*.5;
    body.getObjectByName('shoulder' + s)!.rotation.set(-.52*s*step, 0, s*arms);
    body.getObjectByName('elbow' + s)!.rotation.x = moving ? flesh ? .5 - .2*s*step : .55 : .22;
  }
  if (flesh) {
    if (pace !== undefined && !group.userData.present) {
      body.position.x = body.rotation.z = 0; body.getObjectByName('planet-neck')!.rotation.set(0, 0, 0);
      if (moving) stride(body, phase, pace, 1, 0, time); else linger(body, time, 1, group.id % 17);
    }
    // Light goes around a hunter; the eyes catch it as it turns.
    const look = hunterLook(group.userData.look), was = group.userData.cloaked, dt = T.MathUtils.clamp(time - (group.userData.veiledAt ?? time), 0, .1);
    group.userData.veiledAt = time; group.userData.cloaked = cloaked;
    if (was !== undefined && was !== cloaked) glare(group);
    veilOf(group).update(Number(cloaked), was === undefined ? 9 : dt, time, look.veil ?? 'liquid', 1.1, !!calm?.matches);
    return;
  }
  if (group.userData.cloaked !== cloaked) {
    group.userData.cloaked = cloaked;
    body.traverse(part => {
      if (!(part instanceof T.Mesh)) return;
      const m = part.material;
      m.transparent = cloaked;
      m.opacity = cloaked ? .16 : 1;
      m.depthWrite = !cloaked;
      m.needsUpdate = true;
    });
  }
}
