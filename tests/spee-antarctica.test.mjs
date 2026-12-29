import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {setImmediate as tick} from 'node:timers/promises';
import atlas from '../app/game/spee/data/antarctica.json' with {type:'json'};
import {polarPage,decodePolarPage,maxPolarBytes,createPolarLookup,polarGrid} from '../app/game/spee/antarcticGrid.ts';
import {createAntarctica,antarctica,iceKind,scar} from '../app/game/spee/antarctic.ts';
import {polarRaster} from '../app/game/spee/antarcticRaster.ts';
import {PolarSheet} from '../app/game/spee/antarcticMask.ts';
import {newFlight,isPlanetFlight,convertSurveyFlight,restoreFlight,FLIGHT_KEY,landingPad,excavateEarth} from '../app/game/spee/planetFlight.ts';
import {withEarlierCoast,withoutPlanetDEM} from '../app/game/spee/planetDEM.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';

const near=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
const bytes=f=>readFileSync(new URL('../public/game/spee/'+f.file,import.meta.url));
const file=id=>atlas.fine.pages[id];
const page=id=>polarPage(inflateSync(bytes(file(id))));
const ice=createAntarctica(async id=>page(id));
const position=(lat,lon)=>({lat,lon,agl:2500,onFoot:false,landing:false});
async function ready(source,lat,lon){
  for(let i=0;i<20;i++){
    source.update(position(lat,lon));
    const s=source.status();
    assert.ok(s.tiles<=4&&s.bytes<=4*maxPolarBytes);
    if(!s.loading&&!s.pending)return;
    await tick();
  }
  assert.fail('chargement inachevé');
}

test('SCAR 7.13 · archives et contrôles sur tous les secteurs de côte',()=>{
  assert.equal(atlas.crs,3031);
  assert.equal(scar.edition,'7.13');
  assert.match(scar.title,/SCAR Antarctic Digital Database, 2026/);
  assert.equal(atlas.heights.posts,125867);
  assert.deepEqual(atlas.fine.counts,{land:17257,'ice shelf':331,'ice tongue':37,rumple:64});
  for(const [tier,count] of [[atlas.fine,868],[atlas.coarse,864]]){
    assert.equal(Object.keys(tier.pages).length,count);
    assert.equal(atob(tier.defaults).length,96*96);
    let entries=0,total=0;
    for(const [k,f] of Object.entries(tier.pages)){
      let raw;
      if(typeof f==='string')raw=Buffer.from(f,'base64');
      else{
        const data=bytes(f);
        assert.equal(data.length,f.size);
        assert.equal(createHash('sha256').update(data).digest('hex'),f.sha256);
        total+=f.size;
        raw=inflateSync(data);
        assert.equal(raw.length,f.raw);
      }
      const p=polarPage(raw);
      assert.equal(p.reference.length,1024);
      assert.equal(p.offsets[0],0);
      assert.equal(p.offsets[1024],p.kind.length);
      assert.ok(p.byteLength<=maxPolarBytes&&Number(k)<96*96);
      assert.ok(p.reference.every(v=>v<9&&!(v&(v-1))));
      entries+=p.kind.length;
    }
    assert.equal(entries,tier.entries);
    if(total)assert.equal(total,37808574);
  }
});

test('EPSG:3031 · points de contrôle PROJ, vrai Sud et passage du méridien',()=>{
  for(const [lat,lon,x,y] of [
    [-77.855,166.668,305385.53012691974,-1288656.5076589345],
    [-80.22,179.997,55.76872381202768,-1065104.1667847615],
    [-60.123456,-172.987654,-405169.55663241685,-3293973.2324076756],
    [-88.2314,41.90332,128350.58028085464,143032.38496318742],
    [-65,-64,-2479325.1312259925,1209247.6641492476],[-90,75,0,0],
  ]){
    const p=polarGrid(lat,lon);
    near(p.x,x,.00001);near(p.y,y,.00001);
  }
  near(polarGrid(-71,123).scale,1,1e-10);
  near(ice.sample(-80.22,-180).elevation,ice.sample(-80.22,180).elevation,1e-9);
  for(const x of [-235,-180,0,180,387])assert.equal(ice.sample(-90,x).code,1);
  assert.equal(ice.sample(-60,0),undefined);
  assert.equal(ice.sample(-91,0),undefined);
  assert.equal(ice.sample(-80,NaN),undefined);
  assert.equal(ice.sample(-60.1,2).code,0);
});

test('Les plateformes, langues et rides portent la charge, la pleine mer demeure navigable',async()=>{
  for(const [lat,lon,k,h] of [
    [-80.22,179.997,2,46.153],[-82,-166,2,52.168],[-80,-55,2,87.424],
    [-79.80658625,-66.30181866,8,100.051],[-74.95576965,163.04148591,4,26.738],
    [-70.5,35,1],[-77.8,-166,0],[-60.1,7.44,0],
  ]){
    const old=ice.sample(lat,lon,false);
    assert.equal(old.code,k);
    await ready(ice,lat,lon);
    const p=ice.sample(lat,lon);
    assert.equal(p.code,k);
    const ground=withoutPlanetDEM(()=>surfacePoint(lat,lon));
    assert.equal(ground.wet,!k);
    assert.equal(ground.polar,k);
    assert.ok(iceKind(k));
    if(k>1){
      near(ground.height,h);near(p.elevation,h);
      assert.equal(ground.iceFallback,true);
    }else assert.equal(p.elevation,undefined);
  }
  const f=newFlight({lat:-80.22,lon:179.997},2461119,90);
  assert.equal(landingPad(f).block,null);
  assert.match(excavateEarth(f),/protégée/);
  assert.equal(isPlanetFlight(f),true);
});

test('Les deux rives de Ross, McMurdo et les îlots de Terre Adélie se séparent au mètre',async()=>{
  for(const [y,x,k,shore] of [
    [-77.7232,179.997,2,22.0944],[-77.7228,179.997,0,-22.48135],
    [-77.855,166.668,0,-76.49968],[-66.9555,143,1,25.28584],[-66.9584,143,1,2.02732],
  ]){
    await ready(ice,y,x);
    const p=ice.sample(y,x);
    assert.ok(p.fine);
    assert.equal(p.code,k);
    near(p.shore,shore,.001);
  }
  assert.equal(ice.sample(-66.9584,143,false).code,0);
  assert.ok(ice.status().evicted>0);
  ice.close();
  assert.equal(ice.status().tiles+ice.status().cells+ice.status().profileRows,0);
});

test('Les arêtes partagées changent le type de surface sans inventer de plage',()=>{
  const edge=(x,mask,count=1)=>({
    reference:new Uint8Array([1]),offsets:new Uint32Array([0,count]),
    x:new Int16Array(count).fill(x),y:new Int16Array(count).fill(-10000),
    u:new Int16Array(count),v:new Int16Array(count).fill(20000),kind:new Uint8Array(count).fill(mask),
  });
  const reader=createPolarLookup(),out={code:0,shore:0,fine:false};
  for(const n of [1,55]){
    for(const delta of [-100,100]){
      reader.query(edge(500,3,n),n,0,500+delta,-200,1,out);
      assert.equal(out.code,delta<0?1:2);
      assert.equal(out.shore,6000);
      reader.query(edge(500,1,n),n+100,0,500+delta,-200,1,out);
      assert.equal(out.code,delta<0?1:0);
      assert.equal(out.shore,-delta/10);
    }
  }
  assert.ok(reader.status().cells>0);
  reader.clear();
  assert.equal(reader.status().links,0);
});

test('Les pages décodées attendent le vol libre et les lectures périmées sont abandonnées',async()=>{
  const requests=[];
  const source=createAntarctica((id,signal)=>new Promise(resolve=>requests.push({id,signal,resolve})));
  const p=position(-66.9584,143);
  assert.equal(source.sample(p.lat,p.lon).code,0);
  assert.equal(source.update(p),false);
  assert.equal(requests.length,1);
  const a=requests[0];
  a.resolve(page(a.id));await tick();
  assert.equal(source.status().pending,true);
  for(const flag of ['landing','onFoot']){
    assert.equal(source.update({...p,[flag]:true}),false);
    assert.equal(source.status().tiles,0);
    assert.equal(source.sample(p.lat,p.lon).code,0);
  }
  assert.equal(source.update(p),true);
  assert.equal(source.sample(p.lat,p.lon).code,1);
  const next=requests.at(-1);
  assert.equal(source.update(position(40,0)),true);
  assert.equal(next.signal.aborted,true);
  next.resolve(page(next.id));await tick();
  assert.equal(source.status().tiles,0);
  assert.equal(source.status().pending,false);
  assert.equal(source.status().loading,false);
  assert.equal(source.revision(),2);
});

test('Décompression bornée, tailles, en-têtes et lectures annulées',async()=>{
  const f=file(6440),blob=new Blob([bytes(f)]),controller=new AbortController();
  const p=await decodePolarPage(blob,f.raw,controller.signal);
  assert.equal(p.kind.length,330174);
  await assert.rejects(decodePolarPage(blob,maxPolarBytes,controller.signal));
  await assert.rejects(decodePolarPage(blob,57,controller.signal));
  controller.abort();
  await assert.rejects(decodePolarPage(blob,f.raw,controller.signal),{name:'AbortError'});
  for(const a of [[],[0,0,0,0,0,0],[1,0,240,63,1,0],[1,0,0,0,0,0],
    [2,0,240,63,0,0,0,0,0,0]])assert.throws(()=>polarPage(new Uint8Array(a)));
  const one=Uint8Array.of(0,1,0,241,63,0,0);
  assert.ok(polarPage(one.subarray(1)).reference.every(v=>v===1));
});

test('Le masque progressif suit la physique aux deux méridiens, dans les criques et près du pôle',async()=>{
  for(const [lat,lon,span,h] of [
    [-77.7232,179.997,.5,.106],[-77.855,166.668,.25,.053],[-65.25,-62.2,1,.42],
    [-66.9584,143,.063,.026],[-89.99,-180,16],[-65,-90,64],[-60.1,12,16],
  ]){
    const size=97,frame={lat,lon,span,size,latitudeSpan:h};
    await ready(ice,lat,lon);
    const detail=span<=4;
    const job=polarRaster(frame,ice.window(frame,detail));
    assert.equal(job.draw(1),false);
    let steps=0;
    while(!job.draw(3))assert.ok(steps++<32);
    const {buffer,first}=job.image;
    for(let i=0;i<buffer.length;i+=4){
      const latAt=lat+(.5-(first+Math.floor(i/4/size)+.5)/size)*(h??span);
      const lonAt=lon+((i/4%size+.5)/size-.5)*span;
      const p=ice.sample(latAt,lonAt,detail);
      assert.ok(p);
      assert.equal(buffer[i]===255,!!p.code);
      assert.equal(buffer[i+1]===255,p.code===1);
      assert.equal(buffer[i+3],255);
      if(h)assert.equal(buffer[i+2]>=128,!!p.code);
    }
  }
  assert.equal(polarRaster({lat:60,lon:90,size:64,span:1},null),undefined);
});

test('La reprise sur une ancienne mer conserve le dégagement à basse altitude et la cote MSL en orbite',()=>{
  const place={lat:-80.22,lon:179.997};
  const real=surfacePoint(place.lat,place.lon).height;
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try{
    for(const h of [120,600]){
      const old=withEarlierCoast(()=>newFlight(place,2461119,h));
      const original=structuredClone(old);
      assert.equal(old.agl,h);
      assert.equal(isPlanetFlight(old),false);
      const restored=convertSurveyFlight(old);
      assert.ok(isPlanetFlight(restored));
      assert.deepEqual(old,original);
      near(restored.agl,h>500?h-real:h);
      near(restored.altitude,h>500?h:h+real);
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
        getItem:key=>key===FLIGHT_KEY?JSON.stringify({version:2,state:old}):null,
      }});
      assert.deepEqual(restoreFlight(),restored);
      old.altitude+=80;
      assert.equal(convertSurveyFlight(old),undefined);
      assert.equal(restoreFlight(),undefined);
    }
    assert.throws(()=>withEarlierCoast(()=>{throw Error('interruption');}));
    assert.equal(surfacePoint(place.lat,place.lon).height,real);
  }finally{
    if(before)Object.defineProperty(globalThis,'localStorage',before);
    else delete globalThis.localStorage;
  }
});

test('Le peintre élimine les vues dépassées et sait terminer sans traitement en arrière-plan',()=>{
  const canvas=Object.getOwnPropertyDescriptor(globalThis,'document');
  const image=Object.getOwnPropertyDescriptor(globalThis,'ImageData');
  const posted=[],shown=[];
  const worker={postMessage:job=>posted.push(job),terminate(){this.closed=true;}};
  const painter=new PolarSheet(()=>worker);
  const target={canvas:{width:96},putImageData:img=>shown.push(img.data),drawImage(){}};
  function reply(job){
    const raster=polarRaster(job.frame,job.data);
    raster.draw(Infinity);
    worker.onmessage({data:{id:job.id,image:raster.image}});
  }
  try{
    Object.defineProperty(globalThis,'document',{configurable:true,value:{
      createElement:()=>({getContext:()=>({putImageData(){}})}),
    }});
    Object.defineProperty(globalThis,'ImageData',{configurable:true,value:class {
      constructor(data){this.data=data;}
    }});
    painter.start(target,-65.25,-62.2,.25,.11);
    assert.equal(painter.update(),false);
    assert.equal(posted.length,1);
    painter.start(target,-77.855,166.668,.25,.06);
    painter.start(target,-80.22,179.997,.25,.05);
    assert.equal(painter.update(),false);
    assert.equal(posted.length,1);
    reply(posted[0]);
    assert.equal(painter.update(),false);
    assert.equal(shown.length,0);
    assert.equal(posted.length,2);
    assert.equal(posted[1].frame.lon,179.997);
    reply(posted[1]);
    assert.equal(painter.update(),true);
    assert.equal(painter.pending,false);
    assert.deepEqual([...shown[0].subarray(0,4)],[255,0,255,255]);
    painter.start(target,-77.8,-166,.25,.06);
    painter.update();
    worker.onerror({preventDefault(){}});
    assert.equal(worker.closed,true);
    for(let i=0;i<80&&painter.pending;i++)painter.update();
    assert.equal(shown.length,2);
    assert.deepEqual([...shown[1].subarray(0,4)],[0,0,0,255]);
    painter.start(target,12,16,1);
    reply(posted[2]);
    assert.equal(painter.update(),false);
    assert.equal(painter.pending,false);
  }finally{
    painter.cancel();antarctica.close();
    if(canvas)Object.defineProperty(globalThis,'document',canvas);
    else delete globalThis.document;
    if(image)Object.defineProperty(globalThis,'ImageData',image);
    else delete globalThis.ImageData;
  }
});
