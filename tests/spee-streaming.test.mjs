import test from 'node:test';
import assert from 'node:assert/strict';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';
import {createGlobeStream,globeDetailStatus} from '../app/game/spee/globeDetail.ts';
import {StreetStream,planetStreets} from '../app/game/spee/planetStreets.ts';
import {planetDemStatus} from '../app/game/spee/planetDEM.ts';
import {startEarthSources,chooseSatellite,chooseStreets,chooseRelief,leaveEarthFlight} from '../app/game/spee/earthSources.ts';
import {readVectorTile,streamVectorTile} from '../app/game/spee/planetVector.ts';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
function override(t,name,value){
  const before=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>{if(before)Object.defineProperty(globalThis,name,before);else delete globalThis[name];});
}

test('map preferences default to every provider, survive restart independently, and need no storage',t=>{
  const data=new Map();
  override(t,'localStorage',{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
  const modes=()=>[globeDetailStatus().mode,planetStreets.status().mode,planetDemStatus().online?'world':'off'];
  const start=()=>{startEarthSources(false);return modes();};
  assert.deepEqual(start(),['world','world','world']);
  assert.equal(planetStreets.metrics.requested,0);
  chooseSatellite(false);
  assert.deepEqual(start(),['off','world','world']);
  chooseStreets(null);
  assert.deepEqual(start(),['off','off','world']);
  chooseSatellite(true);
  chooseRelief(false);
  assert.deepEqual(start(),['world','off','off']);
  leaveEarthFlight();
  assert.deepEqual(modes(),['world','off','off'],'leaving the Earth forgets no refusal');
  assert.deepEqual([...data.keys()],['spee.maps.v2']);
  // An older choice knew two providers: both answers are kept.
  data.clear();data.set('spee.maps.v1','1');
  assert.deepEqual(start(),['world','off','world']);
  data.clear();data.set('spee.maps.v2','-1');
  assert.deepEqual(start(),['world','world','world']);
  override(t,'localStorage',{getItem(){throw Error();},setItem(){throw Error();}});
  assert.deepEqual(start(),['world','world','world']);
  chooseSatellite(false);chooseStreets(null);chooseRelief(false);
  assert.deepEqual(modes(),['off','off','off']);
});

test('satellite and street requests share slots, separate retries and respect pause, slow networks and loss of signal',t=>{
  const nav={connection:{},onLine:true};
  override(t,'navigator',nav);
  const b=new EarthBudget(),a=b.take('photo',0),c=b.take('streets',0);
  assert.equal(b.take('photo',90),undefined);
  const d=b.take('photo',100);
  assert.equal(b.take('streets',400),undefined);
  a('cancelled',420);a('ok',420);
  assert.equal(b.metrics.active,2);
  nav.connection.saveData=true;
  assert.equal(b.take('streets',460),undefined);
  c('ok',460);d('ok',460);
  for(const time of [600,1100,1600])b.take('photo',time)('failed',time);
  assert.equal(b.take('photo',11599),undefined);
  b.take('streets',1700)('ok',1800);
  b.take('photo',11600)('ok',11600);
  nav.onLine=false;
  assert.equal(b.take('photo',12000),undefined);
  nav.onLine=true;
  b.pause(true);
  assert.equal(b.take('photo',15000),undefined);
  b.pause(false);
  override(t,'document',{hidden:true});
  assert.equal(b.take('streets',15000),undefined);
  assert.deepEqual(b.metrics,{active:0,peak:3,limit:2,offline:false});
});

test('a remote selection warms exactly one photo in private, then reuses it and fades it in',async t=>{
  let time=0,closed=0;
  const calls=[],b=new EarthBudget();
  const g=createGlobeStream(async url=>{
    calls.push(url);
    return {width:256,height:256,close(){closed++;}};
  },()=>time,undefined,b);
  override(t,'document',{createElement:()=>({getContext:()=>({clearRect(){},drawImage(){}})})});
  g.toggle(true);
  const orbit=()=>g.update(47,1,8000000);
  orbit();
  g.prewarm(48,2);orbit();
  time=440;orbit();
  assert.equal(calls.length,0);
  time=500;orbit();await tick();
  time=1500;orbit();
  assert.equal(calls.length,1);
  assert.equal(g.status().cached,1);
  assert.equal(g.uniforms.satelliteFrame.value.w,0);
  const approach=()=>g.update(48,2,500);
  approach();time=2000;approach();await tick();
  time=2150;approach();
  assert.ok(g.status().loaded>=1);
  assert.ok(g.uniforms.satelliteBlend.value.elements.some(v=>v<1));
  assert.equal(calls.filter(s=>s===calls[0]).length,1);
  assert.equal(g.status().preloading,false);
  g.toggle(false);await tick();
  assert.equal(closed,calls.length);
  assert.equal(b.metrics.active,0);
  assert.equal(g.status().cached,0);
});

test('street prefetch in orbit waits for a stable destination and expands in stages on descent',async t=>{
  const req=[],budget=new EarthBudget(),stream=new StreetStream(budget);
  let now=0;
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    req.push([url,options]);
    return url.endsWith('/planet')?Response.json({tiles:['https://tiles.openfreemap.org/planet/fixture/{z}/{x}/{y}.pbf']}):new Response(new Uint8Array());
  });
  const f={lat:45,lon:1,agl:90000,speed:0,auto:false};
  const frame=async()=>{stream.update(f);await tick();now+=500;};
  stream.select('world');t.after(()=>stream.close());
  await frame();await frame();
  assert.equal(req.length,0);
  f.auto=true;f.target={lat:48,lon:2};
  await frame();
  assert.equal(req.length,0);
  await frame();await frame();
  assert.equal(req.length,2);
  assert.equal(stream.status().loaded,1);
  f.agl=15000;
  for(let i=0;i<6;i++)await frame();
  assert.equal(stream.status().loaded,3);
  f.agl=4000;
  for(let i=0;i<10;i++)await frame();
  assert.equal(stream.status().loaded,9);
  assert.equal(req.length,10);
  assert.ok(req.every(([,o])=>o.credentials==='omit'&&o.referrerPolicy==='no-referrer'));
  assert.equal(budget.metrics.active,0);
});

test('incremental MVT decoding produces the same survey and honours abort at the next slice',async()=>{
  const tile={x:8801,y:5371,z:14},payload=Uint8Array.from({length:8192},(_,i)=>i%2?1:8);
  let pauses=0,now=0;
  const clock=()=>now+=2,abort=new AbortController();
  const survey=await streamVectorTile(tile,payload,abort.signal,async()=>{pauses++;},clock);
  assert.deepEqual(survey,readVectorTile(tile,payload));
  assert.ok(pauses>1);
  await assert.rejects(streamVectorTile(tile,payload,abort.signal,async()=>abort.abort(),clock),{name:'AbortError'});
});
