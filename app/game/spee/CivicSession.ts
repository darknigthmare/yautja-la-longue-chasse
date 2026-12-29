import {
  atDesk,depotVisit,driverHud,motorGuide,driveOrder,motorDesk,chooseMotor,
  type MotorDesk,type WorkshopOrder,type DriverOrder,
} from './convoy';
import {mountedRun,type Motorist} from './motorLedger';
import {commissionList,hasOffers,pinCommission,signContract,type CommissionList,type CommissionOrder} from './civicContracts';
import {RegionalSession,type RegionOrder} from './RegionalSession';
import {cockpit,operateMachine,type Cockpit} from './marshPassage';
import {homeGround,travelBook} from './regionalTravels';
import {postAt,type Vitals} from './regionalSurvey';
import {atTable,cup,warmth,hospitalityRecords,pour,tableFor,tableAt,type CupRequest,type TableTalk} from './civicHospitality';
import type {SpeeState} from './simulation';
import {METRE,byDoor,doorHere,cityDoors} from './civicDoors';
import {blankCivic,civicRecord,enterRoom,leaveRoom,directions,facing,focusRoom,type Witness} from './civicWalk';
import {contact,pointHere,pointName,lead,investigation,type Audience,type ProofContext,type ServicePoint} from './civicInquiry';

export type ChamberOrder={do:'garage';request:WorkshopOrder}|{do:'convoy';request:DriverOrder}|{do:'contracts';request:CommissionOrder}|{do:'speeder';cargo:boolean}|{do:'region';request:RegionOrder}|{do:'cup';request:CupRequest}|{do:'guide'|'close'|'view'|'act'}|{do:'way';id:string}|{do:'witness';choice:Witness}|{do:'service';point:ServicePoint};
export type Street=NonNullable<ReturnType<typeof directions>>&{depot?:ReturnType<typeof depotVisit>;machine?:Cockpit;road?:ReturnType<RegionalSession['directions']>};
function floorNotes(s:SpeeState){
  const b=s.civic,p=b?.inside;
  if(!p||!b)return;
  const door=byDoor.get(p.room)!,r=door.room,at=focusRoom(p),goal=lead(b)?.id;
  const x=p.x/METRE,z=p.z/METRE;
  const zone=r.zones?.find(q=>x>=q.x&&x<=q.x+q.width&&z>=q.y&&z<=q.y+q.depth);
  const table=tableFor(r);
  const items=[...r.points.map(v=>({id:v.pointId,x:v.x,z:v.y,label:pointName(v.pointId),
    goal:v.pointId===goal,active:at?.kind==='point'&&at.pointId===v.pointId})),
    ...(table?[{id:'table',x:table.x,z:table.y,label:table.label,goal:false,active:!at&&!!tableAt(p)}]:[]),
    {id:'exit',x:r.exit.x,z:r.exit.y,label:'Sortie',goal:false,active:at?.kind==='exit'}]
    .map(v=>({...v,...facing(v.x*METRE-p.x,v.z*METRE-p.z,p.yaw)}));
  const nearest=items.find(n=>n.active);
  return {door,x,z,zone:zone?.label,at:nearest,items,heading:p.yaw};
}
function atlas(s:SpeeState){
  const a=homeGround(s.space);
  if(!a)return;
  const b=s.civic??blankCivic();
  return {at:a,heading:s.space!.exo!.heading,visited:b.rooms.length,known:b.greetings.length,way:b.way,
    report:investigation(b),hospitality:hospitalityRecords(b),streets:cityDoors.map(d=>({...d,seen:b.rooms.includes(d.id),
      distance:Math.hypot(d.x-a.x,d.z-a.z),people:d.room.points.map(p=>pointName(p.pointId))})).sort((a,b)=>a.distance-b.distance)};
}
export type Atlas=NonNullable<ReturnType<typeof atlas>>;
export type ChamberInfo=NonNullable<ReturnType<CivicSession['read']>>;

/** Menus, the camera and dialogue are transient. Rooms, testimony, choices
 * and the physical position belong only to the current expedition. */
export class CivicSession{
  readonly region=new RegionalSession();
  third=false;
  speech?:Audience;
  meal?:TableTalk;
  private carry=0;
  map?:Atlas;
  commissions?:CommissionList;
  garage?:MotorDesk;
  stopDrive?:{id:number;parked:boolean;until:number};
  private ledgerId=0;
  get stopped(){return this.region.stopped||!!this.map||!!this.speech||!!this.meal;}
  close(){this.region.close();this.garage=undefined;this.stopDrive=undefined;this.commissions=undefined;this.speech=this.map=this.meal=undefined;this.carry=0;}
  /** Keep a reserved portion even when saving in the middle of the pour. */
  recover(s:SpeeState,rank:ProofContext){
    if(!this.stopped&&s.civic?.meal?.state.pending)this.meal=atTable(s,rank);
  }
  serving(s:SpeeState,rank:ProofContext,seconds:number){
    if(!this.meal||!s.civic?.meal?.state.pending||!(seconds>0))return false;
    const time=this.carry+Math.min(.25,seconds)*1000,ms=Math.floor(time);
    this.carry=time-ms;if(!ms)return false;
    const out=pour(s,rank,ms);
    if(!out)return false;
    this.meal=atTable(s,rank,out.message);
    return out.done;
  }
  reset(){this.close();this.region.reset();this.third=false;}
  read(s:SpeeState){
    const p=s.phase==='space'&&homeGround(s.space);
    if(!p)return;
    const q=s.provinces?.motors;
    const reserve=q&&(!q.ledger.active||q.waiting)?{waiting:q.waiting,guide:q.guide}:undefined;
    const street:Street={depot:depotVisit(s,p),...directions(s,p)!,road:this.region.directions(s,p),machine:cockpit(s.provinces,p)};
    return {driver:driverHud(s,this.stopDrive),reserve,garage:this.garage,commissions:this.commissions,district:this.region.read(s,p),third:this.third,street,glow:warmth(s,false),hall:floorNotes(s),speech:this.speech,map:this.map,meal:this.meal};
  }
  enter(s:SpeeState){
    const d=doorHere(s.space);
    if(this.stopped||s.survivor?.mask.unit?.operation||!d||!enterRoom(s,d.id))return false;
    if(d.id==='deep-forge'&&s.provinces?.motors?.guide==='back')delete s.provinces.motors.guide;
    this.reset();return true;
  }
  order(s:SpeeState,a:ChamberOrder,context:ProofContext,vitals?:Vitals,pilot?:Motorist):boolean|ServicePoint{
    const pos=s.phase==='space'&&homeGround(s.space);
    if(!pos)return false;
    const b=s.civic,p=b?.inside;
    if(a.do==='convoy'){
      if(!pilot||this.stopped||!driveOrder(s,pilot,a.request))return false;
      this.stopDrive=undefined;return true;
    }
    if(mountedRun(s.provinces))return false;
    if(a.do==='speeder'){
      if(this.stopped||!cockpit(s.provinces,pos))return false;
      return operateMachine(s,travelBook(s),pos,a.cargo);
    }
    if(s.provinces?.speeder?.mounted&&a.do!=='contracts'&&a.do!=='close'&&a.do!=='guide'&&a.do!=='region'&&a.do!=='way')return false;
    if(this.meal&&a.do==='cup'){
      const out=cup(s,context,a.request);
      if(!out)return false;
      this.meal=atTable(s,context,out.message);this.carry=0;
      return true;
    }
    if(this.meal&&a.do!=='close')return false;
    if(a.do==='close'){
      if(this.meal?.elapsed!==undefined){
        if(!cup(s,context,{...this.meal,order:'cancel'})?.ok)return false;
      }
      this.close();return true;
    }
    if(a.do==='garage'){
      const v=a.request,who=this.speech?.point,desk=this.garage;
      if(v.order==='route'){
        if(!this.map&&!this.region.sheet&&!desk||!motorGuide(s,v.outbound))return false;
        this.close();return true;
      }
      if(!pilot||this.commissions||!atDesk(s,who))return false;
      if(v.order==='open'){
        if(desk)return false;
        this.garage=motorDesk(s,pilot,++this.ledgerId);
      }else if(!desk)return false;
      else if(v.order==='back')this.garage=undefined;
      else if(v.order==='choose'&&desk.revision===v.revision){
        const note=chooseMotor(s,pilot,who,v.action);
        if(!note)return false;
        this.garage=motorDesk(s,pilot,++this.ledgerId,note);
      }else return false;
      return true;
    }
    if(this.garage)return false;
    if(a.do==='contracts'){
      const v=a.request,page=this.commissions,who=this.speech?.point;
      if(v.order==='open'){
        if(page||!(this.map||this.region.sheet||this.region.speech||
          who&&pointHere(b)===who&&hasOffers(who)))return false;
        this.commissions=commissionList(s,++this.ledgerId,who);
      }else if(!page)return false;
      else if(v.order==='back')this.commissions=undefined;
      else if(!('revision' in v)||v.revision!==page.revision)return false;
      else if(v.order==='pin'){
        if(!pinCommission(s,v.id))return false;
        this.close();
      }else{
        const note=signContract(s,v.action,who);
        if(!note)return false;
        this.commissions=commissionList(s,++this.ledgerId,who,note);
      }
      return true;
    }
    if(this.commissions&&a.do!=='guide')return false;
    if(a.do==='region'){
      if(a.request.order==='city'&&this.region.sheet){
        this.close();this.map=atlas(s);return true;
      }
      if(a.request.order==='open')this.close();
      return this.region.order(s,a.request,context);
    }
    if(a.do==='guide'){
      const was=this.map||this.region.sheet;this.close();
      if(!was){
        if(!p&&(s.provinces?.inside||pos.far>=642||s.provinces?.mark||postAt(pos,0,s.provinces)))return this.region.open(s);
        this.map=atlas(s);
      }
      return true;
    }
    if(this.region.stopped)return false;
    if(this.map){
      if(a.do!=='way'||(a.id&&!byDoor.has(a.id)))return false;
      if(a.id){
        civicRecord(s).way=a.id;
        if(s.provinces?.motors)delete s.provinces.motors.guide;
        if(s.provinces){delete s.provinces.mark;delete s.provinces.contractPin;}
      }
      else if(b)delete b.way;
      this.close();return true;
    }
    if(!b||!p){
      if(a.do==='view'&&s.provinces?.inside){this.third=!this.third;return true;}
      if(a.do!=='act')return false;
      const before=!!s.provinces?.inside;
      const ok=this.region.knock(s,vitals);
      if(before!==!!s.provinces?.inside)this.third=false;
      return ok;
    }
    if(this.speech){
      const who=pointHere(b);
      if(!who||who!==this.speech.point)return false;
      if(a.do==='witness'&&this.speech.decide){
        const heard=contact(b,who,context,a.choice);
        if(!heard)return false;
        this.speech=heard;return true;
      }
      if(a.do==='service'&&a.point===this.speech.service){this.close();return a.point;}
      return false;
    }
    if(a.do==='view'){this.third=!this.third;return true;}
    if(a.do!=='act')return false;
    if(leaveRoom(s)){this.reset();return true;}
    const who=pointHere(b);
    if(!who){this.meal=atTable(s,context);return !!this.meal;}
    this.speech=contact(b,who,context);
    return !!this.speech;
  }
}
