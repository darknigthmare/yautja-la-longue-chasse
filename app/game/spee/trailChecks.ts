import {createBossMechanicState} from '../systems/huntSystems';
import {isHuntCourseMissionV1,isHuntCourseStateV1} from '../systems/huntCourseV1';
import {isExpansionBossSignatureV1} from '../systems/expansionBossSignaturesV1';
import {validHydraVitals} from '../systems/hydraHeads';
import {TROPHY_RITUAL_ACTIONS,TROPHY_RITUAL_TIMING} from '../systems/trophyRitual';
import {rangeTo} from './bodyFrame';
import {bounded,int,shape,xy} from './fieldActors';
import {arrival,ritualSeed} from './trailExtract';
import {trailPlan,type TrailPlan} from './trailPlan';
import {deployed,dt,HZ,LIFT,startTrail,trailId,type Fighter,type Trail,type TrailBook} from './trailState';
import {validLog} from './trailProof';
import type {SpeeState} from './simulation';

const yes=(n:boolean)=>typeof n==='boolean';
const ratio=(n:number)=>bounded(n,0,1.000001);
const flags=(...ns:boolean[])=>ns.every(yes);
const sameKeys=(a:object,b:object)=>shape(a,Object.keys(b).join(' '));
function fighter(a:Fighter,max:number){
  return xy(a)&&bounded(a.face,-Math.PI,Math.PI)&&int(a.hit,0,23)&&bounded(a.hp,0,max+.000001)&&
    shape(a.aim,'x z y')&&xy(a.aim)&&bounded(a.aim.y,-16,160);
}
function pickets(t:Trail,p:TrailPlan){
  if(!Array.isArray(t.party)||t.party.length!==p.force.length)return false;
  return p.force.every((c,i)=>{
    const a=t.party[i];
    if(!shape(a,'x z hp face aim hit seen brain attack')||!fighter(a,c.max)||
      (a.hp===0)!==t.kills.some(k=>k.index===i)||
      a.seen!==null&&(!int(a.seen,1,t.ticks)||!deployed(p,t,c,a.seen)))return false;
    const b=a.brain,v=a.attack;
    if(!shape(b,'agentId role mode suspicion morale timeInMode lostContactSeconds lastKnownTarget searchDirection coverId coordinationEpoch alertedAllyIds')||
      b.agentId!==c.id||b.role!==c.kind||!['patrol','suspicion','search','cover','coordinate','engage','flee'].includes(b.mode)||
      !ratio(b.morale)||!ratio(b.suspicion)||!bounded(b.timeInMode,0,t.ticks*dt+.01)||
      !bounded(b.lostContactSeconds,0,t.ticks*dt+.01)||!int(b.coordinationEpoch,0,t.ticks)||
      ![-1,1].includes(b.searchDirection)||b.coverId!==null&&(typeof b.coverId!=='string'||!/^screen-\d{1,3}$/.test(b.coverId))||
      !Array.isArray(b.alertedAllyIds)||b.alertedAllyIds.length>p.force.length||
      !b.alertedAllyIds.every(id=>id!==a.brain.agentId&&p.force.some(o=>o.id===id))||
      b.lastKnownTarget!==null&&(!shape(b.lastKnownTarget,'x y')||!bounded(b.lastKnownTarget.x,-20000,20000)||
      !bounded(b.lastKnownTarget.y,-20000,20000)))return false;
    if(!deployed(p,t,c)&&(a.x!==c.x||a.z!==c.z||a.hp!==c.max||a.seen!==null))return false;
    return shape(v,'cooldownSeconds telegraphSeconds pendingAttackId')&&bounded(v.cooldownSeconds,0,3)&&
      bounded(v.telegraphSeconds,0,1)&&(v.pendingAttackId===null?v.telegraphSeconds===0:
        v.pendingAttackId===(c.ranged?'regular-ranged':'regular-melee')&&v.telegraphSeconds>0);
  });
}
function memory(t:Trail,p:TrailPlan){
  const b=t.boss,m=b.memory,fresh=createBossMechanicState(t.mission);
  if(!m||m.missionId!==t.mission||!bounded(m.elapsedSeconds,0,t.ticks*dt+.01)||!int(m.sequence,0,t.ticks)||
    !bounded(m.phaseElapsedSeconds,0,m.elapsedSeconds+.001)||!bounded(m.attackCooldownSeconds,0,9))return false;
  if(m.audioDecoy){
    const l=m.audioDecoy;
    if(!shape(l,'heardDeviceIds target untilSeconds')||!Array.isArray(l.heardDeviceIds)||
      l.heardDeviceIds.length>4096||!l.heardDeviceIds.every(id=>typeof id==='string'&&/^beacon-\d{1,15}$/.test(id))||
      !bounded(l.untilSeconds,0,t.ticks*dt+4.01)||l.target!==null&&
      (!shape(l.target,'x y')||!bounded(l.target.x,-5000,14000)||!bounded(l.target.y,-2500,2500)))return false;
    fresh.audioDecoy=l;
  }
  switch(m.missionId){
    case 'jungle-vey':
      return sameKeys(m,fresh)&&['vey-hunt','vey-reinforcements','vey-duel'].includes(m.phaseId)&&
        int(m.flareCharges,0,4)&&ratio(m.mudCamouflage)&&bounded(m.lostLineOfSightSeconds,0,m.elapsedSeconds+.001)&&
        m.reinforcementsCalled===(t.support!==null)&&bounded(m.duelExposureSeconds,0,.81);
    case 'ice-cryostalker':
      return sameKeys(m,fresh)&&['cryo-armored','cryo-pack','cryo-exposed'].includes(m.phaseId)&&
        m.armorPlates===3-t.plates&&m.packCalled===(t.support!==null)&&flags(m.burrowed,m.pillarHitLatch)&&
        bounded(m.burrowSeconds,0,1.36);
    case 'volcano-bad-blood': {
      const expected=p.consoles.filter((q,i)=>t.consoles[i]!==null&&q.id!==t.pending).map(q=>q.id);
      if(t.pending!==null&&!p.consoles.some((q,i)=>q.id===t.pending&&t.consoles[i]===t.ticks))return false;
      return sameKeys(m,fresh)&&['pariah-stalk','pariah-duel','pariah-self-destruct'].includes(m.phaseId)&&
        flags(m.cloaked,m.energyWeaponsLocked,m.purgeResolved)&&
        (m.purgeSeconds===null||bounded(m.purgeSeconds,0,45))&&m.purgeResolved===(expected.length===3)&&
        Array.isArray(m.disabledConsoleIds)&&m.disabledConsoleIds.length===expected.length&&
        expected.every((id,i)=>m.disabledConsoleIds[i]===id);
    }
    default:{
      if(![1,2,3].some(i=>m.phaseId===t.mission+'-phase-'+i))return false;
      if(m.signature){
        if(!isExpansionBossSignatureV1(m.signature,t.mission)||!sameKeys(m,{...fresh,signature:m.signature}))return false;
      }else if(!sameKeys(m,fresh)||t.entry!==null)return false;
      const a=m.guardianAdaptation;
      return t.mission==='ruins-ancient-guardian'?!!a&&shape(a,'energyUses observationSeconds warningSeconds fieldSeconds')&&
        int(a.energyUses,0,3)&&bounded(a.observationSeconds,0,8)&&bounded(a.warningSeconds,0,1.61)&&
        bounded(a.fieldSeconds,0,4.51):a===undefined;
    }
  }
}

function alive(t:Trail,p:TrailPlan,first:Trail){
  const b=t.boss;
  if(!b||!sameKeys(b,first.boss)||!fighter(b,p.boss.max)||!bounded(b.x,p.boss.lo-.001,p.boss.hi+.001)||
    Math.abs(b.z)>14.001||!flags(b.contact,b.pillar,b.buried,b.locked)||!int(b.warn,0,120)||!int(b.dash,0,120)||
    !bounded(b.depth,-14,14)||!bounded(b.power,0,100)||!bounded(b.lift,0,34)||!ratio(b.thermal)||
    (b.move===null)!==(b.warn+b.dash===0)||b.move!==null&&!p.mission.boss.attacks.some(q=>q.id===b.move)||
    b.dash>0&&b.warn>0||!Array.isArray(b.impact)||new Set(b.impact).size!==b.impact.length||
    b.impact.length!==t.plates+Number(b.pillar)||!b.impact.every(id=>p.pillars.some(q=>q.id===id))||
    (b.hp===0)!==(t.death!==null)||t.strike===null&&Math.abs(b.hp-p.boss.max)>.00001||
    t.mission!=='volcano-bad-blood'&&t.pending!==null||!memory(t,p))return false;
  const samples=b.memory.missionId==='swamp-hydra'?b.memory.signature?.zones.length??0:0;
  if(!Array.isArray(b.pools)||b.pools.length!==samples||!b.pools.every(z=>bounded(z,-480,480)))return false;
  if(t.mission==='swamp-hydra'){
    if(!shape(b.heads,'target morsure feinte bile')||!validHydraVitals(b.heads,b.hp,p.boss.max))return false;
  }else if(b.heads!==null)return false;
  if(!Array.isArray(t.bolts)||t.bolts.length>48)return false;
  return t.bolts.every(q=>shape(q,'x y z vx vy vz left power owner')&&xy(q)&&int(q.left,0,120)&&
    bounded(q.y,-25,55)&&bounded(q.vx,-13,13)&&bounded(q.vz,-13,13)&&bounded(q.vy,-13,13)&&
    bounded(q.power,0,100)&&(p.force.some(c=>c.id===q.owner)||p.mission.boss.attacks.some(a=>a.id===q.owner)));
}

function ritual(t:Trail,p:TrailPlan){
  const r=t.ritual;
  if(r===null)return t.cue===null&&(t.claim!==null||!t.gestures.length);
  const seed=ritualSeed(p),timing=TROPHY_RITUAL_TIMING;
  return !!r&&t.death!==null&&t.claim===null&&sameKeys(r,seed)&&r.seed===seed.seed&&
    (t.cue===null||TROPHY_RITUAL_ACTIONS.includes(t.cue))&&Array.isArray(r.sequence)&&
    r.sequence.length===seed.sequence.length&&seed.sequence.every((k,i)=>r.sequence[i]===k)&&
    r.status==='active'&&['ready','cue'].includes(r.phase)&&r.cueIndex===t.gestures.length&&
    r.cueIndex<r.sequence.length&&int(r.mistakes,0,timing.maximumMistakes-1)&&
    bounded(r.elapsedSeconds,0,20)&&bounded(r.readyElapsedSeconds,0,timing.readyDurationSeconds)&&
    bounded(r.cueElapsedSeconds,0,timing.cueTimeoutSeconds+.0001)&&ratio(r.lastAccuracy)&&
    ['ready','perfect','good','early','wrong','missed'].includes(r.feedback);
}
export function validTrails(s:SpeeState,b:TrailBook){
  if(!validLog(b))return false;
  const t=b.active;
  if(!t)return t===null;
  if(s.surveys?.walk)return false;
  const p=trailPlan(t)!,first=startTrail(p,t.serial);
  if(!sameKeys(t,first)||t.run!==trailId(p,t.serial)||!yes(t.arrived)||!t.arrived&&t.ticks!==0||
    !int(t.cooldown,0,HZ)||!bounded(t.damage,0,1.001)||!bounded(t.pace,.1,1.5)||
    t.previous!==null&&(!shape(t.previous,'x z')||!xy(t.previous))||
    !int(t.ferry,0,LIFT)||(t.landed!==null)!==(t.ferry===LIFT)||t.ferry>(t.call===null?0:t.ticks-t.call)||
    (isHuntCourseMissionV1(t.mission)?!isHuntCourseStateV1(t.course,t.mission):t.course!==null)||
    !alive(t,p,first)||!pickets(t,p)||!ritual(t,p))return false;
  const e=s.space?.exo;
  if(t.aboard!==null)return !!e&&!e.onFoot&&e.body===p.site.body;
  if(t.ritual||t.call!==null){
    if(!e?.onFoot||!e.ship||e.body!==p.site.body)return false;
    const dest=t.landed===null?p.site.parking():arrival(p);
    if(rangeTo(e.ship,dest,p.site.radius).distance>(t.landed===null?9.001:.002))return false;
  }
  return true;
}
