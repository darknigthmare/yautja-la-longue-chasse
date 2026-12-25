import tuning from './data/exoCanopy.json';
import {rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';

/** The run through the crowns: up a trunk, then from limb to limb. Pure rules; the limbs come from the very
 * trees that are drawn. Nothing here is saved: a run that is interrupted resumes on the ground below. */
export const canopyTuning = tuning;
const {hopM, upM, downM} = tuning, cone = Math.cos(tuning.coneDeg * Math.PI / 180);

/** Where feet can stand on a limb. `y`: over the datum. `root`: the bark at the foot of its tree. */
export type Limb = ExoPoint & {y: number; root: ExoPoint; /** Heart of the trunk, and how far its bark stands from it. */ stem?: ExoPoint; bark?: number; /** Radius of a cap: it is reached by a bound from outside, never through it. */ rim?: number};
export type CanopyMove = 'climb' | 'stand' | 'hop' | 'down';
export type Canopy = {kind: CanopyMove; ticks: number; /** Share of the move done, 0 to 1. */ k: number; seconds: number; limb: Limb; from: ExoPoint & {y: number}; last?: Limb; /** Which leg leads, turn by turn. */ foot: boolean; wait: number};

export const sameLimb = (a: Limb, b: Limb | undefined) => !!b && Math.abs(a.lat - b.lat) + Math.abs(a.lon - b.lon) < 1e-9 && Math.abs(a.y - b.y) < .01;
const turnTo = (a: number, b: number) => Math.cos(a - b);

/** The tree before the hands: near, and looked at. */
export function treeAhead(limbs: readonly Limb[], e: ExoPoint & {heading: number}, radius: number): Limb | undefined {
  let best: Limb | undefined, near = tuning.climbM;
  for (const l of limbs) {
    if (l.rim) {
      const r = rangeTo(e, l, radius), gap = r.distance - l.rim;
      if (gap > .2 && gap < near && turnTo(r.bearing, e.heading) > .5) { near = gap; best = l; }
      continue;
    }
    const r = rangeTo(e, l.root, radius);
    if (r.distance < near && (r.distance < .7 || turnTo(r.bearing, e.heading) > Math.cos(tuning.climbDeg * Math.PI / 180))) { near = r.distance; best = l; }
  }
  return best;
}
/** The limb a body would bound to from here, looking that way: straight ahead first, then the closest. */
export function nextLimb(limbs: readonly Limb[], from: ExoPoint & {y: number}, bearing: number, radius: number, not: readonly (Limb | undefined)[] = [], on = true): Limb | undefined {
  let best: Limb | undefined, top = -Infinity;
  for (const l of limbs) {
    const rise = l.y - from.y; if (rise > upM || rise < -downM || not.some(n => sameLimb(l, n))) continue;
    const r = rangeTo(from, l, radius); if (r.distance < hopM[0] || r.distance > hopM[1]) continue;
    const ahead = turnTo(r.bearing, bearing); if (ahead < cone) continue;
    // A limb that leads on is worth more than a dead end; going down costs more than going up.
    const score = ahead * 2 - r.distance / hopM[1] - Math.abs(rise) * (rise < 0 ? .13 : .05) + (on && !nextLimb(limbs, l, r.bearing, radius, [...not, l], false) ? -.7 : 0);
    if (score > top) { top = score; best = l; }
  }
  return best;
}
/** The road the mask lights ahead: each bound keeps the line of the one before. */
export function road(limbs: readonly Limb[], from: Limb, bearing: number, radius: number, last?: Limb, count = tuning.marks): Limb[] {
  const out: Limb[] = [], seen = [from, last]; let at = from, way = bearing;
  while (out.length < count) {
    const n = nextLimb(limbs, at, way, radius, seen); if (!n) break;
    way = rangeTo(at, n, radius).bearing; out.push(n); seen.push(n); at = n;
  }
  return out;
}
/** A limb within reach of a falling body. */
export const caught = (limbs: readonly Limb[], at: ExoPoint, y: number, radius: number) =>
  limbs.find(l => Math.abs(y + .3 - l.y) < 1 && rangeTo(at, l, radius).distance < tuning.catchM);

/** Bark on the side of the hands. */
export const facingBark = (l: Limb, e: ExoPoint, radius: number): Limb => l.stem && !l.rim ? {...l, root: travel(l.stem, rangeTo(l.stem, e, radius).bearing, l.bark!, radius)} : l;

const flat = (at: ExoPoint & {y: number}, l: Limb, radius: number) => Math.hypot(rangeTo(at, l, radius).distance, l.y - at.y);
/** Starts a move. The time comes from the way to go. */
export function begin(kind: CanopyMove, limb: Limb, from: ExoPoint & {y: number}, radius: number, sprint: boolean, last?: Limb, foot = false): Canopy {
  const far = kind === 'climb' && limb.rim ? .35 + flat(from, limb, radius) / 7.5 : kind === 'hop' ? flat(from, limb, radius) / (sprint ? tuning.sprintMps : tuning.runMps) + .08 : kind === 'climb' ? .25 + Math.abs(limb.y - from.y) / tuning.climbMps : kind === 'down' ? .2 + Math.abs(limb.y - from.y) / tuning.slideMps : 0;
  return {kind, ticks: 0, k: 0, seconds: far, limb, from, last, foot, wait: 0};
}
const mix = (a: ExoPoint & {y: number}, b: ExoPoint & {y: number}, k: number, radius: number) => {
  const r = rangeTo(a, b, radius), p = travel(a, r.bearing, r.distance * k, radius); return {lat: p.lat, lon: p.lon, y: a.y + (b.y - a.y) * k};
};
/** Where the body is during a move. A climb goes to the bark, up it, then out along the limb. */
export function placeOf(c: Canopy, ground: (p: ExoPoint) => number, radius: number): ExoPoint & {y: number} {
  const {limb, from, k} = c;
  if (c.kind === 'stand') return limb;
  if (c.kind === 'climb' && limb.rim) {
    // Over the edge of the cap: high enough at the rim to clear it.
    const p = mix(from, limb, k, radius); return {...p, y: from.y + (limb.y - from.y) * (1 - (1 - k) ** 2) + 4 * k * (1 - k) * 1.5};
  }
  if (c.kind === 'hop') {
    const p = mix(from, limb, k, radius), far = rangeTo(from, limb, radius).distance;
    return {...p, y: p.y + 4 * k * (1 - k) * (.35 + tuning.arc * far)};
  }
  const up = c.kind === 'climb', q = up ? k : 1 - k, foot = {...limb.root, y: ground(limb.root)}, bark = {...limb.root, y: Math.max(foot.y, limb.y - .9)};
  // The start is under the hands on the way up; on the way down the feet end at the foot of the tree.
  const low = up ? from : foot, a = .16, b = .84;
  return q < a ? mix(low, {...foot, y: Math.max(low.y, foot.y)}, q / a, radius) : q < b ? mix({...foot, y: Math.max(low.y, foot.y)}, bark, (q - a) / (b - a), radius) : mix(bark, limb, (q - b) / (1 - b), radius);
}
/** The head follows the run without being torn from the hand that steers it. */
export const steer = (heading: number, to: number, seconds: number) => {
  const d = Math.atan2(Math.sin(to - heading), Math.cos(to - heading)), most = tuning.turnPerS * seconds;
  return wrap(heading + Math.max(-most, Math.min(most, d)));
};
