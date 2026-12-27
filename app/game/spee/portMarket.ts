import type {SpaceLog} from './space';
import {seedOf,STAR_SYSTEMS} from './starCatalog';

// The thirteen registered docks are clearing houses. Outlying relays draw
// from one of them, so visiting new addresses cannot create infinite stock.
export const ports=STAR_SYSTEMS.flatMap(s=>s.bodies.filter(b=>b.kind==='station'&&b.id===s.entry)
  .map(b=>({station:b.id,system:s.id,port:b.name,name:s.name})));
export const goods=['plate','aid','cell'] as const;
export type Good=typeof goods[number];
export const commodity={plate:'Plaques',aid:'Pansements',cell:'Cellules'};
export type Stores=Record<Good,number>;
export type Trade=`acquire-${Good}`|`deliver-${Good}`;
export type Exchange={tick:number;credit:number;hold:Stores;stock:Record<string,Stores>};
export const holdLimit=8,stockLimit=48,period=120;
const maxCredit=9999;
export const units=(s:Stores)=>s.plate+s.aid+s.cell;
const hub=(station:string)=>ports.find(p=>p.station===station)??ports[seedOf('hub/'+station)%ports.length];
function triple(f:(k:Good)=>number):Stores{return {plate:f('plate'),aid:f('aid'),cell:f('cell')};}
const production=(station:string,k:Good)=>{
  const offset=(ports.findIndex(p=>p.station===station)+goods.indexOf(k))%3;
  return offset===0?2:offset===1?-1:0;
};
const clamp=(v:number)=>Math.max(0,Math.min(stockLimit,v));
export function openExchange(log:SpaceLog,time:number){
  const charts=log.charts??={observations:{},completed:[]};
  const tick=Math.floor(time/period);
  const x:Exchange=charts.exchange??={tick,credit:28,hold:triple(()=>0),
    stock:Object.fromEntries(ports.map(({station:id})=>[id,triple(k=>18+production(id,k)*6+seedOf(id+k)%7)]))};
  settle(x,time);
  return x;
}

// Off-screen supply and demand have constant net rates. A long journey costs
// the same as a single tick. Settlement is lazy, on opening or using a desk.
export function settle(x:Exchange,time:number){
  const tick=Math.floor(time/period);
  if(tick<=x.tick)return;
  for(const {station} of ports)for(const k of goods)
    x.stock[station][k]=clamp(x.stock[station][k]+(tick-x.tick)*production(station,k));
  x.tick=tick;
}
function exact(v:unknown,keys:readonly string[]){
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
}
export function validExchange(raw:unknown):raw is Exchange{
  if(!exact(raw,['hold','stock','credit','tick']))return false;
  const x=raw as Exchange,range=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max;
  const store=(s:Stores)=>exact(s,goods)&&goods.every(k=>range(s[k],stockLimit));
  return range(x.tick,Math.floor(1e10/period))&&range(x.credit,maxCredit)&&store(x.hold)&&units(x.hold)<=holdLimit&&
    exact(x.stock,ports.map(p=>p.station))&&ports.every(p=>store(x.stock[p.station]));
}
function quote(k:Good,n:number){
  // Price the marginal unit. After buying at n and selling at n-1, the
  // spread is always two, even at a price break.
  const base={plate:3,aid:4,cell:6}[k];
  const price=(qty:number)=>base+Math.floor((stockLimit-qty)/6);
  return {ask:price(n),bid:price(n+1)-2};
}
export function portBoard(log:SpaceLog){
  const x=log.charts?.exchange,here=log.interior?.station;
  if(!x||!here)return;
  const port=hub(here);
  return {port,credit:x.credit,used:units(x.hold),lines:goods.map(k=>{
    const n=x.stock[port.station][k],{ask,bid}=quote(k,n);
    let buyer=port,best=bid;
    for(const other of ports){
      const qty=x.stock[other.station][k],sale=quote(k,qty).bid;
      if(qty<stockLimit&&sale>best){buyer=other;best=sale;}
    }
    return {k,n,ask,bid,own:x.hold[k],rate:production(port.station,k),buyer,best,
      buy:n>0&&x.credit>=ask&&units(x.hold)<holdLimit,
      sell:x.hold[k]>0&&n<stockLimit&&x.credit+bid<=maxCredit};
  })};
}
// Only the physical market terminal calls this function. Prices are always
// read back from stock at execution time, never from the displayed quote.
export function trade(log:SpaceLog,action:Trade,time:number){
  const x=log.charts?.exchange;
  if(!x||log.interior?.panel!=='market')return false;
  settle(x,time);
  const desk=portBoard(log);
  if(!desk)return false;
  const q=desk.lines.find(v=>action==='acquire-'+v.k||action==='deliver-'+v.k);
  if(!q)return false;
  const buy=action==='acquire-'+q.k;
  if(buy?!q.buy:!q.sell)return false;
  const delta=buy?1:-1;
  x.credit+=buy?-q.ask:q.bid;
  x.stock[desk.port.station][q.k]-=delta;
  x.hold[q.k]+=delta;
  return true;
}
export function supplyPort(log:SpaceLog,time:number,item:string,count:number){
  const station=log.interior!.station,x=openExchange(log,time);
  const k=item==='modules médicaux'?'aid':item==='balises'?'cell':'plate';
  const stock=x.stock[hub(station).station];
  stock[k]=clamp(stock[k]+count);
  // One receipt funds a finite amount of further trade, even in a full port.
  x.credit=Math.min(maxCredit,x.credit+count);
}
