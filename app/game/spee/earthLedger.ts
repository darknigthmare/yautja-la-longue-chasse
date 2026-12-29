/** Expedition register for the Earth field contracts. Only deterministic orders
 * cross the save boundary. An imported archive cannot grant itself trophies,
 * a different edition of the hunt rules, an exit or an ARGOS recovery. */
import {
  EARTH_FIELD_ROUTES,advanceEarthFieldJournal,createEarthFieldJournal,earthFieldAdmissionBlocker,earthFieldContract,
  earthFieldProgressBlocker,stampEarthFieldHuntRules,type EarthFieldAdmission,type EarthFieldJournal,type EarthFieldOrder,
} from '../systems/earthFieldJournal';
import {
  earthFieldCanExtract,earthFieldGoal,readEarthFieldCommand,type EarthFieldCommand,type EarthFieldContract,
  type EarthFieldGoal,type EarthFieldPoint,type EarthFieldView,
} from '../systems/earthFieldContracts';
import {earthPackAtHome,earthPackRecall} from '../systems/earthPackOuting';
import {
  ARGOS_TICK_SECONDS,EARTH_ARGOS_CONTRACT_ID,readEarthArgosAction,type EarthArgosAction,
} from '../systems/earthArgosEscape';
import {earthFieldHuntTrophies} from '../systems/earthFieldHunts';
import {isEarthGiftSource,isEarthWarriorGift,type EarthWarriorGiftId} from '../systems/earthWarriorGifts';
import {beginPride,pride,prideId,prideChart,prideReading,walkPride} from './deltaPride';
import {timed} from './earthTempo';
import {trials,qualifications,validDossier,type Dossier} from './earthOrders';

export const terrestrialRoutes=[pride,...EARTH_FIELD_ROUTES];
export const dutyRoute=(id:string)=>id===prideId?pride:earthFieldContract(id,true);
type Era=EarthFieldAdmission['era'];
export type EarthDuty={
  proof:Dossier;
  orders:string[];
  /** A chart candidate, never a point that can take the walker anywhere. */
  anchor:number;
  seconds:number;
};
export type DutyRecord={
  field:EarthFieldJournal;
  era:Era;
  lion?:ReturnType<typeof beginPride>;
  /** A field exit has been reached. The actual debrief waits for boarding. */
  sealed:boolean;
  arrived:boolean;
  /** Derived from the visit where the hunter fell, independently of later visits. */
  argosAt?:EarthFieldPoint;
};
export type DutyCommand=EarthFieldCommand
  | {kind:'begin';id:string;window?:'dusk'|'night'}
  | {kind:'era';era:'E3'|'E4'}
  | {kind:'gift';gift:EarthWarriorGiftId}
  | {kind:'argos';action:EarthArgosAction}
  | {kind:'seal'}|{kind:'arrive'};

export const emptyDuty=():EarthDuty=>({proof:{records:[],peak:0,faults:0},orders:[],anchor:0,seconds:0});
export const initialDuty=():DutyRecord=>({field:createEarthFieldJournal(),era:'E1',sealed:false,arrived:false});
export function dutySite(r:DutyRecord){
  if(r.field.argos.operation)return EARTH_ARGOS_CONTRACT_ID;
  if(r.lion?.stage==='survey')return prideId;
  return r.field.active?.contractId;
}
export function dutyInField(r:DutyRecord){
  if(r.lion?.stage==='survey')return {c:prideChart(r.lion),v:prideReading(r.lion)};
  const a=r.field.active;
  return a?{c:dutyRoute(a.contractId)!,v:a.view}:null;
}
export function dutyGoal(c:EarthFieldContract,v:EarthFieldView):EarthFieldGoal|null{
  if(c.id===prideId){
    const missing=c.goals.filter(g=>!v.completed.includes(g.id));
    return missing.find(g=>g.at.x===v.x&&g.at.lane===v.lane)??missing[0]??null;
  }
  return earthFieldGoal(c,v);
}
export function dutyTrophies(r:DutyRecord){
  const found=earthFieldHuntTrophies(r.field.archives),id='T-NY-SKINNER',hunt=dutyRoute(id)?.hunt;
  if(hunt?.trophy&&r.field.archives[id]?.hunt?.phase==='secured'&&!found.some(x=>x.id===id))
    found.push({id,sourceId:hunt.sourceId,region:'New York',target:hunt.target,title:hunt.trophy});
  return found;
}

export function dutyRights(proof:Dossier){
  const surveys=proof.records.map(p=>p.order);
  const level=trials.filter(id=>surveys.includes(id)).length;
  return {surveys,level,label:qualifications[level],rank:(['blooded','adjutant','elite','elder'] as const)[level]};
}
type Rights=ReturnType<typeof dutyRights>;
export function dutyEraBlock(r:DutyRecord,q:Rights,era:'E3'|'E4'){
  if(dutySite(r))return 'Terminez la sortie en cours.';
  if(era!==(r.era==='E1'?'E3':r.era==='E3'?'E4':null))return 'Ellipse indisponible.';
  const i=era==='E3'?1:2;
  return q.level>i?'':'Épreuve de reconnaissance requise · '+trials[i];
}
export function dutyLock(r:DutyRecord,q:Rights,c:EarthFieldContract){
  if(r.lion?.stage==='survey')return 'Une autre sortie est déjà engagée.';
  if(c.id===prideId&&r.lion?.stage==='complete')return 'La troupe a été observée.';
  const rank=earthFieldAdmissionBlocker(c,{rank:q.rank,era:r.era});
  if(rank)return rank;
  // Only the three survey-only departures belong to the separate reconnaissance
  // register. Exercise 04A, for instance, can never stand in for sparing Carver.
  const prior=q.surveys.filter(id=>['T-CT-01A','T-CT-02A','T-CT-03A'].includes(id));
  if(r.lion?.stage==='complete')prior.push(prideId);
  return earthFieldProgressBlocker(r.field,c,prior);
}

/** Short, stable mnemonics keep a full set of routes in the existing save.
 * No translated labels, array offsets or client-supplied admission flags. */
const motion={left:'L',right:'R',up:'N',down:'S'} as const;
function token(c:DutyCommand,v?:EarthFieldView):string{
  switch(c.kind){
    case 'move':return motion[c.direction];
    case 'begin':return '+'+c.id+(c.window?'.'+c.window:'');
    case 'era':return c.era;
    case 'mode':return 'm.'+c.mode;
    case 'interact':return c.choice===undefined?'i':v?.pack&&c.choice===earthPackRecall(v)?'p!':'i.'+c.choice;
    case 'dissolve':return 'd.'+c.residue;
    case 'hunt-act':return 'h.'+c.action;
    case 'pack-order':return 'p.'+c.order;
    case 'gift':return 'g.'+c.gift;
    case 'argos':{
      const a=c.action;
      return 'a.'+a.kind+(a.kind==='move'?'.'+a.room:a.kind==='locker'?'.'+a.locker:a.kind==='free'?'.'+a.captive:'');
    }
    default:return c.kind;
  }
}
function order(key:string,v?:EarthFieldView):DutyCommand|null{
  if(key==='E3'||key==='E4')return {kind:'era',era:key};
  if(key==='seal'||key==='arrive')return {kind:key};
  const [k,s,arg]=key.split('.');
  if(k.startsWith('+'))return !s?{kind:'begin',id:k.slice(1)}:
    s==='dusk'||s==='night'?{kind:'begin',id:k.slice(1),window:s}:null;
  if(k==='g')return isEarthWarriorGift(s)?{kind:'gift',gift:s}:null;
  if(k==='a'){
    const action=readEarthArgosAction({kind:s,room:arg,locker:arg,captive:arg});
    return action?{kind:'argos',action}:null;
  }
  if(key==='p!'){
    const choice=v&&earthPackRecall(v);
    return choice?{kind:'interact',choice}:null;
  }
  if(key==='L'||key==='R'||key==='N'||key==='S')
    return {kind:'move',direction:key==='L'?'left':key==='R'?'right':key==='N'?'up':'down'};
  return readEarthFieldCommand(k==='m'?{kind:'mode',mode:s}:k==='i'?{kind:'interact',choice:s}:
    k==='d'?{kind:'dissolve',residue:s}:k==='h'?{kind:'hunt-act',action:s}:k==='p'?{kind:'pack-order',order:s}:{kind:k});
}

function advance(r:DutyRecord,q:Rights,c:DutyCommand):DutyRecord|null{
  const {field,era,lion,sealed}=r;
  if(sealed&&c.kind!=='extract'&&c.kind!=='withdraw'||c.kind==='extract'&&!sealed)return null;
  if(c.kind==='era')return dutyEraBlock(r,q,c.era)?null:{...r,era:c.era};
  if(c.kind==='arrive')return dutySite(r)&&!r.arrived?{...r,arrived:true}:null;
  if(!r.arrived&&c.kind!=='begin'&&c.kind!=='withdraw'&&!(c.kind==='argos'&&c.action.kind==='recover'))return null;
  if(c.kind==='seal'){
    const a=dutyInField(r);
    return a&&(a.v.pack?earthPackAtHome(a.v):earthFieldCanExtract(a.c,a.v))?{...r,sealed:true}:null;
  }
  let o:EarthFieldOrder;
  if(c.kind==='begin'){
    const target=dutyRoute(c.id);
    if(!target||dutyLock(r,q,target))return null;
    if(c.id===prideId)return c.window?{...r,lion:beginPride(c.window)}:null;
    if(c.window)return null;
    o=stampEarthFieldHuntRules({kind:'field-prepare',contractId:c.id,
      ...(c.id===EARTH_ARGOS_CONTRACT_ID?{argosDuel:true as const,argosCapture:true as const}:{}),
      ...(isEarthGiftSource(c.id)?{departureEra:era}:{})});
  }else if(lion?.stage==='survey'){
    if(c.kind==='gift'||c.kind==='argos')return null;
    if(c.kind==='withdraw')return {...r,field,era,lion:undefined,sealed:false,arrived:false};
    const next=walkPride(lion,c);
    return next?{...r,lion:next,sealed:false,arrived:next.stage==='survey'}:null;
  }else if(c.kind==='gift')o={kind:'field-gift',gift:c.gift};
  else if(c.kind==='argos')o={kind:'field-argos',action:c.action};
  else{
    // Do not admit old unrecorded choices on a new expedition.
    if(c.kind==='interact'&&c.choice===undefined&&field.active){
      const f=field.active;
      if(earthFieldGoal(dutyRoute(f.contractId)!,f.view)?.choices)return null;
    }
    o={kind:'field-act',command:c};
  }
  const next=advanceEarthFieldJournal(field,o,c.kind==='begin'&&lion?.stage==='complete'?[...q.surveys,prideId]:q.surveys);
  if(!next)return null;
  const entry={...r,field:next,sealed:false,arrived:r.arrived&&!!(next.active||next.argos.operation)};
  if(!field.argos.operation&&next.argos.operation?.kind==='escape'){
    const {x,lane}=next.last!.view;
    entry.argosAt={x,lane};
  }
  return entry;
}

export const maxEarthOrders=24576;
export const maxGroundAnchors=1024;
const maxInk=140000;
export function dutyInterval(r:DutyRecord){
  if(!r.arrived||r.sealed)return 0;
  if(r.field.argos.operation?.kind==='escape')return ARGOS_TICK_SECONDS;
  const a=r.field.active;
  return a?timed(dutyRoute(a.contractId)!,a.view):0;
}

// Keep one private replay for consecutive autosaves. These strings are copied
// and compared in full, even if a slot was edited in place. No call to readDuty
// or live session ever sees (and thus can mutate) the validation state.
type Prefix={orders:string[];surveys:string[];record:DutyRecord;ink:number};
let prefix:Prefix|undefined;
const begins=(a:string[],b:string[])=>a.length>=b.length&&b.every((s,i)=>a[i]===s);
function replay(d:EarthDuty,validate=false):DutyRecord|null{
  if(!d||Object.keys(d).length!==4||!Array.isArray(d.orders)||d.orders.length>maxEarthOrders||
    !Number.isInteger(d.anchor)||d.anchor<0||d.anchor>=maxGroundAnchors||
    !Number.isFinite(d.seconds)||d.seconds<0||d.seconds>=15||!validDossier(d.proof))return null;
  const rights=dutyRights(d.proof);
  const last=validate&&prefix&&prefix.surveys.length===rights.surveys.length&&
    begins(rights.surveys,prefix.surveys)&&begins(d.orders,prefix.orders)?prefix:undefined;
  const start=last?.orders.length??0;
  let r=last?.record??initialDuty(),ink=last?.ink??0;
  for(let i=start;i<d.orders.length;i++){
    const key=d.orders[i];
    if(typeof key!=='string'||key.length>76||(ink+=key.length)>maxInk)return null;
    const v=r.field.active?.view;
    const c=order(key,v);
    if(!c||token(c,v)!==key)return null;
    const next=advance(r,rights,c);
    if(!next)return null;
    r=next;
  }
  if(!dutySite(r)&&d.anchor||d.seconds&&d.seconds>=dutyInterval(r))return null;
  if(validate&&(!last||start!==d.orders.length))prefix={orders:d.orders.slice(),surveys:rights.surveys,record:r,ink};
  return r;
}

export function validDuty(d:EarthDuty){
  try{return !!replay(d,true);}catch{return false;}
}

export function readDuty(d?:EarthDuty){
  try{return d===undefined?initialDuty():replay(d);}catch{return null;}
}

/** Immutable order list. The runtime keeps the reduced view beside it, never
 * inside it. Untrusted saves must still pass validDuty or readDuty. */
export function writeDuty(d:EarthDuty,r:DutyRecord,c:DutyCommand){
  const key=token(c,r.field.active?.view);
  const a=order(key,r.field.active?.view);
  if(!a||token(a,r.field.active?.view)!==key)return null;
  const next=advance(r,dutyRights(d.proof),a);
  if(!next)return null;
  const active=dutySite(next),orders=[...d.orders,key];
  if(orders.length>maxEarthOrders||orders.length>1200&&orders.reduce((sum,k)=>sum+k.length,0)>maxInk)return null;
  // A visor toggle or a dialogue click must never refill the time to react.
  const sameTurn=next.arrived&&!next.sealed&&r.arrived&&next.field.active?.view.turn===r.field.active?.view.turn;
  const seconds=d.seconds&&sameTurn&&(!r.field.argos.operation||c.kind!=='argos'||c.action.kind!=='tick')&&
    d.seconds<dutyInterval(next)?d.seconds:0;
  const book={...d,orders,anchor:active&&dutySite(r)?d.anchor:0,seconds};
  return {book,record:next};
}
