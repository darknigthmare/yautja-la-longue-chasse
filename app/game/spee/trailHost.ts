import {MISSION_BY_ID} from '../data';
import type {MissionId} from '../types';
import {WRISTCOMP_SCAN} from '../systems/huntWristcomp';
import {type TrophyRitualAction} from '../systems/trophyRitual';
import {starLanding} from './starflight';
import {rangeTo} from './bodyFrame';
import {travelBook} from './regionalTravels';
import {fieldEye,type FieldReply} from './fieldSurvey';
import {distance,lineClear} from './fieldActors';
import {FIELD_SCALE as U} from './fieldAtlas';
import type {SpeeState} from './simulation';
import {trailPlan,trailWorlds,type Beacon} from './trailPlan';
import {trailTotals} from './trailRewards';
import {clearArena,deployed,finished,HZ,MAX_LOG,stage,startTrail,trailRecord,
  type Trail,type TrailBook,type TrailTurn} from './trailState';
import {aim,witness,ballistics,guards,hurt,type TrailFrame,type TrailInput} from './trailFight';
import {ground} from './trailGround';
import {leader} from './trailLeader';
import {blows} from './trailBlows';
import {arrival,canClaim,condition,ferry,purge,rite,ritualSeed,saluting} from './trailExtract';

const no=(message:string):FieldReply=>({ok:false,message});
export function activeTrail(s:SpeeState){
  const t=s.provinces?.trails?.active;
  if(!t)return;
  const p=trailPlan(t);
  if(p)return {p,t};
}
export function readyFor(book:TrailBook|undefined,id:MissionId){
  const needs=MISSION_BY_ID[id].prerequisiteMissionId;
  return !needs||!!book?.log.some(r=>r.mission===needs);
}
export function enlist(s:SpeeState,id:MissionId):FieldReply{
  const log=s.space,f=log?.interstellar,d=trailWorlds.find(w=>w.missionId===id);
  if(!d||s.phase!=='space'||!log?.free||log.exo||log.boarding||log.interior||!f||
    f.mode==='boost'||starLanding(f)?.id!==d.bodyId)return no('Rejoignez d’abord l’orbite de la planète.');
  const book=s.provinces?.trails;
  if(book?.active||s.surveys?.walk)return no('Une autre sortie est en cours.');
  if(!readyFor(book,id))return no('Terminez la chasse précédente.');
  if(book&&book.log.length>=MAX_LOG)return no('Le registre des chasses est plein.');
  const visit=book?.log.filter(r=>r.mission===id).length??0;
  const p=trailPlan({mission:id,visit});
  if(!p)return no('Trajet indisponible.');
  const b=travelBook(s).trails??={version:1,serial:0,log:[],active:null,result:null};
  b.active=startTrail(p,++b.serial);b.result=null;
  return {ok:true,message:p.mission.title};
}
export function standDown(s:SpeeState,run:string,lost=false):FieldReply{
  const b=s.provinces?.trails;
  if(!b?.active||b.active.run!==run)return no('Cette chasse est close.');
  if(!lost&&s.space?.exo)return no('Remontez en orbite pour quitter la chasse.');
  b.active=null;b.result=lost?'failed':'abandoned';
  return {ok:true,message:lost?'Chasse perdue · Aucune prise rapportée':'Chasse abandonnée'};
}
export function fieldParty(s:SpeeState){
  const c=activeTrail(s),e=s.space?.exo;
  if(!c||!e?.onFoot||!e.ship||e.underground||c.p.site.body!==e.body)return;
  const {p,t}=c,site=p.site;
  // A mission starts at its own pad. A free landing anywhere else
  // remains a free landing, including on the very same world.
  const pad=t.landed===null?site.parking():arrival(p);
  if(rangeTo(e.ship,pad,site.radius).distance>(t.landed===null?9.001:.002))return;
  return {p,t,e};
}
function sample(s:SpeeState,input:TrailInput):TrailFrame|undefined{
  const c=fieldParty(s);
  if(!c)return;
  const {p,t,e}=c;
  return {p,t,input,eye:fieldEye(p.site,e,input.high),out:{harm:[]}};
}
export function trailBerth(s:SpeeState,wasWalking:boolean,health:number){
  const e=s.space?.exo,c=activeTrail(s);
  if(!e||!c||e.body!==c.p.site.body)return;
  const {p,t}=c;
  if(e.onFoot){
    t.aboard=null;t.health=0;
    if(fieldParty(s)){t.arrived=true;t.previous=null;}
  }else if(wasWalking&&t.signal!==null&&t.landed!==null&&e.phase==='landed'&&health>0&&
    rangeTo(e,arrival(p),p.site.radius).distance<.002){
    t.aboard=t.ticks;t.health=condition(health);
  }
}
export function trailOrbit(s:SpeeState){
  const log=s.space,b=s.provinces?.trails,t=b?.active;
  if(!b||!t||t.aboard===null||log?.exo||!log?.interstellar||t.signal===null||t.landed===null)return;
  const p=trailPlan(t);
  if(!p||log.interstellar.anchor!==p.site.body||log.interstellar.mode!=='coast')return;
  b.log.push(trailRecord(t));b.result='success';b.active=null;
  const reward=trailTotals(b).last!;
  log.interstellar.warning=(p.mission.trophy.name+' · +'+reward.honor+' honneur · +'+reward.marks+' marques').slice(0,98);
}

export function trailCue(t:Trail,action:TrophyRitualAction){
  if(!t.ritual)return false;
  t.cue??=action;
  return true;
}
function near(f:TrailFrame,q:Beacon,reach:number){
  const {eye,p}=f,y=p.site.height(q.x,q.z)-p.site.origin.level+q.y;
  return Math.hypot(distance(eye,q),aim(p.site,eye).y-y)<=reach*U&&
    lineClear(p.site,eye,eye.high+.96,q,Math.max(.4,q.y));
}

const scan=WRISTCOMP_SCAN.signatures;
export function readTrail(f:TrailFrame,charge:number){
  const {p,t,input}=f;
  if(!input.mask||charge<scan.cost)return {text:'Analyse · Rechargez le masque'};
  if(t.cooldown)return {text:'Analyse en cours'};
  let text='';
  for(const [i,q] of p.traces.entries())if(t.traces[i]===null&&near(f,q,scan.traceRange)){
    t.traces[i]=t.ticks;witness(f,q.id);
    text=finished(t.traces)?p.mission.objectives[0].label+' · Terminé':'Indice de chasse · '+t.traces.filter(Boolean).length+' / '+p.traces.length;
  }
  for(const [i,c] of p.force.entries()){
    const a=t.party[i];
    if(!a.hp||a.seen!==null||!deployed(p,t,c)||!near(f,{x:a.x,z:a.z,id:c.id,y:c.y+c.height*.5},scan.contactRange))continue;
    a.seen=t.ticks;
    text||='Contact · '+c.name;
  }
  const b=t.boss;
  if(t.entry!==null&&t.study===null&&b.hp&&!b.buried&&
     near(f,{x:b.x,z:b.z,y:b.lift+p.boss.height*.5,id:p.boss.species},scan.contactRange)){
    t.study=t.ticks;text=p.mission.targetName+' · Signature enregistrée';
  }
  if(!text)return;
  t.cooldown=Math.round(scan.recoverySeconds*HZ);
  return {text,cost:scan.cost};
}
export function trailGesture(s:SpeeState,action:'scan'|'interact',input:TrailInput,charge:number){
  const f=sample(s,input);
  if(!f)return;
  const {p,t,eye}=f;
  if(!t.arrived||!t.ticks||!input.health)return;
  if(t.ritual){
    if(action==='interact')trailCue(t,'interact');
    return {text:'Rite de la prise'};
  }
  if(saluting(t))return {text:'Présentation de la prise'};
  if(action==='scan')return !input.busy&&p.site.inside(eye.x,eye.z)?readTrail(f,charge):undefined;
  if(t.call!==null&&t.signal===null&&distance(eye,{x:0,z:0})<=23)
    return {text:'Rejoignez l’aire d’extraction'};
  if(t.landed!==null&&t.signal===null&&distance(eye,p.extraction)<31){
    if(distance(eye,p.extraction)>115*U||eye.high>.08)return {text:'Confirmez au pied de la balise'};
    if(input.busy)return {text:'Libérez vos mains'};
    t.signal=t.ticks;witness(f,p.extraction.id);
    return {text:'Balise confirmée · Rejoignez la rampe et embarquez'};
  }
  if(input.busy)return;
  if(purge(t)!==null&&!t.pending){
    const i=p.consoles.findIndex((q,i)=>t.consoles[i]===null&&near(f,q,110));
    if(i!==-1){
      t.consoles[i]=t.ticks;witness(f,p.consoles[i].id);t.pending=p.consoles[i].id;
      return {text:'Console '+String.fromCharCode(65+i)+' neutralisée'};
    }
  }
  if(t.death!==null&&t.claim===null&&distance(t.boss,eye)<2.6){
    if(purge(t)!==null)return {text:'Coupez les trois consoles avant le rite'};
    if(!canClaim(f))return {text:'Prenez appui près du corps'};
    t.ritual=ritualSeed(p);
    return {text:'Observez le rythme puis exécutez les six gestes',unveil:true};
  }
  if(finished(t.traces)){
    const i=p.relics.findIndex((q,i)=>t.relics[i]===null&&near(f,q,105));
    if(i!==-1){
      t.relics[i]=t.ticks;witness(f,p.relics[i].id);
      return {text:p.mission.objectives.find(o=>o.kind==='recover')!.label+' · '+t.relics.filter(Boolean).length+' / '+p.relics.length};
    }
  }
  if(t.claim!==null&&t.landed===null&&distance(eye,p.extraction)<=115*U)return {text:'La navette approche'};
}

export function trailStride(s:SpeeState){
  const c=fieldParty(s);
  if(!c)return 1;
  return c.t.ritual||saluting(c.t)?0:c.t.pace;
}
export function tickTrail(s:SpeeState,input:TrailInput):TrailTurn|undefined{
  const c=fieldParty(s);
  if(!c)return;
  const {p,t,e}=c;
  if(!input.health){standDown(s,t.run,true);return {harm:[],lost:true,save:true};}
  t.arrived=true;t.ticks++;
  if(t.cooldown)t.cooldown--;
  const f=sample(s,input)!,{out,eye}=f;
  if(input.blow){
    input.ranged??=input.blow.weapon==='plasma';
    input.energy??=input.ranged&&!input.blow.quiet;
  }
  if(saluting(t))f.input={...input,safe:true,blow:undefined};
  ferry(f,e);
  if(!p.site.inside(eye.x,eye.z)){
    t.pace=1;t.previous=null;
    if(t.ritual)rite(f);
    // A countdown cannot be stopped by stepping across the edge of a map.
    if(purge(t)===null)return out;
  }
  if(t.entry===null&&clearArena(p,t)&&eye.x>=p.boss.lo-9){
    t.entry=t.ticks;
    out.message=p.mission.targetName+' · Arène ouverte';out.save=true;
  }
  const feet=ground(f);
  guards(f);
  const multiplier=leader(f,feet);
  if(out.lost){standDown(s,t.run,true);return out;}
  if(!saluting(t))blows(f,multiplier);
  ballistics(f);
  rite(f);
  if(t.claim===t.ticks)t.date=s.epoch+s.physical/86400;
  if(t.damage>=1){
    hurt(f,'sol',t.damage,false);t.damage=0;
  }
  if(out.push&&!e.perch&&!input.high){
    // A surge may displace a standing hunter, never through a support
    // or into the exclusion radius of a landed craft.
    const dest={x:eye.x+out.push/60,z:eye.z},at=p.site.point(dest.x,dest.z);
    const step=p.site.height(dest.x,dest.z);
    if(p.site.inside(dest.x,dest.z)&&!p.site.blocked(eye,dest)&&Math.abs(step-e.floor)<.3&&
      rangeTo(at,e.ship!,p.site.radius).distance>6.01){
      e.lat=at.lat;e.lon=at.lon;e.floor=step;
    }
  }
  return out;
}
export function trailScene(s:SpeeState){
  const c=fieldParty(s);
  if(c)return {...c,phase:stage(c.p,c.t)};
}
