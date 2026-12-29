import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {setImmediate as tick} from 'node:timers/promises';
import atlas from '../app/game/spee/data/massifs.json' with {type:'json'};
import {createEarthHeights,decodeScene,earthHeights,heightSources,sceneBytes,sceneHeight} from '../app/game/spee/earthHeights.ts';
import {groundDetail,demDetail,hasPlanetDEM,terrainRevision,withoutPlanetDEM,closePlanetDEM} from '../app/game/spee/planetDEM.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {pinSurvey} from '../app/game/spee/atlasRelief.ts';

const signal=new AbortController().signal;
const location=id=>atlas.files.find(f=>f.id===String(id));
const view=(id,change={})=>({...location(id),agl:1000,landing:false,onFoot:false,...change});
const data=f=>readFile(new URL('../public/game/spee/'+f.file,import.meta.url));
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const read=async(id,s)=>decodeScene(new Blob([await data(atlas.files[id])]),s);
const check=(a,b,tolerance=.00001)=>assert.ok(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
const fill=async(store,p)=>{
  const t=performance.now();
  do{
    assert.ok(performance.now()-t<5000);
    store.update(p);
    await tick();
  }while(store.status().loading||store.status().pending);
  assert.equal(store.status().errors,0);
};

test('Copernicus · les 18 277 519 postes signés du DSM sont identiques aux découpages des sources',async()=>{
  assert.equal(atlas.geonames,'a4e778fb7fa06fee18ee7a09b7c8aaf90c2ab9546fae73cc0517c04ccfe37fb9');
  assert.equal(atlas.width,481);
  assert.deepEqual(atlas.absent,[]);
  assert.equal(heightSources.scenes,79);assert.equal(heightSources.fine,78);
  assert.equal(heightSources.controls,27);
  assert.deepEqual(atlas.files.filter(f=>f.m===1200).map(f=>f.id),['325164']);
  assert.ok([heightSources.credit,heightSources.credit90].every(c=>/WorldDEM.*DLR.*Airbus.*all rights reserved/.test(c)));
  assert.ok([heightSources.notice,heightSources.notice90].every(c=>/liability/.test(c)));
  assert.equal(atlas.ranges.length,244);
  const files=new Set();
  let posts=0,bytes=0;
  for(const f of atlas.files){
    assert.ok(f.sources.length>0&&f.sources.every(r=>atlas.ranges.some(n=>n.name===r.name&&n.start===0)));
    assert.ok(!files.has(f.file));files.add(f.file);
    assert.ok(f.size>0&&f.size<500000);
    // Python rounds exact half-post ties to even. Both neighbours are valid.
    assert.ok(Number.isInteger(f.x)&&Number.isInteger(f.y));
    check(f.x,(180+f.lon)*f.n,.5);check(f.y,(90-f.lat)*f.m,.5);
    const buffer=await data(f);
    assert.equal(buffer.length,f.size);assert.equal(sha(buffer),f.sha256);
    const raw=await decodeScene(new Blob([buffer]),signal);
    assert.equal(sha(raw),f.int16le);
    assert.equal(raw.byteLength,sceneBytes);
    check(sceneHeight(raw,240,240),f.raw,.10051);
    let hi=-Infinity;
    for(const z of raw)hi=Math.max(hi,z);
    check((hi+20000)/5,f.max,.10051);
    posts+=raw.length;bytes+=buffer.length;
  }
  assert.equal(posts,18277519);
  assert.equal(bytes,12757869);
  for(let i=1;i<=20;i++)assert.ok(location('exp-'+i));
  const controls=[[1283416,8690.889,8737.788,3600],[5868589,6179.934,6179.934,1800],
    [6630324,4882.413,4895.124,1200],[325164,5102.931,5107.414,1200],['eiffel',36.274,192.037,3600]];
  for(const [id,h,max,n] of controls)assert.deepEqual([location(id).raw,location(id).max,location(id).n],[h,max,n]);
});

test('Les repères ne changent jamais les octets du radar, ni un versant extérieur à la crête',async t=>{
  const store=createEarthHeights(read);
  t.after(store.close);
  for(const s of atlas.files){
    const p=view(s.id);
    await fill(store,p);
    const ref=store.sample(p.lat,p.lon,false),hit=store.sample(p.lat,p.lon);
    assert.equal(ref.weight,1);
    assert.equal(hit.resolutionM,p.m===3600?31:93);
    assert.equal(hit.source,p.m===3600?atlas.source:atlas.secondary);
    check(ref.height,store.sample(p.lat,p.lon-360,false).height);
    check(store.sample(90-p.y/p.m,p.x/p.n-180,false).height,p.raw,.101);
    if(p.crest){
      check(hit.height,p.top);check(hit.crest.observed,ref.height);
      assert.equal(hit.crest.id,Number(p.id));
      check(hit.crest.observed,p.crest.observed,.00051);
      assert.ok(hit.height-ref.height>0&&hit.height-ref.height<=260);
      for(const sign of [-1,1]){
        const y=p.lat+sign*p.crest.radius/111132;
        check(store.sample(y,p.lon).height,store.sample(y,p.lon,false).height);
        check(store.sample(y+1e-10,p.lon).height,store.sample(y-1e-10,p.lon).height,.001);
      }
    }else assert.deepEqual(hit,ref);
    assert.ok(store.status().bytes<=sceneBytes*4);
  }
  assert.ok(store.status().evicted>50);
  assert.equal(store.sample(0,0),null);
  assert.equal(store.sample(90,NaN),null);
  store.update(view(325164,{agl:2000000}));
  assert.equal(store.status().bytes,0);
});

test('Les fenêtres se raccordent au relief parent et donnent les mêmes valeurs dans les zones communes',async t=>{
  const a=createEarthHeights(read),b=createEarthHeights(read);
  t.after(a.close);t.after(b.close);
  await fill(a,view(1864094));
  const s=location(1864094),lat=90-s.y/s.m;
  const weight=i=>a.sample(lat,(s.x+i)/s.n-180)?.weight??0;
  for(const sign of [-1,1]){
    check(weight(sign*191),1);check(weight(sign*216),.5);check(weight(sign*240),0);
    check(weight(sign*239.999),0,1e-8);
  }
  // The neighbouring Lhotse tile covers Everest without the Everest
  // window. The optional reconstruction is keyed to the physical crest.
  const everest=view(1283416),lhotse=view(1283128);
  b.update(lhotse);
  while(b.status().loading)await tick();
  b.update(lhotse);
  assert.equal(b.status().tiles,1);
  check(b.sample(everest.lat,everest.lon).height,8848);
  check(b.sample(everest.lat,everest.lon,false).height,8699.735,.00051);
  await fill(a,everest);
  for(let i=-40;i<=40;i++)for(let j=-40;j<=40;j++){
    const y=everest.lat+i/3600,x=everest.lon+j/3600;
    const h=a.sample(y,x),other=b.sample(y,x);
    assert.equal(h.weight,1);assert.equal(other.weight,1);
    check(h.height,other.height);
  }
});

test('Un secteur prêt reste en attente pendant la descente finale et à pied, puis se libère en orbite',async t=>{
  let active=0,peak=0;
  const store=createEarthHeights(async(i,s)=>{
    peak=Math.max(peak,++active);
    try{return await read(i,s);}finally{active--;}
  });
  t.after(store.close);
  const p=view(325164);
  store.update(p);
  while(store.status().loading)await tick();
  assert.ok(store.status().pending);
  for(const step of [{landing:true},{onFoot:true}]){
    assert.equal(store.update({...p,...step}),false);assert.equal(store.hasData(),false);
  }
  assert.equal(store.update(p),true);assert.equal(store.status().tiles,1);
  await fill(store,view(1283416));
  assert.equal(peak,1);
  assert.equal(store.status().limit,1850888);
  assert.equal(store.update(view(1283416,{agl:1800000})),true);
  assert.equal(store.hasData(),false);
});

test('Même sommet sur la carte, le radar et le terrain. Les sauvegardes portables restent indépendantes',async t=>{
  closePlanetDEM();
  t.after(closePlanetDEM);
  t.mock.method(globalThis,'fetch',async(url,request)=>{
    assert.match(url,/^\/game\/spee\/relief\/massif-[a-zA-Z0-9-]+\.bin$/);
    assert.equal(request.credentials,'omit');
    return new Response(await readFile(new URL('../public'+url,import.meta.url)));
  });
  const point=view(1283416),{lat,lon}=point,revision=terrainRevision();
  const base=withoutPlanetDEM(()=>surfaceHeight(lat,lon));
  await fill(earthHeights,point);
  assert.ok(terrainRevision()>revision&&hasPlanetDEM());
  check(surfaceHeight(lat,lon),8848);
  check(groundDetail(lat,lon).height,8848);
  check(demDetail(lat,lon).height,8699.735,.00051);
  const survey=pinSurvey(point,surfaceHeight(lat,lon));
  assert.equal(survey.source,'Copernicus GLO-30');
  assert.equal(survey.resolution,31);
  assert.equal(survey.crest.id,1283416);
  check(survey.crest.observed,demDetail(lat,lon).height);
  check(survey.msl,8848);
  withoutPlanetDEM(()=>{
    assert.ok(!hasPlanetDEM());
    assert.equal(surfaceHeight(lat,lon),base);
    assert.equal(groundDetail(lat,lon),null);
  });
  closePlanetDEM();
  assert.ok(!earthHeights.hasData());
});

test('Les grilles tronquées, surdimensionnées, hors bornes ou annulées sont rejetées',async()=>{
  for(const n of [sceneBytes-1,sceneBytes+1]){
    await assert.rejects(decodeScene(new Blob([deflateSync(new Uint8Array(n))]),signal));
  }
  const bytes=new Uint8Array(sceneBytes);
  bytes[sceneBytes/2]=0xdf;
  await assert.rejects(decodeScene(new Blob([deflateSync(bytes)]),signal),/Altitude/);
  await assert.rejects(decodeScene(new Blob([]),AbortSignal.abort()),{name:'AbortError'});
});
