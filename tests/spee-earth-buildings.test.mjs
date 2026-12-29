import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {infill,DistrictBuildings} from '../app/game/spee/earthBuildings.ts';
import {mapRange} from '../app/game/spee/mapCache.ts';
import {archiveEntries,archiveHeader,buildingId,latestRelease,overtureArchive} from '../app/game/spee/overtureArchive.ts';
import {streamVectorTile,readVectorTile} from '../app/game/spee/planetVector.ts';
import {streamedRegions,noteTile} from '../app/game/spee/streamedRegions.ts';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';
import {cityRoof} from '../app/game/spee/planetObstacles.ts';

// Tiny independent MVT 2.1 writer. No network, external fixtures or generated tiles.
const bit=n=>n<128?[n]:[(n&127)|128,...bit(Math.floor(n/128))];
const num=(k,value)=>[...bit(8*k),...bit(value)];
const field=(k,bytes)=>[...bit(8*k+2),...bit(bytes.length),...bytes];
const str=(k,text)=>field(k,new TextEncoder().encode(text));
const zig=n=>n<0?-2*n-1:2*n;
function geometry(type,parts) {
  let x=0,y=0;
  const bytes=[];
  for(const path of parts){
    for(let i=0;i<path.length;i++){
      if(i===0)bytes.push(9);
      if(i===1)bytes.push(...bit(8*(path.length-1)+2));
      const [a,b]=path[i];
      bytes.push(...bit(zig(a-x)),...bit(zig(b-y)));
      x=a;y=b;
    }
    if(type===3)bytes.push(15);
  }
  return bytes;
}
function layer(name,features,keys=[],values=[],extent=4096){
  const body=[...num(15,2),...str(1,name),...num(5,extent)];
  for(const {type,tags=[],parts,raw} of features){
    body.push(...field(2,[...num(3,type),...field(2,tags),...field(4,raw??geometry(type,parts))]));
  }
  for(const key of keys)body.push(...str(3,key));
  for(const value of values)body.push(...field(4,typeof value==='number'?num(4,value):str(1,value)));
  return field(3,body);
}

const point={x:8308,y:5654,z:14,key:'14/8298/5636'};
const signal=new AbortController().signal;
const block=(x,y,n=40,tags=[])=>({type:3,parts:[[[x,y],[x+n,y],[x+n,y+n],[x,y+n]]],tags});
const b=Uint8Array.from(layer('building',[block(1900,1900,56,[0,0]),block(2050,2000,53,[1,1])],
  ['num_floors','is_underground'],[5,1]));

function archive(){
  const raw=gzipSync(b);
  const id=buildingId(point.x,point.y);
  const page=gzipSync(Uint8Array.from([1,...bit(id),1,...bit(raw.length),1]));
  const root=gzipSync(Uint8Array.from([1,...bit(id),0,...bit(page.length),1]));
  const data=Buffer.alloc(16384);
  data.write('PMTiles',0);data[7]=3;
  for(const [i,n] of [[8,127],[16,root.length],[40,16384],[48,page.length],[56,16384+page.length],[64,raw.length]]){
    data.writeBigUInt64LE(BigInt(n),i);
  }
  data.set([1,2,2,1,6,14],96);
  data.set(root,127);
  return Buffer.concat([data,page,raw]);
}
test('An indexed z14 search uses three exact ranges, then reuses both directories',async()=>{
  const base=(4**14-1)/3;
  assert.equal(buildingId(0,0),base);
  assert.equal(buildingId(16383,0),base+4**14-1);
  assert.equal(buildingId(0,16383),base+Math.floor((4**14-1)/3));
  assert.throws(()=>buildingId(-1,4));
  const file=archive(),calls=[];
  const book=overtureArchive(async(url,start,n)=>{
    assert.match(url,/tiles\.overturemaps\.org\/2026-12-16\.0\/buildings\.pmtiles$/);
    assert.ok(n<file.length);calls.push([start,n]);
    return file.subarray(start,start+n);
  },async()=>'2026-12-16.0');
  assert.deepEqual(await book.tile(point.x,point.y,signal),b);
  assert.equal(calls.length,3);
  assert.deepEqual(await book.tile(point.x,point.y,signal),b);
  assert.equal(calls.length,4);
  assert.equal(await book.tile(point.x+1,point.y,signal),undefined);
  assert.equal(calls.length,4);
  assert.equal(book.status().pages,1);
  await assert.rejects(book.tile(point.x,point.y,AbortSignal.abort()),{name:'AbortError'});
  book.clear();assert.equal(book.status().pages,0);
});
test('Catalog hosts, compression, range limits, truncated indices and overlapping ids fail safely',async t=>{
  const stac='https://stac.overturemaps.org/';
  assert.equal(latestRelease({links:['2027-01-21.1','2026-06-14.0','2028-04-04.0?'].map(date=>({rel:'child',href:stac+date+'/catalog.json'}))}),'2027-01-21.1');
  for(const raw of [[4,0],[1,1,1,1,0],[2,11,0,1,1,20,20,1,0],[1,10,1,7,1,55],[1,155,255,255,255,255,255,255,255,255]]){
    assert.throws(()=>archiveEntries(Uint8Array.from(raw)));
  }
  const bytes=archive().subarray(0,16384);
  bytes[98]=0;
  await assert.rejects(archiveHeader(bytes,signal));
  let cancelled=0;
  t.mock.method(globalThis,'fetch',async()=>new Response(new ReadableStream({cancel(){cancelled++;}}),{status:200}));
  await assert.rejects(mapRange('https://tiles.overturemaps.org/test',0,16384,signal));
  assert.equal(cancelled,1);
  await assert.rejects(mapRange('https://tiles.overturemaps.org/test',0,5000000,signal));
  assert.equal(cancelled,1);
});
test('Physical lots retain floors, skip underground blocks and avoid OSM streets, water and duplicates',async()=>{
  const main=readVectorTile(point,Uint8Array.from([
    ...layer('building',[block(211,300)]),
    ...layer('transportation',[{type:2,parts:[[[100,500],[900,500]]],tags:[0,0]}],['class'],['secondary']),
    ...layer('water',[block(400,200,100,[0,0])],['class'],['lake']),
  ]));
  const raw=Uint8Array.from([...b,...layer('building',[block(211,300),block(200,302),block(433,220),block(641,487),block(902,506),block(100,1090),block(100,1090)])]);
  const extra=await streamVectorTile(point,raw,signal,undefined,undefined,false,true);
  assert.equal(extra.buildings.length,8);
  assert.equal(extra.buildings[0].height,15);
  const work=infill(main,extra);
  let result;
  do result=work.next();while(!result.done);
  const lots=result.value.buildings;
  assert.ok(lots.length>=3&&lots.length<=4);
  assert.equal(lots[0],main.buildings[0]);
  assert.ok(lots.slice(1).every(l=>l.id.startsWith('ovt/')));
  assert.equal(lots.filter(l=>l.height===15).length,1);
  assert.equal(main.buildings.length,1);
  for(const building of extra.buildings.slice(1,5))assert.ok(!lots.some(l=>l.ring===building.ring));
});

test('A pending overlay remains uncommitted during a landing, publishes once, and loses ownership on departure',async t=>{
  const budget=new EarthBudget(),pages=readVectorTile(point,new Uint8Array());
  let give;
  const source={tile:()=>new Promise(r=>{give=r;}),status:()=>({pages:1,release:'2026-12-16.0'}),clear(){}};
  const stream=new DistrictBuildings(budget,source);
  streamedRegions.set(point.key,pages);
  t.after(()=>{stream.close();noteTile(streamedRegions.get(point.key),-1);streamedRegions.delete(point.key);});
  assert.equal(stream.update([point],5000,true,true),false);
  assert.ok(stream.status().loading);
  give(b);
  for(let i=0;i<100&&stream.status().loading;i++)await new Promise(r=>setTimeout(r,3));
  assert.equal(streamedRegions.get(point.key).buildings.length,0);
  assert.equal(stream.update([point],6000,false,true),false);
  assert.equal(streamedRegions.get(point.key).buildings.length,0);
  assert.equal(stream.update([point],7000,true,true),true);
  const found=streamedRegions.get(point.key);
  assert.equal(found.buildings.length,1);
  const [a,,c]=found.buildings[0].ring;
  assert.ok(cityRoof((a[1]+c[1])/2,(a[0]+c[0])/2)!==null);
  assert.equal(stream.status().additional,1);
  assert.equal(stream.update([point],8500,true,true),false);
  assert.ok(!stream.status().loading);
  assert.equal(budget.metrics.active,0);
  noteTile(found,-1);
  streamedRegions.set(point.key,structuredClone(pages));
  stream.update([point],10000,true,true);
  assert.ok(stream.status().loading);
  stream.update([],11000,true,true);
  give(b);
  await new Promise(r=>setImmediate(r));
  assert.equal(stream.update([point],12000,true,false),false);
  assert.equal(streamedRegions.get(point.key).buildings.length,0);
  assert.equal(budget.metrics.active,0);
});
