import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {api,copy,dt,play,scene,world,site,land,place,ship,animals} from './spee-exo-fixture.mjs';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './wildCargo';
    export * from './trialCircle';
    export * from './wildCargoSave';
    export * from './BaySession';
    export {WardBodies,carrierFrame} from './BayBodies';
    export {createSpeeStore} from './storage';
    export {createSpeeState,prepareHangarHull,isSpeeState,pilotSpace,step} from './simulation';
    export {wingStop} from './vivariumPlan';
    export {Vector3,Box3} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-vivarium.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
function yard(){
  const s=w.createSpeeState();
  Object.assign(s.player,w.wingStop);
  s.bay=w.bayOf();
  return s;
}
function stabled(s,options={},niche='runner'){
  const {h,a}=scene(niche,options);
  const m=w.residentPet(s.bay,h,a);
  assert.ok(m);
  m.bed='pen';s.bay.residents.push(m);s.bay.serial++;
  return m;
}
function trained(s,i=0){
  const m=stabled(s,{index:i});
  for(const order of ['tend','tend','feed','lesson']){
    const result=w.tending(s,m.id,order);
    assert.ok(result.ok,result.message);
  }
  w.ageBay(s.bay,14);
  assert.ok(w.tending(s,m.id,'lesson').ok);
  w.ageBay(s.bay,14);
  return m;
}
const circle=(log,hunt)=>({s:{...w.createSpeeState(),phase:'space',space:log},hunt,kennel:new w.BaySession()});
function observe(n='runner',options={}){
  const sc=scene(n,{distance:10,...options});
  const turn=play(sc,{action:'scan'});
  return {...circle(turn.log,turn.hunt),id:sc.id,seed:sc.a.seed};
}
function tick(turn,seconds=dt){
  const {s,kennel}=turn;
  let cue;
  for(let n=0;n<Math.round(seconds/dt);n++){
    const step=play({log:s.space,hunt:turn.hunt});
    s.space=step.log;turn.hunt=step.hunt;
    const signal=kennel.step(s,step.hunt,step.events,dt);
    cue??=signal;
  }
  return cue;
}
test('Maj X · de la visée au caisson, la fronde coûte une fois et la bête ne laisse ni mort ni trophée',()=>{
  const q=observe(),{s,kennel,id,seed}=q;
  const r=kennel.call(s,q.hunt);assert.ok(r.ok,r.message);
  const living=copy(s.space.biosphere);
  tick(q,1);assert.equal(s.bay,undefined);
  const end=tick(q,6);
  assert.ok(end?.ok,end?.message);
  assert.equal(s.bay.residents[0].id,id);assert.equal(s.bay.stock.fronds,11);
  assert.equal(s.bay.caravan.id,id);assert.equal(s.bay.residents[0].bed,'cradle');
  assert.equal(animals(s.space).some(a=>a.seed===seed),false);
  assert.equal(q.hunt.save.honor,0);assert.equal(q.hunt.save.takes.length,0);
  assert.equal(q.hunt.actors[id],undefined);
  assert.ok(api.validBiosphere(s.space.biosphere)&&w.validBay(s.bay,s));
  const twice={...s.space,biosphere:living};kennel.sweep(s.bay,twice);
  assert.equal(animals(twice).length,0);assert.equal(living.regions[0].animals.length,1);
  assert.equal(kennel.boarding(s),undefined,'navette loin');
  assert.equal(kennel.act(s,id,'load').ok,false);
  const p=api.travel(s.space.exo,Math.PI,8,api.exoHuntBody(world).radius);
  s.space.exo.ship=ship(p);
  assert.ok(kennel.boarding(s).ok);
  assert.equal(s.bay.residents[0].bed,'transport');
  assert.equal(s.bay.caravan,null);
  assert.ok(w.validBay(s.bay,s));
});
test('refus · non scanné, gestation, allaitement, jeune et affaibli, puis une interruption gratuite',()=>{
  const {hunt,log}=scene('runner'),q=circle(log,hunt);
  assert.equal(q.kennel.call(q.s,hunt).ok,false);
  for(const options of [{protection:'nursing'},{protection:'pregnant'},{edit:{age:0}},{edit:{energy:.1}}]){
    const {s,kennel,hunt}=observe('runner',options);
    assert.equal(kennel.call(s,hunt).ok,false);assert.equal(s.bay,undefined);
  }
  const moving=observe();
  assert.ok(moving.kennel.call(moving.s,moving.hunt).ok);
  moving.s.space.exo.motion=1;
  assert.equal(tick(moving)?.ok,false);
  assert.equal(moving.hunt.offering,undefined);
  assert.equal(moving.s.bay,undefined);
  assert.equal(animals(moving.s.space).length,1);
});
test('le prédateur doit être immobilisé · le piège est désarmé sur prise vivante',()=>{
  const {s,kennel,id,hunt}=observe('stalker',{distance:4});
  assert.equal(kennel.call(s,hunt).ok,false);
  assert.ok(hunt.actors[id]);
  Object.assign(hunt.actors[id],{mode:'held',until:hunt.save.tick+20});
  hunt.gadgets.push({...site,kind:'trap',held:id,from:0,spent:false,marks:{[id]:2}});
  hunt.rival=id;assert.equal(kennel.call(s,hunt).ok,false);hunt.rival=null;
  const out=kennel.call(s,hunt);assert.ok(out.ok,out.message);
  assert.ok(hunt.gadgets[0].spent&&!hunt.gadgets[0].held&&!hunt.gadgets[0].marks[id]);
  assert.equal(hunt.actors[id],undefined);
  assert.equal(s.bay.stock.fronds,12);assert.ok(w.validBay(s.bay,s));
});
test('du sol à la soute · la session réelle garde identité et quarantaine d’un export à l’autre',async()=>{
  const {log}=land(),s=w.createSpeeState();
  assert.ok(w.pilotSpace(s,'carrier',site));
  s.space=log;log.free=true;
  const e=log.exo;log.biosphere={regions:[],fraction:0};
  e.heading=api.rangeTo(e,e.ship,api.exoHuntBody(world).radius).bearing+Math.PI;
  e.heading=api.wrap(e.heading);
  const {id}=place(log,'runner',{distance:8});
  const turn=play({hunt:api.createExoHunt(),log},{action:'scan'}),q=circle(turn.log,turn.hunt);
  q.s=s;s.space=turn.log;
  assert.ok(w.isSpeeState(s),'arrivée');
  const called=q.kennel.call(s,q.hunt);assert.ok(called.ok,called.message);
  assert.ok(tick(q,6)?.ok);
  assert.ok(w.isSpeeState(s),'escorte');
  const store=w.createSpeeStore('vivarium-21'),text=await store.exportSave(s);
  const imported=(await store.previewImport(text)).state;
  assert.equal(imported.bay.caravan.id,id);
  assert.equal(q.kennel.boarding(imported).ok,true);
  assert.ok(api.exoCommand(imported.space,'interact'));
  const stasis=copy(imported.bay.residents[0]);
  w.ageBay(imported.bay,2400);
  assert.deepEqual(imported.bay.residents[0],stasis);
  assert.ok(w.isSpeeState(imported),'stase');
  assert.equal(w.tending(imported,id,'house').ok,false);
  const home=yard();home.bay=imported.bay;
  assert.ok(w.tending(home,id,'house').ok);
  assert.equal(home.bay.residents[0].quarantine,36);
  assert.equal(w.tending(home,id,'lesson').ok,false);
  w.ageBay(home.bay,36);
  assert.ok(w.tending(home,id,'lesson').ok);
  assert.ok(w.isSpeeState(home));
});

test('six places nominatives · pas de double affectation, pas de rétrécissement en changeant de coque',()=>{
  const s=yard(),b=s.bay,x=stabled(s,{},'grazer'),y=stabled(s,{index:1});
  w.ageBay(b,37);
  assert.ok(w.tending(s,x.id,'stow').ok);
  assert.ok(w.tending(s,y.id,'stow').ok);
  w.prepareHangarHull(s,'wolf-ship');
  assert.equal(w.manifest(b).length,0);
  assert.ok(w.fitError(s,b,x));
  assert.equal(w.tending(s,x.id,'stow').ok,false);
  assert.ok(w.isSpeeState(s));
  for(let n=2;n<6;n++)stabled(s,{index:n});
  assert.equal(w.penVacancy(b),-1);
  const last=scene('grazer',{index:10});assert.equal(w.residentPet(b,last.h,last.a),undefined);
  assert.ok(w.isSpeeState(s));
  const rack=w.carrierFrame(w.sizeOf(x)),box=new w.Box3().setFromObject(rack),g=w.sizeOf(x);
  assert.ok(box.max.z-box.min.z+1e-4>g.length+.22);
  assert.ok(box.max.x-box.min.x>g.width+.22);
  assert.ok(box.max.y>g.height+.1);
});
test('les jeunes gardent leurs traits et leur ascendance · le froid suspend la croissance et les apparentés sont refusés',()=>{
  const s=yard(),b=s.bay,p=trained(s),q=trained(s,1);
  const out=w.tending(s,p.id,'clutch',q.id);
  assert.ok(out.ok,out.message);assert.ok(w.isSpeeState(s));
  const child=b.residents[2],born=copy(child.traits);
  assert.deepEqual(child.line.parents,[p.id,q.id]);assert.equal(child.bed,'egg');
  assert.equal(w.tending(s,p.id,'clutch',q.id).ok,false);
  const other=Object.keys(w.climates).find(k=>k!==child.mode);
  assert.ok(w.tending(s,child.id,'climate',other).ok);
  const pending=child.incubation;
  w.ageBay(b,190);assert.equal(child.incubation,pending);
  assert.ok(w.tending(s,child.id,'climate',w.climateFor(child)).ok);
  w.ageBay(b,pending);assert.equal(child.bed,'pen');assert.equal(child.age,0);
  assert.equal(w.tending(s,child.id,'stow').ok,false);
  for(let n=0;n<181;n++)w.ageBay(b,1);
  assert.ok(w.oldEnough(child));
  assert.deepEqual(child.traits,born);assert.ok(w.isSpeeState(s));
  assert.match(w.kinError(b,p,child),/Ascendance/);
  assert.deepEqual(w.bornTraits(child.seed),child.traits);
  assert.ok(w.tending(s,p.id,'rename','Silex 8').ok);
  assert.equal(w.tending(s,child.id,'rename','Silex 8').ok,false);
  assert.equal(w.tending(s,p.id,'rename','<xy>').ok,false);
});
test('descendance et remise en liberté dans son habitat, aucun gain ou duplicata en cas de double clic',()=>{
  const s=yard(),b=s.bay,x=trained(s),y=trained(s,1);
  assert.ok(w.tending(s,x.id,'clutch',y.id).ok);
  w.ageBay(b,326);
  const child=b.residents[2];
  assert.ok(w.tending(s,child.id,'stow').ok);
  const f=scene('runner',{index:13}),q=circle(f.log,f.hunt),e=f.log.exo;
  q.s.bay=b;
  const r=api.exoHuntBody(world).radius;
  e.ship=ship(api.travel(e,Math.PI,10,r));
  const temp=copy(e);e.lon+=1;e.ship.lon+=1;
  assert.equal(q.kennel.act(q.s,child.id,'release').ok,false);
  assert.equal(b.returns,0);
  Object.assign(e,temp);
  const out=q.kennel.act(q.s,child.id,'release');
  assert.ok(out.ok,out.message);
  assert.ok(api.validBiosphere(q.s.space.biosphere)&&w.validBay(b,q.s));
  const a=animals(q.s.space).find(v=>v.seed===child.seed);
  assert.equal(a.kin.parent,x.seed);assert.equal(a.kin.generation,child.generation);
  assert.equal(q.kennel.act(q.s,child.id,'release').ok,false);
  assert.equal(b.returns,1);assert.equal(b.residents.length,2);
});
test('escorte · pas fixes, passage du méridien, garde, retour hors de portée et récupération après évacuation',()=>{
  const s=yard(),b=s.bay,m=trained(s),r=api.exoHuntBody(world).radius;
  for(let n=2;n<6;n++){
    w.ageBay(b,140);
    assert.ok(w.tending(s,m.id,'lesson').ok);
  }
  w.ageBay(b,160);
  assert.ok(w.tending(s,m.id,'stow').ok);
  const {log,hunt}=scene(null,{origin:{lat:39,lon:179.99999}}),q=circle(log,hunt);
  q.s.bay=b;
  const e=log.exo;e.ship=ship(api.travel(e,-Math.PI/2,10,r));
  const out=q.kennel.act(q.s,m.id,'deploy');assert.ok(out.ok,out.message);
  assert.ok(w.validBay(b,q.s));
  const before=copy(b.caravan.at);
  w.tending(q.s,m.id,'wait');
  Object.assign(e,ship(api.travel(e,Math.PI/2,42,r)));
  q.kennel.step(q.s,hunt,[],dt);
  assert.deepEqual(b.caravan.at,before);
  assert.ok(w.tending(q.s,m.id,'quick').ok);
  for(let i=0;i<600;i++)q.kennel.step(q.s,hunt,[],1/60);
  assert.ok(b.caravan.at.lon<0);
  assert.ok(api.rangeTo(e,b.caravan.at,r).distance<6);
  assert.ok(hunt.screening>0);
  const health=m.health;
  q.kennel.step(q.s,hunt,[{type:'screened',id:'x',damage:7}],dt);
  assert.equal(m.health,health-7);
  assert.equal(q.kennel.act(q.s,m.id,'load').ok,false);
  e.onFoot=false;
  assert.ok(q.kennel.step(q.s,hunt,[],dt).ok);
  assert.ok(!b.caravan&&m.bed==='transport'&&w.validBay(b,q.s));
});
test('tournoi de trois manches · chaque mouvement repris en pleine course conserve la rencontre et ne paie qu’une fois',async()=>{
  let s=yard(),m=trained(s),b=s.bay;
  const result=w.enterTrial(b,m,false);assert.ok(result.ok,result.message);
  const store=w.createSpeeStore('lice-21');
  const hp=m.health;let strokes=0;
  while(strokes++<28){
    const r=w.boutOf(b.trial,m);
    if(r.done)break;
    const move=({press:'block',block:'swerve',swerve:'press',recover:'press'})[r.next];
    const valid=w.trialOrder(b,w.trialFee[move]>r.hero?'recover':move);
    assert.ok(valid.ok,valid.message);
    w.stepTrial(b,.95);
    assert.equal(w.trialOrder(b,'press').ok,false);
    const old=copy(b.trial),score=copy(w.boutOf(old,m));
    s=(await store.previewImport(await store.exportSave(s))).state;store.cancelImport();b=s.bay;m=b.residents[0];
    assert.deepEqual(b.trial,old);
    assert.deepEqual(copy(w.boutOf(b.trial,m)),score);
    w.stepTrial(b,2);
    assert.ok(w.isSpeeState(s));
  }
  const last=w.boutOf(b.trial,m);
  assert.ok(last.done&&last.won&&last.stage===2);
  assert.ok(w.trialOrder(b,'finish').ok);
  assert.equal(w.trialOrder(b,'finish').ok,false);
  assert.equal(m.wins,1);assert.equal(b.wins,1);assert.equal(b.played,1);
  assert.equal(m.health,hp);assert.equal(b.score,b.best);assert.ok(b.score>0);
  assert.ok(w.isSpeeState(s));
  assert.equal(w.enterTrial(b,m,true).ok,false,'temps de repos');
  w.ageBay(b,20);assert.ok(w.enterTrial(b,m,true).ok);
  assert.ok(w.trialOrder(b,'leave').ok);assert.equal(b.played,1);
});
test('un fichier forgé ne change ni une lignée, ni une place, ni un monde ni le tableau de tournoi',()=>{
  const s=yard(),m=trained(s);
  w.enterTrial(s.bay,m,false);
  for(const fake of [
    b=>{b.residents[0].from.body='earth';},b=>{b.residents[0].from.home.lon+=24;},
    b=>{b.residents[0].from.cell.y++;b.residents[0].from.site=null;},
    b=>{b.stock.care=99;},b=>{b.serial++;},b=>{b.trial.calls=['other'];},
    b=>{b.residents[0].traits.signs+=.01;},b=>{b.residents[0].stall=6;},
    b=>{b.trial.seed++;},b=>{b.trial.calls=['press','press','press','press','press','press'];b.trial.elapsed=2.82;},
    b=>{b.residents[0].age=-1;},b=>{b.residents[0].name=' ';},
    b=>{b.caravan={id:m.id};},b=>{b.residents[0].stowaway=5;},
  ]){
    const t=copy(s);fake(t.bay);assert.equal(w.isSpeeState(t),false,fake.toString());
  }
});

test('chenil et écurie · migration locale et isolation des copies y compris avec un navigateur abîmé',async()=>{
  const roster=api.adopt(api.newMountRegister(),{id:'runner3',kind:api.STEED,seed:.28,from:world,at:{...world,...ship(site)}},2451000);
  const legacy=api.answerKennel(api.newHoundRegister(),{type:'adopt',breed:'cornu'},{takes:9,jd:2451000});
  assert.equal(legacy.hounds.length,1);
  const keep=r=>({getItem:()=>JSON.stringify(r),setItem:()=>assert.fail('registre historique réécrit')});
  const stable=new api.ExoMountSession(keep(roster)),kennel=new api.ExoHoundSession(keep(legacy));
  const first=yard();stable.bind(first,true);kennel.bind(first,true);
  assert.deepEqual(first.kennel,legacy);assert.deepEqual(first.stable,roster);
  assert.ok(w.isSpeeState(first));assert.ok(stable.persist()&&kennel.persist());
  const second=yard();stable.bind(second);kennel.bind(second);
  assert.equal(second.kennel.hounds.length,0);assert.equal(second.stable.mounts.length,0);
  assert.ok(kennel.kennel({type:'adopt',breed:'tresse'},12,2451001));assert.equal(second.kennel.hounds.length,1);
  assert.equal(first.kennel.hounds[0].breed,'cornu');
  const storage=w.createSpeeStore('meute-21'),out=await storage.previewImport(await storage.exportSave(first));
  const locked=new api.ExoHoundSession(keep('illisible'));assert.ok(locked.locked);
  locked.bind(out.state,true);assert.ok(!locked.locked&&locked.persist());
  assert.equal(locked.register.hounds[0].breed,'cornu');
  stable.bind(out.state);assert.equal(stable.register.active,'runner3');
  assert.ok(stable.stable({type:'free',id:'runner3'}));
  assert.equal(out.state.stable.mounts.length,0);assert.equal(first.stable.mounts.length,1);
  for(const field of ['stable','kennel']){
    const forged=copy(first);forged[field].active='fantôme';assert.equal(w.isSpeeState(forged),false);
  }
});

test('un climat inadapté reste confiné au seul enclos · visite puis ration fortifiée, sans double consommation',()=>{
  const s=yard(),b=s.bay,x=stabled(s),y=stabled(s,{index:2});
  const normal=x.mode;
  assert.ok(w.tending(s,x.id,'climate',Object.keys(w.climates).find(k=>k!==normal)).ok);
  w.ageBay(b,75);assert.equal(x.strain,75);assert.equal(y.strain,0);
  assert.ok(w.tending(s,x.id,'climate',normal).ok);
  w.ageBay(b,40);assert.equal(x.strain,75);assert.ok(x.health<100);
  assert.ok(!w.tending(s,x.id,'lesson').ok);
  for(let i=0;i<2&&x.quarantine;i++)assert.ok(w.tending(s,x.id,'tend').ok);
  assert.equal(x.strain,0);assert.equal(y.health,100);
  x.fatigue=42;const before=copy(b.stock);
  assert.ok(w.tending(s,x.id,'fortify').ok);
  assert.ok(!w.tending(s,x.id,'fortify').ok);
  assert.equal(before.care-b.stock.care,1);
  assert.equal(before.fronds-b.stock.fronds,w.supper(x)+1);
  assert.ok(w.validBay(b,s));
});
test('détresse · 90 s de jeu, secours local ou inscription définitive et aucune résurrection dans une cellule reconstituée',()=>{
  function risk(){
    const s=yard(),b=s.bay,x=trained(s);
    assert.ok(w.tending(s,x.id,'stow').ok);
    const f=scene('runner'),q=circle(f.log,f.hunt),e=f.log.exo;
    q.s.bay=b;e.ship=ship(api.travel(e,Math.PI,8,api.exoHuntBody(world).radius));
    assert.ok(q.kennel.act(q.s,x.id,'deploy').ok);x.health=11;
    const alert=q.kennel.step(q.s,q.hunt,[],1);
    assert.ok(!alert.ok&&x.rescue===90);assert.ok(w.validBay(b,q.s));
    return {q,x,b,log:f.log};
  }
  const {q,x,b,log}=risk();
  const cause=q.kennel.step(q.s,q.hunt,[],90);
  assert.ok(cause.message.includes('mémorial'));assert.equal(b.lost,1);
  assert.ok(!b.residents.length&&w.validBay(b,q.s));
  q.kennel.sweep(b,log);assert.equal(animals(log).length,0);
  const rescue=risk(),{kennel,s}=rescue.q;
  assert.ok(kennel.call(s,rescue.q.hunt).ok);
  assert.equal(rescue.x.bed,'cradle');
  assert.equal(rescue.x.rescue,0);assert.equal(rescue.x.quarantine,36);
  assert.ok(kennel.boarding(s).ok&&w.validBay(rescue.b,s));
});
