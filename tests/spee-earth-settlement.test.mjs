import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {createSettlements,dailyActivity,decodeSettlement,settlementBytes} from '../app/game/spee/earthSettlement.ts';
import atlas from '../app/game/spee/data/settlement.json' with {type:'json'};

const root=new URL('../public/game/spee/',import.meta.url);
const sha=data=>createHash('sha256').update(data).digest('hex');
async function load(id,signal){
  const source=atlas.files[id];
  const bytes=await readFile(new URL(source.file,root));
  assert.equal(bytes.length,source.size);
  assert.equal(sha(bytes),source.sha256);
  return decodeSettlement(new Blob([bytes]),signal);
}

test('All urban polygons and global 30 arc-second density bins round-trip through the shipped nibble atlas',async()=>{
  assert.equal(atlas.urbanFeatures,11878);
  assert.equal(atlas.estimatedPopulation,7794624870);
  assert.equal(atlas.files.length,216);
  assert.equal(atlas.files.filter(Boolean).length,137);
  assert.equal(atlas.files.reduce((n,f)=>n+(f?.size??0),0),13203211);
  const hash=createHash('sha256'),empty=new Uint8Array(settlementBytes);
  const histogram=Array(16).fill(0);
  for(const [id,file] of atlas.files.entries()){
    if(!file){hash.update(empty);histogram[0]+=2*settlementBytes;continue;}
    const raw=await load(id,new AbortController().signal);
    assert.equal(raw.length,settlementBytes);
    hash.update(raw);
    for(let i=0;i<raw.length;i++){
      histogram[raw[i]&15]++;histogram[raw[i]>>4]++;
    }
  }
  assert.deepEqual(histogram,atlas.bins);
  assert.equal(histogram.reduce((a,b)=>a+b),43200*21600);
  assert.equal(hash.digest('hex'),'30d4979eab592300067d55999f7ab0eebc1a22eb6c56600c77702740dafb86c6');
});

test('The independent urban extent flag never promotes the estimated count of a cell',async()=>{
  const stream=createSettlements(load);
  for(const [lat,lon,rank,urban] of [[48.8615,2.3338,6,true],[30.0346,31.262969,7,true],[6.46405,3.39065,7,false],
    [24.3,9.5,1,false],[35.689,139.695,7,true],[-33.873,151.206,6,true],[-23.55,-46.64,7,true]]){
    const p={lat,lon,agl:80,onFoot:false,landing:false};
    for(let i=0;i<1000;i++){
      stream.update(p);
      if(!stream.status().loading)break;
      await new Promise(r=>setTimeout(r,5));
    }
    const a=stream.at(lat,lon);
    assert.deepEqual(a,{rank,urban});
    assert.deepEqual(stream.at(lat,lon-360),a);
    assert.equal(stream.status().errors,0);
    assert.ok(stream.status().bytes<=4*settlementBytes);
  }
  assert.ok(stream.status().evicted>0);
  stream.close();
  assert.equal(stream.at(48.8615,2.3338),undefined);
  await assert.rejects(decodeSettlement(new Blob([deflateSync(Uint8Array.of(0,1,2))]),new AbortController().signal));
});

test('Street traffic peaks at local commuter time, with fewer walkers at night and in rural cells',()=>{
  const friday=Date.UTC(2026,2,20,8)/86400000+2440587.5;
  const dense={urban:true,rank:7};
  const morning=dailyActivity(dense,0,friday);
  assert.equal(morning.weekend,false);
  assert.ok(Math.abs(morning.hour-8)<.001);
  assert.ok(dailyActivity(dense,0,friday+1).weekend);
  assert.ok(morning.driving>dailyActivity(dense,0,friday+1).driving);
  const night=dailyActivity(dense,-120,friday);
  assert.ok(night.walking<morning.walking&&night.driving<morning.driving);
  assert.ok(morning.walking>dailyActivity({urban:false,rank:1},0,friday).walking*5);
  for(let i=-48;i<48;i++){
    const a=dailyActivity(dense,150,friday+i/24);
    assert.ok(a.driving>=0&&a.driving<=1&&a.walking>=0&&a.walking<=1);
  }
});
