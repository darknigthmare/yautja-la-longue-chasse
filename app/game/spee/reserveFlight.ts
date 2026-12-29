import type {ReserveTransportV1 as Transport} from '../systems/reserveHuntCatalogueV1';
import {countryOf, type ReserveCountry} from './exoReserve';
import {rangeTo, type ExoPoint} from './exoTerrain';
import type {ReserveField} from './reserveRecord';
import {exoLook, resettleExo} from './exoSurface';
import {clearAt, preyOf, stepHunt, type ReserveHunt, type ReserveOrder} from './reservePrey';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

/** V1 deployment uses 30 Hz, the flight runs at 60 and the people on foot at 40.
 * Keep one integer clock and derive the manifest. No copies of actors or loot. */
export type ReserveFall = {frame: number; vx: number; vz: number; x: number; z: number; blocked: boolean; hurry: boolean};
const duration: Record<Transport, number> = {pod: 132, heavy: 168, parachute: 150};
export const transports: Record<Transport, string> = {parachute: 'Harnais parachute', pod: 'Capsule freinée', heavy: 'Nacelle lourde'};
const speed: Record<Transport, number> = {pod: 7, heavy: 4, parachute: 10};
export type LandedPod = {x: number; z: number; heading: number};
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const preyRelease = (n: number) => 18 + 18 * n;
export function deployment(o: ReserveOrder) {
  // The four human crews travel in harnesses. The last must have their feet
  // free before the agreed head start. Cargo always lands 2 s before its owner.
  const preyReady = preyRelease(o.prey.length - 1) + duration.parachute + 18;
  const cargo = preyReady + o.headStart * 30, land = cargo + 150 + 60;
  const transport = o.transport ?? 'parachute', release = land - duration[transport];
  return {preyReady, cargo, release, brake: release + 42, land, ready: land + 36, transport};
}
export function approach(tick: number, transport: Transport, release: number, open = release + 36) {
  // V1's vertical curve, converted like the other distances in exoPrey.
  const land = release + duration[transport], progress = clamp((tick - release) / (open - release));
  const opening = transport === 'heavy' ? 240 : transport === 'pod' ? 180 : 210;
  const high = tick < open ? 480 - (480 - opening) * progress ** 2 :
    opening * (1 - clamp((tick - open) / (land - open))) ** 1.55;
  return {transport, high: high / 8, since: (tick - release) / 30,
    canopy: clamp((tick - open) / 12) * clamp((land + 18 - tick) / 18),
    braking: tick >= open && tick < land, landed: (tick - land) / 30};
}
export type Approach = ReturnType<typeof approach>;
export const descendingPrey = (tick: number, n: number) => approach(tick, 'parachute', preyRelease(n));
const target = (k: ReserveCountry, o: ReserveOrder) => clearAt(k, ...k.world.drops.find(d => d.id === o.drop)!.at);
export function releaseAt(k: ReserveCountry, o: ReserveOrder): ReserveFall {
  return {...target(k, o), frame: 0, vx: 0, vz: 0, blocked: false, hurry: false};
}
// Separate the crate from the pilot, even at a narrow clearing.
export function packageAt(k: ReserveCountry, o: ReserveOrder) {
  const centre = target(k, o);
  for (const r of [7, 11, 16, 23]) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, x = centre.x + Math.cos(a) * r, z = centre.z + Math.sin(a) * r;
    if (!k.near(x, z, 1.4) && Math.hypot(x - k.world.ship[0], z - k.world.ship[1]) > 12) return {x, z};
  }
  return clearAt(k, centre.x + 8, centre.z + 8);
}
export function fallScene(k: ReserveCountry, hunt: ReserveHunt, fall: ReserveFall) {
  const tick = fall.frame / 2, d = deployment(hunt.order), a = approach(tick, d.transport, d.release, d.brake);
  // A relay follows the first prey until the transfer of the equipment.
  // From release onwards the eyes are always on the hunter and the point below.
  const early = tick < d.cargo, freight = tick < d.release;
  const pack = {...packageAt(k, hunt.order), ...approach(tick, 'parachute', d.cargo)};
  const first = hunt.prey[0], firstFall = descendingPrey(tick, 0);
  const focus = early ? {...first, ...firstFall} : freight ? pack : {...fall, ...a};
  const aim = target(k, hunt.order);
  const stage = tick < d.preyReady ? 'prey' : early ? 'lead' : freight ? 'cargo' :
    tick < d.brake ? 'fall' : tick < d.land ? 'brake' : 'ground';
  return {tick, aim, pack, focus, rider: a, stage, early, freight,
    rush: fall.hurry, blocked: fall.blocked, name: early ? preyOf(first.id).name : freight ? 'Paquetage' : transports[d.transport],
    speed: Math.hypot(fall.vx, fall.vz), distance: Math.hypot(fall.x - aim.x, fall.z - aim.z),
    countdown: (early ? d.cargo - tick : freight ? d.release - tick : tick < d.land ? d.land - tick : d.ready - tick) / 30,
    progress: clamp((tick - d.release) / (d.land - d.release))} as const;
}
export type FallScene = ReturnType<typeof fallScene>;

/** Count simulated frames, never skip timers or move the hunter while the
 * player is fast-forwarding the waiting period. */
export function fallSpeed(order: ReserveOrder, fall: ReserveFall) {
  return fall.hurry ? Math.min(16, Math.max(1, deployment(order).cargo * 2 - fall.frame)) : 1;
}
export function deployStep(log: SpaceLog, field: ReserveField, c: Controls) {
  const h = field.hunt, a = field.fall!;
  const e = log.exo!, k = countryOf(e.body)!;
  const d = deployment(h.order), t = a.frame++ / 2;
  exoLook(e, c.yaw / 60, c.pitch / 60);
  if (a.frame >= d.cargo * 2) a.hurry = false;
  if (t >= d.preyReady) {
    stepHunt(k, h, 1 / 60, {at: a, heading: e.heading, motion: 0, veiled: true,
      dodging: true, holding: false, fallen: false, shocks: [], deploying: true});
  }
  if (t >= d.release && t < d.land) {
    const right = c.right, forward = c.forward, scale = speed[d.transport] *
      (t < d.brake ? .38 : 1) * clamp((d.land - t) / 15) / Math.max(1, Math.hypot(right, forward));
    const sin = Math.sin(e.heading), cos = Math.cos(e.heading), pull = d.transport === 'heavy' ? .062 : .108;
    a.vx += ((forward * sin + right * cos) * scale - a.vx) * pull;
    a.vz += ((right * sin - forward * cos) * scale - a.vz) * pull;
    const x = a.x + a.vx / 60, z = a.z + a.vz / 60;
    // Keep an open landing column. Never snap to another point at touchdown.
    const pack = packageAt(k, h.order);
    const pod = d.transport !== 'parachute';
    a.blocked = k.near(x, z, 1) || (pod && !openRamp(k, x, z)) ||
      Math.hypot(x - k.world.ship[0], z - k.world.ship[1]) < (pod ? 13 : 10) ||
      Math.hypot(x - pack.x, z - pack.z) < (pod ? 6 : 2);
    if (a.blocked) a.vx = a.vz = 0;
    else if (x !== a.x || z !== a.z) {
      a.x = x; a.z = z;
      Object.assign(e, k.point(x, z));
      resettleExo(log);
    }
  } else a.vx = a.vz = 0;
  if (a.frame === d.land * 2 && d.transport !== 'parachute') field.pod = capsuleAt(a, e.heading);
  return a.frame === d.ready * 2;
}

/** The chosen point is the end of the ramp. While the door opens, looking
 * around must not turn a landed craft or change which way we step out. */
export function capsuleAt(a: {x:number; z:number}, heading: number): LandedPod {
  return {x:a.x - 3 * Math.sin(heading), z:a.z + 3 * Math.cos(heading), heading};
}
const rim = Array.from({length: 16}, (_, n) => [3 * Math.sin(n * Math.PI / 8), 3 * Math.cos(n * Math.PI / 8)]);
function openRamp(k: ReserveCountry, x: number, z: number) {
  return rim.every(([u,v]) => !k.near(x + u, z + v, 2));
}
/** The crate contains the loadout already carried. Neither it nor a second
 * visit to the pod grants another copy. They remain solid until extraction. */
export function holdPackage(log: SpaceLog, field: ReserveField, from: ExoPoint & {floor:number}) {
  const e = log.exo;
  if (!e?.onFoot || e.underground || !field.hunt.order.transport || (e.lat === from.lat && e.lon === from.lon)) return;
  const k = countryOf(e.body)!;
  const within = (p: {x:number;z:number}, r: number) => {
    const at = k.point(p.x, p.z), d = rangeTo(e, at, k.radius).distance;
    return d < r && d < rangeTo(from, at, k.radius).distance;
  };
  if (within(packageAt(k, field.hunt.order), 1.18) ||
    field.pod && within(field.pod, field.hunt.order.transport === 'heavy' ? 2.6 : 1.92)) {
    e.lat = from.lat; e.lon = from.lon; e.floor = from.floor; e.motion = 0;
  }
}

/** A short sound belongs to a crossing of the clock. Restoring a saved
 * frame, pausing and opening the dossier cannot play it a second time. */
export function fallCue(d: ReturnType<typeof deployment>, frame: number) {
  const t = frame / 2;
  if (t === d.release || t === d.cargo || t === preyRelease(0)) return 'release';
  if (t === d.cargo + 36 || t === preyRelease(0) + 36) return 'canopy';
  if (t === d.brake) return d.transport === 'heavy' ? 'heavyBrake' : d.transport === 'pod' ? 'podBrake' : 'canopy';
  if (t === d.cargo + duration.parachute) return 'cargoLand';
  if (t === d.land) return d.transport === 'heavy' ? 'heavyLand' : 'land';
  if (t === d.ready) return 'ready';
}
