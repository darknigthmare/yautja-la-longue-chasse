import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export * from './app/game/fps/fpsReferenceViewmodelsV1'; export {projectFpsHandsPointV1,resolveFpsHandsLayoutV1,drawFpsHandsV1} from './app/game/fps/fpsHandsV1';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const registration={id:'unit-authored-rifle',family:'classic',mode:'rifle',visualIds:['broken-tusk-rifle-neca'],states:['default'],
  src:'/game/assets/fps/reference-v1/unit-only.png',width:1024,height:1536,crop:[0,0,1024,1536],sourceAim:[512,612],
  sourceBore:{rear:[800,900],muzzle:[650,750],uncertaintyPx:0},
  hands:{left:{grip:[360,800],wrist:[320,1000],cutBoundary:[[0,1535],[300,1535]]},right:{grip:[700,850],wrist:[780,1080],cutBoundary:[[700,1535],[1023,1535]]}},
  status:'generated-unvalidated',depiction:'original-viewmodel-study-not-certified-1to1'};
const selection={family:'classic',activeItem:{kind:'weapon',id:'rifle',modelId:'broken-tusk-rifle-neca'},visualIds:['broken-tusk-rifle-neca'],mounts:['hand-grip'],state:'default',held:true};
const project=(p,c)=>m.projectFpsHandsPointV1(p,c);
const camera=(width,height)=>({width,height,focal:Math.min(height,width*.75)/(2*Math.tan(55*Math.PI/360))});

test('complete foregrounds match closed native identity, family, possession and deployment without changing their owner',()=>{
  const before=JSON.stringify(selection);
  assert.equal(m.selectFpsReferenceViewmodelV1(selection,[registration]),registration);
  for(const override of [{family:'feral'},{visualIds:['fugitive-lab-rifle-neca']},{held:false},{state:'folded'},{mounts:['shoulder-cannon']},
    {activeItem:{kind:'gear',id:'netgun'}}]) assert.equal(m.selectFpsReferenceViewmodelV1({...selection,...override},[registration]),null);
  for(const src of ['https://example.org/a.png','/game/assets/fps/../../private.png','/game/assets/fps/a.png?url=private'])
    assert.equal(m.selectFpsReferenceViewmodelV1(selection,[{...registration,src}]),null);
  assert.equal(JSON.stringify(selection),before);
});

test('the wrist computer requires an actual shoulder cannon but remains independent from thrown-hand possession',()=>{
  const art={...registration,id:'unit-controller',mode:'wrist-computer',visualIds:undefined,mount:'shoulder-cannon',itemIds:['plasma-caster'],sourceBore:undefined};
  const cannon={...selection,activeItem:{kind:'weapon',id:'plasma-caster'},visualIds:['legacy-caster'],mounts:['shoulder-cannon'],held:false};
  assert.equal(m.selectFpsReferenceViewmodelV1(cannon,[art]),art);
  assert.equal(m.selectFpsReferenceViewmodelV1({...cannon,mounts:['hand-grip']},[art]),null);
  assert.equal(m.selectFpsReferenceViewmodelV1({...cannon,activeItem:{kind:'gear',id:'netgun'}},[art]),null);
});

test('medical foregrounds require the host-owned accepted medical action and do not invent an equipped healing weapon',()=>{
  const art={...registration,id:'unit-medicomp',mode:'medicomp',visualIds:undefined,medicalPhases:['prepare','apply'],sourceBore:undefined};
  assert.equal(m.selectFpsReferenceViewmodelV1(selection,[art]),null);
  for(const phase of ['prepare','apply']){
    const input={...selection,held:false,medicalAction:{kind:'medicomp',phase,progress:.4}},before=JSON.stringify(input);
    assert.equal(m.selectFpsReferenceViewmodelV1(input,[art]),art);assert.equal(JSON.stringify(input),before);
  }
  for(const action of [{kind:'medicomp',phase:'apply',progress:NaN},{kind:'medicomp',phase:'apply',progress:2},{kind:'medicomp',phase:'fake',progress:.5}])
    assert.equal(m.selectFpsReferenceViewmodelV1({...selection,medicalAction:action},[art]),null);
});

test('the complete authored perspective keeps its measured bore and two continuous arms together in landscape and portrait',()=>{
  for(const [w,h] of [[640,480],[1280,720],[390,608],[390,844]]){
    const c=camera(w,h),layout=m.layoutFpsReferenceViewmodelV1(registration,selection,c,{x:.5,y:.44});
    assert.equal(layout.framingStatus,'ready');
    const a=project(layout.boreRear,c),b=project(layout.muzzle,c),aim=layout.aimPixels;
    assert.ok(Math.abs((aim.x-a.x)*(b.y-a.y)-(aim.y-a.y)*(b.x-a.x))<1e-6);
    assert.ok((aim.x-b.x)*(b.x-a.x)+(aim.y-b.y)*(b.y-a.y)>0,'target is beyond the authored mouth, not behind it');
    for(const hand of Object.values(layout.hands)){
      const grip=project(hand.grip,c);assert.ok(grip.x>0&&grip.x<w&&grip.y>0&&grip.y<h);
      const cuts=hand.cutBoundary.map(p=>project(p,c));assert.ok(cuts.every(p=>p.y>h),'the complete measured cut leaves the canvas');
    }
    const q=layout.quad.map(p=>project(p,c));
    assert.ok(Math.abs(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)/1024-Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)/1536)<1e-9,'one uniform scale for hands, weapon and bracer');
  }
});

test('controllers and medical tools stay body-relative when the cannon reticle moves',()=>{
  for(const mode of ['wrist-computer','medicomp']){
    const art={...registration,mode,sourceBore:undefined},c=camera(1280,720);
    const a=m.layoutFpsReferenceViewmodelV1(art,selection,c,{x:.3,y:.2},{x:.5,y:.44});
    const b=m.layoutFpsReferenceViewmodelV1(art,selection,c,{x:.72,y:.39},{x:.5,y:.44});
    assert.deepEqual(a.quad,b.quad);assert.deepEqual(a.hands,b.hands);
    assert.notDeepEqual(a.aimPixels,b.aimPixels);assert.deepEqual(a.anchorPixels,b.anchorPixels);
    assert.equal(a.muzzle,null);assert.equal(a.boreRear,null,'a controller panel cannot become a cannon bore');
  }
});

test('a complete image with no honest fit is explicitly unresolved instead of stretching or hiding a hand',()=>{
  const art={...registration,hands:{left:{...registration.hands.left,cutBoundary:[[0,640],[1023,640]]},right:registration.hands.right}};
  const layout=m.layoutFpsReferenceViewmodelV1(art,selection,camera(390,844),{x:.5,y:.44});
  assert.equal(layout.framingStatus,'unresolved');
});

test('a loaded complete foreground paints once and excludes separate hand/native layers; a missing bitmap falls back to the same native item',()=>{
  const frame={appearance:{bodyMorphId:'classic',armorStyleId:'classic'},weaponId:'rifle',modelId:'broken-tusk-rifle-neca',seconds:0,attack:0,charge:0},before=JSON.stringify(frame);
  const layout=m.resolveFpsHandsLayoutV1(frame,640,480),foreground=layout.foreground;
  assert.ok(foreground&&foreground.mode==='rifle'&&foreground.framingStatus==='ready','published default-rifle composition is selected');
  const source=layout.items[0].visual;
  const record=()=>{const draws=[];const ctx=new Proxy({canvas:{width:640,height:480},drawImage(image,...args){draws.push({src:image.src,args});}},{get:(target,key)=>key in target?target[key]:()=>{}});return{ctx,draws};};
  const ready=record();
  const receipt=m.drawFpsHandsV1(ready.ctx,frame,src=>src===foreground.src?{src,complete:true,naturalWidth:foreground.width,naturalHeight:foreground.height}:null);
  assert.equal(receipt.foregroundDrawn,true);assert.equal(receipt.foregroundSrc,foreground.src);
  assert.equal(ready.draws.length,1);assert.equal(ready.draws[0].src,foreground.src,'hands and rifle share one actual image paint');
  const fallback=record();
  const missing=m.drawFpsHandsV1(fallback.ctx,frame,src=>src===source.src?{src,complete:true,naturalWidth:source.width,naturalHeight:source.height}:null);
  assert.equal(missing.foregroundDrawn,false);assert.ok(fallback.draws.some(draw=>draw.src===source.src));
  assert.ok(fallback.draws.every(draw=>draw.src!==foreground.src));assert.equal(layout.items[0].sourceVisualId,'broken-tusk-rifle-neca');
  assert.equal(JSON.stringify(frame),before);
});
