import { cubeKey, cubeNeighbor, cubeTile, cubeTilePoint, advanceGeo, inverseGeo, type CubeTile, type LatLon } from './planetGeodesy.ts';
import { surfacePoint, surfaceBiome } from './planetSurface.ts';
import { planetDemRevision } from './planetDEM.ts';
import { cityDistrict, cityRoof } from './planetObstacles.ts';
import type { Site } from './geo.ts';
import { weather } from './weather.ts';
import type { PlanetFrame } from './planetFrame.ts';

export const speciesNames={deer:'Cerf',ibex:'Bouquetin',gazelle:'Gazelle',reindeer:'Renne',boar:'Sanglier'};
export type EarthSpecies=keyof typeof speciesNames;
type Fix=LatLon & {
  id:string;species:EarthSpecies;altitude:number;heading:number;distance:number;
};
export type EarthAnimal=Fix & {
  state:'rest'|'graze'|'walk'|'alert'|'flee';scale:number;speed:number;
};
export type EarthTrack=Fix & {age:number;strength:number;left:boolean};
export type EcologyFrame={animals:EarthAnimal[];tracks:EarthTrack[]};
export type EcologySight={kind:'animal';target:EarthAnimal}|{kind:'track';target:EarthTrack};

const TAU=Math.PI*2,DAY=86400,LEVEL=17;
const seasonLength=365.2422;
const seconds=(jd:number)=>(jd-2451545)*DAY;
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const ease=(t:number)=>t*t*(3-2*t);
const head=(east:number,north:number)=>(Math.atan2(east,north)+TAU)%TAU;
const speciesRange={ibex:25,reindeer:43,gazelle:32,deer:21,boar:14};
const torso={deer:.87,reindeer:.9,gazelle:.68,boar:.52,ibex:.67};
const speciesPace={ibex:8,reindeer:10,gazelle:12,deer:10,boar:7};
type Band=Site & {
  species:EarthSpecies;size:number;clock:number;angle:number;
  radius:number;range:number;life:number;
};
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
const winter=cubeTile(FINNMARK[0],LEVEL);
const migrants:Band={...FINNMARK[0],id:[winter.face,winter.x,winter.y].join('-'),
  name:'Finnmark',altitude:400,biome:'grass',fictional:false,
  species:'reindeer',size:8,range:1,clock:.18,angle:.6,life:180,radius:105};
const camps=FINNMARK.map(stop=>{
  const line=inverseGeo(migrants,stop);
  return {x:Math.sin(line.heading)*line.metres,y:Math.cos(line.heading)*line.metres};
});

// The camps and start times are UTC. Daily stops avoid a slow unbroken
// drift from April through September. Spring and autumn retrace the same path.
function transit(t:number){
  const ms=946728000000+1000*t;
  const year=new Date(ms).getUTCFullYear();
  const back=Date.UTC(year,8,21,4);
  const northbound=ms<back;
  const day=(ms-(northbound?Date.UTC(year,3,18,4):back))/86400000;
  const stage=Math.floor(day);
  if(stage<0)return {...camps[0],stride:0};
  if(stage>=4)return {...camps[northbound?4:0],stride:0};
  const u=clamp(12*(day-stage)),f=ease(u);
  const a=camps[northbound?stage:4-stage],b=camps[northbound?stage+1:3-stage];
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,stride:ease(clamp(30*Math.min(u,1-u)))};
}

export function finnmarkCentre(jd:number):LatLon {
  return project(migrants,transit(seconds(jd)));
}

function inRange(a:Alarm){
  const o=a.id.startsWith(migrants.id+'-')?transit(a.at):camps[0];
  return Math.hypot(a.x-o.x,a.y-o.y)<=106&&Math.hypot(a.x+a.dx-o.x,a.y+a.dy-o.y)<=106;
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
  if(face===winter.face&&x===winter.x&&y===winter.y)return null;
  const seed=Math.imul(face+1,0x443f39ab)^Math.imul(x,0x595c217d)^Math.imul(y,0x74d07a35);
  const density=random(seed);
  if(density>.39)return null;
  const p=cubeTilePoint(tile,.35+.3*random(seed+1),.35+.3*random(seed+2));
  if(p.lat< -58||p.lat>75)return null;
  const h=surfacePoint(p.lat,p.lon);
  if(h.wet||h.shore<12||h.height>4300)return null;
  const biome=surfaceBiome(p.lat,p.lon,h.height);
  const species=biome==='desert'?'gazelle':biome==='mountain'?'ibex':
    p.lat>61?'reindeer':biome==='wetland'||(biome==='forest'&&random(seed+3)<.43)?'boar':'deer';
  if(biome==='ice'||biome==='ocean'||density>(biome==='desert'?.21:biome==='mountain'?.27:.39))return null;
  const radius=Math.min(105,h.shore-2);
  return {...p,species,radius,altitude:h.height,biome,fictional:false,name:speciesNames[species],
    id:[face,x,y].join('-'),size:2+Math.floor(random(seed+4)*3),
    range:Math.min(1,radius/(speciesRange[species]+37)),angle:TAU*random(seed+5),
    clock:random(seed+6),life:h.shore<60?48:biome==='wetland'?60:biome==='desert'?95:180};
}

function urban(p:LatLon) {return cityDistrict(p.lat,p.lon)!==null;}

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
  if(b===migrants){
    const path=transit(t),graze=1-path.stride;
    return {x:path.x+x*graze+lane*path.stride,
      y:path.y+y*graze+(i%2?1:-1)*path.stride*3,state:path.stride>.1?'walk':state};
  }
  return {x,y:y+speciesRange[b.species]*towardsNorth*b.range,state};
}

// Disturbances are sparse and expressed in metres at the herd's anchor.
// An individual can leave and return while outside the rendered window.
function position(b:Band,i:number,t:number,alarms:Alarm[]):Move {
  const normal=routine(b,i,t);
  for(let j=alarms.length-1;j>=0;j--){
    const a=alarms[j],age=t-a.at;
    if(age<0)continue;
    if(age>=68)break;
    const run=Math.hypot(a.dx,a.dy)/speciesPace[b.species];
    const distance=age<run?age/run:1-ease(clamp((age-10)/22));
    const back=ease(clamp((age-32)/36));
    return {x:a.x+distance*a.dx+back*(normal.x-a.x),y:a.y+distance*a.dy+back*(normal.y-a.y),
      state:age<run?'flee':age<10?'alert':'walk'};
  }
  return normal;
}

function course(b:Band,i:number,t:number,alarms:Alarm[],at:Move){
  const next=position(b,i,t+.1,alarms);
  const dx=next.x-at.x,dy=next.y-at.y;
  const speed=10*Math.hypot(dx,dy);
  return {heading:speed>.04?head(dx,dy):head(-Math.sin(b.angle),Math.cos(b.angle)),speed};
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
  const origin=b===migrants?transit(t):camps[0];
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
    const h=p.altitude+(track?.035:torso[p.species]*s.target.scale);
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
function archive():Alarm[] {
  try{
    const raw=localStorage.getItem(ECOLOGY_KEY);
    if(raw&&raw.length<=32768){
      const data=JSON.parse(raw);
      if(data?.version===1&&Array.isArray(data.alarms)&&data.alarms.length<=alarmLimit&&
        data.alarms.every((a:Alarm)=>a&&Object.keys(a).length===6&&typeof a.id==='string'&&
          /^[0-5]-\d{1,6}-\d{1,6}-[0-7]$/.test(a.id)&&[a.at,a.x,a.y,a.dx,a.dy].every(Number.isFinite)&&
          Math.abs(a.at)<=2e10&&inRange(a)&&Math.hypot(a.dx,a.dy)<=32.01&&
          Math.hypot(a.dx,a.dy)>=5.99))return data.alarms;
    }
  }catch{ /* The clock still reconstructs ordinary movements without local storage. */ }
  return [];
}

export class PlanetEcology {
  private centre='';
  private bands=new Map<string,Band|null>();
  private alarms=archive();
  private changed=false;
  private revision=-1;
  private tracks=new Map<string,{second:number;prints:Print[]}>();

  save() {
    if(!this.changed)return true;
    try{
      localStorage.setItem(ECOLOGY_KEY,JSON.stringify({version:1,alarms:this.alarms}));
      this.changed=false;
      return true;
    }catch{return false;}
  }

  private trail(b:Band,i:number,id:string,t:number,alarms:Alarm[]) {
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
    for(let time=start;time<=second;time++){
      const p=position(b,i,time,alarms);
      const dx=p.x-last.x,dy=p.y-last.y;
      const d=Math.hypot(dx,dy);
      if(d>.34){
        // Erosion is fixed by the local front at deposition. Using birth
        // conditions prevents an eroded mark from returning under clear skies.
        const epoch=Math.floor(time/30);
        if(period!==epoch){
          period=epoch;
          const site=b===migrants?{...b,...project(b,p)}:b;
          const {precipitation,dust}=weather(site,2451545+30*period/DAY);
          life=b.life/(1+1.6*precipitation+1.2*dust);
        }
        const heading=head(dx,dy),steps=Math.min(5,Math.ceil(d/1.6));
        for(let k=1;k<=steps;k++){
          const left=(time+k-steps)%2===0,offset=left?-.12:.12;
          prints.push({x:last.x+dx*k/steps+dy/d*offset,y:last.y+dy*k/steps-dx/d*offset,
            at:time-1+k/steps,heading,left,life});
        }
      }
      last=p;
    }
    this.tracks.set(id,{second,prints});
    return prints;
  }

  update(f:PlanetFrame):EcologyFrame {
    const animals:EarthAnimal[]=[],tracks:EarthTrack[]=[];
    if(f.agl>=240||f.lat< -59||f.lat>76)return {animals,tracks};
    const tile=cubeTile(f,LEVEL),key=cubeKey(tile);
    const revision=planetDemRevision();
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
    const active=this.alarms.filter(a=>t-a.at<=260&&t>=a.at);
    const foot=f.onFoot;
    const candidates:{b:Band;id:string;print:Print;d:number}[]=[];
    const alert=foot?(f.cloak?10:38)+Math.min(12,f.speed*2):52;
    const scare=foot?(f.cloak?4:17)+Math.min(8,f.speed):28;
    const nearby=this.bands.values();
    const inFinnmark=f.lat>68.99&&f.lat<69.27&&f.lon>23.54&&f.lon<23.63;
    for(const b of inFinnmark?[migrants,...nearby]:nearby){
      if(!b||b!==migrants&&urban(b))continue;
      const centre=inverseGeo(b,f);

      const east=centre.metres*Math.sin(centre.heading),north=centre.metres*Math.cos(centre.heading);
      const herd=[];
      const origin=b===migrants?transit(t):camps[0];
      // A runner can leave a track behind a migrating group. Rebuild marks
      // along the previous 180 s of the route even after it leaves view.
      const horizon=b===migrants&&foot?460:175;
      if(Math.hypot(east-origin.x,north-origin.y)>horizon+b.radius)continue;
      let alarmDirection:number|undefined;
      for(let i=0;i<b.size;i++){
        const id=b.id+'-'+i,alarms=active.filter(a=>a.id===id);
        const p=position(b,i,t,alarms),geo=project(b,p);
        const path=inverseGeo(f,geo),distance=path.metres;
        if(distance>horizon)continue;
        const altitude=safe(geo);
        if(altitude===null)continue;
        const delta=Math.hypot(distance,altitude-f.altitude);
        const sensed=delta<alert&&(delta<7||visible(f,distance,path.heading,altitude+.9));
        herd.push({id,i,alarms,p,geo,distance,altitude,sensed,bearing:path.heading});
        if(sensed&&delta<scare)alarmDirection=path.heading;
      }
      // Decide once per herd. A sheltered member follows its neighbour's
      // flight rather than learning the position of a hidden observer.
      for(const {id,i,alarms,p,geo,distance,altitude,sensed,bearing} of herd){
        const a=alarms.at(-1);
        if(alarmDirection!==undefined&&f.dt>0&&(!a||t-a.at>7)){
          const event=escape(b,id,t,p,altitude,sensed?bearing:alarmDirection);
          if(event){
            this.alarms=this.alarms.filter(r=>r.at>=t-260&&r.at<=t).slice(1-alarmLimit);
            this.alarms.push(event);alarms.push(event);
            this.tracks.delete(id);
            this.changed=true;
          }
        }
        const {heading,speed}=course(b,i,t,alarms,p);
        const state=alarms.at(-1)?.at===t?'flee':sensed&&p.state!=='flee'?'alert':p.state;
        if(foot&&(b===migrants||centre.metres<32+b.radius)){
          for(const print of this.trail(b,i,id,t,alarms)){
            if(t-print.at>=print.life)continue;
            const d=(print.x-east)**2+(print.y-north)**2;
            if(d<=32*32)candidates.push({b,id,print,d});
          }
        }
        if(distance>175||foot&&f.ship&&inverseGeo(f.ship,geo).metres<7.5)continue;
        animals.push({...geo,altitude,id,species:b.species,state,speed,heading,distance,scale:i===b.size-1?.79:.98+.03*i});
      }
    }
    // Project only the nearest marks onto the current surface. A submerged
    // or built-over print immediately disappears, even in a paused frame.
    candidates.sort((a,b)=>a.d-b.d||b.print.at-a.print.at);
    for(const {b,id,print,d} of candidates){
      const geo=project(b,print),altitude=safe(geo);
      if(altitude===null||f.ship&&inverseGeo(f.ship,geo).metres<7.5)continue;
      const age=t-print.at;
      tracks.push({...geo,altitude,id,species:b.species,heading:print.heading,left:print.left,
        distance:Math.sqrt(d),age,strength:1-age/print.life});
      if(tracks.length>=100)break;
    }
    animals.sort((a,b)=>a.distance-b.distance);
    return {animals:animals.slice(0,24),tracks};
  }
}
