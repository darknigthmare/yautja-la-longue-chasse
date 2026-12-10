import test from 'node:test';
import assert from 'node:assert/strict';
import { createYautjaMaskOpticsV270, YAUTJA_MASK_FLASH_COOLDOWN_V270 } from '../app/game/biomaskOpticsV270.ts';
import { YAUTJA_CLOAK_PROFILES_V267, YAUTJA_MASK_FLASH_DURATION_V267, sampleYautjaCloakAppearanceV270, sampleYautjaCloakV267, yautjaMaskFlashV267 } from '../app/game/biomaskStealthEffectsV267.ts';
import { compositeHunterCloak } from '../app/game/hunterCloakCanvas.ts';

const bind=(optics,now=0,maskId='jungle',worn=true)=>optics.bind({maskId,worn,now});
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);

test('partial cloak appearance retains the resolved amount for all authored profiles and rupture causes',()=>{
  for(const [profile,cfg] of Object.entries(YAUTJA_CLOAK_PROFILES_V267))for(const rupture of ['manual','water','damage','energy']){
    const transition=sampleYautjaCloakV267({profile,cloaked:false,changedAt:2,fromAmount:.68,now:2.08,rupture});
    const appearance=sampleYautjaCloakAppearanceV270({profile,amount:transition.cloakAmount,now:2.08,rupture});
    assert.ok(appearance.cloakAmount>0&&appearance.cloakAmount<.68);
    close(appearance.refractionPx,cfg.refractionPx*transition.cloakAmount);
    for(const key of Object.keys(appearance))assert.equal(transition[key],appearance[key]);
    assert.equal(appearance.edgeColor,rupture==='water'?'#bddcf4':cfg.edgeColor);
  }
});

function renderTrace(profile,amount,reduceMotion=false){
  const surfaces=[];
  const canvas=()=>{
    const surface={width:400,height:400},context={canvas:surface,globalAlpha:1,globalCompositeOperation:'source-over',draws:[],
      setTransform(){},getTransform(){return{a:1,b:0,c:0,d:1,e:0,f:0};},clearRect(){},fillRect(){},save(){},restore(){},
      drawImage(...args){this.draws.push({args,alpha:this.globalAlpha,composite:this.globalCompositeOperation});}};
    surface.getContext=()=>context;return{canvas:surface,context};
  };
  const main=canvas(),before=globalThis.document;
  globalThis.document={createElement(type){assert.equal(type,'canvas');const surface=canvas();surfaces.push(surface);return surface.canvas;}};
  try{
    assert.equal(compositeHunterCloak(main.context,{bounds:{x:80,y:60,width:180,height:240},profile,amount,now:.7,reduceMotion,drawHunter:target=>target.fillRect(80,60,180,240)}),true);
    assert.equal(surfaces.length,5);
    const background=surfaces[1].canvas,refraction=surfaces[3].context;
    const samples=refraction.draws.filter(row=>row.args[0]===background).map(row=>row.args.slice(1));
    const displacement=Math.max(...samples.map(([sx,sy,sw,,dx,dy,dw])=>Math.max(Math.abs(sx-dx),Math.abs(sy-dy),Math.abs(sw-dw))));
    return{samples,displacement,outputPasses:main.context.draws.length};
  }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
}

test('the actual Canvas compositor scales captured-background displacement with partial cloak strength',()=>{
  for(const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267)){
    const half=renderTrace(profile,.5),full=renderTrace(profile,1);
    assert.equal(half.samples.length,full.samples.length);
    assert.ok(full.displacement>1,profile);
    close(half.displacement*2,full.displacement);
    assert.equal(full.outputPasses,3); // Refracted scene, surviving body, thin edge.
  }
});

test('reduced motion retains background capture without displacement or the edge-flash pass',()=>{
  for(const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267)){
    const trace=renderTrace(profile,.6,true);
    assert.ok(trace.samples.length>1);assert.equal(trace.displacement,0);assert.equal(trace.outputPasses,2);
    const sample=sampleYautjaCloakAppearanceV270({profile,amount:.6,now:5,reduceMotion:true,rupture:'damage'});
    assert.equal(sample.cloakAmount,.6);assert.equal(sample.refractionPx,0);assert.equal(sample.edgePulse,0);
  }
});

test('non-finite sampling inputs do not contaminate cloak appearance or transition output',()=>{
  for(const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267))for(const now of [NaN,Infinity,-Infinity]){
    const transition=sampleYautjaCloakV267({profile,cloaked:true,now,changedAt:NaN,fromAmount:NaN});
    const appearance=sampleYautjaCloakAppearanceV270({profile,now,amount:Infinity});
    for(const result of [transition,appearance])for(const value of Object.values(result))if(typeof value==='number')assert.ok(Number.isFinite(value));
  }
});

test('binding and re-equipping never create a pulse, and do not bypass the actor cooldown',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics);
  assert.equal(optics.event,null);assert.equal(optics.flash({now:0,cause:'activation'}),true);
  bind(optics,.03,'jungle',false);assert.equal(optics.event,null);
  bind(optics,.04,'city',true);assert.equal(optics.event,null);
  assert.equal(optics.flash({now:.05,cause:'activation'}),false);
  assert.equal(optics.flash({now:YAUTJA_MASK_FLASH_COOLDOWN_V270,cause:'manual'}),true);
  assert.equal(optics.event.maskId,'city');assert.ok(Object.isFrozen(optics.event));
});

test('automatic preference cancels an automatic pulse permanently while manual optics stay independent',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics);
  assert.equal(optics.flash({now:0,cause:'scan'}),true);assert.ok(optics.sample({now:.1})>0);
  assert.equal(optics.sample({now:.12,automatic:false,aiming:true}),0);assert.equal(optics.event,null);
  assert.equal(optics.sample({now:.14,automatic:true}),0);
  assert.equal(optics.flash({now:.2,cause:'weapon',automatic:false}),false);
  assert.equal(optics.flash({now:.2,cause:'manual',automatic:false}),true);
  assert.ok(optics.sample({now:.3,automatic:false})>0);
});

test('pulse expiry clears ownership at the authored duration and reduced flashing keeps its cap',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics);optics.flash({now:0,cause:'manual'});
  for(const now of [.1,.2,.3,.4,.5]){
    const value=optics.sample({now,reducedFlashes:true,aiming:true});assert.ok(value>0&&value<=.28);
    assert.equal(value,optics.sample({now,reducedFlashes:true,aiming:true}));
  }
  assert.equal(optics.sample({now:YAUTJA_MASK_FLASH_DURATION_V267}),0);assert.equal(optics.firedAt,null);
});

test('remote adoption keeps source age instead of restarting a pulse at receipt time',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics,1.3);
  assert.equal(optics.adopt({token:1,at:1,now:1.3}),true);
  assert.equal(optics.firedAt,1);
  assert.equal(optics.sample({now:1.3,automatic:false}),yautjaMaskFlashV267({maskId:'jungle',firedAt:1,now:1.3,automatic:false}));
  assert.ok(optics.sample({now:1.3})>0);
  assert.equal(optics.adopt({token:1,at:1,now:1.4}),false);assert.equal(optics.firedAt,1);
});

test('rejected absent, unknown and Feral mask events stay consumed after a valid equip',()=>{
  for(const [maskId,worn] of [['jungle',false],['feral',true],['unregistered-mask',true]]){
    const optics=createYautjaMaskOpticsV270();bind(optics,1,maskId,worn);
    assert.equal(optics.adopt({token:'a',at:1,now:1}),false);
    bind(optics,1.1,'city',true);assert.equal(optics.adopt({token:'a',at:1,now:1.1}),false);
    assert.equal(optics.adopt({token:'renamed-old-event',at:1,now:1.1}),false);assert.equal(optics.sample({now:1.1}),0);
    assert.equal(optics.adopt({token:'b',at:1.2,now:1.3}),true);assert.equal(optics.event.maskId,'city');
  }
});

test('expired and future remote events cannot be resurrected by another snapshot',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics,2);
  assert.equal(optics.adopt({token:'expired',at:0,now:2}),false);
  assert.equal(optics.adopt({token:'future',at:3,now:2}),false);
  bind(optics,3.1);assert.equal(optics.adopt({token:'future',at:3,now:3.1}),false);
  assert.equal(optics.adopt({token:'same-anchor',at:3,now:3.1}),false);
  assert.equal(optics.adopt({token:'next',at:3.2,now:3.3}),true);assert.equal(optics.firedAt,3.2);
});

test('pause, mask replacement and clock rewind retain the remote watermark',()=>{
  const optics=createYautjaMaskOpticsV270();bind(optics,5.1);optics.adopt({token:'five',at:5,now:5.1});
  optics.clear();bind(optics,5.2,'city');assert.equal(optics.adopt({token:'five',at:5,now:5.2}),false);
  bind(optics,1);assert.equal(optics.adopt({token:'old-other-token',at:.9,now:1}),false);assert.equal(optics.sample({now:1}),0);
  assert.equal(optics.flash({now:1,cause:'manual'}),true); // New local timeline remains usable.
  assert.equal(optics.sample({now:NaN}),0);bind(optics,5.3);
  assert.equal(optics.adopt({token:'five-again',at:5,now:5.3}),false);
  assert.equal(optics.adopt({token:'six',at:6,now:6.1}),true);
});

test('remote watermarks and local pulses are isolated per actor',()=>{
  const a=createYautjaMaskOpticsV270(),b=createYautjaMaskOpticsV270();bind(a,2);bind(b,2);
  assert.equal(a.adopt({token:'shared-token',at:2,now:2}),true);a.clear();
  assert.equal(b.adopt({token:'shared-token',at:2,now:2}),true);
  assert.equal(a.sample({now:2.1}),0);assert.ok(b.sample({now:2.1})>0);
});
