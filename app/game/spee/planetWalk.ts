import {cityIndexes,type Volume} from './planetObstacles.ts';
import {MAX_GRADE} from './planetOperation.ts';
import {scansActive,scanTop} from './planetScanContacts.ts';
import {surfacePoint} from './planetSurface.ts';
import type {LatLon} from './planetGeodesy.ts';

export type Deck=Volume['kind']|'scan'|'train'|'tunnel';
export type Turn=LatLon & {level?:number};
export type Footing={altitude:number;deck?:Deck};
export const deckName={inside:'Intérieur simulé',steps:'Escalier',bridge:'Pont',roof:'Toiture',quay:'Quai',train:'À bord de la rame',tunnel:'Tunnel OSM',scan:'Relevé 3D'};
const body=.42;

function solids(p:LatLon,radius:number,visit:(volume:Volume)=>void){
  for(const d of cityIndexes(p.lat,p.lon,radius+1)){
    const {x,z}=d.locate(p.lat,p.lon);
    d.volumes(x,z,radius,visit,false,p);
  }
}

// Test a vertical band in MSL. A deck below the feet does not obstruct the
// walker, the camera or the drum. Higher faces of that same mesh still do.
export function occupiedAt(p:LatLon,low:number,high:number,radius:number){
  let hit=false;
  solids(p,radius,v=>{if(v.base<=high&&(v.peak??v.top)>=low)hit=true;});
  return hit||scansActive()&&scanTop({...p,altitude:low},radius,0,high-low)!==null;
}

// The foot ray selects the highest reachable floor, never the top of the
// building or an arbitrary point on a vertical wall. Check the entire body
// separately, including the first tread above a connected slope.
export function footing(p:LatLon,previous:number,distance:number,leavingDeck=false,ground=surfacePoint(p.lat,p.lon)):Footing|undefined{
  const climb=distance*MAX_GRADE+.00001;
  const step=Math.max(.24,climb);
  const ceiling=previous+step,below=Math.max(previous-step,ground.height-.01);
  let y=ground.wet||Math.abs(ground.height-previous)>(leavingDeck?step:climb)?-Infinity:ground.height;
  let deck:Deck|undefined;
  const candidates:Volume[]=[];
  solids(p,body,v=>{
    candidates.push(v);
    if(v.inside&&v.grade<=MAX_GRADE&&v.top>=below&&v.top<=ceiling&&v.top>y){
      y=v.top;deck=v.kind;
    }
  });
  const scans=scansActive();
  if(scans&&below<=ceiling){
    const floor=scanTop({...p,altitude:previous},0,below-previous,step,MAX_GRADE);
    if(floor!==null&&floor>y+.001){y=floor;deck='scan';}
  }
  if(!Number.isFinite(y))return;
  // 42 cm * tan(35°) = 29.4 cm. The lower clearance allows an uphill
  // leading foot, but stops a vertical obstacle before the body reaches it.
  for(const v of candidates)if(v.base<=y+2.4&&v.top>=y+.302)return;
  if(scans&&scanTop({...p,altitude:y},body,.302,2.4)!==null)return;
  return {altitude:y,deck};
}

export function levelAt(p:LatLon,altitude:number){
  const level=footing(p,altitude,0,true);
  return level?.deck&&Math.abs(level.altitude-altitude)<.001?level.deck:undefined;
}
