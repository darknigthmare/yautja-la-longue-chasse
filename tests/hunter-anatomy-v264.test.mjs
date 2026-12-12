import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
const built = await build({ stdin: { resolveDir: new URL('../', import.meta.url).pathname, loader:'ts', contents:`
export * from './app/game/hunterFaceAnatomyV264';
export * from './app/game/facialPerformanceV267';
export * from './app/game/hunterCustomizationV180';
export * from './app/game/hunterBiomaskAnatomyV264';
export * from './app/game/userHunterVariants';
export * from './app/game/userHunterColors';
export * from './app/game/hunterPieceZonesV148';
export * from './app/game/hunterSkinTones';
export * from './app/game/hunterRig';
export * from './app/game/biomaskFitProfilesV1';
` }, bundle:true, packages:'external', platform:'node', format:'cjs', write:false, logLevel:'silent' });
const loaded={exports:{}};
new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),loaded,loaded.exports);
const m=loaded.exports;
const selected = id => ({presetId:'custom',bodyMorphId:'classic',skinId:'moss-mottle',dreadTintId:'copper',
 userVariant:{variantId:id,partOverrides:{}}});
const corners = p=>[{x:p.x,y:p.y},{x:p.x+p.width,y:p.y},{x:p.x,y:p.y+p.height},{x:p.x+p.width,y:p.y+p.height}];
const near=(a,b,label)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-7,label);

test('frontal Hornhead and Spiked heads own their facial landmarks and saved tusks reject unknown values',()=>{
 for(const id of ['observations-hornhead','observations-spiked-tail']){
  const reg=m.hunterFaceRegistrationV264(selected(id),id);
  assert.notDeepEqual(reg,m.YAUTJA_FACE_REGISTRATION_V267.classic);
  assert.ok(reg.leftEye[1]<reg.lowerLeft[1] && reg.rightEye[1]<reg.lowerRight[1]);
 }
 for(const option of m.HUNTER_FACE_TUSKS_V264){
  const saved=m.normalizeHunterExtrasV180({faceTusksIdV264:option.id},'classic');
  assert.equal(saved.faceTusksIdV264,option.id==='natural'?undefined:option.id);
 }
 assert.equal(m.normalizeHunterExtrasV180({faceTusksIdV264:'invented'},'classic').faceTusksIdV264,undefined);
});

test('every tusk and mandible shape keeps facial triangles unfolded and the crop boundary fixed',()=>{
 const registrations=[...m.YAUTJA_FACE_FAMILIES_V267.map(bodyMorphId=>({bodyMorphId})),
  ...Object.keys(m.MODULAR_FACE_REGISTRATION_V264).map(id=>({...selected(id),variantId:id}))];
 for(const appearance of registrations) for(const tusks of m.HUNTER_FACE_TUSKS_V264.map(x=>x.id))
 for(const mandibles of ['natural','asymmetric','broken-tusk']) for(const cue of ['idle','roar','click']){
  const sample=m.hunterFaceSampleV264(m.sampleYautjaFaceV267({morph:appearance.bodyMorphId,cue,cueAt:0,now:.6}),
   {...appearance,faceMandiblesIdV180:mandibles,faceTusksIdV264:tusks},appearance.variantId);
  const point=(x,y)=>m.deformYautjaFacePointV267(x/20,y/20,sample);
  for(let y=0;y<20;y++)for(let x=0;x<20;x++){
   const a=point(x,y),b=point(x+1,y),c=point(x,y+1),d=point(x+1,y+1);
   for(const [p,q,r]of[[a,b,d],[a,d,c]])assert.ok((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>0,
    `${appearance.variantId??appearance.bodyMorphId}/${tusks}/${mandibles}/${cue}/${x},${y}`);
  }
  for(let t=0;t<=20;t++)for(const [x,y]of[[0,t/20],[1,t/20],[t/20,0],[t/20,1]])
   assert.deepEqual(m.deformYautjaFacePointV267(x,y,sample),{x,y});
 }
});

test('shape choices change the actual mandibular surface while leaving the eyes and neck in place',()=>{
 const appearance=selected('observations-hornhead');
 const base=m.sampleYautjaFaceV267({morph:'classic',now:1});
 const reg=m.hunterFaceRegistrationV264(appearance,appearance.userVariant.variantId);
 const fingerprint=tusk=>{
  const sample=m.hunterFaceSampleV264(base,{...appearance,faceTusksIdV264:tusk},appearance.userVariant.variantId);
  const changed=[];for(let y=.55;y<.90;y+=.015)for(let x=.15;x<.85;x+=.015)changed.push(m.deformYautjaFacePointV267(x,y,sample));
  for(const [x,y]of[reg.leftEye,reg.rightEye,[.5,.98]])assert.deepEqual(m.deformYautjaFacePointV267(x,y,sample),{x,y});
  return JSON.stringify(changed);
 };
 assert.equal(new Set(m.HUNTER_FACE_TUSKS_V264.map(t=>fingerprint(t.id))).size,m.HUNTER_FACE_TUSKS_V264.length);
});

test('a borrowed mask follows the actual head face socket through pose, reflection and body changes',()=>{
 for(const [body,head,mask]of[
  ['observations-hornhead','observations-hornhead','observations-spiked-tail'],
  ['observations-spiked-tail','observations-hornhead','observations-spiked-tail'],
  ['observations-spiked-tail','observations-spiked-tail','observations-hornhead'],
 ])for(const facing of [-1,1])for(const pose of ['idle','run']){
  const appearance={...selected(body),userVariant:{variantId:body,partOverrides:{head:`${head}-head`,mask:`${mask}-mask`}}};
  const frame=m.solveHunterRig({pose,facing,phase:.37,speed:180,worldX:40,worldY:-20,scale:.8});
  const layers=m.userHunterVariantLayers(appearance,frame);
  const headLayer=layers.find(l=>l.part.slot==='head'),maskLayer=layers.find(l=>l.part.slot==='mask');
  const source=m.USER_HUNTER_PARTS.find(p=>p.id===`${mask}-head`);
  const sourceRegistration=m.modularBiomaskSourceRegistrationV264(maskLayer.part,source);
  const fitted=m.fitModularBiomaskAnatomyV264(source,headLayer.part,headLayer.matrix);
  for(const p of corners(maskLayer.part.placement))near(m.transformPoint(maskLayer.matrix,p),
   m.transformPoint(fitted,m.transformPoint(sourceRegistration,p)),`${body}/${head}/${mask}/${pose}/${facing}`);
  const fit=m.userHunterBiomaskFitV1(appearance);
  const adjusted={...appearance,biomaskFitsV1:m.setBiomaskFitV1({},fit.key,{offsetX:3,scaleX:1.1,rotationDeg:8})};
  const correction=m.userHunterBiomaskFitV1(adjusted).matrix;
  const adjustedMask=m.userHunterVariantLayers(adjusted,frame).find(l=>l.part.slot==='mask');
  for(const p of corners(maskLayer.part.placement))near(m.transformPoint(adjustedMask.matrix,p),
   m.transformPoint(maskLayer.matrix,m.transformPoint(correction,p)),'manual adjustment composes with the improved socket');
  assert.equal(m.userHunterVariantLayers(appearance,frame,false).some(l=>l.part.slot==='mask'),false);
 }
});

test('the Hornhead red lenses meet its actual eyes and the Spiked lower respirator meets the mouth',()=>{
 for(const [id,maskAnchors,faceAnchors]of[
  ['observations-hornhead',[[.3533,.592],[.7124,.592]],[[.35,.55],[.66,.55]]],
  ['observations-spiked-tail',[[.50,.52]],[[.505,.694]]],
 ])for(const facing of [-1,1])for(const pose of ['idle','run']){
  const frame=m.solveHunterRig({pose,facing,phase:.37,speed:180,scale:.8});
  const layers=m.userHunterVariantLayers(selected(id),frame);
  const head=layers.find(l=>l.part.slot==='head'),mask=layers.find(l=>l.part.slot==='mask');
  const local=(layer,[x,y])=>({x:layer.part.placement.x+x*layer.part.placement.width,y:layer.part.placement.y+y*layer.part.placement.height});
  maskAnchors.forEach((p,i)=>near(m.transformPoint(mask.matrix,local(mask,p)),
   m.transformPoint(head.matrix,local(head,faceAnchors[i])),`${id}/${pose}/${facing}`));
 }
});

test('skin tones produce the same head and body palette in native and modular renderers, preserving explicit overrides',()=>{
 const appearance=selected('observations-hornhead');
 for(const tone of m.HUNTER_SKIN_TONES){
  const look={...appearance,skinId:tone.id};
  const native=m.pieceZoneColorsV148(look,'skin');
  assert.equal(native.primary,tone.swatch);
  for(const slot of m.USER_HUNTER_BODY_SLOTS){
   const part={slot,placement:{x:0,y:0,width:256,height:384}};
   assert.deepEqual(m.userHunterColorDescriptor(look,part).colors,native);
  }
 }
 const original={...appearance,userVariant:{...appearance.userVariant,slotColors:{head:null}}};
 assert.equal(m.userHunterColorDescriptor(original,{slot:'head'}).mode,'original');
 const custom={...appearance,userVariant:{...appearance.userVariant,slotColors:{head:{primary:'#1188aa',secondary:null,accent:null}}}};
 assert.equal(m.userHunterColorDescriptor(custom,{slot:'head'}).colors.primary,'#1188aa');
 assert.equal(m.userHunterColorDescriptor(appearance,{slot:'dreads'}).colors.primary,'#9e623e');
});
