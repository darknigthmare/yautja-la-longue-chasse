import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const {outputFiles:[bundle]}=await build({stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
import {STAR_SYSTEMS,mul} from './app/game/spee/starCatalog';
import {surfaceFrame,surfacePoint,makeTerrain} from './app/game/spee/exoTerrain';
import {cityPoint,hasCities} from './app/game/spee/exoCityPlan';
import {warLog} from './app/game/spee/reserveDrop';
import {createSpeeState,isSpeeState} from './app/game/spee/simulation';
import {createSpeeStore} from './app/game/spee/storage';
import {ExoCitySession} from './app/game/spee/exoCitySession';
function cityFixture(style){
  for(const s of STAR_SYSTEMS)for(const b of s.bodies){
    if(!hasCities(b))continue;
    const terrain=makeTerrain(b,[],s.id);
    for(let i=0;i<60;i++){
      const u=surfaceFrame({lat:-60+(i*37)%120,lon:(i*71)%360-180}).up;
      const city=terrain.cities.near(mul(u,b.radius),40000).find(v=>!style||v.city.style===style)?.city;
      if(!city)continue;
      const world={system:s.id,body:b.id};
      const at=(x,z)=>surfacePoint(cityPoint(city,x,z,b.radius));
      const post=i=>at(city.posts[i].x,city.posts[i].z-2.2);
      const log=warLog(world,{drop:post(0),ship:at(0,city.radius+190),site:at(5,5)},{lat:43.72,lon:7.42},2461098);
      if(!log)continue;
      const state=createSpeeState();
      Object.assign(state,{space:log,phase:'space',insertion:'ship',third:false});
      if(!isSpeeState(state))throw Error('État de départ incorrect');
      return {world,at,post,city,b,log,state};
    }
  }
  throw Error('Aucun terrain disponible');
}
export {cityFixture,isSpeeState,createSpeeStore,ExoCitySession};
export * from './app/game/spee/cityLife';
export {validWorks} from './app/game/spee/exoSurface';
export {openSystem,systemReport} from './app/game/spee/systemMemory';
export {civicMesh} from './app/game/spee/exoCityMesh';
export {wakeCity,newCityRegister,stepCity} from './app/game/spee/exoCityRules';
export {openExchange} from './app/game/spee/portMarket';
`},bundle:true,format:'esm',platform:'node',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const quiet={events:[],dodging:false,veiled:true,holding:false};

test('une course entre deux portes requiert la borne physique, survit au départ et paie une seule fois',async t=>{
  const {world,city,state,log,post}=m.cityFixture();
  const session=new m.ExoCitySession(null);
  t.diagnostic(city.name+' · '+world.body+' · '+city.id);
  session.step(log,2461098,.025,quiet);
  assert.equal(session.consult(log,'dispatch'),null);
  assert.ok(session.consult(log));
  const offer=session.readout(log).civic;
  assert.ok(offer&&offer.delivery.canTake);
  assert.equal(offer.credit,28);
  assert.ok(session.consult(log,'dispatch').done);
  assert.equal(session.consult(log,'handOver'),null);
  const c=log.cityMemory[0],x=log.charts.exchange;
  assert.equal(x.credit,28);assert.ok(m.passage(c));
  assert.ok(m.isSpeeState(state));
  const store=m.createSpeeStore(),restored=(await store.previewImport(await store.exportSave(state))).state;
  assert.deepEqual(restored.space.cityMemory,log.cityMemory);
  const saved=restored.space;
  delete saved.exo;
  assert.ok(m.openSystem(saved,'sys-c0de2a7b1055',m.validWorks));
  assert.equal(saved.cityMemory,undefined);
  assert.equal(m.systemReport(saved)[0].cities,1);
  assert.ok(m.openSystem(saved,world.system,m.validWorks));
  saved.exo={...log.exo,...post(offer.delivery.to)};
  const again=new m.ExoCitySession(null);
  again.step(saved,2461098,.025,quiet);
  assert.ok(again.consult(saved));
  assert.ok(again.readout(saved).route.arrived);
  assert.ok(again.consult(saved,'handOver').done);
  assert.equal(saved.charts.exchange.credit,33);
  assert.ok(!again.consult(saved,'handOver'));
  again.consult(saved);
  assert.equal(again.consult(saved,'dispatch').done,false);
  assert.equal(saved.cityMemory[0].trips,1);
  assert.ok(m.isSpeeState(restored));
});

test('la soute des stations, les ateliers, la confiance et les relèves partagent une seule économie',()=>{
  const {city,world,state,log}=m.cityFixture(),c=m.localCity(log,city,world),x=m.openExchange(log,0);
  const act=a=>m.cityDeal(city,c,x,0,log.biosphere.clock,a);
  const credit=x.credit,qty=c.stores.plate;
  assert.equal(act('deliver-plate'),undefined);
  assert.ok(act('acquire-plate'));assert.equal(x.hold.plate,1);
  assert.ok(act('deliver-plate'));assert.equal(x.hold.plate,0);
  assert.equal(c.stores.plate,qty);assert.equal(x.credit,credit-2);
  for(const k of ['plate','aid','cell']){
    assert.ok(act('build-'+k));assert.equal(act('build-'+k),undefined);
  }
  assert.equal(c.works,7);assert.equal(x.credit,8);assert.ok(m.passage(c));
  assert.ok(m.isSpeeState(state));
  const mesh=m.civicMesh(city,c.works);
  assert.ok(mesh.getAttribute('position').count>900&&Number.isFinite(mesh.boundingSphere.radius));
  mesh.dispose();
  const all=m.shiftFolk(city,c);
  assert.deepEqual(m.shiftFolk(city,c),all);
  m.cityOffense(c,true);assert.ok(!m.passage(c));assert.equal(m.publicOrder(c),'Couvre-feu');
  const copy=structuredClone(c);
  for(let n=1;n<=5760;n++)m.settleCity(city,copy,n*m.shiftTicks);
  log.biosphere.clock=5760*m.shiftTicks;
  m.settleCity(city,c,log.biosphere.clock);
  assert.deepEqual(c,copy);
  assert.equal(m.publicOrder(c),'Prospérité');
  assert.ok(m.isSpeeState(state));
  for(const patch of [{population:1},{works:10},{trust:-18},{shift:5761},{id:'earth/0/0/0'},{stores:{...c.stores,cell:25}},{parcel:{from:0,to:0,good:'cell',until:12}}]){
    assert.equal(m.isSpeeState({...state,space:{...log,cityMemory:[{...c,...patch}]}}),false);
  }
});

test('un laissez-passer cesse au combat, l’expiration et les marques restent acquises après éviction',()=>{
  const {city,world,log}=m.cityFixture(),c=m.localCity(log,city,world),x=m.openExchange(log,0);
  assert.ok(m.cityDeal(city,c,x,0,0,'dispatch'));
  const s=m.wakeCity(city,100,m.newCityRegister());
  const f={...s.foes[0],kind:'garde',x:0,z:13,y:0,yaw:Math.PI};
  s.foes=[f];
  const idle={at:{x:0,y:0,z:0,pitch:0,yaw:0},inside:true,passage:m.passage(c),veiled:false,dodging:false,reachM:3,arc:1,rangeM:58,damage:32,holding:false,still:true};
  m.stepCity(s,1,idle);assert.equal(s.suspicion,0);
  m.stepCity(s,.2,{...idle,weapon:'plasma'});assert.ok(s.level);
  const to=c.parcel.to;
  assert.equal(m.cityDeal(city,c,x,to,2*m.shiftTicks,'handOver'),undefined);
  assert.ok(!m.passage(c));assert.equal(c.trust,-1);
  assert.ok(m.honorNotice(c,7));assert.equal(m.honorNotice(c,7),false);assert.equal(m.honorNotice(c,5),false);
  assert.equal(c.trust,2);
});
