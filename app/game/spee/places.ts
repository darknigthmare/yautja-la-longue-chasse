import {withoutPlanetDEM} from './planetDEM';
import {surfaceBiome,surfaceHeightV7,surfacePoint,surfaceWet} from './planetSurface';
import {resolveWorldSite} from './worlds';
import {landContains,legacyLandContains} from './land';
import {SITES, MONACO, VERDANT, wrapLongitude, type GeoPoint, type Site} from './geo';
import {hasOSM, localMaps, osmRegion, polygonHit} from './osm';

// A regional circuit is an alternative mission across three existing sites.
// It must never replace a point save or change the independent city extracts.
export const RIVIERA:Site={...MONACO,id:'riviera',name:'Riviera · Trois escales'};
export const VIADUCT:Site={...MONACO,id:'viaduc',name:'Larvotto · Sous le viaduc'};
export const skiffOnly=(id:string)=>id===RIVIERA.id||id===VIADUCT.id;
export const stops=['Monaco','Cap-d’Ail','Roquebrune'] as const;
export const checked=(bits:number,index:number)=>!!(bits&(1<<index));
export const stopCount=(bits:number)=>stops.filter((_,i)=>checked(bits,i)).length;

// Test local coastlines first. Natural Earth at 1:50 M cannot separate
// the quays, breakwaters and harbour basins inside an OSM extract.
const point2D=([x,z]:number[])=>({x,z});
function waters(region:NonNullable<ReturnType<typeof osmRegion>>) {
  return region.water.map(({id,ring,holes})=>({
    id,ring:ring.map(point2D),holes:holes?.map(h=>h.map(point2D))??[],
  }));
}
const waterByRegion=new Map<string,ReturnType<typeof waters>>();
const step=100000;
const recent=new Map<string,{site:Site;legacy:boolean}>();
export function surfaceSite(point:GeoPoint):Site | undefined {
  return coordinateSite(point,false);
}

// Preserve the historical generator for old GPS saves. An insertion requested
// from continuous flight retains the current globe surface on every reload.
export function planetarySite(point:GeoPoint):Site | undefined {
  return withoutPlanetDEM(()=>coordinateSite(point,false,8));
}

/** New atlas points take the same terrain as an overflight when the
 * insertion strip fits. Existing near-bank GPS missions stay selectable. */
export function atlasSite(point:GeoPoint):Site | undefined {
  return planetarySite(point)??surfaceSite(point);
}

function coordinateSite(point:GeoPoint,loading:boolean,planet:0|7|8=0):Site | undefined {
  if(!Number.isFinite(point.lat)||Math.abs(point.lat)>90||!Number.isFinite(point.lon)) return;
  const lat=Math.round(point.lat*step)/step;
  const lon=Math.abs(lat)===90?0:wrapLongitude(Math.round(point.lon*step)/step);
  const area=osmRegion({lon,lat});
  const continuous=planet&&!area;
  const id='wgs84@'+lat+','+lon+(continuous?'~'+planet:'');
  if(!loading&&!area&&!planet&&surfaceWet(lat,lon))return;
  const known=recent.get(id);
  if(known) return !known.legacy||loading?known.site:undefined;
  let legacy=false;
  const landing=continuous&&planet===8?surfacePoint(lat,lon):null;
  // Preserve a dry approach for the mission's fixed landing and survey strip.
  if(landing&&(landing.wet||landing.shore<65))return;
  const ground=landing?.height??(continuous?surfaceHeightV7(lat,lon):0);
  if(continuous){
    if(!landing&&!ground)return;
  }else if(area) {
    const water=waterByRegion.get(area.id)??waters(area);
    waterByRegion.set(area.id,water);
    if(water.some(poly=>polygonHit(poly,lon,lat))) return;
  } else if(!landContains(lon,lat)) {
    if(!loading||!legacyLandContains(lon,lat)) return;
    legacy=true;
  }
  const latitude=Math.abs(lat);
  const cover=continuous?surfaceBiome(lat,lon,ground,false):undefined;
  const site:Site={
    id,name:(area?area.name+' · ':'Point ')+lat+'°, '+lon+'°',lat,lon,altitude:0,fictional:false,
    biome:cover&&cover!=='ocean'?cover:latitude>=67?'ice':latitude<16||latitude>47?'forest':'grass',
  };
  if(recent.size>=64) recent.delete(recent.keys().next().value!);
  recent.set(id,{site,legacy});
  return site;
}

export function resolveSite(id:string) {
  if(typeof id!=='string'||id.length>60) return;
  if(id===RIVIERA.id) return RIVIERA;
  if(id===VIADUCT.id) return VIADUCT;
  if(id.startsWith('map-')) return localMaps.get(id);
  if(!id.startsWith('wgs84@')) return SITES.find(site=>site.id===id)??resolveWorldSite(id);
  const planet=id.endsWith('~8')?8:id.endsWith('~7')?7:0;
  const [lat,lon]=id.slice(6,planet?-2:undefined).split(',').map(Number);
  const site=coordinateSite({lat,lon,altitude:0},true,planet);
  return site?.id===id?site:undefined;
}

export function validReport(id:string) {
  if(typeof id!=='string'||id.length>72) return false;
  const parts=id.split('/');
  const site=parts.length===2&&resolveSite(parts[0]);
  if(site===VIADUCT) return ['withdraw','upper','survey'].includes(parts[1]);
  if(site===RIVIERA) return /^(survey|withdraw|route[1-6])$/.test(parts[1]);
  if(site===VERDANT&&/^(wild|sighting)[01]$/.test(parts[1])) return true;
  return !!site && (['survey','withdraw'].includes(parts[1]) ||
    !site.bodyId&&!hasOSM(site)&&parts[1]==='trail'||
    !!site.bodyId&&site.bodyId!=='earth'&&['partial1','partial2'].includes(parts[1]));
}
