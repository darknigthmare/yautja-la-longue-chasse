import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {newRegister,earthSites,assignSite,advanceRegister,isRegister} from '../app/game/spee/earthRegister.ts';
import {spearBlocks,spearEnvelope,spearPressure,spearSpeed} from '../app/game/spee/orbitalSpear.ts';
import {vehicle} from '../app/game/spee/physics.ts';
import {deliveryBlock,deliveryVisual,occupiesDeck,POD_EXIT,STANDBY} from '../app/game/spee/planetInsertion.ts';
import {
  flightAction,flightFrame,flightInfo,isPlanetFlight,newFlight,restoreFlight,saveFlight,stepFlight,
} from '../app/game/spee/planetFlight.ts';

const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,sprint:false};
const delta=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);
const act=flightAction;
function prepared(kind,agl=200,lat=24.3,lon=9.5,jd=2461119){
  const s=newFlight({lat,lon},jd,surfaceHeight(lat,lon)+agl);
  s.manual=true;
  act(s,kind);
  return s;
}
function begin(...args){
  const s=prepared(...args);
  const info=flightInfo(s);
  assert.equal(info.enabled,true,info.delivery?.hint);
  act(s,'interact');
  assert.equal(s.drop.phase,'release');
  return s;
}
function wait(s,done,seconds=28,controls={},record=()=>{}){
  const c={...idle,...controls};
  for(let i=0;i<seconds*60&&!done(s);i++){
    const before=s.drop?.phase;
    stepFlight(s,c,1/60);
    if(before!==s.drop?.phase||!(i%60)){
      assert.ok(isPlanetFlight(s),JSON.stringify(s).slice(0,512));
      record(s);
    }
  }
  assert.ok(done(s),'Phase '+s.drop?.phase+' à '+s.agl+' m');
}
const advance=(s,seconds,controls={})=>{
  const target=s.time+seconds;
  wait(s,p=>p.time>=target,seconds+.1,controls);
};
const resume=s=>{
  const storage=new Map(),initial=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,
    }});
    assert.ok(saveFlight(s));
    const copy=restoreFlight();
    assert.deepEqual(copy,JSON.parse(JSON.stringify(s)));
    return copy;
  } finally {
    if(initial)Object.defineProperty(globalThis,'localStorage',initial);
    else delete globalThis.localStorage;
  }
};

test('Un choix explicite avant E, annulable sans perdre la navette',()=>{
  const s=prepared('pod');
  delta(flightInfo(s).delivery.mass,930);
  assert.ok(!s.drop&&!s.landing);
  act(s,'operation');
  assert.ok(!s.operation);
  act(s,'drop');
  assert.equal(flightInfo(s).delivery.mass,185);
  act(s,'ship');
  assert.equal(flightInfo(s).delivery,null);
  assert.ok(!s.release&&!s.landing);
  s.vertical=-9;
  act(s,'drop');act(s,'interact');
  assert.match(flightInfo(s).delivery.block,/Stabiliser/);
  assert.ok(!s.drop&&!s.landing);
});

test('Altitudes sol, pente, colonne sèche et rafales contrôlées avant le départ',()=>{
  for(const kind of ['pod','drop']){
    for(const s of [prepared(kind,54.999),prepared(kind,vehicle[kind].release+.02),
      prepared(kind,300,46.45,6.53),prepared(kind,300,24.3,9.5,2461160.5)]){
      assert.ok(!flightInfo(s).enabled);
      assert.ok(flightInfo(s).delivery.block);
      act(s,'interact');
      assert.ok(!s.drop&&!s.onFoot&&!s.landing);
    }
    assert.ok(flightInfo(prepared(kind,55)).enabled);
  }
  const ridge={lat:27.68,lon:87.04};
  assert.equal(deliveryBlock(ridge,'pod',0),'slope');
  assert.equal(deliveryBlock(ridge,'drop',0),undefined);
});

for(const mode of ['pod','drop']){
  test(mode+' · Séparation réversible avec le même point de fixation en mouvement et à la reprise',()=>{
    let s=begin(mode);
    const altitude=s.altitude;
    advance(s,.92);
    delta(s.altitude+deliveryVisual(s).gap,altitude);
    s=resume(s);
    act(s,'back');
    assert.equal(s.drop.phase,'withdraw');
    advance(s,.4);
    s=resume(s);
    delta(s.altitude+deliveryVisual(s).gap,altitude);
    wait(s,p=>!p.drop,1);
    delta(s.altitude,altitude);
    assert.ok(s.manual&&!s.assist&&!s.auto&&s.vertical===0);
  });

  test(mode+' · Du plafond à la sortie, avec reprise à chaque changement de phase',()=>{
    const s=begin(mode,vehicle[mode].release);
    const phases=new Set(),start={lat:s.lat,lon:s.lon};
    let previous=s.altitude;
    wait(s,p=>p.onFoot,234,{},p=>{
      if(!phases.has(p.drop.phase))resume(p);
      phases.add(p.drop.phase);
      assert.ok(p.vertical<=0&&p.vertical>=-vehicle[mode].speed);
      assert.ok(p.agl>=0);
      if(!p.onFoot)assert.ok(p.altitude<=previous);
      assert.ok(flightInfo(p).delivery.pressure<=(mode==='pod'?14000:4200)+1);
      previous=p.altitude;
    });
    assert.deepEqual([...phases],mode==='pod'?['release','fall','opening','field']:['release','fall','field']);
    delta(inverseGeo(s.ship,start).metres,0);
    delta(inverseGeo(s,s.ship).metres,mode==='pod'?POD_EXIT:0);
    assert.equal(flightFrame(s,0).payload.gap,STANDBY);
    assert.equal(occupiesDeck(s,s.ship),mode==='pod');
    assert.equal(s.route.length,1);
    assert.ok(isPlanetFlight(s));
  });

  test(mode+' · Passage du pôle Sud et de l’antiméridien puis récupération en plein vol',()=>{
    const s=begin(mode,660,-89.99999,179.999);
    s.heading=Math.PI;
    advance(s,2.4);
    act(s,'interact');
    advance(s,3.8,{forward:1,sprint:true});
    assert.equal(s.drop.hold,true);
    assert.ok(Math.abs(s.lon)<.2&&Math.cos(s.heading)>.999);
    delta(s.speed,flightInfo(s).delivery.limit);
    assert.ok(Math.abs(s.vertical)<1e-6);
    act(s,'back');
    assert.equal(s.drop.phase,'brake');
    assert.ok(!s.drop.hold);
    wait(s,p=>p.drop?.phase==='lift',4);
    const height=s.altitude;
    resume(s);
    wait(s,p=>!p.drop,5);
    delta(s.altitude,height+STANDBY);
    assert.ok(s.manual&&!s.onFoot&&!s.ship);
  });

  test(mode+' · Palier à vitesse nulle, déport commandé, descente et treuillage sous le niveau marin',()=>{
    const s=begin(mode,55,36.24,-116.82);
    assert.ok(s.altitude<0);
    wait(s,p=>p.drop.phase==='fall');
    const start={lat:s.lat,lon:s.lon};
    act(s,'interact');
    advance(s,1.9,{right:1});
    const travel=inverseGeo(start,s);
    assert.ok(travel.metres>12&&Math.abs(travel.heading-Math.PI/2)<.05);
    advance(s,1.6);
    const height=s.altitude;
    advance(s,.7);
    delta(s.altitude,height);
    resume(s);
    advance(s,.1,{lift:-1});
    assert.ok(!s.drop.hold);
    wait(s,p=>p.onFoot);
    assert.ok(s.altitude<0);
    if(mode==='drop'){
      act(s,'recall');
      wait(s,p=>p.recall?.phase==='hoist');
      resume(s);
    }else{
      act(s,'interact');
      advance(s,.5);
      assert.equal(s.drop.phase,'closing');
      resume(s);
    }
    wait(s,p=>!p.drop);
    assert.ok(!s.onFoot&&!s.recall&&!s.ship&&!s.assist);
    assert.ok(s.altitude<0);
    delta(s.agl,mode==='pod'?STANDBY:16);
  });
}

test('Le retracé s’arrête aux portes sans franchir les pieds de la capsule',()=>{
  const s=begin('pod',110);
  s.heading=1.162;
  wait(s,p=>p.onFoot);
  const a=structuredClone(s.ship);
  act(s,'recall');
  assert.ok(!s.recall);
  advance(s,1.3,{forward:-1});
  assert.equal(s.obstacle,'hull');
  assert.ok(!occupiesDeck(s,s));
  advance(s,6,{forward:1,sprint:true});
  assert.ok(!flightInfo(s).enabled);
  act(s,'guide');
  wait(s,p=>!p.auto);
  assert.ok(s.onFoot&&flightInfo(s).enabled);
  const entry={lat:s.lat,lon:s.lon};
  act(s,'interact');
  assert.deepEqual(s.drop.from,entry);
  assert.equal(s.drop.phase,'closing');
  delta(inverseGeo(s,a).metres,0);
  wait(s,p=>p.drop?.phase==='lift');
  assert.equal(deliveryVisual(s).open,0);
  wait(s,p=>!p.drop);
  assert.equal(s.agl,STANDBY);
  delta(inverseGeo(s,a).metres,0);
});

test('Les essais de réécriture de la charge, du palier et de l’entrée sont refusés',()=>{
  const s=begin('pod',120);
  const rejects=change=>{const copy=structuredClone(s);change(copy);assert.ok(!isPlanetFlight(copy));};
  rejects(x=>{x.drop.hold=true;});
  rejects(x=>{x.drop.phase='bad';});
  rejects(x=>{x.drop.drive=NaN;});
  rejects(x=>{x.drop.extra=2;});
  rejects(x=>{x.release='drop';});
  rejects(x=>{x.speed=4;});
  rejects(x=>{x.ship={lat:1,lon:1,heading:1};});
  wait(s,p=>p.onFoot);
  rejects(x=>{x.drop.heading+=.01;});
  rejects(x=>Object.assign(x,advanceGeo(x.ship,x.ship.heading,.5)));
  act(s,'interact');
  rejects(x=>{delete x.drop.from;});
  rejects(x=>{x.drop.from={lat:x.lat,lon:x.lon};});
  rejects(x=>{x.drop.kind='drop';});
  rejects(x=>{x.drop.from.lon+=1;});
  rejects(x=>{x.drop.warning='wind';});
  assert.ok(isPlanetFlight(s));
});

test('L’assistance interrompt l’accélération du temps aux commandes et à l’approche du sol',()=>{
  const s=begin('pod',4000);
  advance(s,1.8);
  for(let i=0;i<3;i++)act(s,'fast');
  advance(s,.17);
  assert.equal(s.rate,16);
  advance(s,.07,{right:1});
  assert.equal(s.rate,1);
  wait(s,p=>p.agl<160,80);
  advance(s,.035);
  assert.equal(s.rate,1);
  wait(s,p=>p.onFoot);
  assert.equal(s.fast,0);
});

test('Un courant dangereux change la consigne pendant la descente et garde une issue',()=>{
  const s=begin('drop',79);
  advance(s,1.8);
  s.jd=2461160.5;
  advance(s,8);
  assert.equal(s.drop.warning,'wind');
  assert.ok(s.agl>=12-1e-4&&!s.onFoot);
  const calm=resume(s);
  wait(calm,p=>p.onFoot);
  assert.equal(calm.drop.warning,undefined);
  act(s,'back');
  wait(s,p=>!p.drop);
  assert.equal(s.vertical,0);
  assert.ok(s.agl>=STANDBY+12-1e-4);
});

test('Le rapport de mission attend la prise de la capsule par la navette',()=>{
  const r=newRegister(),site=earthSites[0];
  assignSite(r,site.id);
  const s=begin('pod',84,site.lat,site.lon);
  wait(s,p=>p.onFoot);
  r.trip.scanned=true;
  act(s,'interact');
  const log=()=>advanceRegister(r,flightFrame(s,1/60),true,1/60);
  log();
  assert.equal(r.reports.length,0);
  wait(s,p=>p.drop?.phase==='lift');
  advance(s,3);
  log();
  assert.equal(r.reports.length,0);
  wait(s,p=>!p.drop);
  log();log();
  assert.equal(r.reports.length,1);
  assert.equal(r.reports[0].id,site.id);
  assert.ok(isRegister(r));
});

const fire=(s,a)=>flightAction(s,a,undefined,true);
function launched(y=1000,lat=24.3,lon=9.5){
  const s=prepared('spear',y,lat,lon);
  assert.equal(s.release,undefined,'Un module orbital est requis.');
  fire(s,'spear');
  act(s,'interact');
  assert.equal(s.drop,undefined);
  fire(s,'interact');
  assert.equal(s.drop?.kind,'spear');
  return s;
}
test('Drop Spear · colonne entière en SI, pression contrôlée, temps et pose sur trois reliefs',()=>{
  assert.equal(spearSpeed(90000),spearEnvelope.speed);
  assert.ok(spearSpeed(8400)<spearSpeed(40000));
  const tooHigh=prepared('spear',120000.1);
  fire(tooHigh,'spear');
  assert.equal(flightInfo(tooHigh).enabled,false);
  for(const [lat,lon] of [[24.3,9.5],[36.24,-116.82],[-89.99,179.999]]){
    const s=launched(120000,lat,lon);
    let heat=0,pressure=0,fastest=0;
    for(let i=0;i<12000&&!s.onFoot;i++){
      stepFlight(s,idle,1/60);
      heat=Math.max(heat,deliveryVisual(s).heat);
      pressure=Math.max(pressure,flightInfo(s).delivery.pressure);
      fastest=Math.max(fastest,-s.vertical);
      if(!(i%300))assert.ok(isPlanetFlight(s));
    }
    assert.ok(heat>.7&&pressure>spearPressure*.99&&pressure<=spearPressure);
    assert.ok(fastest>1250&&fastest<=spearEnvelope.speed);
    assert.ok(s.time>140&&s.time<170);
    assert.ok(s.onFoot&&!s.spear.used);
    delta(inverseGeo(s.spear,{lat,lon}).metres,0);
    delta(inverseGeo(s,s.spear).metres,POD_EXIT);
    resume(s);
  }
});

test('Drop Spear · trois protections, passage avant, balise et retour unique',()=>{
  let s=launched(100);
  s.heading=2.21;
  wait(s,p=>p.drop?.phase==='opening');
  s=resume(s);
  assert.ok(!s.spear.used);
  wait(s,p=>p.onFoot);
  const a=s.spear;
  for(let i=0;i<3;i++){
    const gap=a.heading+i*2*Math.PI/3;
    assert.ok(spearBlocks(a,advanceGeo(a,gap+Math.PI,1.9)));
    assert.ok(!spearBlocks(a,advanceGeo(a,gap,1.9)));
  }
  assert.ok(occupiesDeck(s,a));
  advance(s,1.1,{forward:-1});
  assert.equal(s.obstacle,'hull');
  assert.ok(!occupiesDeck(s,s));
  advance(s,1,{forward:1});
  act(s,'guide');
  wait(s,p=>!p.auto);
  assert.ok(s.onFoot);
  act(s,'recall');
  wait(s,p=>p.recall?.phase==='lower');
  act(s,'back');
  wait(s,p=>!p.recall);
  assert.ok(s.onFoot&&!s.spear.used);
  act(s,'interact');
  wait(s,p=>!p.drop);
  assert.ok(s.spear.used&&s.manual);
  assert.equal(s.agl,16);
  s=resume(s);
  fire(s,'spear');
  assert.match(flightInfo(s).delivery.block,/déjà/);
  fire(s,'interact');
  assert.ok(!s.drop);
  fire(s,'ship');
  assert.match(flightInfo(s).prompt,/Pétales/);
  assert.equal(occupiesDeck(s,s.spear),true);
  assert.ok(!isPlanetFlight({...s,spear:{...s.spear,used:false}}));
});

test('Drop Spear · renoncer avant le contact conserve la cartouche, même sur une reprise',()=>{
  let s=launched(800);
  advance(s,3);
  assert.ok(!s.spear);
  act(s,'back');
  wait(s,p=>!p.drop);
  s=resume(s);
  fire(s,'spear');
  assert.equal(flightInfo(s).enabled,true);
  fire(s,'interact');
  wait(s,p=>p.onFoot,65);
  for(const field of [{used:true},{at:s.time+1},{lat:s.lat},{heading:Math.PI*2},{unknown:1}]){
    assert.ok(!isPlanetFlight({...s,spear:{...s.spear,...field}}));
  }
});
