/** V262 · Deterministic original glide model. No renderer, terrain singleton or save writes. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import type { TerrainPointV231, TerrainSampleV231 } from './homeworldTerrainV231';
import canopyArt from '../data/canopyGliderV260.json';

export const CANOPY_FLIGHT_FLAG_V262 = 16384;
export const CANOPY_FLIGHT_V262 = Object.freeze({ step: 1 / 60, minDrop: 40, launchLookahead: 72,
  launchClearance: 12, trimSpeed: 78, diveSpeed: 108, flareSpeed: 43, stallSpeed: 36,
  maxAltitude: 420, radius: 20, wingHalfSpan: canopyArt.registration.width / 2, safeSink: 16 });
export interface CanopyFlightStateV262 {
  phase: 'grounded' | 'gliding' | 'stalled';
  altitude: number; groundElevation: number; verticalSpeed: number; airspeed: number; bank: number;
  held: boolean; mountedTicks: number; flights: number; flightTicks: number; flightDistance: number;
  landings: number; hardLandings: number; currentTicks: number; currentId: string | null;
}
export interface CanopyLaunchSiteV262 extends TerrainPointV231 {
  id: string; label: string; heading: number; elevation: number; drop: number;
  current: TerrainPointV231 & { radius: number; lift: number; ceiling: number };
}
export interface CanopyFlightEnvironmentV262 {
  sample: (p: TerrainPointV231) => TerrainSampleV231;
  clear: (p: TerrainPointV231, altitude: number, from: TerrainPointV231, heading?: number, bank?: number) => boolean;
  landable: (p: TerrainPointV231) => boolean;
  current: (p: TerrainPointV231, altitude: number) => { id: string; lift: number } | null;
}
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const towards = (a: number, b: number, delta: number) => a < b ? Math.min(b, a + delta) : Math.max(b, a - delta);
const point = (p: TerrainPointV231, angle: number, distance: number) => ({ x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance });
export const createCanopyFlightV262 = (): CanopyFlightStateV262 => ({ phase: 'grounded', altitude: 0, groundElevation: 0,
  verticalSpeed: 0, airspeed: 0, bank: 0, held: false, mountedTicks: canopyArt.transitionTicks, flights: 0, flightTicks: 0, flightDistance: 0,
  landings: 0, hardLandings: 0, currentTicks: 0, currentId: null });
export const canopyFlightEnabledV262 = (s: Partial<OpenWorldStateV225>) => (s.canopyFlightVersion === 262 || s.canopyFlightVersion === 263 || s.canopyFlightVersion === 264) &&
  s.worldVersion === 231 && s.roadNetworkVersion === 237 && s.traversalMobilityVersion === 238 &&
  s.modelId === 'canopy_glider' && !s.isMount;
export const canopyAirborneV262 = (s: Partial<OpenWorldStateV225>): boolean => canopyFlightEnabledV262(s) &&
  s.mode === 'vehicle' && !!s.canopyFlightV262 && s.canopyFlightV262.phase !== 'grounded';
export const canopyGroundClearanceV262 = (s: Partial<OpenWorldStateV225>): number => canopyAirborneV262(s)
  ? Math.max(0, s.canopyFlightV262!.altitude - s.canopyFlightV262!.groundElevation) : 0;


export function canopyLaunchActionV262(s: OpenWorldStateV225, env: CanopyFlightEnvironmentV262): { available: boolean; reason: string | null; label: string } {
  const denied = (reason: string) => ({ available: false, reason, label: 'Prendre le vent' });
  if (!canopyFlightEnabledV262(s)) return denied('Ce départ ne permet pas le vol du Canopy.');
  if (canopyAirborneV262(s)) return denied('Plané en cours : ralentis au-dessus d’un sol dégagé pour atterrir.');
  if (s.mode !== 'vehicle' || s.mobilityV238?.parked || s.canopyCarryV262?.carried || s.canopyCarryV262?.gesture) return denied('Pose le Canopy, puis reprends son harnais pour voler.');
  if ((s.canopyFlightV262?.mountedTicks ?? 0) < canopyArt.transitionTicks) return denied('Laisse les ailes se déployer avant de prendre le vent.');
  if (s.condition <= 0 || s.health <= 0) return denied('Le pilote et le harnais doivent pouvoir voler.');
  if (s.convoy?.loaded && !s.convoy.delivered) return denied('Le Canopy ne décolle pas avec un convoi chargé.');
  const g = env.sample(s), end = point(s, s.heading, CANOPY_FLIGHT_V262.launchLookahead);
  if (!env.landable(s) || g.elevation - env.sample(end).elevation < CANOPY_FLIGHT_V262.minDrop)
    return denied('Rejoins le bord d’une hauteur et oriente le harnais vers le vide.');
  for (let d = 12; d <= CANOPY_FLIGHT_V262.launchLookahead; d += 12)
    if (!env.clear(point(s, s.heading, d), g.elevation + CANOPY_FLIGHT_V262.launchClearance, s, s.heading, 0)) return denied('Un obstacle ferme la trajectoire de lancement.');
  return { available: true, reason: null, label: 'Prendre le vent' };
}
/** Mutates only the freshly cloned simulation state. True owns this tick's movement,
 * energy and heat, including touchdown. All other vehicles keep their old path. */
export function stepCanopyFlightV262(s: OpenWorldStateV225, input: OpenTravelInputV232, events: OpenEventV225[], env: CanopyFlightEnvironmentV262): boolean {
  if (!canopyFlightEnabledV262(s) || !s.canopyFlightV262) return false;
  const f = s.canopyFlightV262, dt = CANOPY_FLIGHT_V262.step;
  f.mountedTicks = s.mode === 'vehicle' ? Math.min(canopyArt.transitionTicks, f.mountedTicks + 1) : 0;
  const pressed = !!input.launchCanopyV262 && !f.held; f.held = !!input.launchCanopyV262;
  if (!canopyAirborneV262(s)) {
    f.groundElevation = env.sample(s).elevation; f.altitude = f.groundElevation; f.bank = 0; f.verticalSpeed = 0; f.airspeed = 0; f.currentId = null;
    if (!pressed) return false;
    const action = canopyLaunchActionV262(s, env);
    if (!action.available) { s.log = action.reason!; events.push({ type: 'mobility', accepted: false, text: s.log }); return false; }
    f.phase = 'gliding'; f.altitude += CANOPY_FLIGHT_V262.launchClearance; f.airspeed = CANOPY_FLIGHT_V262.trimSpeed;
    f.flights++; s.log = 'Canopy lancé : plané sans énergie. Avancer pique, reculer arrondit, frein ralentit.';
    events.push({ type: 'mobility', accepted: true, text: s.log });
  }
  const wasStalled = f.phase === 'stalled';
  const target = input.brake ? 24 : input.throttle > 0 ? CANOPY_FLIGHT_V262.diveSpeed : input.throttle < 0 ? CANOPY_FLIGHT_V262.flareSpeed : CANOPY_FLIGHT_V262.trimSpeed;
  f.airspeed = towards(f.airspeed, target, (input.brake ? 24 : input.throttle > 0 ? 20 : 13) * dt);
  f.phase = f.airspeed < CANOPY_FLIGHT_V262.stallSpeed ? 'stalled' : 'gliding';
  f.bank = towards(f.bank, input.steer * .48, 1.8 * dt);
  const turn = input.steer * (f.phase === 'stalled' ? .4 : 1.12) * dt;
  s.heading = Math.atan2(Math.sin(s.heading + turn), Math.cos(s.heading + turn));
  const current = env.current(s, f.altitude); f.currentId = current?.id ?? null; if (current && current.lift > 0) f.currentTicks++;
  const sink = f.phase === 'stalled' ? 34 : input.throttle > 0 ? 19 : input.throttle < 0 ? 5 : 8;
  f.verticalSpeed = towards(f.verticalSpeed, (current?.lift ?? 0) - sink - Math.abs(f.bank) * 9, 24 * dt);
  f.altitude = Math.min(CANOPY_FLIGHT_V262.maxAltitude, f.altitude + f.verticalSpeed * dt);
  const next = point(s, s.heading, f.airspeed * dt);
  s.hitCooldown = Math.max(0, s.hitCooldown - dt); s.heat = clamp(s.heat - 6 * dt, 0, 100);
  s.overheated = s.heat >= 98 || (s.overheated && s.heat > 40);
  if (!env.clear(next, Math.max(f.altitude, env.sample(s).elevation), s, s.heading, f.bank)) {
    if (s.hitCooldown === 0) { s.condition = clamp(s.condition - 4 - f.airspeed * .05, 0, 100); s.impacts++; s.hitCooldown = .8;
      s.log = 'Le Canopy heurte un obstacle : redresse et cherche un sol dégagé.'; events.push({ type: 'mobility', accepted: false, text: s.log }); }
    s.heading = Math.atan2(Math.sin(s.heading + Math.PI * .72), Math.cos(s.heading + Math.PI * .72));
    f.airspeed = Math.max(24, f.airspeed * .6);
  } else {
    const moved = Math.hypot(next.x - s.x, next.y - s.y); s.x = next.x; s.y = next.y;
    s.distance += moved; f.flightDistance += moved; if (s.mobilityV238) s.mobilityV238.transportDistance += moved;
  }
  const actualGround = env.sample(s); f.groundElevation = actualGround.elevation;
  if (f.altitude <= actualGround.elevation) {
    const safe = env.landable(s), impact = Math.abs(f.verticalSpeed), hard = impact > CANOPY_FLIGHT_V262.safeSink;
    f.phase = 'grounded'; f.altitude = actualGround.elevation; f.verticalSpeed = 0; f.airspeed = 0; f.bank = 0; f.currentId = null;
    f.landings++; if (hard || !safe) f.hardLandings++;
    if (!safe) { s.condition = 0; s.log = 'Atterrissage impossible sur ce terrain : Canopy hors d’usage. Termine la sortie pour récupérer le chasseur.'; }
    else if (hard) { s.condition = clamp(s.condition - Math.min(28, (impact - CANOPY_FLIGHT_V262.safeSink) * 1.1), 0, 100); s.log = 'Atterrissage dur : le harnais a encaissé le choc.'; }
    else s.log = 'Canopy posé. Tu peux descendre, laisser les ailes se replier et reprendre le harnais.';
    events.push({ type: 'mobility', accepted: safe, text: s.log });
  } else if (!wasStalled && f.phase === 'stalled') { s.log = 'Décrochage : avance pour reprendre de la vitesse ; le Canopy perd de la hauteur.';
    events.push({ type: 'mobility', accepted: false, text: s.log }); }
  s.speed = f.phase === 'grounded' ? 0 : f.airspeed; s.elevation = f.altitude; f.flightTicks++;
  // Deliberately no energy change. Lift is environmental; boost supplies no thrust.
  return true;
}
