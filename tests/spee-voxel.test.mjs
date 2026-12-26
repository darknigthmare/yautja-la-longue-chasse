import test from 'node:test';
import assert from 'node:assert/strict';
import {editVolume,validVolume,voxelSample,volumeGrid,span} from '../app/game/spee/voxel.ts';

const aim=(d,t=0,yaw=0,pitch=0,floor=-5.2)=>({d,t,yaw,pitch,floor});
const carve=(v,...a)=>{
  const result=editVolume(v,aim(...a),99042,'carve');
  assert.equal(typeof result,'object',String(result));
  return result;
};
test('bore replays the same pocket after a reload and keeps its vertical layers independent',()=>{
  let v=carve(undefined,-1.7);
  const initial=volumeGrid(v);
  assert.equal(initial.caverns,0);
  v=carve(v,3);
  assert.ok(volumeGrid(v).caverns);
  assert.equal(initial.caverns,0);
  assert.deepEqual(volumeGrid(v),volumeGrid(structuredClone(v)));
  const bits=0xfff00fff;
  const bottom=span(bits,-9.2),top=span(bits,-4.2);
  assert.ok(bottom.ceiling<top.floor);
  assert.equal(span(bits,-5.7),undefined);
  assert.ok(voxelSample(v,7,0,-5.2));
});
test('downward drill forms steps and lateral motion opens a separate side route',()=>{
  let v=carve(undefined,-1);
  v=carve(v,2,0,Math.PI/2,-.8);
  const a=voxelSample(v,2,4.1,-5.2);
  assert.ok(a.floor< -5.2);
  assert.equal(voxelSample(v,2,-4,-5.2),undefined);
  assert.ok(a.ceiling-a.floor>=2.5);
  assert.ok(validVolume(v));
});
test('bad or detached replay records cannot introduce arbitrary air columns',()=>{
  for(const strokes of [[],[NaN],[null],[-1],[3*2**24],[0],Array(65).fill(0)]){
    assert.equal(validVolume({seed:0,strokes}),false);
  }
  const v=carve(undefined,-1);
  assert.equal(validVolume({...v,fall:0}),false);
  assert.equal(validVolume({...v,seed:-1}),false);
  assert.equal(validVolume({...v,extra:1}),false);
  assert.equal(typeof editVolume(v,aim(100,0),1,'carve'),'string');
  assert.equal(typeof editVolume(v,aim(-3,1.8,.98),1,'carve'),'string');
});
test('a collapse requires a clear shot and a separate, nearby removal action',()=>{
  const v=carve(carve(undefined,-1),2);
  assert.equal(typeof editVolume(v,aim(2,0,Math.PI),0,'collapse'),'string');
  const blocked=editVolume(v,aim(2),0,'collapse');
  assert.equal(typeof blocked,'object');
  assert.ok(validVolume(blocked));
  assert.equal(typeof editVolume(blocked,aim(2),0,'carve'),'string');
  assert.equal(typeof editVolume(blocked,aim(2),0,'collapse'),'string');
  assert.equal(typeof editVolume(blocked,aim(-2),0,'clear'),'string');
  assert.deepEqual(editVolume(blocked,aim(2),0,'clear'),v);
});
