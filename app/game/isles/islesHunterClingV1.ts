/** The Isles V1 · riding as a Yautja does: the hunter clings to a vehicle, he does not sit in it
 * (app/game/data/islesHunterClingV1.json; decision of 13 December 2026, answer 33).
 * MODE_THE_ISLES_20261121.md, sections 9.3 and 10: the Yautja does not drive; he gets onto a moving vehicle, cloaked, at the risk
 * of being seen. Three holds: the roof, the flank, the underside. Each wears the grip at its own rate (speed, jolts and turns
 * wear it more) and shows the hunter more or less. A grip worn out is a fall, which hurts with the speed and the height.
 * The vehicles are those of islesTransportV1, whose positions are a pure function of the game time: this module only adds the
 * hunter's hold on one of them. Pure and deterministic: the random generator is given by the caller.
 * Yaw follows islesTransportV1 (`atan2(dx, dz)`): `along` runs towards the front of the body, `across` to its side. */
import type {IslesVehicleV1} from "./islesTransportV1";

/** Where the hunter holds on. */
export type IslesHunterClingAnchorV1 = "toit" | "flanc" | "dessous";

/** One hold of the data file. */
export interface IslesHunterClingAnchorSpecV1 { label: string; pose: string; gripDrain: number; speedDrain: number; joltDrain: number; turnDrain: number; exposure: number; cloakedExposure: number }

/** The data file. */
export interface IslesHunterClingRulesV1 {
  anchors: Record<IslesHunterClingAnchorV1, IslesHunterClingAnchorSpecV1>;
  /** Holds allowed by family of transport. */
  classes: Record<string, IslesHunterClingAnchorV1[]>;
  underMinHeight: number; underClearance: number; flankHeightShare: number;
  grab: {reachMeters: number; maxRelativeSpeed: number; gripCost: number; noiseMeters: number; smallLength: number; noticeChance: number};
  shift: {seconds: number; gripCost: number};
  grip: {regenStopped: number; joltFree: number; rainFactor: number; woundedBelow: number; woundedFactor: number; warnAt: number};
  fall: {safeSpeed: number; damagePerSpeed: number; safeHeight: number; damagePerMeter: number; underDamage: number; releaseFactor: number; revealSeconds: number; noiseMeters: number};
  cloak: {shimmerSpeed: number; shimmerFactor: number};
  stopFactor: number;
}

/** The hunter's hold: on which vehicle, where on it (metres from its middle towards the front; which side for the flank), the
 * grip left (1 fresh, 0 gone), and the move to another hold under way. */
export interface IslesHunterClingStateV1 {
  vehicleId: string; anchor: IslesHunterClingAnchorV1; along: number; side: 1 | -1; grip: number;
  shifting: {to: IslesHunterClingAnchorV1; remaining: number} | null;
  warned: boolean;
}

/** How a hold ends badly, or by choice: damage, the speed the hunter keeps (m/s), the seconds his cloak stays broken, the noise. */
export interface IslesHunterClingFallV1 { damage: number; vx: number; vz: number; revealSeconds: number; noiseMeters: number }

export type IslesHunterClingEventV1 = "warn" | "shifted" | "fell" | "lost";

const TAU = Math.PI * 2;
const wrap = (a: number) => { const r = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; return r; };
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Place of a world point on a vehicle: metres towards its front, and to its side. */
function localOf(vehicle: IslesVehicleV1, x: number, z: number): {along: number; across: number} {
  const dx = x - vehicle.x, dz = z - vehicle.z, sin = Math.sin(vehicle.yaw), cos = Math.cos(vehicle.yaw);
  return {along: dx * sin + dz * cos, across: dx * cos - dz * sin};
}
/** Velocity of a vehicle (m/s): along its body, backwards when it runs in reverse. */
function velocityOf(vehicle: IslesVehicleV1): {vx: number; vz: number} {
  const heading = vehicle.yaw + (vehicle.reverse ? Math.PI : 0);
  return {vx: Math.sin(heading) * vehicle.speed, vz: Math.cos(heading) * vehicle.speed};
}

/** Holds a vehicle offers: those of its family, the underside only under a body tall enough to hang beneath. */
export function islesHunterClingAnchorsV1(rules: IslesHunterClingRulesV1, vehicle: IslesVehicleV1): IslesHunterClingAnchorV1[] {
  return (rules.classes[vehicle.cls] ?? []).filter(anchor => anchor !== "dessous" || vehicle.height >= rules.underMinHeight);
}

/** Where the hunter's body is for a hold, in the world, the way he faces, and his pose. */
export function islesHunterClingPointV1(rules: IslesHunterClingRulesV1, vehicle: IslesVehicleV1, hold: {anchor: IslesHunterClingAnchorV1; along: number; side: 1 | -1}):
  {x: number; y: number; z: number; yaw: number; pose: string} {
  const along = clamp(hold.along, -vehicle.length / 2, vehicle.length / 2), across = hold.anchor === "flanc" ? hold.side * vehicle.width / 2 : 0;
  const sin = Math.sin(vehicle.yaw), cos = Math.cos(vehicle.yaw);
  const y = hold.anchor === "toit" ? vehicle.y + vehicle.height : hold.anchor === "flanc" ? vehicle.y + vehicle.height * rules.flankHeightShare : vehicle.y + rules.underClearance;
  return {x: vehicle.x + along * sin + across * cos, y, z: vehicle.z + along * cos - across * sin, yaw: vehicle.yaw + (vehicle.reverse ? Math.PI : 0), pose: rules.anchors[hold.anchor].pose};
}

/** The hunter takes hold of a vehicle. `anchor` omitted: the hold nearest to him among those the vehicle offers.
 * Refused when the vehicle offers no such hold, when it is out of reach, or when it passes too fast for his own speed.
 * Taking hold costs a little grip and makes a noise; on a small vehicle the driver may feel the weight (`noticed`). */
export function grabIslesHunterClingV1(rules: IslesHunterClingRulesV1, vehicle: IslesVehicleV1, hunter: {x: number; y: number; z: number; vx: number; vz: number},
  options: {anchor?: IslesHunterClingAnchorV1; random: () => number}): {state: IslesHunterClingStateV1 | null; accepted: boolean; message: string; noiseMeters: number; noticed: boolean} {
  const refuse = (message: string) => ({state: null, accepted: false, message, noiseMeters: 0, noticed: false});
  const offered = islesHunterClingAnchorsV1(rules, vehicle);
  if (!offered.length) return refuse("Rien où s’agripper sur ce véhicule.");
  const local = localOf(vehicle, hunter.x, hunter.z), side: 1 | -1 = local.across >= 0 ? 1 : -1, along = clamp(local.along, -vehicle.length / 2, vehicle.length / 2);
  const reach = (anchor: IslesHunterClingAnchorV1) => { const p = islesHunterClingPointV1(rules, vehicle, {anchor, along, side}); return Math.hypot(p.x - hunter.x, p.y - hunter.y, p.z - hunter.z); };
  let anchor = options.anchor;
  if (anchor === undefined) anchor = [...offered].sort((a, b) => reach(a) - reach(b))[0];
  else if (!offered.includes(anchor)) return refuse("Ce véhicule n’offre pas cette prise.");
  if (reach(anchor) > rules.grab.reachMeters) return refuse("Trop loin pour s’agripper.");
  const v = velocityOf(vehicle);
  if (Math.hypot(v.vx - hunter.vx, v.vz - hunter.vz) > rules.grab.maxRelativeSpeed) return refuse("Il passe trop vite : cours avec lui ou attends qu’il ralentisse.");
  const noticed = vehicle.length < rules.grab.smallLength && options.random() < rules.grab.noticeChance;
  return {state: {vehicleId: vehicle.id, anchor, along, side, grip: 1 - rules.grab.gripCost, shifting: null, warned: false}, accepted: true,
    message: "Agrippé : " + rules.anchors[anchor].label + "." + (noticed ? " Le conducteur a senti le poids." : ""), noiseMeters: rules.grab.noiseMeters, noticed};
}

/** How much of a hunter the humans see on this hold: a factor on their sight range (1: as if he stood in the open).
 * The cloak hides him, less well in the wind of speed; at a stop people walk close by. */
export function islesHunterClingExposureV1(rules: IslesHunterClingRulesV1, state: IslesHunterClingStateV1, vehicle: IslesVehicleV1, cloaked: boolean): number {
  const spec = rules.anchors[state.anchor];
  let exposure = cloaked ? spec.cloakedExposure : spec.exposure;
  if (cloaked && vehicle.speed >= rules.cloak.shimmerSpeed) exposure *= rules.cloak.shimmerFactor;
  if (vehicle.stopped && vehicle.stopId !== null) exposure *= rules.stopFactor;
  return Math.min(1, exposure);
}

/** What a fall from this hold costs at this speed and height above the ground. */
export function islesHunterClingFallV1(rules: IslesHunterClingRulesV1, state: IslesHunterClingStateV1, vehicle: IslesVehicleV1, heightMeters: number, chosen: boolean): IslesHunterClingFallV1 {
  const f = rules.fall, v = velocityOf(vehicle);
  const raw = Math.max(0, vehicle.speed - f.safeSpeed) * f.damagePerSpeed + Math.max(0, heightMeters - f.safeHeight) * f.damagePerMeter
    + (state.anchor === "dessous" && vehicle.speed > 0 && !chosen ? f.underDamage : 0);
  return {damage: Math.round(raw * (chosen ? f.releaseFactor : 1)), vx: v.vx, vz: v.vz, revealSeconds: chosen ? 0 : f.revealSeconds, noiseMeters: chosen ? 0 : f.noiseMeters};
}

/** Advances a hold by `dt` seconds, between two instants of the same vehicle (`before`, `after`; `after` null when it has left
 * the streamed world). `shiftTo` asks to move to another hold; `release` lets go by choice (a leap, lighter than a fall).
 * `groundY`: height of the ground under the hunter. Returns the state (null once off the vehicle), where the hunter's body is,
 * how exposed he is, and the fall when there is one. */
export function stepIslesHunterClingV1(rules: IslesHunterClingRulesV1, state: IslesHunterClingStateV1, before: IslesVehicleV1, after: IslesVehicleV1 | null,
  input: {dt: number; cloaked: boolean; raining: boolean; healthShare: number; groundY: number; shiftTo?: IslesHunterClingAnchorV1; release?: boolean}):
  {state: IslesHunterClingStateV1 | null; position: {x: number; y: number; z: number; yaw: number; pose: string}; exposure: number; events: IslesHunterClingEventV1[]; fall: IslesHunterClingFallV1 | null} {
  const events: IslesHunterClingEventV1[] = [], dt = Math.max(0, input.dt);
  if (!after || after.id !== state.vehicleId) {
    const position = islesHunterClingPointV1(rules, before, state);
    return {state: null, position, exposure: 1, events: ["lost"], fall: islesHunterClingFallV1(rules, state, before, position.y - input.groundY, true)};
  }
  let next: IslesHunterClingStateV1 = {...state};
  const leave = (chosen: boolean) => {
    const position = islesHunterClingPointV1(rules, after, next);
    return {state: null, position, exposure: 1, events, fall: islesHunterClingFallV1(rules, next, after, position.y - input.groundY, chosen)};
  };
  if (input.release) return leave(true);
  // Moving to another hold: it costs grip at the start, and takes a moment during which the old hold still counts.
  if (next.shifting) {
    const remaining = next.shifting.remaining - dt;
    if (remaining <= 0) { next = {...next, anchor: next.shifting.to, shifting: null}; events.push("shifted"); }
    else next = {...next, shifting: {...next.shifting, remaining}};
  } else if (input.shiftTo && input.shiftTo !== next.anchor && islesHunterClingAnchorsV1(rules, after).includes(input.shiftTo) && next.grip > rules.shift.gripCost) {
    next = {...next, grip: next.grip - rules.shift.gripCost, shifting: {to: input.shiftTo, remaining: rules.shift.seconds}};
  }
  const spec = rules.anchors[next.anchor];
  if (after.stopped) next.grip = Math.min(1, next.grip + rules.grip.regenStopped * dt);
  else if (dt > 0) {
    const jolt = Math.max(0, Math.abs(after.speed - before.speed) / dt - rules.grip.joltFree), turn = Math.abs(wrap(after.yaw - before.yaw)) / dt;
    const wear = (spec.gripDrain + spec.speedDrain * after.speed + spec.joltDrain * jolt + spec.turnDrain * turn)
      * (input.raining ? rules.grip.rainFactor : 1) * (input.healthShare < rules.grip.woundedBelow ? rules.grip.woundedFactor : 1);
    next.grip = Math.max(0, next.grip - wear * dt);
  }
  if (next.grip <= 0) { events.push("fell"); return leave(false); }
  if (next.grip <= rules.grip.warnAt && !next.warned) { next.warned = true; events.push("warn"); }
  else if (next.grip > rules.grip.warnAt && next.warned) next.warned = false;
  return {state: next, position: islesHunterClingPointV1(rules, after, next), exposure: islesHunterClingExposureV1(rules, next, after, input.cloaked), events, fall: null};
}
