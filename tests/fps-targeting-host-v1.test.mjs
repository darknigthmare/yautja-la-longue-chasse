import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {runInNewContext} from "node:vm";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesFpsPlasmaTargetingV1';
  export * from './app/game/isles/islesFpsControlsV1';
  export * from './app/game/isles/islesFirstPersonV1';
  export * from './app/game/isles/islesEquipmentV268';
  export {stepHuntPlasmaLock} from './app/game/systems/huntPlasmaTargeting';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
let nativeRuntimePromise;
function nativeRuntime(){return nativeRuntimePromise??=(async()=>{
  const url=new URL("../app/game/HuntCanvas.tsx",import.meta.url),source=await readFile(url,"utf8");
  const bundled=await build({stdin:{contents:`${source}\nexport {makeGameState,stepGame,updateAimState,playerWeapon,nativeHuntFpsFrameV1,createEmptyHunterAssetBank,selectWeaponSlot,huntFirstPersonAimV1,activateGearSlot,VIEW_WIDTH,VIEW_HEIGHT};
    export {defaultSave} from './save'; export {MISSION_BY_ID,GEAR_BY_ID} from './data';
    export {projectHuntFirstPersonRectV1,projectHuntFirstPersonV1} from './fps/huntFirstPersonV1';
    export {resolveFpsHandsLayoutV1,projectFpsHandsPointV1} from './fps/fpsHandsV1';`,
    resolveDir:fileURLToPath(new URL("../app/game/",import.meta.url)),sourcefile:fileURLToPath(url),loader:"tsx"},
    bundle:true,write:false,platform:"node",format:"cjs",jsx:"automatic",loader:{".module.css":"empty"},
    external:["react","react/jsx-runtime","react-dom"],logLevel:"silent"});
  const nativeModule={exports:{}};
  runInNewContext(bundled.outputFiles[0].text,{module:nativeModule,exports:nativeModule.exports,require:createRequire(import.meta.url),console,
    document:{hasFocus:()=>true,visibilityState:"visible",createElement:()=>({width:0,height:0,getContext:()=>null})},navigator:{getGamepads:()=>[]}});
  return nativeModule.exports;
})();}
function nativeFixture(r,modelId=null,gearIds){
  const save=r.defaultSave("2026-12-10T12:00:00.000Z"),mission=r.MISSION_BY_ID["jungle-vey"];
  if(modelId)save.appearance.producedArsenalSelections={"plasma-caster":modelId};
  if(gearIds)save.loadout.gearIds=gearIds;
  const state=r.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,save.exploration);
  const enemy=structuredClone(state.enemies[0]);assert.ok(enemy);
  state.boss.active=false;state.paused=false;state.phase="tracking";
  state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
  Object.assign(state.player,{x:420,y:state.world.floorY-state.player.height,velocityX:0,velocityY:0,grounded:true,climbing:false,facing:1});
  const target={...enemy,id:"visible-front",x:1040,y:state.player.y-150,width:48,height:114,active:true,alive:true,health:1000,maxHealth:1000};
  state.enemies=[target];
  r.selectWeaponSlot(state,save.loadout,save.loadout.weaponIds.indexOf("plasma-caster"),save.appearance);
  const input={pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),previousGamepadButtons:[],activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
  const assets=r.createEmptyHunterAssetBank();
  const frame=(width,height,presentation)=>r.nativeHuntFpsFrameV1(new Proxy({canvas:{width,height}},{get:(target,key)=>key in target?target[key]:()=>{}}),
    state,mission,save.loadout,save.appearance,assets,presentation,false,1);
  const aim=()=>r.updateAimState(state,input,save.loadout,dt,save.inventory,save.appearance);
  const step=()=>r.stepGame(state,mission,save.loadout,save.inventory,save.appearance,"hunter",input,dt,()=>{});
  return{save,mission,state,target,input,frame,aim,step,assets};
}
function pointNative(r,f,width,height,mode){
  const initial=f.frame(width,height,{mode,pointer:null}),actor=initial.actors.find(a=>a.id===f.target.id);
  assert.ok(actor&&!actor.occluded);
  const rect=r.projectHuntFirstPersonRectV1(initial.camera,actor);assert.ok(rect);
  const pointer={x:(rect.x+rect.width*.5)/width*r.VIEW_WIDTH,y:(rect.y+rect.height*.35)/height*r.VIEW_HEIGHT};
  const presentation={mode,pointer};
  f.input.pointerScreen=pointer;f.input.firstPersonFixedV1=mode==="fixed";
  const pointed=f.frame(width,height,presentation);
  f.input.firstPersonAimV1=r.huntFirstPersonAimV1(pointed.camera,pointed.aim,pointed.actors.filter(a=>a.hostile));
  return presentation;
}
function assertNativeTargeting(r,frame,phase){
  const pose=frame.hud.targetingPose;
  assert.ok(pose,"the real native host must publish its shared targeting pose");
  assert.equal(pose.phase,phase);
  assert.equal(frame.hands.targetingPose.phase,phase);
  const layout=r.resolveFpsHandsLayoutV1(frame.hands,frame.camera.width,frame.camera.height);
  const expected=phase==="off"?frame.hands.aim??frame.hands.vanishingPoint:pose.aimNormalized;
  assert.ok(expected);
  assert.ok(Math.hypot(layout.aimScreenNormalized.x-expected.x,layout.aimScreenNormalized.y-expected.y)<1e-8);
  if(phase==="off"){
    assert.equal(pose.points.length,0);assert.equal(pose.triangle,null);
  }else{
    assert.equal(pose.points.length,3);
    assert.equal(pose.progress,frame.hud.plasmaLock.progress);
    assert.equal(pose.triangle?.length??0,phase==="locked"?3:0);
    assert.ok(Math.hypot(pose.aimPixels.x/frame.camera.width-expected.x,pose.aimPixels.y/frame.camera.height-expected.y)<1e-8);
  }
  const caster=layout.items.find(item=>item.boreCalibrationId);
  assert.ok(caster?.boreRear&&caster.muzzle,"a genuinely calibrated native caster must be in the actual frame");
  const rear=r.projectFpsHandsPointV1(caster.boreRear,layout.camera),muzzle=r.projectFpsHandsPointV1(caster.muzzle,layout.camera);
  assert.ok(rear&&muzzle);
  const target={x:expected.x*frame.camera.width,y:expected.y*frame.camera.height},dx=muzzle.x-rear.x,dy=muzzle.y-rear.y;
  assert.ok(Math.abs((target.x-rear.x)*dy-(target.y-rear.y)*dx)/Math.hypot(dx,dy)<.01,
    "the visible tube axis, not the mounting-pivot diagonal, must reach the host's actual aim centre");
  assert.ok((target.x-muzzle.x)*dx+(target.y-muzzle.y)*dy>0,"the aim centre must be beyond the mouth");
  const pivot=caster.sourcePoint(caster.visual.pivot.x,caster.visual.pivot.y);
  assert.ok(Math.hypot(pivot.x-caster.origin.x,pivot.y-caster.origin.y,pivot.z-caster.origin.z)<1e-10,
    "aiming the tube cannot detach its native mounting pivot");
}
const dt=1/60;
function rayFixture(view={yaw:0,pitch:0,fovDegrees:82,eyeHeight:1.9}){
  const feet={x:3,y:2,z:5},ray=m.islesFirstPersonRayV1(feet,view);
  const at=d=>({x:ray.origin.x+ray.direction.x*d,y:ray.origin.y+ray.direction.y*d,z:ray.origin.z+ray.direction.z*d});
  const center=at(8),target={id:"visible",...center,y:center.y-1,radius:.55};
  const nearer={id:"nearer-off-ray",x:feet.x+2,y:feet.y,z:feet.z+2,radius:.55};
  const rear={id:"rear",...at(-2),y:at(-2).y-1,radius:.55};
  const targets=[nearer,rear,target],clear=()=>true;
  const aim=m.aimIslesFpsV1(feet,view,targets,clear);
  assert.equal(aim.targetId,target.id,"the candidate must come from the real FPS ray");
  return {feet,view,ray,target,targets,aim,input:{enabled:true,origin:ray.origin,aimPoint:aim.point,targetId:aim.targetId,targets,maximumRange:20,deltaSeconds:dt,clear}};
}
function acquire(input,ticks=24){let lock=null;for(let i=0;i<ticks;i++)lock=m.stepIslesFpsPlasmaLockV1(lock,input);return lock;}

test("the Isles FPS ray acquires only its real visible body with the unchanged native acquisition clock",()=>{
  for(const view of [{yaw:0,pitch:0,fovDegrees:82,eyeHeight:1.9},{yaw:.7,pitch:.25,fovDegrees:42,eyeHeight:1.6}]){
    const f=rayFixture(view);
    let lock=null,native=null;
    for(let i=0;i<24;i++){
      lock=m.stepIslesFpsPlasmaLockV1(lock,f.input);
      native=m.stepHuntPlasmaLock(native,{origin:{x:0,y:0},aimPoint:{x:8*40,y:0},maximumRange:20*40,deltaSeconds:dt,
        targets:[{id:f.target.id,x:8*40-22,y:-44*.42,width:44,height:44,active:true,alive:true}],isBlocked:()=>false});
      assert.equal(lock?.targetId,f.target.id);
      assert.equal(lock?.progress,native?.progress,"the adapter must not introduce its own lock timer");
      assert.deepEqual(lock.point,{x:f.target.x,y:f.target.y+1,z:f.target.z});
    }
    assert.equal(lock.progress,1);
    const paused=m.stepIslesFpsPlasmaLockV1(lock,{...f.input,deltaSeconds:0});
    assert.deepEqual(paused,lock);
  }
});

test("Isles targeting resets on actual ray loss, range, body state, disabled optics or a true 3D obstruction",()=>{
  const f=rayFixture({yaw:.6,pitch:.35,fovDegrees:82,eyeHeight:1.9}),lock=acquire(f.input);
  assert.equal(lock.progress,1);
  for(const change of [{enabled:false},{targetId:null},{targetId:"missing"},{maximumRange:7.9},
    {targets:f.targets.map(t=>t.id===f.target.id?{...t,dead:true}:t)},
    {targets:f.targets.map(t=>t.id===f.target.id?{...t,active:false}:t)},
    {aimPoint:f.ray.origin},{origin:{x:NaN,y:0,z:0}},{clear:()=>false}]){
    assert.equal(m.stepIslesFpsPlasmaLockV1(lock,{...f.input,...change}),null);
  }
  let actualEndpoints;
  assert.equal(acquire({...f.input,clear:(from,to)=>{actualEndpoints={from,to};return true;}}).progress,1);
  assert.ok(Math.hypot(actualEndpoints.from.x-f.ray.origin.x,actualEndpoints.from.y-f.ray.origin.y,actualEndpoints.from.z-f.ray.origin.z)<1e-8);
  assert.ok(Math.hypot(actualEndpoints.to.x-f.target.x,actualEndpoints.to.y-f.target.y-1,actualEndpoints.to.z-f.target.z)<1e-8,
    "LOS must use the real oblique 3D eye/body endpoints, not flattened height or map coordinates");
  const reacquired=m.stepIslesFpsPlasmaLockV1(null,f.input);
  assert.ok(reacquired.progress>0&&reacquired.progress<1);
});

function gearFixture(gearIds=["netgun","snare"]){
  const loadout={armorId:"hunter",weaponIds:["combistick","plasma-caster"],gearIds};
  const state=m.createIslesEquipmentV268(loadout);
  const target={id:"aimed",x:2,y:0,z:5},nearer={id:"nearest",x:0,y:0,z:2};
  const input={dt,actor:{x:0,y:0,z:0,facing:0,grounded:true},loadout,targets:[nearer,target],clear:()=>true,health:100,maxHealth:100};
  return {state,loadout,target,nearer,input,step:extra=>m.stepIslesEquipmentV268(state,{...input,...extra})};
}

test("manual FPS netgun uses its supplied ray body while the original gear path retains nearest facing selection",()=>{
  const classic=gearFixture(),classicCharges=classic.state.charges.netgun;
  const legacy=classic.step({gear:0});
  assert.equal(legacy.hits.find(h=>h.weapon==="netgun")?.targetId,classic.nearer.id);
  assert.equal(classic.state.charges.netgun,classicCharges-1);
  assert.deepEqual(legacy.acceptedGear,["netgun"]);
  const fps=gearFixture(),charges=fps.state.charges.netgun;
  const shot=fps.step({gear:0,manualGearAim:{point:{...fps.target,y:1},targetId:fps.target.id}});
  assert.equal(shot.hits.find(h=>h.weapon==="netgun")?.targetId,fps.target.id);
  assert.equal(fps.state.restraints[fps.nearer.id],undefined);
  assert.equal(fps.state.charges.netgun,charges-1);
  assert.deepEqual(shot.acceptedGear,["netgun"]);
  assert.equal(Object.hasOwn(fps.state,"acceptedGear"),false,"the receipt must remain a one-step result");
  assert.equal(fps.step({gear:0}).acceptedGear,undefined,"a cooldown refusal cannot replay the POV gesture");
});

test("manual netgun never falls back to another body on a missed, blocked, dead or out-of-range ray receipt",()=>{
  for(const mode of ["miss","blocked","dead","range","rear","off-axis"]){
    const f=gearFixture();
    if(mode==="dead")f.target.dead=true;
    if(mode==="range")f.target.z=40;
    if(mode==="rear")f.target.z=-5;
    if(mode==="off-axis"){f.target.x=8;f.target.z=1;}
    const out=f.step({gear:0,clear:()=>mode!=="blocked",manualGearAim:{
      point:mode==="off-axis"||mode==="rear"?{x:0,y:1,z:5}:{...f.target,y:1},targetId:mode==="miss"?null:f.target.id}});
    assert.equal(out.hits.filter(h=>h.weapon==="netgun").length,0,mode);
    assert.equal(f.state.restraints[f.nearer.id],undefined,mode);
    assert.deepEqual(out.acceptedGear,["netgun"],"a paid miss remains a real native use");
  }
});

test("Wolf tools can enter the Isles loadout but refuse unsupported chemistry without spending charges",()=>{
  const legacy=gearFixture();
  assert.deepEqual(Object.keys(legacy.state.gearStats),["netgun","snare","motion-sensor","audio-decoy"],"legacy state retains exactly its original four gear profiles");
  const f=gearFixture(["wolf-trace-syringe","wolf-cleaner"]);
  assert.deepEqual(Object.keys(f.state.gearStats),["netgun","snare","motion-sensor","audio-decoy",...f.loadout.gearIds]);
  for(const gear of [0,1]){
    const charges={...f.state.charges},gadgets=JSON.stringify(f.state.gadgets);
    const out=f.step({gear});
    assert.deepEqual(f.state.charges,charges);
    assert.equal(JSON.stringify(f.state.gadgets),gadgets);
    assert.equal(f.state.gearCooldowns[f.loadout.gearIds[gear]],undefined);
    assert.equal(out.acceptedGear,undefined);
    assert.equal(out.hits.length,0);
    assert.match(f.state.message,/pas encore disponible dans les Îles.*Charge conservée/);
  }
});

test("the actual Hunt host shares its native acquisition and firing centre with HUD and the visible caster bore",async()=>{
  const r=await nativeRuntime();
  for(const modelId of [null,"jungle-plasmacaster","city-plasma-caster"])
    for(const [width,height] of [[1280,720],[390,650],[780,1300]])for(const mode of ["mobile","fixed"]){
      const f=nativeFixture(r,modelId),presentation=pointNative(r,f,width,height,mode);
      f.input.keyboardHeld.add("aim");f.aim();
      assert.ok(f.state.plasmaLock?.progress>0&&f.state.plasmaLock.progress<1);
      const acquiring=f.frame(width,height,presentation);
      assertNativeTargeting(r,acquiring,"acquiring");
      const manualFire=r.projectHuntFirstPersonV1(acquiring.camera,f.state.player.aimPoint);
      assert.ok(manualFire);
      assert.ok(Math.hypot(acquiring.hud.targetingPose.aimPixels.x-manualFire.x,acquiring.hud.targetingPose.aimPixels.y-manualFire.y)<1e-8,
        "acquisition cannot redirect the displayed bore before native commitment");
      for(let i=1;i<30;i++)f.aim();
      assert.equal(f.state.plasmaLock.progress,1);
      const before=JSON.stringify(f.state),locked=f.frame(width,height,presentation);
      assert.equal(JSON.stringify(f.state),before,"the composed native presentation remains read-only");
      assertNativeTargeting(r,locked,"locked");
      const committed=r.projectHuntFirstPersonV1(locked.camera,f.state.player.aimPoint);
      assert.ok(Math.hypot(locked.hud.targetingPose.aimPixels.x-committed.x,locked.hud.targetingPose.aimPixels.y-committed.y)<1e-8);
      const gear=f.frame(width,height,{...presentation,gearSlot:0}),slot=f.state.arsenal.slots[0];
      assert.equal(gear.hands.activeItem.kind,"gear");assert.equal(gear.hands.activeItem.id,slot.gearId);
      assert.equal(gear.hud.weaponName,r.GEAR_BY_ID[slot.gearId].name);assert.equal(gear.hud.ammo,slot.charges);
      assert.equal(gear.hud.plasmaLock,null,"a held gear cannot display the plasma weapon's retained lock");
      const manualGear=r.projectHuntFirstPersonV1(gear.camera,f.input.firstPersonAimV1);
      assert.ok(Math.hypot(gear.hands.aim.x*width-manualGear.x,gear.hands.aim.y*height-manualGear.y)<1e-8,
        "holding gear must restore the gear's real manual endpoint instead of the plasma commitment");
      const sequence=f.state.nextProjectileId,energy=f.state.player.energy,point={...f.state.player.aimPoint};
      r.playerWeapon(f.state,f.mission,f.save.loadout,f.save.inventory,f.save.appearance);
      const shot=f.state.projectiles.find(p=>p.id===sequence&&!p.hostile);assert.ok(shot);
      assert.ok(f.state.player.energy<energy);
      const miss=Math.abs((point.x-shot.x)*shot.velocityY-(point.y-shot.y)*shot.velocityX)/Math.hypot(shot.velocityX,shot.velocityY);
      assert.ok(miss<shot.radius*.25,"the actual native shot must still follow the shared committed point");
      f.state.energyWeaponsLocked=true;f.aim();
      assert.equal(f.state.plasmaLock,null);
      assertNativeTargeting(r,f.frame(width,height,presentation),"off");
      f.state.player.maskOn=false;f.aim();
      const bare=f.frame(width,height,{...presentation,zoom:4});
      assert.equal(bare.hud.worn,false);assert.equal(bare.hud.zoom,1);
      assertNativeTargeting(r,bare,"off");
    }
});

test("native manual shots keep their real bore direction while the laser and acquisition remain off",async()=>{
  const r=await nativeRuntime();
  for(const [width,height]of[[1280,720],[390,650],[780,1300]])for(const mode of["mobile","fixed"]){
    const f=nativeFixture(r),presentation=pointNative(r,f,width,height,mode);f.aim();
    assert.equal(f.state.player.aiming,false);assert.equal(f.state.plasmaLock,null);
    const frame=f.frame(width,height,presentation);assert.equal(frame.hud.laser.active,false);
    assertNativeTargeting(r,frame,"off");
    const point=r.projectHuntFirstPersonV1(frame.camera,f.input.firstPersonAimV1);assert.ok(point);
    assert.ok(Math.hypot(frame.hands.aim.x*width-point.x,frame.hands.aim.y*height-point.y)<1e-8);
    const sequence=f.state.nextProjectileId,energy=f.state.player.energy;
    r.playerWeapon(f.state,f.mission,f.save.loadout,f.save.inventory,f.save.appearance);
    const shot=f.state.projectiles.find(p=>p.id===sequence&&!p.hostile);assert.ok(shot);
    assert.ok(f.state.player.energy<energy);assert.equal(f.state.plasmaLock,null);
  }
});

test("native gear uses the real manual net ray and advances its successful gesture only on simulation time",async()=>{
  const r=await nativeRuntime(),f=nativeFixture(r,null,["netgun","snare"]);
  f.target.x=720;f.target.y=f.state.player.y-70;
  const presentation={...pointNative(r,f,390,650,"fixed"),gearSlot:0};f.aim();
  const before=f.frame(390,650,presentation),charges=f.state.arsenal.slots[0].charges,sequence=f.state.nextProjectileId;
  assert.equal(before.hands.attack,0);
  r.activateGearSlot(f.state,0,f.input.firstPersonAimV1);
  assert.equal(f.state.arsenal.slots[0].charges,charges-1);
  const net=f.state.projectiles.find(p=>p.id===sequence&&p.netCaptureV275);assert.ok(net);
  const point=f.input.firstPersonAimV1;
  assert.ok(Math.abs((point.x-net.x)*net.velocityY-(point.y-net.y)*net.velocityX)/Math.hypot(net.velocityX,net.velocityY)<1e-8,
    "a manual FPS net cannot use the classic default or a nearest-target override");
  const started=f.frame(390,650,presentation);assert.ok(started.hands.attack>0);
  assert.equal(started.hands.activeItem.kind,"gear");assert.equal(started.hands.activeItem.id,"netgun");
  assert.equal(started.hud.weaponName,r.GEAR_BY_ID.netgun.name);assert.equal(started.hud.ammo,charges-1);
  const elapsed=f.state.elapsed;f.state.paused=true;
  for(let i=0;i<20;i++)f.step();
  r.activateGearSlot(f.state,0,point);
  assert.equal(f.state.elapsed,elapsed);assert.equal(f.state.arsenal.slots[0].charges,charges-1);
  assert.equal(f.frame(390,650,presentation).hands.attack,started.hands.attack,"pause must freeze a real accepted gesture");
  f.state.paused=false;for(let i=0;i<12;i++)f.step();
  assert.ok(f.state.elapsed>elapsed);
  const progressing=f.frame(390,650,presentation);assert.ok(progressing.hands.attack>started.hands.attack);
  const nextId=f.state.nextProjectileId;r.activateGearSlot(f.state,0,point);
  assert.equal(f.state.nextProjectileId,nextId);assert.equal(f.state.arsenal.slots[0].charges,charges-1);
  assert.equal(f.frame(390,650,presentation).hands.attack,progressing.hands.attack,"a cooldown refusal cannot restart the gesture");
  for(let i=0;i<45;i++)f.step();
  assert.equal(f.frame(390,650,presentation).hands.attack,0,"the accepted gesture must return to rest");
});

test("the actual native primary action uses held FPS gear while the classic primary keeps its weapon",async()=>{
  const r=await nativeRuntime();
  for(const mode of["mobile","fixed"]){
    const f=nativeFixture(r,null,["netgun","snare"]);f.target.x=720;f.target.y=f.state.player.y-70;
    const presentation={...pointNative(r,f,390,650,mode),gearSlot:0};
    f.input.keyboardHeld.add("aim");for(let i=0;i<30;i++)f.aim();
    assert.equal(f.state.plasmaLock?.progress,1,"the real weapon must first acquire its own lock");
    assert.ok(f.state.player.weaponChargeSeconds>0);
    const energy=f.state.player.energy,charges=f.state.arsenal.slots[0].charges;
    f.input.firstPersonGearV1=0;f.input.pressed.add("weapon");f.step();
    assert.equal(f.state.arsenal.slots[0].charges,charges-1,`${mode}: primary must use the gear genuinely held in FPS`);
    assert.equal(f.state.player.energy,energy,`${mode}: primary must not also fire the holstered plasma caster`);
    assert.ok(f.state.projectiles.some(p=>p.netCaptureV275));
    assert.equal(f.state.projectiles.filter(p=>p.weaponId==="plasma-caster").length,0);
    const hands=f.frame(390,650,presentation).hands;
    assert.equal(hands.activeItem.kind,"gear");assert.equal(hands.activeItem.id,"netgun");assert.ok(hands.attack>0);
    assert.equal(f.state.plasmaLock,null,"held gear must cancel the underlying plasma acquisition as well as its HUD");
    assert.equal(f.state.player.weaponChargeSeconds,0,"held gear must not charge the holstered weapon");
    f.input.firstPersonGearV1=undefined;
    pointNative(r,f,390,650,mode);f.aim();
    assert.ok(f.state.plasmaLock?.progress>0&&f.state.plasmaLock.progress<1,"returning to the weapon must genuinely reacquire from zero");
  }
  const classic=nativeFixture(r,null,["netgun","snare"]),energy=classic.state.player.energy,charges=classic.state.arsenal.slots[0].charges;
  classic.input.pressed.add("weapon");classic.step();
  assert.equal(classic.state.arsenal.slots[0].charges,charges);
  assert.ok(classic.state.player.energy<energy);
  assert.ok(classic.state.projectiles.some(p=>p.weaponId==="plasma-caster"));
  assert.equal(classic.state.projectiles.some(p=>p.netCaptureV275),false);
});

test("the native FPS scene draws all nine roster sheets from the actor bank and keeps the foot anchor",async()=>{
  const r=await nativeRuntime();
  const sheets=JSON.parse(await readFile("app/game/data/fpsEnemyFacingV1.json","utf8"));
  const pivots=JSON.parse(await readFile("app/game/data/fpsEnemyPivotsV1.json","utf8"));
  const f=nativeFixture(r);
  Object.assign(f.target,{boss:false,scanned:false,telegraph:0,velocityX:0,hitFlash:0,hitStunSeconds:0,pendingAttackId:null});
  const calls=[];
  const ctx={globalAlpha:1,save(){},restore(){},translate(...xy){calls.push(xy);},drawImage(...args){calls.push(args);}};
  for(const sheet of sheets){
    const image={complete:true,naturalWidth:sheet.width,naturalHeight:sheet.height};
    f.assets.fpsEnemyViewsV1={[sheet.src]:image};
    f.target.authoredRosterIdV1=sheet.id;
    for(const [facing,index,mode] of [[-1,0,"fixed"],[1,6,"mobile"]]){
      f.target.facing=facing;
      const frame=f.frame(960,600,{mode,pointer:null});
      const actor=frame.actors.find(a=>a.id===f.target.id);
      assert.ok(actor&&!actor.occluded);
      calls.length=0;
      actor.paint(ctx,actor.side);
      const cell=sheet.frames[index];
      assert.deepEqual(calls[0],[f.target.x+f.target.width/2,f.target.y+f.target.height]);
      assert.equal(calls[1][0],image);
      assert.deepEqual(calls[1].slice(1,5),[cell.x,cell.y,cell.width,cell.height]);
      const [x,y,w,h]=calls[1].slice(5),[chest,ground]=pivots[sheet.id][index];
      assert.ok(Math.abs(x+chest*w/cell.width)<1e-6,"the chest stays on the native aim ray");
      assert.ok(Math.abs(y+ground*h/cell.height)<1e-6,"the measured sole stays on the native foot anchor");
      assert.equal(calls.length,2);
    }
  }
});

test("visible followers share one projected body with picking and lock, without moving native contacts",async()=>{
  const r=await nativeRuntime();
  for(const mode of ["fixed","mobile"])for(const [width,height] of [[640,480],[390,844]]){
    const f=nativeFixture(r);
    const front={...f.target,id:"nearest",x:880},third={...f.target,id:"third",x:1100};
    f.state.enemies=[third,front,f.target];
    const before=JSON.stringify(f.state);
    const presentation=pointNative(r,f,width,height,mode);
    const frame=f.frame(width,height,presentation),actors=frame.actors.filter(a=>a.hostile);
    assert.equal(JSON.stringify(f.state),before);
    const picked=actors.find(a=>a.id===f.target.id);
    assert.ok(picked.side<0);
    assert.ok(actors.find(a=>a.id==="third").side>0);
    assert.equal(actors.find(a=>a.id==="nearest").side,undefined);
    assert.equal(f.input.firstPersonAimV1.x,f.target.x+f.target.width/2);
    f.input.keyboardHeld.add("aim");
    for(let i=0;i<30;i++)f.aim();
    assert.equal(f.state.plasmaLock?.targetId,picked.id);
    assert.equal(f.state.plasmaLock.progress,1);
    const locked=f.frame(width,height,presentation);
    assertNativeTargeting(r,locked,"locked");
    const lock=r.projectHuntFirstPersonV1(locked.camera,f.state.plasmaLock.point,picked.side);
    assert.ok(Math.abs(locked.hud.targetingPose.aimPixels.x-lock.x)<1e-6);
    front.active=false;third.alive=false;
    const solo=f.frame(width,height,presentation);
    assert.equal(solo.actors.find(a=>a.id===f.target.id).side,undefined);
  }
});

test("Oni animates only an accepted gesture and keeps the simulated contact out of both FPS overlays",async()=>{
  const r=await nativeRuntime(),f=nativeFixture(r),modelId="oni-chain-whip-phg";
  f.save.loadout.weaponIds[1]="whip";f.save.appearance.producedArsenalSelections={whip:modelId};
  f.state.player.activeWeaponSlot=1;
  const frame=mode=>f.frame(960,600,{mode,pointer:null});
  const fire=()=>r.playerWeapon(f.state,f.mission,f.save.loadout,f.save.inventory,f.save.appearance);
  assert.equal(frame("mobile").hands.attack,0);
  fire();
  const contact=f.state.projectiles.find(p=>p.weaponModelId===modelId);
  assert.ok(contact);
  f.state.elapsed+=.25;
  f.state.projectiles.push({...contact,hostile:true},{...contact,spentPickup:true});
  for(const mode of ["fixed","mobile"]){
    const view=frame(mode);
    assert.equal(view.hands.attack,.5);
    assert.equal(view.projectiles.length,2);
    assert.equal(f.state.projectiles.length,3);
  }
  fire(); // Cooldown is still active, no second release.
  assert.equal(frame("mobile").hands.attack,.5);
  f.state.elapsed+=.25;
  assert.equal(frame("fixed").hands.attack,0);
});
