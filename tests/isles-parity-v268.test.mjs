import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundle = await build({stdin:{contents:`
export * from './app/game/isles/islesEquipmentV268';
export * from './app/game/isles/islesLeapV268';
export * from './app/game/isles/islesMovementV1';
export * from './app/game/isles/islesMapV1';
export * from './app/game/isles/islesVisionV268';
export * from './app/game/isles/islesInputV268';
export * from './app/game/isles/islesHunterLoadoutV268';
export * from './app/game/isles/islesSessionSubjectsV268';
export * from './app/game/isles/islesHunterSupportV268';
export * from './app/game/isles/islesReverseHuntV1';
export * from './app/game/visionMaterials';
export * from './app/game/systems/predatorLeap';
export {resolveWeaponModelAttack,resolveWeaponModelGameplay} from './app/game/systems/weaponModelGameplay';
export * from './app/game/systems/controlBindings';
export * from './app/game/systems/huntAccessibilityV112';
export * from './app/game/data';
export {defaultSave} from './app/game/save';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const G = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const tuning=JSON.parse(await readFile('app/game/data/islesTuningV1.json','utf8'));
const reverseRules=JSON.parse(await readFile('app/game/data/islesReverseHuntV1.json','utf8'));
const reverseMap=G.parseIslesMapV1(JSON.parse(await readFile('app/game/data/islesMapVerdantV1.json','utf8')),2);
const dt=1/60;
const kit=(id='plasma-caster',gear=['netgun','snare'])=>({armorId:'hunter',weaponIds:[id,'wristblades'],gearIds:gear});
const base=(loadout=kit())=>({dt,actor:{x:10,y:0,z:10,facing:0,grounded:true,running:false},loadout,
  targets:[{id:'prey',x:10,y:0,z:16}],clear:()=>true,health:100,maxHealth:200});
const ticks=(state,input,seconds)=>{
  const all=[];
  for(let i=0;i<Math.ceil(seconds/dt);i++)all.push(G.stepIslesEquipmentV268(state,input));
  return all;
};

// Melee with a support item selected invokes the shared wristblades. Its
// separate primary action is covered by the model-aware equipment suite.
const supportIds = new Set(['wrist-gauntlet','wrist-shield','articulated-arm','recon-drone']);
for(const id of supportIds) test(`melee with ${id} uses the native wristblades without activating the support item`,()=>{
  assert.ok(G.WEAPONS.some(weapon=>weapon.id===id));
  const loadout=kit(id),state=G.createIslesEquipmentV268(loadout),input=base(loadout);
  const ammo={...state.ammo},charges={...state.charges};
  input.targets[0].z=11.2;
  const first=G.stepIslesEquipmentV268(state,{...input,melee:true});
  assert.equal(state.melee.profile.weaponId,'wristblades');
  assert.equal(state.stamina,state.maxStamina-state.weapons.wristblades.staminaCost);
  const results=[first,...ticks(state,input,1.5)];
  const hits=results.flatMap(step=>step.hits);
  assert.equal(hits.length,1);
  assert.ok(hits[0].melee&&hits[0].weapon==='wristblades'&&hits[0].targetId==='prey'&&hits[0].amount>0);
  assert.deepEqual(results.flatMap(step=>step.fired),[]);
  assert.deepEqual(results.flatMap(step=>step.events),['slash','hit']);
  assert.equal(state.energy,state.maxEnergy);
  assert.equal(state.cooldowns[id],undefined);
  assert.equal(state.chargeWeapon,null);
  assert.equal(state.weaponMechanics,undefined);
  assert.deepEqual(state.ammo,ammo);
  assert.deepEqual(state.charges,charges);
  assert.deepEqual(state.projectiles,[]);
  assert.deepEqual(state.gadgets,[]);
  assert.deepEqual(state.marks,{});
});

// These support families use the same wristblade fallback as the native hunt.
// A zero projectile speed does not make their primary action a damaging melee hit.
const supportContracts={
  'wrist-gauntlet':{modelId:'jungle-wrist-gauntlet',kind:'targeting'},
  'wrist-shield':{modelId:'feral-wrist-shield',kind:'shield'},
  'articulated-arm':{modelId:'jungle-articulated-arm',kind:'stabilizer'},
  'recon-drone':{modelId:'witch-scout-drone-phg',kind:'recon'},
};
function verifySupportContract(weapon,contract){
  // Preserve the historical family-only adapter and cover an actual worn model.
  for(const options of [{},{modelIds:{[weapon.id]:contract.modelId}}]){
    const loadout=kit(weapon.id),state=G.createIslesEquipmentV268(loadout,options),input=base(loadout);
    input.targets[0].z=11.2;
    const energy=state.energy,stamina=state.stamina,ammo=JSON.stringify(state.ammo);
    const first=G.stepIslesEquipmentV268(state,{...input,melee:true});
    assert.equal(state.stamina,stamina-state.weapons.wristblades.staminaCost,'the accepted fallback pays wristblade stamina');
    const results=[first,...ticks(state,input,1.5)];
    const hits=results.flatMap(result=>result.hits).filter(hit=>hit.targetId==='prey');
    assert.ok(hits.length>0,`${weapon.id} must retain real damaging fallback melee`);
    assert.ok(hits.every(hit=>hit.amount>0&&hit.weapon==='wristblades'&&hit.melee&&hit.contact==='blade'));
    assert.equal(state.energy,energy,'fallback melee must not spend the support activation cost');
    assert.equal(JSON.stringify(state.ammo),ammo,'fallback melee cannot spend or grant ammunition');
    assert.equal(state.cooldowns[weapon.id]??0,0,'fallback melee cannot start the support cooldown');
    assert.equal(results.flatMap(result=>result.activations).length,0);
    assert.equal(results.flatMap(result=>result.fired).length,0);
    assert.equal(state.projectiles.length,0);
    assert.equal(G.islesReconStateV284(state),null);
    assert.deepEqual(G.islesObservedTargetsV284(state),[]);
    assert.deepEqual(G.islesWeaponAssistanceV284(state),{acquisitionMultiplier:1,recoilMultiplier:1,remainingSeconds:0});
    assert.equal(state.weaponMechanics?.shieldRemainingSeconds??0,0);
  }
  const loadout=kit(weapon.id);
  if(weapon.id==='articulated-arm')loadout.weaponIds[1]='plasma-caster';
  const options={modelIds:{[weapon.id]:contract.modelId}},state=G.createIslesEquipmentV268(loadout,options);
  const input={...base(loadout),maskWorn:true,jammed:false,groundHeight:()=>0};
  if(contract.kind==='targeting'){
    input.targets.push({id:'covered',x:10.5,y:0,z:14});
    input.clear=(_from,to)=>to.x===10;
  }
  const native=G.resolveWeaponModelAttack(weapon.id,state.weapons[weapon.id],0,contract.modelId);
  assert.equal(G.resolveWeaponModelGameplay(weapon.id,contract.modelId).mechanism,contract.kind);
  const energy=state.energy,stamina=state.stamina,ammo=JSON.stringify(state.ammo);
  const activation=G.stepIslesEquipmentV268(state,{...input,firePressed:true});
  assert.deepEqual(activation.activations.map(({kind,weapon,modelId,action})=>({kind,weapon,modelId,action})),
    [{kind:contract.kind,weapon:weapon.id,modelId:contract.modelId,action:'activate'}]);
  assert.equal(activation.hits.length,0,'the selected non-offensive support model cannot invent damage');
  // V284 sends a scan notification to the HUD for targeting only. No
  // support action is allowed to create a projectile or an impact here.
  assert.deepEqual(activation.fired,contract.kind==='targeting'?[weapon.id]:[]);
  if(contract.kind==='targeting')assert.deepEqual(activation.events,['scan']);
  assert.equal(state.projectiles.length,0);
  assert.equal(state.energy,energy-native.energyCost,'accepted activation pays the shared native model cost exactly once');
  assert.equal(state.stamina,stamina-native.staminaCost);
  assert.equal(state.cooldowns[weapon.id],native.cooldownSeconds);
  assert.equal(JSON.stringify(state.ammo),ammo);
  if(contract.kind==='shield')assert.equal(state.weaponMechanics.shieldRemainingSeconds,1.4);
  if(contract.kind==='stabilizer')assert.deepEqual(G.islesWeaponAssistanceV284(state),{acquisitionMultiplier:1.4,recoilMultiplier:.5,remainingSeconds:8});
  const paid=state.energy,duplicate=G.stepIslesEquipmentV268(state,{...input,firePressed:true});
  assert.equal(duplicate.activations.length,0);assert.equal(duplicate.hits.length,0);assert.equal(state.energy,paid);
  const frozen=JSON.stringify(state),paused=G.stepIslesEquipmentV268(state,{...input,paused:true,firePressed:true});
  assert.equal(JSON.stringify(state),frozen);assert.equal(paused.activations.length,0);assert.equal(paused.hits.length,0);

  const jammed=G.createIslesEquipmentV268(loadout,options),jamEnergy=jammed.energy,jamStamina=jammed.stamina;
  const rejected=G.stepIslesEquipmentV268(jammed,{...input,firePressed:true,jammed:true});
  assert.equal(rejected.activations.length,0);assert.equal(rejected.hits.length,0);
  assert.equal(jammed.energy,jamEnergy);assert.equal(jammed.stamina,jamStamina);
  assert.equal(jammed.cooldowns[weapon.id]??0,0);assert.equal(jammed.projectiles.length,0);

  if(contract.kind==='shield'){
    const front={actor:input.actor,attacker:{x:10,y:0,z:14}},back={actor:input.actor,attacker:{x:10,y:0,z:8}};
    assert.equal(G.mitigateIslesHitV268(state,100,'back',back),100);
    assert.equal(G.mitigateIslesHitV268(state,100,'unknown'),100);assert.equal(state.energy,paid);
    assert.equal(G.mitigateIslesHitV268(state,100,'front',front),10,'the real frontal hit is reduced by the native guard');
    assert.equal(state.energy,paid-36,'actual absorption pays its native energy cost');
    ticks(state,input,1.5);
    assert.equal(state.weaponMechanics.shieldRemainingSeconds,0);
    assert.equal(G.mitigateIslesHitV268(state,100,'after-expiry',front),100);
  }else if(contract.kind==='stabilizer'){
    G.stepIslesEquipmentV268(state,{...input,switchWeapon:true});
    assert.equal(input.loadout.weaponIds[state.selected],'plasma-caster');
    assert.equal(G.islesWeaponAssistanceV284(state).acquisitionMultiplier,1.4);
    assert.equal(G.islesWeaponAssistanceV284(state).recoilMultiplier,.5);
    ticks(state,input,8.1);
    assert.deepEqual(G.islesWeaponAssistanceV284(state),{acquisitionMultiplier:1,recoilMultiplier:1,remainingSeconds:0});
    const withoutCannon=kit(weapon.id),missing=G.createIslesEquipmentV268(withoutCannon,options),reserve=missing.energy;
    const denied=G.stepIslesEquipmentV268(missing,{...input,loadout:withoutCannon,firePressed:true});
    assert.equal(denied.activations.length,0);assert.equal(denied.hits.length,0);assert.equal(missing.energy,reserve);
    assert.equal(G.islesWeaponAssistanceV284(missing).remainingSeconds,0);
  }else if(contract.kind==='targeting'){
    const observed=G.islesObservedTargetsV284(state);
    assert.deepEqual(observed.map(mark=>mark.targetId),['prey']);assert.equal(observed[0].modelId,contract.modelId);
    assert.equal(observed[0].z,16);assert.ok(state.marks.prey>0);assert.equal(state.marks.covered,undefined);
    input.targets[0].z=50;ticks(state,{...input,clear:()=>false},.2);
    assert.equal(G.islesObservedTargetsV284(state)[0].z,16,'the mark retains the observed position after cover');
    ticks(state,input,4.1);assert.deepEqual(G.islesObservedTargetsV284(state),[]);assert.equal(state.marks.prey,undefined);
    const unmasked=G.createIslesEquipmentV268(loadout,options),reserve=unmasked.energy;
    const denied=G.stepIslesEquipmentV268(unmasked,{...input,maskWorn:false,firePressed:true});
    assert.equal(denied.activations.length,0);assert.equal(denied.hits.length,0);assert.equal(unmasked.energy,reserve);
    assert.deepEqual(G.islesObservedTargetsV284(unmasked),[]);
  }else if(contract.kind==='recon'){
    const launched=G.islesReconStateV284(state);assert.ok(launched);assert.equal(launched.modelId,contract.modelId);
    assert.equal(launched.charges,1);assert.equal(launched.deploymentSerial,1);
    const flight=ticks(state,input,2),drone=G.islesReconStateV284(state);
    assert.ok(Math.hypot(drone.x-launched.x,drone.y-launched.y,drone.z-launched.z)>0,'the scout really moves');
    assert.ok(flight.some(result=>result.activations.some(event=>event.kind==='recon'&&event.action==='pulse')));
    assert.deepEqual(G.islesObservedTargetsV284(state).map(mark=>mark.targetId),['prey']);
    assert.ok(drone.resource<launched.resource);assert.equal(flight.flatMap(result=>result.hits).length,0);
    assert.equal(state.projectiles.length,0);
    ticks(state,input,6);assert.equal(state.cooldowns[weapon.id],0);
    const reserve=state.energy,again=G.stepIslesEquipmentV268(state,{...input,firePressed:true});
    assert.equal(again.activations.filter(event=>event.action==='activate').length,0);assert.equal(again.hits.length,0);assert.equal(state.energy,reserve);
    assert.equal(G.islesReconStateV284(state).charges,1);assert.equal(G.islesReconStateV284(state).deploymentSerial,1);
    G.stepIslesEquipmentV268(state,{...input,reconCommand:'recall'});
    assert.equal(G.islesReconStateV284(state).phase,'spent');assert.equal(G.islesReconStateV284(state).charges,1);
    const anonymous=G.createIslesEquipmentV268(loadout),anonymousEnergy=anonymous.energy;
    const denied=G.stepIslesEquipmentV268(anonymous,{...input,firePressed:true});
    assert.equal(denied.activations.length,0);assert.equal(denied.hits.length,0);assert.equal(anonymous.energy,anonymousEnergy);
    assert.equal(G.islesReconStateV284(anonymous),null,'a family id alone cannot invent a prepared scout model');
  }
}

// The contract above is completed by the ordinary fallback checks below: these
// selections keep the ordinary wristblade melee (see data.ts roles and the
// independently specified weapon-model gameplay contract).
const supportMeleeFallback=new Set(Object.keys(supportContracts));
for(const weapon of G.WEAPONS) test(`equipped ${weapon.id} reaches a real target with its shared weapon identity`,()=>{
  if(supportContracts[weapon.id])verifySupportContract(weapon,supportContracts[weapon.id]);
  const loadout=kit(weapon.id),state=G.createIslesEquipmentV268(loadout),input=base(loadout);
  const supportMelee=supportMeleeFallback.has(weapon.id),expectedWeapon=supportMelee?'wristblades':weapon.id;
  const initialEnergy=state.energy,initialStamina=state.stamina,initialAmmo={...state.ammo},initialLoadout=structuredClone(loadout);
  const results=[];
  if(weapon.projectileSpeedPx<=0){
    input.targets[0].z=11.2;
    results.push(G.stepIslesEquipmentV268(state,{...input,melee:true}));
    if(supportMelee)assert.ok(state.stamina<initialStamina,'ordinary wristblade melee consumes stamina');
    results.push(...ticks(state,input,1.5));
  }else{
    results.push(G.stepIslesEquipmentV268(state,{...input,firePressed:true,fireHeld:true}));
    results.push(...ticks(state,{...input,fireHeld:true},.75));
    results.push(G.stepIslesEquipmentV268(state,input));
    results.push(...ticks(state,input,2));
  }
  const hits=results.flatMap(r=>r.hits).filter(h=>h.targetId==='prey');
  assert.ok(hits.length>0,`${weapon.id} must damage through the real runtime adapter`);
  assert.ok(hits.every(h=>h.amount>0&&h.weapon===expectedWeapon));
  if(supportMelee){
    assert.ok(hits.every(h=>h.melee),'a support selection produces ordinary melee hits');
    assert.equal(state.energy,initialEnergy,'ordinary melee cannot spend the selected support activation energy');
    assert.deepEqual(state.ammo,initialAmmo,'ordinary melee cannot consume support ammunition');
    assert.deepEqual(results.flatMap(r=>r.fired),[],'ordinary melee cannot launch the selected support');
    assert.equal(state.projectiles.length,0);
    assert.deepEqual(loadout,initialLoadout,'fallback does not replace the equipped support');
    assert.equal(state.selected,0,'fallback does not change the selected slot');
  }else if(weapon.energyCost>0)assert.ok(state.energy<state.maxEnergy,'energy is consumed');
  if(weapon.ammo!==null)assert.ok(results.some(r=>r.fired.includes(weapon.id)),'a finite-ammo projectile was launched');
});

test('pause freezes charges, projectiles, defenses, heat, resources and medicomp time',()=>{
  const input=base(),state=G.createIslesEquipmentV268(input.loadout);
  G.stepIslesEquipmentV268(state,{...input,firePressed:true,fireHeld:true});
  const before=JSON.stringify(state);
  for(let i=0;i<120;i++)G.stepIslesEquipmentV268(state,{...input,paused:true,fireHeld:true,heal:true,parry:true});
  assert.equal(JSON.stringify(state),before);
  G.suspendIslesEquipmentV268(state);
  assert.equal(state.chargeWeapon,null,'resume does not release a queued charged shot');
  assert.equal(G.stepIslesEquipmentV268(state,input).fired.length,0);
});

test('melee hit boxes reject a target behind the hunter, cover, and duplicate damage within one swing',()=>{
  const input=base(kit('wristblades')),state=G.createIslesEquipmentV268(input.loadout);
  input.targets=[{id:'front',x:10,y:0,z:11.2},{id:'back',x:10,y:0,z:8.8},{id:'covered',x:10.4,y:0,z:11}];
  input.clear=(_a,b)=>b.x===10;
  const all=[G.stepIslesEquipmentV268(state,{...input,melee:true}),...ticks(state,input,1)];
  assert.deepEqual(all.flatMap(r=>r.hits).map(h=>h.targetId),['front']);
});

test('projectiles stop at actual cover and cannot hit a target behind it',()=>{
  const input=base(kit('rifle')),state=G.createIslesEquipmentV268(input.loadout);
  input.clear=(_a,b)=>b.z<13;
  const all=[G.stepIslesEquipmentV268(state,{...input,firePressed:true}),...ticks(state,input,1)];
  assert.equal(all.flatMap(r=>r.hits).length,0);
  assert.equal(state.projectiles.length,0);
  assert.equal(state.ammo.rifle,G.WEAPON_BY_ID.rifle.ammo-1);
});

test('smart disc uses bounded steering and returns ammunition to the hunter once recalled',()=>{
  const input=base(kit('smart-disc')),state=G.createIslesEquipmentV268(input.loadout);input.targets=[];
  const initial=state.ammo['smart-disc'];
  G.stepIslesEquipmentV268(state,{...input,firePressed:true,fireHeld:true});
  ticks(state,{...input,actor:{...input.actor,facing:Math.PI/2},fireHeld:true},.25);
  assert.ok(state.projectiles[0].vx>0&&state.projectiles[0].vz>0,'steering turns gradually');
  G.stepIslesEquipmentV268(state,{...input,firePressed:true});
  ticks(state,input,2);
  assert.equal(state.projectiles.length,0);
  assert.equal(state.ammo['smart-disc'],initial);
});

test('recoverable combistick is picked up once and enables its melee again',()=>{
  const input=base(kit('combistick')),state=G.createIslesEquipmentV268(input.loadout);input.targets=[];
  G.stepIslesEquipmentV268(state,{...input,firePressed:true});
  ticks(state,input,3);
  const dropped=state.projectiles.find(p=>p.dropped);assert.ok(dropped);
  const before=state.ammo.combistick;
  G.stepIslesEquipmentV268(state,{...input,actor:{...input.actor,x:dropped.x,z:dropped.z}});
  assert.equal(state.ammo.combistick,before+1);
  G.stepIslesEquipmentV268(state,{...input,actor:{...input.actor,x:dropped.x,z:dropped.z}});
  assert.equal(state.ammo.combistick,before+1);
});

test('medicomp channels, consumes one charge on completion and cancels on walking or damage',()=>{
  const input=base(),state=G.createIslesEquipmentV268(input.loadout),initial=state.medicomps;
  G.stepIslesEquipmentV268(state,{...input,heal:true});
  ticks(state,input,.5);assert.ok(state.healRemaining>0);
  G.stepIslesEquipmentV268(state,{...input,moving:true});assert.equal(state.healRemaining,0);assert.equal(state.medicomps,initial);
  G.stepIslesEquipmentV268(state,{...input,heal:true});G.mitigateIslesHitV268(state,8);assert.equal(state.healRemaining,0);
  G.stepIslesEquipmentV268(state,{...input,heal:true});
  const healed=ticks(state,input,2.1).reduce((sum,result)=>sum+result.healed,0);
  assert.equal(healed,90);assert.equal(state.medicomps,initial-1);
});

test('parry is consumed by one real hit; dodge has a finite invulnerability window',()=>{
  const input=base(),parry=G.createIslesEquipmentV268(input.loadout);
  G.stepIslesEquipmentV268(parry,{...input,parry:true});
  assert.equal(G.mitigateIslesHitV268(parry,100,'one'),15);
  assert.equal(G.mitigateIslesHitV268(parry,100,'two'),100);
  const dodge=G.createIslesEquipmentV268(input.loadout);
  G.stepIslesEquipmentV268(dodge,{...input,dodge:true});
  ticks(dodge,input,.07);assert.equal(G.mitigateIslesHitV268(dodge,100),0);
  ticks(dodge,input,1);assert.equal(G.mitigateIslesHitV268(dodge,100),100);
});

test('plasma overheat gates further energy shots and cools during simulation only',()=>{
  const input=base(kit('wrist-cannon')),state=G.createIslesEquipmentV268(input.loadout);input.targets=[];
  state.heat=99;state.energy=1000;
  assert.equal(G.stepIslesEquipmentV268(state,{...input,firePressed:true}).fired.length,1);
  assert.equal(state.overheated,true);
  ticks(state,input,1);state.energy=1000;
  assert.equal(G.stepIslesEquipmentV268(state,{...input,firePressed:true}).fired.length,0);
  ticks(state,input,12);assert.equal(state.overheated,false);
  assert.equal(G.stepIslesEquipmentV268(state,{...input,firePressed:true}).fired.length,1);
});

test('netgun and snare cause real restraint; sensor and decoy persist at deployed world positions',()=>{
  const input=base(),state=G.createIslesEquipmentV268(input.loadout);
  const net=G.stepIslesEquipmentV268(state,{...input,gear:0});
  assert.ok(net.hits[0].restrain>0);assert.equal(net.hits[0].amount,0);
  G.stepIslesEquipmentV268(state,{...input,gear:1});
  const trap=G.stepIslesEquipmentV268(state,{...input,targets:[{id:'near',x:10,y:0,z:10.5}]});
  assert.equal(trap.hits[0].weapon,'snare');
  const support=base(kit('wristblades',['motion-sensor','audio-decoy'])),tools=G.createIslesEquipmentV268(support.loadout);
  G.stepIslesEquipmentV268(tools,{...support,gear:0});
  G.stepIslesEquipmentV268(tools,{...support,gear:1});
  assert.ok(tools.marks.prey>0);assert.equal(tools.gadgets[1].gear,'audio-decoy');assert.equal(tools.gadgets[1].x,10);
  const count=tools.charges['audio-decoy'];
  G.stepIslesEquipmentV268(tools,{...support,gear:1,rangedLocked:true});assert.equal(tools.charges['audio-decoy'],count,'duel does not consume forbidden gear');
});

test('the scene consumes an empty cloak reserve on the next movement tick',()=>{
  const map=flatMap(),actor=G.createIslesActorV1(map,40,40,tuning.cloak);
  actor.cloaked=true;actor.cloakEnergy=0;
  const next=G.stepIslesActorV1(actor,G.NO_MOVE_INPUT_V1,map,tuning.movement,tuning.cloak,dt);
  assert.equal(next.actor.cloaked,false);
  assert.equal(next.actor.cloakEnergy,0);
  assert.ok(next.events.includes('cloak-off'));
});

function flatMap(obstacle=false){
  const rows=Array.from({length:64},(_,z)=>Array.from({length:64},(_,x)=>obstacle&&z===22&&x>10&&x<40?'#':'.').join(''));
  return G.parseIslesMapV1({id:'parity-test',name:'Flat',seed:268,legend:{'.':{kind:'sand',height:0},'#':{kind:'wall',height:12}},rows,markers:{}},2);
}
test('charged leap preview agrees with real movement and plants the landing without residual glide',()=>{
  const map=flatMap(),actor=G.createIslesActorV1(map,40,40,tuning.cloak),preview=G.previewIslesLeapV268(actor,map,tuning.movement,1);
  assert.ok(preview.valid);assert.ok(preview.landing.z>actor.z+18);
  let actual=G.stepIslesActorV1(actor,{...G.NO_MOVE_INPUT_V1,leap:{speed:preview.speed,up:preview.up}},map,tuning.movement,tuning.cloak,dt).actor;
  assert.equal(actual.grounded,false);
  for(let i=0;i<150&&!actual.grounded;i++)actual=G.stepIslesActorV1(actual,G.NO_MOVE_INPUT_V1,map,tuning.movement,tuning.cloak,dt).actor;
  assert.equal(actual.grounded,true);assert.ok(Math.abs(actual.z-preview.landing.z)<.65);
  assert.equal(actual.vx,0);assert.equal(actual.vz,0);assert.equal(actual.leapFlight,undefined);
});

test('leap requires a clear dry landing inside the map and cannot charge during healing',()=>{
  const map=flatMap(true),actor=G.createIslesActorV1(map,40,40,tuning.cloak);
  assert.equal(G.previewIslesLeapV268(actor,map,tuning.movement,1).valid,false);
  assert.equal(G.previewIslesLeapV268({...actor,swimming:true},map,tuning.movement,1).valid,false);
  assert.equal(G.previewIslesLeapV268({...actor,z:125},map,tuning.movement,1).valid,false);
  const result=G.stepPredatorLeap(G.freshPredatorLeapState(),{deltaSeconds:dt,pressed:true,held:true,grounded:true,climbing:false,stamina:100,actionLocked:true});
  assert.equal(result.launch,false);assert.equal(result.state.phase,'idle');assert.equal(result.staminaCost,0);
});

test('spectral signatures preserve cold vegetation, warm living bodies and warm wounded humans',()=>{
  const tree=G.getVisionResponse('thermal',G.islesTileVisionSignatureV268('tree'),.9);
  const human=G.getVisionResponse('thermal',G.islesEntityVisionSignatureV268({kind:'human',downed:true,alive:true,deadFor:100}),.5);
  const corpse=G.getVisionResponse('thermal',G.islesEntityVisionSignatureV268({kind:'human',downed:true,deadFor:100}),.5);
  assert.ok(tree[2]>tree[0]*2,'a bright tree remains cold blue');
  assert.ok(human[0]>human[2]*2,'an injured human remains warm');
  assert.ok(corpse[2]>corpse[0]*2,'a corpse cools by time, independently of posture or paint');
  const lava=G.visionSignal(G.islesTileVisionSignatureV268('lava'));assert.ok(lava.heat>.95);
  const decor=G.visionSignal(G.islesEntityVisionSignatureV268({kind:'decor'}));assert.ok(decor.heat<.2);
  const vehicle=G.visionSignal(G.islesEntityVisionSignatureV268({kind:'vehicle',moving:true}));assert.ok(vehicle.electrical>.5);
  assert.equal(G.islesVisionPaletteV268({material:'yautja'}).length,6);
  assert.equal(G.islesTerrainVisionColorsV268('water').length,3);
});

test('shared save appearance and loadout are copied without changing campaign storage or ownership',()=>{
  const campaign=G.defaultSave(),before=JSON.stringify(campaign),snapshot=G.islesHunterLoadoutV268(campaign);
  snapshot.appearance.bodyMorphId='feral';snapshot.loadout.weaponIds[0]='rifle';snapshot.settings.masterVolume=0;
  assert.equal(JSON.stringify(campaign),before);
  assert.notEqual(snapshot.appearance,campaign.hunterAppearance);
});

test('real inventory upgrades carry through to armor, weapon damage, ammunition and gadget cooldowns',()=>{
  const campaign=G.defaultSave();campaign.loadout=kit('rifle',['netgun','snare']);
  campaign.inventory.weaponUpgrades.rifle=2;campaign.inventory.armorUpgrades.hunter=2;campaign.inventory.gearUpgrades.netgun=2;
  const snapshot=G.islesHunterLoadoutV268(campaign),plain=G.createIslesEquipmentV268(campaign.loadout);
  const upgraded=G.createIslesEquipmentV268(snapshot.loadout,{upgrades:snapshot.upgrades,difficultyId:snapshot.settings.difficultyId});
  assert.ok(upgraded.maxStamina>plain.maxStamina);assert.ok(upgraded.armor.maxHealth>plain.armor.maxHealth);
  assert.ok(upgraded.weapons.rifle.damage>plain.weapons.rifle.damage);assert.equal(upgraded.ammo.rifle,plain.ammo.rifle+2);
  assert.equal(upgraded.charges.netgun,plain.charges.netgun+2);
  const input=base(snapshot.loadout);G.stepIslesEquipmentV268(upgraded,{...input,gear:0});
  const charges=upgraded.charges.netgun;
  G.stepIslesEquipmentV268(upgraded,{...input,gear:0});assert.equal(upgraded.charges.netgun,charges,'cooldown prevents a second deployment');
  ticks(upgraded,input,upgraded.gearStats.netgun.cooldownSeconds);
  G.stepIslesEquipmentV268(upgraded,{...input,gear:0});assert.equal(upgraded.charges.netgun,charges-1);
  assert.equal(campaign.inventory.weaponUpgrades.rifle,2,'using the kit never spends an upgrade');
});

test('an absent or foreign ship sidecar never grants a companion habitat',()=>{
  const save=G.defaultSave();let writes=0;
  const storage={getItem:()=>JSON.stringify({version:1,ownerSaveCreatedAt:'someone-else',unlockedShipIds:['scout'],selectedShipId:'scout'}),setItem:()=>writes++};
  assert.equal(G.islesSelectedShipV268(save,null),undefined);
  assert.equal(G.islesSelectedShipV268(save,storage),undefined);assert.equal(writes,0);
});

test('controller uses saved button swaps; disconnected controllers and tiny drift cannot move or fire',()=>{
  const pad={axes:[.1,-.8],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
  pad.buttons[2]={pressed:true,value:1};pad.buttons[12]={pressed:true,value:1};
  const codes=G.islesGamepadCodesV268(pad);assert.ok(codes.has('KeyE'));assert.ok(codes.has('KeyB'));assert.ok(codes.has('KeyW'));assert.ok(!codes.has('KeyD'));
  const settings=G.rebindHuntGamepadV112(G.DEFAULT_HUNT_ACCESSIBILITY_V112,'weapon',2);
  assert.ok(G.islesGamepadCodesV268(pad,settings).has('KeyF'));assert.ok(!G.islesGamepadCodesV268(pad,settings).has('KeyE'));
  assert.equal(G.islesGamepadCodesV268(null).size,0);
});

test('explicit keyboard remapping replaces the Isles action and clears the old shortcut',()=>{
  const bindings={...G.DEFAULT_CONTROL_BINDINGS,'hunt.leap':['KeyZ']};
  assert.deepEqual(G.islesKeyboardCodesV268('KeyZ',bindings),['KeyB']);
  assert.deepEqual(G.islesKeyboardCodesV268('KeyB',bindings),[]);
  assert.deepEqual(G.islesKeyboardCodesV268('KeyR',bindings),['KeyR']);
});

test('real reverse hunt reducer still records surrender faults and rejects ranged duel hits',()=>{
  const make=()=>G.createReverseHuntV1(reverseMap,reverseRules,{movement:tuning.movement,cloak:tuning.cloak},268);
  const state=make(),human=state.humans[0];human.armed=false;human.disarmedFor=20;human.surrendered=true;
  G.applyReverseWeaponHitV268(state,reverseRules,{targetId:human.id,amount:20,weapon:'rifle',melee:false,restrain:0,pull:0});
  assert.equal(state.outcome.kind,'faute');
  const duel=make(),opponent=duel.humans[0],before=opponent.health;
  duel.yautja.duel.phase='active';duel.yautja.duel.humanId=opponent.id;
  assert.equal(G.applyReverseWeaponHitV268(duel,reverseRules,{targetId:opponent.id,amount:50,weapon:'plasma-caster',melee:false,restrain:0,pull:0}),false);
  assert.equal(opponent.health,before);
});


test('aiming at an elevated observed target changes the real projectile trajectory',()=>{
  const input=base(kit('rifle'));input.targets[0].y=4;
  const aimed=G.createIslesEquipmentV268(input.loadout);
  const results=[G.stepIslesEquipmentV268(aimed,{...input,firePressed:true,aimPoint:{...input.targets[0],y:5}}),...ticks(aimed,input,1)];
  assert.ok(results.flatMap(r=>r.hits).some(hit=>hit.targetId==='prey'));
  const level=G.createIslesEquipmentV268(input.loadout);
  const misses=[G.stepIslesEquipmentV268(level,{...input,firePressed:true}),...ticks(level,input,1)];
  assert.equal(misses.flatMap(r=>r.hits).length,0);
});

test('a parried real attacker enables one wristblade riposte and expired opportunities do not persist',()=>{
  const input=base(kit('wristblades'));input.targets[0].z=11.2;
  const equipment=G.createIslesEquipmentV268(input.loadout);
  G.stepIslesEquipmentV268(equipment,{...input,parry:true});
  assert.equal(G.mitigateIslesHitV268(equipment,20,'prey'),3);
  G.stepIslesEquipmentV268(equipment,{...input,melee:true});
  assert.equal(equipment.melee.actionKind,'riposte');
  assert.equal(equipment.melee.riposte,null);
  assert.ok(ticks(equipment,input,1).flatMap(r=>r.hits).length>0);
  const expired=G.createIslesEquipmentV268(input.loadout);G.stepIslesEquipmentV268(expired,{...input,parry:true});
  G.mitigateIslesHitV268(expired,20,'prey');ticks(expired,input,2);
  G.stepIslesEquipmentV268(expired,{...input,melee:true});assert.notEqual(expired.melee.actionKind,'riposte');
});

test('advanced techniques retain native projection impulses, execution damage and an aerial rebound',()=>{
  const save=G.defaultSave();save.loadout=kit('wristblades');
  const snapshot=G.createIslesHunterSupportSnapshotV268(save),input=base(save.loadout);input.targets[0].z=11.2;
  for(const kind of ['throw','execution','aerial']){
    const equipment=G.createIslesEquipmentV268(save.loadout),target={...input.targets[0],health:kind==='execution'?250:100,maxHealth:2000};
    const actor={...input.actor,health:100,grounded:kind!=='aerial'};
    assert.equal(G.requestIslesHunterTechniqueV268(equipment,{snapshot,loadout:save.loadout,actor,targets:[target],clear:()=>true},kind).accepted,true);
    const results=ticks(equipment,{...input,actor,targets:[target]},1),hits=results.flatMap(r=>r.hits);
    assert.equal(hits.length,1);
    if(kind==='throw'){assert.ok(hits[0].knockback>10);assert.ok(hits[0].verticalKnockback>0);assert.ok(hits[0].hitStun>.5);}
    if(kind==='execution')assert.ok(hits[0].amount>=target.health);
    if(kind==='aerial')assert.ok(results.some(r=>r.bounce===285/40));
  }
});

test('the same emport modifiers change both the leap preview and real landing',()=>{
  const map=flatMap(),actor=G.createIslesActorV1(map,20,20,tuning.cloak),m=tuning.movement;
  const burden={movementMultiplier:.68,jumpMultiplier:.84},plain=G.previewIslesLeapV268(actor,map,m,1),loaded=G.previewIslesLeapV268(actor,map,m,1,undefined,burden);
  assert.ok(loaded.valid);assert.ok(loaded.landing.z<plain.landing.z);
  let moved=G.stepIslesActorV1(actor,{moveX:0,moveZ:0,run:false,jump:false,cloak:false,leap:{speed:loaded.speed,up:loaded.up}},map,m,tuning.cloak,dt).actor;
  for(let i=0;i<240&&!moved.grounded;i++)moved=G.stepIslesActorV1(moved,{moveX:0,moveZ:0,run:false,jump:false,cloak:false},map,m,tuning.cloak,dt).actor;
  assert.ok(Math.hypot(moved.x-loaded.landing.x,moved.z-loaded.landing.z)<.65);
});

test('subject bridge preserves living downed humans and stops exposing a truly removed corpse',()=>{
  const match=G.createReverseHuntV1(reverseMap,reverseRules,{movement:tuning.movement,cloak:tuning.cloak},268);
  const person=match.humans[0];person.status='downed';person.health=0;
  const input={map:reverseMap,match,reverseRules,freeRules:{}};
  const down=G.collectIslesSubjectsV268(input).find(subject=>subject.id===person.id);
  assert.equal(down.defeated,false);assert.equal(down.dead,false);
  person.status='dead';assert.equal(G.collectIslesSubjectsV268(input).find(subject=>subject.id===person.id).defeated,true);
  person.fieldErasedV268=true;assert.equal(G.collectIslesSubjectsV268(input).some(subject=>subject.id===person.id),false);
  assert.ok(match.humans.includes(person),'removing a body must not change the match scoreboard roster');
});
