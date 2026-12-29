import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export * from './reserveFlight';
  export {exoCommand,resettleExo} from './exoSurface';
  export {starCommand} from './starflight';
  export {newSpace} from './space';
  export {createSpeeState,isSpeeState,step,neutral,act} from './simulation';
  export {createSpeeStore} from './storage';
  export {dropLog,leaveHall,returnToHall} from './reserveDrop';
  export {RESERVES,countryOf} from './exoReserve';
  export {preyData,RESERVE_KEY,HZ} from './reservePrey';
  export {ExoReserveSession} from './exoReserveSession';
  export {rangeTo} from './exoTerrain';
  export {reserveHuntDeploymentHeightV1 as originalHeight} from '../systems/reserveHuntDeploymentV1';
`},bundle:true,write:false,platform:'node',format:'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {RESERVES,countryOf,preyData,HZ,ExoReserveSession,createSpeeState,step,neutral,isSpeeState} = api;
const site = {lat:43.7,lon:7.4}, jd = 2461398.5;
const free = {events:[],dodging:false,veiled:false,holding:false,heat:false,high:0};
const order = (options={})=>({world:'vharuun',prey:['sere-voss'],armed:true,doctrine:'clan',headStart:0,drop:'near',transport:'parachute',...options});
function sortie(options={}) {
  const o=order(options), s=createSpeeState(),session=new ExoReserveSession(null);
  const memory=api.leaveHall(s,api.dropLog(o,site,jd));
  session.bind(s);session.open(o);
  assert.ok(isSpeeState(s));
  return {s,session,memory,d:api.deployment(o),k:countryOf(s.space.exo.body)};
}
function advance({s,session},frame=Infinity,input={}) {
  const controls={...neutral(),...input};
  while(session.fall&&session.fall.frame<frame)step(s,controls);
  assert.ok(isSpeeState(s));
}

test('la courbe de chaque transport suit le déploiement V1 au demi-pas, y compris les paliers',()=>{
  for(const [transport,duration] of [['pod',132],['parachute',150],['heavy',168]]){
    const o=order({transport,headStart:60,prey:preyData.prey.map(p=>p.id)}),d=api.deployment(o);
    assert.equal(d.preyReady,72+150+18);
    assert.equal(d.cargo,d.preyReady+60*30);
    assert.equal(d.land,d.cargo+150+60);
    assert.equal(d.land-d.release,duration);assert.equal(d.ready,d.land+36);
    const evt={transport,releaseTick:d.release,openTick:d.brake,landTick:d.land};
    for(let i=d.release-1;i<=d.ready;i+=.5){
      const a=api.approach(i,transport,d.release,d.brake);
      assert.ok(Math.abs(a.high*8-api.originalHeight(evt,i))<1e-10);
      assert.equal(a.braking,i>=d.brake && i<d.land);
    }
  }
  assert.equal(api.dropLog(order({transport:'instant'}),site,jd),null);
});

test('les cinq planètes, quinze déposes et trois moyens arrivent sur la coordonnée sélectionnée sans dérive',()=>{
  let total=0;
  for (const w of RESERVES) for (const drop of w.drops) for(const transport of ['parachute','heavy','pod']) {
    const run=sortie({world:w.id,drop:drop.id,transport}),{s,session:r,d,k}=run;
    const start=k.point(...drop.at), pilot=s.space.exo, pack=api.packageAt(k,r.hunt.order);
    assert.equal(pilot.body,w.body);
    assert.ok(!k.near(pack.x,pack.z,1.4));
    assert.ok(Math.hypot(pack.x-drop.at[0],pack.z-drop.at[1])>5);
    advance(run,d.release*2,{right:1,forward:1});
    assert.equal(r.readout(s.space).fall.stage,'fall');
    assert.equal(r.readout(s.space).fall.focus.high,60);
    advance(run,d.land*2);
    assert.equal(r.readout(s.space).fall.stage,'ground');
    assert.equal(!!s.pursuit.field.pod,transport!=='parachute');
    advance(run);
    assert.ok(!r.fall);assert.equal(r.hunt.phase,'hunt');
    assert.equal(r.hunt.tick,Math.round((d.ready-d.preyReady)/30*HZ));
    assert.ok(api.rangeTo(start,pilot,k.radius).distance<.0001);
    assert.ok(Math.abs(s.physical-d.ready/30)<1e-6);
    total++;
  }
  assert.equal(total,45);
});

test('le temps accéléré cesse avant le paquetage, sans doubler l’avance ni révéler le chasseur au sol',()=>{
  for(const headStart of preyData.headStarts) {
    const o={headStart,prey:preyData.prey.map(p=>p.id)}, fast=sortie(o), slow=sortie(o);
    const {s,d,session:r}=fast;
    r.advance();
    advance(fast,d.preyReady*2);
    assert.equal(r.hunt.tick,0);
    while(r.fall.hurry) {
      const n=api.fallSpeed(r.hunt.order,r.fall);
      assert.ok(n>0&&n<=16);
      for(let i=0;i<n;i++) step(s,neutral());
    }
    assert.equal(r.fall.frame,d.cargo*2);
    assert.equal(r.hunt.tick,headStart*HZ);
    assert.ok(r.hunt.prey.every(p=>!p.spotted));assert.equal(r.hunt.phase,'hunt');
    r.advance();assert.equal(r.fall.hurry,false);
    advance(slow,d.cargo*2);
    assert.deepEqual(slow.s.pursuit,s.pursuit);
    assert.equal(r.step(s.space,1/60,{...free,events:[{type:'defeat'}]}),null);
    assert.equal(r.over,false);
    assert.equal(r.hunt.shots.length,0);
  }
});

test('sauvegarder en plein freinage conserve la vitesse, les coordonnées et les fuyards du créneau',async()=>{
  for (const transport of ['heavy','pod','parachute']) {
    const run=sortie({transport,headStart:30,world:'iskhel',prey:['oren-kest','sere-voss','ilya-rhen']}),{s,d,session:r}=run;
    const store=api.createSpeeStore('reserve');
    const keys={forward:.63,right:-.64,yaw:.29};
    advance(run,d.brake*2+71,keys);
    const flight=r.readout(s.space).fall;
    assert.ok(flight.speed>.6 && flight.distance>.8);
    const src=await store.exportSave(s);
    const check=await store.previewImport(src);
    const restored=check.state;
    const session=new ExoReserveSession(null);
    session.bind(restored);
    assert.deepEqual(restored.pursuit,JSON.parse(JSON.stringify(s.pursuit)));
    const copy={s:restored,session};
    advance(run,d.land*2+3,keys);
    advance(copy,d.land*2+3,keys);
    const landed=structuredClone(r.scene(s.space).pod);
    assert.deepEqual(session.scene(copy.s.space).pod,landed);
    advance(run,Infinity,{yaw:1});advance(copy,Infinity,{yaw:1});
    assert.deepEqual(session.scene(copy.s.space).pod,landed);
    assert.deepEqual(restored.space.exo,s.space.exo);
    assert.deepEqual(restored.pursuit,JSON.parse(JSON.stringify(s.pursuit)));
    for(let i=0;i<600;i++){
      session.step(restored.space,1/60,free);r.step(s.space,1/60,free);
    }
    assert.deepEqual(restored.pursuit,s.pursuit);
    assert.ok(isSpeeState(restored));
  }
});

test('la navette, la caisse et la nacelle ne sont pas traversées en pilotant ou à pied',()=>{
  const run=sortie({transport:'heavy'}),{s,d,session:r,k}=run;
  advance(run,d.release*2);
  const a=r.fall, pilot=s.space.exo, pack=api.packageAt(k,r.hunt.order);
  pilot.heading=Math.PI/2;
  for(let i=0;i<230;i++)step(s,{...neutral(),forward:1});
  assert.equal(a.blocked,true);assert.ok(Math.hypot(a.x-pack.x,a.z-pack.z)>=6);
  advance(run);
  const pod=s.pursuit.field.pod,at=k.point(pod.x,pod.z),range=()=>api.rangeTo(s.space.exo,at,k.radius).distance;
  assert.ok(Math.abs(range()-3)<.001);
  for(let i=0;i<120;i++)step(s,{...neutral(),forward:-1,sprint:true});
  assert.ok(range()>=2.6 && range()<2.8);
  assert.ok(isSpeeState(s));
});

test('une charge corrompue est refusée avant la reprise de son IA ou du transport',async()=>{
  const run=sortie({transport:'pod',headStart:15,prey:['sere-voss','ilya-rhen']}),{s,d}=run;
  advance(run,2*d.brake+15);
  for(const damage of [
    b=>b.field.hunt.order.world='a-rien', b=>b.field.hunt.order.transport='instant',
    b=>b.field.hunt.order.prey[1]='sere-voss', b=>b.field.hunt.tick++,
    b=>b.field.fall.frame=-1, b=>b.field.fall.x+=.2, b=>b.field.fall.vx=100,
    b=>b.field.fall.hurry=true, b=>b.field.hunt.prey[0].place='ailleurs',
    b=>b.field.hunt.prey[0].way.push(b.field.hunt.prey[0].place),
    b=>b.field.hunt.shots.push({}), b=>b.field.hunt.tracks.push(null),
    b=>b.field.hunt.prey[0].leg=[[Infinity,0]],b=>b.field.kin.since=12345,
    b=>b.field.hunt.prey[1].n=0, b=>b.field.pod={x:123,z:24,heading:1},
    b=>b.register.version=2,b=>b.register.hunts=[null],
  ]){
    const copy=structuredClone(s);
    damage(copy.pursuit);
    assert.equal(isSpeeState(copy),false,String(damage));
  }
  advance(run,d.land*2+2);
  s.pursuit.field.pod.z+=.001;
  assert.equal(isSpeeState(s),false);
  await assert.rejects(async()=>api.createSpeeStore('reserve').exportSave(s));
});

test('registre local hérité une seule fois, import propre et rapport de repli sans gain',()=>{
  const legacy={version:1,hunts:[{world:'iskhel',jd,captured:1,killed:0,escaped:0,faults:0,doctrine:'clan',lost:false}]};
  const store={getItem:k=>k===api.RESERVE_KEY?JSON.stringify(legacy):null,setItem:()=>assert.fail('registre local écrasé')};
  const r=new ExoReserveSession(store),first=createSpeeState(),second=createSpeeState();
  r.bind(first,true);assert.deepEqual(r.register,legacy);
  r.bind(second);assert.equal(r.register.hunts.length,0);
  const kept=api.leaveHall(second,api.dropLog(order(),site,jd));
  r.open(order());
  assert.equal(r.flightAction(true),false);
  assert.ok(r.readout(second.space).withdrawing);
  r.bind(second,true);
  assert.ok(!r.readout(second.space).withdrawing);
  assert.equal(r.flightAction(true),false);
  assert.equal(r.flightAction(false),false);
  assert.equal(r.fall.hurry,false);
  assert.equal(r.flightAction(true),false);
  assert.equal(r.flightAction(true),true);
  assert.equal(r.flightAction(true),false);
  const report=r.close(jd);
  assert.ok(report.lost);assert.deepEqual(report.reward,{kits:0,charge:0});assert.equal(r.close(jd),null);
  api.returnToHall(second,kept);assert.ok(isSpeeState(second));
  assert.equal(second.pursuit.field,undefined);
  r.bind(first,true);assert.deepEqual(r.register,legacy);
  r.bind(second,true);assert.equal(r.register.hunts.length,1);assert.equal(r.register.hunts[0].lost,true);
  r.persist();
});

test('un bruit par franchissement, sans rejouer celui de l’ouverture après un chargement',()=>{
  for(const [transport,brake,contact] of [['pod','podBrake','land'],['heavy','heavyBrake','heavyLand'],['parachute','canopy','land']]){
    const d=api.deployment(order({transport}));
    const cues=(a,b)=>Array.from({length:b-a},(_,i)=>api.fallCue(d,a+i+1)).filter(Boolean);
    assert.deepEqual(cues(0,2*d.brake),['release','canopy','release','canopy','release',brake]);
    assert.deepEqual(cues(2*d.brake,2*d.ready),['cargoLand',contact,'ready']);
  }
});

test('extraction pilotée · embarquement, interruption de la montée, retour solaire et amarrage au vrai porteur',async()=>{
  for(const world of ['vharuun','oth-varr']){
    const deck=api.newSpace({lat:3,lon:123});
    if(world==='oth-varr')deck.body=deck.carrierBody='mars';
    const s=createSpeeState(),o=order({world,transport:'pod',drop:'far'});
    const k=countryOf(RESERVES.find(w=>w.id===world).body),r=new ExoReserveSession(null);
    const log=api.dropLog(o,site,jd,deck);
    api.leaveHall(s,log);r.bind(s);r.open(o);
    const controls=neutral(),run={s,session:r};
    advance(run);
    const p=r.hunt.prey[0];Object.assign(p,{mode:'taken',hold:60});
    Object.assign(log.exo,k.point(k.world.ship[0]+9,k.world.ship[1]));
    api.resettleExo(log);
    for(let i=0;i<200;i++)r.step(log,1/60,free);
    assert.equal(r.hunt.phase,'extract');assert.equal(r.over,false);
    assert.equal(r.register.hunts.length,0);
    assert.ok(isSpeeState(s));
    assert.ok(api.exoCommand(log,'interact'));assert.equal(log.exo.phase,'landed');
    for(let i=0;i<60;i++)step(s,{...controls,lift:1,right:1});
    assert.ok(log.exo.altitude>10&&log.exo.motion>0);
    assert.ok(api.exoCommand(log,'land'));assert.equal(log.exo.phase,'ascent');
    for(let i=0;i<86;i++)step(s,controls);
    assert.ok(api.exoCommand(log,'land'));assert.equal(log.exo.phase,'flight');
    const altitude=log.exo.altitude;
    for(let i=0;i<10;i++)step(s,controls);
    assert.equal(log.exo.altitude,altitude);
    assert.ok(api.exoCommand(log,'land'));
    for(let i=0;i<1500&&log.exo;i++)step(s,controls);
    assert.equal(log.exo,undefined);
    const report=r.depart(jd);
    assert.deepEqual(report.reward,{kits:2,charge:30});assert.equal(r.depart(jd),null);
    assert.equal(s.phase,'space');assert.equal(log.interstellar.anchor,k.world.body);
    assert.deepEqual(log.carrier,deck.carrier);
    const store=api.createSpeeStore('pilot'), text=await store.exportSave(s);
    const {state:copy}=await store.previewImport(text), reloaded=new ExoReserveSession(null);
    reloaded.bind(copy);
    assert.equal(reloaded.depart(jd),null);
    assert.deepEqual(reloaded.report,report);
    const bad=structuredClone(copy);bad.pursuit.receipt.outcome[0]='dead';assert.ok(!isSpeeState(bad));
    assert.ok(api.starCommand(copy.space.interstellar,'return'));
    for(let i=0;i<600&&copy.space.interstellar;i++)step(copy,controls);
    assert.equal(copy.space.interstellar,undefined);
    assert.equal(copy.space.carrierBody,deck.carrierBody);
    assert.equal(copy.space.body,deck.body);
    api.act(copy,'recall');
    let dock=0;
    for(let i=0;i<2300 && copy.phase!=='hangar';i++){
      step(copy,controls);
      if(copy.phase==='docking')dock++;
      if(i%20===0)assert.ok(isSpeeState(copy),copy.phase);
    }
    assert.ok(dock>400);assert.equal(copy.phase,'hangar');
    assert.equal(reloaded.report.captured,1);
    reloaded.acknowledge();
    assert.equal(copy.pursuit.receipt,undefined);
    assert.equal(copy.pursuit.register.hunts.length,1);
    assert.ok(isSpeeState(copy));
  }
});

test('quitter la réserve avant le verdict ne paie aucun gain',()=>{
  const run=sortie({transport:'heavy'});advance(run);
  const a=run.session.depart(jd);
  assert.equal(a.lost,true);
  assert.deepEqual(a.reward,{kits:0,charge:0});
  assert.equal(run.session.report.left,1);
  assert.equal(run.session.register.hunts[0].lost,true);
  assert.equal(run.session.depart(jd),null);
});
