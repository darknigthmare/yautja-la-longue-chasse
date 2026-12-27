import type { Site } from './geo';
import { BODY } from './solar.ts';
import { bodyId, profile, SOLID_IDS, worldAir } from './worlds.ts';
import { BURN_TIME, drag, orbitArc, timeRate, vehicle, verticalStep, type Insertion } from './physics.ts';

const rad = Math.PI / 180;
const spin = (id: string) => 2 * Math.PI / (BODY[id].rotationHours * 3600);
const mu = (id: string) => BODY[id].gravity * BODY[id].radius ** 2;

// One fixed duration per world, independent of the direction of travel.
// Bound the peak angular and radial accelerations of the guide. On a tiny
// moon, scaling radial speed to local orbital speed matters more than thrust.
function arcSeconds(id: string) {
  const { orbit, interfaceHeight } = profile(id);
  const radius = BODY[id].radius + orbit, delta = orbit - interfaceHeight;
  const circular = Math.sqrt(mu(id) / radius);
  return Math.ceil(Math.max(35,
    1.5 * (circular + Math.abs(spin(id)) * radius) / 15,
    Math.sqrt(5.78 * delta / 8),
    1.875 * delta / Math.min(1800, .8 * circular)));
}

/** u goes from 0 at the interface to 1 in orbit. For an incoming ship,
 * decrease u over time. Ground-relative speed and radial velocity are m/s. */
export function spaceArc(site: Site, u: number, outbound: boolean) {
  const id = bodyId(site);
  const { orbit, interfaceHeight } = profile(id);
  if (id === 'earth') return { ...orbitArc(site, orbit, u, outbound), duration: BURN_TIME };
  const radius = BODY[id].radius, gravityParameter = mu(id), duration = arcSeconds(id);
  const lat = site.lat * rad, lon = site.lon * rad, sign = outbound ? 1 : -1;
  const surfaceRate = spin(id) * Math.cos(lat);
  const drift = Math.sqrt(gravityParameter / (radius + orbit) ** 3) - surfaceRate;
  const t = Math.max(0, Math.min(1, u)), delta = orbit - interfaceHeight;
  // Quintic radial interpolation joins both endpoints with zero vertical
  // speed and acceleration. Integrating a cubic angular-rate ramp gives angle.
  const height = interfaceHeight + delta * t ** 3 * (10 + t * (-15 + 6 * t));
  const vertical = sign * delta * 30 * t ** 2 * (1 - t) ** 2 / duration;
  const acceleration = delta * 60 * t * (1 - t) * (1 - 2 * t) / duration ** 2;
  const r = radius + height, rate = drift * t ** 2 * (3 - 2 * t);
  const omega = surfaceRate + rate;
  const angle = sign * duration * drift * t ** 3 * (1 - .5 * t);
  const radial = acceleration + gravityParameter / r ** 2 - r * omega ** 2;
  const tangent = sign * r * drift * 6 * t * (1 - t) / duration + 2 * vertical * omega;
  // Body-fixed great circle, east tangent at the interface, including poles.
  const a = Math.cos(lat) * Math.cos(angle), b = Math.sin(angle), z = Math.sin(lat) * Math.cos(angle);
  const x = a * Math.cos(lon) - b * Math.sin(lon), y = a * Math.sin(lon) + b * Math.cos(lon);
  const point = { lat: Math.atan2(z, Math.hypot(x, y)) / rad, lon: Math.atan2(y, x) / rad, altitude: height };
  const speed = r * rate;
  const dragRate = .5 * worldAir(id, height).density * Math.hypot(speed, vertical) * vehicle.ship.area / vehicle.ship.mass;
  return { point, height, vertical, speed, thrust: Math.hypot(radial + dragRate * vertical, tangent + dragRate * speed),
    range: radius * Math.abs(angle), duration };
}

export function allowedInsertion(id: string, mode: Insertion): string | null {
  if (id === 'earth') return null;
  if (!SOLID_IDS.includes(id)) return 'Aucune surface solide accessible.';
  const world = profile(id);
  if (mode === 'drop' && (world.pressure > 250000 || world.temperature > 600)) {
    return 'Pression ou chaleur excessive pour le harnais EVA. Choisis la capsule pressurisée ou le vaisseau.';
  }
  return null;
}

// Keep part of the engine authority available to brake. q = ρv²/2 and
// q·CdA/m is the deceleration caused by drag. The velocity cap also keeps
// an untethered payload below escape speed in vacuum on Phobos and Deimos.
function speedLimit(id: string, height: number, air: ReturnType<typeof worldAir>, mode: Insertion) {
  const craft = vehicle[mode];
  const q = Math.min(mode === 'ship' ? 45000 : mode === 'pod' ? 14000 : 4200,
    .55 * craft.brake * craft.mass / craft.area);
  const limit = Math.min(craft.speed, .75 * Math.sqrt(mu(id) / (BODY[id].radius + height)));
  if (!air.density) return limit;
  // In thick atmospheres a local pressure cap alone brakes too late. Keep
  // the stopping distance shorter than the local scale height P/(ρg).
  const scaleHeight = air.pascal / (air.density * air.gravity);
  const braking = profile(id).pressure > q ? Math.sqrt(2 * .7 * craft.brake * scaleHeight) : Infinity;
  return Math.min(limit, braking, Math.sqrt(2 * q / air.density));
}

export function releaseHeight(id: string, mode: Insertion) {
  if (id === 'earth' || mode === 'ship') return vehicle[mode].release;
  const fraction = mode === 'pod' ? .55 : .33;
  const cruise = speedLimit(id, 0, worldAir(id, 0), mode);
  return Math.max(180, Math.floor(Math.min(vehicle[mode].release, fraction * profile(id).interfaceHeight, 180 * cruise)));
}

/** One physical step along the local vertical. Thrust is signed acceleration
 * in m/s². The EVA harness and the capsule both have reversible thrusters. */
export function spaceStep(id: string, y: number, v: number, goal: number, dt: number, mode: Insertion, landing = false, lift = 0) {
  if (id === 'earth') return verticalStep(y, v, goal, dt, mode, landing, lift);
  const air = worldAir(id, y), craft = vehicle[mode];
  const gap = Math.abs(goal - y), direction = Math.sign(goal - y);
  const cruise = speedLimit(id, y, air, mode);
  const brake = Math.min(landing ? 5 : craft.brake, .7 * cruise);
  const approach = Math.min(landing ? 16 : Infinity, cruise, Math.max(.5, 1.35 * gap));
  const pod = mode === 'pod' && direction < 0 && !landing;
  const limit = pod && lift > 0 ? approach + (Math.min(12, approach) - approach) * Math.min(1, lift) : approach;
  const command = direction * Math.min(limit, Math.sqrt(2 * .78 * brake * gap));
  const passive = drag(air.density, v, mode) / craft.mass - air.gravity;
  const thrust = Math.max(-craft.brake, Math.min(air.gravity + craft.brake, (command - v) / dt - passive));
  const next = v + (passive + thrust) * dt;
  const dy = (v + next) * dt / 2;
  if (gap < .001 || dy * direction >= gap) return { y: goal, v: 0, thrust, arrived: true };
  return { y: y + dy, v: next, thrust, arrived: false };
}

/** Integer count of 1/60 s steps for one display tick. The simulation breaks
 * the loop at touchdown so the accelerated mode never skips the contact. */
export function spaceRate(id: string, height: number, realtime: boolean, fast: boolean) {
  if (id === 'earth') return timeRate(height, realtime, fast);
  if (realtime && !fast) return 1;
  const h = Math.max(0, height);
  let count;
  if (h >= profile(id).interfaceHeight) {
    count = Math.ceil(arcSeconds(id) / 8);
  } else {
    const mode = h <= releaseHeight(id, 'drop') ? 'drop' : h <= releaseHeight(id, 'pod') ? 'pod' : 'ship';
    const speed = speedLimit(id, h, worldAir(id, h), mode);
    const base = h >= 20000 ? 24 : h >= 3000 ? 14 : h >= 360 ? 8 : h >= 80 ? 4 : h >= 20 ? 2 : 1;
    count = Math.max(base, Math.ceil(h / (speed * 3)));
  }
  return Math.min(256, count) * (fast ? 4 : 1);
}
