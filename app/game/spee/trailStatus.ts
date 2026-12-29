import type {SpeeState} from './simulation';
import {rangeTo,wrap} from './bodyFrame';
import {FIELD_SCALE as U,type FieldXY} from './fieldAtlas';
import {activeTrail,fieldParty} from './trailHost';
import {distance,lineClear} from './fieldActors';
import {apron,ferryPose,purge,saluting} from './trailExtract';
import {deployed,HZ,LIFT,stage,stamped} from './trailState';
import {trailWeather} from './trailGround';
import {WRISTCOMP_SCAN} from '../systems/huntWristcomp';

/** A direction to the task, never an omniscient list of hidden animals.
 * An unobserved quarry leads to its search area. */
export function trailStatus(s:SpeeState){
  const c=activeTrail(s),e=s.space?.exo;
  if(!c||!e||e.body!==c.p.site.body||e.underground)return;
  const {p,t}=c,{site,mission}=p,a=site.local(e),phase=stage(p,t),boss=t.boss,clock=purge(t);
  const walking=!!fieldParty(s);
  const threat=p.force.map((q,i)=>({v:t.party[i],q})).filter(({q,v})=>
    walking&&v.hp>0&&deployed(p,t,q)&&distance(v,a)<18);
  const danger=threat.filter(o=>o.v.attack.pendingAttackId)
    .sort((a,b)=>a.v.attack.telegraphSeconds-b.v.attack.telegraphSeconds)[0];
  const nearest=threat.filter(o=>o.v.seen!==null||
    (o.v.brain.mode==='engage'||o.v.hit>0)&&lineClear(site,a,1.58,o.v,o.q.height*.48+o.q.y))
    .sort((q,r)=>distance(q.v,a)-distance(r.v,a))[0];
  const b=p.boss,show=phase==='boss'&&!boss.buried&&distance(boss,a)<21&&
    lineClear(site,a,1.58+(e.perch?.lift??0),boss,b.height*.5+boss.lift);
  const onPad=rangeTo(e,site.origin,site.radius).distance<=9;
  const gate={x:b.lo,z:0};
  const move=mission.boss.attacks.find(m=>m.id===boss.move);
  function point(){
    if(!walking)return {x:0,z:0};
    if(clock!==null)return p.consoles.filter((_,i)=>t.consoles[i]===null).sort((q,r)=>distance(q,a)-distance(r,a))[0]??boss;
    switch(phase){
      case 'scan':return p.traces.find((_,i)=>t.traces[i]===null)!;
      case 'recover':return p.relics.find((_,i)=>t.relics[i]===null)!;
      case 'hunt':return nearest?.v??{x:p.traces.at(-1)!.x+12,z:0};
      case 'rally':return gate;
      case 'boss':return show||t.study!==null?boss:b;
      case 'rite':return boss;
      case 'board':return apron(p);
      default:return p.extraction;
    }
  }
  const q:FieldXY=point();
  const way=rangeTo(e,site.point(q.x,q.z),site.radius);
  const n=way.distance;
  const label=mission.objectives.find(o=>o.kind===phase)?.label;
  const problem=trailWeather(t)?.zones.find(v=>Math.abs(v.x-a.x)<v.w/2+.38&&Math.abs(v.z-a.z)<v.d/2+.38);
  let title=mission.title,note='',action:'scan'|'interact'|undefined;
  if(!walking){
    if(phase==='orbit'){title=mission.trophy.name;note='N · Remontez en orbite';}
    else if(e.onFoot)note='Reprenez la navette vers l’aire de départ';
    else if(e.phase==='landed')note=onPad?'E · Débarquer':'Pose hors de l’aire de départ';
    else note=!onPad?'Rejoignez l’aire de pose':e.altitude<40?'E · Se poser':'N · Descendre';
  }else if(clock!==null){
    title='Purge · '+Math.ceil(clock)+' s';note='Consoles '+stamped(t.consoles)+' / 3';
    if(n<=110*U)action='interact';
  }else switch(phase){
    case 'scan':
      title=label!;note='Indices '+stamped(t.traces)+' / '+t.traces.length;
      if(n<=WRISTCOMP_SCAN.signatures.traceRange*U){
        const y=site.height(q.x,q.z)+('y' in q?Number(q.y):0),eye=.96+(e.perch?.lift??0);
        const clear=lineClear(site,a,eye,q,y-site.height(q.x,q.z));
        if(!clear)note='Indice masqué · Décalez-vous';
        else if(Math.hypot(n,y-site.height(a.x,a.z)-eye)<=WRISTCOMP_SCAN.signatures.traceRange*U)action='scan';
      }
      break;
    case 'hunt':
      title=label!;note=t.kills.length+' / '+p.hunt+' · '+(nearest?nearest.q.name:'Cherchez les patrouilles');break;
    case 'recover':
      title=label!;note=stamped(t.relics)+' / '+p.relics.length;
      if(n<=105*U)action='interact';break;
    case 'rally':title='Atteindre l’arène';note='Tenez la position';break;
    case 'boss':
      title=mission.targetName;
      note=boss.locked?'Énergie brouillée · Arme blanche':boss.buried?'Sous le sol':
        boss.heads?'Tête · '+boss.heads.target:t.mission==='ice-cryostalker'?'Plaques '+(3-t.plates)+' / 3':
        mission.boss.phases.findLast(u=>boss.hp/b.max<=u.startsAtHealthRatio)?.label??'Duel';
      if(show&&t.study===null&&n<WRISTCOMP_SCAN.signatures.contactRange*U)action='scan';
      break;
    case 'rite':title=mission.trophy.name;note='Rite · À portée du corps';if(n<125*U)action='interact';break;
    case 'ferry':
      title=saluting(t)?mission.trophy.name:'Balise d’extraction';
      note='Navette en approche · '+Math.ceil((LIFT-t.ferry)/HZ)+' s';break;
    case 'signal':title='Validez la balise';note='Au sol · Aire d’extraction';if(n<=115*U)action='interact';break;
    case 'board':title='Rejoignez la rampe';note='Embarquement';if(n<=12)action='interact';break;
  }
  const warn=walking&&(boss.warn>0?move?.label+' · '+(boss.warn/HZ).toFixed(1)+' s':
    danger?'Esquive · '+danger.v.attack.telegraphSeconds.toFixed(1)+' s':
      problem?problem.alert?'Danger imminent':'Quittez la zone':undefined);
  const focus=show||nearest;
  const health=show?boss.hp/b.max:nearest?nearest.v.hp/nearest.q.max:undefined;
  return {phase,mission:t.mission,walking,title,note,turn:wrap(way.bearing-e.heading),distance:n,
    alert:warn||undefined,action,health,target:focus&&(show?mission.targetName:nearest!.q.name),
    ritual:t.ritual&&{...t.ritual},ship:ferryPose(p,t,e)?.point};
}
export type TrailStatus=NonNullable<ReturnType<typeof trailStatus>>;
