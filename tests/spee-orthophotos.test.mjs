import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {orthophotos,photoSide} from '../app/game/spee/orthophotos.ts';
import {createGlobeStream,globeWindow} from '../app/game/spee/globeDetail.ts';
import {geoToECEF} from '../app/game/spee/geo.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {readVectorTile,vectorCell} from '../app/game/spee/planetVector.ts';
import {StreetStream,streetWindow} from '../app/game/spee/planetStreets.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
const file=(z,x,y)=>new File([],[z,x,y].join('-')+'.png');
const xy=(lat,lon,z)=>[(lon+180)/360*2**z,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*2**(z-1)];
function filesAt(lat,lon,z){
  const [x,y]=xy(lat,lon,z).map(Math.round),n=2**z;
  return Array.from({length:64},(_,i)=>file(z,(x+i%8-4+n)%n,y+(i>>3)-4));
}
function canvas(t){
  const original=globalThis.document,draws=[];
  globalThis.document={createElement:()=>({getContext:()=>({clearRect(){draws.length=0;},drawImage(...args){draws.push(args);}})})};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
  return draws;
}
function stream(t,local){
  const service=createGlobeStream(async()=>{throw Error('Network disabled');},()=>500,local);
  t.after(()=>service.toggle(false));
  return service;
}
async function settle(service,...args){
  for(let i=0;i<100;i++){
    service.update(...args);
    if(!service.status().loading)return service.status();
    await tick();
  }
  assert.fail('Le chargement ne se termine pas');
}

test('Local XYZ index accepts relative folders and rejects duplicates and invalid limits',()=>{
  const entry={name:'0.jpg',webkitRelativePath:'Orthophotos/22/4194303/0.jpg',size:16000};
  const index=orthophotos([entry,file(3,0,0),file(23,0,0)]);
  assert.deepEqual(index.levels,[22,3]);
  assert.equal(index.files.get('22/0/4194303'),entry);
  assert.throws(()=>orthophotos([entry,entry]),/double/);
  assert.throws(()=>orthophotos([{...entry,size:4194305}]),/4 Mio/);
  assert.throws(()=>orthophotos([file(22,4194304,0)]),RangeError);
  const jpeg=Uint8Array.from([255,216,255,194,0,8,8,2,0,2,0,3]);
  assert.equal(photoSide(jpeg),512);
  jpeg[9]=32;assert.equal(photoSide(jpeg),0);
  const png=new Uint8Array(33);
  png.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,1,0,0,0,1,0]);
  assert.equal(photoSide(png),256);
  png[22]=2;assert.equal(photoSide(png),0);
  const webp=new Uint8Array(30);
  webp.set([82,73,70,70,22,0,0,0,87,69,66,80,86,80,56,88,10,0,0,0,0,0,0,0,255,1,0,255,1,0]);
  assert.equal(photoSide(webp),512);
  webp[20]=2;assert.equal(photoSide(webp),0);
});

test('Local 4K mosaic uses two decoders, reuses neighbouring columns and releases every bitmap',async t=>{
  const draws=canvas(t);
  let reads=0,active=0,peak=0,closed=0;
  const service=stream(t,async()=>{
    peak=Math.max(peak,++active);reads++;await tick();active--;
    return {width:512,height:512,close(){closed++;}};
  });
  const a=filesAt(0,180,22),b=filesAt(0,-180+360/2**22,22),c=filesAt(0,0,22);
  service.local([...new Map([...a,...b,...c].map(f=>[f.name,f])).values()]);
  const first=await settle(service,0,180,20);
  assert.equal(first.pixelWidth,4096);assert.equal(first.loaded,64);assert.equal(draws.length,64);
  assert.ok(first.metresPerPixel>.018&&first.metresPerPixel<.019);
  assert.equal(first.online,false);assert.equal(peak,2);assert.equal(reads,64);
  const moved=await settle(service,0,-180+360/2**22,20,2048);
  assert.equal(reads,72);assert.equal(moved.pixelWidth,2048);
  await settle(service,0,0,20);
  assert.equal(service.status().cached,80);
  assert.equal(closed,reads-80);
  await settle(service,90,0,20);
  assert.equal(service.uniforms.satelliteFrame.value.w,0);
  service.toggle(false);
  assert.equal(closed,reads);
  assert.equal(service.uniforms.satelliteMap.value,null);
  assert.equal(service.status().active,false);
});

test('Missing fine tiles are cropped from their cached XYZ ancestor across the dateline',async t=>{
  const draws=canvas(t),images=[];
  const service=stream(t,async f=>{
    const bitmap={name:f.name,width:256,height:256,close(){}};
    images.push(bitmap);return bitmap;
  });
  service.local([file(20,0,524288),file(19,0,262144)]);
  const result=await settle(service,0,-180,180);
  assert.equal(result.loaded,1);
  assert.equal(result.fallback,3);
  assert.equal(images.length,2);
  assert.deepEqual(draws.filter(d=>d[0].name.startsWith('19-')).map(d=>d.slice(1,5)).sort(),
    [[128,0,128,128],[0,128,128,128],[128,128,128,128]].sort());
});

test('An aborted local read cannot publish into another source at the coordinates it just left',async t=>{
  canvas(t);
  let closed=0;
  const service=stream(t,async (f,signal)=>{
    await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}));
    return {width:512,height:512,close(){closed++;}};
  });
  const files=filesAt(0,0,21);
  service.local(files);
  service.update(0,0,30);
  assert.throws(()=>service.local([]),RangeError);
  assert.equal(service.status().files,64);
  service.toggle(false);
  await tick();
  assert.equal(service.status().revision,0);assert.equal(closed,2);
  assert.equal(service.status().cached,0);
});

test('Tangent UVs agree with WGS84 for centimetre tiles across ±180° and at 80° latitude',async t=>{
  canvas(t);
  const service=stream(t,async()=>({width:512,height:512,close(){}}));
  for(const [lat,lon] of [[0,179.99999],[80,-179.999998],[-63,15.03]]){
    const files=filesAt(lat,lon,22),index=orthophotos(files);
    service.local(files);
    await settle(service,lat,lon,2);
    const area=globeWindow(lat,lon,2,index);
    const {satelliteAnchor:{value:a},satelliteCurve:{value:c},satelliteAxes:{value:axes}}=service.uniforms;
    const origin=new T.Vector3().copy(geoToECEF({lat,lon,altitude:0}));
    for(const angle of [0,1.4,2.4,5.1]){
      const target=advanceGeo({lat,lon},angle,5);
      const {x,y,z}=new T.Vector3().copy(geoToECEF({...target,altitude:1430})).sub(origin).applyMatrix3(axes);
      const u=a.x+(x*(1-y*c.y)-c.x*x*z)*a.z,v=a.y+(z*(1-y*c.z)+.5*c.x*(x*x-z*z))*a.w;
      const [tx,ty]=xy(target.lat,target.lon,22);
      const deltaX=(tx-area.west)/8-.5-u;
      const error=Math.hypot(deltaX-Math.round(deltaX/2**19)*2**19,(ty-area.north)/8-.5-v);
      assert.ok(error*4096<.01);
    }
  }
});

test('OpenMapTiles z17 uses the correct XYZ bounds and never stacks overlapping zooms',async t=>{
  const stream=new StreetStream();
  t.after(()=>stream.close());
  const frame={lat:23.201,lon:179.99999,onFoot:false,landing:false,agl:80,speed:5,auto:false,target:null};
  const levels=[14,17].flatMap(z=>streetWindow(frame.lat,frame.lon,z));
  stream.select(levels.map(({key})=>new File([],key.replaceAll('/','-')+'.mvt')));
  for(let i=0;i<12;i++){stream.update(frame);await tick();}
  assert.equal(stream.metrics.zoom,17);
  assert.equal(streamedRegions.size,9);
  assert.ok([...streamedRegions.keys()].every(key=>key.startsWith('17/')));
  const {x,y}=vectorCell(frame.lat,frame.lon,17);
  const data=streamedRegions.get('17/'+Math.floor(x)+'/'+Math.floor(y));
  const [west,south,east,north]=data.bounds;
  assert.ok(west<=frame.lon&&east>=frame.lon&&north>=frame.lat&&south<=frame.lat);
  assert.equal(east-west,360/2**17);
  assert.throws(()=>readVectorTile({x:0,y:0,z:25},new Uint8Array()),RangeError);
});

test('Unreadable fine imagery uses its installed parent without retrying a broken file',async t=>{
  canvas(t);
  const files=filesAt(0,0,20);
  const broken=files[36];
  let attempts=0;
  const service=stream(t,async f=>{
    if(f===broken){attempts++;throw Error('JPEG invalide');}
    return {width:256,height:256,close(){}};
  });
  service.local([...files,file(19,262144,262144)]);
  const result=await settle(service,0,0,180);
  assert.equal(result.errors,1);
  assert.equal(result.loaded,63);
  assert.equal(result.fallback,1);
  for(let i=0;i<70;i++)service.update(0,0,180);
  assert.equal(attempts,1);
});

test('A sparse aerial pyramid keeps the nearest useful zoom over the selected city',()=>{
  const photos=orthophotos([file(3,4,4),file(20,524288,524288)]);
  assert.equal(globeWindow(0,0,320,photos).zoom,20);
  assert.equal(globeWindow(0,0,700,photos).zoom,20);
  assert.equal(globeWindow(0,0,3200,photos).zoom,3);
  assert.equal(globeWindow(0,3,320,photos).zoom,3);
  const tie=orthophotos([file(18,131072,131072),file(20,524288,524288)]);
  assert.equal(globeWindow(0,0,320,tie).zoom,18);
});
