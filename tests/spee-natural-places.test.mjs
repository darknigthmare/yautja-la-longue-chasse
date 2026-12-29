import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setImmediate as tick} from 'node:timers/promises';
import index from '../app/game/spee/data/naturalNames.json' with {type:'json'};
import {createLocalities,createWorldFinder,decodePlaces,naturalStats} from '../app/game/spee/earthPlaces.ts';

const signal=new AbortController().signal;
const bytes=file=>readFile(new URL('../public/game/spee/'+file.file,import.meta.url));
const read=async file=>new Blob([await bytes(file)]);

test('GeoNames · chaque recherche de lieu naturel pointe sur le même objet et le même point à la surface',async()=>{
  let total=0,labels=0,h=0;
  const ids=new Map(),seen=new Set(),counts=new Map();
  const checked=async file=>{
    const data=await bytes(file);
    assert.equal(data.length,file.size);
    total+=data.length;
    assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);
    return new Blob([data]);
  };
  const position=p=>Math.round(p.lat*1e5)*36000001+Math.round(p.lon*1e5);
  for(const [cell,file] of Object.entries(index.geo)){
    const page=await decodePlaces(file,false,signal,checked);
    let latitude=-90;
    for(let i=0;i<page.count;i++){
      const p=page.record(i);
      if(!p.feature?.type||!p.name||!p.id||p.population!==0||p.district||p.capital||p.lat<latitude||ids.has(p.id))assert.fail(file.file);
      const n=Math.min(17,Math.floor((Math.round(p.lat*1e5)+9000000)/1000000))*30+
        Math.floor((Math.round(p.lon*1e5)+18000000)/1200000);
      if(n!==Number(cell))assert.fail('Mauvais secteur '+p.name);
      ids.set(p.id,position(p));latitude=p.lat;
      if(p.feature.height!==undefined)h++;
      counts.set(p.feature.type,(counts.get(p.feature.type)??0)+1);
    }
  }
  assert.equal(ids.size,naturalStats.places);
  assert.equal(ids.size,1306380);
  assert.equal(h,naturalStats.elevations);
  assert.equal(counts.size,index.types.length);
  let before='';
  for(const file of index.lex){
    const page=await decodePlaces(file,true,signal,checked);
    assert.equal(file.first,page.fields(0)[0]);
    assert.equal(file.last,page.fields(page.count-1)[0]);
    for(let i=0;i<page.count;i++){
      const parts=page.fields(i),p=page.record(i,parts);
      if(parts[0]<before||ids.get(p.id)!==position(p))assert.fail(file.file+' · '+parts[0]);
      seen.add(p.id);before=parts[0];labels++;
    }
  }
  assert.equal(seen.size,ids.size);
  assert.equal(labels,naturalStats.words);
  assert.equal(total,naturalStats.bytes);
  assert.match(index.credit,/CC BY 4\.0/);
});

test('Villes et relief · les graphies françaises, anglaises et locales ciblent exactement le même lieu',async()=>{
  const finder=createWorldFinder(read,true);
  const checks=[
    ['Everest',1283416,'Montagne'],['珠穆朗玛峰',1283416,'Montagne'],['K2,PK',1114951,'Montagne'],
    ['Mont Fuji',1864094,'Volcan'],['富士山',1864094,'Volcan'],['Fuji-san',1864094,'Volcan'],
    ['Aoraki',2192136,'Montagne'],['Mont Cook,NZ',2192136,'Montagne'],['Kilimandjaro, TZ',157452,'Montagne'],
    ['Denali, Alaska',5868589,'Montagne'],['Elbrus',563532,'Montagne'],['Sahara',2212709,'Désert'],
    ['Etna, Italie',2524810,'Volcan'],['Chutes du Niagara',6087891,'Chute d’eau'],
    ['Leman, CH',2660647,'Lac'],['Île de Pâques',4030726,'Île'],['Mount Vinson, AQ',6630324,'Montagne'],['Massif Vinson',6627584,'Massif'],
    ['Cervin, Suisse',2659729,'Montagne'],['Col du Galibier, France',3016761,'Col'],['Aconcagua',3866949,'Montagne'],
    ['Ushuaïa',3833367],['Marseille',2995469],['Londres',2643743],
  ];
  for(const [query,id,kind] of checks){
    const choices=await finder.find(query,signal);
    assert.equal(choices[0]?.id,id,query+' · '+choices.map(p=>p.name+' '+p.country));
    assert.equal(choices[0]?.feature?.type,kind,query);
    assert.ok(choices.length<=7&&finder.size()<=6);
  }
  const [summit]=await finder.find('Everest',signal);
  assert.deepEqual([summit.lat,summit.lon,summit.feature.height],[27.98791,86.92529,8848]);
  const [island]=await finder.find('Île de Pâques',signal);
  assert.equal(island.feature.height,undefined);
  finder.clear();assert.equal(finder.size(),0);
});

test('Une couche manquante conserve les résultats de l’autre et ne neutralise jamais une annulation',async()=>{
  const pages=[];
  const compact=createWorldFinder(f=>{pages.push(f.file);return read(f);},false);
  assert.equal((await compact.find('Tokyo',signal))[0].id,1850147);
  assert.ok(pages.every(file=>!file.includes('nature')));
  const miss=new Error('salve indisponible');
  const cities=createWorldFinder(f=>{if(f.file.includes('nature'))throw miss;return read(f);},true);
  assert.equal((await cities.find('Marseille',signal))[0].id,2995469);
  const land=createWorldFinder(f=>{if(!f.file.includes('nature'))throw miss;return read(f);},true);
  assert.equal((await land.find('Everest',signal))[0].id,1283416);
  await assert.rejects(land.find('Everest',AbortSignal.abort()),{name:'AbortError'});
  const both=createWorldFinder(async()=>{throw miss;},true);
  await assert.rejects(both.find('Everest',signal),miss);
});

test('Globe · la proximité charge des secteurs bornés et ne transforme pas les sommets en agglomérations',async t=>{
  const natural=createLocalities(read,true);
  t.after(natural.close);
  for(const [id,lat,lon] of [[1283416,27.98791,86.92529],[1864094,35.3607,138.72773],
    [2192136,-43.59513,170.14216],[5868589,63.06933,-151.00609],[6630324,-78.52528,-85.61722]]){
    const start=performance.now();
    while(natural.at(lat,lon)?.id!==id){
      assert.ok(performance.now()-start<5000);
      natural.update({lat,lon},1000);
      await tick();
    }
    const p=natural.at(lat,lon);
    assert.ok(p.feature&&!p.population&&p.distance<1);
    assert.ok(natural.status().bytes<=natural.status().limit);
    assert.ok(natural.status().tiles<=4);
    assert.equal(natural.status().errors,0);
  }
  natural.update({lat:0,lon:0},170000);
  assert.equal(natural.status().bytes,0);
});
