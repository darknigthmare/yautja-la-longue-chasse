import type {Site} from './geo.ts';
import {BODY} from './solar.ts';
import {resolveWorldSite,SOLID_IDS} from './worlds.ts';
import {addTie,targetTie,tieGeometry,attachTies,connected,surveyNetwork,crossPoint,sideTarget,sideRamp,sideDistance,alongRamp,networkCount,sharedEdit,withSlide,slideAt,slideTarget,reciprocalSlide,
  bridgePoint,accessCount,joinArches,LINK_PITCH,LINK_GAP,SECTION,exitDistance,linkDistance,extendGallery,galleryFront,galleryLength,galleryLocal,galleryMove,gallerySample,
  galleryWorld,DEPTH,GALLERY_LIMIT,GALLERY_WIDTH,RAMP,validGallery,drillGallery,shoulderBlocked,volumeDistance,type Gallery} from './gallery.ts';
import {cellCoords,PITCH,volumeGrid,volumeBounds,fallAt,aimSlope} from './voxel.ts';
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
      if(!keys(g,5+Number(g?.volume!==undefined)+Number(g?.link!==undefined)+Number(g?.wings!==undefined)+Number(g?.slide!==undefined)+Number(g?.ties!==undefined))||g.junction!==undefined||!validGallery(g)||(galleries+=accessCount(g))>GALLERY_LIMIT||!fits(g,GALLERY_WIDTH)||
        !fits(galleryWorld(g,galleryLength(g),0),GALLERY_WIDTH))return false;
      if(g.volume){
        const {length,left,right}=volumeBounds(g.volume);
        for(const t of [left,right])for(const d of [0,length])
          if(!fits(galleryWorld(g,galleryLength(g)+d,t),0))return false;
      }
    }else return false;
    const point=cut.pit??cut.gallery;
    const key=cut.site+'/'+point.x+'/'+point.z;
    if(origins.has(key))return false;
    origins.add(key);
  }
  for(const [i,cut] of value.entries()){
    const g=cut.gallery;
    if(g?.link===undefined)continue;
    const peer=value[g.link];
    if(!peer?.gallery||peer.site!==cut.site||peer.gallery.link!==i||i===g.link)return false;
    const j=joinArches(g,peer.gallery,false);
    if(!j||!reciprocalSlide(g,peer.gallery))return false;
    for(const n of g.wings??[]){
      const side=sideRamp(g,n);
      if(!fits(side,GALLERY_WIDTH))return false;
      for(const [k,q] of value.entries()){
        if(i===k||k===g.link||q.site!==cut.site)continue;
        for(let d=0;d<=galleryLength(side);d+=.5){
          const p=galleryWorld(side,d,0);
          if(q.gallery?separation(q.gallery,p)<2*GALLERY_WIDTH+.25:
            distance(q.pit,p)<PIT_RADIUS+GALLERY_WIDTH+.25)return false;
        }
      }
    }
    if(i>g.link)continue;
    for(const [k,q] of value.entries()){
      if(i===k||k===g.link||q.site!==cut.site)continue;
      const other=q.gallery;
      const projected=other&&other.link!==undefined?{...other,junction:joinArches(other,value[other.link]?.gallery??other,false)}:other;
      for(let n=0;n<=64;n++){
        const point=galleryWorld(g,galleryLength(g)+n*j.gap/64,n*j.offset/64);
        if(projected?separation(projected,point)<2*GALLERY_WIDTH+.25:
          distance(q.pit,point)<PIT_RADIUS+GALLERY_WIDTH+.25)return false;
      }
    }
  }
  if(value.some(c=>c.gallery?.ties)){
    const projected=value.map((cut,i)=>{
      const g=cut.gallery;
      return g?.link===undefined?g:{...g,junction:joinArches(g,value[g.link].gallery,i<g.link)};
    });
    for(const [i,g] of projected.entries()){
      if(g?.ties&&!attachTies(g,i,k=>value[k]?.site===value[i].site?projected[k]:undefined))return false;
    }
    for(const [i,g] of projected.entries())for(const c of g?.junction?.crosses??[]){
      if(!c.draw)continue;
      for(let n=0;n<=80;n++){
        const q=crossPoint(c,n/80,0),p=galleryWorld(g,q.d,q.t);
        if(!fits(p,GALLERY_WIDTH))return false;
        for(const [k,q] of value.entries()){
          if(i===k||k===c.peer||q.site!==value[i].site)continue;
          if(q.gallery?separation(projected[k],p,undefined,q.gallery.link===i||q.gallery.link===c.peer)<2*GALLERY_WIDTH+.25:
            distance(q.pit,p)<PIT_RADIUS+GALLERY_WIDTH+.25)return false;
        }
      }
    }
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

function separation(g:Gallery,p:Point,length=galleryLength(g),ownBridge=false){
  const {d,t}=galleryLocal(g,p.x,p.z);
  return Math.min(sideDistance(g,d,t,length===RAMP),Math.hypot(t,Math.max(-d,d-length,0)),length===RAMP?Infinity:Math.min(ownBridge?Infinity:linkDistance(g,d,t),volumeDistance(g,d,t)));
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
      if(!p||Math.max(Math.abs(p.x),Math.abs(p.z))>500)continue;
      if('pit' in cut)pits.push({x:p.x,z:p.z,level:cut.pit.level,index:i});
      else{
        const g=cut.gallery,tip=convert?.(galleryWorld(g,1,0));
        const heading=tip?Math.atan2(tip.x-p.x,p.z-tip.z):g.heading;
        galleries.push({...g,x:p.x,z:p.z,heading,index:i});
      }
    }
    for(const g of galleries)if(g.link!==undefined){
      const peer=galleries.find(q=>q.index===g.link);
      if(peer)g.junction=joinArches(g,peer,g.index<peer.index);
    }
    if(galleries.some(g=>g.ties)){
      const map=new Map(galleries.map(g=>[g.index,g]));
      for(const g of galleries)if(g.ties)attachTies(g,g.index,k=>map.get(k));
      surveyNetwork(map);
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
  function passage(x:number,z:number,below:boolean,y=-DEPTH){
    for(const g of galleries){
      const sample=gallerySample(g,x,z,below,y);
      if(sample.open||sample.underground)return sample;
    }
  }
  function height(x:number,z:number,y?:number){
    const base=native(x,z);
    if(!pits.length&&!galleries.length)return base;
    const section=passage(x,z,y!==undefined&&y<base-.75,y===undefined?undefined:y-base);
    return base+(section?.floor??-pitDepth(x,z));
  }
  function ceiling(x:number,z:number,y:number){
    if(!galleries.length)return Infinity;
    const base=native(x,z);
    return base+(passage(x,z,y<base-.75,y-base)?.ceiling??Infinity);
  }
  function blocked(x:number,z:number,y:number){
    if(!galleries.length)return false;
    const base=native(x,z);
    for(const g of galleries){
      const q=gallerySample(g,x,z,y<base-.75,y-base);
      if(!q.open&&!q.underground)continue;
      return alongRamp(g,q.d,q.t)>.91&&shoulderBlocked(g,q.d,q.t,q.floor)||q.underground&&y+1.93>base+q.ceiling;
    }
    return false;
  }
  function canMove(p:Point&{y:number},x:number,z:number){
    if(!galleries.length)return true;
    const offset=p.y-native(p.x,p.z);
    if(offset<-.75)for(const g of galleries){
      if(!g.junction||!gallerySample(g,p.x,p.z,true).underground)continue;
      // Either local frame can own the next step at the far arch.
      for(const q of galleries)if(g===q||connected(g,q.index)){
        const at=gallerySample(q,x,z,true);
        if(at.underground)return !shoulderBlocked(q,at.d,at.t,at.floor);
      }
    }
    return galleries.every(g=>galleryMove(g,p.x,p.z,x,z,offset<-.75,offset).allowed);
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
    const section=passage(x,z,true,y-base);
    return section?y<base+section.floor||y>base+section.ceiling:y<base-pitDepth(x,z);
  }
  function strike(index:number,time:number,observer?:Point){
    const pit=pits.find(q=>q.index===index),g=galleries.find(q=>q.index===index);
    if(g?.junction&&g.slide){
      const rock=bridgePoint(g,g.slide/4,0),p=galleryWorld(g,rock.d,rock.t);
      if(observer){
        const scale=1.15/Math.max(.01,distance(observer,p));
        p.x+=(observer.x-p.x)*scale;p.z+=(observer.z-p.z)*scale;
      }
      impact={...p,y:native(p.x,p.z)-DEPTH+2.6,time,fall:true};
      return;
    }
    if(g?.volume){
      const rock=fallAt(g.volume);
      if(rock){
        const p=galleryWorld(g,galleryLength(g)+rock.d,rock.t);
        // Spawn the chips on the exposed side of the rubble.
        if(observer){
          const k=1.6/Math.max(.01,distance(observer,p));
          p.x+=(observer.x-p.x)*k;p.z+=(observer.z-p.z)*k;
        }
        impact={...p,y:native(p.x,p.z)+rock.y+2.4,time,fall:true};
      }
      return;
    }
    const p=pit??(g&&galleryWorld(g,!g.blocked&&g.sections===1?3:galleryFront(g)-.85,0));
    if(!p)return;
    const floor=height(p.x,p.z,native(p.x,p.z)-DEPTH);
    impact={x:p.x,z:p.z,y:floor+(g?.blocked?2.8:.35),time,fall:!!g?.blocked};
  }
  return {pits,galleries,set,height,ceiling,blocked,canMove,follow,near,occludes,pitDepth,strike,
    get impact(){return impact;},
    get revision(){return revision;}};
}

type Action='dig'|'tunnel'|'collapse'|'carve';
function ahead(s:SpeeState,metres:number){
  return {x:s.player.x+Math.sin(s.yaw)*metres,z:s.player.z-Math.cos(s.yaw)*metres};
}
function atPassage(s:SpeeState,m:TerrainModel){
  const p=s.player;
  for(const g of m.excavation?.galleries??[]){
    const offset=p.y-m.nativeHeight(p.x,p.z);
    const q=gallerySample(g,p.x,p.z,offset<-.75,offset);
    if(q.open||q.underground||q.d>=-4&&q.d<=0&&Math.abs(q.t)<GALLERY_WIDTH)
      return {g,...q,remaining:galleryFront(g)-q.d};
  }
}
function unsafe(s:SpeeState,m:TerrainModel,p:Point,r:number,ignore=-1,peer=-1,tying=false){
  if(!fits(p,r))return 'Chantier hors du secteur';
  const berth=s.insertion==='ship'?s.ship:s.zone;
  if(distance(berth,p)<10+r)return 'Éloigne le chantier du point de retour';
  if(m.samples.some(marker=>distance(marker,p)<3+r))return 'Dépôt scientifique protégé';
  const field=m.excavation!;
  if(field.pits.some(q=>q.index!==ignore&&distance(q,p)<PIT_RADIUS+r+.25)||
    field.galleries.some(g=>g.index!==ignore&&g.index!==peer&&separation(g,p,undefined,tying&&(g.link===ignore||g.link===peer))<GALLERY_WIDTH+r+.25))
    return 'Un autre chantier traverse cet emplacement';
  return '';
}
function safeLine(s:SpeeState,m:TerrainModel,g:Gallery,start=0,ignore=-1,peer=-1){
  for(let d=start;d<=galleryLength(g);d+=.5){
    const p=galleryWorld(g,d,0);
    const reason=unsafe(s,m,p,GALLERY_WIDTH,ignore,peer);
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
  const commit=(updated:SolarCut[],cost:number,index:number)=>{
    if(s.charge<cost)return 'Charge requise · '+cost;
    if(!validSolarCuts(updated))return 'Limite de chantiers atteinte';
    s.solarCuts=updated;
    m.setCuts(updated);
    field.strike(index,s.time,s.player);
    s.charge-=cost;
    if(!s.charge)s.thermal=s.cloak=s.tracker=false;
    return '';
  };
  const apply=(cut:SolarCut,cost:number,index=cuts.length)=>{
    const updated=cuts.slice();
    updated[index]=cut;
    return commit(updated,cost,index);
  };
  if(current){
    const {g,d,remaining}=current,previous=cuts[g.index];
    if(!('gallery' in previous))return 'Galerie indisponible';
    if(g.link!==undefined){
      if(!current.underground)return 'Approche de la section souterraine';
      if(action==='carve'){
        const rib=sideTarget(g,d,current.t,s.yaw);
        if(!rib)return 'Vise une paroi libre depuis un arceau ambré';
        if(g.ties?.length===2)return 'Deux liaisons latérales par galerie';
        const candidates=field.galleries.filter(q=>q!==g&&cuts[q.index].site===previous.site);
        const tie=targetTie(g,rib,candidates.map(q=>[q.index,q]));
        if(!tie)return 'Aucune galerie parallèle reliée à moins de 40 m';
        const [,index,end]=tie,target=cuts[index];
        if(!('gallery' in target))return 'Galerie indisponible';
        const c=tieGeometry(g,candidates.find(q=>q.index===index)!,tie,true)!;
        let last=0;
        for(let i=0;i<=80;i++){
          const q=crossPoint(c,i/80,0),p=galleryWorld(g,q.d,q.t);
          const reason=unsafe(s,m,p,GALLERY_WIDTH,g.index,index,true);
          if(reason)return reason;
          const y=m.nativeHeight(p.x,p.z);
          if(i&&Math.abs(y-last)>.9*c.length/80)return 'Pente trop forte pour la liaison';
          last=y;
        }
        const updated=cuts.slice();
        updated[g.index]={site:previous.site,gallery:addTie(previous.gallery,tie)};
        updated[index]={site:target.site,gallery:addTie(target.gallery,[end,g.index,rib])};
        return commit(updated,9,g.index);
      }
      const edit=sharedEdit(g,d,current.t,s.yaw,action==='tunnel'?'branch':action==='dig'?'clear':'collapse');
      if(typeof edit==='string')return edit;
      if(edit.wing!==undefined){
        const side=sideRamp(g,edit.wing),reason=safeLine(s,m,side,0,g.index,g.link);
        if(reason)return reason;
        const wings=[...g.wings??[],edit.wing];
        return apply({site:previous.site,gallery:{...previous.gallery,wings}},7,g.index);
      }
      const peer=cuts[g.link];
      if(!peer||!('gallery' in peer))return 'Raccord indisponible';
      const updated=cuts.slice();
      updated[g.index]={site:previous.site,gallery:withSlide(previous.gallery,edit.slide)};
      updated[g.link]={site:peer.site,gallery:withSlide(peer.gallery,edit.slide?4-edit.slide:0)};
      return commit(updated,edit.slide?4:3,g.index);
    }
    const gallery={...previous.gallery};
    if(action==='carve'||g.volume){
      if(!current.underground)return 'Approche du front sous la voûte';
      if(action==='tunnel')return 'Percement libre actif · O pour creuser';
      const volume=drillGallery(g,current,s.yaw,s.pitch??0,action==='dig'?'clear':action,
        Math.round(g.x*1000)^Math.round(g.z*1000)^Math.round(m.site.lat*1e6));
      if(typeof volume==='string')return volume;
      if(!g.volume||g.volume.fall===undefined&&action==='carve'){
        const old=g.volume&&volumeGrid(g.volume).air;
        for(const key of volumeGrid(volume).air.keys()){
          if(old?.has(key))continue;
          const {d,t}=cellCoords(key);
          const p=galleryWorld(g,galleryLength(g)+(d+.5)*PITCH,(t+.5)*PITCH);
          const reason=unsafe(s,m,p,PITCH*.75,g.index);
          if(reason)return reason;
        }
      }
      const cost=g.volume?.fall!==undefined?3:action==='collapse'?4:5;
      return apply({site:previous.site,gallery:{...gallery,volume}},cost,g.index);
    }
    if(g.blocked){
      if(action==='collapse')return 'Déblaye les gravats avant de reprendre';
      if(remaining>5)return 'Approche des gravats à moins de 5 m';
      gallery.blocked=false;
    }else if(action==='collapse'){
      gallery.blocked=true;
      if(d>galleryFront(gallery)-1.5)return 'Recule derrière le dernier support';
    }else{
      if(action!=='tunnel')return 'Utilise le forage pour prolonger la galerie';
      if(remaining>5)return 'Approche du front à moins de 5 m';
      if((s.pitch??0)>=LINK_PITCH){
        let peer=-1,best=Infinity;
        for(const q of field.galleries){
          if(q===g||q.link!==undefined||cuts[q.index].site!==previous.site)continue;
          const j=joinArches(g,q,false);
          if(j&&j.length<best){peer=q.index;best=j.length;}
        }
        const updated=cuts.slice();
        if(peer<0){
          if(m.site.id!==previous.site)return 'Reviens au secteur du chantier pour créer la sortie';
          peer=cuts.length;
          const ramp={...galleryWorld(g,galleryLength(g)+LINK_GAP+RAMP+SECTION,0),
            heading:Math.atan2(-Math.sin(g.heading),-Math.cos(g.heading)),sections:1,blocked:false};
          const reason=safeLine(s,m,ramp);
          if(reason)return reason;
          updated.push({site:previous.site,gallery:ramp});
        }
        const target=updated[peer];
        if(!('gallery' in target))return 'Sortie invalide';
        const j=joinArches(gallery,target.gallery,false);
        if(!j)return 'Fronts non alignés';
        const other=field.galleries.find(q=>q.index===peer);
        const local=other?joinArches(g,other,false):j;
        if(!local)return 'Fronts non alignés';
        let last=0;
        for(let i=0;i<=64;i++){
          const p=galleryWorld(g,galleryLength(g)+local.gap*i/64,local.offset*i/64);
          const reason=unsafe(s,m,p,GALLERY_WIDTH,g.index,peer);
          if(reason)return reason;
          const y=m.nativeHeight(p.x,p.z);
          if(i&&Math.abs(y-last)>.9*local.length/64)return 'Pente trop forte pour cette galerie';
          last=y;
        }
        updated[g.index]={site:previous.site,gallery:{...gallery,link:peer}};
        updated[peer]={site:target.site,gallery:{...target.gallery,link:g.index}};
        return commit(updated,other?7:14,g.index);
      }
      if(!extendGallery(gallery))return 'Longueur maximale de la galerie';
      const reason=safeLine(s,m,{...g,sections:gallery.sections},galleryLength(g),g.index);
      if(reason)return reason;
    }
    return apply({site:previous.site,gallery},g.blocked?3:action==='collapse'?4:7,g.index);
  }
  if(action==='carve')return 'Ouvre une galerie avec J puis approche du front';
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
    if(g.junction){
      const tip=g.slide?'Gravats à '+metres(Math.abs(slideAt(g)-current.d))+' · N pour déblayer':
        slideTarget(g,current.d,current.t,s.yaw)?'L pour effondrer le raccord':'J sortie · O vers une galerie parallèle';
      return 'Galeries reliées · '+networkCount(g)+' accès'+(g.junction.loops?' · Boucles '+g.junction.loops:'')+' · Sortie à '+metres(exitDistance(g,current.d,current.t))+' · '+tip;
    }
    if(g.volume){
      const fall=fallAt(g.volume),p=fall&&galleryWorld(g,galleryLength(g)+fall.d,fall.t);
      if(p)return 'Gravats à '+metres(distance(p,s.player))+' · N pour déblayer';
      const slope=aimSlope(s.pitch);
      return 'O · '+(slope===0?'Horizontal':slope>0?'Montée':'Descente')+' · '+g.volume.strokes.length+'/64'+
        (volumeGrid(g.volume).caverns?' · Grotte':'')+' · Sortie à '+metres(distance(g,s.player));
    }
    if(current.underground&&!g.blocked&&remaining<=3)return 'Front · O pour creuser librement · J pour prolonger · Vise vers le haut et J pour relier';
    return 'Galerie '+galleryLength(g)+' m · '+(g.blocked?'Gravats':'Front')+' à '+metres(Math.max(0,remaining));
  }
  const p=ahead(s,6.5),aim=field.pits.find(q=>distance(q,p)<1.6);
  if(aim)return 'Fosse '+aim.level+'/4 · '+metres(PIT_STEP*aim.level);
  const depth=field.pitDepth(s.player.x,s.player.z);
  return depth>.01?'Sous la surface · '+metres(depth):
    'Fosses '+field.pits.length+' · Galeries '+field.galleries.length;
}
