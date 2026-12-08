import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const kit=qa.load("app/game/systems/companionCloseCombatV27.ts");
const triad=qa.load("app/game/systems/planetInsertion.ts");
const insertion=qa.load("app/game/systems/huntInsertion.ts");
const world=qa.load("app/game/systems/worldBlueprints.ts");
const clone=x=>JSON.parse(JSON.stringify(x));

test("V27 actual kit is sourced from the real individual loadout for every selectable field member",()=>{
  assert.equal(kit.HUNT_CLOSE_COMBAT_REACH_V27.wristblades,108);
  assert.equal(kit.HUNT_CLOSE_COMBAT_REACH_V27.combistick,146);
  const all=triad.EXPEDITION_MEMBERS;
  assert.ok(all.length>=20,"all film guests and memorial heirs must retain their true field IDs");
  for(const entry of all){
    const equipped=triad.expeditionMemberLoadout(entry.id).weaponIds;
    for(const order of ["follow","hold","guard","regroup","extract"]){
      const selected=kit.companionCloseCombatKitV27(entry.id,order);
      assert.equal(selected.id,entry.id);
      assert.equal(selected.signatureArt1to1Certified,false,"no fake 1:1 art certification");
      assert.ok([108,146].includes(selected.reach),entry.id);
      assert.ok([0,1].includes(selected.weaponSlot));
      if(selected.weaponId!==null){
        assert.equal(equipped[selected.weaponSlot],selected.weaponId,entry.id+"/"+order);
        assert.equal(selected.source,"recorded-loadout");
      }else{
        assert.equal(selected.source,"unverified-close-defence");
        assert.ok(!equipped.includes("combistick")&&!equipped.includes("wristblades"),
          "an existing equipped melee weapon should never be hidden by a fake fallback");
      }
    }
  }
});

test("V27 original scout uses equipped combistick while advancing and wristblades for holding",()=>{
  const moving=kit.companionCloseCombatKitV27("karhek","follow");
  const holding=kit.companionCloseCombatKitV27("karhek","hold");
  const guarding=kit.companionCloseCombatKitV27("karhek","guard");
  assert.deepEqual(clone({
    weaponId:moving.weaponId,weaponSlot:moving.weaponSlot,reach:moving.reach,
  }),{weaponId:"combistick",weaponSlot:0,reach:146});
  assert.deepEqual(clone({
    weaponId:holding.weaponId,weaponSlot:holding.weaponSlot,reach:holding.reach,
  }),{weaponId:"wristblades",weaponSlot:1,reach:108});
  assert.equal(guarding.weaponId,"combistick");
  const cadet=kit.companionCloseCombatKitV27("cadet-sable","follow");
  assert.equal(cadet.weaponId,"combistick");
  assert.equal(cadet.weaponSlot,1,"original cadet only changes real weapon slot");
  const retreat=kit.companionCloseCombatKitV27("cadet-sable","regroup");
  assert.equal(retreat.weaponId,"wristblades");
  assert.equal(retreat.weaponSlot,0);
  assert.equal(kit.companionCloseCombatLabelV27(cadet).includes("Combistick"),true);
});

function trial(){
  const targetWorld=world.worldBlueprintFor("jungle-vey");
  const area={...targetWorld,platforms:[],hazards:[],covers:[],climbables:[]};
  const state=insertion.createHuntInsertion({version:1,method:"ship",team:"triad"},
    "v27-real-melee",area);
  const actor=state.companions[0],partner=state.companions[1];
  Object.assign(actor,{x:500,y:area.floorY-actor.height,attackCooldown:0,order:"hold"});
  Object.assign(partner,{x:1900,order:"hold"});
  const player={x:350,y:area.floorY-112,width:64,height:112,facing:1};
  const enemy={id:"attacking",x:actor.x+130,y:area.floorY-112,width:64,height:112,
    active:true,alive:true,boss:false,
    pendingAttackId:"live-telegraph",pendingAttackTargetId:"hunter"};
  const brains={attacking:{mode:"engage",lostContactSeconds:0}};
  const input={delta:0,elapsed:1,world:area,player,enemies:[enemy],extracting:false,enemyBrains:brains,covers:[]};
  const step=()=>insertion.stepHuntCompanions(state,input);
  return {state,actor,partner,area,enemy,input,step};
}

test("V27 real physics: spear reaches a telegraphed 130-unit attacker but wristblades do not",()=>{
  const t=trial();
  assert.equal(t.actor.maxHealth,triad.EXPEDITION_MEMBER_HEALTH.karhek);
  assert.equal(t.step().length,0,"holding wristblades cannot hit a target outside 108 units");
  t.actor.order="follow";
  t.actor.attackCooldown=0;
  let strikes=t.step();
  assert.equal(strikes.length,1,"only the closer truly threatened enemy can be struck by an equipped spear");
  assert.equal(strikes[0].enemyId,t.enemy.id);
  assert.equal(strikes[0].damage,triad.EXPEDITION_MEMBER_ATTACK.karhek.damage,
    "weapon choice does not mint an extra buff or owned upgrade");
  t.actor.order="guard";t.actor.attackCooldown=0;
  strikes=t.step();
  assert.equal(strikes.length,1,"a guard may defend the actual player with the equipped spear");
  t.actor.order="regroup";t.actor.attackCooldown=0;
  assert.equal(t.step().length,0,"regroup stays at wristblade reach even against telegraphed danger");
});

test("V27 line of sight, stealth/retreat and bosses remain immune to an imaginary spear hit",()=>{
  const t=trial();
  t.actor.order="follow";
  t.actor.attackCooldown=0;
  t.input.covers=[{id:"opaque",x:t.actor.x+80,y:0,width:16,height:t.area.floorY,
    protection:1,destructible:false}];
  assert.equal(t.step().length,0,"spear must not strike through an opaque cover");
  t.input.covers=[];
  t.input.enemyBrains.attacking.mode="flee";
  assert.equal(t.step().length,0,"enemy retreat cancels historic/stale attacks");
  t.input.enemyBrains.attacking.mode="engage";
  t.enemy.boss=true;
  assert.equal(t.step().length,0,"no boss hits or ranged Apex shortcut");
  t.enemy.boss=false;t.enemy.pendingAttackId=null;t.input.enemyBrains.attacking.mode="idle";
  assert.equal(t.step().length,0,"a nonengaged target is not a free bounty");
});

test("V27 combat range is truly bounded by physical centers and refuses invalid coordinates",()=>{
  const a=kit.companionCloseCombatKitV27("karhek","follow");
  const b=kit.companionCloseCombatKitV27("karhek","hold");
  assert.equal(kit.companionStrikeInReachV27(a,{x:0,y:0},{x:145,y:0}),true);
  assert.equal(kit.companionStrikeInReachV27(b,{x:0,y:0},{x:145,y:0}),false);
  assert.equal(kit.companionStrikeInReachV27(a,{x:0,y:0},{x:147,y:0}),false);
  assert.equal(kit.companionStrikeInReachV27(a,{x:0,y:0},{x:Number.POSITIVE_INFINITY,y:0}),false);
  assert.equal(kit.companionStrikeInReachV27(a,{x:Number.NaN,y:0},{x:0,y:0}),false);
});

test("V27 real HuntCanvas visual selects only equipped melee slot and exposes tactical source",()=>{
  const canvas=readFileSync(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
  const native=readFileSync(new URL("../app/game/systems/huntInsertion.ts",import.meta.url),"utf8");
  assert.match(canvas,/activeWeaponSlot: closeKitV27\.weaponSlot/);
  assert.match(canvas,/bladeExtension: closeKitV27\.bladeExtensionOnStrike/);
  assert.match(canvas,/data-hunt-companion-close-kit-v27/);
  assert.match(native,/companionStrikeInReachV27\(closeKitV27/);
  assert.doesNotMatch(native,/damage: attack\.damage \+ .*kit.*\.reach/,
    "a physical reach must not be used as damage, rank or extra XP");
});


test("V27.1 forbids a weapon stroke through another physical Yautja, even when downed",()=>{
  const start={x:0,y:0},target={x:130,y:0};
  const inLane={x:48,y:-32,width:48,height:64,status:"active"};
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[inLane]),false);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,status:"downed"}]),false,
    "a downed clan mate remains a body, not an intangible cover");
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,status:"left-behind"}]),false,
    "a forgotten but still physical teammate must not be skewered");
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,status:"boarding"}]),true,
    "an already departed/boarding actor does not trap other fighters forever");
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,status:"extracted"}]),true);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,y:110}]),true);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,x:-130}]),true);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,x:160}]),true);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[]),true);
  assert.equal(kit.companionMeleeCorridorClearV271({x:NaN,y:0},target,[]),false);
  assert.equal(kit.companionMeleeCorridorClearV271(start,target,[{...inLane,width:Infinity}]),false);
});

test("V27.1 real squad cannot strike through a partner's standing body, but can after physical clearance",()=>{
  const t=trial();
  t.actor.order="follow";
  t.actor.attackCooldown=0;
  Object.assign(t.partner,{x:570,y:t.actor.y,order:"hold",status:"active",health:90});
  assert.equal(t.step().length,0,"standing partner inside spear lane prevents the attack");
  assert.equal(t.partner.health,90,"no fictional friendly-fire damage is applied");
  t.partner.x=1900;
  t.actor.attackCooldown=0;
  const accepted=t.step();
  assert.equal(accepted.length,1,"once the partner is physically out of the corridor the hit is allowed");
  assert.equal(accepted[0].enemyId,t.enemy.id);
});

test("V27.2 the player's physical body blocks a strike until the lane is clear",()=>{
  for(const order of ["follow","guard"]){
    const t=trial();
    t.actor.order=order;
    t.input.player.x=570;
    assert.equal(t.step().length,0,"the player is part of the squad's protected swing corridor");
    assert.equal(t.actor.attackCooldown,0,"a refused strike consumes no attack cooldown");
    assert.equal(t.actor.attackFlash,0,"a refused strike produces no impact animation");
    t.input.player.x=350;
    const hits=t.step();
    assert.equal(hits.length,1,"moving the player behind the attacker frees the same target");
    assert.equal(hits[0].enemyId,t.enemy.id);
    assert.equal(hits[0].damage,triad.EXPEDITION_MEMBER_ATTACK.karhek.damage);
  }
});

function screenedThreat(order="hold"){
  const t=trial();
  t.actor.order=order;
  t.input.player.x=250;
  Object.assign(t.partner,{x:550,y:t.actor.y,status:"downed",health:0});
  t.enemy.x=595;
  const clearEnemy={...t.enemy,id:"clear-left",x:400,pendingAttackId:"second-live-telegraph"};
  t.input.enemies.push(clearEnemy);
  t.input.enemyBrains[clearEnemy.id]={mode:"engage",lostContactSeconds:0};
  return {...t,clearEnemy};
}

test("V27.2 a screened nearest enemy does not suppress a clear eligible threat",()=>{
  for(const order of ["hold","follow","guard","regroup","extract"]){
    const t=screenedThreat(order);
    const hits=t.step();
    assert.equal(hits.length,1,order+": a second eligible threat remains defendable");
    assert.equal(hits[0].enemyId,t.clearEnemy.id,order+": the screened target is never struck");
    assert.equal(t.actor.facing,-1,"the fighter faces the actual impact target");
    assert.equal(t.actor.x,500,"choosing an impact target does not teleport the fighter");
    assert.equal(t.partner.health,0,"the downed blocker takes no friendly damage");
  }
});

test("V27.2 alternate strikes retain target eligibility and defensive-order restrictions",()=>{
  const cases=[
    ["boss",t=>{t.clearEnemy.boss=true;}],
    ["dead",t=>{t.clearEnemy.alive=false;}],
    ["inactive",t=>{t.clearEnemy.active=false;}],
    ["fleeing",t=>{t.input.enemyBrains[t.clearEnemy.id].mode="flee";}],
    ["lost contact",t=>{t.input.enemyBrains[t.clearEnemy.id].lostContactSeconds=1;}],
    ["unengaged",t=>{
      t.clearEnemy.pendingAttackId=null;
      t.input.enemyBrains[t.clearEnemy.id].mode="idle";
    }],
  ];
  for(const [label,mutate] of cases){
    const t=screenedThreat();
    mutate(t);
    assert.equal(t.step().length,0,label+": a screened threat cannot authorize an otherwise forbidden target");
  }
  for(const order of ["regroup","extract"]){
    const t=screenedThreat(order);
    t.clearEnemy.pendingAttackId=null;
    assert.equal(t.step().length,0,order+": only a currently telegraphed squad attack permits defence");
  }
});

test("V27.2 a screened pursuit target still produces physical approach outside strike range",()=>{
  const t=trial();
  t.actor.order="follow";
  t.enemy.x=720;
  Object.assign(t.partner,{x:600,y:t.actor.y,status:"downed",health:0});
  t.input.delta=1/60;
  assert.equal(t.step().length,0,"no impact crosses the partner or exceeds the weapon reach");
  assert.ok(t.actor.x>500&&t.actor.x<505,"the existing follow motion keeps approaching its target");
  assert.equal(t.actor.attackCooldown,0,"a movement intention is not a spent attack");
});

test("V27.2 friend geometry is symmetric and never ignores a body overlapping the swing origin",()=>{
  const body={x:48,y:-32,width:48,height:64,status:"active"};
  assert.equal(kit.companionMeleeCorridorClearV271({x:130,y:0},{x:0,y:0},[body]),false);
  assert.equal(kit.companionMeleeCorridorClearV271({x:65,y:0},{x:180,y:0},[body]),false,
    "overlapping actors must physically clear one another before a strike");
  assert.equal(kit.companionMeleeCorridorClearV271({x:130,y:0},{x:0,y:0},[{...body,y:110}]),true);
});
