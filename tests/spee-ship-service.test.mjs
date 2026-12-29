import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './shipService';
    export * from './starDamage';
    export {StarDamageSession} from './starDamageSession';
    export {migrateSpeeState,createSpeeStore} from './storage';
    export {newLife} from './shipLife';
    export {deckAction,deckOptions,newWatch,stops} from './clanWatch';
    export {isSpeeState,createSpeeState,neutral,step} from './simulation';
    export {clanBlocked} from './clanDeck';
    export {duty,ClanWorkshop} from './ClanWorkshop';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {newYard,canReachShip,serviceList,workStage,yardSeconds,wardSeconds,readyPatient,
   shipParts,CLAN_SHIP,wholeShip,StarDamageSession,migrateSpeeState,createSpeeStore,newLife,newWatch,
   deckAction,deckOptions,stops,isSpeeState,createSpeeState,neutral,step,clanBlocked,duty,ClanWorkshop}=
    await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const move=(s,to)=>Object.assign(s.player,stops[to]);
function ship(){
  const s=createSpeeState();s.shipLife={...newLife(),patches:3,seal:true,recovered:3};
  s.watch=newWatch();s.shipDamage={version:1,ships:{
    [CLAN_SHIP]:{...wholeShip(),keel:15,port:69},[s.manifest.hull]:{...wholeShip(),eyes:23},
  }};
  move(s,'engine');assert.ok(isSpeeState(s));return s;
}
const load=s=>migrateSpeeState(JSON.parse(JSON.stringify(s)));
const act=(s,command,id)=>deckAction(s,[],{whole:true,rest(){},treat(){}},command,id);
const tick=(s,n)=>{for(let i=0;i<n;i++)step(s,neutral());};
const job=(s,index=0)=>serviceList(s,s.shipLife).filter(q=>!q.refused)[index];

test('ordres des machines · navette, coque centrale, plafond avant diagnostic et deux stocks distincts',async()=>{
  let s=ship();
  const id=s.manifest.hull,session=new StarDamageSession(null);
  session.bind(s);
  assert.equal(session.parts.keel,15);assert.ok(canReachShip(s,id));
  const service=deckOptions(s,[],true);
  assert.equal(service.options.filter(q=>q.action==='commission').length,3);
  assert.ok(service.options.some(q=>q.id===CLAN_SHIP+':port'&&q.disabled));
  const plan=job(s);
  assert.equal(act(s,'commission','evil'),undefined);
  move(s,'hold');assert.equal(act(s,'commission',plan.id),undefined);move(s,'engine');
  assert.ok(act(s,'commission',plan.id));
  assert.equal(act(s,'commission',plan.id),undefined);
  const visits=new Set();
  for(let n=0;n<yardSeconds*60-1;n++){
    const pose=duty(3,s.time,s.watch,s.shipLife);
    assert.ok(!clanBlocked(pose.x,pose.z));
    visits.add(workStage(s.shipLife.yard.job.elapsed));
    step(s,neutral());
  }
  assert.ok(visits.size===6);
  assert.equal(s.shipLife.patches,3);
  const store=createSpeeStore('yard');
  s=(await store.previewImport(await store.exportSave(s))).state;session.bind(s);
  tick(s,1);s=load(s);session.bind(s);
  assert.equal(session.parts.keel,60);
  assert.equal(s.shipLife.patches,2);
  assert.equal(s.shipLife.repairs,1);
  assert.equal(s.shipLife.yard.job,null);
  assert.equal(s.shipLife.yard.last.before,15);
  tick(s,365);
  const target=job(s);assert.equal(target.ship,id);
  assert.ok(act(s,'commission',target.id));tick(s,100);
  assert.ok(act(s,'standDown'));tick(s,1900);
  assert.equal(s.shipDamage.ships[id].eyes,23);
  assert.equal(s.shipLife.patches,2);
  assert.ok(act(s,'commission',target.id));tick(s,yardSeconds*60+370);
  assert.equal(s.shipDamage.ships[id],undefined);
  assert.equal(s.shipLife.patches,1);
  assert.equal(job(s),undefined);
  s.shipLife.panels=1;
  assert.equal(job(s).id,CLAN_SHIP+':keel');
  assert.ok(act(s,'commission',job(s).id));tick(s,yardSeconds*60);
  assert.equal(load(s).shipDamage.ships[CLAN_SHIP].keel,100);
  assert.equal(s.shipLife.patches,0);
});
test('veille déléguée · interruption par avarie, réparation manuelle et fabrication sur la même relève',()=>{
  let s=ship();
  assert.ok(act(s,'priority'));assert.equal(s.shipLife.yard.level,'urgent');
  tick(s,80);assert.equal(s.shipLife.yard.job.part,'keel');
  s.shipDamage.ships[CLAN_SHIP].keel=4;
  tick(s,1);assert.equal(s.shipLife.yard.job,null);
  assert.equal(s.shipLife.patches,3);
  tick(s,1);assert.equal(s.shipLife.yard.job.before,4);
  s.shipDamage.ships[CLAN_SHIP].keel=60;
  tick(s,74);assert.equal(s.shipLife.yard.job.part,'eyes');
  assert.equal(s.shipLife.patches,3);
  s.shipLife.patches=0;
  const before=s.shipLife.yard.job.elapsed;
  tick(s,120);assert.equal(s.shipLife.yard.job.elapsed,before);
  assert.ok(act(s,'fabricate'));tick(s,400);s=load(s);
  assert.equal(s.shipLife.yard.job.elapsed,before);
  tick(s,500+yardSeconds*60);assert.equal(s.shipLife.yard.done,1);
  assert.equal(s.shipLife.patches,0);
  assert.equal(s.shipDamage.ships[s.manifest.hull],undefined);
  assert.equal(s.watch.bins.plate,1);
  assert.equal(s.shipLife.repairs,1);
});
test('les deux secourus passent sur la couchette, coût réel et reprise des soins sans double débit',()=>{
  let s=ship();move(s,'medical');
  const deck=new ClanWorkshop(),at=()=>deck.update(s.player,s.time,s.watch,s.shipLife);
  assert.equal(readyPatient(s.shipLife),1);
  at();assert.ok(deck.root.getObjectByName('Infirmerie · rapatriement').visible);
  for(const [i,side] of [1,2].entries()){
    assert.equal(readyPatient(s.shipLife),side);
    assert.ok(act(s,'nurse'));
    assert.equal(act(s,'nurse'),undefined);
    assert.equal(s.watch.bins.aid,1-i);
    for(let n=0;n<wardSeconds*60;n++){
      if(n===670)s=load(s);
      const pose=duty(0,s.time,s.watch,s.shipLife);
      assert.ok(!clanBlocked(pose.x,pose.z),JSON.stringify(pose));
      step(s,neutral());
    }
    assert.equal(s.shipLife.ward.patient,null);
    assert.equal(readyPatient(s.shipLife),i===0?2:0);
  }
  assert.equal(load(s).shipLife.ward.fit,3);
  at();assert.equal(deck.root.getObjectByName('Infirmerie · rapatriement').visible,false);
  assert.ok(!act(s,'nurse'));
  assert.equal(s.watch.bins.aid,0);
  move(s,'engine');assert.ok(act(s,'commission',job(s).id));tick(s,yardSeconds*60);
  assert.equal(s.shipLife.yard.rest,3);
});
test('ordres portatifs incomplets ou soins impossibles sont refusés avant copie',()=>{
  const s=ship(),h=s.shipLife;
  assert.ok(shipParts.length===7);
  for(const y of [null,{},[],{...newYard(),level:'hack'},{...newYard(),done:1},{...newYard(),rest:36},
    {...newYard(),job:{ship:'x',part:'eyes',elapsed:0,before:3}},{...newYard(),job:{ship:CLAN_SHIP,part:'eyes',elapsed:yardSeconds,before:3}}]){
    assert.throws(()=>load({...s,shipLife:{...h,yard:y}}));
  }
  for(const ward of [null,{},[],{fit:3,patient:null},{fit:1,patient:{side:1,elapsed:0}},
    {fit:0,patient:{side:2,elapsed:100}}, {fit:-1,patient:null}]){
    assert.throws(()=>load({...s,shipLife:{...h,recovered:1,ward}}));
  }
});
