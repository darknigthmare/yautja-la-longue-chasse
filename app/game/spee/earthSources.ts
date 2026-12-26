import {earthBudget} from './earthBudget.ts';
import {setGlobeDetailOnline} from './globeDetail.ts';
import {planetStreets} from './planetStreets.ts';

// The two bits are independent. Never persist destinations or File handles.
const key='spee.maps.v1';
let enabled=3;
function remember(mask:number,on:boolean){
  enabled=on?enabled|mask:enabled&~mask;
  try{localStorage.setItem(key,String(enabled));}catch{/* Session only. */}
}

export function startEarthSources(eco:boolean){
  try{
    const value=localStorage.getItem(key);
    enabled=value!==null&&/^[0-3]$/.test(value)?Number(value):3;
  }catch{enabled=3;}
  earthBudget.quality(eco);
  earthBudget.pause(false);
  setGlobeDetailOnline(!!(enabled&1));
  if(enabled&2)planetStreets.select('world');
  else planetStreets.close();
}
export function chooseSatellite(on:boolean){
  remember(1,on);
  setGlobeDetailOnline(on);
}
export function chooseStreets(files:'world'|ArrayLike<File>|null){
  if(files===null||files==='world')remember(2,files==='world');
  planetStreets.select(files);
}
export function leaveEarthFlight(){
  planetStreets.close();
  if(enabled&2)planetStreets.select('world');
}
