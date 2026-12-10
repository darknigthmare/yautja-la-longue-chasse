import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/fps/fpsHandsV1.ts'; export * from './app/game/fps/fpsHandAssetsV1.ts'; export * from './app/game/fps/fpsTargetingPresentationV1.ts'; export * from './app/game/fps/fpsBoreCalibrationV1.ts'; export {PRODUCED_ARSENAL,PRODUCED_ARSENAL_ASSETS} from './app/game/producedArsenal.ts'; export {MODULAR_WEAPON_KITS,modularWeaponKit} from './app/game/modularWeapons.ts';`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",target:"es2022",write:false,logLevel:"silent"});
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
test("inspected shoulder tubes retain visible native opaque surface and an inset mouth in native and Isles viewports",async()=>{
  for(const [modelId,region] of [[null,[15,5,235,160]],["jungle-plasmacaster",[118,300,850,340]],["city-plasma-caster",[200,280,1298,350]]]){
    const source=m.resolveFpsHandsLayoutV1(frame("plasma-caster",modelId),1280,720).items[0].visual;
    const {data,info}=await sharp(root+"public"+source.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(const [w,h] of [[1280,720],[390,650],[390,844]])for(const aim of [{x:.5,y:.44},{x:.5,y:.5},{x:.72,y:.39}]){
      const rig=m.resolveFpsHandsLayoutV1({...frame("plasma-caster",modelId),aim},w,h),model=rig.items[0],mouth=m.projectFpsHandsPointV1(model.muzzle,rig.camera),pivot=m.projectFpsHandsPointV1(model.origin,rig.camera);
      assert.ok(mouth&&mouth.x>w*.075&&mouth.x<w*.45&&mouth.y>h*.15&&mouth.y<h*.62,`${source.id}/${w}×${h}: mouth must be visible above the hands, not a cut-off sliver`);
      assert.ok(pivot.x<0||pivot.x>w||pivot.y>h,"the mounting pivot must meet the offscreen shoulder");
      let area=0;
      for(let y=region[1];y<region[1]+region[3];y+=3)for(let x=region[0];x<region[0]+region[2];x+=3){
        if(data[(y*info.width+x)*4+3]<128)continue;
        const [p,q,s]=[[x,y],[x+3,y],[x,y+3]].map(([u,v])=>m.projectFpsHandsPointV1(model.sourcePoint(u,v),rig.camera));
        if([p,q,s].every(p=>p&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h))area+=Math.abs((q.x-p.x)*(s.y-p.y)-(q.y-p.y)*(s.x-p.x));
      }
      assert.ok(area>w*h*.002,`${source.id}/${w}×${h}: the real opaque tube must occupy readable area (${area.toFixed(1)}px²), not merely request an image`);
    }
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
  for(const id of ["netgun","motion-sensor","audio-decoy","snare","wolf-trace-syringe","wolf-cleaner"]){
    const f={...frame("plasma-caster"),activeItem:{kind:"gear",id}},r=m.resolveFpsHandsLayoutV1(f,1280,720),record=recorder();
    assert.ok(r.items.length,id);assert.equal(r.right.pose,"grip");
    for(const i of r.items){assert.equal(i.mount,"hand-grip");assert.ok(dist(i.origin,r.right.grip)<1e-10,"actively held gear cannot float on the passive hip mount");}
    m.drawFpsHandsV1(record.ctx,f,record.imageFor);const paths=new Set(m.fpsHandsAssetPathsV1(f));assert.ok(r.items.every(i=>paths.has(i.visual.src)));assert.ok(!paths.has("/game/assets/v2/actors/yautja/hunter/equipment/plasma-caster.webp"),"active gear does not silently retain the carried weapon picture");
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
  for(const weapon of ["combistick","smart-disc","shuriken"]){const f={...frame(weapon),held:false},rig=m.resolveFpsHandsLayoutV1(f,1280,720),r=recorder();assert.ok(!rig.items.some(i=>i.mount==="hand-grip"));assert.equal(rig.right.pose,"open");m.drawFpsHandsV1(r.ctx,f,r.imageFor);assert.ok(r.draws.some(d=>d.src.includes("/hands-v1/")),"the continuous arms remain drawn");}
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
    assert.ok(r.draws.some(d=>equipmentPaths.has(d.src)),entry.id+": actual native equipment image draw, not merely the arm atlas");
    for(const model of layout.items){const kit=m.modularWeaponKit(model.visual.id);if(!kit)continue;kits++;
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
