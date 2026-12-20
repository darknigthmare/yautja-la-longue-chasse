import test from 'node:test';
import assert from 'node:assert/strict';
import { PlanetEcology, ECOLOGY_KEY, ecologySight, speciesNames, FINNMARK, finnmarkCentre } from '../app/game/spee/planetEcology.ts';
import { cityDistrict, streamedRegions } from '../app/game/spee/planetObstacles.ts';
import { MONACO } from '../app/game/spee/geo.ts';
import { surfacePoint } from '../app/game/spee/planetSurface.ts';
import { advanceGeo, inverseGeo } from '../app/game/spee/planetGeodesy.ts';
import { START_JD } from '../app/game/spee/physics.ts';
import { newFlight, stepFlight, flightFrame, flightAction, isPlanetFlight } from '../app/game/spee/planetFlight.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const rad=Math.PI/180;
function observer(lat,lon){
  return {lat,lon,altitude:surfacePoint(lat,lon).height,heading:Math.PI,pitch:-.1,speed:0,time:0,
    thermal:false,dt:0,third:true,onFoot:true,agl:0,cloak:false,jd:START_JD,ship:null};
}

function after(frame,seconds){
  return {...frame,jd:frame.jd+seconds/86400};
}
function storage(t){
  const values=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:data});
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  });
  return {values,data};
}

test('A real landing from 12 m ends with the grazing herd, the fresh marks and the exit in the same tangent frame',()=>{
  for(const [lat,lon,degrees,species,distance] of [[46.41039,6.53217,115,'deer',30.44],
    [24.3,9.5,130,'gazelle',26.89],[48.86,2.35,20,'deer',20.78]]){
    const eco=new PlanetEcology(),s=newFlight({lat,lon},START_JD);
    s.agl=12;s.altitude=surfacePoint(lat,lon).height+s.agl;s.heading=degrees*rad;
    flightAction(s,'interact');
    for(let i=0;i<60&&!s.onFoot;i++){
      stepFlight(s,idle,.1);
      eco.update(flightFrame(s,.1));
    }
    assert.ok(s.onFoot&&isPlanetFlight(s));
    const camera=flightFrame(s,.05);
    const snapshot=eco.update(camera);
    const sight=ecologySight(camera,snapshot);
    assert.equal(sight.kind,'animal');
    assert.equal(sight.target.species,species);
    assert.ok(Math.abs(sight.target.distance-distance)<.1);
    assert.ok(snapshot.tracks.length>0);
    for(const a of [...snapshot.animals,...snapshot.tracks])assert.ok(inverseGeo(s.ship,a).metres>=7.5);
    assert.equal(ecologySight({...camera,heading:camera.heading+Math.PI},{animals:[sight.target],tracks:[]}),null);
    const ship={...advanceGeo(camera,camera.heading,10),heading:camera.heading};
    assert.equal(ecologySight({...camera,ship},{animals:[sight.target],tracks:[]}),null);
  }
});

test('Five habitat profiles use dry geodetic positions, bounded groups and no buildings or polar ice',()=>{
  const eco=new PlanetEcology(),seen=new Set();
  for(const [lat,lon] of [[46.41039,6.53217],[24.3,9.5],[48.86,2.35],[64.38,20.33],[0,36.98],
    [-22.85,-57.2],[MONACO.lat,MONACO.lon],[71,180],[71,-180],[46.45,6.53],[0,0],[90,0],[-90,0]]){
    for(const days of [0,90,183,270]){
      const f=observer(lat,lon);f.jd+=days;
      const {animals,tracks}=eco.update(f);
      assert.ok(animals.length<=24&&tracks.length<=100);
      assert.equal(new Set(animals.map(a=>a.id)).size,animals.length);
      for(const a of [...animals,...tracks]){
        const ground=surfacePoint(a.lat,a.lon);
        assert.equal(ground.wet,false);
        assert.equal(a.altitude,ground.height);
        assert.equal(cityDistrict(a.lat,a.lon),null);
        assert.ok(Math.abs(inverseGeo(f,a).metres-a.distance)<.01);
        assert.ok(Number.isFinite(a.heading));
        seen.add(a.species);
      }
      if(Math.abs(lat)===90||lat===0&&lon===0||lat===MONACO.lat||lat===46.45){
        assert.equal(animals.length+tracks.length,0);
      }
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(speciesNames)));
  const high={...observer(48.86,2.35),agl:100000};
  assert.deepEqual(eco.update(high),{animals:[],tracks:[]});
});

test('The same individuals follow local solar time and move north for summer, without stepping through unloaded seasons',()=>{
  const eco=new PlanetEcology(),home=observer(64.38,20.33);
  const a=eco.update(home).animals[0];
  const find=f=>eco.update(f).animals.find(p=>p.id===a.id);
  assert.equal(a.species,'reindeer');
  const night=find(after(home,43200));
  assert.equal(night.state,'rest');
  assert.ok(inverseGeo(a,night).metres>8);
  const summer=find({...home,jd:home.jd+90});
  const winter=find({...home,jd:home.jd-90});
  assert.ok(summer.lat-winter.lat>.0005);
  assert.deepEqual(find(home),a);
  const edge=eco.update(observer(71,180));
  assert.ok(edge.animals.length>0);
  assert.deepEqual(eco.update(observer(71,-180)),edge);
  const theOtherSide=eco.update(observer(71,-179.99999));
  for(const animal of edge.animals){
    const same=theOtherSide.animals.find(b=>b.id===animal.id);
    assert.ok(same&&inverseGeo(same,animal).metres<.001);
  }
});

function approach(){
  const start=observer(24.3,9.5);
  const a=new PlanetEcology().update(start).animals[0];
  const near=advanceGeo(a,inverseGeo(a,start).heading,12);
  return {id:a.id,f:{...observer(near.lat,near.lon),dt:.05}};
}

test('Cloak reduces alert distance, an alarm spreads to the herd and survives a reload mid-flight',t=>{
  const {values}=storage(t);
  const {id,f}=approach(),eco=new PlanetEcology();
  const get=frame=>frame.animals.find(a=>a.id===id);
  const calm=eco.update({...f,cloak:true});
  assert.equal(get(calm).state,'graze');
  assert.equal(eco.save(),true);
  assert.equal(values.size,0);
  // A paused view is allowed to see the alert posture, without triggering a run.
  assert.equal(get(eco.update({...f,dt:0})).state,'alert');
  const flight=eco.update(f);
  assert.equal(get(flight).state,'flee');
  assert.ok(flight.animals.filter(a=>a.state==='flee').length>=2);
  assert.equal(eco.save(),true);
  assert.deepEqual([...values.keys()],[ECOLOGY_KEY]);
  assert.deepEqual(new PlanetEcology().update(f),flight);
  const running=eco.update(after(f,.5));
  assert.ok(get(running).distance>17);
  assert.equal(get(running).state,'flee');
  assert.deepEqual(new PlanetEcology().update(after(f,.5)),running);
  const far=eco.update(after(f,3.5));
  assert.ok(get(far).distance>40);
  assert.ok(far.tracks.some(mark=>mark.id===id&&mark.age<3.5));
  // Leave the active region, then load it again at a later absolute date.
  eco.update(observer(64.38,20.33));
  const later=after(f,14);
  assert.deepEqual(eco.update(later),new PlanetEcology().update(later));
  const old=after({...f,cloak:true},276);
  const quiet=eco.update(old);
  values.clear();
  assert.deepEqual(new PlanetEcology().update(old),quiet);
});

test('Hoofprints remain fixed, age, vanish and require an optical view aimed at the ground',()=>{
  const {f}=approach();
  const eco=new PlanetEcology();
  f.dt=0;
  const before=eco.update(f);
  const print=before.tracks.find(p=>p.age>4&&p.age<70&&p.distance<14);
  assert.ok(print);
  const bearing=inverseGeo(f,print).heading;
  const view={...f,heading:bearing,pitch:Math.atan2(print.altitude+.035-f.altitude-1.86,print.distance)};
  const marks={animals:[],tracks:[print]};
  assert.equal(ecologySight(view,marks)?.kind,'track');
  assert.equal(ecologySight({...view,thermal:true},marks),null);
  assert.equal(ecologySight({...view,mask:false},marks),null);
  assert.equal(ecologySight({...view,charge:0},marks),null);
  assert.equal(ecologySight({...view,onFoot:false},marks),null);
  const match=p=>p.id===print.id&&p.lat===print.lat&&p.lon===print.lon;
  const next=eco.update(after(f,1));
  assert.deepEqual(next,new PlanetEcology().update(after(f,1)));
  const older=next.tracks.find(match);
  assert.ok(older&&Math.abs(older.age-print.age-1)<.001&&older.strength<print.strength);
  const expired=eco.update(after(f,181));
  assert.ok(!expired.tracks.some(match));
});

test('A rainy front erodes the same herd’s footprints faster and an arriving street pack hides local traces',t=>{
  const eco=new PlanetEcology(),f=observer(48.86,2.35);
  const a=eco.update(f).tracks.find(mark=>mark.age>5);
  const later=after(f,36*3600);
  const front=eco.update(later);
  const b=front.tracks.find(mark=>mark.id===a.id&&mark.age>5);
  assert.ok(a&&b);
  const lifetime=p=>p.age/(1-p.strength);
  assert.ok(Math.abs(lifetime(a)-180)<.01);
  assert.ok(lifetime(b)>65&&lifetime(b)<90);
  const district='temporary-ecology-use';
  t.after(()=>streamedRegions.delete(district));
  streamedRegions.set(district,{name:'Quartier de contrôle',bounds:[2.31,48.82,2.39,48.9]});
  assert.deepEqual(eco.update(later),{animals:[],tracks:[]});
  streamedRegions.delete(district);
  assert.deepEqual(eco.update(later),front);
});

test('Archive honours a 128-event ceiling, validates shape and recovers when storage is denied',t=>{
  const {values,data}=storage(t);
  const {f}=approach();
  const calm={...f,dt:0};
  const reference=new PlanetEcology().update(calm);
  for(const raw of ['{','a'.repeat(32769),'{"version":2}','{"version":1,"alarms":[null]}',
    '{"version":1,"alarms":[{"id":"0-1-2-3","at":1,"dx":1e300,"dy":0,"x":1,"y":2}]}']){
    values.set(ECOLOGY_KEY,raw);
    assert.deepEqual(new PlanetEcology().update(calm),reference);
  }
  const alarms=Array.from({length:128},(_,i)=>({id:'3-'+i+'-73-1',at:(f.jd-2451545)*86400-129+i,x:1,y:0,dx:10,dy:1}));
  values.set(ECOLOGY_KEY,JSON.stringify({version:1,alarms}));
  const eco=new PlanetEcology();
  eco.update(f);
  data.setItem=()=>{throw new Error('quota');};
  assert.equal(eco.save(),false);
  data.setItem=(k,v)=>values.set(k,v);
  assert.equal(eco.save(),true);
  const record=JSON.parse(values.get(ECOLOGY_KEY));
  assert.equal(record.alarms.length,128);
  assert.notEqual(record.alarms[0].id,alarms[0].id);
  assert.ok(values.get(ECOLOGY_KEY).length<=32768);
  data.getItem=()=>{throw new Error('denied');};
  assert.deepEqual(new PlanetEcology().update(calm),reference);
});

const utc=(month,day,hour=4)=>Date.UTC(2026,month-1,day,hour)/86400000+2440587.5;
const northHerd=frame=>frame.animals.filter(a=>a.id.startsWith('4-75596-88586-'));
function atCamp(jd){
  const p=finnmarkCentre(jd);
  return {...observer(p.lat,p.lon),jd};
}

test('Eight reindeer cross 28.19 km of Finnmark in April, summer on the plateau and return to the same winter camp in September',t=>{
  const eco=new PlanetEcology();
  const winter=northHerd(eco.update(atCamp(utc(1,1))));
  const ids=winter.map(a=>a.id).sort();
  assert.equal(ids.length,8);
  const old=eco.update({...atCamp(utc(1,1)),jd:utc(7,1)});
  assert.equal(northHerd(old).length,0);
  let length=0,probes=0,maxGrade=0;
  for(let leg=0;leg<4;leg++){
    const start=utc(4,18+leg);
    const previous=new Map();
    for(let second=0;second<=7200;second+=4){
      const jd=start+second/86400,p=finnmarkCentre(jd);
      if(second===0)assert.ok(inverseGeo(p,FINNMARK[leg]).metres<.01);
      if(second===7200)assert.ok(inverseGeo(p,FINNMARK[leg+1]).metres<.01);
      for(const offset of [-112,-56,0,56,112]){
        const point=advanceGeo(p,Math.PI/2,offset);
        const h=surfacePoint(point.lat,point.lon);
        assert.equal(h.wet,false);
        assert.ok(h.shore>150);
        assert.equal(cityDistrict(point.lat,point.lon),null);
        const prev=previous.get(offset);
        if(prev){
          const d=inverseGeo(prev.point,point).metres;
          if(offset===0)length+=d;
          if(d>.1)maxGrade=Math.max(maxGrade,Math.abs(h.height-prev.height)/d);
        }
        previous.set(offset,{point,height:h.height});
        probes++;
      }
      if(second%60===0){
        const {height}=surfacePoint(p.lat,p.lon);
        const view={...observer(p.lat,p.lon),jd,onFoot:false,agl:70,altitude:height+70};
        const herd=northHerd(eco.update(view));
        assert.deepEqual(herd.map(a=>a.id).sort(),ids);
        assert.ok(herd.every(a=>a.species==='reindeer'&&a.distance<30&&a.speed<=2.4));
      }
    }
    const spring=atCamp(start+1/24),autumn=atCamp(utc(9,24-leg,5));
    assert.ok(inverseGeo(spring,autumn).metres<.01);
    const going=northHerd(eco.update(spring)),back=northHerd(eco.update(autumn));
    assert.ok(going.every(a=>Math.cos(a.heading)>.96));
    assert.ok(back.every(a=>Math.cos(a.heading)<-.96));
  }
  assert.equal(probes,36020);
  assert.ok(maxGrade<.1&&Math.abs(length-28188.58)<.05);
  for(const [jd,i] of [[utc(2,1),0],[utc(7,1),4],[utc(9,23,9),1],[utc(12,21),0]]){
    const f=atCamp(jd);
    assert.ok(inverseGeo(f,FINNMARK[i]).metres<.01);
    assert.deepEqual(northHerd(new PlanetEcology().update(f)).map(a=>a.id).sort(),ids);
  }
  t.diagnostic('Finnmark · '+length.toFixed(2)+' m · '+probes+' dry samples · '+(100*maxGrade).toFixed(2)+'% maximum grade');
});

test('Migrants leave anchored marks and recover their escape relative to the moving herd after reloading',t=>{
  const {values}=storage(t);
  const eco=new PlanetEcology();
  const f=atCamp(utc(4,20,5));
  const track=eco.update(f).tracks.find(p=>p.id.startsWith('4-75596-88586-')&&p.age>4&&p.age<10);
  assert.ok(track);
  const match=p=>p.id===track.id&&p.lat===track.lat&&p.lon===track.lon;
  assert.ok(eco.update(after(f,1)).tracks.some(match));
  const alarm=eco.update({...after(f,1),dt:.1});
  assert.equal(northHerd(alarm).filter(a=>a.state==='flee').length,8);
  assert.ok(eco.save()&&values.has(ECOLOGY_KEY));
  const next=after(f,2.4);
  const current=eco.update(next),resumed=new PlanetEcology().update(next);
  assert.equal(northHerd(current).filter(a=>a.state==='flee').length,8);
  assert.deepEqual(current,resumed);
  // A return the following day uses the same identities at the next stage.
  const dayLater=atCamp(utc(4,21,5));
  assert.equal(northHerd(eco.update(dayLater)).length,8);
  assert.equal(northHerd(eco.update({...f,jd:dayLater.jd})).length,0);
});
