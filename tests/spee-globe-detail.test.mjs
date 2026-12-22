import test from 'node:test';
import assert from 'node:assert/strict';
import {globeWindow,createGlobeStream,isGlobeJPEG} from '../app/game/spee/globeDetail.ts';
import {globeTopography,topographySize} from '../app/game/spee/globeGeography.ts';
import {globeRay,zoomCenter} from '../app/game/spee/globeZoom.ts';
import {planetHeight} from '../app/game/spee/planetRelief.ts';
import {visitRiverSegments} from '../app/game/spee/planetRivers.ts';
import {wrapLongitude} from '../app/game/spee/geo.ts';

test('EOX uses WMTS row/column order, adapts to zoom, wraps at ±180 and leaves the polar caps local',()=>{
  const berlin=globeWindow(52.543,13.392,14581);
  assert.equal(berlin.zoom,12);
  assert.equal(berlin.cells.length,16);
  assert.equal(berlin.cells[0].url,'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/12/1342/2200.jpg');
  assert.equal(globeWindow(52.543,13.392,150).zoom,14);
  assert.equal(globeWindow(52.543,13.392,4000000),null);
  assert.equal(globeWindow(-90,0,5000),null);
  assert.deepEqual(globeWindow(0,-180,7000).cells,globeWindow(0,180,7000).cells);
  assert.deepEqual(new Set(globeWindow(0,180,150).cells.map(t=>t.key.split('/')[2])),new Set(['0','1','16382','16383']));
  assert.ok(globeWindow(85.051,12,100000).cells.every(t=>!t.key.includes('-')));
});

test('JPEG parser rejects non-image payloads and oversized decodes',()=>{
  const f=Uint8Array.from([255,216,255,192,0,8,8,1,0,1,0,3]);
  assert.ok(isGlobeJPEG(f));
  f[7]=30;
  assert.equal(isGlobeJPEG(f),false);
  assert.equal(isGlobeJPEG(new Uint8Array(120)),false);
  assert.equal(isGlobeJPEG(f.slice(0,6)),false);
});

test('The viewer holds one mosaic, two reads and 32 decoded images at most, clearing all on opt-out',async t=>{
  const original=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},clearRect(){}})})};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
  let now=0,active=0,maximum=0,requests=0,closed=0;
  const stream=createGlobeStream(async()=>{
    requests++;maximum=Math.max(maximum,++active);
    await Promise.resolve();
    active--;
    return {width:256,height:256,close(){closed++;}};
  },()=>now);
  async function visit(lon){
    stream.update(52.543,lon,14581);
    now+=345;
    for(let i=0;i<20;i++){
      stream.update(52.543,lon,14581);
      await new Promise(resolve=>setImmediate(resolve));
      if(!stream.status().loading)break;
    }
  }
  await visit(13.392);
  assert.equal(requests,0);
  stream.toggle(true);
  stream.update(42,0,1800);
  await visit(13.392);
  assert.equal(requests,16);
  assert.equal(stream.status().loaded,16);
  assert.equal(maximum,2);
  assert.equal(stream.uniforms.satelliteFrame.value.w,1);
  await visit(13.392+360/4096);
  assert.equal(requests,20);
  await visit(45);await visit(95);
  assert.equal(stream.status().cached,32);
  assert.equal(closed,requests-32);
  stream.toggle(false);
  assert.equal(stream.status().cached,0);
  assert.equal(stream.uniforms.satelliteMap.value,null);
  assert.equal(closed,requests);
});

test('Server refusal is bounded and changing the view cannot publish a stale result',async()=>{
  let now=0,reads=0;
  const service=createGlobeStream(async()=>{reads++;throw Error('offline');},()=>now);
  service.toggle(true);
  for(let i=0;i<30;i++){
    service.update(12.51,-32.21,2000);now+=200;
    await new Promise(r=>setImmediate(r));
  }
  assert.equal(reads,4);
  assert.equal(service.status().errors,4);
  let closed=0;
  const delayed=createGlobeStream(async(url,signal)=>{
    await new Promise(r=>signal.addEventListener('abort',r,{once:true}));
    return {width:256,height:256,close(){closed++;}};
  },()=>now);
  delayed.toggle(true);
  delayed.update(50,-28,600);
  now+=400;delayed.update(50,-28,600);
  delayed.update(-45,-28,600);
  await new Promise(r=>setImmediate(r));
  assert.equal(delayed.status().cached,0);
  assert.equal(delayed.status().revision,0);
  assert.equal(closed,2);
});

test('True global relief and rivers come from the game surveys outside pinned sites',()=>{
  const bytes=new Uint8Array(topographySize**2*4);
  for(const [lat,lon] of [[27.988,86.925],[0,179.985],[24.3,9.5],[-89.1,-160]]){
    const origin=globeTopography(bytes,lat,lon);
    const i=4*(topographySize**2-1)/2;
    const elevation=bytes[i]*256+bytes[i+1]-12000;
    assert.ok(Math.abs(elevation-planetHeight(origin.lat,origin.lon))<1e-6);
  }
  const lines=[];
  visitRiverSegments(31,29,31.7,30.5,(...points)=>lines.push(points));
  assert.ok(lines.length>0&&lines.every(line=>line[4]>0));
});

test('Cursor anchoring solves the WGS84 nadir ray across scales, date line and a moving pinch centre',()=>{
  for(const h of [150,2000,250000,9000000]){
    const anchor=globeRay(42,179.93,h,.22,-.12);
    const next=zoomCenter(42,anchor,h*.6,.21,-.117);
    const hit=globeRay(next.lat,next.lon,h*.6,.21,-.117);
    assert.ok(Math.abs(anchor.lat-hit.lat)<1e-8);
    assert.ok(Math.abs(wrapLongitude(anchor.lon-hit.lon))<1e-8);
  }
  assert.equal(globeRay(0,0,18000000,.5,.5),null);
});
