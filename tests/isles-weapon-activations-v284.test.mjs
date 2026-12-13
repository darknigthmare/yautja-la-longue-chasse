import assert from "node:assert/strict";
import test from "node:test";
import {build,stop} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesEquipmentV268';
  export * from './app/game/isles/islesHunterSupportV268';
  export * from './app/game/systems/weaponModelGameplay';
  export * from './app/game/systems/huntScoutV1';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const dt=1/60;
const kit=(weapon="wrist-gauntlet",second="wristblades")=>({armorId:"hunter",weaponIds:[weapon,second],gearIds:["netgun","snare"]});
const setup=(weapon,model,second="wristblades")=>{
  const loadout=kit(weapon,second),state=G.createIslesEquipmentV268(loadout,{modelIds:{[weapon]:model}});
  const input={dt,actor:{x:10,y:0,z:10,facing:0,grounded:true},loadout,
    targets:[{id:"prey",x:10,y:0,z:14}],clear:()=>true,groundHeight:()=>0,maskWorn:true,jammed:false,health:100,maxHealth:200};
  return {state,input};
};
function ticks(state,input,seconds){const out=[];for(let i=0;i<Math.ceil(seconds/dt);i++)out.push(G.stepIslesEquipmentV268(state,input));return out;}
const act=(state,input)=>G.stepIslesEquipmentV268(state,{...input,firePressed:true});
const pulses=out=>out.activations??[];
const current=state=>G.islesReconStateV284(state);

test("Jotun's accepted grounded cone uses actual visible 3D contacts, native costs and frozen model metadata",()=>{
  const {state,input}=setup("wrist-gauntlet","jotun-shock-gauntlet-phg");
  input.targets=[{id:"near",x:10,y:0,z:13},{id:"boss",x:10,y:0,z:15,boss:true},
    {id:"back",x:10,y:0,z:8},{id:"wall",x:10.2,y:0,z:14},{id:"high",x:10,y:20,z:12},{id:"far",x:10,y:0,z:30}];
  input.clear=(_a,b)=>b.x===10;
  const energy=state.energy,out=act(state,input);
  assert.deepEqual(out.hits.map(hit=>hit.targetId),["near","boss"]);
  for(const hit of out.hits){assert.equal(hit.weapon,"wrist-gauntlet");assert.equal(hit.weaponModelId,"jotun-shock-gauntlet-phg");assert.equal(hit.contact,"projectile");assert.ok(hit.amount>0);}
  assert.equal(out.hits[0].knockback,580/40);assert.equal(out.hits[1].knockback,580/40*.48);
  assert.equal(out.hits[0].hitStun,.65);assert.equal(out.hits[1].hitStun,.65*.48);
  assert.equal(state.energy,energy-G.resolveIslesWeaponAttackV283(state,"wrist-gauntlet").energyCost);
  assert.equal(G.islesWeaponHeatV283(state,"wrist-gauntlet").heat,30);
  assert.equal(state.projectiles.length,0);assert.equal(pulses(out)[0]?.kind,"sonic");
});

test("Jotun refuses airborne, jammed and busy activations before paying or heating; a removed mask does not disable its physical wave",()=>{
  for(const override of [{actor:{x:10,y:0,z:10,facing:0,grounded:false}},{jammed:true},{locked:true},{rangedLocked:true},{health:0}]){
    const {state,input}=setup("wrist-gauntlet","jotun-shock-gauntlet-phg"),energy=state.energy;
    const out=act(state,{...input,...override});assert.equal(pulses(out).length,0);assert.equal(out.hits.length,0);
    assert.equal(state.energy,energy);assert.equal(state.cooldowns["wrist-gauntlet"]??0,0);assert.equal(G.islesWeaponHeatV283(state,"wrist-gauntlet").heat,0);
  }
  const {state,input}=setup("wrist-gauntlet","jotun-shock-gauntlet-phg");
  assert.equal(pulses(act(state,{...input,maskWorn:false}))[0]?.kind,"sonic");
});

test("Jotun's heat and cooldown persist through a slot change, reject overheating and cool only during simulation",()=>{
  const {state,input}=setup("wrist-gauntlet","jotun-shock-gauntlet-phg");act(state,input);
  const mechanism=state.weaponMechanics.models["jotun-shock-gauntlet-phg"];mechanism.heat=90;
  state.cooldowns["wrist-gauntlet"]=0;const energy=state.energy;
  assert.equal(pulses(act(state,input)).length,0);assert.equal(state.energy,energy);assert.equal(G.islesWeaponHeatV283(state,"wrist-gauntlet").overheated,true);
  G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});
  assert.ok(G.islesWeaponHeatV283(state,"wrist-gauntlet").heat>80);
  const snapshot=JSON.stringify(state);ticks(state,{...input,paused:true},4);assert.equal(JSON.stringify(state),snapshot);
  ticks(state,input,3);assert.equal(G.islesWeaponHeatV283(state,"wrist-gauntlet").overheated,false);
});

test("Feral targeting marks only its two nearest visible signatures and never fabricates damage or a projectile",()=>{
  const {state,input}=setup("wrist-gauntlet","feral-gauntlet-neca");
  input.targets=[{id:"third",x:10,y:0,z:15},{id:"second",x:10,y:0,z:14},{id:"first",x:10,y:0,z:12},
    {id:"hidden",x:10.2,y:0,z:11},{id:"back",x:10,y:0,z:8}];input.clear=(_a,b)=>b.x===10;
  const out=act(state,input);assert.equal(out.hits.length,0);assert.equal(state.projectiles.length,0);
  assert.deepEqual(pulses(out)[0]?.targetIds,["first","second"]);
  assert.deepEqual(G.islesObservedTargetsV284(state).map(mark=>mark.targetId),["first","second"]);
  assert.ok(state.energy<state.maxEnergy);assert.ok(state.cooldowns["wrist-gauntlet"]>0);
});

test("targeting requires a worn working mask and keeps immutable observed positions until their bounded expiry",()=>{
  for(const override of [{maskWorn:false},{jammed:true}]){const {state,input}=setup("wrist-gauntlet","jungle-wrist-gauntlet"),energy=state.energy;
    assert.equal(pulses(act(state,{...input,...override})).length,0);assert.equal(state.energy,energy);}
  const {state,input}=setup("wrist-gauntlet","jungle-wrist-gauntlet");act(state,input);
  const observed=G.islesObservedTargetsV284(state)[0];assert.equal(observed.z,14);
  input.targets[0].z=90;ticks(state,{...input,clear:()=>false},.2);
  assert.equal(G.islesObservedTargetsV284(state)[0].z,14,"a hidden target is not followed through its live object");
  assert.ok(G.islesObservedTargetsV284(state)[0].remaining<observed.remaining);
  ticks(state,input,10);assert.equal(G.islesObservedTargetsV284(state).length,0);
});

test("the shield pays activation once and absorbs only hits with a real frontal attacker direction",()=>{
  const {state,input}=setup("wrist-shield","feral-wrist-shield");const energy=state.energy;
  const out=act(state,{...input,maskWorn:false});assert.equal(pulses(out)[0]?.kind,"shield");assert.equal(out.hits.length,0);
  assert.equal(state.energy,energy-4);const paid=state.energy;
  assert.equal(G.mitigateIslesHitV268(state,100,"unknown"),100);assert.equal(state.energy,paid);
  assert.equal(G.mitigateIslesHitV268(state,100,"back",{actor:input.actor,attacker:{x:10,y:0,z:8}}),100);assert.equal(state.energy,paid);
  assert.equal(G.mitigateIslesHitV268(state,100,"front",{actor:input.actor,attacker:{x:10,y:0,z:14}}),10);
  assert.equal(state.energy,paid-36);
  assert.equal(G.mitigateIslesHitV268(state,10,"side",{actor:{...input.actor,facing:Math.PI/2},attacker:{x:13,y:0,z:10}}),1);
});

test("shield overload spends only the available energy and collapses; switching and expiry also end the real guard",()=>{
  const {state,input}=setup("wrist-shield","feral-wrist-shield");act(state,input);state.energy=1;
  assert.equal(G.mitigateIslesHitV268(state,100,"hit",{actor:input.actor,attacker:{x:10,y:0,z:14}}),97.5);
  assert.equal(state.energy,0);assert.equal(state.weaponMechanics.shieldRemainingSeconds,0);
  const guard=setup("wrist-shield","feral-wrist-shield");act(guard.state,guard.input);
  const snapshot=JSON.stringify(guard.state);ticks(guard.state,{...guard.input,paused:true},2);assert.equal(JSON.stringify(guard.state),snapshot);
  G.stepIslesEquipmentV268(guard.state,{...guard.input,switchWeapon:true});assert.equal(guard.state.weaponMechanics.shieldRemainingSeconds,0);
  const timed=setup("wrist-shield","feral-wrist-shield");act(timed.state,timed.input);ticks(timed.state,timed.input,1.5);
  assert.equal(timed.state.weaponMechanics.shieldRemainingSeconds,0);
});

test("the independent arm requires its shoulder cannon, pays its own cost and exports the native temporary assistance",()=>{
  const missing=setup("articulated-arm","jungle-articulated-arm"),energy=missing.state.energy;
  assert.equal(pulses(act(missing.state,missing.input)).length,0);assert.equal(missing.state.energy,energy);
  const {state,input}=setup("articulated-arm","wolf-articulated-arm","plasma-caster");const before=state.energy;
  const out=act(state,input);assert.equal(pulses(out)[0]?.kind,"stabilizer");assert.equal(state.energy,before-3);assert.equal(state.projectiles.length,0);
  assert.deepEqual(G.islesWeaponAssistanceV284(state),{acquisitionMultiplier:1.4,recoilMultiplier:.5,remainingSeconds:8});
  G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});assert.equal(G.islesWeaponAssistanceV284(state).acquisitionMultiplier,1.4);
  ticks(state,input,8.1);assert.deepEqual(G.islesWeaponAssistanceV284(state),{acquisitionMultiplier:1,recoilMultiplier:1,remainingSeconds:0});
});

test("Witch deployment creates one physical scout, pays once and refuses repeated F without restoring stock or spending again",()=>{
  const {state,input}=setup("recon-drone","witch-scout-drone-phg"),energy=state.energy;
  const out=act(state,input);assert.equal(pulses(out)[0]?.kind,"recon");assert.equal(state.projectiles.length,0);assert.equal(out.hits.length,0);
  assert.equal(state.energy,energy-18);assert.equal(current(state).charges,1);assert.equal(current(state).deploymentSerial,1);
  const start={x:current(state).x,y:current(state).y,z:current(state).z};ticks(state,input,.4);
  assert.ok(Math.hypot(current(state).x-start.x,current(state).y-start.y,current(state).z-start.z)>0);
  state.cooldowns["recon-drone"]=0;const paid=state.energy,remaining=current(state).resource;
  assert.equal(pulses(act(state,input)).length,0);assert.equal(state.energy,paid);assert.equal(current(state).charges,1);assert.ok(current(state).resource<=remaining);
});

test("a recon pulse has real visible frozen observations and cannot tag a target through a wall",()=>{
  const {state,input}=setup("recon-drone","witch-scout-drone-phg");
  input.targets.push({id:"hidden",x:10.5,y:0,z:14});input.visible=(_a,b)=>b.x===10;
  act(state,input);const out=ticks(state,input,2);
  assert.ok(out.some(step=>pulses(step).some(pulse=>pulse.kind==="recon"&&pulse.action==="pulse")));
  assert.deepEqual(G.islesObservedTargetsV284(state).map(mark=>mark.targetId),["prey"]);
  const prior=G.islesObservedTargetsV284(state)[0];input.targets[0].z=50;ticks(state,{...input,visible:()=>false},.2);
  assert.equal(G.islesObservedTargetsV284(state)[0].z,prior.z);assert.equal(out.flatMap(step=>step.hits).length,0);
  ticks(state,{...input,visible:()=>false},4);assert.equal(G.islesObservedTargetsV284(state).length,0);
});

test("electronic recon rejects initial mask loss or jamming, and an actual link loss stops pulses before finite deactivation",()=>{
  for(const override of [{maskWorn:false},{jammed:true}]){const {state,input}=setup("recon-drone","witch-scout-drone-phg"),energy=state.energy;
    assert.equal(pulses(act(state,{...input,...override})).length,0);assert.equal(state.energy,energy);assert.equal(current(state),null);}
  const {state,input}=setup("recon-drone","witch-scout-drone-phg");act(state,input);ticks(state,input,1.5);
  const out=ticks(state,{...input,jammed:true},2.1);
  assert.equal(out.some(step=>pulses(step).some(pulse=>pulse.action==="pulse")),false);
  assert.equal(current(state).phase,"spent");assert.equal(current(state).charges,1);
});

test("Witch recall consumes its deployed unit; pause, switching and another deployment never create a third unit",()=>{
  const {state,input}=setup("recon-drone","witch-scout-drone-phg");act(state,input);ticks(state,input,1);
  G.stepIslesEquipmentV268(state,{...input,reconCommand:"recall"});assert.equal(current(state).phase,"spent");assert.equal(current(state).charges,1);
  ticks(state,input,8);act(state,input);assert.equal(current(state).charges,0);assert.equal(current(state).deploymentSerial,2);
  const snapshot=JSON.stringify(state);ticks(state,{...input,paused:true,reconCommand:"recall"},2);assert.equal(JSON.stringify(state),snapshot);
  G.stepIslesEquipmentV268(state,{...input,reconCommand:"recall"});ticks(state,input,8);
  G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});
  const paid=state.energy;assert.equal(pulses(act(state,input)).length,0);assert.equal(state.energy,paid);assert.equal(current(state).charges,0);
});

test("Falconer returns physically with the battery it actually has and never recharges at the hunter",()=>{
  const {state,input}=setup("recon-drone","falconer-drone");act(state,input);ticks(state,input,2);
  const remaining=current(state).resource;assert.ok(remaining<1);
  G.stepIslesEquipmentV268(state,{...input,reconCommand:"recall"});ticks(state,input,3);
  assert.equal(current(state).phase,"docked");assert.ok(current(state).resource<=remaining);
  const docked=current(state).resource;ticks(state,input,3);assert.equal(current(state).resource,docked);
  act(state,input);assert.equal(current(state).deploymentSerial,2);assert.ok(current(state).resource<=docked);
});

test("recon launch and point commands obey real geometry, range and reserve before any resource changes",()=>{
  const blocked=setup("recon-drone","falconer-drone"),energy=blocked.state.energy;
  assert.equal(pulses(act(blocked.state,{...blocked.input,clear:()=>false})).length,0);assert.equal(blocked.state.energy,energy);
  const {state,input}=setup("recon-drone","falconer-drone");act(state,input);ticks(state,input,1.5);
  const phase=current(state).phase,goal={...current(state).goal};
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"scout",point:{x:10,y:3,z:300}}});assert.equal(current(state).phase,phase);assert.deepEqual(current(state).goal,goal);
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"scout",point:{x:14,y:3,z:14}},clear:()=>false});assert.notEqual(current(state).phase,"scouting");
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"scout",point:{x:14,y:3,z:14}}});assert.equal(current(state).phase,"scouting");
});

test("a moving scout cannot cross a newly introduced wall or recover remotely through it",()=>{
  const {state,input}=setup("recon-drone","falconer-drone");act(state,input);ticks(state,input,1);
  const prior={x:current(state).x,y:current(state).y,z:current(state).z};
  ticks(state,{...input,actor:{...input.actor,z:30},clear:()=>false},.4);
  assert.equal(current(state).x,prior.x);assert.equal(current(state).z,prior.z);
  G.damageIslesReconV284(state,100);ticks(state,input,2);assert.equal(current(state).phase,"damaged");
  G.stepIslesEquipmentV268(state,{...input,actor:{...input.actor,z:40},reconCommand:"recover"});assert.equal(current(state).phase,"damaged");
  const drone=current(state);G.stepIslesEquipmentV268(state,{...input,actor:{...input.actor,x:drone.x,z:drone.z},reconCommand:"recover",clear:()=>false});assert.equal(current(state).phase,"damaged");
});

test("death cancels assistance and leaves a finite physical scout without observing or refunding costs",()=>{
  const {state,input}=setup("recon-drone","witch-scout-drone-phg");act(state,input);ticks(state,input,1.5);const energy=state.energy;
  const out=G.stepIslesEquipmentV268(state,{...input,health:0,firePressed:true});
  assert.equal(current(state).phase,"landed");assert.equal(current(state).charges,1);assert.equal(state.energy,energy);
  assert.equal(pulses(out).some(pulse=>pulse.action==="pulse"),false);
  const shield=setup("wrist-shield","feral-wrist-shield");act(shield.state,shield.input);G.stepIslesEquipmentV268(shield.state,{...shield.input,health:0});
  assert.equal(shield.state.weaponMechanics.shieldRemainingSeconds,0);
});

test("unknown and mismatched visual identities cannot acquire a Jotun wave or an invented recon model",()=>{
  for(const model of ["unlisted-drone","jotun-shock-gauntlet-phg"]){const {state,input}=setup("recon-drone",model),energy=state.energy;
    const out=act(state,input);assert.equal(out.hits.length,0);assert.equal(pulses(out).length,0);assert.equal(state.energy,energy);}
  const {state,input}=setup("wrist-gauntlet","unlisted-gauntlet");const out=act(state,input);
  assert.equal(out.hits.length,0);assert.equal(pulses(out)[0]?.kind,"targeting");
});

test("support equipment keeps its genuine wristblade melee fallback instead of inventing damaging shield, arm or drone attacks",()=>{
  for(const [weapon,model] of [["wrist-shield","feral-wrist-shield"],["articulated-arm","jungle-articulated-arm"],["recon-drone","falconer-drone"],["wrist-gauntlet","jungle-wrist-gauntlet"]]){
    const {state,input}=setup(weapon,model);input.targets[0].z=11;
    const out=[G.stepIslesEquipmentV268(state,{...input,melee:true}),...ticks(state,input,1)];
    const hits=out.flatMap(step=>step.hits);assert.ok(hits.length>0);assert.ok(hits.every(hit=>hit.weapon==="wristblades"&&hit.contact==="blade"));
    assert.equal(out.flatMap(step=>pulses(step)).length,0);
  }
});

test("patrol validates its complete lateral route and link envelope before accepting the order",()=>{
  const {state,input}=setup("recon-drone","falconer-drone");act(state,input);ticks(state,input,1.5);
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"patrol",point:{x:29.5,y:3,z:10}}});
  assert.notEqual(current(state).phase,"patrolling","a valid centre cannot authorize an out-of-link patrol endpoint");
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"patrol",point:{x:14,y:3,z:14}},clear:(_a,b)=>b.x<14.5});
  assert.notEqual(current(state).phase,"patrolling","a clear centre cannot authorize a leg through a wall");
  G.stepIslesEquipmentV268(state,{...input,reconCommand:{type:"patrol",point:{x:14,y:3,z:14}}});
  assert.equal(current(state).phase,"patrolling");
});

test("overlapping targeting and drone marks never fall back to the hidden actor's current position",()=>{
  const loadout=kit("wrist-gauntlet","recon-drone"),state=G.createIslesEquipmentV268(loadout,{modelIds:{
    "wrist-gauntlet":"jungle-wrist-gauntlet","recon-drone":"witch-scout-drone-phg"}});
  const input={...setup("recon-drone","witch-scout-drone-phg").input,loadout};
  act(state,input);G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});act(state,input);ticks(state,input,2);
  G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});act(state,input);ticks(state,input,.8);
  input.targets[0].z=60;
  for(let i=0;i<Math.ceil(4/dt);i++){
    G.stepIslesEquipmentV268(state,{...input,visible:()=>false});
    if((state.marks.prey??0)>0){const observed=G.islesObservedTargetsV284(state).find(mark=>mark.targetId==="prey");
      assert.ok(observed,"every surviving model mark keeps its observed coordinate");assert.equal(observed.z,14);}
  }
});

test("real thrown, ballistic and technique contacts keep their frozen model and category after selecting another weapon",()=>{
  for(const [weapon,model,contact] of [["polearm","gladiator-trident-phg","throw"],["spear-gun","feral-crossbolt-gun-phg","projectile"]]){
    const {state,input}=setup(weapon,model),out=[act(state,input),G.stepIslesEquipmentV268(state,{...input,switchWeapon:true}),...ticks(state,input,.5)];
    const hits=out.flatMap(step=>step.hits);assert.ok(hits.length>0,model);
    assert.ok(hits.every(hit=>hit.weapon===weapon&&hit.weaponModelId===model&&hit.contact===contact),model);
  }
  const {state,input}=setup("sword","exalted-dual-swords-phg");input.targets[0].z=11;
  const started=G.requestIslesHunterTechniqueV268(state,{actor:{...input.actor,health:100},targets:input.targets,
    clear:input.clear,loadout:input.loadout,snapshot:{version:1,ownerCreatedAt:"v284",shipId:null,hound:null,companions:[],
      loadout:input.loadout,unlockedWeaponIds:["sword","wristblades"]}},"throw");
  assert.equal(started.accepted,true);
  const hits=[G.stepIslesEquipmentV268(state,{...input,switchWeapon:true}),...ticks(state,input,1)].flatMap(step=>step.hits);
  assert.ok(hits.length>0);assert.ok(hits.every(hit=>hit.weaponModelId==="exalted-dual-swords-phg"&&hit.contact==="throw"));
});

test("more than 32 real targeting and recon observations evict their mirrored marks without revealing live hidden positions",()=>{
  const loadout=kit("wrist-gauntlet","recon-drone"),state=G.createIslesEquipmentV268(loadout,{modelIds:{
    "wrist-gauntlet":"jungle-wrist-gauntlet","recon-drone":"witch-scout-drone-phg"}});
  const input={...setup("recon-drone","witch-scout-drone-phg").input,loadout};
  let maximum=0,observedCount=0;
  for(let frame=0;frame<250;frame++){
    const targets=Array.from({length:8},(_,index)=>({id:`seen-${frame}-${index}`,x:10+index*.03,y:0,z:12+index*.1}));
    const out=G.stepIslesEquipmentV268(state,{...input,targets,switchWeapon:frame===1||frame===2,firePressed:[0,1,110,220].includes(frame)});
    observedCount+=pulses(out).reduce((sum,event)=>sum+event.targetIds.length,0);
    const observations=G.islesObservedTargetsV284(state),ids=new Set(observations.map(mark=>mark.targetId));maximum=Math.max(maximum,ids.size);
    for(const id of Object.keys(state.marks))assert.ok(ids.has(id),"an evicted observed position must not leave a generic live-coordinate mark: "+id);
  }
  assert.ok(observedCount>32);assert.equal(maximum,32,"the case reaches and exercises the actual eviction bound");
});
