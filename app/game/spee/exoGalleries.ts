import {starSystem,type StarNode} from './starCatalog';
import {
  GALLERY_LIMIT,GALLERY_WIDTH,WALL_MARGIN,MAX_SECTIONS,
  galleryFront,galleryLocal,validGallery,extendGallery,
} from './gallery';
import {galleryFrame,makeTerrain,travel,wrap,type ExoGallery,type ExoTerrain} from './exoTerrain';
import type {SpaceLog} from './space';

export const GALLERY_REACH=3;
const BORE_OFFSET=3;
const clearWidth=GALLERY_WIDTH*2+.6;
const skiffMargin=10+GALLERY_WIDTH;
type Frame=ReturnType<typeof galleryFrame>;

/** Centreline capsules must not intersect. Endpoint distances handle
 * parallel runs. A signed lateral crossing also catches a perpendicular
 * intersection halfway along two long tunnels. */
function overlap(a:Frame,b:Frame,radius:number){
  const u=a.project(b.site);
  if(u.range>a.length+b.length+clearWidth)return false;
  const tip=(g:Frame)=>travel(g.site,g.site.heading,g.length,radius);
  const end=tip(b);
  if(Math.min(a.distance(b.site),a.distance(end),b.distance(a.site),b.distance(tip(a)))<clearWidth)return true;
  const v=a.project(end);
  const p=galleryLocal(a.local,u.x,u.z),q=galleryLocal(a.local,v.x,v.z);
  if(p.t*q.t>=0)return false;
  const d=p.d+(q.d-p.d)*p.t/(p.t-q.t);
  return d>=0&&d<=a.length;
}

export function validGalleries(value:ExoGallery[]|undefined){
  if(value===undefined)return true;
  if(!Array.isArray(value)||value.length>GALLERY_LIMIT)return false;
  const checked:Frame[]=[];
  for(const g of value){
    if(!g||typeof g!=='object'||Array.isArray(g)||Object.keys(g).length!==7||
      typeof g.system!=='string'||typeof g.body!=='string'||
      !Number.isFinite(g.lat)||Math.abs(g.lat)>90||!Number.isFinite(g.lon)||Math.abs(g.lon)>180||
      Math.abs(g.heading)>Math.PI||g.blocked&&g.sections!==3&&g.sections!==5||
      !validGallery({x:0,z:0,heading:g.heading,sections:g.sections,blocked:g.blocked}))return false;
    const b=starSystem(g.system)?.bodies.find(n=>n.id===g.body);
    if(!b||(b.kind!=='planet'&&b.kind!=='moon'))return false;
    const axis=galleryFrame(g,b.radius);
    if(checked.some(h=>g.system===h.site.system&&g.body===h.site.body&&overlap(axis,h,b.radius)))return false;
    checked.push(axis);
  }
  return true;
}
export function clearOfGalleries(terrain:ExoTerrain,p:{lat:number;lon:number}){
  return terrain.passages.every(g=>g.distance(p)>skiffMargin);
}

export function validFloor(log:SpaceLog,b:StarNode){
  const e=log.exo!;
  const terrain=makeTerrain(b,log.exoDigs,log.interstellar!.systemId,log.exoGalleries);
  const at=e.onFoot&&terrain.passage(e,e.underground);
  if(e.underground!==undefined&&(e.underground!==true||!at||!at.underground))return false;
  if(at&&(at.d>.91&&Math.abs(at.t)>GALLERY_WIDTH-WALL_MARGIN||at.d>galleryFront(at.local)-WALL_MARGIN))return false;
  if(Math.abs((e.onFoot&&!at?terrain.footing(e):terrain.sample(e))+(at?at.floor:0)-e.floor)>.0001)return false;
  return e.onFoot?!!e.ship&&clearOfGalleries(terrain,e.ship):e.phase!=='landed'||clearOfGalleries(terrain,e);
}

/** Called for B or a rubble-removal G on foot. No terrain edit on refusal. */
export function excavateGallery(log:SpaceLog,terrain:ExoTerrain,clear:boolean){
  const e=log.exo!,f=log.interstellar!;
  const refuse=(message:string)=>{f.warning=message;return false;};
  if(!e.onFoot||!e.ship)return refuse('Le percement nécessite une sortie à pied.');
  const at=terrain.passage(e,e.underground);
  if(at?.open)return refuse('Suivez la rampe et approchez du front de taille.');
  let candidate:ExoGallery;
  if(at){
    if(galleryFront(at.local)-at.d>GALLERY_REACH)return refuse('Approchez à moins de 3 m du front de taille.');
    if(clear){
      if(!at.site.blocked)return refuse('Le passage est dégagé.');
      at.site.blocked=false;e.alert=6;
      f.warning='Gravats déblayés · Passage libre';
      return true;
    }
    if(at.site.blocked)return refuse('Éboulement · Utilisez G pour déblayer.');
    if(!extendGallery(at.local))return refuse('Longueur maximale de la galerie atteinte.');
    candidate={...at.site,sections:at.local.sections,blocked:at.local.blocked};
  }else{
    if(clear)return refuse('Aucun éboulement à déblayer.');
    if((log.exoGalleries?.length??0)>=GALLERY_LIMIT)return refuse('Mémoire des galeries pleine.');
    const {lat,lon,turn}=travel(e,e.heading,BORE_OFFSET,terrain.radius);
    candidate={system:f.systemId,body:e.body,lat,lon,heading:wrap(e.heading+turn),sections:1,blocked:false};
  }
  const axis=galleryFrame(candidate,terrain.radius);
  if(axis.distance(e.ship)<=skiffMargin)return refuse('La navette et sa rampe doivent rester sur un sol stable.');
  if(terrain.passages.some(other=>other.site!==at?.site&&overlap(axis,other,terrain.radius)))
    return refuse('Tracé trop proche d’une autre galerie.');
  if(at)Object.assign(at.site,candidate);
  else (log.exoGalleries??=[]).push(candidate);
  e.alert=6;
  f.warning=candidate.blocked?'Éboulement · Approchez puis déblayez avec G':
    at?'Galerie prolongée · '+candidate.sections+' / '+MAX_SECTIONS:'Rampe ouverte à 3 m · Avancez pour descendre';
  return true;
}
