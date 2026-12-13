import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesPeopleV1';
export * from './app/game/isles/islesFaunaV1';export * from './app/game/isles/islesMapV1';
export * from './app/game/isles/islesCompanionTargetV268';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const G=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const data=JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json','utf8'));
const clock={hour:12,day:0},weather={humanSight:1,noiseCover:0,thermalContrast:1};
function world(wall=false){
  const rows=Array.from({length:64},(_,z)=>Array.from({length:64},(_,x)=>wall&&z===11&&x>7&&x<14?'#':'.').join(''));
  const map=G.parseIslesMapV1({id:'allied-targets',name:'Targets',seed:268,legend:{'.':{kind:'grass',height:0},'#':{kind:'wall',height:12}},rows,markers:{}},2);
  return{map,sites:[],placeAt:()=>null,tileAt:(x,z)=>({kind:G.kindAtV1(map,x,z),height:G.heightAtV1(map,x,z),base:0})};
}
const hunter=(extra={})=>({x:21,y:0,z:30,cloaked:false,moving:false,supportTargetsV268:[{id:'karhek',x:21,y:0,z:25,health:100}],...extra});

test('one existing world gun cadence selects the visible closer companion without shooting the hunter too',()=>{
  const w=world(),p=hunter();let state=G.islesPeopleSpawnNamedV1(G.createIslesPeopleV1(268),data.people,w,{id:'shooter',type:'braconnier',x:20,z:20});
  const shots=[];
  for(let i=0;i<80;i++){const out=G.stepIslesPeopleV1(state,data.people,w,p,clock,weather,.05);state=out.state;shots.push(...out.events.filter(e=>e.type==='shot'));}
  assert.ok(shots.length>0);assert.ok(shots.every(s=>s.targetId==='karhek'));
  assert.ok(shots.length<=Math.ceil(4/data.people.types.braconnier.fireSeconds)+1,'the existing cooldown remains the only shot clock');
});

test('world guns reject a downed, obscured or farther companion as their alternate target',()=>{
  const clear=world(),blocked=world(true),enemy={x:21,y:0,z:21,facing:0};
  for(const [w,p] of [[clear,hunter({supportTargetsV268:[{id:'down',x:21,y:0,z:25,health:0}]})],
    [clear,hunter({supportTargetsV268:[{id:'farther',x:21,y:0,z:32,health:100}]})],[blocked,hunter()]]){
    assert.equal(G.visibleIslesCompanionTargetV268(enemy,p,p.supportTargetsV268,(a,b)=>G.islesCompanionLineOfSightV268(w.map,a,b)),null);
  }
  let state=G.islesPeopleSpawnNamedV1(G.createIslesPeopleV1(268),data.people,clear,{id:'shooter',type:'braconnier',x:20,z:20});
  const p=hunter({supportTargetsV268:[{id:'down',x:21,y:0,z:25,health:0}]}),shots=[];
  for(let i=0;i<80;i++){const out=G.stepIslesPeopleV1(state,data.people,clear,p,clock,weather,.05);state=out.state;shots.push(...out.events.filter(e=>e.type==='shot'));}
  assert.ok(shots.length>0);assert.ok(shots.every(s=>s.targetId===undefined));
});

test('the real world predator bite chooses one companion and retains cooldown and vertical reach',()=>{
  const w=world(),legend={id:'fixture-jaguar',name:'Jaguar',species:'jaguar',island:'verdant',zone:'none',chance:1,health:1,damage:1,honor:1};
  let state=G.islesFaunaSpawnLegendaryV1(G.createIslesFaunaV1(268),data,w,legend,{x:20,z:20});
  const p=hunter({cloaked:true,supportTargetsV268:[{id:'karhek',x:21,y:0,z:22,health:100}]});
  const first=G.stepIslesFaunaV1(state,data,w,p,clock,weather,.05);state=first.state;
  assert.equal(first.events.filter(e=>e.type==='attack').length,1);assert.equal(first.events.find(e=>e.type==='attack').targetId,'karhek');
  const immediate=G.stepIslesFaunaV1(state,data,w,p,clock,weather,.05);assert.equal(immediate.events.filter(e=>e.type==='attack').length,0);
  state.animals[0].attackTimer=0;p.supportTargetsV268[0].y=5;
  const above=G.stepIslesFaunaV1(state,data,w,p,clock,weather,.05);assert.equal(above.events.filter(e=>e.type==='attack').length,0);
});

test('the companion choice traces no sight line without a companion in reach, and keeps its answer (ISLES-VIE-PERF)',()=>{
  const enemy={x:20,y:0,z:20,facing:0};let traced=0;
  const clear=()=>{traced++;return true;};
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:21,y:0,z:30},[],clear),null);
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:21,y:0,z:30},undefined,clear),null);
  assert.equal(traced,0,'no companion: no sight line at all');
  // A companion out of reach (more than 11.5 m) is dropped before the hunter's line is traced.
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:21,y:0,z:30},[{id:'far',x:20,y:0,z:40,health:100}],clear),null);
  assert.equal(traced,0,'a companion out of reach: no sight line');
  // In reach and closer than the hunter: chosen, as before; farther than a visible hunter: not chosen.
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:21,y:0,z:30},[{id:'near',x:20,y:0,z:25,health:100}],clear)?.id,'near');
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:20,y:0,z:22},[{id:'near',x:20,y:0,z:25,health:100}],clear),null);
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,{x:20,y:0,z:22,cloaked:true},[{id:'near',x:20,y:0,z:25,health:100}],clear)?.id,'near');
});
