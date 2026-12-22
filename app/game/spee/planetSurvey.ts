import { landingPad, type LandingPad } from './planetFlight.ts';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import { advanceGeo, type LatLon } from './planetGeodesy.ts';
import { surfacePoint } from './planetSurface.ts';

type Site=LatLon & {distance:number;heading:number;pad:LandingPad};
type Fix=ReturnType<typeof advanceGeo>;

const rings=[45,125,225,375,600,900,1400,2100,3200,4800,7200,10800,16200,24300,36500,55000,83000,125000,187500,250000];
const directions=32, step=2*Math.PI/directions;
const corridor=85, margin=125;

function eligible(point:Fix,distance:number,offset:number,spec?:FlagshipHullSpec):Site|null {
  const pad=landingPad(point,false,spec);
  if(!pad||pad.block) return null;
  // The guidance system transports the initial heading along the geodesic
  // and turns progressively into its course. Check both ends of that arc
  // and intermediate headings, including both turn directions for a U-turn.
  const turn=Math.abs(offset)===Math.PI?2*Math.PI:offset;
  const samples=Math.ceil(Math.abs(turn)/(step*2));
  for(let i=1;i<=samples;i++) {
    const heading=point.heading-turn*i/samples;
    if(landingPad({lat:point.lat,lon:point.lon,heading},false,spec)?.block!==null) return null;
  }
  return {...point,distance,pad};
}

/** Search up to 250 km without changing flight state. Distance is on the
 * ellipsoid, heading is the course at arrival, clockwise from north. */
export function surveyPad(p:LatLon,heading:number,spec?:FlagshipHullSpec):Site|null {
  const origin=advanceGeo(p,heading,0);
  const start=surfacePoint(origin.lat,origin.lon);
  if(!start.wet&&start.shore>=corridor) {
    const here=eligible(origin,0,0,spec);
    if(here) return here;
  }
  const near=new Uint8Array(directions).fill(Number(start.wet||start.shore<margin));
  let previous=0;
  for(const radius of rings) {
    let best:Site|null=null;
    for(let i=0;i<directions;i++) {
      // Alternating bearings yield a deterministic preference for the nose
      // of the ship when two sites have the same distance.
      const offset=(i%2?(i+1)/2:-i/2)*step;
      const bearing=origin.heading+offset;
      const edge=advanceGeo(origin,bearing,radius);
      const surface=surfacePoint(edge.lat,edge.lon);
      const crossing=near[i]&&!surface.wet&&surface.shore>=margin;
      near[i]=Number(surface.wet||surface.shore<margin);
      if(surface.wet||surface.shore<corridor) continue;
      if(crossing) {
        // Keep a known dry endpoint even on a concave or broken shoreline.
        // The largest interval needs at most thirteen bisections.
        let low=previous,high=radius,inside=edge;
        while(high-low>8) {
          const middle=(low+high)/2;
          const trial=advanceGeo(origin,bearing,middle);
          const bank=surfacePoint(trial.lat,trial.lon);
          if(!bank.wet&&bank.shore>=margin) {high=middle;inside=trial;}
          else low=middle;
        }
        if(high<radius&&(!best||high<best.distance)) {
          best=eligible(inside,high,offset,spec)??best;
        }
      }
      if(!best) best=eligible(edge,radius,offset,spec);
    }
    if(best) return best;
    previous=radius;
  }
  return null;
}
