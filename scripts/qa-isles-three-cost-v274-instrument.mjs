/** Additive, reversible QA probes of the actual bundled Three implementation.
 * No source on disk is rewritten. The original commands retain their order. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {instrumentIslesSourceV273} from './qa-isles-v273-render-profile-instrument.mjs';

const sha=value=>createHash('sha256').update(value).digest('hex');
const enginePath='node_modules/three/build/three.module.js';
export function instrumentThreeCostV274(path,original){
  const prior=instrumentIslesSourceV273(path,original);
  let contents=prior.contents;const operations=[];
  const around=(name,anchor,before='',after='')=>{
    assert.equal(contents.split(anchor).length-1,1,`${path}: unique V274 ${name} anchor required`);
    contents=contents.replace(anchor,before+anchor+after);
    operations.push({name,anchor,before,after,anchorSha256:sha(anchor),insertedSha256:sha(before+after)});
  };
  if(path==='app/game/isles/islesSceneV1.ts'){
    around('observe actual renderer','  const renderer = new WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});','',
      '\n  (globalThis as any).__islesThreeCostV274.observeRenderer(renderer);');
    around('observe actual cloak uniform','        cloakUniforms.uIslesCloak.value=effect.cloakAmount;cloakUniforms.uIslesCloakDistortion.value=effect.refractionPx;cloakUniforms.uIslesCloakTime.value=state.seconds;','',
      '\n        (globalThis as any).__islesThreeCostV274.localCloak(entity.id,cloakUniforms.uIslesCloak.value);');
  }else if(path===enginePath){
    const probe='globalThis.__islesThreeCostV274';
    const stage=(name,anchor)=>around(name,anchor,`${probe}.beginStage(${JSON.stringify(name)});\n`, `\n${probe}.endStage(${JSON.stringify(name)});`);
    stage('matrix.scene','\t\t\tif ( scene.matrixWorldAutoUpdate === true ) scene.updateMatrixWorld();');
    stage('matrix.camera','\t\t\tif ( camera.parent === null && camera.matrixWorldAutoUpdate === true ) camera.updateMatrixWorld();');
    stage('project.culling.geometry','\t\t\tprojectObject( scene, camera, 0, _this.sortObjects );');
    stage('renderList.sort','\t\t\t\tcurrentRenderList.sort( _opaqueSort, _transparentSort );');
    around('shadow pass','\t\t\tshadowMap.render( shadowsArray, scene, camera );',
      `${probe}.beginShadows(_this,shadowsArray);\n`, `\n${probe}.endShadows(_this,shadowsArray);`);
    stage('lights.setup','\t\t\t\tcurrentRenderState.setupLights();');
    stage('lights.view','\t\t\tconst { opaque: opaqueObjects, transmissive: transmissiveObjects, transparent: transparentObjects } = currentRenderList;\n\n\t\t\tcurrentRenderState.setupLightsView( camera );');
    stage('color.opaque','\t\t\tif ( opaqueObjects.length > 0 ) renderObjects( opaqueObjects, scene, camera );');
    stage('color.transmissive','\t\t\tif ( transmissiveObjects.length > 0 ) renderObjects( transmissiveObjects, scene, camera );');
    stage('color.transparent','\t\t\tif ( transparentObjects.length > 0 ) renderObjects( transparentObjects, scene, camera );');
    stage('target.resolve','\t\t\t\ttextures.updateMultisampleRenderTarget( _currentRenderTarget );');
    stage('target.mipmap','\t\t\t\ttextures.updateRenderTargetMipmap( _currentRenderTarget );');
  }
  if(!operations.length&&!prior.audit)return{contents,audit:null};
  let recovered=contents;
  for(const operation of [...operations].reverse()){
    const replacement=operation.before+operation.anchor+operation.after;
    assert.equal(recovered.split(replacement).length-1,1,`${path}: inverse V274 ${operation.name} must be unique`);
    recovered=recovered.replace(replacement,operation.anchor);
  }
  assert.equal(recovered,prior.contents,'V274 probes must recover exact V273 probe result');
  for(const operation of [...(prior.audit?.operations??[])].reverse())recovered=recovered.replace(operation.before+operation.anchor+operation.after,operation.anchor);
  assert.equal(recovered,original,'All additive probes must recover exact original bytes');
  return{contents,audit:{path,kind:'additive reversible V273 outer and V274 Three/GL probes',originalSha256:sha(original),
    transformedSha256:sha(contents),recoveredOriginalSha256:sha(recovered),priorV273:prior.audit,operations}};
}
