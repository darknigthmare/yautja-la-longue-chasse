import type {SpeeState} from './simulation';
import type {ExoTake} from './exoTrophies';
import {benches,clanRoom,serviceNames} from './clanDeck';
import {goods,units,type Stores} from './portMarket';
import {resolveSite,validReport} from './places';
import {consignment} from './freight';

export type Service=keyof typeof serviceNames|'circle';
export const places={...serviceNames,circle:'Cercle du retour',bridge:'Passerelle',trophies:'Trophées',gate:'Hangar'};
export type Stop=keyof typeof places;
export const stops:Record<Stop,{x:number;z:number}>={
  gate:{x:0,z:17},bridge:{x:-29.4,z:43},trophies:{x:0,z:43},circle:{x:0,z:85.5},
  medical:{x:-10.3,z:61.3},forge:{x:10.3,z:61.3},quarters:{x:-16.9,z:61.3},hold:{x:16.9,z:61.3}
};
export const riteTime=5,markLimit=128,binLimit=12;
export type Watch={
  // A single retaining ring moves from the forge to the freight lock.
  shift:'off'|'requested'|'forged'|'fitted';
  bins:Stores;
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
export function validWatch(w:Watch,time:number){
  const date=(n:number)=>Number.isFinite(n)&&n>=0&&n<=time;
  if(!shape(w,['shift','bins','marks','pending','last'])||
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
  const b=benches.find(b=>b.room===room&&Math.hypot(p.x-b.x,p.z-b.z)<=3.35);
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
export type DeckAction='order'|'rest'|'treat'|'make'|'fit'|'stow'|'call'|'replay'|'inscribe'|'dismiss'|'power';
export type Services={rest:()=>void;treat:()=>void;whole:boolean};
const serviceOf:Record<DeckAction,Service>={
  order:'quarters',rest:'quarters',treat:'medical',make:'forge',fit:'hold',stow:'hold',
  call:'circle',replay:'circle',inscribe:'circle',dismiss:'circle',power:'hold',
};
// Commands are checked at the actual position, even when a panel from an
// earlier frame remains on screen. The witness only attests a recorded act.
export function deckAction(s:SpeeState,takes:readonly ExoTake[],care:Services,action:DeckAction,id?:string){
  if(s.phase!=='hangar'||!Object.hasOwn(serviceOf,action)||serviceAt(s.player)!==serviceOf[action])return;
  const w=s.watch??newWatch(),x=s.space?.charts?.exchange;
  let text='';
  switch(action){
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
      if(!s.space||!w.bins.cell||(s.space.reserve??100)>75)return;
      w.bins.cell--;s.space.reserve=(s.space.reserve??0)+25;text='Réserve de vol · +25 points';break;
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
export function deckOptions(s:SpeeState,takes:readonly ExoTake[],whole:boolean){
  const at=serviceAt(s.player),w=s.watch??newWatch(),log=s.space;
  const options:{action:DeckAction;title:string;id?:string;disabled:boolean}[]=[];
  const add=(action:DeckAction,title:string,disabled=false,id?:string)=>options.push({action,title,id,disabled});
  switch(at){
    case 'quarters':
      if(w.shift==='off')add('order','Prendre le premier quart');
      add('rest','Reprendre son souffle');break;
    case 'medical':add('treat',whole?'Trousse pleine · aucune plaie':'Recevoir les soins · 1 pansement',whole||!w.bins.aid);break;
    case 'forge':
      if(w.shift==='requested')add('make','Forger la bague · 1 plaque',!w.bins.plate);
      break;
    case 'hold':{
      if(w.shift==='forged')add('fit','Fixer la bague du verrou');
      const cargo=log?.charts?.exchange?.hold;
      if(cargo&&units(cargo))add('stow','Ravitailler le clan · '+units(cargo),goods.every(k=>!cargo[k]||w.bins[k]===binLimit));
      if(log?.reserve!==undefined)add('power','Recharger le vaisseau · 1 cellule',!w.bins.cell||log.reserve>75);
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
