import {clamp,V} from './starCatalog';
import {stepTraffic} from './starTraffic';
import {openExchange} from './portMarket';
import {consoles,dist,follow,roomAt,slide,stationFor,visible,type Appliance,type ApplianceSite,type DeckPoint} from './boardingPlan';
import {countEvidence,courier,dockSeconds,fragments,maxAir,mooring,towTime,towing,type Boarding,type Courier,type Guard} from './wreckOrbit';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

export type BoardCommand='interact'|'back'|'turn'|'guide'|'fast'|'view'|'cloak'|'thermal'|'jump'|'recall';
export const loot=(w:Courier)=>16+countEvidence(w)*2+(w.on.includes('sentry')&&w.guards.every(g=>g.hp>0)?4:0);
export const tugFee=8;
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const dec=(n:number,dt:number)=>Math.max(0,n-dt);
const note=(b:Boarding,text:string,duration=3)=>{b.notice=text;b.until=b.time+duration;};
const toward=(a:DeckPoint,b:DeckPoint)=>Math.atan2(b.x-a.x,a.z-b.z);
const shutdown=(w:Courier)=>w.on.includes('sentry');
export const crewNear=(w:Courier,b:Boarding)=>!!w.crew&&dist(w.crew,b)<3.15&&visible(w,w.crew,b);
const staffed=(w:Courier)=>w.on.includes('crew');
export function boardLook(b:Boarding,yaw:number,pitch:number){
  if(b.phase!=='deck'||b.forced)return;
  b.yaw=wrap(b.yaw+yaw);b.pitch=clamp(b.pitch+pitch,-1.25,1.3);
}
export function activity(w:Courier,id:Appliance){
  if(id==='airlock')return 'Rejoindre le vaisseau';
  if(w.on.includes(id))return '';
  switch(id){
    case 'cell':return 'Rétablir le courant';
    case 'pressure':return 'Repressuriser le pont';
    case 'tow':return 'Réparer la prise de remorque';
    case 'sentry':return 'Désarmer les sentinelles';
    case 'crew':return 'Libérer le pilote';
    case 'record':return 'Retirer l’enregistreur';
    case 'charts':case 'radio':case 'seal':return 'Examiner l’indice';
  }
}
function blocked(w:Courier,id:Appliance){
  if(id==='airlock'||id==='cell'||fragments.includes(id))return '';
  if(!w.on.includes('cell'))return 'Rétablissez le courant dans les machines.';
  if(id==='crew'&&!w.on.includes('pressure'))return 'Redonnez de l’air au pont avant d’ouvrir la civière.';
  if(id==='record'&&!w.open)return 'Deux fragments déverrouillent la passerelle.';
  return '';
}
export function focus(w:Courier,b:Boarding){
  let pick:ApplianceSite|undefined,best=Infinity;
  for(const s of consoles){
    const range=dist(s,b),dir=Math.cos(b.yaw-toward(b,s));
    if(range>2.65||range>1.82&&dir<-.18||!activity(w,s.kind)||
      !visible(w,b,stationFor(s.kind),0,1.65))continue;
    const score=range-dir*.64;
    if(score<best){best=score;pick=s;}
  }
  return pick;
}
export function nextDuty(w:Courier):Appliance{
  if(w.settled)return w.on.includes('tow')?'airlock':'tow';
  if(!w.on.includes('cell'))return 'cell';
  if(!w.on.includes('pressure'))return 'pressure';
  if(countEvidence(w)<2)return fragments.find(k=>!w.on.includes(k))!;
  if(!staffed(w))return 'crew';
  return w.on.includes('record')?'airlock':'record';
}
export const routeNames:Record<Appliance,string>={
  cell:'Alimentez les machines',pressure:'Rétablissez la pression',tow:'Réparez la remorque',
  sentry:'Coupez la liaison',radio:'Retrouvez le fragment radio',charts:'Consultez la carte de vol',
  seal:'Inspectez le sceau',crew:'Libérez le pilote en infirmerie',record:'Prenez l’enregistreur sur la passerelle',
  airlock:'Revenez au sas avec le pilote',
};
const reports:Record<Appliance,string>={
  airlock:'Retour au sas',cell:'Courant auxiliaire rétabli. Les pompes répondent.',
  pressure:'Pont pressurisé. La réserve d’air se recharge.',
  tow:'Anneau refermé. Le remorqueur attend votre départ.',
  sentry:'Liaison coupée. Les sentinelles ont rendu leurs armes.',
  radio:'Radio · La relève a perdu le contact à la deuxième veille.',
  charts:'Carte · Le dernier cap mène à une balise de quarantaine.',
  seal:'Sceau brisé · La cargaison est passée par les archives.',
  crew:'Le pilote vous suit. Espace pour le faire attendre.',
  record:'Enregistreur à l’abri. Repliez-vous au sas avec le pilote.',
};
export const canExtract=(w:Courier,b:Boarding)=>!b.forced&&b.phase!=='clamp'&&(w.settled?w.on.includes('tow'):w.on.includes('record')&&crewNear(w,b));
function release(b:Boarding){
  b.phase='release';b.motion=0;b.recall=0;b.cloak=false;b.beam=null;
}
function operate(w:Courier,b:Boarding){
  const found=focus(w,b);
  if(!found){note(b,'Rapprochez-vous d’un poste ou du sas.',1.8);return;}
  const k=found.kind,why=blocked(w,k);
  if(why){note(b,why);return;}
  if(k==='airlock'){
    if(canExtract(w,b))release(b);
    else note(b,w.settled?'Réparez la prise ou rappelez-vous au vaisseau avec X.':w.crew&&w.on.includes('record')?'Rappelez le pilote avec Espace ou retirez-vous avec X.':'Sauvetage incomplet. X pour vous retirer sans prime.');
    return;
  }
  w.on.push(k);b.cloak=false;
  note(b,reports[k],4);
  if(k==='sentry')for(const g of w.guards){g.charge=0;g.stun=0;}
  if(k==='crew')w.crew={...stationFor(k),yaw:-Math.PI/2,stay:false};
  if(!w.open&&countEvidence(w)>=2&&w.on.includes('cell')){
    w.open=true;note(b,reports[k]+' Passerelle ouverte.',5.5);
  }
}
function trace(b:Boarding,from:DeckPoint,to:DeckPoint,kind:NonNullable<Boarding['beam']>['kind']){
  b.beam={x:from.x,z:from.z,toX:to.x,toZ:to.z,kind,until:b.time+(kind==='blade'?.28:.18)};
}
export function inSight(w:Courier,b:Boarding,melee=false){
  if(shutdown(w))return;
  let target:Guard|undefined,best=Infinity;
  for(const g of w.guards){
    if(!g.hp||!visible(w,b,g))continue;
    const r=dist(b,g),angle=Math.abs(wrap(toward(b,g)-b.yaw));
    if(r>(melee?2.45:17)||angle>(melee?1.26:.085+Math.atan2(.52,r)))continue;
    if(!melee&&Math.abs(b.pitch-Math.atan2(-.29,r))>.2+Math.atan2(.57,r))continue;
    const score=angle*5+r;
    if(score<best){target=g;best=score;}
  }
  return target;
}
function attack(w:Courier,b:Boarding,blade:boolean){
  if(b.cool>0)return;
  if(!blade&&b.energy<14){note(b,'Cellule en recharge.',1);return;}
  if(!blade)b.energy-=14;
  b.cool=blade?.47:.36;b.cloak=false;
  const g=inSight(w,b,blade);
  trace(b,b,g??{x:b.x+Math.sin(b.yaw)*(blade?1.9:15),z:b.z-Math.cos(b.yaw)*(blade?1.9:15)},blade?'blade':'pulse');
  if(!g)return;
  g.hp=Math.max(0,g.hp-(blade?3:1));g.charge=0;g.stun=blade?0:.78;
  if(!g.hp)note(b,'Sentinelle neutralisée',1.25);
}
export function boardCommand(log:SpaceLog,k:BoardCommand){
  const b=log.boarding,w=courier(log);
  if(!w||!b||b.forced||b.phase==='release')return false;
  if(b.phase==='clamp'){
    if(k==='back'){b.forced=true;note(b,'Amarrage interrompu.');release(b);return true;}
    return false;
  }
  switch(k){
    case 'interact':operate(w,b);break;
    case 'view':b.first=!b.first;break;
    case 'back':case 'recall':
      b.recall=b.recall?0:4;
      note(b,b.recall?'Rappel engagé. X pour annuler.':'Rappel annulé.',2);
      break;
    case 'turn':b.yaw=wrap(b.yaw+Math.PI);break;
    case 'jump':
      if(w.crew){
        w.crew.stay=!w.crew.stay;note(b,w.crew.stay?'Le pilote vous attend ici.':'Le pilote vous rejoint.');
      }else note(b,'Rejoignez le pilote en infirmerie.');
      break;
    case 'cloak':
      if(b.energy>8||b.cloak)b.cloak=!b.cloak;
      else note(b,'Énergie insuffisante.');
      break;
    case 'thermal':
      if(!b.scan&&b.energy>=12){b.energy-=12;b.scan=7;}
      else if(!b.scan)note(b,'Énergie insuffisante.');
      break;
    case 'guide':attack(w,b,false);break;
    case 'fast':attack(w,b,true);break;
  }
  return true;
}
const patrol:DeckPoint[]=[{x:0,z:10},{x:0,z:3},{x:-5,z:4},{x:0,z:-5},{x:5,z:-4},{x:0,z:1}];
function pursue(w:Courier,b:Boarding,g:Guard,dt:number){
  if(!g.hp||shutdown(w))return;
  g.cool=dec(g.cool,dt);g.stun=dec(g.stun,dt);
  if(g.stun)return;
  const range=dist(g,b);
  // A bulkhead interrupts a charging shot. Slow down before firing,
  // telegraph the beam, and stay outside the capture area of the airlock.
  const alert=range<11.5&&b.z<14&&(!b.cloak||range<2.1)&&visible(w,b,g);
  if(alert){
    g.yaw=toward(g,b);
    if(!g.cool&&range<9.5){
      g.charge+=dt;
      if(g.charge>=1.48){
        g.charge=0;g.cool=2.8;
        trace(b,g,b,'defence');
        if(!b.pain){b.pain=.62;b.integrity=Math.max(0,b.integrity-12);}
      }
      return;
    }
    if(range>3.1)follow(w,g,b,1.55*dt);
  }else{
    const goal=patrol[g.leg];
    if(dist(goal,g)<.25)g.leg=(g.leg+1)%patrol.length;
    const heading=follow(w,g,goal,1.05*dt);
    if(heading!==undefined)g.yaw=heading;
  }
  g.charge=0;
}
function advanceDeck(w:Courier,b:Boarding,c:Controls,dt:number){
  b.time+=dt;
  const length=Math.hypot(c.right,c.forward),speed=c.sprint?5.8:3.64;
  boardLook(b,c.yaw*2.28*dt,c.pitch*1.76*dt);
  const x=b.x,z=b.z,k=speed*dt/Math.max(1,length),s=Math.sin(b.yaw),v=Math.cos(b.yaw);
  slide(w,b,(s*c.forward+v*c.right)*k,(s*c.right-v*c.forward)*k);
  const walk=Math.hypot(x-b.x,z-b.z);
  b.stride+=walk;b.motion+=(Math.min(1,walk/(dt*3.64))-b.motion)*Math.min(1,dt*14);
  if(w.crew&&!w.crew.stay&&(!visible(w,w.crew,b)||dist(w.crew,b)>1.64)){
    const yaw=follow(w,w.crew,b,3.54*dt);
    if(yaw!==undefined)w.crew.yaw=yaw;
  }
  b.scan=dec(b.scan,dt);b.cool=dec(b.cool,dt);b.pain=dec(b.pain,dt);
  if(b.beam&&b.beam.until<=b.time)b.beam=null;
  b.air=clamp(b.air+dt*(w.on.includes('pressure')?4:-1),0,maxAir);
  b.energy=clamp(b.energy+dt*(b.cloak?-7:b.cool?0:6),0,100);
  if(b.cloak&&!b.energy)b.cloak=false;
  for(const g of w.guards)pursue(w,b,g,dt);
  if(!b.integrity||!b.air){
    b.forced=true;note(b,!b.integrity?'Protection rompue. Rappel de secours.':'Air épuisé. Rappel de secours.');
    release(b);return;
  }
  if(b.recall>0){
    b.recall=dec(b.recall,dt);
    if(!b.recall){b.forced=true;release(b);}
  }
}
function credit(log:SpaceLog,time:number,reward:number){
  const x=openExchange(log,time),sum=Math.min(9999-x.credit,reward);
  x.credit+=sum;
  return sum;
}
/** Finalise exactly once, in the same slot as the courier and the market.
 * Withdrawing leaves the clues and the people exactly where they are. */
function finish(log:SpaceLog,w:Courier,b:Boarding,time:number){
  const f=log.interstellar!;
  if(w.settled&&w.on.includes('tow')){
    f.warning='Réparation terminée · Remorque en approche';
  }else if(!w.settled&&canExtract(w,b)){
    w.reward=credit(log,time,loot(w));w.settled=true;w.crew=null;
    f.warning='Pilote extrait · +'+w.reward+' crédits'+(w.on.includes('tow')?' · Remorque en approche':'');
  }else f.warning='Retrait · Les traces du bord sont conservées';
  if(towing(w))w.since=time;
  delete log.boarding;
}
/** Pull the ship away on a visible cable, then retire it. The shipping
 * account only clears a paid salvage once the tug completes that run. */
export function stepTow(log:SpaceLog,dt:number,time:number){
  const w=courier(log),f=log.interstellar;
  if(!w||!towing(w)||w.tender>=towTime||!f||log.exo||log.interior||log.boarding||
    !Number.isFinite(dt)||dt<0||!Number.isFinite(time))return false;
  // A dormant sector catches up on the next visit. The signed reward and
  // the terminal position enter the same checkpoint exactly once.
  w.tender=Math.min(towTime,Math.max(w.tender+dt,w.since===null?0:time-w.since));
  if(w.tender<towTime)return false;
  const gain=credit(log,time,tugFee);
  w.reward+=gain;
  f.warning='Remorque remise · +'+gain+' crédits';
  return true;
}
export function stepBoard(log:SpaceLog,c:Controls,dt:number,time:number){
  const f=log.interstellar,b=log.boarding,w=courier(log);
  if(!w||!b||!f||dt<=0||!Number.isFinite(dt))return;
  // The planet keeps turning and patrols continue to move while the pilot walks.
  f.time+=dt;stepTraffic(f,dt);
  if(b.phase==='deck'){advanceDeck(w,b,c,dt);return;}
  b.progress=clamp(b.progress+dt/dockSeconds*(b.phase==='clamp'?1:-1),0,1);
  Object.assign(f,mooring(w,b,f.skiff));f.velocity=V();
  if(b.phase==='clamp'&&b.progress===1){
    b.phase='deck';note(b,'Sas étanche. T pour repérer les postes.');
  }else if(b.phase==='release'&&!b.progress)finish(log,w,b,time);
}
export function boardingReport(w:Courier,b:Boarding){
  const here=focus(w,b),next=nextDuty(w),g=inSight(w,b);
  return {here:here&&{title:here.title,kind:here.kind,name:activity(w,here.kind),why:blocked(w,here.kind)},
    room:roomAt(b),threat:w.guards.some(a=>a.charge>.001),target:g?.hp??0,
    count:countEvidence(w),objective:next==='airlock'&&w.settled?'Revenez au sas':routeNames[next],next,
    crew:w.crew?{near:crewNear(w,b),range:dist(w.crew,b),stay:w.crew.stay}:null};
}
