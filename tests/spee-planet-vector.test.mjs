import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {gzipSync} from 'node:zlib';
import {readVectorTile,streamVectorTile,vectorCell,vectorLimit,vectorTileName} from '../app/game/spee/planetVector.ts';
import {StreetStream,streetWindow,streetFiles} from '../app/game/spee/planetStreets.ts';
import {streamedRegions,cityRoof} from '../app/game/spee/planetObstacles.ts';

// Tiny independent MVT 2.1 writer. No network, external fixtures or generated tiles.
const bit=n=>n<128?[n]:[(n&127)|128,...bit(Math.floor(n/128))];
const num=(k,value)=>[...bit(8*k),...bit(value)];
const field=(k,bytes)=>[...bit(8*k+2),...bit(bytes.length),...bytes];
const str=(k,text)=>field(k,new TextEncoder().encode(text));
const zig=n=>n<0?-2*n-1:2*n;
function geometry(type,parts) {
  let x=0,y=0;
  const bytes=[];
  for(const path of parts){
    for(let i=0;i<path.length;i++){
      if(i===0)bytes.push(9);
      if(i===1)bytes.push(...bit(8*(path.length-1)+2));
      const [a,b]=path[i];
      bytes.push(...bit(zig(a-x)),...bit(zig(b-y)));
      x=a;y=b;
    }
    if(type===3)bytes.push(15);
  }
  return bytes;
}
function layer(name,features,keys=[],values=[],extent=4096){
  const body=[...num(15,2),...str(1,name),...num(5,extent)];
  for(const {type,tags=[],parts,raw} of features){
    body.push(...field(2,[...num(3,type),...field(2,tags),...field(4,raw??geometry(type,parts))]));
  }
  for(const key of keys)body.push(...str(3,key));
  for(const value of values)body.push(...field(4,typeof value==='number'?num(4,value):str(1,value)));
  return field(3,body);
}

const cell={x:8801,y:5371};
const square=[[1600,1600],[2500,1600],[2500,2500],[1600,2500]];
const courtyard=[[2000,2000],[2000,2100],[2100,2100],[2100,2000]];
const building={type:3,parts:[square,courtyard],tags:[0,0]};
const line={type:2,parts:[[[-50,50],[1800,200],[4300,800]]],tags:[0,0]};
const blank=readVectorTile(cell,new Uint8Array());
const f={lon:blank.origin[0],lat:blank.origin[1],agl:220,speed:30,onFoot:false,landing:false,auto:false,target:null};
const block=Uint8Array.from(layer('building',[building],['render_height'],[45]));
const tileName='14-8801-5371.pbf';

function stream(t) {
  const tiles=new StreetStream();
  t.after(()=>tiles.close());
  return tiles;
}

async function settle(tiles){
  const end=Date.now()+5000;
  while(tiles.status().loading){
    assert.ok(Date.now()<end,'stream did not settle');
    await tick();
  }
}

test('Web Mercator window centres on the requested tile and crosses 180° without a duplicate or polar overflow',()=>{
  const p=vectorCell(f.lat,f.lon);
  assert.ok(Math.abs(p.x-8801.5)<1e-8&&Math.abs(p.y-5371.5)<1e-8);
  assert.equal(vectorTileName(8801,5371),'14/8801/5371');
  assert.equal(streetWindow(f.lat,f.lon)[0].key,'14/8801/5371');
  assert.deepEqual(vectorCell(12,-180),vectorCell(12,180));
  const edge=streetWindow(0,179.99999);
  assert.equal(new Set(edge.map(t=>t.key)).size,9);
  assert.ok(edge.some(t=>t.x===0));
  assert.equal(streetWindow(85.051128,0).length,6);
  assert.equal(streetWindow(-85.051128,0).length,6);
  assert.deepEqual(streetWindow(89,0),[]);
  assert.equal(vectorCell(0,Infinity),null);
});

test('MVT polygons preserve courtyards, clip an overlap, bound heights and discard tunnels and unsupported classes',()=>{
  const across=[[-500,300],[100,300],[100,500],[-500,500]];
  const bytes=Uint8Array.from([
    ...layer('building',[building,{...building,tags:[0,1],parts:[across]},{...building,tags:[],parts:[square]}],
      ['render_height'],[45,1200]),
    ...layer('transportation',[line,{...line,tags:[0,0,1,1]},{...line,tags:[0,2]}],
      ['class','brunnel'],['primary','tunnel','ferry']),
    ...layer('road',[line,{...line,tags:[0,0,1,1]}],['class','structure'],['service','tunnel']),
    ...layer('water',[building,{...building,tags:[0,1]},{...building,tags:[1,2]}],['class','intermittent'],['river','swimming_pool',1]),
  ]);
  const out=readVectorTile(cell,bytes);
  assert.deepEqual(out.buildings.map(b=>b.height),[45,850,9]);
  assert.equal(out.buildings[0].holes[0].length,4);
  assert.equal(out.water.length,1);
  assert.deepEqual(out.water.map(w=>w.kind),['river']);
  assert.deepEqual(out.roads.map(r=>r.width),[10,10,4,4]);
  const [west,south,east,north]=out.bounds;
  assert.equal(out.roads[0].line[0][0],west);
  assert.equal(out.roads[1].line[1][0],east);
  assert.equal(out.buildings[1].ring.filter(([x])=>x===west).length,2);
  for(const {ring} of out.buildings)for(const [x,y] of ring)assert.ok(x>=west&&x<=east&&y>=south&&y<=north);
  const neighbor=readVectorTile({...cell,x:cell.x+1},new Uint8Array());
  assert.equal(neighbor.bounds[0],east);
});

test('Reject damaged varints, lengths, commands, tags, extents and addresses before publishing a tile',()=>{
  for(const bytes of [[128],[26,100,1],Array(11).fill(128),[7],
    layer('building',[{...building,tags:[7,7]}]),
    layer('building',[{...building,tags:[],raw:[9,0,0,3]}]),
    layer('building',[{...building,tags:[],raw:[10,0,0]}]),
    layer('building',[{...building,tags:[],parts:[[[12500,0],[1,1],[0,1]]]}]),
    layer('building',[],[],[],0)
  ])assert.throws(()=>readVectorTile(cell,Uint8Array.from(bytes)),RangeError);
  for(const p of [{x:2.5,y:1},{x:0,y:-1},{x:0,y:16384}]){
    assert.throws(()=>readVectorTile(p,block),RangeError);
  }
  assert.throws(()=>readVectorTile(cell,new Uint8Array(vectorLimit+1)),RangeError);
});

const lean=bytes=>streamVectorTile(cell,bytes,new AbortController().signal,undefined,undefined,true);
test('A dense tile caps points, building count and road segments independently, lower on small machines',async()=>{
  const roads=layer('transportation',Array(1100).fill(line),['class'],['minor']);
  const buildings=layer('building',Array(1600).fill(building),['height'],[10]);
  const bytes=Uint8Array.from([...buildings,...roads]),whole=readVectorTile(cell,bytes);
  assert.equal(whole.buildings.length,1600);
  assert.equal(whole.roads.length,2200);
  const tile=await lean(bytes);
  assert.equal(tile.buildings.length*8,12000);
  assert.equal(tile.roads.length,2000);
  const small=layer('building',Array(2100).fill({...building,parts:[square],tags:[]}));
  assert.equal((await lean(Uint8Array.from(small))).buildings.length,2000);
  const city=layer('building',Array(16100).fill({...building,parts:[square],tags:[]}));
  assert.equal(readVectorTile(cell,Uint8Array.from(city)).buildings.length,16000);
});

test('A town kept in one single feature is read whole',()=>{
  // Hanoi, Marrakech, Tokyo: every house of unknown height shares one feature of more than 128 KiB.
  const parts=Array.from({length:9000},(_,i)=>{const x=i%95*43,y=Math.floor(i/95)*43;return [[x,y],[x+30,y],[x+30,y+30],[x,y+30]];});
  const bytes=layer('building',[{...building,parts,tags:[0,0]}],['render_height'],[5]);
  assert.ok(bytes.length>65536);
  const town=readVectorTile(cell,Uint8Array.from(bytes)).buildings;
  assert.equal(town.length,9000);
  assert.ok(town.every(b=>b.height!==5),'no house keeps the height written for want of a survey');
});

test('an outline surveyed part by part gives way to its parts, unless they leave most of it bare',()=>{
  const plate=(west,east)=>[[west,1000],[east,1000],[east,3000],[west,3000]];
  const of=parts=>readVectorTile(cell,Uint8Array.from([
    ...layer('building',[{...building,parts:[plate(1000,3000)],tags:[0,0,1,2]},...parts.map(p=>({...building,parts:[p],tags:[0,1]}))],['render_height','hide_3d'],[11,30,1]),
    ...layer('poi',[{type:1,parts:[[[2000,2000]]],tags:[0,0]}],['class'],['place_of_worship']),
  ])).buildings;
  assert.deepEqual(of([plate(1000,2900)]).map(b=>b.height),[30]);
  assert.deepEqual(of([plate(1000,1500)]).map(b=>b.height),[30,11]);
  assert.ok(of([plate(1000,1500)]).every(b=>b.sacred&&b.material==='stone'));
});

test('Local index accepts flat names or folder paths and rejects ambiguous or oversized selections',()=>{
  const first=new File([block],tileName);
  const second={name:'5372.mvt.gz',webkitRelativePath:'atlas/14/8801/5372.mvt.gz',size:128};
  assert.deepEqual([...streetFiles([first,second]).keys()],['14/8801/5371','14/8801/5372']);
  assert.throws(()=>streetFiles([first,first]),/double/);
  assert.throws(()=>streetFiles([{name:tileName,size:vectorLimit+1}]),/4 Mio/);
  assert.throws(()=>streetFiles([{name:'13-8801-5371.mvt'},{name:'14-16384-0.pbf'}]),RangeError);
});

test('Local gzip tiles are deferred during landing and committed singly. A new focus releases geometry and collision data',async t=>{
  const tiles=stream(t);
  tiles.select([new File([gzipSync(block)],tileName+'.gz'),new File([block],'14-8802-5371.mvt')]);
  tiles.update({...f,agl:11});
  assert.equal(tiles.status().loading,0);
  tiles.update({...f,speed:360});
  assert.equal(tiles.status().loading,0);
  tiles.update(f);tiles.update(f);
  await settle(tiles);
  assert.equal(streamedRegions.size,0);
  assert.equal(tiles.update({...f,landing:true}),false);
  assert.equal(tiles.update({...f,onFoot:true}),false);
  assert.equal(streamedRegions.size,0);
  assert.equal(tiles.update(f),true);
  assert.equal(streamedRegions.size,1);
  assert.equal(tiles.update(f),true);
  assert.equal(streamedRegions.size,2);
  const [lon,lat]=streamedRegions.get('14/8801/5371').buildings[0].ring[0];
  assert.ok(cityRoof(lat,lon,.1)>40);
  assert.equal(cityRoof(f.lat,f.lon),null,'central courtyard is dry and open');
  assert.equal(tiles.update({...f,lat:0,lon:0}),true);
  assert.equal(tiles.status().loaded,0);
  assert.equal(cityRoof(lat,lon,.1),null);
});

test('A cancelled read never overwrites a newer source. A decompression overflow and a malformed tile leave no resident',async t=>{
  const tiles=stream(t);
  let deliver;
  tiles.select([{name:tileName,size:10,arrayBuffer:()=>new Promise(resolve=>{deliver=resolve;})}]);
  tiles.update(f);
  assert.equal(tiles.status().loading,1);
  tiles.select([new File([new Uint8Array([128])],tileName)]);
  deliver(block.buffer);
  tiles.update(f);await settle(tiles);tiles.update(f);
  assert.equal(tiles.status().errors,1);
  assert.equal(tiles.status().loaded,0);
  tiles.select([new File([gzipSync(new Uint8Array(vectorLimit+1))],tileName+'.gz')]);
  tiles.update(f);await settle(tiles);tiles.update(f);
  assert.equal(tiles.status().errors,1);
  assert.equal(tiles.status().loaded,0);
});

test('Optional remote transport uses a single catalog, sends no credentials, preloads the target and blocks other origins',async t=>{
  const tiles=stream(t);
  t.mock.method(globalThis.performance,'now',()=>1000);
  const seen=[];
  let pattern='https://tiles.openfreemap.org/planet/fixture/{z}/{x}/{y}.pbf';
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    seen.push({url,options});
    if(url.endsWith('/planet'))return Response.json({tiles:[pattern]});
    return new Response(block);
  });
  const here={...f,lat:0,lon:0,auto:true,speed:450,target:f};
  tiles.update(here);
  assert.equal(seen.length,0);
  tiles.select('world');tiles.update(here);await settle(tiles);tiles.update(here);
  assert.equal(seen.length,2);
  assert.equal(seen[1].url,'https://tiles.openfreemap.org/planet/fixture/14/8801/5371.pbf');
  for(const {options} of seen){
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.equal(options.redirect,'error');
  }
  assert.equal(streamedRegions.size,1);
  pattern='https://wrong.invalid/{z}/{x}/{y}.pbf';
  tiles.select('world');tiles.update(here);await settle(tiles);tiles.update(here);
  assert.equal(tiles.status().loaded,0);
  assert.equal(tiles.status().unavailable,true);
  assert.equal(seen.length,3);
  assert.equal(tiles.status().errors,1);
});

test('OSM tags retain only bounded structural attributes and leave an elevated walkway clear',async t=>{
  const {flightRoof}=await import('../app/game/spee/planetObstacles.ts');
  const crossing=[[2024,2034],[2072,2034],[2072,2062],[2024,2062]];
  const keys=['building:levels','render_min_height','roof:shape','roof:height','building:material','building:colour','roof:colour','name'];
  const values=[5,6,'gabled','2 m','brick','#778899','javascript:PRIVATE','PRIVATE'];
  const tags=keys.flatMap((_,i)=>[i,i]);
  const data=readVectorTile(cell,Uint8Array.from(layer('building',[
    {type:3,parts:[crossing],tags},
    {type:3,parts:[[[-50,70],[80,70],[80,120],[-50,120]]],tags},
  ],keys,values)));
  const [b,clipped]=data.buildings;
  assert.equal(b.height,15);assert.equal(b.minHeight,6);
  assert.equal(b.levels,5);assert.equal(b.roofShape,'gabled');
  assert.equal(b.roofHeight,2);assert.equal(b.material,'brick');
  assert.equal(b.wallColor,'#778899');assert.equal(b.roofColor,undefined);
  assert.equal(clipped.roofShape,undefined);
  assert.equal(JSON.stringify(data).includes('PRIVATE'),false);
  streamedRegions.set(data.id,data);
  t.after(()=>streamedRegions.delete(data.id));
  assert.equal(flightRoof(f.lat,f.lon,.42,2.4),null);
  assert.ok(flightRoof(f.lat,f.lon,9)>0);
});

test('vegetation has a separate budget, clips rings, keeps holes and assigns a boundary tree only once',async t=>{
  const {citySurveys}=await import('../app/game/spee/planetObstacles.ts');
  const stems=[[0,117],[4096,38],[401,400],[401,400],[-20,40]].map(p=>[p]);
  const tree={type:1,parts:stems,tags:[0,0]};
  const data=readVectorTile(cell,Uint8Array.from([
    ...layer('poi',[tree],['class'],['tree']),
    ...layer('natural',[tree],['natural'],['tree']),
    ...layer('landcover',[building],['class'],['wood']),
    ...layer('landuse',[{...building,tags:[0,1]}],['class'],['forest','industrial']),
    ...layer('building',[building],['render_height'],[45]),
  ]));
  assert.equal(data.trees.length,2);
  assert.equal(data.trees[0][0],data.bounds[0]);
  assert.equal(data.buildings[0].id,blank.id.slice(4)+'-0');
  assert.equal(data.parks.length,1);
  assert.equal(data.parks[0].cover,'forest');
  streamedRegions.set(data.id,data);
  t.after(()=>streamedRegions.delete(data.id));
  const d=citySurveys(f.lat,f.lon,10).find(d=>d.id===data.id);
  const mid=d.locate(f.lat,f.lon),wood=d.locate(f.lat+.001,f.lon);
  assert.equal(d.greenAt(mid.x,mid.z),undefined);
  assert.equal(d.greenAt(wood.x,wood.z),'forest');

  const lots=await lean(Uint8Array.from([
    ...layer('natural',[{...tree,parts:Array.from({length:600},(_,i)=>[[i,70]])}],['class'],['tree']),
    ...layer('landuse',Array(310).fill(building),['class'],['orchard']),
    ...layer('building',[building],['render_height'],[45]),
    ...layer('road',[line],['class'],['service']),
  ]));
  assert.equal(lots.parks.length,256);assert.equal(lots.trees.length,512);
  assert.equal(lots.buildings.length,1);assert.equal(lots.roads.length,2);
});

test('bridge segments share a single span while ordinary roads and tunnels keep their existing rules',()=>{
  const parts=[[[24,60],[70,60],[350,65],[510,65]]];
  const bridge={type:2,parts,tags:[0,0,1,1]};
  const data=readVectorTile(cell,Uint8Array.from(layer('transportation',[
    bridge,{...bridge,tags:[0,0,1,2]},line,
  ],['class','brunnel'],['footway','bridge','tunnel'])));
  assert.equal(data.roads.length,3);
  assert.equal(data.roads[0].bridge,true);
  assert.equal(data.roads[0].line.length,4);
  assert.ok(data.roads.slice(1).every(r=>!r.bridge&&r.line.length===2));
});

test('traffic and public entrances match a shared MVT vertex regardless of layer order, without nearest guesses',()=>{
  const ring=[[1600,1600],[2100,1600],[2500,1600],[2500,2500],[1600,2500]];
  const tile=access=>readVectorTile(cell,Uint8Array.from([
    ...layer('building',[{type:3,parts:[ring]}]),
    ...layer('transportation',[{type:2,parts:[[[1500,1100],[2100,1100],[2500,1100]]],tags:[0,0,1,1]}],['class','maxspeed'],['primary','25 mph']),
    ...layer('entrance',[{type:1,parts:[[[2100,1600]]],tags:[0,0,1,1]}],['entrance','access'],['main',access]),
    ...layer('transportation_point',[{type:1,parts:[[[2100,1100]],[[2500,1101]]],tags:[0,0,1,1]}],['highway','crossing'],['crossing','traffic_signals']),
  ]));
  const publicTile=tile('yes');
  assert.equal(publicTile.buildings[0].publicDoor,1);
  assert.equal(publicTile.roads[0].speedKmh,40);
  assert.deepEqual(publicTile.roads[0].crossings,[[1,'lights']]);
  assert.deepEqual(publicTile.roads[1].crossings,[[0,'lights']]);
  assert.equal(tile('private').buildings[0].closed,true);
  assert.equal(tile('private').buildings[0].publicDoor,undefined);
});

test('surface tracks are read as rail, siding, tram or open underground; tunnels stay below',()=>{
  const line=(tags)=>({type:2,parts:[[[100,100],[3000,1200]]],tags});
  const bytes=layer('transportation',[line([0,0]),line([0,0,1,2]),line([0,1,2,3]),line([0,1,2,4]),line([0,0,3,5])],
    ['class','service','subclass','brunnel'],['rail','transit','yard','tram','subway','tunnel']);
  assert.deepEqual(readVectorTile(cell,Uint8Array.from(bytes)).roads.map(r=>r.kind),['rail','siding','tram','metro']);
});

test('names come in French first, then in Latin letters, bounded, with their fame; streets keep their line',()=>{
  const dot=(tags,x=2000)=>({type:1,parts:[[[x,2000]]],tags});
  const tile=readVectorTile(cell,Uint8Array.from([
    ...layer('place',[dot([0,0,1,1,2,2,3,3]),dot([0,0,1,1],5000),dot([0,4,1,5])],['class','name','name:latin','name:fr'],['city','東京','Tokyo','tokyo\n ville','quarter','x'.repeat(61)]),
    ...layer('poi',[dot([0,0,1,1]),dot([0,2,1,3]),dot([0,4,2,5,1,6]),dot([0,4,2,7,1,1])],['class','name','subclass'],['museum','Musée','hospital','Clinique','railway','station','Gare','subway']),
    ...layer('transportation_name',[{type:2,parts:[[[100,100],[900,100]]],tags:[0,0]}],['name'],['rue Haute'])]));
  assert.deepEqual(tile.places.map(p=>[p.kind,p.name,p.fame]),[['city','Tokyo ville',2],['landmark','Musée',0],['landmark','Gare',0]]);
  assert.equal(tile.streets[0].name,'Rue Haute');assert.equal(tile.streets[0].line.length,2);
  assert.equal(readVectorTile(cell,block).places,undefined);
});
