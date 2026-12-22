import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const imports=`
  import * as T from 'three';
  import {VoyageSky,voyageBasis} from './app/game/spee/VoyageSky';
  import {destinationMarker} from './app/game/spee/VoyageMarker';
  import {SpaceTrails} from './app/game/spee/SpaceTrails';
  import {voyageFrame} from './app/game/spee/voyage';
  import {BODIES,BODY,position} from './app/game/spee/solar';
`;
const bundle=await build({stdin:{resolveDir:root,contents:imports+
  'export {T,VoyageSky,voyageBasis,voyageFrame,BODIES,position,destinationMarker};'},
  bundle:true,format:'esm',platform:'node',write:false,minify:true});
const {T,VoyageSky,voyageBasis,voyageFrame,BODIES,position,destinationMarker}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const jd=2461120+1/24;

test('SPEE · the heliocentric camera respects commanded pitch, yaw and roll',()=>{
  for(const [pitch,yaw,roll] of [[.5,2,-1],[-.26,4,.9],[Math.PI/2,1.3,2.1],[-Math.PI/2,2,-1]]){
    const attitude=new T.Quaternion().setFromEuler(new T.Euler(pitch,-yaw,-roll,'YXZ'));
    const up=new T.Vector3(0,1,0).applyQuaternion(attitude);
    const forward=new T.Vector3(0,0,-1).applyQuaternion(attitude);
    const basis=voyageBasis({forward,up});
    assert.ok(new T.Vector3(0,0,-1).applyQuaternion(basis).distanceTo(forward)<1e-12);
    assert.ok(new T.Vector3(0,1,0).applyQuaternion(basis).distanceTo(up)<1e-12);
    assert.ok(new T.Vector3(1,0,0).applyQuaternion(basis).distanceTo(forward.cross(up))<1e-12);
  }
});

test('SPEE · all body radii, ephemeris axes and camera offsets in pilot view',t=>{
  const maps={day:new T.Texture(),night:new T.Texture(),noise:new T.Texture()};
  const sky=new VoyageSky(maps);
  t.after(()=>sky.dispose());
  const c=new T.PerspectiveCamera(90,1);
  c.position.set(1,2,3);
  const drawn=[];
  const renderer={
    getDrawingBufferSize:s=>s.set(16,16),getPixelRatio:()=>1,clearDepth(){},
    render:(item,eye)=>{if(item.isMesh)drawn.push({item,far:eye.far});},
  };
  for(const body of BODIES){
    const {id,radius}=body;
    const center=new T.Vector3().copy(position(id,jd));
    const forward=new T.Vector3(0,0,-1),up=new T.Vector3(0,1,0);
    const v={forward,up,position:center.clone().add(new T.Vector3(0,0,3*radius)).sub(c.position)};
    const before=JSON.stringify(v);
    drawn.length=0;
    sky.render(renderer,c,v,jd,1.23);
    const {item,far}=drawn.at(-1);
    assert.ok(item.position.distanceTo(new T.Vector3(0,0,-3))<1e-6,id);
    assert.ok(Math.abs(far-10)<1e-6,id);
    assert.equal(item.scale.x,1,id);
    const reference=voyageFrame(id,jd);
    for(const axis of [new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]){
      const expected=reference.toWorld(axis);
      assert.ok(axis.applyQuaternion(item.quaternion).distanceTo(expected)<1e-9,id);
    }
    assert.equal(JSON.stringify(v),before);
  }
});

test('SPEE · occultation dims incident sunlight and leaves the shared maps alive',()=>{
  const maps={day:new T.Texture(),night:new T.Texture(),noise:new T.Texture()};
  let disposed=0;
  Object.values(maps).forEach(map=>map.addEventListener('dispose',()=>disposed++));
  const sky=new VoyageSky(maps);
  const c=new T.PerspectiveCamera(90,1);
  const renderer={getDrawingBufferSize:s=>s.set(16,16),getPixelRatio:()=>1,clearDepth(){},render(){}};
  const earth=new T.Vector3().copy(position('earth',jd));
  const outward=earth.clone().normalize();
  const v={forward:outward.clone().negate(),up:new T.Vector3(0,0,1),position:earth.clone()};
  v.position.addScaledVector(outward,6800000);
  sky.render(renderer,c,v,jd,0);
  assert.equal(sky.shadow,0);
  v.position.addScaledVector(outward,-13600000);
  sky.render(renderer,c,v,jd,1);
  assert.equal(sky.shadow,1);
  sky.dispose();
  assert.equal(disposed,0);
});

test('SPEE · projected targets use arrows behind the hull or outside the field of view',()=>{
  const cam=new T.PerspectiveCamera(60,16/9);
  const mark=(x,y,z,third=true)=>destinationMarker(new T.Vector3(x,y,z),cam,third,false);
  const ring=mark(.1,.25,-1);
  assert.equal(ring.arrow,false);
  assert.ok(Math.abs(ring.y-Math.sqrt(3)/4)<1e-12);
  const hull=mark(0,0,-1);
  assert.ok(hull.arrow&&hull.y>.32);
  assert.equal(mark(0,0,-1,false).arrow,false);
  const rear=mark(-1,.1,1);
  assert.ok(rear.arrow&&rear.x<0&&Math.cos(rear.angle)<0);
  assert.ok(mark(0,0,1).arrow);
  assert.ok(mark(1,0,0).arrow);
  const portrait=new T.PerspectiveCamera(73,410/760);
  assert.equal(destinationMarker(new T.Vector3(0,.224,-1),portrait,true,true).arrow,false);
});

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));
test('SPEE · WebGL measures the angular diameter in flight and draws jump effects without moving the pilot',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const source=await build({stdin:{resolveDir:root,contents:imports+`
    const renderer=new T.WebGLRenderer();
    renderer.setSize(480,270);
    const c=new T.PerspectiveCamera(60,480/270);
    const maps={day:new T.Texture(),night:new T.Texture(),noise:new T.Texture()};
    const sky=new VoyageSky(maps),trails=new SpaceTrails();
    const gl=renderer.getContext();
    const width=d=>{
      const v={position:new T.Vector3(0,0,d*BODY.sun.radius),forward:new T.Vector3(0,0,-1),up:new T.Vector3(0,1,0)};
      sky.render(renderer,c,v,2461120,0);
      const data=new Uint8Array(480*4);
      gl.readPixels(0,135,480,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
      let diameter=0;
      for(let x=0;x<480;x++)if(data[4*x]>225)diameter++;
      return diameter;
    };
    const close=width(3),far=width(6);
    const before=c.projectionMatrix.clone();
    trails.render(renderer,c,new T.Quaternion(),1,0,1);
    const fixed=c.projectionMatrix.equals(before)&&c.position.length()===0;
    const error=gl.getError();
    sky.dispose();trails.dispose();renderer.dispose();
    window.result={close,far,fixed,error};
  `},bundle:true,format:'iife',platform:'browser',write:false,minify:true});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))errors.push(m.text());});
  await page.addScriptTag({content:source.outputFiles[0].text});
  const result=await page.evaluate(()=>window.result);
  assert.deepEqual(errors,[]);
  assert.equal(result.error,0);
  assert.equal(result.fixed,true);
  for(const [d,actual] of [[3,result.close],[6,result.far]]){
    const predicted=270/Math.tan(Math.PI/6)/Math.sqrt(d*d-1);
    assert.ok(Math.abs(actual-predicted)<4,`measured ${actual} px vs ${predicted} px`);
  }
});
