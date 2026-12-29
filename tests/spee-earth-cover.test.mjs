import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {coverWindow,createCover,classify,decodeWorldCover,landClasses} from '../app/game/spee/worldCover.ts';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';

const f={lat:48.8615,lon:2.3338,agl:80,onFoot:false,landing:false};
const budget=()=>new class extends EarthBudget{get limited(){return false;}};
const field=code=>new Uint8Array(256*256).fill(code);

test('WorldCover selects all four 3° sheets at boundaries, wraps at 180°, and leaves polar caps to the atlas',()=>{
  const window=coverWindow(51,3);
  assert.equal(window.length,9);
  assert.deepEqual(window[0].urls.map(s=>s.split('v200_')[1].slice(0,7)),['N48E000','N48E003','N51E000','N51E003']);
  const paris=coverWindow(f.lat,f.lon)[0];
  assert.equal(paris.x,8298);
  assert.equal(paris.y,5636);
  assert.match(paris.urls[0],/v200_N48E000\/tiles\/WebMercatorQuad\/14\/8298\/5636@1x\.png\?assets=map$/);
  for(const lon of [-540,-180,180,540]){
    const all=coverWindow(0,lon);
    assert.ok(all.some(t=>t.x===16383));
    assert.deepEqual([all[0].x,all[0].y],[0,8192]);
    assert.match(all[0].urls[0],/S03W180/);
  }
  for(const lat of [90,-90,NaN])assert.deepEqual(coverWindow(lat,0),[]);
});

test('The categorical map uses exact codes and alpha, never a colorised preview',async()=>{
  const pixels=new Uint8ClampedArray(4*256*256);
  const codes=Object.keys(landClasses).map(Number);
  codes.forEach((v,i)=>pixels.set([v,v,v,255],4*i));
  pixels.set([40,40,40,0],4*codes.length);
  assert.deepEqual([...classify(pixels).slice(0,codes.length+1)],[...codes,0]);
  pixels[0]=255;
  assert.throws(()=>classify(pixels));
  pixels.set([15,15,15,255],0);
  assert.throws(()=>classify(pixels));
  await assert.rejects(decodeWorldCover(new Uint8Array(32),new AbortController().signal));
});

test('A launch, publication, eviction and pause respect the shared mapping budget and walker clearance',async()=>{
  const slots=budget(),calls=[];
  const data=createCover(async url=>{calls.push(url);return field(url.includes('N48E000')?10:50);},slots);
  data.toggle(true);
  data.update(f,0);
  assert.equal(calls.length,0);
  data.update(f,320);
  assert.equal(slots.metrics.active,1);
  await tick();
  assert.ok(data.status().ready);
  assert.equal(slots.metrics.active,0);
  assert.equal(data.at(f.lat,f.lon),undefined);
  assert.equal(data.update({...f,landing:true},400),false);
  assert.equal(data.update({...f,onFoot:true},410),false);
  assert.equal(data.update(f,600),true);
  assert.equal(data.at(f.lat,f.lon),10);
  let time=600;
  for(let i=0;i<16;i++){
    const p={...f,lat:40,lon:3.333+i*.11};
    data.update(p,time+=900);
    data.update(p,time+=700);
    await tick();
    data.update(p,time+=60);
    assert.equal(data.at(p.lat,p.lon),50);
    assert.ok(data.status().bytes<=9*256*256);
  }
  assert.equal(data.at(f.lat,f.lon),undefined);
  data.toggle(false);
  assert.equal(data.update(f,time+=25),true);
  assert.equal(data.status().tiles,0);
});

test('Fast route changes abort old sheets, handle one missing corner and never install stale classes',async()=>{
  let stale,give;
  const data=createCover(async(url,signal)=>{
    if(!stale){
      stale=signal;
      return new Promise(r=>{give=r;});
    }
    if(url.includes('N48E000'))throw Error('offline');
    return field(95);
  },budget());
  data.toggle(true);
  data.update(f,0);data.update(f,500);
  const next={...f,lat:51,lon:3};
  data.update(next,1300);
  assert.ok(stale.aborted);
  give(field(20));await tick();
  data.update(next,1680);await tick();
  assert.equal(data.update(next,1760),true);
  assert.equal(data.at(51,3),95);
  assert.equal(data.at(f.lat,f.lon),undefined);
  assert.equal(data.status().reads,5);
});

test('Target selection preloads only the destination while in orbit and gives up the page on departure',async()=>{
  const stream=createCover(async()=>field(40),budget());
  stream.toggle(true);
  const pilot={...f,agl:390000,auto:true,target:{lat:52.33,lon:4.7}};
  stream.update(pilot,0);stream.update(pilot,680);
  await tick();
  stream.update(pilot,2500);
  assert.equal(stream.at(52.33,4.7),40);
  assert.equal(stream.status().reads,1);
  assert.equal(stream.update({...pilot,auto:false},3000),true);
  assert.equal(stream.status().bytes,0);
});
