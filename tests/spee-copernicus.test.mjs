import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {coverage,copernicusStep,copernicusLevel,longitudePosts,surveyCell,surveyPlan,decodeSurvey,readSurvey,voidHeight} from '../app/game/spee/copernicus.ts';
import {surfaceGrid,surveyHeight} from '../app/game/spee/copernicusMosaic.ts';
import {createCopernicus} from '../app/game/spee/copernicusStream.ts';
import {createSurveyProcessor} from '../app/game/spee/surveyProcessor.ts';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';
import {cacheOverview} from '../app/game/spee/mapCache.ts';

const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
const grenoble={lat:45.18602,lon:5.72625,agl:3500,onFoot:false,landing:false};
const cell=(p=grenoble)=>surveyCell(p.lat,p.lon);
const piece=(part,value=217)=>new Float32Array(part.width*part.height).fill(value);

// Synthetic, point-registered DSM. Nearest-neighbour reprojection repeats
// the same value wherever WorldCRS84Quad has two or more pixel centres.
function array(p,height=(x,y)=>(x%1000)*.25+(y%1000)*.5){
  const count=256*256;
  const bytes=new Uint8Array(128+8*count),v=new DataView(bytes.buffer);
  bytes.set([0x93,78,85,77,80,89,1,0,118,0]);
  const header="{'descr': '<f4', 'fortran_order': False, 'shape': (2, 256, 256), }";
  bytes.set(new TextEncoder().encode(header.padEnd(117,' ')+'\n'),10);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const x=Math.round((p.tileX+(i+.5)/256)*copernicusStep*p.n);
    const y=Math.round((p.tileY+(j+.5)/256)*copernicusStep*p.m);
    const inside=x>=p.x&&x<p.x+p.width&&y>=p.y&&y<p.y+p.height;
    const k=128+4*(j*256+i);
    v.setFloat32(k,inside?height(x,y):NaN,true);
    v.setFloat32(k+4*count,inside?255:0,true);
  }
  return bytes;
}

test('L’index mondial évite les trous du catalogue GLO-30 et les océans sans relevé',()=>{
  let fine=0,coarse=0;
  for(let y=-90;y<90;y++)for(let x=-180;x<180;x++){
    const level=copernicusLevel(y,x);
    assert.equal(copernicusLevel(y,x+360),level);
    if(level===30)fine++;
    if(level===90)coarse++;
  }
  assert.deepEqual(coverage,{fine,additional:coarse});
  assert.equal(fine,26450);assert.equal(coarse,25);
  assert.equal(copernicusLevel(39,44),90);
  assert.equal(copernicusLevel(27,86),30);
  assert.equal(copernicusLevel(91,-18),0);
  assert.equal(copernicusLevel(2,Infinity),0);
  assert.equal(surveyPlan(surveyCell(0,-140)).length,0);
  assert.equal(surveyCell(90.001,1),undefined);
  assert.equal(surveyCell(0,NaN),undefined);
  for(const [a,posts] of [[0,3600],[49,3600],[50,2400],[60,1800],[70,1200],[80,720],[85,360],[89,360]]){
    assert.equal(longitudePosts(a),posts);
    assert.equal(longitudePosts(-a-1),posts);
  }
});

test('Chaque mesure native est retrouvée, de 1 à 10 secondes d’arc de longitude, même aux limites des degrés',()=>{
  let posts=0;
  for(const [lat,lon] of [[45.186,5.726],[48.999,2.999],[51.5007,-.1246],[63.06933,-151.006],
    [-78.52,-85.6],[-80.22,179.997],[-86.163,14.75],[39.70224,44.298],[41.997,43.997]]){
    const c=surveyCell(lat,lon),plan=surveyPlan(c);
    assert.ok(plan.length>0&&plan.length<=9);
    assert.equal(new Set(plan.map(p=>p.url)).size,plan.length);
    for(const p of plan){
      assert.match(p.url,/^https:\/\/planetarycomputer\.microsoft\.com\/api\/data\/v1\/collections\/cop-dem-glo-(30|90)\/items\/Copernicus_DSM_COG_(10|30)_[NS]\d{2}_00_[WE]\d{3}_00_DEM\/tiles\/WorldCRS84Quad\/12\/\d+\/\d+@1x.npy\?assets=data$/);
      assert.ok(p.width<=160&&p.height<=160);
      const values=decodeSurvey(p,array(p));
      posts+=values.length;
      for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
        assert.equal(values[y*p.width+x],((p.x+x)%1000)*.25+((p.y+y)%1000)*.5);
      }
    }
  }
  assert.ok(posts>420000);
  const everest=surveyPlan(surveyCell(27.98791,86.92529));
  assert.ok(everest.some(p=>p.url.endsWith('10_N27_00_E086_00_DEM/tiles/WorldCRS84Quad/12/6074/1411@1x.npy?assets=data')));
  assert.equal(surveyPlan(surveyCell(-80.22,179.997)).length,4);
});

test('Refus des matrices tronquées, surdimensionnées, rééchantillonnées ou portant des valeurs non physiques',()=>{
  const p=surveyPlan(cell())[0],src=array(p);
  assert.throws(()=>decodeSurvey(p,src.subarray(5)));
  assert.throws(()=>decodeSurvey(p,src.subarray(0,src.length-1)));
  assert.throws(()=>decodeSurvey(p,new Uint8Array(530000)));
  for(const offset of [0,6,8,22,44,66,127]){
    const altered=src.slice();altered[offset]=0;
    assert.throws(()=>decodeSurvey(p,altered),RangeError);
  }
  for(const value of [-704,9500,NaN,Infinity]){
    assert.throws(()=>decodeSurvey(p,array(p,()=>value)),RangeError);
  }
  const rejected=src.slice();
  new DataView(rejected.buffer).setFloat32(128+4*256*256,1,true);
  assert.throws(()=>decodeSurvey(p,rejected),RangeError);
  let sample=0;
  assert.throws(()=>decodeSurvey(p,array(p,()=>sample++%2)),RangeError);
  const copy=src.slice();
  new Float32Array(copy.buffer,128+4*256*256).fill(0);
  assert.throws(()=>decodeSurvey(p,copy),RangeError);
  const masked=array(p,()=>0);
  new Float32Array(masked.buffer,128+4*256*256).fill(0,0,256*32);
  const result=decodeSurvey(p,masked);
  assert.ok(result.includes(voidHeight)&&result.includes(0));
});

function plane(lat,lon){
  const c=surveyCell(lat,lon);
  const surface=(y,x)=>300+1700*(x-lon)-825*(y-lat);
  const tiles=surveyPlan(c).map(p=>{
    const values=piece(p);
    for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++){
      values[j*p.width+i]=surface(90-(p.y+j)/p.m,(p.x+i)/p.n-180);
    }
    return {part:p,values};
  });
  return {g:surfaceGrid(c,tiles),surface,tiles,cell:c};
}

test('Continuité métrique aux degrés, changements de maille et au méridien 180°',()=>{
  let nodes=0;
  for(const [lat,lon] of [[49,3],[50,4],[42,44],[-80.22,180],[-86,24],[-85,10],[-80,20],[-70,30]]){
    const {g,surface}=plane(lat,lon);
    assert.ok(g&&g.bytes<1150000);
    for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
      const y=lat+j*.000319,x=lon+i*.000393;
      const h=surveyHeight(g,y,x);
      assert.ok(h,lat+','+lon);
      near(h.height,surface(y,x));
      near(h.weight,1);
      nodes++;
    }
  }
  assert.equal(nodes,5000);
  const a=surveyCell(-80.22,-179.99999),b=surveyCell(-80.22,179.99999);
  assert.equal(a.key,b.key);
  assert.notEqual(a.key,surveyCell(-80.22+copernicusStep,179.99999).key);
  assert.deepEqual(surveyPlan(a).map(s=>s.url).sort(),surveyPlan(b).map(s=>s.url).sort());
  assert.equal(surveyHeight(plane(49,3).g,0,0),null);
});

test('Les trous restent ouverts dans le relevé et le relief de repli entre progressivement au bord',()=>{
  const p=plane(49,3),{g}=p;
  const midX=Math.round(183*g.n),midY=Math.round(41*g.m);
  for(const {part:s,values} of p.tiles){
    for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
      if(Math.abs(x+s.x-midX)<3&&Math.abs(y+s.y-midY)<3)values[y*s.width+x]=voidHeight;
    }
  }
  const clipped=surfaceGrid(p.cell,p.tiles);
  assert.equal(surveyHeight(clipped,49,3),null);
  const weights=[3,6,12,24].map(offset=>surveyHeight(clipped,49,3+offset/g.n).weight);
  assert.ok(weights[0]>0&&weights[0]<weights[1]&&weights[1]<weights[2]&&weights[2]<weights[3]);
  assert.equal(weights[3],1);
  assert.equal(surfaceGrid(p.cell,[]),undefined);
});

function clocked(read){
  let time=0;
  const budget=new EarthBudget();
  const stream=createCopernicus(read,()=>time,budget);
  const step=(p=grenoble,elapsed=500,canRead=true,covered=false)=>{
    time+=elapsed;
    return stream.update(p,canRead,covered);
  };
  async function fly(p=grenoble,count=14,elapsed=500){
    for(let i=0;i<count;i++){step(p,elapsed);await tick();}
  }
  return {...stream,budget,step,fly};
}

test('Lecture progressive sur sélection lointaine, une seule requête, mémoire bornée et réutilisation à 360°',async()=>{
  let active=0,peak=0;
  const urls=[];
  const book=clocked(async p=>{
    urls.push(p.url);active++;peak=Math.max(peak,active);await tick();active--;return piece(p);
  });
  const far={...grenoble,agl:85000};
  book.step();book.toggle(true);book.step(far);book.step(far);
  assert.equal(urls.length,0);
  const pin={...far,preload:true};
  book.step(pin);book.step(pin,300);
  book.step(pin,250,false); // wider mosaic in flight
  assert.equal(urls.length,0);
  await book.fly(pin,18);
  assert.equal(book.status().active,4);
  assert.equal(book.sample(pin.lat,pin.lon).height,217);
  await book.fly({...grenoble,heading:Math.PI});
  assert.equal(urls.length,4);
  const next={...grenoble,lon:grenoble.lon+copernicusStep};
  await book.fly(next,18);
  assert.equal(urls.length,6);
  await book.fly(grenoble);
  assert.equal(urls.length,6);
  for(let i=1;i<=8;i++)await book.fly({...grenoble,lon:grenoble.lon+i*2*copernicusStep},22);
  assert.ok(book.status().cached<=12);assert.ok(book.status().bytes<2300000);
  assert.equal(peak,1);assert.equal(book.budget.metrics.active,0);
  book.toggle(false);book.step();
  assert.equal(book.hasData(),false);
  assert.equal(book.status().bytes,0);
});

test('Une pose et un marcheur conservent leur sol. Les calques locaux évitent les lectures distantes.',async()=>{
  const book=clocked(async p=>piece(p,420));
  book.toggle(true);
  for(let i=0;i<5;i++)book.step(grenoble,500,true,true);
  assert.equal(book.status().reads,0);
  const foot={...grenoble,onFoot:true},approach={...grenoble,landing:true};
  await book.fly(approach);await book.fly(foot);
  assert.equal(book.status().reads,0);
  await book.fly(grenoble);
  const old=book.revision();
  assert.ok(book.hasData());
  book.toggle(false);
  await book.fly(foot);await book.fly(approach);
  assert.equal(book.revision(),old);
  assert.equal(book.sample(foot.lat,foot.lon).height,420);
  assert.equal(book.step(),true);
  assert.equal(book.hasData(),false);
  assert.ok(book.revision()>old);
});

test('Le changement de cap ou une erreur du fournisseur ne peuvent installer une dalle périmée',async()=>{
  const delayed=[];
  const book=clocked(async (p,signal)=>new Promise(resolve=>delayed.push({signal,resolve,h:piece(p,410)})));
  book.toggle(true);
  book.step();book.step();book.step();
  assert.equal(delayed.length,1);
  book.step({...grenoble,lon:5.86});
  assert.equal(delayed[0].signal.aborted,true);
  delayed[0].resolve(delayed[0].h);
  await tick();
  assert.equal(book.status().cached,0);
  assert.equal(book.budget.metrics.active,0);
  book.toggle(false);
  const down=clocked(async()=>{throw Error('HTTP 503');});
  down.toggle(true);
  await down.fly(grenoble,10,500);
  assert.equal(down.status().reads,3);
  assert.equal(down.status().errors,3);
  assert.equal(down.status().bytes,0);
  assert.equal(down.budget.metrics.active,0);
  assert.equal(down.hasData(),false);
  await down.fly(grenoble,1,16000);
  assert.equal(down.status().reads,4);
});

test('Le navigateur ne conserve que les points valides. Une lecture endommagée ne persiste pas.',async t=>{
  const part=surveyPlan(cell())[0],src=array(part),data=new Map(),errors=[];
  const old={caches:Object.getOwnPropertyDescriptor(globalThis,'caches'),
    navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator'),fetch:Object.getOwnPropertyDescriptor(globalThis,'fetch')};
  const net={onLine:true};
  const cache={match:async u=>data.get(u)?.clone(),keys:async()=>[...data.keys()],
    put:async(u,r)=>data.set(u,r),delete:async u=>data.delete(u)};
  let ask=0,reply=()=>new Response(src);
  const request=async(u,init)=>{
    assert.equal(u,part.url);assert.equal(init.referrerPolicy,'no-referrer');assert.equal(init.credentials,'omit');
    assert.ok(net.onLine);
    ask++;
    try{return reply();}catch(e){errors.push(e);throw e;}
  };
  Object.defineProperties(globalThis,{
    caches:{configurable:true,value:{open:async()=>cache}},
    navigator:{configurable:true,value:net},
    fetch:{configurable:true,value:request},
  });
  t.after(()=>{for(const [k,v] of Object.entries(old))if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];});
  const signal=new AbortController().signal;
  for(const send of [
    ()=>new Response(src,{status:206}),
    ()=>new Response(src,{headers:{'Content-Length':'9999999'}}),
    ()=>new Response(new Uint8Array(800000)),
    ()=>new Response(src.subarray(0,128)),
  ]){
    reply=send;await assert.rejects(readSurvey(part,signal));
    assert.equal(data.size,0);
  }
  reply=()=>new Response(src);
  const a=await readSurvey(part,signal);
  const [key]=data.keys();
  assert.ok(key!==part.url&&key.startsWith(part.url));
  assert.equal((await data.get(key).clone().arrayBuffer()).byteLength,a.length*4);
  assert.ok(a.byteLength<105000);
  const before=cacheOverview().hits;
  net.onLine=false;
  assert.deepEqual(await readSurvey(part,signal),a);
  assert.equal(cacheOverview().hits,before+1);
  data.set(key,new Response(new Float32Array(a.length).fill(Infinity)));
  await assert.rejects(readSurvey(part,signal),/hors connexion/);
  const cut=new AbortController();cut.abort();
  await assert.rejects(readSurvey(part,cut.signal),{name:'AbortError'});
  assert.equal(ask,5);
  net.onLine=true;
  assert.deepEqual(await readSurvey(part,signal),a);
  assert.equal(ask,6);
  assert.deepEqual(errors,[]);
});

test('Le calcul en arrière-plan peut être arrêté, reprend après une erreur et refuse les données invalides',async()=>{
  const p=surveyPlan(cell())[0];
  const before=array(p),ref=decodeSurvey(p,before);
  const source={terminate(){},postMessage(){}};
  const runner=createSurveyProcessor(()=>source);
  const pending=runner.unpack(p,before);
  assert.equal(runner.status().pending,1);
  runner.stop();
  await assert.rejects(pending,/interrompue/);
  const alternate=runner.unpack(p,before);
  source.onerror({preventDefault(){}});
  assert.deepEqual(await alternate,ref);
  assert.equal(runner.status().fallback,1);
  await assert.rejects(runner.unpack(p,before.subarray(128)),RangeError);
  const fail=createSurveyProcessor(()=>{throw Error('Contexte local');});
  const {tiles,cell:c}=plane(50,4);
  const a=await fail.assemble(c,tiles);
  near(surveyHeight(a,50,4).height,300);
  assert.equal(fail.status().fallback,1);
  fail.stop();
});

test('Arrivée des portions pendant la descente, aucun changement de terrain avant reprise du vol',async()=>{
  let end;
  const book=clocked((part,signal)=>new Promise(resolve=>{
    end=()=>resolve(piece(part));
    signal.addEventListener('abort',end);
  }));
  book.toggle(true);
  book.step();book.step();end();
  await tick();
  const landing={...grenoble,landing:true};
  for(let i=0;i<8;i++)book.step(landing);
  assert.equal(book.revision(),0);
  assert.equal(book.hasData(),false);
  book.step();
  await tick();
  book.step(landing);
  assert.equal(book.revision(),0);
  book.step();
  assert.equal(book.revision(),1);
  book.toggle(false);book.step();await tick();
  assert.equal(book.budget.metrics.active,0);
});
