import test from 'node:test';
import assert from 'node:assert/strict';
import {BACKUP_KEY,FIELD_KEY,FieldKit,fieldKit,newKit,readArchive,total,validKit} from '../app/game/spee/fieldKit.ts';
import {baseBlocks,baseRoof,inPlan,localPoint,roomAt,stockLimit,walkSurface} from '../app/game/spee/fieldHabitat.ts';
import {newFlight,stepFlight,landingPad,flightInfo,isPlanetFlight} from '../app/game/spee/planetFlight.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {FieldObjects} from '../app/game/spee/FieldObjects.ts';

const centre={lat:24.3,lon:9.5};
const point=(x,z)=>localPoint(centre,x,z);
const ship={...point(0,40),heading:0};
function post(){
  return {...centre,id:1,outpost:true,stock:{iron:1,quartz:1,carbon:1}};
}
function prepared(){
  return {...newKit(),revision:1,pack:true,bag:{iron:10,quartz:5,carbon:4},sites:[post()]};
}
function at(x=0,z=3.54){
  const f=newFlight(point(x,z),2451545);
  return {...f,ship,onFoot:true,agl:0,altitude:surfaceHeight(f.lat,f.lon),route:[point(0,49)]};
}
function memory(state=prepared()){
  const data=new Map([[FIELD_KEY,JSON.stringify(state)]]);
  return {data,getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
}
const run=(k,f,a)=>k.run(f,{id:1,...a},k.snapshot().revision);
const yes=r=>assert.equal(r.ok,true,r.message);
const no=r=>assert.equal(r.ok,false,r.message);
const build=(k,bay,f=at(0,0))=>run(k,f,{type:'build',bay});
const entrance=at();
function furnished(k){
  yes(build(k,'hall',entrance));
  for(const bay of ['grid','forge','store'])yes(build(k,bay));
}
const drive={forward:1,right:0,lift:0,yaw:0,pitch:0,sprint:false};

test('Habitat · chantier vérifié avant consommation et contrat du sas',()=>{
  const k=new FieldKit(memory());
  no(build(k,'hall',at(0,1.8)));
  no(build(k,'hall',{...entrance,ship:{...point(0,12),heading:0}}));
  no(build(k,'grid',entrance));
  no(build(k,'__proto__',entrance));
  assert.deepEqual(k.snapshot(),prepared());
  yes(build(k,'hall',entrance));no(build(k,'hall',entrance));no(build(k,'forge'));
  no(run(k,at(0,2.4),{type:'door'}));
  yes(run(k,entrance,{type:'door'}));
  assert(baseBlocks(k.snapshot(),point(0,2.5)));
  no(run(k,entrance,{type:'take',item:'iron'}));
  yes(run(k,at(0,0),{type:'door'}));
  assert(!baseBlocks(k.snapshot(),point(0,2.5)));
  no(run(k,at(0,0),{type:'remove',bay:'hall'}));
  yes(run(k,entrance,{type:'remove',bay:'hall'}));
  assert(!k.snapshot().sites[0].base);
});

test('Habitat · pièces, consommations et reprise de toutes les ailes',()=>{
  const store=memory(),k=new FieldKit(store);
  furnished(k);
  assert.equal(total(k.snapshot().bag),0);
  assert.equal(stockLimit(k.snapshot().sites[0]),48);
  no(run(k,at(0,0),{type:'take',item:'carbon'}));
  for(const item of ['iron','quartz','carbon'])yes(run(k,at(5,0),{type:'take',item}));
  no(run(k,at(0,0),{type:'fuel'}));no(run(k,at(0,-5),{type:'press'}));
  yes(run(k,at(-5,0),{type:'fuel'}));
  no(run(k,at(-5,0),{type:'press'}));
  yes(run(k,at(0,-5),{type:'press'}));
  const resumed=new FieldKit(store);
  assert.deepEqual(resumed.snapshot(),k.snapshot());
  assert.equal(k.snapshot().cells,2);assert.equal(total(k.snapshot().bag),0);
  assert.equal(k.snapshot().sites[0].base.power,2);
  no(run(k,at(0,0),{type:'remove',bay:'grid'}));
  yes(run(k,at(-5,0),{type:'purge'}));
  yes(run(k,at(0,0),{type:'remove',bay:'forge'}));
  yes(run(k,at(0,0),{type:'remove',bay:'grid'}));
});

test('Habitat · géométrie des passages, mobilier, plancher et toit',()=>{
  const k=new FieldKit(memory());furnished(k);const s=k.snapshot(),site=s.sites[0];
  for(const [x,z,id] of [[0,0,'hall'],[5,0,'store'],[-5,0,'grid'],[0,-5,'forge']]){
    assert.equal(roomAt(site,point(x,z)),id);
    assert(!baseBlocks(s,point(x,z)));
    assert.equal(walkSurface(s,point(x,z)).altitude,surfaceHeight(site.lat,site.lon)+.24);
    assert(baseRoof(s,point(x,z),0)>surfaceHeight(site.lat,site.lon)+3.6);
  }
  for(const [x,z] of [[-6.5,0],[0,-6.8],[5,1.95],[-1.85,1.79],[2,2.5],[7.5,0]])assert(baseBlocks(s,point(x,z)));
  for(const [x,z] of [[0,2.5],[0,-2.5],[2.5,0],[-2.5,0]])assert(!baseBlocks(s,point(x,z)));
  assert.equal(baseRoof(s,ship,9),null);
  assert(!validKit({...s,sites:[{...site,base:{...site.base,rooms:['hall','forge']}}]}));
  assert(!validKit({...s,sites:[{...site,base:{...site.base,power:10}}]}));
  assert(!validKit({...s,sites:[{...site,base:{...site.base,rooms:['hall','hall']}}]}));
});

test('Archives · copie compatible SPEE 12, contrôle d’intégrité et restauration locale',()=>{
  const legacy='spee.earth.field-kit.v1',storage=memory(),original=JSON.stringify({...prepared(),version:1});
  storage.data.delete(FIELD_KEY);storage.data.set(legacy,original);
  const k=new FieldKit(storage);
  assert.deepEqual(k.snapshot(),prepared());furnished(k);
  const text=k.exportArchive();
  assert.equal(storage.getItem(legacy),original);
  assert.deepEqual(readArchive(text),k.snapshot());
  const loaded=new FieldKit(memory());
  no(loaded.importArchive(text.slice(0,-8),1));
  no(loaded.importArchive(text.replace('hall','void'),1));
  no(loaded.importArchive(text.replace('earth-field-kit','campaign'),1));
  no(loaded.importArchive(text,0));
  yes(loaded.importArchive(text,1));
  assert.deepEqual(loaded.snapshot().sites,k.snapshot().sites);
  yes(loaded.restorePrevious(loaded.snapshot().revision));
  assert.deepEqual(loaded.snapshot().sites,prepared().sites);
  const before=storage.getItem(BACKUP_KEY);
  storage.data.set(FIELD_KEY,'{"version":2,');
  const recovered=new FieldKit(storage);
  assert(recovered.warning);assert.deepEqual(recovered.snapshot(),JSON.parse(before));
  storage.data.set(FIELD_KEY,'{"version":42}');
  const future=new FieldKit(storage);
  assert(future.warning);future.creditOre(2);
  assert.equal(storage.getItem(FIELD_KEY),'{"version":42}');
});

test('Archives · panne pendant le remplacement, conservation du secours et de la partie',()=>{
  const storage=memory(),k=new FieldKit(storage);
  k.creditOre(4);
  const old=storage.getItem(BACKUP_KEY),live=storage.getItem(FIELD_KEY);
  storage.setItem=(key,value)=>{
    if(key===FIELD_KEY)throw Error('quota');
    storage.data.set(key,value);
  };
  no(k.restorePrevious(k.snapshot().revision));
  assert.equal(storage.getItem(FIELD_KEY),live);
  assert.equal(storage.getItem(BACKUP_KEY),old);
  assert.equal(k.snapshot().ore,4);
});

test('Habitat et vol · porte fermée, passage à pied, course accélérée, reprise et refus de pose',()=>{
  const k=fieldKit(),before=k.exportArchive();
  const data=new FieldKit(memory());furnished(data);
  yes(k.importArchive(data.exportArchive(),k.snapshot().revision));
  const scene=new FieldObjects();
  try{
    const f=at();yes(run(k,f,{type:'door'}));
    stepFlight(f,drive,.4);
    assert.equal(f.obstacle,'building');
    assert(inPlan(centre,f).z>3);
    const walker=at();yes(run(k,walker,{type:'door'}));
    stepFlight(walker,drive,.82);
    assert(flightInfo(walker).prompt.includes('Vestibule'));assert(isPlanetFlight(walker));
    walker.fast=3;stepFlight(walker,{...drive,sprint:true},.25);
    assert.equal(roomAt(k.snapshot().sites[0],walker),'forge');
    assert.equal(walker.obstacle,'building');assert(isPlanetFlight(walker));
    assert.equal(landingPad({...centre,heading:0}).block,'Bâtiment sous la coque');
    scene.update(walker);
    for(const name of ['Plaques','Conduites','Trépieds']){
      const mesh=scene.root.getObjectByName(name);
      assert(mesh.count>5&&mesh.count<mesh.instanceMatrix.count);
    }
    const version=scene.root.getObjectByName('Plaques').instanceMatrix.version;
    scene.update(walker);assert.equal(scene.root.getObjectByName('Plaques').instanceMatrix.version,version);
  }finally{
    scene.dispose();yes(k.importArchive(before,k.snapshot().revision));
  }
});
