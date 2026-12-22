import test from 'node:test';
import assert from 'node:assert/strict';
import {PlanetEcology,migrationDestinations,ECOLOGY_KEY,yukonCentre} from '../app/game/spee/planetEcology.ts';
import {foodWeb,lifeCycle,pressureAt,disturb,pressureLimit} from '../app/game/spee/planetLife.ts';
import {PlanetFauna} from '../app/game/spee/PlanetFauna.ts';
import {advanceGeo,inverseGeo,cubeTile} from '../app/game/spee/planetGeodesy.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';
import {cityDistrict,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {START_JD} from '../app/game/spee/physics.ts';

const day=86400,utc=(m,d,h=0,y=2026)=>Date.UTC(y,m-1,d,h)/86400000+2440587.5;
const seconds=jd=>(jd-2451545)*day;
const route=(name,jd)=>migrationDestinations(jd).find(p=>p.name===name);
const group=home=>{
  const c=cubeTile(home,17);
  return [c.face,c.x,c.y].join('-');
};
function frame(p,jd,agl=0){
  return {lat:p.lat,lon:p.lon,jd,agl,altitude:surfacePoint(p.lat,p.lon).height+agl,
    onFoot:!agl,dt:0,time:0,speed:0,heading:0,thermal:false,cloak:false,mask:true,charge:100,ship:null};
}
function store(t){
  const values=new Map();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  return values;
}

for(const [name,species,out,back,hour] of [['Bohême','deer',12,22,3],['Tarentaise','ibex',23,13,5],['Dornod','gazelle',16,5,1]]){
  test('SYS13 · '+name+' · campements, passages secs, identités et trajet retour',t=>{
    const eco=new PlanetEcology(),start=utc(4,out,hour),home=route(name,start);
    const id=group(home)+'-',members=s=>s.animals.filter(a=>a.id.startsWith(id));
    const residents=members(eco.update(frame(home,start,70))).map(a=>a.id).sort();
    assert.ok(residents.length>=5);
    let probes=0,metres=0,grade=0;
    for(let i=0;i<4;i++){
      let previous=[];
      const last=route(name,start+i+1/12),first=route(name,start+i);
      const heading=inverseGeo(first,last).heading;
      // Inspect a 224 m wide strip. Offsets include the edges of the
      // complete herd envelope and each daily stop.
      for(let n=0;n<=120;n++){
        const jd=start+i+60*n/day,p=route(name,jd);
        assert.equal(p.species,species);
        assert.equal(p.held,false);
        const row=[];
        for(const lateral of [-112,-56,0,56,112]){
          const q=advanceGeo(p,heading+Math.PI/2,lateral);
          const ground=surfacePoint(q.lat,q.lon);
          assert.ok(!ground.wet&&ground.shore>110);
          assert.equal(cityDistrict(q.lat,q.lon),null);
          const prev=previous[row.length];
          if(prev){
            const d=inverseGeo(prev.p,q).metres;
            if(lateral===0)metres+=d;
            if(d>.1)grade=Math.max(grade,Math.abs(ground.height-prev.height)/d);
          }
          row.push({p:q,height:ground.height});probes++;
        }
        previous=row;
        const seen=members(eco.update(frame(p,jd,70)));
        assert.deepEqual(seen.map(a=>a.id).sort(),residents);
        if(n===60){
          assert.ok(seen.every(a=>a.migration===name));
          assert.ok(eco.summary.moving>=seen.length);
          const fall=utc(9,back+3-i,hour+1);
          assert.ok(inverseGeo(p,route(name,fall)).metres<.2);
          const returning=members(eco.update(frame(p,fall,70)));
          assert.ok(returning.length>=5&&returning.every(a=>Math.cos(a.heading)<-.75));
        }
      }
    }
    assert.ok(metres>19996&&metres<20004&&grade<.25);
    const july=utc(7,1);
    assert.ok(members(eco.update(frame(route(name,july),july,70))).some(a=>a.juvenile));
    assert.equal(members(eco.update(frame(home,july,70))).length,0);
    t.diagnostic(name+' · '+metres.toFixed(2)+' m · '+probes+' points · pente max '+(grade*100).toFixed(2)+' %');
  });
}

test('SYS13 · un passage bloqué retient la même harde au dernier camp libre',t=>{
  const name='Bohême',jd=utc(7,1),home=route(name,utc(1,1));
  const open=route(name,jd),pass=route(name,utc(4,13,4)),stop=route(name,utc(4,13,3));
  const eco=new PlanetEcology(),id=group(home)+'-';
  const members=p=>eco.update(frame(p,jd,70)).animals.filter(a=>a.id.startsWith(id)).map(a=>a.id).sort();
  const expected=members(open);
  const key='biosphere-test';
  t.after(()=>streamedRegions.delete(key));
  streamedRegions.set(key,{name:'Passage temporairement bâti',bounds:[pass.lon-.003,pass.lat-.003,pass.lon+.003,pass.lat+.003]});
  const held=route(name,jd);
  assert.ok(held.held&&inverseGeo(stop,held).metres<.2);
  assert.deepEqual(members(open),[]);
  assert.deepEqual(members(held),expected);
  streamedRegions.delete(key);
  assert.deepEqual(members(open),expected);
  assert.deepEqual(members(stop),[]);
});

test('Budget journalier borné, régénération, décomposition et stress sur la reproduction',()=>{
  const b={id:'4-407-92',lat:66.73,lon:-145.9,clock:.18,size:5,species:'reindeer',biome:'grass',route:{calving:true}};
  const summer=seconds(utc(6,20,22));
  for(let i=0;i<365;i++){
    const t=summer+day*i;
    const a=foodWeb(b,t,0,2);
    for(const n of Object.values(a))assert.ok(Number.isFinite(n)&&n>=0&&n<=1);
    assert.ok(Math.abs(a.forage+a.consumed-a.available)<1e-12);
    assert.ok(foodWeb(b,t,0,0).forage>=a.forage);
    assert.ok(foodWeb(b,t,1,2).forage>=a.forage);
    assert.deepEqual(foodWeb(b,t,0,2),a);
  }
  assert.ok(foodWeb(b,summer,0,0,5).recycled>0);
  assert.equal(foodWeb(b,summer,0,0,40).recycled,0);
  const pressure=[];
  const birth=seconds(utc(5,25)),mating=birth-225*day;
  assert.ok(lifeCycle(b,birth,[]).juvenile);
  for(const time of [mating-120,mating-120,mating-40])disturb(pressure,b.id,time);
  assert.equal(pressure.length,2);
  assert.ok(pressureAt(pressure,b.id,mating)>.6);
  assert.equal(pressureAt(pressure,b.id,mating+15*day),0);
  assert.equal(lifeCycle(b,birth,[],pressure).juvenile,false);
  assert.ok(lifeCycle(b,seconds(utc(5,25,0,2027)),[],pressure).juvenile);
  for(let i=0;i<100;i++)disturb(pressure,b.id,birth+i*100);
  assert.equal(pressure.length,pressureLimit);
  assert.equal(pressureAt(pressure,'other',birth+9900),0);
});

test('Deux dérangements proches modifient le pâturage, se sauvegardent et s’estompent',t=>{
  const values=store(t),eco=new PlanetEcology(),jd=START_JD;
  const home=route('Finnmark',jd),id=group(home);
  const find=f=>eco.update(f).animals.find(a=>a.id===id+'-0');
  for(const dt of [0,76,151]){
    const now=jd+dt/day,p=find(frame(home,now,70));
    const near=frame(advanceGeo(p,0,9),now);
    assert.ok(find({...near,dt:.1}).state==='flee');
  }
  assert.ok(eco.save());
  const raw=values.get(ECOLOGY_KEY),record=JSON.parse(raw);
  assert.ok(raw.length<=32768&&record.pressure.some(p=>p.id===id&&p.level===2));
  const flattened=eco.update(frame(home,jd+152/day));
  assert.ok(flattened.patches.some(p=>p.trampled>.35));
  const later=frame(home,jd+1);
  const sample=eco.update(later);
  assert.ok(sample.patches.every(p=>!p.trampled));
  const restored=new PlanetEcology();
  assert.deepEqual(restored.update(later),sample);
  assert.match(restored.summary.details,/Pression/);
  const recovered=frame(home,jd+16);
  const calm=restored.update(recovered);
  values.set(ECOLOGY_KEY,JSON.stringify({...record,pressure:[{id,level:4,at:0}]}));
  const normal=new PlanetEcology();
  assert.deepEqual(normal.update(recovered),calm);
  const baseline=normal.update(later);
  assert.ok(sample.animals.find(a=>a.id===id+'-0').forage>baseline.animals.find(a=>a.id===id+'-0').forage);
});

test('Une prédation laisse une seule dépouille ancrée puis fertilise le sol',()=>{
  const eco=new PlanetEcology();
  const view=d=>frame(yukonCentre(START_JD+d),START_JD+d);
  const remains=d=>eco.update(view(d)).patches.filter(p=>p.remains>0);
  assert.equal(remains(35/day).length,0);
  const first=remains(37/day);
  assert.equal(first.length,1);
  assert.match(eco.summary.line,/Repas/);
  const second=remains(2);
  assert.equal(second.length,1);
  assert.ok(inverseGeo(first[0],second[0]).metres<.01);
  assert.ok(second[0].remains<first[0].remains);
  assert.match(eco.summary.details,/Fertilisation/);
  assert.equal(remains(9).length,0);
  assert.deepEqual(remains(37/day),first);
});

test('Après un sauvetage le même jeune devient un individu d’un an, sans doublon',t=>{
  store(t);
  const eco=new PlanetEcology(),jd=START_JD,home=yukonCentre(jd);
  const wolfs=eco.update(frame(home,jd,70)).animals.filter(a=>a.species==='wolf');
  const wolf=wolfs.find(a=>a.preyId?.endsWith('-9-2025'));
  const close=frame(advanceGeo(wolf,0,9),jd);
  eco.update({...close,dt:.05});
  assert.ok(eco.save());
  const restored=new PlanetEcology();
  const observe=d=>restored.update(frame(yukonCentre(d),d,40));
  assert.ok(!observe(jd+1).patches.some(p=>p.remains));
  const birth=utc(5,25);
  const before=observe(birth-1/day).animals.find(a=>a.id===wolf.preyId);
  const next=observe(birth);
  const young=next.animals.filter(a=>a.id===wolf.preyId);
  assert.equal(young.length,1);
  assert.ok(young[0].yearling&&!young[0].juvenile);
  assert.ok(inverseGeo(before,young[0]).metres<3);
  assert.ok(next.animals.some(a=>a.juvenile&&a.motherId===young[0].motherId));
  assert.deepEqual(next,new PlanetEcology().update(frame(yukonCentre(birth),birth,40)));
  assert.equal(observe(utc(11,10)).animals.find(a=>a.id===wolf.preyId),undefined);
});

test('Trois lots instanciés pour la flore, le pollen et les restes, sans mutations ni ressources oubliées',()=>{
  const jd=utc(6,20,10),site=route('Finnmark',jd),f=frame(site,jd);
  const eco=new PlanetEcology(),view=new PlanetFauna();
  const sample=eco.update(f),copy=structuredClone(sample);
  view.update(f,sample);
  const meshes=['meadow','flowers','pollinators'].map(id=>view.root.getObjectByName('fauna-'+id));
  const resources=new Set();
  for(const m of meshes){
    assert.ok(m.count>0&&m.count<=m.instanceMatrix.count);
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    resources.add(m);resources.add(m.material);resources.add(m.geometry);
  }
  view.update({...f,thermal:true},sample);
  assert.equal(meshes[2].count,0);
  view.update(f,sample,{lod:()=>2,sphereVisible:()=>false});
  assert.ok(meshes.every(m=>!m.count));
  assert.deepEqual(sample,copy);
  view.update({...f,agl:400},sample);
  assert.equal(view.root.visible,false);
  assert.equal(eco.update({...f,agl:400}).animals.length,0);
  assert.equal(eco.summary,null);
  for(const r of resources)r.addEventListener('dispose',()=>resources.delete(r));
  view.dispose();assert.equal(resources.size,0);
});
