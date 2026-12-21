import type {Site} from './geo.ts';
import {BODY} from './solar.ts';
import {resolveWorldSite,SOLID_IDS} from './worlds.ts';
import {extendGallery,galleryFront,galleryLength,galleryLocal,galleryMove,gallerySample,
  galleryWorld,DEPTH,GALLERY_LIMIT,GALLERY_WIDTH,RAMP,validGallery,WALL_MARGIN,type Gallery} from './gallery.ts';
import type {SpeeState} from './simulation';
import type {TerrainModel} from './terrainModel';

type Point={x:number;z:number};
type Pit=Point&{level:number};
export type SolarCut={site:string;pit:Pit}|{site:string;gallery:Gallery};
const LIMIT=128;
export const PIT_LIMIT=32,PIT_RADIUS=5.5;
const PIT_STEP=1.2;
const EMPTY:readonly SolarCut[]=[];
const distance=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z);
const fits=(p:Point,r:number)=>Math.max(Math.abs(p.x),Math.abs(p.z))+r<=350;
const keys=(p:object,n:number)=>typeof p==='object'&&p!==null&&!Array.isArray(p)&&Object.keys(p).length===n;

export function validSolarCuts(value:unknown):value is SolarCut[]{
  if(!Array.isArray(value)||value.length>LIMIT)return false;
  const pits=new Map<string,number>(),origins=new Set<string>();
  let galleries=0;
  for(const cut of value){
    if(!keys(cut,2)||!Object.hasOwn(cut,'site'))return false;
    const id=resolveWorldSite(cut.site)?.bodyId;
    if(!id||!SOLID_IDS.includes(id))return false;
    if(Object.hasOwn(cut,'pit')){
      const p=cut.pit;
      if(!keys(p,3)||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!fits(p,PIT_RADIUS)||
        !Number.isInteger(p.level)||p.level<1||p.level>4)return false;
      const n=(pits.get(id)??0)+1;
      if(n>PIT_LIMIT)return false;
      pits.set(id,n);
    }else if(Object.hasOwn(cut,'gallery')){
      const g=cut.gallery;
      if(!keys(g,5)||!validGallery(g)||++galleries>GALLERY_LIMIT||!fits(g,GALLERY_WIDTH)||
        !fits(galleryWorld(g,galleryLength(g),0),GALLERY_WIDTH))return false;
    }else return false;
    const point=cut.pit??cut.gallery;
    const key=cut.site+'/'+point.x+'/'+point.z;
    if(origins.has(key))return false;
    origins.add(key);
  }
  return true;
}

// Reproject saved east/south offsets between local tangent charts. The
// rotation remains defined at the poles and across the antimeridian.
function project(source:Site,target:Site){
  const rad=Math.PI/180,r=BODY[source.bodyId!].radius;
  const a=source.lat*rad,b=target.lat*rad,d=(source.lon-target.lon)*rad;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const c=Math.cos(d),s=Math.sin(d);
  return ({x,z}:Point)=>{
    const horizontal=r*ca+z*sa,polar=r*sa-z*ca;
    const local=horizontal*c-x*s,up=local*cb+polar*sb;
    if(up<=0)return null;
    return {x:(horizontal*s+x*c)*r/up,z:(local*sb-polar*cb)*r/up};
  };
}

function separation(g:Gallery,p:Point,length=galleryLength(g)){
  const {d,t}=galleryLocal(g,p.x,p.z);
  return Math.hypot(t,Math.max(-d,d-length,0));
}

// One immutable list per save. Only nearby cuts are projected when the
// player changes charts. Queries never scan excavations on another world.
export function solarField(site:Site,native:(x:number,z:number)=>number){
  const pits:(Pit&{index:number})[]=[],galleries:(Gallery&{index:number})[]=[];
  let previous:readonly SolarCut[]=EMPTY,revision=0;
  let impact:(Point&{y:number;time:number;fall:boolean})|undefined;
  function set(cuts:readonly SolarCut[]=EMPTY){
    if(cuts===previous)return false;
    previous=cuts;
    impact=undefined;
    const dirty=!!(pits.length||galleries.length);
    pits.length=galleries.length=0;
    for(let i=0;i<cuts.length;i++){
      const cut=cuts[i],source=resolveWorldSite(cut.site);
      if(!source||site.bodyId!==source.bodyId)continue;
      const point='pit' in cut?cut.pit:cut.gallery;
      const convert=source.id===site.id?null:project(source,site);
      const p=convert?convert(point):point;
      if(!p||Math.max(Math.abs(p.x),Math.abs(p.z))>425)continue;
      if('pit' in cut)pits.push({x:p.x,z:p.z,level:cut.pit.level,index:i});
      else{
        const g=cut.gallery,tip=convert?.(galleryWorld(g,1,0));
        const heading=tip?Math.atan2(tip.x-p.x,p.z-tip.z):g.heading;
        galleries.push({...g,x:p.x,z:p.z,heading,index:i});
      }
    }
    if(!dirty&&!pits.length&&!galleries.length)return false;
    revision++;
    return true;
  }
  function pitDepth(x:number,z:number){
    let depth=0;
    for(const pit of pits){
      const f=1-((x-pit.x)**2+(z-pit.z)**2)/PIT_RADIUS**2;
      if(f>0)depth=Math.max(depth,PIT_STEP*pit.level*f*f);
    }
    return depth;
  }
  function passage(x:number,z:number,below:boolean){
    for(const g of galleries){
      const sample=gallerySample(g,x,z,below);
      if(sample.open||sample.underground)return sample;
    }
  }
  function height(x:number,z:number,y?:number){
    const base=native(x,z);
    if(!pits.length&&!galleries.length)return base;
    const section=passage(x,z,y!==undefined&&y<base-.75);
    return base+(section?.floor??-pitDepth(x,z));
  }
  function ceiling(x:number,z:number,y:number){
    if(!galleries.length)return Infinity;
    const base=native(x,z);
    return base+(passage(x,z,y<base-.75)?.ceiling??Infinity);
  }
  function blocked(x:number,z:number,y:number){
    if(!galleries.length)return false;
    const base=native(x,z);
    for(const g of galleries){
      const q=gallerySample(g,x,z,y<base-.75);
      if(!q.open&&!q.underground)continue;
      return q.d>.91&&Math.abs(q.t)>GALLERY_WIDTH-WALL_MARGIN||
        q.underground&&(q.d>galleryFront(g)-WALL_MARGIN||y+1.93>base+q.ceiling);
    }
    return false;
  }
  function canMove(p:Point&{y:number},x:number,z:number){
    if(!galleries.length)return true;
    const below=p.y<native(p.x,p.z)-.75;
    return galleries.every(g=>galleryMove(g,p.x,p.z,x,z,below).allowed);
  }
  function follow(p:Point&{y:number},x:number,z:number){
    if(!pits.length&&!galleries.length)return p.y;
    if(!near(p,1)&&!near({x,z},1))return p.y;
    const y=height(x,z,p.y);
    return Math.abs(y-p.y)<.36&&Math.abs(height(p.x,p.z,p.y)-p.y)<.02?y:p.y;
  }
  function near(p:Point,r:number,entranceOnly=false){
    return pits.some(c=>distance(c,p)<PIT_RADIUS+r)||
      galleries.some(g=>separation(g,p,entranceOnly?RAMP:galleryLength(g))<GALLERY_WIDTH+r);
  }
  function occludes(x:number,z:number,y:number){
    if(!galleries.length)return y<height(x,z);
    const base=native(x,z);
    if(y>=base)return false;
    const section=passage(x,z,true);
    return section?y<base+section.floor||y>base+section.ceiling:y<base-pitDepth(x,z);
  }
  function strike(index:number,time:number){
    const pit=pits.find(q=>q.index===index),g=galleries.find(q=>q.index===index);
    const p=pit??(g&&galleryWorld(g,!g.blocked&&g.sections===1?3:galleryFront(g)-.85,0));
    if(!p)return;
    const floor=height(p.x,p.z,native(p.x,p.z)-DEPTH);
    impact={x:p.x,z:p.z,y:floor+(g?.blocked?2.8:.35),time,fall:!!g?.blocked};
  }
  return {pits,galleries,set,height,ceiling,blocked,canMove,follow,near,occludes,pitDepth,strike,
    get impact(){return impact;},
    get revision(){return revision;}};
}

type Action='dig'|'tunnel'|'collapse';
function ahead(s:SpeeState,metres:number){
  return {x:s.player.x+Math.sin(s.yaw)*metres,z:s.player.z-Math.cos(s.yaw)*metres};
}
function atPassage(s:SpeeState,m:TerrainModel){
  const p=s.player;
  for(const g of m.excavation?.galleries??[]){
    const q=gallerySample(g,p.x,p.z,p.y<m.nativeHeight(p.x,p.z)-.75);
    if(q.open||q.underground||q.d>=-4&&q.d<=0&&Math.abs(q.t)<GALLERY_WIDTH)
      return {g,d:q.d,remaining:galleryFront(g)-q.d};
  }
}
function unsafe(s:SpeeState,m:TerrainModel,p:Point,r:number,ignore=-1){
  if(!fits(p,r))return 'Chantier hors du secteur';
  const berth=s.insertion==='ship'?s.ship:s.zone;
  if(distance(berth,p)<10+r)return 'Éloigne le chantier du point de retour';
  if(m.samples.some(marker=>distance(marker,p)<3+r))return 'Dépôt scientifique protégé';
  const field=m.excavation!;
  if(field.pits.some(q=>q.index!==ignore&&distance(q,p)<PIT_RADIUS+r+.25)||
    field.galleries.some(g=>g.index!==ignore&&separation(g,p)<GALLERY_WIDTH+r+.25))
    return 'Un autre chantier traverse cet emplacement';
  return '';
}
function safeLine(s:SpeeState,m:TerrainModel,g:Gallery,start=0,ignore=-1){
  for(let d=start;d<=galleryLength(g);d+=.5){
    const p=galleryWorld(g,d,0);
    const reason=unsafe(s,m,p,GALLERY_WIDTH,ignore);
    if(reason)return reason;
    if(d>0){
      const a=galleryWorld(g,d-.5,0);
      if(Math.abs(m.nativeHeight(p.x,p.z)-m.nativeHeight(a.x,a.z))>.45)return 'Pente trop forte pour cette galerie';
    }
  }
  return '';
}

/** The state owns the edits. Replace rather than mutate the array so the
 * verification model and the live model rebuild independently on change. */
export function excavateSolar(s:SpeeState,m:TerrainModel,action:Action='dig'):string{
  const field=m.excavation;
  if(!field||!m.site.bodyId||!SOLID_IDS.includes(m.site.bodyId)||s.siteId!==m.site.id)
    return 'Extraction interdite sur Terre ou hors secteur';
  if(s.phase!=='foot'||s.auto||s.vertical||!s.mask||!s.supply)return 'Pose les pieds au sol et arrête le guidage';
  m.setCuts(s.solarCuts);
  const cuts=s.solarCuts??[],current=atPassage(s,m);
  const apply=(cut:SolarCut,cost:number,index=cuts.length)=>{
    if(s.charge<cost)return 'Charge requise · '+cost;
    const updated=cuts.slice();
    updated[index]=cut;
    if(!validSolarCuts(updated))return 'Limite de chantiers atteinte';
    s.solarCuts=updated;
    m.setCuts(updated);
    field.strike(index,s.time);
    s.charge-=cost;
    if(!s.charge)s.thermal=s.cloak=s.tracker=false;
    return '';
  };
  if(current){
    const {g,d,remaining}=current,previous=cuts[g.index];
    if(!('gallery' in previous))return 'Galerie indisponible';
    const gallery={...previous.gallery};
    if(g.blocked){
      if(remaining>5)return 'Approche des gravats à moins de 5 m';
      gallery.blocked=false;
    }else if(action==='collapse'){
      gallery.blocked=true;
      if(d>galleryFront(gallery)-1.5)return 'Recule derrière le dernier support';
    }else{
      if(action!=='tunnel')return 'Utilise le forage pour prolonger la galerie';
      if(remaining>5)return 'Approche du front à moins de 5 m';
      if(!extendGallery(gallery))return 'Longueur maximale de la galerie';
      const reason=safeLine(s,m,{...g,sections:gallery.sections},galleryLength(g),g.index);
      if(reason)return reason;
    }
    return apply({site:previous.site,gallery},g.blocked?3:action==='collapse'?4:7,g.index);
  }
  if(action==='collapse')return 'Entre dans la galerie avant de déclencher un éboulement';
  if(action==='tunnel'){
    const gallery={...ahead(s,3),heading:s.yaw,sections:1,blocked:false};
    const reason=safeLine(s,m,gallery);
    return reason||apply({site:m.site.id,gallery},7);
  }
  if(action!=='dig')return 'Outil indisponible';
  const target=ahead(s,6.5);
  const existing=field.pits.find(q=>distance(q,target)<1.6);
  if(existing){
    const previous=cuts[existing.index];
    if(!('pit' in previous)||existing.level>=4)return 'Profondeur maximale · 4,8 m';
    if(distance(existing,s.player)<PIT_RADIUS)return 'Recule derrière la lèvre de la fosse';
    return apply({site:previous.site,pit:{...previous.pit,level:existing.level+1}},4,existing.index);
  }
  return unsafe(s,m,target,PIT_RADIUS)||apply({site:m.site.id,pit:{...target,level:1}},4);
}

const metres=(value:number)=>value.toFixed(1).replace('.',',')+' m';
export function solarReading(s:SpeeState,m:TerrainModel):string{
  const field=m.excavation;
  if(!field||s.siteId!==m.site.id)return '';
  const current=atPassage(s,m);
  if(current){
    const {g,remaining}=current;
    return 'Galerie '+galleryLength(g)+' m · '+(g.blocked?'Gravats':'Front')+' à '+metres(Math.max(0,remaining));
  }
  const p=ahead(s,6.5),aim=field.pits.find(q=>distance(q,p)<1.6);
  if(aim)return 'Fosse '+aim.level+'/4 · '+metres(PIT_STEP*aim.level);
  const depth=field.pitDepth(s.player.x,s.player.z);
  return depth>.01?'Sous la surface · '+metres(depth):
    'Fosses '+field.pits.length+' · Galeries '+field.galleries.length;
}
