/** Measurement-integrity gates, not gameplay or performance acceptance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {instrumentThreeCostV274} from './qa-isles-three-cost-v274-instrument.mjs';
import {installThreeCostV274} from './qa-isles-three-cost-v274-runtime.mjs';
import {installIslesRenderProfileV273} from './qa-isles-v273-render-profile-runtime.mjs';

test('all additive probes reverse exactly, including the actual bundled Three implementation',async()=>{
  for(const path of ['app/game/IslesModeV1.tsx','app/game/isles/islesSceneV1.ts','node_modules/three/build/three.module.js']){
    const source=await readFile(new URL('../'+path,import.meta.url),'utf8'),result=instrumentThreeCostV274(path,source);
    assert.equal(result.audit.originalSha256,result.audit.recoveredOriginalSha256);
    assert.notEqual(result.audit.originalSha256,result.audit.transformedSha256);
    if(result.audit.operations.length){const anchor=result.audit.operations[0].anchor;
      assert.throws(()=>instrumentThreeCostV274(path,source+'\n'+anchor),/unique/);
      assert.throws(()=>instrumentThreeCostV274(path,source.replace(anchor,'')),/unique/);}
  }
});

test('observer forwards every actual GL command and exception while separating shadow counters',async()=>{
  let time=0,commands=0;
  const context=vm.createContext({window:{},performance:{timeOrigin:1_000_000,now:()=>time+=.005}});
  const outer=installIslesRenderProfileV273.toString().replace('warmupFrames:15,sampleFrames:30','warmupFrames:2,sampleFrames:6');
  vm.runInContext(`(${outer})();(${installThreeCostV274.toString()})();`,context);
  const outerApi=context.window.__islesRenderProfileV273,api=context.window.__islesThreeCostV274;
  const originalError=new Error('original GL exception');
  class GL{
    drawElements(argument){assert.equal(this,gl);assert.equal(argument,17);commands++;time+=2;return 42;}
    getError(){throw originalError;}
  }
  const gl=new GL(),info={autoReset:true,render:{calls:0,triangles:0,lines:0,points:0},memory:{geometries:4,textures:2}};
  const renderer={getContext:()=>gl,info,shadowMap:{enabled:true,autoUpdate:true,needsUpdate:false,type:1}};
  const lights=[{id:1,shadow:{autoUpdate:true,needsUpdate:false,map:{width:2048,height:2048},matrix:{elements:[1,0,0,1]}}}];
  api.observeRenderer(renderer);assert.equal(commands,0);assert.throws(()=>gl.getError(),error=>error===originalError);
  const finished=api.start();
  for(let index=0;index<24;index++){
    outerApi.beginFrame(index*50);
    outerApi.sceneState({entities:[{id:'me',cloaked:false,hunterFrame:{cloakAmount:0}}],seconds:index,yaw:0,zoomHalfHeight:14,target:{x:1,y:0,z:2},feet:{x:1,y:0,z:2}},49);
    api.localCloak('me',0);
    info.render.calls=0;info.render.triangles=0;
    outerApi.beginPass('main');api.beginStage('matrix.scene');time+=1;api.endStage('matrix.scene');
    api.beginShadows(renderer,lights);assert.equal(gl.drawElements(17),42);info.render.calls+=1;info.render.triangles+=100;api.endShadows(renderer,lights);
    api.beginStage('color.opaque');assert.equal(gl.drawElements(17),42);info.render.calls+=1;info.render.triangles+=200;api.endStage('color.opaque');
    outerApi.endPass('main',info);outerApi.renderCompleted((index+1)*45,false,false);outerApi.endFrame();
  }
  await finished;const report=api.report(),outerReport=outerApi.report();
  assert.equal(commands,48,'Observer must neither omit nor add a GL command');
  assert.equal(report.errors.length,0);assert.equal(outerReport.errors.length,0);assert.equal(report.completedFrames,24);assert.equal(outerReport.completedFrames,24);
  for(const window of outerReport.windows){assert.equal(window.warmup.length,2);assert.equal(window.frames.length,6);}
  const detail=report.frames.filter(frame=>frame.detailed&&!frame.warmup);assert.equal(detail.length,6);
  for(const frame of detail){const pass=frame.passes[0];assert.equal(pass.shadowWork.calls,1);assert.equal(pass.shadowWork.triangles,100);
    assert.equal(pass.totalWork.calls,2);assert.equal(pass.totalWork.triangles,300);
    assert.equal(pass.gl['shadow:drawElements'].count,1);assert.equal(pass.gl['color.opaque:drawElements'].count,1);
    assert.ok(pass.stagesMs.shadow>=2);assert.equal(frame.local.cloakAmount,0);}
  assert.equal(Object.keys(report.frames[0].passes[0].gl).length,0);
  assert.throws(()=>api.start(),/once/);
});
