import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PlanetEcology,animalName,ecologySight} from '../app/game/spee/planetEcology.ts';
import {PlanetFauna} from '../app/game/spee/PlanetFauna.ts';
import {lifeCycle} from '../app/game/spee/planetLife.ts';
import {surfaceHeight,surfacePoint,surfaceBiome} from '../app/game/spee/planetSurface.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {fieldRecord,individualKey,archiveEntries} from '../app/game/spee/planetJournal.ts';
import {localGuild,regionalBand} from '../app/game/spee/regionalWildlife.ts';
import {mammals,occurrences,rangeCell} from '../app/game/spee/regionalSpecies.ts';
import {regionalFiles} from '../app/game/spee/earthModels.ts';
import {footprints} from '../app/game/spee/regionalTracks.ts';
import {measured} from '../app/game/spee/regionalMeasures.ts';
import {earthHabitats} from '../app/game/spee/earthEcoregions.ts';
import census from '../app/game/spee/data/mammals.json' with {type:'json'};
import shapes from '../app/game/spee/data/regionalShapes.json' with {type:'json'};

function view(lat=-20.25,lon=44.4){
  return {lat,lon,altitude:surfaceHeight(lat,lon),heading:0,pitch:0,jd:START_JD,
    agl:0,thermal:false,onFoot:true,cloak:true,third:false,ship:null,time:1,dt:0,speed:0};
}

test('SPEE · les cellules GBIF conservent leurs totaux sans entrée ponctuelle',()=>{
  let cells=0,all=0;
  const ids=new Set();
  assert.equal(census.filter.license,'CC0_1_0');
  assert.equal(census.filter.hasGeospatialIssue,'false');
  assert.equal(census.rows,128);
  assert.equal(regionalFiles.length,89);
  assert.deepEqual(new Set(regionalFiles),new Set(Object.keys(mammals)));
  assert.deepEqual(new Set(regionalFiles),new Set(Object.keys(shapes)));
  for(const [name,row] of Object.entries(census.records)){
    assert.equal(ids.has(row.key),false,name);
    ids.add(row.key);
    let at=-1,hits=0;
    for(const [key,n] of row.cells){
      assert.ok(key>at&&key<32768&&Number.isInteger(key)&&Number.isSafeInteger(n)&&n>0);
      assert.equal(occurrences(name,key),n);
      const lat=(Math.floor(key/256)+.5)*180/128-90,lon=(key%256+.5)*180/128-180;
      assert.equal(rangeCell(lat,lon),key);
      assert.equal(rangeCell(lat,lon+360),key);
      hits+=n;at=key;cells++;
    }
    assert.equal(hits,row.total);
    all+=hits;
  }
  assert.equal(cells,7389);
  assert.equal(all,299352);
  assert.equal(occurrences('maki-roux',rangeCell(-20.25,44.4)),4);
  assert.equal(rangeCell(71,180),rangeCell(71,-180));
  assert.equal(rangeCell(90,180),32512);
  assert.equal(rangeCell(-90,-180),0);
});

test('SPEE · les îles, domaines et milieux humides filtrent les rencontres avant pondération',()=>{
  const roster=(lat,lon,biome='grass',fresh=false,altitude=14)=>
    localGuild({lat,lon,biome,altitude,fresh},'deer');
  assert.deepEqual(roster(-20.25,44.4).prey,['maki-roux']);
  assert.deepEqual(roster(-23.19,44.86).prey,['maki-catta']);
  assert.deepEqual(roster(-16.52,126.28).hunters,['dingo']);
  assert.ok(roster(-25.345,131.036,'desert').prey.includes('kangourou-roux'));
  assert.ok(roster(-19.42,22.64).prey.includes('elephant'));
  assert.ok(roster(22.04,89.38).hunters.includes('tigresse-du-delta'));
  assert.equal(roster(25.52,-80.84,'wetland').prey.includes('capybara'),false);
  assert.ok(roster(-16.3,-57.81,'wetland').prey.includes('capybara'));
  assert.ok(roster(38.125,-86.375,'forest',true).prey.includes('castor'));
  assert.equal(roster(38.125,-86.375,'forest').prey.includes('castor'),false);
  assert.ok(roster(47.125,13.125,'mountain',false,2260).prey.includes('bouquetin'));
  assert.equal(roster(48.86,2.35).prey.includes('bouquetin'),false);
  assert.deepEqual(roster(0,0,'ocean').prey,[]);
  assert.deepEqual(roster(-85,0,'ice').prey,[]);
  assert.deepEqual(roster(71,180),roster(71,-180));
  for(let i=0;i<100;i++){
    const hunter=regionalBand({lat:69,lon:24,altitude:280,biome:'grass'},'reindeer',i/100,.021,false);
    if(hunter?.predator==='renard-arctique')assert.equal(hunter.kind,'lemming');
  }
});

test('SPEE · l’identité de Morondava suit un individu, ses empreintes, la visée et le carnet',()=>{
  const field=new PlanetEcology(),f=view();
  const scene=field.update(f);
  assert.ok(scene.animals.length>0&&scene.tracks.length>0);
  assert.ok(scene.animals.every(a=>a.kind==='maki-roux'));
  const track=scene.tracks.find(t=>scene.animals.some(a=>a.id===t.id));
  const animal=scene.animals.find(b=>b.id===track.id);
  assert.equal(animal.kind,track.kind);
  assert.equal(animalName(track),'Maki à front roux');
  const record=fieldRecord(f,'scan',{kind:'animal',target:animal});
  const print=fieldRecord(f,'scan',{kind:'track',target:track});
  assert.equal(print.label,'Empreinte · Maki à front roux');
  assert.equal(record.species,'maki-roux');
  assert.equal(individualKey(record),individualKey(print));
  assert.notEqual(individualKey({...record,species:undefined}),individualKey(print));
  const saved=archiveEntries(JSON.parse(JSON.stringify([record,print])));
  assert.deepEqual(saved,[record,print]);
  assert.deepEqual(archiveEntries([{...record,species:'constructor'},{...record,species:[]},
    {...record,species:'lion'},{...record,individual:undefined}]),[]);
  const target={...advanceGeo(f,0,2.5),id:animal.id,kind:'maki-roux',species:'deer',
    altitude:f.altitude,distance:2.5,scale:1};
  const aim={...f,pitch:Math.atan2(measured['maki-roux'].trunk-1.86,target.distance)};
  assert.equal(ecologySight(aim,{animals:[target],tracks:[]}).target.id,target.id);
  assert.equal(ecologySight(aim,{animals:[{...target,kind:'girafe'}],tracks:[]}),null);
  field.update(view(-19.42,22.64));
  assert.deepEqual(field.update(f),scene);
});

test('SPEE · un éléphant ne produit pas une cohorte annuelle et les naissances australes passent décembre',()=>{
  const elephant={...view(-19,22),id:'15-3-2',biome:'grass',size:4,clock:.1,species:'deer',kind:'elephant'};
  const time=y=>(Date.UTC(y,11,30)-946728000000)/1000;
  const births=new Set(Array.from({length:8},(_,i)=>lifeCycle(elephant,time(2024+i),[]).birth));
  assert.equal(births.size,2);
  const a=lifeCycle({...elephant,kind:'gnou'},time(2024),[]);
  assert.equal(new Date(a.birth*1000+946728000000).toISOString().slice(0,7),'2024-02');
});

test('SPEE · chaque silhouette possède ses contacts, une UV déjà cuite et deux modes de masque',t=>{
  const renderer=new PlanetFauna();
  t.after(()=>renderer.dispose());
  const f=view(),place=advanceGeo(f,0,7),here={...place,species:'deer',state:'walk',speed:2,
    altitude:surfaceHeight(place.lat,place.lon),distance:7,id:'2-1-0-0',heading:0,scale:1};
  const kinds=new Set();
  for(const kind of regionalFiles){
    const metric=measured[kind],{n,mesh}=shapes[kind],raw=Buffer.from(mesh,'base64');
    const indices=raw.subarray(n*7);
    assert.ok(n>35&&n<=255&&indices.length>0&&indices.length<=900&&indices.length%3===0,kind);
    assert.ok(indices.every(i=>i<n),kind);
    assert.ok(metric.levels[0]<metric.levels[1]&&metric.levels[1]<metric.levels[2],kind);
    const contact=footprints[mammals[kind].print];
    kinds.add(mammals[kind].print);
    assert.ok(contact.length<=7&&contact.flat().every(Number.isFinite));
    const a=Object.freeze({...here,kind});
    for(const thermal of [false,true]){
      renderer.update({...f,thermal},{animals:[a],tracks:[{...a,strength:1,left:true,age:10}]});
      const shape=renderer.root.getObjectByName('fauna-'+kind);
      assert.ok(shape.visible&&shape.count===1,kind);
      assert.equal(!!shape.material.isShaderMaterial,thermal);
      const attrib=shape.geometry.attributes;
      for(const field of ['stride','ground','posture','position','color','normal'])
        assert.ok(attrib[field].array.every(Number.isFinite),kind+' '+field);
      assert.equal(renderer.root.getObjectByName('fauna-prints').count,contact.length);
      const matrix=new T.Matrix4();
      shape.getMatrixAt(0,matrix);
      assert.ok(matrix.determinant()>.99);
      assert.ok(new T.Vector3(0,0,1).transformDirection(matrix).z<-.99,kind+' faces north');
      assert.ok(renderer.lod.root.children.length<=12);
      assert.ok(renderer.herd.size<=12);
    }
  }
  assert.equal(kinds.size,Object.keys(footprints).length);
  renderer.update({...f,agl:9000});
  assert.equal(renderer.root.visible,false);
});

test('SPEE · un changement de cap garde le téléchargement local et écarte la géométrie hors vue',t=>{
  const renderer=new PlanetFauna();
  t.after(()=>renderer.dispose());
  const f=view();
  const a={...advanceGeo(f,0,8),altitude:f.altitude,distance:8,heading:0,species:'deer',kind:'girafe',
    speed:0,state:'alert',id:'1-23-45-1',scale:1};
  const scene={animals:[a],tracks:[]};
  let r;
  renderer.update(f,scene,{lod:()=>0,sphereVisible:(_x,_y,_z,radius)=>{r=radius;return false;}});
  assert.ok(r>4.9);
  assert.equal(renderer.stats.resident,1);
  assert.equal(renderer.stats.drawn,0);
  assert.equal(renderer.herd.size,1);
  assert.ok(!renderer.root.getObjectByName('fauna-girafe'));
  renderer.update(f,scene,{lod:()=>0,sphereVisible:()=>true});
  assert.ok(renderer.root.getObjectByName('fauna-girafe').visible);
  assert.equal(renderer.stats.drawn,1);
});

if(process.env.SPEE_EARTH_ALL==='1'){
  test('SPEE · parcours global des grilles régionales et des berges sèches',()=>{
    const seen=new Set(),zones=new Set();
    for(let lat=-57.875;lat<75;lat+=.5)for(let lon=-179.875;lon<180;lon+=.5){
      const region=earthHabitats.at(lat,lon);
      if(!region)continue;
      const s=surfacePoint(lat,lon);
      if(s.wet||s.height>4300||s.shore<12)continue;
      zones.add(region.id);
      const biome=surfaceBiome(lat,lon,s.height,false);
      const site={lat,lon,biome,altitude:s.height,fresh:!!s.inland&&s.shore<180};
      const stock=biome==='mountain'?'ibex':biome==='desert'?'gazelle':
        biome==='wetland'||(biome==='forest'&&lon%1>.5)?'boar':'deer';
      for(let i=0;i<5;i++){
        const pair=regionalBand(site,stock,i/5,.0133*i,false);
        if(pair)seen.add(pair.kind);
        if(pair?.predator)seen.add(pair.predator);
      }
    }
    assert.ok(zones.size>=750);
    assert.deepEqual(seen,new Set(regionalFiles));
  });
}
