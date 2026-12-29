import {
  EARTH_FIELD_MODES,earthFieldInteractionBlocker,earthFieldHuntPending,earthFieldVisorModes,earthFieldCanExtract,
  earthLundNotebookOffered,earthFieldTile,type EarthFieldContract,type EarthFieldView,
} from '../systems/earthFieldContracts';
import {earthHuntActions,earthHuntActionLabel} from '../systems/earthFieldHunts';
import {EARTH_GIFT_IDS,EARTH_WARRIOR_GIFTS,earthWarriorGiftStatus} from '../systems/earthWarriorGifts';
import {EARTH_PACK_ORDERS,earthPackAtHome,earthPackInteraction,earthPackRecall} from '../systems/earthPackOuting';
import {earthResidueAt,EARTH_SOLVENT_DOSES} from '../systems/earthFieldTraces';
import {earthTargetReading} from '../systems/earthTargetMarks';
import {
  ARGOS_ROOMS,ARGOS_LOCKERS,ARGOS_CAPTIVES,earthArgosRemainingGear,type ArgosOperation,type EarthArgosJournal,
} from '../systems/earthArgosEscape';
import {prideId} from './deltaPride';
import {dutyGoal,type DutyRecord,type DutyCommand} from './earthLedger';
import {meleeBlock,reachContact} from './earthContact';
import type {PlanetFlight} from './planetFlight';
import type {Chart} from './earthTraverse';

export type FieldOption={label:string;order:DutyCommand;block?:string};
export function roomOptions(j:EarthArgosJournal,op:ArgosOperation):FieldOption[]{
  const out:FieldOption[]=[];
  if(op.kind==='escape'&&!op.freed)return [{label:'Briser les entraves',order:{kind:'argos',action:{kind:'unbind'}}}];
  if(op.room==='lockers'){
    const left=op.kind==='escape'?Object.keys(ARGOS_LOCKERS) as (keyof typeof ARGOS_LOCKERS)[]:earthArgosRemainingGear(j.report);
    for(const locker of left)if(!op.gear.includes(locker))
      out.push({label:'Reprendre · '+ARGOS_LOCKERS[locker],order:{kind:'argos',action:{kind:'locker',locker}}});
  }
  if(op.kind==='escape'&&op.room==='lab')for(const captive of ['fauna','hunter'] as const)if(!op.captives.includes(captive))
    out.push({label:'Libérer · '+ARGOS_CAPTIVES[captive],order:{kind:'argos',action:{kind:'free',captive}}});
  if(op.room==='control'&&!op.open)out.push({label:'Ouvrir le sas',order:{kind:'argos',action:{kind:'door'}}});
  if(op.room==='roof'&&(op.kind==='escape'||op.gear.length))
    out.push({label:'Sortir de la base',order:{kind:'argos',action:{kind:'exit'}}});
  if(op.room!=='roof'&&!op.covered)out.push({label:'Se dissimuler',order:{kind:'argos',action:{kind:'hide'}}});
  return out;
}

export const linksOf=(op:ArgosOperation)=>op.kind==='escape'&&!op.freed?[]:
  ARGOS_ROOMS[op.room].links.filter(k=>k!=='roof'||op.open);

export function fieldOptions(r:DutyRecord,c:EarthFieldContract,v:EarthFieldView,g:Chart,s:PlanetFlight,seconds:number,near:boolean){
  const out:FieldOption[]=[];
  const health=v.hunt,h=c.hunt,pack=c.pack;
  if(health&&h&&earthFieldHuntPending(v)){
    const reach=reachContact(g,c,v,seconds,s)!;
    for(const action of earthHuntActions(health,h))
      out.push({label:earthHuntActionLabel(h,action),order:{kind:'hunt-act',action},block:meleeBlock(reach,action)});
    if(v.argosDuel&&health.phase==='decision')for(const gift of EARTH_GIFT_IDS)
      if(!r.field.miraGift&&earthWarriorGiftStatus(r.field,gift)==='available')
        out.push({label:'Offrir · '+EARTH_WARRIOR_GIFTS[gift].name,order:{kind:'gift',gift}});
    return out;
  }
  if(!near)return out;
  if(v.pack&&pack){
    const who=earthPackRecall(v),act=earthPackInteraction(pack,v);
    if(who)out.push({label:'Rappeler l’Unblooded',order:{kind:'interact',choice:who}});
    if(act)out.push({label:act,order:{kind:'interact'}});
    if(earthPackAtHome(v))out.push({label:'Rassembler le pack',order:{kind:'seal'}});
    for(const o of EARTH_PACK_ORDERS)if(v.pack.order!==o.id&&(o.id!=='encercler'||v.pack.safePassage&&v.x===4))
      out.push({label:o.label,order:{kind:'pack-order',order:o.id}});
    out.push({label:'Attendre le pack',order:{kind:'wait'}});
    return out;
  }
  const goal=dutyGoal(c,v),read=earthTargetReading(goal,v);
  const visor=s.mask&&s.charge>0;
  if(earthFieldCanExtract(c,v))out.push({label:'Clore le relevé',order:{kind:'seal'}});
  if(earthLundNotebookOffered(c,v))out.push({label:'Accepter le carnet',order:{kind:'accept-lund-notebook'}});
  if(goal&&goal.at.x===v.x&&goal.at.lane===v.lane){
    const block=goal.mode&&goal.mode!=='normal'&&!visor?'Masque chargé requis.':
      c.id===prideId?v.mode==='analysis'?'':'Activez l’analyse.':earthFieldInteractionBlocker(c,v)??'';
    if(goal.choices)for(const choice of goal.choices)
      out.push({label:choice.label,order:{kind:'interact',choice:choice.id},block});
    else out.push({label:goal.action,order:{kind:'interact'},block});
  }
  if(read?.canScan&&visor)out.push({label:'Identifier le contact',order:{kind:'scan-target'}});
  if((v.solventUsed??0)<EARTH_SOLVENT_DOSES)for(const residue of ['body','blood'] as const)
    if(earthResidueAt(v.residue??[],v,residue))out.push({label:residue==='body'?'Effacer le corps':'Dissoudre le sang',order:{kind:'dissolve',residue}});
  if(c.id!==prideId)out.push({label:v.crouched?'Se relever':earthFieldTile(c,v)==='+'?'Se mettre à couvert':'S’accroupir',order:{kind:'crouch'}});
  for(const mode of earthFieldVisorModes(c))if(v.mode!==mode)
    out.push({label:EARTH_FIELD_MODES[mode],order:{kind:'mode',mode},block:mode!=='normal'&&!visor?'Masque chargé requis.':''});
  if(c.id!==prideId)out.push({label:'Laisser passer la patrouille',order:{kind:'wait'}});
  return out;
}
