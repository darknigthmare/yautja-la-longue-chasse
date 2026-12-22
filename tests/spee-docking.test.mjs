import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {Scene,PerspectiveCamera,Matrix4,Vector3,Raycaster,DoubleSide} from 'three';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/docking';
    export * from './app/game/spee/launch';
    export {createShip,setShipFlying} from './app/game/spee/models';
    export {Hangar} from './app/game/spee/Hangar';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {DOCK_SECONDS,DOCK_FAST,dockingPose,dockingCamera,dockingInstruction,beginDocking,stepDocking,
  isDockingState,bayPose,BAY_CLEARANCE,SILL_Z,createShip,setShipFlying,Hangar}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const origin={x:83.45,y:408000,z:-35.214};
function prepare(){
  const s={ship:{...origin},origin:{x:0,y:0,z:0},elapsed:0,progress:.4,abort:true,fast:false,thrust:0};
  beginDocking(s);
  return s;
}
const ticks=DOCK_SECONDS*60;
const step=s=>{s.elapsed+=1/60;return stepDocking(s,1/60);};

test('The three braking legs, half-turn, skids and mechanical locks occur in the same order at 60 Hz',()=>{
  let last=-850;
  const prompts=new Set();
  for(let i=0;i<=ticks;i++){
    const p=dockingPose(i/ticks);
    prompts.add(dockingInstruction(i/ticks));
    assert.ok(p.z>=last-1e-8&&p.z<=0&&p.x>=0&&p.y>=0&&p.velocity>=0);
    if(p.z>=-145&&p.z<0)assert.ok(p.x===0&&p.y===BAY_CLEARANCE);
    if(Math.abs(p.z-SILL_Z)<7.1)assert.ok(p.gear===0&&p.door===0&&p.ramp===0&&p.turn===0);
    if(p.turn>0)assert.equal(p.z,0);
    if(p.y<BAY_CLEARANCE)assert.ok(p.gear===1&&p.z===0&&p.turn===1);
    if(p.clamps>0)assert.equal(p.y,0);
    if(p.door>0||p.ramp>0)assert.equal(p.clamps,1);
    if(i>0&&i<ticks){
      const a=dockingPose((i-.001)/ticks),b=dockingPose((i+.001)/ticks);
      assert.ok(Math.abs((b.z-a.z)*30000-p.velocity)<.001);
      assert.ok(Math.abs((b.y-a.y)*30000-p.vy)<.001);
      assert.ok(Math.abs((b.x-a.x)*30000-p.vx)<.001);
    }
    last=p.z;
  }
  assert.equal(prompts.size,8);
  assert.equal(dockingPose(0).velocity,0);
  assert.equal(dockingPose(0).yaw,Math.PI);
  const docked=dockingPose(1),launch=bayPose(0);
  for(const key of ['x','y','z','gear','door','ramp','power','shadow','clamps'])assert.equal(docked[key],launch[key]);
  assert.equal(bayPose(.96/7.5).clamps,0);
});

test('Abort retraces the same metres at any stage, even after a save, and acceleration changes only the clock',()=>{
  const s=prepare(),fast=prepare();
  fast.fast=true;
  const track=[];
  for(let i=0;i<ticks;i++){
    assert.ok(isDockingState(s));
    track.push(s.ship);
    if(i%DOCK_FAST===0)assert.ok(new Vector3().copy(s.ship).distanceTo(fast.ship)<1e-7);
    if(i%DOCK_FAST===0)assert.equal(step(fast),i+DOCK_FAST<ticks?'docking':'hangar');
    if([0,31,644,895,1120,1199].includes(i)){
      const copy=JSON.parse(JSON.stringify(s));
      assert.ok(isDockingState(copy));
      assert.equal(isDockingState({...copy,ship:{...copy.ship,y:copy.ship.y+1}}),false);
      assert.equal(isDockingState({...copy,thrust:99}),false);
      if(i)assert.equal(isDockingState({...copy,elapsed:0}),false);
      copy.abort=true;
      for(let j=i-1;j>=1;j--){
        assert.equal(step(copy),'docking');
        assert.ok(new Vector3().copy(copy.ship).distanceTo(track[j])<1e-7);
      }
      assert.equal(step(copy),'orbit');
      assert.deepEqual(copy.ship,origin);
      assert.ok(!copy.abort);
    }
    assert.equal(step(s),i+1===ticks?'hangar':'docking');
  }
  assert.deepEqual(fast.ship,s.ship);
  assert.deepEqual(s.ship,{x:0,y:0,z:0});
  assert.ok(Math.abs(fast.elapsed*DOCK_FAST-DOCK_SECONDS)<1e-7);
});

test('Actual skiff vertices stay in frame through the aperture, in landscape and portrait',t=>{
  const ship=createShip(),room=new Hangar(new Scene(),{});
  t.after(()=>room.dispose());
  room.departure(0,1,false);
  room.root.updateMatrixWorld(true);
  const berth=room.root.getObjectByName('clan-ship-berth');
  assert.ok(berth&&room.root.getObjectByName('clan-ship-carrier'));
  berth.traverse(o=>{if(o.isMesh)o.material.side=DoubleSide;});
  let lower=Infinity,upper=-Infinity,span=0,worst=0;
  const v=new Vector3(),ray=new Raycaster(),vp=new Matrix4(),local=new Matrix4();
  for(const aspect of [16/9,390/844,1/3]){
    const camera=new PerspectiveCamera(64,aspect,.04,2200);
    for(let i=0;i<=ticks;i+=5){
      const u=i/ticks,p=dockingPose(u),cam=dockingCamera(u,aspect);
      ship.position.set(p.x,p.y,p.z);
      ship.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
      setShipFlying(ship,p.power>0,false,true,p,33);
      camera.position.set(cam.x,cam.y,cam.z);
      v.set(cam.lookX,cam.lookY,cam.lookZ);
      camera.lookAt(v);camera.fov=cam.fov;
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      ship.updateMatrixWorld(true);
      if(aspect>1&&p.z> -35){
        ray.far=camera.position.distanceTo(v);
        ray.set(camera.position,v.sub(camera.position).normalize());
        assert.equal(ray.intersectObject(berth,true).length,0,'Eye unobstructed at '+i/60+' s');
      }
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      ship.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        local.multiplyMatrices(vp,obj.matrixWorld);
        const a=obj.geometry.attributes.position;
        for(let k=0;k<a.count;k++){
          v.fromBufferAttribute(a,k).applyMatrix4(local);
          worst=Math.max(worst,Math.abs(v.x),Math.abs(v.y));
          if(Math.abs(p.z-SILL_Z)<8){
            v.fromBufferAttribute(a,k).applyMatrix4(obj.matrixWorld);
            lower=Math.min(lower,v.y);upper=Math.max(upper,v.y);span=Math.max(span,Math.abs(v.x));
          }
        }
      });
    }
  }
  assert.ok(lower>2.8&&upper<7.1&&span<5&&worst<.95);
  room.departure(0,0,true);
  assert.ok(!berth.visible&&!room.root.getObjectByName('clan-ship-carrier').visible);
  t.diagnostic('Aperture · y '+lower.toFixed(3)+'–'+upper.toFixed(3)+' m · half-span '+span.toFixed(3)+' m · worst NDC '+worst.toFixed(3));
});

test('A free-flight skiff returns to its own moving berth, aborts back to space and resumes mid-turn from the flight archive',async()=>{
  const bundle=await build({stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {pilotSpace,createSpeeState,act,step,isSpeeState,rate,neutral} from './app/game/spee/simulation';
    export {berthOffset} from './app/game/spee/space';
    export {createSpeeStore} from './app/game/spee/storage';
  `},bundle:true,format:'esm',platform:'node',write:false});
  const {pilotSpace,createSpeeState,act,step:advance,isSpeeState,rate,neutral,berthOffset,createSpeeStore}=
    await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const still=neutral(),s=createSpeeState();
  assert.ok(pilotSpace(s,'free',{lat:46.41,lon:6.53}));
  s.space.carrier.heading=.4;
  s.space.carrier.altitude=525000;
  const carrier={...s.space.carrier};
  const until=phase=>{
    for(let i=0;i<10000&&s.phase!==phase;i++)advance(s,still);
    assert.equal(s.phase,phase);
    assert.ok(isSpeeState(s));
  };
  for(let i=0;i<240;i++)advance(s,{...still,forward:1});
  act(s,'interact');
  assert.equal(s.phase,'cockpit');
  act(s,'interact');
  until('space');
  assert.ok(s.space.skiff);
  for(let i=0;i<90;i++)advance(s,still);
  act(s,'recall');
  until('docking');
  const start=berthOffset(s.space.skiff,s.space.carrier);
  assert.ok(new Vector3().copy(s.ship).distanceTo(start)<.01);
  const approach={...s.space.skiff};
  for(let i=0;i<653;i++)advance(s,still);
  assert.ok(Math.abs(s.ship.z-SILL_Z)<2);
  assert.equal(isSpeeState({...s,ship:null}),false);
  assert.equal(isSpeeState({...s,ship:{...s.ship,y:0}}),false);
  const reversal=s.physical;
  act(s,'back');
  assert.ok(s.abort);
  act(s,'fast');
  assert.equal(rate(s),DOCK_FAST);
  until('space');
  assert.ok(Math.abs(s.physical-reversal-653/60)<1e-6);
  assert.deepEqual(s.space.skiff,approach);
  act(s,'recall');
  until('docking');
  const epoch=s.physical;
  act(s,'fast');
  for(let i=0;i<114;i++)advance(s,still);
  assert.ok(dockingPose(s.progress).turn>.49&&dockingPose(s.progress).turn<.51);
  const store=createSpeeStore('dock');
  const copy=(await store.previewImport(await store.exportSave(s))).state;
  store.cancelImport();
  assert.deepEqual(copy,s);
  for(let i=0;i<36;i++){advance(s,still);advance(copy,still);}
  assert.deepEqual(copy,s);
  assert.ok(isSpeeState(s)&&s.phase==='hangar'&&!s.space.skiff);
  assert.ok(Math.abs(s.physical-epoch-DOCK_SECONDS)<.00001);
  assert.deepEqual(s.space.carrier,carrier);
  assert.equal(s.player.z,1);
  assert.equal(s.player.y,1);
});
