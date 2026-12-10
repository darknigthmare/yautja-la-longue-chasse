import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/fps/fpsHandsV1.ts'; export * from './app/game/fps/fpsHandAssetsV1.ts'; export {PRODUCED_ARSENAL,PRODUCED_ARSENAL_ASSETS} from './app/game/producedArsenal.ts'; export {MODULAR_WEAPON_KITS,modularWeaponKit} from './app/game/modularWeapons.ts';`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",target:"es2022",write:false,logLevel:"silent"});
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
test("the shoulder presents a visible three-quarter native surface with its muzzle and pivot on the same transform",()=>{
  for(const [w,h] of [[1280,720],[390,844]]){
    const rig=m.resolveFpsHandsLayoutV1(frame("plasma-caster"),w,h),model=rig.items[0],p=model.visual.pivot,mu=model.visual.muzzle;
    const a=m.projectFpsHandsPointV1(model.origin,rig.camera),b=m.projectFpsHandsPointV1(model.sourcePoint(p.x+(mu.x-p.x)*.5,p.y+(mu.y-p.y)*.5),rig.camera),c=m.projectFpsHandsPointV1(model.sourcePoint(p.x-(mu.y-p.y)*.3,p.y+(mu.x-p.x)*.3),rig.camera);
    const ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y;
    assert.ok(Math.abs(ax*by-ay*bx)/(Math.hypot(ax,ay)*Math.hypot(bx,by))>.65,"the source transverse axis cannot collapse into the barrel axis on screen");
    const muzzle=m.projectFpsHandsPointV1(model.muzzle,rig.camera);assert.ok(muzzle.x>0&&muzzle.x<w&&muzzle.y>0&&muzzle.y<h);
    assert.ok(a.x<0||a.x>w||a.y>h,"the actual native mounting pivot must meet the offscreen shoulder rather than float as a detached whole object");
  }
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
