import {cityTuning,hasCities,type City} from './exoCityPlan';
import {makeTerrain} from './exoTerrain';
import {seedOf,starSystem} from './starCatalog';
import {commodity,goods,holdLimit,units,type Exchange,type Good,type Stores} from './portMarket';
import type {SpaceLog} from './space';

/** Only the consequences of visits travel with the save. Buildings, the
 * street grid, professions and appearance remain reproducible from the site. */
type Parcel={from:number;to:number;good:Good;until:number};
export type Community={
  system:string;body:string;id:string;shift:number;population:number;stores:Stores;
  trust:number;alarm:number;works:number;trips:number;exchange:number;parcel?:Parcel;
  delivered?:number;claimed?:number;
};
export type CivicAction='dispatch'|'handOver'|'close'|`acquire-${Good}`|`deliver-${Good}`|`build-${Good}`;
export const shiftTicks=8*90;
export const storesLimit=24;
export const projects={plate:'Atelier de quartier',aid:'Dispensaire',cell:'Réseau électrique'};
export const gates=['Grande place','Porte haute','Porte basse','Porte du levant','Porte du couchant'];
const role={plate:'Intendant',aid:'Soigneur',cell:'Machiniste'};
const flag=(k:Good)=>1<<goods.indexOf(k);
const tally=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const capacity=(c:City)=>c.lots.length*18;
const speciality=(c:City)=>goods[c.seed%3];
const deficit=(c:City)=>goods[(c.seed+1)%3];
const drift=(c:City,k:Good)=>k===speciality(c)?2:k===deficit(c)?-1:0;
const clock=(log:Pick<SpaceLog,'biosphere'>)=>log.biosphere?.clock??0;

export function community(c:City,world:{system:string;body:string},ticks:number):Community{
  const stock=(k:Good)=>10+2*drift(c,k)+seedOf(c.id+k)%4;
  return {system:world.system,body:world.body,id:c.id,shift:Math.floor(ticks/shiftTicks),
    population:Math.floor(capacity(c)*(.63+(c.seed%21)/100)),stores:{plate:stock('plate'),aid:stock('aid'),cell:stock('cell')},
    trust:0,alarm:0,works:0,trips:0,exchange:0};
}
export function localCity(log:SpaceLog,c:City,world:{system:string;body:string}){
  const found=log.cityMemory?.find(v=>v.system===world.system&&v.id===c.id);
  if(found)return found;
  log.biosphere??={clock:0,regions:[],fraction:0};
  const item=community(c,world,clock(log));
  (log.cityMemory??=[]).push(item);
  return item;
}
export function publicOrder(r:Community){
  return r.alarm>=3?'Couvre-feu':!r.stores.cell?'Panne':!r.stores.aid?'Pénurie de soins':
    !r.stores.plate?'Chantiers à l’arrêt':r.works===7?'Prospérité':'Activité normale';
}
export const passage=(r:Community)=>r.alarm===0&&(r.trust>=4||!!r.parcel&&r.trust>=-2);
export function cityOffense(r:Community,guard:boolean){
  r.trust=Math.max(-12,r.trust-(guard?3:1));r.alarm=Math.min(8,r.alarm+(guard?3:1));
  if(guard)delete r.parcel;
}
export function honorNotice(r:Community,period:number){
  if(r.claimed!==undefined&&period<=r.claimed)return false;
  r.claimed=period;r.trust=Math.min(12,r.trust+3);r.alarm=Math.max(0,r.alarm-2);
  return true;
}
export function production(c:City,r:Community,k:Good){
  return drift(c,k)+(r.works&flag(k)?2:0)-(r.alarm>=3?1:0);
}
function tick(c:City,r:Community,n:number){
  for(const k of goods)r.stores[k]=tally(r.stores[k]+n*production(c,r,k),0,storesLimit);
  const max=capacity(c),gain=r.alarm>=3?-8:!r.stores.aid||!r.stores.cell?-3:!r.stores.plate?-1:r.works===7?4:1;
  r.population=tally(r.population+gain*n,Math.ceil(max/3),max);
  r.alarm=Math.max(0,r.alarm-n);r.shift+=n;
}
/** After eight shifts all alerts have decayed. Every remaining stock is
 * monotone, so 24 more shifts reach a fixed regime even after years away. */
export function settleCity(c:City,r:Community,ticks:number){
  const end=Math.floor(ticks/shiftTicks);
  if(r.parcel&&r.parcel.until<=ticks){delete r.parcel;r.trust=Math.max(-12,r.trust-1);}
  if(end<=r.shift)return;
  for(let n=0;n<8+storesLimit&&r.shift<end;n++)tick(c,r,1);
  if(end>r.shift)tick(c,r,end-r.shift);
}
export function residents(c:City,r:Community){
  const population=r.population/capacity(c),supply=!r.stores.cell?.23:!r.stores.plate?.68:1;
  return {traffic:tally((r.alarm>=3?.15:1)*supply*population,.09,1),
    outside:tally(population*(!r.stores.aid?.62:1)*(r.alarm>=3?.23:1),.08,1)};
}

/** The same post and watch have the same steward on every visit. */
function steward(c:City,post:number,shift:number){
  const watch=Math.floor(shift/4)%3,n=seedOf(c.id+'/'+post+'/'+watch);
  const {starts,links,ends}=cityTuning;
  const name=starts[n%starts.length]+links[(n>>>9)%links.length]+ends[(n>>>18)%ends.length];
  const craft=goods[(c.seed+post+watch)%3];
  return {watch,name,role:role[craft],seed:n/4294967296};
}
export function shiftFolk(c:City,r:Community){
  return c.posts.map((q,i)=>{
    const who=steward(c,i,r.shift);
    const sign=Math.sign(q.x)||1;
    return {...who,block:i,x:q.x-1.6*sign,z:q.z+.45,yaw:-Math.PI*.5*sign,
      stride:0,walk:0,inside:r.alarm>=3?1:0,along:0,way:1,speed:0};
  });
}
function course(c:City,r:Community,post:number){
  const offset=1+seedOf(c.id+'/'+r.trips+'/'+r.shift)%(c.posts.length-1);
  return (post+offset)%c.posts.length;
}

export function civicBoard(c:City,r:Community,x:Exchange,post:number,ticks:number){
  const reputation=r.trust>=8?'Allié':r.trust>=4?'Reconnu':r.trust<=-6?'Recherché':r.trust<0?'Suspect':'Étranger';
  const lines=goods.map((k,i)=>{
    const qty=r.stores[k],own=x.hold[k],rate=production(c,r,k);
    const price=(n:number)=>[4,5,7][i]+Math.floor((storesLimit-n)/4)+(r.alarm>=3?2:0);
    const ask=price(qty)+(r.trust<0?2:0),bid=price(qty+1)-2;
    const cost=6+(r.trust<0?4:0),built=!!(r.works&flag(k));
    return {k,qty,own,name:commodity[k],rate,ask,bid,built,project:projects[k],cost,
      buy:r.alarm<3&&qty>0&&x.credit>=ask&&units(x.hold)<holdLimit,
      sell:own>0&&qty<storesLimit&&x.credit+bid<=9999,
      build:!built&&qty>=4&&x.credit>=cost};
  });
  const to=r.parcel?.to??course(c,r,post),good=r.parcel?.good??speciality(c);
  const delivery={to,gate:gates[to],active:!!r.parcel,good,kind:commodity[good],
    canTake:!r.parcel&&r.delivered!==r.shift&&r.stores[good]>0&&r.alarm<3,
    canHand:!!r.parcel&&to===post&&r.parcel.until>ticks&&x.credit+5<=9999,
    seconds:r.parcel?Math.max(0,Math.ceil((r.parcel.until-ticks)/8)):180};
  return {steward:steward(c,post,r.shift),place:gates[post],credit:x.credit,hold:units(x.hold),lines,delivery,
    trust:r.trust,reputation,trips:r.trips,order:publicOrder(r),population:r.population,permit:passage(r),
    next:Math.ceil(((r.shift+1)*shiftTicks-ticks)/8)};
}

/** Only callable after the session has rechecked a terminal on foot.
 * Both the finite ship hold and the city are saved in the same slot. */
export function cityDeal(c:City,r:Community,x:Exchange,post:number,ticks:number,action:CivicAction){
  if(!c.posts[post]||!Number.isInteger(post))return;
  settleCity(c,r,ticks);
  const board=civicBoard(c,r,x,post,ticks),d=board.delivery;
  if(action==='dispatch'&&d.canTake){
    r.stores[d.good]--;
    r.parcel={from:post,to:d.to,good:d.good,until:ticks+2*shiftTicks};
    return 'Envoi scellé · '+d.gate+' · 3 min';
  }
  if(action==='handOver'&&d.canHand){
    delete r.parcel;r.delivered=r.shift;r.trips++;x.credit+=5;
    r.trust=Math.min(12,r.trust+2);
    const k=deficit(c);r.stores[k]=Math.min(storesLimit,r.stores[k]+2);
    return 'Envoi remis · +5 crédits · Confiance +2';
  }
  for(const q of board.lines){
    const k=q.k;
    if(action==='build-'+k&&q.build){
      r.works|=flag(k);r.stores[k]-=4;x.credit-=q.cost;r.trust=Math.min(12,r.trust+2);
      return q.project+' en service · '+q.name+' +2 par relève';
    }
    const buy=action==='acquire-'+k;
    if(buy?q.buy:action==='deliver-'+k&&q.sell){
      const diff=buy?1:-1;
      r.stores[k]-=diff;x.hold[k]+=diff;r.exchange++;
      x.credit+=buy?-q.ask:q.bid;
      if(!buy&&q.qty<4)r.trust=Math.min(12,r.trust+1);
      return q.name+' · '+(buy?'chargées en soute':'livrées au quartier');
    }
  }
}

const range=(n:number,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function validCommunities(log:Pick<SpaceLog,'cityMemory'|'biosphere'>){
  const data=log.cityMemory;
  if(data===undefined)return true;
  if(!Array.isArray(data)||!data.length||!log.biosphere)return false;
  const seen=new Set<string>(),ticks=clock(log);
  for(const r of data){
    if(!r||typeof r!=='object'||typeof r.system!=='string'||typeof r.body!=='string'||typeof r.id!=='string'||
      Object.keys(r).some(k=>!['system','body','id','shift','population','stores','trust','alarm','works','trips','exchange','parcel','delivered','claimed'].includes(k)))return false;
    const b=starSystem(r.system)?.bodies.find(n=>n.id===r.body);
    const at=r.id.split('/').slice(-3).map(Number);
    if(!b||!hasCities(b)||at.length!==3||!at.every(n=>range(n,20000,-20000))||seen.has(r.system+'#'+r.id))return false;
    seen.add(r.system+'#'+r.id);
    const c=makeTerrain(b,[],r.system).cities.inCell(at[0],at[1],at[2]);
    if(!c||r.id!==c.id||!range(r.shift,Math.floor(ticks/shiftTicks))||
      !range(r.trust,12,-12)||!range(r.works,7)||!range(r.alarm,8)||!range(r.trips)||!range(r.exchange)||
      !range(r.population,capacity(c),Math.ceil(capacity(c)/3))||
      !r.stores||Object.keys(r.stores).length!==3||!goods.every(k=>range(r.stores[k],storesLimit))||
      r.delivered!==undefined&&!range(r.delivered,r.shift)||
      r.claimed!==undefined&&!Number.isSafeInteger(r.claimed))return false;
    const p=r.parcel;
    if(p!==undefined&&(!p||Object.keys(p).length!==4||!range(p.from,4)||!range(p.to,4)||p.to===p.from||
      !goods.includes(p.good)||!range(p.until,ticks+2*shiftTicks,r.shift*shiftTicks+1)))return false;
  }
  return true;
}
