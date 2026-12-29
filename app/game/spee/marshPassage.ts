/** The same vehicle as the campaign. V68's x is the abscissa on the
 * causeway, y is transverse. Neither is the counter of a village patrol. */
import {
  driveSpeeder,handleCargo,interactWithSpeeder,cargoAction,
  nearSpeeder,speederAction,speederFord,validSpeeder,
  SPEEDER_QUAYS as docks,SPEEDER_FORDS as fords,type HunterSpeeder,
} from '../systems/hunterSpeeder';
import {causeway,MARSH,waiting,roadPoint,centre,marshContact} from './marshBanks';
import {U,waysideBlocked,type XZ} from './regionalLand';
import type {Travels} from './regionalTravels';
import type {SpeeState,Controls} from './simulation';
import type {ReserveCountry} from './exoReserve';
import {makeTerrain,rangeTo} from './exoTerrain';
import {starLanding} from './starflight';
import {clamp} from './starCatalog';
import type {ExoSurface} from './exoSurface';

export {MARSH,causeway,centre,roadPoint};
const route=causeway.r.route;
const fields=new Set(Object.keys(waiting));
export const machine=(b?:Travels)=>b?.speeder??b?.trips[MARSH]?.run.speeder??waiting;
export const boardingPoint=(b?:Travels)=>causeway.along(machine(b));
const squared=(p:XZ,q:XZ)=>(p.x-q.x)**2+(p.z-q.z)**2;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function speederHeading(k:ReserveCountry,s:HunterSpeeder){
  const front=s.x+s.facing*50,back=s.x-s.facing*50;
  const a=roadPoint(back),b=roadPoint(front);
  return rangeTo(k.point(a.x,a.z),k.point(b.x,b.z),k.radius).bearing;
}
export function checkMachine(b:Travels,p?:XZ){
  const s=b.speeder;
  if(s===undefined)return true;
  if(b.trips[MARSH]?.run.speeder||!validSpeeder(s,route)||Object.keys(s).some(k=>!fields.has(k)))return false;
  return !s.mounted||!!p&&squared(p,causeway.along(s))<1e-8;
}
function location(e:ExoSurface,k:ReserveCountry,p:XZ){
  const at=k.point(p.x,p.z);
  if(e.ship&&rangeTo(at,e.ship,k.radius).distance<6)return;
  return at;
}
function floor(s:SpeeState){
  const log=s.space!,f=log.interstellar!,body=starLanding(f)!;
  return makeTerrain(body,log.exoDigs,f.systemId,log.exoGalleries);
}
function getOff(k:ReserveCountry,e:ExoSurface,s:HunterSpeeder){
  // The door of an original V68 bridge is 4.385 m wide. Keep the
  // dismounted avatar inside the guardrails even at full lateral trim.
  const at=causeway.along(s),offset=s.y-centre(s.x);
  for(const [x,y] of [[82,58],[0,76],[0,-76],[-82,58],[82,-58],[-82,-58],[0,0]]){
    const p=roadPoint(s.x+s.facing*x,offset+y);
    if(waysideBlocked(at,p)||marshContact(at,p,s))continue;
    const dest=location(e,k,p);
    if(dest)return dest;
  }
}
export function operateMachine(state:SpeeState,b:Travels,p:XZ,cargo:boolean){
  if(state.survivor?.mask.unit?.operation||state.racing?.run||state.civic?.inside||b.inside)return false;
  const s=machine(b),e=state.space!.exo!,at=causeway.passage(p.x,p.z);
  if(!nearSpeeder(s,at)||!(cargo?cargoAction(s):speederAction(s)))return false;
  const n={...s};
  if(cargo)handleCargo(n);
  else{
    interactWithSpeeder(n);
    if(s.mounted!==n.mounted){
      const terrain=floor(state),k=terrain.country!;
      const dest=n.mounted?location(e,k,causeway.along(n)):getOff(k,e,n);
      if(!dest)return false;
      e.lat=dest.lat;e.lon=dest.lon;e.motion=0;
      e.floor=terrain.footing(dest);
      e.heading=speederHeading(k,n);e.pitch=-.065;
    }
  }
  // Old saves may contain an unused parked instance in the village's
  // campaign state. Move it to the planet, never keep two live copies.
  const v=b.trips[MARSH]?.run;
  if(v){delete v.speeder;delete v.speederStartDistance;}
  b.speeder=n;
  if(n.recordReturned&&b.mark?.goal==='speeder')delete b.mark;
  return true;
}
/** Called at the same fixed 60 Hz as driveSpeeder. In particular a
 * brake test requires actual thrust, and a stopped craft cannot cross a
 * root by repeated inputs. A shuttle landed on the road is also solid. */
export function driveMachine(state:SpeeState,c:Controls){
  const s=state.provinces?.speeder;
  if(!s?.mounted)return false;
  const e=state.space!.exo!,terrain=floor(state),k=terrain.country!;
  const oldX=s.x,oldY=s.y,oldDistance=s.distance;
  driveSpeeder(s,route,{x:c.forward,y:c.right*s.facing});
  const dest=location(e,k,causeway.along(s));
  if(!dest){
    s.x=oldX;s.y=oldY;s.distance=oldDistance;s.speed=0;s.brakeTest=false;s.braking=false;
  }else if(oldX!==s.x||oldY!==s.y){
    e.lat=dest.lat;e.lon=dest.lon;
    e.floor=terrain.footing(dest);
  }
  e.motion=(s.distance-oldDistance)*U*60;
  const wanted=speederHeading(k,s);
  const rotate=wrap(wanted-e.heading);
  e.heading=wrap(e.heading+(c.yaw?c.yaw/60:clamp(rotate*.12,-.123,.123)));
  e.pitch=clamp(e.pitch+c.pitch/60,-.81,.61);
  return true;
}
export function leaveMachine(b?:Travels){
  // Returning to the hall by an emergency exit must not leave the
  // slot occupied. Tow out of a ford towards the bank already crossed.
  const s=b?.speeder;
  if(!s?.mounted)return;
  const ford=speederFord(s.x);
  if(ford){s.x=ford.start-1;s.y=centre(s.x);}
  s.braking=s.brakeTest=false;s.speed=0;
  interactWithSpeeder(s);
}

function instructions(s:HunterSpeeder){
  if(!s.briefed)return 'Lis les consignes près de la selle.';
  if(!s.mounted)return s.recordReturned?'Relevé remis au clan. Traversée libre.':
    s.cargo==='sensor'?'Capteur de crue à livrer au village.':
    s.cargo==='record'?'Rapporte le relevé scellé à la cité.':
    !s.trained?'Charge le capteur avant de monter, ou pars à vide.':'À pied, approche la selle.';
  if(s.ignition<30)return 'Allumage des quatre stabilisateurs…';
  if(s.braking)return s.brakeTest?'Freinage d’essai…':'Freinage…';
  if(!s.trained)return Math.abs(s.speed)>=100?'Freine maintenant avec E pour libérer la pleine poussée.':
    s.x>=1390?'Repars vers la cité puis freine en mouvement.':'Accélère vers le village puis freine au signal.';
  const mask=s.y-centre(s.x);
  for(const f of fords){
    const d=(f.snag-s.x)*s.facing;
    if(d< -126||d>2050)continue;
    const side=s.facing*f.pass>0?'droite':'gauche';
    const obstacle=!s.speed&&d<=143?'Racine devant toi':'Racine à '+Math.ceil(Math.max(0,d-126)*U)+' m';
    return mask*f.pass<36?obstacle+' · Serre à '+side+'.':
      'Passage libre · Reste à '+side+' jusqu’à la sortie.';
  }
  if(speederFord(s.x))return 'Reste sur la selle jusqu’à la rive.';
  if(s.x===docks.village)return s.cargo==='sensor'?'Descends pour livrer le capteur.':'Bout de ligne · S pour la cité.';
  if(s.x===docks.city)return s.cargo==='record'?'Descends pour remettre le relevé.':'Bout de ligne · Z pour le village.';
  return 'Arrête-toi sur la rive pour descendre.';
}
export function cockpit(b:Travels|undefined,p:XZ){
  const s=machine(b),spot=causeway.passage(p.x,p.z),near=nearSpeeder(s,spot);
  if(!near&&!s.mounted)return;
  const dest=s.x===docks.village||s.x!==docks.city&&s.facing<0?'city':'village';
  const next=dest==='city'?'Cité':'Village';
  const distance=U*Math.abs(docks[dest]-s.x),lane=(s.y-centre(s.x))/56*s.facing;
  const ford=s.trained&&fords.find(f=>{const ahead=(f.snag-s.x)*s.facing;return ahead>=-126&&ahead<=2050;});
  return {mounted:s.mounted,briefed:s.briefed,trained:s.trained,braking:s.braking,
    action:speederAction(s),cargo:cargoAction(s),goods:s.cargo,done:s.recordReturned,
    forward:s.facing>0,charged:s.ignition/30,pace:Math.abs(s.speed)*U,odometer:s.distance*U,
    next,distance,lane,pass:ford?ford.pass*s.facing:0,ford:!!speederFord(s.x),hint:instructions(s)};
}
export type Cockpit=NonNullable<ReturnType<typeof cockpit>>;
