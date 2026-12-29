import { cubeKey, cubeNeighbor, cubeTile, cubeTilePoint, advanceGeo, inverseGeo, type CubeTile, type LatLon } from './planetGeodesy.ts';
import { surfacePoint, surfaceBiome } from './planetSurface.ts';
import { planetDemRevision } from './planetDEM.ts';
import {settlements} from './earthSettlement.ts';
import {earthHabitats} from './earthEcoregions.ts';
import {regionalBand} from './regionalWildlife.ts';
import {measured} from './regionalMeasures.ts';
import {mammals,type RegionalKind} from './regionalSpecies.ts';
import {worldCover} from './worldCover.ts';
import {estimateRevision,estimateAt,groundAt,townAt} from './streamedRegions.ts';
import { cityDistrict, cityRoof, streamedRegions } from './planetObstacles.ts';
import { localRegions } from './osm.ts';
import type { Site } from './geo.ts';
import { lifeCycle, wolfSlot, youngSlot, yearlingSlot, disturb, pressureLimit,
  type LifeCycle, type Rescue, type Pressure } from './planetLife.ts';
import { summarize, type BiosphereReading, type FieldPatch, type HabitatSignal } from './planetBiosphere.ts';
import { weather } from './weather.ts';
import type { PlanetFrame } from './planetFrame.ts';

export const speciesNames={deer:'Cerf',ibex:'Bouquetin',gazelle:'Gazelle',reindeer:'Renne',boar:'Sanglier',wolf:'Loup'};
export type EarthSpecies=keyof typeof speciesNames;
type Fix=LatLon & {
  id:string;species:EarthSpecies;kind?:RegionalKind;altitude:number;heading:number;distance:number;
};
/** The six historical movement families remain stable in old saves.
 * The actual animal, coat, footprint and field name share a regional key. */
export function animalName(a:Pick<Fix,'species'|'kind'>){
  return a.kind?mammals[a.kind].label:speciesNames[a.species];
}
export type EarthAnimal=Fix & {
  state:'rest'|'graze'|'walk'|'alert'|'flee'|'stalk'|'chase'|'feed'|'display';
  scale:number;speed:number;juvenile?:boolean;preyId?:string;motherId?:string;forage?:number;
  yearling?:boolean;migration?:string;
};
export type EarthTrack=Fix & {age:number;strength:number;left:boolean;scale?:number};
export type EcologyFrame={animals:EarthAnimal[];tracks:EarthTrack[];patches?:FieldPatch[]};
export type EcologySight={kind:'animal';target:EarthAnimal}|{kind:'track';target:EarthTrack};

const TAU=Math.PI*2,DAY=86400,LEVEL=17;
const seasonLength=365.2422;
function seconds(jd:number) {
  // Julian binary64 rounding can be a few tens of microseconds either
  // side of midnight or of an integer-second footprint boundary.
  const value=(jd-2451545)*DAY,whole=Math.round(value);
  return Math.abs(value-whole)<.00005?whole:value;
}
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const ease=(t:number)=>t*t*(3-2*t);
const head=(east:number,north:number)=>(Math.atan2(east,north)+TAU)%TAU;
const speciesRange={ibex:25,reindeer:43,gazelle:32,deer:21,boar:14};
const torso={deer:.87,reindeer:.9,gazelle:.68,boar:.52,ibex:.67,wolf:.61};
const speciesPace={ibex:8,reindeer:10,gazelle:12,deer:10,boar:7,wolf:11};
type Band=Site & {
  species:Exclude<EarthSpecies,'wolf'>;kind?:RegionalKind;predator?:RegionalKind;size:number;clock:number;angle:number;
  route?:{calving:boolean;camps:Offset[];out:number;back:number;hour:number};wolf?:boolean;
  radius:number;range:number;life:number;
};
type Group=Band & {cycle:LifeCycle};
type Offset={x:number;y:number};
type Print=Offset & {at:number;heading:number;left:boolean;life:number};
type Alarm=Offset & {id:string;at:number;dx:number;dy:number};
type Move=Offset & {state:EarthAnimal['state']};

// A fictional corridor on Finnmarksvidda. Its herd keeps the address of
// the winter camp throughout the year, even when crossing hundreds of tiles.
export const FINNMARK=[
  {lat:69.005,lon:23.580},{lat:69.067,lon:23.595},{lat:69.135,lon:23.574},
  {lat:69.200,lon:23.598},{lat:69.256,lon:23.577},
] as const;
// An independent, fictional northern Alaska route. The two migrations use
// different dates, hours and family structures but share geodesic projection.
export const YUKON_FLATS=[
  {lat:66.73,lon:-145.9},{lat:66.786,lon:-145.885},{lat:66.839,lon:-145.906},
  {lat:66.899,lon:-145.882},{lat:66.956,lon:-145.903},
] as const;
// Fictional seasonal routes chosen over continuous, dry ground in the
// bundled relief. The chart uses the date at selection, not a homing signal.
const BOHEMIA=[
  {lat:48.90,lon:13.20},{lat:48.93893,lon:13.16588},{lat:48.97785,lon:13.13170},
  {lat:49.01677,lon:13.09747},{lat:49.05567,lon:13.06318},
];
const TARENTAISE=[
  {lat:45.44,lon:6.70},{lat:45.48345,lon:6.68345},{lat:45.52690,lon:6.66687},
  {lat:45.57035,lon:6.65027},{lat:45.61380,lon:6.63364},
];
const DORNOD=[
  {lat:46.90,lon:113.90},{lat:46.93895,lon:113.86717},{lat:46.97788,lon:113.83429},
  {lat:47.01681,lon:113.80136},{lat:47.05573,lon:113.76838},
];

type Migration=Omit<NonNullable<Band['route']>,'camps'>;
function migration(stops:readonly LatLon[],group:Pick<Band,'name'|'size'|'altitude'|'wolf'|'species'|'biome'>,calendar:Migration):Band{
  const home=stops[0],winter=cubeTile(home,LEVEL);
  const camps=stops.map(stop=>{
    const line=inverseGeo(home,stop);
    return {x:Math.sin(line.heading)*line.metres,y:Math.cos(line.heading)*line.metres};
  });
  const skin={reindeer:'renne',ibex:'bouquetin',gazelle:'gazelle-mongole',deer:'cerf-elaphe',boar:'sanglier'} as const;
  return {...home,kind:skin[group.species],predator:group.wolf?'loup':undefined,id:[winter.face,winter.x,winter.y].join('-'),
    ...group,fictional:false,range:1,clock:.18,angle:.6,life:180,radius:105,
    route:{...calendar,camps}};
}
const migrants=migration(FINNMARK,{name:'Finnmark',altitude:400,size:8,species:'reindeer',biome:'grass'},
  {out:18,back:21,hour:4,calving:false});
const alaska=migration(YUKON_FLATS,{name:'Yukon Flats',altitude:118,size:5,wolf:true,species:'reindeer',biome:'grass'},
  {out:26,back:14,hour:16,calving:true});
const routes=[migrants,alaska,
  migration(BOHEMIA,{name:'Bohême',altitude:660,size:5,wolf:true,species:'deer',biome:'forest'},
    {out:12,back:22,hour:3,calving:true}),
  migration(TARENTAISE,{name:'Tarentaise',altitude:1890,size:6,species:'ibex',biome:'mountain'},
    {out:23,back:13,hour:5,calving:true}),
  migration(DORNOD,{name:'Dornod',altitude:934,size:7,species:'gazelle',biome:'desert'},
    {out:16,back:5,hour:1,calving:true}),
];
const stationary={x:0,y:0,stride:0};

// Keep the last reachable camp on the same corridor if an imported street
// pack or a measured terrain revision cuts the route. Recheck only when the
// relief / urban coverage changes, never once per animal or footprint.
const admissions=new Map<string,{signature:string;last:number}>();
function admissible(b:Band){
  const signature=[planetDemRevision(),estimateRevision(),...[...streamedRegions.values(),...localRegions.values()].map(s=>s.bounds.join(','))].join('/');
  const prev=admissions.get(b.id);
  if(prev?.signature===signature)return prev.last;
  const camps=b.route!.camps;
  let last=0;
  legs:for(let i=1;i<camps.length;i++){
    const a=camps[i-1],z=camps[i];
    const step=Math.hypot(z.x-a.x,z.y-a.y)/64;
    let height=0;
    for(let n=0;n<=64;n++){
      const p=project(b,{x:a.x+(z.x-a.x)*n/64,y:a.y+(z.y-a.y)*n/64});
      const h=surfacePoint(p.lat,p.lon);
      if(h.wet||h.shore<90||urban(p)||n&&Math.abs(h.height-height)>step*.42)break legs;
      height=h.height;
    }
    last=i;
  }
  admissions.set(b.id,{signature,last});
  return last;
}
function openRoute(b:Band):Band{
  const last=admissible(b);
  if(last===4)return b;
  const route=b.route!;
  return {...b,route:{...route,camps:route.camps.map((p,i)=>i>last?route.camps[last]:p)}};
}

// The camps and start times are UTC. Daily stops avoid a slow unbroken
// drift from April through September. Spring and autumn retrace the same path.
function transit(band:Band,t:number){
  if(!band.route)return stationary;
  const {camps,out,back:homeward,hour}=band.route;
  const ms=946728000000+1000*t;
  const year=new Date(ms).getUTCFullYear();
  const back=Date.UTC(year,8,homeward,hour);
  const northbound=ms<back;
  const day=(ms-(northbound?Date.UTC(year,3,out,hour):back))/86400000;
  const stage=Math.floor(day);
  if(stage<0)return {...camps[0],stride:0};
  if(stage>=4)return {...camps[northbound?4:0],stride:0};
  const u=clamp(12*(day-stage)),f=ease(u);
  const a=camps[northbound?stage:4-stage],b=camps[northbound?stage+1:3-stage];
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,stride:a===b?0:ease(clamp(30*Math.min(u,1-u)))};
}

export function finnmarkCentre(jd:number):LatLon {
  return project(migrants,transit(migrants,seconds(jd)));
}

export function yukonCentre(jd:number):LatLon {
  return project(alaska,transit(alaska,seconds(jd)));
}

export function migrationDestinations(jd:number){
  return routes.map(source=>{
    const b=openRoute(source),p=project(b,transit(b,seconds(jd)));
    return {name:b.name,species:b.species,lat:+p.lat.toFixed(6),lon:+p.lon.toFixed(6),held:b!==source};
  });
}

function inRange(a:Alarm){
  const route=routes.find(b=>a.id.startsWith(b.id+'-'));
  const within=(o:Offset)=>Math.hypot(a.x-o.x,a.y-o.y)<=106&&Math.hypot(a.x+a.dx-o.x,a.y+a.dy-o.y)<=106;
  return route?within(transit(route,a.at))||route.route!.camps.some(within):within(stationary);
}

// One address on the same cubed ellipsoid as the terrain. No per-frame RNG,
// and no duplicated herds on the seams or at either geographic pole.
function random(seed:number) {
  let n=Math.imul(seed^(seed>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function habitat(tile:CubeTile):Band|null {
  const {face,x,y}=tile;
  const id=[face,x,y].join('-');
  if(routes.some(b=>id===b.id))return null;
  const seed=Math.imul(face+1,0x443f39ab)^Math.imul(x,0x595c217d)^Math.imul(y,0x74d07a35);
  const density=random(seed);
  if(density>.39)return null;
  const p=cubeTilePoint(tile,.35+.3*random(seed+1),.35+.3*random(seed+2));
  if(p.lat< -58||p.lat>75)return null;
  const h=surfacePoint(p.lat,p.lon);
  if(h.wet||h.shore<12||h.height>4300)return null;
  const terrain=groundAt(p.lat,p.lon)?.kind;
  if(terrain==='built'||terrain==='water'||terrain==='ice')return null;
  const biome=terrain==='forest'||terrain==='wetland'?terrain:terrain==='field'||terrain==='grass'?'grass':surfaceBiome(p.lat,p.lon,h.height,false);
  const species=biome==='desert'?'gazelle':biome==='mountain'?'ibex':
    p.lat>61?'reindeer':biome==='wetland'||(biome==='forest'&&random(seed+3)<.43)?'boar':'deer';
  if(biome==='ice'||biome==='ocean'||density>(biome==='desert'?.21:biome==='mountain'?.27:.39))return null;
  const radius=Math.min(105,h.shore-2);
  const wolf=p.lat>44&&(p.lon< -54||p.lon>5)&&radius>100&&
    (species==='deer'||species==='reindeer')&&random(seed+7)<.037;
  const local=regionalBand({...p,altitude:h.height,biome,fresh:!!h.inland&&h.shore<180},species,random(seed+8),radius>100?random(seed+9):1,wolf);
  if(!local)return null;
  return {...p,...local,species,radius,altitude:h.height,biome,fictional:false,name:mammals[local.kind].label,
    wolf:!!local.predator,
    id,size:2+Math.floor(random(seed+4)*3),
    range:Math.min(1,radius/(speciesRange[species]+37)),angle:TAU*random(seed+5),
    clock:random(seed+6),life:h.shore<60?48:biome==='wetland'?60:biome==='desert'?95:180};
}

function urban(p:LatLon) {
  const ground=groundAt(p.lat,p.lon);
  if(ground?.kind==='built'||ground?.kind==='water')return true;
  if(estimateAt(p.lat,p.lon)&&cityRoof(p.lat,p.lon,6)!==null)return true;
  if(ground?.kind==='forest'||ground?.kind==='scrub'||ground?.kind==='field'||ground?.kind==='wetland'){
    return !!townAt(p.lat,p.lon)||cityRoof(p.lat,p.lon,4)!==null;
  }
  const district=settlements.at(p.lat,p.lon);
  return !!district&&(district.urban||district.rank>=5)||cityDistrict(p.lat,p.lon)!==null;
}

function neighbours(centre:CubeTile,previous:Map<string,Band|null>) {
  const next=new Map<string,Band|null>();
  function visit(tile:CubeTile) {
    const key=cubeKey(tile);
    if(next.has(key))return false;
    next.set(key,previous.has(key)?previous.get(key)!:habitat(tile));
    return true;
  }
  visit(centre);
  let edge=[centre];
  for(let n=0;n<6;n++){
    const ring:CubeTile[]=[];
    for(const t of edge)for(const e of ['top','right','bottom','left'] as const){
      const other=cubeNeighbor(t,e);
      if(visit(other))ring.push(other);
    }
    edge=ring;
  }
  return next;
}

// Members move in loose parallel formation. Local solar time changes which
// grazing patch they favour. The season shifts the entire group's range.
function routine(b:Band,i:number,t:number):Move {
  const day=t/DAY,solar=TAU*(day+b.lon/360);
  const noon=Math.cos(solar),active=b.species==='boar'?-noon:noon;
  const towardsNorth=Math.sin(TAU*(day-79)/seasonLength);
  const phase=TAU*(t/(99+29*b.clock)+b.clock+i*.006);
  const u=(phase/TAU%1+1)%1;
  const duration=.62+.18*active;
  const a=TAU*ease(clamp(u/duration));
  const lane=(i-(b.size-1)/2)*3.3;
  const along=14*Math.cos(a)+lane;
  const side=6*Math.sin(a)+(i%2?1.8:-1.8);
  const c=Math.cos(b.angle),s=Math.sin(b.angle);
  const x=(along*c-side*s+9*noon)*b.range,y=(along*s+side*c)*b.range;
  const state=u<duration?'walk':active<-.3?'rest':'graze';
  if(b.route){
    const path=transit(b,t),graze=1-path.stride;
    return {x:path.x+x*graze+lane*path.stride,
      y:path.y+y*graze+(i%2?1:-1)*path.stride*3,state:path.stride>.1?'walk':state};
  }
  return {x,y:y+speciesRange[b.species]*towardsNorth*b.range,state};
}

// Recruitment and predation share one clock. The wolf follows the same
// member before the sprint, at contact and while leaving a trail. Positions
// depend on the date of the print, never on a render-frame integration step.
function behaviour(b:Group,i:number,t:number):Move {
  const life=b.cycle,wolf=i===wolfSlot,young=i===youngSlot;
  const age=t-life.chase;
  const targetIsYoung=life.target===life.id;
  const source=(n:number,time:number):Move=>{
    if(n===youngSlot||n===yearlingSlot){
      const dam=routine(b,0,time);
      const birth=n===youngSlot?life.birth:life.yearling!.birth;
      const spread=ease(clamp(((time-birth)/DAY-200)/135));
      return {...dam,x:dam.x-4.1*spread*b.range,y:dam.y-(2.25+1.5*spread)*b.range};
    }
    const p=routine(b,n,time);
    if(p.state==='graze'&&life.forage<.18)p.state='rest';
    if(n===1&&life.display&&(p.state==='graze'||p.state==='rest'))p.state='display';
    return p;
  };
  if(!wolf&&(age<0||age>=130||life.aborted<=life.chase))return source(i,t);
  const target=targetIsYoung?youngSlot:0;
  const angle=b.route?0:b.angle;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const shift=(p:Move,d:number,state:EarthAnimal['state']):Move=>({x:p.x+d*dx,y:p.y+d*dy,state});
  const blend=(a:Move,c:Move,f:number):Move=>({x:a.x+(c.x-a.x)*f,y:a.y+(c.y-a.y)*f,state:'walk'});
  const patrol=()=>{
    const leader=source(0,t);
    return shift(leader,-43,leader.state==='walk'?'walk':'alert');
  };
  if(wolf&&age< -30)return patrol();
  if(wolf&&life.aborted<=t){
    const until=t-life.aborted;
    if(until>=36)return patrol();
    // Resume exactly where contact was broken, even after reloading.
    const stop=behaviour({...b,cycle:{...life,aborted:Infinity}},i,life.aborted);
    if(until<4)return {...stop,state:'alert'};
    return blend(stop,patrol(),ease((until-4)/32));
  }
  if(wolf&&age<0){
    const approach=shift(source(target,t),-24,'stalk');
    return {...blend(patrol(),approach,ease((age+30)/30)),state:'stalk'};
  }
  // Freeze the formation at take-off. After six seconds an adult retains
  // a lead over the wolf while the vulnerable calf has lost its head start.
  if(wolf&&age>=130)return patrol();
  const start=source(wolf?target:i,life.chase);
  if(wolf){
    if(age<6)return shift(start,-24+10*age,'chase');
    const stop=shift(start,36,life.kill?'feed':'alert');
    const until=life.kill?74:12;
    if(age<until)return stop;
    return blend(stop,patrol(),ease((age-until)/(130-until)));
  }
  const pace=young&&life.kill?6:8;
  if(age<6)return shift(start,pace*age,'flee');
  const stop=shift(start,6*pace,'alert');
  return age<16?stop:blend(stop,source(i,t),ease((age-16)/114));
}

// Disturbances are sparse and expressed in metres at the herd's anchor.
// An individual can leave and return while outside the rendered window.
function position(b:Group,i:number,t:number,alarms:Alarm[]):Move {
  const normal=behaviour(b,i,t);
  for(let j=alarms.length-1;j>=0;j--){
    const a=alarms[j],age=t-a.at;
    if(age<0)continue;
    if(age>=68)break;
    const run=Math.hypot(a.dx,a.dy)/speciesPace[i===wolfSlot?'wolf':b.species];
    const distance=age<run?age/run:1-ease(clamp((age-10)/22));
    const back=ease(clamp((age-32)/36));
    return {x:a.x+distance*a.dx+back*(normal.x-a.x),y:a.y+distance*a.dy+back*(normal.y-a.y),
      state:age<run?'flee':age<10?'alert':'walk'};
  }
  return normal;
}

function course(b:Group,i:number,t:number,alarms:Alarm[],at:Move){
  const next=position(b,i,t+.1,alarms);
  const dx=next.x-at.x,dy=next.y-at.y;
  const speed=10*Math.hypot(dx,dy);
  const ahead=b.route?0:b.angle;
  return {heading:speed>.04?head(dx,dy):i===wolfSlot?head(Math.cos(ahead),Math.sin(ahead)):
    head(-Math.sin(b.angle),Math.cos(b.angle)),speed};
}

function project(b:Band,p:Offset) {
  const {lat,lon}=advanceGeo(b,head(p.x,p.y),Math.hypot(p.x,p.y));
  return {lat,lon};
}

function safe(p:LatLon) {
  if(urban(p))return null;
  const h=surfacePoint(p.lat,p.lon);
  return h.wet||h.shore<.65?null:h.height;
}

function escape(b:Band,id:string,t:number,at:Move,height:number,bearing:number):Alarm|undefined {
  const slope=b.species==='ibex'?.9:.56;
  const origin=transit(b,t);
  if(Math.hypot(at.x-origin.x,at.y-origin.y)>b.radius)return;
  let best=0,alarm:Alarm|undefined;
  for(const angle of [0,.62,-.62,1.22,-1.22,1.7,-1.7]){
    const x=Math.sin(bearing+angle),y=Math.cos(bearing+angle);
    let last=height;
    for(let d=2;d<=32;d+=2){
      const p={x:at.x+x*d,y:at.y+y*d};
      if(Math.hypot(p.x-origin.x,p.y-origin.y)>b.radius)break;
      const h=safe(project(b,p));
      if(h===null||Math.abs(h-last)>slope*2)break;
      last=h;
      if(d>best){best=d;alarm={id,at:t,x:at.x,y:at.y,dx:x*d,dy:y*d};}
    }
    if(best>=24)break;
  }
  return best>=6?alarm:undefined;
}

const eye=(f:PlanetFrame)=>f.altitude+(f.onFoot?1.86:2.67);
function visible(f:PlanetFrame,d:number,angle:number,h:number) {
  const y=eye(f);
  // A parked ship can obscure the hunter and the observed animal. Check
  // its oriented hull conservatively before probing the terrain.
  if(f.ship){
    const ship=inverseGeo(f,f.ship);
    const dx=Math.sin(ship.heading-f.ship.heading)*ship.metres;
    const dy=Math.cos(ship.heading-f.ship.heading)*ship.metres;
    const sx=Math.sin(angle-f.ship.heading),sy=Math.cos(angle-f.ship.heading);
    const base=surfacePoint(f.ship.lat,f.ship.lon).height;
    if(ship.metres<d+9)for(let a=Math.max(0,ship.metres-9);a<Math.min(d,ship.metres+9);a+=.5){
      if(Math.abs(sx*a-dx)<4.4&&Math.abs(sy*a-dy)<6.8&&y+(h-y)*a/d<base+4)return false;
    }
  }
  for(let a=2;a<d-.25;a+=2.5){
    const p=advanceGeo(f,angle,a);
    if((cityRoof(p.lat,p.lon)??surfacePoint(p.lat,p.lon).height)>y+(h-y)*a/d)return false;
  }
  return true;
}

/** Optical sighting, limited by the actual terrain and observer's aim.
 * The caller owns mask availability and the choice to record a sighting. */
export function ecologySight(f:PlanetFrame,eco:EcologyFrame):EcologySight|null {
  if(f.mask===false||f.charge===0)return null;
  let sight:EcologySight|null=null,score=-1;
  function consider(s:EcologySight){
    const p=s.target,track=s.kind==='track';
    if(p.distance>(track?14:145)||Math.hypot(p.distance,p.altitude-f.altitude)>=240)return;
    const h=p.altitude+(track?.035:(p.kind?measured[p.kind].trunk:torso[p.species])*s.target.scale);
    const pitch=Math.atan2(h-eye(f),p.distance);
    const bearing=inverseGeo(f,p).heading;
    const dot=Math.sin(pitch)*Math.sin(f.pitch)+Math.cos(pitch)*Math.cos(f.pitch)*Math.cos(bearing-f.heading);
    if(dot<Math.cos(track?.37:.2)||dot<=score||!visible(f,p.distance,bearing,h))return;
    sight=s;score=dot;
  }
  for(const target of eco.animals)consider({kind:'animal',target});
  if(f.onFoot&&!f.thermal)for(const target of eco.tracks)consider({kind:'track',target});
  return sight;
}

export const ECOLOGY_KEY='spee.earth.ecology.v1';
const alarmLimit=128;
const rescueLimit=48;
const youngId=/^[0-5]-\d{1,6}-\d{1,6}-9-\d{4}$/;
function validPressure(v:Pressure[]){
  return Array.isArray(v)&&v.length<=pressureLimit&&v.every((p,i)=>p&&Object.keys(p).length===3&&
    typeof p.id==='string'&&/^[0-5]-\d{1,6}-\d{1,6}$/.test(p.id)&&Number.isFinite(p.at)&&Math.abs(p.at)<=2e10&&
    Number.isInteger(p.level)&&p.level>0&&p.level<=3&&(!i||v[i-1].at<=p.at)&&
    !v.slice(0,i).some(e=>e.id===p.id&&p.at-e.at<68));
}
function archive():{alarms:Alarm[];rescues:Rescue[];pressure:Pressure[]} {
  try{
    const raw=localStorage.getItem(ECOLOGY_KEY);
    if(raw&&raw.length<=32768){
      const data=JSON.parse(raw);
      if(data?.version===1&&Array.isArray(data.alarms)&&data.alarms.length<=alarmLimit&&
        (data.pressure===undefined||validPressure(data.pressure))&&
        (data.rescues===undefined||Array.isArray(data.rescues)&&data.rescues.length<=rescueLimit&&
          data.rescues.every((a:Rescue)=>a&&Object.keys(a).length===2&&typeof a.id==='string'&&
            youngId.test(a.id)&&Number.isFinite(a.at)&&Math.abs(a.at)<=2e10))&&
        data.alarms.every((a:Alarm)=>a&&Object.keys(a).length===6&&typeof a.id==='string'&&
          (/^[0-5]-\d{1,6}-\d{1,6}-[0-8]$/.test(a.id)||youngId.test(a.id))&&[a.at,a.x,a.y,a.dx,a.dy].every(Number.isFinite)&&
          Math.abs(a.at)<=2e10&&inRange(a)&&Math.hypot(a.dx,a.dy)<=32.01&&
          Math.hypot(a.dx,a.dy)>=5.99))return {alarms:data.alarms,rescues:data.rescues??[],pressure:data.pressure??[]};
    }
  }catch{ /* The clock still reconstructs ordinary movements without local storage. */ }
  return {alarms:[],rescues:[],pressure:[]};
}

export class PlanetEcology {
  summary:BiosphereReading|null=null;
  private centre='';
  private bands=new Map<string,Band|null>();
  private history=archive();
  private changed=false;
  private revision=-1;
  private tracks=new Map<string,{second:number;prints:Print[]}>();

  save() {
    if(!this.changed)return true;
    try{
      const alarms=this.history.alarms.slice();
      const encode=()=>JSON.stringify({version:1,...this.history,alarms});
      let raw=encode();
      while(raw.length>32768&&alarms.length){
        alarms.shift();
        raw=encode();
      }
      localStorage.setItem(ECOLOGY_KEY,raw);
      this.changed=false;
      return true;
    }catch{return false;}
  }

  private trail(b:Group,i:number,id:string,t:number,alarms:Alarm[]) {
    const second=Math.floor(t);
    const prev=this.tracks.get(id);
    if(prev&&prev.second===second)return prev.prints;
    const oldest=second-b.life;
    const reuse=prev&&prev.second>=oldest&&prev.second<second;
    const prints=reuse?prev.prints.filter(a=>a.at>oldest-1):[];
    // Each second owns its own steps. Reconstruct only new seconds in
    // normal play. Re-entering a cell after travel uses the same schedule.
    const start=reuse?prev.second+1:oldest;
    let last=position(b,i,start-1,alarms),period=NaN,life=b.life;
    const kind=i===wolfSlot?b.predator:b.kind;
    const stride=kind?measured[kind]:undefined;
    const bound=kind&&mammals[kind].print==='bound';
    const stagger=stride?Math.max(.018,Math.abs(stride.hip[0])*.78):.12;
    const spacing=stride?Math.max(.244,Math.min(2.44,stride.trunk*(bound?3.12:1.55))):1.6;
    for(let time=start;time<=second;time++){
      const p=position(b,i,time,alarms);
      const dx=p.x-last.x,dy=p.y-last.y;
      const d=Math.hypot(dx,dy);
      const cohort=i===youngSlot?b.cycle:i===yearlingSlot?b.cycle.yearling:null;
      if(d>.34&&(!cohort||time>cohort.birth&&time<=cohort.end)){
        // Erosion is fixed by the local front at deposition. Using birth
        // conditions prevents an eroded mark from returning under clear skies.
        const epoch=Math.floor(time/30);
        if(period!==epoch){
          period=epoch;
          const site=b.route?{...b,...project(b,p)}:b;
          const {precipitation,dust}=weather(site,2451545+30*period/DAY);
          life=b.life/(1+1.6*precipitation+1.2*dust);
        }
        const heading=head(dx,dy),steps=Math.min(bound?3:5,Math.ceil(d/spacing));
        for(let k=1;k<=steps;k++){
          const x=last.x+dx*k/steps,y=last.y+dy*k/steps;
          for(let foot=0;foot<(bound?2:1);foot++){
            const left=bound?foot===0:(time+k-steps)%2===0,offset=left?-stagger:stagger;
            prints.push({x:x+dy/d*offset,y:y-dx/d*offset,at:time-1+k/steps,heading,left,life});
          }
        }
      }
      last=p;
    }
    this.tracks.set(id,{second,prints});
    return prints;
  }

  private pasture(b:Group,f:PlanetFrame,origin:Offset,patches:FieldPatch[]){
    const {web,death}=b.cycle;
    const append=(offset:Offset,seed:number,remains=0)=>{
      const geo=project(b,offset);
      const distance=inverseGeo(f,geo).metres;
      if(distance>62||f.ship&&inverseGeo(f.ship,geo).metres<9)return;
      const altitude=safe(geo);
      if(altitude===null)return;
      patches.push({...geo,altitude,distance,biome:b.biome,seed,remains,
        cover:web.forage,bloom:web.bloom,trampled:web.trampled,pollination:web.pollination});
    };
    // The remains stay at the place of contact rather than following
    // a predator which has already returned to its normal circuit.
    if(web.remains>0){
      const cycle=lifeCycle(b,death,this.history.rescues,this.history.pressure);
      append(behaviour({...b,cycle},wolfSlot,death),b.clock,web.remains);
    }
    // Plants grow at fixed coordinates. During a long transit each camp
    // has its own pasture, and no vegetation slides with the animals.
    if(b.route&&!b.route.camps.some(c=>c.x===origin.x&&c.y===origin.y))return;
    for(let i=0;i<8;i++){
      const seed=random((b.clock*1e8|0)+i);
      const d=(6+seed*21)*b.range;
      const a=b.angle+i*2.399963;
      append({x:origin.x+d*Math.cos(a),y:origin.y+d*Math.sin(a)},seed);
    }
  }

  update(f:PlanetFrame):EcologyFrame {
    const animals:EarthAnimal[]=[],tracks:EarthTrack[]=[];
    const patches:FieldPatch[]=[],signals:HabitatSignal[]=[];
    this.summary=null;
    if(f.agl>=240||f.lat< -59||f.lat>76)return {animals,tracks};
    const tile=cubeTile(f,LEVEL),key=cubeKey(tile);
    const revision=planetDemRevision()+worldCover.revision()+settlements.revision()+earthHabitats.revision();
    if(revision!==this.revision){
      this.revision=revision;
      this.bands.clear();
      this.centre='';
    }
    if(key!==this.centre){
      this.bands=neighbours(tile,this.bands);
      this.tracks.clear();
      this.centre=key;
    }
    const t=seconds(f.jd);
    const active=this.history.alarms.filter(a=>t-a.at<=260&&t>=a.at);
    const foot=f.onFoot;
    const candidates:{b:Band;id:string;species:EarthSpecies;kind?:RegionalKind;scale:number;print:Print;d:number}[]=[];
    const alert=foot?(f.cloak?10:38)+Math.min(12,f.speed*2):52;
    const scare=foot?(f.cloak?4:17)+Math.min(8,f.speed):28;
    const corridor=routes.find(b=>Math.abs(f.lat-b.lat)<.32&&Math.abs(f.lon-b.lon)<.35);
    const nearby=this.bands.values();
    for(const habitat of corridor?[openRoute(corridor),...nearby]:nearby){
      if(!habitat||!habitat.route&&urban(habitat))continue;
      const centre=inverseGeo(habitat,f);

      const east=centre.metres*Math.sin(centre.heading),north=centre.metres*Math.cos(centre.heading);
      const herd=[];
      const origin=transit(habitat,t);
      // A runner can leave a track behind a migrating group. Rebuild marks
      // along the previous 180 s of the route even after it leaves view.
      const horizon=habitat.route&&foot?460:175;
      if(Math.hypot(east-origin.x,north-origin.y)>horizon+habitat.radius)continue;
      const cycle=lifeCycle(habitat,t,this.history.rescues,this.history.pressure);
      const b:Group={...habitat,cycle};
      let alarmDirection:number|undefined,wolfDirection:number|undefined;
      const members=Array.from({length:b.size},(_,i)=>i);
      if(b.wolf)members.push(wolfSlot);
      if(cycle.juvenile)members.push(youngSlot);
      if(cycle.yearling)members.push(yearlingSlot);
      for(const i of members){
        const id=i===youngSlot?cycle.id:i===yearlingSlot?cycle.yearling!.id:b.id+'-'+i;
        const alarms=active.filter(a=>{
          if(a.id!==id)return false;
          if(!b.route)return true;
          const home=transit(b,a.at);
          return Math.hypot(home.x-a.x,home.y-a.y)<=106;
        });
        const p=position(b,i,t,alarms),geo=project(b,p);
        const path=inverseGeo(f,geo),distance=path.metres;
        if(distance>horizon)continue;
        const altitude=safe(geo);
        if(altitude===null)continue;
        const delta=Math.hypot(distance,altitude-f.altitude);
        const caution=cycle.web.stress*(f.cloak?4:16);
        const sensed=delta<alert+caution&&(delta<7||visible(f,distance,path.heading,altitude+.9));
        const alive=i===youngSlot?t<cycle.end:i===yearlingSlot?t<cycle.yearling!.end:true;
        herd.push({id,i,alarms,p,geo,distance,altitude,sensed,bearing:path.heading,alive});
        if(alive&&sensed&&delta<scare+caution*.6){
          if(i===wolfSlot)wolfDirection=path.heading;
          else alarmDirection=path.heading;
        }
      }
      // Decide once per herd. A sheltered member follows its neighbour's
      // flight rather than learning the position of a hidden observer.
      if(f.dt>0&&(wolfDirection!==undefined||alarmDirection!==undefined)){
        for(const {id,i,alarms,p,altitude,sensed,bearing,alive} of herd){
          const a=alarms.at(-1),wolf=i===wolfSlot,juvenile=i===youngSlot;
          const threat=wolf?wolfDirection:alarmDirection;
          if(!alive||threat===undefined||a&&t-a.at<=7)continue;
          const event=escape(b,id,t,p,altitude,sensed?bearing:threat);
          if(event){
            if(!wolf&&alarms.some(a=>t-a.at>=15)){
              disturb(this.history.pressure,b.id,t);
              Object.assign(cycle,lifeCycle(b,t,this.history.rescues,this.history.pressure));
            }
            this.history.alarms=this.history.alarms.filter(r=>r.at>=t-260&&r.at<=t).slice(1-alarmLimit);
            this.history.alarms.push(event);alarms.push(event);
            if((wolf||juvenile)&&cycle.kill&&cycle.aborted===Infinity&&t>=cycle.chase-68&&t<cycle.end){
              this.history.rescues=this.history.rescues.filter(r=>r.at<=t).slice(1-rescueLimit);
              this.history.rescues.push({id:cycle.id,at:t});
              Object.assign(cycle,lifeCycle(b,t,this.history.rescues,this.history.pressure));
              this.tracks.delete(cycle.id);
              this.tracks.delete(b.id+'-'+wolfSlot);
            }
            this.tracks.delete(id);
            this.changed=true;
          }
        }
      }
      // An interruption affects both participants immediately. Resolve the
      // whole group before emitting poses or the reload frame could differ.
      for(const {id,i,alarms,p:prior,geo,distance,altitude,sensed,alive} of herd){
        const p=cycle.aborted===t?position(b,i,t,alarms):prior;
        const wolf=i===wolfSlot,juvenile=i===youngSlot;
        const species=wolf?'wolf':b.species,kind=wolf?b.predator:b.kind;
        const scale=wolf?1:juvenile?cycle.scale:i===yearlingSlot?.97:i===b.size-1?.79:.98+.03*i;
        const {heading,speed}=course(b,i,t,alarms,p);
        const pursuing=p.state==='chase'||p.state==='stalk'||p.state==='feed';
        const fleeing=alarms.at(-1)?.at===t||p.state==='flee';
        const state=fleeing?'flee':sensed&&!pursuing?'alert':p.state;
        if(foot&&(b.route||centre.metres<32+b.radius)){
          for(const print of this.trail(b,i,id,t,alarms)){
            if(t-print.at>=print.life)continue;
            const d=(print.x-east)**2+(print.y-north)**2;
            if(d<=32*32)candidates.push({b,id,species,kind,scale,print,d});
          }
        }
        if(!alive||distance>175||foot&&f.ship&&inverseGeo(f.ship,geo).metres<7.5)continue;
        animals.push({...geo,altitude,id,species,kind,state,speed,heading,distance,scale,
          ...(!wolf?{forage:cycle.forage}:pursuing&&state!=='flee'?{preyId:cycle.target}:{}),
          ...(origin.stride>.1?{migration:b.name}:{}),
          ...(i===yearlingSlot?{yearling:true,motherId:b.id+'-0'}:{}),
          ...(juvenile?{juvenile:true,motherId:b.id+'-0'}:{})});
      }
      if(herd.length){
        signals.push({id:b.id,name:b.name,web:cycle.web,moving:origin.stride>.1,display:cycle.display,
          held:!!b.route&&habitat!==corridor});
        if(f.agl<55&&Math.hypot(east-origin.x,north-origin.y)<98)this.pasture(b,f,origin,patches);
      }
    }
    // Project only the nearest marks onto the current surface. A submerged
    // or built-over print immediately disappears, even in a paused frame.
    candidates.sort((a,b)=>a.d-b.d||b.print.at-a.print.at);
    for(const {b,id,species,kind,scale,print,d} of candidates){
      const geo=project(b,print),altitude=safe(geo);
      if(altitude===null||f.ship&&inverseGeo(f.ship,geo).metres<7.5)continue;
      const age=t-print.at;
      tracks.push({...geo,altitude,id,species,kind,scale,heading:print.heading,left:print.left,
        distance:Math.sqrt(d),age,strength:1-age/print.life});
      if(tracks.length>=100)break;
    }
    animals.sort((a,b)=>a.distance-b.distance);
    if(animals.length>24)animals.length=24;
    this.summary=summarize(animals,signals);
    if(!patches.length)return {animals,tracks};
    patches.sort((a,b)=>a.distance-b.distance);
    if(patches.length>24)patches.length=24;
    return {animals,tracks,patches};
  }
}
