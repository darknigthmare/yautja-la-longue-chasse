/** Integrity gates for the QA instrument itself; these are not gameplay tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {instrumentIslesSourceV273} from './qa-isles-v273-render-profile-instrument.mjs';
import {installIslesRenderProfileV273} from './qa-isles-v273-render-profile-runtime.mjs';

const boot=()=>{
  let time=0;
  const context=vm.createContext({window:{},performance:{timeOrigin:1_000_000,now:()=>time+=.005}});
  vm.runInContext(`(${installIslesRenderProfileV273.toString()})();`,context);
  return{api:context.window.__islesRenderProfileV273,tick:ms=>{time+=ms;}};
};
const scene={entities:[{id:'me'}],vision:'normal',night:false,seconds:0,yaw:0,zoomHalfHeight:10,target:{x:1,y:0,z:2},feet:{x:1,y:0,z:2}};
const info={autoReset:true,render:{calls:10,triangles:100,lines:0,points:0},memory:{geometries:4,textures:2}};

test('transformed sources preserve all original bytes and reject ambiguous anchors',async()=>{
  for(const path of ['app/game/IslesModeV1.tsx','app/game/isles/islesSceneV1.ts']){
    const source=await readFile(new URL('../'+path,import.meta.url),'utf8'),result=instrumentIslesSourceV273(path,source);
    assert.equal(result.audit.originalSha256,result.audit.recoveredOriginalSha256);
    assert.notEqual(result.audit.originalSha256,result.audit.transformedSha256);
    const anchor=result.audit.operations[0].anchor;
    assert.throws(()=>instrumentIslesSourceV273(path,source+'\n'+anchor),/unique/);
    assert.throws(()=>instrumentIslesSourceV273(path,source.replace(anchor,'')),/unique/);
  }
});

test('fixed windows count only completed renders and keep texture requests separate from callbacks',async()=>{
  const {api,tick}=boot();let forwarded=0;
  const receiver={},body={version:1,onUpdate:function(texture){assert.equal(this,receiver);assert.equal(texture,body);forwarded++;return 42;}};
  const optics={version:1,onUpdate:null},painter={canvas:{width:384,height:512},maskOpticsCanvas:{width:384,height:512},maskOpticsIntensity:0};
  api.observeTexture(body);api.observeTexture(optics);const finished=api.start();
  for(let index=0;index<135;index++){
    api.beginFrame(index*50);api.beginStage('entities');tick(2);api.endStage('entities');
    api.beginStage('scene.prepare');tick(1);api.endStage('scene.prepare');api.sceneState(scene,49);
    api.beginStage('scene.entities');api.nativeBegin('me',painter,body,optics);tick(10);api.nativePainted();
    body.version++; // inactive optics do not request an update in this scenario
    api.nativeEnd(painter,{maskWorn:true,pose:'idle',cloakAmount:0},0);api.endStage('scene.entities');
    api.beginPass('main');tick(30);assert.equal(body.onUpdate.call(receiver,body),42);api.endPass('main',info);
    api.renderCompleted((index+1)*45,false,false);api.endFrame();
  }
  await finished;const report=api.report();assert.equal(report.finished,true);assert.equal(report.completedFrames,135);assert.equal(report.errors.length,0);
  assert.equal(forwarded,135);
  for(const window of report.windows){assert.equal(window.warmup.length,15);assert.equal(window.frames.length,30);}
  const detail=report.windows[1];
  for(const frame of detail.frames){
    assert.equal(frame.completedRender,true);assert.equal(frame.textureRequests['me:body'],1);assert.equal(frame.textureRequests['me:optics'],0);
    assert.equal(frame.textureCallbacks['me:body'],1);assert.equal(frame.textureCallbacks['me:optics'],undefined);assert.equal(frame.callbacksByPass.main,1);
    assert.equal(frame.nativePainters[0].role,'local');assert.equal(frame.passes[0].triangles,100);assert.ok(frame.observerSelfMs>0);
  }
  assert.equal(Object.keys(report.windows[0].frames[0].stagesMs).length,0);
  assert.throws(()=>api.start(),/once/);
});

test('a stale render accumulator cannot create a complete sample',()=>{
  const {api}=boot();api.start();api.beginFrame(1);api.renderCompleted(0,false,false);api.endFrame();
  const report=api.report();assert.equal(report.finished,false);assert.equal(report.windows[0].completed,0);assert.ok(report.errors.length>0);
});

test('texture callback wrapper forwards exceptions without swallowing them',()=>{
  const {api}=boot(),original=new Error('original callback failure'),texture={version:1,onUpdate(){throw original;}};
  api.observeTexture(texture);assert.throws(()=>texture.onUpdate(texture),error=>error===original);
});
