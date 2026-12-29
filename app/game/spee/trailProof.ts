import {MISSION_BY_ID} from '../data';
import type {MissionId} from '../types';
import {WRISTCOMP_SCAN} from '../systems/huntWristcomp';
import {TROPHY_RITUAL_TIMING} from '../systems/trophyRitual';
import {APEX_TROPHY_REACH} from '../systems/trophyHarvestV111';
import {huntPlanetCodeV1} from '../systems/huntPlanetCodeV1';
import {FIELD_SCALE as U} from './fieldAtlas';
import {bounded,distance,int,lineClear,shape,xy} from './fieldActors';
import {trailPlan,type Beacon,type TrailPlan} from './trailPlan';
import {clearArena,deployed,finished,HZ,lastMark,LIFT,MAX_LOG,trailRecord,
  type TrailRecord,type TrailBook} from './trailState';

/** A mission, from the first signature through the stern ramp. The receipt
 * remains replayable without regenerating or persisting live AI for a save. */
function landmarks(p:TrailPlan,r:TrailRecord){
  const {site}=p;
  if(!Array.isArray(r.proof)||r.proof.length>p.traces.length+p.relics.length+p.consoles.length+3)return false;
  const seen=new Set<string>();
  let last=0;
  for(const a of r.proof){
    if(!shape(a,'id at x y z')||!xy(a)||!bounded(a.y,-10,35)||!int(a.at,Math.max(1,last),r.ticks)||
      typeof a.id!=='string'||seen.has(a.id)||!site.inside(a.x,a.z))return false;
    seen.add(a.id);last=a.at;
  }
  function check(q:Beacon,at:number|null,range:number){
    const a=r.proof.find(o=>o.id===q.id);
    if(at===null)return !a;
    if(!a||at!==a.at)return false;
    seen.delete(q.id);
    const y=site.height(q.x,q.z)-site.origin.level+q.y;
    const eye=a.y-site.height(a.x,a.z)+site.origin.level;
    return Math.hypot(distance(a,q),a.y-y)<=range*U+.00001&&
      lineClear(site,a,eye-.0066666666666666,q,Math.max(.4,q.y));
  }
  if(!p.traces.every((q,i)=>check(q,r.traces[i],WRISTCOMP_SCAN.signatures.traceRange))||
     !p.relics.every((q,i)=>check(q,r.relics[i],105))||!p.consoles.every((q,i)=>check(q,r.consoles[i],110)))return false;
  const body=r.proof.find(o=>o.id==='target');
  if(!!body!==(r.death!==null))return false;
  if(body){
    if(body.at!==r.death||!bounded(body.x,p.boss.lo-.001,p.boss.hi+.001)||Math.abs(body.z)>14.001||
      Math.abs(body.y-(site.height(body.x,body.z)-site.origin.level+52*U))>1e-6)return false;
    seen.delete(body.id);
    if(!check({id:'rite',x:body.x,z:body.z,y:52*U},r.claim,APEX_TROPHY_REACH))return false;
  }
  if(r.signal!==null){
    const a=r.proof.find(o=>o.id===p.extraction.id);
    if(!a||a.at!==r.signal||distance(a,p.extraction)>115*U+.00001||
      Math.abs(a.y-(site.height(a.x,a.z)-site.origin.level+58*U))>.08)return false;
    seen.delete(a.id);
  }
  return !seen.size;
}
function timeline(p:TrailPlan,r:TrailRecord){
  const {ticks,entry,death,claim,aboard,landed,signal,study,strike,support,gestures}=r;
  const tick=(n:number|null)=>n===null||int(n,1,ticks);
  const follows=(before:number|null,after:number|null)=>after===null||before!==null&&before<=after;
  if(!int(ticks,0,1e10)||!int(r.serial,1,1e10)||!int(r.visit,0,MAX_LOG)||
    ![r.close,r.duel,r.broken,r.rescue,r.plasma].every(n=>typeof n==='boolean')||
    !Array.isArray(r.kills)||r.kills.length>p.force.length||
    !Array.isArray(r.traces)||r.traces.length!==p.traces.length||
    !Array.isArray(r.relics)||r.relics.length!==p.relics.length||
    !Array.isArray(r.consoles)||r.consoles.length!==p.consoles.length||
    !Array.isArray(gestures)||gestures.length>TROPHY_RITUAL_TIMING.cueCount||
    ![entry,support,study,strike,death,claim,landed,signal,aboard,...r.traces,...r.relics,...r.consoles].every(tick))return false;
  const scanned=lastMark(r.traces);
  if(!r.relics.every(mark=>follows(scanned,mark))||
    !r.consoles.every(mark=>follows(strike,mark))||r.duel&&r.mission!=='volcano-bad-blood'||
    r.broken&&!huntPlanetCodeV1(r.mission)||!int(r.plates,0,p.pillars.length)||
    r.plates&&entry===null||support!==null&&!p.force.some(c=>c.trigger==='support'))return false;
  const down=new Set<number>();
  let previous=0;
  for(const kill of r.kills){
    if(!shape(kill,'at index close')||!int(kill.index,0,p.force.length-1)||down.has(kill.index)||
       !int(kill.at,previous+1,ticks)||typeof kill.close!=='boolean'||!deployed(p,r,p.force[kill.index],kill.at))return false;
    down.add(kill.index);previous=kill.at;
  }
  if(entry!==null&&(!clearArena(p,r,entry)||!follows(scanned,entry)||
    !follows(lastMark(r.relics),entry)||p.hunt>0&&r.kills[p.hunt-1].at>=entry))return false;
  if(!follows(entry,study)||!follows(entry,strike)||!follows(strike,death)||
    !follows(strike,support)||study!==null&&death!==null&&study>death||
    support!==null&&death!==null&&support>death||death===null&&r.close||
    !follows(death,claim)||claim!==r.call||!follows(claim,landed)||landed!==null&&landed<claim!+LIFT||
    !follows(landed,signal)||!follows(signal,aboard))return false;
  const timing=TROPHY_RITUAL_TIMING;
  let time=death===null?Infinity:death+Math.round(timing.readyDurationSeconds*HZ);
  for(const g of gestures){
    if(!int(g,time+Math.ceil(timing.earliestHitSeconds*HZ),ticks))return false;
    time=g;
  }
  if(claim!==null&&(gestures.length!==timing.cueCount||claim!==time||
      r.consoles.some(n=>n!==null&&n>claim)||r.consoles.some(n=>n!==null)&&!finished(r.consoles)))return false;
  return (claim===null?r.condition===0&&r.date===0:bounded(r.condition,Number.MIN_VALUE,1)&&bounded(r.date,2378497,3627216))&&
    (aboard===null?r.health===0:bounded(r.health,Number.MIN_VALUE,1)&&aboard===ticks)&&landmarks(p,r);
}

/** Check the whole order including prerequisites. Never treat a claimed
 * trophy or an editable clan balance as a completion. */
export function validLog(book:TrailBook){
  if(!shape(book,'version serial active log result')||book.version!==1||!int(book.serial,1,1e10)||
    !Array.isArray(book.log)||book.log.length>MAX_LOG||
    ![null,'success','failed','abandoned'].includes(book.result)||
    (book.result===null)!==(book.active!==null))return false;
  const visits=new Map<MissionId,number>();
  let serial=0;
  for(const r of book.log){
    if(!r||!shape(r,Object.keys(trailRecord(r)).join(' '))||r.serial<=serial||
       r.visit!==(visits.get(r.mission)??0)||r.aboard===null)return false;
    const p=trailPlan(r);
    if(!p||!timeline(p,r))return false;
    const need=p.mission.prerequisiteMissionId;
    if(need&&!visits.has(need))return false;
    visits.set(r.mission,r.visit+1);serial=r.serial;
  }
  if(!book.active)return book.result==='success'?serial===book.serial:serial<book.serial;
  const t=book.active;
  if(t.serial!==book.serial||serial>=t.serial||t.visit!==(visits.get(t.mission)??0))return false;
  const p=trailPlan(t);
  if(!p||!timeline(p,t))return false;
  const need=MISSION_BY_ID[t.mission].prerequisiteMissionId;
  return !need||visits.has(need);
}
