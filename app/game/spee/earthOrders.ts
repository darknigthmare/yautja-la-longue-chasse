import data from './data/earthRegister.json' with {type:'json'};
import {fieldPoint,floodFor} from './earthFlood.ts';
import type {Register} from './earthRegister.ts';
import type {PlanetFrame} from './planetFrame.ts';

type Condition='thermal'|'high'|'low'|'clear';
type Clue={label:string;east:number;south:number;condition?:Condition};
type Rule='unseen'|'uncloaked'|'quiet'|'cleaner';
export type Order={id:string;site:number;name:string;level:number;clues:Clue[];needs:string[];rule?:Rule};
export type Receipt={order:string;jd:number;seen:boolean;cloaked:boolean;peakAtStart:number};
export type Dossier={records:Receipt[];peak:number;faults:number};
export const qualifications=['Blooded','Adjutant','Elite','Elder'];
const first=(label:string,condition?:Condition):Clue=>({label,east:0,south:34,condition});
const second=(label:string,condition?:Condition):Clue=>({label,east:14,south:39,condition});
const third=(label:string,condition?:Condition):Clue=>({label,east:20,south:12,condition});
const id=(code:string)=>'T-CT-'+code;
const ultimate=['20A','20B','20C','20E'];
function order(code:string,clues:Clue[],needs:string[]=[],rule?:Rule,name?:string):Order{
  // The workbook groups the Cleaner and ultimate contracts into two rows.
  const source=code==='C3'?'C1 → C8':ultimate.includes(code)?'20A → E':code;
  const row=data.contracts.find(c=>c.id===id(source))!;
  const site=code==='C3'?14:Number(row.site);
  return {id:id(code),site,name:name??row.name,level:Math.floor((site-1)/6),clues,needs:needs.map(id),rule};
}
// Reconnaissance exercises. Only concrete observations and the return to
// the skiff count. These never claim a kill, a trophy or a campaign rank.
export const orders=[
  order('01A',[first('Piste de Lisle'),second('Éléphant vivant','thermal')]),
  order('01C',[first('Trajectoire du drone'),second('Piste de l’héritier','thermal')],['01A'],'unseen'),
  order('02A',[first('Berge','low'),second('Peaux de Sahl')]),
  order('02B',[first('Sillage','high'),second('Moteurs','thermal')],['02A']),
  order('03A',[first('Foyer','thermal'),second('Sortie du feu')]),
  order('04A',[first('Balise du pilote'),second('Abri','thermal')]),
  order('05A',[first('Panthère','thermal'),second('Canal','low')],[],'unseen'),
  order('06C',[first('Lisière'),second('Gardes','thermal'),third('Retrait du drone')],['01C','02B'],'unseen'),
  order('07A',[first('Porteurs'),second('Deuxième groupe','thermal')]),
  order('08C',[first('Plantation'),second('Poste de guet','thermal')],[],'quiet'),
  order('09C',[first('Puits de mine'),second('Dossier ARGOS')]),
  order('10C',[first('Évent','thermal'),second('Passage','low')]),
  order('11C',[first('Épave'),second('Cargo','thermal')]),
  order('12C',[first('Essieu','thermal'),second('Convoi'),third('Cargaison')],['09C','10C'],'uncloaked'),
  order('13C',[first('Panneaux'),second('Caméra','thermal')],[],'unseen'),
  order('14C',[first('Coque','low'),second('Composant','thermal')]),
  order('C3',[first('Balise','thermal'),second('Technologie perdue'),third('Zone nettoyée')],['14C'],'cleaner','Cleaner · Technologie perdue'),
  order('15A',[first('Grotte'),second('Inventaire des objets')]),
  order('16A',[first('Sel'),second('Traces','thermal')],[],'unseen'),
  order('17A',[first('Campement'),second('Guide vivant','thermal')],[],'uncloaked'),
  order('18C',[first('Cratère'),second('Pièges','thermal'),third('Sortie sûre')],['14C','16A'],'unseen'),
  order('19A',[first('Embuscade','thermal'),second('Varga en vie'),third('Retrait discret')],[],'unseen'),
  order('20A',[first('Équipe ARGOS'),second('Élève de Varga','thermal'),third('Duel')],[],'uncloaked','Ultime · Relève d’ARGOS'),
  order('20B',[first('Campement'),second('Trace du guide','thermal'),third('Héritier')],[],'uncloaked','Ultime · Héritier'),
  order('20C',[first('Empreintes','clear'),second('Repas du puma','clear'),third('Piste solitaire','clear')],[],'uncloaked','Ultime · Puma'),
  order('20E',[first('Champ de glace'),second('Trace libre','thermal'),third('Sommet')],[],undefined,'Ultime · Chasse libre'),
];
export const trials=['06C','12C','18C'].map(id);
export const orderById=(key?:string)=>orders.find(o=>o.id===key);
function finalOrder(done:Set<string>,peak:number){
  return id(done.has(id('19A'))?'20A':done.has(id('17A'))?'20B':peak<40?'20C':'20E');
}
export function qualification(r:Register){
  const done=new Set(r.dossier?.records.map(e=>e.order));
  const next=trials.findIndex(key=>!done.has(key));
  const level=next<0?3:next;
  const honor=(r.dossier?.records??[]).reduce((sum,e)=>sum+4+(e.seen?0:3)+(e.cloaked?0:2),0)-2*(r.dossier?.faults??0);
  const selected=[...done,r.trip?.order].find(k=>orderById(k)?.site===20);
  return {level,honor,done,finale:selected??finalOrder(done,r.dossier?.peak??r.index),next:orderById(trials[level])};
}
export function lockReason(r:Register,o:Order){
  const q=qualification(r);
  if(q.done.has(o.id))return 'Déjà déposé';
  if(r.trip?.order===o.id)return '';
  if(r.trip?.order||r.trip?.scanned)return 'Termine la sortie en cours';
  if(q.level<o.level)return 'Épreuve requise · '+trials[o.level-1];
  const missing=o.needs.filter(k=>!q.done.has(k));
  if(missing.length)return 'Requis · '+missing.join(' + ');
  if(o.site===20&&q.finale!==o.id)return 'Autre finale';
  if(o.site===19&&r.index<80)return 'Contre-chasse · Indice 80 requis';
  if(o.rule==='quiet'&&r.index>=60)return 'Indice inférieur à 60 requis';
  return '';
}
export function brokenRule(o:Order,t:{seen:boolean;cloaked?:boolean},index:number){
  if((o.rule==='unseen'||o.rule==='cleaner')&&t.seen)return 'Image transmise';
  if(o.rule==='uncloaked'&&t.cloaked)return 'Camouflage utilisé';
  if(o.rule==='quiet'&&index>=60)return 'Alerte dépassée';
  return '';
}
export function validDossier(d:Dossier){
  if(!d||Object.keys(d).length!==3||!Array.isArray(d.records)||d.records.length>orders.length||
    !Number.isSafeInteger(d.faults)||d.faults<0||!Number.isInteger(d.peak)||d.peak<0||d.peak>100)return false;
  const done=new Set<string>();
  let ultimateDone=false,peak=0;
  for(const entry of d.records){
    const o=entry&&orderById(entry.order);
    if(!o||Object.keys(entry).length!==5||typeof entry.seen!=='boolean'||typeof entry.cloaked!=='boolean'||
      !Number.isInteger(entry.peakAtStart)||entry.peakAtStart<peak||entry.peakAtStart>d.peak||
      !Number.isFinite(entry.jd)||entry.jd<2300000||entry.jd>2600000||brokenRule(o,entry,0)||
      done.has(o.id)||o.needs.some(k=>!done.has(k))||o.level>0&&!done.has(trials[o.level-1])||
      o.site===19&&entry.peakAtStart<80||o.site===20&&(ultimateDone||o.id!==finalOrder(done,entry.peakAtStart)))return false;
    if(o.site===20)ultimateDone=true;
    peak=entry.peakAtStart;
    done.add(o.id);
  }
  return true;
}
export function validOrder(r:Register){
  const t=r.trip!,o=orderById(t.order),q=qualification(r);
  const {stage,peakAtStart}=t;
  if(!o||!r.dossier||typeof stage!=='number'||typeof peakAtStart!=='number')return false;
  const previous=r.dossier.records.at(-1)?.peakAtStart??0;
  return o.site===t.id&&!q.done.has(o.id)&&o.level<=q.level&&o.needs.every(k=>q.done.has(k))&&
    Number.isInteger(peakAtStart)&&peakAtStart>=previous&&peakAtStart<=r.dossier.peak&&
    (o.site!==19||r.index>=80&&peakAtStart>=80)&&
    (o.site!==20||o.id===finalOrder(q.done,peakAtStart)&&!r.dossier.records.some(e=>orderById(e.order)?.site===20))&&
    typeof t.cloaked==='boolean'&&Number.isInteger(stage)&&stage>=0&&stage<=o.clues.length&&t.scanned===(stage===o.clues.length);
}
export function nextClue(r:Register){
  const t=r.trip,o=orderById(t?.order);
  if(!o||!t||t.scanned)return;
  const stage=t.stage!,clue=o.clues[stage];
  return {o,clue,stage,point:fieldPoint(data.sites[o.site-1],clue.east,clue.south)};
}
export function missingCondition(r:Register,c:Clue,p:PlanetFrame){
  switch(c.condition){
    case 'thermal':return p.thermal?'':'T · Activer thermique';
    case 'clear':return p.thermal?'T · Couper thermique':'';
    case 'high':return floodFor(r)?.phase==='high'?'':'Attendre la marée haute';
    case 'low':return floodFor(r)?.phase==='low'?'':'Attendre la décrue';
    default:return '';
  }
}
