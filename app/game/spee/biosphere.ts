import {add,clamp,mul,starSystem,type StarNode} from './starCatalog';
import {makeTerrain,rangeTo,spatialHash,surfaceFrame,surfacePoint,travel,wrap,type ExoPoint,type ExoTerrain} from './exoTerrain';
import {nearbyRegions,regionKey,regionOf,regionSites,plotIndex,REGION_LIMIT,REGION_SIZE,type RegionIndex} from './habitatCells';
import type {ExoSurface} from './exoSurface';
import type {SpaceLog} from './space';

export const ANIMAL_LIMIT=48;
const STEP=.125,TAU=2*Math.PI;
export const ARCHIVE_LIMIT=12;
const DISTANT_TICKS=64;
export const MATURITY=42;
export const SENSE_RANGE=147;
const point=({lat,lon}:ExoPoint)=>({lat,lon});
const geoid=(p:ExoPoint,r:number)=>mul(surfaceFrame(p).up,r);
const saturate=(n:number)=>clamp(n,0,1);

type Grazer=ExoPoint&{home:ExoPoint;heading:number;seed:number;stride:number};
type Activity='graze'|'flee'|'hunt'|'migrate'|'rest';
const activities:Activity[]=['graze','flee','hunt','migrate','rest'];
export type Resident=Grazer&{
  hunter:boolean;energy:number;age:number;rest:number;activity:Activity;plot:number;
};
export type Plot=ExoPoint&{food:number;stress:number;litter:number};
type Away={ticks:number;pending:number;births:number;kills:number;migrations:number;losses:number};
export type Habitat=RegionIndex&{
  system:string;body:string;ticks:number;plots:(Plot|null)[];animals:Resident[];
  births:number;kills:number;losses:number;migrations:number;drills:number;
  away?:Away;
};
// Cold cells have no render objects. Preserve the seed exactly, quantise
// coordinates to 1e-8 degrees, angles to 1e-5 radians and timers to 1 ms.
type PackedAnimal=[number,number,number,number,number,number,number,number,number,number,number,number,number];
type Archive=Omit<Habitat,'animals'>&{animals:PackedAnimal[]};
export type Biosphere={regions:Habitat[];fraction:number;archive?:Archive[]};

function pack(h:Habitat):Archive{
  return {...h,animals:h.animals.map(a=>[a.seed,Math.round(a.lat*1e8),Math.round(a.lon*1e8),
    Math.round(a.home.lat*1e8),Math.round(a.home.lon*1e8),Math.trunc(a.heading*1e5),
    Math.trunc(a.stride*1e5),Math.round(a.age*1000),Math.max(1,Math.round(a.energy*1e6)),
    Math.round(a.rest*1000),a.plot,Number(a.hunter),activities.indexOf(a.activity)])};
}
function unpack(h:Archive):Habitat{
  return {...h,animals:h.animals.map(([seed,lat,lon,u,v,heading,stride,age,energy,rest,plot,hunter,activity])=>
    ({seed,lat:lat/1e8,lon:lon/1e8,home:{lat:u/1e8,lon:v/1e8},heading:heading/1e5,stride:stride/1e5,
      age:age/1000,energy:energy/1e6,rest:rest/1000,plot,hunter:!!hunter,activity:activities[activity]}))};
}

type Steering={heading:number;rate:number;limit?:number};
type Pose=ExoPoint&{heading:number;stride:number};
// Interpolation is disposable. Nothing in the renderer can advance a life
// cycle, and loading a save never needs a stale previous-frame transform.
const prior=new WeakMap<Resident,Pose>();
export function residentPose(a:Resident,fraction:number):Pose{
  const prev=prior.get(a);
  if(!prev)return a;
  const u=saturate(fraction/STEP);
  const position=surfacePoint(add(geoid(prev,1-u),geoid(a,u)));
  return {...position,heading:prev.heading+wrap(a.heading-prev.heading)*u,
    stride:prev.stride+((a.stride-prev.stride+TAU)%TAU)*u};
}
function visitorAlarm(g:Grazer,e:ExoSurface|undefined,radius:number){
  if(!e||e.underground||e.altitude>=38)return;
  const visitor=rangeTo(g,e,radius);
  if(visitor.distance<(e.alert>0?52:e.onFoot?14:23))return visitor.bearing+Math.PI;
}
/** Original six-legged gait and avoidance. The simulation owns motion even
 * behind the camera. Optional steering supplies prey or pasture objectives. */
export function graze(g:Grazer,e:ExoSurface|undefined,radius:number,time:number,dt:number,steer?:Steering){
  const home=rangeTo(g,g.home,radius);
  const flight=home.distance>260?undefined:visitorAlarm(g,e,radius);
  if(home.distance>260)steer={heading:home.bearing,rate:4};
  const heading=flight??steer?.heading??(home.distance>19?home.bearing:Math.sin(time*.17+g.seed*249)*1.6+g.seed*121);
  const rate=flight!==undefined?6.1:steer?.rate??(home.distance>19?1.8:.35+.28*Math.sin(time*.7+g.seed*192));
  g.heading=wrap(g.heading+wrap(heading-g.heading)*(1-Math.exp(-dt*(rate>3?9:2))));
  const q=travel(g,g.heading,rate*dt,radius);
  g.lat=q.lat;g.lon=q.lon;g.heading=wrap(g.heading+q.turn);
  g.stride=(g.stride+rate*dt*3.4)%TAU;
  return flight!==undefined;
}

function growth(b:StarNode){
  if(['jungle','fungal','swamp'].includes(b.biome))return 1;
  if(['ice','volcano','desert'].includes(b.biome))return .57;
  return .8;
}
function makeHabitat(index:RegionIndex,b:StarNode,system:string,terrain:ExoTerrain):Habitat{
  const region:Habitat={...index,body:b.id,system,ticks:0,births:0,kills:0,losses:0,migrations:0,drills:0,
    plots:Array(27).fill(null),animals:[]};
  const sites=regionSites(index,b.radius,terrain.seed);
  const best=new Float64Array(27).fill(1);
  // One stable forage centre per 120 m patch. Rocks and bare cuts provide
  // no nutrients. Unoccupied parts of a Cartesian box remain empty.
  for(const {position:p,seed} of sites){
    if(seed<.26||terrain.cut(p.x,p.y,p.z)||terrain.opening?.(p.x,p.y,p.z))continue;
    const i=plotIndex(p);
    if(seed>=best[i])continue;
    best[i]=seed;
    region.plots[i]={...surfacePoint(p),food:growth(b)*(.73+.27*((seed*73)%1)),stress:0,litter:0};
  }
  for(const {position:p,seed} of sites){
    if(seed>=.038||terrain.cut(p.x,p.y,p.z)||terrain.opening?.(p.x,p.y,p.z))continue;
    const plot=plotIndex(p),home=surfacePoint(p);
    if(!region.plots[plot]||region.animals.some(a=>a.seed===seed))continue;
    region.animals.push({...home,home,heading:wrap(seed*230),seed,stride:0,hunter:seed<.0031,
      plot,age:40+seed*2700,energy:.48+(seed*750%1)*.39,rest:seed*1250,activity:'rest'});
  }
  // Sorting by a field independent of role avoids favouring one edge of a
  // dense region, or filling it exclusively with the smallest (hunter) seeds.
  region.animals.sort((a,b)=>a.seed*331%1-b.seed*331%1);
  region.animals.length=Math.min(40,region.animals.length);
  return region;
}

function active(log:SpaceLog){
  const e=log.exo,f=log.interstellar;
  if(!f||!e||e.altitude>215)return;
  const b=starSystem(f.systemId)?.bodies.find(n=>n.id===e.body);
  if(!b||!(b.kind==='moon'||b.kind==='planet'))return;
  return {e,b,system:f.systemId};
}
export function localHabitats(life:Biosphere|undefined,e:ExoSurface,b:StarNode){
  if(!life)return [];
  const keys=new Set(nearbyRegions(e,b).map(regionKey));
  return life.regions.filter(r=>r.body===b.id&&keys.has(regionKey(r)));
}
function load(log:SpaceLog,e:ExoSurface,b:StarNode,system:string,terrain:ExoTerrain){
  const life=log.biosphere??={regions:[],fraction:0};
  const indices=nearbyRegions(e,b);
  const fresh:Habitat[]=[];
  for(const index of indices){
    const same=(r:Habitat|Archive)=>r.body===b.id&&r.system===system&&r.x===index.x&&r.y===index.y&&r.z===index.z;
    let resident=life.regions.find(same);
    if(!resident){
      const i=life.archive?.findIndex(same)??-1;
      resident=i>=0?unpack(life.archive!.splice(i,1)[0]):makeHabitat(index,b,system,terrain);
    }
    if(resident.away?.pending)distantCycle(resident,b,terrain);
    fresh.push(resident);
  }
  const warm=[...fresh,...life.regions.filter(r=>!fresh.includes(r))];
  if(warm.length>REGION_LIMIT){
    const displaced=warm.splice(REGION_LIMIT).filter(h=>h.animals.length||h.plots.some(Boolean)||h.drills);
    if(displaced.length)life.archive=[...displaced.map(pack),...life.archive??[]].slice(0,ARCHIVE_LIMIT);
  }
  life.regions=warm;
  return fresh;
}

/** The HUD needs neither the orbital history nor remote populations. */
export function biosphereForHud(log:SpaceLog){
  const current=active(log);
  if(!current||!log.biosphere||current.e.underground)return;
  const {e,b}=current;
  const regions=localHabitats(log.biosphere,e,b).map(h=>{
    const near={...h,animals:h.animals.filter(a=>rangeTo(e,a,b.radius).distance<=SENSE_RANGE)},kin=societies.get(h);
    if(kin)societies.set(near,kin);
    return near;
  });
  return {fraction:log.biosphere.fraction,regions};
}
function blocked(terrain:ExoTerrain,p:ExoPoint){
  const {x,y,z}=geoid(p,terrain.radius);
  return !!terrain.cut(x,y,z)||!!terrain.opening?.(x,y,z);
}
function quality(h:Habitat,i:number,plot:Plot){
  const season=.79+.21*Math.cos(h.ticks*STEP*.039+i*4.77);
  return plot.food*(1-plot.stress)*season;
}
function migrate(h:Habitat,a:Resident,r:number,terrain:ExoTerrain){
  const home=h.plots[a.plot]!;
  const old=quality(h,a.plot,home);
  let best=old+.085,index=a.plot;
  for(let i=0;i<h.plots.length;i++){
    const p=h.plots[i];
    if(!p||i===a.plot)continue;
    const score=quality(h,i,p);
    if(score<=best)continue;
    const distance=rangeTo(a,p,r).distance;
    // Large diagonal transfers are too expensive for an exhausted animal.
    const gain=score-distance*.0005;
    if(gain>best&&distance>32&&distance<165&&!blocked(terrain,p)){best=gain;index=i;}
  }
  if(index===a.plot)return;
  const target=h.plots[index]!;
  const q=travel(target,a.seed*957,4+12*(a.seed*551%1),r);
  a.home=point(blocked(terrain,q)?target:q);
  a.plot=index;a.activity='migrate';h.migrations++;
}

function nearest(h:Habitat,a:Resident,r:number,range:number,mate=false){
  let target:Resident|undefined;
  const p=geoid(a,r);
  let best=range*range;
  for(const other of h.animals){
    if(other===a||other.energy<=0||(a.hunter===other.hunter)!==mate)continue;
    if(mate&&(other.age<MATURITY||other.rest>0||other.energy<.69||other.activity==='flee'))continue;
    if(!mate&&!a.hunter&&(other.age<MATURITY||other.energy>=.55))continue;
    const q=geoid(other,r);
    const d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;
    if(d<best){best=d;target=other;}
  }
  if(target)return {target,...rangeTo(a,target,r)};
}
// ---- Habits. Everything here is disposable: a save only keeps where each animal stands and lives. ----

/** What the place tells its animals: how dark it is, 0 to 1, and the way out of a disaster. */
export type Surroundings={dark:number;dread?:(p:ExoPoint,seed:number)=>{bearing:number;dead:boolean}|null};
type Herd={leader:Resident;alarm?:{heading:number;until:number}};
type Society={until:number;herds:Map<number,Herd>;pack:Resident[];prey?:{target:Resident;until:number};water:Map<number,ExoPoint|null>;drinking:number;asleep:number;denned:number};
const societies=new WeakMap<Habitat,Society>();
const HERD=16,PACK_SHARE=16,DRINK_S=300,DRINK_SHARE=.17;
const part=(a:Resident,n:number)=>a.seed*n%1;
/** Families gather around their eldest, and follow it when it moves its range. */
function society(h:Habitat,terrain:ExoTerrain):Society{
  let s=societies.get(h);
  if(!s)societies.set(h,s={until:0,herds:new Map(),pack:[],water:new Map(),drinking:0,asleep:0,denned:0});
  if(h.ticks<s.until&&h.ticks>s.until-9)return s;
  s.until=h.ticks+8;s.drinking=s.asleep=s.denned=0;
  const old=s.herds;s.herds=new Map();s.pack=[];
  for(const a of h.animals){
    if(!a.energy)continue;
    if(a.hunter){s.pack.push(a);continue;}
    const herd=s.herds.get(a.plot);
    if(!herd)s.herds.set(a.plot,{leader:a,alarm:old.get(a.plot)?.alarm});
    else if(a.age>herd.leader.age)herd.leader=a;
  }
  s.pack.sort((a,b)=>b.age-a.age);
  if(s.prey&&(s.prey.until<h.ticks||!s.prey.target.energy||!h.animals.includes(s.prey.target)))s.prey=undefined;
  const join=(a:Resident,leader:Resident,wide:number)=>{
    if(a===leader||rangeTo(a.home,leader.home,terrain.radius).distance<=wide)return;
    const q=travel(leader.home,a.seed*957,4+12*part(a,551),terrain.radius);
    if(blocked(terrain,q))return;
    a.home=point(q);a.plot=leader.plot;
  };
  for(const a of h.animals)if(a.energy)join(a,a.hunter?s.pack[0]:s.herds.get(a.plot)!.leader,a.hunter?26:HERD*1.6);
  return s;
}
/** The nearest bank of running water around a patch, looked for once. */
function waterNear(s:Society,h:Habitat,i:number,terrain:ExoTerrain){
  const known=s.water.get(i);
  if(known!==undefined)return known;
  let found:ExoPoint|null=null;
  for(let r=14;r<=98&&!found;r+=7)for(let k=0;k<12&&!found;k++){
    const q=travel(h.plots[i]!,k*TAU/12,r,terrain.radius),v=geoid(q,terrain.radius);
    if(Math.abs(terrain.stream(v.x,v.y,v.z))<1&&!blocked(terrain,q))found=point(travel(h.plots[i]!,k*TAU/12,r-4,terrain.radius));
  }
  s.water.set(i,found);
  return found;
}
/** What an animal at peace does at this hour. Nothing means its ordinary meal. */
function habit(h:Habitat,a:Resident,s:Society,dark:number,terrain:ExoTerrain):Steering|undefined{
  const r=terrain.radius,time=h.ticks*STEP;
  if(a.hunter){
    // The pack sleeps through the day, at its den, while it is fed.
    if(dark<.3&&a.energy>.5&&rangeTo(a,a.home,r).distance<14){a.activity='rest';s.denned++;return {heading:a.heading,rate:0};}
    return;
  }
  const {leader}=s.herds.get(a.plot)??{};
  if(a.age<MATURITY){
    // The young never leave the flank of an adult, except to run around it.
    const adult=leader&&leader!==a?nearestAdult(h,a,r)??leader:undefined;
    if(!adult)return;
    const to=rangeTo(a,adult,r);
    if(to.distance>4.5){a.activity='migrate';return {heading:to.bearing,rate:to.distance>12?4.2:2.4};}
    if(dark<.5&&(time+part(a,97)*23)%23<6){a.activity='migrate';return {heading:to.bearing+Math.PI*.55,rate:3.1};}
    a.activity='rest';return {heading:a.heading,rate:0};
  }
  // Once in a while the whole family goes to the water, the eldest first.
  if(dark<.7&&(time/DRINK_S+a.plot*.37)%1<DRINK_SHARE){
    const water=waterNear(s,h,a.plot,terrain);
    if(water){
      const spot=travel(water,part(a,211)*TAU,2+4*part(a,389),r),to=rangeTo(a,spot,r);
      if(to.distance>2){a.activity='migrate';return {heading:to.bearing,rate:a===leader?2.7:2.4+.5*part(a,71)};}
      a.activity='graze';s.drinking++;return {heading:a.heading,rate:0};
    }
  }
  // Night: they lie together. One stays up, and a hungry one still feeds.
  if(dark>.6&&a!==leader&&a.energy>.76&&rangeTo(a,a.home,r).distance<20){a.activity='rest';s.asleep++;return {heading:a.heading,rate:0};}
}
function nearestAdult(h:Habitat,a:Resident,r:number){
  let best=Infinity,adult:Resident|undefined;const p=geoid(a,r);
  for(const o of h.animals){
    if(o.hunter||o.age<MATURITY||o.plot!==a.plot||!o.energy)continue;
    const q=geoid(o,r),d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;
    if(d<best){best=d;adult=o;}
  }
  return adult;
}
/** One hunts, all hunt: the others go around, and all of them eat. */
function packHunt(h:Habitat,a:Resident,s:Society,dark:number,contact:ReturnType<typeof nearest>,r:number):Steering|undefined{
  if(a.age<MATURITY)return;
  const hungry=a.energy<(dark>.5?.6:.5);
  if(!s.prey&&hungry&&contact&&contact.distance>2.25)s.prey={target:contact.target,until:h.ticks+Math.round(26/STEP)};
  if(!s.prey||a.energy>.9)return;
  const {target}=s.prey,to=rangeTo(a,target,r);
  if(!target.energy||to.distance>110)return;
  if(to.distance<=2.25){
    target.energy=0;deposit(h,target,.36);h.kills++;s.prey=undefined;a.energy=1;a.activity='rest';
    for(const mate of s.pack)if(mate!==a&&mate.energy&&rangeTo(a,mate,r).distance<PACK_SHARE)mate.energy=saturate(mate.energy+.45);
    return {heading:a.heading,rate:0};
  }
  const side=(s.pack.indexOf(a)+1)%3-1;
  a.activity='hunt';
  return {heading:to.bearing+(to.distance>9?side*Math.atan2(11,to.distance):0),rate:to.distance>40?5.2:7.3};
}
/** What the mask can say of the animals around: one short line, or nothing. */
export function lifeNow(log:SpaceLog){
  const at=active(log);
  let text='';
  if(at&&!at.e.underground)for(const h of localHabitats(log.biosphere,at.e,at.b)){
    const s=societies.get(h);
    if(!s||!h.animals.some(a=>rangeTo(at.e,a,at.b.radius).distance<SENSE_RANGE))continue;
    if(s.prey&&s.pack.filter(a=>a.activity==='hunt').length>1)return 'Meute en chasse';
    if([...s.herds.values()].some(v=>v.alarm&&v.alarm.until>h.ticks))text='Troupeau en fuite';
    else if(s.drinking>1)text||='Troupeau à l’eau';
    else if(s.asleep>2)text||='Troupeau endormi';
    else if(s.denned)text||='La meute dort';
  }
  return text;
}
/** An empty range does not stay empty: a pair or a small family walks in from the next region, out of sight. */
function settle(h:Habitat,e:ExoPoint,terrain:ExoTerrain){
  const grazers=h.animals.filter(a=>!a.hunter).length,hunters=h.animals.length-grazers;
  const hunter=grazers>14&&hunters<2;
  if(!hunter&&grazers>=6||h.animals.length>ANIMAL_LIMIT-3)return;
  const ways=h.plots.flatMap((p,i)=>p&&p.food>.2&&rangeTo(e,p,terrain.radius).distance>SENSE_RANGE&&!blocked(terrain,p)?[i]:[]);
  if(!ways.length)return;
  const plot=ways[Math.floor(spatialHash(h.ticks,h.births,h.losses,terrain.seed)*ways.length)],home=point(h.plots[plot]!);
  for(let i=0;i<(hunter?2:3);i++){
    const seed=spatialHash(h.ticks,h.x*7+i,h.y*5+h.z,terrain.seed+91);
    if(h.animals.some(a=>a.seed===seed))continue;
    const at=point(travel(home,i*2.1,3,terrain.radius));
    h.animals.push({...at,home,plot,seed,hunter,age:MATURITY+30+90*spatialHash(i,h.ticks,3,terrain.seed),heading:wrap(i*2),stride:0,energy:.7,rest:20,activity:'rest'});
    h.migrations++;
  }
}
function breed(h:Habitat,a:Resident,terrain:ExoTerrain){
  if(a.rest>0||a.age<MATURITY||a.energy<.72||h.animals.length>=ANIMAL_LIMIT||
     a.activity==='flee'||a.activity==='migrate'||a.activity==='hunt')return;
  const forage=h.plots[a.plot]!;
  if(forage.food<.29||forage.stress>.45)return;
  const mate=nearest(h,a,terrain.radius,18,true)?.target;
  if(!mate)return;
  const child=travel(a,a.heading+Math.PI,2.4,terrain.radius);
  if(blocked(terrain,child))return;
  const seed=spatialHash(h.ticks,h.births,Math.floor(a.seed*100000),terrain.seed);
  if(h.animals.some(other=>other.seed===seed))return;
  a.energy-=.21;mate.energy-=.16;
  a.rest=mate.rest=a.hunter?160:135;
  h.animals.push({...point(child),home:point(a.home),plot:a.plot,seed,hunter:a.hunter,age:0,
    heading:a.heading,stride:0,energy:.58,rest:MATURITY,activity:'rest'});
  h.births++;
}
function deposit(h:Habitat,a:Resident,amount:number){
  const plot=h.plots[a.plot]!;
  plot.litter=saturate(plot.litter+amount);
}
function forage(h:Habitat,a:Resident,b:StarNode,terrain:ExoTerrain,around?:Surroundings,ticks=1):Steering|undefined{
  const r=b.radius,home=rangeTo(a,a.home,r),kin=around&&society(h,terrain);
  if(home.distance>260){
    a.activity='migrate';
    return {heading:home.bearing,rate:4,limit:home.distance};
  }
  const contact=nearest(h,a,r,a.hunter?67:14);
  if(kin&&a.hunter){const chase=packHunt(h,a,kin,around.dark,contact,r);if(chase)return chase;}
  const herd=kin&&!a.hunter?kin.herds.get(a.plot):undefined;
  if(contact){
    if(!a.hunter){
      a.activity='flee';
      if(herd)herd.alarm={heading:contact.bearing+Math.PI,until:h.ticks+16};
      return {heading:contact.bearing+Math.PI,rate:a.age<MATURITY?3.9:5.1};
    }
    if(!kin&&a.age>=MATURITY&&a.energy<.54){
      // Out of sight, integrate pursuit over the interval at the relative
      // running speed, without granting a remote predator a 67 m bite.
      const gain=(ticks-1)*STEP*(contact.target.age<MATURITY?3.4:2.2);
      if(contact.distance<=2.25+gain){
        contact.target.energy=0;deposit(h,contact.target,.36);
        a.energy=1;h.kills++;
        a.activity='rest';
        return {heading:a.heading,rate:0};
      }
      a.activity='hunt';
      return {heading:contact.bearing,rate:7.3,limit:contact.distance};
    }
  }
  // One head goes up, the whole family runs the same way.
  if(herd?.alarm&&herd.alarm.until>h.ticks){a.activity='flee';return {heading:herd.alarm.heading,rate:a.age<MATURITY?3.9:5.1};}
  const mood=kin&&habit(h,a,kin,around.dark,terrain);
  if(mood)return mood;
  if(home.distance>22){
    a.activity='migrate';
    return {heading:home.bearing,rate:2.6,limit:home.distance};
  }
  const plot=h.plots[a.plot]!;
  if(!a.hunter&&a.energy<.98&&plot.food>.005){
    const meal=Math.min(plot.food,.0021*STEP*ticks);
    plot.food-=meal;deposit(h,a,meal*.4);
    a.energy=saturate(a.energy+meal*6);
    a.activity='graze';
  }else a.activity='rest';
  const phase=Math.floor(a.seed*100000)%896;
  if((h.ticks+896-phase)%896<ticks||plot.stress>.45&&h.ticks%32<ticks)migrate(h,a,r,terrain);
}
/** An encounter can own visitor detection and movement of engaged residents only. */
export type ResidentControl=(habitat:Readonly<Habitat>,animal:Readonly<Resident>)=>boolean;
function regenerate(h:Habitat,b:StarNode,seconds:number){
  const fertility=growth(b);
  for(const p of h.plots){
    if(!p)continue;
    p.stress=Math.max(0,p.stress-seconds/100);
    // Slow decomposition feeds the plants. Disturbed soil processes less
    // organic matter and has a lower carrying capacity until it recovers.
    const decay=p.litter*(1-p.stress)*seconds*.016;
    p.litter-=decay;
    const ceiling=fertility*(1-p.stress*.7);
    p.food=saturate(p.food+(ceiling-p.food)*seconds*.02+decay*(1-p.food));
  }
}
function metabolise(h:Habitat,a:Resident,seconds:number){
  if(!a.energy)return false;
  a.age+=seconds;
  a.rest=Math.max(0,a.rest-seconds);
  a.energy=Math.max(0,a.energy-seconds*(a.hunter?.0028:.0031));
  if(a.age<=540+340*(a.seed*315%1)&&a.energy)return true;
  a.energy=0;deposit(h,a,.66);h.losses++;
  return false;
}
function evolve(h:Habitat,e:ExoSurface,b:StarNode,terrain:ExoTerrain,controlled?:ResidentControl,around?:Surroundings){
  const visitor=controlled?undefined:e;
  h.ticks++;
  regenerate(h,b,STEP);
  if(around&&h.ticks%720===0)settle(h,e,terrain);
  const before=h.animals.length;
  for(let i=0;i<before;i++){
    const a=h.animals[i];
    if(!metabolise(h,a,STEP))continue;
    if(controlled?.(h,a))continue; // Metabolism and natural death still run above.
    const alarm=visitorAlarm(a,visitor,b.radius);
    const fear=around?.dread?.(a,a.seed);
    if(fear?.dead){a.energy=0;deposit(h,a,.66);h.losses++;continue;}
    const steer=alarm!==undefined?undefined:fear?{heading:fear.bearing,rate:a.age<MATURITY?4.6:6.6}:forage(h,a,b,terrain,around);
    if(fear)a.activity='flee';
    const was=point(a);
    prior.set(a,{...was,heading:a.heading,stride:a.stride});
    if(graze(a,visitor,b.radius,h.ticks*STEP,STEP,steer))a.activity='flee';
    // Avoid open ramps, cut rims and the parked shuttle. A newly excavated
    // site can overlap a resident, which must be allowed to leave it.
    if(blocked(terrain,a)&&!blocked(terrain,was)||e.ship&&rangeTo(a,e.ship,b.radius).distance<6&&
       rangeTo(was,e.ship,b.radius).distance>=6){
      Object.assign(a,was);a.heading=wrap(a.heading+Math.PI*.61);
    }
    if(h.ticks%8===0)breed(h,a,terrain);
  }
  if(h.animals.some(a=>a.energy<=0))h.animals=h.animals.filter(a=>a.energy>0);
}

// Resolve one distant interval, also used to finish the fraction remaining
// when the visitor reaches this cell. The rendering code never runs here.
function distantCycle(h:Habitat,b:StarNode,terrain:ExoTerrain){
  const away=h.away!,ticks=away.pending,seconds=STEP*ticks;
  const {births,kills,losses,migrations}=h;
  h.ticks+=ticks;
  away.pending=0;
  regenerate(h,b,seconds);
  const size=h.animals.length;
  for(let i=0;i<size;i++){
    const a=h.animals[i];
    if(!metabolise(h,a,seconds))continue;
    prior.delete(a);
    const steer=forage(h,a,b,terrain,undefined,ticks);
    const heading=steer?.heading??Math.sin(h.ticks*.02125+a.seed*249)*1.6+a.seed*121;
    const ds=Math.min(steer?.limit??Infinity,(steer?.rate??.35)*seconds);
    const q=travel(a,heading,ds,b.radius);
    if(!blocked(terrain,q)){
      a.lat=q.lat;a.lon=q.lon;a.heading=wrap(heading+q.turn);
      a.stride=(a.stride+ds*3.4)%TAU;
    }
    if(h.ticks%8<ticks)breed(h,a,terrain);
  }
  h.animals=h.animals.filter(a=>a.energy>0);
  away.births+=h.births-births;away.kills+=h.kills-kills;
  away.losses+=h.losses-losses;away.migrations+=h.migrations-migrations;
}

function due(h:Habitat|Archive){
  const away=h.away??={ticks:0,pending:0,births:0,kills:0,losses:0,migrations:0};
  away.pending++;away.ticks++;
  // Spread neighbouring regions over the 64 ticks so a whole planet does
  // not wake on the same frame. The phase survives a save and reload.
  return away.pending>=DISTANT_TICKS||(away.ticks+17*h.x+29*h.y+43*h.z)%DISTANT_TICKS===0;
}
function simulateAway(log:SpaceLog,h:Habitat){
  const b=starSystem(h.system)!.bodies.find(n=>n.id===h.body)!;
  distantCycle(h,b,makeTerrain(b,log.exoDigs,h.system,log.exoGalleries));
}

/** Fixed 8 Hz ecosystem clock. An optional controller replaces the visitor alarm;
 * it returns true only for residents whose locomotion it handles itself. `around` wakes the habits:
 * families, packs, nights, water and the fear of disasters. */
export function stepBiosphere(log:SpaceLog,seconds:number,controlled?:ResidentControl,around?:Surroundings){
  if(!Number.isFinite(seconds)||seconds<=0)return;
  const current=active(log);
  if(!current&&!log.biosphere)return;
  const life=log.biosphere??={regions:[],fraction:0};
  const time=life.fraction+Math.min(60,seconds);
  const count=Math.floor((time+1e-10)/STEP);
  life.fraction=Math.max(0,time-count*STEP);
  if(!count&&(!current||life.regions.some(h=>h.body===current.b.id)))return;
  const terrain=current&&makeTerrain(current.b,log.exoDigs,current.system,log.exoGalleries);
  const regions=current&&terrain?load(log,current.e,current.b,current.system,terrain):[];
  for(let n=0;n<count;n++){
    if(current&&terrain)for(const r of regions)evolve(r,current.e,current.b,terrain,controlled,around);
    // load keeps the active regions at the beginning of the array.
    for(let i=regions.length;i<life.regions.length;i++){
      const r=life.regions[i];
      if(due(r))simulateAway(log,r);
    }
    if(life.archive)for(let i=0;i<life.archive.length;i++){
      const r=life.archive[i];
      if(!due(r))continue;
      const restored=unpack(r);
      simulateAway(log,restored);
      life.archive[i]=pack(restored);
    }
  }
}
export function disturbBiosphere(log:SpaceLog,site:ExoPoint){
  const current=active(log);
  if(!current||current.e.underground)return;
  const {e,b,system}=current;
  const terrain=makeTerrain(b,log.exoDigs,system,log.exoGalleries);
  const regions=load(log,e,b,system,terrain);
  const p=geoid(site,b.radius),id=regionKey(regionOf(p));
  const h=regions.find(r=>regionKey(r)===id);
  if(h){
    let plot=h.plots[plotIndex(p)];
    // A very thin shell intersection may contain no vegetation itself.
    // In that case the nearest neighbouring cover receives the disturbance.
    if(!plot){
      let reach=120;
      for(const region of regions)for(const candidate of region.plots){
        if(!candidate)continue;
        const {distance}=rangeTo(site,candidate,b.radius);
        if(distance<reach){reach=distance;plot=candidate;}
      }
    }
    if(plot){plot.food*=.68;plot.stress=saturate(plot.stress+.38);}
    h.drills++;
  }
  for(const region of regions)for(const a of region.animals){
    if(rangeTo(site,a,b.radius).distance<52)a.activity='flee';
  }
}

export function biosphereAudit(log:SpaceLog){
  const current=active(log);
  if(!current||current.e.underground)return;
  const {e,b}=current,regions=localHabitats(log.biosphere,e,b);
  if(!regions.length)return;
  let forage=0,stress=0,litter=0,patches=0,grazers=0,hunters=0,juveniles=0,fleeing=0,tracking=0,moving=0;
  let births=0,kills=0,migrations=0,losses=0,drills=0;
  let awayBirths=0,awayKills=0,awayMigrations=0,awayLosses=0,awayTicks=0;
  for(const region of regions){
    births+=region.births;kills+=region.kills;migrations+=region.migrations;
    losses+=region.losses;drills+=region.drills;
    if(region.away){
      awayBirths+=region.away.births;awayKills+=region.away.kills;
      awayLosses+=region.away.losses;awayMigrations+=region.away.migrations;
      awayTicks=Math.max(awayTicks,region.away.ticks);
    }
    for(const plot of region.plots){
      if(plot){patches++;forage+=plot.food;litter+=plot.litter;stress=Math.max(stress,plot.stress);}
    }
    for(const a of region.animals){
      if(rangeTo(e,a,b.radius).distance>SENSE_RANGE)continue;
      if(a.hunter)hunters++;else grazers++;
      if(a.age<MATURITY)juveniles++;
      if(a.activity==='flee')fleeing++;
      if(a.activity==='hunt')tracking++;
      if(a.activity==='migrate')moving++;
    }
  }
  return {grazers,hunters,juveniles,fleeing,tracking,moving,births,kills,losses,migrations,drills,
    awayBirths,awayKills,awayLosses,awayMigrations,awaySeconds:Math.floor(awayTicks*STEP),
    litter:Math.round(100*litter/Math.max(1,patches)),food:Math.round(100*forage/Math.max(1,patches)),stress:Math.round(100*stress)};
}

const shape=(value:unknown,count:number)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===count;
const inRange=(n:number,min:number,max:number)=>Number.isFinite(n)&&min<=n&&n<=max;
const coord=(p:ExoPoint)=>inRange(p.lat,-90,90)&&inRange(p.lon,-180,180);
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
function validHabitat(h:Habitat){
  if(!shape(h,h?.away===undefined?13:14)||![h.x,h.y,h.z].every(Number.isSafeInteger)||
    typeof h.system!=='string'||typeof h.body!=='string'||
    ![h.ticks,h.births,h.kills,h.migrations,h.losses,h.drills].every(count)||
    !Array.isArray(h.plots)||h.plots.length!==27||!Array.isArray(h.animals)||h.animals.length>ANIMAL_LIMIT)return false;
  if(h.away!==undefined){
    const a=h.away;
    if(!shape(a,6)||![a.ticks,a.pending,a.births,a.kills,a.migrations,a.losses].every(count)||
      a.pending>=DISTANT_TICKS||a.pending>a.ticks||a.ticks-a.pending>h.ticks||
      a.births>h.births||a.kills>h.kills||a.migrations>h.migrations||a.losses>h.losses)return false;
  }
  const body=starSystem(h.system)?.bodies.find(n=>n.id===h.body);
  if(!body||!(body.kind==='planet'||body.kind==='moon'))return false;
  const r=body.radius,key=regionKey(h);
  const cx=(h.x+.5)*REGION_SIZE,cy=(h.y+.5)*REGION_SIZE,cz=(h.z+.5)*REGION_SIZE;
  if(Math.abs(Math.hypot(cx,cy,cz)-r)>REGION_SIZE*Math.sqrt(3)/2+10)return false;
  function local(p:ExoPoint){
    const q=geoid(p,r);
    return Math.hypot(q.x-cx,q.y-cy,q.z-cz)<REGION_SIZE*2;
  }
  for(const [i,p] of h.plots.entries()){
    if(p===null)continue;
    if(!shape(p,5)||!coord(p)||!inRange(p.food,0,1)||!inRange(p.stress,0,1)||!inRange(p.litter,0,1))return false;
    const pos=geoid(p,r);
    if(regionKey(regionOf(pos))!==key||plotIndex(pos)!==i)return false;
  }
  const seeds=new Set<number>();
  for(const a of h.animals){
    if(!shape(a,12)||!coord(a)||!shape(a.home,2)||!coord(a.home)||!local(a.home)||!local(a)||
      !inRange(a.seed,0,1)||a.seed===1||seeds.has(a.seed)||!inRange(a.heading,-Math.PI,Math.PI)||
      !inRange(a.stride,0,TAU)||!inRange(a.age,0,880)||!inRange(a.energy,0,1)||!a.energy||
      !inRange(a.rest,0,160)||typeof a.hunter!=='boolean'||!Number.isInteger(a.plot)||!h.plots[a.plot]||
      !activities.includes(a.activity)||
      a.hunter&&a.activity==='graze'||!a.hunter&&a.activity==='hunt')return false;
    seeds.add(a.seed);
  }
  return true;
}
export function validBiosphere(value:unknown):value is Biosphere{
  const life=value as Biosphere;
  if(!shape(value,life?.archive===undefined?2:3)||!inRange(life.fraction,0,STEP)||life.fraction===STEP||
     life.archive!==undefined&&(!Array.isArray(life.archive)||life.archive.length>ARCHIVE_LIMIT)||
     !Array.isArray(life.regions)||life.regions.length>REGION_LIMIT)return false;
  const seen=new Set<string>();
  function accept(h:Habitat){
    if(!validHabitat(h))return false;
    const key=h.system+':'+h.body+':'+regionKey(h);
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  }
  if(!life.regions.every(accept))return false;
  for(const h of life.archive??[]){
    if(!Array.isArray(h?.animals)||h.animals.length>ANIMAL_LIMIT)return false;
    for(const a of h.animals){
      if(!Array.isArray(a)||a.length!==13||!a.every((v,i)=>i?Number.isSafeInteger(v):Number.isFinite(v))||
        (a[11]!==0&&a[11]!==1))return false;
    }
    if(!accept(unpack(h)))return false;
  }
  return true;
}
