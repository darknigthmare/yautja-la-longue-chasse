import {consoles,fits} from './boardingPlan';
import {approach,courier,countEvidence,howMany,maxAir,mooring,towTime,type Boarding,type Courier} from './wreckOrbit';
import {V,dot,norm,starSystem,sub} from './starCatalog';
import type {SpaceLog} from './space';
import type {ShotFrame} from './shipBasis';
import type {Vec3} from './solar';

const shape=(v:unknown,keys:string)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
  keys.split(' ').length===Object.keys(v).length&&keys.split(' ').every(k=>Object.hasOwn(v,k));
const number=(n:number,m:number,min=0)=>Number.isFinite(n)&&n>=min&&n<=m;
const int=(n:number,m:number)=>Number.isInteger(n)&&number(n,m);
const angle=(n:number)=>number(n,Math.PI,-Math.PI);
const vector=(v:Vec3)=>shape(v,'x y z')&&number(norm(v),2e16)&&[v.x,v.y,v.z].every(Number.isFinite);
function validBasis(f:ShotFrame){
  return vector(f.position)&&vector(f.up)&&vector(f.forward)&&Math.abs(norm(f.forward)-1)<1e-6&&
    Math.abs(norm(f.up)-1)<1e-6&&Math.abs(dot(f.forward,f.up))<1e-6;
}
function validCourier(w:Courier){
  if(!shape(w,'system body position forward up open on crew guards settled reward tender since')||
    typeof w.system!=='string'||typeof w.body!=='string'||!validBasis(w)||typeof w.open!=='boolean'||typeof w.settled!=='boolean'||
    !number(w.tender,towTime)||w.since!==null&&!number(w.since,1e15)||!int(w.reward,34)||!Array.isArray(w.on)||w.on.length>9||new Set(w.on).size!==w.on.length||
    !w.on.every(id=>id!=='airlock'&&consoles.some(c=>c.kind===id)))return false;
  const body=starSystem(w.system)?.bodies.find(n=>n.id===w.body);
  if(!body||!['anomaly','asteroid-belt'].includes(body.kind)&&norm(w.position)<body.radius+539.99)return false;
  const power=w.on.includes('cell');
  if(!power&&w.on.some(k=>k!=='radio'&&k!=='charts'&&k!=='seal')||w.open!==(power&&countEvidence(w)>=2)||
    !w.open&&w.on.includes('record')||w.on.includes('crew')&&!w.on.includes('pressure'))return false;
  if((w.tender>0||w.since!==null)&&(!w.settled||!w.on.includes('tow'))||w.tender>0&&w.since===null)return false;
  if(w.settled){
    if(w.crew!==null||!w.on.includes('record')||!w.on.includes('crew')||
      w.reward>16+countEvidence(w)*2+(w.on.includes('sentry')&&Array.isArray(w.guards)&&w.guards.every(g=>g?.hp>0)?4:0)+(w.on.includes('tow')&&w.tender===towTime?8:0))return false;
  }else if(w.tender!==0||w.reward!==0||w.on.includes('crew')!==(w.crew!==null))return false;
  const c=w.crew;
  if(c!==null&&(!shape(c,'x z yaw stay')||!fits(w,c.x,c.z)||!angle(c.yaw)||typeof c.stay!=='boolean'))return false;
  return Array.isArray(w.guards)&&w.guards.length===howMany(w)&&w.guards.every(g=>shape(g,'x z yaw hp leg charge cool stun')&&
    fits(w,g.x,g.z)&&angle(g.yaw)&&int(g.hp,3)&&int(g.leg,5)&&number(g.charge,1.48)&&number(g.cool,2.8)&&number(g.stun,.78));
}
export function validDerelicts(rows:Courier[]|undefined){
  if(rows===undefined)return true;
  if(!Array.isArray(rows)||rows.length>128)return false;
  const seen=new Set<string>();
  for(const w of rows){
    if(!validCourier(w))return false;
    const id=w.system+'/'+w.body;
    if(seen.has(id))return false;
    seen.add(id);
  }
  return true;
}
function validSuit(b:Boarding,w:Courier){
  if(!shape(b,'phase progress start x z first time stride motion yaw pitch air integrity energy cloak scan cool pain recall forced notice until beam')||
    !['clamp','deck','release'].includes(b.phase)||!number(b.progress,1)||b.phase==='deck'&&b.progress!==1||
    !shape(b.start,'position forward up')||!validBasis(b.start)||!fits(w,b.x,b.z)||!angle(b.yaw)||!number(b.pitch,1.3,-1.25)||
    !number(b.time,1e10)||!number(b.stride,1e11)||!number(b.motion,1)||!number(b.air,maxAir)||
    !number(b.integrity,100)||!number(b.energy,100)||!number(b.scan,7)||!number(b.cool,.47)||!number(b.pain,.62)||
    !number(b.recall,4)||![b.first,b.cloak,b.forced].every(k=>typeof k==='boolean')||
    b.forced&&b.phase!=='release'||typeof b.notice!=='string'||b.notice.length>170||!number(b.until,b.time+7))return false;
  const a=b.beam;
  return a===null||shape(a,'x z toX toZ kind until')&&['pulse','blade','defence'].includes(a.kind)&&
    [a.x,a.z,a.toX,a.toZ].every(n=>number(n,40,-40))&&number(a.until,b.time+.3);
}
export function validBoard(log:SpaceLog){
  const b=log.boarding;
  if(b===undefined)return true;
  const f=log.interstellar;
  if(!f||log.exo||log.interior||f.mode!=='coast'||f.leg||norm(f.velocity)!==0||!Array.isArray(log.derelicts))return false;
  const w=courier(log);
  if(!w||w.since!==null||!validSuit(b,w))return false;
  // Restore only a pose reachable through the actual magnetic corridor.
  if(!approach(w.settled?{...w,settled:false}:w,{...b.start,skiff:f.skiff,velocity:V()}).clear)return false;
  const expected=mooring(w,b,f.skiff);
  return norm(sub(f.position,expected.position))<.001&&norm(sub(f.forward,expected.forward))<1e-6&&norm(sub(f.up,expected.up))<1e-6;
}
