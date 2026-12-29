import type {SpeeState} from './simulation';
import type {SpaceLog} from './space';
import {ANIMAL_LIMIT,MATURITY,validBiosphere,type Habitat,type Resident,type ResidentControl} from './biosphere';
import {exoHuntBody,exoNiche,exoProtection,exoSpecies,sameExoWorld} from './exoBestiary';
import {readExoSight,type ExoHunt,type ExoHuntEvent} from './exoHunt';
import {exoResidentId} from './exoTrophies';
import type {SenseAir} from './exoSenses';
import {BOARD_RANGE} from './exoSurface';
import {makeTerrain,rangeTo,surfaceFrame,travel,wrap,type ExoPoint,type ExoTerrain} from './exoTerrain';
import {mul,clamp} from './starCatalog';
import {regionKey} from './habitatCells';
import {activePet,admitWild,bayOf,finishRecord,fitError,foodFor,noBay,oldEnough,penVacancy,
  residentPet,rescueWindow,sizeOf,stow,vulnerable,yesBay,type Bay,type BayResult,type CareCommand,type Pet} from './wildCargo';

const point=(p:ExoPoint)=>({lat:p.lat,lon:p.lon});
const patience=3.25,reach=26;
const fieldOf=(s:SpeeState)=>{
  const log=s.space,e=log?.exo;
  if(s.phase!=='space'||!log?.interstellar||!e?.onFoot||!e.ship)return;
  const w={system:log.interstellar.systemId,body:e.body},body=exoHuntBody(w);
  if(body)return {e,w,body,log,ship:e.ship,near:rangeTo(e,e.ship,body.radius).distance<=BOARD_RANGE};
};
type Field=NonNullable<ReturnType<typeof fieldOf>>;
type Selection={h:Habitat;a:Resident;distance:number};
const seek=(f:Field,id:string):Selection|undefined=>{
  for(const h of f.log.biosphere?.regions??[]){
    if(!sameExoWorld(h,f.w))continue;
    for(const a of h.animals)if(exoResidentId(h,a.seed)===id)
      return {a,h,distance:rangeTo(f.e,a,f.body.radius).distance};
  }
};
const terrain=(f:Field)=>makeTerrain(f.body,f.log.exoDigs,f.w.system,f.log.exoGalleries);
function badGround(t:ExoTerrain,p:ExoPoint){
  const q=mul(surfaceFrame(p).up,t.radius);
  return t.builtOver(p)||t.cut(q.x,q.y,q.z)>0||t.opening(q.x,q.y,q.z);
}
function removeActor(hunt:ExoHunt,id:string){
  for(const g of hunt.gadgets){
    if(g.held===id){g.held=null;g.spent=true;}
    delete g.marks[id];
  }
  if(hunt.bayed?.id===id)hunt.bayed=null;
  delete hunt.actors[id];delete hunt.rise[id];delete hunt.omened[id];
  if(hunt.decoy)delete hunt.decoy.drawn[id];
  hunt.tracks=hunt.tracks.filter(t=>t.id!==id);
  delete hunt.offering;
}
function catchError(hunt:ExoHunt,t:Selection,id:string){
  const {h,a,distance}=t,actor=hunt.actors[id];
  if(['young','pregnant','nursing'].includes(exoProtection(h,a)))return 'Individu protégé · Observe sans intervenir';
  if(hunt.rival===id||hunt.tech.hung?.id===id||hunt.taking||Math.abs(hunt.rise[id]??0)>.8)return 'Cet individu ne peut pas voyager';
  if(!(a.energy>.22)||actor?.bleed||actor?.dragged)return 'Animal affaibli · Laisse-le récupérer';
  if(a.hunter){
    if(actor?.mode!=='held'||actor.until<=hunt.save.tick)return 'Immobilise d’abord le prédateur au sol';
    if(distance>5.5)return 'Approche à moins de 5,5 m de la prise';
  }else if(actor&&actor.hp<exoSpecies(h,exoNiche(h,a))!.hp)return 'Animal blessé · Laisse-le se rétablir';
  if(distance>reach)return 'Approche à moins de '+reach+' m';
  return '';
}
function released(b:Bay,m:Pet,q:BayResult){
  if(q.ok)finishRecord(b,m,'returned');
  return q;
}

/** Release into the living, loaded birth range only. Resident origin survives
 * an inter-cell migration and the resulting population must pass the same
 * integrity checks as a cold restore before we give up ownership. */
function release(f:Field,m:Pet,b:Bay):BayResult{
  if(!sameExoWorld(f.w,m.from))return noBay('Remise en liberté sur le monde d’origine uniquement');
  if(m.bed==='pen'||m.bed==='egg'||!oldEnough(m)||m.health<55||m.food<19)return noBay('Soigne et embarque d’abord cet adulte');
  if(b.caravan?.id===m.id){
    if(rangeTo(f.e,b.caravan.at,f.body.radius).distance>13)return noBay('Appelle le compagnon près de toi');
  }else if(!f.near)return noBay('Rejoins la soute');
  const r=f.body.radius,life=f.log.biosphere;
  if(!life||rangeTo(f.e,m.from.site,r).distance>150)return noBay('Rejoins la zone de capture à moins de 150 m');
  if(seek(f,m.id))return noBay('Identité déjà présente dans cette harde');
  const t=terrain(f),where=b.caravan?.id===m.id?b.caravan.at:m.from.site;
  // Try the closest suitable plot. No arbitrary spawning over a mine or in a roof.
  const choices=life.regions.flatMap(h=>sameExoWorld(m.from,h)&&h.animals.length<ANIMAL_LIMIT&&
    !h.animals.some(a=>a.seed===m.seed)?h.plots.flatMap((p,index)=>p?
      [{h,p,index,d:rangeTo(p,where,r).distance}]:[]):[]).sort((a,b)=>a.d-b.d);
  for(const {h,p,index,d} of choices){
    if(d>320)break;
    const origin=regionKey(h)!==regionKey(m.from.cell);
    const candidates=[where,m.from.site,p];
    for(const at of candidates){
      if(rangeTo(f.ship,at,r).distance<6||rangeTo(f.e,at,r).distance>152||badGround(t,at))continue;
      const animal:Resident={...point(at),home:point(m.from.home),plot:index,energy:clamp(m.food/100,.29,1),
        heading:rangeTo(f.e,at,r).bearing,seed:m.seed,stride:0,hunter:foodFor(m)==='meat',
        age:MATURITY+1,rest:24,activity:'rest'};
      if(origin)animal.origin={...m.from.cell};
      if(m.line)animal.kin={generation:m.generation,parent:Number(m.line.parents[0].split('/').at(-1))};
      const next={...h,animals:[...h.animals,animal]};
      if(origin)next.crossings={arrivals:(h.crossings?.arrivals??0)+1,departures:h.crossings?.departures??0};
      const updated={...life,regions:life.regions.map(q=>q===h?next:q)};
      if(!validBiosphere(updated))continue;
      f.log.biosphere=updated;
      return released(b,m,yesBay(m.name+' · De retour dans son habitat'));
    }
  }
  return noBay('Pas de parcelle compatible libre près du lieu de capture');
}

/** Fixed-step travel on the same sphere as the hunter. No drift in longitude at
 * the date line. Skirt cuts and cliff faces with a small fan before giving up. */
function walk(f:Field,b:Bay,m:Pet,dt:number,hunt:ExoHunt){
  const c=b.caravan!,r=f.body.radius,stasis=m.bed==='cradle';
  const from=rangeTo(c.at,f.e,r);
  if(c.wait||f.e.underground)return 0;
  let to=from;
  const g=sizeOf(m);
  let gap=stasis?Math.max(4.65,2.4+.55*g.length+.48*g.height):Math.max(2.6,.65*g.length);
  if(c.order==='trail'&&from.distance<22){
    let target:ExoPoint|undefined,best=Infinity;
    for(const n of hunt.tracks){
      if(n.id===m.id)continue;
      const a=rangeTo(f.e,n,r).distance;
      if(a<3||a>48)continue;
      const score=a+Math.max(0,hunt.save.tick-n.tick)*.1;
      if(score<best){best=score;target=n;}
    }
    if(target){to=rangeTo(c.at,target,r);gap=1.1;}
  }
  const pace=stasis?7.2:(5.6+2*m.traits.pace+(m.lessons>=6?3:0))*(vulnerable(m)?.58:1);
  const d=Math.min(pace*dt,to.distance-gap);
  if(d<=0)return 0;
  const speed=m.lessons>=4?7:4;
  const heading=wrap(c.heading+clamp(wrap(to.bearing-c.heading),-speed*dt,speed*dt));
  if(Math.abs(wrap(heading-to.bearing))>1.3){c.heading=heading;return 0;}
  const t=terrain(f),y=t.footing(c.at),toShip=rangeTo(c.at,f.ship,r).distance;
  for(const a of [0,.48,-.48,1,-1,1.45,-1.45]){
    const target=travel(c.at,heading+a,d,r);
    if(rangeTo(target,f.ship,r).distance<Math.min(6+.5*g.length,toShip))continue;
    if(!stasis&&(badGround(t,target)&&!badGround(t,c.at)||Math.abs(t.footing(target)-y)>Math.max(.24,d*1.35)))continue;
    c.at=point(target);c.heading=wrap(heading+a+target.turn);
    return d;
  }
  c.heading=heading;return 0;
}
const moved=(a:Habitat['animals'][number],h:Habitat)=>a.origin??h;
export type BayAction=CompanionAction|CareCommand|'practice'|'tournament';
export type CompanionAction='release'|'deploy'|'load'|'recall';
export class BaySession{
  private offered?:{id:string;elapsed:number};
  private swept?:Habitat[];
  private retired?:{b:Bay;count:number;keys:Set<string>};
  private trail=0;
  private pace=0;
  reset(){this.offered=undefined;this.swept=undefined;this.retired=undefined;this.trail=this.pace=0;}
  control(hunt:ExoHunt,normal?:ResidentControl):ResidentControl|undefined{
    const id=hunt.offering;
    return !id?normal:(h,a)=>exoResidentId(h,a.seed)===id||!!normal?.(h,a);
  }
  private abort(hunt:ExoHunt){
    this.offered=undefined;delete hunt.offering;
  }
  private admit(s:SpeeState,f:Field,hunt:ExoHunt,t:Selection,id:string){
    const b=s.bay??bayOf(),{h,a}=t,actor=hunt.actors[id];
    this.abort(hunt);
    const reason=catchError(hunt,t,id);
    if(reason)return noBay(reason);
    if(!a.hunter&&!b.stock.fronds)return noBay('Aucune fronde disponible');
    const m=residentPet(b,h,a);
    if(!m||m.id!==id)return noBay('Aucun enclos compatible');
    const fit=fitError(s,b,m);if(fit)return noBay(fit);
    if(actor)m.health=clamp(100*actor.hp/exoSpecies(h,m.niche)!.hp,1,100);
    const life=f.log.biosphere;
    if(!life?.regions.includes(h)||!h.animals.includes(a)||!admitWild(b,m))return noBay('Le groupe s’est éloigné');
    if(!a.hunter)b.stock.fronds--;
    s.bay=b;b.caravan!.heading=a.heading;
    f.log.biosphere={...life,regions:life.regions.map(v=>v===h?{...v,animals:v.animals.filter(n=>n!==a)}:v)};
    removeActor(hunt,id);this.swept=undefined;
    return yesBay(m.name+' · Caisson en escorte, ramène-le à la navette');
  }
  call(s:SpeeState,hunt:ExoHunt,air?:SenseAir):BayResult{
    if(this.offered){this.abort(hunt);return yesBay('Appât rangé');}
    const f=fieldOf(s);
    if(!f||f.e.underground)return noBay('Sors à pied en surface');
    const b=s.bay??bayOf();
    if(b.caravan)return this.act(s,b.caravan.id,f.near?'load':'recall');
    if(hunt.offering)delete hunt.offering;
    if(b.trial)return noBay('Termine d’abord l’épreuve dans la lice');
    if(penVacancy(b)<0)return noBay('Six enclos déjà occupés');
    const sight=readExoSight(hunt,f.log,air).sight;
    if(!sight)return noBay('Vise un adulte dans le masque');
    if(!sight.known)return noBay('Scanne cette espèce avec X');
    const t=seek(f,sight.id);
    if(!t)return noBay('Cible hors de portée');
    const reason=catchError(hunt,t,sight.id);
    if(reason)return noBay(reason);
    const m=residentPet(b,t.h,t.a);
    if(!m)return noBay('Animal indisponible');
    const size=fitError(s,b,m);if(size)return noBay(size);
    if(t.a.hunter)return this.admit(s,f,hunt,t,sight.id);
    if(!b.stock.fronds)return noBay('Aucune fronde disponible');
    if(hunt.cloaked||f.e.motion>=.55)return noBay('Découvre-toi et reste immobile');
    this.offered={id:sight.id,elapsed:0};
    hunt.offering=sight.id;
    return yesBay('Fronde tendue · Reste immobile et garde l’animal en vue');
  }
  /** Walk around the actual box, not through its centre. Let a player
   * already inside the margin move out, even with a legacy save. */
  hold(s:SpeeState,before:ExoPoint){
    const b=s.bay,a=b?.caravan,m=b&&activePet(b);
    if(!a||!m)return;
    const f=fieldOf(s);
    if(!f||f.e.underground||f.e.lat===before.lat&&f.e.lon===before.lon)return;
    const g=sizeOf(m),wide=g.width*.5+.52,long=g.length*.5+.52;
    const gap=(p:ExoPoint)=>{
      const {distance:d,bearing}=rangeTo(a.at,p,f.body.radius);
      return Math.max(Math.abs(Math.cos(bearing-a.heading)*d)-long,Math.abs(Math.sin(bearing-a.heading)*d)-wide);
    };
    if(gap(f.e)<Math.min(0,gap(before))){Object.assign(f.e,point(before));f.e.floor=terrain(f).footing(before);}
  }
  boarding(s:SpeeState){
    const f=fieldOf(s),b=s.bay;
    if(!f?.near||f.e.underground||!b?.caravan)return;
    return this.act(s,b.caravan.id,'load');
  }
  act(s:SpeeState,id:string,action:CompanionAction):BayResult{
    const f=fieldOf(s),b=s.bay,m=b?.residents.find(v=>v.id===id);
    if(!f||f.e.underground||!b||!m)return noBay('Rejoins la surface à pied');
    if(m.rescue>0&&b.caravan?.id===id){
      const g=sizeOf(m);
      if(rangeTo(f.e,b.caravan.at,f.body.radius).distance>Math.max(4,.6*g.length+1.6))return noBay('Approche du compagnon en détresse');
      m.rescue=0;m.bed='cradle';m.quarantine=36;m.health=Math.max(m.health,18);
      b.caravan.order='follow';b.caravan.wait=false;b.caravan.where=f.w;
      return yesBay(m.name+' · Caisson de secours déployé, rejoins la navette');
    }
    if(action==='release')return release(f,m,b);
    if(action==='deploy'){
      if(!f.near||m.bed!=='transport'||b.caravan)return noBay('Rejoins la soute, avec une place libre au sol');
      if(!oldEnough(m)||m.quarantine||!m.lessons||m.health<60||m.food<28||m.fatigue>74)return noBay('Prévois soins, repos et leçon de rappel au vivier');
      const p=rangeTo(f.ship,f.e,f.body.radius);
      const at=travel(f.ship,p.bearing+.44,Math.max(7.5,p.distance),f.body.radius);
      if(badGround(terrain(f),at))return noBay('Terrain encombré · Essaie de l’autre côté de la navette');
      m.bed='escort';m.outings++;
      b.caravan={id,where:f.w,at:point(at),heading:f.e.heading,wait:false,order:'follow'};
      return yesBay(m.name+' · En escorte');
    }
    const a=b.caravan;
    if(a?.id!==id)return noBay('Aucun compagnon déployé');
    a.wait=false;a.order='follow';
    if(action==='recall')return yesBay(m.name+' · Rappel en cours');
    if(!f.near)return noBay('Rejoins la navette pour le chargement');
    if(rangeTo(a.at,f.ship,f.body.radius).distance>19)return noBay('Le compagnon revient · Attends près de la soute');
    this.trail=this.pace=0;
    return stow(b,m);
  }
  /** Compressed history can generate an old seed again. The active register
   * wins before a second harvest, taming attempt or hunt can see that seed. */
  sweep(b:Bay|undefined,log:SpaceLog){
    const life=log.biosphere;
    if(!b||!life||this.swept===life.regions)return;
    if(this.retired?.b!==b||this.retired.count!==b.records.length){
      this.retired={b,count:b.records.length,keys:new Set(b.records.filter(n=>n.end!=='returned').map(n=>n.id))};
    }
    const retired=this.retired.keys;
    const owned=b.residents.filter(m=>m.from.system===log.interstellar?.systemId&&m.from.body===log.exo?.body);
    let next:Habitat[]|undefined;
    if(owned.length||retired.size)for(const h of life.regions){
      if(log.interstellar?.systemId!==h.system||log.exo?.body!==h.body)continue;
      const taken=(a:Resident)=>retired.size>0&&retired.has(exoResidentId(h,a.seed))||owned.some(m=>a.seed===m.seed&&regionKey(moved(a,h))===regionKey(m.from.cell));
      if(!h.animals.some(taken))continue;
      next??=life.regions.slice();
      next[life.regions.indexOf(h)]={...h,animals:h.animals.filter(a=>!taken(a))};
    }
    if(next)log.biosphere={...life,regions:next};
    this.swept=next??life.regions;
  }
  step(s:SpeeState,hunt:ExoHunt,events:readonly ExoHuntEvent[],dt:number):BayResult|undefined{
    delete hunt.screening;
    const b=s.bay;
    if(!this.offered&&!b?.caravan)return;
    const f=fieldOf(s);
    if(this.offered){
      const o=this.offered,t=f&&seek(f,o.id);
      if(!f||!t||f.e.underground||hunt.offering!==o.id||f.e.motion>=.55||hunt.cloaked||!hunt.save.health||
        events.some(n=>n.type==='hurt'||n.type==='blade'||n.type==='plasma'||n.type==='launch'||n.type==='throw')||
        catchError(hunt,t,o.id)||Math.abs(wrap(rangeTo(f.e,t.a,f.body.radius).bearing-f.e.heading))>1.14||
        (o.elapsed+=dt)>20){
        this.abort(hunt);return noBay('Approche interrompue · Ration conservée');
      }
      if(o.elapsed>=patience&&t.distance<=4.85)return this.admit(s,f,hunt,t,o.id);
    }
    if(!b?.caravan)return;
    const m=activePet(b);
    if(!m)return;
    if(!f||!sameExoWorld(f.w,b.caravan.where)){
      // Rescue after a forced evacuation. Normal departure goes through boarding().
      if(m.bed==='escort'){m.health=Math.max(1,m.health-18);m.bond=Math.max(0,m.bond-4);}
      stow(b,m);return yesBay(m.name+' · Caisson récupéré par les secours');
    }
    for(const v of events)if(v.type==='screened'&&m.bed==='escort'){
      m.health=Math.max(1,m.health-v.damage);m.fatigue=Math.min(100,m.fatigue+3);
    }
    if(m.bed==='escort'&&(m.health<15||m.rescue>0)){
      this.pace=0;
      if(!m.rescue){m.rescue=rescueWindow;return noBay(m.name+' · Détresse, approche et déploie le caisson avec Maj X');}
      m.rescue=Math.max(0,m.rescue-dt);
      if(!m.rescue){
        finishRecord(b,m,'lost');
        return noBay(m.name+' · Secours trop tardif, souvenir inscrit au mémorial');
      }
      return;
    }
    const d=walk(f,b,m,dt,hunt);
    this.trail=(this.trail+d*2.7)%(Math.PI*2);this.pace=dt>0?d/dt:0;
    if(m.bed==='escort'&&!vulnerable(m)&&m.lessons>=5&&!f.e.underground&&
      rangeTo(f.e,b.caravan.at,f.body.radius).distance<7)hunt.screening=m.lessons>=6?.23:.15;
  }
  note(s:SpeeState){
    const f=fieldOf(s);if(!f)return;
    if(this.offered){
      const goal=seek(f,this.offered.id);
      return {text:'Appât · '+(goal?goal.distance.toFixed(1)+' m · ':'')+'reste immobile',action:'Ranger la fronde'};
    }
    const b=s.bay,m=b&&activePet(b);
    if(!m||!b?.caravan)return;
    const d=rangeTo(f.e,b.caravan.at,f.body.radius).distance;
    if(m.rescue)return {text:m.name+' · '+Math.ceil(d)+' m · Détresse '+Math.ceil(m.rescue)+' s',action:'Secourir'};
    return {text:m.name+' · '+(m.bed==='cradle'?'Caisson':b.caravan.wait?'En poste':b.caravan.order==='trail'?'Piste':'Escorte')+
      ' · '+d.toFixed(1)+' m'+(m.bed==='escort'&&vulnerable(m)?' · Santé '+Math.ceil(m.health)+' %':''),
      action:f.near?'Charger':'Rappeler'};
  }
  pose(s:SpeeState){
    const b=s.bay,m=b&&activePet(b),a=b?.caravan;
    if(m&&a)return {m,at:a.at,heading:a.heading,walk:Math.min(1,this.pace*.3),stride:this.trail};
  }
}
export type BayPose=NonNullable<ReturnType<BaySession['pose']>>;
