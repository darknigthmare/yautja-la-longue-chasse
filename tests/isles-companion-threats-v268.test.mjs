import assert from "node:assert/strict";
import test, {after} from "node:test";
import {readFile,mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesFreeHuntV1';
  export * from './app/game/isles/islesReverseHuntV1';
  export * from './app/game/isles/islesHunterSupportV268';
  export * from './app/game/isles/islesMapV1';
  export * from './app/game/isles/islesMovementV1';
  export {defaultIslesProfileV1} from './app/game/isles/islesSaveV1';
  export {defaultSave} from './app/game/save';
  export {DEFAULT_SHIP_ID} from './app/game/shipCatalogue';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const directory=await mkdtemp(join(tmpdir(),"isles-support-ai-test-")),modulePath=join(directory,"production.mjs");
await writeFile(modulePath,bundle.outputFiles[0].text);
const G=await import(pathToFileURL(modulePath).href);
after(()=>rm(directory,{recursive:true,force:true}));
const [freeRules,reverseRules,tuning]=await Promise.all([
  "app/game/data/islesFreeHuntV1.json","app/game/data/islesReverseHuntV1.json","app/game/data/islesTuningV1.json",
].map(async path=>JSON.parse(await readFile(path,"utf8"))));
const T={movement:tuning.movement,cloak:tuning.cloak},dt=1/60;
const idle={...G.NO_MOVE_INPUT_V1,strike:false,plasma:false,trophyHeld:false,interact:false,selfDestruct:false,acceptDuel:false};

function mapForTest(){
  const markers={spawn:[[10,10]],bounty:[[45,45]],repaireEntry:[[50,50]],altarFront:[[50,45]],witnessRefuge:[[45,50]],
    legendary:[[50,30]],humanArrival:[[10,15]],yautjaDrop:[[10,10]],radioMast:[[50,50]],extraction:[[45,50]],
    "piece:radio":[[45,40]],"piece:battery":[[40,45]],"piece:flares":[[40,40]],"site:epreuve":[[50,50]]};
  return G.parseIslesMapV1({id:"support-ai-fixture",name:"Grounded companion combat",seed:7,
    legend:{".":{kind:"grass",height:0}},rows:Array(64).fill(".".repeat(64)),markers},2);
}
function setup(mode="free"){
  const map=mapForTest(),world={map,sites:[]};
  let state,actor,npc;
  if(mode==="free"){
    const profile=G.defaultIslesProfileV1();profile.bountiesClaimed=[freeRules.bounty.id];
    state=G.createFreeHuntV1(world,freeRules,T,profile,7);state.popTimer=999;
    actor=state.player.actor;
    npc={id:"visible-poacher",type:"braconnier",role:"human",armed:true,specialist:false,x:20,z:30,facing:Math.PI,
      health:100,maxHealth:100,state:"patrol",homeX:20,homeZ:30,goalX:20,goalZ:30,path:[],pathKey:"fixture",timer:99,fireTimer:0,
      seeing:0,lastSawAt:-999,lastSeen:null,reported:999,hurt:false,moving:false,running:false,cell:null,spawnKey:null,
      deadAt:-1,killedBy:null,honorValue:0,trophyTaken:false};
    state.npcs=[npc];
  }else{
    state=G.createReverseHuntV1(map,reverseRules,T,7,4);state.wildlife=[];state.night=false;state.rain=false;
    actor=state.yautja.actor;npc=state.humans[0];
    Object.assign(npc,{role:"marksman",x:20,z:30,facing:Math.PI,fireTimer:0,abilityTimer:999,surrenderDecided:true,trapsLeft:0,flaresLeft:0});
    state.humans=[npc];
  }
  Object.assign(actor,{x:20,y:0,z:20,vx:0,vy:0,vz:0,grounded:true,cloaked:false,revealSeconds:0});
  state.rng=7;
  const save=G.defaultSave("2026-12-08T00:00:00Z");
  save.expeditionRoster={version:2,ownerCreatedAt:save.createdAt,settledRunIds:[],members:[{id:"karhek",assignedShipId:G.DEFAULT_SHIP_ID,availability:"ready"}]};
  const support=G.createIslesHunterSupportV268(G.createIslesHunterSupportSnapshotV268(save,{shipId:G.DEFAULT_SHIP_ID}),{x:20,y:0,z:28});
  const member=support.companions[0],hits=[];
  state.supportTargetsV268=[member];state.damageSupportV268=(id,amount)=>{hits.push({id,amount});G.damageIslesHunterSupportV268(support,id,amount);};
  const step=(seconds=dt)=>{for(let i=0;i<Math.round(seconds/dt);i++){
    if(mode==="free")G.stepFreeHuntV1(state,idle,world,freeRules,T,dt);else G.stepReverseHuntV1(state,idle,map,reverseRules,T,dt);
  }};
  const health=()=>mode==="free"?state.player.health:state.yautja.health;
  return {mode,map,world,state,actor,npc,support,member,hits,step,health};
}
function wall(f,x,z){const [tx,tz]=G.tileAtV1(f.map,x,z),i=tz*f.map.width+tx;f.map.kinds[i]="wall";f.map.heights[i]=8;}

for(const mode of ["free","reverse"]){
  test(`${mode}: the existing shot selects the closer visible partner and never hits both hunters`,()=>{
    const f=setup(mode),player=f.health(),before=f.member.health;
    f.step();assert.equal(f.hits.length,1);assert.equal(f.hits[0].id,f.member.id);
    const damage=mode==="free"?freeRules.humans.braconnier.damage:reverseRules.roles.marksman.damage;
    assert.equal(f.hits[0].amount,damage);assert.equal(f.member.health,before-damage);assert.equal(f.health(),player);
    const cadence=mode==="free"?freeRules.humans.braconnier.fireSeconds:reverseRules.roles.marksman.fireSeconds;
    assert.equal(f.npc.fireTimer,cadence);
    f.step(cadence/2);assert.equal(f.hits.length,1,"The same cooldown gates both destinations");
  });
  test(`${mode}: a nearer visible player retains the shot; downed and absent partners cannot intercept it`,()=>{
    for(const variant of ["farther","downed","no-callback"]){
      const f=setup(mode),before=f.health();
      if(variant==="farther")f.member.z=15;
      if(variant==="downed"){f.member.health=0;f.member.status="downed";}
      if(variant==="no-callback")delete f.state.damageSupportV268;
      // The shot at the hunter is a dispersed ray (islesShotContactV3): one volley may miss the body.
      const cadence=mode==="free"?freeRules.humans.braconnier.fireSeconds:reverseRules.roles.marksman.fireSeconds;
      f.step();for(let volley=0;volley<24&&f.health()>=before;volley++)f.step(cadence);
      assert.equal(f.hits.length,0,variant);assert.ok(f.health()<before,variant);
    }
  });
  test(`${mode}: obstruction and native 11.5 m escort reach refuse a fabricated remote target`,()=>{
    for(const variant of ["wall","far","behind"]){
      const f=setup(mode);f.actor.cloaked=true;
      Object.assign(f.member,variant==="behind"?{z:36}:{z:variant==="far"?17:26});
      if(variant==="wall")wall(f,20,28);
      f.step();assert.equal(f.hits.length,0,variant);
    }
  });
  test(`${mode}: seeing an escort does not write a sighting or a mark on the concealed player`,()=>{
    const f=setup(mode);f.actor.cloaked=true;f.step();assert.equal(f.hits.length,1);
    if(mode==="free")assert.equal(f.npc.lastSawAt,-999);else{assert.equal(f.npc.seenAt,-1);assert.equal(f.state.known,null);}
  });
  test(`${mode}: a real lethal impact downs the partner through the existing damage reducer`,()=>{
    const f=setup(mode);f.member.health=1;f.step();
    assert.equal(f.member.health,0);assert.equal(f.member.status,"downed");
    const hitCount=f.hits.length;f.npc.fireTimer=0;f.state.rng=7;f.step();assert.equal(f.hits.length,hitCount);
  });
}

test("free: an existing animal bite has one destination, native cadence and height/cover limits",()=>{
  for(const variant of ["reachable","above","covered"]){
    const f=setup();Object.assign(f.npc,{type:"jaguar",role:"animal",armed:false,x:20,z:29.2});
    if(variant==="above")f.member.y=4;
    if(variant==="covered"){f.member.z=26;wall(f,20,28);}
    const before=f.health();f.step();
    assert.equal(f.hits.length,variant==="reachable"?1:0,variant);assert.equal(f.health(),before);
    if(variant==="reachable"){assert.equal(f.hits[0].amount,freeRules.animals.jaguar.damage);assert.equal(f.npc.fireTimer,1.2);f.step(.5);assert.equal(f.hits.length,1);}
  }
});

test("reverse: the wounded human's existing pistol and wildlife bite can each hit the partner once",()=>{
  const pistol=setup("reverse");Object.assign(pistol.npc,{status:"downed",health:0,bleed:99});const before=pistol.health();pistol.step();
  assert.equal(pistol.hits.length,1);assert.equal(pistol.hits[0].amount,reverseRules.downed.pistolDamage);assert.equal(pistol.health(),before);
  assert.equal(pistol.npc.fireTimer,reverseRules.downed.pistolSeconds);
  const animal=setup("reverse");Object.assign(animal.npc,{x:90,z:90,fireTimer:99});
  animal.state.wildlife=[{id:"near-jaguar",x:20,z:29.2,facing:Math.PI,health:100,attackTimer:0,wanderX:20,wanderZ:29.2,fleeing:0,repelled:false}];
  animal.step();assert.equal(animal.hits.length,1);assert.equal(animal.hits[0].amount,reverseRules.wildlife.damage);
  assert.equal(animal.state.wildlife[0].attackTimer,reverseRules.wildlife.attackSeconds);
});

test("reverse: a companion can trigger a real trap once without revealing or hurting the player",()=>{
  const f=setup("reverse");f.npc.fireTimer=99;f.actor.cloaked=true;f.state.traps=[{x:20,z:28,armed:true}];
  const before=f.health();f.step();assert.equal(f.hits.length,1);assert.equal(f.hits[0].amount,reverseRules.roles.demolition.trapDamage);
  assert.equal(f.state.traps[0].armed,false);assert.equal(f.health(),before);assert.equal(f.state.yautja.actor.cloaked,true);assert.equal(f.state.known,null);
  f.step(.1);assert.equal(f.hits.length,1);
});

test("reverse: a declared duel keeps its existing exclusive human/player target",()=>{
  const f=setup("reverse");f.npc.z=21.5;f.member.z=21;f.state.yautja.duel={phase:"active",humanId:f.npc.id,timer:0};
  const before=f.health();f.step();assert.equal(f.hits.length,0);assert.equal(f.health(),before-reverseRules.duel.humanDamage);
});
