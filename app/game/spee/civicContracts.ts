import {
  applyHomeworldContractV68,canMeetContractGiverV68,contractRequirementsV69,homeworldContractsJournalV68,
  type ContractActionV68,type ContractMeetContextV68,
} from '../systems/homeworldContractsV68';
import {METRE,byDoor} from './civicDoors';
import {consul,pointHere} from './civicInquiry';
import {civicRecord} from './civicWalk';
import {clanMarks,contractLeg,followContract,offers,travelBook} from './regionalTravels';
import type {SpeeState} from './simulation';

export type CommissionOrder={order:'open'|'back'}|{order:'pin';id:string;revision:number}|
  {order:'sign';action:ContractActionV68;revision:number};
export const hasOffers=(point:string)=>Array.from(offers.values()).some(d=>d.pointId===point);

function meeting(s:SpeeState,speaker?:string):ContractMeetContextV68|undefined{
  const c=s.civic,p=c?.inside,pointId=pointHere(c);
  if(!speaker||!p||speaker!==pointId||s.provinces?.inside||s.survivor?.mask.unit?.operation)return;
  // The standalone expedition has the same unrestricted village access as
  // a campaign without a prologue. A player rank is never supplied by a button.
  return {eligible:true,interiorId:p.room,pointId,npcId:consul(pointId)?.id??null,actor:{x:p.x/METRE,y:p.z/METRE}};
}
const tidy=(str:string)=>str.replace(/ ; (\p{Ll})/gu,(_,letter:string)=>'. '+letter.toLocaleUpperCase('fr-FR')).replaceAll(' ; ','. ').replaceAll(' : ',' · ');
export function commissionList(s:SpeeState,revision:number,speaker?:string,note?:{id:string;message:string}){
  const b=s.provinces,raw=b?.contracts,journal=homeworldContractsJournalV68(raw),person=meeting(s,speaker);
  const rows=Array.from(offers.values(),d=>{
    const state=raw?.entries.find(v=>v.id===d.id),active=journal.active.find(e=>e.id===d.id);
    const leg=active&&contractLeg(b,d.id),step=leg?.step;
    const run=step&&b?.trips[step.regionId]?.run;
    const prior=run&&!step?.runId&&!leg?.locked;
    const missing=contractRequirementsV69(raw,d.id).missing;
    const door=byDoor.get(d.buildingId)!;
    return {d,active,missing,place:door.name,district:door.district,status:state?.status,
      present:!!person&&canMeetContractGiverV68(d,person),linked:b?.contractPin===d.id,
      brief:tidy(d.brief),law:tidy(d.restriction),
      hint:leg?.locked?'Ouvre la Réserve en remettant un rapport au pisteur du Désert de Verre.':
        prior?run.reported?'Demande une nouvelle sortie au pisteur du village.':'Achève la patrouille en cours puis demande une nouvelle sortie au pisteur.':
        active?.objective};
  });
  return {rows,revision,total:b?clanMarks(b):0,earned:journal.marks,completed:journal.completed,
    speaker,active:journal.active.length,chains:journal.chains,note};
}
export type CommissionList=ReturnType<typeof commissionList>;

/** Only the conversation that opened this page can sign it. A map can set
 * a physical bearing, but it never writes a contract entry or awards money. */
export function signContract(s:SpeeState,action:ContractActionV68,speaker?:string){
  const context=meeting(s,speaker),d=offers.get(action.contractId);
  if(!d||!context||!canMeetContractGiverV68(d,context))return;
  const change=applyHomeworldContractV68(s.provinces?.contracts,action,context);
  if(change.changed){
    const b=travelBook(s);
    b.contracts=change.state;
    if(action.kind==='accept'||action.kind==='resume')followContract(s,d.id);
    else if(b.contractPin===d.id){delete b.contractPin;delete b.mark;}
  }
  return {id:d.id,message:tidy(change.message)};
}
export function pinCommission(s:SpeeState,id:string){
  const d=offers.get(id);
  if(!d)return false;
  if(followContract(s,id))return true;
  if(s.provinces){delete s.provinces.mark;delete s.provinces.contractPin;}
  if(s.provinces?.motors)delete s.provinces.motors.guide;
  civicRecord(s).way=d.buildingId;
  return true;
}
