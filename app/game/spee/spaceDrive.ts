import data from './data/spaceDrive.json' with {type: 'json'};
import type {Vec3} from './solar.ts';
import type {Controls} from './simulation.ts';

/** How a ship handles between worlds: the nose leads, three speeds, and a drive that leaps between planets.
 * One unit (u) is one metre, one ks a thousand. Planets keep their true size. */
export const driveTuning = data;
const {pulse} = data;
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => ({x: a.x + k * b.x, y: a.y + k * b.y, z: a.z + k * b.z});
const cross = (a: Vec3, b: Vec3): Vec3 => ({x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x});
const norm = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const toward = (n: number, to: number, step: number) => n < to ? Math.min(to, n + step) : Math.max(to, n - step);

/** Velocity after `dt`, in the frame of the nearest world. Without thrust the ship keeps its speed, never above
 * cruise, and follows its nose. */
export function cruiseVelocity(v: Vec3, forward: Vec3, up: Vec3, c: Controls, dt: number, side = data.side): Vec3 {
  const right = cross(forward, up), along = dot(v, forward), aside = add(v, forward, -along);
  // Damaged drives give a share of each speed, never less than half.
  const left = c.thrust ?? 1;
  const goal = c.sprint && c.forward >= 0 ? data.boost * left : c.forward > 0 ? data.cruise * c.forward * left : c.forward < 0 ? data.reverse * c.forward : Math.min(along, data.cruise);
  // Above cruise the drive holds back twice as hard: letting go of the boost is felt at once.
  const rate = goal < along ? c.forward < 0 ? data.cruise * 1.4 + Math.abs(along) : data.boost / 2 : c.sprint ? data.boost / data.boostS : data.cruise / data.cruiseS;
  // A leftover of the great drive bleeds away, it never stops dead.
  const top = data.boost * 1.2, speed = along > top ? Math.max(top, along * Math.exp(-6 * dt)) : toward(along, goal, rate * dt);
  const push = add({x: right.x * c.right, y: right.y * c.right, z: right.z * c.right}, up, c.lift), most = Math.max(1, norm(push));
  const drift = add(aside, add({x: push.x * side / most, y: push.y * side / most, z: push.z * side / most}, aside, -1), 1 - Math.exp(-data.grip * dt));
  return add(drift, forward, speed);
}
/** Speed of the drive between worlds: it grows at once and eases down by itself near any of them. */
export const pulseSpeed = (now: number, gapM: number, dt: number) =>
  Math.min(Math.max(data.boost, gapM * pulse.rate), pulse.cap, Math.max(data.cruise, now) * Math.exp(pulse.growth * dt));

/** Turn towards a mark close to the axis, while the hands are off the helm. */
export function homing(forward: Vec3, up: Vec3, to: Vec3, c: Controls, dt: number): {yaw: number; pitch: number} | null {
  if (c.yaw || c.pitch) return null;
  const along = dot(to, forward), across = dot(to, cross(forward, up)), above = dot(to, up), n = norm(to);
  if (along < n * Math.cos(pulse.homingDeg * Math.PI / 180)) return null;
  const most = pulse.homing * dt, hold = (a: number) => Math.max(-most, Math.min(most, a));
  return {yaw: hold(Math.atan2(across, along)), pitch: hold(Math.atan2(above, Math.hypot(across, along)))};
}

/** Seconds left at the present speed. The drive slows by itself: its approach is counted as it will be flown. */
export function arrival(rangeM: number, speedMps: number, pulsing = false): number | null {
  if (rangeM <= 0) return 0;
  if (!pulsing) return speedMps > .5 ? rangeM / speedMps : null;
  const top = Math.min(pulse.cap, rangeM * pulse.rate), climb = Math.max(0, Math.log(top / Math.max(data.cruise, speedMps))) / pulse.growth;
  return climb + Math.max(0, (rangeM * pulse.rate - pulse.cap) / pulse.cap / pulse.rate) + Math.log(Math.max(1, Math.min(rangeM, pulse.cap / pulse.rate) / 4e6)) / pulse.rate;
}

export type Sighted = {id: string; kind: string; name: string; known: boolean; offset: Vec3; radius: number};
export type Sight = Omit<Sighted, 'offset'> & {rangeM: number; off: number; eta: number | null};
/** What the nose points at. A disc under the axis wins over anything beside it; the nearest disc hides the rest. */
export function sightAlong(forward: Vec3, speed: number, pulsing: boolean, all: readonly Sighted[]): Sight | null {
  let best: Sight | null = null, score = Infinity;
  for (const {offset, ...b} of all) {
    const d = norm(offset); if (d <= b.radius) continue;
    const cos = Math.max(-1, Math.min(1, dot(offset, forward) / d)), off = Math.acos(cos) - Math.asin(b.radius / d);
    if (off > data.aimDeg * Math.PI / 180) continue;
    const rangeM = d - b.radius, s = off <= 0 ? -1 / rangeM : off;
    if (s < score) { score = s; best = {...b, rangeM, off, eta: arrival(rangeM, speed * Math.max(0, cos), pulsing)}; }
  }
  return best;
}
const unnamed: Record<string, string> = {planet: 'Planète inconnue', 'gas-giant': 'Géante inconnue', moon: 'Lune inconnue', anomaly: 'Signal inconnu', 'asteroid-belt': 'Champ inconnu', star: 'Étoile inconnue'};
export const calledAs = (b: {kind: string; name: string; known: boolean}) => b.known ? b.name : unnamed[b.kind] ?? 'Objet inconnu';

const fr = (n: number, digits = 0) => n.toLocaleString('fr-FR', {maximumFractionDigits: digits, minimumFractionDigits: digits});
/** 8 450 u, then 12,4 ks, then 384 400 ks, then 149,6 Mks. */
export function units(m: number) {
  const n = Math.abs(m);
  return n < 9999.5 ? fr(Math.round(m)) + ' u' : n < 999950 ? fr(m / 1000, 1) + ' ks' : n < 9.995e8 ? fr(Math.round(m / 1000)) + ' ks' : fr(m / 1e9, n < 9.995e11 ? 1 : 0) + ' Mks';
}
export function duration(s: number | null) {
  if (s === null || !Number.isFinite(s)) return '—';
  if (s < 59.5) return Math.max(0, Math.round(s)) + ' s';
  const m = Math.floor(s / 60), h = Math.floor(s / 3600), d = Math.floor(s / 86400), two = (n: number) => String(n).padStart(2, '0');
  return h < 1 ? m + ' min ' + two(Math.floor(s % 60)) : d < 1 ? h + ' h ' + two(m % 60) : d < 366 ? d + ' j ' + (h % 24) + ' h' : fr(Math.floor(d / 365.25)) + (d < 731 ? ' an' : ' ans');
}
