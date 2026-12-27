import {add,clamp,mul,starSystem,type StarNode} from './starCatalog';
import {makeTerrain,rangeTo,spatialHash,surfaceFrame,surfacePoint,travel,wrap,type ExoPoint,type ExoTerrain} from './exoTerrain';
import {nearbyRegions,regionKey,regionOf,regionSites,plotIndex,REGION_LIMIT,REGION_SIZE,type RegionIndex} from './habitatCells';
import type {ExoSurface} from './exoSurface';
import type {SpaceLog} from './space';

export const ANIMAL_LIMIT=48;
const STEP=.125,TAU=2*Math.PI;
export const ARCHIVE_LIMIT=12;
export const SOIL_LIMIT=128;
// Extra history never gets a simulation step. Its byte budget leaves room
// for the active animals, construction work and other parts of a 512 KiB save.
export const HISTORY_LIMIT=384;
export const HISTORY_BYTES=128*1024;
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
  origin?:RegionIndex;kin?:{parent:number;generation:number};hunter:boolean;energy:number;age:number;rest:number;activity:Activity;plot:number;
};
export type Plot=ExoPoint&{food:number;stress:number;litter:number;scar?:number;cover?:number};
type Away={ticks:number;pending:number;births:number;kills:number;migrations:number;losses:number};
export type Habitat=RegionIndex&{
  system:string;body:string;ticks:number;plots:(Plot|null)[];animals:Resident[];
  births:number;kills:number;losses:number;migrations:number;drills:number;
  shock?:(ExoPoint&{until:number});evacuations?:number;
  away?:Away;crossings?:{arrivals:number;departures:number};
};
// Cold cells have no render objects. Preserve the seed exactly, quantise
// coordinates to 1e-8 degrees, angles to 1e-5 radians and timers to 1 ms.
type PackedAnimal=[number,number,number,number,number,number,number,number,number,number,number,number,number,...number[]];
type Archive=Omit<Habitat,'animals'>&{animals:PackedAnimal[]};
// After eviction, retain soil and ecological counters. Each patch has
// three 8-bit channels (food, stress, litter). The optional survey keeps
// the last simulation tick, both diet counts and sparse recovery tags.
type Survey=[tick:number,grazers:number,hunters:number,...scars:number[]];
// The last local descendants (at most one per diet) survive compression.
// Do not copy immigrants: their birth keys may be alive in an adjacent cell.
type Lineage=[seed:number,parent:number,generation:number,diet:number,plot:number,ageMs:number];
type Soil=Omit<Habitat,'animals'|'plots'|'away'|'shock'>&{patches:number[];cover?:number[];survey?:Survey;lineages?:Lineage[]};
export type Biosphere={regions:Habitat[];fraction:number;archive?:Archive[];soils?:Soil[];history?:Soil[];clock?:number};

// Immutable records share the same encoding and validation at both tiers.
// Measure once per record. The weak cache isn't saved and cannot keep an
// evicted soil alive.
const historySizes=new WeakMap<Soil,number>();
const utf8=new TextEncoder();
function historySize(soil:Soil){
  let bytes=historySizes.get(soil);
  if(bytes===undefined){
    bytes=utf8.encode(JSON.stringify(soil)).length+1;
    historySizes.set(soil,bytes);
  }
  return bytes;
}
function displace(rows:Soil[]){
  // Evict the oldest natural change first, before a player's drill record.
  let i=rows.length-1;
  while(i>=0&&rows[i].drills)i--;
  return rows.splice(i<0?rows.length-1:i,1)[0];
}
function recall(rows:Soil[]|undefined,h:Habitat){
  const i=rows?.findIndex(q=>q.body===h.body&&q.system===h.system&&q.x===h.x&&q.y===h.y&&q.z===h.z)??-1;
  if(i>=0)return rows!.splice(i,1)[0];
}

function preserve(life:Biosphere,h:Archive){
  const lineages:Lineage[]=[];
  for(const diet of [0,1]){
    let best:PackedAnimal|undefined;
    for(const a of h.animals)if(a.length===15&&a[11]===diet&&
      (!best||a[14]>best[14]||a[14]===best[14]&&a[7]<best[7]))best=a;
    if(best)lineages.push([best[0],best[13],best[14],diet,best[10],best[7]]);
  }
  if(!lineages.length&&!h.drills&&!h.losses&&!h.kills&&!h.crossings&&!h.evacuations&&!h.plots.some(p=>p?.cover!==undefined))return;
  const {system,body,x,y,z,ticks,births,kills,losses,migrations,drills,crossings}=h;
  const byte=(n:number)=>Math.round(n*255);
  const patches=h.plots.map(p=>p?byte(p.food)*65536+byte(p.stress)*256+byte(p.litter):-1);
  const hunters=h.animals.reduce((n,a)=>n+a[11],0);
  const survey:Survey=[Math.max(0,(life.clock??0)-(h.away?.pending??0)),h.animals.length-hunters,hunters];
  h.plots.forEach((p,k)=>{if(p?.scar)survey.push(k*256+Math.max(1,byte(p.scar)));});
  const cover:number[]=[];
  h.plots.forEach((p,k)=>{if(p?.cover!==undefined)cover.push(k*256+byte(p.cover));});
  const soils=life.soils??=[];
  soils.unshift({system,body,x,y,z,ticks,births,kills,losses,migrations,drills,...crossings&&{crossings},...h.evacuations&&{evacuations:h.evacuations},...cover.length&&{cover},...lineages.length&&{lineages},patches,survey});
  if(soils.length>SOIL_LIMIT){
    const history=life.history??=[];
    history.unshift(displace(soils));
    let bytes=history.reduce((sum,row)=>sum+historySize(row),1);
    while(history.length>HISTORY_LIMIT||bytes>HISTORY_BYTES)bytes-=historySize(displace(history));
  }
}
function restore(life:Biosphere,h:Habitat,fresh:Habitat[],body:StarNode){
  const record=recall(life.soils,h)??recall(life.history,h);
  if(record){
    const {patches,survey,cover,lineages,...history}=record;
    Object.assign(h,history);
    h.plots.forEach((p,k)=>{
      const v=patches[k];
      if(p&&v>=0){p.food=(v>>16)/255;p.stress=((v>>8)&255)/255;p.litter=(v&255)/255;}
    });
    for(const tag of cover??[]){
      const patch=h.plots[tag>>8];
      if(patch)patch.cover=(tag&255)/255;
    }
    if(survey){
      const [stamp,herd,pack,...scars]=survey,passed=(life.clock??stamp)-stamp;
      for(const tag of scars){
        const patch=h.plots[tag>>8];
        if(patch)patch.scar=(tag&255)/255;
      }
      // Catch up only when a region returns, in at most 150 soil steps.
      // No wall-clock time or global scan of the journal on each frame.
      const seconds=passed*STEP;
      for(let t=0;t<Math.min(600,seconds);t+=4)regenerate(h,body,Math.min(4,seconds-t));
      h.ticks+=passed;
      // Preserve depletion rather than spawning a full population on
      // return. Immigration follows the recovered food supply.
      const patches=h.plots.filter((p):p is Plot=>!!p);
      const fertility=patches.reduce((sum,p)=>sum+p.food*(1-p.stress),0)/Math.max(1,patches.length);
      const influx=Math.floor(seconds*fertility/50);
      const quotas=[herd+influx,pack+Math.floor(influx/6)];
      const born:Resident[]=[];
      for(const [seed,parent,generation,diet,plot,ageMs] of lineages??[]){
        const p=h.plots[plot];
        if(!p||quotas[diet]<1)continue;
        const home=point(p),hunter=diet===1;
        const a:Resident={...home,home,seed,hunter,plot,age:ageMs/1000,kin:{parent,generation},
          heading:wrap(seed*230),stride:0,energy:.62,rest:0,activity:'rest'};
        if(!advanceFamily(h,a,seconds,quotas[diet]>1))continue;
        quotas[diet]--;born.push(a);
      }
      h.animals=h.animals.filter(a=>{
        const i=Number(a.hunter);
        if(quotas[i]===0||born.some(v=>a.seed===v.seed))return false;
        quotas[i]--;
        return true;
      });
      h.animals=[...born,...h.animals].slice(0,ANIMAL_LIMIT);
    }
  }
  // An animal born here may still be alive in a neighbouring cell.
  const away=new Set<number>();
  for(const q of [...fresh,...life.regions,...life.archive??[]]){
    if(q.system!==h.system||q.body!==h.body||!q.crossings?.arrivals)continue;
    for(const a of q.animals){
      if(Array.isArray(a)){
        if(a.length>=16&&a[13]===h.x&&a[14]===h.y&&a[15]===h.z)away.add(a[0]);
      }else if(a.origin&&regionKey(a.origin)===regionKey(h))away.add(a.seed);
    }
  }
  if(away.size)h.animals=h.animals.filter(a=>!away.has(a.seed));
  return h;
}

function pack(h:Habitat):Archive{
  return {...h,animals:h.animals.map(a=>[a.seed,Math.round(a.lat*1e8),Math.round(a.lon*1e8),
    Math.round(a.home.lat*1e8),Math.round(a.home.lon*1e8),Math.trunc(a.heading*1e5),
    Math.trunc(a.stride*1e5),Math.round(a.age*1000),Math.max(1,Math.round(a.energy*1e6)),
    Math.round(a.rest*1000),a.plot,Number(a.hunter),activities.indexOf(a.activity),
    ...(a.origin?[a.origin.x,a.origin.y,a.origin.z]:[]),...(a.kin?[a.kin.parent,a.kin.generation]:[])])};
}
function unpack(h:Archive):Habitat{
  return {...h,animals:h.animals.map(([seed,lat,lon,u,v,heading,stride,age,energy,rest,plot,hunter,activity,...tail])=>
    ({seed,lat:lat/1e8,lon:lon/1e8,home:{lat:u/1e8,lon:v/1e8},heading:heading/1e5,stride:stride/1e5,
      age:age/1000,energy:energy/1e6,rest:rest/1000,plot,hunter:!!hunter,activity:activities[activity],
      ...tail.length>=3&&{origin:{x:tail[0],y:tail[1],z:tail[2]}},
      ...tail.length%3===2&&{kin:{parent:tail.at(-2)!,generation:tail.at(-1)!}}}))};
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
  const sites=regionSites(index,b.radius,terrain.seed),tame=!!terrain.country?.world.settled;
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
    if(tame||seed>=.038||terrain.cut(p.x,p.y,p.z)||terrain.opening?.(p.x,p.y,p.z))continue;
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
  const life:Biosphere=log.biosphere??={regions:[],fraction:0};
  const indices=nearbyRegions(e,b);
  const fresh:Habitat[]=[];
  for(const index of indices){
    const same=(r:Habitat|Archive)=>r.body===b.id&&r.system===system&&r.x===index.x&&r.y===index.y&&r.z===index.z;
    let resident=life.regions.find(same);
    if(!resident){
      const i=life.archive?.findIndex(same)??-1;
      resident=i>=0?unpack(life.archive!.splice(i,1)[0]):restore(life,makeHabitat(index,b,system,terrain),fresh,b);
    }
    if(resident.away?.pending)distantCycle(resident,b,terrain);
    fresh.push(resident);
  }
  const warm=[...fresh,...life.regions.filter(r=>!fresh.includes(r))];
  if(warm.length>REGION_LIMIT){
    const displaced=warm.splice(REGION_LIMIT).filter(h=>h.animals.length||h.plots.some(Boolean)||h.drills);
    if(displaced.length){
      life.archive=[...displaced.map(pack),...life.archive??[]];
      while(life.archive.length>ARCHIVE_LIMIT)preserve(life,life.archive.pop()!);
    }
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
function quality(h:Habitat|Archive,i:number,plot:Plot){
  const season=.79+.21*Math.cos(h.ticks*STEP*.039+i*4.77);
  return plot.food*(1-plot.stress)*season;
}
// Trophy and encounter ids remain tied to the birth cell. Leave space
// for fleeing around the new range without exceeding that identity bound.
function natalDistance(p:ExoPoint,h:RegionIndex,r:number){
  const q=geoid(p,r);
  return Math.hypot(q.x-(h.x+.5)*REGION_SIZE,q.y-(h.y+.5)*REGION_SIZE,q.z-(h.z+.5)*REGION_SIZE);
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
    if(gain>best&&(!a.origin||natalDistance(p,a.origin,r)<390)&&distance>32&&distance<165&&!blocked(terrain,p)){best=gain;index=i;}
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
    if(mate&&(other.age<MATURITY||other.rest>0||other.energy<.69||other.activity==='flee'||
      other.kin?.parent===a.seed||a.kin?.parent===other.seed||a.kin&&a.kin.parent===other.kin?.parent))continue;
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
/** A fallback for severely depleted ranges lacking enough incoming migrants. */
function settle(h:Habitat,e:ExoPoint,terrain:ExoTerrain){
  const grazers=h.animals.filter(a=>!a.hunter).length,hunters=h.animals.length-grazers;
  const hunter=grazers>14&&hunters<2;
  if(!hunter&&grazers>=6||h.animals.length>ANIMAL_LIMIT-(hunter?2:3))return;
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
  // Keep the last pair of slots available for predators. Otherwise
  // a temporarily unopposed herd can permanently lock out immigrants.
  if(!a.hunter&&h.animals.length>=ANIMAL_LIMIT-2&&h.animals.filter(v=>!v.hunter).length>=ANIMAL_LIMIT-2)return;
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
    kin:{parent:a.seed,generation:1+Math.max(a.kin?.generation??0,mate.kin?.generation??0)},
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
  if(h.shock&&rangeTo(a,h.shock,r).distance<85){
    const escape=rangeTo(h.shock,a.home,r).distance>84?home.bearing:rangeTo(a,h.shock,r).bearing+Math.PI;
    a.activity='flee';
    // Look ahead at the edge of ramps. The final movement check still
    // guards the actual step and lets a resident escape a fresh opening.
    const ds=Math.min(6,5*STEP*ticks+1);
    for(const turn of [0,.62,-.62,1.35,-1.35,2.1,-2.1]){
      const heading=escape+turn;
      if(!blocked(terrain,travel(a,heading,ds,r)))return {heading,rate:a.age<MATURITY?4:5};
    }
    return {heading:escape,rate:4};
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
  if(a.kin&&a.age<MATURITY){
    const parent=h.animals.find(o=>o.seed===a.kin!.parent&&o.hunter===a.hunter&&o.energy>0);
    if(parent){
      const to=rangeTo(a,parent,r);
      if(to.distance>5&&to.distance<170){
        a.activity='migrate';return {heading:to.bearing,rate:to.distance>12?4.2:2.4,limit:to.distance-3};
      }
      if(to.distance<=5&&a.energy<.7&&parent.energy>.6){
        const share=Math.min(.7-a.energy,parent.energy-.6,.006*STEP*ticks);
        parent.energy-=share;a.energy+=share;
      }
    }
  }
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
  if(h.shock&&h.ticks>=h.shock.until)delete h.shock;
  for(const p of h.plots){
    if(!p)continue;
    p.stress=Math.max(0,p.stress-seconds/100);
    // Slow decomposition feeds the plants. Disturbed soil processes less
    // organic matter and has a lower carrying capacity until it recovers.
    const decay=p.litter*(1-p.stress)*seconds*.016;
    p.litter-=decay;
    if(p.scar){
      // Organic matter favours pioneers after the acute shock. Even
      // once stress subsides, mature cover takes longer to return.
      p.scar-=seconds*fertility*(.004+.005*p.litter)*(1-p.stress);
      if(p.scar<=0)delete p.scar;
    }
    // Secondary growth survives the shorter-lived wound. Bare soil
    // cannot support a full herd. Nutrient-rich mature stands feed it.
    if(p.cover!==undefined){
      const gain=fertility*(.0028+.003*p.litter)*(1-p.stress)*(1-.7*(p.scar??0));
      p.cover=saturate(p.cover+seconds*(gain-.002*p.stress));
    }
    const ceiling=fertility*(p.cover===undefined?1:.68+.39*p.cover)*(1-p.stress*.7)*(1-.13*(p.scar??0));
    p.food=saturate(p.food+(ceiling-p.food)*seconds*.02+decay*(1-p.food));
  }
}
// A dormant system has no moving bodies. Integrate the climate in bounded
// steps and retain a cohort's most recent descendant rather than ticking
// 30 days at 8 Hz. Seeds describe residents, never trophy or reward events.
function advanceFamily(h:Habitat,a:Resident,seconds:number,viable:boolean){
  const plot=h.plots[a.plot]!;
  a.rest=Math.max(0,a.rest-seconds);
  a.age+=seconds;
  const span=540+340*(a.seed*315%1);
  if(a.age<=span)return true;
  if(!viable||plot.food<.29||plot.stress>.45){h.losses++;return false;}
  const extra=a.age-span;
  const generations=1+Math.floor(extra/540);
  const identity=(n:number)=>spatialHash(h.x+n,h.y*31+h.z,Math.floor(a.seed*1e8),a.plot+71);
  const seed=identity(generations),parent=generations===1?a.seed:identity(generations-1);
  if(parent===seed||h.animals.some(v=>v.seed===seed)){h.losses++;return false;}
  a.kin={parent,generation:(a.kin?.generation??0)+generations};
  a.seed=seed;a.age=extra%540;a.energy=.62;a.rest=Math.max(0,MATURITY-a.age);
  Object.assign(a,point(a.home));a.activity='rest';delete a.origin;
  h.births+=generations;h.losses+=generations;
  return true;
}
export function resumeHabitats(life:Biosphere,clock:number){
  const elapsed=clock-(life.clock??clock);
  if(elapsed<=0)return;
  function resume(h:Habitat){
    const body=starSystem(h.system)!.bodies.find(n=>n.id===h.body)!;
    const away=h.away??={ticks:0,pending:0,births:0,kills:0,losses:0,migrations:0};
    const ticks=elapsed+away.pending,seconds=ticks*STEP;
    away.ticks+=elapsed;away.pending=0;h.ticks+=ticks;
    for(let t=0;t<Math.min(600,seconds);t+=4)regenerate(h,body,Math.min(4,seconds-t));
    const {births,losses}=h;
    const predators=h.animals.filter(a=>a.hunter).length,prey=h.animals.length-predators;
    h.animals=h.animals.filter(a=>advanceFamily(h,a,seconds,a.hunter?predators>1&&prey>3:prey>1));
    away.births+=h.births-births;away.losses+=h.losses-losses;
    return h;
  }
  life.regions.forEach(resume);
  if(life.archive)life.archive=life.archive.map(r=>pack(resume(unpack(r))));
  life.clock=clock;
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
    if(a.origin&&natalDistance(a,a.origin,b.radius)>=REGION_SIZE*2-2||blocked(terrain,a)&&!blocked(terrain,was)||e.ship&&rangeTo(a,e.ship,b.radius).distance<6&&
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
    if(!blocked(terrain,q)&&(!a.origin||natalDistance(q,a.origin,b.radius)<REGION_SIZE*2-2)){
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

// One staggered check per region per 16 seconds. A real animal changes
// home and walks there. No new seed, instant travel or second metabolism.
function exchange(log:SpaceLog,life:Biosphere,source:Habitat|Archive,distant:boolean,visitor:ExoSurface|undefined,controlled?:ResidentControl){
  const adjacent=(q:Habitat|Archive)=>q!==source&&q.system===source.system&&q.body===source.body&&
    Math.max(Math.abs(q.x-source.x),Math.abs(q.y-source.y),Math.abs(q.z-source.z))<=1&&
    q.animals.length<ANIMAL_LIMIT&&q.plots.some(Boolean);
  const neighbours=[...life.regions,...life.archive??[]].filter(adjacent);
  if(!neighbours.length)return;
  const b=starSystem(source.system)!.bodies.find(n=>n.id===source.body)!;
  const r=b.radius,terrain=makeTerrain(b,log.exoDigs,source.system,log.exoGalleries);
  const cold=new Map<number,Habitat>();
  function sync(region:Habitat|Archive){
    const i=life.archive?.indexOf(region as Archive)??-1;
    const h=i<0?region as Habitat:unpack(region as Archive);
    if(h.away?.pending)distantCycle(h,b,terrain);
    if(i>=0)cold.set(i,h);
    return h;
  }
  const donor=sync(source);
  const hunters=donor.animals.filter(a=>a.hunter).length;
  let best=.085,choice:{a:Resident;to:Habitat|Archive;plot:number}|undefined;
  for(const a of donor.animals){
    if(a.age<MATURITY||a.energy<.38||a.activity==='hunt'||a.activity==='flee'||a.activity==='migrate'||
      (a.hunter?hunters<=2:donor.animals.length-hunters<=6)||controlled?.(donor,a))continue;
    const qualityHere=quality(donor,a.plot,donor.plots[a.plot]!);
    const origin=a.origin??donor;
    for(const to of neighbours){
      const relief=(donor.animals.length-to.animals.length)/ANIMAL_LIMIT;
      if(a.hunter&&to.animals.length<10)continue;
      for(let i=0;i<to.plots.length;i++){
        const p=to.plots[i];
        if(!p||p.food<.21||p.stress>.45)continue;
        const gain=quality(to,i,p)-qualityHere+relief*.26;
        if(gain<=best)continue;
        const distance=rangeTo(a,p,r).distance,score=gain-distance*.0007;
        if(distance>172||score<=best||natalDistance(p,origin,r)>390||blocked(terrain,p)||
          terrain.taken?.(p,6)||visitor?.ship&&rangeTo(visitor.ship,p,r).distance<10)continue;
        best=score;choice={a,to,plot:i};
      }
    }
  }
  if(choice){
    const {a,to,plot}=choice,target=sync(to);
    if(target.animals.length<ANIMAL_LIMIT&&!target.animals.some(v=>v.seed===a.seed)&&
      (a.hunter||target.animals.length<ANIMAL_LIMIT-2||target.animals.filter(v=>!v.hunter).length<ANIMAL_LIMIT-2)){
      const {x,y,z}=a.origin??donor;
      if(regionKey(target)===regionKey({x,y,z}))delete a.origin;
      else a.origin={x,y,z};
      a.home=point(target.plots[plot]!);a.plot=plot;a.activity='migrate';
      donor.animals.splice(donor.animals.indexOf(a),1);
      target.animals.push(a);
      (donor.crossings??={arrivals:0,departures:0}).departures++;
      (target.crossings??={arrivals:0,departures:0}).arrivals++;
      donor.migrations++;
      if(distant&&donor.away)donor.away.migrations++;
      societies.delete(donor);societies.delete(target);
    }
  }
  for(const [i,h] of cold)life.archive![i]=pack(h);
}

/** Fixed 8 Hz ecosystem clock. An optional controller replaces the visitor alarm;
 * it returns true only for residents whose locomotion it handles itself. `around` wakes the habits:
 * families, packs, nights, water and the fear of disasters. */
export function stepBiosphere(log:SpaceLog,seconds:number,controlled?:ResidentControl,around?:Surroundings){
  if(!Number.isFinite(seconds)||seconds<=0)return;
  const current=active(log);
  if(!current&&!log.biosphere)return;
  const life:Biosphere=log.biosphere??={regions:[],fraction:0};
  const time=life.fraction+Math.min(60,seconds);
  const count=Math.floor((time+1e-10)/STEP);
  life.fraction=Math.max(0,time-count*STEP);
  if(!count&&(!current||life.regions.some(h=>h.body===current.b.id)))return;
  const terrain=current&&makeTerrain(current.b,log.exoDigs,current.system,log.exoGalleries);
  const regions=current&&terrain?load(log,current.e,current.b,current.system,terrain):[];
  for(let n=0;n<count;n++){
    life.clock=(life.clock??0)+1;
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
    const total=life.regions.length+(life.archive?.length??0);
    for(let i=0;i<total;i++){
      const h=i<life.regions.length?life.regions[i]:life.archive![i-life.regions.length];
      if(h.animals.length<4||(h.ticks+(h.away?.pending??0)+17*h.x+29*h.y+43*h.z)%128)continue;
      const here=current?.system===h.system&&current.b.id===h.body;
      exchange(log,life,h,i>=regions.length,here?current.e:undefined,here?controlled:undefined);
    }
  }
}
export function disturbBiosphere(log:SpaceLog,site:ExoPoint,newOpening=false){
  const current=active(log);
  if(!current||current.e.underground&&!newOpening)return;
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
    if(plot){plot.cover=.07;plot.food*=.68;plot.stress=saturate(plot.stress+.38);plot.scar=saturate((plot.scar??0)+.75);}
    h.drills++;
  }
  for(const region of regions)for(const a of region.animals){
    if(rangeTo(site,a,b.radius).distance<52)a.activity='flee';
  }
}

/** Collapse waves reach the plants and the families above the fault.
 * Only change destinations here. Walking, encounters and mortality remain
 * on the same clock, including after a save or a departure from the body. */
export function disturbCollapse(log:SpaceLog,site:ExoPoint){
  const current=active(log);
  if(!current)return;
  const {e,b,system}=current,r=b.radius;
  const terrain=makeTerrain(b,log.exoDigs,system,log.exoGalleries);
  const regions=load(log,e,b,system,terrain);
  const refugees:{source:Habitat;a:Resident}[]=[];
  const refuges:{target:Habitat;p:Plot;index:number}[]=[];
  for(const h of regions){
    for(const [index,p] of h.plots.entries()){
      if(!p)continue;
      const d=rangeTo(site,p,r).distance;
      if(d<95){
        p.cover=.025;p.scar=1;p.stress=saturate(p.stress+.58);p.food*=.49;
      }else if(d<=250&&p.food>.19&&p.stress<.4&&!blocked(terrain,p)&&!terrain.taken?.(p,6)&&
        (!e.ship||rangeTo(p,e.ship,r).distance>10))refuges.push({target:h,p,index});
    }
    for(const a of h.animals)if(rangeTo(site,a,r).distance<82)refugees.push({source:h,a});
  }
  for(const {source,a} of refugees){
    const birth=a.origin??source;
    let chosen:typeof refuges[number]|undefined,best=-Infinity;
    for(const q of refuges){
      const {target,p,index}=q;
      if(target!==source&&(target.animals.length>=ANIMAL_LIMIT||target.animals.some(v=>v.seed===a.seed)))continue;
      const distance=rangeTo(a,p,r).distance;
      if(distance>180||natalDistance(p,birth,r)>390)continue;
      const gain=quality(target,index,p)-distance*.002-target.animals.length*.004;
      if(gain>best){best=gain;chosen=q;}
    }
    const target=chosen?.target??source;
    if(chosen){
      a.home=point(chosen.p);a.plot=chosen.index;
    }else{
      // A sliver at the edge of a cell may have no other grazing plot.
      const outward=rangeTo(site,a,r).bearing;
      for(const delta of [0,.8,-.8,1.6,-1.6,Math.PI]){
        const q=travel(site,outward+delta,98,r);
        if(natalDistance(q,birth,r)>410||natalDistance(q,source,r)>410||blocked(terrain,q)||
          terrain.taken?.(q,6)||e.ship&&rangeTo(q,e.ship,r).distance<10)continue;
        a.home=point(q);break;
      }
    }
    if(target!==source){
      const {x,y,z}=birth;
      if(regionKey(target)===regionKey(birth))delete a.origin;
      else a.origin={x,y,z};
      source.animals.splice(source.animals.indexOf(a),1);
      target.animals.push(a);
      (source.crossings??={arrivals:0,departures:0}).departures++;
      (target.crossings??={arrivals:0,departures:0}).arrivals++;
    }
    a.activity='flee';
    target.shock={...point(site),until:target.ticks+160};
    source.migrations++;source.evacuations=(source.evacuations??0)+1;
    societies.delete(source);societies.delete(target);
  }
  return refugees.length;
}

export function biosphereAudit(log:SpaceLog){
  const current=active(log);
  if(!current||current.e.underground)return;
  const {e,b}=current,regions=localHabitats(log.biosphere,e,b);
  if(!regions.length)return;
  let forage=0,stress=0,litter=0,patches=0,regrowing=0,pioneers=0,grazers=0,hunters=0,juveniles=0,fleeing=0,tracking=0,moving=0;
  let evacuations=0,restored=0,generation=0;
  let births=0,kills=0,migrations=0,losses=0,drills=0,arrivals=0,departures=0;
  let awayBirths=0,awayKills=0,awayMigrations=0,awayLosses=0,awayTicks=0;
  for(const region of regions){
    evacuations+=region.evacuations??0;
    births+=region.births;kills+=region.kills;migrations+=region.migrations;
    losses+=region.losses;drills+=region.drills;
    arrivals+=region.crossings?.arrivals??0;departures+=region.crossings?.departures??0;
    if(region.away){
      awayBirths+=region.away.births;awayKills+=region.away.kills;
      awayLosses+=region.away.losses;awayMigrations+=region.away.migrations;
      awayTicks=Math.max(awayTicks,region.away.ticks);
    }
    for(const plot of region.plots){
      if(plot){
        patches++;forage+=plot.food;litter+=plot.litter;stress=Math.max(stress,plot.stress);
        if(plot.cover!==undefined){
          if(plot.cover<.22)pioneers++;else if(plot.cover<.78)regrowing++;else restored++;
        }else if(plot.scar){if(plot.scar>.44)pioneers++;else regrowing++;}
      }
    }
    for(const a of region.animals){
      if(rangeTo(e,a,b.radius).distance>SENSE_RANGE)continue;
      if(a.hunter)hunters++;else grazers++;
      generation=Math.max(generation,a.kin?.generation??0);
      if(a.age<MATURITY)juveniles++;
      if(a.activity==='flee')fleeing++;
      if(a.activity==='hunt')tracking++;
      if(a.activity==='migrate')moving++;
    }
  }
  return {evacuations,restored,generation,grazers,hunters,juveniles,fleeing,tracking,moving,births,kills,losses,migrations,drills,arrivals,departures,pioneers,regrowing,
    awayBirths,awayKills,awayLosses,awayMigrations,awaySeconds:Math.floor(awayTicks*STEP),
    litter:Math.round(100*litter/Math.max(1,patches)),food:Math.round(100*forage/Math.max(1,patches)),stress:Math.round(100*stress)};
}

const shape=(value:unknown,count:number)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===count;
const inRange=(n:number,min:number,max:number)=>Number.isFinite(n)&&min<=n&&n<=max;
const coord=(p:ExoPoint)=>inRange(p.lat,-90,90)&&inRange(p.lon,-180,180);
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
function validHabitat(h:Habitat){
  if(!shape(h,13+Number(h?.evacuations!==undefined)+Number(h?.shock!==undefined)+Number(h?.away!==undefined)+Number(h?.crossings!==undefined))||![h.x,h.y,h.z].every(Number.isSafeInteger)||
    typeof h.system!=='string'||typeof h.body!=='string'||
    ![h.ticks,h.births,h.kills,h.migrations,h.losses,h.drills].every(count)||
    !Array.isArray(h.plots)||h.plots.length!==27||!Array.isArray(h.animals)||h.animals.length>ANIMAL_LIMIT)return false;
  if(h.evacuations!==undefined&&(!count(h.evacuations)||h.evacuations>h.migrations))return false;
  if(h.shock!==undefined&&(!shape(h.shock,3)||!coord(h.shock)||!count(h.shock.until)||
    h.shock.until<=h.ticks||h.shock.until>h.ticks+160))return false;
  if(h.crossings!==undefined){
    const q=h.crossings;
    if(!shape(q,2)||!count(q.arrivals)||!count(q.departures)||q.departures>h.migrations)return false;
  }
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
    if(!shape(p,5+Number(p?.cover!==undefined)+Number(p?.scar!==undefined))||p.cover!==undefined&&!inRange(p.cover,0,1)||p.scar!==undefined&&(!inRange(p.scar,0,1)||!p.scar)||!coord(p)||!inRange(p.food,0,1)||!inRange(p.stress,0,1)||!inRange(p.litter,0,1))return false;
    const pos=geoid(p,r);
    if(regionKey(regionOf(pos))!==key||plotIndex(pos)!==i)return false;
  }
  const seeds=new Set<number>();
  let immigrants=0;
  for(const a of h.animals){
    if(!shape(a,12+Number(a?.kin!==undefined)+Number(a?.origin!==undefined))||!coord(a)||!shape(a.home,2)||!coord(a.home)||!local(a.home)||!local(a)||
      !inRange(a.seed,0,1)||a.seed===1||seeds.has(a.seed)||!inRange(a.heading,-Math.PI,Math.PI)||
      !inRange(a.stride,0,TAU)||!inRange(a.age,0,880)||!inRange(a.energy,0,1)||!a.energy||
      !inRange(a.rest,0,160)||typeof a.hunter!=='boolean'||!Number.isInteger(a.plot)||!h.plots[a.plot]||
      !activities.includes(a.activity)||
      a.hunter&&a.activity==='graze'||!a.hunter&&a.activity==='hunt')return false;
    if(a.kin!==undefined&&(!shape(a.kin,2)||!count(a.kin.generation)||!a.kin.generation||
       !inRange(a.kin.parent,0,1)||a.kin.parent===1||a.kin.parent===a.seed))return false;
    if(a.origin!==undefined){
      const o=a.origin;
      if(!shape(o,3)||![o.x,o.y,o.z].every(Number.isSafeInteger)||regionKey(o)===key||
        ++immigrants>(h.crossings?.arrivals??0)||natalDistance(a,o,r)>=REGION_SIZE*2||
        natalDistance(a.home,o,r)>420||
        Math.abs(Math.hypot(o.x+.5,o.y+.5,o.z+.5)*REGION_SIZE-r)>REGION_SIZE*Math.sqrt(3)/2+10)return false;
    }
    seeds.add(a.seed);
  }
  return true;
}
export function validBiosphere(value:unknown):value is Biosphere{
  const life=value as Biosphere;
  if(!shape(value,2+Number(life?.archive!==undefined)+Number(life?.soils!==undefined)+Number(life?.history!==undefined)+Number(life?.clock!==undefined))||
     life.clock!==undefined&&!count(life.clock)||!inRange(life.fraction,0,STEP)||life.fraction===STEP||
     life.archive!==undefined&&(!Array.isArray(life.archive)||life.archive.length>ARCHIVE_LIMIT)||
     life.soils!==undefined&&(!Array.isArray(life.soils)||life.soils.length>SOIL_LIMIT)||
     life.history!==undefined&&(!Array.isArray(life.history)||life.history.length>HISTORY_LIMIT)||
     !Array.isArray(life.regions)||life.regions.length>REGION_LIMIT)return false;
  const seen=new Set<string>(),residents=new Set<string>();
  function accept(h:Habitat){
    if(!validHabitat(h))return false;
    const key=h.system+':'+h.body+':'+regionKey(h);
    if(seen.has(key))return false;
    seen.add(key);
    for(const a of h.animals){
      const id=h.system+':'+h.body+':'+regionKey(a.origin??h)+':'+a.seed;
      if(residents.has(id))return false;
      residents.add(id);
    }
    return true;
  }
  if(!life.regions.every(accept))return false;
  for(const h of life.archive??[]){
    if(!Array.isArray(h?.animals)||h.animals.length>ANIMAL_LIMIT)return false;
    for(const a of h.animals){
      if(!Array.isArray(a)||![13,15,16,18].includes(a.length)||
        !a.every((v,i)=>i===0||(a.length===15||a.length===18)&&i===a.length-2?Number.isFinite(v):Number.isSafeInteger(v))||
        (a[11]!==0&&a[11]!==1))return false;
    }
    if(!accept(unpack(h)))return false;
  }
  for(const soil of [...life.soils??[],...life.history??[]]){
    if(!shape(soil,12+Number(soil?.lineages!==undefined)+Number(soil?.cover!==undefined)+Number(soil?.evacuations!==undefined)+Number(soil?.crossings!==undefined)+Number(soil?.survey!==undefined))||
      !soil.lineages&&!soil.drills&&!soil.cover&&!soil.evacuations&&(!soil.survey||!soil.losses&&!soil.kills&&!soil.crossings)||
      !Array.isArray(soil.patches)||soil.patches.length!==27||
      !soil.patches.every(n=>Number.isSafeInteger(n)&&n>=-1&&n<=0xffffff))return false;
    const {patches,survey,cover,lineages,...h}=soil;
    if(cover!==undefined){
      if(!Array.isArray(cover)||!cover.length||cover.length>27)return false;
      let prior=-1;
      for(const tag of cover){
        const index=Math.floor(tag/256);
        if(!count(tag)||index<=prior||index>=27||patches[index]<0)return false;
        prior=index;
      }
    }
    if(survey!==undefined){
      if(!Array.isArray(survey)||survey.length<3||survey.length>30||!survey.every(count)||
        life.clock===undefined||survey[0]>life.clock||survey[1]+survey[2]>ANIMAL_LIMIT)return false;
      let prior=-1;
      for(const tag of survey.slice(3)){
        const index=Math.floor(tag/256);
        if(index<=prior||index>=27||patches[index]<0||tag%256===0)return false;
        prior=index;
      }
    }
    if(lineages!==undefined){
      if(!survey||!Array.isArray(lineages)||!lineages.length||lineages.length>2)return false;
      const diets=new Set<number>();
      for(const a of lineages){
        if(!Array.isArray(a)||a.length!==6)return false;
        const [seed,parent,generation,diet,plot,age]=a;
        if(!inRange(seed,0,1)||seed===1||!inRange(parent,0,1)||parent===1||parent===seed||
          !count(generation)||!generation||!count(age)||age>880000||
          !count(plot)||plot>=27||patches[plot]<0||!(diet===0||diet===1)||!survey[1+diet]||diets.has(diet))return false;
        const key=h.system+':'+h.body+':'+regionKey(h)+':'+seed;
        if(residents.has(key))return false;
        residents.add(key);diets.add(diet);
      }
    }
    if(!accept({...h,plots:patches.map(()=>null),animals:[]}))return false;
  }
  return !life.history||utf8.encode(JSON.stringify(life.history)).length<=HISTORY_BYTES;
}
