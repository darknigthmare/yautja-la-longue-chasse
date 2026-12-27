import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {build} from "esbuild";

const {outputFiles} = await build({stdin:{contents:`
  export * from "./app/game/fps/fpsCinderMemoryV1";
  export {fpsWeaponImpulseV1} from "./app/game/fps/fpsWeaponFinishV1";
  export {FPS_REFERENCE_VIEWMODEL_ART_V1 as views} from "./app/game/fps/fpsReferenceViewmodelsV1";
  export {resolveFpsHandsLayoutV1,projectFpsHandsPointV1} from "./app/game/fps/fpsHandsV1";
`,resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",write:false});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));

test("three independent Cinder scenes have local art, no duplicate clue and exactly three stops",async()=>{
  const scenes=game.cinderMemories;
  assert.equal(scenes.length,3);
  assert.equal(new Set(scenes.map(x=>x.sky)).size,3);
  assert.equal(new Set(scenes.flatMap(x=>x.clues)).size,9);
  assert.match(scenes[0].object,/beacon/);
  assert.ok(scenes[1].object);
  for(const scene of scenes){
    assert.equal(scene.clues.length,3);
    for(const src of [scene.sky,scene.object].filter(Boolean))await access("public"+src);
  }
  assert.deepEqual(game.observations.map(t=>game.cinderMoment(t).beat),[0,1,2]);
});

test("seeking cannot finish a fragment early or escape the local playback clock",()=>{
  for(const seconds of [-12,Infinity,NaN])assert.deepEqual(game.cinderMoment(seconds),{beat:0,time:0,phase:"link"});
  assert.equal(game.cinderMoment(2.299).beat,0);
  assert.equal(game.cinderMoment(2.3).beat,1);
  assert.equal(game.cinderMoment(4.85).beat,2);
  assert.equal(game.cinderMoment(game.memoryLength-.01).phase,"echo");
  assert.deepEqual(game.cinderMoment(99),{time:game.memoryLength,beat:2,phase:"end"});
});

test("all registered bores need a real release, then return to the same rest position",()=>{
  const bores=game.views.filter(v=>v.sourceBore);
  assert.equal(bores.length,30);
  const responses=new Set();
  for(const {id} of bores){
    const sample=(shotAge,reducedMotion=false)=>game.fpsWeaponImpulseV1(id,{attack:.5,shotAge,surface:{reducedMotion}});
    for(const age of [undefined,0,-.01,Infinity,NaN,.5,2])assert.equal(sample(age),0,id);
    assert.equal(sample(.04,true),0,id);
    assert.ok(sample(.04)>sample(.175),id);
    assert.ok(sample(.175)>0,id);
    responses.add(sample(.04));
  }
  assert.equal(responses.size,10);
  assert.equal(game.fpsWeaponImpulseV1("classic-reference-sword-v2",{attack:.42}),.42);
});

test("Burner muzzle, breech and selected target stay collinear in both aspects throughout recoil",()=>{
  for(const [w,h] of [[1280,720],[390,844],[640,480]]){
    const aim={x:.52,y:.45};
    const frame={appearance:{},weaponId:"rifle",modelId:"broken-tusk-rifle-neca",seconds:1,attack:.4,charge:0,aim};
    const layout=age=>game.resolveFpsHandsLayoutV1({...frame,shotAge:age},w,h);
    const rest=layout(undefined).foreground.transform;
    for(const age of [0,.03,.056,.12,.19,.3,.44]){
      const {foreground:fg,camera}=layout(age);
      assert.equal(fg.framingStatus,"ready");
      const [a,b]=[fg.boreRear,fg.muzzle].map(p=>game.projectFpsHandsPointV1(p,camera));
      const dx=b.x-a.x,dy=b.y-a.y;
      const error=Math.abs((aim.x*w-a.x)*dy-(aim.y*h-a.y)*dx)/Math.hypot(dx,dy);
      assert.ok(error<.01,`drift of ${error} pixels`);
      assert.ok((aim.x*w-b.x)*dx+(aim.y*h-b.y)*dy>0);
      if(age===0||age>=.41)assert.deepEqual(fg.transform,rest);
    }
    assert.notDeepEqual(layout(.057).foreground.transform,rest);
  }
});
