import { geoToECEF, geoToENU, localFrame, MONACO, type Site } from './geo.ts';
import type { BuildingStyle,Cover,Land,StreetStyle } from './osmStyles.ts';
import type { NamedStreet, Place } from './planetNames.ts';
import type { OSMExtract } from './osmImport.ts';
import source from './data/osm.json' with { type: 'json' };
import cap from './data/osm-cap-d-ail.json' with { type: 'json' };
import roquebrune from './data/osm-roquebrune.json' with { type: 'json' };
import riviera from './data/osm-riviera.json' with { type: 'json' };
import newYork from './data/osm-new-york.json' with { type: 'json' };
import singapore from './data/osm-singapore.json' with { type: 'json' };
import vaduz from './data/osm-vaduz.json' with { type: 'json' };
import baltimore from './data/osm-baltimore.json' with { type: 'json' };

type Coordinates = number[];
type Outline = { id: string | number; ring: Coordinates[]; holes?: Coordinates[][] };
type Extract = {
  id: string;
  name: string;
  date: string;
  bounds: number[];
  origin: Coordinates;
  buildings: (Outline & BuildingStyle & { height: number })[];
  parks: (Outline & {cover?:Cover})[];
  water: (Outline & {kind?:string})[];
  /** Rock, ice, sand, fields and marshes of the tiles. */
  lands?: { kind: Land; ring: number[][]; holes?: number[][][] }[];
  /** The survey tells water from land everywhere inside its bounds. */
  hydro?: boolean;
  roads: (StreetStyle & { id: string | number; line: Coordinates[]; width: number; kind: string; bridge?: boolean })[];
  trees: Coordinates[];
  /** Paved ground surveyed as an area: squares and forecourts, and the platforms of the stations. */
  squares?: { kind: 'square'|'platform'; ring: number[][]; holes?: number[][][] }[];
  /** Street furniture: its kind in `fittings`, longitude, latitude. */
  fittings?: [number, number, number][];
  /** Settlements, quarters, landmarks and summits the tiles name. */
  places?: Place[];
  streets?: NamedStreet[];
};
// Imported maps are selected by content ID only. Installing a different
// survey can never change the terrain of an existing coordinate save.
export const localMaps = new Map<string,Site>();
export const localRegions = new Map<string,OSMExtract>();
const regions = [source, cap, roquebrune, newYork, singapore, vaduz, baltimore] as Extract[];
export const osmOrigin = { lat: source.origin[1], lon: source.origin[0] };
export const OSM_LIMIT = 1400;
export const RIVIERA_ID = 'riviera';
export const VIADUC_ID = 'viaduc';
export const RIVIERA_LIMIT = 4500;
export const RIVIERA_TILE_RADIUS = 4608;
// In the continuous mission the three historical origins are landmarks.
// Buildings, banks and roads all share the single Monaco tangent frame.
export const RIVIERA_DISTRICTS = Object.freeze([source, cap, roquebrune].map(({ id, name, origin }) => {
  const [lon,lat] = origin;
  const {east,north} = geoToENU({lon,lat,altitude:0}, MONACO);
  return Object.freeze({id,name,lat,lon,x:east,z:-north || 0});
}));
type MapPoint = Pick<Site, 'lon' | 'lat' | 'bodyId'> & { fictional?: boolean; id?:string };
export function osmRegion(point: MapPoint) {
  if (point.bodyId !== undefined && point.bodyId !== 'earth') return;
  // Never claim free-coordinate sites or the smaller historical extracts.
  if ((point.id === RIVIERA_ID || point.id === VIADUC_ID) && !point.fictional) return riviera as Extract;
  if (point.id?.startsWith('map-')) return localRegions.get(point.id) as Extract|undefined;
  if (!point.fictional) return regions.find(({bounds:[w,s,e,n]}) =>
    point.lon>=w && point.lon<=e && point.lat>=s && point.lat<=n);
}
export function hasOSM(point: MapPoint) {
  return !!osmRegion(point);
}

export type GroundPoint = { x: number; z: number };
type Polygon = { id: string | number; ring: GroundPoint[]; holes: GroundPoint[][] };
type Building = Polygon & BuildingStyle & { height: number; base: number; roof: number };
const cellSize = 32;
const key = (i: number, j: number) => i + j * 65536;

// Keep the narrow phase in metres. A convex hull would falsely obstruct
// courtyards, concave facades and the space between neighbouring quays.
function edgeDistanceSquared(x: number, z: number, a: GroundPoint, b: GroundPoint) {
  const u = b.x - a.x, v = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x-a.x)*u + (z-a.z)*v) / (u*u + v*v || 1)));
  return (a.x+t*u-x)**2 + (a.z+t*v-z)**2;
}

function ringHit(ring: GroundPoint[], x: number, z: number, radius: number) {
  let inside = false;
  for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
    const a=ring[i], b=ring[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x) inside = !inside;
    if (Math.max(a.z,b.z) >= z-radius && Math.min(a.z,b.z) <= z+radius &&
      edgeDistanceSquared(x,z,a,b) <= radius*radius) return 'edge';
  }
  return inside ? 'inside' : 'outside';
}

export function polygonHit(poly: Pick<Polygon,'ring'|'holes'>, x: number, z: number, radius=0) {
  return ringHit(poly.ring,x,z,radius) !== 'outside' &&
    !poly.holes.some(hole => ringHit(hole,x,z,radius) === 'inside');
}

// Index by expanded bounds once. All in-game queries are within 24 m of the
// sample point, so they can use one cell without deduplicating candidates.
function index<T extends Polygon>(polygons: T[]) {
  const cells = new Map<number,T[]>();
  const empty:T[]=[];
  for (const p of polygons) {
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for (const {x,z} of p.ring) {
      minX=Math.min(minX,x); minZ=Math.min(minZ,z);
      maxX=Math.max(maxX,x); maxZ=Math.max(maxZ,z);
    }
    for (let i=Math.floor((minX-24)/cellSize); i<=Math.floor((maxX+24)/cellSize); i++) {
      for (let j=Math.floor((minZ-24)/cellSize); j<=Math.floor((maxZ+24)/cellSize); j++) {
        const k=key(i,j);
        const list=cells.get(k);
        if (list) list.push(p);
        else cells.set(k,[p]);
      }
    }
  }
  return (x:number,z:number) => cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize))) ?? empty;
}

export function createOSM(site: Site, height: (x:number,z:number)=>number) {
  const data = osmRegion(site)!;
  const [west,south,east,north] = data.bounds;
  const frame = localFrame(site);
  const project = ([lon,lat]:Coordinates) => {
    const { east, north } = frame.toENU(geoToECEF({lon,lat,altitude:site.altitude}));
    return {x:east,z:-north};
  };
  const ring = (coords: Coordinates[]) => {
    const points=coords.map(project);
    const first=points[0],last=points[points.length-1];
    if (first && last.x===first.x && last.z===first.z) points.pop();
    return points;
  };
  function polygon(poly: Outline): Polygon {
    return {id:poly.id,ring:ring(poly.ring),holes:poly.holes?.map(ring).filter(h=>h.length>=3)??[]};
  }
  const buildings: Building[] = [];
  for (const record of data.buildings) {
    const poly=polygon(record);
    if (poly.ring.length<3 || !(record.height>0)) continue;
    const ground=poly.ring.map(p=>height(p.x,p.z));
    const base=Math.min(...ground), roof=Math.max(...ground)+record.height;
    buildings.push({...record,...poly,base,roof});
  }
  const parks=data.parks.map(polygon);
  const water=data.water.map(polygon);
  const trees=data.trees.map(project);
  const roads=data.roads.map(road => ({...road,line:road.line.map(project)}));
  const coverage = ring([[west,north],[east,north],[east,south],[west,south]]);
  const structures = index(buildings), lakes = index(water);
  const wet = (x:number,z:number,radius=0) => lakes(x,z).some(p=>polygonHit(p,x,z,radius));
  const covers = (x:number,z:number,radius=0) => ringHit(coverage,x,z,radius)==='inside';
  const occupied = (x:number,z:number,y:number,radius=0) =>
    structures(x,z).some(b=>y < b.roof && (!b.minHeight||y===-Infinity||y+2.4>=b.roof-b.height+b.minHeight) &&
      polygonHit(b,x,z,radius));
  function clearance(x:number,z:number) {
    let safe=height(x,z)+31;
    for (const b of structures(x,z)) {
      if (b.roof+12>safe && polygonHit(b,x,z,24)) safe=b.roof+12;
    }
    return safe;
  }
  return {id:data.id,name:data.name,buildings,parks,water,trees,roads,wet,covers,occupied,clearance,
    origin:project(data.origin),coverage};
}

export type City = ReturnType<typeof createOSM>;

// Search around the actual requested point. The reference origin never
// moves. Return no pad if every checked footprint fails normal landing rules.
export function nearestPad(landing: (x:number,z:number)=>string|null, origin:GroundPoint={x:0,z:0}, range=OSM_LIMIT) {
  if (!landing(origin.x,origin.z)) return {x:origin.x,z:origin.z};
  for (let radius=5;radius<range;radius+=5) {
    const count=Math.ceil(Math.PI*2*radius/(radius<100?5:12));
    for (let i=0;i<count;i++) {
      const x=Math.round(origin.x + radius*Math.sin(2*Math.PI*i/count));
      const z=Math.round(origin.z + radius*Math.cos(2*Math.PI*i/count));
      if (!landing(x,z)) return {x,z};
    }
  }
  return null;
}

// Place a survey beacon on a walkable line from the ramp. Prefer the
// southward view on disembarking. Shorten the route in an enclosed square.
export function surveyPoint(pad:GroundPoint, clear:(x:number,z:number)=>boolean) {
  let target={x:pad.x,z:pad.z+8}, best=0;
  for(let i=0;i<32;i++) {
    const angle=Math.PI*i/16;
    for(let d=.25;d<=36;d+=.25) {
      const x=pad.x+d*Math.sin(angle),z=pad.z+8+d*Math.cos(angle);
      if (Math.abs(x-pad.x)<4.8 && Math.abs(z-pad.z)<7.1 || !clear(x,z)) break;
      if (d>best) { target={x,z}; best=d; }
    }
    if (best>=22) break;
  }
  return target;
}
