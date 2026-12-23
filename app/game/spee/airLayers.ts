import data from './data/airLayers.json' with {type:'json'};
import type {StarNode} from './starCatalog';

export type AirLayer=(typeof data.layers)[number];
type Air=Pick<StarNode,'radius'|'kind'>;
const ramp=(v:number,a:number,b:number)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
/** A small world holds a thinner coat of air: every height shrinks with it. */
export const airScale=(b:Air)=>Math.min(1,Math.max(data.leastScale,b.radius/data.referenceRadiusM));
export const airStrength=(b:Air)=>b.kind==='moon'?data.moonStrength:1;
/** The layer a craft is flying through, or null once it has left them all. */
export function airLayer(b:Air,altitude:number):AirLayer|null{
  const k=airScale(b);
  return data.layers.find(l=>altitude<l.topM*k)??null;
}
/** The sky of the ground hands over to the sky of space between these heights. */
export const seenFromAbove=(altitude:number)=>ramp(altitude,data.fade.fromM,data.fade.toM);
/** How hot the air burns around the hull: it takes speed, and air that is neither thick nor gone. */
export function entryHeat(b:Air,altitude:number,speed:number){
  const h=data.heat,k=airScale(b);
  return airStrength(b)**.5*ramp(altitude,h.lowM*k,h.bestM*k)*(1-ramp(altitude,h.bestM*k,h.highM*k))*ramp(Math.log(1+Math.abs(speed)),Math.log(h.leastMps),Math.log(h.fullMps));
}
export const auroraHues=(seed:number)=>data.aurora[seed%data.aurora.length] as [number,number];
