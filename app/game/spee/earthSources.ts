import {worldCover} from './worldCover.ts';
import {earthBudget} from './earthBudget.ts';
import {setGlobeDetailOnline} from './globeDetail.ts';
import {planetStreets} from './planetStreets.ts';
import {setPlanetDEMOnline} from './planetDEM.ts';

// Three independent bits: 1 imagery, 2 streets, 4 relief. Never persist destinations or File handles.
// The digit of v1 knew no relief: what it says of the other two still holds.
const key='spee.maps.v2',older='spee.maps.v1';
let enabled=7;
function remember(mask:number,on:boolean){
  enabled=on?enabled|mask:enabled&~mask;
  try{localStorage.setItem(key,String(enabled));}catch{/* Session only. */}
}

export function startEarthSources(eco:boolean){
  try{
    const value=localStorage.getItem(key),old=localStorage.getItem(older);
    enabled=value!==null&&/^[0-7]$/.test(value)?Number(value):old!==null&&/^[0-3]$/.test(old)?Number(old)+4:7;
  }catch{enabled=7;}
  earthBudget.quality(eco);
  earthBudget.pause(false);
  setGlobeDetailOnline(!!(enabled&1));
  worldCover.toggle(!!(enabled&1));
  setPlanetDEMOnline(!!(enabled&4));
  if(enabled&2)planetStreets.select('world');
  else planetStreets.close();
}
export function chooseRelief(on:boolean){
  remember(4,on);
  setPlanetDEMOnline(on);
}
export function chooseSatellite(on:boolean){
  remember(1,on);
  setGlobeDetailOnline(on);worldCover.toggle(on);
}
export function chooseStreets(files:'world'|ArrayLike<File>|null){
  if(files===null||files==='world')remember(2,files==='world');
  planetStreets.select(files);
}
export function leaveEarthFlight(){
  setPlanetDEMOnline(!!(enabled&4));
  planetStreets.close();
  if(enabled&2)planetStreets.select('world');
}
