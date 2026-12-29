import {HOMEWORLD_GEOMETRY_V64} from '../systems/homeworldGeometryV64';
import {HOMEWORLD_INTERIORS_V64,homeworldInteriorForBuildingV64,
  type HomeworldInteriorV64} from '../systems/homeworldInteriorsV64';
import {BLOCKS,HOME,HOME_ID} from './exoHome';
import {countryOf} from './exoReserve';
import {surfaceFrame} from './exoTerrain';
import type {SpaceLog} from './space';

export const METRE=HOMEWORLD_GEOMETRY_V64.adultMetres/HOMEWORLD_GEOMETRY_V64.adultHeight;
export const entranceReach=HOMEWORLD_GEOMETRY_V64.doorApproachDistance*METRE;
export type CitySpot={x:number;z:number};
export type CityDoor=CitySpot & {id:string;place:string;district:string;name:string;room:HomeworldInteriorV64;
  angle:number;front:CitySpot;centre:CitySpot;hall:boolean;domestic:boolean;rise:number;face:number};

// Exterior coordinates are the centres of standing city buildings. These
// are bindings of this game's 3D city to its 2D interiors. A facade keeps
// its identity when a later street update adds another house nearby.
const entries:[string,string,number,number][]=[
  ['dock-control','quai',440,120],
  ['market-armory','marche',-353,128],
  ['market-canopy','marche',-279,128],
  ['deep-forge','forges',-138,152],
  ['undercity-refuge','refuge',88,192],
  ['trophy-mausoleum','esplanade',-498,10],
  ['training-hall','dojo',-265,-10],
  ['clan-lodge','soins',-160,22],
  ['enforcer-bastion','bastion',127,12],
  ['memory-vault','memoire',-426,-130],
  ['pit-gate','fosse',-255,-138],
  ['rite-sanctum','temple',-42,-176],
  ['throne-audience','trone',76,-138],
  ['convoy-workshop','quai',392.9,185],
  ['convoy-store','quai',456.6,279.2],
  ['convoy-south-shelter','quai',382.5,278.9],
  ['rampart-north-lodge','porte',276,-32],
  ['rampart-watch','remparts',284,190],
  ['rampart-south-lodge','remparts',247.3,120.3],
  ['residence-port-1','quai',493.9,209.4],
  ['residence-port-2','quai',343.6,185.5],
  ['residence-market-1','marche',-336.7,184.9],
  ['residence-market-2','marche',-394.7,133.3],
  ['residence-forges-1','forges',-103.1,82.3],
  ['residence-forges-2','forges',-184.8,87.2],
  ['residence-undercity-1','refuge',157.6,216.5],
  ['residence-undercity-2','refuge',69.3,152.3],
  ['residence-esplanade-1','esplanade',-458.9,70.4],
  ['residence-esplanade-2','esplanade',-469.7,-60.5],
  ['residence-terraces-1','dojo',-244.5,52.2],
  ['residence-terraces-2','dojo',-207.6,-33.2],
  ['residence-clans-1','soins',-129.8,69],
  ['residence-enforcers-1','bastion',99.2,-33.2],
  ['residence-memory-1','memoire',-465.2,-87.6],
  ['residence-arenas-1','fosse',-224.7,-93.7],
  ['residence-temple-1','temple',-68.4,-122.3],
  ['residence-temple-2','temple',-59.1,-83.9],
  ['residence-citadel-1','trone',37.7,-36.8],
  ['residence-convoy-works-1','quai',518.3,223.3],
  ['residence-convoy-works-2','quai',531,237.5],
  ['residence-rampart-walk-1','remparts',250.7,186.9],
  ['residence-terraces-3','dojo',-207.8,68.5],
  ['residence-terraces-4','dojo',-346.7,-5.8],
];
function entrance([id,place,x,z]:typeof entries[number]):CityDoor{
  const w=HOME.works.find(a=>a.at?.[0]===x&&a.at[1]===z&&(a.kind==='hall'||a.kind==='block'||a.kind==='ziggurat'))!;
  const room=homeworldInteriorForBuildingV64(id)!;
  // A hall and a small house both look down their own negative Z axis.
  // The door of the palace is in the foot, east of the stair.
  const pyramid=w.kind==='ziggurat',angle=pyramid?Math.PI:(w.turn??0)*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle);
  const base=w.kind==='block'?BLOCKS[w.form!][0]:undefined;
  const lateral=base?base[3]*w.r!:pyramid?-17:0;
  const depth=base?(base[1]-base[4])*w.r!:w.d!/2;
  const front={x:x+c*lateral+s*depth,z:z+s*lateral-c*depth};
  const face=w.crest==='dojo'?depth*.14:0;
  const name=room.title.split(' · ').at(room.title.endsWith(' · complexe public')?0:-1)!;
  const near=HOME.places.find(p=>p.id===place)!;
  return {id,place,room,name:name[0].toLocaleUpperCase('fr-FR')+name.slice(1),district:near.name,
    centre:{x,z},angle,front,hall:w.kind==='hall',domestic:room.kind==='domestic',face,
    rise:base?base[2]*w.r!:pyramid?3.66:w.h!,x:front.x+1.48*s,z:front.z-1.48*c};
}
export const cityDoors=entries.map(entrance);
export const byDoor=new Map(cityDoors.map(d=>[d.id,d]));
export const byService=new Map(HOMEWORLD_INTERIORS_V64.flatMap(r=>r.points.map(p=>[p.pointId,byDoor.get(r.buildingId)!] as const)));
export function citySpot(log?:SpaceLog):CitySpot|undefined{
  const e=log?.exo;
  if(!e||!e.onFoot||e.underground||e.body!==HOME.body||log?.interstellar?.systemId!==HOME_ID)return;
  const k=countryOf(HOME.body)!,at=surfaceFrame(e).up;
  const p=k.local(at.x*k.radius,at.y*k.radius,at.z*k.radius);
  if(p.far<=840)return {x:p.x,z:p.z};
}
export function approach(door:CityDoor,p:CitySpot){
  const u=p.x-door.front.x,v=p.z-door.front.z;
  const a=Math.sin(door.angle),b=Math.cos(door.angle);
  const distance=u*a-v*b;
  return distance>=.01&&distance<=1.48+entranceReach&&Math.abs(u*b+v*a)<1.55;
}
export function doorHere(log?:SpaceLog){
  const at=citySpot(log);
  if(!at||log!.exo!.altitude>.4)return;
  return cityDoors.find(d=>approach(d,at));
}
