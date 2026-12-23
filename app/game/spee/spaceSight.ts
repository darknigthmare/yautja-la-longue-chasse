import {BODIES, position, type Vec3} from './solar';
import {starScene} from './starflight';
import {sightAlong, type Sight, type Sighted} from './spaceDrive';
import {identified} from './galaxyRoutes';
import {fromBody, voyageInfo, type Voyage} from './voyage';
import {helm, type SpaceLog} from './space';

const sub = (a: Vec3, b: Vec3): Vec3 => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z});
export type Outlook = {forward: Vec3; up: Vec3; speed: number; pulsing: boolean; target: string; all: Sighted[]; sight: Sight | null};

/** Everything a pilot could point at, seen from the ship. The home system has no secret for the clan;
 * elsewhere a body keeps its name to itself until it has been scanned, reached or recorded. */
export function outlook(log: SpaceLog, jd: number): Outlook | null {
  const f = log.interstellar;
  if (log.exo || log.interior || log.berth || log.order === 'surface') return null;
  if (f) {
    if (f.mode === 'docked') return null;
    const {system, relative} = starScene(f), speed = Math.hypot(f.velocity.x, f.velocity.y, f.velocity.z), pulsing = f.mode === 'boost';
    const all: Sighted[] = [
      ...system.bodies.map(b => ({id: b.id, kind: b.kind, name: b.name, known: identified(log, b.id), radius: b.radius, offset: sub(relative(b.id), f.position)})),
      ...system.suns.map(s => ({id: s.id, kind: 'star', name: s.name, known: true, radius: s.radius, offset: sub(relative(s.id), f.position)})),
    ];
    return {forward: f.forward, up: f.up, speed, pulsing, target: f.target, all, sight: sightAlong(f.forward, speed, pulsing, all)};
  }
  const v: Voyage = log.voyage ?? fromBody(helm(log), log.body ?? 'earth', jd, !!log.skiff), info = voyageInfo(v, jd), pulsing = v.mode === 'boost';
  const all: Sighted[] = BODIES.map(b => ({id: b.id, kind: b.id === 'sun' ? 'star' : 'planet', name: b.name, known: true, radius: b.radius, offset: sub(position(b.id, jd), v.position)}));
  return {forward: v.forward, up: v.up, speed: info.speed, pulsing, target: log.voyage ? v.target : log.star ?? '', all, sight: sightAlong(v.forward, info.speed, pulsing, all)};
}
