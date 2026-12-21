import * as T from 'three';
import type { PlanetFrame } from './planetFrame.ts';

/** Fog for the last kilometres of air, shared by local geometry and the limb. */
export function planetHaze(frame:PlanetFrame,sun:T.Vector3) {
  const daylight=T.MathUtils.smoothstep(sun.y,-.145,.24);
  const sunset=Math.exp(-Math.abs(sun.y+.008)*11);
  const color=frame.thermal?new T.Color(0x1e4358):
    new T.Color(0x101e39).lerp(new T.Color(0xaccfe4),daylight).lerp(new T.Color(0xe59577),.63*sunset);
  // A thinning atmosphere lets distant mountains emerge during the climb.
  const height=Math.max(0,frame.altitude);
  const density=1/(29_000+height*(3+height/2300));
  return {color,density};
}

/** The integrated sky already contains extinction. Apply this short-range
 * addition only to geometry passing through the same local water droplets. */
export function cloudMist(clearDensity:number,immersion:number){
  return Math.hypot(clearDensity,immersion*.00108);
}
