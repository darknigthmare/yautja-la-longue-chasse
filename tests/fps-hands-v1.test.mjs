import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/fps/fpsHandsV1.ts'; export * from './app/game/fps/fpsHandAssetsV1.ts'; export * from './app/game/fps/fpsGripProfilesV1.ts'; export {FPS_GRIP_HAND_ART_V1} from './app/game/fps/fpsGripHandArtRegistrationsV1.ts'; export * from './app/game/fps/fpsTargetingPresentationV1.ts'; export * from './app/game/fps/fpsBoreCalibrationV1.ts'; export {PRODUCED_ARSENAL,PRODUCED_ARSENAL_ASSETS} from './app/game/producedArsenal.ts'; export {MODULAR_WEAPON_KITS,modularWeaponKit} from './app/game/modularWeapons.ts';`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",target:"es2022",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const appearance={bodyMorphId:"classic",armorStyleId:"classic",presetId:"jungle-hunter"};
const frame=(weaponId="wristblades",modelId=null)=>({appearance,weaponId,modelId,seconds:0,attack:0,charge:0,bladeExtension:1});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function recorder(w=1280,h=720){
  const draws=[],requests=[],transforms=[],g={addColorStop(){}};
  const ctx=new Proxy({canvas:{width:w,height:h},globalAlpha:1,drawImage(image,...args){draws.push({src:image.src,args});},transform(...args){transforms.push(args);},createLinearGradient(){return g;},createRadialGradient(){return g;}},{get:(target,key)=>key in target?target[key]:()=>{}});
  const sizes=new Map(m.PRODUCED_ARSENAL_ASSETS.map(a=>[a.src,[a.width,a.height]]));
  for(const kit of m.MODULAR_WEAPON_KITS)for(const p of kit.parts)sizes.set(p.src,[p.sourceRect.width,p.sourceRect.height]);
  for(const family of ["classic","avp","feral"])for(const side of ["left","right"])for(const pose of ["grip","open","fist","pinch"]){const a=m.fpsHandArtV1(family,side,pose);if(a)sizes.set(a.src,[a.width,a.height]);}
  for(const family of ["classic","avp","feral"])for(const side of ["left","right"])for(const role of m.FPS_GRIP_ROLES_V1){const a=m.fpsGripHandArtV1(family,side,role);if(a)sizes.set(a.src,[a.width,a.height]);}
  for(const a of m.FPS_GRIP_HAND_ART_V1)sizes.set(a.src,[a.width,a.height]);
  const imageFor=src=>{requests.push(src);const [width,height]=sizes.get(src)??[256,384];return {src,complete:true,naturalWidth:width,naturalHeight:height};};
  return {ctx,draws,requests,transforms,imageFor};
}
test("native ports share the exact grip mapping and shoulder/wrist mounts stay independent of held-hand poses",()=>{
  for(const weapon of ["wristblades","combistick","plasma-caster","smart-disc","yautja-bow"]){
    const f=frame(weapon),before=JSON.stringify(f);
    for(const [w,h] of [[1280,720],[390,844]]){
      const rig=m.resolveFpsHandsLayoutV1(f,w,h);assert.ok(rig.items.length);
      for(const model of rig.items){assert.ok(dist(model.sourcePoint(model.visual.pivot.x,model.visual.pivot.y),model.origin)<1e-10);if(model.mount==="wrist-blades")assert.ok(dist(model.origin,rig.right.wrist)<1e-10);if(model.mount==="shoulder-cannon"){assert.ok(model.origin.x<0,"the default caster remains on the left shoulder");assert.ok(dist(model.origin,rig.right.grip)>.2);}}
      if(weapon==="combistick")assert.ok(rig.left.grip.z>rig.right.grip.z,"support is farther along the same spear, not a second floating weapon");
    }
    assert.equal(JSON.stringify(f),before);
  }
});
test("closed model IDs cannot import a different weapon family, URL or ability",()=>{
  const unrelated=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="energy-rifle"),f=frame("wristblades",unrelated.id),before=JSON.stringify(f);
  assert.ok(m.resolveFpsHandsLayoutV1(f,1280,720).items.every(i=>i.visual.id!==unrelated.defaultAssetId));
  for(const bad of ["https://example.org/private.png","../../secret","nonexistent"]){const paths=m.fpsHandsAssetPathsV1({...f,modelId:bad});assert.ok(paths.every(p=>p.startsWith("/game/")||p.startsWith("/assets/")));assert.ok(!paths.some(p=>p.includes(bad)));}
  assert.equal(JSON.stringify(f),before);
});
test("shoulder cannon source identities remain native while their bodies stay offscreen by the supplied FPS reference",()=>{
  for(const modelId of [null,"jungle-plasmacaster","city-plasma-caster"])for(const [w,h] of [[1280,720],[390,608],[390,844]]){
    const f={...frame("plasma-caster",modelId),aim:{x:.72,y:.39}},before=JSON.stringify(f),rig=m.resolveFpsHandsLayoutV1(f,w,h),record=recorder(w,h);
    assert.ok(rig.items.length);
    for(const model of rig.items){
      assert.equal(model.mount,"shoulder-cannon");assert.equal(model.presentation,"offscreen-native-mount");
      assert.equal(model.offscreenByReference,true);assert.equal(model.sourceStudyDrawable,false);
      assert.equal(model.povArtId,null);assert.equal(model.requiresNewPovArt,undefined,"the current reference does not require a fictitious visible rear cannon art");
      assert.ok(model.visual.id&&model.sourceVisualId===model.visual.id,"offscreen presentation may not borrow another cannon identity");
    }
    m.drawFpsHandsV1(record.ctx,f,record.imageFor);
    const equipmentPaths=new Set(rig.items.flatMap(model=>[model.visual.src,...(m.modularWeaponKit(model.visual.id)?.parts.map(part=>part.src)??[])]));
    assert.ok(!record.draws.some(draw=>equipmentPaths.has(draw.src)),"a side-facing barrel cannot reappear in front of the player");
    assert.ok(!m.fpsHandsAssetPathsV1(f).some(path=>equipmentPaths.has(path)),"hidden shoulder masters do not need foreground preloading");
    assert.equal(JSON.stringify(f),before,"the presentation must not grant equipment or alter the native owner");
  }
});
test("measured tube lines reach the exact shared aim or native vanishing point without moving/scaling hands",()=>{
  // Independent image-review fixtures: do not derive the oracle from the
  // returned calibration (a housing diagonal would otherwise test itself).
  const measured={"legacy-caster":[[60,82],[234,138]],"jungle-plasmacaster-barrel":[[935,410],[184,510]],"city-plasma-caster":[[200,520],[1478,510]],"wolf-plasma-caster-avpr":[[414,224],[1225,237]],"scar-plasma-caster-avp":[[250,280],[1430,292]],"celtic-plasma-caster-avp":[[540,445],[1387,433]],"chopper-plasma-caster-avp":[[565,292],[1316,292]],"user-series03-red-open-face-statue-weapon-1":[[50,36],[125,35]],"user-ref03-crimson-horned-mask-weapon-2":[[170,30],[5,32]],"user-ref12-crowned-cyber-hunter-weapon-3":[[330,51],[11,51]],"user-ref17-axe-cannon-statue-weapon-1":[[119,132],[28,160]],"user-ref19-blooded-weapon-1":[[89,25],[16,37]],"user-series02-engraved-spikes-weapon-1":[[89,23],[13,31]],"user-series02-bone-blue-weapon-1":[[93,26],[16,54]],"user-series03-black-panther-horned-leader-weapon-2":[[102,25],[15,51]],"user-series03-cyber-jawmask-weapon-1":[[95,50],[17,82]],"user-series03-grey-red-chain-weapon-1":[[79,30],[15,23]],"user-series03-bone-crown-lineart-weapon-3":[[61,24],[16,31]],"user-series03-bone-crown-lineart-weapon-4":[[19,24],[67,31]],"user-series03-dino-tomic-green-weapon-1":[[32,52],[127,19]],"user-series03-bronze-engraved-equipment-weapon-3":[[190,36],[108,33]]};
  for(const modelId of Object.keys(measured).map(id=>id==="legacy-caster"?null:id==="jungle-plasmacaster-barrel"?"jungle-plasmacaster":id))for(const [w,h] of [[1280,720],[390,844]]){
    let hands,unit;
    for(const vp of [{x:.5,y:.44},{x:.5,y:.5}])for(const aim of [undefined,{x:.35,y:.27,depth:4},{x:.75,y:.66,depth:25},{x:1.2,y:-.1,depth:80}]){
      const f={...frame("plasma-caster",modelId),vanishingPoint:vp,...(aim?{aim}:{})},r=m.resolveFpsHandsLayoutV1(f,w,h),i=r.items[0];
      assert.ok(i.boreCalibrationId&&i.boreRear&&i.muzzle,"only actually inspected source views receive measured bore diagnostics");
      const fixture=measured[i.visual.id],actualRear=i.sourcePoint(...fixture[0]),actualMuzzle=i.sourcePoint(...fixture[1]);
      assert.ok(dist(actualRear,i.boreRear)<1e-10&&dist(actualMuzzle,i.muzzle)<1e-10,"diagnostics must represent the inspected tube points, not relabel the housing as a bore");
      // The line identity also applies when an extreme offscreen aim clips a
      // rear cap. Actual visible pixels are tested separately above.
      const project=p=>({x:w*.5+p.x*r.camera.focal/p.z,y:h*.53-p.y*r.camera.focal/p.z});
      const a=project(actualRear),b=project(actualMuzzle),target={x:r.aimScreenNormalized.x*w,y:r.aimScreenNormalized.y*h},dx=b.x-a.x,dy=b.y-a.y;
      assert.ok(Math.abs((target.x-a.x)*dy-(target.y-a.y)*dx)/Math.hypot(dx,dy)<1e-6,"the actual rear-to-mouth ray must reach the shared screen point, not just the housing diagonal");
      assert.ok((actualMuzzle.x-actualRear.x)*(r.aimPoint3D.x-actualMuzzle.x)+(actualMuzzle.y-actualRear.y)*(r.aimPoint3D.y-actualMuzzle.y)+(actualMuzzle.z-actualRear.z)*(r.aimPoint3D.z-actualMuzzle.z)>0,"the tube points toward the target rather than backward along its line");
      assert.ok(dist(i.sourcePoint(i.visual.pivot.x,i.visual.pivot.y),i.origin)<1e-10,"mounting pivot remains anatomically fixed");
      const current=dist(i.sourcePoint(i.visual.pivot.x+10,i.visual.pivot.y),i.origin)/10;
      if(unit===undefined)unit=current;else assert.ok(Math.abs(unit-current)<1e-10,"aiming cannot enlarge the native source unit");
      if(!hands)hands={left:r.left,right:r.right};else assert.deepEqual({left:r.left,right:r.right},hands,"retargeting/zoom may not magnify or move the free hands");
    }
  }
});
test("the inspected low-resolution caster uses its actual right opening without rewriting native metadata",()=>{
  const modelId="user-series03-red-open-face-statue-weapon-1",before=JSON.stringify(m.PRODUCED_ARSENAL_ASSETS.find(v=>v.id===modelId));
  const r=m.resolveFpsHandsLayoutV1(frame("plasma-caster",modelId),1280,720),i=r.items[0];
  assert.ok(i.visual.muzzle.x<20,"the source fixture retains the old opposite-side metadata, so this is not a self-confirming registration test");
  assert.ok(dist(i.muzzle,i.sourcePoint(125,35))<1e-10&&dist(i.muzzle,i.sourcePoint(i.visual.muzzle.x,i.visual.muzzle.y))>.05,"the correction must use the inspected opening, not inherit the opposite cap");
  assert.equal(JSON.stringify(m.PRODUCED_ARSENAL_ASSETS.find(v=>v.id===modelId)),before);
  const uninspected=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="plasma-caster"&&!m.fpsBoreCalibrationV1(e.defaultAssetId));
  assert.ok(uninspected);const other=m.resolveFpsHandsLayoutV1(frame("plasma-caster",uninspected.id),1280,720).items[0];
  assert.equal(other.boreCalibrationId,null);assert.equal(other.boreRear,null,"an uninspected source may not silently acquire a measured bore claim");
});
test("acquisition animation never becomes an independent cannon target and a disabled laser preserves actual manual aim",()=>{
  const w=1280,h=720,reticle={x:850,y:460},locked={x:490,y:220};
  for(const progress of [0,.45,1])for(const seconds of [.1,2.4,8]){
    const firePoint=progress===1?locked:reticle,pose=m.resolveFpsTargetingPresentationV1({width:w,height:h,seconds,reticle,firePoint,worn:true,laserActive:true,plasmaLock:{point:locked,progress}});
    const r=m.resolveFpsHandsLayoutV1({...frame("plasma-caster"),seconds,targetingPose:pose,aim:{x:.1,y:.1},vanishingPoint:{x:.5,y:.44}},w,h);
    assert.deepEqual(r.aimScreenNormalized,pose.aimNormalized,"the cannon consumes exactly the authoritative HUD/firing centre");
    assert.equal(r.aimScreenNormalized.x,firePoint.x/w,"acquiring may not pre-aim at an uncommitted lock");
  }
  const off=m.resolveFpsTargetingPresentationV1({width:w,height:h,seconds:0,reticle,worn:false,laserActive:true});
  assert.deepEqual(m.resolveFpsHandsLayoutV1({...frame("plasma-caster"),targetingPose:off,aim:{x:.1,y:.1},vanishingPoint:{x:.5,y:.44}},w,h).aimScreenNormalized,{x:.1,y:.1},"turning off a targeting display cannot move the real shot");
  assert.deepEqual(m.resolveFpsHandsLayoutV1({...frame("plasma-caster"),targetingPose:off,aim:{x:1.2,y:-.1},vanishingPoint:{x:.5,y:.44}},w,h).aimScreenNormalized,{x:1.2,y:-.1},"a real offscreen aim must not be silently clamped to the viewport edge");
  assert.deepEqual(m.resolveFpsHandsLayoutV1({...frame("plasma-caster"),targetingPose:off,vanishingPoint:{x:.5,y:.44}},w,h).aimScreenNormalized,{x:.5,y:.44},"without an actual aim the cannon returns to the native vanishing point");
});
test("active native gear uses its own hand-held source and every available state is requested from the closed resolver",()=>{
  const roles={netgun:"launcher-grip","motion-sensor":"palm-device","audio-decoy":"palm-device",snare:"palm-device","wolf-trace-syringe":"syringe-pinch","wolf-cleaner":"canister-grip"};
  for(const id of ["netgun","motion-sensor","audio-decoy","snare","wolf-trace-syringe","wolf-cleaner"]){
    const f={...frame("plasma-caster"),activeItem:{kind:"gear",id}},r=m.resolveFpsHandsLayoutV1(f,1280,720),record=recorder();
    assert.ok(r.items.length,id);assert.equal(r.right.requestedRole,roles[id]);
    const contact=r.gripProfile.sourceContacts.primary;
    for(const i of r.items){assert.equal(i.mount,"hand-grip");if(contact&&i.sourceVisualId===contact.visualId)assert.ok(dist(i.sourcePoint(contact.x,contact.y),r.right.grip)<1e-10,"actively held gear must meet its actual handle contact, not the passive hip mount");}
    m.drawFpsHandsV1(record.ctx,f,record.imageFor);const paths=new Set(m.fpsHandsAssetPathsV1(f));assert.ok(r.items.every(i=>paths.has(i.visual.src)));assert.ok(!paths.has("/game/assets/v2/actors/yautja/hunter/equipment/plasma-caster.webp"),"active gear does not silently retain the carried weapon picture");
  }
});
test("different physical gun handles do not inherit one family-wide two-hand fist pose",()=>{
  for(const id of ["wolf-plasma-pistol-avpr","anubis-eye-of-ra-phg","handheld-plasma-caster-phg"]){
    const entry=m.PRODUCED_ARSENAL.find(model=>model.id===id);assert.ok(entry);
    const f={...frame(entry.binding.id,id)},r=m.resolveFpsHandsLayoutV1(f,1280,720);
    assert.equal(r.right.requestedRole,"pistol-trigger");assert.equal(r.left.requestedRole,"free-open");
    assert.equal(r.gripProfile.hands.left.contact,"none");
    assert.ok(Math.abs(r.left.grip.z-.65)<1e-10,"a pistol cannot retain a fabricated forward-rifle support");
  }
  const longGun=m.resolveFpsHandsLayoutV1(frame("rifle","broken-tusk-rifle-neca"),1280,720);
  assert.equal(longGun.left.requestedRole,"vertical-foregrip");assert.equal(longGun.right.requestedRole,"vertical-foregrip");
});
test("inspected primary and support contacts meet the matching hands without changing source identity or input",()=>{
  let supports=0,primaries=0;
  for(const entry of m.PRODUCED_ARSENAL){
    const f={...frame(entry.binding.kind==="weapon"?entry.binding.id:"wristblades",entry.id),activeItem:{...entry.binding,modelId:entry.id}},before=JSON.stringify(f);
    const r=m.resolveFpsHandsLayoutV1(f,1280,720),profile=r.gripProfile;if(!profile)continue;
    for(const side of ["left","right"]){const request=profile.hands[side];if(request.contact==="none")continue;
      const contact=profile.sourceContacts[request.contact];if(!contact||profile.itemId==="yautja-bow")continue;
      const model=r.items.find(item=>item.sourceVisualId===contact.visualId);assert.ok(model);
      assert.ok(dist(model.sourcePoint(contact.x,contact.y),r[side].grip)<1e-9,`${entry.id}/${side}: source contact must actually meet the hand`);
      assert.equal(r[side].contactBasis,contact.evidence);
      if(request.contact==="support")supports++;else primaries++;
    }
    assert.equal(JSON.stringify(f),before);
    assert.ok(r.items.every(item=>["source-plane","bounded-native-source-study","rigid-native-source-study","offscreen-native-mount"].includes(item.presentation)&&item.povArtId===null),"a lateral source is not silently renamed into missing POV art");
  }
  assert.ok(primaries>10&&supports>=5,"exercise the real inspected contacts, not an empty registry");
});
test("specialized role art is strict and never labels a legacy fallback as newly authored pixels",()=>{
  for(const id of ["wristblades","combistick","rifle","sword","smart-disc","yautja-bow"]){
    const f=frame(id),r=m.resolveFpsHandsLayoutV1(f,1280,720),paths=new Set(m.fpsHandsAssetPathsV1(f));
    for(const side of ["left","right"]){const hand=r[side],specialized=m.fpsGripHandArtV1(r.family,side,hand.requestedRole,r.gripProfile?.id);
      if(specialized){assert.equal(hand.artSource,"specialized");assert.equal(hand.art,specialized);assert.ok(paths.has(specialized.src));
        assert.ok(!m.fpsHandArtPathsV1(r.family).includes(specialized.src),"legacy atlas aliases cannot establish a new weapon grip");
      }else{assert.notEqual(hand.artSource,"specialized");assert.ok(hand.artSource==="legacy-fallback"||hand.artSource==="missing");}
    }
  }
  assert.equal(m.fpsGripHandArtV1("classic","right","does-not-exist"),null);
});
test("the inspected Wolf prototype keeps its handle rigid inside the finger channel instead of sending the handle into depth",()=>{
  const entry=m.PRODUCED_ARSENAL.find(model=>model.id==="wolf-plasma-pistol-avpr"),nativeBefore=JSON.stringify(entry);
  assert.ok(entry);const f=frame(entry.binding.id,entry.id);
  for(const [width,height]of [[1280,720],[390,844]]){
    const r=m.resolveFpsHandsLayoutV1(f,width,height),i=r.items[0],contact=r.gripProfile.sourceContacts.primary,alignment=i.handleAlignment;
    assert.equal(r.right.artSource,"specialized");assert.ok(r.right.art.gripChannel);
    assert.equal(i.presentation,"rigid-native-source-study");assert.equal(i.requiresNewPovArt,true);assert.equal(i.povArtId,null);
    assert.equal(i.sourceMirrored,true,"the review-only source reflection must remain explicit; the anatomical hand is not mirrored");
    assert.ok(alignment&&contact.axis&&contact.widthPx>0);
    const [a,b]=contact.axis.map(p=>m.projectFpsHandsPointV1(i.sourcePoint(p.x,p.y),r.camera)),[c,d]=alignment.channelPixels;
    const handle={x:b.x-a.x,y:b.y-a.y},channel={x:d.x-c.x,y:d.y-c.y};
    assert.ok(Math.abs(handle.x*channel.y-handle.y*channel.x)/Math.hypot(handle.x,handle.y)<1e-6,"the real source handle axis must lie parallel to the actual hand channel");
    assert.ok(dist(i.sourcePoint(contact.x,contact.y),r.right.grip)<1e-9);
    const axis={x:contact.axis[1].x-contact.axis[0].x,y:contact.axis[1].y-contact.axis[0].y},n=Math.hypot(axis.x,axis.y);
    const u={x:-axis.y/n*contact.widthPx/2,y:axis.x/n*contact.widthPx/2};
    const p=m.projectFpsHandsPointV1(i.sourcePoint(contact.x+u.x,contact.y+u.y),r.camera),q=m.projectFpsHandsPointV1(i.sourcePoint(contact.x-u.x,contact.y-u.y),r.camera);
    assert.ok(Math.abs(Math.hypot(q.x-p.x,q.y-p.y)-alignment.channelWidthPixels)<1e-6,"native handle thickness and hand opening must use the same measured screen width");
    assert.ok(i.quad.every(p=>Math.abs(p.z-r.right.grip.z)<1e-10),"a flat old-school source keeps its handle out of fake perspective depth");
    const x=dist(i.quad[0],i.quad[1]),y=dist(i.quad[1],i.quad[2]);
    assert.ok(Math.abs(x/y-i.visual.bounds.width/i.visual.bounds.height)<1e-10,"uniform scale/rotation/reflection preserve the source's proportions");
    assert.ok(i.coupledPose?.armExitOutside&&i.coupledPose.targetBeyondMuzzle,"the coupled stance must keep the complete arm cut outside and the target beyond the real mouth");
    const rear=m.projectFpsHandsPointV1(i.boreRear,r.camera),mouth=m.projectFpsHandsPointV1(i.muzzle,r.camera),target={x:r.aimScreenNormalized.x*width,y:r.aimScreenNormalized.y*height};
    assert.ok(Math.abs((target.x-mouth.x)*(mouth.y-rear.y)-(target.y-mouth.y)*(mouth.x-rear.x))/Math.hypot(mouth.x-rear.x,mouth.y-rear.y)<1e-7);
    const other=m.resolveFpsHandsLayoutV1({...f,aim:{x:.2,y:.2}},width,height);
    assert.equal(other.right.art,r.right.art);assert.equal(other.right.fitScale,r.right.fitScale);
    assert.ok(Math.abs(dist(other.right.quad[0],other.right.quad[1])-dist(r.right.quad[0],r.right.quad[1]))<1e-10,"rolling the entire psprite cannot deform or enlarge the hand");
  }
  assert.equal(JSON.stringify(entry),nativeBefore);
});
test("coupled Wolf psprite retains the native action delta instead of pinning the hand to an absolute screen anchor",()=>{
  for(const [width,height] of [[1280,720],[390,608],[390,844]])for(const vpY of [.44,.5])for(const aim of [undefined,{x:.72,y:.39}]){
    const idle={...frame("energy-rifle","wolf-plasma-pistol-avpr"),vanishingPoint:{x:.5,y:vpY},...(aim?{aim}:{})},rest=m.resolveFpsHandsLayoutV1(idle,width,height),action=m.resolveFpsHandsLayoutV1({...idle,attack:.5},width,height);
    const a=m.projectFpsHandsPointV1(rest.right.grip,rest.camera),b=m.projectFpsHandsPointV1(action.right.grip,action.camera);
    assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>8,"a real attack must retain visible native arm motion after source coupling");
    assert.ok(action.right.grip.z>rest.right.grip.z,"native action depth must survive the screen-space source fit");
    assert.ok(Math.abs(dist(action.right.quad[0],action.right.quad[1])-dist(rest.right.quad[0],rest.right.quad[1]))<1e-9,"anatomical source size stays physical across a real action; it is not magnified to fit a frame");
    for(const layout of [rest,action]){const i=layout.items[0],contact=layout.gripProfile.sourceContacts.primary;
      assert.ok(dist(i.sourcePoint(contact.x,contact.y),layout.right.grip)<1e-9,"source and hand must move as one unit during an action");
      assert.equal(i.coupledPose.scale,1);assert.equal(i.presentation,"rigid-native-source-study");
      assert.ok(i.coupledPose.targetBeyondMuzzle&&i.coupledPose.armExitOutside);assert.notEqual(i.coupledPose.framingStatus,"unresolved");
    }
    assert.equal(rest.right.art,action.right.art,"one real action does not invent new source frames");
    const charge=m.resolveFpsHandsLayoutV1({...idle,charge:1},width,height);
    assert.deepEqual(charge.right,rest.right,"a weapon without a native charge gesture must not acquire an invented animation");
  }
});
test("the two exact rifle studies use measured long support sources without importing their stance into unreviewed families",()=>{
  for(const [modelId,source] of [["broken-tusk-rifle-neca","classic-broken-tusk-support.png"],["emissary-neca-rifle","classic-emissary-support.png"]])for(const [width,height]of[[1280,720],[390,608],[390,844]])for(const attack of [0,.5])for(const vpY of [.44,.5]){
    const f={...frame("rifle",modelId),attack,vanishingPoint:{x:.5,y:vpY}},r=m.resolveFpsHandsLayoutV1(f,width,height),i=r.items[0],support=r.gripProfile.sourceContacts.support,art=r.left.art;
    assert.equal(i.presentation,"rigid-native-source-study");assert.ok(art?.src.endsWith(source)&&art.profileIds?.includes(r.gripProfile.id),"a long arm must be a real exact-profile source");
    assert.ok(r.left.gripFit&&i.handleAlignment&&support.axis&&support.widthPx>0);
    assert.notEqual(i.coupledPose.framingStatus,"unresolved");
    if(source.includes("emissary"))assert.equal(r.left.cutBoundary.length,3,"the actual opaque corner of the L-shaped source cut must be checked too");
    assert.ok(dist(i.sourcePoint(support.x,support.y),r.left.grip)<1e-9);
    const [a,b]=support.axis.map(p=>m.projectFpsHandsPointV1(i.sourcePoint(p.x,p.y),r.camera)),[c,d]=r.left.gripFit.channelPixels;
    assert.ok(Math.abs((b.x-a.x)*(d.y-c.y)-(b.y-a.y)*(d.x-c.x))/Math.hypot(b.x-a.x,b.y-a.y)<1e-6,"the inspected support shaft must follow its own measured hand corridor");
    assert.equal(r.left.gripFit.method,"opposite-hand-span-estimate");
    const palmSpan=hand=>{const a=m.projectFpsHandsPointV1(hand.grip,r.camera),b=m.projectFpsHandsPointV1(hand.wrist,r.camera);return Math.hypot(b.x-a.x,b.y-a.y);};
    assert.ok(Math.abs(palmSpan(r.left)-palmSpan(r.right))<1e-8,"the rendered long hand keeps the opposite hand's estimated wrist span instead of enlarging its fist to fit a slit");
    const aWidth=dist(r.left.quad[0],r.left.quad[1]),aHeight=dist(r.left.quad[1],r.left.quad[2]);
    assert.ok(Math.abs(aWidth/aHeight-art.crop[2]/art.crop[3])<1e-10,"the whole long arm retains its source proportions");
    assert.ok(i.coupledPose.targetBeyondMuzzle,"rest and native central action must keep the real tube pointing forward to the shared target");
    for(const hand of [r.left,r.right]){const exits=(hand.cutBoundary??hand.exit).map(p=>m.projectFpsHandsPointV1(p,r.camera)),margin=8*Math.min(width/390,height/520);
      assert.ok(exits.every(p=>p.y>height+margin)||exits.every(p=>p.x< -margin)||exits.every(p=>p.x>width+margin),"the actual full forearm cut must leave the viewport in rest and native action");
      const palm=m.projectFpsHandsPointV1(hand.grip,r.camera);assert.ok(palm.x>margin&&palm.x<width-margin&&palm.y>margin&&palm.y<height-margin,"each true palm contact must remain visible");
    }
    for(const family of ["avp","feral"]){const other=m.resolveFpsHandsLayoutV1({...f,appearance:{...appearance,...(family==="feral"?{bodyMorphId:"feral"}:{armorStyleId:"avp"})}},width,height);
      assert.equal(other.items[0].presentation,"source-plane","an unreviewed anatomy must not inherit the classic source study");assert.equal(other.left.gripFit,undefined);
    }
  }
});
test("palm tools, held discs and melee silhouettes preserve a readable native surface instead of becoming an aimed edge",async()=>{
  const weapons=["smart-disc","shuriken","sword","heavy-melee","hook","grappling-hook","whip"];
  for(const id of ["motion-sensor","audio-decoy","snare","wolf-trace-syringe","wolf-cleaner",...weapons]){
    const activeItem={kind:weapons.includes(id)?"weapon":"gear",id};
    const f={...frame("plasma-caster"),activeItem},source=m.resolveFpsHandsLayoutV1(f,1280,720).items[0].visual;
    const {data,info}=await sharp(root+"public"+source.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(const [w,h] of [[1280,720],[390,650]]){
      const r=m.resolveFpsHandsLayoutV1({...f,aim:{x:.5,y:.44}},w,h),i=r.items[0],other=m.resolveFpsHandsLayoutV1({...f,aim:{x:.8,y:.2}},w,h);
      assert.deepEqual(i.quad,other.items[0].quad,"a non-ballistic held surface cannot pivot edge-on with the reticle");
      assert.deepEqual(r.right,other.right,"readable object fitting cannot magnify or move the hand");
      const b=source.bounds,step=Math.max(1,Math.floor(Math.max(b.width,b.height)/130)),grip=m.projectFpsHandsPointV1(r.right.grip,r.camera);let area=0,distal=0,raised=0;
      for(let y=b.y;y<b.y+b.height;y+=step)for(let x=b.x;x<b.x+b.width;x+=step){
        if(data[(y*info.width+x)*4+3]<128)continue;
        const [p,q,s]=[[x,y],[x+step,y],[x,y+step]].map(([u,v])=>m.projectFpsHandsPointV1(i.sourcePoint(u,v),r.camera));
        if([p,q,s].every(p=>p&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h)){
          const a=Math.abs((q.x-p.x)*(s.y-p.y)-(q.y-p.y)*(s.x-p.x));area+=a;
          if(Math.hypot(x-source.pivot.x,y-source.pivot.y)>Math.max(b.width,b.height)*.25){distal+=a;if(p.y<grip.y)raised+=a;}
        }
      }
      assert.ok(area>Math.min(w,h)**2*.0007,`${id}: real opaque native pixels must form an identifiable face, not a one-dimensional strip`);
      if(activeItem.kind==="gear")assert.ok(Math.max(dist(i.quad[0],i.quad[1]),dist(i.quad[1],i.quad[2]))<.45*r.right.fitScale,"a palm tool cannot inherit the generic full-size melee fit");
      if(["sword","heavy-melee","hook","grappling-hook","whip"].includes(id))assert.ok(distal>100&&raised/distal>.55,`${id}: its real distal opaque silhouette must rise from the grip, not disappear below the frame`);
    }
  }
});
test("a partly unloaded articulated kit uses one complete native master fallback instead of a partial assembly plus duplicate",()=>{
  const entry=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="rifle"&&m.modularWeaponKit(e.defaultAssetId)),kit=m.modularWeaponKit(entry.defaultAssetId),r=recorder(),original=r.imageFor;
  m.drawFpsHandsV1(r.ctx,frame("rifle",entry.id),src=>src===kit.parts[0].src?null:original(src));
  assert.ok(r.draws.some(d=>d.src===kit.masterSrc));assert.ok(!r.draws.some(d=>kit.parts.some(p=>p.src===d.src)),"fallback is exclusive, not duplicated behind partially loaded parts");
});
test("host-owned held=false hides only a thrown hand object, leaves empty hands open and preserves worn hardware",()=>{
  for(const weapon of ["combistick","smart-disc","shuriken"]){const f={...frame(weapon),held:false},rig=m.resolveFpsHandsLayoutV1(f,1280,720),r=recorder();assert.ok(!rig.items.some(i=>i.mount==="hand-grip"));assert.equal(rig.right.pose,"open");m.drawFpsHandsV1(r.ctx,f,r.imageFor);assert.ok(r.draws.some(d=>d.src===rig.left.art?.src||d.src===rig.right.art?.src),"the continuous registered arms remain drawn after releasing the object");}
  for(const weapon of ["wristblades","plasma-caster"]){const rig=m.resolveFpsHandsLayoutV1({...frame(weapon),held:false},1280,720);assert.ok(rig.items.length,"worn equipment is independent of thrown-item possession");}
});
test("native V145 cannon, controller and shield use the anatomical left forearm while blade overrides retain their source wrist",()=>{
  for(const id of ["wrist-cannon","wrist-gauntlet","wrist-shield"]){const rig=m.resolveFpsHandsLayoutV1(frame(id),1280,720);assert.ok(rig.items.length,id);for(const model of rig.items){assert.ok(dist(model.origin,rig.left.wrist)<1e-10,id+": native front/left forearm");assert.ok(dist(model.origin,rig.right.wrist)>.1,id+": never silently swapped to the other wrist");}assert.equal(rig.left.pose,"open");assert.equal(rig.right.pose,"open","a scanner/sonic family is not universally a striking fist");}
  const left=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="wristblades"&&e.visuals.some(v=>v.registration.wristSide==="left"));assert.ok(left,"source corpus includes an explicit left blade override");
  const rig=m.resolveFpsHandsLayoutV1(frame("wristblades",left.id),1280,720);for(const model of rig.items.filter(i=>i.visual.registration.wristSide==="left")){assert.ok(dist(model.origin,rig.left.wrist)<1e-10);assert.ok(dist(model.origin,rig.right.wrist)>.1);}
});
test("portrait places open hands below the reticle without multiplying the authored image scale by viewport aspect",()=>{
  const rig=m.resolveFpsHandsLayoutV1(frame("plasma-caster"),390,844);
  for(const hand of [rig.left,rig.right]){
    const p=m.projectFpsHandsPointV1(hand.grip,rig.camera),corners=hand.quad.map(q=>m.projectFpsHandsPointV1(q,rig.camera));
    assert.ok(p.y>844*.68,"the palm belongs in the lower viewmodel area, not on the independent reticle");
    const width=Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x));assert.ok(width<390*1.1,"even the entire source cell cannot inflate to several viewport widths");
    assert.ok(hand.exit.every(q=>m.projectFpsHandsPointV1(q,rig.camera).y>844),"the lower cut stays outside after reframing");
  }
});
test("worn equipment keeps its native pixel proportions relative to the final fitted arm across action phases and viewports",()=>{
  let observedDynamicFit=false;
  for(const family of ["classic","avp","feral"])for(const [w,h] of [[1280,720],[388,608],[390,844]])for(const weaponId of ["wristblades","wrist-cannon","wrist-gauntlet","wrist-shield"]){
    let reference;
    for(const attack of [0,.1/.26,.5,.9]){
      const a={...appearance,bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic"},rig=m.resolveFpsHandsLayoutV1({...frame(weaponId),appearance:a,attack},w,h),model=rig.items[0];
      const hand=model.mount==="wrist-blades"&&model.visual.registration.wristSide!=="left"?rig.right:rig.left,p=model.visual.pivot;
      const armUnit=dist(hand.quad[0],hand.quad[1])/hand.art.crop[2],nativeUnit=dist(model.sourcePoint(p.x+10,p.y),model.sourcePoint(p.x,p.y))/10;
      const ratio=nativeUnit/armUnit;
      if(reference===undefined)reference=ratio;else assert.ok(Math.abs(ratio-reference)<1e-8,`${family}/${weaponId}/${w}x${h}: the device may not keep a fixed size while its anatomical support is enlarged`);
      const baseCellWidth=.52*hand.art.crop[2]/Math.max(hand.art.crop[2],hand.art.crop[3]);
      assert.ok(Math.abs(dist(hand.quad[0],hand.quad[1])/baseCellWidth-hand.fitScale)<1e-8,"fitScale describes the quad actually used for source pixels");
      if(attack>0&&hand.fitScale>1.1)observedDynamicFit=true;
      assert.ok(dist(model.sourcePoint(p.x,p.y),hand.wrist)<1e-10,"scaling must preserve the exact anatomical pivot");
    }
  }
  assert.ok(observedDynamicFit,"the fixture must exercise the real resizing which caused the short-blade regression");
  const entry=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="wristblades"&&m.modularWeaponKit(e.defaultAssetId));assert.ok(entry);
  const kit=m.modularWeaponKit(entry.defaultAssetId),r=recorder();m.drawFpsHandsV1(r.ctx,{...frame("wristblades",entry.id),attack:.5},r.imageFor);
  for(const part of kit.parts)assert.equal(r.requests.filter(src=>src===part.src).length,1,"uniform support fitting cannot duplicate individual native parts");
  assert.ok(!r.draws.some(draw=>draw.src===kit.masterSrc),"the fitted kit still has no duplicate master behind its parts");
});
test("every native produced weapon resolves its own source and articulated kits draw parts without a duplicate master",()=>{
  let kits=0;
  for(const entry of m.PRODUCED_ARSENAL.filter(e=>e.binding.kind==="weapon")){
    const f={...frame(entry.binding.id,entry.id),charge:entry.binding.id==="yautja-bow"?1:0},before=JSON.stringify(f),layout=m.resolveFpsHandsLayoutV1(f,1280,720),r=recorder();
    assert.equal(layout.items[0].visual.id,entry.defaultAssetId,entry.id);
    m.drawFpsHandsV1(r.ctx,f,r.imageFor);
    const equipmentPaths=new Set(layout.items.flatMap(model=>m.modularWeaponKit(model.visual.id)?.parts.map(p=>p.src)??[model.visual.src]));
    if(layout.items.every(model=>model.offscreenByReference)){
      assert.ok(!r.draws.some(d=>equipmentPaths.has(d.src)),entry.id+": an offscreen shoulder body remains absent from the foreground");
      assert.ok(layout.items.every(model=>model.presentation==="offscreen-native-mount"));
    }else assert.ok(r.draws.some(d=>equipmentPaths.has(d.src)),entry.id+": actual native equipment image draw, not merely the arm atlas");
    for(const model of layout.items){const kit=m.modularWeaponKit(model.visual.id);if(!kit||model.offscreenByReference)continue;kits++;
      assert.ok(!r.draws.some(d=>d.src===kit.masterSrc),entry.id+": the master may not be duplicated behind native components");
      for(const part of kit.parts)assert.ok(r.requests.includes(part.src),entry.id+":"+part.id+": uses its authored component");
    }
    assert.ok(r.transforms.flat().every(Number.isFinite),entry.id+": projection stays finite");assert.equal(JSON.stringify(f),before);
  }
  assert.ok(kits>20,"the checks must exercise real modular families, not just legacy pictures");
});
test("preload includes both physical deployment states and is independent of animation seconds",()=>{
  const f=frame("wristblades");assert.deepEqual(m.fpsHandsAssetPathsV1({...f,bladeExtension:0}),m.fpsHandsAssetPathsV1({...f,bladeExtension:1}));
  assert.ok(m.fpsHandsAssetPathsV1(f).some(p=>p.endsWith("wristblades-retracted.webp")));assert.ok(m.fpsHandsAssetPathsV1(f).some(p=>p.endsWith("wristblades-extended.webp")));
  const a=m.resolveFpsHandsLayoutV1(f,1280,720),b=m.resolveFpsHandsLayoutV1({...f,seconds:999},1280,720);assert.deepEqual(a.left,b.left);assert.deepEqual(a.right,b.right);
});
test("the blade deployment flag does not fold unrelated gun assemblies and never shows an unsegmented extended blade while stowed",()=>{
  const rifle=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="rifle"&&m.modularWeaponKit(e.defaultAssetId));assert.ok(rifle);
  const render=extension=>{const f={...frame("rifle",rifle.id),bladeExtension:extension},r=recorder();m.drawFpsHandsV1(r.ctx,f,r.imageFor);return r;};
  const a=render(0),b=render(1);assert.deepEqual(a.draws,b.draws);assert.deepEqual(a.transforms,b.transforms);
  const blades=m.PRODUCED_ARSENAL.find(e=>e.binding.id==="wristblades"&&!m.modularWeaponKit(e.defaultAssetId)&&!e.visuals.some(v=>v.state==="folded"));assert.ok(blades);
  const r=recorder();m.drawFpsHandsV1(r.ctx,{...frame("wristblades",blades.id),bladeExtension:0},r.imageFor);assert.ok(!r.draws.some(d=>d.src===blades.visuals.find(v=>v.id===blades.defaultAssetId).src));
});
test("the native blade-extension flag excludes a complete extended psprite even when an explicit active state still says default or extended",()=>{
  for(const state of [undefined,"default","extended"]){
    const activeItem={kind:"weapon",id:"wristblades",...(state?{state}:{})};
    const input={...frame("wristblades"),activeItem,bladeExtension:0},before=JSON.stringify(input);
    const rig=m.resolveFpsHandsLayoutV1(input,1280,720);
    assert.equal(rig.foreground?.mode,"wrist-rest","the retracted pose has no exposed blades");
    assert.equal(rig.foreground.sourceVisualIds[0],"legacy-blades-folded");
    assert.equal(rig.items[0].visual.id,"legacy-blades-folded","the fallback and the complete pose must agree");
    assert.equal(JSON.stringify(input),before);
  }
});
test("a real action moves the anatomical port while the legacy bow shares its nock, string and arrow origin",()=>{
  const idle=m.resolveFpsHandsLayoutV1(frame(),1280,720),hit=m.resolveFpsHandsLayoutV1({...frame(),attack:.5},1280,720);assert.ok(dist(idle.right.wrist,hit.right.wrist)>.05);
  const rest=m.resolveFpsHandsLayoutV1(frame("yautja-bow"),1280,720),drawn=m.resolveFpsHandsLayoutV1({...frame("yautja-bow"),charge:1},1280,720);
  assert.ok(dist(drawn.right.grip,drawn.bow.nock)<1e-10);assert.ok(drawn.right.grip.z<rest.right.grip.z);assert.ok(drawn.bow.arrowTip.z>drawn.bow.nock.z);
  const idleDrawing=recorder(),active=recorder();m.drawFpsHandsV1(idleDrawing.ctx,frame("yautja-bow"),idleDrawing.imageFor);m.drawFpsHandsV1(active.ctx,{...frame("yautja-bow"),charge:1},active.imageFor);
  assert.ok(!idleDrawing.draws.some(d=>d.src.endsWith("/arrow.webp")),"the minimal frame has no ammo field, so idle must not assert an owned nocked arrow");assert.ok(active.draws.some(d=>d.src.endsWith("/arrow.webp")));
});
test("published complete native forearm cut segments lie beyond the actual canvas in every pose",t=>{
  if(!m.fpsHandArtPathsV1().length){t.skip("POV art not published yet; no anatomical image continuity claim");return;}
  for(const family of ["classic","avp","feral"])for(const [w,h] of [[1280,720],[390,844]])for(const weaponId of ["wristblades","combistick","yautja-bow","wrist-gauntlet"]){
    const a={...appearance,bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic"},rig=m.resolveFpsHandsLayoutV1({...frame(weaponId),appearance:a,attack:.5,charge:1},w,h);
    for(const hand of [rig.left,rig.right]){assert.ok(hand.art,`${family}/${weaponId}: published correct family/pose`);assert.ok(hand.exit.every(p=>m.projectFpsHandsPointV1(p,rig.camera).y>h),"the whole measured lower cut must lie outside the visible canvas");}
  }
});
