import type {PlanetFlight,FlightControls} from './planetFlight.ts';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {linkAt,passageHeading,passages,tubesOf,type PassagePath} from './tunnelSurvey.ts';
import {streamedRegions,waterRevision} from './streamedRegions.ts';
import {surfacePoint} from './planetSurface.ts';
import {occupiedAt} from './planetWalk.ts';
import {baseBlocks} from './fieldHabitat.ts';
import {fieldKit} from './fieldKit.ts';
import {insideShip} from './planetRecall.ts';
import {trainBlocks} from './planetRide.ts';
import {planetDemRevision} from './planetDEM.ts';

type Gate=LatLon & {altitude:number;d:number;offset:number};
export type Crossing={path:PassagePath;start:Gate;end:Gate;dip:number};
export type Underground={crossing:Crossing;distance:number;side:number;blocked?:boolean};
const active=new WeakMap<PlanetFlight,Underground>();
const cache=new WeakMap<PlanetFlight,{revision:string;eye:LatLon;paths:PassagePath[];time:number}>();
const names={rail:'Tunnel ferroviaire',road:'Tunnel routier',walk:'Souterrain piéton',metro:'Tunnel de métro',tram:'Tunnel de tramway'};
const limit=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b));
const tau=2*Math.PI;
const wrap=(angle:number)=>(angle%tau+tau)%tau;

function near(s:PlanetFlight){
  const revision=waterRevision()+'/'+planetDemRevision()+'/'+streamedRegions.size;
  const memo=cache.get(s);
  if(memo&&revision===memo.revision&&inverseGeo(s,memo.eye).metres<2&&s.time-memo.time<1)return memo.paths;
  const tiles=[];
  let close=false;
  for(const survey of streamedRegions.values()){
    const tubes=tubesOf(survey);
    if(!tubes.length)continue;
    tiles.push(tubes);
    if(!close)close=tubes.some(t=>[t.first,t.last].some(p=>p.open&&Math.abs(p.lat-s.lat)<.00008&&inverseGeo(s,p).metres<8));
  }
  const paths=close?passages(s,tiles):[];
  cache.set(s,{paths,eye:{lat:s.lat,lon:s.lon},revision,time:s.time});
  return paths;
}

function position(path:PassagePath,d:number,offset:number){
  const at=linkAt(path,d);
  if(!offset)return at;
  const p=advanceGeo(at,at.heading+Math.sign(offset)*Math.PI/2,Math.abs(offset));
  return {...at,lat:p.lat,lon:p.lon};
}
function free(s:PlanetFlight,p:LatLon){
  const {height,wet}=surfacePoint(p.lat,p.lon);
  if(!wet&&!occupiedAt(p,height+.302,height+2.4,.42)&&!baseBlocks(fieldKit().snapshot(),p)&&
    (!s.ship||!insideShip(s.ship,p))&&!trainBlocks(s,p,height))return height;
}

function gate(s:PlanetFlight,path:PassagePath,start:boolean,preferred=0):Gate|undefined{
  const side=Math.max(0,path.width/2-.54);
  for(const gap of [1.1,1.9,2.7])for(const offset of [limit(preferred,-side,side),0,-side*.65,side*.65]){
    const d=start?-gap:path.length+gap;
    const {lat,lon}=position(path,d,offset);
    const altitude=free(s,{lat,lon});
    if(altitude!==undefined)return {lat,lon,altitude,d,offset};
  }
}
function passage(s:PlanetFlight,path:PassagePath):Crossing|undefined{
  const start=gate(s,path,true),end=gate(s,path,false);
  if(!start||!end)return;
  // A 2D route says nothing about an underground viaduct or lift.
  const length=end.d-start.d;
  if(Math.abs(end.altitude-start.altitude)>length*.26)return;
  const mid=linkAt(path,path.length*.5);
  const target=path.kind==='walk'?3.9:6.5;
  const cover=surfacePoint(mid.lat,mid.lon).height-(start.altitude+end.altitude)*.5;
  const dip=limit(target-cover,0,Math.min(target,length*.052));
  return {path,start,end,dip};
}

function entrance(s:PlanetFlight){
  if(!s.ship||s.deck||s.auto||s.operation||s.recall||!s.onFoot)return;
  let best=Infinity,chosen:Crossing|undefined;
  for(const path of near(s)){
    const start=path.points[0],distance=inverseGeo(start,s);
    const front=Math.cos(start.heading-s.heading);
    const side=distance.metres*Math.sin(distance.heading-start.heading);
    if(front<.18||Math.abs(side)>path.width/2+.24||distance.metres*Math.cos(distance.heading-start.heading)>.4)continue;
    const crossing=passage(s,path);
    if(!crossing)continue;
    const aim=inverseGeo(s,crossing.start),cost=aim.metres+2*(1-front);
    if(cost>=best||aim.metres>3.1||Math.abs(crossing.start.altitude-s.altitude)>2.2)continue;
    let clear=true;
    for(let d=.32;d<aim.metres;d+=.32){
      if(free(s,advanceGeo(s,aim.heading,d))===undefined){clear=false;break;}
    }
    if(!clear)continue;
    chosen=crossing;best=cost;
  }
  return chosen;
}

export function passageLevel(c:Crossing,d:number){
  const t=limit((d-c.start.d)/(c.end.d-c.start.d),0,1);
  // Interpolated grade and a short trench at the mouths. The floor is
  // level with the measured ground at both ends, including negative heights.
  return c.start.altitude+(c.end.altitude-c.start.altitude)*t-4*c.dip*t*(1-t);
}
function locate(s:PlanetFlight,u:Underground){
  const {path}=u.crossing,p=position(path,u.distance,u.side);
  s.lat=p.lat;s.lon=p.lon;s.altitude=passageLevel(u.crossing,u.distance);
}
export function underground(s:PlanetFlight){
  const u=active.get(s);
  if(u)return {...u};
}
export function passageHint(s:PlanetFlight){
  const u=active.get(s);
  if(u){
    const c=u.crossing;
    const back=Math.cos(s.heading-linkAt(c.path,u.distance).heading)<0;
    const gap=back?u.distance-c.start.d:c.end.d-u.distance;
    const action=gap<1.6;
    const prompt=u.blocked?'Issue occupée · demi-tour':action?'Sortir du tunnel':
      names[c.path.kind]+' · '+Math.ceil(gap)+' m vers '+(back?'l’entrée':'la sortie');
    return {action,prompt};
  }
  const crossing=entrance(s);
  if(crossing)return {action:true,prompt:'Entrer · '+names[crossing.path.kind]+' · '+Math.round(crossing.path.length)+' m'};
}

function leave(s:PlanetFlight,u:Underground,back:boolean){
  const cross=u.crossing;
  const safe=gate(s,cross.path,back,u.side);
  if(!safe||Math.abs(safe.altitude-(back?cross.start:cross.end).altitude)>2.2){
    u.blocked=true;s.speed=0;s.rate=1;return;
  }
  const {lat,lon,altitude}=safe;
  Object.assign(s,{lat,lon,altitude,speed:0,rate:1,auto:false,braking:false});
  if(!back)s.route=[];
  delete s.deck;active.delete(s);
}
export function passageInteraction(s:PlanetFlight){
  const inside=active.get(s);
  if(inside){
    const {start,end}=inside.crossing;
    if(inside.distance<start.d+1.6)leave(s,inside,true);
    else if(inside.distance>end.d-1.6)leave(s,inside,false);
    return true;
  }
  const crossing=entrance(s);
  if(!crossing)return false;
  const u={crossing,distance:crossing.start.d+.4,side:crossing.start.offset};
  active.set(s,u);
  Object.assign(s,{deck:'tunnel',speed:0,vertical:0,rate:1,auto:false,braking:false});
  delete s.obstacle;delete s.recallIssue;
  locate(s,u);return true;
}

/** All movement is driven by the normal stick. Preserve the angle of
 * the player's gaze relative to the bore while rounding each bend. */
export function walkPassage(s:PlanetFlight,c:FlightControls,dt:number){
  const u=active.get(s);
  if(!u)return;
  const {path,start,end}=u.crossing;
  const strength=Math.min(1,Math.hypot(c.forward,c.right));
  const speed=strength*(c.sprint?7.2:4.2);
  s.rate=speed?[1,1,4,16][s.fast]:1;
  s.speed=0;s.braking=false;
  const elapsed=dt*s.rate;
  if(!speed)return elapsed;
  const old=passageHeading(path,u.distance);
  const angle=s.heading+Math.atan2(c.right,c.forward)-old;
  const gap=elapsed*speed,margin=path.width/2-.47;
  const d=limit(u.distance+Math.cos(angle)*gap,start.d,end.d);
  const side=limit(u.side+Math.sin(angle)*gap,-margin,margin);
  if(Math.abs(d-u.distance)>.0001)delete u.blocked;
  s.speed=Math.min(speed,Math.hypot(d-u.distance,side-u.side)/elapsed);
  u.distance=d;u.side=side;
  const heading=passageHeading(path,d);
  s.heading=wrap(s.heading+heading-old);
  s.course=wrap(heading+angle);
  locate(s,u);
  if(d<=start.d||d>=end.d)leave(s,u,d<=start.d);
  return elapsed;
}

/** A save without the relevant OSM tiles must still resume on safe ground.
 * The free-flight slot may additionally restore a matched underground route. */
export function surfaceCheckpoint(s:PlanetFlight){
  const u=active.get(s);
  if(!u)return s;
  const {lat,lon,altitude}=u.crossing.start;
  const state={...s,lat,lon,altitude,speed:0,vertical:0,rate:1,auto:false,braking:false};
  delete state.deck;
  return state;
}
export function passageBookmark(s:PlanetFlight){
  const u=active.get(s);
  if(u)return {path:u.crossing.path.key,d:u.distance,side:u.side};
}

export function resumePassage(s:PlanetFlight,value:unknown){
  if(!s.onFoot||s.deck||!s.ship||s.auto||s.recall||s.operation||!value||typeof value!=='object')return;
  const {path:key,d,side}=value as {path:string;d:number;side:number};
  const path=near(s).find(q=>q.key===key);
  if(!path||!Number.isFinite(d)||!Number.isFinite(side)||Math.abs(side)>path.width/2-.47)return;
  const crossing=passage(s,path);
  if(!crossing||d<crossing.start.d||d>crossing.end.d||inverseGeo(s,crossing.start).metres>.01)return;
  const u={crossing,distance:d,side};
  active.set(s,u);s.deck='tunnel';locate(s,u);
}
