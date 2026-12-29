import type {SpeeState} from './simulation';
import type {ExoTake} from './exoTrophies';
import {addCharge,availableCharge,jobDuration,inChamber,newLife} from './shipLife';
import {exitToHull,obstruction} from './hullWalk';
import {wingStop} from './vivariumPlan';
import {benches,clanRoom,fixtures,serviceNames} from './clanDeck';
import {goods,units,type Stores} from './portMarket';
import {resolveSite,validReport} from './places';
import {admit,crewName,readyPatient,serviceList,workName,yardModes,yardOrder,type YardCommand} from './shipService';
import {consignment} from './freight';
import {FLAGSHIP_HULL_IDS,isFlagshipHullId,type FlagshipHullId} from '../systems/flagshipHulls';
import {expeditionHull} from './hull';
import {HUNTERS} from './yautjaRoster';

export type Service=keyof typeof serviceNames|'circle';
export const places={...serviceNames,circle:'Cercle du retour',bridge:'Passerelle',trophies:'Trophées',gate:'Hangar'};
export type Stop=keyof typeof places;
export const stops:Record<Stop,{x:number;z:number}>={
  vivarium:wingStop,armory:{x:-23.9,z:61.5},archives:{x:-32,z:61.6},engine:{x:23.9,z:61.8},
  lock:{x:29.8,z:62},caisson:{x:34.2,z:61.6},
  gate:{x:0,z:17},bridge:{x:-29.4,z:43},trophies:{x:0,z:43},circle:{x:0,z:85.5},
  medical:{x:-10.3,z:61.3},forge:{x:10.3,z:61.3},quarters:{x:-16.9,z:61.3},hold:{x:16.9,z:61.3}
};
export const riteTime=5,markLimit=128,binLimit=12;
export type Watch={
  // A single retaining ring moves from the forge to the freight lock.
  shift:'off'|'requested'|'forged'|'fitted';
  bins:Stores;
  // Catalogue 23. Fitted by a hunter at the forge, never credited as stock.
  launchers?:{hunter:string;hull:FlagshipHullId}[];
  marks:string[];
  pending:null|{id:string;start:number;replay?:true};
  last:number|null;
};
export function newWatch():Watch{
  return {shift:'off',bins:{plate:2,aid:2,cell:1},marks:[],pending:null,last:null};
}
function shape(v:unknown,keys:string[]){
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
}
function validKey(id:string){
  if(typeof id!=='string'||id.length>180)return false;
  if(id.startsWith('report:'))return validReport(id.slice(7))&&!id.endsWith('/withdraw');
  if(id.startsWith('cargo:'))return !!consignment(id.slice(6));
  return id==='watch'||/^hunt:[a-zA-Z0-9._:-]+\/[a-zA-Z0-9._:-]+\/-?\d+,-?\d+,-?\d+\/\d+$/.test(id);
}
export function hasLauncher(s:SpeeState,hunter=s.survivor?.hunter){
  return !!hunter&&hunter===s.survivor?.hunter&&
    !!s.watch?.launchers?.some(m=>m.hunter===hunter&&m.hull===expeditionHull(s).id);
}
function validLaunchers(items:NonNullable<Watch['launchers']>){
  if(!Array.isArray(items)||!items.length||items.length>FLAGSHIP_HULL_IDS.length*HUNTERS.length)return false;
  const seen=new Set<string>();
  for(const m of items){
    if(!shape(m,['hunter','hull'])||!isFlagshipHullId(m.hull)||!HUNTERS.some(h=>h.id===m.hunter))return false;
    const k=m.hunter+'/'+m.hull;
    if(seen.has(k))return false;
    seen.add(k);
  }
  return true;
}
export function validWatch(w:Watch,time:number){
  const date=(n:number)=>Number.isFinite(n)&&n>=0&&n<=time;
  if(!shape(w,['shift','bins','marks','pending','last',...(w?.launchers!==undefined?['launchers']:[])])||
    w.launchers!==undefined&&!validLaunchers(w.launchers)||
    !['off','requested','forged','fitted'].includes(w.shift)||
    !shape(w.bins,[...goods])||!goods.every(k=>Number.isInteger(w.bins[k])&&w.bins[k]>=0&&w.bins[k]<=binLimit)||
    !Array.isArray(w.marks)||w.marks.length>markLimit||new Set(w.marks).size!==w.marks.length||
    !w.marks.every(validKey)||(w.marks.length? w.last===null||!date(w.last):w.last!==null))return false;
  const p=w.pending;
  if(p!==null&&(!shape(p,p?.replay===true?['id','start','replay']:['id','start'])||
    !date(p.start)||!validKey(p.id)||w.marks.includes(p.id)!==!!p.replay||
    p.start<(w.last??0)||!p.replay&&w.marks.length>=markLimit))return false;
  return w.shift==='fitted'||!(w.marks.includes('watch')||p?.id==='watch');
}
export function serviceAt(p:{x:number;z:number}):Service|undefined{
  const room=clanRoom(p.x,p.z);
  if(room==='hall'&&Math.hypot(p.x,p.z-stops.circle.z)<2.35)return 'circle';
  if(room==='vivarium')return 'vivarium';
  if(room==='lock')return 'lock';
  const b=fixtures.find(b=>b.room===room&&Math.hypot(p.x-b.x,p.z-b.z)<=3.55)??benches.find(b=>b.room===room&&Math.hypot(p.x-b.x,p.z-b.z)<=3.35);
  return b?.room;
}
export function proofName(key:string){
  if(key==='watch')return 'Bague du verrou · premier quart';
  if(key.startsWith('cargo:'))return 'Relève du fret · '+(consignment(key.slice(6))?.target.port??'relais');
  if(key.startsWith('report:'))return 'Relevé · '+(resolveSite(key.slice(7).split('/')[0])?.name??'mission');
  const [,body,cell,n]=key.slice(5).split('/');
  return 'Prise · '+body+' · '+cell+' / '+n;
}
export function evidence(s:SpeeState,takes:readonly ExoTake[]){
  const w=s.watch;
  if((w?.marks.length??0)>=markLimit)return [];
  const keys:string[]=[];
  if(w?.shift==='fitted')keys.push('watch');
  for(const t of takes)if(t.value>0&&t.takenJd!==null&&t.hungJd!==null&&
    ['ordinary','duel','stalk'].includes(t.style))keys.push('hunt:'+t.id);
  for(const r of s.reports)if(!r.endsWith('/withdraw'))keys.push('report:'+r);
  for(const id of s.space?.charts?.freight?.delivered??[])keys.push('cargo:'+id);
  return keys.filter(k=>!w?.marks.includes(k)&&validKey(k));
}
export type DeckAction='orbital'|'order'|'rest'|'treat'|'make'|'fit'|'stow'|'call'|'replay'|'inscribe'|'dismiss'|'power'|'fabricate'|'gravity'|'delegate'|'outside'|'maskUp'|'cycle'|'seal'|'repair'|YardCommand;
export type Services={blooded?:boolean;rest:()=>void;treat:()=>void;whole:boolean;repair?:()=>string|undefined};
const serviceOf:Record<DeckAction,Service>={
  orbital:'forge',commission:'engine',standDown:'engine',priority:'engine',nurse:'medical',
  delegate:'quarters',gravity:'engine',outside:'caisson',fabricate:'engine',maskUp:'lock',cycle:'lock',seal:'caisson',repair:'caisson',
  order:'quarters',rest:'quarters',treat:'medical',make:'forge',fit:'hold',stow:'hold',
  call:'circle',replay:'circle',inscribe:'circle',dismiss:'circle',power:'hold',
};
// Commands are checked at the actual position, even when a panel from an
// earlier frame remains on screen. The witness only attests a recorded act.
export function deckAction(s:SpeeState,takes:readonly ExoTake[],care:Services,action:DeckAction,id?:string){
  if(s.phase!=='hangar'||s.hullWalk||s.player.y>.1||!Object.hasOwn(serviceOf,action)||serviceAt(s.player)!==serviceOf[action])return;
  const w=s.watch??newWatch(),x=s.space?.charts?.exchange;
  let text='';
  const h=s.shipLife??newLife();
  switch(action){
    case 'orbital':{
      const hunter=s.survivor?.hunter,hull=expeditionHull(s).id;
      if(!hunter||care.blooded!==true||hasLauncher(s))return;
      (w.launchers??=[]).push({hunter,hull});
      text='Module orbital monté · Drop Spear disponible en vol terrestre.';
      break;
    }
    case 'nurse':{
      if(!w.bins.aid)return;
      const message=admit(h);
      if(!message)return;
      w.bins.aid--;s.shipLife=h;text=message;
      break;
    }
    case 'commission':case 'standDown':case 'priority':{
      const message=yardOrder(s,h,action,id);
      if(!message)return;
      s.shipLife=h;text=message;
      break;
    }
    case 'delegate':{
      const c=h.crew??={enabled:false,started:null,deliveries:0,fatigue:0};
      c.enabled=!c.enabled;c.started=null;s.shipLife=h;
      text=c.enabled?'Quart confié à l’intendance. Une plaque reste réservée.':'Intendance suspendue.';break;
    }
    case 'gravity':
      h.gravity=h.gravity===.38?0:h.gravity===0?1:.38;
      s.shipLife=h;s.vertical=0;
      text='Gravité des ailes · '+h.gravity.toLocaleString('fr')+' g';break;
    case 'outside':
      if(!exitToHull(s))return;
      text='Sortie sur la coque. Longe attachée.';break;
    case 'fabricate':
      if(h.job!==null||h.patches>=3||!w.bins.plate)return;
      w.bins.plate--;h.job=s.time;s.shipLife=h;
      text='Une plaque confiée à la relève. Suis la fabrication aux machines.';break;
    case 'maskUp':
      if(s.mask||h.cycle||h.pressure!==1)return;
      s.mask=true;text='Masque en place. Sas prêt à être isolé.';break;
    case 'cycle':
      if(!s.mask||h.cycle||!inChamber(s))return;
      h.cycle=h.pressure===1?'vent':'fill';s.shipLife=h;
      text=h.cycle==='vent'?'Sas isolé. Décompression en cours.':'Sas isolé. Retour à la pression du bord.';break;
    case 'seal':
      if(h.pressure!==0||h.cycle||!h.patches||h.seal||!s.mask)return;
      h.seal=true;h.patches--;text='Joint de secours installé sur la coque. Retourne au sas.';break;
    case 'repair':{
      if(h.pressure!==0||h.cycle||!h.patches||!s.mask||!h.seal||!care.repair)return;
      const part=care.repair();
      if(!part)return;
      h.patches--;h.repairs++;text='Réparation effectuée · '+part;break;
    }
    case 'order':
      if(w.shift!=='off')return;
      w.shift='requested';text='Le verrou de soute bat. Forge sa bague, puis fixe-la au fret.';break;
    case 'make':
      if(w.shift!=='requested'||!w.bins.plate)return;
      w.bins.plate--;w.shift='forged';text='Bague forgée. Le verrou t’attend dans la soute.';break;
    case 'fit':
      if(w.shift!=='forged')return;
      w.shift='fitted';text='Verrou fixé. Porte la trace du quart au cercle du retour.';break;
    case 'rest':
      care.rest();text='Souffle et charge du masque rétablis.';break;
    case 'treat':
      if(care.whole||!w.bins.aid)return;
      w.bins.aid--;care.treat();text='Plaies traitées et trousse complétée.';break;
    case 'stow':{
      if(!x)return;
      const moved=units(x.hold);
      if(!moved||goods.every(k=>!x.hold[k]||w.bins[k]===binLimit))return;
      for(const k of goods){
        const n=Math.min(binLimit-w.bins[k],x.hold[k]);
        x.hold[k]-=n;w.bins[k]+=n;
      }
      text='Unités remises au clan · '+(moved-units(x.hold));break;
    }
    case 'power':
      if(!s.space||!w.bins.cell||availableCharge(s.space)>75||s.space.interstellar?.leg||s.space.voyage?.jump)return;
      w.bins.cell--;addCharge(s.space);text='Réserve de vol · +25 points';break;
    case 'call':
      if(w.pending||!id||!evidence(s,takes).includes(id))return;
      w.pending={id,start:s.time};text='Le témoin rejoint le cercle.';break;
    case 'replay':
      if(w.pending||!id||!w.marks.includes(id))return;
      w.pending={id,start:s.time,replay:true};text='Le témoin rappelle la trace gravée.';break;
    case 'dismiss':
      if(!w.pending)return;
      text=w.pending.replay?'Fin du souvenir.':'La pièce reste à son propriétaire.';
      w.pending=null;break;
    case 'inscribe':
      if(!w.pending||w.pending.replay||s.time-w.pending.start<riteTime||!evidence(s,takes).includes(w.pending.id))return;
      w.marks.push(w.pending.id);w.last=s.time;w.pending=null;text='Trace gravée devant le témoin.';break;
  }
  s.watch=w;
  return text;
}

export const shiftHint={off:'Prends le quart dans les quartiers.',requested:'Forge la bague du verrou.',forged:'Fixe la bague dans la soute.',fitted:'Le verrou tient.'};
export function deckOptions(s:SpeeState,takes:readonly ExoTake[],whole:boolean,damage?:string,blooded=false){
  const at=serviceAt(s.player),w=s.watch??newWatch(),log=s.space;
  const options:{action:DeckAction;title:string;id?:string;disabled:boolean}[]=[];
  const add=(action:DeckAction,title:string,disabled=false,id?:string)=>options.push({action,title,id,disabled});
  const h=s.shipLife??newLife();
  if(s.hullWalk||s.player.y>.1)return {at:undefined,options};
  switch(at){
    case 'engine':
      if(h.job!==null)add('fabricate','Fabrication · '+Math.ceil(jobDuration(h)-s.time+h.job)+' s',true);
      else add('fabricate',h.patches>=3?'Étagère pleine':w.bins.plate?'Commander un renfort · 1 plaque':'Plaque requise · voir la soute',!w.bins.plate||h.patches>=3);
      if(h.yard?.job)add('standDown','Rappeler l’équipe de réparation');
      else for(const task of serviceList(s,h)){
        add('commission',workName(task)+' · '+task.before+' % · '+(task.refused??'→ '+task.after+' % · 1 renfort'),!!task.refused,task.id);
      }
      add('priority','Consigne · '+yardModes[h.yard?.level??'manual']);
      add('gravity','Gravité · '+(h.gravity??1).toLocaleString('fr')+' g → '+(h.gravity===.38?'0':h.gravity===0?'1':'0,38')+' g');
      break;
    case 'lock':
      if(!s.mask)add('maskUp','Mettre le masque');
      else if(h.cycle)add('cycle','Pression · '+Math.round(100*h.pressure)+' %',true);
      else if(!inChamber(s))add('cycle','Éloigne-toi de la porte',true);
      else add('cycle',h.pressure?'Isoler et décompresser':'Repressuriser le sas');
      break;
    case 'caisson':
      if(!h.seal)add('seal',h.patches?'Installer le joint · 1 renfort':'Commander un renfort aux machines',!h.patches);
      else add('repair',damage?h.patches?'Réparer · '+damage:'Renfort requis aux machines':'Aucune avarie réparable',!damage||!h.patches);
      if(h.seal)add('outside',obstruction(s)??'Sortir sur la coque',!!obstruction(s));
      break;
    case 'quarters':
      if(w.shift==='off')add('order','Prendre le premier quart');
      add('rest','Reprendre son souffle');
      add('delegate',h.crew?.enabled?'Suspendre l’intendance':'Confier les réserves à l’intendance');break;
    case 'medical':{
      add('treat',whole?'Trousse pleine · aucune plaie':'Recevoir les soins · 1 pansement',whole||!w.bins.aid);
      const side=readyPatient(h);
      if(side)add('nurse','Soigner · '+crewName(side)+' · 1 pansement',!w.bins.aid);
      break;
    }
    case 'forge':
      if(w.shift==='requested')add('make','Forger la bague · 1 plaque',!w.bins.plate);
      if(s.survivor){
        const fitted=hasLauncher(s);
        add('orbital',fitted?'Drop Spear · Module installé':
          blooded?'Monter le module orbital · Drop Spear':'Drop Spear · Rang Blooded requis',fitted||!blooded);
      }
      break;
    case 'hold':{
      if(w.shift==='forged')add('fit','Fixer la bague du verrou');
      const cargo=log?.charts?.exchange?.hold;
      if(cargo&&units(cargo))add('stow','Ravitailler le clan · '+units(cargo),goods.every(k=>!cargo[k]||w.bins[k]===binLimit));
      if(log)add('power','Recharger le vaisseau · 1 cellule',!w.bins.cell||availableCharge(log)>75||!!log.interstellar?.leg||!!log.voyage?.jump);
      break;
    }
    case 'circle':{
      const list=evidence(s,takes),p=w.pending;
      if(p?.replay){
        add('dismiss','Quitter le souvenir');
      }else if(p){
        const left=Math.ceil(riteTime-s.time+p.start);
        add('inscribe',!list.includes(p.id)?'Pièce absente':left>0?'Le témoin approche · '+left+' s':'Graver la trace',left>0||!list.includes(p.id));
        add('dismiss','Reprendre la pièce');
      }else{
        for(const id of list)add('call','Présenter · '+proofName(id),false,id);
        for(const id of [...w.marks].reverse())add('replay','Revoir · '+proofName(id),false,id);
      }
    }
  }
  return {at,options};
}
