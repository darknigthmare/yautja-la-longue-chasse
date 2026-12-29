import {clearBasins} from './earthBasins.ts';
import {clearCoast} from './planetShore.ts';
import {clearRivers} from './planetRivers.ts';
import {clearLakes} from './planetWater.ts';
import pack from './data/planetDEM.json' with { type: 'json' };
import coast from './data/elevationRiviera.json' with { type: 'json' };
import alps from './data/elevationVaduz.json' with { type: 'json' };
import { wrapLongitude } from './geo.ts';
import {waterRevision} from './streamedRegions.ts';
import {earthReliefCredit,updateWorldRelief,worldRelief} from './earthRelief2022.ts';
import {earthHeights,updateEarthHeights,heightSources} from './earthHeights.ts';
import {surfaceWater,updateSurfaceWater} from './earthWater.ts';
import {settlements,updateSettlements} from './earthSettlement.ts';
import {geoid,updateGeoid,releaseGeoid,verticalBytes,undulation,residentGeoid} from './earthDatum.ts';
import {earthBudget} from './earthBudget.ts';
import {antarctica,updateAntarctica} from './antarctic.ts';
import {createCopernicus} from './copernicusStream.ts';
import { createTerrarium } from './planetTerrarium.ts';
import { createDemStream, demDistances, demKey as key, type DemPosition, type DemCrop } from './planetDemWindow.ts';

export type HgtDatum='EGM96'|'EGM2008'|'WGS84';
export type DemDetail = { height:number; weight:number; resolutionM:number; source:string; crest?:{observed:number;name:string;id:number} };
type Tile = { south:number; west:number; samplesPerDegree:number; blocks:string[] };
type Manifest = {
  format:string; cells:number; halo:number; source:string; datum:string; credit:string; tiles:Tile[];
};
type Raster = Pick<typeof alps,'width'|'height'|'int16BE'>;
type Grid = {
  id:number; columns:number; rows:number; samplesPerDegree:number;
  raw?:Raster; blocks?:string[]; crop?:DemCrop;
};
type Block = { heights:Int16Array; distances:Uint8Array };

// A halo contains every post that can affect the confidence of an interior
// sample, including the last row and column shared with the next block.
const cells = 120, halo = 8, side = cells + 1 + 2 * halo;
const bytesPerBlock = side * side * (Int16Array.BYTES_PER_ELEMENT + Uint8Array.BYTES_PER_ELEMENT);
const fade = 1 / 60, seam = 1 / 300; // degrees, same for 1" and 3" tiles
const smooth = (t:number) => t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t);
const builtins = [alps,coast].map((raw,id) => ({
  raw, id, columns:raw.width - 1, rows:raw.height - 1, samplesPerDegree:raw.samplesPerDegree,
  label:id === 0 ? 'Copernicus GLO-30' : 'SRTM3',
}));
export const demCredits = [
  earthReliefCredit,
  {source:'Copernicus GLO-30',datum:'EGM2008',credit:heightSources.credit},
  {source:'Copernicus GLO-90',datum:'EGM2008',credit:heightSources.credit90},
  ...builtins.map(({ raw, label }) => ({ source:label, datum:raw.datum, credit:raw.credit })),
  ...(pack.tiles.length ? [{ source:pack.source, datum:pack.datum, credit:pack.credit }] : []),
];

// Read small, base64-aligned row fragments from the existing grids. No
// second copy of their raw rasters and no eager decoding at import time.
function readRows(data:Raster, x:number, y:number, out:Int16Array) {
  const x0 = Math.max(0, x), x1 = Math.min(data.width, x + side);
  for (let j = 0; j < side; j++) {
    const row = Math.max(0,Math.min(data.height - 1,j + y)) * data.width;
    const start = (row + x0) * 2, end = (row + x1) * 2;
    const binary = atob(data.int16BE.slice(Math.floor(start / 3) * 4, Math.ceil(end / 3) * 4));
    let offset = start % 3;
    if (offset + end - start > binary.length) throw new RangeError('Grille de relief SPEE tronquée');
    const first = j * side + x0 - x, last = first + x1 - x0;
    for (let i = first; i < last; i++) {
      out[i] = binary.charCodeAt(offset++) << 8 | binary.charCodeAt(offset++);
    }
    out.fill(out[first], j * side, first);
    out.fill(out[last - 1], last, (j + 1) * side);
  }
}

function unpack(text:string, out:Int16Array) {
  const invalid = () => { throw new RangeError('Sous-tuile HGT SPEE invalide'); };
  if (!text || text.length > out.length * 4) invalid();
  const bytes = atob(text);
  let cursor = 0, index = 0, last = 0;
  function integer() {
    let n = 0;
    for (let shift = 0; shift <= 14; shift += 7) {
      if (cursor >= bytes.length) invalid();
      const b = bytes.charCodeAt(cursor++);
      n |= (b & 127) << shift;
      if (b < 128) return n;
    }
    return invalid();
  }
  while (index < out.length) {
    const code = integer();
    if (code === 0) {
      const count = integer();
      if (!count || index + count > out.length) invalid();
      out.fill(last, index, index + count);
      index += count;
    } else {
      const delta = code - 1;
      last += (delta >>> 1) ^ -(delta & 1);
      if (last < -32768 || last > 32767) invalid();
      out[index++] = last;
    }
  }
  if (cursor !== bytes.length) invalid();
}

function decode(grid:Grid, column:number, row:number):Block {
  const heights = new Int16Array(side * side);
  if (grid.raw) readRows(grid.raw, column * cells - halo, row * cells - halo, heights);
  else unpack(grid.blocks![row * (grid.columns / cells) + column], heights);
  const distances=demDistances(heights,side,halo)??new Uint8Array(heights.length).fill(halo);
  return { heights, distances };
}

function post(value:number, limit:number) {
  const n = Math.round(value);
  return Math.max(0, Math.min(limit, Math.abs(value - n) < 1e-9 ? n : value));
}

/** The immutable bundled strings stay in the module. Only decoded arrays
 * enter the LRU, with exact byte counts and eviction before allocation. */
export function createDemAtlas(manifest:Manifest, budgetBytes = 4 * 1024 * 1024) {
  if (manifest.format !== 'spee-dem-v1' || manifest.cells !== cells || manifest.halo !== halo ||
    !Array.isArray(manifest.tiles) || (manifest.tiles.length && (!manifest.source || !manifest.credit))) {
    throw new RangeError('Manifeste HGT SPEE invalide');
  }
  if (!Number.isSafeInteger(budgetBytes) || budgetBytes < bytesPerBlock) throw new RangeError('Budget DEM insuffisant');
  const tiles = new Map<number, Grid>();
  for (const {south,west,samplesPerDegree:n,blocks} of manifest.tiles) {
    const id = key(south,west);
    if (!Number.isInteger(south) || south < -90 || south > 89 || !Number.isInteger(west) || west < -180 || west > 179 ||
      (n !== 1200 && n !== 3600) || !Array.isArray(blocks) || blocks.length !== (n / cells) ** 2 || tiles.has(id)) {
      throw new RangeError('Index HGT SPEE invalide');
    }
    tiles.set(id, {id:id + builtins.length, columns:n, rows:n, samplesPerDegree:n, blocks});
  }
  return rasterSampler(tiles,manifest.source,budgetBytes,true,manifest.datum);
}

// Normalise each contributing survey before the edge/void fade. Correcting
// a finished blend would also shift its Copernicus and NOAA components.
function convert(hit:DemDetail|null,lat:number,lon:number,datum:string,canonical:boolean) {
  if(hit&&canonical&&(datum==='EGM96'||datum==='WGS84')){
    const sample=suppressed?residentGeoid:undulation;
    hit.height+=(datum==='WGS84'?0:sample(lat,lon,'EGM96'))-sample(lat,lon);
  }
  return hit;
}

function rasterSampler(tiles:Map<number,Grid>,source:string,budgetBytes:number,includeRegional:boolean,datum:string) {
  const cache = new Map<number, Block>();
  let decodes = 0, evictions = 0, newest = -1;
  function get(grid:Grid, column:number, row:number) {
    // At most 30 x 30 blocks per degree.
    const id = grid.id * 900 + row * 30 + column;
    let block = cache.get(id);
    if (block) {
      if (id === newest) return block;
      cache.delete(id);
    } else {
      if ((cache.size + 1) * bytesPerBlock > budgetBytes) {
        cache.delete(cache.keys().next().value!);
        evictions++;
      }
      block = decode(grid,column,row);
      decodes++;
    }
    cache.set(id,block);
    newest = id;
    return block;
  }

  function interpolate(grid:Grid, x:number, y:number, source:string):DemDetail|null {
    const u = post(x,grid.columns), v = post(y,grid.rows);
    let heights:Int16Array,distances:Uint8Array|undefined,stride:number,i:number,dx:number,dy:number;
    if(grid.crop){
      // A file window already contains every required post and its halo.
      // Read it directly, keeping the block cache for compressed data only.
      const crop=grid.crop;
      heights=crop.posts;distances=crop.distances;stride=crop.width;
      const col=Math.max(0,Math.min(stride-1,u-crop.x));
      const row=Math.max(0,Math.min(crop.height-1,v-crop.y));
      const left=Math.min(stride-2,Math.floor(col)),top=Math.min(crop.height-2,Math.floor(row));
      i=top*stride+left;
      dx=col-left;dy=row-top;
    }else{
      const column = Math.min(Math.floor(u / cells), grid.columns / cells - 1);
      const row = Math.min(Math.floor(v / cells), grid.rows / cells - 1);
      const block=get(grid,column,row);
      heights=block.heights;distances=block.distances;stride=side;
      const left = Math.floor(u), top = Math.floor(v);
      dx=u-left;dy=v-top;
      i = (top - row * cells + halo) * side + left - column * cells + halo;
    }
    const a = (1-dx)*(1-dy), b = dx*(1-dy), c = (1-dx)*dy, d = dx*dy;
    const confidence = distances?(a*distances[i] + b*distances[i+1] + c*distances[i+stride] + d*distances[i+stride+1])/halo:1;
    // Renormalise valid corner weights. A missing post contributes neither
    // a fictitious altitude nor a step when a neighbouring cell is entered.
    const aa = !distances||distances[i] ? a : 0, bb = !distances||distances[i+1] ? b : 0;
    const cc = !distances||distances[i+stride] ? c : 0, dd = !distances||distances[i+stride+1] ? d : 0;
    const sum = aa + bb + cc + dd;
    if (!sum) return null;
    const height = (aa*heights[i] + bb*heights[i+1] + cc*heights[i+stride] + dd*heights[i+stride+1]) / sum;
    return {height,weight:smooth(confidence),resolutionM:Math.round(111320/grid.samplesPerDegree),source};
  }

  function regional(lat:number, lon:number,canonical:boolean) {
    for (const grid of builtins) {
      const x = (lon - grid.raw.west) * grid.samplesPerDegree;
      const y = (grid.raw.north - lat) * grid.samplesPerDegree;
      const edge = Math.min(x,y,grid.columns-x,grid.rows-y);
      if (edge <= 0) continue;
      const result = interpolate(grid,x,y,grid.label);
      if (result) result.weight *= smooth(edge / (fade * grid.samplesPerDegree));
      return convert(result,lat,lon,grid.raw.datum,canonical);
    }
    return null;
  }

  function local(lat:number,lon:number):DemDetail|null {
    const south = Math.floor(lat), west = Math.floor(lon);
    const center = tiles.get(key(south,west));
    if (!center) return null;
    const x = lon-west, y = lat-south;
    if (Math.min(x,y,1-x,1-y) >= fade) {
      return interpolate(center,x * center.columns,(1-y) * center.rows,source);
    }
    // Distance to the nearest uncovered rectangle also handles the corner
    // shared by three covered degrees and one missing diagonal. At a shared
    // edge use symmetric weights, including across ±180° or mixed spacings.
    let edge = fade, sum = 0, valid = 0, total = 0, resolutionM = 93;
    for (let j = y < fade ? -1 : 0; j <= (1-y < fade ? 1 : 0); j++) {
      for (let i = x < fade ? -1 : 0; i <= (1-x < fade ? 1 : 0); i++) {
        const grid = tiles.get(key(south+j,west+i));
        const dx = i ? Math.abs(x - (i > 0 ? 1 : 0)) : 0;
        const dy = j ? Math.abs(y - (j > 0 ? 1 : 0)) : 0;
        if (!grid) { edge = Math.min(edge,Math.hypot(dx,dy)); continue; }
        const blend = smooth(1 - dx/seam) * smooth(1 - dy/seam);
        if (!blend) continue;
        sum += blend;
        const hit = interpolate(grid,(x-i)*grid.columns,(1-y+j)*grid.rows,source);
        if (!hit) continue;
        const w = hit.weight * blend;
        valid += w;
        total += hit.height * w;
        resolutionM = Math.min(resolutionM,hit.resolutionM);
      }
    }
    if (!valid || !edge) return null;
    return { height:total / valid, weight:smooth(edge/fade) * valid/sum, resolutionM, source };
  }

  function sample(lat:number,lon:number,canonical=false):DemDetail|null {
    if (!Number.isFinite(lat) || Math.abs(lat) >= 90 || !Number.isFinite(lon)) return null;
    lon = wrapLongitude(lon);
    const hit = tiles.size ? convert(local(lat,lon),lat,lon,datum,canonical) : null;
    if (!includeRegional || (hit && hit.weight >= 1)) return hit;
    const backup = regional(lat,lon,canonical);
    if (!hit || !backup) return hit ?? backup;
    const rest = backup.weight * (1-hit.weight), weight = rest + hit.weight;
    return { ...hit, height:(hit.height*hit.weight + backup.height*rest)/weight, weight };
  }

  const stats = () => ({
    blocks:cache.size, decodedBytes:cache.size * bytesPerBlock, budgetBytes, decodes, evictions, tiles:tiles.size,
  });
  return { sample, stats };
}

const atlas = createDemAtlas(pack);
export const demCacheStats = atlas.stats;

const stream=createDemStream(halo);
const online=createTerrarium(undefined,undefined,earthBudget);
const globalSurvey=createCopernicus();
let current:{lat:number;lon:number;sample:typeof atlas.sample}|undefined;
let hgtDatum:HgtDatum='EGM96';
let suppressed=false;
let original=false;
let earlierCoast=false;
export function withEarlierCoast<T>(fn:()=>T){
  const before=earlierCoast;
  earlierCoast=true;
  try{return fn();}finally{earlierCoast=before;}
}
export const polarSurface=(lat:number,lon:number)=>original||earlierCoast?undefined:antarctica.sample(lat,lon,!suppressed);
/** Only for a verified pre-geoid bookmark. Never change current flight
 * state until the complete record has passed the earlier terrain check. */
export function withOriginalHeights<T>(fn:()=>T) {
  const previous=original;
  original=true;
  try{return fn();}finally{original=previous;}
}
/** Moves with everything that changes the ground: local and online relief, and mapped water. */
export const terrainRevision=()=>stream.revision()+antarctica.revision()+online.revision()+globalSurvey.revision()+earthHeights.revision()+worldRelief.revision()+surfaceWater.revision()+geoid.revision();
export function planetDemRevision(){
  const rev=terrainRevision()+waterRevision();
  // Keep the live counter monotone. Portable and historical surfaces have
  // separate cache keys and must never leak street heights into live play.
  if(earlierCoast)return -5-6*rev-2*Number(original)-Number(suppressed);
  return original?-3-6*rev-Number(suppressed):suppressed?-2:rev;
}
export function planetDemStatus(){
  const local=stream.status(),cloud=online.status(),live=globalSurvey.status();
  return {...local,live,antarctic:antarctica.status(),hgtDatum,world:worldRelief.status(),scenes:earthHeights.status(),vertical:verticalBytes(),water:surfaceWater.status(),online:cloud.online,tiles:cloud.tiles,networkErrors:cloud.errors,
    pngFiles:cloud.files,levels:cloud.levels,terrariumBytes:cloud.bytes,
    pending:local.pending||cloud.pending||live.pending,loading:local.loading||cloud.loading||live.loading};
}
export const suspendPlanetSurvey=globalSurvey.suspend;
export function setPlanetDEMOnline(on:boolean){
  online.toggle(on);
  globalSurvey.toggle(on);
}
export function selectPlanetTerrarium(files:ArrayLike<File>|null){
  online.select(files); // Index a replacement before disabling the active source.
  globalSurvey.toggle(false);
}
export function selectPlanetDEM(files:ArrayLike<File>|null,datum:HgtDatum='EGM96'){
  if(!['EGM96','EGM2008','WGS84'].includes(datum))throw RangeError('Référence HGT inconnue');
  // Replace the convention only after a successful index. A window already
  // published retains its transform until the next eligible update.
  stream.select(files);
  hgtDatum=files?datum:'EGM96';
}
export const hasPlanetDEM=()=>!suppressed&&(!!current||antarctica.hasData()||geoid.hasData()||globalSurvey.hasData()||online.hasData()||earthHeights.hasData()||worldRelief.hasData()||surfaceWater.hasData());

// A portable flight record is checked against the permanently resident
// map. A late observation is installed by rebasePlanetFlight afterwards.
export const measuredBank=(lat:number,lon:number)=>suppressed?undefined:surfaceWater.sample(lat,lon);
export function withoutPlanetDEM<T>(read:()=>T):T {
  const previous=suppressed;
  suppressed=true;
  try {return read();}
  finally {suppressed=previous;}
}

export function updatePlanetDEM(p:DemPosition):boolean {
  const globalChange=updateWorldRelief(p),bankChange=updateSurfaceWater(p);
  const verticalChange=updateGeoid(p),sceneChange=updateEarthHeights(p);
  const polarChange=updateAntarctica(p);
  updateSettlements(p);
  // A complete embedded observation or a local HGT takes precedence.
  // Leave the common HTTP lane to the wider Mapzen horizon while busy.
  const covered=earthHeights.hasData()&&earthHeights.sample(p.lat,p.lon)?.weight===1||
    !!current&&current.sample(p.lat,p.lon)?.weight===1;
  const surveyChange=globalSurvey.update(p,!online.busy(),covered);
  const networkChange=online.update(p,globalSurvey.busy());
  const result=stream.update(p);
  if(result===undefined)return polarChange||surveyChange||networkChange||globalChange||bankChange||verticalChange||sceneChange;
  current=undefined;
  if(result) {
    const tiles=new Map<number,Grid>();
    for(const [id,{intervals:n,crop}] of result.grids){
      tiles.set(id,{id,columns:n,rows:n,samplesPerDegree:n,crop});
    }
    current={lat:(result.y+.5)/10,lon:(result.x+.5)/10,
      sample:rasterSampler(tiles,'HGT local',0,false,hgtDatum).sample};
  }
  return true;
}

export function closePlanetDEM() {
  selectPlanetDEM(null);
  setPlanetDEMOnline(false);
  updatePlanetDEM({lat:0,lon:0,agl:2000000,onFoot:false,landing:false});
  surfaceWater.close();settlements.close();antarctica.close();worldRelief.close();earthHeights.close();releaseGeoid();
  clearBasins();clearCoast();clearRivers();clearLakes();
}

function combine(hit:DemDetail|null,backup:DemDetail|null):DemDetail|null {
  if(!hit||!backup)return hit??backup;
  const rest=backup.weight*(1-hit.weight),weight=rest+hit.weight;
  if(!weight)return null;
  return {...hit,height:(hit.height*hit.weight+backup.height*rest)/weight,weight};
}

function permanentAndOnline(lat:number,lon:number,canonical:boolean){
  if(suppressed)return atlas.sample(lat,lon,canonical);
  // User HGT (above), then the user's XYZ window, the verified surface
  // models, the remote mosaic, ETOPO 2022 and finally the resident 5′ map.
  const xyz=online.hasData()&&online.isLocal();
  let hit=xyz?online.sample(lat,lon):null;
  if(hit?.weight===1)return hit;
  if(earthHeights.hasData()){
    const scene=earthHeights.sample(lat,lon,canonical);
    hit=combine(hit,scene);
    if(hit?.weight===1)return hit;
  }
  hit=combine(hit,atlas.sample(lat,lon,canonical));
  if(hit?.weight===1)return hit;
  if(!xyz&&globalSurvey.hasData()){
    hit=combine(hit,globalSurvey.sample(lat,lon));
    if(hit?.weight===1)return hit;
  }
  if(!xyz&&online.hasData()){
    hit=combine(hit,online.sample(lat,lon));
    if(hit?.weight===1)return hit;
  }
  return combine(hit,worldRelief.sample(lat,lon));
}

/** WGS84 degrees in, heights in metres relative to the source geoid.
 * Apply weight to the difference between this height and the global survey. */
export function demDetail(lat:number,lon:number){return survey(lat,lon,false);}

/** The local HGT reader defaults to the standard SRTM convention (EGM96).
 * Untagged Terrarium and ETOPO heights stay at their supplied sea level. */
export function groundDetail(lat:number,lon:number){return survey(lat,lon,!original);}

function survey(lat:number,lon:number,canonical:boolean):DemDetail|null {
  if(current&&!suppressed&&Number.isFinite(lon)) {
    const edge=.15-Math.max(Math.abs(lat-current.lat),Math.abs(wrapLongitude(lon-current.lon)));
    if(edge>0){
      const hit=current.sample(lat,lon,canonical);
      if(hit){
        hit.weight*=smooth(edge/fade);
        if(hit.weight>=1)return hit;
        return combine(hit,permanentAndOnline(lat,lon,canonical));
      }
    }
  }
  return permanentAndOnline(lat,lon,canonical);
}
