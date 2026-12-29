import {BODIES, position, type Vec3} from './solar';
import {starScene} from './starflight';
import {approach,courier,courierName,towing} from './wreckOrbit';
import {sightAlong, type Sight, type Sighted} from './spaceDrive';
import {identified} from './galaxyRoutes';
import {fromBody, voyageInfo, type Voyage} from './voyage';
import {helm, type SpaceLog} from './space';
import {knownHomeSky, nearestStars, placeOf, skyOf, starUnder, type FarSight} from './starfield';

const sub = (a: Vec3, b: Vec3): Vec3 => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z});
/** Where to turn for something outside the glass: a place near its rim, and the angle of the arrow from the top. */
export function edgeOf(forward: Vec3, up: Vec3, offset: Vec3, nose: {x: number; y: number} | null = null): {x: number; y: number; turn: number} {
  const side = {x: forward.y * up.z - forward.z * up.y, y: forward.z * up.x - forward.x * up.z, z: forward.x * up.y - forward.y * up.x}, on = (v: Vec3) => v.x * offset.x + v.y * offset.y + v.z * offset.z;
  // Straight behind, any way round is as short: the pilot is sent to the right.
  const turn = Math.atan2(on(side) || 1e-9, on(up));
  // Around the nose, not the middle of the glass: the eye rides above the hull. To the upper left the course panel is in the way.
  const x = Math.sin(turn), y = Math.cos(turn), rise = y > 0 ? .3 * (1 - Math.min(1, Math.max(0, -x * 3))) : .36;
  return {x: (nose?.x ?? 0) + x * .44, y: (nose?.y ?? 0) + y * rise, turn};
}
export type Outlook = {forward: Vec3; up: Vec3; speed: number; pulsing: boolean; target: string; all: Sighted[]; sight: Sight | null; far: FarSight | null};

/** The stars around the ship, and the one under its nose. A world in front of it comes first. */
const stars = (id?: string) => id ? skyOf(id) : knownHomeSky();
export const farUnder = (forward: Vec3, id: string | undefined, sight: Sight | null) => sight ? null : starUnder(forward, placeOf(id), stars(id));
export const scanned = (log: SpaceLog) => nearestStars(placeOf(log.interstellar?.systemId), stars(log.interstellar?.systemId));

/** Everything a pilot could point at, seen from the ship. The home system has no secret for the clan;
 * elsewhere a body keeps its name to itself until it has been scanned, reached or recorded. */
export function outlook(log: SpaceLog, jd: number, signals: readonly Sighted[] = []): Outlook | null {
  const f = log.interstellar;
  if (log.boarding || log.exo || log.interior || log.berth || log.order === 'surface') return null;
  if (f) {
    if (f.mode === 'docked') return null;
    const {system, relative} = starScene(f), speed = Math.hypot(f.velocity.x, f.velocity.y, f.velocity.z), pulsing = f.mode === 'boost';
    const w=courier(log);
    const all: Sighted[] = [
      ...system.bodies.map(b => ({id: b.id, kind: b.kind, name: b.name, known: identified(log, b.id), radius: b.radius, offset: sub(relative(b.id), f.position)})),
      ...system.suns.map(s => ({id: s.id, kind: 'star', name: s.name, known: true, radius: s.radius, offset: sub(relative(s.id), f.position)})),
      ...(w&&!towing(w)?[{id:'courier',kind:'signal',known:true,name:(w.settled?'Prise · ':'SOS · ')+courierName(w),radius:0,offset:approach(w,f).delta}]:[]),
      ...signals,
    ];
    const sight = sightAlong(f.forward, speed, pulsing, all.filter(b => b.kind !== 'rock'&&b.id!=='courier'));
    return {forward: f.forward, up: f.up, speed, pulsing, target: f.target, all, sight, far: f.leg ? null : farUnder(f.forward, f.systemId, sight)}; // Nobody sets a course for a rock.
  }
  const v: Voyage = log.voyage ?? fromBody(helm(log), log.body ?? 'earth', jd, !!log.skiff), info = voyageInfo(v, jd), pulsing = v.mode === 'boost';
  const all: Sighted[] = BODIES.map(b => ({id: b.id, kind: b.id === 'sun' ? 'star' : 'planet', name: b.name, known: true, radius: b.radius, offset: sub(position(b.id, jd), v.position)}));
  const sight = sightAlong(v.forward, info.speed, pulsing, all);
  return {forward: v.forward, up: v.up, speed: info.speed, pulsing, target: log.voyage ? v.target : log.star ?? '', all, sight, far: v.jump || !log.free ? null : farUnder(v.forward, undefined, sight)};
}
