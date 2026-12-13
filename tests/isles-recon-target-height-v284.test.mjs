import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build,stop} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesCompanionTargetV268';
  export * from './app/game/isles/islesReverseHuntV1';
  export * from './app/game/isles/islesFreeHuntV1';
  export * from './app/game/isles/islesPeopleV1';
  export * from './app/game/isles/islesFaunaV1';
  export * from './app/game/isles/islesMapV1';
  export * from './app/game/isles/islesMovementV1';
  export {defaultIslesProfileV1} from './app/game/isles/islesSaveV1';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const [reverseRules,freeRules,tuning,living]=await Promise.all([
  "app/game/data/islesReverseHuntV1.json","app/game/data/islesFreeHuntV1.json",
  "app/game/data/islesTuningV1.json","app/game/data/islesLivingWorldV1.json",
].map(async path=>JSON.parse(await readFile(path,"utf8"))));
const T={movement:tuning.movement,cloak:tuning.cloak},dt=1/60;
const idle={...G.NO_MOVE_INPUT_V1,strike:false,plasma:false,trophyHeld:false,interact:false,selfDestruct:false,acceptDuel:false};
const clock={hour:12,day:0},weather={humanSight:1,noiseCover:0,thermalContrast:1};
function world(){
  const markers={spawn:[[10,10]],bounty:[[45,45]],repaireEntry:[[50,50]],altarFront:[[50,45]],witnessRefuge:[[45,50]],
    legendary:[[50,30]],humanArrival:[[10,15]],yautjaDrop:[[10,10]],radioMast:[[50,50]],extraction:[[45,50]],
    "piece:radio":[[45,40]],"piece:battery":[[40,45]],"piece:flares":[[40,40]],"site:epreuve":[[50,50]]};
  const map=G.parseIslesMapV1({id:"recon-height-v284",name:"Native scout target height",seed:284,
    legend:{".":{kind:"grass",height:0}},rows:Array(64).fill(".".repeat(64)),markers},2);
  return {map,sites:[],placeAt:()=>null,tileAt:(x,z)=>({kind:G.kindAtV1(map,x,z),height:G.heightAtV1(map,x,z),base:0})};
}
const scout=(y=3.15)=>({id:"recon:clan-wing-scout-original",x:20,y,z:28,aimHeight:0,health:100,cloaked:false});
function nativeHunt(mode,target,animal=true){
  const w=world(),hits=[];
  let state,actor,npc;
  if(mode==="reverse"){
    state=G.createReverseHuntV1(w.map,reverseRules,T,7,4);state.night=false;state.rain=false;
    actor=state.yautja.actor;npc=state.humans[0];
    Object.assign(npc,{role:"marksman",x:animal?90:20,z:animal?90:30,facing:Math.PI,fireTimer:animal?99:0,abilityTimer:999,
      surrenderDecided:true,trapsLeft:0,flaresLeft:0});state.humans=[npc];
    state.wildlife=animal?[{id:"near-jaguar",x:20,z:29.2,facing:Math.PI,health:reverseRules.wildlife.health,attackTimer:0,
      wanderX:20,wanderZ:29.2,fleeing:0,repelled:false}]:[];
  }else{
    const profile=G.defaultIslesProfileV1();profile.bountiesClaimed=[freeRules.bounty.id];
    state=G.createFreeHuntV1(w,freeRules,T,profile,7);state.popTimer=999;actor=state.player.actor;
    const type=animal?"jaguar":"braconnier",def=animal?freeRules.animals[type]:freeRules.humans[type];
    npc={id:"native-opponent",type,role:animal?"animal":"human",armed:!animal,specialist:false,x:20,z:animal?29.2:30,facing:Math.PI,
      health:def.health,maxHealth:def.health,state:"patrol",homeX:20,homeZ:30,goalX:20,goalZ:30,path:[],pathKey:"fixture",timer:99,fireTimer:0,
      seeing:0,lastSawAt:-999,lastSeen:null,reported:999,hurt:false,moving:false,running:false,cell:null,spawnKey:null,
      deadAt:-1,killedBy:null,honorValue:0,trophyTaken:false};state.npcs=[npc];
  }
  Object.assign(actor,{x:20,y:0,z:20,vx:0,vy:0,vz:0,grounded:true,cloaked:false,revealSeconds:0});
  state.rng=7;state.supportTargetsV268=[target];state.damageSupportV268=(id,amount)=>hits.push({id,amount});
  if(mode==="reverse")G.stepReverseHuntV1(state,idle,w.map,reverseRules,T,dt);
  else G.stepFreeHuntV1(state,idle,w,freeRules,T,dt);
  return {hits,state,npc};
}

test("an explicit zero aim height uses the scout centre while existing companions keep their one-metre aim",()=>{
  const enemy={x:20,y:0,z:30,facing:Math.PI},hunter={x:20,y:0,z:12,cloaked:true};
  for(const [member,expected] of [[scout(),3.15],[{id:"partner",x:20,y:.4,z:28,health:100},1.4]]){
    const seen=[],physicalY=member.y;
    assert.equal(G.visibleIslesCompanionTargetV268(enemy,hunter,[member],(from,to)=>{seen.push({from,to});return true;}),member);
    assert.ok(seen.length>0);assert.ok(seen.every(ray=>ray.to.y===expected));
    assert.equal(member.y,physicalY,"targeting never translates the actor's physical height");
  }
});

test("native terrain hides the true centre even when a phantom point one metre higher would clear it",()=>{
  const w=world(),index=11*w.map.width+10;w.map.kinds[index]="wall";w.map.heights[index]=2.7;
  const enemy={x:20,y:0,z:30,facing:Math.PI},hunter={x:20,y:0,z:12,cloaked:true},target={...scout(),z:20};
  const clear=(a,b)=>G.lineOfSightFreeV1(w.map,a,b,freeRules.perception.bushCover);
  assert.equal(clear({...enemy,y:1},target),false);
  assert.equal(clear({...enemy,y:1},{...target,y:target.y+1}),true);
  assert.equal(G.visibleIslesCompanionTargetV268(enemy,hunter,[target],clear),null);
});

for(const mode of ["reverse","free"]){
  test(`${mode}: a real native bite cannot reach a scout at 3.15 m, and a reachable target still takes the native damage`,()=>{
    const airborne=nativeHunt(mode,scout()),reachable=nativeHunt(mode,scout(.2));
    assert.deepEqual(airborne.hits,[]);
    assert.equal(reachable.hits.length,1);assert.equal(reachable.hits[0].id,scout().id);
    assert.equal(reachable.hits[0].amount,mode==="reverse"?reverseRules.wildlife.damage:freeRules.animals.jaguar.damage);
  });
  test(`${mode}: the existing firearm can still hit an airborne scout at its true centre`,()=>{
    const hit=nativeHunt(mode,scout(),false);
    assert.equal(hit.hits.length,1);assert.equal(hit.hits[0].id,scout().id);
    assert.equal(hit.hits[0].amount,mode==="reverse"?reverseRules.roles.marksman.damage:freeRules.humans.braconnier.damage);
  });
}

test("the actual world predator keeps its native vertical bite limit with the scout's true y",()=>{
  const species=living.species.jaguar,w=world(),legend={id:"native-jaguar",name:species.label,species:"jaguar",island:"verdant",zone:"none",chance:1,
    health:1,damage:1,honor:1};
  for(const y of [.2,3.15]){
    const state=G.islesFaunaSpawnLegendaryV1(G.createIslesFaunaV1(284),living,w,legend,{x:20,z:20});
    const target={...scout(y),x:21,z:22},hunter={x:21,y:0,z:30,cloaked:true,moving:false,supportTargetsV268:[target]};
    const out=G.stepIslesFaunaV1(state,living,w,hunter,clock,weather,.05),hits=out.events.filter(event=>event.type==="attack");
    assert.equal(hits.length,y===.2?1:0);
    if(hits.length){assert.equal(hits[0].targetId,target.id);assert.equal(hits[0].damage,species.damage);}
  }
});

test("the actual world guard dog cannot turn an elevated scout into a ground-level melee target",()=>{
  const w=world();
  for(const y of [.2,3.15]){
    let state=G.islesPeopleSpawnNamedV1(G.createIslesPeopleV1(284),living.people,w,{id:"native-dog",type:"chien",x:20,z:20});
    Object.assign(state.people[0],{state:"combat",yaw:0,fireTimer:0,reportTimer:999});
    const target={...scout(y),x:20,z:21.2},hunter={x:20,y:0,z:30,cloaked:true,moving:false,supportTargetsV268:[target]},shots=[];
    for(let i=0;i<80;i++){const out=G.stepIslesPeopleV1(state,living.people,w,hunter,clock,weather,.05);state=out.state;
      shots.push(...out.events.filter(event=>event.type==="shot"&&event.targetId===target.id));}
    if(y===.2){assert.ok(shots.length>0);assert.ok(shots.some(shot=>shot.hit&&shot.damage===living.people.types.chien.damage));}
    else assert.deepEqual(shots,[]);
  }
});

// Reproduce the rejected bridge with the real owner, so the altitude regression
// remains grounded in a gameplay consequence rather than a source-text check.
test("the old y-minus-one bridge demonstrably lets the native jaguar bite the 3.15 m scout",()=>{
  const actual=scout(),oldBridge={...actual,y:actual.y-1};delete oldBridge.aimHeight;
  assert.equal(nativeHunt("reverse",oldBridge).hits.length,1);
  assert.equal(nativeHunt("reverse",actual).hits.length,0);
});
