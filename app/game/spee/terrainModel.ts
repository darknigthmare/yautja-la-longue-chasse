import type { Site } from "./geo";
import verdant from '../data/islesVerdantWorldV1.json' with {type:'json'};
import {generateIslesWorldV1, type IslesWorldSourceV1} from '../isles/islesWorldGenV1.ts';
import type {IslesMapV1} from '../isles/islesMapV1';
import { createOSM, hasOSM, nearestPad, OSM_LIMIT, RIVIERA_DISTRICTS, RIVIERA_ID, RIVIERA_LIMIT,
  RIVIERA_TILE_RADIUS, VIADUC_ID, surveyPoint, type GroundPoint } from './osm.ts';
import { createBridge } from './bridge.ts';
import { createElevation } from './elevation.ts';
import { geology } from './geology.ts';
import {solarField,type SolarCut} from './solarExcavation.ts';
import { hasBodyDEM } from './bodyDEM.ts';
export { hasOSM, osmOrigin } from './osm.ts';

let verdantMap:IslesMapV1|undefined;
export function releaseVerdant() {verdantMap=undefined;}

// Read only the free-mode source. The spawn marker is the local ENU origin.
// Never compare the island's tile coordinates with archipelago coordinates.
function freeMap() {
  verdantMap??=generateIslesWorldV1(verdant as unknown as IslesWorldSourceV1,2,1).map;
  return verdantMap;
}


// The global catalogue uses ellipsoidal height. Never feed an orthometric
// DEM sample or a synthetic local height back into that coordinate.
export const SEA_LEVEL = -12;
export const TILE_STEP = 4;
export const TILE_RADIUS = 384;
export const SITE_LIMIT = 350;

type Point = { x: number; y: number; z: number };
export type District = typeof RIVIERA_DISTRICTS[number] & { pad: GroundPoint|null; beacon: Point|null };
type Wall = Point & { width: number; height: number; depth: number };
export type Feature = Point & { kind: "tree" | "stone"; height: number; radius: number };

// Door faces north. The south wall has a real opening at eye level.
export const shelter: Wall[] = [
  { x: 5, y: 0, z: 31, width: .22, height: 3.2, depth: 6 },
  { x: 11, y: 0, z: 31, width: .22, height: 3.2, depth: 6 },
  { x: 6, y: 0, z: 28, width: 2, height: 3.2, depth: .22 },
  { x: 10, y: 0, z: 28, width: 2, height: 3.2, depth: .22 },
  { x: 8, y: 0, z: 34, width: 6, height: .88, depth: .22 },
  { x: 8, y: 2.45, z: 34, width: 6, height: .75, depth: .22 },
  { x: 8, y: 3.2, z: 31, width: 6.8, height: .18, depth: 6.8 },
];
export const ledge: Wall = {x: 0, y: 0, z: 21, width: 6, depth: 1.15, height: .72};

function inside(p: Point, b: Wall, radius = 0, height = 0) {
  return Math.abs(p.x - b.x) <= b.width / 2 + radius && Math.abs(p.z - b.z) <= b.depth / 2 + radius
    && p.y + height >= b.y && p.y < b.y + b.height;
}

function mix(a: number, b: number, t: number) { return a + (b - a) * t; }
function ease(t: number) { return t * t * (3 - 2 * t); }
function smooth(t: number) { return ease(Math.min(1, Math.max(0, t))); }

export function hash(x: number, z: number, seed: number) {
  let n = Math.imul(x, 0x6593f4ad) ^ Math.imul(z, 0x1b873593) ^ seed;
  n = Math.imul(n ^ n >>> 16, 0x7feb352d);
  n = Math.imul(n ^ n >>> 15, 0x846ca68b);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

export function noise(x: number, z: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(z), u = ease(x - i);
  return mix(mix(hash(i, j, seed), hash(i + 1, j, seed), u),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u), ease(z - j));
}

export function createTerrain(site: Site, cuts?:readonly SolarCut[]) {
  let seed = 0;
  for (const c of site.id) seed = Math.imul(31, seed) + c.charCodeAt(0) | 0;
  const offworld=site.bodyId && site.bodyId!=='earth'?geology(site.bodyId,seed,hash,noise,site):null;
  const map=!offworld && site.id===verdant.id?freeMap():undefined;
  const shelf=map?Math.hypot(map.width,map.depth)*map.tileMeters*.6:0;
  const osm=!offworld && hasOSM(site);
  const riviera=osm && site.id===RIVIERA_ID;
  const viaduc=osm && site.id===VIADUC_ID;
  const limit=riviera||viaduc?RIVIERA_LIMIT:osm?OSM_LIMIT:SITE_LIMIT;
  const tileRadius=riviera||viaduc?RIVIERA_TILE_RADIUS:osm?1536:TILE_RADIUS, tileStep=osm?16:TILE_STEP;
  const elevation=offworld?null:createElevation(site);
  const waterAt=elevation?.waterAt;
  const seaLevel=offworld?-Infinity:map?-.55:elevation?-Math.max(.7,elevation.originMSL):SEA_LEVEL;
  if(map) seed=verdant.seed;
  function nativeIndex(x:number,z:number) {
    if(!map) return -1;
    const [ox,oz]=map.markers.spawn[0];
    const i=ox+Math.floor(x/map.tileMeters+.5), j=oz+Math.floor(z/map.tileMeters+.5);
    return i<0||j<0||i>=map.width||j>=map.depth?-1:j*map.width+i;
  }
  function kindAt(x:number,z:number) {
    if(!map) return;
    return map.kinds[nativeIndex(x,z)]??'water';
  }
  const bare = site.biome === "ice" || site.biome === "desert";
  const relief = site.biome === "mountain" ? 1.85 : site.biome === "wetland" ? .53 : 1;

  function reliefAt(x: number, z: number) {
    if (offworld) return offworld.height(x,z);
    const d = Math.hypot(x, z);
    if(map) {
      const index=nativeIndex(x,z);
      // Extend the native seabed past the rectangular map before tapering
      // into deeper water, so no frame is visible during the orbital descent.
      if(index<0) return map.heights[0]-32*smooth((d-shelf)/3200);
      const kind=map.kinds[index];
      if(kind==='rock'||kind==='ford'||kind==='water'||kind==='ruin') return map.heights[index];
      return 0;
    }
    if (elevation || osm) {
      const sample=elevation?.relativeHeight(x,z);
      if (sample==null) return 0;
      // Preserve the non-urban training strip. In OSM sectors keep the
      // surveyed grade, including under the selected touchdown coordinates.
      const clearing=Math.hypot(x,Math.min(0,z)+Math.max(0,z-47));
      // V8 sites have at least 65 m of dry land. Fade the end of the
      // training strip before it can raise an inland water surface.
      const strip=smooth((clearing-14)/32);
      const weight=osm?1:waterAt?Math.max(strip,smooth((d-57)/8)):strip;
      return sample*weight;
    }
    const local = 8 * (noise(x / 29, z / 29, seed) - .45) + 32 * (noise(x / 112, z / 112, seed) - .42);
    const ridge = 1 - Math.abs(2 * noise(x / 512, z / 512, seed + 2) - 1);
    const hills = local + 103 * ridge * ridge * smooth((d - 83) / 280);
    // Keep a connected, level strip between the ramp, blind and grazing area.
    const clearing = Math.hypot(x, Math.min(0, z) + Math.max(0, z - 47));
    const distant = 730 * smooth(d / 3600) * (noise(x / 3800, z / 3800, seed + 1) - .18);
    return relief * smooth((clearing - 14) / 32) * hills
      + smooth((d - 80) / 90) * distant + smooth((d - 80) / 24000) * 950 * (noise(x / 19000, z / 19000, seed + 3) - .54);
  }

  // The collision grid exists independently of GPU upload and draw distance.
  // The renderer uses the same diagonals. No bilinear interpolation through a ridge.
  const n = 2 * tileRadius / tileStep + 1;
  // A fast flyover may replace its origin every frame. In that case cache
  // only the rows and vertices touched by the sweep, still rounded to float32.
  const streaming=hasBodyDEM(site.bodyId??'');
  const grid=streaming?null:new Float32Array(n*n);
  const rows:Float32Array[]=[];
  if(grid)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    grid[j*n+i]=reliefAt(i*tileStep-tileRadius,j*tileStep-tileRadius);
  }
  function vertex(i:number,j:number){
    const row=rows[j]??=new Float32Array(n).fill(NaN);
    if(Number.isNaN(row[i]))row[i]=reliefAt(i*tileStep-tileRadius,j*tileStep-tileRadius);
    return row[i];
  }
  function nativeHeight(x: number, z: number): number {
    if (Math.max(Math.abs(x), Math.abs(z)) >= tileRadius) return reliefAt(x, z);
    const u = (x + tileRadius) / tileStep, v = (z + tileRadius) / tileStep;
    const i = Math.min(n-2,Math.floor(u)), j = Math.min(n-2,Math.floor(v)), index = j * n + i;
    const a=grid?grid[index]:vertex(i,j),b=grid?grid[index+1]:vertex(i+1,j);
    const c=grid?grid[index+n]:vertex(i,j+1),d=grid?grid[index+n+1]:vertex(i+1,j+1);
    const s = u - i, t = v - j;
    return s + t <= 1 ? a + s * (b - a) + t * (c - a) : d + (1 - s) * (c - d) + (1 - t) * (b - d);
  }

  const excavation=offworld?solarField(site,nativeHeight):null;
  excavation?.set(cuts);
  const height=excavation?.height??nativeHeight;
  const samples:Point[] = offworld?[[0,38],[36,48],[-34,56]].map(([x,z])=>({x,y:height(x,z),z})):[];
  const features: Feature[] = [];
  const buckets = new Map<number, Feature[]>();
  const bucket = (x: number, z: number) => x + z * 1024;
  function place(f: Feature) {
    features.push(f);
    const key = bucket(Math.floor(f.x / 16), Math.floor(f.z / 16));
    let cell = buckets.get(key);
    if (!cell) { cell = []; buckets.set(key, cell); }
    cell.push(f);
  }
  let scattered=false;
  function nearby(x: number, z: number, radius: number, test: (f: Feature) => boolean) {
    if(streaming&&!scattered){
      // A landing query during flight needs only the cells intersecting
      // its footprint. Rendering the rocks later uses the same generator.
      const span=radius+2.5;
      const endX=Math.min(43,Math.floor((x+span)/8)),endZ=Math.min(43,Math.floor((z+span)/8));
      for(let i=Math.max(-44,Math.floor((x-span)/8));i<=endX;i++){
        for(let j=Math.max(-44,Math.floor((z-span)/8));j<=endZ;j++){
          const f=featureAt(i,j);
          if(f&&(x-f.x)**2+(z-f.z)**2<=(radius+f.radius)**2&&test(f))return true;
        }
      }
      return false;
    }
    const span = Math.ceil((radius + 2.5) / 16);
    const u = Math.floor(x / 16), v = Math.floor(z / 16);
    for (let i = u - span; i <= u + span; i++) for (let j = v - span; j <= v + span; j++) {
      const cell = buckets.get(bucket(i, j));
      if (cell?.some(f => (x - f.x) ** 2 + (z - f.z) ** 2 <= (radius + f.radius) ** 2 && test(f))) return true;
    }
    return false;
  }
  function intersects(p: Point, radius: number, body: number) {
    return nearby(p.x, p.z, radius, f => p.y < f.y + f.height && p.y + body >= f.y - 1);
  }
  const city=osm?createOSM(site,height):null;
  const bridge=viaduc && city?createBridge(city,height):null;
  if (city) {
    for (const {x,z} of city.trees) {
      if (Math.max(Math.abs(x),Math.abs(z))>tileRadius-30) continue;
      const size=hash(Math.round(x),Math.round(z),seed);
      place({x,z,kind:"tree",y:height(x,z),height:6+size*5,radius:.2+size*.2});
    }
  } else if (!offworld) place({kind: "stone", x: 20, y: height(20, 20), z: 20, radius: 2.4, height: 3.3});
  const density = offworld ? (offworld.cratered?.34:.24) : bare ? .1 : site.biome === "grass" ? .17 : .69;
  function featureAt(i:number,j:number):Feature|undefined {
    if (hash(i, j, seed + 1) > density) return;
    const x = (i + .16 + .68 * hash(i, j, seed + 2)) * 8;
    const z = (j + .16 + .68 * hash(i, j, seed + 3)) * 8;
    if (offworld) {
      // The widening approach keeps all three deposits mutually visible.
      if (Math.hypot(x,z)<18 || (Math.abs(x)<Math.min(44,Math.max(0,z-8)+7) && z>-8 && z<66)) return;
      const size=hash(i,j,seed+4)**2;
      const radius=.32+1.68*size;
      if(excavation?.near({x,z},radius,true))return;
      const y=height(x,z);
      // Keep loose stones off steep cliff faces.
      if (Math.abs(height(x-radius,z)-height(x+radius,z))>radius ||
        Math.abs(height(x,z-radius)-height(x,z+radius))>radius) return;
      return {x,z,kind:'stone',y,height:.42+(offworld.material.kind==='ice'?4.3:2.6)*size,radius};
    }
    const kind=kindAt(x,z);
    if(kind && !['tree','jungle','bush','rock'].includes(kind)) return;
    const y = height(x, z);
    if (y < seaLevel || waterAt?.(x,z) || Math.hypot(x, z) < 17 || (x > -9 && x < 15 && z > 0 && z < 57)
      || Math.hypot(x - 20, z - 20) < 4) return;
    const size = hash(i, j, seed + 4);
    if (bare || kind==='rock' || hash(i, j, seed + 5) < .24) {
      return {x, y, z, kind: "stone", height: .75 + 1.6 * size, radius: .6 + size};
    } else {
      return {x, y, z, kind: "tree", height: 7 + 19 * size, radius: .28 + .54 * size};
    }
  }

  function allFeatures(){
    if(!scattered&&!city){
      for(let i=-44;i<44;i++)for(let j=-44;j<44;j++){
        const f=featureAt(i,j);
        if(f)place(f);
      }
    }
    scattered=true;
    return features;
  }
  if(!streaming)allFeatures();

  function setCuts(cuts?:readonly SolarCut[]){
    if(!excavation?.set(cuts))return false;
    // Remove excavated stones from both the render instances and the
    // collision buckets. Rebuild only when a consumer needs them.
    for(const sample of samples)sample.y=height(sample.x,sample.z);
    features.length=0;
    buckets.clear();
    scattered=false;
    if(!streaming)allFeatures();
    return true;
  }
  function ceiling(x:number,z:number,y:number,radius=.34) {
    return excavation?.ceiling(x,z,y)??bridge?.ceiling(x,z,y,radius)??Infinity;
  }
  function floor(x: number, z: number, y?:number) {
    if (bridge && y!==undefined) return Math.max(height(x,z),bridge.floor(x,z,y));
    if (city) return height(x,z);
    if (!offworld && inside({x, z, y: 0}, ledge)) return ledge.height;
    let floorY = excavation?excavation.height(x,z,y):height(x,z);
    if(excavation&&y!==undefined&&Number.isFinite(excavation.ceiling(x,z,y)))return floorY;
    // Use the same footprint during descent as on the approach to a stone.
    nearby(x, z, .34, f => {
      if (f.kind === "stone") floorY = Math.max(floorY, f.y + f.height);
      return false;
    });
    return floorY;
  }
  function blocked(x: number, z: number, y: number) {
    const p = {x, y, z};
    if (![x, y, z].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(z)) > limit ||
      height(x,z) < seaLevel-.3 || waterAt?.(x,z) || intersects(p,.34,1.9)) return true;
    if (excavation?.blocked(x,z,y)||bridge?.blocked(x,z,y)) return true;
    if (city) return !city.covers(x,z,.34) || city.wet(x,z,.34) || city.occupied(x,z,y,.34);
    if (offworld) return false;
    return shelter.some(b => inside(p, b, .34, 1.9)) || inside(p, ledge, 0, 0);
  }
  let beacon:GroundPoint|undefined;
  const districts:District[]=[];
  function landing(x: number, z: number): string | null {
    if (![x, z].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(z)) > limit - 9 ||
      city && !city.covers(x,z,9)) return "Hors du secteur reconnu";
    const p = {x, y: height(x, z), z};
    if (p.y < seaLevel + .5 || waterAt?.(x,z) || city?.wet(x,z,9)) return "Surface immergée";
    if (bridge && bridge.top(x,z,9)>-Infinity) return "Viaduc dans l’approche";
    if (intersects({...p, y: p.y - 5}, 9, 15)) return "Aire encombrée";
    if (offworld) {
      if (excavation?.near(p,9)) return "Chantier d’extraction";
      if (samples.some(sample=>Math.hypot(x-sample.x,z-sample.z)<12)) return "Aire de prélèvement";
    } else if (city) {
      if (city.occupied(x,z,-Infinity,9) || beacon && Math.hypot(x-beacon.x,z-beacon.z)<9 ||
        districts.some(d=>d.beacon && Math.hypot(x-d.beacon.x,z-d.beacon.z)<9)) return "Aire encombrée";
    } else if ([ledge, ...shelter].some(b => inside({...p, y: -5}, b, 9, 15))
      || Math.hypot(x, z - 46) < 15) return "Aire encombrée";
    for (let i = -8; i <= 8; i += 2) for (let j = -8; j <= 8; j += 2) {
      if (i * i + j * j > 64) continue;
      const h = height(x + i, z + j);
      if (h < seaLevel + .5 || waterAt?.(x+i,z+j)) return "Surface immergée";
      if (Math.abs(h - p.y) > .6) return "Pente excessive";
    }
    return null;
  }

  let pad:GroundPoint|null={x:0,z:0};
  if (city) {
    const clear=(x:number,z:number)=>!blocked(x,z,height(x,z)) && !city.wet(x,z,1.25) && !city.occupied(x,z,-Infinity,.8);
    if (bridge) {
      pad=bridge.pad;
      beacon=bridge.beacon;
    } else if (riviera) {
      for (const district of RIVIERA_DISTRICTS) {
        const area=nearestPad(landing,district,240);
        const point=area && surveyPoint(area,clear);
        const marker=point && { ...point, y:height(point.x,point.z) };
        districts.push({...district,pad:area,beacon:marker});
      }
      pad=districts[0].pad;
      beacon=districts[0].beacon??undefined;
    } else {
      pad=nearestPad(landing);
      if (pad) beacon=surveyPoint(pad,clear);
    }
    if (pad && landing(pad.x,pad.z)) pad=null;
  }
  // Nearest navigation landmark, not an administrative boundary.
  function districtAt(x:number,z:number) {
    if (!riviera || !Number.isFinite(x) || !Number.isFinite(z) || !city?.covers(x,z)) return;
    let best:District|undefined, nearest=Infinity;
    for (const district of districts) {
      const d=(x-district.x)**2 + (z-district.z)**2;
      if (d<nearest) {nearest=d; best=district;}
    }
    return best;
  }
  const clearance=(x:number,z:number)=>Math.max(35,city?city.clearance(x,z):height(x,z)+31,
    bridge?bridge.top(x,z,12)+12:-Infinity);

  function animal(time: number) {
    if (offworld) return samples[0];
    if (city) {
      const {x,z}=beacon??{x:0,z:0};
      return {x,y:height(x,z),z};
    }
    const x = 4.5 * Math.sin(time * .21), z = 46 + 2 * Math.cos(time * .21);
    return {x, y: floor(x, z), z};
  }
  function visible(from: Point, time: number, sampleIndex=0) {
    if (!Number.isFinite(time)) return false;
    const target = offworld?samples[sampleIndex]:animal(time);
    return !!target && visiblePoint(from, {...target, y:target.y + .94});
  }
  function visiblePoint(from: Point, target: Point) {
    if (![from.x, from.y, from.z, target.x, target.y, target.z].every(Number.isFinite)
      || Math.max(Math.abs(from.x), Math.abs(from.z)) > limit) return false;
    if (bridge?.occludes(from,target)) return false;
    const vertical=excavation?.galleries.length?target.y-from.y:0;
    const steps = Math.ceil(Math.hypot(target.x - from.x, target.z - from.z,vertical) / .16);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const p = {x: mix(from.x, target.x, t), y: mix(from.y, target.y, t), z: mix(from.z, target.z, t)};
      if ((excavation?excavation.occludes(p.x,p.z,p.y):p.y < height(p.x, p.z)) || intersects(p, 0, 0)) return false;
      if (!offworld && (city ? city.occupied(p.x,p.z,p.y) : inside(p,ledge) || shelter.some(b=>inside(p,b)))) return false;
    }
    return true;
  }
  return {seed, site, seaLevel, waterAt, kindAt, nativeHeight, excavation, setCuts, get features(){return allFeatures();}, height, floor, blocked, landing, animal, visible, visiblePoint,
    osm, city, pad, limit, elevation, clearance, tileRadius, tileStep, offworld, samples,
    districts:Object.freeze(districts),districtAt,bridge,ceiling,intersects,nearby};
}

export type TerrainModel = ReturnType<typeof createTerrain>;
