import {
  COURSE_MAX_TICKS,mobilityCourseLayout,mobilityCoursePassed,parkedAtDepot,
  type MobilityInput,
} from '../systems/mobility/course';
import {
  driveActiveMobility,type MobilityRun,mobilityRecoveryFee,TROPHY_HALL_REFIT_MARKS,mobilityTrophyHallSlots,
} from '../systems/mobility/garageLedger';
import {mobilityDefinition} from '../systems/mobility/catalogue';
import {towRigCollisionV24} from '../systems/mobility/towRigV24';
import {M,departure,serviceTraffic,priorityReady,padAt,apron,bearing} from './convoyPad';
import {BIKE,CARRIER,SLED,skimmerProof,mountedRun,resolveMotor,type Motorist,type ShopCommand} from './motorLedger';
import {homeGround,clanMarks,travelBook,type Travels} from './regionalTravels';
import {byDoor} from './civicDoors';
import {facing,walkable} from './civicWalk';
import {pointHere} from './civicInquiry';
import type {SpeeState,Controls} from './simulation';
import type {XZ} from './regionalLand';
import {countryOf} from './exoReserve';
import {HOME} from './exoHome';
import {surfaceFrame,wrap} from './exoTerrain';
import {clamp} from './starCatalog';
import {atTrophyWall} from './exoTrophies';

export type WorkshopOrder={order:'open'|'back'}|
  {order:'choose';revision:number;action:ShopCommand|'cancel'}|
  {order:'route';outbound:boolean};
export type DriverOrder={order:'mount'|'lift'|'finish'|'tow';runId:number};
const range=(p:XZ,q:XZ)=>Math.hypot(p.x-q.x,p.z-q.z);
const counter='forge-service';
const allow=new Set(['start','claim-training','claim-sand-skimmer','claim-forge-cooling','upgrade','repair','recharge','maintenance-v266',
  'settle-recovery','paint','buy','buy-chassis-v21','install-wreck-armor-v22','authorize-derelict-v23',
  'commission-derelict-v23','return-derelict-to-clan-v23']);
export const deskName=(model:string)=>model===BIKE?'Glisseur de clan':model===CARRIER?'Porteur de trophées':
  model===SLED?'Grav-Sled':mobilityDefinition(model)?.name??'Véhicule';
export const atDesk=(s:SpeeState,who?:string)=>{
  const p=s.civic?.inside,forge=byDoor.get('deep-forge')!;
  return s.phase==='space'&&!!homeGround(s.space)&&!s.provinces?.inside&&!s.survivor?.mask.unit?.operation&&
    p?.room===forge.id&&who===counter&&pointHere(s.civic)===who&&walkable(forge.room,p.x,p.z);
};
function clearPins(s:SpeeState,b:Travels){
  if(s.civic)delete s.civic.way;
  delete b.contractPin;delete b.mark;
}
export function motorGuide(s:SpeeState,outbound:boolean){
  const b=s.provinces,q=b?.motors;
  if(!b||!q||!homeGround(s.space)||mountedRun(b)||outbound&&!q.waiting)return false;
  clearPins(s,b);q.guide=outbound?'out':'back';
  return true;
}
export function motorDesk(s:SpeeState,actor:Motorist,revision:number,note?:{message:string;ok:boolean}){
  const b=s.provinces;
  return {actor,mandibles:skimmerProof(b),ledger:b?.motors?.ledger,marks:b?clanMarks(b):0,revision,note};
}
export type MotorDesk=ReturnType<typeof motorDesk>;
const clean=(line:string)=>line.replaceAll(' : ',' · ').replace(/ ; (\p{Ll})/gu,(_,a:string)=>'. '+a.toLocaleUpperCase('fr-FR'));
function commit(s:SpeeState,change:ReturnType<typeof resolveMotor>){
  if(!change.next)return {message:clean(change.message),ok:false};
  const b=travelBook(s);
  b.motors=change.next;
  if(change.next.guide)clearPins(s,b);
  return {message:clean(change.message),ok:true};
}
/** A reservation leaves a single, fully verified run at rest. The
 * physical rider still has to reach the depot and start the motor. */
export function chooseMotor(s:SpeeState,pilot:Motorist,who:string|undefined,action:ShopCommand|'cancel'){
  if(!atDesk(s,who)||pilot.exile)return;
  const b=s.provinces,q=b?.motors,marks=b?clanMarks(b):0;
  if(action==='cancel'){
    const a=q?.ledger.active;
    if(!a||!q.waiting)return;
    const out=commit(s,resolveMotor(s,q,marks,pilot,{type:'return',runId:a.id}));
    return out.ok?{message:'Réservation annulée. La machine reste au dépôt.',ok:true}:out;
  }
  if(!action||!allow.has(action.type))return;
  const out=commit(s,resolveMotor(s,q,marks,pilot,action));
  if(out.ok&&action.type==='start')out.message='Réservation inscrite. Sors des Forges et rejoins le dépôt à pied.';
  return out;
}
export function alcovePlan(s:SpeeState,pilot:Motorist){
  const b=s.provinces,l=b?.motors?.ledger;
  if(!b||!l||s.phase!=='hangar'||!atTrophyWall(s.player))return;
  const marks=clanMarks(b),cost=TROPHY_HALL_REFIT_MARKS,proof=pilot.display;
  return {marks,cost,revision:l.revision,id:proof?.id,slots:mobilityTrophyHallSlots(l),
    why:l.trophyHallRefit?'Deux alcôves ouvertes · Porteur personnel au hangar des Forges.':
      pilot.exile?'Exil en cours.':
      !l.circulationPermit||pilot.rankId==='young-blood'?'Rang Blooded et marque de pilote requis.':
      l.active||l.recoveryDebt?'Remise la machine et règle tout remorquage aux Forges.':
      !proof?'Accroche au mur une prise qui rapporte de l’honneur.':
      marks<cost?'Il manque '+(cost-marks)+' marques.':undefined};
}
export type AlcovePlan=NonNullable<ReturnType<typeof alcovePlan>>;
/** The two extra mounts for originals and the carrier are signed at
 * the actual trophy wall. The forge may only display the requirement. */
export function refitHall(s:SpeeState,pilot:Motorist,id:string,revision:number,cost:number){
  const b=s.provinces,q=b?.motors;
  if(!b||!q||s.phase!=='hangar'||!atTrophyWall(s.player)||pilot.exile||q.ledger.revision!==revision||pilot.display?.id!==id)return;
  return commit(s,resolveMotor(s,q,clanMarks(b),pilot,{type:'refit-trophy-hall',expectedCost:cost,trophyId:id}));
}

function shipOnPad(s:SpeeState){
  const ship=s.space?.exo?.ship;
  if(!ship)return true;
  const up=surfaceFrame(ship).up,k=countryOf(HOME.body)!;
  const p=k.local(up.x*k.radius,up.y*k.radius,up.z*k.radius);
  return p.far<920&&apron(p.x,p.z)<16;
}
const idle=(a:MobilityRun)=>Math.abs(a.course.speed)<6;
const beside=(p:XZ)=>range(p,departure)<3.05;
/** The same rotated footprint as V24. Always evaluate it at the
 * actual hitch, including moving traffic across the upper lane. */
export function hitchPreview(a:MobilityRun){
  const v=a.course;
  if(a.route!=='derelict-haul'||v.cargoDelivered||v.cargoKg||v.checkpoint<1)return;
  const layout=mobilityCourseLayout(a.route);
  if(Math.hypot(v.x-layout.cargo.x,v.y-layout.cargo.y)>88)return;
  const blocked=towRigCollisionV24(v.x,v.y,v.heading,{heading:v.heading,integrity:100},
    layout,serviceTraffic(a));
  return {blocked,heading:v.heading};
}
function cargoAt(a:MobilityRun){
  const v=a.course,post=mobilityCourseLayout(a.route).cargo;
  if(!idle(a)||v.cargoDelivered)return;
  if(v.cargoKg)return parkedAtDepot(v)&&(!a.route||v.checkpoint===3)?'Livrer la charge':undefined;
  if(v.checkpoint>=2&&Math.hypot(v.x-post.x,v.y-post.y)<55&&!hitchPreview(a)?.blocked)return 'Charger '+post.kg+' kg';
}
const pending=new WeakSet<MobilityRun>();
// A third framing is available only as long as there is a second body.
// It is local to this boarding. V always returns to an ordinary chase.
const overhead=new WeakSet<MobilityRun>();
const coupled=(a:MobilityRun)=>!!a.course.towV24&&!!a.course.cargoKg;
export const watchingTow=(a:MobilityRun)=>coupled(a)&&overhead.has(a);
export function cycleConvoyView(s:SpeeState){
  const a=mountedRun(s.provinces);
  if(!a)return;
  if(overhead.delete(a)&&coupled(a))s.third=true;
  else{
    s.third=!s.third;
    if(s.third&&coupled(a))overhead.add(a);
  }
}
export function driveOrder(s:SpeeState,pilot:Motorist,request:DriverOrder){
  const b=s.provinces,q=b?.motors,a=q?.ledger.active,at=homeGround(s.space);
  if(!b||!q||!a||request.runId!==a.id||s.phase!=='space'||!at||s.civic?.inside||b.inside||
    s.survivor?.mask.unit?.operation||s.racing?.run||b.speeder?.mounted)return false;
  if(request.order==='mount'){
    if(!q.waiting||!beside(at)||shipOnPad(s)||pilot.exile||
      (!a.loaned||a.modelId!==SLED)&&pilot.rankId==='young-blood')return false;
    if(a.loaned&&a.modelId===CARRIER&&!pilot.display)return false;
    delete q.waiting;delete q.guide;
    clearPins(s,b);
    place(s,a);s.third=true;
    return true;
  }
  if(q.waiting)return false;
  if(request.order==='lift'){
    if(!cargoAt(a)||pending.has(a)||a.course.tick>=COURSE_MAX_TICKS)return false;
    pending.add(a);return true;
  }
  if(request.order!=='tow'&&request.order!=='finish'||request.order==='finish'&&!parkedAtDepot(a.course))return false;
  const atDepot=parkedAtDepot(a.course);
  if(request.order==='tow'&&(atDepot||!idle(a)))return false;
  const result=commit(s,resolveMotor(s,q,clanMarks(b),pilot,{type:atDepot?'return':'recover',runId:a.id}));
  if(!result.ok)return false;
  const e=s.space!.exo!,k=countryOf(HOME.body)!;
  // Towing only moves the wreck. The rider remains at the breakdown.
  if(atDepot){
    const v=a.course,side=a.modelId===CARRIER?2.45:1.55;
    const foot=padAt({x:v.x-Math.sin(v.heading)*side/M,y:v.y+Math.cos(v.heading)*side/M});
    Object.assign(e,k.point(foot.x,foot.z));
  }
  e.motion=0;e.pitch=-.085;e.floor=HOME.level;
  return true;
}
function place(s:SpeeState,a:MobilityRun,c?:Controls){
  const e=s.space!.exo!,v=a.course,k=countryOf(HOME.body)!,at=padAt(v);
  Object.assign(e,k.point(at.x,at.z));e.floor=HOME.level;
  // Footstep animation uses a bounded speed. The HUD, odometer and
  // transport use the full signed course speed, including boost.
  e.motion=Math.min(24,Math.abs(v.speed)*M);
  const desired=bearing(v.heading);
  e.heading=c?wrap(e.heading+(c.yaw?c.yaw/60:clamp(wrap(desired-e.heading)*.16,-.121,.121))):desired;
  e.pitch=c?clamp(e.pitch+c.pitch/60,-.81,.61):-.071;
}
const axis=(value:number):MobilityInput['steer']=>value<-.2?-1:value>.2?1:0;
const commands=new WeakMap<MobilityRun,MobilityInput>();
/** The chassis is the reference frame. Reversing uses the front ports,
 * braking fires against the current velocity, free drift lights neither. */
export function thrustOf(a:MobilityRun,riding:boolean,input=commands.get(a)){
  const v=a.course,charged=!!v.energy&&!!v.condition;
  const power=Math.min(1,Math.abs(v.speed)/116);
  const on=!!input&&charged&&riding&&v.tick<COURSE_MAX_TICKS;
  const brake=!!(riding&&input?.brake&&power>.004);
  const boosted=on&&!brake&&input.boost&&input.throttle>0&&!v.overheated;
  const force=!on?0:brake?-Math.sign(v.speed)*(.17+.51*power):input.brake?0:
    input.throttle*(.21+.53*power+(boosted?.26:0));
  return {power,brake,boosted,force,turn:on?input.steer:0,hover:riding&&charged};
}
export function driveTick(s:SpeeState,c:Controls){
  const b=s.provinces,a=mountedRun(b);
  if(!b||!a)return false;
  if(a.course.tick>=COURSE_MAX_TICKS)return true;
  const cmd={throttle:axis(c.forward),steer:axis(c.right),brake:!!c.brake,boost:c.sprint,interact:pending.delete(a)};
  const l=b.motors!.ledger;
  if(driveActiveMobility(l,a.id,[cmd])){
    commands.set(a,cmd);
    if(a.course.tick===COURSE_MAX_TICKS)a.course.speed=0;
    l.revision++;
    place(s,a,c);
  }
  return true;
}

/** A rider on the ground sees the reserved chassis even without a
 * waypoint. No sitting through the wall, roof or menu. */
export function depotVisit(s:SpeeState,p:XZ){
  const q=s.provinces?.motors,a=q?.ledger.active;
  if(!a||!q.waiting||s.civic?.inside||s.provinces?.inside||s.provinces?.speeder?.mounted)return;
  const distance=range(p,departure);
  if(distance>12)return;
  const blocked=shipOnPad(s);
  return {runId:a.id,name:deskName(a.modelId),job:mobilityCourseLayout(a.route).name,
    blocked,ready:!blocked&&beside(p),...facing(departure.x-p.x,departure.z-p.z,s.space!.exo!.heading)};
}
const timeLimit=(v:MobilityRun['course'])=>v.tick>=COURSE_MAX_TICKS;
export function driverHud(s:SpeeState,confirm?:{id:number;until:number;parked:boolean}){
  const a=mountedRun(s.provinces);
  if(!a)return;
  const v=a.course,layout=mobilityCourseLayout(a.route),parked=parkedAtDepot(v),passed=mobilityCoursePassed(v);
  const closed=timeLimit(v),done=v.cargoDelivered,load=!done&&!v.cargoKg&&v.checkpoint>=2;
  const gate=layout.checkpoints[v.checkpoint],stop=closed||!v.energy||!v.condition;
  const next=stop?layout.depot:load?layout.cargo:gate??layout.depot;
  const point=padAt(next),p=padAt(v),turn=facing(point.x-p.x,point.z-p.z,s.space!.exo!.heading);
  const loading=!closed&&cargoAt(a)||undefined,preview=hitchPreview(a);
  const action=loading??(passed?'Valider la sortie':undefined);
  const mud=layout.mud;
  const soft=v.x>mud.x&&v.x<mud.x+mud.w&&v.y>mud.y&&v.y<mud.y+mud.h;
  const asking=!passed&&confirm?.id===a.id&&confirm.until>s.time&&confirm.parked===parked;
  const ready=!v.speed||idle(a),broken=v.condition<50||!!v.towV24&&v.towV24.integrity<35;
  const name=next===layout.depot?'Dépôt':load?'Quai · '+layout.cargo.kg+' kg':'Balise '+(v.checkpoint+1);
  const wait=a.route==='derelict-haul'&&!!v.cargoKg&&!priorityReady(a);
  const hint=passed?'Arrivée validée · Remise au dépôt':closed?'Limite de 20 minutes atteinte':
    !v.condition?'Panne de structure':!v.energy?'Réserve épuisée':v.hitCooldown>.32?'Impact · Ralentis':
    wait?'Feu orange · Laisse passer le convoi':
    broken?'Seuil de sécurité dépassé · Reviens au dépôt':v.overheated?'Surchauffe · Laisse refroidir le noyau':
    preview?.blocked&&turn.distance<55*M?'Attelage bloqué · Pivote au quai':
    loading?loading+' à l’arrêt':v.cargoKg&&v.towV24&&v.checkpoint===2&&v.x<260?'Suis les traits · Vire au large':
    load&&turn.distance<55*M?'Freine au quai':
    !gate&&turn.distance<=50*M?(parked?'Attends la validation':'Immobilise-toi au dépôt'):
    soft?(a.route==='dunes-crossing'?'Sable porteur':'Sol meuble · Perte d’adhérence'):name+' · '+Math.ceil(turn.distance)+' m';
  return {id:a.id,name:deskName(a.modelId),job:layout.name,route:a.route,course:v,wide:watchingTow(a),towing:coupled(a),
    target:{...turn,name,point:next},action,wait,preview,loading,parked,passed,ready,asking,hint,fee:mobilityRecoveryFee(a),
    pace:v.speed*M,distance:v.distance*M,remaining:Math.ceil((COURSE_MAX_TICKS-v.tick)/60)};
}
export type DriverInfo=NonNullable<ReturnType<typeof driverHud>>;
