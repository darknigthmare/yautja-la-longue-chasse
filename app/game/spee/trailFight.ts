import {DEFAULT_AI_CONFIG,receiveAiAlert,resolveAiMovementLeash,stepAiBrain,
  stepRegularAttackTelegraph} from '../systems/huntSystems';
import {ecologyV8PredatorContact} from '../ecologyEncounterV8';
import {FIELD_SCALE as U,fieldX,type FieldSite,type FieldXY} from './fieldAtlas';
import {courseX} from './fieldLanes';
import {distance,lineClear,towards,type FieldEye,type FieldInput} from './fieldActors';
import {hunter,intersectsDeck,type Patrol,type TrailPlan} from './trailPlan';
import {clamp,deployed,dt,type Fighter,type Sight,type Trail,type TrailTurn} from './trailState';

export type TrailInput=FieldInput&{energy?:boolean;ranged?:boolean;weapon?:string;lure?:FieldXY&{id:string}};
export type TrailFrame={
  p:TrailPlan;t:Trail;input:TrailInput;eye:FieldEye;out:TrailTurn;
};
export function aim(site:FieldSite,eye:FieldEye):Sight{
  return {x:eye.x,z:eye.z,y:site.height(eye.x,eye.z)-site.origin.level+eye.high+58*U};
}
export function witness(f:TrailFrame,id:string){
  f.t.proof.push({...aim(f.p.site,f.eye),id,at:f.t.ticks});
}
export function reach(p:Patrol){
  return p.ranged?650*U:p.width*.8+(72*.55+52)*U;
}
export function timing(p:Patrol){
  let h=0;
  for(const c of p.id+':'+p.species)h=(h*31+c.charCodeAt(0))>>>0;
  const beast=p.kind==='beast';
  return {attackId:p.ranged?'regular-ranged':'regular-melee',
    telegraphSeconds:(p.ranged?.55:beast?.42:.48)+(h%5)*.035,
    cooldownSeconds:p.ranged?1.35+(h%8)*.09:beast?1.05:1.2};
}

/** Bounded step with wall sliding. Leashes are walk-back targets, never
 * teleports on the tick a pursuit ends. Ground under both ends is sampled
 * per actor, including the channels of Pelagos. */
export function advance(site:FieldSite,a:Fighter,width:number,x:number,z:number,step:number,slide=true,h=0,lift=0,
  arena?:{lo:number;hi:number}){
  const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
  if(d<1e-6||step<=0)return false;
  const f=Math.min(1,step/d),r=Math.max(.24,width*.36);
  const move=(u:number,v:number)=>{
    const to={x:a.x+u,z:a.z+v};
    // Test the fallback tangent as well. A legal destination does not
    // imply that the slide around a pier is inside the arena.
    if(arena&&(to.x<arena.lo||to.x>arena.hi||Math.abs(to.z)>14))return false;
    if(site.blocked(a,to,r)||h&&intersectsDeck(site,to.x,to.z,r,h,lift))return false;
    a.x=to.x;a.z=to.z;
    return true;
  };
  if(move(dx*f,dz*f))return false;
  if(slide){
    if(Math.abs(dz)>.1&&move(0,dz*f)||Math.abs(dx)>.1&&move(dx*f,0))return false;
    const side=a.z>0?1:-1;
    if(!move(-dz*f*side,dx*f*side))move(dz*f*side,-dx*f*side);
  }
  return true;
}
/** Endpoint selection of the original telegraph. Side-stepping changes
 * the result, even if the hunter is visible again on the resolving tick. */
export function hurt(frame:TrailFrame,id:string,damage:number,block=true){
  const {input,out}=frame;
  if(!input.safe&&!(block&&input.guard)&&damage>0)out.harm.push({id:'course/'+id,damage});
}
const point=(a:FieldXY)=>({x:courseX(a.x),y:a.z/U});
export function guards(f:TrailFrame){
  const {eye,input,p,t}=f,{site}=p;
  const active=p.force.map((c,index)=>({c,a:t.party[index]}))
    .filter(({c,a})=>a.hp>0&&deployed(p,t,c));
  const target=point(eye),bead=aim(site,eye);
  for(const {a,c} of active){
    a.hit=Math.max(0,a.hit-1);
    const d=distance(a,eye),near=d<16;
    const sight=near&&lineClear(site,a,c.y+c.height*.76,eye,eye.high+1.16);
    const known=a.brain.mode!=='patrol';
    const facing=known||d<3||Math.cos(towards(a,eye)-a.face)>.14;
    const visibility=input.hidden&&d>1.3?.13:1;
    const visual=sight&&facing?clamp((14-d)*.37,0,1)*visibility:0;
    const predator=ecologyV8PredatorContact({aggression:c.predator?'predator':'territorial'},
      d/U,hunter.detectionMultiplier,visibility,!sight);
    const config=DEFAULT_AI_CONFIG[c.kind],hears=input.blow&&!input.blow.quiet?16:eye.speed>5?5.8:eye.speed>1?2.45:0;
    const friends=active.filter(v=>v.a!==a&&v.c.kind===c.kind&&distance(v.a,a)<config.coordinationRadius*U&&
      (c.kind!=='beast'||v.c.species===c.species));
    const incoming=!!input.ranged||!!input.blow&&input.blow.weapon==='plasma';
    const covers=incoming&&c.kind!=='beast'?site.boxes.flatMap((b,i)=>{
      const range=distance(a,b);
      if(b.kind!=='cover'||range>5.8)return [];
      const x=b.x+(eye.x>b.x?-1:1)*(b.w*.5+c.width*.5+.2);
      return [{id:'screen-'+i,position:point({x,z:b.z}),protection:.75,distance:range/U,
        occupied:friends.some(g=>distance(g.a,b)<1.2)}];
    }):[];
    const step=stepAiBrain(a.brain,{
      deltaSeconds:dt,elapsedSeconds:t.ticks*dt,self:point(a),target,healthRatio:a.hp/c.max,
      visualContact:visual,thermalContact:sight&&c.kind==='yautja'&&d<8?.67:0,
      predatorContact:predator,heardNoise:hears>d?{eventId:'trail',strength:1-d/hears,
        direction:eye.x>a.x?1:-1,estimatedPosition:target}:null,
      scentStrength:c.kind==='beast'?clamp(1-d/5,0,.85):0,trackStrength:0,
      underRangedThreat:incoming,alliesInRange:friends.map(v=>v.c.id),
      alliesEngaged:friends.filter(v=>v.a.brain.mode==='engage').length,nearbyCovers:covers,
    });
    a.brain=step.brain;
    if(step.raisedAlert&&step.brain.lastKnownTarget)
      for(const v of friends)if(step.brain.alertedAllyIds.includes(v.c.id))
        v.a.brain=receiveAiAlert(v.a.brain,step.brain.lastKnownTarget);
    const {action,aimAt,moveX,speedMultiplier}=step.intent;
    const line=step.hasDirectContact&&sight;
    const gap=Math.abs(site.height(a.x,a.z)-site.origin.level+c.y+c.height*.53-bead.y);
    const range=Math.hypot(d,gap);
    const telegraph=stepRegularAttackTelegraph(a.attack,{deltaSeconds:dt,
      cancelled:!line||action==='retreat'||a.hit>15,
      request:line&&(action==='attack'||action==='suppress')&&range<reach(c)?timing(c):null});
    a.attack=telegraph.state;
    if(telegraph.startedAttackId){a.aim={...bead};a.face=towards(a,eye);}
    if(telegraph.executedAttackId){
      if(c.ranged)fire(f,a,c.id,c.y+c.height*.74,620*U,c.damage);
      else if(range<reach(c)+.21&&Math.hypot(distance(a.aim,eye),a.aim.y-bead.y)<1.39)hurt(f,c.id,c.damage);
    }
    if(telegraph.immobilized||a.hit>15)continue;
    const dest=aimAt?{x:fieldX(aimAt.x),z:aimAt.y*U}:undefined;
    if(dest)a.face=towards(a,dest);
    if(c.fixed)continue;
    const half=c.width*.5;
    const limits=resolveAiMovementLeash(step.brain.mode,courseX(c.x-c.patrol-half),
      courseX(c.x+c.patrol-half),p.w.width,c.width/U);
    const lo=fieldX(limits.left)+half,hi=fieldX(limits.right)+half;
    let goal:FieldXY;
    if(step.brain.mode==='patrol'){
      if(a.x<=lo+.03)a.brain.searchDirection=1;
      if(a.x>=hi-.03)a.brain.searchDirection=-1;
      goal={x:a.brain.searchDirection>0?hi:lo,z:c.z};
    }else if(!dest)goal={x:a.x+moveX,z:c.z};
    else if(action==='retreat'||action==='attack'&&d<.72*config.preferredRange*U)
      goal={x:a.x*2-dest.x,z:a.z*2-dest.z};
    else if(action==='flank')goal={x:dest.x+moveX*2,z:dest.z+moveX*3.1};
    else if(action==='attack'&&d<config.preferredRange*U*1.18)goal=a;
    else goal=dest;
    const x=clamp(goal.x,lo,hi),z=clamp(goal.z,-14,14);
    if(!dest&&distance(a,{x,z})>.05)a.face=towards(a,{x,z});
    if(active.some(v=>v.a!==a&&distance(a,v.a)<(c.width+v.c.width)*.36&&
      Math.cos(towards(a,v.a)-towards(a,{x,z}))>.54))continue;
    advance(site,a,c.width,x,z,c.speed*speedMultiplier*dt,true,c.height,c.y);
  }
}

export function fire(f:TrailFrame,a:Fighter,owner:string,above:number,speed:number,power:number,bias=0){
  const {p,t}=f,site=p.site;
  if(t.bolts.length>=48)return;
  const y=site.height(a.x,a.z)-site.origin.level+above;
  const dx=a.aim.x-a.x,dy=a.aim.y-y+bias,dz=a.aim.z-a.z;
  const n=speed/Math.max(.001,Math.hypot(dx,dy,dz));
  t.bolts.push({x:a.x,y,z:a.z,vx:dx*n,vy:dy*n,vz:dz*n,left:120,power,owner});
}
/** Fixed 60 Hz. At the maximum muzzle speed a projectile travels 20 cm per
 * step. Test the midpoint and endpoint against the actual 3D solids before
 * allowing the segment to reach the hunter. */
export function ballistics(f:TrailFrame){
  const {t,eye,p}=f,site=p.site;
  if(!t.bolts.length)return;
  const body=aim(site,eye);
  t.bolts=t.bolts.filter(q=>{
    if(--q.left<0)return false;
    for(let i=0;i<2;i++){
      q.x+=q.vx*dt*.5;q.y+=q.vy*dt*.5;q.z+=q.vz*dt*.5;
      const floor=site.height(q.x,q.z)-site.origin.level;
      if(q.y<=floor+(site.solid(q.x,q.z)?.h??0)||site.lanes!.decks.some(d=>
        Math.abs(d.x-q.x)<d.w*.5&&Math.abs(d.z-q.z)<d.d*.5&&q.y>=d.y-d.h&&q.y<=d.y))return false;
      if(distance(q,body)<.51&&Math.abs(q.y-body.y)<58*U){
        hurt(f,q.owner,q.power,q.owner==='pariah-disc');
        return false;
      }
    }
    return true;
  });
}
