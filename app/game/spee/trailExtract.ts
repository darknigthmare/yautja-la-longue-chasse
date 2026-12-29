import {APEX_TROPHY_REACH,trophyHarvestInReach} from '../systems/trophyHarvestV111';
import {createTrophyRitual,stepTrophyRitual,trophyVictoryPose,createTrophyVictory,
  stepTrophyVictory,DROP_SHIP_TIMING} from '../systems/trophyRitual';
import {wrap} from './bodyFrame';
import type {ExoSurface} from './exoSurface';
import {FIELD_SCALE as U} from './fieldAtlas';
import {ease} from './fieldLayout';
import {lineClear,distance} from './fieldActors';
import {aim,witness,type TrailFrame} from './trailFight';
import {clamp,dt,HZ,LIFT,type Trail} from './trailState';
import type {TrailPlan} from './trailPlan';
import tuning from './data/exoHuntTuning.json';
import {trailQuality,qualityName} from './trailRewards';

export const victoryTicks=Math.round(createTrophyVictory().durationSeconds*HZ);
export const condition=(health:number)=>clamp(health/tuning.hunter.health,0,1);
export function saluting(t:Trail){
  return t.claim!==null&&t.ticks-t.claim<victoryTicks;
}
export function display(t:Trail){
  return saluting(t)?trophyVictoryPose(stepTrophyVictory(createTrophyVictory(),(t.ticks-t.claim!)*dt)):0;
}
export function purge(t:Trail){
  const m=t.boss.memory;
  return m.missionId==='volcano-bad-blood'&&!m.purgeResolved?m.purgeSeconds:null;
}
export function ritualSeed(p:TrailPlan){
  return createTrophyRitual(p.mission.id+':'+p.mission.trophy.id);
}
export function canClaim(f:TrailFrame){
  const {p,t,eye,input}=f,b=t.boss,site=p.site;
  if(t.death===null||t.claim!==null||!input.health||input.busy||purge(t)!==null)return false;
  const h=aim(site,eye).y,k=site.height(b.x,b.z)-site.origin.level+52*U;
  // Project the centre-to-corpse segment into native units. The 3D ray
  // below owns structural collision, not a platform in another lane.
  return trophyHarvestInReach({x:-36,y:-58,width:72,height:116,grounded:eye.high<.08,climbing:false},
    {x:distance(eye,b)/U,y:(h-k)/U},[],APEX_TROPHY_REACH)&&lineClear(site,eye,eye.high+.96,b,52*U);
}
export function rite(f:TrailFrame){
  const {t,out,input}=f;
  if(!t.ritual)return;
  if(!canClaim(f)){
    t.ritual=null;t.cue=null;t.gestures=[];
    out.message='Rite interrompu · Restez en appui près du corps';return;
  }
  out.alert=true;
  const step=stepTrophyRitual(t.ritual,dt,t.cue);
  t.cue=null;t.ritual=step.state;
  if(step.accepted)t.gestures.push(t.ticks);
  if(step.state.status==='failed'){
    t.ritual=null;t.gestures=[];
    out.message='Rite interrompu · Reprenez le geste à portée';
  }else if(step.state.status==='complete'){
    witness(f,'rite');t.claim=t.ticks;t.condition=condition(input.health);t.ritual=null;
    t.call=t.ticks;
    out.save=true;
    out.message=f.p.mission.trophy.name+' · '+qualityName[trailQuality(t)]+' · Navette en approche';
  }
}

/** An unoccupied skiff first clears the landing apron and traverses the
 * trail. The last 3.8 seconds follow the native approach timing. The pilot
 * is always on foot until they physically reach the stern and board. */
export function apron(p:TrailPlan){
  return {x:p.extraction.x+16,z:0};
}
export function arrival(p:TrailPlan){
  const q=apron(p);
  return {...p.site.point(q.x,q.z),heading:p.site.origin.heading};
}
export function ferryPose(p:TrailPlan,t:Trail,e:ExoSurface){
  if(t.call===null||t.landed!==null||!e.ship)return;
  const site=p.site,origin=site.local(e.ship),dest=apron(p);
  const s=t.ferry/LIFT,last=DROP_SHIP_TIMING.approachSeconds*HZ/LIFT;
  const u=ease(.13,1-last+.16,s);
  const x=origin.x+(dest.x-origin.x)*u,z=origin.z*(1-u);
  const y=24*ease(0,.24,s)*(1-ease(1-last,1,s));
  const yaw=wrap(e.ship.heading+wrap(site.origin.heading-e.ship.heading)*ease(.025,.29,s));
  const roll=(a:number,b:number)=>{
    const q=clamp((s-a)/(b-a),0,1);
    return 6*q*(1-q)*HZ/(LIFT*(b-a));
  };
  const climb=24*(roll(0,.24)-roll(1-last,1));
  const bearing=wrap(site.origin.heading+Math.atan2(-origin.z,dest.x-origin.x));
  const speed=Math.hypot(dest.x-origin.x,origin.z)*roll(.13,1-last+.16);
  const thrust=.42+.42*Math.max(-.7,Math.min(1,climb/11));
  // Reverse jets bleed off velocity during the second half of the traverse.
  const forward=(1-2*u)*Math.min(1,speed*.3);
  return {x,z,y,yaw,point:site.point(x,z),speed,bearing,climb,thrust,forward};
}
export function ferry(f:TrailFrame,e:ExoSurface){
  const {p,t,out,eye}=f;
  if(!e.ship||t.call===null||t.landed!==null)return;
  // Never bring the landing gear down on the avatar. Hold the final
  // approach until everyone standing on the destination has walked clear.
  if(t.ferry>=LIFT-110&&distance(eye,apron(p))<9.01){
    if(t.ticks%HZ===0)out.message='Dégagez l’aire de pose de la navette';
    return;
  }
  t.ferry++;
  if(t.ferry>=LIFT){
    Object.assign(e.ship,arrival(p));t.landed=t.ticks;
    out.save=true;out.message='Navette posée · Validez la balise d’extraction';
  }
}
