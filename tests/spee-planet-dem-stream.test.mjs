import test from 'node:test';
import {undulation} from '../app/game/spee/earthDatum.ts';
import assert from 'node:assert/strict';
import {
  demDetail, updatePlanetDEM, closePlanetDEM, planetDemRevision,
  planetDemStatus, selectPlanetDEM, hasPlanetDEM, withoutPlanetDEM,
} from '../app/game/spee/planetDEM.ts';
import {hgtAt} from '../app/game/spee/planetDemWindow.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';

const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
const position=(lat,lon)=>({lat,lon,agl:12,onFoot:false,landing:false});
const sahara=position(24.3,9.5);

function flat(name,level,n=1200){
  const words=new Int16Array((n+1)**2).fill(level);
  return new File([Buffer.from(words.buffer).swap16()],name);
}
function tile(name,value,n=1200){
  const size=2*(n+1)**2;
  const stats={total:0,max:0,reads:0};
  return {name,size,stats,slice(start,end){
    assert.ok(start>=0&&end<=size&&start<end);
    const bytes=end-start;
    stats.total+=bytes;
    stats.reads++;
    stats.max=Math.max(stats.max,bytes);
    return {async arrayBuffer(){
      const buffer=new ArrayBuffer(bytes);
      const view=new DataView(buffer);
      for(let i=0;i<bytes;i+=2){
        const index=(start+i)/2;
        view.setInt16(i,value(index%(n+1),Math.floor(index/(n+1))),false);
      }
      return buffer;
    }};
  }};
}

async function settle(){
  const limit=performance.now()+5000;
  while(planetDemStatus().loading){
    assert.ok(performance.now()<limit,'HGT read did not finish');
    await new Promise(resolve=>setTimeout(resolve,1));
  }
}
async function load(p){
  const first=updatePlanetDEM(p);
  await settle();
  return updatePlanetDEM(p)||first;
}
const adjust=({lat,lon},raw)=>raw+undulation(lat,lon,'EGM96')-undulation(lat,lon);

test('The HGT folder only indexes metadata, then reads bounded strips around a moving aircraft',async t=>{
  t.after(closePlanetDEM);
  const a=tile('N24E009.hgt',(x,y)=>x+y,3600);
  const b=tile('N11W180.hgt',()=>356);
  const initial=surfacePoint(sahara.lat,sahara.lon);
  selectPlanetDEM([a,b,new File(['licence'],'lisez-moi.txt')]);
  assert.equal(planetDemStatus().total,2);
  assert.equal(a.stats.reads,0);
  assert.equal(await load({...sahara,agl:140000}),false);
  assert.equal(a.stats.reads,0);
  const revision=planetDemRevision();
  assert.equal(updatePlanetDEM(sahara),false);
  assert.equal(planetDemStatus().loading,true);
  await settle();
  assert.deepEqual(surfacePoint(sahara.lat,sahara.lon),initial);
  assert.equal(planetDemStatus().pending,true);
  assert.equal(updatePlanetDEM({...sahara,landing:true}),false);
  assert.equal(updatePlanetDEM({...sahara,onFoot:true}),false);
  assert.equal(hasPlanetDEM(),false);
  assert.equal(updatePlanetDEM(sahara),true);
  assert.equal(planetDemRevision(),revision+1);
  assert.equal(hasPlanetDEM(),true);
  assert.equal(planetDemStatus().active,1);
  assert.equal(b.stats.reads,0);
  assert.ok(a.stats.max<1024**2);
  assert.ok(a.stats.total<a.size/3);
  assert.ok(planetDemStatus().bytes<2.5*1024**2);
  assert.deepEqual(demDetail(sahara.lat,sahara.lon),{height:4320,weight:1,resolutionM:31,source:'HGT local'});
  near(surfacePoint(sahara.lat,sahara.lon).height,adjust(sahara,4320));
  near(demDetail(24.3001,9.5002).height,4320.36);
  assert.equal(demDetail(24.75,9.75),null);
  const reads=a.stats.reads;
  for(let i=0;i<1000;i++)assert.equal(updatePlanetDEM(sahara),false);
  assert.equal(a.stats.reads,reads);
  assert.deepEqual(withoutPlanetDEM(()=>surfacePoint(sahara.lat,sahara.lon)),initial);
  assert.throws(()=>withoutPlanetDEM(()=>{throw Error('interrupted');}));
  assert.equal(hasPlanetDEM(),true);
  const edge=position(24.3,9.6);
  near(demDetail(edge.lat,edge.lon).height,4680);
  assert.equal(await load(edge),true);
  near(demDetail(edge.lat,edge.lon).height,4680);
  assert.ok(a.stats.reads>reads);
  t.diagnostic('One 1″ window · '+reads+' reads · '+a.stats.max+' bytes largest read · '+planetDemStatus().bytes+' retained');
  assert.equal(updatePlanetDEM(position(0,0)),true);
  assert.equal(planetDemStatus().bytes,0);
  assert.equal(hasPlanetDEM(),false);
  assert.equal(await load(position(11.5,-179.5)),true);
  assert.equal(demDetail(11.5,-179.5).height,356);
  assert.equal(updatePlanetDEM({...sahara,agl:140000}),true);
  assert.equal(planetDemStatus().active,0);
});

test('Mixed-resolution HGT edges join at 180°, preserve north-to-south rows and fall back at voids',async t=>{
  t.after(closePlanetDEM);
  const w=flat('S04E179.hgt',100);
  const e=tile('s04w180.HGT',()=>300,3600);
  const n=flat('S03E179.hgt',900);
  const ne=flat('S03W180.hgt',1100);
  const s=tile('N24E009.hgt',(x,y)=>x===600&&y===840?-32768:600);
  selectPlanetDEM([w,e,n,ne,s]);
  assert.equal(await load(position(-3.01,179.98)),true);
  assert.equal(planetDemStatus().active,4);
  near(demDetail(-3.05,179.99999999999).height,200,1e-4);
  near(demDetail(-3.05,-180).height,200);
  near(demDetail(-3,-180).height,600);
  near(demDetail(-3,180).height,600);
  near(demDetail(-2.98,179.98).height,900);
  assert.equal(await load(position(-3.01,-179.98)),true);
  near(demDetail(-3.05,-180).height,200);
  assert.equal(await load(sahara),true);
  assert.equal(demDetail(24.3,9.5),null);
  assert.ok(demDetail(24.3,9.5+1/1200).weight<.05);
  near(demDetail(24.3,9.5+9/1200).weight,1);
  near(demDetail(24.3,9.5+1/1200).height,600);
});

test('Duplicates, malformed files and stale results never replace a good selection',async t=>{
  t.after(closePlanetDEM);
  const good=flat('N24E009.hgt',987);
  selectPlanetDEM([good]);
  assert.equal(await load(sahara),true);
  for(const selection of [[good,good],[{name:'N23E102.hgt',size:5}],[{name:'N90E008.hgt',size:good.size}],
    [{name:'N24E180.hgt',size:good.size}],[{name:'relief.hgt',size:good.size}],[]]){
    assert.throws(()=>selectPlanetDEM(selection),RangeError);
    assert.equal(demDetail(sahara.lat,sahara.lon).height,987);
  }
  let resolve;
  const old={name:good.name,size:good.size,slice(){return {arrayBuffer:()=>new Promise(done=>{resolve=done;})};}};
  selectPlanetDEM([old]);
  updatePlanetDEM(sahara);
  assert.equal(planetDemStatus().loading,true);
  selectPlanetDEM([flat('N24E009.hgt',321)]);
  updatePlanetDEM(sahara);
  resolve(new ArrayBuffer(0));
  await settle();
  assert.equal(await load(sahara),true);
  assert.equal(demDetail(sahara.lat,sahara.lon).height,321);
  assert.equal(planetDemStatus().errors,0);
  selectPlanetDEM(null);
  assert.equal(planetDemStatus().total,0);
  assert.equal(hasPlanetDEM(),true);
  assert.equal(updatePlanetDEM(sahara),true);
  assert.equal(hasPlanetDEM(),false);
  selectPlanetDEM([{name:good.name,size:good.size,slice(){return new Blob();}}]);
  await load(sahara);
  assert.equal(planetDemStatus().errors,1);
  assert.equal(hasPlanetDEM(),false);
  assert.equal(demDetail(sahara.lat,sahara.lon),null);
});

test('Imported elevations yield to inland water and blend back into the permanent regional survey',async t=>{
  t.after(closePlanetDEM);
  const vaduz=position(47.14,9.52);
  const original=demDetail(vaduz.lat,vaduz.lon);
  selectPlanetDEM([flat('N46E006.hgt',800),flat('N47E009.hgt',555)]);
  await load(position(46.45,6.53));
  assert.equal(demDetail(46.45,6.53).height,800);
  const lake=surfacePoint(46.45,6.53);
  assert.equal(lake.height,372);
  assert.equal(lake.wet,true);
  await load(vaduz);
  assert.equal(demDetail(vaduz.lat,vaduz.lon).height,555);
  assert.deepEqual(withoutPlanetDEM(()=>demDetail(vaduz.lat,vaduz.lon)),original);
  closePlanetDEM();
  assert.deepEqual(demDetail(vaduz.lat,vaduz.lon),original);
  assert.equal(planetDemStatus().total,0);
});


test('The local HGT reader allocates a distance byte only when needed, including a hole between old blocks',async t=>{
  t.after(closePlanetDEM);
  assert.equal(hgtAt(52.543,13.392),'N52E013.hgt');
  assert.equal(hgtAt(-3.1,-.01),'S04W001.hgt');
  assert.equal(hgtAt(.1,180),'N00W180.hgt');
  assert.equal(hgtAt(90,1),null);
  const bytes=1097*1097;
  const dense=tile('N24E009.hgt',(x,y)=>x+y,3600);
  selectPlanetDEM([dense]);
  await load(sahara);
  assert.equal(planetDemStatus().bytes,2*bytes);
  const region=tile('N24E009.hgt',(x,y)=>x===1800&&y===2520?-32768:x+y,3600);
  selectPlanetDEM([region]);
  await load(sahara);
  assert.equal(planetDemStatus().bytes,3*bytes);
  assert.equal(demDetail(sahara.lat,sahara.lon),null);
  for(const sign of [-1,1]){
    const hit=demDetail(sahara.lat,sahara.lon+sign*4/3600);
    near(hit.weight,.5);
    near(hit.height,4320+sign*4);
    near(demDetail(sahara.lat,sahara.lon+sign*8/3600).weight,1);
  }
  t.diagnostic('1″ HGT · '+2*bytes+' bytes dense · '+3*bytes+' bytes with voids');
});

test('Half-arcsecond HGT reads 7201 posts per side in bounded strips',async t=>{
  t.after(closePlanetDEM);
  const a=tile('N24E009.hgt',(x,y)=>x+y,7200);
  selectPlanetDEM([a]);
  assert.equal(await load(sahara),true);
  assert.deepEqual(demDetail(sahara.lat,sahara.lon),{height:8640,weight:1,resolutionM:15,source:'HGT local'});
  assert.ok(a.stats.max<=1048576);
  assert.ok(a.stats.total<a.size/2);
});
