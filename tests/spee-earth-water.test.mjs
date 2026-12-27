import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {streamedRegions,noteTile,waterRevision} from '../app/game/spee/streamedRegions.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';
import {tileBank} from '../app/game/spee/planetBanks.ts';
import {planetDemRevision} from '../app/game/spee/planetDEM.ts';
import {readVectorTile,vectorCell,vectorTileName} from '../app/game/spee/planetVector.ts';
import {StreetStream} from '../app/game/spee/planetStreets.ts';

// A tile of the plain of Beauce, far from every bundled river, lake and shore.
const {x,y}=vectorCell(48.2,1.7),cell={x:Math.floor(x),y:Math.floor(y)};
const metre=1/111320;
function survey(t,at,patch){
  const data={...readVectorTile(at,new Uint8Array()),hydro:true,...patch};
  streamedRegions.set(data.id,data);t.after(()=>streamedRegions.delete(data.id));
  return data;
}
const box=(w,s,e,n)=>[[w,s],[e,s],[e,n],[w,n]];
const blank=readVectorTile(cell,new Uint8Array()),[west,south,east,north]=blank.bounds,[lon,lat]=blank.origin,wide=metre/Math.cos(lat*Math.PI/180);

test('a mapped river is wet within its true banks, lies in its bed and meets them without a step',t=>{
  const before=surfacePoint(lat,lon);
  assert.equal(before.wet,false);
  survey(t,cell,{water:[{id:'r',kind:'river',ring:box(west,lat-20*metre,east,lat+20*metre)}]});
  const middle=surfacePoint(lat,lon);
  assert.ok(middle.wet&&middle.inland==='river');
  assert.ok(Math.abs(middle.shore+20)<.1,String(middle.shore));
  assert.ok(middle.height<before.height&&middle.height>before.height-12);
  assert.ok(surfacePoint(lat+19.9*metre,lon).wet&&!surfacePoint(lat+20.1*metre,lon).wet);
  for(let d=20.02,last=surfacePoint(lat+19.98*metre,lon).height;d<90;d+=.5){
    const p=surfacePoint(lat+d*metre,lon);
    assert.ok(p.height>=last-.6&&p.height-last<1.2,d+' m · '+last+' → '+p.height);last=p.height;
  }
  // The edge of the file closes the polygon and is no bank.
  assert.ok(surfacePoint(lat,west+.5*wide).shore<-19);
});

test('sea level is zero, islands stay dry, and a tile without water overrules the coarse world',t=>{
  const island=box(lon-60*wide,lat-60*metre,lon+60*wide,lat+60*metre);
  survey(t,cell,{water:[{id:'s',kind:'ocean',ring:box(west,south,east,north),holes:[island]}]});
  assert.deepEqual([surfacePoint(lat+200*metre,lon).height,surfacePoint(lat+200*metre,lon).wet],[0,true]);
  const land=surfacePoint(lat,lon);
  assert.ok(!land.wet&&land.height>0);
  assert.ok(surfacePoint(lat+59.9*metre,lon).height<.2);
  // In the middle of the North Sea a surveyed platform of land would be land.
  const sea=vectorCell(56,3),at={x:Math.floor(sea.x),y:Math.floor(sea.y)};
  assert.equal(surfacePoint(56,3).wet,true);
  const polder=survey(t,at,{});
  assert.equal(surfacePoint(polder.origin[1],polder.origin[0]).wet,false);
});

test('banks are read across the border of two tiles, and an unread tile keeps the world survey',t=>{
  const next={x:cell.x+1,y:cell.y},other=readVectorTile(next,new Uint8Array());
  survey(t,cell,{});
  survey(t,next,{water:[{id:'l',kind:'lake',ring:box(east+30*wide,south,other.bounds[2],north)}]});
  const p=surfacePoint(lat,east-10*wide);
  assert.ok(!p.wet&&Math.abs(p.shore-40)<.2,String(p.shore));
  streamedRegions.get(other.id).hydro=false;
  assert.equal(surfacePoint(lat,east+200*wide).inland,undefined);
  assert.equal(surfacePoint(lat,east+200*wide).wet,false);
});

test('water that comes in or leaves moves the revision of the ground, dry tiles do not',()=>{
  const from=planetDemRevision(),mine=waterRevision();
  noteTile(blank,1);assert.equal(planetDemRevision(),from);
  noteTile({...blank,water:[{id:'w',ring:[]}]},1);
  assert.equal(planetDemRevision(),from+1);assert.equal(waterRevision(),mine+1);
});

test('on foot the towns ahead come in, none under the walker, and none behind him leaves',async t=>{
  const real=globalThis.fetch;t.after(()=>{globalThis.fetch=real;tiles.close();});
  globalThis.fetch=async url=>new Response(String(url).endsWith('/planet')
    ?JSON.stringify({tiles:['https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf']}):new Uint8Array([]));
  let now=1e6;const clock=performance.now;performance.now=()=>now;t.after(()=>{performance.now=clock;});
  const tiles=new StreetStream(),fly={lat,lon,agl:300,speed:0,onFoot:false,landing:false,auto:false,target:null},walk={...fly,agl:0,onFoot:true};
  const run=async(f,n=60)=>{for(let i=0;i<n;i++){now+=400;tiles.update(f);await tick();}};
  tiles.select('world');
  await run(walk);
  assert.equal(streamedRegions.size,0,'nothing appears around a walker who landed without a map');
  await run(fly);
  assert.equal(streamedRegions.size,9);
  assert.ok([...streamedRegions.values()].every(s=>s.hydro));
  // Two tiles further east, on foot.
  const step=east-west,behind=vectorTileName(cell.x-1,cell.y);
  await run({...walk,lon:lon+step});await run({...walk,lon:lon+2*step});
  assert.equal(streamedRegions.size,15);
  assert.ok(streamedRegions.has(behind));
  // Back in flight the window closes on nine again.
  await run({...fly,lon:lon+2*step});
  assert.equal(streamedRegions.size,9);assert.ok(!streamedRegions.has(behind));
});

test('a sea and a river mapped over each other stay water, with no bank between them',t=>{
  const at=(east,north)=>[blank.origin[0]+east/(111320*Math.cos(blank.origin[1]*Math.PI/180)),blank.origin[1]+north/110574];
  const box=(w,s,e,n)=>[at(w,s),at(e,s),at(e,n),at(w,n)];
  const data={...blank,id:'estuary',hydro:true,water:[{id:'a',kind:'river',ring:box(-300,-200,120,200)},{id:'b',kind:'ocean',ring:box(-60,-200,400,200)}]};
  streamedRegions.set(data.id,data);t.after(()=>streamedRegions.delete(data.id));
  const bank=(e,n)=>{const [lon,lat]=at(e,n);return tileBank(lat,lon);};
  assert.equal(bank(30,0).kind,'ocean');assert.ok(bank(30,0).shore<-90);
  assert.ok(bank(-59,0).shore<-90);assert.ok(bank(121,0).shore<-90);
  assert.equal(bank(-200,0).kind,'river');
  assert.ok(bank(30,230).shore>28&&bank(30,230).shore<32);
});
