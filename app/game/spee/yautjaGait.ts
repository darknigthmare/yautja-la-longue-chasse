import * as T from 'three';

const {lerp, smoothstep, clamp} = T.MathUtils, {sin, cos, max, min} = Math;
/** Where a foot would slide, it turns: the step is as long as the leg and the pace allow. */
const LEG = .89;
export const stepLength = (pace: number) => .62 + .19 * min(9, pace);
/** The walk of a hunter: long from the hip, shoulders against the pelvis, a head that stays level. Hidden, the knees
 * stay bent and the hands open. `phase` advances by π at each step. */
export function stride(trunk: T.Object3D, phase: number, pace: number, k: number, stealth: number, time: number) {
  const run = smoothstep(pace, 4.4, 7), s = sin(phase), part = (n: string) => trunk.getObjectByName(n)!;
  const reach = min(.78, stepLength(pace) / (2 * LEG)) * (1 - .12 * stealth), sink = .16 + .3 * stealth + .16 * run, lean = -(.12 + .26 * run + .3 * stealth);
  let highest = 0; const legs: [string, number, number][] = [];
  for (const side of [1, -1]) {
    // Falls from the heel to the claw while it carries, folds while it swings.
    const c = side * cos(phase), swing = max(0, c), a = side * s * reach, lift = swing ** 1.4 * (.62 + .75 * run), knee = -(sink + lift), hip = a + sink * .5 + lift * .52 - .04;
    legs.push([String(side), hip, knee]); highest = max(highest, .45 * cos(hip) + .44 * cos(hip + knee) + .075);
  }
  const at = lerp(trunk.position.y, highest + run * .035 * (1 - cos(2 * phase)) * .5, k); trunk.position.y = at;
  const set = (o: T.Object3D, x: number, y: number, z: number) => o.rotation.set(lerp(o.rotation.x, x, k), lerp(o.rotation.y, y, k), lerp(o.rotation.z, z, k));
  const twist = .15 * s * (1 - .3 * stealth), roll = .045 * cos(phase) * (1 - .4 * run); set(trunk, lean + .025 * cos(2 * phase), twist, roll);
  for (const [side, hip, knee] of legs) { set(part('hip' + side), hip - lean, -twist, -roll); part('knee' + side).rotation.x = lerp(part('knee' + side).rotation.x, knee, k); part('ankle' + side).rotation.x = lerp(part('ankle' + side).rotation.x, clamp(-(hip + knee) * .82, -.9, .9), k); }
  for (const side of [1, -1]) {
    const swing = -side * s, open = .3 + .1 * run + .16 * stealth;
    set(part('shoulder' + side), .1 + swing * (.36 + .4 * run) * (1 - .55 * stealth) + .5 * stealth, 0, side * open); part('elbow' + side).rotation.x = lerp(part('elbow' + side).rotation.x, .42 + .62 * run + .5 * stealth + .16 * swing, k);
  }
  // The gaze does not follow the shoulders.
  set(part('planet-neck'), -lean * .78 - .02 * cos(2 * phase), -twist * 1.15 + stealth * .3 * sin(time * .55), -roll);
}
/** At rest: the weight goes from one leg to the other, the head listens, tilts, comes back. Never on a beat. */
export function linger(trunk: T.Object3D, time: number, k: number, seed = 0) {
  const part = (n: string) => trunk.getObjectByName(n)!, slow = sin(time * .31 + seed), side = smoothstep(slow, -.35, .35) * 2 - 1, breath = sin(time * 1.6 + seed);
  const hold = (n: number) => { const t = time * .23 + n, i = Math.floor(t), r = (v: number) => { const x = sin((v + seed) * 127.1 + n * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }; return lerp(r(i), r(i + 1), smoothstep(t - i, .1, .32)); };
  trunk.rotation.x += k * .012 * breath; trunk.rotation.z += k * .035 * side; trunk.position.x = k * .035 * side;
  for (const s of [1, -1]) {
    const eased = max(0, -side * s), hip = part('hip' + s); hip.rotation.z -= k * (.035 * side - s * .05); hip.rotation.x += k * .2 * eased; part('knee' + s).rotation.x -= k * .24 * eased; part('ankle' + s).rotation.x += k * .04 * eased;
    const arm = part('shoulder' + s); arm.rotation.x += k * (.06 + .02 * breath); arm.rotation.z += k * s * (.09 + .015 * breath); part('elbow' + s).rotation.x += k * (.16 + .05 * hold(3 + s));
  }
  const look = hold(0), tilt = hold(7);
  part('planet-neck').rotation.set(k * (.05 + .1 * hold(5)), k * .62 * look, k * .2 * (Math.abs(tilt) > .55 ? tilt : 0));
}
