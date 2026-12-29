import type {osmRegion} from './osm.ts';

import {coverGround} from './worldCover.ts';

export type Survey=NonNullable<ReturnType<typeof osmRegion>>;
/** Vector tiles in service around the eye, by address. Relief, walls and roads all read this one register. */
export const streamedRegions=new Map<string,Survey>();
// Reconstructions never claim water, names, surveyed roads or addresses.
// Keep this registry distinct so a real MVT remains eligible for streaming.
export const estimatedRegions=new Map<string,Survey>();
let estimates=0;
export const estimateRevision=()=>estimates;
export function publishEstimate(key:string,data?:Survey){
  const before=estimatedRegions.get(key);
  if(before===data)return false;
  if(data)estimatedRegions.set(key,data);
  else estimatedRegions.delete(key);
  estimates++;
  return true;
}
export function estimateAt(lat:number,lon:number){
  if(!estimatedRegions.size||Math.abs(lat)>85.05113)return;
  return estimatedRegions.get('14/'+Math.floor(column(lon)/32)+'/'+Math.floor(row(lat)/32));
}
let waters=0;
/** Moves each time a tile comes in or leaves: whatever stands on the relief is laid again. */
export const waterRevision=()=>waters;

// A lattice shared by all tiles, some forty metres wide: how closely each place is built.
const span=2**14*32,rad=Math.PI/180;
const built=new Map<number,number>();
const column=(lon:number)=>((lon+180)%360+360)%360/360*span;
const row=(lat:number)=>(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*span;
const key=(i:number,j:number)=>j*span+(i+span)%span;
/** Middle of a cell of the lattice. */
export const latticePlace=(i:number,j:number)=>({lat:Math.atan(Math.sinh(Math.PI*(1-2*(j+.5)/span)))/rad,lon:(i+.5)/span*360-180});

/** A tile comes in (`sign` 1) or leaves (-1). */
export function noteTile(data:Survey|undefined,sign:1|-1){
  if(!data||!data.water.length&&!data.buildings.length&&!data.parks.length&&!data.lands?.length)return;
  waters++;
  // An open square belongs to its town as much as the walls around it.
  for(const {ring} of [...data.buildings,...data.squares??[]])for(const [lon,lat] of ring){
    const k=key(Math.floor(column(lon)),Math.floor(row(lat))),n=(built.get(k)??0)+sign;
    if(n>0)built.set(k,n);else built.delete(k);
  }
}
const density=(i:number,j:number)=>{
  let n=0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)n+=built.get(key(i+a,j+b))??0;
  const t=Math.min(1,Math.max(0,(n-8)/34));return t*t*(3-2*t);
};
/** Share of town at a place, from 0 to 1, and the four posts of the lattice around it. */
export function townAt(lat:number,lon:number){
  if(!built.size||Math.abs(lat)>85)return;
  const x=column(lon)-.5,y=row(lat)-.5,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const posts=[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]].map(([i,j,share])=>({i:(i+span)%span,j,share,town:density(i,j)}));
  const weight=posts.reduce((n,p)=>n+p.share*p.town,0);
  return weight>0?{weight,posts}:undefined;
}

const side=128,kinds=['','field','vineyard','wetland','sand','rock','ice','grass','park','scrub','orchard','forest'] as const;
export type Ground=typeof kinds[number]|'built'|'water';
type Land={cells:Uint8Array;woods:boolean};
const lands=new WeakMap<Survey,Land>();
function paint(data:Survey):Land{
  const [w,s,e,n]=data.bounds,cells=new Uint8Array(side*side);
  // A wood within a park, a lawn within a field: the more precise survey covers the wider one.
  const areas=[...(data.lands??[]).map(a=>({...a,code:kinds.indexOf(a.kind)})),...(data.parks??[]).map(a=>({...a,code:kinds.indexOf(a.cover??'grass')}))].sort((a,b)=>a.code-b.code);
  for(const {ring,holes=[],code} of areas)for(let j=0;j<side;j++){
    const y=s+(j+.5)/side*(n-s),cuts:number[]=[];
    for(const loop of [ring,...holes])for(let i=0;i<loop.length;i++){
      const [a,b]=loop[i],[c,d]=loop[(i+1)%loop.length];
      if((b>y)!==(d>y))cuts.push(((a+(y-b)*(c-a)/(d-b))-w)/(e-w)*side);
    }
    cuts.sort((a,b)=>a-b);
    for(let i=0;i+1<cuts.length;i+=2)for(let x=Math.max(0,Math.ceil(cuts[i]-.5));x<side&&x+.5<cuts[i+1];x++)cells[j*side+x]=code;
  }
  return {cells,woods:areas.some(a=>a.code===kinds.indexOf('forest'))};
}
/** What the tiles say of the land here, to some twelve metres: nothing outside them. `woods`: whether this tile maps its woods. */
export function groundAt(lat:number,lon:number):{kind:Ground;woods:boolean}|undefined{
  for(const data of streamedRegions.values()){
    const [w,s,e,n]=data.bounds;
    if(lon<w||lon>=e||lat<s||lat>=n)continue;
    let land=lands.get(data);
    if(!land)lands.set(data,land=paint(data));
    const kind=kinds[land.cells[Math.min(side-1,Math.floor((lat-s)/(n-s)*side))*side+Math.min(side-1,Math.floor((lon-w)/(e-w)*side))]];
    return kind?{kind,woods:land.woods}:coverGround(lat,lon)??{kind,woods:land.woods};
  }
  return coverGround(lat,lon);
}
type Area=NonNullable<Survey['lands']>[number];
type Farms={side:number;cells:Map<number,number[]>};
const farms=new WeakMap<Survey,Farms>();
/** Inside an outline, crossings counted along a parallel. */
const inside=(ring:number[][],lon:number,lat:number)=>{
  let is=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>lat)!==(d>lat)&&lon<a+(lat-b)*(c-a)/(d-b))is=!is;}
  return is;
};
/** The mapped field or vineyard at a place, to the exact line of its limits. */
export function fieldAt(lat:number,lon:number):{area:Area;index:number;bounds:readonly number[]}|undefined{
  for(const data of streamedRegions.values()){
    const [w,s,e,n]=data.bounds;
    if(lon<w||lon>=e||lat<s||lat>=n)continue;
    let map=farms.get(data);
    if(!map){
      const side=32,cells=new Map<number,number[]>();
      const clamp=(x:number)=>Math.max(0,Math.min(side-1,Math.floor(x*side)));
      (data.lands??[]).forEach((area,index)=>{
        if(area.kind!=='field'&&area.kind!=='vineyard')return;
        const x=area.ring.map(p=>(p[0]-w)/(e-w)),y=area.ring.map(p=>(p[1]-s)/(n-s));
        for(let j=clamp(Math.min(...y));j<=clamp(Math.max(...y));j++)for(let i=clamp(Math.min(...x));i<=clamp(Math.max(...x));i++){
          const k=j*side+i,list=cells.get(k);if(list)list.push(index);else cells.set(k,[index]);
        }
      });
      farms.set(data,map={side,cells});
    }
    const list=map.cells.get(Math.floor((lat-s)/(n-s)*map.side)*map.side+Math.floor((lon-w)/(e-w)*map.side));
    if(!list)return;
    // The last drawn lies on top: a vineyard inside a plain.
    for(let k=list.length-1;k>=0;k--){
      const area=data.lands![list[k]];
      if(inside(area.ring,lon,lat)&&!area.holes?.some(h=>inside(h,lon,lat)))return {area,index:list[k],bounds:data.bounds};
    }
    return;
  }
}
const lawns=new Set<Ground>(['grass','park','scrub','orchard','forest']);
/** Whether a park, a lawn or a wood of the tiles covers this place. */
export const greenAt=(lat:number,lon:number)=>lawns.has(groundAt(lat,lon)?.kind??'');
