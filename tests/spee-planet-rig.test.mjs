import {test} from 'node:test';
import {geoToENU} from '../app/game/spee/geo.ts';
import {ellipsoidal} from '../app/game/spee/earthDatum.ts';
import {flagshipHull} from '../app/game/systems/flagshipHulls.ts';
const feral=flagshipHull('feral-spaceship');
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {PlanetActors,parkedPose} from './app/game/spee/PlanetRig';
    export {surfaceHeight} from './app/game/spee/planetSurface';
    export {landingPad} from './app/game/spee/planetFlight';
    export {tangent} from './app/game/spee/planetGrid';
    export {advanceGeo} from './app/game/spee/planetGeodesy';
    export {Raycaster,PerspectiveCamera,Vector3,Scene} from 'three';
  `},bundle:true,format:'iife',globalName:'rigTest',platform:'node',write:false,
});
const {PlanetActors,parkedPose,surfaceHeight,landingPad,tangent,advanceGeo,Raycaster,PerspectiveCamera,Vector3,Scene}=
  runInThisContext(outputFiles[0].text+'\nrigTest',{filename:'spee-planet-rig.js'});

test('the parked hull stays at the same geodetic fix across a pole and the date line',()=>{
  for(const anchor of [
    {lat:0,lon:179.99999,heading:-Math.PI/2},
    {lat:89.99999,lon:24,heading:Math.PI},
    {lat:-89.99999,lon:121,heading:0},
    {lat:44.56,lon:2.33,heading:1.04},
  ]){
    const observer=advanceGeo(anchor,anchor.heading,-9);
    const {position,quaternion}=parkedPose(observer,anchor,0);
    const fix=p=>ellipsoidal({...p,altitude:0});
    const {east,north,up}=geoToENU(fix(anchor),fix(observer));
    assert.ok(position.distanceTo(new Vector3(east,up,-north))<1e-6);
    // Nine geodesic metres on the ellipsoid, then lift each endpoint
    // separately to sea level (the sea need not be level in WGS84).
    const chord=geoToENU({...anchor,altitude:0},{...observer,altitude:0});
    assert.ok(Math.abs(Math.hypot(chord.east,chord.north,chord.up)-9)<1e-6);
    const sag=position.y-(fix(anchor).altitude-fix(observer).altitude);
    assert.ok(sag<0&&Math.abs(sag)<1e-5);
    const rear=new Vector3(0,0,1).applyQuaternion(quaternion);
    assert.ok(rear.dot(position.normalize())<-.9999999);
  }
});

const sun=new Vector3(.42,.55,.72).normalize();
const place={lat:48.608,lon:2.331,heading:0};
const altitude=surfaceHeight(place.lat,place.lon);
function exercise(t,spec) {
  const rig=new PlanetActors(spec),camera=new PerspectiveCamera(64,16/9,.04,30000);
  const scene=new Scene();
  scene.add(rig.root);
  const data={...place,pitch:-.08,altitude:altitude+3,agl:3,speed:0,thermal:false,cloak:false,
    onFoot:false,third:true,jd:2451528,dt:.05,time:1,ship:null};
  const frame=(patch={})=>{
    Object.assign(data,patch);
    data.time+=data.dt;
    camera.rotation.set(data.pitch,-data.heading,0,'YXZ');
    camera.position.set(0,data.altitude+(data.onFoot?1.86:rig.eye.y),0);
    if(data.third) camera.position.add(new Vector3(0,data.onFoot?.74:4.33,data.onFoot?4.2:18)
      .applyAxisAngle(new Vector3(0,1,0),-data.heading));
    const copy=structuredClone(data);
    rig.update(data,sun,camera);
    assert.deepEqual(data,copy);
    rig.root.updateMatrixWorld(true);
  };
  t.after(()=>{rig.dispose();assert.equal(scene.children.length,0);});
  return {rig,camera,frame,part:name=>rig.root.getObjectByName(name)};
}
function ashore() {
  const point=advanceGeo(place,0,-9);
  return {...point,heading:Math.PI,ship:{...place},onFoot:true,agl:0,
    altitude:surfaceHeight(point.lat,point.lon)};
}

test('the cockpit pivots about the pilot eye at altitude and the skids retract on climb',t=>{
  const {rig,camera,frame,part}=exercise(t);
  frame();
  assert.ok(part('landing-gear').visible);
  assert.ok(part('exhaust').visible);
  frame({third:false,pitch:.6,heading:2.1,speed:13000,agl:2e7,altitude:altitude+2e7});
  const eye=rig.ship.localToWorld(new Vector3(0,2.42,-2.28)); // œil classique
  assert.ok(eye.distanceTo(camera.position)<1e-7);
  assert.ok(part('planet-console').visible);
  assert.ok(!part('landing-gear').visible);
  assert.ok(!part('deployment').visible);
  frame({third:true});
  assert.ok(!part('planet-console').visible);
  assert.ok(part('deployment').visible);
  // Deux lèvres classiques, chacune avec plasma, cœur et halo (vide, sans traînée).
  assert.equal(part('exhaust').count,6);
  const hull=rig.ship.children[0],normal=hull.material;
  frame({cloak:true});
  assert.ok(hull.material.uniforms.cloak.value>0);
  frame({third:false});
  assert.equal(hull.material,normal);
  assert.ok(part('planet-console').visible);
});

test('touchdown lowers the same vessel, opens its ramp and lets the scout walk away',t=>{
  const {frame,rig,part}=exercise(t);
  frame();
  frame(ashore());
  const first=rig.ship.position.y;
  for(let i=0;i<16;i++) frame();
  assert.ok(Math.abs(first-rig.ship.position.y-3)<1e-5);
  assert.ok(part('boarding-ramp').visible&&!part('aft-hatch').visible);
  assert.ok(part('planet-scout').visible);
  const ramp=part('boarding-ramp');
  const local=ramp.worldToLocal(part('planet-scout').position.clone());
  assert.ok(local.z>=0&&local.z<=3);
  assert.ok(Math.abs(local.y+local.z/3)<1e-5);
  const boots=[-1,1].map(s=>{
    const foot=ramp.worldToLocal(part('ankle'+s).localToWorld(new Vector3(0,-.075,0)));
    return foot.y+foot.z/3;
  });
  assert.ok(Math.abs(Math.min(...boots))<.002);
  for(let i=0;i<16;i++) frame();
  assert.ok(Math.abs(part('planet-scout').position.y-ashore().altitude)<1e-5);
  assert.ok(!part('exhaust').visible);
  const far=advanceGeo(place,0,-4100);
  frame({...far,speed:2,altitude:surfaceHeight(far.lat,far.lon)});
  assert.equal(rig.ship.visible,false);
  frame({...ashore(),speed:0});
  assert.ok(rig.ship.visible);
  assert.ok(Math.abs(rig.ship.position.z+9)<.02);
});

const hillside={lat:46.575,lon:8.05193,heading:1.04};
function onSlope(ship,distance=9) {
  const p=advanceGeo(ship,ship.heading+Math.PI,distance);
  return {...p,ship,onFoot:true,agl:0,altitude:surfaceHeight(p.lat,p.lon)};
}

test('all four pistons and the rigid ramp meet the same inclined terrain after restoring the hull',t=>{
  const {rig,frame,part}=exercise(t,feral);
  const site=landingPad(hillside,false,feral);
  assert.equal(site.block,null);
  assert.ok(site.slope>6&&site.slope<8);
  const f=onSlope(hillside);
  frame(f);
  const project=tangent(f.lat,f.lon).project;
  const gap=p=>p.y-project(p.x,p.z).y;
  const up=new Vector3(0,1,0).applyQuaternion(rig.ship.quaternion);
  assert.ok(Math.abs(Math.acos(up.y)*180/Math.PI-site.slope)<.001);
  const legs=part('landing-gear');
  const attr=legs.children[0].geometry.attributes.position;
  assert.equal(feral.anchors.landingPads.length,4);
  for(const {x,z} of feral.anchors.landingPads){
    let bottom=Infinity;
    for(let i=0;i<attr.count;i++){
      if(x*attr.getX(i)>0&&z*attr.getZ(i)>0) bottom=Math.min(bottom,attr.getY(i));
    }
    assert.ok(Math.abs(bottom)<=.2);
    const pad=legs.localToWorld(new Vector3(x,bottom,z));
    assert.ok(Math.abs(gap(pad))<.001,'pad '+x+' '+z);
  }
  const ramp=part('boarding-ramp');
  const hinge=ramp.localToWorld(new Vector3());
  const tip=ramp.localToWorld(new Vector3(0,-1,3));
  assert.ok(hinge.distanceTo(rig.ship.localToWorld(new Vector3(0,1,4)))<1e-6);
  assert.ok(Math.abs(tip.distanceTo(hinge)-Math.sqrt(10))<1e-6);
  assert.ok(Math.abs(gap(tip))<.001);
  const parked=rig.ship.quaternion.clone();
  frame({...hillside,onFoot:false,ship:null,agl:3,altitude:surfaceHeight(hillside.lat,hillside.lon)+3});
  assert.ok(rig.ship.quaternion.angleTo(parked)<.00001);
  for(let i=0;i<12;i++) frame();
  assert.ok(new Vector3(0,1,0).applyQuaternion(rig.ship.quaternion).y>.99999);
  let low=Infinity;
  for(let i=0;i<attr.count;i++) low=Math.min(low,attr.getY(i));
  assert.ok(Math.abs(low)<1e-6);
});

test('the downhill boot remains planted, the swing leg clears the slope and the shadow follows it',t=>{
  const {frame,part}=exercise(t);
  const swung=new Set();
  for(let i=0;i<=65;i++){
    const f=onSlope(hillside,9+i*4.2/60);
    frame({...f,speed:i?4.2:0,dt:1/60});
    const {project}=tangent(f.lat,f.lon);
    const gap=p=>p.y-project(p.x,p.z).y;
    const offsets=[-1,1].map(s=>{
      const ankle=part('ankle'+s);
      const sole=ankle.localToWorld(new Vector3(0,-.075,0));
      const d=gap(sole);
      if(d>.04) swung.add(s);
      assert.ok(d>-.003);
      assert.ok(Math.abs(gap(ankle.localToWorld(new Vector3(.087,-.075,-.17)))-d)<.004);
      return d;
    });
    assert.ok(Math.min(...offsets)<.003);
    if(!i) assert.ok(Math.max(...offsets)<.003);
    const shadow=part('planet-foot-shadow');
    assert.ok(Math.abs(gap(shadow.localToWorld(new Vector3(.45,0,0)))-.027)<.005);
  }
  assert.equal(swung.size,2);
});

test('the approach ring responds to a change of heading and to water above sea level',t=>{
  const {frame,part}=exercise(t,feral);
  const marker=part('landing-projection').material.uniforms.fade;
  const high=surfaceHeight(hillside.lat,hillside.lon);
  frame({...hillside,altitude:high+3});
  assert.equal(marker.value,1);
  const across={...hillside,heading:hillside.heading+Math.PI/4};
  assert.equal(landingPad(across,false,feral).block,'Appuis instables');
  frame(across);
  assert.equal(marker.value,0);
  const lake={lat:46.44,lon:6.53,heading:.8};
  const level=surfaceHeight(lake.lat,lake.lon);
  assert.ok(level>300);
  assert.equal(landingPad(lake),null);
  frame({...lake,altitude:level+3});
  frame();
  assert.equal(marker.value,0);
  const spray=part('surface-dust');
  assert.ok(spray.visible);
  const colour=spray.material.uniforms.tint.value;
  assert.ok(colour.b>colour.r);
});

test('camera stops before a parked wing and the cloak preserves the original articulated materials',t=>{
  const {rig,camera,frame,part}=exercise(t);
  const scout=part('planet-scout');
  const body=scout.getObjectByName('hide');
  const standard=body.material;
  frame(ashore());
  assert.ok(!part('planet-console').visible);
  frame({heading:0,cloak:true});
  assert.ok(body.material.isShaderMaterial);
  assert.ok(body.material.uniforms.cloak.value>0);
  frame({thermal:true});
  assert.equal(body.material.uniforms.thermal.value,true);
  frame({third:false});
  assert.equal(scout.visible,false);
  frame({third:true,thermal:false,cloak:false});
  for(let i=0;i<14;i++) frame();
  assert.equal(body.material,standard);
  const close=advanceGeo(place,0,-7.2);
  frame({...close,heading:Math.PI,altitude:surfaceHeight(close.lat,close.lon)});
  assert.ok(camera.position.z>rig.ship.position.z+4.15);
  assert.ok(camera.position.z>-4.2);
});

test('the mask goes from the face to the hip, reverses in motion and resumes without replaying the gesture',t=>{
  const {frame,part}=exercise(t);
  frame({...ashore(),mask:true});
  const hinge=part('planet-visor'),neck=part('planet-neck'),arm=part('shoulder1');
  // How far the mask has left the face it was made for.
  const away=()=>hinge.position.distanceTo(neck.position);
  const idle=arm.quaternion.clone();
  assert.equal(away(),0);
  const left=part('shoulder-1'),rest=left.quaternion.clone();
  frame({mask:false});
  assert.equal(away(),0);
  // The two hoses come off first, by the left hand: the plate still sits on the face.
  for(let i=0;i<7;i++)frame();
  assert.ok(left.quaternion.angleTo(rest)>.15);
  assert.equal(away(),0);
  for(let i=0;i<26;i++)frame();
  assert.ok(arm.quaternion.angleTo(idle)>.15);
  const halfway=away();
  assert.ok(halfway>.2&&halfway<.8,String(halfway));
  frame({mask:true});
  assert.ok(Math.abs(away()-halfway)<.05,'it starts back from where it was');
  for(let i=0;i<40;i++)frame();
  assert.equal(away(),0);
  frame({mask:false,time:150,pitch:.8});
  for(let i=0;i<64;i++)frame();
  assert.ok(away()>.75&&hinge.position.y<.2&&neck.rotation.x>.25,String(away()));
  assert.ok(arm.quaternion.angleTo(idle)<.05);
  assert.equal(part('planet-wrist-display').material.uniforms.enabled.value,false);
});

test('the scan touches the wrist once, keeps both arms rigid and protects the owner’s readout',t=>{
  const {frame,part}=exercise(t);
  frame({...ashore(),mask:true,charge:78,scan:false});
  const screen=part('planet-wrist-display'),right=part('elbow1');
  const gap=()=>right.localToWorld(new Vector3(0,-.512,0)).distanceTo(screen.getWorldPosition(new Vector3()));
  assert.ok(gap()>.5);
  for(let i=0;i<9;i++)frame({scan:true});
  assert.ok(gap()<.006,'the fingertip should touch the display');
  for(const s of [-1,1]){
    const shoulder=part('shoulder'+s).getWorldPosition(new Vector3());
    assert.ok(Math.abs(shoulder.distanceTo(part('elbow'+s).getWorldPosition(new Vector3()))-.37)<1e-8);
  }
  for(let i=0;i<10;i++)frame();
  assert.ok(gap()>.35);
  frame({cloak:true,charge:31});
  assert.equal(screen.visible,false);
  const hands=part('planet-hands'),reader=part('planet-reader');
  assert.equal(hands.visible,false);
  frame({third:false,thermal:true});
  assert.equal(hands.visible,true);
  assert.equal(part('planet-scout').visible,false);
  const lent=reader.getObjectByName('gear');
  assert.equal(lent.geometry,part('elbow-1').getObjectByName('gear').geometry);
  const panel=reader.getObjectByName('planet-wrist-display');
  assert.equal(panel.visible,true);
  assert.equal(panel.material.uniforms.energy.value,.31);
  assert.equal(panel.material.uniforms.heat.value,true);
  assert.equal(lent.material.uniforms.thermal.value,true);
  const first=reader.matrixWorld.clone();
  frame({dt:0});
  assert.ok(reader.matrixWorld.equals(first));
  frame({...place,onFoot:false,ship:null,agl:80,altitude:altitude+80});
  assert.equal(hands.visible,false);
});

test('portrait and landscape cockpit-free views keep both the wrist gauge and aiming direction',t=>{
  const {frame,part,camera}=exercise(t);
  frame({...ashore(),third:false,mask:true,scan:true});
  for(let i=0;i<20;i++)frame();
  for(const aspect of [16/9,1,390/844]){
    camera.aspect=aspect;
    camera.fov=aspect<1?72:64;
    camera.updateProjectionMatrix();
    frame({pitch:-.61});
    camera.updateMatrixWorld();
    const screen=part('planet-reader').getObjectByName('planet-wrist-display');
    for(const x of [-.089,.089])for(const y of [-.0555,.0555]){
      const corner=screen.localToWorld(new Vector3(x,y,0)).project(camera);
      assert.ok(Math.abs(corner.x)<1&&Math.abs(corner.y)<1&&corner.z<1,aspect+' '+corner.toArray());
    }
    const centre=screen.getWorldPosition(new Vector3()).project(camera);
    assert.ok(centre.x<-.09&&centre.y<-.1);
    assert.ok(Math.abs(camera.getWorldDirection(new Vector3()).y-Math.sin(-.61))<1e-8);
  }
});

test('the gait distinguishes lateral motion from sprinting without pulling the planted boot off the slope',t=>{
  const {frame,part}=exercise(t);
  const base=onSlope(hillside);
  frame(base);
  for(let i=1;i<=30;i++){
    const p=advanceGeo(base,base.heading+Math.PI/2,7.2*i/60);
    frame({lat:p.lat,lon:p.lon,altitude:surfaceHeight(p.lat,p.lon),dt:1/60,speed:7.2});
    const {project}=tangent(p.lat,p.lon);
    const gaps=[-1,1].map(s=>{
      const sole=part('ankle'+s).localToWorld(new Vector3(0,-.075,0));
      return sole.y-project(sole.x,sole.z).y;
    });
    assert.ok(Math.abs(Math.min(...gaps))<.005,gaps.join(', '));
  }
  assert.ok(part('scout').rotation.y<-.75);
  assert.ok(part('scout').rotation.x<-.17);
  assert.ok(part('planet-neck').rotation.y>.2);
  frame({dt:.05,speed:0});
  for(let i=0;i<14;i++)frame();
  assert.ok(Math.abs(part('scout').rotation.y)<.01);
});

test('the re-entry wake follows airspeed, shares the cockpit cue and vanishes on the ground',t=>{
  const {frame,rig,part}=exercise(t);
  const wake=part('planet-entry-wake'),glass=part('planet-attitude').material.uniforms;
  frame({third:false,agl:30000,altitude:altitude+30000,entryHeat:.73,vertical:-1500});
  assert.ok(wake.visible);
  assert.equal(glass.entry.value,.73);
  assert.equal(wake.material.uniforms.heat.value,.73);
  frame({scan:true,charge:22});
  assert.ok(glass.sweep.value>0);
  assert.equal(glass.charge.value,.22);
  frame({mask:false,scan:false});
  assert.equal(glass.sweep.value,0);
  assert.ok(rig.ship.children[0].material.emissiveIntensity>.2);
  const aim=()=>new Vector3(0,0,1).applyQuaternion(wake.quaternion);
  assert.ok(aim().y>.9999);
  frame({third:true,speed:3000,vertical:0});
  assert.ok(aim().z>.9999);
  frame({vertical:3000});
  assert.ok(Math.abs(aim().y+Math.SQRT1_2)<.00001);
  frame({entryHeat:0,vertical:0,agl:3,speed:0,altitude:altitude+3});
  assert.equal(wake.visible,false);
  assert.equal(rig.ship.children[0].material.emissiveIntensity,0);
  frame({...ashore(),entryHeat:1});
  assert.equal(wake.visible,false);
});

test('borrowed gauntlets release the shared glass, finish and geometry exactly once even when cloaked',()=>{
  const rig=new PlanetActors(),camera=new PerspectiveCamera(72,.51,.075,30000);
  const data={...ashore(),pitch:0,jd:2451528,dt:.05,time:1,speed:0,third:false,cloak:true,scan:true,thermal:true};
  camera.position.set(0,data.altitude+1.86,0);
  const part=name=>rig.root.getObjectByName(name);
  const left=part('elbow-1').getObjectByName('gear');
  const screen=part('planet-wrist-display');
  const owned=[left.geometry,left.material,screen.material,screen.geometry,part('planet-entry-wake').material];
  rig.update(data,sun,camera);
  owned.push(left.material);
  const counts=owned.map(()=>0);
  owned.forEach((item,i)=>item.addEventListener('dispose',()=>counts[i]++));
  rig.dispose();
  assert.deepEqual(counts,owned.map(()=>1));
  assert.equal(rig.root.children.length,0);
});

test('stance cancels forward and reverse ground travel while both rigid leg lengths are preserved',t=>{
  const {frame,part}=exercise(t);
  const dt=1/60;
  const previous=new Map();
  let locked=0;
  for(const speed of [4.2,7.2]) for(const sign of [-1,1]){
    previous.clear();
    for(let i=0;i<60;i++){
      const point=advanceGeo(place,0,sign*i*speed*dt);
      const h=surfaceHeight(point.lat,point.lon);
      frame({...point,heading:0,ship:null,onFoot:true,agl:0,altitude:h,speed,dt});
      for(const s of [-1,1]){
        const ankle=part('ankle'+s),knee=part('knee'+s),hip=part('hip'+s);
        const sole=ankle.localToWorld(new Vector3(0,-.075,0));
        const gap=sole.y-tangent(point.lat,point.lon).project(sole.x,sole.z).y;
        const pos=node=>node.getWorldPosition(new Vector3());
        assert.ok(Math.abs(pos(ankle).distanceTo(pos(knee))-.44)<1e-8);
        assert.ok(Math.abs(pos(hip).distanceTo(pos(knee))-.45)<1e-8);
        if(Math.abs(gap)>.0001){previous.delete(s);continue;}
        const track=sole.z-sign*i*speed*dt;
        if(previous.has(s)&&i>2){
          assert.ok(Math.abs(previous.get(s)-track)<.002,JSON.stringify({sign,s,i,track,last:previous.get(s),gap}));
          locked++;
        }
        previous.set(s,track);
      }
    }
  }
  assert.ok(locked>176);
});

test('both ends of a boot clear the ramp transition onto the ground',t=>{
  const {frame,part}=exercise(t);
  frame();
  frame({...ashore(),dt:1/120});
  let across=0;
  for(let i=0;i<174;i++){
    frame();
    if(!part('planet-scout').visible)continue;
    const ramp=part('boarding-ramp');
    for(const s of [-1,1]){
      const sole=z=>ramp.worldToLocal(part('ankle'+s).localToWorld(new Vector3(0,-.075,z)));
      const a=sole(-.219),b=sole(.14);
      if(Math.min(a.z,b.z)<3&&Math.max(a.z,b.z)>3){
        across++;
        for(const p of [a,b])assert.ok(p.y+Math.min(3,p.z)/3>-.009,JSON.stringify(p));
      }
    }
  }
  assert.ok(across>=4);
});

function recovery(phase,lift=0,cable=15.13-lift) {
  return {...place,onFoot:true,ship:{...place,heading:2.08},altitude,agl:0,heading:.26,
    recall:{phase,altitude:altitude+16,speed:0,vertical:0,cable,lift,progress:.7,approach:1}};
}

test('the fairlead tracks the dorsal ring during lifting and an interrupted descent',t=>{
  const {rig,camera,part,frame}=exercise(t);
  const world=node=>node.getWorldPosition(new Vector3());
  for(const [phase,lift] of [['hoist',.48],['hoist',7.4],['hoist',13.65],['stow',14.9],['abort',7.4],['abort',.48]]){
    frame(recovery(phase,lift));
    const craft=rig.ship,scout=part('planet-scout');
    assert.ok(Math.abs(craft.position.y-altitude-16)<1e-5);
    assert.ok(Math.abs(scout.position.y-altitude-lift)<1e-6);
    assert.equal(part('planet-foot-shadow').visible,false);
    const line=part('planet-winch-cable'),hook=world(part('planet-winch-hook'));
    const eye=part('scout').localToWorld(new Vector3(0,.545,.401));
    assert.ok(eye.distanceTo(hook)<1e-5);
    assert.ok(line.localToWorld(new Vector3(0,-1,0)).distanceTo(hook)<1e-5);
    assert.ok(Math.abs(line.scale.y-(15.13-lift))<1e-6);
    assert.ok(part('knee1').rotation.x<-.5);
    assert.ok(Math.abs(part('planet-winch-roller').rotation.x*.113-line.scale.y)<1e-8);
    assert.equal(part('planet-winch-jaw1').rotation.z,0);
    for(const s of [-1,1]){
      const grip=part('scout').localToWorld(new Vector3(s*.179,.51,-.326));
      const finger=part('elbow'+s).localToWorld(new Vector3(0,-.512,0));
      assert.ok(grip.distanceTo(finger)<.001);
    }
    camera.updateMatrixWorld(true);
    const target=lift<12?eye:craft.position;
    assert.ok(Math.abs(target.clone().project(camera).y)<.92);
  }
  frame(recovery('abort',0,4));
  assert.ok(part('planet-winch-jaw1').rotation.z>.6);
  assert.ok(part('planet-winch-jaw-1').rotation.z<-.6);
  assert.ok(part('planet-foot-shadow').visible);
  frame({...ashore(),recall:undefined});
  assert.equal(part('planet-winch').visible,false);
  assert.ok(part('boarding-ramp').visible);
});

test('the first person winch display follows line payout and preserves aim when suspended',t=>{
  const {frame,part,camera}=exercise(t);
  const panel=part('planet-reader').getObjectByName('planet-wrist-display');
  const u=panel.material.uniforms;
  for(const [phase,lift,cable] of [['lower',0,5],['hoist',6,9.13],['abort',0,7]]){
    frame({...recovery(phase,lift,cable),third:false,thermal:true,pitch:.42,cloak:true});
    assert.ok(Math.abs(camera.position.y-altitude-1.86-lift)<1e-6);
    assert.ok(Math.abs(camera.rotation.x-.42)<1e-6);
    assert.ok(Math.abs(camera.rotation.y+.26)<1e-6);
    assert.equal(part('planet-hands').visible,true);
    assert.equal(part('planet-scout').visible,false);
    assert.equal(u.latched.value,lift>0);
    assert.ok(Math.abs(u.lineTravel.value-cable/15.13)<1e-6);
    assert.ok(u.heat.value);
  }
  frame({...ashore(),third:false,recall:undefined});
  assert.equal(u.lineTravel.value,-1);
});

test('an approaching ship never snaps back to its parked altitude at the date line',t=>{
  const {rig,part,frame}=exercise(t);
  const ship={lat:2.61,lon:179.99995,heading:.84};
  const here=advanceGeo(ship,Math.PI/2,125);
  for(const phase of ['inbound','returning']){
    const recall={phase,altitude:270,speed:31,vertical:-7,cable:0,lift:0,progress:.34,approach:0};
    frame({...here,heading:.8,ship,recall,onFoot:true,agl:0,altitude:surfaceHeight(here.lat,here.lon)});
    assert.ok(rig.ship.position.distanceTo(parkedPose(here,ship,270).position)<1e-5);
    assert.equal(part('planet-winch').visible,false);
    assert.equal(part('landing-projection').visible,false);
    assert.ok(part('in-flight').visible&&!part('boarding-ramp').visible);
  }
});

test('portrait framing keeps the scout and tether in view throughout the approach and withdrawal',t=>{
  const {frame,part,camera}=exercise(t);
  camera.aspect=.58;
  camera.fov=72;
  camera.updateProjectionMatrix();
  for(let i=0;i<=80;i++){
    const patch=recovery(i<40?'inbound':'returning',0,0);
    patch.recall.approach=1-Math.abs(40-i)/40;
    patch.recall.altitude=altitude+25;
    frame(patch);
    camera.updateMatrixWorld(true);
    const eye=part('scout').localToWorld(new Vector3(0,.545,.401)).project(camera);
    assert.ok(Math.max(Math.abs(eye.x),Math.abs(eye.y))<.8);
  }
  frame(recovery('lower',0,6));
  camera.updateMatrixWorld(true);
  for(const name of ['planet-winch-hook','planet-winch-socket','scout']){
    const screen=part(name).getWorldPosition(new Vector3()).project(camera);
    assert.ok(Math.max(Math.abs(screen.x),Math.abs(screen.y))<.91);
  }
});

test('the inclined cable and the dorsal eye agree in world space under a lateral gust and braking',t=>{
  const {frame,part,camera}=exercise(t);
  for(const phase of ['lower','hoist','abort']){
    const lift=phase==='lower'?0:7.02;
    const patch=recovery(phase,lift);
    const swayX=.381,swayZ=-.23,drop=8.11;
    const cable=Math.hypot(swayX,swayZ,drop);
    Object.assign(patch.recall,{drop,cable,swayX,swayZ,swayVX:-.04,swayVZ:.11,seat:0,tension:1230,emergency:phase==='abort'});
    frame(patch);
    const line=part('planet-winch-cable');
    const start=line.getWorldPosition(new Vector3());
    const end=line.localToWorld(new Vector3(0,-1,0));
    const hook=part('planet-winch-hook').getWorldPosition(new Vector3());
    const ring=part('scout').localToWorld(new Vector3(0,.545,.401));
    assert.ok(end.distanceTo(hook)<1e-6);
    assert.ok(end.clone().sub(start).distanceTo(new Vector3(swayX,-drop,swayZ))<1e-6);
    if(!lift){
      assert.ok(part('planet-scout').position.distanceTo(new Vector3(0,altitude,0))<1e-6);
      continue;
    }
    assert.ok(end.distanceTo(ring)<1e-5);
    assert.ok(Math.abs(part('scout').rotation.z)>.005);
    frame({...patch,third:false});
    assert.ok(camera.position.distanceTo(new Vector3(swayX,altitude+lift+1.86,swayZ))<1e-6);
    const u=part('planet-reader').getObjectByName('planet-wrist-display').material.uniforms;
    assert.equal(u.alarm.value,phase==='abort');
    assert.equal(u.load.value,1230/2500);
  }
});

function boarding(seat,third=true){
  const patch=recovery('stow',15.13,0);
  patch.third=third;
  Object.assign(patch.recall,{seat,swayX:0,swayZ:0,drop:0});
  return patch;
}

test('the lift enters a real opening, releases the harness and seals the deck in both directions',t=>{
  const {frame,part,rig,camera}=exercise(t);
  const local=node=>rig.ship.worldToLocal(node.getWorldPosition(new Vector3()));
  for(const seat of [.02,.18,.32,.5,.75,1,.75,.5,.32,.18,.02]){
    frame(boarding(seat));
    const pilot=local(part('planet-scout'));
    assert.ok(Math.abs(pilot.x)<1e-5);
    const ray=new Raycaster(rig.ship.localToWorld(new Vector3(.261,1.56,2.19)),new Vector3(0,-1,0),0,.99);
    const slab=ray.intersectObject(rig.ship,true).filter(hit=>hit.object.parent.visible);
    if(seat<=.32){
      assert.ok(Math.abs(pilot.z-2.19)<1e-5);
      assert.ok(Math.abs(pilot.y-local(part('retrieval-platform')).y-.006)<1e-5);
      const hook=part('planet-winch-hook').getWorldPosition(new Vector3());
      assert.ok(hook.distanceTo(part('scout').localToWorld(new Vector3(0,.545,.401)))<1e-5);
      assert.ok(slab.every(h=>h.object.parent.name==='retrieval-platform'));
      assert.ok(part('belly-door1').position.x>.81);
    }
    if(seat===1){
      assert.ok(slab.some(h=>h.object.parent.name==='belly-door1'));
      assert.equal(part('retrieval-platform').visible,false);
      assert.ok(Math.abs(pilot.z-(-2.28-.145))<1e-6);
      for(const s of [-1,1]){
        const finger=part('elbow'+s).localToWorld(new Vector3(0,-.512,0));
        const grip=part('seat-stick'+s).localToWorld(new Vector3(0,.248,0));
        assert.ok(finger.distanceTo(grip)<.003);
      }
    }
    camera.updateMatrixWorld(true);
    const eye=part('planet-neck').getWorldPosition(new Vector3());
    const line=new Raycaster(camera.position,eye.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(eye));
    assert.ok(!line.intersectObject(part('retrieval-guides'),true).some(h=>h.object.parent.visible));
  }
});

test('the cockpit eye and both closed hands meet the sticks before the automatic ascent',t=>{
  const {frame,part,rig,camera}=exercise(t);
  frame(boarding(.22,false));
  assert.ok(part('planet-hands').visible);
  assert.equal(part('seat-glove1').visible,false);
  frame(boarding(1,false));
  assert.equal(part('planet-hands').visible,false);
  assert.ok(part('planet-console').visible);
  const eye=rig.ship.worldToLocal(camera.position.clone());
  assert.ok(eye.distanceTo(new Vector3(0,2.42,-2.28))<1e-6);
  for(const s of [-1,1]){
    const hand=part('seat-glove'+s);
    assert.ok(hand.visible);
    assert.ok(hand.position.distanceTo(part('seat-stick'+s).position.clone().add(new Vector3(0,.248,0)))<1e-6);
  }
  const position=camera.position.clone();
  frame({ship:null,onFoot:false,third:false,recall:undefined,agl:16,altitude:altitude+16,heading:2.08,pitch:-.15});
  assert.ok(camera.position.distanceTo(position)<1e-5);
  assert.equal(part('planet-winch').visible,false);
  assert.equal(part('belly-door1').position.x,0);
  assert.ok(part('pilot-grips').visible);
});
