import {
  HOMEWORLD_NPCS,HOMEWORLD_EVIDENCE as evidence,HOMEWORLD_ORGANIZATIONS as factions,
  HOMEWORLD_POINTS,HOMEWORLD_WITNESS_CHOICES,defaultHomeworldProgress,applyHomeworldAction,
} from '../systems/homeworld';
import {byDoor,byService} from './civicDoors';
import {focusRoom,evidencePoints,type CivicRecord,type Witness} from './civicWalk';

export type ProofContext=Parameters<typeof applyHomeworldAction>[2];
export const standing=(level:number,count:number):ProofContext=>({
  rankId:(['young-blood','blooded','elite','elder'] as const)[level]??'young-blood',ownedTrophyCount:count,
});

const points=new Map(HOMEWORLD_POINTS.filter(v=>byService.has(v.id)).map(p=>[p.id,p]));
const npcs=new Map<string,(typeof HOMEWORLD_NPCS)[number]>(HOMEWORLD_NPCS.map(n=>[n.id,n]));
export const consul=(id:string)=>npcs.get(points.get(id)?.npcId??'');
export const pointName=(id:string)=>consul(id)?.name??points.get(id)?.label??'';
export const decisions=HOMEWORLD_WITNESS_CHOICES.map(k=>({...k,description:k.description.split(' Ce choix')[0].replaceAll(' ; ', ' · ')}));

export function pointHere(b?:CivicRecord){
  const f=b?.inside&&focusRoom(b.inside);
  return f?.kind==='point'?f.pointId:undefined;
}
/** Rebuild the campaign's initial case from events. A first encounter is
 * counted once even across saves. Neither relations nor duplicate evidence
 * are accepted from a file. This is only done on interaction or on the map. */
export function civicCase(b:CivicRecord){
  let p=defaultHomeworldProgress();
  const context=standing(0,0);
  for(const id of b.greetings){
    const who=consul(id);
    if(who)p=applyHomeworldAction(p,{type:'greet',npcId:who.id},context).progress;
  }
  for(const item of evidence.slice(0,b.proof))p=applyHomeworldAction(p,{type:'inspect',evidenceId:item.id},context).progress;
  if(b.choice)p=applyHomeworldAction(p,{type:'choose-witness',choice:b.choice},context).progress;
  if(b.audience)p=applyHomeworldAction(p,{type:'audience'},context).progress;
  return p;
}

const verdict={
  'protected-witness':'Le refuge restera secret. La Cour protège le témoin.',
  'ordered-restitution':'Le Roi a ordonné la restitution de la prise après vérification.',
  'continued-investigation':'Le Roi autorise une vérification discrète de la provenance de la prise.',
};
export const testimony=(b:CivicRecord)=>b.audience?verdict[b.audience]:undefined;
const steps=[
  'Examiner la marque du trophée du convoi aux quais',
  'Comparer la marque au registre de la Mémoire',
  'Retrouver le témoin dans les galeries',
  'Décider avec le témoin du sort de sa déposition',
  'Présenter le dossier au Roi de la Chasse',
];
export function lead(b:CivicRecord){
  if(b.audience)return;
  const i=b.choice?4:b.proof,id=i===4?'audience-point':evidencePoints[Math.min(i,2)];
  return {i,id,door:byService.get(id)!.id,label:steps[i]};
}
export function investigation(b:CivicRecord){
  const {relations}=civicCase(b);
  return {lead:lead(b),verdict:testimony(b),choice:decisions.find(c=>c.id===b.choice)?.label,
    evidence:evidence.slice(0,b.proof),factions:factions.map(k=>({name:k.name,points:relations[k.id]}))};
}

export const civicServices={
  'forge-service':'Accéder à la forge',
  'market-service':'Préparer les armes',
  'medbay-service':'Recevoir des soins',
  'pit-service':'Descendre dans la fosse',
  'memory-service':'Ouvrir les archives',
  'mausoleum-service':'Voir les prises',
  'trophy-service':'Voir les prises',
  'training-service':'Préparer le tournoi',
  'enforcer-point':'Consulter le registre',
  'temple-point':'Voir les rites',
} as const;
export type ServicePoint=keyof typeof civicServices;
export type Audience={point:string;who:string;role:string;lines:string[];decide:boolean;service?:ServicePoint};

/** A command carries the address it was issued at, never a remote NPC. */
export function contact(b:CivicRecord,point:string,context:ProofContext,choice?:Witness):Audience|undefined{
  const actor=consul(point),v=points.get(point);
  if(!v||pointHere(b)!==point||byDoor.get(b.inside!.room)!==byService.get(point))return;
  const witness=point==='witness-point';
  if(choice!==undefined&&(!witness||b.choice||b.proof!==3))return;
  let p=civicCase(b);
  const lines:string[]=[];
  if(actor){
    const greet=applyHomeworldAction(p,{type:'greet',npcId:actor.id},context);
    if(!greet.ok)return;
    if(greet.changed)b.greetings.push(point);
    p=greet.progress;
    lines.push(greet.message);
  }
  const i=evidencePoints.findIndex(x=>x===point);
  if(i>=0){
    const report=applyHomeworldAction(p,{type:'inspect',evidenceId:evidence[i].id},context);
    if(report.changed)b.proof=report.progress.evidenceIds.length;
    lines.push(report.ok?evidence[i].description:report.message);
    p=report.progress;
  }
  if(choice!==undefined){
    const take=applyHomeworldAction(p,{type:'choose-witness',choice},context);
    if(!take.changed||!take.progress.witnessChoice)return;
    b.choice=take.progress.witnessChoice;
    lines.push(take.message);
  }else if(point==='audience-point'){
    const ruling=applyHomeworldAction(p,{type:'audience'},context);
    if(ruling.changed&&ruling.progress.audienceOutcome)b.audience=ruling.progress.audienceOutcome;
    if(b.audience){
      const rank=context.rankId==='elite'?'Elite, ':context.rankId==='elder'?'Elder, ':'';
      lines[0]=(rank?rank+'la':'La')+' marque et le témoignage concordent. Les clans de cette cité ont entendu ta demande.';
    }
    lines.push(testimony(b)??ruling.message);
  }else if(b.choice&&witness){
    lines.push(testimony(b)??'Ta décision est inscrite au dossier. Le Roi attend ton rapport.');
  }else if(point==='memory-service')lines.push('Les récits et les traces des chasses sont à ta disposition.');
  else if(point==='mausoleum-service')lines.push(context.ownedTrophyCount?
    'Seules tes prises sont exposées dans la galerie.':'Reviens avec une prise pour la voir exposée dans la galerie.');
  return {point,who:pointName(point),role:actor?.role??byService.get(point)!.name,
    lines:lines.map(t=>t.replaceAll(' ; ','. ')),decide:witness&&b.proof===3&&!b.choice,
    service:Object.hasOwn(civicServices,point)?point as ServicePoint:undefined};
}
