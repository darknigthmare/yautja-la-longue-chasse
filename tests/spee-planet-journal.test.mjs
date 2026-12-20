import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveEntries,capacities,fieldRecord,framePrint,JOURNAL_KEY,persistJournal,restoreJournal} from '../app/game/spee/planetJournal.ts';

const f={lat:24.3,lon:9.5,altitude:1234,heading:1.75,thermal:true,jd:2461120};
const gazelle={species:'gazelle',id:'2-49-33-1',lat:24.3001,lon:9.4998,altitude:395};
const sight={kind:'animal',target:gazelle};
const animal=fieldRecord(f,'scan',sight);
const pin=fieldRecord(f,'scan',null);
const jpeg='data:image/jpeg;base64,';
test('Un scan mémorise la cible et son identité, même pour une piste',()=>{
  const trace=fieldRecord(f,'scan',{...sight,kind:'track'});
  assert.equal(animal.label,'Observation · Gazelle');
  assert.equal(trace.label,'Empreinte · Gazelle');
  assert.equal(animal.individual,gazelle.id);
  assert.equal(animal.individual,trace.individual);
  assert.equal(trace.lat,gazelle.lat);
  assert.equal(trace.lon,gazelle.lon);
  assert.equal(trace.altitude,gazelle.altitude);
  assert.equal(trace.thermal,true);
});
test('Cliché, relevé et scan sans cible utilisent le point de vue du chasseur',()=>{
  for(const kind of ['photo','survey','position']){
    const entry=kind==='position'?pin:fieldRecord(f,kind,sight);
    assert.deepEqual(entry,{...f,kind,label:entry.label,individual:undefined});
    assert.ok(entry.label.length);
  }
  assert.equal(framePrint({width:0,height:0}),undefined);
  assert.equal(framePrint({width:80,height:90}),undefined);
});
test('Le budget photo conserve les coordonnées des 24 dernières entrées',()=>{
  const photo=jpeg+'A'.repeat(74976);
  const items=Array.from({length:45},(_,lat)=>({...pin,lat,photo}));
  const archive=archiveEntries(items);
  assert.deepEqual(archive.map(x=>x.lat),Array.from({length:24},(_,i)=>i));
  assert.equal(archive.filter(x=>x.photo).length,Math.floor(capacities.total/photo.length));
  assert.equal(items[23].photo,photo);
});
test('Le carnet ignore les données mal formées et les URL étrangères',()=>{
  const invalid=[{lat:91},{lon:-181},{altitude:Infinity},{jd:null},{heading:NaN},{kind:'other'},
    {thermal:0},{individual:'a-42'},{label:'a'.repeat(101)},{photo:'https://example.invalid/a'},
    {photo:'data:image/svg+xml,test'},{photo:jpeg+'A'.repeat(capacities.photo)}];
  assert.deepEqual(archiveEntries([false,null,...invalid.map(v=>({...animal,...v})),{...animal,extra:'a'}]),[animal]);
});
test('Les observations survivent à la reprise et restent lisibles si le stockage est saturé',()=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let raw;
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem(key){assert.equal(key,JOURNAL_KEY);return raw;},
      setItem(key,value){assert.equal(key,JOURNAL_KEY);raw=value;},
    }});
    const saved=[animal,{...animal,photo:jpeg+'AAA='}];
    assert.equal(persistJournal(saved),true);
    assert.deepEqual(restoreJournal(),saved);
    for(raw of [null,'{','{}','['.repeat(1200000),JSON.stringify(Array(25).fill(animal))])assert.deepEqual(restoreJournal(),[]);
    globalThis.localStorage.setItem=()=>{throw Error('QuotaExceeded');};
    assert.equal(persistJournal(saved),false);
    assert.equal(saved[0].individual,animal.individual);
    globalThis.localStorage.getItem=()=>{throw Error('SecurityError');};
    assert.deepEqual(restoreJournal(),[]);
  }finally{
    if(before)Object.defineProperty(globalThis,'localStorage',before);
    else delete globalThis.localStorage;
  }
});
