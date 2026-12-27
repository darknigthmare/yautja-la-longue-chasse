import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrarium,decodeTerrarium,indexTerrarium,terrariumAt} from '../app/game/spee/planetTerrarium.ts';

const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
const position=(lat=0,lon=0)=>({lat,lon,agl:110000,onFoot:false,landing:false});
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
    return flat(100+(x-255)*200+(y-255)*400);
  });
  assert.equal(await load(position()),false);
  assert.equal(reads,0);
  stream.toggle(true);
  for(const p of [{...position(),agl:110001},position(85.1,70),position(-90,-120),
    {...position(),landing:true},{...position(),onFoot:true}]){
    assert.equal(await load(p),false);
  }
  assert.equal(reads,0);
  assert.equal(await load(position()),true);
  assert.equal(max,2);
  assert.equal(reads,4);
  assert.equal(stream.status().tiles,4);
  assert.deepEqual(stream.sample(0,0),{height:400,weight:1,resolutionM:306,source:'Mapzen'});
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
    assert.ok(x>=0&&x<512&&y>=0&&y<512);
    reads++;
    return flat(x===511?600:900);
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
  assert.equal(await load(position(.02,-179.29)),true);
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
    if(x===255&&fail)throw new Error('test 403');
    return flat(950);
  });
  stream.toggle(true);
  assert.ok(await load(position()));
  assert.equal(stream.status().errors,2);
  assert.equal(stream.sample(0,-.02),null);
  near(stream.sample(0,.08).weight,1);
  assert.ok(stream.sample(0,.008).weight<.06);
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

test('A descent commits three scales without losing the wider survey or exceeding the cache budget',async t=>{
  const reads=[];
  const {stream,load}=run(async(x,y,signal,z)=>{
    assert.ok(!signal.aborted);
    reads.push([z,x,y]);
    return flat(z*100);
  });
  const coast=position(),descent={...coast,agl:30000},low={...coast,agl:1200};
  stream.toggle(true);
  await load(coast);
  assert.deepEqual(stream.status().levels,[9]);
  near(stream.sample(0,0).height,900);
  await load(descent);
  assert.deepEqual(stream.status().levels,[9,12]);
  assert.equal(stream.sample(0,0).resolutionM,38);
  near(stream.sample(0,0).height,1200);
  near(stream.sample(0,.2).height,900);
  await load(low);
  const status=stream.status();
  assert.deepEqual(status.levels,[9,12,14]);
  assert.equal(status.tiles,12);
  assert.equal(status.cached,12);
  assert.equal(status.bytes,7077888);
  assert.deepEqual(stream.sample(0,0),{height:1400,weight:1,resolutionM:10,source:'Mapzen'});
  near(stream.sample(0,.025).height,1200);
  near(stream.sample(0,.2).height,900);
  // Exactly half the feather width inside the right edge of z14.
  const half=(256-12.5)*360/2**22;
  near(stream.sample(0,half).height,1300);
  near(stream.sample(0,half).weight,1);
  assert.equal(reads.length,12);
  assert.equal(stream.revision(),3);
  assert.equal(stream.update({...coast,landing:true}),false);
  assert.equal(stream.update({...coast,onFoot:true}),false);
  assert.equal(stream.status().tiles,12);
  assert.equal(stream.update(descent),true);
  assert.equal(stream.sample(0,0).height,1200);
  assert.equal(stream.update(coast),true);
  assert.equal(stream.sample(0,0).height,900);
  await load(descent);
  await load(low);
  assert.equal(reads.length,12);
  t.diagnostic('Three levels · '+status.bytes+' bytes active mosaics + cache · '+reads.length+' PNG reads');
});

test('A direct low-altitude arrival fits two readers total and falls back when fine coverage fails',async()=>{
  let concurrent=0,max=0;
  const {stream,load}=run(async(x,y,signal,z)=>{
    max=Math.max(max,++concurrent);
    await Promise.resolve();
    concurrent--;
    if(z===14)throw Error('offline');
    return flat(z*100);
  });
  const p={...position(),agl:1};
  stream.toggle(true);
  for(let i=0;i<3;i++)await load(p);
  assert.deepEqual(stream.status().levels,[9,12]);
  assert.equal(stream.status().errors,4);
  assert.equal(max,2);
  assert.equal(stream.sample(0,0).height,1200);
  assert.equal(stream.sample(0,.2).height,900);
});

const png=(name,webkitRelativePath='')=>({name,webkitRelativePath,size:32});
test('Terrarium folders use bounded XYZ addresses, reject duplicates and support flat names',()=>{
  const files=[png('7.png','Atlas/4/2/7.png'),png('14-8801-5371.png'),png('notes.txt')];
  const index=indexTerrarium(files);
  assert.deepEqual(index.levels,[4,14]);
  assert.equal(index.files.size,2);
  assert.throws(()=>indexTerrarium([...files,png('4-2-7.png')]),/double/);
  assert.throws(()=>indexTerrarium([png('1-0-2.png')]),/limites/);
  assert.throws(()=>indexTerrarium([png('21-0-0.png')]),/limites/);
  assert.throws(()=>indexTerrarium([{name:'1-0-0.png',size:524289}]),/Taille/);
  assert.throws(()=>indexTerrarium([png('N23E000.hgt')]),/attendues/);
});

test('An offline XYZ pack never fills missing cells from AWS, keeps at most three levels and survives invalid replacements',async()=>{
  const reads=[];
  const {stream,load}=run(async(x,y,signal,z,file)=>{
    assert.equal(file.name,z+'-'+x+'-'+y+'.png');
    reads.push(z);
    return flat(z*100);
  });
  const files=[7,10,13,15].map(z=>png(z+'-'+2**(z-1)+'-'+(2**(z-1)-1)+'.png'));
  const p={...position(.004,.004),agl:100};
  stream.toggle(true);
  stream.select(files);
  for(let i=0;i<3;i++)await load(p);
  assert.deepEqual(stream.status().levels,[10,13,15]);
  assert.deepEqual(reads,[10,13,15]);
  assert.equal(stream.status().online,false);
  assert.equal(stream.status().files,4);
  assert.equal(stream.status().errors,0);
  assert.equal(stream.sample(p.lat,p.lon).source,'Terrarium local');
  assert.equal(stream.sample(p.lat,p.lon).height,1500);
  assert.equal(stream.sample(-.004,-.004),null);
  assert.throws(()=>stream.select([png('invalid.png')]),/attendues/);
  assert.equal(stream.status().files,4);
  assert.equal(stream.sample(p.lat,p.lon).height,1500);
  await load(position(45,90));
  assert.equal(stream.hasData(),false);
  assert.deepEqual(reads,[10,13,15]);
  stream.select(null);
  stream.update(p);
  assert.equal(stream.status().cached,0);
  assert.equal(stream.status().files,0);
});


test('Current file hints use the same XYZ cells as the player location, including the date line',()=>{
  assert.equal(terrariumAt(52.543,13.392,14),'14/8801/5371.png');
  assert.equal(terrariumAt(0,180,12),'12/0/2048.png');
  assert.equal(terrariumAt(0,-180,12),'12/0/2048.png');
  assert.equal(terrariumAt(-86,0,9),null);
  assert.equal(terrariumAt(0,0,25),null);
});

test('Moving the fine window keeps correctly located old pixels until the next complete commit',async()=>{
  const {stream,load,advance}=run(async(x,y,signal,z)=>flat(z===14?x:100));
  const start={...position(),agl:10};
  const move={...start,lon:.015};
  stream.toggle(true);
  for(let i=0;i<3;i++)await load(start);
  near(stream.sample(0,0).height,8191.5);
  assert.equal(stream.update(move),false);
  near(stream.sample(0,0).height,8191.5);
  advance(351);
  stream.update(move);
  await new Promise(resolve=>setTimeout(resolve,1));
  assert.equal(stream.status().pending,true);
  assert.equal(stream.status().bytes,8*1024**2);
  // The walker stands on the same metre in both: the relief may follow the walk.
  assert.equal(stream.update({...move,onFoot:true}),true);
  assert.equal(stream.update(move),false);
  near(stream.sample(0,.015).height,8192);
  near(stream.sample(0,0).height,100);
  assert.equal(stream.status().bytes,6.75*1024**2);
});

test('Relief that would lift or drop the walker waits for the next flight',async()=>{
  let level=100;
  const {stream,load,advance}=run(async()=>flat(level));
  const start={...position(),agl:10},walk={...start,lon:.03,agl:0,onFoot:true};
  // Nothing is measured yet: a first survey never appears underfoot.
  stream.toggle(true);
  assert.equal(stream.update({...start,onFoot:true}),false);
  assert.equal(stream.status().loading,false);
  for(let i=0;i<3;i++)await load(start);
  near(stream.sample(0,.03).height,100);
  level=130;
  stream.update(walk);advance(351);
  for(let i=0;i<4;i++){assert.equal(stream.update(walk),false);await new Promise(resolve=>setTimeout(resolve,1));}
  near(stream.sample(0,.03).height,100);
  assert.equal(stream.update({...walk,onFoot:false}),true);
});

test('Without a network no relief is asked for, and it comes once the line is back',async()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');let asked=0,line=false;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{get onLine(){return line;}}});
  try{
    const {stream,load}=run(async()=>{asked++;return flat(100);}),start={...position(),agl:10};
    stream.toggle(true);
    for(let i=0;i<3;i++)await load(start);
    assert.equal(asked,0);
    line=true;for(let i=0;i<3;i++)await load(start);
    assert.ok(asked>0);near(stream.sample(0,0).height,100);
  }finally{Object.defineProperty(globalThis,'navigator',previous);}
});

test('Local z20 works across the antimeridian with seven-digit x and sub-metre spacing',async()=>{
  const {stream,load}=run(async x=>flat(x===0?102:100));
  const names=[0,1048575].flatMap(x=>[524287,524288].map(y=>png('20-'+x+'-'+y+'.png')));
  const p={...position(0,180),agl:12};
  assert.equal(terrariumAt(0,179.99999,20),'20/1048575/524288.png');
  assert.equal(terrariumAt(0,179.99999,21),null);
  stream.select(names);
  await load({...p,agl:80});
  assert.equal(stream.sample(0,180),null);
  await load(p);
  assert.deepEqual(stream.sample(0,-180),{height:101,weight:1,resolutionM:.15,source:'Terrarium local'});
  assert.equal(stream.isLocal(),true);
  stream.select(null);
  assert.equal(stream.isLocal(),false);
});
