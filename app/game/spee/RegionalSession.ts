import type {SpeeState} from './simulation';
import {houseNow,household,handleHouse,type HouseRequest,type HouseDialog} from './regionalResidence';
import type {ServicePoint,ProofContext} from './civicInquiry';
import {byRegion,type RegionId} from './regionalLand';
import {
  homeGround,greetLocal,approachOf,newPatrol,localJourney,lodgePose,travelBook,allowedIn,validDestination,fieldTitle,
  type Destination,
} from './regionalTravels';
import {nearProvince,hostName,roadBrief} from './regionalGuide';
import {localHall} from './regionalHouse';
import {postAt,visitStation,type Vitals} from './regionalSurvey';

export type RegionOrder=
  |{order:'house'}
  |{order:'home';id:string;revision:number;request:HouseRequest}
  |{order:'open'|'city'|'forget'|'again'|'service'}
  |{order:'mark';target:Destination};
type Speech={region:RegionId;title:string;name:string;text:string;id:string;guide:boolean;again:boolean;service?:ServicePoint};
export type RegionalDialog=NonNullable<ReturnType<RegionalSession['read']>>;

const service=(id:string):ServicePoint|undefined=>id==='forge'?'forge-service':id==='clinic'?'medbay-service':
  id==='archive'?'memory-service':id==='hall'?'enforcer-point':undefined;

export class RegionalSession{
  private revision=0;
  residence?:HouseDialog;
  sheet?:RegionId;
  speech?:Speech;
  notice?:{text:string;until:number;id:RegionId};
  get stopped(){return !!this.sheet||!!this.speech||!!this.residence;}
  close(){this.residence=this.speech=this.sheet=undefined;}
  reset(){this.close();this.notice=undefined;}
  open(s:SpeeState){
    const p=homeGround(s.space);if(!p)return false;
    this.close();this.sheet=localJourney(s)?.t.id??postAt(p,0,s.provinces)?.site.region??s.provinces?.mark?.region??nearProvince(p).id;
    return true;
  }
  directions(s:SpeeState,p:NonNullable<ReturnType<typeof homeGround>>){
    const note=this.notice;
    return roadBrief(s,p,note&&s.time<note.until&&note.id===localJourney(s)?.t.id?note.text:undefined);
  }
  read(s:SpeeState,p:NonNullable<ReturnType<typeof homeGround>>){
    const pose=lodgePose(s);
    if(!this.stopped&&!pose)return;
    const b=s.provinces;
    const id=b?.inside?.id;
    const q=pose&&houseNow(s);
    const hall=pose&&id&&b?{pose,plan:localHall(s),point:approachOf(s)?.a,id,
      place:q&&{position:q.position,threshold:q.atThreshold,active:q.b.house.activeResidenceId===q.house.id}}:undefined;
    return {residence:this.residence,start:this.sheet,at:p,book:b,speech:this.speech,hall};
  }
  knock(s:SpeeState,vitals?:Vitals){
    if(this.stopped||s.survivor?.mask.unit?.operation)return false;
    const at=vitals&&homeGround(s.space),speed=s.space?.exo?.motion??0;
    const hint=at&&postAt(at,speed,s.provinces);
    if(vitals&&at&&hint?.ready&&allowedIn(s.provinces,hint.site.region)){
      const reply=visitStation(travelBook(s),at,speed,vitals);
      if(!reply)return false;
      const {health,stamina,...message}=reply;
      this.speech={...message,guide:false,again:false};
      vitals.health=health;vitals.stamina=stamina;
      return true;
    }
    const q=greetLocal(s);if(!q)return false;
    const {a,k,message,action}=q;
    this.notice=undefined;
    if(a.kind==='door'||a.kind==='exit-interior')return true;
    if(a.kind==='resident'||a.kind==='service'){
      const npc=a.kind==='resident'?k.r.residents.find(n=>n.id===a.id):undefined;
      const guide=npc?.id==='guide';
      this.speech={id:a.id,region:k.id,guide,title:npc?.role??k.r.village,name:npc?.name??hostName(k,a.id),
        text:message,again:guide&&!!s.provinces?.trips[k.id]?.run.reported,service:npc?undefined:service(a.id)};
    }else{
      const brief=action?fieldTitle[action]+' · inscrit':a.kind==='trace'?message:'';
      if(brief)this.notice={text:brief,id:k.id,until:s.time+(action?3:7)};
    }
    return true;
  }
  order(s:SpeeState,request:RegionOrder,rank:ProofContext):boolean|ServicePoint{
    const o=request.order;
    if(o==='open')return this.open(s);
    if(o==='house'){
      if(this.stopped&&this.speech?.id!==houseNow(s)?.r.buildingId)return false;
      const view=household(s,rank,++this.revision);
      if(!view)return false;
      this.close();this.residence=view;
      return true;
    }
    if(!this.stopped)return false;
    if(o==='home'){
      if(!this.residence||request.id!==this.residence.house.id||request.revision!==this.revision)return false;
      const answer=handleHouse(s,rank,request.id,request.request);
      this.residence=household(s,rank,++this.revision,answer);
      return true;
    }
    const v=this.speech;
    if(o==='mark'){
      const q=request.target;
      if(!validDestination(q)||!allowedIn(s.provinces,q.region))return false;
      const b=travelBook(s);b.mark={...q};delete b.contractPin;if(b.motors)delete b.motors.guide;
      if(s.civic)delete s.civic.way;
    }else if(o==='forget'){
      if(!this.sheet)return false;
      if(s.provinces){delete s.provinces.mark;delete s.provinces.contractPin;}
    }else if(o==='again'){
      if(!v?.again||!newPatrol(s))return false;
      const b=travelBook(s);
      if(!b.contractPin){
        b.mark={region:v.region,goal:'trail'};
        if(b.motors)delete b.motors.guide;
        if(s.civic)delete s.civic.way;
      }
    }else if(o==='service'){
      const q=approachOf(s);
      if(!q||!v?.service||v.region!==q.at.t.id||q.a.kind!=='service'||q.a.id!==v.id||
        !byRegion.has(v.region)||service(q.a.id)!==v.service)return false;
      this.close();return v.service;
    }else return false;
    this.close();return true;
  }
}
