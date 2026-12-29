import {digsOn} from './digSites';
import {starSystem,type StarNode} from './starCatalog';
import {
  addTie,bridgePoint,crossPoint,targetTie,sideTarget,accessCount,alongRamp,sideRamp,sharedEdit,withSlide,reciprocalSlide,galleryWorld,
  GALLERY_LIMIT,GALLERY_WIDTH,MAX_SECTIONS,drillGallery,shoulderBlocked,LINK_GAP,LINK_PITCH,RAMP,SECTION,
  galleryFront,galleryLength,galleryLocal,validGallery,extendGallery,
} from './gallery';
import {galleryFrame,makeTerrain,travel,wrap,CUT_RADIUS,type ExoGallery,type ExoTerrain} from './exoTerrain';
import type {SpaceLog} from './space';
import {volumeGrid,fallAt} from './voxel';
import {disturbBiosphere,disturbCollapse} from './biosphere';
import {ruinsNear,RUIN_RADIUS} from './exoRuins';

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
  if(a.site.volume||b.site.volume)return true;
  if(a.local.junction||b.local.junction){
    for(const [from,to] of [[a,b],[b,a]]){
      for(let d=0;d<=galleryLength(from.local);d+=.5)
        if(to.distance(travel(from.site,from.site.heading,d,radius))<clearWidth)return true;
      for(const n of from.local.wings??[]){
        const side=sideRamp(from.local,n);
        for(let d=0;d<=galleryLength(side);d+=.5){
          const p=galleryWorld(side,d,0);
          if(to.distance(travel(from.site,Math.atan2(p.x,-p.z),Math.hypot(p.x,p.z),radius))<clearWidth)return true;
        }
      }
      if(from.local.junction){
        const {gap,offset}=from.local.junction;
        for(let i=1;i<64;i++){
          const d=galleryLength(from.local)+gap*i/64,t=offset*i/64;
          if(to.distance(travel(from.site,from.site.heading+Math.atan2(t,d),Math.hypot(d,t),radius))<clearWidth)return true;
        }
      }
    }
    return false;
  }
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
  const checked:Frame[]=[],radii:number[]=[];
  let accesses=0;
  for(const g of value){
    if(!g||typeof g!=='object'||Array.isArray(g)||Object.keys(g).length!==7+Number(g.volume!==undefined)+Number(g.link!==undefined)+Number(g.wings!==undefined)+Number(g.slide!==undefined)+Number(g.ties!==undefined)||
      typeof g.system!=='string'||typeof g.body!=='string'||
      !Number.isFinite(g.lat)||Math.abs(g.lat)>90||!Number.isFinite(g.lon)||Math.abs(g.lon)>180||
      Math.abs(g.heading)>Math.PI||g.blocked&&g.sections!==3&&g.sections!==5||
      !validGallery({x:0,z:0,heading:g.heading,sections:g.sections,blocked:g.blocked,volume:g.volume,link:g.link,wings:g.wings,slide:g.slide,ties:g.ties}))return false;
    accesses+=1+(g.wings?.length??0);
    if(accesses>GALLERY_LIMIT)return false;
    const b=starSystem(g.system)?.bodies.find(n=>n.id===g.body);
    if(!b||b.id==='earth'||(b.kind!=='planet'&&b.kind!=='moon'))return false;
    radii.push(b.radius);
  }
  // Validate both endpoints before projecting either one into a chart.
  for(const [i,g] of value.entries()){
    const peer=g.link===undefined?undefined:value[g.link];
    if(g.link!==undefined&&(!peer||peer===g||peer.link!==i||!reciprocalSlide(g,peer)||peer.system!==g.system||peer.body!==g.body))return false;
    const axis=galleryFrame(g,radii[i],peer);
    if(peer&&!axis.local.junction)return false;
    if(checked.some(h=>g.system===h.site.system&&g.body===h.site.body&&h.site!==peer&&overlap(axis,h,radii[i])))return false;
    checked.push(axis);
  }
  // Primary tunnels are disjoint before crosscuts are added. Check the
  // added strip against every other shaft and previously built strip.
  if(!value.some(g=>g.ties))return true;
  const projected=value.map((g,i)=>galleryFrame(g,radii[i],g.link===undefined?undefined:value[g.link],i<g.link!,value));
  for(const [i,g] of projected.entries()){
    if(!g.tied)return false;
    for(const c of g.local.junction?.crosses??[]){
      if(!c.draw)continue;
      for(let step=0;step<=80;step++){
        const q=crossPoint(c,step/80,0);
        const p=travel(g.site,g.site.heading+Math.atan2(q.t,q.d),Math.hypot(q.d,q.t),radii[i]);
        for(const [k,h] of projected.entries()){
          if(k===i||k===c.peer||h.site.system!==g.site.system||h.site.body!==g.site.body)continue;
          if(h.distance(p,h.site.link===i||h.site.link===c.peer)<clearWidth)return false;
        }
      }
    }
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
  if(at&&(alongRamp(at.local,at.d,at.t)>.91&&shoulderBlocked(at.local,at.d,at.t,at.floor)))return false;
  if(Math.abs((e.onFoot&&!at?terrain.footing(e):terrain.sample(e))+(at?at.floor:0)-e.floor)>.0001)return false;
  return e.onFoot?!!e.ship&&clearOfGalleries(terrain,e.ship):e.phase!=='landed'||clearOfGalleries(terrain,e);
}

/** The drill starts outside the protected zone, but a long gallery can
 * approach it from below. Test the footprint before publishing an edit.
 * The city blend margin exceeds the longest gallery, so any city above
 * the work lies in the same geographic cell as the entrance. */
function protectedGround(terrain:ExoTerrain,frame:Frame){
  const {site}=frame;
  const buffer=RUIN_RADIUS+GALLERY_WIDTH;
  if(ruinsNear(site,site,frame.length+buffer,terrain).some(p=>frame.distance(p.site)<buffer))
    return 'Vestiges au-dessus de la galerie. Changez de direction.';
  const town=terrain.cityAt(site);
  if(town&&town.distance<town.city.radius+frame.length+GALLERY_WIDTH){
    if(frame.distance(town.city)<town.city.radius+GALLERY_WIDTH)
      return 'Dalle de la cité au-dessus de la galerie. Changez de direction.';
  }
  return '';
}

// Reuse a facing arch if present. Otherwise bore an escape ramp beyond
// the face. The new route and both indices are committed in one edit.
function breakThrough(log:SpaceLog,terrain:ExoTerrain,site:ExoGallery){
  const list=log.exoGalleries!,index=list.indexOf(site),r=terrain.radius;
  const from=galleryFrame(site,r),distance=galleryLength(from.local)+LINK_GAP+RAMP+SECTION;
  let peer:ExoGallery|undefined,best=Infinity;
  for(const other of terrain.passages){
    if(other.site===site||other.site.link!==undefined)continue;
    const j=galleryFrame(site,r,other.site).local.junction;
    if(j&&j.length<best){peer=other.site;best=j.length;}
  }
  const created=!peer,target=peer?list.indexOf(peer):list.length;
  if(!peer){
    if(list.reduce((sum,g)=>sum+1+(g.wings?.length??0),0)>=GALLERY_LIMIT)return 'Mémoire des galeries pleine.';
    const {lat,lon,turn}=travel(site,site.heading,distance,r);
    peer={system:site.system,body:site.body,lat,lon,heading:wrap(site.heading+turn+Math.PI),blocked:false,sections:1};
  }
  const pair=list.slice();
  pair[index]={...site,link:target};pair[target]={...peer,link:index};
  if(!validGalleries(pair))return 'Tracé incompatible avec une autre galerie.';
  const link=galleryFrame(site,r,peer),exit=galleryFrame(peer,r);
  for(const frame of [link,exit]){
    if(frame.distance(log.exo!.ship!)<=skiffMargin)return 'La navette doit rester sur un sol stable.';
    if(digsOn(log.exoDigs,site.system,site.body).some(p=>frame.distance(p)<GALLERY_WIDTH+CUT_RADIUS))
      return 'Fosse au-dessus du raccord.';
    const reason=protectedGround(terrain,frame);
    if(reason)return reason;
  }
  log.exoGalleries=pair;
  if(created)disturbBiosphere(log,peer,true);
  return '';
}

/** No terrain edit on refusal. Clearing an existing obstruction is always
 * permitted, including on galleries from a previous save. */
export function excavateGallery(log:SpaceLog,terrain:ExoTerrain,clear:boolean,free?:'carve'|'collapse'){
  const e=log.exo!,f=log.interstellar!;
  const refuse=(message:string)=>{f.warning=message;return false;};
  if(e.body==='earth')return refuse('Le terrain terrestre reste protégé.');
  if(!e.onFoot||!e.ship)return refuse('Le percement nécessite une sortie à pied.');
  const at=terrain.passage(e,e.underground);
  if(at?.open)return refuse('Suivez la rampe et approchez du front de taille.');
  if(free&&!at)return refuse('Entre par la rampe et approche du front de taille.');
  let candidate:ExoGallery;
  if(at){
    if(at.site.link!==undefined){
      const {site,local}=at,entries=log.exoGalleries!,index=entries.indexOf(site),peer=at.site.link;
      const turn=travel(site,Math.atan2(at.t,at.d)+site.heading,Math.hypot(at.d,at.t),terrain.radius).turn;
      if(free==='carve'){
        const rib=sideTarget(local,at.d,at.t,e.heading-turn);
        if(!rib)return refuse('Vise une paroi libre depuis un arceau ambré.');
        if(site.ties?.length===2)return refuse('Deux liaisons latérales par galerie.');
        const axes=terrain.passages.find(p=>p.site===site)!;
        const tie=targetTie(local,rib,terrain.passages.flatMap(p=>{
          if(p===axes)return [];
          const q=axes.relative(p.site);
          return q?[[entries.indexOf(p.site),q] as [number,typeof q]]:[];
        }));
        if(!tie)return refuse('Aucune galerie parallèle reliée à moins de 40 m.');
        const [,other,end]=tie,next=entries.slice();
        next[index]=addTie(site,tie);
        next[other]=addTie(entries[other],[end,index,rib]);
        if(!validGalleries(next))return refuse('Un autre chantier traverse le passage.');
        const frame=galleryFrame(next[index],terrain.radius,next[peer],true,next);
        if(frame.distance(e.ship)<=skiffMargin)return refuse('La navette doit rester sur un sol stable.');
        if(digsOn(log.exoDigs,site.system,site.body).some(p=>frame.distance(p)<GALLERY_WIDTH+CUT_RADIUS))
          return refuse('Fosse sur le tracé du passage.');
        const reason=protectedGround(terrain,frame);
        if(reason)return refuse(reason);
        log.exoGalleries=next;e.alert=6;
        f.warning='Liaison souterraine percée · Suis les arceaux verts';
        return true;
      }
      const edit=sharedEdit(local,at.d,at.t,e.heading-turn,free==='collapse'?'collapse':clear?'clear':'branch');
      if(typeof edit==='string')return refuse(edit);
      const next=entries.slice();
      if(edit.wing!==undefined){
        if(terrain.passages.reduce((sum,g)=>sum+accessCount(g.local),0)>=GALLERY_LIMIT)return refuse('Mémoire des galeries pleine.');
        next[index]={...site,wings:[...site.wings??[],edit.wing]};
        if(!validGalleries(next))return refuse('Issue trop proche d’une autre galerie ou mémoire pleine.');
        const frame=galleryFrame(next[index],terrain.radius,next[peer]);
        if(frame.distance(e.ship)<=skiffMargin)return refuse('La navette doit rester sur un sol stable.');
        if(digsOn(log.exoDigs,site.system,site.body).some(p=>frame.distance(p)<GALLERY_WIDTH+CUT_RADIUS))
          return refuse('Fosse sur le tracé de la nouvelle issue.');
        const reason=protectedGround(terrain,frame);
        if(reason)return refuse(reason);
        const side=sideRamp(local,edit.wing);
        const p=travel(site,Math.atan2(side.x,-side.z),Math.hypot(side.x,side.z),terrain.radius);
        log.exoGalleries=next;
        disturbBiosphere(log,p,true);
        f.warning='Issue latérale ouverte · Suivez les flèches cyan';
      }else{
        next[index]=withSlide(site,edit.slide);
        next[peer]=withSlide(entries[peer],edit.slide?4-edit.slide:0);
        if(!validGalleries(next))return refuse('Le raccord est indisponible.');
        log.exoGalleries=next;
        if(edit.slide){
          const q=bridgePoint(local,edit.slide/4,0);
          disturbCollapse(log,travel(site,site.heading+Math.atan2(q.t,q.d),Math.hypot(q.d,q.t),terrain.radius));
        }
        f.warning=edit.slide?'Raccord effondré · G à moins de 5 m':'Raccord dégagé';
      }
      e.alert=6;
      return true;
    }
    if(free||at.site.volume){
      if(!free&&!clear)return refuse('Percement libre actif · I pour creuser');
      const p=travel(at.site,Math.atan2(at.t,at.d)+at.site.heading,Math.hypot(at.d,at.t),terrain.radius);
      const volume=drillGallery(at.local,at,e.heading-p.turn,e.pitch,free??'clear',
        terrain.seed^Math.round(at.site.lat*1e6)^Math.round(at.site.lon*1e6));
      if(typeof volume==='string')return refuse(volume);
      const frame=galleryFrame({...at.site,volume},terrain.radius);
      if(frame.distance(e.ship)<=skiffMargin||
        terrain.passages.some(other=>other.site!==at.site&&overlap(frame,other,terrain.radius)))
        return refuse('Zone réservée à la navette ou à une autre galerie.');
      if(free==='carve'){
        if(digsOn(log.exoDigs,at.site.system,at.site.body).some(p=>frame.distance(p)<GALLERY_WIDTH+CUT_RADIUS))
          return refuse('Une fosse traverse la roche.');
        const reason=protectedGround(terrain,frame);
        if(reason)return refuse(reason);
      }
      const cave=volumeGrid(volume).caverns!==(at.site.volume?volumeGrid(at.site.volume).caverns:0);
      f.warning=volume.fall!==undefined?'Éboulement · G pour déblayer':
        at.site.volume?.fall!==undefined?'Gravats déblayés':cave?'Cavité naturelle ouverte':'Forage libre · '+volume.strokes.length+' tirs';
      at.site.volume=volume;e.alert=6;
      const rock=fallAt(volume);
      if(rock){
        const d=galleryLength(at.local)+rock.d;
        disturbCollapse(log,travel(at.site,at.site.heading+Math.atan2(rock.t,d),Math.hypot(d,rock.t),terrain.radius));
      }
      return true;
    }
    if(galleryFront(at.local)-at.d>GALLERY_REACH)return refuse('Approchez à moins de 3 m du front de taille.');
    if(clear){
      if(!at.site.blocked)return refuse('Le passage est dégagé.');
      at.site.blocked=false;e.alert=6;
      f.warning='Gravats déblayés · Passage libre';
      return true;
    }
    if(at.site.blocked)return refuse('Éboulement · Utilisez G pour déblayer.');
    if(e.pitch>=LINK_PITCH){
      const reason=breakThrough(log,terrain,at.site);
      if(reason)return refuse(reason);
      e.alert=6;f.warning='Galeries reliées · Repères cyan vers les deux sorties';
      return true;
    }
    if(!extendGallery(at.local))return refuse('Longueur maximale de la galerie atteinte.');
    candidate={...at.site,sections:at.local.sections,blocked:at.local.blocked};
  }else{
    if(clear)return refuse('Aucun éboulement à déblayer.');
    if((log.exoGalleries?.reduce((sum,g)=>sum+1+(g.wings?.length??0),0)??0)>=GALLERY_LIMIT)return refuse('Mémoire des galeries pleine.');
    const {lat,lon,turn}=travel(e,e.heading,BORE_OFFSET,terrain.radius);
    candidate={system:f.systemId,body:e.body,lat,lon,heading:wrap(e.heading+turn),sections:1,blocked:false};
  }
  const axis=galleryFrame(candidate,terrain.radius);
  if(axis.distance(e.ship)<=skiffMargin)return refuse('La navette et sa rampe doivent rester sur un sol stable.');
  if(terrain.passages.some(other=>other.site!==at?.site&&overlap(axis,other,terrain.radius)))
    return refuse('Tracé trop proche d’une autre galerie.');
  // A shallow pilot hole on the open ramp is the original v14 way
  // to start a mine. Protect the covered section and both shoulders.
  if(digsOn(log.exoDigs,candidate.system,candidate.body).some(p=>{
    if(axis.distance(p)>=GALLERY_WIDTH+CUT_RADIUS)return false;
    const q=axis.project(p),{d,t}=galleryLocal(axis.local,q.x,q.z);
    return p.depth>2||Math.abs(t)>1.2||d<0||d>RAMP-CUT_RADIUS;
  }))
    return refuse('Une fosse coupe la galerie.');
  const reason=protectedGround(terrain,axis);
  if(reason)return refuse(reason);
  if(at)Object.assign(at.site,candidate);
  else (log.exoGalleries??=[]).push(candidate);
  if(candidate.blocked)disturbCollapse(log,travel(candidate,candidate.heading,galleryFront(axis.local),terrain.radius));
  e.alert=6;
  f.warning=candidate.blocked?'Éboulement · Approchez puis déblayez avec G':
    at?'Galerie prolongée · '+candidate.sections+' / '+MAX_SECTIONS:'Rampe ouverte à 3 m · Avancez pour descendre';
  return true;
}
