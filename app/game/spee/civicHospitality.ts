import {homeworldCntlipHostV77,homeworldCntlipReachedV77} from '../systems/homeworldCntlipPhysicalV77';
import {applyCntlipLedgerV77,normalizeCntlipLedgerV77,type CntlipLedgerV77,
  type CntlipHospitalitySiteV77 as Site,type CntlipLedgerActionV77} from '../systems/cntlipLedgerV77';
import {CNTLIP_MEMORIES_V77,CNTLIP_SITES_V77,cntlipAvailableMemoriesV77,
  cntlipEffectsV77,cntlipSafeSiteV77,type CntlipContextV77} from '../systems/cntlipV77';
import type {HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';
import {byDoor,METRE} from './civicDoors';
import {localTraffic} from './starTraffic';
import {starSystem} from './starCatalog';
import type {Chamber,CivicRecord} from './civicWalk';
import type {ProofContext} from './civicInquiry';
import type {SpeeState} from './simulation';

export type Hospitality=CntlipLedgerV77;
export type CupOrder='invite'|'listen'|'taste'|'story'|'rest'|'cancel';
type Token={site:Site;revision:number};
export type CupRequest=Token&{order:CupOrder};
export const tableFor=(r:Room)=>{
  const host=homeworldCntlipHostV77(r);
  const table=host&&r.furniture?.find(v=>v.id===host.tableId);
  return table&&host?{host,x:table.x,y:table.y,label:CNTLIP_SITES_V77.find(site=>site.id===host.siteId)!.label}:undefined;
};
export function tableAt(p?:Chamber){
  const r=p&&byDoor.get(p.room)?.room;
  if(!r||!p||!homeworldCntlipReachedV77(r,{x:p.x/METRE,y:p.z/METRE}))return;
  return tableFor(r);
}
export function authenticMeal(b:CivicRecord){
  const v=normalizeCntlipLedgerV77(b.meal);
  if(!v)return false;
  const a=v.state,stock=v.stock,n=a.totalServings;
  const awake=a.worldElapsedMs/7200000;
  if(!Number.isInteger(awake)||awake+a.activeDoses+Number(!!a.pending)>n||
    (n>0||v.invitedSiteIds.length>0)&&!a.knownLore||v.revision<n+v.invitedSiteIds.length||
    a.pending&&a.pending.siteId!==tableAt(b.inside)?.host.siteId)return false;
  for(const id of v.invitedSiteIds){
    const place=CNTLIP_SITES_V77.find(v=>v.id===id);
    if(!place?.buildingId||!b.rooms.includes(place.buildingId)||id==='council-gathering'&&!b.audience)return false;
    const used=4-stock[id];
    if(used<a.memories.filter(t=>t.siteId===id).length+Number(a.pending?.siteId===id))return false;
  }
  return true;
}
export function hospitalityRecords(b:CivicRecord){
  const state=b.meal?.state;
  return {hours:(state?.worldElapsedMs??0)/3600000,memories:(state?.memories??[]).map(receipt=>
    CNTLIP_MEMORIES_V77.find(m=>m.id===receipt.memoryId)!)};
}
function atChair(s:SpeeState,rank:ProofContext){
  const b=s.civic,p=b?.inside,spot=tableAt(p);
  if(!spot||!b||!p||s.phase!=='space'||s.space?.exo?.phase!=='foot')return;
  const {host,x,y}=spot,site=host.siteId;
  const context:CntlipContextV77={place:'homeworld',siteId:site,buildingId:p.room,
    siteDistance:Math.hypot(p.x/METRE-x,p.z/METRE-y),actorStationary:true,seated:true,
    safe:true,inCombat:false,sceneActive:true,rank:rank.rankId,
    participants:[{id:host.id,siteId:site,distanceToSite:Math.hypot(host.x-x,host.y-y),availableForConversation:true}],
    servingStock:b.meal?.stock[site]??0,ownsShipMess:false,ownsBeverageStock:false,audienceAlreadyGranted:!!b.audience};
  return {b,context,site,spot};
}
export function atTable(s:SpeeState,rank:ProofContext,notes?:string){
  const t=atChair(s,rank);if(!t)return;
  const {b,context,site,spot}=t,state=b.meal?.state;
  const memory=cntlipAvailableMemoriesV77(context)[0];
  const pending=state?.pending;
  const friend=memory&&state?.memories.some(receipt=>receipt.memoryId===memory.id);
  return {site,revision:b.meal?.revision??0,who:spot.host.name,name:spot.label,
    invited:!!b.meal?.invitedSiteIds.includes(site),safe:!!cntlipSafeSiteV77(context),stock:context.servingStock,friend,
    memory:memory?.title,elapsed:pending?.elapsedMs,strength:state?.activeDoses??0,
    notes:notes??'Ici, on partage le C’ntlip et les récits du retour. Tu peux te joindre à nous ou simplement écouter.'};
}
export type TableTalk=NonNullable<ReturnType<typeof atTable>>;
function serve(s:SpeeState,rank:ProofContext,token:Token,call:CntlipLedgerActionV77){
  const t=atChair(s,rank);
  if(!t||token.site!==t.site||token.revision!==(t.b.meal?.revision??0))return;
  const {b,context}=t,out=applyCntlipLedgerV77(b.meal,call,context);
  if(out.changed){
    const elapsed=(out.result?.worldMsAdded??0)/1000;
    const f=s.space!.interstellar,system=f&&starSystem(f.systemId);
    if(elapsed&&(!f||!system||f.time+elapsed>1.01e11||s.physical+elapsed>1e11))return;
    b.meal=out.ledger;
    if(elapsed&&f&&system){
      // A time skip changes local light, street schedules and ephemerides,
      // never the play counter. Anonymous ships resume their normal orbits.
      s.physical+=elapsed;f.time+=elapsed;f.contacts=localTraffic(f,system);
    }
  }
  const message=call.type==='accept-hospitality'&&out.changed?'Garde ta place. Quatre portions sont réservées à cette halte.':
    out.result?.outcome==='wake'?'Deux heures ont passé. Tu retrouves tes repères à la même table.':
    out.message.replaceAll(' ; ','. ');
  return {changed:out.changed,ok:out.ok,message,done:!out.ledger.state.pending};
}
/** A button can ask for one gesture, never set the elapsed time, the
 * participant, the reward, the balance or the identity of a memory. */
export function cup(s:SpeeState,rank:ProofContext,request:CupRequest){
  const t=atChair(s,rank);if(!t||t.b.meal?.state.pending&&request.order!=='cancel')return;
  switch(request.order){
    case 'listen':return serve(s,rank,request,{type:'learn'});
    case 'invite':return serve(s,rank,request,{type:'accept-hospitality'});
    case 'taste':return serve(s,rank,request,{type:'start-serving'});
    case 'rest':return serve(s,rank,request,{type:'rest'});
    case 'cancel':return serve(s,rank,request,{type:'cancel-serving'});
    case 'story':{
      const m=cntlipAvailableMemoriesV77(t.context)[0];
      if(!m||t.b.meal?.state.activeDoses===3||t.b.meal?.state.memories.some(v=>v.memoryId===m.id))return;
      return serve(s,rank,request,{type:'start-serving',memoryId:m.id});
    }
  }
}
export function pour(s:SpeeState,rank:ProofContext,elapsedMs:number){
  const m=s.civic?.meal,site=m?.state.pending?.siteId;
  if(!m||!site||site==='ship-mess')return;
  return serve(s,rank,{site,revision:m.revision},{type:'advance-serving',elapsedMs});
}
export function warmth(s:SpeeState,reducedMotion:boolean){
  if(!s.civic?.inside||!s.civic.meal?.state.activeDoses)return;
  return cntlipEffectsV77(s.civic.meal.state,{safe:true,inCombat:false,reducedMotion,bioMaskWorn:s.survivor?.mask.unit?.location==='worn'});
}
