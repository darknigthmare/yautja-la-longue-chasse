import type {SpaceLog} from './space';
import {seedOf,starSystem,STAR_SYSTEMS} from './starCatalog';
import {frontierOwner} from './frontier';

// A signed-off shipment is retained, never evicted to make it payable again.
// Only an origin is serialized. Contents, quantity and recipient are derived.
export type Freight={aboard:string|null;delivered:string[];used:number};
export const FREIGHT_LIMIT=128;
const depots=STAR_SYSTEMS.flatMap(s=>s.bodies.filter(b=>b.kind==='station'&&b.id===s.entry)
  .map(b=>({station:b.id,system:s.id,port:b.name,name:s.name})));
const supplies=['filtres','balises','réservoirs','modules médicaux'] as const;

export function consignment(id:string){
  const source=depots.find(d=>d.station===id);
  const owner=source?.system??frontierOwner(id);
  if(!owner)return;
  const origin=starSystem(owner)?.bodies.find(n=>n.id===id&&n.kind==='station');
  if(!origin)return;
  const ports=depots.filter(d=>d.system!==owner);
  if(!ports.length)return;
  const seed=seedOf('cargo-1/'+id);
  const target=ports[seed%ports.length];
  const count=2+((seed>>>8)%5),item=supplies[(seed>>>16)%supplies.length];
  return {id,from:origin.name,target,count,item};
}

export function validFreight(x:unknown):x is Freight{
  if(!x||typeof x!=='object'||Array.isArray(x))return false;
  const f=x as Freight;
  return Object.keys(f).length===3&&Array.isArray(f.delivered)&&f.delivered.length<=FREIGHT_LIMIT&&
    Number.isInteger(f.used)&&f.used>=0&&f.used<=f.delivered.length&&
    new Set(f.delivered).size===f.delivered.length&&
    f.delivered.every(id=>typeof id==='string'&&!!consignment(id))&&
    (f.aboard===null||typeof f.aboard==='string'&&f.delivered.length<FREIGHT_LIMIT&&
      !f.delivered.includes(f.aboard)&&!!consignment(f.aboard));
}

export function freightDesk(log:SpaceLog){
  const f=log.charts?.freight,station=log.interior?.station;
  if(!station)return;
  const load=f?.aboard?consignment(f.aboard):undefined;
  const eligible=!load&&!f?.delivered.includes(station)&&(f?.delivered.length??0)<FREIGHT_LIMIT;
  const received=(f?.delivered??[]).reduce((total,origin)=>{
    const bill=consignment(origin);
    return total+(bill?.target.station===station?bill.count:0);
  },0);
  return {load,offer:eligible?consignment(station):undefined,received,
    arrival:load?.target.station===station,home:load?.id===station};
}
export type FreightAction='seal'|'unload'|'return-load';

// stationAction checks physical proximity, panel, cart and mooring first.
export function handleFreight(log:SpaceLog,action:FreightAction){
  const desk=freightDesk(log);
  if(!desk)return false;
  if(action==='seal'){
    if(!desk.offer)return false;
    const c=log.charts??={observations:{},completed:[]};
    const f=c.freight??={aboard:null,delivered:[],used:0};
    f.aboard=desk.offer.id;
    return true;
  }
  const f=log.charts?.freight;
  if(!f?.aboard)return false;
  if(action==='unload'&&desk.arrival)f.delivered.push(f.aboard);
  else if(action!=='return-load'||!desk.home)return false;
  f.aboard=null;
  return true;
}

export function redeemFreight(log:SpaceLog){
  const f=log.charts?.freight,ship=log.interstellar;
  if(!f||f.delivered.length<=f.used||!ship||log.exo||log.interior||
     ship.mode!=='coast'||ship.leg||ship.charge>75)return false;
  ship.charge+=25;
  ship.warning='Bon de fret utilisé · +25 %';
  f.used++;
  return true;
}
