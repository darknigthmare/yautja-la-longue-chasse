import data from './data/exoArena.json' with {type:'json'};
import type {ArenaRival,Captive} from './exoArena';
import type {FoeStats} from './exoBanned';

/** The circle of grace is an original rule of this local council. No
 * trophies, honour or supplies can be farmed by waking a sleeper. */
export const guestIds=['skene','dunn','amari','hamasaki','bete'] as const;
export type GuestId=typeof guestIds[number];
export const guestOf=(id:string)=>guestIds.find(key=>key===id);
export const person=(id:GuestId)=>data.hall.captives.find(c=>c.id===id)! as Captive;
export const sealOf=(id:GuestId)=>1<<guestIds.indexOf(id);
type Lesson=Pick<ArenaRival,'family'|'tier'|'gesture'|'style'> & {
  words:string;walk:number;stats:Partial<FoeStats>;arm:'gaff'|'knife'|'guard'|'axe'|'claw';
};
export const guestLessons:Record<GuestId,Lesson>={
  skene:{style:'Harpon court',tier:2,family:'distance',gesture:'brace',arm:'gaff',walk:3.26,
    words:'Je te montrerai la passe du harpon. Je rentre chez moi après, quelle que soit l’issue.',
    stats:{hp:175,reach:3.24,lunge:14,tell:29,speed:5.48,blows:1,damage:16}},
  dunn:{style:'Pas de côté',tier:1,family:'rush',gesture:'crouch',arm:'knife',walk:3.84,
    words:'Sur la piste, je laissais toujours l’autre virer le premier. Un assaut, si tu veux.',
    stats:{hp:151,reach:1.88,speed:6.92,blows:2,gap:16,damage:10,tell:19,recover:33}},
  amari:{style:'Contre et riposte',tier:3,family:'counter',gesture:'raise',arm:'guard',walk:3.55,
    words:'Mon bras a retenu le geste. Prends une lame émoussée et viens le vérifier.',
    stats:{hp:203,reach:2.24,speed:5.9,answer:7,blows:2,damage:13,breaks:48}},
  hamasaki:{style:'Revers du fendeur',tier:2,family:'heavy',gesture:'bow',arm:'axe',walk:3.12,
    words:'Je ne tire aucun plaisir à tuer. Un échange sans tranchant, je veux bien.',
    stats:{hp:182,reach:2.65,speed:5.1,tell:34,recover:56,damage:24,blows:1}},
  bete:{style:'Couronne des huit bras',tier:5,family:'pressure',gesture:'roar',arm:'claw',walk:4.08,
    words:'Le passage est libre. Les gardes peuvent la conduire au cercle de contention ou directement au transport.',
    stats:{hp:368,speed:5.65,damage:18,blows:4,reach:4.82,lunge:8,startM:5.3,circleM:6.2,tell:31,gap:21,recover:57}},
};
export function guestRival(id:GuestId):ArenaRival{
  const {name}=person(id),{tier,style,gesture,family,words}=guestLessons[id];
  return {id,name,tier,family,style,gesture,entry:words,wrist:''};
}
export type XZ={x:number;z:number};
export type Passage='open'|'ask'|'road'|'gate'|'after'|'leave'|'quay'|'aboard';
export type Visit={id:GuestId;stage:Passage;metres:number;time:number;paused:boolean;origin:XZ|null};
export type Guests={version:1;free:number;wins:number;falls:number;active:Visit|null};
export const guestBook=():Guests=>({version:1,free:0,wins:0,falls:0,active:null});
export const released=(g:Guests,id:GuestId)=>!!(g.free&sealOf(id));
export const canWake=(g:Guests,id:GuestId)=>!g.active&&!released(g,id)&&(id!=='bete'||(g.free&15)===15);
const xz=(x:number,z:number)=>({x,z});
const front=(id:GuestId)=>{
  const {at:[x,z],turn}=person(id);
  return id==='bete'?xz(-199.8,49):xz(x,z+(turn?2.32:-2.32));
};
const gateway=xz(-6.3,0),fork=xz(-138,30),quay=xz(-148,-11),stepOut=xz(-145,51);
export const gap=(p:XZ,q:XZ)=>Math.hypot(p.x-q.x,p.z-q.z);
export const way=(p:XZ,q:XZ)=>Math.atan2(q.x-p.x,p.z-q.z);
/** Follow the open aisle. The horizontal coffin lies at (-187,52).
 * Keep the lower lane clear of its cradle and of the two standing guards. */
function door(id:GuestId){
  const first=front(id);
  return [first,...first.x< -191?[xz(first.x,48.32),xz(-181,48.32)]:[],xz(Math.max(-178,first.x),51),stepOut,fork];
}
export function lineOf(v:Visit){
  if(v.stage==='gate'&&v.origin)return [v.origin];
  if(v.stage==='road'||v.stage==='gate')return [...door(v.id),xz(-144,10),xz(-129,-3),xz(-100,0),xz(-40,0),gateway];
  if(v.stage==='leave'||v.stage==='quay'||v.stage==='aboard'){
    const path=v.origin?[v.origin,xz(-18.5,0),xz(-40,0),xz(-110,0),xz(-130,-3)]:[...door(v.id),xz(-148,9)];
    return [...path,quay];
  }
  return [v.origin??front(v.id)];
}
export function distanceOf(v:Visit){
  return lineOf(v).reduce((sum,p,i,line)=>i?sum+gap(p,line[i-1]):sum,0);
}
export const thaw=5.6,embark=17;
export const transportPad={x:quay.x,z:quay.z-14.5};
export function launchTime(v:Visit){
  return v.stage==='aboard'?Math.max(0,v.time-7.5):0;
}
export const climbOf=(seconds:number)=>2.52*seconds*seconds;
export const travelOf=(seconds:number)=>Math.max(0,seconds-2.1)**3*3.2;
/** Ground crew keep the visitor clear of the bays, hot outlets and hinge.
 * The clearance is computed in the local metre frame, as on the tender itself.
 * A shuttle arriving above a walker waits out of reach until the pad clears. */
function onApron(p:XZ){
  const u=Math.abs(p.x-transportPad.x),v=p.z-transportPad.z;
  return u<8.95&&v> -14&&v<10.8 || u<4.92&&v>=10.8&&v<14.45;
}
export function tenderInWay(v:Visit,from:XZ,to:XZ){
  const active=v.stage==='leave'&&v.time>5.5||v.stage==='quay'||v.stage==='aboard'&&climbOf(launchTime(v))<3.6;
  return active&&onApron(to)&&!onApron(from);
}
export const smooth=(x:number)=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a);};
export function guestPlace(v:Visit){
  const {id,stage}=v,{at:[x,z],turn}=person(id);
  const a=front(id),head=turn*Math.PI/180;
  if(stage==='open'){
    const t=smooth((v.time/thaw-.42)/.58),p=id==='bete'?xz(-206.65,52):xz(x,z);
    return {x:p.x+(a.x-p.x)*t,z:p.z+(a.z-p.z)*t,y:(id==='bete'?1.67:.3)*(1-t),heading:head,stride:t*gap(p,a)};
  }
  if(stage==='ask')return {...a,y:0,heading:head,stride:0};
  if(stage==='after')return {...v.origin!,y:0,heading:-Math.PI/2,stride:0};
  if(stage==='gate')return {...(v.origin??gateway),y:0,heading:-Math.PI/2,stride:0};
  if(stage==='quay'||stage==='aboard'){
    const t=stage==='quay'?0:smooth(v.time/5.15),s=launchTime(v);
    return {x:quay.x,z:quay.z-13.2*t-travelOf(s),y:Math.min(1,t*13.2/5.6)*1.32+climbOf(s),heading:0,stride:t*13.2};
  }
  let n=v.metres;
  const line=lineOf(v);
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],d=gap(p,q);
    if(n<=d||i===line.length-1){
      const k=Math.min(1,n/Math.max(.00001,d));
      return {x:p.x+(q.x-p.x)*k,z:p.z+(q.z-p.z)*k,y:0,heading:way(p,q),stride:v.metres};
    }
    n-=d;
  }
  throw Error('Trajet de la Nef indisponible.');
}
export function wake(g:Guests,id:GuestId){
  if(!canWake(g,id))return false;
  g.active={id,stage:'open',metres:0,time:0,paused:false,origin:null};
  return true;
}
function next(v:Visit,stage:Passage){
  v.stage=stage;v.time=0;v.paused=false;
  if(stage==='road'||stage==='leave'||stage==='after')v.metres=0;
}
export function accept(v:Visit,skip=false){
  if(v.stage==='ask'){next(v,skip?'leave':'road');return true;}
  if(v.stage==='after'){
    if(skip)next(v,'leave');else next(v,'gate');
    return true;
  }
  if(v.stage==='gate'&&skip){v.origin??={...gateway};next(v,'leave');return true;}
  if(v.stage==='quay'){next(v,'aboard');return true;}
  return false;
}
export function decide(g:Guests,won:boolean,p:XZ){
  const v=g.active;
  if(v?.stage!=='gate')return;
  if(won)g.wins|=sealOf(v.id);else g.falls=Math.min(999999,g.falls+1);
  next(v,'after');
  const r=Math.hypot(p.x,p.z),scale=r>19.65?19.65/r:1;
  v.origin={x:p.x*scale,z:p.z*scale};
}
export function advance(g:Guests,walker:XZ,dt:number){
  const v=g.active;
  if(!v||!(dt>0)||!Number.isFinite(dt))return;
  if(v.stage==='leave'&&v.time<=5.5&&v.time+dt>5.5&&onApron(walker)){
    v.time=5.5;v.paused=true;return;
  }
  v.time=Math.min(1e9,v.time+dt);
  if(v.stage==='open'){
    if(v.time>=thaw){next(v,'ask');return 'awake';}
  }else if(v.stage==='road'||v.stage==='leave'){
    const d=gap(guestPlace(v),walker);
    if(d>(v.paused?12:19)){v.paused=true;return;}
    v.paused=false;
    const goal=distanceOf(v);
    v.metres=Math.min(goal,v.metres+dt*guestLessons[v.id].walk);
    if(v.metres>=goal){
      next(v,v.stage==='road'?'gate':'quay');return 'arrived';
    }
  }else if(v.stage==='aboard'&&v.time>=embark){
    g.free|=sealOf(v.id);g.active=null;return 'free';
  }
}
const shape=(x:unknown,s:string)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).length===s.split(' ').length&&s.split(' ').every(k=>Object.hasOwn(x,k));
const mask=(a:number)=>Number.isInteger(a)&&a>=0&&a<32;
export function validGuests(g:Guests){
  if(!shape(g,'version free wins falls active')||g.version!==1||!mask(g.free)||!mask(g.wins)||
    !Number.isInteger(g.falls)||g.falls<0||g.falls>999999||g.free&16&&(g.free&15)!==15)return false;
  const v=g.active;
  if(v===null)return !(g.wins&~g.free);
  if(!shape(v,'id stage metres time paused origin')||!guestOf(v.id)||released(g,v.id)||
    v.id==='bete'&&(g.free&15)!==15||g.wins&~(g.free|sealOf(v.id))||
    !['open','ask','road','gate','after','leave','quay','aboard'].includes(v.stage)||
    !Number.isFinite(v.time)||v.time<0||v.time>1e9||!Number.isFinite(v.metres)||v.metres<0||
    typeof v.paused!=='boolean'||v.paused&&v.stage!=='road'&&v.stage!=='leave')return false;
  if(v.stage==='open'&&v.time>thaw||v.stage==='aboard'&&v.time>embark)return false;
  if(v.origin!==null&&(!shape(v.origin,'x z')||!Number.isFinite(v.origin.x)||!Number.isFinite(v.origin.z)||
    Math.hypot(v.origin.x,v.origin.z)>19.66||!['gate','after','leave','quay','aboard'].includes(v.stage)))return false;
  if(v.stage==='after'&&!v.origin)return false;
  if(['open','ask','after'].includes(v.stage))return v.metres===0;
  const total=distanceOf(v);
  return v.stage==='road'||v.stage==='leave'?v.metres<=total+.000001:Math.abs(v.metres-total)<.000001;
}

export function guestReport(g:Guests,p:XZ,heading:number,sleeper?:Captive|null){
  const v=g.active,id=v?.id??guestOf(sleeper?.id??'');
  if(!id)return null;
  const who=person(id),style=guestLessons[id],beast=id==='bete';
  const at=v?guestPlace(v):xz(who.at[0],who.at[1]);
  const metres=gap(at,p),near=metres<(beast?8:4.15);
  const turned=way(p,at)-heading;
  const bearing=Math.atan2(Math.sin(turned),Math.cos(turned));
  const free=guestIds.filter(q=>released(g,q)).length,done=released(g,id);
  const stage=v?.stage??(done?'empty':'sleep');
  const present=near||stage==='gate'&&metres<=12&&Math.hypot(p.x,p.z)<17;
  const extra=(stage==='gate'||stage==='ask')&&present?'Conduire au quai sans duel':
    stage==='after'&&present?'Demander une revanche':'';
  const action=!present?'':stage==='sleep'&&canWake(g,id)?beast?'Ouvrir la cage':'Demander le réveil':
    stage==='ask'?beast?'Ouvrir le passage de la Fosse':'Accepter l’assaut':
    stage==='gate'?'Donner le signal':stage==='after'?'Rejoindre le transport':stage==='quay'?'Faire embarquer':'';
  const message=stage==='sleep'?beast&&!canWake(g,id)?'Les quatre personnes doivent d’abord quitter la Nef.':who.text:
    stage==='empty'?'Caisson ouvert. Le transport a quitté la Fosse.':
    stage==='open'?beast?'Les entraves se desserrent.':'Dégel en cours. Laissez de la place devant la vitre.':
    stage==='ask'?style.words:stage==='gate'?style.style+' · Lames seules, sans voile. Aucun trophée.':
    stage==='after'?g.wins&sealOf(id)?'Épreuve remportée. Le passage est libre.':'Le conseil accorde le passage aux deux adversaires.':
    stage==='aboard'?v!.time<7.5?'Embarquement en cours':'Départ du transport':
    stage==='quay'?'Le transport attend votre signal.':
    v?.paused&&stage==='leave'&&onApron(p)?'Libérez l’aire de pose. Le transport reste en vol stationnaire.':
    v?.paused?'Revenez à moins de 12 m pour reprendre la marche.':
    stage==='road'?'Accompagnez la marche jusqu’au cercle.':'Accompagnez la marche jusqu’au quai.';
  return {id,name:who.name,what:who.what,metres,bearing,stage,action,extra,message,free,
    total:guestIds.length,near,present,remaining:v&&(stage==='leave'||stage==='road')?distanceOf(v)-v.metres:0};
}
