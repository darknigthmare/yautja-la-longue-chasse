import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {createMarble,earthDayMap,marbleWindow} from '../app/game/spee/blueMarble.ts';

test('NASA day map covers both hemispheres and every 15 degree crop exactly once',async()=>{
  const base=new URL('../public/game/spee/earth/',import.meta.url);
  const index=JSON.parse(await readFile(new URL('may/index.json',base),'utf8'));
  assert.equal(earthDayMap(4096),'blue-marble-200405.jpg');
  assert.equal(earthDayMap(8192),'may/earth.jpg');
  const expected=new Map([['may/earth.jpg',[-180,-90,180,90]]]);
  for(let y=0;y<6;y++)for(let x=0;x<6;x++)
    expected.set('may/'+x+'-'+y+'.jpg',[-180+60*x,60-y*30,-120+60*x,90-y*30]);
  for(const {file,sha256,bbox} of index.files){
    assert.deepEqual(bbox,expected.get(file));
    assert.ok(expected.delete(file));
    const data=await readFile(new URL(file,base));
    assert.equal(createHash('sha256').update(data).digest('hex'),sha256);
    const {width,height,format}=await sharp(data).metadata();
    assert.equal(format,'jpeg');
    assert.deepEqual([width,height],file.endsWith('earth.jpg')?[5400,2700]:[3600,1800]);
  }
  assert.equal(expected.size,0);
  const seen=new Set();
  for(let lat=-75;lat<=75;lat+=30)for(let lon=-165;lon<=165;lon+=30){
    const patch=marbleWindow(lat,lon);
    for(const {name,u,v,dx,dy} of patch.parts){
      const x=(lon+165)/15+dx,y=(75-lat)/15+dy;
      assert.deepEqual([name,u,v],['may/'+Math.floor(x/4)+'-'+Math.floor(y/2)+'.jpg',x%4,y%2]);
      seen.add(name+':'+u+':'+v);
    }
  }
  assert.equal(seen.size,288);
  assert.deepEqual(marbleWindow(0,-180),marbleWindow(0,180));
  assert.equal(marbleWindow(90,179.9).north,0);
  assert.equal(marbleWindow(-90,-179.9).north,10);
});

test('Rapid travel, a failed sheet and a retry publish complete windows only',async t=>{
  const original=globalThis.document;
  const draws=[];
  globalThis.document={createElement:()=>({getContext:()=>({drawImage:(...args)=>draws.push(args)})})};
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  let now=0,resolve,closed=0,open=0,fail=false;
  const read=async()=>{
    assert.equal(open,0);
    if(fail)throw Error('offline');
    open++;
    if(!resolve)await new Promise(r=>{resolve=r;});
    return {width:3600,height:1800,close(){open--;closed++;}};
  };
  const loader=createMarble(read,()=>now);
  const move=(lon,ms=0,width=500000,gpu=4096)=>{now+=ms;loader.update(0,lon,width,gpu);};
  const flush=()=>new Promise(r=>setImmediate(r));
  move(0,0,500000,1024);move(0,200,500000,1024);
  assert.equal(loader.status().wanted,'');
  move(0);move(0,121);
  assert.equal(loader.status().loading,true);
  move(180);resolve();await flush();
  assert.equal(closed,1);
  assert.equal(draws.length,0);
  move(-180,121);await flush();
  move(179.99,250);
  assert.equal(loader.status().revision,1);
  assert.equal(loader.uniforms.marbleFrame.value.w,1);
  assert.equal(draws.length,4);
  const texture=loader.uniforms.marbleMap.value,old=texture.image;
  fail=true;move(40);move(40,130);await flush();
  assert.equal(loader.status().failures,1);
  assert.equal(texture.image,old);
  fail=false;move(40,150);await flush();
  assert.equal(loader.status().revision,1);
  move(40,30001);await flush();
  assert.equal(loader.status().revision,2);
  assert.notEqual(texture.image,old);
  assert.equal(open,0);
  move(40,0,5200000);
  assert.equal(loader.uniforms.marbleMap.value,null);
  assert.equal(loader.status().ready,false);
});
