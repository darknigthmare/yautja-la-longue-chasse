import {
  guestResidentV150,guestsInSceneV150,houseDoorApproachV150,planVillageRouteV150,pointAlongV150,
  GUEST_STAY_SECONDS_V150 as stay,GUEST_SPEED_V150 as speed,routeLengthV150,
} from '../systems/residenceLifeV150';
import {houseV149,houseBuildingIdV149,type ResidenceStateV149} from '../systems/residenceV149';
import type {HomeworldRegionStateV68 as Run} from '../systems/homeworldRegionsV68';
import {byRegion,villageEntry,type RegionId} from './regionalLand';
import type {Travels} from './regionalTravels';

/** The keeper leaves the origin village during an exchange. In the host
 * village the visit runs all the way from the end of the corniche to
 * the native threshold. The third place is reserved for this visitor. */
export type Envoy={from:RegionId;home:string;run:string;tick:number};
const hostRegion=(home:string)=>houseV149(home)?.regionId as RegionId|undefined;
const path=(home:string)=>{
  const region=hostRegion(home),door=houseDoorApproachV150(home);
  return region&&door?planVillageRouteV150(region,villageEntry,door):null;
};
const space={x:439,y:498};
const foreignID='foreign-keeper';
export function canSend(b:Travels,origin:RegionId){
  const home=b.house.activeResidenceId;
  if(!home||origin===hostRegion(home)||!byRegion.has(origin)||!b.trips[origin])return false;
  const book=b.trips[origin]!;
  return book.serial>1||book.run.reported;
}
export function approachVisit(b:Travels,r:Run){
  const q=b.envoy;
  if(!q||r.runId!==q.run||r.tick<q.tick)return;
  const route=path(q.home),who=guestResidentV150(q.from,'keeper');
  if(!route||!who)return;
  const length=routeLengthV150(route),duration=length/speed,time=(r.tick-q.tick)/60;
  const end=2*duration+stay;
  if(time>=end)return;
  const inRoom=time>=duration&&time<duration+stay;
  const position=time<duration?pointAlongV150(route,time*speed):inRoom?space:pointAlongV150(route,(end-time)*speed);
  return {who,from:q.from,stage:inRoom?'present':time<duration?'arriving':'leaving',
    remainingSeconds:(inRoom?duration+stay:time<duration?duration:end)-time,
    position:{residentId:foreignID,label:who.name,...position,inside:inRoom,moving:!inRoom}};
}
export function sendVisitor(b:Travels,r:Run,from:RegionId){
  const home=b.house.activeResidenceId;
  if(!home||b.envoy||!canSend(b,from)||r.regionId!==hostRegion(home)||!path(home))return false;
  b.envoy={home,from,run:r.runId,tick:r.tick};
  return true;
}
export function visitRoster(b:Travels,r:Run){
  const visits=b.life.visits.length?guestsInSceneV150(b.life,r):[];
  const q=b.envoy;
  if(!q)return visits;
  if(q.from===r.regionId&&r.zone==='village')visits.push({x:0,y:0,residentId:'keeper',inside:true,moving:false,label:''});
  const guest=approachVisit(b,r);
  if(guest&&(r.zone==='village'||guest.position.inside&&r.buildingId===houseBuildingIdV149(houseV149(q.home)!)))
    visits.push(guest.position);
  return visits;
}
export function updateEnvoy(b:Travels,r:Run){
  const q=b.envoy;
  if(!q)return;
  if(b.house.activeResidenceId!==q.home){delete b.envoy;return;}
  if(hostRegion(q.home)!==r.regionId)return;
  if(q.run!==r.runId||!approachVisit(b,r))delete b.envoy;
}
export function validVisitors(b:Travels){
  const guest=b.envoy,home=b.house.activeResidenceId;
  if(guest!==undefined){
    if(!guest||Object.keys(guest).length!==4||!home||home!==guest.home||!Number.isSafeInteger(guest.tick)||guest.tick<0||
       !canSend(b,guest.from))return false;
    const run=b.trips[hostRegion(home)!]?.run;
    if(!run||guest.run!==run.runId||guest.tick>run.tick)return false;
  }
  const slots=new Set<string>(),names=new Set<string>();
  if(b.life.visits.length+Number(!!guest)>2)return false;
  for(const a of b.life.visits){
    if(!home||home!==a.houseId||names.has(a.guestId)||a.stage==='done')return false;
    names.add(a.guestId);
    if(a.stage==='invited')continue;
    const r=b.trips[hostRegion(home)!]?.run;
    if(!r||a.runId!==r.runId||a.startTick===null||a.startTick<0||a.startTick>r.tick||!a.place||slots.has(a.place))return false;
    slots.add(a.place);
  }
  return !occupied(b.house)||!slots.has('threshold');
}
const occupied=(h:ResidenceStateV149)=>h.objects.some(o=>o.location.kind==='room'&&o.location.houseId===h.activeResidenceId&&o.location.slotId==='arrival');
