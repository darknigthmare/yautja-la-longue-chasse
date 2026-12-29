import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {setImmediate as tick,setTimeout as wait} from 'node:timers/promises';
import atlas from '../app/game/spee/data/surfaceWater.json' with {type:'json'};
import fabric from '../app/game/spee/data/fabric.json' with {type:'json'};
import {createSurfaceWater,decodeWater,readWater,surfaceWater,waterRange,waterSector,waterWindow} from '../app/game/spee/earthWater.ts';
import {surfacePoint,withSurfaceV10} from '../app/game/spee/planetSurface.ts';
import {planetDemRevision,withoutPlanetDEM} from '../app/game/spee/planetDEM.ts';
import {newFlight,isPlanetFlight,stableState,landingPad} from '../app/game/spee/planetFlight.ts';
import {streamedRegions} from '../app/game/spee/streamedRegions.ts';
import {readVectorTile,vectorCell} from '../app/game/spee/planetVector.ts';

const raw=id=>readFileSync(new URL('../public/game/spee/'+atlas.files[id].file,import.meta.url));
const eye=(lat=48.854625,lon=2.343125)=>({lat,lon,agl:2400,onFoot:false,landing:false});
const page=id=>readWater(inflateSync(raw(id)),atlas.files[id].details);
const open=()=>createSurfaceWater(async id=>page(id));
async function reach(w,p){
  for(let i=0;i<5;i++){w.update(p);await tick();}
}
const base=atlas.side**2/8;

test('JRC · les 504 fichiers de référence et le contenu de chaque page concordent avec la compilation mondiale',()=>{
  assert.equal(atlas.sources.length,504);
  assert.equal(atlas.fabric,fabric.rawSha256);
  assert.match(atlas.credit,/Source: EC JRC\/Google/);
  assert.match(atlas.reference,/10\.1038\/nature20584/);
  assert.equal(new Set(atlas.sources.map(s=>s.name)).size,504);
  const sum=createHash('sha256'),tag=Buffer.alloc(4);
  const count={native:0,coarse:0,mixed:0,details:0,size:0};
  for(const [id,file] of Object.entries(atlas.files)){
    assert.equal(file.file,'relief/eaux-'+id.padStart(4,'0')+'.bin');
    const data=raw(id);
    assert.equal(data.length,file.size);
    assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);
    const bytes=inflateSync(data);
    assert.equal(bytes.length,file.raw);
    assert.ok(bytes.length>=base+3*file.details&&bytes.length<=base+6*file.details);
    tag.writeUInt32LE(+id);sum.update(tag).update(bytes);
    for(const k in count)count[k]+=file[k];
  }
  assert.equal(sum.digest('hex'),atlas.rawSha256);
  assert.deepEqual(count,atlas.stats);
  assert.ok(count.details>1e7&&count.coarse>1e8);
});

// Independent GDAL windows read directly from the 2021 TIFFs. The third
// column counts months. Last column is the entire 4 × 4 wet pattern.
const samples=[
  [48.854625,2.343125,12,49680],[48.855125,2.343125,0,49156],[48.857125,2.343125,12,65392],
  [48.860125,2.343125,0,0],[43.734875,7.426125,12,30591],[51.503875,-.120875,12,65535],
  [40.722875,-74.022125,12,65535],[-37.820875,144.961875,0,192],[-33.853875,151.212875,12,65535],
  [-3.156125,-60.042875,12,65535],[30.050875,31.228125,12,65535],[31.519875,35.479875,12,65535],
  [-1.100125,33.600125,12,65535],[16.495125,-15.598875,0,0],[35.692875,139.794125,0,0],
  [31.242875,121.496875,1,0],[42.299875,50.006125,12,65535],[-15.980125,-69.430125,12,65535],
  [53.700125,108.700125,12,65535],[-18.143875,178.419875,12,65535],[64.762125,-156.342875,0,0],
];
test('JRC · centres et 336 observations indépendantes de la Seine au Yukon, dont les marges et les îles',async()=>{
  const w=open();
  for(const [lat,lon,months,expected] of samples){
    await reach(w,eye(lat,lon));
    const a=w.sample(lat,lon);
    assert.equal(a.shore<0,months>=11,[lat,lon].join(','));
    const x=Math.floor((180+lon)*1000),y=Math.floor((80-lat)*1000);
    assert.equal(w.pattern(x,y),expected);
    for(let i=0;i<16;i++){
      const point=w.sample(80-(y*4+(i>>2)+.5)/4000,(x*4+(i&3)+.5)/4000-180);
      assert.equal(point.shore<0,!!(expected&(1<<i)));
      assert.ok(Math.abs(point.shore)<=waterRange);
    }
    assert.ok(Math.abs(w.sample(lat,lon+360).shore-a.shore)<1e-5);
    const s=w.status();
    assert.ok(s.tiles<=4&&s.bytes<=s.limit&&s.limit<36*1024**2);
    assert.ok(s.fields<=192);
  }
  const old=w.revision();
  w.update({...eye(),agl:300000});
  assert.equal(w.status().bytes+w.status().fieldBytes,0);
  assert.ok(w.revision()>old);
});

test('JRC · longitude cyclique, pôles non couverts, fenêtre bornée, secteurs périmés et sol protégé',async()=>{
  assert.equal(waterSector(80,180),waterSector(80,-180));
  assert.equal(waterSector(90,0),-1);
  assert.equal(waterSector(-60,45),-1);
  for(let i=-60;i<=80;i+=2.5)for(let j=-180;j<=180;j+=5){
    const window=waterWindow(eye(i,j));
    assert.ok(window.length<=4&&window.every(id=>atlas.files[id]));
  }
  const jobs=[];
  const w=createSurfaceWater((id,signal)=>new Promise(resolve=>jobs.push({id,signal,resolve})));
  const paris=eye(),hudson=eye(40.722875,-74.022125);
  w.update(paris);w.update(hudson);
  assert.equal(jobs[0].signal.aborted,true);
  jobs[0].resolve(page(jobs[0].id));await tick();
  assert.equal(w.status().pending,false);
  jobs[1].resolve(page(jobs[1].id));await tick();
  assert.equal(w.status().pending,true);
  assert.equal(w.update({...hudson,landing:true}),false);
  assert.equal(w.update({...hudson,onFoot:true}),false);
  assert.equal(w.revision(),0);
  assert.equal(w.update(hudson),true);
  assert.ok(w.sample(hudson.lat,hudson.lon).shore<0);
  assert.equal(w.sample(paris.lat,paris.lon),undefined);
  w.close();assert.equal(w.status().loading,false);
});

test('JRC · fichiers tronqués, adresses invalides et lectures annulées avant publication',async()=>{
  const id=waterSector(48.854625,2.343125),blob=new Blob([raw(id)]);
  await assert.rejects(decodeWater(blob.slice(0,-1),id,new AbortController().signal));
  await assert.rejects(decodeWater(blob,id,AbortSignal.abort()),{name:'AbortError'});
  for(const tail of [[],[1,0],[0,2,1],[128,0,3,1],[1,0,0],[1,255,255],[255,255,255,31,1,1],[129,129,129,129,1,1,1]]){
    const data=new Uint8Array(base+tail.length);data.set(tail,base);
    assert.throws(()=>readWater(data,1));
  }
  const a=await decodeWater(blob,id,new AbortController().signal);
  assert.equal(a.patterns.length,atlas.files[id].details);
  assert.equal(a.starts[atlas.side],a.columns.length);
});

async function paris(t){
  const before=planetDemRevision();
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/^\/game\/spee\/relief\/eaux-\d{4}\.bin$/);
    return new Response(readFileSync(new URL('../public'+url,import.meta.url)));
  });
  t.after(()=>surfaceWater.close());
  for(let i=0;i<500;i++){
    if(surfaceWater.update(eye()))break;
    await wait(5);
  }
  assert.ok(planetDemRevision()>before);
}

test('JRC · les deux bras de la Seine, l’île, la pose, le plan OSM local et le retour à froid partagent les mêmes priorités',async t=>{
  const p=eye(),before=surfacePoint(p.lat,p.lon);
  assert.equal(before.wet,false);
  assert.equal(surfacePoint(48.860125,p.lon).wet,true);
  await paris(t);
  const at=y=>surfacePoint(y,p.lon);
  assert.deepEqual([p.lat,48.855125,48.857125,48.860125].map(y=>at(y).wet),[true,false,true,false]);
  assert.equal(at(p.lat).waterGrid,28);
  assert.equal(landingPad({...p,heading:0}),null);
  const f=newFlight(p,2460927,650);
  assert.ok(isPlanetFlight(f));
  const saved=stableState(f);
  assert.ok(saved);
  assert.deepEqual(withoutPlanetDEM(()=>at(p.lat)),before);
  assert.equal(withSurfaceV10(()=>at(p.lat)).wet,false);
  const {x,y}=vectorCell(p.lat,p.lon);
  const tile={...readVectorTile({x:Math.floor(x),y:Math.floor(y)},new Uint8Array()),hydro:true};
  streamedRegions.set(tile.id,tile);
  t.after(()=>streamedRegions.delete(tile.id));
  assert.equal(at(p.lat).wet,false);
  streamedRegions.delete(tile.id);
  assert.equal(at(p.lat).wet,true);
  surfaceWater.close();
  assert.equal(isPlanetFlight(saved),true);
  assert.deepEqual(at(p.lat),before);
});

test('JRC · la pente de la berge reste continue au franchissement, sans modifier la cote d’un lac négatif',async t=>{
  await paris(t);
  const x=eye().lon;
  let dry=48.854125,wet=48.854625;
  for(let i=0;i<24;i++){
    const y=(dry+wet)/2;
    if(surfacePoint(y,x).wet)wet=y;else dry=y;
  }
  const a=surfacePoint(dry,x),b=surfacePoint(wet,x);
  assert.ok(a.shore>=0&&b.shore<0&&Math.abs(a.height-b.height)<.001);
  const p=eye(31.519875,35.479875),original=surfacePoint(p.lat,p.lon);
  for(let i=0;i<500;i++){
    surfaceWater.update(p);
    if(surfaceWater.loaded(p.lat,p.lon))break;
    await wait(5);
  }
  assert.ok(surfaceWater.loaded(p.lat,p.lon));
  const next=surfacePoint(p.lat,p.lon);
  assert.ok(next.wet&&next.height<-300);
  assert.equal(next.height,original.height);
  assert.equal(next.name,original.name);
});
