import type {TrophyRitualAction,TrophyRitualState} from '../systems/trophyRitual';
import {createBossMechanicState,createAiBrain,type AiBrain,type BossMechanicState,
  type RegularAttackTelegraphState} from '../systems/huntSystems';
import {createHuntCourseStateV1,type HuntCourseStateV1} from '../systems/huntCourseV1';
import {initialHydraVitals,type HydraVitals} from '../systems/hydraHeads';
import type {FieldDamage} from './fieldActors';
import type {FieldXY} from './fieldAtlas';
import type {TrailPlan,TrailKey,Patrol} from './trailPlan';

export const HZ=60;
export const dt=1/HZ;
export const LIFT=12*HZ;
export const MAX_LOG=1024;
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
type Mark=number|null;
export type Down={index:number;at:number;close:boolean};
export type Imprint=FieldXY&{id:string;at:number;y:number};
export type TrailRecord=TrailKey&{
  proof:Imprint[];date:number;
  serial:number;ticks:number;
  traces:Mark[];relics:Mark[];kills:Down[];
  entry:Mark;support:Mark;study:Mark;strike:Mark;death:Mark;
  close:boolean;plates:number;consoles:Mark[];
  plasma:boolean;duel:boolean;broken:boolean;rescue:boolean;
  gestures:number[];claim:Mark;condition:number;call:Mark;signal:Mark;landed:Mark;aboard:Mark;health:number;
};
export type Sight=FieldXY&{y:number};
export type Fighter=FieldXY&{face:number;hp:number;hit:number;aim:Sight};
export type Picket=Fighter&{
  brain:AiBrain;attack:RegularAttackTelegraphState;seen:Mark;
};
export type Leader=Fighter&{
  memory:BossMechanicState;heads:HydraVitals|null;
  move:string|null;warn:number;power:number;dash:number;contact:boolean;
  pillar:boolean;impact:string[];pools:number[];depth:number;lift:number;buried:boolean;thermal:number;locked:boolean;
};
export type Bolt=Sight&{vx:number;vy:number;vz:number;left:number;power:number;owner:string};
export type Trail=TrailRecord&{
  run:string;arrived:boolean;party:Picket[];boss:Leader;course:HuntCourseStateV1|null;
  ritual:TrophyRitualState|null;cue:TrophyRitualAction|null;cooldown:number;pace:number;previous:FieldXY|null;
  damage:number;bolts:Bolt[];pending:string|null;ferry:number;
};
export type TrailBook={
  version:1;serial:number;log:TrailRecord[];active:Trail|null;
  result:'failed'|'abandoned'|'success'|null;
};
export type TrailTurn={message?:string;harm:FieldDamage[];save?:boolean;alert?:boolean;push?:number;charge?:number;strain?:number;lost?:boolean};
export type TrailCommand={do:'enlist';mission:TrailKey['mission']}|{do:'stand-down'|'fly';run:string};

export function trailRecord(t:TrailRecord):TrailRecord{
  // Write an explicit receipt. A defeated creature never carries its AI,
  // telegraphs or the state of the tide into the permanent record.
  const {proof,date,serial,mission,visit,ticks,traces,relics,kills,entry,support,study,strike,death,
    close,plates,consoles,plasma,duel,broken,rescue,gestures,claim,condition,call,signal,landed,aboard,health}=t;
  return {proof,date,serial,mission,visit,ticks,traces,relics,kills,entry,support,study,strike,death,
    close,plates,consoles,plasma,duel,broken,rescue,gestures,claim,condition,call,signal,landed,aboard,health};
}
function fighter(p:FieldXY&{max:number}):Fighter{
  return {x:p.x,z:p.z,face:Math.PI,hp:p.max,hit:0,aim:{x:p.x,z:p.z,y:0}};
}
export function freshGuard(p:Patrol):Picket{
  return {...fighter(p),brain:createAiBrain(p.id,p.kind),seen:null,
    attack:{pendingAttackId:null,cooldownSeconds:p.cooldown,telegraphSeconds:0}};
}
export function trailId(p:TrailPlan,serial:number){
  return p.mission.id+'/'+(p.visit+1)+'/'+serial;
}
export function startTrail(p:TrailPlan,serial:number):Trail{
  const mission=p.mission.id;
  return {proof:[],date:0,serial,mission,visit:p.visit,ticks:0,run:trailId(p,serial),arrived:false,
    traces:p.traces.map(()=>null),relics:p.relics.map(()=>null),kills:[],
    entry:null,support:null,study:null,strike:null,death:null,close:false,plates:0,consoles:p.consoles.map(()=>null),
    plasma:false,duel:false,broken:false,rescue:false,gestures:[],claim:null,condition:0,call:null,signal:null,landed:null,aboard:null,health:0,
    party:p.force.map(freshGuard),
    boss:{...fighter(p.boss),memory:createBossMechanicState(mission),
      heads:mission==='swamp-hydra'?initialHydraVitals(p.boss.max):null,
      move:null,warn:0,power:1,dash:0,contact:false,pillar:false,impact:[],pools:[],depth:0,lift:0,buried:false,thermal:1,locked:false},
    course:createHuntCourseStateV1(mission),ritual:null,cue:null,cooldown:0,pace:1,previous:null,damage:0,bolts:[],pending:null,ferry:0};
}

export const finished=(marks:Mark[])=>marks.every(n=>n!==null);
export const stamped=(marks:Mark[])=>marks.filter(n=>n!==null).length;
export function lastMark(marks:Mark[]){
  return finished(marks)?marks.reduce<number>((n,t)=>Math.max(n,t!),0):null;
}
export function triggerAt(p:TrailPlan,t:TrailRecord,c:Patrol){
  if(c.trigger==='start')return 0;
  if(c.trigger==='support')return t.support;
  if(c.trigger==='extract')return t.claim;
  const goal=p.mission.objectives.find(o=>o.id===c.trigger);
  if(goal?.kind==='scan')return lastMark(t.traces);
  if(goal?.kind==='recover')return lastMark(t.relics);
  if(goal?.kind==='hunt'&&t.kills.length>=p.hunt&&finished(t.traces))
    return Math.max(lastMark(t.traces)!,t.kills[p.hunt-1].at);
  return null;
}
export function deployed(p:TrailPlan,t:TrailRecord,c:Patrol,now=t.ticks){
  const at=triggerAt(p,t,c);
  return at!==null&&now>=at+c.delay;
}
export function clearArena(p:TrailPlan,t:TrailRecord,now=t.ticks){
  return finished(t.traces)&&finished(t.relics)&&t.kills.length>=p.hunt&&
    p.force.every(c=>c.trigger==='support'||c.trigger==='extract'||deployed(p,t,c,now));
}
export function stage(p:TrailPlan,t:TrailRecord){
  if(t.aboard!==null)return 'orbit';
  if(t.landed!==null)return t.signal!==null?'board':'signal';
  if(t.call!==null)return 'ferry';
  if(t.claim!==null)return 'extract';
  if(t.death!==null)return 'rite';
  if(t.entry!==null)return 'boss';
  if(!finished(t.traces))return 'scan';
  if(t.kills.length<p.hunt)return 'hunt';
  if(!finished(t.relics))return 'recover';
  return 'rally';
}
