import tuning from './data/exoLeap.json';
import {clamp, G, type StarNode} from './starCatalog';
import {rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** A leap on a distant world: crouch, ballistic flight under the gravity of that world, then the ground, a
 * ledge or a wall under the hands. Pure rules on a fixed clock. Nothing here is saved: a flight that is
 * interrupted resumes on the ground below. */
export const leapTuning = tuning;
const dt = 1 / tuning.hz, pi = Math.PI, {rise, apexM, push, wall, harm, thud, plunge} = tuning;
const between = ([a, b]: readonly number[], k: number) => a + (b - a) * k;

/** Surface gravity in m/s², from the mass and the radius that already drive the orbits. */
export const gravityOf = (b: Pick<StarNode, 'mass' | 'radius'>) => G * b.mass / b.radius ** 2;
export const EARTH_G = 9.80665;

/** Take-off speed: the same legs everywhere, held back where they would throw the body out of sight. */
export const takeOff = (g: number, charge: number) => Math.min(between(rise, charge), Math.sqrt(2 * g * between(apexM, charge)));
export const apexOf = (g: number, charge: number) => takeOff(g, charge) ** 2 / (2 * g);
export const leapCost = (charge: number) => Math.round(between(tuning.cost, charge));
export const fallHarm = (speed: number) => Math.round(Math.min(harm.most, Math.max(0, speed - harm.freeMps) * harm.perMps));
/** How far a landing is heard, in metres. */
export const thudOf = (speed: number) => Math.min(thud.most, Math.max(0, speed - thud.quietMps) * thud.perMps);
/** Damage of a blade that falls with the hunter. */
export const plungeDamage = (fallen: number) => Math.round(Math.min(plunge.most, plunge.damage + plunge.perM * fallen));

export type LeapInput = {
  /** Height of a take-off above the soil; a descending sole may meet a one-way deck. */
  jumpMultiplier?:number;lift?:number; support?:(point:ExoPoint,upper:number)=>number|undefined;
  forward: number; right: number; sprint: boolean; heading: number; held: boolean;
  /** The legs of a mount instead of the hunter's: its pace, and its spring. */ mount?: {pace: number; power: number}};
export type Landing = {
  kind: 'ground' | 'ledge' | 'wall'; /** Vertical speed on contact. */ speed: number; /** Metres from the top of the arc. */ fallen: number;
  harm: number; thud: number; /** A blade was held ready for the contact. */ blade: boolean;
};
export type Leap =
  | {phase: 'crouch'; ticks: number}
  | {phase: 'air'; ticks: number; /** Height of the feet over the datum. */ y: number; top: number; speed: number;
      bearing: number; pace: number; charge: number; blade: boolean; dive: boolean; /** The key was let go since the take-off. */ free: boolean};
export type LeapStep = {leap: Leap | null; at: ExoPoint; turn: number; high: number; left?: {charge: number}; landing?: Landing};

export const crouch = (): Leap => ({phase: 'crouch', ticks: 0});
export const chargeOf = (l: Leap | null) => !l ? 0 : l.phase === 'air' ? l.charge : clamp((l.ticks - tuning.crouchTicks) / tuning.chargeTicks, 0, 1);

/** Slope under the feet along the steepest line, and the bearing that climbs it. */
function slopeAt(at: ExoPoint, terrain: ExoTerrain) {
  const m = wall.steep, h = (b: number) => terrain.footing(travel(at, b, m, terrain.radius));
  const north = (h(0) - h(pi)) / (2 * m), east = (h(pi / 2) - h(-pi / 2)) / (2 * m);
  const slope = Math.hypot(north, east), bearing = Math.atan2(east, north);
  // At the foot of a wall, or on its rim, one side is level: the feet stand, the hands hold nothing.
  const here = terrain.footing(at), held = slope > wall.slope && Math.min(h(bearing) - here, here - h(bearing + pi)) > .4 * wall.slope * m;
  return {slope: held ? slope : Math.min(slope, wall.slope), bearing};
}

export function launch(at: ExoPoint, terrain: ExoTerrain, g: number, charge: number, i: LeapInput): Extract<Leap, {phase: 'air'}> {
  const y = terrain.footing(at)+(i.lift??0), speed = takeOff(g, charge) * (i.mount?Math.sqrt(i.mount.power):i.jumpMultiplier??1), drive = Math.min(1, Math.hypot(i.forward, i.right));
  let bearing = wrap(i.heading + (drive ? Math.atan2(i.right, i.forward) : 0));
  let pace = i.mount ? i.mount.pace + between(push, charge) * (i.mount.pace > .5 ? .5 : 0) : drive * ((i.sprint ? 7.4 : 3.85) * tuning.runKeep + between(push, charge));
  const face = slopeAt(at, terrain);
  if (face.slope > wall.slope) {
    // On a face: towards the rock the body bounds upwards along it, anything else kicks away.
    if (drive && Math.cos(bearing - face.bearing) > .5) { bearing = face.bearing; pace = wall.up * speed / face.slope; }
    else { if (!drive || Math.cos(bearing - face.bearing) > 0) bearing = wrap(face.bearing + pi); pace = Math.max(pace, wall.off); }
  }
  return {phase: 'air', ticks: 0, y, top: y, speed, bearing, pace: Math.min(Math.max(tuning.topMps, i.mount?.pace ?? 0), pace), charge, blade: false, dive: false, free: false};
}

/** One tick. `blocked` says where a body cannot pass even in the air: old walls, a hull. */
export function stepLeap(old: Leap, at: ExoPoint, terrain: ExoTerrain, g: number, i: LeapInput, blocked?: (from: ExoPoint, to: ExoPoint) => boolean): LeapStep {
  if (old.phase === 'crouch') {
    const ticks = old.ticks + 1;
    if (i.held && ticks < tuning.crouchTicks + tuning.chargeTicks * 3 || ticks < tuning.crouchTicks) return {leap: {phase: 'crouch', ticks}, at, turn: 0, high: 0};
    const charge = chargeOf({phase: 'crouch', ticks});
    return {leap: launch(at, terrain, g, charge, i), at, turn: 0, high: 0, left: {charge}};
  }
  const l = {...old, ticks: old.ticks + 1, free: old.free || !i.held};
  l.dive = old.dive || l.free && i.held;
  l.speed = Math.max(-Math.max(tuning.diveTopMps, -old.speed + g * dt), l.speed - (g + (l.dive ? tuning.diveMps2 : 0)) * dt);
  l.y += l.speed * dt;
  // The arms and the hips bend the arc a little; they never carry it.
  if (i.forward || i.right) {
    const way = i.heading + Math.atan2(i.right, i.forward), k = tuning.steerMps2 * Math.min(1, Math.hypot(i.forward, i.right)) * dt;
    const x = Math.sin(l.bearing) * l.pace + Math.sin(way) * k, z = Math.cos(l.bearing) * l.pace + Math.cos(way) * k;
    const pace = Math.hypot(x, z), most = Math.max(old.pace, 4);
    l.pace = Math.min(most, pace); if (pace > 1e-6) l.bearing = Math.atan2(x, z);
  }
  let next: ExoPoint & {turn: number} = {...at, turn: 0}, ledge = false, grab = false;
  if (l.pace) {
    const far = l.pace * dt, to = travel(at, l.bearing, far, terrain.radius);
    if (blocked?.(at, to)) l.pace = 0;
    else {
      const here = terrain.footing(at), there = terrain.footing(to);
      if (there <= l.y + tuning.stepUpM || there - here < wall.slope * far) next = to;
      else {
        // The body meets rock on its way: find where the feet touch it.
        let a = 0, b = 1;
        for (let n = 0; n < 12; n++) { const m = (a + b) / 2; if (terrain.footing(travel(at, l.bearing, far * m, terrain.radius)) > l.y) b = m; else a = m; }
        const low = travel(at, l.bearing, far * a, terrain.radius), edge = terrain.footing(travel(at, l.bearing, far * b, terrain.radius));
        grab = l.y - terrain.footing(low) < tuning.stepUpM; ledge = !grab && edge - l.y <= tuning.mantleM;
        // A sheer wall too high for the arms stops the body, which drops along it.
        next = ledge ? to : low; l.pace = 0;
      }
    }
    l.bearing = wrap(l.bearing + next.turn);
  }
  l.top = Math.max(l.top, l.y);
  const point = {lat: next.lat, lon: next.lon}, soil = terrain.footing(point), step = {at: point, turn: next.turn};
  const ground = l.speed > 0 ? soil : Math.max(soil, i.support?.(point, old.y) ?? soil);
  if (l.y > ground && !ledge && !grab) return {...step, leap: l, high: l.y - soil};
  const face = slopeAt(point, terrain);
  // On the way up a gentle rise brushes the feet without ending the leap.
  if (!ledge && !grab && l.speed > 0) { l.y = ground; return {...step, leap: l, high: 0}; }
  const speed = Math.max(0, -l.speed), kind = ledge ? 'ledge' as const : face.slope > wall.slope ? 'wall' as const : 'ground' as const;
  return {...step, leap: null, high: 0, landing: {kind, speed, fallen: Math.max(0, l.top - ground), harm: fallHarm(speed), thud: thudOf(speed), blade: l.blade}};
}

/** Where the feet will land if nothing changes: drawn on the ground while the legs load. */
export function foresee(at: ExoPoint, terrain: ExoTerrain, g: number, charge: number, i: LeapInput): ExoPoint {
  const l = launch(at, terrain, g, charge, i);
  let time = 2 * l.speed / g, p = at;
  // Two passes: the arc on flat ground, then the height difference found there.
  for (let n = 0; n < 2; n++) {
    p = travel(at, l.bearing, l.pace * time, terrain.radius);
    const floor = terrain.footing(p);
    const drop = l.y - Math.max(floor,i.support?.(p,l.y+l.speed**2/(2*g))??floor), root = l.speed ** 2 + 2 * g * drop;
    time = root > 0 ? (l.speed + Math.sqrt(root)) / g : l.speed / g;
  }
  p = travel(at, l.bearing, l.pace * time, terrain.radius);
  return {lat: p.lat, lon: p.lon};
}
/** A leap is only ever refused by what stands around it. */
export const roomToLeap = (at: ExoPoint, ship: ExoPoint | null, radius: number) => !ship || rangeTo(at, ship, radius).distance >= tuning.shipM - .1;
