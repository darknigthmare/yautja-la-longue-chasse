import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {VisibilityPass} from '../app/game/spee/VisibilityPass.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';

test('Sustained frame pressure trades mesh detail for time and recovers with a longer guard',t=>{
  const v=new Visibility();
  t.after(()=>v.dispose());
  const step=(count,dt,mode='auto')=>{
    for(let i=0;i<count;i++){
      const before=v.detailScale;
      v.adapt(dt,mode);
      assert.ok(Math.abs(v.detailScale-before)<.04001);
    }
    return v.stats.pressure;
  };
  assert.equal(step(14,1/24),0);
  assert.equal(step(1,1/24),1);
  assert.equal(v.stats.uploadBudget,256*1024);
  assert.equal(step(14,1/24),1);
  assert.equal(step(25,1/24),2);
  assert.equal(v.detailScale,1.6);
  assert.equal(v.stats.uploadBudget,128*1024);
  assert.equal(v.lod('male',20,[24,48]),1);
  assert.equal(step(40,0),2);
  assert.equal(step(40,4),2);
  assert.equal(step(119,1/60),2);
  assert.equal(step(120,1/60),1);
  assert.equal(step(30,1/60),0);
  assert.equal(v.detailScale,1);
  assert.equal(v.lod('male',20,[24,48]),0);
  assert.equal(v.stats.uploadBudget,512*1024);
  assert.equal(step(65,1/60,'eco'),2);
  assert.equal(v.detailScale,1.6);
  assert.equal(step(65,1/24,'high'),0);
  assert.equal(v.detailScale,1);
});

test('Eco budgets apply to hidden neighbours and high-altitude morphs while touchdown keeps its finest grid',t=>{
  const v=new Visibility(),camera=new T.PerspectiveCamera(60,1,.05,160000);
  const ground=new PlanetGround(),sun=new T.Vector3(0,1,0),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(15000*3),3));
  t.after(()=>{v.dispose();ground.dispose();geo.dispose();});
  const f={lat:24.3,lon:9.5,speed:0,time:1,heading:0,jd:2451545,thermal:false};
  const altitude=surfaceHeight(f.lat,f.lon);
  const step=(agl,mode)=>{
    for(let i=0;i<60;i++)v.adapt(1/60,mode);
    camera.position.y=altitude+agl+2;
    v.begin(camera);
    v.buffer(geo,false);
    assert.equal(v.stats.staged,mode==='eco'?0:1);
    ground.update({...f,agl,altitude:altitude+agl,onFoot:agl===0},sun,1,v);
    v.finish();
    return ground.stats.active;
  };
  const walk=step(0,'high'),flight=step(180,'high');
  assert.equal(step(180,'eco'),flight-1);
  assert.equal(step(0,'eco'),walk);
  assert.equal(step(180,'high'),flight);
});

const bounds=x=>new T.Box3(new T.Vector3(x-1,-1,-11),new T.Vector3(x+1,1,-9));

test('Query queue never waits and never hides with a stale camera, result or replacement box',t=>{
  let available=false,reads=0,live=0,current=null;
  const gl={
    drawingBufferWidth:400,drawingBufferHeight:400,
    QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
    getQuery:()=>current,isContextLost:()=>false,
    createQuery:()=>{live++;return {};},
    beginQuery:(_,q)=>{assert.equal(current,null);current=q;},
    endQuery:()=>{assert.ok(current);current=null;},
    deleteQuery:()=>{live--;},
    getQueryParameter:(_,field)=>{
      if(field===2)return available;
      assert.equal(field,3);
      assert.ok(available,'no early read');
      reads++;return false;
    },
  };
  const r={getContext:()=>gl,autoClear:true,info:{autoReset:true},render(scene){
    for(const mesh of scene.children)if(mesh.visible){mesh.onBeforeRender();mesh.onAfterRender();}
  }};
  const pass=new VisibilityPass(r),camera=new T.PerspectiveCamera(60,1,.1,1000);
  t.after(()=>pass.dispose());
  const keys=Array.from({length:31},()=>({}));
  const step=(n=keys.length,box=bounds(0),scale=1)=>{
    pass.begin(camera,true,scale);
    const results=keys.slice(0,n).map(k=>pass.visible(k,box));
    pass.end();
    assert.equal(pass.stats.pending,live);
    assert.ok(live<=18&&r.autoClear&&r.info.autoReset&&!current);
    return results;
  };
  assert.ok(step().every(Boolean));
  step(31,undefined,1.6);
  assert.equal(pass.stats.queries,3);
  for(let i=0;i<6;i++)assert.ok(step().every(Boolean));
  assert.equal(reads,0);
  assert.equal(live,18);
  pass.invalidate();
  assert.equal(live,0);
  step(1);
  available=true;
  assert.equal(step(1)[0],false);
  available=false;
  for(let i=0;i<7;i++)step(1);
  assert.ok(step(1)[0]);
  available=true;
  step(1);step(1);
  assert.ok(step(1,bounds(3))[0]);
  assert.equal(step(1,bounds(3))[0],false);
  camera.fov=65;camera.updateProjectionMatrix();
  assert.ok(step(1,bounds(3))[0]);
  assert.equal(live,0);
  step(1);
  gl.drawingBufferHeight++;
  assert.ok(step(1)[0]);
  assert.equal(live,0);
  gl.isContextLost=()=>true;
  assert.ok(step(1)[0]);
  assert.equal(live,0);
});

test('A stressed display above one megapixel skips the depth copy and keeps native queries',t=>{
  const gl={
    drawingBufferWidth:1920,drawingBufferHeight:1080,
    getQuery:()=>null,isContextLost:()=>false,createQuery:()=>({}),deleteQuery:()=>{},
    getQueryParameter:()=>false,beginQuery:()=>{},endQuery:()=>{},
  };
  const pass=new VisibilityPass({getContext:()=>gl,autoClear:true,info:{autoReset:true},render(){}});
  t.after(()=>pass.dispose());
  let submissions=0;
  pass.depth.submit=()=>{submissions++;return false;};
  const camera=new T.PerspectiveCamera(60,1,.1,1000);
  const keys=Array.from({length:50},()=>({}));
  const step=scale=>{
    pass.begin(camera,true,scale);
    for(const key of keys)pass.visible(key,bounds(0));
    pass.end();
  };
  for(let i=0;i<4;i++)step(1.6);
  assert.equal(submissions,0);
  assert.equal(pass.stats.queries,3);
  step(1);
  assert.equal(submissions,1);
});

test('Without GPU queries the frustum still culls and near boxes still draw',t=>{
  const pass=new VisibilityPass({}),c=new T.PerspectiveCamera(60,1,.1,1000);
  t.after(()=>pass.dispose());
  pass.begin(c);
  assert.ok(pass.visible({},bounds(0)));
  assert.equal(pass.visible({},bounds(50)),false);
  assert.ok(pass.visible({},bounds(0).translate(new T.Vector3(0,0,10))));
  pass.end();
  assert.equal(pass.stats.frustum,1);
  assert.equal(pass.stats.queries+pass.stats.depth.bytes,0);
});
