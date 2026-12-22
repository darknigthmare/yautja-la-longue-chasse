import { geoToENU, MONACO, type GeoPoint } from './geo';
import { RIVIERA_DISTRICTS, RIVIERA_ID, osmRegion } from './osm';

const [west,south,east,north]=osmRegion({...MONACO,id:RIVIERA_ID})!.bounds;
const center={lon:(east+west)*.5,lat:(south+north)*.5,altitude:0};
const corner=geoToENU({lon:east,lat:north,altitude:0},center);
const km=(m:number)=>(m/1000).toFixed(1).replace('.',',');

export const districtNames=['Port Hercule','Cap-d’Ail','Roquebrune'] as const;
export const rivieraFrame={
  center,
  width:2*corner.east,
  height:2*corner.north,
  caption:'Visées · '+km(2*corner.east)+' × '+km(2*corner.north)+' km',
  // Coordinates inside the cartographic texture, north pointing upwards.
  stops:RIVIERA_DISTRICTS.map(p=>[(p.lon-west)/(east-west),(north-p.lat)/(north-south)]),
};

export function isRiviera(point: GeoPoint & {id?:string}) {
  return point.id===RIVIERA_ID;
}

// A probe keeps the mission id, but its own coordinates must stay selectable.
export function isRivieraOrigin(point: GeoPoint & {id?:string}) {
  return isRiviera(point)&&point.lon===MONACO.lon&&point.lat===MONACO.lat;
}
