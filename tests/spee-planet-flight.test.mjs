import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceGeo, inverseGeo } from '../app/game/spee/planetGeodesy.ts';
import { surfaceHeight, surfaceHeightV7, surfaceWet } from '../app/game/spee/planetSurface.ts';
import { localSun, START_JD } from '../app/game/spee/physics.ts';
import { flagshipHull } from '../app/game/systems/flagshipHulls.ts';
import {
  dayFlight, FLIGHT_KEY, flightAction, flightFrame, flightInfo, isPlanetFlight, landingPad,
  newFlight, restoreFlight, saveFlight, setFlightTarget, stepFlight,
} from '../app/game/spee/planetFlight.ts';

const paris={lat:48.86,lon:2.35};
const lima={lat:-12,lon:-77};
const lake={lat:46.45,lon:6.53};
const steep={lat:27.68,lon:87.04};
const ridge={lat:27.51,lon:86.62};
const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const ground=p=>surfaceHeight(p.lat,p.lon);
const close=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
function run(s,frames,controls={}) {
  const c={...idle,...controls};
  for(let i=0;i<frames;i++) stepFlight(s,c,1/60);
  assert.ok(isPlanetFlight(s));
}
function wait(s,done,seconds=40,spec) {
  for(let i=0;i<seconds*60&&!done(s);i++) {
    stepFlight(s,idle,1/60,false,undefined,spec);
    if(!s.onFoot) assert.ok(s.agl>=3&&s.agl<=20_000_000);
    close(s.altitude-s.agl,ground(s));
  }
  assert.ok(done(s),'Transition non terminée '+JSON.stringify(s));
  assert.ok(isPlanetFlight(s,spec));
}
function land(point=paris,heading=0) {
  const s=newFlight(point,START_JD);
  s.heading=heading;
  assert.ok(flightInfo(s).enabled);
  flightAction(s,'interact');
  wait(s,v=>v.onFoot);
  return s;
}

test('Le départ conserve la date sélectionnée et le midi local tient compte de la nuit polaire',()=>{
  const night=Date.UTC(2026,11,21,0)/86400000+2440587.5;
  for(const p of [paris,lima,{lat:90,lon:-135},{lat:-90,lon:0}]) {
    const s=newFlight(p,night);
    assert.equal(s.jd,night);
    assert.ok(s.pitch<0&&s.altitude>=90000&&s.altitude<=180000);
    dayFlight(s);
    const sun=localSun(s.jd,s.lat,s.lon);
    assert.ok(s.jd>night&&s.jd<night+230);
    assert.ok(sun.y>.08);
    close(sun.x,0,1e-6);
    assert.equal(s.time,0);
    assert.ok(isPlanetFlight(s));
  }
  assert.equal(newFlight({lat:0,lon:900},START_JD).lon,-180);
  assert.throws(()=>newFlight({lat:91,lon:0},START_JD));
  assert.throws(()=>newFlight(paris,NaN));
});

test('Les commandes parcourent 360°, accélèrent en temps physique puis freinent progressivement',()=>{
  const s=newFlight(paris,START_JD);
  s.fast=0;
  s.heading=-Math.PI*2;
  stepFlight(s,idle,0);
  assert.ok(isPlanetFlight(s));
  run(s,240,{yaw:Math.PI/2});
  close(Math.cos(s.heading),1);
  run(s,120,{forward:1});
  const speed=s.speed,from={...s};
  assert.ok(speed>100);
  run(s,1);
  assert.ok(s.speed>0&&s.speed<speed);
  assert.ok(inverseGeo(s,from).metres>1);
  flightAction(s,'brake');
  wait(s,v=>v.speed===0,2);
  const parked={...s};
  run(s,60);
  close(inverseGeo(s,parked).metres,0);
  close((s.jd-START_JD)*86400,s.time,.02);
  const rates=[];
  for(let i=0;i<4;i++) {
    flightAction(s,'fast');
    run(s,1,{right:1});
    rates.push(s.rate);
  }
  assert.ok(rates[0]>1&&rates[1]>rates[0]&&rates[2]>rates[1]&&rates[3]===1);
  assert.ok((s.jd-START_JD)*86400>s.time);
});

test('Le nez du vaisseau reste orienté dans la direction du déplacement au franchissement du pôle',()=>{
  const s=newFlight({lat:89.999,lon:73},START_JD);
  s.fast=0;
  run(s,120,{forward:1});
  close(s.heading,Math.PI,1e-5);
  close(s.lon,-107);
  const before=s.lat;
  run(s,60,{forward:1});
  assert.ok(s.lat<before);
});

test('Le guidage rejoint les antipodes, les pôles, les deux côtés du méridien 180 et les continents',()=>{
  const north={lat:90,lon:140},south={lat:-90,lon:-80};
  for(const [a,b] of [
    [paris,lima],[lima,paris],[north,south],[south,north],
    [{lat:0,lon:0},{lat:0,lon:180}],
    [{lat:12,lon:179.98},{lat:12,lon:-179.97}],
    [{lat:-12,lon:-179.97},{lat:-12,lon:179.98}],
  ]) {
    const s=newFlight(a,START_JD);
    s.fast=3;
    setFlightTarget(s,b);
    assert.ok(s.auto&&flightInfo(s).distance>0);
    wait(s,v=>!v.auto,36);
    close(inverseGeo(s,b).metres,0);
    assert.equal(s.speed,0);
    assert.equal(s.vertical,0);
    assert.ok(s.time<36);
  }
});

test('La commande manuelle rend la main, R reprend le cap, annuler efface la destination',()=>{
  const s=newFlight(paris,START_JD);
  setFlightTarget(s,lima);
  run(s,45);
  assert.ok(s.auto);
  run(s,1,{forward:-1});
  assert.ok(!s.auto&&s.target);
  flightAction(s,'guide');
  assert.ok(s.auto);
  flightAction(s,'back');
  assert.ok(!s.auto&&!s.target);
  wait(s,v=>v.speed===0);
  flightAction(s,'descend');
  run(s,15);
  assert.ok(s.vertical<0);
  run(s,1,{lift:1});
  assert.equal(s.assist,null);
});

test('Descente contrôlée, retour orbital et limite haute de 20 000 km au-dessus du terrain',()=>{
  const s=newFlight(paris,START_JD,408000);
  assert.ok(flightInfo(s).canReturn);
  assert.equal(s.altitude,408000);
  s.fast=3;
  flightAction(s,'descend');
  wait(s,v=>!v.assist);
  close(s.agl,12);
  assert.ok(!flightInfo(s).canReturn);
  flightAction(s,'ascend');
  wait(s,v=>!v.assist);
  close(s.altitude,408000);
  assert.ok(flightInfo(s).canReturn);
  flightAction(s,'ascend');
  wait(s,v=>!v.assist);
  close(s.altitude,20_000_000);
  run(s,180,{lift:1});
  close(s.agl,20_000_000);
  assert.equal(s.vertical,0);
  flightAction(s,'interact');
  wait(s,v=>v.onFoot);
  assert.equal(s.agl,0);
  assert.ok(!flightInfo(s).canReturn);
});

test('Même accéléré, le vol rasant ne traverse pas le massif himalayen',()=>{
  const s=newFlight({lat:27.919,lon:86.925},START_JD);
  s.fast=3;
  const c={...idle,lift:-1,forward:1,sprint:true};
  for(let i=0;i<1600;i++) {
    stepFlight(s,c,1/60);
    assert.ok(s.altitude>=ground(s)+3-.001);
    close(s.altitude-ground(s),s.agl);
  }
  // Over a downslope the ship may still be a little above clearance.
  // Hold descent through the end of horizontal braking to reach the stop.
  run(s,180,{lift:-1});
  close(s.agl,3);
  assert.ok(isPlanetFlight(s));
});

test('La rampe est à neuf mètres derrière le vaisseau et la coque reste solide sous tous les caps',()=>{
  for(const heading of [0,.45,Math.PI/2,4.27]) {
    const s=land(paris,heading);
    const frame=flightFrame(s,.02);
    assert.deepEqual(frame.ship,{...paris,heading:s.ship.heading});
    assert.notEqual(frame.ship,s.ship);
    close(inverseGeo(s.ship,s).metres,9);
    close(Math.cos(inverseGeo(s.ship,s).heading-heading),-1);
    run(s,120,{forward:-1});
    const d=inverseGeo(s.ship,s).metres;
    assert.ok(d>=6.8&&d<7);
    flightAction(s,'interact');
    assert.ok(!s.onFoot&&!s.ship);
    close(s.agl,3);
    close(Math.cos(s.heading-heading),1);
  }
});

test('Marche au-delà des limites locales, retour guidé par les virages, réembarquement',()=>{
  // Walk north here. Heading south now leads to the Seine.
  const s=land(paris,Math.PI);
  s.fast=3;
  run(s,310,{forward:1,sprint:true});
  run(s,170,{right:1,sprint:true});
  assert.ok(flightInfo(s).distance>600);
  assert.ok(s.route.length>=2);
  assert.equal(flightInfo(s).enabled,false);
  flightAction(s,'interact');
  assert.ok(s.onFoot);
  const target={...s.ship};
  flightAction(s,'guide');
  wait(s,v=>!v.auto);
  assert.ok(flightInfo(s).distance<13);
  flightAction(s,'interact');
  close(inverseGeo(s,target).metres,0);
  assert.equal(s.route.length,0);
});

test('Même accéléré, le pilote à pied s’arrête devant la Seine et revient sur ses pas',()=>{
  const s=land();
  s.fast=3;
  run(s,310,{forward:1,sprint:true});
  const info=flightInfo(s);
  assert.equal(info.prompt,'Rive atteinte');
  assert.ok(info.distance>13&&info.distance<400);
  assert.equal(s.speed,0);
  assert.ok(!surfaceWet(s.lat,s.lon));
  const river=advanceGeo(s,s.heading,.5);
  assert.ok(surfaceWet(river.lat,river.lon)&&ground(river)>0);
  flightAction(s,'guide');
  wait(s,v=>!v.auto);
  assert.ok(flightInfo(s).enabled);
  flightAction(s,'interact');
  assert.ok(!s.onFoot&&isPlanetFlight(s));
});

test('La marche accélérée s’arrête au pied d’une pente excessive et permet de faire demi-tour',()=>{
  const s=land({lat:-40.81,lon:-72.693333},Math.PI);
  s.fast=3;
  run(s,750,{forward:1,sprint:true});
  const info=flightInfo(s);
  assert.equal(info.prompt,'Pente trop forte');
  assert.equal(s.speed,0);
  assert.ok(info.distance>1000);
  const ahead=advanceGeo(s,s.heading,.4);
  assert.ok((ground(ahead)-s.altitude)/.4>Math.tan(35*Math.PI/180));
  flightAction(s,'guide');
  wait(s,v=>!v.auto);
  assert.ok(flightInfo(s).enabled);
});

test('Les lacs en altitude tiennent lieu de surface en vol et refusent la pose',()=>{
  for(const p of [lake,{lat:-15.85,lon:-69.35}]) {
    const s=newFlight(p,START_JD);
    assert.ok(surfaceWet(p.lat,p.lon)&&ground(p)>300);
    assert.equal(landingPad(s),null);
    const info=flightInfo(s);
    assert.ok(info.water&&!info.enabled);
    assert.equal(info.prompt,'Surface en eau');
    s.fast=3;
    flightAction(s,'descend');
    wait(s,v=>!v.assist);
    close(s.altitude,ground(p)+12);
    run(s,240,{lift:-1});
    close(s.altitude,ground(p)+3);
    flightAction(s,'interact');
    assert.ok(!s.landing&&!s.onFoot);
    assert.ok(isPlanetFlight(s));
  }
});

test('La pose distingue forte pente et écart entre patins, puis revérifie le cap au contact',()=>{
  const mountain=newFlight(steep,START_JD);
  const slope=flightInfo(mountain);
  assert.ok(slope.pad.slope>8);
  assert.equal(slope.prompt,'Pente trop forte');
  assert.ok(!slope.enabled);
  flightAction(mountain,'interact');
  assert.ok(!mountain.landing);

  // Le tricycle classique est stable sous ces deux caps. Kwei garde ici
  // quatre appuis et la même alternance refus / pose autorisée.
  const kwei=flagshipHull('kwei-ship');
  const s=newFlight(ridge,START_JD);
  const info=flightInfo(s,kwei);
  assert.ok(info.pad.slope<8&&info.pad.spread>.8);
  assert.equal(info.prompt,'Appuis instables');
  s.heading=.5;
  const pad=landingPad(s,false,kwei);
  assert.equal(pad.block,null);
  assert.ok(pad.spread<.8);
  const pads=kwei.anchors.landingPads;
  assert.equal(pads.length,4);
  const errors=pads.map(({x,z})=>{
    const point=advanceGeo(s,s.heading+Math.atan2(x,-z),Math.hypot(x,z));
    return ground(point)-pad.height-pad.dx*x-pad.dz*z;
  });
  // Traces avant et arrière inégales : vérifier le maximum et l'équilibre des résidus.
  close(Math.max(...errors.map(Math.abs)),pad.residual);
  for(const axis of ['x','z'])close(errors.reduce((sum,e,i)=>sum+pads[i][axis]*e,0),0);
  flightAction(s,'interact',kwei);
  assert.ok(s.landing);
  s.heading=0;
  wait(s,v=>!v.landing,40,kwei);
  assert.ok(!s.onFoot&&s.agl>=3&&!flightInfo(s,kwei).enabled);
  s.heading=.5;
  flightAction(s,'interact',kwei);
  wait(s,v=>v.onFoot,40,kwei);
  assert.ok(isPlanetFlight(s,kwei));
});

test('Un arrêt contre la coque conserve le temps simulé de la dernière foulée accélérée',()=>{
  const s=land();
  s.fast=3;
  const departure=s.jd;
  run(s,2,{forward:-1,sprint:true});
  assert.equal(s.speed,0);
  assert.equal(s.rate,1);
  close((s.jd-departure)*86400,32/60);
});

test('La mer interdit la pose, le marcheur s’arrête au rivage et peut revenir au vaisseau',()=>{
  const ocean=newFlight({lat:0,lon:-30},START_JD);
  assert.ok(flightInfo(ocean).water&&!flightInfo(ocean).enabled);
  flightAction(ocean,'interact');
  assert.equal(ocean.landing,false);
  // Locate the actual coastline of the installed Natural Earth data.
  const lon=7.26;
  let low=43.5,high=43.76;
  for(let i=0;i<36;i++) {
    const lat=(low+high)*.5;
    if(surfaceWet(lat,lon)) low=lat;else high=lat;
  }
  const shore={lat:high,lon};
  const rim=newFlight(advanceGeo(shore,0,2),START_JD);
  assert.ok(!flightInfo(rim).enabled);
  assert.equal(flightInfo(rim).prompt,'Rive trop proche');
  const s=land(advanceGeo(shore,0,28));
  s.fast=3;
  run(s,120,{forward:1,sprint:true});
  // A dry shore can be exactly at sea level. The coast polygon owns the stop.
  assert.ok(!surfaceWet(s.lat,s.lon)&&s.speed===0);
  assert.ok(inverseGeo(s,shore).metres<1);
  assert.ok(flightInfo(s).distance<29);
  flightAction(s,'guide');
  wait(s,v=>!v.auto);
  assert.ok(flightInfo(s).enabled);
});

test('Le masque pilote les deux équipements et laisse la batterie se recharger après épuisement',()=>{
  const s=newFlight(paris,START_JD);
  flightAction(s,'thermal');flightAction(s,'cloak');
  assert.ok(s.thermal&&s.cloak);
  run(s,1644);
  assert.ok(!s.thermal&&!s.cloak&&s.charge<1);
  run(s,120);
  assert.ok(s.charge>3);
  flightAction(s,'cloak');flightAction(s,'mask');
  assert.ok(!s.mask&&!s.thermal&&!s.cloak);
  flightAction(s,'thermal');
  assert.ok(!s.thermal);
  flightAction(s,'view');
  assert.equal(s.third,false);
});

function withStorage(check) {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map([['history','unchanged']]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),
  }});
  try {check(data);}
  finally {
    if(previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
}

test('Le signet dédié reprend le vol et la marche, protège les autres profils et ignore les états corrompus',()=>{
  withStorage(data=>{
    assert.equal(restoreFlight(),undefined);
    for(const s of [newFlight(paris,START_JD),land()]) {
      if(s.onFoot) run(s,220,{forward:1});
      else {setFlightTarget(s,lima);run(s,150);}
      assert.ok(saveFlight(s));
      const resumed=restoreFlight();
      assert.deepEqual(resumed,s);
      run(s,180);run(resumed,180);
      assert.deepEqual(resumed,s);
      const original=data.get(FLIGHT_KEY);
      assert.equal(JSON.parse(original).version,2);
      for(const change of [
        {time:-1},{lat:91},{lon:180},{altitude:0},{heading:Infinity},{fast:10},{ship:paris},
        {mask:false,thermal:true},{route:[{lat:100,lon:0}]},{auto:true,braking:true},{reports:[]},
        {route:[lake]},{recovery:'broken'},{obstacle:'broken'},
      ]) {
        assert.ok(!saveFlight({...s,...change}));
        assert.equal(data.get(FLIGHT_KEY),original);
      }
    }
    for(const invalid of ['{','X'.repeat(17000),'{}','{"version":1,"state":null}']) {
      data.set(FLIGHT_KEY,invalid);
      assert.equal(restoreFlight(),undefined);
      assert.equal(data.get(FLIGHT_KEY),invalid);
    }
    assert.equal(data.get('history'),'unchanged');
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('off');}});
    assert.ok(!saveFlight(newFlight(paris,START_JD)));
    assert.equal(restoreFlight(),undefined);
  });
});

const oldKey='spee.earth.free-flight.v1';
function legacy(point,walking=false) {
  const s=newFlight(point,START_JD);
  const oldHeight=surfaceHeightV7(point.lat,point.lon);
  s.agl=s.altitude-oldHeight;
  s.target=lima;
  s.charge=78;
  s.thermal=true;
  if(walking) {
    s.ship={...point,heading:s.heading};
    const exit=advanceGeo(point,Math.PI,9);
    s.lat=exit.lat;s.lon=exit.lon;s.heading=exit.heading;s.course=s.heading;
    s.onFoot=true;s.agl=0;s.pitch=-.1;
    s.altitude=surfaceHeightV7(s.lat,s.lon);
    s.route=[{lat:s.lat,lon:s.lon}];
    assert.ok(oldHeight>0&&s.altitude>0);
  }
  return s;
}

test('Le signet v1 est contrôlé avec l’ancien relief avant de rétablir les altitudes',()=>{
  withStorage(data=>{
    const hover=legacy(lake);
    hover.agl=8;
    hover.altitude=surfaceHeightV7(hover.lat,hover.lon)+hover.agl;
    for(const s of [legacy(lake),legacy(paris,true),hover]) {
      if(s.onFoot) assert.notEqual(s.altitude,ground(s));
      const original=JSON.stringify({version:1,state:s});
      data.set(oldKey,original);
      const restored=restoreFlight();
      assert.ok(isPlanetFlight(restored));
      assert.equal(restored.onFoot,s.onFoot);
      assert.deepEqual(restored.ship,s.ship);
      assert.deepEqual(restored.route,s.route);
      assert.equal(restored.recovery,undefined);
      close(restored.altitude-restored.agl,ground(s));
      if(s.agl<=12) close(restored.agl,s.agl);
      else close(restored.altitude,s.altitude);
      assert.equal(data.get(oldKey),original);
      assert.ok(!data.has(FLIGHT_KEY));
    }
    const s=legacy(lake,true);
    for(const change of [{altitude:s.altitude+.01},{ship:null},{heading:-.1},{obstacle:'water'},{route:[{lat:0,lon:-30}]}]) {
      const corrupt=JSON.stringify({version:1,state:{...s,...change}});
      data.set(oldKey,corrupt);
      assert.equal(restoreFlight(),undefined);
      assert.equal(data.get(oldKey),corrupt);
    }
  });
});

test('Un pilote v1 sur un nouveau lac ou des appuis dangereux reprend le vol sans écraser sa position initiale',()=>{
  for(const [point,reason] of [[lake,'water'],[steep,'slope']]) withStorage(data=>{
    const s=legacy(point,true);
    const original=JSON.stringify({version:1,state:s});
    data.set(oldKey,original);
    const restored=restoreFlight();
    assert.ok(isPlanetFlight(restored));
    assert.equal(restored.recovery,reason);
    assert.ok(!restored.onFoot&&!restored.ship&&!restored.landing&&!restored.auto);
    assert.equal(restored.speed,0);
    assert.equal(restored.vertical,0);
    assert.equal(restored.agl,12);
    assert.deepEqual(restored.route,[]);
    for(const key of ['lat','lon','heading','time','jd','charge','thermal','target']) {
      assert.deepEqual(restored[key],s[key]);
    }
    assert.ok(saveFlight(restored));
    assert.equal(data.get(oldKey),original);
    assert.deepEqual(restoreFlight(),restored);
    run(restored,10,{lift:1});
    assert.equal(restored.recovery,undefined);
    assert.ok(saveFlight(restored));
    assert.deepEqual(restoreFlight(),restored);
    data.set(FLIGHT_KEY,'{');
    assert.equal(restoreFlight(),undefined);
    assert.equal(data.get(oldKey),original);
  });
});

test('Each hull flies the way its hangar card says, and the classic one exactly as before',()=>{
  const at=(id,controls,frames=30,start={})=>{
    const s=Object.assign(newFlight(paris,START_JD),{agl:900,manual:true,fast:0,heading:0,course:0,pitch:0,roll:0},start);
    s.altitude=ground(s)+s.agl;
    for(let i=0;i<frames;i++)stepFlight(s,{...idle,...controls},1/60,false,undefined,id&&flagshipHull(id));
    return s;
  };
  const [classic,wolf,feral,kwei]=['classic-predator-spaceship','wolf-ship','feral-spaceship','kwei-ship'];
  const mixed={forward:1,right:.4,lift:.3,yaw:.5,roll:.2};
  assert.deepEqual(at(classic,mixed),at(undefined,mixed));
  const speed=id=>at(id,{forward:1}).speed,climb=id=>at(id,{lift:1}).vertical,turn=id=>at(id,{yaw:1}).heading;
  assert.ok(speed(wolf)>speed(kwei)&&speed(kwei)>speed(classic)&&speed(classic)>speed(feral));
  assert.ok(climb(wolf)>climb(classic)&&climb(feral)>climb(classic)&&climb(kwei)<climb(classic));
  assert.ok(turn(wolf)>turn(feral)&&turn(feral)>turn(classic)&&turn(classic)>turn(kwei));
  for(const id of [wolf,feral,kwei])for(const measure of [speed,climb,turn]){
    const ratio=measure(id)/measure(classic);
    assert.ok(ratio>=.79&&ratio<=1.21,`${id} ${ratio}`);
  }
  // Air resistance settles each hull at its own pace, against the same soft limit.
  for(const id of [classic,wolf,feral,kwei]){
    const s=at(id,{forward:1,sprint:true},900),ratio=s.speed/at(classic,{forward:1,sprint:true},900).speed;
    assert.ok(ratio>.79&&ratio<1.21,`${id} ${ratio}`);
  }
  // A guided approach does not depend on the hull.
  const guided=id=>at(id,{},240,{assist:'descend',guideAltitude:0,manual:false});
  assert.equal(guided(kwei).altitude,guided(classic).altitude);
});
