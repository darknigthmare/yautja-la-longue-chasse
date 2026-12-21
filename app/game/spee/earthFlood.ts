import data from './data/earthRegister.json' with {type:'json'};
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import type {Register} from './earthRegister.ts';
import type {PlanetFlight} from './planetFlight.ts';

// Local training courses in metres east and south of the marked landing point.
// The cycle is driven only by the active expedition clock, never Date.now().
const profiles:Record<number,readonly [string,number,number]>={
  1:['Crue',1.45,72],2:['Marée',1.82,96],3:['Crue',1.21,86],5:['Canal',1.14,74],
  7:['Crue',1.64,82],8:['Mousson',1.32,88],10:['Geyser',2.4,49],14:['Marée',1.73,96],
};
export const WADE=.42;
export const BANK=16;
export function fieldPoint(origin:LatLon,east:number,south:number):LatLon{
  const {lat,lon}=advanceGeo(origin,Math.atan2(east,-south),Math.hypot(east,south));
  return {lat,lon};
}
export function localPoint(origin:LatLon,p:LatLon){
  const inv=inverseGeo(origin,p);
  return {x:Math.sin(inv.heading)*inv.metres,z:-Math.cos(inv.heading)*inv.metres};
}
const smooth=(u:number)=>u*u*(3-2*u);
const refuges=data.sites.map(s=>fieldPoint(s,20,22));
export function floodFor(r?:Pick<Register,'trip'>,offset=0){
  const t=r?.trip;
  if(!t||!profiles[t.id])return;
  const site=data.sites[t.id-1],[name,peak,period]=profiles[t.id];
  const elapsed=t.elapsed+offset,clock=elapsed%period;
  const a=period*.22,b=period*.32,c=period*.44,d=period*.70,e=period*.84;
  const current=clock<a?'low':clock<b?'alert':clock<c?'rise':clock<d?'high':clock<e?'fall':'low';
  const next=clock<a?a:clock<b?b:clock<c?c:clock<d?d:clock<e?e:period+a;
  const amount=current==='rise'?smooth((clock-b)/(c-b)):current==='high'?1:current==='fall'?smooth((e-clock)/(e-d)):0;
  const steam=t.id===10,crest=peak*amount;
  // Each closure and reopening has a unique, reproducible revision. Storing
  // the clock is sufficient to replay it after reload, without running a timer.
  const closed=crest>=WADE;
  const revision=2*Math.floor(elapsed/period)+(closed?1:clock>d?2:0);
  return {site,name,phase:current,steam,clock,period,crest,closed,remaining:next-clock,revision,
    refuge:refuges[t.id-1],width:steam?3.8:5.2,wait:current==='low'?0:e-clock} as const;
}
export type Flood=NonNullable<ReturnType<typeof floodFor>>;
export function channel(f:Flood,x:number){
  return 22+1.15*Math.sin(.28*x+f.site.id*.76);
}
export function fieldDepth(f:Flood,x:number,z:number){
  const v=(z-channel(f,x))/f.width;
  return f.crest*Math.max(0,1-v*v)*Math.min(1,Math.max(0,(BANK-Math.abs(x))*.5));
}
export function floodAt(f:Flood,p:LatLon){
  if(!f.crest||Math.abs(p.lat-f.site.lat)>.001||Math.abs(p.lon-f.site.lon)>.002)return 0;
  const {x,z}=localPoint(f.site,p);
  return fieldDepth(f,x,z);
}
export function floodBlock(f:Flood|undefined,from:LatLon,to:LatLon){
  if(!f?.closed)return false;
  const depth=floodAt(f,to);
  // A rising channel may catch a stationary hunter. Allow every step back
  // towards shallower ground, including a traverse to the end of the bar.
  return depth>=WADE&&depth>floodAt(f,from)+1e-6;
}
export function shelterReading(f:Flood,player:LatLon&{heading:number}){
  const p=inverseGeo(player,f.refuge),a=p.heading-player.heading;
  return {inside:p.metres<=3,metres:p.metres,bearing:Math.atan2(Math.sin(a),Math.cos(a))};
}
export function waitAtRefuge(r:Register,p:PlanetFlight){
  if(!p.onFoot||!p.mask||p.auto||p.recall||p.operation||!r.trip)return '';
  const f=floodFor(r);
  if(!f?.wait||!shelterReading(f,p).inside)return '';
  // The protected rest ends just inside low water. Replaying L cannot spend
  // another cycle. No exposure or active equipment during this interval.
  const seconds=f.wait+.01;
  p.cloak=p.thermal=false;
  p.charge=Math.min(100,p.charge+1.6*seconds);
  p.jd+=seconds/86400;
  p.time+=seconds;
  r.trip.elapsed+=seconds;
  if(p.obstacle==='flood')delete p.obstacle;
  return 'Passage ouvert · Repos '+Math.ceil(seconds)+' s';
}
