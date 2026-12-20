import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrarium,decodeTerrarium} from '../app/game/spee/planetTerrarium.ts';

const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
const position=(lat=0,lon=0)=>({lat,lon,agl:12,onFoot:false,landing:false});
const flat=v=>new Float32Array(65536).fill(v);

function run(read) {
  let now=0;
  const time=()=>now;
  const stream=createTerrarium(read,time);
  const advance=ms=>{now+=ms;};
  async function load(p){
    const first=stream.update(p);
    advance(351);
    const second=stream.update(p);
    for(let i=0;i<100&&stream.status().loading;i++)await new Promise(r=>setTimeout(r,1));
    assert.equal(stream.status().loading,false);
    return stream.update(p)||second||first;
  }
  return {stream,advance,load};
}

test('Terrarium channels decode signed heights, fractions, binary water level, no-data and physically invalid values',()=>{
  const rgba=new Uint8ClampedArray(256*256*4);
  rgba.set([128,0,0,255,128,1,128,255,127,255,64,255,0,0,0,255,255,0,0,255,128,1,0,0]);
  assert.deepEqual([...decodeTerrarium(rgba).slice(0,6)],[0,1.5,-.75,-32768,-32768,-32768]);
  assert.throws(()=>decodeTerrarium(new Uint8ClampedArray(24)),RangeError);
});

test('No requests by default, at high altitude, at the poles or during landing. Opt-in blends four tiles at an equatorial corner',async()=>{
  let reads=0,concurrent=0,max=0;
  const {stream,load}=run(async (x,y)=>{
    reads++;max=Math.max(max,++concurrent);
    await Promise.resolve();
    concurrent--;
    return flat(100+(x-2047)*200+(y-2047)*400);
  });
  assert.equal(await load(position()),false);
  assert.equal(reads,0);
  stream.toggle(true);
  for(const p of [{...position(),agl:30001},position(85.1,70),position(-90,-120),
    {...position(),landing:true},{...position(),onFoot:true}]){
    assert.equal(await load(p),false);
  }
  assert.equal(reads,0);
  assert.equal(await load(position()),true);
  assert.equal(max,2);
  assert.equal(reads,4);
  assert.equal(stream.status().tiles,4);
  assert.deepEqual(stream.sample(0,0),{height:400,weight:1,resolutionM:38,source:'Mapzen'});
  near(stream.sample(.02,.02).height,300);
  near(stream.sample(-.02,-.02).height,500);
  near(stream.sample(.02,-.02).height,100);
  near(stream.sample(-.02,.02).height,700);
  assert.equal(stream.sample(20,30),null);
  assert.equal(stream.sample(90,180),null);
  assert.equal(await load(position(.02,.02)),false);
  assert.equal(reads,4);
  assert.equal(stream.revision(),1);
  stream.toggle(false);
  assert.equal(stream.status().cached,0);
  assert.equal(stream.update(position()),true);
  assert.equal(stream.revision(),2);
  assert.equal(stream.sample(.02,.02),null);
});

test('Date line and shared pixels stay continuous. The cache uses twelve tiles at most and never fetches when a scan is superseded',async()=>{
  let reads=0;
  const {stream,load}=run(async(x,y)=>{
    assert.ok(x>=0&&x<4096&&y>=0&&y<4096);
    reads++;
    return flat(x===4095?600:900);
  });
  stream.toggle(true);
  stream.update(position(50,90));
  assert.equal(await load(position(.02,179.9999)),true);
  assert.equal(reads,4);
  near(stream.sample(.02,-180).height,750);
  near(stream.sample(.02,180).height,750);
  near(stream.sample(.02,-180+1e-12).height,750,1e-4);
  assert.equal(await load(position(.02,-179.9999)),false);
  assert.equal(reads,4);
  assert.equal(await load(position(.02,-179.91)),true);
  assert.equal(reads,6);
  for(let i=1;i<=5;i++) {
    await load(position(0,i*20));
    assert.ok(stream.status().cached<=12);
  }
  assert.equal(stream.status().cached,12);
  assert.equal(await load(position(88,0)),true);
  assert.equal(stream.hasData(),false);
});

test('An absent tile fades into the offline surface and respects the retry delay. A cancelled read never activates',async()=>{
  let fail=true,reads=0;
  const {stream,advance,load}=run(async x=>{
    reads++;
    if(x===2047&&fail)throw new Error('test 403');
    return flat(950);
  });
  stream.toggle(true);
  assert.ok(await load(position()));
  assert.equal(stream.status().errors,2);
  assert.equal(stream.sample(0,-.02),null);
  near(stream.sample(0,.01).weight,1);
  assert.ok(stream.sample(0,.001).weight<.06);
  assert.equal(reads,4);
  fail=false;
  await load(position());
  assert.equal(reads,4);
  advance(30000);
  await load(position());
  assert.equal(reads,6);
  assert.equal(stream.status().errors,0);
  near(stream.sample(0,-.02).height,950);

  const other=run(async (x,y,signal)=>{
    await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}));
    return flat(432);
  });
  other.stream.toggle(true);
  other.stream.update(position());
  other.advance(351);
  other.stream.update(position());
  assert.equal(other.stream.status().loading,true);
  other.stream.toggle(false);
  await other.load(position());
  assert.equal(other.stream.hasData(),false);
  assert.equal(other.stream.status().cached,0);
});
