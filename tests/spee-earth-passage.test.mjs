import test from 'node:test';
import assert from 'node:assert/strict';
import {passages,tubesOf,traceTunnels,linkAt,passageHeading} from '../app/game/spee/tunnelSurvey.ts';
import {passageLevel,underground} from '../app/game/spee/planetPassage.ts';
import {lining} from '../app/game/spee/PassageView.ts';
import {inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {streamedRegions,noteTile} from '../app/game/spee/streamedRegions.ts';
import {FLIGHT_KEY,flightAction,flightFrame,isPlanetFlight,flightInfo,newFlight,stepFlight,saveFlight,restoreFlight,stableState} from '../app/game/spee/planetFlight.ts';

const centre={lat:48.2,lon:1.7},chart=tangent(centre.lat,centre.lon);
const point=(x,z)=>{const {lat,lon}=chart.foot(x,z);return {lat,lon};};
const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
function districts(t,offset=.38,kind='road',layer=-1){
  const pages=[];
  for(const next of [false,true]){
    const id=next?'gallery-east':'gallery-west';
    const geo=([a,b])=>{const p=point((next?a:a-1)*200,(b-.5)*200+(next?offset:0));return [p.lon,p.lat];};
    const data={id,bounds:[...geo([0,1]),...geo([1,0])],origin:geo([.5,.5]),name:'Essai',buildings:[],water:[],parks:[],roads:[],trees:[]};
    const line=next?[[.5,.65],[.25,.5],[0,.5]]:[[.5,.5],[1,.5]];
    traceTunnels(data,[{kind,width:next?5:6,layer:next?layer:-1,line}],new Set([next?'0.5:0.65':'0.5:0.5']),geo,(a,b)=>[a,b]);
    streamedRegions.set(id,data);noteTile(data,1);pages.push(data);
  }
  t.after(()=>{for(const data of pages)if(streamedRegions.delete(data.id))noteTile(data,-1);});
  return pages;
}
function start(t,mode='road'){
  const pages=districts(t,.23,mode);
  const a=point(-101.5,0),s=newFlight(a,START_JD);
  Object.assign(s,{heading:Math.PI/2,ship:{...point(-162,0),heading:0},onFoot:true,agl:0,altitude:surfaceHeight(a.lat,a.lon)});
  assert.ok(isPlanetFlight(s));
  assert.match(flightInfo(s).prompt,/Entrer · /);
  flightAction(s,'interact');
  assert.equal(s.deck,'tunnel');
  assert.ok(isPlanetFlight(s));
  return {s,pages};
}

test('Two clipped centre lines cross the tile border, preserving endpoints and physical level',t=>{
  const pages=districts(t),parts=pages.map(tubesOf);
  const entrance=point(-101,0);
  assert.deepEqual(passages(entrance,[parts[0]]),[]);
  const [path]=passages(entrance,parts);
  assert.ok(Math.abs(path.length-(150+Math.hypot(50,30)))<.02,path.length);
  assert.ok(inverseGeo(linkAt(path,0),point(-100,0)).metres<.001);
  assert.ok(inverseGeo(linkAt(path,path.length),point(100,30.38)).metres<.01);
  const joint=path.points.at(-2).distance;
  assert.ok(Math.abs(passageHeading(path,joint+.01)-passageHeading(path,joint-.01))<.002);
  const reverse=passages(point(101,30),parts)[0];
  assert.ok(Math.abs(reverse.length-path.length)<.01);
  for(const property of [{kind:'rail'},{layer:-2},{last:{...parts[1][0].last,lon:1.70009}}]){
    assert.deepEqual(passages(entrance,[parts[0],[{...parts[1][0],...property}]]),[]);
  }
});

test('The hunter walks at stick speed under the hill, stays inside the walls, and exits at the far end',t=>{
  const {s}=start(t),{crossing:c}=underground(s),ship={...s.ship};
  assert.equal(passageLevel(c,c.start.d),c.start.altitude);
  assert.equal(passageLevel(c,c.end.d),c.end.altitude);
  const before=underground(s).distance;
  for(const action of ['recall','guide','operation','pilot','ascend','descend','view'])flightAction(s,action);
  assert.ok(!s.auto&&!s.recall&&!s.operation&&!flightInfo(s).recall.enabled);
  stepFlight(s,{...idle,forward:1},1);
  assert.ok(Math.abs(underground(s).distance-before-4.2)<1e-6);
  stepFlight(s,{...idle,right:1},1);
  assert.ok(Math.abs(underground(s).side-(c.path.width/2-.47))<1e-6);
  assert.ok(isPlanetFlight(s));
  const frame=flightFrame(s,.02),d=frame.passage.distance;
  s.fast=3;
  while(s.deck==='tunnel'&&s.time<15)stepFlight(s,{...idle,forward:1},.02);
  assert.equal(frame.passage.distance,d);
  assert.ok(!s.deck&&s.onFoot&&inverseGeo(s,c.end).metres<4);
  assert.equal(s.altitude,surfaceHeight(s.lat,s.lon));
  assert.deepEqual(s.ship,ship);
  assert.ok(isPlanetFlight(s));
});

test('Reversing under the street actually returns to the departure entrance',t=>{
  const {s}=start(t,'walk'),origin={...s};
  for(let i=0;i<5;i++)stepFlight(s,{...idle,forward:1},1);
  assert.match(flightInfo(s).prompt,/sortie/);
  flightAction(s,'interact');
  assert.equal(s.deck,'tunnel');
  flightAction(s,'turn');
  assert.match(flightInfo(s).prompt,/entrée/);
  for(let i=0;i<6&&s.deck;i++)stepFlight(s,{...idle,forward:1},1);
  assert.equal(s.deck,undefined);
  assert.ok(inverseGeo(s,origin).metres<5);
});

test('Open-ended road, sidewalk and rail linings are finite, indexed and grade-aligned',t=>{
  const {s}=start(t),c=underground(s).crossing;
  for(const kind of ['road','walk','rail','tram','metro']){
    const {geometry,rail,walk}=lining({...c,path:{...c.path,kind}});
    assert.equal(walk,kind==='walk');
    assert.equal(rail,!walk&&kind!=='road');
    assert.ok(geometry.index.count>1400);
    for(const a of Object.values(geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    const {position,way}=geometry.attributes;
    for(let i=0;i<position.count;i+=21){
      const y=position.getY(i)-way.getY(i);
      assert.ok(Math.abs(y-passageLevel(c,way.getZ(i)))<.02);
    }
    geometry.dispose();
  }
});

test('A matching route resumes underground. Missing tiles or tampered distances keep the legal street checkpoint',t=>{
  const local=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  t.after(()=>{if(local)Object.defineProperty(globalThis,'localStorage',local);else delete globalThis.localStorage;});
  const {s,pages}=start(t);
  for(let i=0;i<10;i++)stepFlight(s,{...idle,forward:1},1);
  const checkpoint=stableState(s);
  assert.ok(!checkpoint.deck&&isPlanetFlight(checkpoint));
  assert.ok(saveFlight(s));
  const saved=data.get(FLIGHT_KEY);
  const resumed=restoreFlight();
  assert.ok(resumed.deck==='tunnel'&&inverseGeo(resumed,s).metres<.01);
  assert.ok(isPlanetFlight(resumed));
  const alternate=JSON.parse(saved);
  alternate.passage.d=-90;
  data.set(FLIGHT_KEY,JSON.stringify(alternate));
  assert.deepEqual(restoreFlight(),checkpoint);
  data.set(FLIGHT_KEY,saved);
  streamedRegions.delete(pages[1].id);noteTile(pages[1],-1);
  assert.deepEqual(restoreFlight(),checkpoint);
  assert.ok(!/Entrer/.test(flightInfo(checkpoint).prompt));
});
