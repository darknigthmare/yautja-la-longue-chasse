import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './clanWatch';
    export {DeckGuide} from './clanRoute';
    export {hangarBlocked} from './Hangar';
    export {createSpeeState,step,neutral} from './simulation';
    export {migrateSpeeState} from './storage';
    export {openExchange} from './portMarket';
    export {newSpace} from './space';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {DeckGuide,createSpeeState,step,neutral,deckOptions,evidence,deckAction,stops,
  migrateSpeeState,hangarBlocked,openExchange,newSpace,validWatch,newWatch,riteTime}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const load=s=>migrateSpeeState(JSON.parse(JSON.stringify(s)));
const care={whole:true,rest(){},treat(){assert.fail('unnecessary care');}};
function walk(s,destination){
  const guide=new DeckGuide(),p=s.player,start=s.time;
  assert.ok(guide.start(s,destination),destination);
  while(guide.goal&&s.time-start<55){
    step(s,guide.drive(s,neutral()));
    assert.ok(!hangarBlocked(p.x,p.z));
  }
  assert.equal(guide.goal,null,destination+' '+JSON.stringify(p));
  const q=stops[destination];
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.06);
  return deckOptions(s,[],true);
}
test('first watch on foot, ordered work, saved witness, one inscription',()=>{
  let s=createSpeeState();
  const doIt=(act,id)=>deckAction(s,[],care,act,id);
  assert.equal(doIt('order'),undefined);
  for(const [to,action] of [['quarters','order'],['forge','make'],['hold','fit'],['circle','call']]){
    const {at,options:[first]}=walk(s,to);
    assert.equal(at,to);assert.equal(first.action,action);
    assert.ok(doIt(action,first.id));assert.equal(doIt(action,first.id),undefined);
    s=load(s);
  }
  assert.equal(s.watch.bins.plate,1);
  assert.equal(doIt('inscribe'),undefined);
  for(let i=0;i<riteTime*60+1;i++)step(s,neutral());
  assert.ok(doIt('inscribe'));
  s=load(s);assert.deepEqual(s.watch.marks,['watch']);
  assert.equal(doIt('inscribe'),undefined);assert.equal(doIt('call','watch'),undefined);
  assert.deepEqual(evidence(s,[]),[]);
  const before=structuredClone(s.watch);
  assert.equal(doIt('replay','unknown'),undefined);
  assert.ok(doIt('replay','watch'));
  s=load(s);s.time+=6;
  assert.equal(doIt('inscribe'),undefined);
  assert.ok(doIt('dismiss'));assert.deepEqual(s.watch,before);
  for(const change of [{marks:['watch','watch']},{last:s.time+1},{pending:{id:'watch',start:s.time}},{shift:'off'},{bins:null}]){
    assert.throws(()=>load({...s,watch:{...s.watch,...change}}));
  }
});
test('all deck stops are joined and a manual gesture cancels the route immediately',()=>{
  const s=createSpeeState();
  for(const k of ['circle','medical','quarters','bridge','hold','trophies','forge','gate'])walk(s,k);
  const g=new DeckGuide();
  assert.ok(g.start(s,'hold'));
  const hand={...neutral(),right:1};
  assert.equal(g.drive(s,hand),hand);assert.equal(g.goal,null);
});
test('the witness sees provenance and hung pieces only, validates again and does not pay twice',()=>{
  const s=createSpeeState();Object.assign(s.player,stops.circle);
  const t={id:'system-1/planet-1/-7,1,2/123',value:8,style:'duel',takenJd:1,hungJd:2};
  for(const bad of [{style:'massacre'},{style:'child'},{value:0},{takenJd:null},{hungJd:null}]){
    assert.deepEqual(evidence(s,[{...t,...bad}]),[]);
  }
  const key='hunt:'+t.id;
  assert.ok(deckAction(s,[t],care,'call',key));s.time+=6;
  assert.equal(deckAction(s,[],care,'inscribe'),undefined);
  assert.ok(deckAction(s,[],care,'dismiss'));
  assert.ok(deckAction(s,[t],care,'call',key));s.time+=6;
  assert.ok(deckAction(s,[t],care,'inscribe'));
  assert.deepEqual(evidence(s,[t]),[]);assert.ok(validWatch(s.watch,s.time));
  assert.equal(t.value,8);
});
test('supplies pass from the hold to the bins only up to capacity and are actually spent',()=>{
  const s=createSpeeState();s.watch=newWatch();s.space=newSpace({lat:30,lon:12});
  s.space.reserve=75;
  const x=openExchange(s.space,0);x.hold.aid=3;s.watch.bins.aid=11;
  Object.assign(s.player,stops.hold);
  assert.ok(deckAction(s,[],care,'stow'));assert.equal(x.hold.aid,2);
  assert.equal(deckAction(s,[],care,'stow'),undefined);
  assert.ok(deckAction(s,[],care,'power'));assert.equal(s.space.reserve,100);
  assert.equal(deckAction(s,[],care,'power'),undefined);
  Object.assign(s.player,stops.medical);
  let paid=0;
  assert.equal(deckAction(s,[],care,'treat'),undefined);
  assert.ok(deckAction(s,[],{...care,whole:false,treat(){paid++;}},'treat'));
  assert.equal(s.watch.bins.aid,11);assert.equal(paid,1);
});
