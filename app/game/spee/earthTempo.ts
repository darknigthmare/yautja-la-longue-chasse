import settings from '../data/earthRealtimeV1.json' with {type:'json'};
import {earthFieldHuntPending,type EarthFieldContract,type EarthFieldView} from '../systems/earthFieldContracts';
import type {EarthFieldHuntView} from '../systems/earthFieldHunts';
import {prideId} from './deltaPride';

const watchInterval=settings.secondsPerTurn;
export function reaction(h:EarthFieldHuntView){
  return h.phase!=='duel'?0:h.opening?watchInterval:watchInterval*1.6;
}
export function timed(c:EarthFieldContract,v:EarthFieldView){
  if(v.hunt?.phase==='duel')return reaction(v.hunt);
  if(c.id===prideId||earthFieldHuntPending(v))return 0;
  if(v.hivePressure!==undefined&&!v.completed.includes('cocons')||v.bodyHeat!==undefined||v.pack&&(
    v.pack.disobedient!==null||v.pack.order==='suivre'&&v.pack.members.some(m=>m.station!==v.x)||
    v.pack.order==='encercler'&&v.pack.members.some((m,i)=>m.station!==(i%2===0?3:4))))return watchInterval;
  const goal=c.goals[v.completed.length];
  if(goal?.beforeTurn!==undefined&&v.turn<goal.beforeTurn||
     goal?.window&&goal.at.x===v.x&&goal.at.lane===v.lane)return watchInterval;
  return c.hazards?.some(h=>(!h.until||!v.completed.includes(h.until))&&
    h.cells.some(p=>Math.abs(p.x-v.x)+Math.abs(p.lane-v.lane)<=1))?watchInterval:0;
}
