import {basinHeight} from './earthBasins.ts';
import {depthAt} from './earthCuts.ts';
import {groundDetail,withOriginalHeights,measuredBank,polarSurface,planetDemRevision} from './planetDEM.ts';
import {latticePlace,townAt} from './streamedRegions.ts';
import {marineMargin} from './planetShore.ts';
import {surfaceWater,waterRange} from './earthWater.ts';
import {inlandWater,WATER_RANGE} from './planetWater.ts';
import {riverBank} from './planetRivers.ts';
import {coastOverride,surveyedPort,portBank,tileBank} from './planetBanks.ts';
import land from './data/land50m.json' with {type:'json'};
import cover from './data/planetCover.json' with {type:'json'};
import {wrapLongitude,type Site} from './geo.ts';
import {planetHeight} from './planetRelief.ts';

// A 1/4-degree cell with no coastline is entirely land or water. Along
// coastlines a row of exact Natural Earth edge crossings resolves the point.
// Only the adjacent segments contribute to the coastal height taper.
const rows=720,cols=1440,shore=.052;
type Segment={x:number;y:number;dx:number;dy:number};
const bin=(v:number)=>Math.floor((v+90)*4);
const southCap=Math.min(...land.land.map(p=>p.bbox[1]))/1e6;
// Source clipping at the dateline leaves some closing vertices up to
// 781 microdegrees short. Merge those edges without altering delta decoding.
const longitude=(x:number)=>Math.abs(x)>=179999219?Math.sign(x)*180:x/1e6;
const column=(x:number)=>Math.min(cols-1,Math.floor((x+180)*4));
function indexCoasts(){
  const raster=new Uint8Array(rows*cols);
  const stripes:Segment[][]=Array.from({length:rows*8},()=>[]);
  const nearby=new Map<number,Segment[]>();
  for(const polygon of land.land) for(const ring of polygon.rings){
    let u=ring[0],v=ring[1];
    for(let i=2;i<ring.length;i+=2){
      const x=longitude(u),y=v/1e6;
      u+=ring[i];v+=ring[i+1];
      const end=longitude(u),dx=end-x,dy=ring[i+1]/1e6,seg={x,y,dx,dy};
      const min=Math.min(y,v/1e6),max=Math.max(y,v/1e6);
      if(dy)for(let k=Math.floor((min+90)*32);k<=Math.floor((max+90)*32);k++) stripes[k]?.push(seg);
      // The international date line and the closing cap in Antarctica
      // split the source polygons. They are not shorelines.
      if((!dx&&Math.abs(x)===180)||max<=southCap)continue;
      const west=Math.floor((Math.min(x,end)+180-shore*5)*4);
      const east=Math.floor((Math.max(x,end)+180+shore*5)*4);
      for(let j=Math.max(0,bin(min-shore));j<=Math.min(rows-1,bin(max+shore));j++){
        for(let l=west;l<=east;l++){
          const cell=j*cols+(l+cols)%cols;
          let list=nearby.get(cell);
          if(!list){list=[];nearby.set(cell,list);}
          list.push(seg);
        }
      }
    }
  }
  for(let j=0;j<rows;j++){
    const lat=(j+.5)/4-90;
    const crossings:number[]=[];
    for(const {x,y,dx,dy} of stripes[j*8+4]) {
      if((y>lat)!==(y+dy>lat))crossings.push(x+dx*(lat-y)/dy);
    }
    crossings.sort((a,b)=>a-b);
    for(let i=0;i+1<crossings.length;i+=2) {
      const first=Math.max(0,Math.ceil((crossings[i]+180)*4-.5));
      const last=Math.min(cols,Math.ceil((crossings[i+1]+180)*4-.5));
      raster.fill(1,j*cols+first,j*cols+last);
    }
  }
  for(const key of nearby.keys())raster[key]=2;
  return {raster,stripes,nearby};
}
let coasts:ReturnType<typeof indexCoasts>|undefined;
const smooth=(t:number)=>t*t*(3-2*t);
const rad=Math.PI/180;
function coast(lat:number,lon:number,signed=false){
  if(lat<=southCap)return 1;
  if(lat===90)return signed?-1:0;
  const {raster,stripes,nearby}=coasts??=indexCoasts();
  const id=Math.min(rows-1,bin(lat))*cols+column(lon);
  if(raster[id]!==2)return signed?raster[id]*2-1:raster[id];
  let hit=false;
  for(const {x,y,dx,dy} of stripes[Math.floor((lat+90)*32)]){
    if((y>lat)!==(y+dy>lat)&&lon<x+dx*(lat-y)/dy)hit=!hit;
  }
  if(!hit&&!signed)return 0;
  const scale=Math.max(.2,Math.cos(lat*rad));
  let d2=shore*shore;
  for(const s of nearby.get(id)!){
    const u=scale*s.dx,v=s.dy;
    const a=scale*wrapLongitude(lon-s.x),b=lat-s.y;
    const t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v||1)));
    d2=Math.min(d2,(a-u*t)**2+(b-v*t)**2);
  }
  if(signed)return (hit?1:-1)*Math.max(1e-8,Math.sqrt(d2)/shore);
  return Math.max(.000001,smooth(Math.sqrt(d2)/shore));
}

/** Approximate signed distance for coast interpolation. Positive on land,
 * capped at 6 km. OSM harbours are much narrower than a regional triangle. */
export function shoreDistanceV7(lat:number,lon:number):number{
  if(!Number.isFinite(lat)||Math.abs(lat)>90)throw new RangeError('Latitude terrestre invalide');
  lon=wrapLongitude(lon);
  if(!oldSurface&&surveyedPort(lat,lon)){
    const bank=portBank(lat,lon);
    if(bank)return bank.shore;
  }
  const d=coast(lat,lon,true);
  const weight=coastOverride(lat,lon,Math.max(0,d));
  if(weight!==Math.max(0,d))return weight>0?Math.min(90,weight*6000):-40;
  return d*6000;
}

function random(x:number,y:number,z:number){
  let h=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^Math.imul(z,0x65d200ce);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  return ((h^(h>>>15))|0)/2147483648;
}
function lerp(a:number,b:number,t:number){return a+(b-a)*t;}
function field(x:number,y:number,z:number) {
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
  return lerp(
    lerp(lerp(random(i,j,k),random(i+1,j,k),a),lerp(random(i,j+1,k),random(i+1,j+1,k),a),b),
    lerp(lerp(random(i,j,k+1),random(i+1,j,k+1),a),lerp(random(i,j+1,k+1),random(i+1,j+1,k+1),a),b),c);
}

/** Legacy V7 height for old landings. Its zero sentinel is not a water test in current flight. */
export function surfaceHeightV7(lat:number,lon:number):number{
  if(!Number.isFinite(lat)||Math.abs(lat)>90)throw new RangeError('Latitude terrestre invalide');
  lon=wrapLongitude(lon);
  const attenuation=coastOverride(lat,lon,coast(lat,lon));
  if(!attenuation)return 0;
  return groundShape(lat,lon,attenuation,planetHeight(lat,lon));
}
function groundShape(lat:number,lon:number,attenuation:number,raw:number){
  // Smooth local detail in a 3D field, continuous across poles and meridians.
  const phi=lat*rad,lambda=lon*rad,r=18750*Math.cos(phi);
  const x=r*Math.cos(lambda),y=r*Math.sin(lambda),z=18750*Math.sin(phi);
  const detail=8*field(x,y,z)+1.2*field(x*6,y*6,z*6);
  return .1+attenuation*(Math.max(3,raw)+detail*Math.min(1,Math.max(3,raw)/15));
}

let classes:string|undefined;
export function surfaceBiome(lat:number,lon:number,height:number,wet=height===0):Site['biome']|'ocean'{
  if(wet)return 'ocean';
  const abs=Math.abs(lat);
  if(abs>76||lat< -64||height>Math.max(2200,5250-abs*44))return 'ice';
  if(height>1850)return 'mountain';
  const row=Math.min(cover.height-1,Math.floor((90-lat)*4));
  const cell=row*cover.width+column(wrapLongitude(lon));
  const code=(classes??=atob(cover.data)).charCodeAt(cell>>2)>>>((cell&3)*2)&3;
  if(code===3&&abs>58)return 'ice';
  if(code===2&&abs<55)return 'desert';
  if(height<8&&abs<28&&code===1)return 'wetland';
  if(code===1&&abs<69)return 'forest';
  return 'grass';
}

export type SurfacePoint={
  polar?:number;surveyedIce?:boolean;iceFallback?:boolean;
  height:number;wet:boolean;shore:number;harbour?:number;inland?:'lake'|'river';flow?:number;width?:number;lateral?:number;
  name?:string;waterGrid?:number;estimated?:boolean;reservoir?:boolean;referenceLevel?:number;
};
const clamp01=(t:number)=>Math.min(1,Math.max(0,t));
// The pressure of a nearby bank decays smoothly into the native relief.
// Keep the shore slightly above the waterline even on coarse valley grids.
function bankProfile(dry:number,level:number,d:number,range:number){
  if(d<=0)return level;
  const bank=level+Math.min(1.6,d*.09);
  return lerp(bank,Math.max(bank,dry),smooth(clamp01(d/range)))+
    Math.min(0,dry-bank)*smooth(clamp01((d/range-.72)/.28));
}
// Radar sees roofs: in a town its relief bumps with every block. The street level is read
// among the lowest of the heights around, once the general slope is taken out.
const streets=new Map<number,number|null>();let streetsOf=NaN;
function streetLevel(i:number,j:number){
  const revision=planetDemRevision();
  if(revision!==streetsOf||streets.size>60000){streetsOf=revision;streets.clear();}
  const key=j*2**19+i;let level=streets.get(key);
  if(level!==undefined)return level;
  const at=latticePlace(i,j),north=24/110574,east=24/(111320*Math.cos(at.lat*rad)),heights:number[]=[];
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    const h=groundDetail(at.lat+a*north,at.lon+b*east);
    if(!h){streets.set(key,null);return null;}
    heights.push(h.height);
  }
  const mean=heights.reduce((n,h)=>n+h,0)/25;let up=0,across=0;
  heights.forEach((h,k)=>{up+=(Math.floor(k/5)-2)*h/50;across+=(k%5-2)*h/50;});
  const rest=heights.map((h,k)=>h-(Math.floor(k/5)-2)*up-(k%5-2)*across-mean).sort((a,b)=>a-b);
  level=mean+rest[6];streets.set(key,level);
  return level;
}
export const MIN_LAND_MSL=-500;
function measuredGround(lat:number,lon:number,base:number) {
  const tile=groundDetail(lat,lon);
  if(!oldSurface&&tile?.weight!==1)base=basinHeight(lat,lon,base);
  if(!tile)return base;
  const town=oldSurface||tile.resolutionM>200?undefined:townAt(lat,lon);let height=tile.height;
  if(town){
    let level=0;
    for(const p of town.posts)level+=p.share*(streetLevel(p.i,p.j)??height);
    height=lerp(height,level,town.weight);
  }
  // A negative radar height on land is meaningful. Bathymetric posts at
  // a coastal cut are not, so keep the dry bank where a sounding leaks in.
  if(oldSurface)height=Math.max(.1,height);
  else if(height<MIN_LAND_MSL)height=base;
  else if(height<0&&tile.resolutionM>200){
    const margin=marineMargin(lat,lon);
    height=lerp(base,height,smooth(clamp01(margin*5)));
  }
  return lerp(base,height,tile.weight);
}
let oldSurface=false;
export function withSurfaceV10<T>(fn:()=>T):T {
  const previous=oldSurface;
  oldSurface=true;
  try{return withOriginalHeights(fn);}finally{oldSurface=previous;}
}
export function legacyCoast(){return oldSurface;}

function portPoint(lat:number,lon:number,bank:{shore:number;weight:number}):SurfacePoint {
  const {shore,weight}=bank;
  let height=0;
  if(shore>0){
    // SRTM includes masts and buildings and can also read zero on a narrow
    // pier. Keep a low apron, then return to the measured inland gradient.
    const attenuation=smooth(shore/6000);
    const relief=measuredGround(lat,lon,groundShape(lat,lon,attenuation,planetHeight(lat,lon)));
    const grade=smooth(clamp01((shore-5)/Math.min(80,16+Math.max(0,relief)*2)));
    const quay=lerp(2.2,relief,smooth(clamp01((relief-12)/32)));
    height=lerp(quay,Math.max(1.7,relief),grade);
  }
  if(weight===1)return {height,wet:shore<0,shore,harbour:1};
  const base=worldPoint(lat,lon);
  const d=lerp(base.shore,shore,weight);
  if(d<=0)return {height:0,wet:true,shore:Math.min(-.00001,d),harbour:weight};
  const dry=lerp(Math.max(0,base.shore),Math.max(0,shore),weight);
  const h=lerp(base.height,height,weight)*d/dry;
  return {height:Math.max(.001,h),wet:false,shore:d,harbour:weight};
}

// Water found in the tiles lies on the measured relief, which is that of its own surface.
// The lowest of five close heights keeps a stream in its bed on a slope.
function inlandLevel(lat:number,lon:number,attenuation:number){
  const north=4e-4,east=north/Math.max(.1,Math.cos(lat*rad));let level=Infinity;
  for(const [a,b] of [[0,0],[north,0],[-north,0],[0,east],[0,-east]])
    level=Math.min(level,measuredGround(lat+a,lon+b,groundShape(lat+a,lon+b,attenuation,planetHeight(lat+a,lon+b))));
  return level-.5;
}
/** Land and water as mapped in the tiles in service. Outside them, the world survey takes over. */
function tilePoint(lat:number,lon:number,bank:NonNullable<ReturnType<typeof tileBank>>):SurfacePoint{
  const {shore,kind,weight,home}=bank,base=home?undefined:worldPoint(lat,lon);
  if(base?.wet)return base;
  const attenuation=Math.max(.000001,smooth(clamp01(marineMargin(lat,lon))));
  const ground=measuredGround(lat,lon,groundShape(lat,lon,attenuation,planetHeight(lat,lon)));
  const basin=kind&&kind!=='ocean'?inlandWater(lat,lon):null,known=basin&&basin.distance<300&&kind==='lake'?basin:null;
  const stream=kind==='river'?riverBank(lat,lon):null;
  const level=!kind||kind==='ocean'?0:known?known.level:inlandLevel(lat,lon,attenuation);
  const about=kind&&kind!=='ocean'?{inland:kind,name:known?.name??(stream&&stream.distance<900?stream.name:undefined),
    estimated:!known,flow:stream?.flow}:{};
  if(home&&shore<0)return {height:level,wet:true,shore,...about};
  const height=kind?bankProfile(ground,level,shore,48):ground;
  return {height:base?lerp(base.height,height,weight):height,wet:false,shore:base?Math.min(base.shore,shore):shore,...about};
}

/** Summits that the thirty-metre relief wears away: place, height above the sea, half width of the top, fall of the sides.
 * The one of Corcovado reads some 150 m too low, and its top 170 m too far west. */
const summits=[[-22.95194,-43.21056,704,18,.95]] as const;
export function surfacePoint(lat:number,lon:number):SurfacePoint{
  if(!Number.isFinite(lat)||Math.abs(lat)>90)throw new RangeError('Latitude terrestre invalide');
  lon=wrapLongitude(lon);
  if(!oldSurface){
    const bank=portBank(lat,lon);
    if(bank)return portPoint(lat,lon,bank);
  }else if(surveyedPort(lat,lon)){
    const height=surfaceHeightV7(lat,lon);
    return {height:height?measuredGround(lat,lon,height):0,wet:height===0,shore:shoreDistanceV7(lat,lon)};
  }
  // Cut only the final dry ground, after DEM and bank blending. Altering
  // measuredGround itself would lower river axes and surveyed quay levels.
  const polar=lat< -60&&!oldSurface?polarSurface(lat,lon):undefined;
  const tile=oldSurface||polar&&polar.code!==1?undefined:tileBank(lat,lon);
  // A generic sea polygon often includes the ice shelf itself. Only
  // terrestrial inland water can supplement the SCAR survey here.
  const ground=tile&&(!polar||tile.kind&&tile.kind!=='ocean')
    ?tilePoint(lat,lon,tile):worldPoint(lat,lon,polar);
  if(!ground.wet&&ground.shore>=12){
    const depth=depthAt(lat,lon);
    if(depth>0)ground.height=Math.min(ground.height,Math.max(.1,ground.height-depth));
  }
  if(!oldSurface&&!ground.wet)for(const [y,x,top,flat,fall] of summits){
    if(Math.abs(lat-y)>.007||Math.abs(lon-x)>.008)continue;
    const d=Math.hypot((lat-y)*111320,(lon-x)*111320*Math.cos(y*Math.PI/180)),height=top-fall*Math.max(0,d-flat);
    if(ground.height>top-400&&height>ground.height)ground.height=height;
  }
  return ground;
}
function worldPoint(lat:number,lon:number,
  polar=lat< -60&&!oldSurface?polarSurface(lat,lon):undefined):SurfacePoint {
  const shore=polar?.shore??marineMargin(lat,lon)*6000;
  const sea=shore/6000;
  if(polar&&polar.code>1){
    // Floating, perennial ice is load-bearing in this world. The sea
    // remains below it. A negative seabed post never describes its top.
    const tile=groundDetail(lat,lon);
    const base=polar.elevation??Math.max(1,planetHeight(lat,lon));
    const measured=!!tile&&tile.height>0;
    const height=measured?lerp(base,tile.height,tile.weight):base;
    return {height,wet:false,shore,polar:polar.code,surveyedIce:polar.fine,
      iceFallback:!measured||tile.weight<1};
  }
  const body=inlandWater(lat,lon);
  const lake=oldSurface&&body&&body.level<.1?{...body,level:.1}:body;
  const post=oldSurface?undefined:measuredBank(lat,lon);
  const localLake=lake&&post&&surfaceWater.covers(lat,lon);
  if(lake&&lake.distance<=0&&!localLake){
    return {height:lake.level,wet:true,shore:Math.min(-.00001,lake.distance),inland:'lake',
      name:lake.name,estimated:lake.estimated,reservoir:lake.reservoir,referenceLevel:lake.referenceLevel};
  }
  if(sea<=0)return polar?{height:0,wet:true,shore,polar:0,surveyedIce:polar.fine}:{height:0,wet:true,shore};
  const attenuation=Math.max(.000001,smooth(sea));
  const raw=planetHeight(lat,lon);
  let height=measuredGround(lat,lon,groundShape(lat,lon,attenuation,raw));
  const river=riverBank(lat,lon);
  if(post){
    // JRC observes surface area, not altitude. Keep surveyed lake levels
    // (also below sea level), otherwise fit a bed to the surrounding DEM.
    // Avoid the modelled centreline in a neighbourhood with observed water.
    const d=post.shore;
    if(d>=52&&d<waterRange)return {height,wet:false,shore:Math.min(shore,d)};
    if(d<52){
      const known=lake&&lake.distance<300?lake:undefined;
      const level=known?.level??inlandLevel(lat,lon,attenuation);
      const wet=d<=0;
      return {height:wet?level:bankProfile(height,level,d,52),wet,
        shore:wet?Math.min(-.00001,d):Math.min(shore,d),waterGrid:post.span===1?28:111,
        inland:known?'lake':river?'river':'lake',flow:known?undefined:river?.flow,name:known?.name??river?.name,
        estimated:known?.estimated??true,reservoir:known?.reservoir,referenceLevel:known?.referenceLevel};
    }
    if(localLake||river&&surfaceWater.covers(lat,lon))return {height,wet:false,shore};
  }
  if(river){
    const d=river.distance;
    // Take the elevation at the centreline so both banks meet one surface.
    // The local reach can climb where the coarse DEM crosses a ridge.
    const axis=measuredGround(river.axisLat,river.axisLon,attenuation*Math.max(3,planetHeight(river.axisLat,river.axisLon)));
    const level=Math.max(oldSurface?.1:MIN_LAND_MSL,axis-1.8*attenuation);
    // Apply the same two filters on both sides of the distance bisector.
    // Nearest-bank selection only changes the label, never the relief.
    height=bankProfile(height,level,d,350);
    if(lake)height=bankProfile(height,lake.level,lake.distance,WATER_RANGE);
    if(d<=0||!lake||d<lake.distance){
      return {height,wet:d<=0,shore:d<=0?Math.min(-.00001,d):Math.min(shore,d),
        inland:'river',name:river.name,estimated:true,flow:river.flow,width:river.width,lateral:river.lateral};
    }
  }
  if(lake){
    if(!river)height=bankProfile(height,lake.level,lake.distance,WATER_RANGE);
    return {height,wet:false,shore:Math.min(shore,lake.distance),inland:'lake',name:lake.name,
      estimated:lake.estimated,reservoir:lake.reservoir,referenceLevel:lake.referenceLevel};
  }
  return polar?{height,wet:false,shore,polar:polar.code,surveyedIce:polar.fine}:{height,wet:false,shore};
}
export function surfaceHeight(lat:number,lon:number){return surfacePoint(lat,lon).height;}
export function surfaceWet(lat:number,lon:number){return surfacePoint(lat,lon).wet;}
export function shoreDistance(lat:number,lon:number){return surfacePoint(lat,lon).shore;}
