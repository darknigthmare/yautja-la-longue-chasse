import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import atlas from '../app/game/spee/data/etopo2022.json' with {type:'json'};
import {createEarthRelief,decodeSector,sectorAt,sectorHeight,sectorBytes} from '../app/game/spee/earthRelief2022.ts';
const {width:w,height:h,rows,columns,halo}=atlas;
const stride=w+2*halo;
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const flight=(lat,lon,extra)=>({lat,lon,agl:80,onFoot:false,landing:false,...extra});
const tile=async(id,signal=new AbortController().signal)=>{
  const source=atlas.files[id];
  const data=await readFile(new URL('../public/game/spee/'+source.file,import.meta.url));
  assert.equal(data.length,source.size);
  assert.equal(createHash('sha256').update(data).digest('hex'),source.sha256);
  return decodeSector(new Blob([data]),signal);
};

test('NOAA 2022 · the complete 21600 × 10800 surface round-trips metre for metre through the client decoder',async()=>{
  assert.equal(atlas.sourceSha256,'9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e');
  assert.equal(atlas.files.length,columns*rows);
  assert.equal(new Set(atlas.files.map(f=>f.file)).size,216);
  assert.ok(atlas.files.every(f=>f.size>0&&f.size<1800000));
  const hash=createHash('sha256'),extent=new Int16Array(columns*w);
  let samples=0;
  for(let y=0;y<rows;y++){
    const band=[];
    for(let x=0;x<columns;x++)band.push(await tile(y*columns+x));
    for(let j=1;j<=h;j++){
      const left=j*stride;
      for(let x=0;x<columns;x++){
        const a=band[x],b=band[(x+1)%columns];
        if(a[left+w]!==b[left]||a[left+w+1]!==b[left+1])assert.fail('horizontal border '+[x,y,j]);
        extent.set(a.subarray(left+1,left+1+w),x*w);
      }
      hash.update(extent);samples+=extent.length;
    }
  }
  assert.equal(samples,233280000);
  assert.equal(hash.digest('hex'),'c0f67b96854f169e07b25dbb5b49ce409c43c0ee654286dec527910d6840114f');
});

test('native pixel centres and interpolation agree across the date line, four-tile corners and both poles',async()=>{
  const read=async(lat,lon)=>{const p=sectorAt(lat,lon);return sectorHeight(await tile(p.id),p);};
  for(const [lat,lon] of [[11.7,180],[-20.8,-180],[45,20],[0,-40],[-60,60],[15,140]]){
    const v=await read(lat,lon);
    for(const d of [-1,1])assert.ok(Math.abs(v-await read(lat+1e-10*d,lon+1e-10*d))<.00005);
  }
  for(const lon of [-540,-180,0,412,540]){
    assert.equal(await read(90,lon),atlas.poles[0]);
    assert.equal(await read(-90,lon),atlas.poles[1]);
  }
  const p=sectorAt(90-.5/60,-180+.5/60);
  const a=await tile(0);
  assert.ok(Math.abs(sectorHeight(a,p)-a[stride+1])<1e-6);
  assert.ok(Math.abs(await read(52.294,4.76)+4.34)<1);
  assert.ok(Math.abs(await read(31.865,35.45)+227.93)<1);
  assert.ok(Math.abs(await read(-33.46,-70.65)-542.32)<1);
  assert.throws(()=>sectorAt(-96,1),RangeError);
  assert.throws(()=>sectorAt(0,Infinity),RangeError);
});

test('stale completions never replace the pilot’s relief, including while touching down or walking',async()=>{
  const reads=[];
  const data=new Int16Array(sectorBytes/2).fill(-39);
  const world=createEarthRelief((id,signal)=>new Promise(resolve=>reads.push({id,signal,resolve})));
  const start=flight(18,-77),finish=flight(-23,37);
  assert.equal(world.update(start,0),false);
  assert.equal(world.update(start,1),false);
  assert.equal(reads.length,1);
  world.update(finish,5);
  assert.equal(reads[0].signal.aborted,true);
  reads[0].resolve(data);await wait();
  assert.equal(world.status().pending,false);
  reads[1].resolve(data);await wait();
  assert.equal(world.sample(finish.lat,finish.lon),null);
  for(const flags of [{onFoot:true},{landing:true}]){
    assert.equal(world.update({...finish,...flags},6),false);
    assert.equal(world.revision(),0);
  }
  assert.equal(world.update(finish,7),true);
  assert.equal(world.sample(finish.lat,finish.lon).height,-39);
  assert.equal(world.sample(start.lat,start.lon),null);
  assert.equal(world.status().bytes,sectorBytes);
  assert.equal(world.update({...finish,agl:1550001},8),true);
  assert.equal(world.hasData(),false);
  assert.equal(world.revision(),2);
});

test('one read at a time, continuous frontier blending, bounded eviction and backoff after a missing file',async()=>{
  let busy=0,peak=0,fault=true;
  const data=new Int16Array(sectorBytes/2).fill(132);
  const world=createEarthRelief(async()=>{
    busy++;peak=Math.max(busy,peak);await wait();busy--;
    if(fault)throw Error('missing');
    return data;
  });
  const point=flight(-27,-72);
  world.update(point,0);await wait();
  world.update(point,30000);await wait();assert.equal(world.status().reads,1);
  fault=false;
  world.update(point,61000);await wait();
  assert.ok(world.update(point,61001));
  assert.equal(world.sample(-27,-72).weight,1);
  assert.ok(world.sample(-27,-79.9).weight<1);
  for(const [lat,lon] of [[0,0],[0,180],[60,160],[-45,-80],[-15,-180]]){
    for(let j=0;j<6;j++){
      world.update(flight(lat,lon),62000+j);
      await wait();
      assert.ok(world.status().bytes<=world.status().limit);
    }
    assert.equal(world.sample(lat,lon).weight,1);
  }
  assert.ok(world.status().evicted>=10);
  assert.equal(peak,1);
  world.close();
});

test('truncated, oversized or cancelled pages cannot become a terrain',async()=>{
  const c=new AbortController();
  for(const n of [1200,sectorBytes+1]){
    const blob=new Blob([deflateSync(Buffer.alloc(n))]);
    await assert.rejects(decodeSector(blob,c.signal),/Secteur de relief/);
  }
  c.abort();await assert.rejects(decodeSector(new Blob(),c.signal),{name:'AbortError'});
});
