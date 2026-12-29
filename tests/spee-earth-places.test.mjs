import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createLocalities,createFinder,civilTime,decodePlaces,vicinity,foldName,nameQuery} from '../app/game/spee/earthPlaces.ts';
import {dailyActivity} from '../app/game/spee/earthSettlement.ts';
import atlas from '../app/game/spee/data/gazetteer.json' with {type:'json'};

const read=async s=>new Blob([readFileSync(new URL('../public/game/spee/'+s.file,import.meta.url))]);
const signal=new AbortController().signal;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('GeoNames · contrôle de toutes les pages et identité des repères cartographiques et alphabétiques',async()=>{
  const ids=new Map(),keys=new Set();
  let total=0,bytes=0;
  async function checked(file){
    const value=await read(file);
    const digest=createHash('sha256').update(new Uint8Array(await value.arrayBuffer())).digest('hex');
    assert.equal(digest,file.sha256);
    bytes+=value.size;return value;
  }
  for(const [key,file] of Object.entries(atlas.geo)){
    const page=await decodePlaces(file,false,signal,checked);
    let latitude=-Infinity;
    for(let i=0;i<page.count;i++){
      const p=page.record(i);
      if(!(p.lat>=latitude&&p.name&&p.id&&!ids.has(p.id)))assert.fail(file.file);
      if(Math.min(17,Math.floor((p.lat+90)/10))*30+Math.floor((p.lon+180)/12)!==+key)assert.fail('Secteur de '+p.name);
      ids.set(p.id,p.lat*36000001+p.lon);latitude=p.lat;
    }
  }
  assert.equal(ids.size,238080);
  let before='';
  for(const file of atlas.lex){
    const page=await decodePlaces(file,true,signal,checked);
    assert.equal(page.fields(0)[0],file.first);assert.equal(page.fields(page.count-1)[0],file.last);
    for(let i=0;i<page.count;i++){
      const parts=page.fields(i),p=page.record(i,parts);
      if(!parts[0]||before>parts[0]||ids.get(p.id)!==p.lat*36000001+p.lon)assert.fail(file.file+' · '+parts[0]);
      keys.add(p.id);before=parts[0];total++;
    }
  }
  assert.equal(keys.size,ids.size);
  assert.equal(total,281626);
  assert.equal(bytes,atlas.stats.bytes);
  assert.match(atlas.credit,/GeoNames · CC BY 4.0/);
});

test('Recherche mondiale · français, écriture locale, accents, homonymes, région et pays sans connexion',async()=>{
  const files=[],finder=createFinder(s=>{files.push(s.file);return read(s);});
  assert.equal(nameQuery(' '),undefined);
  assert.equal(nameQuery('s'),undefined);
  assert.equal(foldName('L’Haÿ-les-Roses'),'lhaylesroses');
  assert.equal(foldName('Łódź'),'lodz');
  const samples=[
    ['Paris',2988507,'FR'],['Paris, Texas, US',4717560,'US'],['Paris,Ontario',6942553,'CA'],['Paris, Île-de-France',2988507,'FR'],
    ['Beijing',1816670,'CN'],['PÉKIN',1816670,'CN'],['北京',1816670,'CN'],['Cairo',360630,'EG'],['القاهرة',360630,'EG'],
    ['Londres',2643743,'GB'],['London',2643743,'GB'],['Montréal',6077243,'CA'],['Le Cap',3369157,'ZA'],
    ['Sao Paulo',3448439,'BR'],['La Paz, BO',3911925,'BO'],['東京',1850147,'JP'],['Москва',524901,'RU'],
    ['Washington,DC',4140963,'US'],['Mount Hagen',2090409,'PG'],['Lagos',2332459,'NG']
  ];
  for(const [q,expected,country] of samples){
    const start=files.length,choices=await finder.find(q,signal);
    assert.equal(choices[0]?.id,expected,q);assert.equal(choices[0].country,country);
    assert.ok(choices.length<=7&&new Set(choices.map(c=>c.id)).size===choices.length);
    assert.ok(files.length-start<=2&&finder.size()<=3);
  }
  assert.equal((await finder.find('Londres, JP',signal)).length,0);
  finder.clear();assert.equal(finder.size(),0);
});

test('Répertoire · contrôle de taille, annulation et impossibilité de confondre les index',async()=>{
  const file=atlas.lex[0],controller=new AbortController();
  await assert.rejects(decodePlaces(file,false,signal,read),/incomplet/);
  await assert.rejects(decodePlaces(file,true,signal,async()=>new Blob([new Uint8Array(4)])),/incomplet/);
  const finder=createFinder(async meta=>{controller.abort();return read(meta);});
  await assert.rejects(finder.find('Paris',controller.signal),{name:'AbortError'});
  assert.equal(finder.size(),0);
  await assert.rejects(finder.find('Tokyo',controller.signal),{name:'AbortError'});
  assert.deepEqual(vicinity({lat:60,lon:180}),vicinity({lat:60,lon:-180}));
});

test('Répertoire · rayon borné et pagination annoncée au pilote, y compris au retour',async()=>{
  const files=[],world=createLocalities(meta=>{files.push(meta.file);return read(meta);});
  const finder=createFinder(read);
  for(const q of ['Paris','Tokyo','Le Cap','New York','Lima','Londres','Montréal','Paris']){
    const [p]=await finder.find(q,signal);
    let n=0;
    do{
      world.update(p,44);
      await tick();
      if(++n%16===0)await new Promise(resolve=>setTimeout(resolve,2));
    }while((world.status().pending||world.status().loading)&&n<1500);
    const local=world.at(p.lat,p.lon);
    assert.equal(local?.id,p.id,q);
    assert.equal(local?.zone,p.zone);
    assert.ok(local?.distance<.00001);
    const around=world.nearby(p.lat+.001,p.lon);
    assert.ok(around.some(a=>a.id===p.id&&a.distance>100&&a.distance<120));
    assert.ok(world.status().tiles<=4&&world.status().bytes<=world.status().limit);
  }
  assert.ok(files.length>4&&files.length<30);
  world.update({lat:43,lon:7},1e6);
  assert.equal(world.status().bytes,0);world.close();
});

test('Heure civile · changements de date et d’heure, quarts d’heure et trafic local',()=>{
  const jd=stamp=>Date.parse(stamp)/86400000+2440587.5;
  assert.deepEqual(civilTime(jd('2026-03-29T00:59:00Z'),'Europe/Paris'),{stamp:'01:59',offset:60});
  assert.deepEqual(civilTime(jd('2026-03-29T01:00:00Z'),'Europe/Paris'),{stamp:'03:00',offset:120});
  assert.deepEqual(civilTime(jd('2026-10-25T01:00:00Z'),'Europe/Paris'),{stamp:'02:00',offset:60});
  assert.equal(civilTime(jd('2026-06-14T20:45:00Z'),'Asia/Kathmandu').stamp,'02:30');
  assert.equal(civilTime(jd('2026-06-14T20:45:00Z'),'Missing/Zone'),undefined);
  const a={rank:7,urban:true},d=jd('2026-06-19T20:00:00Z');
  assert.equal(dailyActivity(a,0,d).weekend,false);
  const m=dailyActivity(a,0,d,720);
  assert.equal(m.weekend,true);assert.ok(Math.abs(m.hour-8)<1e-6);
  const clock=jd('2026-06-16T06:00:00Z');
  assert.ok(dailyActivity(a,0,clock,120).driving>dailyActivity(a,0,clock).driving);
});
