import {fabric} from './earthFabric.ts';
import {estimateRevision,groundAt,townAt,type Ground} from './streamedRegions.ts';
import {worldCover} from './worldCover.ts';

/** Fraction of the ground rendered as man-made cover, independent of the
 * height lattice. Roof estimates must never level a street, displace the
 * player or flatten a DEM. Keep land use, parks and crops authoritative. */
export function paving(lat:number,lon:number,land:Ground|''=groundAt(lat,lon)?.kind??''){
  if(land)return land==='built'?1:0;
  const local=townAt(lat,lon)?.weight??0;
  if(local>.94||!fabric.hasData())return local;
  const measure=fabric.at(lat,lon);
  if(!measure)return local;
  const t=Math.min(1,Math.max(0,(measure.fraction-1.6)/26));
  return Math.max(local,t*(2-t)*.96);
}

export const coverRevision=()=>worldCover.revision()+fabric.revision()+estimateRevision();
