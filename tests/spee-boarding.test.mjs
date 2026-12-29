import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {sector,pilot,STAR_SYSTEMS,step,neutral,starCommand,V,sub,add,mul,norm,isSpeeState};
    export * from './wreckOrbit';
    export * from './boarding';
    export * from './boardingPlan';
    export {validWorks} from './exoSurface';
    export {systemReport,openSystem} from './systemMemory';
    export {migrateSpeeState} from './storage';
    export {partFacing} from './starDamage';
    export {panels} from './hullPanels';
    export {snapshot,shipPoint,shipLocal} from './shipBasis';
    export {separateCourier} from './courierContact';
    export * from './flightUnits';
    import {STAR_SYSTEMS,mul,sub,add,V,norm} from './starCatalog';
    import {banishedIn,foeShip,canChallenge} from './starDuel';
    import {departSystem} from './navigation';
    import {starCommand,starTarget,stepStarflight} from './starflight';
    import {newSpace,separate} from './space';
    import {createSpeeState,isSpeeState,step,neutral} from './simulation';
    const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:true,duel:true};
    function sector(skiff=true,kind='conque',rank=undefined){
     for(const s of STAR_SYSTEMS)for(const foe of banishedIn(s.id)){
      if((kind&&foeShip(foe)!==kind)||(rank!==undefined&&foe.rank!==rank))continue;
      const log=newSpace({lat:43.72,lon:7.42});log.reserve=100;if(skiff)separate(log);log.target=null;
      if(!departSystem(log,s.id,2461098))continue;
      const f=log.interstellar;stepStarflight(f,idle,f.leg.duration);
      if(f.anchor!==foe.body){f.charge=100;if(!starTarget(f,foe.body)||!starCommand(f,'jump'))continue;stepStarflight(f,idle,f.leg.duration);}
      f.velocity=V();f.mode='coast';f.warning='';
      const state=createSpeeState();
      Object.assign(state,{space:log,phase:'space',insertion:'ship',third:true});
      if(!canChallenge(f)||!isSpeeState(state))throw Error('État de départ incorrect');
      return {state,foe,log,f};
     }
     throw Error('Aucun repaire');
    }

    import {courier,tether,approach} from './wreckOrbit';
    import {deckNext,stationFor,dist,siteOf} from './boardingPlan';
    import {boardCommand,focus} from './boarding';
    function pilot(state){
     const log=state.space,f=log.interstellar,w=courier(log);
     const check=(where='')=>{
        let s=JSON.parse(JSON.stringify(state)),b=log.boarding;
        if(!isSpeeState(s))throw Error('État incorrect '+[where,b?.phase,b?.time,b?.progress,b?.x,b?.z]);
     };
     function tick(n=1,c=neutral()){for(let i=0;i<n;i++)step(state,c);check('tick '+n);}
     function walk(kind){
        let b=log.boarding;
        let want=stationFor(kind),site=siteOf(kind);
        let attempts=0;
        while(dist(b,want)>.08&&attempts++<1800&&b.phase==='deck'){
           const q=deckNext(w,b,want);if(!q)throw Error('Inaccessible '+kind);
           b.yaw=Math.atan2(q.x-b.x,b.z-q.z);step(state,{...neutral(),forward:1,sprint:true});
        }
        b.yaw=Math.atan2(site.x-b.x,b.z-site.z);check(kind);
        if(attempts>=1800||b.phase!=='deck')throw Error('Arrêt '+[kind,attempts,b.phase,b.x,b.z,b.integrity]);
        if(focus(w,b)?.kind!==kind)throw Error('Poste hors de portée '+kind);
     }
     function act(k='interact'){boardCommand(log,k);check('act');}
     function dock(){f.position=add(w.position,w.forward,-82);f.forward=w.forward;f.up=w.up;f.velocity=V();f.mode='coast';
        if(!tether(log))throw Error('Pas de sas '+JSON.stringify(approach(w,f)));check('start');
     }
     return {tick,check,walk,dock,act,w,state,f,log};
    }

  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {sector,pilot,STAR_SYSTEMS,step,neutral,starCommand,V,sub,add,mul,norm,isSpeeState,
  triangulate,courier,tether,approach,towTime,socket,boardCommand,boardingReport,inSight,
  stepTow,countEvidence,validWorks,systemReport,openSystem,migrateSpeeState,partFacing,panels,
  snapshot,shipPoint,shipLocal,separateCourier,changeScale,distanceLabel,showMetres,
  consoles,stationFor,fits,visible,dist}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const clone=s=>JSON.parse(JSON.stringify(s));
const restore=s=>pilot(migrateSpeeState(clone(s)));
function begin(skiff=true){
  const {state,log}=sector(skiff);
  assert.ok(triangulate(log));
  return pilot(state);
}
function visit(skiff=true){
  const p=begin(skiff);
  p.dock();p.tick(240);assert.equal(p.log.boarding.phase,'deck');return p;
}
function use(p,...stations){
  for(const name of stations){
    p.walk(name);
    if(name==='airlock')p.tick(260);
    p.act();
    if(name!=='airlock')assert.ok(p.w.on.includes(name),name);
  }
}

test('Le SOS reste ancré. Les deux coques rejoignent et quittent le sas par les commandes normales',()=>{
  for(const skiff of [true,false]){
    let p=begin(skiff);
    const {w,state,f,log}=p;
    const d=norm(sub(f.position,w.position));
    assert.ok(d>=1379.99&&d<=1759.01);
    assert.equal(triangulate(log),w);assert.equal(tether(log),false);
    assert.match(f.warning,/Approchez/);
    let ticks=0;
    while(++ticks<500&&approach(w,f).range>183)step(state,{...neutral(),forward:1});
    assert.ok(ticks<500&&approach(w,f).speed>=360);
    assert.ok(starCommand(f,'brake'));p.tick(90);
    const frame=snapshot(f);
    assert.ok(approach(w,f).clear);
    f.velocity=mul(f.forward,16.01);assert.ok(!tether(log));assert.match(f.warning,/Freinez/);
    f.velocity=V();f.forward=mul(f.forward,-1);assert.ok(!tether(log));assert.match(f.warning,/Orientez/);
    f.position=shipPoint(w,V(28,0,45));assert.ok(!tether(log));assert.match(f.warning,/cône/);
    Object.assign(f,frame);
    assert.ok(tether(log));assert.equal(log.boarding.phase,'clamp');
    assert.ok(!boardCommand(log,'interact'));
    p.tick(88,{...neutral(),forward:1});
    assert.ok(log.boarding.progress>.4&&log.boarding.progress<.46);
    p=restore(p.state);p.act('back');p.tick(90);
    assert.equal(p.log.boarding,undefined);assert.equal(p.w.reward,0);
    assert.ok(norm(sub(p.f.position,frame.position))<.0001);
    assert.ok(tether(p.log));p.tick(208);
    assert.equal(p.log.boarding.phase,'deck');
    assert.ok(norm(sub(p.f.position,socket(p.w,skiff).position))<.0001);
    assert.equal(p.log.derelicts.length,1);
  }
});

test('Les cloisons, les preuves et les commandes de sécurité conditionnent l’accès aux postes',()=>{
  const p=visit(),b=p.log.boarding;
  assert.equal(consoles.length,10);
  assert.ok(!fits(p.w,0,-10));
  assert.ok(!visible(p.w,{x:0,z:-6},{x:0,z:-10}));
  p.act();assert.equal(b.phase,'deck');assert.match(b.notice,/incomplet/);
  p.act('thermal');assert.ok(b.scan>6&&b.energy===88);
  p.act('view');assert.equal(b.first,false);
  p.act('cloak');assert.equal(b.cloak,true);
  p.walk('pressure');p.act();assert.match(b.notice,/courant/);
  assert.equal(p.w.on.length,0);
  use(p,'cell','sentry');
  p.walk('crew');p.act();assert.match(b.notice,/air au pont/);
  assert.equal(p.w.crew,null);
  use(p,'radio');assert.equal(p.w.open,false);
  use(p,'charts');assert.ok(p.w.open);assert.ok(fits(p.w,0,-10));
  assert.equal(countEvidence(p.w),2);
  assert.ok(visible(p.w,{x:0,z:-6},{x:0,z:-10}));
  use(p,'record','pressure','crew');
  p.act('jump');const start={...p.w.crew};
  use(p,'airlock');assert.deepEqual(p.w.crew,start);
  assert.equal(b.phase,'deck');assert.match(b.notice,/Rappelez/);
  p.act('jump');p.tick(460);
  assert.ok(dist(p.w.crew,b)<3.15);p.act();
  assert.equal(b.phase,'release');p.tick(210);
  assert.ok(p.w.settled);assert.equal(p.w.reward,24);
});

test('Une seule prime à l’extraction puis au remorquage, y compris après chaque reprise',()=>{
  for(const skiff of [true,false]){
    let p=visit(skiff);
    p.act('cloak');
    use(p,'cell','radio','pressure','sentry','tow');
    p=restore(p.state);
    use(p,'charts','seal','crew','record');
    p=restore(p.state);
    use(p,'airlock');p.tick(122);
    assert.equal(p.log.boarding.phase,'release');
    assert.equal(p.w.reward,0);
    p=restore(p.state);p.tick(180);
    assert.ok(p.w.settled);assert.equal(p.w.crew,null);
    assert.equal(p.log.charts.exchange.credit,54);
    assert.ok(!tether(p.log));
    p.tick(720);p=restore(p.state);assert.ok(p.w.tender>10&&p.w.tender<towTime);
    p.tick(1400);assert.equal(p.w.reward,34);assert.equal(p.log.charts.exchange.credit,62);
    assert.equal(systemReport(p.log)[0].towed,1);
    p=restore(p.state);
    assert.equal(stepTow(p.log,1000,2000),false);
    assert.equal(p.log.charts.exchange.credit,62);
    assert.equal(p.w,triangulate(p.log));assert.ok(!tether(p.log));
  }
});

test('Courrier abandonné, sortie de maintenance et paiement différé au retour dans le secteur',()=>{
  let p=visit();
  use(p,'cell','sentry','radio','seal','pressure','crew','record','airlock');
  p.tick(2200);
  assert.ok(p.w.settled);assert.equal(p.w.reward,24);assert.equal(p.w.tender,0);
  assert.equal(p.w.since,null);assert.equal(p.log.charts.exchange.credit,52);
  p=restore(p.state);p.dock();p.tick(214);
  assert.equal(boardingReport(p.w,p.log.boarding).next,'tow');
  use(p,'tow');p=restore(p.state);use(p,'airlock');
  p.tick(240);p=restore(p.state);
  assert.ok(!tether(p.log));assert.ok(p.w.since>0);
  assert.ok(stepTow(p.log,1/60,p.w.since+towTime+3));
  assert.equal(p.w.reward,32);assert.equal(p.log.charts.exchange.credit,60);
  assert.equal(stepTow(p.log,1/60,p.w.since+1000),false);
  assert.equal(p.log.charts.exchange.credit,60);
});

test('Le retrait est annulable, les blessures des sentinelles et le journal changent de page avec le système',()=>{
  let p=visit();
  use(p,'cell','radio');p.act('back');p.tick(135);p.act('back');
  assert.equal(p.log.boarding.recall,0);
  p.w.guards[0].hp=1;
  p.act('back');p.tick(470);
  assert.equal(p.log.boarding,undefined);assert.equal(p.w.reward,0);
  const old=clone(p.w),id=p.w.system,next=STAR_SYSTEMS.find(s=>s.id!==id).id;
  assert.ok(openSystem(p.log,next,validWorks));
  assert.equal(courier(p.log),undefined);
  assert.equal(systemReport(p.log)[0].dormant,true);
  const cold=clone(p.log.systemArchive[0]);delete p.log.systemArchive;
  assert.ok(!openSystem(p.log,id,validWorks,{...cold,system:next}));
  assert.ok(!openSystem(p.log,id,validWorks,{...cold,data:'{}'}));
  assert.ok(openSystem(p.log,id,validWorks,cold));
  p=restore(p.state);assert.deepEqual(p.w,old);
  assert.ok(openSystem(p.log,id,validWorks,cold));
  assert.equal(p.w,triangulate(p.log));p.dock();p.tick(240);
  assert.ok(!openSystem(p.log,next,validWorks));
  assert.ok(p.w.on.includes('cell'));assert.equal(p.w.guards[0].hp,1);
});

test('Les sentinelles voient le mouvement et les cloisons coupent la ligne de tir',()=>{
  const p=visit(),b=p.log.boarding,g=p.w.guards[0];
  Object.assign(g,{x:0,z:8,cool:0,charge:0});
  Object.assign(b,{x:0,z:13,yaw:0});
  assert.equal(inSight(p.w,b),g);p.tick(30);
  assert.ok(g.charge>.45);
  Object.assign(b,stationFor('cell'));p.tick(1);
  assert.ok(!visible(p.w,b,g));assert.equal(g.charge,0);
  Object.assign(b,{x:0,z:13,yaw:0});p.act('cloak');p.tick(6);
  assert.equal(g.charge,0);p.act('guide');
  assert.equal(b.cloak,false);assert.equal(g.hp,2);assert.ok(g.stun>0);
  assert.equal(b.beam.kind,'pulse');
  p.tick(32);Object.assign(b,{x:g.x,z:g.z+1.6});
  p.act('fast');assert.equal(g.hp,0);assert.equal(b.beam.kind,'blade');
  assert.ok(!inSight(p.w,b,true));
  p.tick(60);assert.equal(b.beam,null);
});

test('Panne d’air ou protection rompue, jamais de prime après un rappel de secours',()=>{
  for(const key of ['air','integrity']){
    let p=visit();
    p.log.boarding[key]=0;p.tick();assert.equal(p.log.boarding.forced,true);
    assert.ok(!boardCommand(p.log,'interact'));p=restore(p.state);p.tick(230);
    assert.equal(p.log.boarding,undefined);assert.equal(p.w.reward,0);
    assert.ok(!p.w.settled);assert.ok(tether(p.log));
  }
});

test('Une mauvaise pose, un secteur dupliqué ou un journal de bord forgé ne peuvent être chargés',()=>{
  const p=visit(),s=p.state;
  const corrupt=[
    (_,w)=>{w.body='absent';},(_,w)=>{w.system='';},
    (_,w)=>{w.forward=w.up;},(_,w)=>{w.crew={x:0,z:0,stay:false,yaw:0};},
    (_,w)=>{w.guards[0].hp=-1;},(_,w)=>{w.tender=3;},(_,w)=>{w.reward=10;},
    (_,w)=>{w.on=['cell','cell'];},(_,w)=>{w.on=['crew'];},(_,w)=>{w.on=['record'];},
    (_,w)=>{w.open=true;},(l,w)=>l.derelicts.push(w),
    (l,w,b)=>{b.progress=.9;},(l,w,b)=>{b.z=-13;},(l,w,b)=>{b.air=210.1;},
    (l,w,b)=>{b.start.position=shipPoint(w,V(51,0,47));},
    l=>{l.interstellar.position.x+=2;},l=>{l.interstellar.velocity.x=1;},
    l=>{l.derelicts=[];},l=>{l.derelicts=[null];},
  ];
  for(const mutate of corrupt){
    const c=clone(s),l=c.space;
    mutate(l,l.derelicts[0],l.boarding);
    assert.equal(isSpeeState(c),false,String(mutate));
    assert.throws(()=>migrateSpeeState(c));
  }
  assert.ok(isSpeeState(s));
});

test('Mesures SI par défaut, échelle du clan optionnelle et réversible',()=>{
  assert.equal(showMetres(),true);
  assert.equal(distanceLabel(7.46),'7,5 m');assert.equal(distanceLabel(26000),'26 km');
  assert.equal(distanceLabel(1.622e9),'1,6 M km');
  assert.equal(changeScale(),false);assert.equal(distanceLabel(7.46),'7 u');
  assert.match(distanceLabel(24000),/ ks$/);assert.match(distanceLabel(1.622e9),/ Mks$/);
  assert.equal(changeScale(),true);assert.equal(distanceLabel(Infinity),'—');
});

test('Contact continu à grande vitesse et attribution physique d’une avarie, même loin du berceau',()=>{
  for(const skiff of [true,false]){
    const {w,state,f,log}=begin(skiff);
    f.forward=w.forward;f.up=w.up;
    for(const {part,site:[x,y,z]} of panels){
      assert.equal(partFacing({...f,skiff:false},shipPoint(f,V(x,y+81.4,z+120))),part);
    }
    const offset=skiff?V(0,0,0):V(-246,29,0);
    f.position=shipPoint(w,add(offset,V(0,0,900)));
    const from=snapshot(f);
    f.mode='boost';f.velocity=mul(f.forward,108000);
    f.position=shipPoint(w,add(offset,V(0,0,-900)));
    assert.ok(separateCourier(log,state.manifest.hull,from,0,1/60));
    assert.equal(f.mode,'coast');assert.equal(norm(f.velocity),0);
    const stop=shipLocal(w,f.position);
    assert.ok(stop.z>-200&&stop.z<60);
    assert.ok(isSpeeState(state));
    f.position=shipPoint(w,V(512,0,900));
    const miss=snapshot(f);
    f.position=shipPoint(w,V(512,0,-900));
    assert.ok(!separateCourier(log,state.manifest.hull,miss,0,1/60));
  }
});
