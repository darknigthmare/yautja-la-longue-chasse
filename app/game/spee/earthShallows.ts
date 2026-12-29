/** Temporary flood stages from the field stories. No changes to the datum,
 * charts, bathymetry, DEM samples or collision outside an active sortie. */
import type {FieldScene} from './earthCast';
import {surfaceHeight} from './planetSurface';
import {dutyPoint} from './earthTraverse';
import {inverseGeo,type LatLon} from './planetGeodesy';
import {WADE} from './earthFlood';

const wetlands=new Map<string,[number,number]>([
  ['01B',[11.2,.23]],['02A',[9,.18]],['02B',[10,.22]],['02C',[13,.19]],['03B',[10.6,.21]],
  ['04B',[10.2,.22]],['05A',[9,.21]],['05B',[8.9,.23]],['P1',[9.5,.15]],['P2',[11,.19]],
  ['P3',[11.3,.24]],['P4',[10,.23]],['P5',[10,.23]],
]);
export function marshOf(scene:FieldScene){
  const {c,g,op}=scene;
  if(op)return;
  const id=(c.hunt?.sourceId??c.id).slice(5);
  const wet=wetlands.get(id);
  if(!wet)return;
  const [radius,depth]=wet;
  return {id,radius,depth,centre:dutyPoint(g,c.goals.at(-1)!.at,1.51)};
}
export type Marsh=NonNullable<ReturnType<typeof marshOf>>;
export function waterline(w:Marsh,site:FieldScene){
  const v=site.v,elapsed=(v?.turn??0)*1.5+site.seconds;
  const stage=w.id==='01B'?Math.min(.109,.0091*elapsed):.047*Math.sin(elapsed*.34);
  return surfaceHeight(w.centre.lat,w.centre.lon)+w.depth+stage;
}
export function localDepth(w:Marsh,at:LatLon,level:number){
  const {metres,heading}=inverseGeo(w.centre,at);
  const d=metres/w.radius;
  const bank=1-d+.064*Math.sin(heading*4)+.036*Math.sin(heading*7+1.443);
  if(bank<=0)return 0;
  const floor=surfaceHeight(at.lat,at.lon);
  return Math.max(0,Math.min(WADE-.022,level-floor,bank*1.13));
}
