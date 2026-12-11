import assert from "node:assert/strict";
import test from "node:test";
import {build,stop} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesWeaponFeedbackV284';
  export * from './app/game/isles/islesWeaponEffectMeshV284';
  export * from './app/game/isles/islesRenderResourcesV270';
  export {weaponSonicConeContains} from './app/game/systems/weaponModelGameplay';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const activation=(kind="sonic",extra={})=>({kind,weapon:"wrist-gauntlet",modelId:"jotun-shock-gauntlet-phg",
  origin:{x:4,y:1.35,z:7},radius:9,targetIds:["human"],duration:.35,action:"activate",...extra});

test("accepted action feedback is isolated from mutable combat targets",()=>{
  const state=G.createIslesWeaponFeedbackV284(),event=activation();
  G.recordIslesWeaponActivationsV284(state,[event],3,.4);
  event.origin.x=400;event.targetIds.push("hidden");
  assert.equal(state.activations[0].origin.x,4);
  assert.deepEqual(state.activations[0].targetIds,["human"]);
  const snapshot=structuredClone(state),first=G.sampleIslesWeaponFeedbackV284(state,3.2);
  assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,3.2),first,"a paused/repeated render cannot advance the wave");
  assert.deepEqual(state,snapshot,"rendering cannot mutate combat or the feedback history");
  assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,2.9),[]);
  assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,4),[]);
});

test("cancelled guards and scout return events cannot manufacture ongoing activation effects",()=>{
  const state=G.createIslesWeaponFeedbackV284();
  G.recordIslesWeaponActivationsV284(state,[activation("shield"),activation("stabilizer"),
    activation("recon",{action:"returned"}),activation("recon",{action:"spent"}),activation("recon",{action:"recall"})],10,0);
  assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,10.1),[]);
  G.recordIslesWeaponActivationsV284(state,[activation("recon",{action:"pulse"})],10.1,0);
  assert.equal(G.sampleIslesWeaponFeedbackV284(state,10.2).length,1);
});

test("feedback history remains bounded and nonfinite events cannot reach GPU transforms",()=>{
  const state=G.createIslesWeaponFeedbackV284();
  for(let i=0;i<200;i++)G.recordIslesWeaponActivationsV284(state,[activation()],i,0);
  assert.equal(state.activations.length,32);assert.equal(state.serial,200);
  for(const event of [activation("sonic",{radius:Infinity}),activation("sonic",{origin:{x:NaN,y:0,z:0}})])
    G.recordIslesWeaponActivationsV284(state,[event],200,0);
  assert.equal(state.serial,200);assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,NaN),[]);
});

test("reduced motion keeps the readable range while intensity expires on simulation time",()=>{
  const state=G.createIslesWeaponFeedbackV284();G.recordIslesWeaponActivationsV284(state,[activation()],0,0);
  const early=G.sampleIslesWeaponFeedbackV284(state,.1,true)[0],late=G.sampleIslesWeaponFeedbackV284(state,.5,true)[0];
  assert.equal(early.effect.progress,1);assert.equal(late.effect.progress,1);assert.equal(early.effect.radius,9);
  assert.ok(late.effect.opacity<early.effect.opacity);assert.deepEqual(G.sampleIslesWeaponFeedbackV284(state,1,true),[]);
});

test("the native Three sonic arc agrees with the combat cone and the guard only covers the front",()=>{
  const resources=G.createIslesRenderResourcesV270(),effect={kind:"sonic",radius:9,progress:1,opacity:.5};
  const sonic=G.createIslesWeaponEffectMeshV284(effect,resources.scope(),material=>material);
  sonic.update(effect,0,0);
  const shape=sonic.object.children[0],{thetaStart,thetaLength}=shape.geometry.parameters;
  const inside=thetaStart+thetaLength/2,outside=thetaStart+thetaLength+.01;
  assert.equal(G.weaponSonicConeContains({x:0,y:0},{x:Math.cos(inside)*8,y:Math.sin(inside)*8},0,9),true);
  assert.equal(G.weaponSonicConeContains({x:0,y:0},{x:Math.cos(outside)*8,y:Math.sin(outside)*8},0,9),false);
  assert.equal(shape.scale.x,9);
  const shield=G.createIslesWeaponEffectMeshV284({...effect,kind:"shield"},resources.scope(),material=>material);
  const guard=shield.object.children[0];assert.equal(guard.geometry.parameters.thetaLength,Math.PI);
  assert.equal(guard.material.depthTest,true);assert.equal(guard.material.depthWrite,false);
  resources.dispose();assert.equal(resources.stats().resources,0);
});

test("render updates allocate no new GPU resources and removing the effect releases each resource once",()=>{
  const resources=G.createIslesRenderResourcesV270(),scope=resources.scope();
  const effect={kind:"targeting",radius:5,progress:.3,opacity:.5};
  const mesh=G.createIslesWeaponEffectMeshV284(effect,scope,material=>material),geometry=mesh.object.children[0].geometry,material=mesh.object.children[0].material;
  let geometryDisposals=0,materialDisposals=0;
  geometry.addEventListener("dispose",()=>geometryDisposals++);material.addEventListener("dispose",()=>materialDisposals++);
  const count=resources.stats().resources;
  for(let i=0;i<100;i++)mesh.update({...effect,progress:i/100},i/100,0);
  assert.equal(resources.stats().resources,count);
  scope.dispose();scope.dispose();mesh.update(effect,0,0);resources.dispose();
  assert.equal(geometryDisposals,1);assert.equal(materialDisposals,1);assert.equal(resources.stats().resources,0);
});
