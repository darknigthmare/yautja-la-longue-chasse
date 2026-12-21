import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/space';
    export * from './app/game/spee/simulation';
    export * from './app/game/spee/bayPilot';
    export {BAY_CLEARANCE} from './app/game/spee/launch';
    export {dockingPose,dockStart} from './app/game/spee/docking';
    export {createSpeeStore} from './app/game/spee/storage';
    export {BayCorridor} from './app/game/spee/BayCorridor';
    export {newVoyage} from './app/game/spee/voyage';
    export {newStarflight,STAR_SYSTEMS} from './app/game/spee/starflight';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,isSpeeState,act,step,pilotSpace,newStarflight,newVoyage,STAR_SYSTEMS,missionJD,neutral,spaceRate,bayInfo,bayHeading,
  berthPoint,dockingPose,dockStart,createSpeeStore,BayCorridor,GATES,CATCH_Z,OUTER_Z,BAY_CLEARANCE}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const idle=neutral(),forward={...idle,forward:1};
const close=(a,b,tol=.00001)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
function fly(s,ticks,c=idle){
  for(let i=0;i<ticks;i++)step(s,{...idle,...c});
}
function until(s,done,c=idle,max=3600){
  for(let i=0;i<max&&!done();i++){
    step(s,{...idle,...c});
    if(i%30===0)assert.ok(isSpeeState(s),JSON.stringify(s.space).slice(0,600));
  }
  assert.ok(done(),JSON.stringify(s.space).slice(0,600));assert.ok(isSpeeState(s));
}
function start(lat=34.55,lon=173.24){
  const s=createSpeeState();s.phase='orbit';
  assert.ok(pilotSpace(s,'free',{lat,lon}));return s;
}
function station(s,{x=0,y=BAY_CLEARANCE,z=-73,yaw=0,vz=0,vy=0,vx=0,roll=0,pitch=0}={}){
  const l=s.space,h=l.skiff;
  Object.assign(h,berthPoint(l.carrier,{x,y,z},l.body));
  const axis=bayHeading(l);
  Object.assign(h,{heading:axis+Math.PI,roll,pitch,up:vy,east:vx*Math.cos(axis)-vz*Math.sin(axis),
    north:-vx*Math.sin(axis)-vz*Math.cos(axis)});
  h.heading=Math.atan2(Math.sin(h.heading+yaw),Math.cos(h.heading+yaw));
  assert.ok(isSpeeState(s));
}
async function resume(s){
  const store=createSpeeStore('bay');
  const copy=(await store.previewImport(await store.exportSave(s))).state;
  store.cancelImport();assert.deepEqual(copy,JSON.parse(JSON.stringify(s)));
  return copy;
}

test('Reorient from a fresh manual launch, cross the real sill under thrust and only then hand off to the turntable',async()=>{
  const s=start(),carrier=structuredClone(s.space.carrier);
  act(s,'fast');assert.ok(s.space.boost);
  act(s,'dock');assert.equal(s.space.berth,'pilot');assert.equal(spaceRate(s.space),1);
  assert.ok(!s.space.boost&&!bayInfo(s.space).aligned);
  act(s,'guide');until(s,()=>s.space.berth==='pilot');
  const aligned=bayInfo(s.space);
  assert.ok(aligned.safe&&aligned.z< -90);
  fly(s,120);close(bayInfo(s.space).z,aligned.z);
  until(s,()=>bayInfo(s.space).z> -10,forward);
  assert.equal(s.phase,'space');assert.equal(s.space.berth,'pilot');
  const copy=await resume(s);
  until(s,()=>s.phase==='docking',forward);until(copy,()=>copy.phase==='docking',forward);
  assert.deepEqual(copy,s);
  close(s.ship.z,CATCH_Z);close(s.progress,dockStart(s));
  const frame=dockingPose(s.progress,s.space.berth);
  close(frame.velocity,bayInfo(s.space).vz);
  assert.ok(frame.velocity>0&&frame.velocity<=2);
  fly(s,257);const captured=await resume(s);
  until(s,()=>s.phase==='hangar');until(captured,()=>captured.phase==='hangar');
  assert.deepEqual(captured,s);assert.deepEqual(s.space.carrier,carrier);
  assert.ok(!s.space.skiff&&!s.space.berth);
});
test('Manual aiming and lateral jets can correct an off-axis approach without H or R',()=>{
  const s=start();
  station(s,{x:1.55,y:BAY_CLEARANCE+.6,yaw:.14,pitch:-.07});
  act(s,'dock');
  fly(s,420,forward);
  assert.ok(bayInfo(s.space).z<=OUTER_Z);
  act(s,'back');fly(s,30);
  function centre(axis,control){
    for(let i=0;i<300;i++){
      const delta=bayInfo(s.space)[axis];
      if(Math.abs(delta)<.012)break;
      fly(s,1,{[control]:Math.min(1,Math.max(-1,(axis==='x'?1:-1)*delta*3))});
    }
    fly(s,12);
  }
  centre('x','right');centre('dy','lift');centre('yaw','yaw');centre('pitch','pitch');
  const b=bayInfo(s.space);
  assert.ok(b.safe&&Math.abs(b.x)<.15&&Math.abs(b.dy)<.1);
  until(s,()=>s.phase==='docking',forward);close(s.ship.x,b.x,.001);close(s.ship.y,BAY_CLEARANCE+b.dy,.001);
  const a=dockingPose(s.progress,s.space.berth);
  assert.ok(Math.abs(a.pitch-b.pitch)<.001);close(a.yaw,Math.PI-b.yaw,.001);
  until(s,()=>s.phase==='hangar');
});
test('Overspeed, excessive yaw, drift or a high skid are refused before the outer plane',()=>{
  for(const entry of [{vz:100},{yaw:.53},{x:-2},{roll:.42},{vy:3},{y:BAY_CLEARANCE+1}]){
    const s=start();
    station(s,{z:OUTER_Z-.01,vz:12,...entry});act(s,'dock');
    fly(s,1,forward);
    const b=bayInfo(s.space);assert.ok(b.z<=OUTER_Z);close(b.vz,0);
    assert.ok(s.space.warning);
    assert.ok(isSpeeState(s));assert.equal(s.phase,'space');
  }
});
test('U backs out, X brakes the retreat and H can safely retake control',()=>{
  const s=start();station(s);act(s,'dock');
  until(s,()=>bayInfo(s.space).z> -20,forward);
  act(s,'dock');fly(s,60);
  assert.equal(s.space.berth,'exit');assert.ok(bayInfo(s.space).vz<0);
  act(s,'back');fly(s,60);
  assert.equal(s.space.berth,'pilot');close(bayInfo(s.space).speed,0);
  act(s,'recall');assert.equal(s.space.berth,'guide');
  until(s,()=>!s.space.berth);assert.equal(s.space.order,'return');
  assert.ok(bayInfo(s.space).z<=-73);
  until(s,()=>s.phase==='docking');close(s.progress,0);
});
test('Abort after capture reverses the mechanical path then leaves through the protected tunnel',async()=>{
  const s=start();station(s,{x:.12,y:BAY_CLEARANCE-.09});act(s,'dock');
  until(s,()=>s.phase==='docking',forward);
  fly(s,300);act(s,'back');fly(s,30);
  const restored=await resume(s);
  until(restored,()=>restored.phase==='space');
  const b=bayInfo(restored.space);close(b.z,CATCH_Z);close(b.x,.12);
  assert.equal(restored.space.berth,'exit');
  until(restored,()=>!restored.space.berth);
  assert.ok(bayInfo(restored.space).z<=-73);assert.deepEqual(restored.reports,[]);
});
test('The bay tangent frame is stable near either pole, the date line and a small solid moon',()=>{
  for(const [lat,lon,body] of [[90,38],[-90,-155],[77,179.99999],[85,-179.99,'deimos']]){
    const s=start(lat,lon);
    if(body){s.space.body=s.space.carrierBody=body;s.space.carrier.altitude=1800;}
    station(s);act(s,'dock');
    until(s,()=>s.phase==='docking',forward);close(s.ship.x,0,.002);close(s.ship.y,BAY_CLEARANCE,.002);
    assert.equal(s.space.carrierBody,body);
  }
});
test('A damaged save, a conflicting control mode and a forged contact are rejected',()=>{
  for(const entry of [{z:-3200},{z:74},{vz:180}]){
    const s=start();station(s,entry);act(s,'dock');
    assert.ok(!s.space.berth&&s.space.warning);
  }
  const s=start();station(s);act(s,'dock');
  for(const patch of [{berth:null},{berth:'locked'},{berth:{}},{boost:true},{pulse:true},{body:'mars'},{order:'align'}])
    assert.ok(!isSpeeState({...s,space:{...s.space,...patch}}));
  act(s,'turn');act(s,'fast');act(s,'interact');
  assert.ok(!s.space.boost&&!s.space.pulse&&s.space.order==='manual');
  until(s,()=>s.phase==='docking',forward);
  const bad=structuredClone(s);bad.space.berth.x+=1;
  assert.ok(!isSpeeState(bad));assert.ok(!isSpeeState({...s,phase:'space'}));
});
test('The three-dimensional gates share deck coordinates and disappear on disengagement',()=>{
  const s=start(),view=new BayCorridor();
  view.update(s.space,0);assert.ok(!view.root.visible);
  act(s,'dock');view.update(s.space,.5);assert.ok(view.root.visible);
  assert.equal(view.root.children.length,GATES.length);
  for(const [i,gate] of view.root.children.entries()){
    close(gate.position.z,GATES[i]);
    assert.ok(gate.geometry.attributes.position.count>0);
    assert.equal(gate.visible,GATES[i]>=bayInfo(s.space).z-3);
  }
  act(s,'dock');view.update(s.space,1);assert.ok(!view.root.visible);
  view.dispose();assert.equal(view.root.children.length,0);
});
test('The emergency brake keeps held propulsion inhibited until the first neutral input',()=>{
  const s=start();station(s);act(s,'dock');
  until(s,()=>bayInfo(s.space).z> -8,forward);
  act(s,'back');
  fly(s,60,forward);const b=bayInfo(s.space);
  close(b.speed,0);assert.equal(s.space.order,'brake');
  fly(s,120,forward);close(bayInfo(s.space).z,b.z);
  fly(s,1);assert.equal(s.space.order,'manual');
  until(s,()=>s.phase==='docking',forward);
});
test('A stellar voyage requires the corresponding skiff return state and cannot own the berth',async()=>{
  const s=start(),log=s.space;
  log.voyage=newVoyage(log.skiff,missionJD(s),true);
  log.interstellar=newStarflight(log.voyage,STAR_SYSTEMS[0].id);
  log.charts={observations:{},completed:[],departure:{jd:missionJD(s),local:false,reference:'earth'}};
  assert.ok(log.interstellar);assert.ok(isSpeeState(s));await resume(s);
  for(const patch of [{voyage:undefined},{charts:undefined},{interstellar:undefined},{order:'brake'},{berth:'pilot'},{survey:{}},
    {interstellar:{...log.interstellar,skiff:false}},{interstellar:{...log.interstellar,charge:500}},
    {charts:{observations:{},completed:['unknown']}}]){
    assert.ok(!isSpeeState({...s,space:{...log,...patch}}));
  }
});
