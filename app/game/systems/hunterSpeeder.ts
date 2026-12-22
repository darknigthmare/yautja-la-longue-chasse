import type { HomeworldVec2 } from './homeworldCity';

// Original Hunter Speeder (vehicle catalogue V33, #6). The hull follows the
// existing causeway, with enough lateral travel to choose a line in the fords.
type Route = readonly HomeworldVec2[];
export const SPEEDER_QUAYS = { city: 620, village: 17940 } as const;
export const SPEEDER_FORDS = [
  { start: 1630, end: 2760, snag: 2100, pass: 1 },
  { start: 16350, end: 17420, snag: 16800, pass: -1 },
] as const;
export const SPEEDER_REACH = 110;
const TEST_END = 1450;
const LANE = 56;
const CLEARANCE = 36;
const NOSE = 126;
const TOP_SPEED = 850;
const BRAKE = 30;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
const axis = (value?: number) => value && Number.isFinite(value) ? clamp(value, -1, 1) : 0;

export interface HunterSpeeder {
  x: number;
  y: number;
  facing: -1 | 1;
  dock: keyof typeof SPEEDER_QUAYS | null;
  mounted: boolean;
  briefed: boolean;
  trained: boolean;
  ignition: number;
  speed: number;
  braking: boolean;
  brakeTest: boolean;
  cargo: 'sensor' | 'record' | null;
  sensorDelivered: boolean;
  recordReturned: boolean;
  distance: number;
  ridingTicks: number;
}
export function speederCentre(route: Route, x: number) {
  const i = route.findIndex(p => p.x >= x);
  if (i <= 0) return route[0].y;
  const a = route[i - 1], b = route[i];
  return a.y + (x - a.x) * (b.y - a.y) / (b.x - a.x);
}
export function createSpeeder(route: Route): HunterSpeeder {
  const x = SPEEDER_QUAYS.city;
  return { x, y: speederCentre(route, x), facing: 1, dock: 'city', mounted: false, briefed: false,
    trained: false, ignition: 0, speed: 0, braking: false, brakeTest: false, cargo: null,
    sensorDelivered: false, recordReturned: false, distance: 0, ridingTicks: 0 };
}
export function speederFord(x: number) {
  return SPEEDER_FORDS.find(f => x >= f.start && x <= f.end);
}
export function nearSpeeder(s: HunterSpeeder, p: HomeworldVec2) {
  return Math.hypot(s.x - p.x, s.y - p.y) <= SPEEDER_REACH;
}
function quayAt(x: number) {
  return x === SPEEDER_QUAYS.city ? 'city' : x === SPEEDER_QUAYS.village ? 'village' : null;
}
export function cargoAction(s: HunterSpeeder) {
  if (s.mounted || !s.briefed || s.recordReturned) return null;
  if (s.dock === 'city') {
    if (s.cargo === 'record') return 'Remettre le relevé';
    if (!s.sensorDelivered && !s.cargo) return 'Charger le capteur';
  }
  if (s.dock === 'village') {
    if (s.cargo === 'sensor') return 'Livrer le capteur';
    if (s.sensorDelivered && !s.cargo) return 'Charger le relevé';
  }
  return null;
}
export function handleCargo(s: HunterSpeeder) {
  if (!cargoAction(s)) return;
  if (s.cargo === 'sensor') s.sensorDelivered = true;
  else if (s.cargo === 'record') s.recordReturned = true;
  s.cargo = s.cargo ? null : s.dock === 'city' ? 'sensor' : 'record';
}
export function speederAction(s: HunterSpeeder) {
  if (!s.briefed) return 'Formation au pilotage';
  if (!s.mounted) return 'Monter sur le Speeder';
  if (s.speed) return s.braking ? null : 'Freiner';
  if (speederFord(s.x)) return null;
  return quayAt(s.x) ? 'Amarrer et descendre' : 'Stationner et descendre';
}
export function interactWithSpeeder(s: HunterSpeeder) {
  if (!speederAction(s)) return;
  if (!s.briefed) s.briefed = true;
  else if (!s.mounted) { s.mounted = true; s.dock = null; }
  else if (s.speed) {
    s.braking = true;
    s.brakeTest = !s.trained && Math.abs(s.speed) >= 100;
  } else {
    s.mounted = false;
    s.dock = quayAt(s.x);
    s.ignition = 0;
  }
}
function blocked(x: number, offset: number) {
  return SPEEDER_FORDS.some(f => Math.abs(x - f.snag) < NOSE && offset * f.pass < CLEARANCE);
}
export function driveSpeeder(s: HunterSpeeder, route: Route, input: { x?: number; y?: number }) {
  s.ridingTicks++;
  if (s.ignition < 30) { s.ignition++; return; }
  const throttle = axis(input.x), steer = axis(input.y);
  const oldOffset = s.y - speederCentre(route, s.x);
  const offset = clamp(oldOffset + steer * (s.cargo ? 3 : 4), -LANE, LANE);
  const lateral = blocked(s.x, offset) ? oldOffset : offset;
  const limit = !s.trained ? 210 : speederFord(s.x) ? 510 : TOP_SPEED;
  const target = s.braking ? 0 : throttle * limit * (s.cargo ? .8 : 1);
  const change = s.braking ? BRAKE : !target || target * s.speed < 0 ? 16 : s.cargo ? 8 : 12;
  s.speed += clamp(target - s.speed, -change, change);
  // The hull faces the actual movement until the thrust overcomes inertia.
  if (s.speed * s.facing < 0) s.facing = s.speed < 0 ? -1 : 1;
  const end = s.trained ? SPEEDER_QUAYS.village : TEST_END;
  const candidate = s.x + s.speed / 60;
  let x = clamp(candidate, SPEEDER_QUAYS.city, end);
  if (blocked(x, lateral)) { x = s.x; s.speed = 0; }
  if (candidate <= SPEEDER_QUAYS.city || candidate >= end) s.speed = 0;
  if (s.speed === 0) {
    if (s.brakeTest) s.trained = true;
    s.braking = s.brakeTest = false;
  }
  const y = speederCentre(route, x) + lateral;
  s.distance += Math.hypot(x - s.x, y - s.y);
  s.x = x; s.y = y;
}

export function validSpeeder(value: unknown, route: Route): value is HunterSpeeder {
  if (!value || typeof value !== 'object') return false;
  const s = value as HunterSpeeder;
  if (![s.briefed, s.mounted, s.trained, s.braking, s.brakeTest, s.sensorDelivered, s.recordReturned].every(b => typeof b === 'boolean')
    || ![s.x, s.y, s.speed, s.distance].every(Number.isFinite) || !Number.isSafeInteger(s.ridingTicks) || s.ridingTicks < 0
    || s.ridingTicks < s.ignition || s.trained && (s.ridingTicks < 40 || s.distance < 5)
    || !Number.isInteger(s.ignition) || s.ignition < 0 || s.ignition > 30 || (s.facing !== 1 && s.facing !== -1)
    || s.x < SPEEDER_QUAYS.city || s.x > (s.trained ? SPEEDER_QUAYS.village : TEST_END)
    || s.distance + .001 < s.x - SPEEDER_QUAYS.city || s.distance > 17 * s.ridingTicks
    || Math.abs(s.speed) > (s.trained ? TOP_SPEED : 210) * (s.cargo ? .8 : 1)
    || s.speed * s.facing < 0 || (s.speed !== 0 && s.ignition !== 30)
    || (s.braking && !s.speed) || (s.brakeTest && (s.trained || !s.braking))
    || (!s.mounted && (s.ignition !== 0 || !!speederFord(s.x)))
    || s.dock !== (s.mounted ? null : quayAt(s.x))) return false;
  const offset = s.y - speederCentre(route, s.x);
  if (Math.abs(offset) > LANE + .001 || blocked(s.x, offset)) return false;
  if (!s.briefed && (s.mounted || s.trained || s.cargo || s.ridingTicks || offset !== 0 || s.facing !== 1)) return false;
  if (s.cargo !== null && s.cargo !== 'sensor' && s.cargo !== 'record') return false;
  if ((s.cargo === 'sensor' && s.sensorDelivered) || (s.cargo === 'record' && !s.sensorDelivered)
    || (s.recordReturned && (!s.sensorDelivered || s.cargo !== null))) return false;
  const length = SPEEDER_QUAYS.village - SPEEDER_QUAYS.city;
  if (s.sensorDelivered && (!s.trained || s.distance < length) || s.recordReturned && s.distance < length * 2) return false;
  return true;
}

// A checkpoint may cover several simulation steps. Only measured travel on
// board may exceed the walking budget, never a passenger's field evidence.
export function speederTravel(a: HunterSpeeder, b: HunterSpeeder, elapsed: number) {
  const ticks = b.ridingTicks - a.ridingTicks, distance = b.distance - a.distance;
  if (ticks < 0 || ticks > elapsed || distance < 0 || distance > ticks * 17 + .001
    || Math.hypot(b.x - a.x, b.y - a.y) > distance + .001
    || (!a.mounted && !b.mounted && (ticks || distance))
    || (a.briefed && !b.briefed) || (a.trained && !b.trained)
    || (a.sensorDelivered && !b.sensorDelivered) || (a.recordReturned && !b.recordReturned)) return null;
  if (a.cargo !== b.cargo || a.sensorDelivered !== b.sensorDelivered || a.recordReturned !== b.recordReturned) {
    const expected = { ...a };
    handleCargo(expected);
    if (!elapsed || b.mounted || b.dock !== a.dock || b.cargo !== expected.cargo
      || b.sensorDelivered !== expected.sensorDelivered || b.recordReturned !== expected.recordReturned) return null;
  }
  if (a.mounted !== b.mounted && (b.ignition !== 0 || b.speed !== 0 || !a.briefed)) return null;
  if (!a.trained && b.trained && (!a.brakeTest || !ticks)) return null;
  if (!elapsed && JSON.stringify(a) !== JSON.stringify(b)) return null;
  return { ticks, distance: distance + (a.mounted !== b.mounted ? SPEEDER_REACH : 0) };
}
