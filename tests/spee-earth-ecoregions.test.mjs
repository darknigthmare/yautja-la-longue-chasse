import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync,deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import atlas from '../app/game/spee/data/ecoregions.json' with {type:'json'};
import {createHabitats,decodeHabitat,overviewHabitat,habitatTile,ecoZones,habitatNames} from '../app/game/spee/earthEcoregions.ts';

const raw=f=>readFileSync(new URL('../public/game/spee/'+f.file,import.meta.url));
const read=async f=>new Blob([raw(f)]);
const view=(lat,lon)=>({lat,lon,agl:900,onFoot:false,landing:false});
async function ready(m){
  // DecompressionStream runs in the worker pool. A fixed number of event
  // loop turns can elapse before that pool gets its next slice of CPU.
  const limit=performance.now()+5000;
  while(!m.status().pending&&m.status().loading&&performance.now()<limit)await wait(2);
  assert.ok(m.status().pending,JSON.stringify(m.status()));
}
async function reach(m,p){
  m.update(p);
  for(let i=0;i<4&&m.status().loading;i++){await ready(m);m.update(p);}
}

test('RESOLVE · tous les fichiers, débuts de plages et codes du globe',()=>{
  assert.equal(ecoZones.length,847);
  assert.match(atlas.license,/CC BY 4.0/);
  const seen=new Set(),biomes=new Set();
  let cells=0,bytes=0;
  assert.equal(Object.keys(atlas.files).length,463);
  for(const [id,f] of Object.entries(atlas.files)){
    assert.equal(f.file,'relief/habitats-'+id.padStart(3,'0')+'.bin');
    const data=raw(f);
    assert.equal(data.length,f.size);
    bytes+=f.size;
    assert.equal(createHash('sha256').update(data).digest('hex'),f.sha256);
    const indices=inflateSync(data);
    assert.equal(indices.length,f.count*4);
    assert.ok(f.count<=40000);
    let at=atlas.side**2,prev=-1;
    for(let i=f.count-1;i>=0;i--){
      const word=indices.readUInt32LE(i*4),k=word&1023,start=word>>>10;
      assert.ok(k<=847&&k!==prev&&start<at);
      if(k){
        const zone=ecoZones[k-1];
        assert.ok(zone.name&&zone.realm&&zone.title===habitatNames[zone.biome]);
        cells+=at-start;seen.add(zone.id);biomes.add(zone.biome);
      }
      at=start;prev=k;
    }
    assert.equal(at,0);
  }
  assert.equal(seen.size,847);
  assert.equal(biomes.size,14);
  assert.equal(bytes,6974686);
  assert.equal(cells,307141837);
});

test('RESOLVE · cinq théâtres, une limite affinée au Léman, les îles, les pôles et le méridien de changement de date',async()=>{
  const m=createHabitats(read);
  for(const [lat,lon,id,biome] of [[-16.52,126.28,186,7],[-19.42,22.64,76,9],[25.52,-80.84,581,9],[22.04,89.38,323,14],
    [-16.3,-57.81,584,9],[-39.34,176.1,171,4],[-3.4,139.5,148,1],[46.41039,6.53217,686,4]]){
    const p=view(lat,lon);
    const approx=overviewHabitat(lat,lon);
    assert.equal(approx.id,id===686?689:id);
    await reach(m,p);
    assert.ok(m.fine(lat,lon));
    assert.equal(m.at(lat,lon).id,id);assert.equal(m.at(lat,lon).biome,biome);
    assert.equal(m.at(lat,lon+360)?.id,id);
    assert.ok(m.status().tiles<=4&&m.status().bytes<=640000);
  }
  assert.ok(m.status().evicted>=4);
  for(const lat of [-90,-70,-1,0,50,73,90]){
    assert.deepEqual(habitatTile(lat,-180),habitatTile(lat,180));
    assert.equal(m.at(lat,-540),m.at(lat,180));
    assert.ok(habitatTile(lat,0).id>=0&&habitatTile(lat,0).id<648);
  }
  assert.equal(m.at(0,0),undefined);
  assert.equal(m.at(NaN,21),undefined);
  assert.equal(m.at(91,0),undefined);
  m.close();
  assert.equal(m.status().bytes,0);
});

test('RESOLVE · aucune installation sous les pieds, un seul décodeur actif, une sélection périmée ne revient pas',async()=>{
  const seen=[];
  let release;
  const slow=new Promise(r=>{release=r;});
  const m=createHabitats(async(f,signal)=>{
    seen.push({f,signal});
    if(seen.length===1)await slow;
    return read(f);
  });
  const a=view(-16.52,126.28),b=view(46.41039,6.53217);
  for(let i=0;i<12;i++)m.update(a);
  assert.equal(seen.length,1);
  m.update(b);release();await ready(m);
  assert.equal(seen[0].signal.aborted,true);
  assert.equal(m.update({...b,onFoot:true}),false);
  assert.equal(m.update({...b,landing:true}),false);
  assert.equal(m.status().tiles,0);
  assert.equal(m.at(b.lat,b.lon).id,689);
  assert.ok(m.update(b));assert.equal(m.at(b.lat,b.lon).id,686);
  assert.equal(m.fine(a.lat,a.lon),false);
  m.close();
});

test('RESOLVE · décompression bornée et refus des plages malformées',async()=>{
  const abort=new AbortController();
  const fake=(words,count=words.length)=>{
    const data=Buffer.alloc(words.length*4);
    words.forEach((v,i)=>data.writeUInt32LE(v,i*4));
    const blob=new Blob([deflateSync(data)]);
    return decodeHabitat({count,size:blob.size},abort.signal,async()=>blob);
  };
  for(const [words,n] of [[[1024]],[[1000]],[[1,2]],[[1,4096,1024]],[[1,atlas.side**2*1024]],[[0],2],[[1,1024],1],[[1],40001]])
    await assert.rejects(fake(words,n));
  abort.abort();
  await assert.rejects(fake([1]),{name:'AbortError'});
});
