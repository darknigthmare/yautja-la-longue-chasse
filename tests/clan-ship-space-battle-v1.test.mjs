import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=path=>readFileSync(root+path,"utf8");
const bundle=await build({stdin:{
  contents:"export * from './app/game/systems/clanShipSpaceBattleV1'; export * as encounter from './app/game/systems/clanShipSpaceEncounter'; export * as operations from './app/game/systems/clanShipOperations';",
  resolveDir:root,
},bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const M=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const {SPACE_BATTLE_CONFIG_V1:C,createSpaceBattleStateV1,stepSpaceBattleV1,spaceBattleResultV1,validateSpaceBattleConfigV1,
  spaceBattlePlayerGrappleCheckV1,spaceBattleNextEnemyStateV1,spaceBattleRangeBandV1,resolveBoardingPlaceholderV1,
  planSpaceEncounterOrdersV1,spaceBattleEncounterOrdersV1,spaceEncounterPilotableV1,spaceBattleSeedFromTextV1,encounter:E,operations:O}=M;
const rawData=JSON.parse(read("app/game/data/clanShipSpaceBattleV1.json"));
const SEEDS=[1,7,42,1337,90210];
const MAX_TICKS=Math.ceil(C.timeLimitSeconds/C.tickSeconds)+10;
const ticks=seconds=>Math.ceil(seconds/C.tickSeconds);
const BOARDER=C.enemyClasses.find(k=>k.boards).id;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/** Runs a policy (state → input) until the battle resolves. */
function play(seed,policy,enemyClassId){
  let s=createSpaceBattleStateV1(seed,enemyClassId?{enemyClassId}:{});
  for(let i=0;i<MAX_TICKS&&!s.outcome;i++)s=stepSpaceBattleV1(s,policy(s));
  return s;
}
const run=(s,input,n)=>{for(let i=0;i<n&&!s.outcome;i++)s=stepSpaceBattleV1(s,typeof input==="function"?input(s):input);return s;};
/** Lead-aiming pilot: scans, shoots the shields down, then holds the grapple. */
const hunter=s=>{
  const p=s.player,e=s.enemy,d=Math.hypot(e.x-p.x,e.y-p.y),lead=d/C.weapons.plasma.speed;
  const dx=e.x+(e.vx-p.vx)*lead-p.x,dy=e.y+(e.vy-p.vy)*lead-p.y;
  const off=Math.atan2(Math.sin(Math.atan2(dy,dx)-p.angle),Math.cos(Math.atan2(dy,dx)-p.angle));
  const ready=e.shield<=0&&s.scan.level>=C.boarding.requiredScanLevel;
  return {turn:clamp(off*4,-1,1),thrust:d>(ready?100:240)?1:d<80?-.5:0,
    firePlasma:!ready&&e.state!=="disabled"&&Math.abs(off)<.12&&d<600,scan:s.scan.level<2,grapple:ready};
};
/** A crafted close-quarters situation: enemy hull next to the player, both at rest, no rocks. */
function closeQuarters({distance=C.boarding.grappleRange-30,enemy={},player={},scanLevel=2,enemyClassId=BOARDER}={}){
  const s=createSpaceBattleStateV1(11,{enemyClassId});
  const cls=C.enemyClasses.find(k=>k.id===enemyClassId);
  return {...s,rocks:[],scan:{progress:scanLevel===2?C.scan.level2Seconds:scanLevel===1?C.scan.level1Seconds:0,level:scanLevel,active:false},
    player:{...s.player,x:0,y:0,angle:0,...player},
    enemy:{...s.enemy,x:distance,y:0,vx:0,vy:0,hull:cls.hull,shield:cls.shield,fireReadyAt:1e9,...enemy}};
}

test("data: the shipped configuration validates and the validator rejects broken tuning",()=>{
  assert.deepEqual(validateSpaceBattleConfigV1(rawData),[]);
  assert.deepEqual(validateSpaceBattleConfigV1(C),[]);
  const broken=structuredClone(rawData);
  broken.cloak.dropsOnFire=false;broken.enemyClasses[0].hull=-1;broken.enemyClasses[1].id=broken.enemyClasses[0].id;
  broken.boarding.holdSeconds=99;broken.rangeBands.at(-1).max=10;
  const problems=validateSpaceBattleConfigV1(broken);
  for(const needle of ["cloak","valeurs","identifiants uniques","retour des boucliers","rangeBands"])
    assert.ok(problems.some(p=>p.includes(needle)),`${needle} in ${problems.join(" / ")}`);
  assert.deepEqual(validateSpaceBattleConfigV1(null),["configuration absente"]);
});

test("data: player-facing text is French and ship classes are original to this game",()=>{
  const strings=[];
  (function walk(v){if(typeof v==="string")strings.push(v);else if(v&&typeof v==="object")Object.values(v).forEach(walk);})(rawData);
  const text=strings.join("\n");
  assert.doesNotMatch(text,/\b(the|shield|hull|weapon|boarding party|ship)\b/i);
  assert.doesNotMatch(text,/nostromo|sulaco|auriga|mother ?ship|weyland|xenomorph|man-?o-?war/i);
  assert.equal(new Set(C.enemyClasses.map(k=>k.id)).size,C.enemyClasses.length);
  assert.ok(C.enemyClasses.length>=3);
  assert.ok(C.honour.code.length>=3);
  assert.equal(C.controlsHelp.length>=8,true);
});

test("determinism: the same seed and inputs replay to an identical state",()=>{
  for(const seed of SEEDS){
    const a=play(seed,hunter),b=play(seed,hunter);
    assert.ok(a.outcome,`seed ${seed} resolves`);
    assert.deepEqual(a,b);
    assert.equal(JSON.stringify(a),JSON.stringify(b));
  }
  const fields=SEEDS.map(seed=>JSON.stringify(createSpaceBattleStateV1(seed).rocks));
  assert.equal(new Set(fields).size,SEEDS.length,"each seed lays out its own debris field");
  const before=createSpaceBattleStateV1(3),snapshot=JSON.stringify(before);
  stepSpaceBattleV1(before,{thrust:1,firePlasma:true,toggleCloak:true});
  assert.equal(JSON.stringify(before),snapshot,"step never mutates its input");
});

test("field: rocks stay clear of both spawns and inside the arena; range bands follow the data",()=>{
  for(const seed of SEEDS){
    const s=createSpaceBattleStateV1(seed);
    assert.ok(s.rocks.length>=C.field.rockCount*.6);
    for(const r of s.rocks){
      assert.ok(Math.hypot(r.x,r.y)>=C.field.clearRadius+r.r);
      assert.ok(Math.hypot(r.x-s.enemy.x,r.y-s.enemy.y)>=C.field.clearRadius+r.r);
      assert.ok(Math.hypot(r.x,r.y)<=C.arena.radius);
    }
    assert.equal(spaceBattleRangeBandV1(s).id,C.rangeBands.at(-1).id);
  }
  assert.equal(spaceBattleRangeBandV1(closeQuarters()).id,C.rangeBands[0].id);
});

test("cloak: engaging hides the ship, firing either weapon drops it and locks it out",()=>{
  let s=stepSpaceBattleV1(createSpaceBattleStateV1(5),{toggleCloak:true});
  assert.equal(s.player.cloaked,true);
  s=run(s,{},ticks(C.enemyAi.searchLoseSeconds)+2);
  assert.equal(s.enemy.state,"search","a cloaked hunter out of detection range is lost");
  const energyCloaked=s.player.energy;
  assert.ok(energyCloaked<C.player.energy,"the cloak drains energy");
  for(const weapon of ["firePlasma","fireLance"]){
    const fired=stepSpaceBattleV1(s,{[weapon]:true});
    assert.equal(fired.player.cloaked,false,`${weapon} drops the cloak`);
    assert.ok(fired.player.cloakReadyAt>fired.time);
    const refused=stepSpaceBattleV1(fired,{toggleCloak:true});
    assert.equal(refused.player.cloaked,false,"no immediate re-cloak");
    const later=stepSpaceBattleV1(run(refused,{},ticks(C.cloak.relockSeconds)+1),{toggleCloak:true});
    assert.equal(later.player.cloaked,true);
  }
  const empty=run({...s,player:{...s.player,energy:.05}},{},3);
  assert.equal(empty.player.cloaked,false,"an empty reserve drops the cloak");
});

test("scan: holding the scan in range reveals the signature, then the weak point",()=>{
  const far=run(createSpaceBattleStateV1(5),{scan:true},ticks(1));
  assert.equal(far.scan.active,false,"out of scan range");
  let s=closeQuarters({distance:300,scanLevel:0});
  s=run(s,{scan:true},ticks(C.scan.level1Seconds)+1);
  assert.equal(s.scan.level,1);
  s=run(s,{scan:true},ticks(C.scan.level2Seconds-C.scan.level1Seconds)+1);
  assert.equal(s.scan.level,2);
  const cls=C.enemyClasses.find(k=>k.id===BOARDER);
  const hit=level=>{
    const t=closeQuarters({distance:60,scanLevel:level,enemy:{shield:0}});
    return cls.hull-stepSpaceBattleV1(t,{fireLance:true}).enemy.hull;
  };
  assert.equal(hit(0),C.weapons.lance.damage);
  assert.equal(hit(2),C.weapons.lance.damage*C.scan.weakPointHullMultiplier,"the revealed weak point multiplies hull damage");
});

test("boarding-attack: needs shields down, a full scan, grapple range and an uninterrupted hold",()=>{
  const hold=ticks(C.boarding.holdSeconds)+2;
  const idle={state:"disabled",disabledAt:0};
  const ok=run(closeQuarters({enemy:{shield:0,...idle}}),{grapple:true},hold);
  assert.equal(ok.outcome,"boarding-attack");
  assert.ok(Math.abs(ok.time-C.boarding.holdSeconds)<=C.tickSeconds*1.5,`resolved at ${ok.time}s`);
  assert.deepEqual(spaceBattleResultV1(ok),{outcome:"boarding-attack",targetShipClassId:BOARDER,seed:11,dishonour:0,hullLeft:100});

  const shieldsUp=closeQuarters({enemy:{...idle,state:"orbit",disabledAt:null,lastHitAt:1e9}});
  assert.equal(spaceBattlePlayerGrappleCheckV1(shieldsUp).reason,"shields-up");
  const unscanned=closeQuarters({scanLevel:1,enemy:{shield:0,...idle}});
  assert.equal(spaceBattlePlayerGrappleCheckV1(unscanned).reason,"scan-required");
  assert.equal(run(unscanned,{grapple:true},hold).outcome,null);
  const far=closeQuarters({distance:C.boarding.grappleRange+40,enemy:{shield:0,...idle}});
  assert.equal(spaceBattlePlayerGrappleCheckV1(far).reason,"out-of-range");
  assert.equal(run(far,{grapple:true},hold).grapple.player,0);

  // Releasing the grapple resets the hold: two half holds never board.
  let s=run(closeQuarters({enemy:{shield:0,...idle}}),{grapple:true},Math.floor(hold/2));
  assert.ok(s.grapple.player>0&&s.grapple.playerLatched);
  s=stepSpaceBattleV1(s,{});
  assert.equal(s.grapple.player,0);
  s=run(s,{grapple:true},Math.floor(hold/2));
  assert.equal(s.outcome,null);
  // Not holding the grapple never boards, however long the hull drifts in range.
  assert.notEqual(run(closeQuarters({enemy:{shield:0,...idle}}),{},hold).outcome,"boarding-attack");
});

test("boarding-attack: a full piloted engagement can end by boarding",()=>{
  const outcomes=SEEDS.map(seed=>play(seed,hunter,BOARDER));
  assert.ok(outcomes.some(s=>s.outcome==="boarding-attack"),outcomes.map(s=>s.outcome).join(","));
  for(const s of outcomes.filter(o=>o.outcome==="boarding-attack")){
    assert.equal(s.scan.level,2);assert.ok(s.enemy.shield<=0);
    assert.ok(Math.hypot(s.enemy.x-s.player.x,s.enemy.y-s.player.y)<=C.boarding.grappleRange+1);
  }
});

test("boarding-defence: a boarding ship that holds an unshielded hunter for the full time boards it",()=>{
  const hold=ticks(C.boarding.enemyHoldSeconds)+2;
  const exposed={shield:0,lastHitAt:0};
  const s0=closeQuarters({player:exposed,distance:C.boarding.enemyGrappleRange-40});
  assert.equal(spaceBattleNextEnemyStateV1(s0),"board");
  const boarded=run(s0,{},hold);
  assert.equal(boarded.outcome,"boarding-defence");
  assert.deepEqual(spaceBattleResultV1(boarded),{outcome:"boarding-defence",attackerShipClassId:BOARDER,seed:11,dishonour:0,hullLeft:100});

  // Shields up: no boarding attempt at all.
  const shielded=run(closeQuarters({distance:C.boarding.enemyGrappleRange-40}),{},hold);
  assert.equal(shielded.outcome,null);assert.equal(shielded.grapple.enemy,0);
  // A class without boarding teams never boards.
  const raider=C.enemyClasses.find(k=>!k.boards);
  if(raider){
    const r=run(closeQuarters({player:exposed,enemyClassId:raider.id,distance:100}),{},hold);
    assert.notEqual(r.outcome,"boarding-defence");assert.equal(r.grapple.enemy,0);
  }
  // Counter 1: the lances cut the grapples and reset the hold.
  let s=run(s0,{},Math.floor(hold/2));
  assert.ok(s.grapple.enemy>0&&s.grapple.enemyLatched);
  s=stepSpaceBattleV1(s,{fireLance:true});
  assert.equal(s.grapple.enemy,0);
  assert.ok(s.enemy.grappleReadyAt>s.time);
  // Counter 2: the cloak breaks the lock once out of detection range.
  const hidden=run({...s0,enemy:{...s0.enemy,x:C.cloak.detectRange+25}},{toggleCloak:false},1);
  const cloaked=run(stepSpaceBattleV1(hidden,{toggleCloak:true}),{},hold);
  assert.notEqual(cloaked.outcome,"boarding-defence");
  // A passive hunter against a boarding ship ends boarded, not destroyed.
  for(const seed of SEEDS.slice(0,2))assert.equal(play(seed,()=>({}),BOARDER).outcome,"boarding-defence");
});

test("honour: shots at escape pods and at a disabled hull leave dishonour marks",()=>{
  const cls=C.enemyClasses.find(k=>k.id===BOARDER);
  // Disabling a hull launches its pods and stops its guns.
  let s=closeQuarters({distance:120,scanLevel:0,enemy:{shield:0,hull:cls.hull*cls.disabledBelowHullRatio+1,fireReadyAt:0}});
  s=stepSpaceBattleV1(s,{fireLance:true});
  s=stepSpaceBattleV1(s,{});
  assert.equal(s.enemy.state,"disabled");
  assert.equal(s.pods.length,cls.pods);
  assert.equal(s.marks.length,0,"the disabling blow itself is honourable");
  const quiet=run(s,{},ticks(3));
  assert.equal(quiet.projectiles.filter(p=>p.owner==="enemy").length,0,"a disabled hull does not fire");

  // Plasma fired after the hull is disabled marks the hunter.
  const shot=run(s,{firePlasma:true},ticks(.6));
  assert.ok(shot.marks.length>=1);assert.equal(shot.marks[0].reason,"disabled-hull");
  assert.ok(shot.marks.length<=1,"hull marks are rate-limited");
  // Lances too.
  const lanced=run(run(s,{},ticks(C.weapons.lance.cooldownSeconds)),{fireLance:true},1);
  assert.equal(lanced.marks.length,1);
  // A shot already in flight when the hull gives way leaves no mark.
  const inFlight={...s,projectiles:[{id:999,owner:"player",x:s.enemy.x-60,y:s.enemy.y,vx:C.weapons.plasma.speed,vy:0,life:1,damage:1,firedAt:-1}]};
  assert.equal(run(inFlight,{},ticks(.3)).marks.length,0);
  // Destroying a pod is always a mark.
  const pod={id:500,x:150,y:0,vx:0,vy:0,alive:true};
  const podShot=run({...s,enemy:{...s.enemy,x:0,y:400},pods:[pod]},{firePlasma:true},ticks(.5));
  assert.ok(podShot.marks.some(m=>m.reason==="pod"));
  assert.equal(podShot.pods[0].alive,false);
  assert.equal(spaceBattleResultV1({...podShot,outcome:"retreat"}).dishonour,podShot.marks.length);

  // Leaving the wreck alone is a clean victory.
  const spared=run(s,{},ticks(C.honour.disabledVictorySeconds)+5);
  assert.equal(spared.outcome,"victory");
  assert.deepEqual(spaceBattleResultV1(spared),{outcome:"victory",dishonour:0,hullLeft:100});
  // At the threshold the clan refuses the victory: recorded as a retreat.
  const marks=Array.from({length:C.honour.victoryRefusedAtMarks},(_,i)=>({t:i,reason:"pod"}));
  const shamed=run({...s,marks},{},ticks(C.honour.disabledVictorySeconds)+5);
  assert.equal(shamed.outcome,"retreat");
  assert.equal(spaceBattleResultV1(shamed).dishonour,C.honour.victoryRefusedAtMarks);
  const tolerated=run({...s,marks:marks.slice(1)},{},ticks(C.honour.disabledVictorySeconds)+5);
  assert.equal(tolerated.outcome,"victory");
});

test("outcomes: destruction, defeat, retreat jump, escape and the contact window map onto the contract",()=>{
  const cls=C.enemyClasses.find(k=>k.id===BOARDER);
  const kill=run(closeQuarters({distance:60,enemy:{shield:0,hull:5}}),{fireLance:true},2);
  assert.equal(kill.outcome,"victory");assert.equal(kill.enemy.state,"destroyed");
  const dead=run(closeQuarters({player:{shield:0,hull:.5,lastHitAt:0},distance:300,enemy:{fireReadyAt:0}}),{},ticks(6));
  assert.equal(dead.outcome,"defeat");
  assert.deepEqual(spaceBattleResultV1(dead),{outcome:"defeat",dishonour:0,hullLeft:0});
  const jump=run(createSpaceBattleStateV1(9),{retreat:true},ticks(C.retreat.chargeSeconds)+2);
  assert.equal(jump.outcome,"retreat");
  const aborted=run(run(createSpaceBattleStateV1(9),{retreat:true},ticks(C.retreat.chargeSeconds/2)),{},2);
  assert.equal(aborted.retreatCharge,0);assert.equal(aborted.outcome,null);
  const fleer=C.enemyClasses.find(k=>k.fleeBelowHullRatio>0);
  const fled=run(closeQuarters({enemyClassId:fleer.id,distance:C.enemyAi.fleeEscapeDistance-50,enemy:{hull:fleer.hull*fleer.fleeBelowHullRatio*.95,shield:0}}),{},ticks(60));
  assert.equal(fled.outcome,"retreat");assert.equal(fled.enemy.state,"flee");
  const late={...createSpaceBattleStateV1(9),tick:ticks(C.timeLimitSeconds)-2};
  assert.equal(run(late,{},5).outcome,"retreat");
  const done=run(closeQuarters({distance:60,enemy:{shield:0,hull:5}}),{fireLance:true},2);
  assert.equal(stepSpaceBattleV1(done,{thrust:1}),done,"a resolved battle no longer advances");
  assert.equal(spaceBattleResultV1(createSpaceBattleStateV1(1)),null);
  for(const s of [kill,dead,jump,fled]){const r=spaceBattleResultV1(s);assert.ok(Number.isInteger(r.hullLeft)&&r.hullLeft>=0&&r.hullLeft<=100);}
  assert.ok(cls);
});

test("bridge: every piloted outcome becomes a legal order journal the saved encounter accepts",()=>{
  const apply=(state,orders)=>{
    for(const type of orders){
      const r=E.actClanShipSpaceEncounter(state,{type,expectedTurn:state.turn});
      assert.equal(r.accepted,true,`${type}: ${r.message}`);state=r.state;
    }
    assert.equal(E.inspectClanShipSpaceEncounter(JSON.parse(JSON.stringify(state))).status,"valid");
    return state;
  };
  const base={dishonour:0,hullLeft:80};
  for(const kind of E.CLAN_SHIP_SPACE_KINDS){
    const fresh=E.createClanShipSpaceEncounter(kind);
    assert.equal(spaceEncounterPilotableV1(fresh),true);
    for(const [outcome,status] of [["victory","victory"],["defeat","defeat"],["retreat","withdrawn"]]){
      const plan=spaceBattleEncounterOrdersV1(fresh,{outcome,...base});
      assert.equal(plan.target,status);assert.equal(plan.placeholder,null);
      assert.ok(plan.orders.length<=E.CLAN_SHIP_SPACE_MAX_TURNS);
      assert.equal(apply(fresh,plan.orders).status,status,`${kind} ${outcome}`);
    }
    const attack=spaceBattleEncounterOrdersV1(fresh,{outcome:"boarding-attack",targetShipClassId:BOARDER,seed:4,...base});
    assert.equal(attack.target,"victory");
    assert.equal(attack.orders.includes("board"),kind!=="escort","the abstract board order resolves an attack where the table allows it");
    assert.equal(apply(fresh,attack.orders).status,"victory");
    // Mid-encounter states stay consistent too.
    const mid=apply(fresh,["scan","manoeuvre"]);
    assert.equal(apply(mid,spaceBattleEncounterOrdersV1(mid,{outcome:"victory",...base}).orders).status,"victory");
    // Dishonour at the threshold: a would-be victory is recorded as a withdrawal.
    const shamed=spaceBattleEncounterOrdersV1(fresh,{outcome:"boarding-attack",targetShipClassId:BOARDER,seed:4,hullLeft:80,dishonour:C.honour.victoryRefusedAtMarks});
    assert.deepEqual([shamed.target,shamed.orders],["withdrawn",["withdraw"]]);
    assert.equal(spaceBattleEncounterOrdersV1(apply(fresh,["withdraw"]),{outcome:"victory",...base}),null,"a closed encounter takes no more orders");
  }
  // The collective field post may only issue its own orders.
  const field=O.CLAN_SHIP_COLLECTIVE_FIELD_ORDERS;
  const escort=E.createClanShipSpaceEncounter("escort",["navigator"]);
  for(const outcome of ["victory","defeat","retreat"]){
    const plan=spaceBattleEncounterOrdersV1(escort,{outcome,...base},{allowedOrders:field});
    assert.ok(plan.orders.every(o=>field.includes(o)),plan.orders.join(","));
    apply(escort,plan.orders);
  }
  assert.equal(spaceEncounterPilotableV1(E.createClanShipSpaceEncounter("interception"),field),false);
  assert.equal(planSpaceEncounterOrdersV1(escort,"victory",{requireBoard:true}),null);
});

test("bridge: the boarding placeholder is deterministic and its defence roll follows the data",()=>{
  const attack={outcome:"boarding-attack",targetShipClassId:BOARDER,seed:1,dishonour:0,hullLeft:50};
  assert.deepEqual(resolveBoardingPlaceholderV1(attack),{outcome:"victory",chance:null,roll:null});
  const d=C.boardingDefencePlaceholder;
  const defence=(seed,hullLeft=100,dishonour=0)=>resolveBoardingPlaceholderV1({outcome:"boarding-defence",attackerShipClassId:BOARDER,seed,dishonour,hullLeft});
  assert.deepEqual(defence(77),defence(77));
  assert.ok(Math.abs(defence(1,100).chance-(d.baseChance+d.hullBonus))<1e-9);
  assert.ok(Math.abs(defence(1,0).chance-d.baseChance)<1e-9);
  assert.ok(defence(1,100,2).chance<defence(1,100,0).chance);
  const rolls=Array.from({length:400},(_,i)=>defence(i*2654435761%4294967296,100));
  for(const r of rolls)assert.equal(r.outcome,r.roll<r.chance?"victory":"defeat");
  const wins=rolls.filter(r=>r.outcome==="victory").length/rolls.length;
  assert.ok(Math.abs(wins-(d.baseChance+d.hullBonus))<.1,`win rate ${wins}`);
  const enc=E.createClanShipSpaceEncounter("interception");
  const won=rolls.findIndex(r=>r.outcome==="victory"),lost=rolls.findIndex(r=>r.outcome==="defeat");
  const result=i=>({outcome:"boarding-defence",attackerShipClassId:BOARDER,seed:i*2654435761%4294967296,dishonour:0,hullLeft:100});
  assert.equal(spaceBattleEncounterOrdersV1(enc,result(won)).target,"victory");
  assert.equal(spaceBattleEncounterOrdersV1(enc,result(lost)).target,"defeat");
  assert.equal(spaceBattleSeedFromTextV1("a:b"),spaceBattleSeedFromTextV1("a:b"));
  assert.notEqual(spaceBattleSeedFromTextV1("a:b"),spaceBattleSeedFromTextV1("a:c"));
});

test("shell and wiring: one completion callback, boarding hook, both command modes offered",()=>{
  const shell=read("app/game/ClanShipSpaceBattleV1.tsx");
  assert.match(shell,/export function ClanShipSpaceBattleV1\(/);
  assert.match(shell,/onBoarding\?\(result: SpaceBattleBoardingResultV1\): void/);
  assert.match(shell,/prefers-reduced-motion/);
  assert.match(shell,/getGamepads/);
  assert.match(shell,/visibilitychange/);
  assert.equal(shell.match(/onComplete\(/g).length,2,"declared once, called from a single place");
  assert.doesNotMatch(shell,/Math\.random|Date\.now/);
  const sim=read("app/game/systems/clanShipSpaceBattleV1.ts");
  assert.doesNotMatch(sim,/Math\.random|Date\.now|performance\.now|window\.|document\./);
  assert.match(sim,/export function resolveBoardingPlaceholderV1\(/);
  const table=read("app/game/ClanShipSpaceEncounter.tsx");
  assert.match(table,/Piloter soi-même/);assert.match(table,/Commander/);
  assert.match(table,/resolveBoardingPlaceholderV1|spaceBattleEncounterOrdersV1/);
  const panel=read("app/game/ClanShipOperationsPanel.tsx");
  assert.match(panel,/onPilotingChange/);
});
