/** Staged encounters for scripts/qa-spee-exo-hunt.mjs. The real SpeeMode, store, rules
 * and view run unchanged; only the starting save places animals near the hunter. */
import {createRoot} from 'react-dom/client';
import SpeeMode from '../../app/game/spee/SpeeMode';
import {createSpeeStore} from '../../app/game/spee/storage';
import {createSpeeState} from '../../app/game/spee/simulation';
import {MONACO} from '../../app/game/spee/geo';
import {newSpace,separate} from '../../app/game/spee/space';
import {departSystem} from '../../app/game/spee/navigation';
import {starCommand,starTarget,stepStarflight} from '../../app/game/spee/starflight';
import {exoCommand,stepExo} from '../../app/game/spee/exoSurface';
import {mul,starSystem} from '../../app/game/spee/starCatalog';
import {makeTerrain,rangeTo,surfaceFrame,travel} from '../../app/game/spee/exoTerrain';
import {RUIN_KEY,ruinPoint,ruinsNear,type RuinKind,type RuinRegister} from '../../app/game/spee/exoRuins';
import {CALLS_KEY,newCallRegister,type CallKind} from '../../app/game/spee/exoCalls';
import {plotIndex,regionKey,regionOf} from '../../app/game/spee/habitatCells';
import {exoNiche,exoProtection,type ExoProtection,type Niche} from '../../app/game/spee/exoBestiary';
import {newExoHuntState,encodeExoHuntState,EXO_HUNT_KEY} from '../../app/game/spee/exoHuntState';
import {exoHonorValue,exoResidentId,type ExoTake} from '../../app/game/spee/exoTrophies';
import {exoSpecies} from '../../app/game/spee/exoBestiary';
import type {Habitat,Resident} from '../../app/game/spee/biosphere';

type Animal={niche:Niche;distance:number;bearing:number;heading?:number;protection?:ExoProtection};
type Stage={system:string;body?:number;lat:number;lon:number;heading?:number;third?:boolean;animals:Animal[];hunt?:object;surveyed?:Niche[];call?:CallKind;
  /** Stand at a point of the plan of the nearest site of this kind, facing another. */
  ruin?:{kind:RuinKind;at:[number,number];look:[number,number];read?:number[];others?:number}};
const jd=2451000.5,idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};

function specimen(w:{system:string;body:string},{niche,protection}:Animal,index:number){
  const hunter=niche==='alpha'||niche==='stalker',wanted=protection??(hunter?'worthy':'helpless');
  for(let i=0;i<20000;i++){
    const seed=(hunter?.001:.01)+(index*20000+i)/1e10;
    const a={seed,hunter,rest:wanted==='nursing'?125:0,age:80,energy:wanted==='helpless'&&hunter?.08:.82};
    if(exoNiche(w,a)===niche&&exoProtection(w,a)===wanted)return a;
  }
  throw Error('Aucun spécimen');
}
async function stage(o:Stage){
  const s=createSpeeState();s.siteId=MONACO.id;s.realtime=true;
  const log=newSpace({lat:43.72,lon:7.42});
  separate(log);
  if(!departSystem(log,o.system,jd))throw Error('Départ refusé');
  const f=log.interstellar!;
  stepStarflight(f,idle,f.leg!.duration);
  const planets=starSystem(o.system)!.bodies.filter(b=>b.kind==='planet'),body=planets[o.body??0];
  if(!starTarget(f,body.id)||!starCommand(f,'jump'))throw Error('Cible refusée');
  stepStarflight(f,idle,f.leg!.duration);
  exoCommand(log,'land');
  Object.assign(log.exo!,{lat:o.lat,lon:o.lon});
  stepExo(log,idle,13);exoCommand(log,'interact');exoCommand(log,'interact');
  const e=log.exo!,w={system:o.system,body:body.id};
  e.heading=o.heading??0;
  if(o.ruin){
    const ground=makeTerrain(body),{kind,at,look,read,others=0}=o.ruin,all=ruinsNear(w,e,9000,ground).map(n=>n.site);
    const site=all.find(n=>n.kind===kind)!;
    Object.assign(e,ruinPoint(site,...at,body.radius));
    e.heading=rangeTo(e,ruinPoint(site,...look,body.radius),body.radius).bearing;
    const visits=all.filter(n=>n!==site).slice(0,others).map(({x,y,z})=>({...w,x,y,z,read:[0,1,2,3],jd}));
    if(read)visits.push({...w,x:site.x,y:site.y,z:site.z,read,jd});
    localStorage.setItem(RUIN_KEY,JSON.stringify({version:1,visits} satisfies RuinRegister));
  }
  // Clear ground around the hunter: only the staged residents remain in reach.
  const biosphere=log.biosphere!;
  for(const h of biosphere.regions)h.animals=[];
  // A ship 26 m behind leaves the whole view to the encounter.
  e.ship={...travel(e,e.heading+Math.PI,26,body.radius),heading:e.heading};delete (e.ship as {turn?:number}).turn;
  e.floor=makeTerrain(body,log.exoDigs,o.system,log.exoGalleries).sample(e);
  o.animals.forEach((animal,index)=>{
    const p=travel(e,e.heading+animal.bearing,animal.distance,body.radius),pos=mul(surfaceFrame(p).up,body.radius);
    const cell=regionOf(pos),plot=plotIndex(pos),home={lat:p.lat,lon:p.lon};
    let h=biosphere.regions.find(r=>regionKey(r)===regionKey(cell));
    if(!h){h={...w,...cell,plots:Array(27).fill(null),animals:[],ticks:0,births:0,kills:0,losses:0,migrations:0,drills:0} as Habitat;biosphere.regions.push(h);}
    h.plots[plot]??={...home,food:.9,stress:0,litter:0};
    h.animals.push({...specimen(w,animal,index),...home,home,plot,heading:animal.heading??0,stride:0,activity:'rest'} as Resident);
  });
  if(o.call)localStorage.setItem(CALLS_KEY,JSON.stringify({...newCallRegister(),active:{kind:o.call,jd,start:{takes:0,worlds:[],sites:0}}}));
  s.phase='space';s.space=log;s.third=o.third??true;
  await createSpeeStore().save(s);
  const catalogue=o.surveyed?[{...w,sightings:o.surveyed.map(niche=>({niche,jd})),core:false}]:[];
  const save=Object.assign(newExoHuntState(),{catalogue},o.hunt);
  const text=encodeExoHuntState(save,null);
  if(!text)throw Error('Registre de départ refusé');
  localStorage.setItem(EXO_HUNT_KEY,text);
}
/** An honest register: every row passes the strict reader, as if it had been hunted. */
async function trophies({hung,carried,systems}:{hung:number;carried:number;systems:string[]}){
  const takes:ExoTake[]=[],styles=['duel','stalk','ordinary'] as const;
  for(let i=0;i<hung+carried;i++){
    const system=systems[i%systems.length],planets=starSystem(system)!.bodies.filter(b=>b.kind==='planet');
    const body=planets[i%planets.length],w={system,body:body.id},niche:Niche=i%3===1?'alpha':'stalker';
    const lat=10+i*.02,lon=-40+i*.1,{seed}=specimen(w,{niche,distance:0,bearing:0},i),weapon=i%4===3?'plasma':'blade',style=styles[i%3];
    const value=exoHonorValue(exoSpecies(w,niche)!.huntValue,style,weapon);
    takes.push({id:exoResidentId({...w,...regionOf(mul(surfaceFrame({lat,lon}).up,body.radius))},seed),...w,niche,lat,lon,
      tick:(i+1)*8000,jd,weapon,style,value,takenJd:jd,hungJd:i<hung?jd:null});
  }
  const save=Object.assign(newExoHuntState(),{tick:takes.length*8000,takes,honor:takes.reduce((n,t)=>n+t.value,0)});
  const text=encodeExoHuntState(save,null);
  if(!text)throw Error('Registre du mur refusé');
  localStorage.setItem(EXO_HUNT_KEY,text);
}
Object.assign(globalThis,{speeStage:stage,speeHangar:trophies,speeMount:()=>{
  createRoot(document.getElementById('game')!).render(<SpeeMode onExit={()=>{}}/>);
}});
