import {earthHabitats,type Habitat} from './earthEcoregions.ts';
import {paving,coverRevision} from './earthPaving.ts';
import {MathUtils} from 'three';
import {cityIndexes,cityPaving,citySurveys} from './planetObstacles.ts';
import {fieldAt,groundAt,townAt} from './streamedRegions.ts';
import {surfaceBiome,surfacePoint} from './planetSurface.ts';
import {geoToECEF} from './geo.ts';
import {inverseGeo,type LatLon} from './planetGeodesy.ts';
import {planetDemRevision} from './planetDEM.ts';
import {cutRevision} from './earthCuts.ts';
import type {TreeKind} from './treeShapes.ts';

/** One tree of the Earth, at its own place on the globe. `tone`: red, green and blue shades of its leaves. */
export type Tree=LatLon&{height:number;kind:TreeKind;twist:number;size:number;tone:[number,number,number]};
export const cellSide=32;
/** Radius of each trunk at the height of a chest, for a tree of size 1. */
export const trunks:Record<TreeKind,number>={oak:.36,pine:.27,jungle:.62,acacia:.22,palm:.26,
  eucalypt:.352,birch:.183,mangrove:.81,baobab:1.42,saguaro:.322,redwood:1.18,cypress:.51};
const metres=111195,step=6.4,across=cellSide/step;

const hash=(a:number,b:number,c:number)=>{let h=Math.imul(a,0x6c078965)^Math.imul(b,0x5f356495)^Math.imul(c,0x27d4eb2d);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296;};
/** Smooth noise in space, so that groves have no seam at any meridian or pole. */
function patch(p:{x:number;y:number;z:number},scale:number,salt:number){
  const x=p.x/scale+salt,y=p.y/scale,z=p.z/scale,i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=MathUtils.smoothstep,l=MathUtils.lerp;
  const u=s(x-i,0,1),v=s(y-j,0,1),w=s(z-k,0,1),at=(a:number,b:number,c:number)=>hash(i+a+salt*7919,j+b,k+c);
  const face=(c:number)=>l(l(at(0,0,c),at(1,0,c),u),l(at(0,1,c),at(1,1,c),u),v);
  return l(face(0),face(1),w);
}
/** Cold felt by the trees: latitude, and height above it. Beyond 53, conifers. */
export const chill=(lat:number,height:number)=>Math.abs(lat)+Math.max(0,height-300)*.012;
/** Which tree stands on this land, and what share of the ground it takes. `grove`: from 0 to 1, open to dense. */
export function standOf(biome:string,lat:number,height:number,shore:number,grove:number):[TreeKind,number]|null{
  const abs=Math.abs(lat),s=MathUtils.smoothstep;
  if(biome==='rock'||biome==='ice'||biome==='sand'||biome==='vineyard')return null;
  if(biome==='field')return ['oak',.0008];
  if(biome==='forest'){const full=.18+.72*s(grove,.24,.5);return abs<17?['jungle',full]:chill(lat,height)>53?['pine',full]:['oak',full*.9];}
  if(biome==='scrub')return ['oak',.72];
  if(biome==='wetland')return ['palm',.34*s(grove,.4,.7)];
  if(biome==='grass')return abs<27?['acacia',.012+.07*s(grove,.55,.8)]:[abs>52?'pine':'oak',.004+.5*s(grove,.72,.86)];
  if(biome==='mountain')return height<2500?['pine',.5*s(grove,.42,.7)]:null;
  if(biome==='desert')return shore<90&&abs<36?['palm',.3*s(grove,.5,.75)]:null;
  return null;
}

type Stand=[TreeKind,number]|null;
const sahel=new Set([32,36,39,42,43,44,51,53,62,97,99,100,104]);
const swamp=new Set([337,393,399,581]);

/** Regional assemblages on top of the local cover. An explicit pasture,
 * field, vineyard, road, rock or water mask wins over a potential forest. */
export function regionalStand(base:Stand,habitat:Habitat|undefined,at:LatLon,biome:string,mapped:boolean,
  height:number,grove:number,seed:number):Stand{
  if(!habitat||!['forest','grass','desert','wetland','scrub'].includes(biome))return base;
  const {id,biome:classId,realm}=habitat,{lat,lon}=at;
  const patch=MathUtils.smoothstep(grove,.32,.72),plant=base?.[1]??0;
  if(classId===11&&!mapped)return null;
  if(classId===13&&id===435&&height<1340&&lat>25.4&&lat<34.4&&lon< -109.2&&lon> -115.1&&
    (biome==='desert'||biome==='scrub'||!mapped))return ['saguaro',.032+patch*.108];
  if(height>2700||mapped&&biome==='grass')return base;
  if(classId===14&&height<34)return ['mangrove',Math.max(plant,.11+.4*patch)];
  if(swamp.has(id)&&lat<38&&height<42&&(biome==='wetland'||biome==='forest'||!mapped&&id===581))
    return [seed<.12&&lat<29?'palm':'cypress',Math.max(plant,.019+.21*patch)];
  if(classId===9&&realm==='Afrotropic'&&lat<17){
    const full=mapped&&biome==='forest'?plant:.024+.23*patch;
    return [seed<.52?'acacia':'palm',full];
  }
  if(id===584&&!mapped)return [seed<.46?'palm':'jungle',.042+.31*patch];
  if(realm==='Australasia'&&lat< -10.5&&lon>112&&lon<154&&biome!=='desert'&&height<1960){
    const monsoon=id===186||id===189;
    if(monsoon&&seed>.946)return ['baobab',Math.max(plant,.1)];
    if(classId===1&&biome==='forest'&&seed<.72)return ['jungle',plant];
    return ['eucalypt',Math.min(biome==='scrub'?.43:.73,Math.max(plant,classId===7?.052+.095*patch:.034))];
  }
  if(realm==='Afrotropic'&&sahel.has(id)&&height<1600&&seed>.937)return ['baobab',Math.max(plant,.086)];
  if(!base)return null;
  if(id===359&&height<950&&lon< -121&&seed<.41&&(biome==='forest'||!mapped))
    return ['redwood',Math.max(plant*.59,.05+.12*patch)];
  if(classId===1&&biome==='forest'&&height<1650)return ['jungle',plant];
  if(classId===6&&biome==='forest'&&seed<.22)return ['birch',plant];
  if((classId===5||classId===6)&&biome==='wetland')return [seed<.4?'birch':'pine',plant*.52];
  if(classId===7&&realm==='Afrotropic'&&biome==='grass')return ['acacia',Math.max(plant,.028+.07*patch)];
  return base;
}

/** Cells of the row of a latitude, all around the globe. */
const around=(row:number)=>Math.max(1,Math.floor(360*metres*Math.max(.01,Math.cos((row+.5)*cellSide/metres*Math.PI/180))/cellSide));
/** Row and column of a place, with its position inside the cell, from 0 to 1. */
export function cellOf(lat:number,lon:number,row=Math.floor(lat*metres/cellSide)){
  const n=around(row),x=((lon+180)%360+360)%360/360*n,col=Math.min(n-1,Math.floor(x));
  return {row,col,across:n,u:x-col,v:lat*metres/cellSide-row};
}
function spotOf(row:number,col:number,u:number,v:number):LatLon{return {lat:(row+v)*cellSide/metres,lon:-180+(col+u)/around(row)*360};}
/** Middle of a cell. */
export const heartOf=(row:number,col:number)=>spotOf(row,col,.5,.5);

const country=new Map<string,boolean>();let mapped=-1;
/** Whether the woods of the open country hold this cell: outside every survey, or in a tile where nothing is built. */
export function wild(row:number,col:number){
  const revision=planetDemRevision()+coverRevision();
  if(revision!==mapped||country.size>20000){mapped=revision;country.clear();}
  const key=row+':'+col;let is=country.get(key);
  if(is===undefined){
    const heart=heartOf(row,col),around=cityIndexes(heart.lat,heart.lon,cellSide);
    country.set(key,is=around.every(d=>d.streamed)&&!townAt(heart.lat,heart.lon));
  }
  return is;
}

/** The trees of a cell: always the same ones, wherever the hunter comes from. */
export function treesIn(row:number,col:number):Tree[]{
  const heart=heartOf(row,col),trees:Tree[]=[];
  if(Math.abs(heart.lat)>82||!wild(row,col))return trees;
  const surveys=citySurveys(heart.lat,heart.lon,cellSide),habitat=earthHabitats.onLand(heart.lat,heart.lon);
  for(let a=0;a<across;a++)for(let b=0;b<across;b++){
    const u=col*across+a,v=row*across+b,at=spotOf(row,col,(a+.12+.76*hash(u,v,1))/across,(b+.12+.76*hash(u,v,2))/across),p=surfacePoint(at.lat,at.lon);
    if(p.wet||p.shore<4||p.harbour&&p.harbour>.3)continue;
    const here=geoToECEF({...at,altitude:0}),land=groundAt(at.lat,at.lon),grove=patch(here,58,1)*.72+patch(here,17,2)*.28;
    // Orchards are planted with the towns. A surveyed wood has no clearing but its own.
    if(paving(at.lat,at.lon,land?.kind??'')>.42)continue;
    if(land?.kind==='orchard'||fieldAt(at.lat,at.lon)?.area.kind==='vineyard')continue;
    const low=land?.kind==='scrub';
    const biome=surfaceBiome(at.lat,at.lon,p.height,false),open=biome==='forest'&&land?.woods?'grass':biome;
    if(land?.kind==='forest'&&p.height>2450)continue;
    const type=land?.kind==='park'?'grass':land?.kind||open;
    const local=standOf(type,at.lat,p.height,p.shore,land?.kind==='forest'?.4+.3*grove:grove);
    const stand=regionalStand(local,habitat,at,type,!!land?.kind,p.height,grove,hash(u,v,23));
    if(!stand||hash(u,v,3)>stand[1])continue;
    if(surveys.length&&(cityPaving(at.lat,at.lon,surveys)||surveys.some(d=>{const q=d.locate(at.lat,at.lon);return d.roof(q.x,q.z,1.6)!==null;})))continue;
    const old=hash(u,v,4),shade=.8+.34*hash(u,v,5);
    trees.push({...at,height:p.height,kind:stand[0]==='oak'&&(low?old>.94:patch(here,41,3)>.66)?'pine':stand[0]==='jungle'&&old<.12?'palm':stand[0],
      twist:hash(u,v,6),size:low&&old<=.94?.13+.24*old:old<.17?.26+old:.6+.55*Math.sqrt(old),tone:[shade*(.94+.2*hash(u,v,7)),shade*(low?.9:1),shade*(low?.8:.95)]});
  }
  return trees;
}

/** What the player built keeps its ground free of trees. */
export type Yard=LatLon&{base?:unknown};
export const cleared=(p:LatLon,yards:readonly Yard[])=>yards.some(y=>Math.abs(y.lat-p.lat)<.0003&&inverseGeo(y,p).metres<(y.base?13:4));

const near=new Map<string,Tree[]>();let ground='';
/** The trunk that a walker of `radius` metres would enter here, with the distance to keep. None around the ship or a built place. */
export function trunkAt(p:LatLon,ship:LatLon|null,yards:readonly Yard[],radius=.34):{tree:Tree;keep:number}|null{
  const relief=planetDemRevision()+':'+cutRevision()+':'+coverRevision()+':'+earthHabitats.revision();if(relief!==ground||near.size>64){ground=relief;near.clear();}
  const c=cellOf(p.lat,p.lon),edge=2.62/cellSide;
  for(let j=c.v<edge?-1:0;j<=(c.v>1-edge?1:0);j++){
    const r=cellOf(p.lat,p.lon,c.row+j);
    for(let i=r.u<edge?-1:0;i<=(r.u>1-edge?1:0);i++){
      const col=(r.col+i+r.across)%r.across,key=r.row+':'+col;let trees=near.get(key);if(!trees)near.set(key,trees=treesIn(r.row,col));
      for(const tree of trees){
        if(Math.abs(tree.lat-p.lat)>.000024)continue;
        const keep=trunks[tree.kind]*tree.size+radius;
        if(inverseGeo(tree,p).metres<keep&&!(ship&&inverseGeo(ship,tree).metres<15)&&!cleared(tree,yards))return {tree,keep};
      }
    }
  }
  return null;
}
