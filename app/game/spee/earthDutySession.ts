import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {
  earthFieldHuntPending,earthFieldVisorModes,type EarthFieldMode,type EarthFieldContract,type EarthFieldView,
} from '../systems/earthFieldContracts';
import {ARGOS_TICK_SECONDS} from '../systems/earthArgosEscape';
import {dutyInterval,dutyInField,dutyRoute,dutySite,emptyDuty,initialDuty,readDuty,writeDuty,
  type DutyCommand,type EarthDuty} from './earthLedger';
import {validDossier,type Dossier} from './earthOrders';
import {timed} from './earthTempo';
import {fieldOptions,roomOptions,type FieldOption} from './earthGestures';
import {facility,otherRooms,passable} from './earthPath';
import {jammer,late,openChallenge} from './earthContact';
import {marshOf,localDepth,waterline,type Marsh} from './earthShallows';
import {equipment,fieldClearance} from './earthScenery';
import {GroundSearch} from './earthRecon';
import {atCell,crossedEdge,dutyPoint,groundChart,localDuty,type Chart} from './earthTraverse';
import {inverseGeo} from './planetGeodesy';
import {surfaceHeight} from './planetSurface';
import type {PlanetFlight,FlightControls} from './planetFlight';
import type {Register} from './earthRegister';

type Slot={earthDuty?:EarthDuty};
type RegistryOrder=Extract<DutyCommand,{kind:'begin'|'era'}>|{kind:'withdraw'}|{kind:'recover'};
const known=(d:Dossier|undefined,next:Dossier|undefined)=>{
  if(!next||!validDossier(next))return d;
  if(!d)return next;
  return d.records.every((v,i)=>next.records[i]?.order===v.order)?next:d;
};
export const surveyProof=(s:Slot,r:Register)=>known(s.earthDuty?.proof,r.dossier)??emptyDuty().proof;

/** Never count train passengers, suspended cargo, the floor of a tunnel
 * or a camera looking down on a waypoint as a hunter on the trail. */
const grounded=(s:PlanetFlight)=>s.onFoot&&!s.recall&&!s.auto&&!s.operation&&!s.deck&&
  Math.abs(s.altitude-surfaceHeight(s.lat,s.lon))<.55;
const exact=(s:PlanetFlight,g:Chart,v:EarthFieldView)=>grounded(s)&&atCell(localDuty(g,s),v);

export class EarthDutySession{
  private loaded?:EarthDuty;
  private search?:GroundSearch;
  private layout?:{key:string;marsh?:Marsh;decor:NonNullable<FlightControls['decor']>};
  private rec=initialDuty();
  private changed=false;
  private alert='';
  private until=0;
  private signal='';
  private response?:{kind:string;at:number};
  private crouch=0;
  private guard=0;

  bind(slot:Slot){
    if(this.loaded!==slot.earthDuty){
      this.loaded=slot.earthDuty;
      this.rec=readDuty(this.loaded)??initialDuty();
      this.search=undefined;this.changed=false;this.alert=this.signal='';this.response=undefined;this.guard=this.crouch=0;
    }
    return this.rec;
  }
  get active(){return dutySite(this.rec);}
  get record(){return this.rec;}
  get pending(){return this.changed;}
  take(){
    const report={changed:this.changed,signal:this.signal,alert:this.alert};
    this.changed=false;this.signal='';
    return report;
  }
  private say(s:PlanetFlight,text:string,seconds=3){
    this.alert=text;this.until=s.time+seconds;
  }

  private append(slot:Slot,c:DutyCommand,d=slot.earthDuty){
    if(!d)return false;
    const was=this.active;
    const entry=writeDuty(d,this.rec,c);
    if(!entry)return false;
    slot.earthDuty=this.loaded=entry.book;
    this.rec=entry.record;
    if(was!==this.active)this.search=undefined;
    this.changed=true;
    return true;
  }
  plan(slot:Slot,r:Register,c:RegistryOrder){
    this.bind(slot);
    if(c.kind==='withdraw'){
      if(!this.active||this.rec.field.argos.operation)return false;
      return this.append(slot,{kind:'withdraw'});
    }
    if(this.active||r.trip)return false;
    const d={...(slot.earthDuty??emptyDuty()),proof:structuredClone(surveyProof(slot,r))};
    const ok=this.append(slot,c.kind==='recover'?{kind:'argos',action:{kind:'recover'}}:c,d);
    if(ok)this.alert=this.signal='';
    return ok;
  }

  private apply(slot:Slot,s:PlanetFlight,act:DutyCommand){
    const id=this.active,was=this.rec.field.active?.view.hunt;
    if(!this.append(slot,act))return false;
    const {field}=this.rec;
    const v=field.active?.view,h=v?.hunt;
    if(act.kind==='hunt-act')this.response={kind:act.action,at:s.time};
    if(act.kind==='mode')s.thermal=act.mode==='thermal';
    this.enforce(s);
    if(act.kind==='arrive'){
      s.fast=0;
      if(s.thermal&&this.active&&earthFieldVisorModes(dutyRoute(this.active)!).includes('thermal'))
        this.append(slot,{kind:'mode',mode:'thermal'});
    }
    if(act.kind==='seal'){this.say(s,'Relevé en main · Remontez à bord pour le déposer.',5);this.signal='seal';}
    else if(act.kind==='extract'){
      this.say(s,'Débrief archivé · '+id,5);
      this.signal='archive';
    }else if(field.argos.operation)this.say(s,field.argos.operation.lastEvent);
    else if(!this.active){
      const rescue=act.kind==='argos'&&field.argos.report;
      this.say(s,rescue?(rescue.outcome==='rescued'?'Le clan a rejoint la cellule.':'Base quittée.')+' Dette d’honneur · '+rescue.honorLoss:
        field.last?.view.lastEvent??'Sortie terminée.',5);this.signal='return';
    }else if(was&&h&&h.playerHealth<was.playerHealth)this.signal='wound';
    else if(was&&h&&h.targetHealth<was.targetHealth)this.signal='strike';
    else if(h&&!was)this.signal='threat';
    else if(act.kind==='interact'||act.kind==='scan-target')this.signal='scan';
    if(v?.lastEvent&&act.kind!=='seal'&&act.kind!=='arrive')this.say(s,v.lastEvent,2.4);
    return true;
  }

  posture(s:PlanetFlight,dt:number){
    if(!this.active||!s.onFoot||!this.rec.arrived||this.rec.sealed){
      this.crouch=this.guard=0;this.response=undefined;
      return;
    }
    const a=this.rec.field.active,op=this.rec.field.argos.operation;
    const bound=op?.kind==='escape'&&!op.freed;
    const combat=!!a&&earthFieldHuntPending(a.view);
    const low=!!a?.view.crouched||!!op?.covered||bound;
    const eased=1-Math.exp(-Math.max(0,dt)*13);
    this.guard+=(Number(combat)-this.guard)*eased;
    this.crouch+=(Number(low)-this.crouch)*eased;
    const t=this.response?(s.time-this.response.at)/.46:1;
    return {guard:this.guard,low:this.crouch,bound,action:t<1?this.response?.kind:undefined,
      beat:t<0||t>=1?0:Math.sin(Math.PI*Math.sqrt(t))};
  }
  controls(s:PlanetFlight,input:FlightControls){
    if(!s.onFoot||!this.rec.arrived||this.rec.sealed)return input;
    const op=this.rec.field.argos.operation;
    if(op?.kind==='escape'&&!op.freed)
      return {...input,forward:0,right:0,lift:0,sprint:false};
    const site=this.ground();
    if(!site)return input;
    const key=[site.c.id,this.loaded?.anchor,op?.kind,this.rec.argosAt?.x,this.rec.argosAt?.lane].join('/');
    if(this.layout?.key!==key){
      const sites=equipment(site,this.rec);
      this.layout={key,marsh:marshOf(site),decor:p=>fieldClearance(sites,p)};
    }
    const {decor,marsh}=this.layout;
    const crouched=!!this.rec.field.active?.view.crouched;
    if(!marsh&&!crouched)return {...input,decor};
    const depth=marsh&&s.onFoot?localDepth(marsh,s,waterline(marsh,site)):0;
    const pace=(crouched?.54:1)*(1-depth*.61);
    return {...input,decor,forward:input.forward*pace,right:input.right*pace,sprint:input.sprint&&!crouched};
  }
  get captive(){return !!this.rec.field.argos.operation;}
  get impounded(){
    const a=this.rec.field.argos.operation;
    return a?.kind==='escape'&&!a.gear.includes('mask');
  }
  private enforce(s:PlanetFlight){
    if(!this.rec.arrived||!s.onFoot)return;
    if(this.impounded)s.mask=s.cloak=s.thermal=false;
    if(this.challenging||this.captive)s.cloak=false;
  }
  get engaged(){return this.rec.arrived&&!this.rec.sealed&&!!this.active;}
  get challenging(){
    const a=this.rec.field.active;
    if(!a)return false;
    const c=dutyRoute(a.contractId)!;
    return jammer(c,a.view)||earthFieldHuntPending(a.view)&&openChallenge(c);
  }
  ground(){
    const id=this.active;
    if(!id||!this.loaded)return;
    const f=dutyInField(this.rec),c=f?.c??dutyRoute(id)!;
    return {c,v:f?.v,g:groundChart(c,this.loaded.anchor),seconds:this.loaded.seconds,op:this.rec.field.argos.operation};
  }

  /** UI options are regenerated at the moment of input. A button from a
   * previous reading cannot issue a different choice under the same index. */
  options(s:PlanetFlight):FieldOption[]{
    if(!this.engaged||!grounded(s))return [];
    const site=this.ground();
    if(!site)return [];
    const {c,v,g,op,seconds}=site;
    if(op)return inverseGeo(s,facility(g,this.rec,op.room)).metres<=2.4?roomOptions(this.rec.field.argos,op):[];
    if(!v)return [];
    return fieldOptions(this.rec,c,v,g,s,seconds,atCell(localDuty(g,s),v));
  }
  use(slot:Slot,s:PlanetFlight,selection:number|DutyCommand){
    this.bind(slot);
    const options=this.options(s);
    const o=typeof selection==='number'?options[selection]:options.find(b=>JSON.stringify(b.order)===JSON.stringify(selection));
    if(!o)return false;
    if(o.block){this.say(s,o.block);return false;}
    const field=this.rec.field.active;
    if(o.order.kind==='interact'&&field&&s.cloak){
      const c=dutyRoute(field.contractId)!;
      if(openChallenge(c)&&field.view.completed.length===c.goals.length-1){
        this.say(s,'Défi à découvert · Coupez le camouflage.');return false;
      }
    }
    return this.apply(slot,s,o.order);
  }

  private optics(slot:Slot,s:PlanetFlight,c:EarthFieldContract,v:EarthFieldView){
    if(c.pack||earthFieldHuntPending(v))return;
    const modes=earthFieldVisorModes(c);
    let next:EarthFieldMode=v.mode;
    if(!s.mask||!s.charge)next='normal';
    else if(s.thermal&&modes.includes('thermal'))next='thermal';
    else if(!s.thermal&&v.mode==='thermal')next='normal';
    else if(s.thermal)next='normal';
    if(next!==v.mode)this.apply(slot,s,{kind:'mode',mode:next});
    if(!modes.includes('thermal'))s.thermal=false;
  }
  private arrival(slot:Slot,s:PlanetFlight,c:EarthFieldContract,g:Chart,hull?:FlagshipHullSpec){
    const d=slot.earthDuty!;
    if(s.agl>3000||inverseGeo(s,g.pad).metres>2600)return;
    const plan=this.search??=new GroundSearch(c,d.anchor);
    const anchor=plan.step(hull);
    if(anchor===null)return;
    if(anchor!==d.anchor){
      if(s.target&&!s.onFoot&&inverseGeo(s.target,g.pad).metres<.1){
        s.target=groundChart(c,anchor).pad;
      }
      this.changed=true;d.anchor=anchor;
      return;
    }
    if(!grounded(s))return;
    const op=this.rec.field.argos.operation;
    const point=op?facility(g,this.rec,op.room):dutyPoint(g,c.start);
    if(inverseGeo(s,point).metres<2.35)this.apply(slot,s,{kind:'arrive'});
  }

  step(slot:Slot,s:PlanetFlight,wasOnFoot:boolean,dt:number,hull?:FlagshipHullSpec){
    this.bind(slot);
    const here=this.ground(),d=slot.earthDuty;
    if(!here||!d)return;
    const {c,v,g,op}=here;
    if(!this.rec.arrived){this.arrival(slot,s,c,g,hull);return;}
    if(this.rec.sealed){
      if(wasOnFoot&&!s.onFoot&&!s.drop&&inverseGeo(s,g.pad).metres<=4500)this.apply(slot,s,{kind:'extract'});
      return;
    }
    this.enforce(s);
    const tick=Math.max(0,Math.min(.25,dt));
    if(op){
      if(op.kind==='escape'){
        if(d.seconds+tick>=ARGOS_TICK_SECONDS){
          const rest=d.seconds+tick-ARGOS_TICK_SECONDS;
          if(this.apply(slot,s,{kind:'argos',action:{kind:'tick'}})&&this.active)slot.earthDuty!.seconds=rest;
        }else d.seconds+=tick;
      }
      if(!grounded(s)||!this.captive)return;
      for(const to of otherRooms(g,this.rec,op))if(inverseGeo(s,to.at).metres<=2.2){
        this.apply(slot,s,{kind:'argos',action:{kind:'move',room:to.room}});break;
      }
      return;
    }
    if(!v)return;
    const duel=earthFieldHuntPending(v);
    if(!s.onFoot){
      if(wasOnFoot&&duel)this.apply(slot,s,{kind:'withdraw'});
      return;
    }
    if(!duel&&grounded(s)){
      this.optics(slot,s,c,v);
      const dir=crossedEdge(localDuty(g,s),v);
      if(dir&&passable(c,v,v,dir)&&this.apply(slot,s,{kind:'move',direction:dir}))return;
    }
    const limit=timed(c,v);
    if(!limit)return;
    const book=slot.earthDuty!;
    if(book.seconds+tick<limit){book.seconds+=tick;return;}
    const rest=book.seconds+tick-limit;
    const act:DutyCommand=v.hunt?.phase==='duel'?{kind:'hunt-act',action:late(v.hunt)}:{kind:'wait'};
    if(this.apply(slot,s,act)&&!this.captive&&rest<dutyInterval(this.rec))slot.earthDuty!.seconds=rest;
  }

  reading(s:PlanetFlight){
    const site=this.ground();
    if(!site)return;
    const {c,v,g,op}=site;
    const near=!!v&&exact(s,g,v);
    const {arrived,sealed}=this.rec;
    const search=!arrived&&this.search;
    const lock=search&&!search.clear?search.exhausted?'Aucune piste dégagée · Repli disponible au registre.':'Vérification du terrain…':'';
    const rooms=op?{origin:facility(g,this.rec,op.room),links:otherRooms(g,this.rec,op)}:undefined;
    return {...site,arrived,sealed,near,lock,rooms,options:this.options(s),interval:v?timed(c,v):0,
      indice:this.rec.field.indice,alert:s.time<this.until?this.alert:''};
  }
}
