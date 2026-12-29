import {DIFFICULTY_BY_ID} from '../data';
import {ecologyV8EnemyForId} from '../ecologyV8';
import {ecologyV8RuntimeProfile} from '../ecologyEncounterV8';
import {planetaryFaunaCanObserveV4,type PlanetaryFaunaAtDepartureV4,
  type PlanetaryFaunaEncounterV4} from '../systems/planetaryFaunaV4';
import type {blowIn} from './exoHunt';
import {wrap} from './bodyFrame';
import {insideLane,overhead} from './fieldLanes';
import {FIELD_SCALE as U,fieldX,type FieldSite,type FieldXY} from './fieldAtlas';

export type FieldDamage={id:string;damage:number};
export type FieldInput={
  health:number;hidden:boolean;safe:boolean;guard:boolean;busy:boolean;mask:boolean;
  high:number;blow?:ReturnType<typeof blowIn>;
};
export type FieldEye=FieldXY&{face:number;pitch:number;high:number;speed:number};
export type ContactPlan={
  id:string;name:string;kind:PlanetaryFaunaEncounterV4['rosterId'];height:number;width:number;
  x:number;z:number;range:number;speed:number;patrol:number;max:number;atStart:number;
  damage:number;enabled:number;observed:boolean;ranged:boolean;
};
export type Contact=FieldXY&{
  face:number;hp:number;scanned:number|null;
  state:'patrol'|'stalk'|'warn'|'recover'|'down';
  timer:number;target:FieldXY;hit:number;
};
export const distance=(a:FieldXY,b:FieldXY)=>Math.hypot(a.x-b.x,a.z-b.z);
export const towards=(a:FieldXY,b:FieldXY)=>Math.atan2(b.z-a.z,b.x-a.x);
export const delta=(a:FieldXY&{face:number},b:FieldXY)=>wrap(towards(a,b)-a.face);
export const bounded=(n:number,lo:number,hi:number)=>Number.isFinite(n)&&n>=lo&&n<=hi;
export const int=(n:number,lo:number,hi:number)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
export const shape=(v:unknown,keys:string)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
  Object.keys(v).sort().join(' ')===keys.split(' ').sort().join(' ');
export const xy=(v:FieldXY)=>v&&bounded(v.x,-480,480)&&bounded(v.z,-480,480);

export function contactPlan(c:Readonly<PlanetaryFaunaEncounterV4>,start:PlanetaryFaunaAtDepartureV4,
  x:number,slot:number,enabled:number):ContactPlan{
  const ecology=ecologyV8RuntimeProfile(ecologyV8EnemyForId(c.rosterId)!);
  const hunter=DIFFICULTY_BY_ID.hunter;
  const max=c.health*hunter.enemyHealthMultiplier*ecology.healthScale;
  const ranged=c.combatArchetype==='rifle-soldier'||c.combatArchetype==='heavy';
  return {id:c.actorId,name:c.label,kind:c.rosterId,height:c.height*U,width:c.width*U,
    x:fieldX(x),z:[-1.08,3.98,-4.2][slot],range:ranged?11.2:1.04+c.width*U*.5,
    speed:c.moveSpeed*U*ecology.speedScale,patrol:c.patrolRadius*U,max,atStart:max*start.healthRatio,
    damage:c.damage*ecology.damageScale*hunter.enemyDamageMultiplier,enabled,observed:start.observed,ranged};
}
export function newContact(c:ContactPlan):Contact{
  return {x:c.x,z:c.z,face:Math.PI,hp:c.atStart,scanned:null,state:c.atStart?'patrol':'down',
    timer:0,target:{x:c.x,z:c.z},hit:0};
}
export function validContact(a:Contact,p:ContactPlan,now:number,since?:number){
  if(!shape(a,'x z face hp scanned state timer target hit')||!xy(a)||!shape(a.target,'x z')||!xy(a.target)||
    !bounded(a.face,-Math.PI,Math.PI)||!bounded(a.hp,0,p.atStart)||!int(a.timer,0,180)||
    !int(a.hit,0,30)||!['patrol','stalk','warn','recover','down'].includes(a.state)||
    (a.hp===0)!==(a.state==='down')||a.scanned!==null&&(p.observed||since===undefined||!int(a.scanned,since,now)))return false;
  if(since===undefined){
    const first=newContact(p);
    return a.hp===first.hp&&a.x===p.x&&a.z===p.z&&a.face===first.face&&a.hit===0&&
      a.timer===0&&a.state===first.state&&distance(a.target,p)===0;
  }
  return distance(a,p)<=Math.min(17,(now-since+1)*p.speed/60+.001);
}

/** The visible segment has to clear the actual ridgeline, roof and
 * structures. Sample only up to the next body within action range. */
export function lineClear(site:FieldSite,from:FieldXY,eye:number,to:FieldXY,high:number){
  const n=Math.max(1,Math.ceil(distance(from,to)/.29));
  const top=site.height(from.x,from.z)+eye,end=site.height(to.x,to.z)+high;
  for(let i=1;i<n;i++){
    const u=i/n,x=from.x+(to.x-from.x)*u,z=from.z+(to.z-from.z)*u;
    const floor=site.height(x,z),y=top+(end-top)*u;
    if(y<floor+.065||y<floor+(site.solid(x,z)?.h??0))return false;
    if(site.lanes?.decks.some(d=>Math.abs(x-d.x)<=d.w*.5&&insideLane(d,x,z)&&
      y>=site.origin.level+d.y-d.h&&y<=site.origin.level+d.y))return false;
    const roof=site.under(x,z);
    if(roof&&y>=site.origin.level+roof.bottom&&y<=site.origin.level+roof.top)return false;
  }
  return true;
}
export function observeContact(site:FieldSite,eye:FieldEye,health:number,a:Contact,p:ContactPlan){
  const d=distance(eye,a);
  if(!a.hp||d>230*U||Math.abs(delta(eye,a))>Math.max(.4,Math.atan2(p.width*.5,d)))return false;
  const y=site.height(eye.x,eye.z)+eye.high+58*U;
  const h=site.height(a.x,a.z)+p.height/2;
  // Collapse the horizontal plane to true range in native units. The
  // native LOS check still owns both thresholds (230 and 160 units).
  return planetaryFaunaCanObserveV4({x:0,y:0,width:0,height:0,health},
    {active:true,alive:a.hp>0,health:a.hp,x:d/U,y:(h-y)/U,width:0,height:0},
    lineClear(site,eye,shoulder(site,eye,1.77),a,p.height*.65));
}

/** A suit bends under a deck. A projectile leaves from the lowered
 * shoulder and cannot pass through the slab itself. */
export function shoulder(site:FieldSite,eye:FieldEye,base=1.58){
  const lanes=site.lanes;
  const room=lanes?overhead(lanes,eye.x,eye.z,site.height(eye.x,eye.z)-site.origin.level+eye.high):Infinity;
  return eye.high+Math.max(.26,Math.min(base,room-.27));
}
export function inReach(site:FieldSite,eye:FieldEye,a:FieldXY,height:number,width:number,
  blow:Pick<NonNullable<FieldInput['blow']>,'reachM'|'arc'|'weapon'|'struck'>,lift=0){
  const d=distance(eye,a);
  if(blow.struck||d>blow.reachM+width/2||Math.abs(delta(eye,a))>blow.arc+Math.atan2(width*.4,d))return false;
  const origin=shoulder(site,eye),y=site.height(eye.x,eye.z)+origin;
  const floor=site.height(a.x,a.z)+lift,aim=y+Math.tan(eye.pitch)*d;
  const tolerance=blow.weapon==='plasma'?.36:1.48;
  if(aim<floor-tolerance||aim>floor+height+tolerance)return false;
  return lineClear(site,eye,origin,a,lift+height*.6);
}
export function stepContacts(site:FieldSite,eye:FieldEye,input:FieldInput,crew:Contact[],
  plans:ContactPlan[],reached:number,tick:number,harm:FieldDamage[]){
  const live=plans.map((p,i)=>({a:crew[i],p})).filter(({a,p})=>a.hp>0&&reached>=p.enabled);
  const blow=input.blow;
  if(blow&&!blow.struck){
    const hit=live.filter(({p,a})=>inReach(site,eye,a,p.height,p.width,blow))
      .sort((a,b)=>distance(a.a,eye)-distance(b.a,eye))[0];
    if(hit){
      const {a}=hit;
      a.hit=23;a.hp=Math.max(0,a.hp-blow.damage);a.timer=0;
      a.state=a.hp?'stalk':'down';
    }
  }
  for(const [i,a] of crew.entries()){
    if(a.hit)a.hit--;
    const p=plans[i];
    if(reached<p.enabled||!a.hp)continue;
    const d=distance(a,eye),near=distance(eye,p)<16;
    const perceives=d<(input.hidden&&!blow?1.4:p.ranged?15.6:8.52)&&near&&
      lineClear(site,a,p.height*.8,eye,1.24+eye.high);
    if(a.timer>0)a.timer--;
    if(a.state==='warn'){
      if(a.timer)continue;
      const miss=distance(eye,a.target);
      if(!input.safe&&(!input.guard||p.ranged)&&d<p.range+.27&&miss<(p.ranged?.72:1.38)&&
        (p.ranged||eye.high<1.6)&&lineClear(site,a,p.height*.8,eye,1.18+eye.high))
        harm.push({id:p.id,damage:p.damage});
      a.state='recover';a.timer=p.ranged?95:72;
      continue;
    }
    if(a.state==='recover'&&a.timer>0)continue;
    if(perceives){
      a.target={x:eye.x,z:eye.z};
      if(d<p.range){
        a.face=towards(a,eye);a.state='warn';a.timer=p.ranged?49:37;
        continue;
      }
    }else if(!near||a.state!=='stalk'||distance(a,a.target)<.3){
      // A broken line leaves one last known position, never a trace of a
      // cloaked hunter through the ceiling or a rock.
      a.target={x:p.x+p.patrol*Math.sin(tick/119+i),z:p.z};
      a.state='patrol';
    }
    if(perceives)a.state='stalk';
    const to=distance(a,a.target);
    if(to<.012)continue;
    const pace=Math.min(to,p.speed/60);
    const face=towards(a,a.target);
    for(const turn of [0,.83,-.83,1.48,-1.48]){
      const x=a.x+Math.cos(face+turn)*pace,z=a.z+Math.sin(face+turn)*pace;
      if(distance(p,{x,z})>16.9||site.solid(x,z,.35))continue;
      a.x=x;a.z=z;a.face=wrap(face+turn);break;
    }
  }
}
