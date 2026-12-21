// PR1 : reliefs mesurés livrés par PR2
import {BODY} from './solar.ts';

type Origin={lat:number;lon:number};
export type MappedBody='moon'|'mars'|'mercury'|'venus'|'ceres'|'enceladus';
export const BODY_DEM_CREDIT='';
export const hasBodyDEM=(id:string):id is MappedBody=>{void id;return false;};

// The two SPICE meshes deviate by several percent from a sphere.
// Atlas picking and GLSL must use the same number of ray refinements.
export const demIterations=(id:string)=>id==='ceres'||id==='enceladus'?5:2;

export function bodyDemCacheStats():{ids:(keyof typeof BODY)[];bytes:number}{
  return {ids:[] as string[],bytes:0};
}

export function bodyHeight(id:string,lat:number,lon:number){
  void id;void lat;void lon;
  return 0;
}

export function bodyShade(id:string,lat:number,lon:number){
  void id;void lat;void lon;
  return 1;
}

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function bodyCameraOffset(id:string,lat:number,lon:number,altitude:number){
  if(altitude>=110000)return 0;
  const t=clamp((altitude-25000)/85000,0,1);
  return bodyHeight(id,lat,lon)*(1-t*t*(3-2*t));
}

export function bodyRaster(id:string):{data:Uint8Array;width:number;height:number;scale:number}|null{
  void id;
  return null;
}

export function bodyRelief(id:string,origin:Origin):((x:number,z:number)=>number)|null{
  void id;void origin;
  return null;
}

export function bodyPatch(id:string,origin:Origin):(x:number,z:number)=>{height:number;shade:number}{
  void id;void origin;
  return ()=>({height:0,shade:1});
}

export function bodyFineRelief(id:string,origin:Origin):((x:number,z:number)=>number)|null{
  void id;void origin;
  return null;
}
