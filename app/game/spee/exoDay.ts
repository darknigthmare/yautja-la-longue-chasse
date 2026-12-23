import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {rotateBody, surfaceFrame, type ExoPoint} from './exoTerrain';
import {starScene} from './starflight';
import type {SpaceLog} from './space';

/** Height of the main sun over the ground of a place, as a sine: the same light as the one that the scene draws. */
export function sunHigh(log: Pick<SpaceLog, 'interstellar'>, world: ExoWorld, p: ExoPoint) {
  const f = log.interstellar!, b = exoHuntBody(world)!, {system, relative} = starScene(f), sun = relative(system.suns[0].id), here = relative(b.id);
  const up = rotateBody(surfaceFrame(p).up, b, f.time), d = {x: sun.x - here.x, y: sun.y - here.y, z: sun.z - here.z};
  return (up.x * d.x + up.y * d.y + up.z * d.z) / Math.hypot(d.x, d.y, d.z);
}
/** 0 in full day, 1 at night, with a long dusk between them. */
export const darkAt = (high: number) => { const t = Math.min(1, Math.max(0, (.16 - high) / .3)); return t * t * (3 - 2 * t); };
