import * as T from 'three';
import { geoToENU } from './geo';
import { surfaceHeight, surfaceWet } from './planetSurface';
import { landingPad } from './planetFlight';
import { tangent } from './planetGrid';
import type { PlanetFrame } from './planetFrame';
import { animateHunter, createShip, FlightPose, landingConfiguration, setShipFlying } from './models';
import { Deployment } from './Deployment';
import { PlanetScout } from './PlanetScout';
import { EntryWake, PlanetConsole, PlanetOptics } from './PlanetOptics';

type Mooring=NonNullable<PlanetFrame['ship']>;
const {clamp,smoothstep}=T.MathUtils;
const UP=new T.Vector3(0,1,0);
const {sin,cos}=Math;
const rampGrade=Math.atan(1/3);
const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>
  new T.Box3(new T.Vector3(x-w,y-h,z-d),new T.Vector3(x+w,y+h,z+d));
// Shorten only the camera arm. Walking collision remains in the simulation.
const hull=[box(0,2.4,-1.45,2.31,2.19,5.6),box(0,.52,5.55,1.26,.62,1.6),
  box(-3.2,2.2,1.1,1.67,1.54,4.14),box(3.2,2.2,1.1,1.67,1.54,4.14)];

// Map ship-local east/up/south to ECEF. Taking the relative rotation also
// transports its nose correctly across a pole, where local north can flip.
export function parkedPose(observer:Pick<PlanetFrame,'lat'|'lon'>,anchor:Mooring,
  altitude=surfaceHeight(anchor.lat,anchor.lon)) {
  const rotation=tangent(observer.lat,observer.lon).inverse.multiply(tangent(anchor.lat,anchor.lon).matrix);
  return {
    position:new T.Vector3(0,altitude,0).applyMatrix4(rotation),
    quaternion:new T.Quaternion().setFromRotationMatrix(rotation)
      .multiply(new T.Quaternion().setFromAxisAngle(UP,-anchor.heading)),
  };
}

// The simulation checks the pad once before committing. Fit the parked hull
// to that same plane, then measure each pad's residual along its own strut.
function suspension(anchor:Mooring) {
  const pad=landingPad(anchor);
  const height=pad?.height??surfaceHeight(anchor.lat,anchor.lon);
  const normal=pad?new T.Vector3(-pad.dx,1,-pad.dz).normalize():UP;
  const tilt=new T.Quaternion().setFromUnitVectors(UP,normal);
  const rotation=new T.Quaternion().setFromAxisAngle(UP,-anchor.heading).multiply(tilt);
  const {project}=tangent(anchor.lat,anchor.lon);
  const point=new T.Vector3();
  function offset(x:number,z:number){
    let y=0;
    // A correction along a tilted strut also shifts its horizontal contact.
    for(let i=0;i<3;i++){
      point.set(x,y,z).applyQuaternion(rotation);
      y+=(project(point.x,point.z).y-height-point.y)*normal.y;
    }
    return y;
  }
  const struts=[-2.32,2.82].flatMap(z=>[-2.17,2.17].map(x=>clamp(offset(x,z),-.2,.2)));
  // The aft hinge stays at (0,1,4). Keep the original rigid ramp length.
  const length=Math.sqrt(10);
  let angle=rampGrade;
  for(let i=0;i<4;i++){
    const tip=offset(0,4+length*cos(angle));
    angle=Math.asin((1-clamp(tip,-.4,.4))/length);
  }
  return {...anchor,height,tilt,rotation,angle,struts};
}

// Keep the merged landing-gear mesh in one draw. Its upper cylinders are
// fixed in the hull while each lower piston and its pad move as one piece.
function strutDrive(ship:T.Group) {
  const mesh=ship.getObjectByName('landing-gear')!.children[0] as T.Mesh;
  const position=mesh.geometry.getAttribute('position') as T.BufferAttribute;
  const base=position.array.slice();
  const travel=[0,0,0,0];
  return (berth:ReturnType<typeof suspension>|undefined,amount:number)=>{
    let changed=false;
    for(let i=0;i<4;i++){
      const extension=amount*(berth?.struts[i]??0);
      if(extension!==travel[i]) changed=true;
      travel[i]=extension;
    }
    if(!changed) return;
    for(let i=0;i<position.count;i++){
      const y=base[i*3+1];
      if(y>.3) continue;
      const index=(position.getZ(i)>0?2:0)+(position.getX(i)>0?1:0);
      position.setY(i,y+travel[index]);
    }
    position.needsUpdate=true;
    mesh.geometry.computeBoundingSphere();
  };
}

function contactPlane(at:T.Vector3,normal:T.Vector3) {
  return {normal,height:(x:number,z:number)=>at.y-((x-at.x)*normal.x+(z-at.z)*normal.z)/normal.y};
}
type ContactPlane=ReturnType<typeof contactPlane>;

// A step can straddle the aft sill or the free end of the ramp. Clip the
// inclined plane there so a boot never rests on its imaginary extension.
function boardingSurface(ship:T.Group,angle:number,ground:ContactPlane) {
  const hinge=new T.Vector3(0,1,4).applyQuaternion(ship.quaternion).add(ship.position);
  const deck=contactPlane(hinge,UP.clone().applyQuaternion(ship.quaternion));
  const ramp=contactPlane(hinge,new T.Vector3(0,cos(angle),sin(angle)).applyQuaternion(ship.quaternion));
  const axis=new T.Vector3(0,0,1).applyQuaternion(ship.quaternion);
  const reach=Math.sqrt(10)*cos(angle);
  return (x:number,z:number)=>{
    const height=ramp.height(x,z);
    const back=(x-hinge.x)*axis.x+(height-hinge.y)*axis.y+(z-hinge.z)*axis.z;
    return back<0?deck:back<=reach?ramp:ground;
  };
}

// Preserve the original swing and stride. Plant the sole on its current
// support, lower the pelvis just enough to reach both targets, then solve
// the two fixed-length links of each leg without stretching the model.
function walkingRig(scout:T.Group) {
  const body=scout.children[0];
  // Lean about the pelvis' local lateral axis before turning it to strafe.
  // Otherwise the yaw introduces a second lift on the supporting leg.
  body.rotation.order='YXZ';
  const legs=[-1,1].map(s=>({
    hip:body.getObjectByName('hip'+s)!,knee:body.getObjectByName('knee'+s)!,
    boot:body.getObjectByName('ankle'+s)!,origin:new T.Vector3(),target:new T.Vector3(),
    normal:new T.Vector3(),
  }));
  const inverse=new T.Quaternion(),footRotation=new T.Quaternion(),direction=new T.Quaternion();
  const upper=.45,lower=.44,sole=.075;
  return (ground:ContactPlane,heading:number,board?:ReturnType<typeof boardingSurface>)=>{
    direction.setFromAxisAngle(UP,heading);
    let pelvis=Infinity;
    for(const {hip,boot,origin,target,normal} of legs){
      hip.getWorldPosition(origin);
      boot.getWorldPosition(target);
      const {x,z}=target;
      const lift=Math.max(0,target.y-scout.position.y-sole);
      const support=board?board(x,z):ground;
      normal.copy(support.normal);
      target.y=support.height(x,z)+sole/normal.y+lift;
      const reach=Math.sqrt(Math.max(0,(upper+lower)**2-(x-origin.x)**2-(z-origin.z)**2));
      pelvis=Math.min(pelvis,target.y+reach-origin.y);
    }
    body.position.y+=pelvis;
    body.getWorldQuaternion(inverse).invert();
    for(const {hip,knee,boot,origin,target,normal} of legs){
      origin.y+=pelvis;
      const delta=target.sub(origin).applyQuaternion(inverse);
      const bend=Math.acos(clamp((delta.lengthSq()-upper**2-lower**2)/(2*upper*lower),-1,1));
      const aim=Math.atan2(-delta.z,Math.hypot(delta.x,delta.y));
      const lead=Math.atan2(lower*sin(bend),upper+lower*cos(bend));
      hip.rotation.set(aim+lead,0,Math.atan2(delta.x,-delta.y),'ZXY');
      knee.rotation.x=-bend;
      footRotation.setFromUnitVectors(UP,normal).multiply(scout.quaternion).multiply(direction);
      knee.getWorldQuaternion(boot.quaternion).invert().multiply(footRotation);
    }
  };
}

function footShadow() {
  const geo=new T.CircleGeometry(1,20).rotateX(-Math.PI/2);
  const rgba=new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*4),4);
  rgba.setXYZW(0,0,0,0,1);
  geo.setAttribute('color',rgba);
  const shadow=new T.Mesh(geo,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1,
  }));
  shadow.name='planet-foot-shadow';
  return shadow;
}

export class PlanetActors {
  readonly root=new T.Group();
  readonly ship=createShip();
  private readonly observer=new PlanetScout();
  private readonly scout=this.observer.scout;
  private readonly wake=new EntryWake();
  private readonly plantFeet=walkingRig(this.scout);
  private readonly struts=strutDrive(this.ship);
  private readonly ramp=this.ship.getObjectByName('boarding-ramp')!;
  private readonly shipVision=new PlanetOptics(this.ship,false);
  private readonly hunterVision=new PlanetOptics(this.scout,true,this.observer.view);
  private readonly instruments=new PlanetConsole();
  private readonly contact=footShadow();
  private readonly attitude=new FlightPose();
  private readonly effects:Deployment;
  private readonly ray=new T.Ray();
  private readonly hit=new T.Vector3();
  private readonly inverse=new T.Quaternion();
  private readonly ground=new T.Vector3();
  private readonly footprint:T.Object3D;
  private grade?:(x:number,z:number)=>number;
  private fix?:Mooring&{wet:boolean;clear:boolean};
  private readonly head=new T.Vector3();
  private readonly arm=new T.Vector3();
  private previous?:Pick<PlanetFrame,'lat'|'lon'|'altitude'|'onFoot'|'time'|'heading'>;
  private berth?:ReturnType<typeof suspension>;
  private footing?:{lat:number;lon:number;plane:ContactPlane};
  private transition=Infinity;
  private stride=0;
  private strideAngle=0;
  private cloak=0;
  private bank=0;

  constructor() {
    this.root.name='planet-actors';
    this.scout.name='planet-scout';
    this.ship.add(this.instruments.root);
    // Reparent the existing, self-contained effect group for the near pass.
    // It owns its particles and shadow buffers separately from the skiff.
    const mount=new T.Scene();
    this.effects=new Deployment(mount);
    this.footprint=mount.getObjectByName('landing-projection')!;
    this.root.add(this.ship,this.scout,this.contact,this.observer.view,this.wake.shell,...mount.children);
  }

  private cameraArm(camera:T.PerspectiveCamera,f:PlanetFrame) {
    this.head.set(0,f.altitude+1.86,0);
    this.arm.copy(camera.position).sub(this.head);
    const reach=this.arm.length();
    if(reach<.01) return;
    this.inverse.copy(this.ship.quaternion).invert();
    this.ray.origin.copy(this.head).sub(this.ship.position).applyQuaternion(this.inverse);
    this.ray.direction.copy(this.arm).normalize().applyQuaternion(this.inverse);
    let distance=reach;
    for(const bounds of hull) {
      if(bounds.containsPoint(this.ray.origin)) distance=0;
      else if(this.ray.intersectBox(bounds,this.hit)) distance=Math.min(distance,
        Math.max(0,this.ray.origin.distanceTo(this.hit)-.24));
    }
    if(distance>=reach) return;
    if(distance<1.38){
      this.scout.visible=false;
      camera.position.copy(this.head);
      camera.rotation.set(f.pitch,-f.heading,0,'YXZ');
    }else{
      camera.position.copy(this.head).addScaledVector(this.arm,distance/reach);
      camera.lookAt(0,f.altitude+1.48,0);
    }
  }

  private support(f:PlanetFrame,exiting:boolean) {
    if(!exiting&&this.footing?.lat===f.lat&&this.footing.lon===f.lon) return this.footing.plane;
    const {project}=tangent(f.lat,f.lon);
    const {x,z}=this.scout.position;
    const at=new T.Vector3(x,exiting?project(x,z).y:f.altitude,z);
    const normal=new T.Vector3(project(x-.35,z).y-project(x+.35,z).y,.7,
      project(x,z-.35).y-project(x,z+.35).y).normalize();
    const plane=contactPlane(at,normal);
    if(!exiting) this.footing={lat:f.lat,lon:f.lon,plane};
    return plane;
  }

  private walk(f:PlanetFrame,camera:T.PerspectiveCamera,sun:T.Vector3,dt:number,turn:number,reset:boolean,course:number) {
    const {ship,scout}=this;
    const anchor=f.ship;
    const exiting=!!anchor&&f.third&&this.transition<1.45&&f.speed<.15;
    if(!exiting) this.transition=Infinity;
    const hover=exiting?3*(1-smoothstep(this.transition,0,.49)):0;
    if(anchor){
      if(this.berth?.lat!==anchor.lat||this.berth.lon!==anchor.lon||this.berth.heading!==anchor.heading) {
        this.berth=suspension(anchor);
      }
      const pose=parkedPose(f,anchor,this.berth.height);
      ship.position.copy(pose.position);
      ship.quaternion.copy(pose.quaternion).multiply(
        new T.Quaternion().slerp(this.berth.tilt,1-smoothstep(hover,.1,3)));
      this.ground.copy(ship.position);
      ship.visible=ship.position.distanceToSquared(this.head.set(0,f.altitude,0))<4000**2;
    }else ship.visible=false;
    ship.position.y+=hover;
    scout.position.set(0,f.altitude,0);
    scout.rotation.set(0,-f.heading,0);
    scout.visible=f.third;
    if(f.third&&ship.visible) this.cameraArm(camera,f);
    if(exiting&&this.berth) {
      const t=smoothstep(this.transition,.46,1.45);
      const z=4.08+4.92*t;
      const {angle}=this.berth;
      scout.visible=this.transition>.46;
      scout.position.set(0,Math.max(0,1-(z-4)*Math.tan(angle)),z).applyQuaternion(ship.quaternion).add(ship.position);
      scout.position.lerp(this.head.set(0,f.altitude,0),smoothstep(t,.53,1));
      // Start on the open hatch, then give control back to the walking view.
      const blend=smoothstep(this.transition,.94,1.45);
      const end=camera.position.clone(),q=camera.quaternion.clone();
      camera.position.set(4.8,3.35,12.6).applyQuaternion(ship.quaternion).add(ship.position);
      camera.lookAt(scout.position.x,scout.position.y+1.18,scout.position.z);
      camera.position.lerp(end,blend);
      camera.quaternion.slerp(q,blend);
    }
    const speed=exiting?4.7:f.speed;
    const moving=speed>.12;
    const sprint=smoothstep(speed,4.2,7.2);
    // Keep the eye on the target while the pelvis follows a side-step.
    // Back-pedalling reverses the gait instead of turning the body around.
    const bearing=moving&&!exiting?course-f.heading:0;
    const back=cos(bearing)<-.24;
    if(reset)this.strideAngle=0;
    const facing=clamp(Math.atan2(sin(bearing)*(back?-1:1),Math.abs(cos(bearing))),-.91,.91);
    this.strideAngle=T.MathUtils.damp(this.strideAngle,-facing,12,dt);
    const cadence=moving?clamp(speed*.36,.35,1.57)+.38*sprint:1;
    this.stride+=dt*cadence*(back?-1:1);
    animateHunter(scout,this.stride,moving,false);
    const body=scout.children[0];
    const lean=-.102*sprint;
    body.rotation.x+=lean;
    body.rotation.y+=this.strideAngle;
    for(const s of [-1,1])body.getObjectByName('hip'+s)!.rotation.x-=lean;
    body.position.x=moving?(.027+.01*sprint)*sin(this.stride*10):0;
    this.observer.update(f,camera,dt,reset,this.stride*10,turn);
    if(exiting)this.observer.view.visible=false;
    this.hunterVision.update(f.thermal,this.cloak,f.time);
    this.contact.visible=scout.visible&&!f.thermal&&!exiting;
    if(!scout.visible) return hover;
    const support=this.support(f,exiting);
    this.plantFeet(support,this.strideAngle,exiting&&this.berth?boardingSurface(ship,this.berth.angle,support):undefined);
    if(this.contact.visible){
      const offset=clamp(.65/(.4+Math.max(0,sun.y)),.2,1.3);
      const x=-sun.x*offset*.48,z=-sun.z*offset*.48;
      this.contact.position.set(x,support.height(x,z)+.027,z);
      this.contact.quaternion.setFromUnitVectors(UP,support.normal);
      this.contact.rotateY(Math.atan2(sun.x,sun.z));
      this.contact.scale.set(.54,1,.65+offset*.53);
      this.contact.material.opacity=(.28+.5*smoothstep(sun.y,0,.25))*(1-this.cloak*.84);
    }
    return hover;
  }

  update(f:PlanetFrame,sun:T.Vector3,camera:T.PerspectiveCamera) {
    const {ship,attitude}=this;
    const prev=this.previous;
    const consecutive=prev&&f.time>=prev.time&&f.time-prev.time<.5;
    const dt=clamp(f.dt,0,.1);
    const switching=consecutive&&prev.onFoot!==f.onFoot;
    this.transition=switching&&f.agl<=3.1?0:consecutive?this.transition+dt:Infinity;
    if(!consecutive) this.cloak=f.cloak?1:0;
    this.cloak=T.MathUtils.damp(this.cloak,f.cloak?1:0,13,dt);
    if(this.cloak<.005) this.cloak=0;
    const flying=!f.onFoot;
    const position={lat:f.lat,lon:f.lon,altitude:0};
    const delta=f.speed>0&&consecutive&&!switching?geoToENU({...prev,altitude:0},position):null;
    const travel=delta?Math.hypot(delta.east,delta.north):0;
    const vx=travel>1e-6?-delta!.east/travel:sin(f.heading);
    const vz=travel>1e-6?delta!.north/travel:-cos(f.heading);
    const velocity=flying?f.speed:0;
    const climb=dt&&consecutive&&!switching?(f.altitude-prev.altitude)/dt:0;
    const speed=Math.min(velocity,38);
    attitude.sample(f.time,f.heading,vx*speed,vz*speed,f.agl);
    const turn=dt&&consecutive&&!switching?Math.sin(f.heading-prev.heading)/dt:0;
    this.bank=T.MathUtils.damp(this.bank,clamp(-turn*.32,-.37,.37),5,dt);
    let agl=f.agl;
    if(flying){
      this.contact.visible=this.scout.visible=this.observer.view.visible=false;
      ship.visible=true;
      this.ground.set(0,f.altitude-f.agl,0);
      if(f.third&&this.transition<.53) agl*=smoothstep(this.transition,0,.53);
      ship.position.set(0,this.ground.y+agl,0);
      if(f.third){
        const bank=this.bank*smoothstep(agl,3,28)*attitude.speed;
        ship.rotation.set(attitude.pitch+clamp(Math.atan2(climb,78)*.19,-.23,.23),-f.heading,attitude.roll+bank,'YXZ');
        if(this.berth&&this.transition<.53) {
          const weight=1-smoothstep(agl,.1,3);
          ship.position.y+=(this.berth.height-this.ground.y)*weight;
          ship.quaternion.slerp(this.berth.rotation,weight);
        }
      }else{
        // Pitch about the seat rather than displacing the pilot's eye.
        ship.quaternion.copy(camera.quaternion);
        ship.position.set(0,-2.67,0).applyQuaternion(ship.quaternion).add(camera.position);
      }
    }else agl=this.walk(f,camera,sun,dt,turn,!consecutive||!!switching,Math.atan2(vx,-vz));
    const config=landingConfiguration(agl);
    const active=agl>0;
    setShipFlying(ship,active,false,true,config,attitude.rotor);
    this.struts(this.berth,1-smoothstep(agl,0,.36));
    if(this.berth&&config.ramp>0){
      this.ramp.rotation.x+=(this.berth.angle-rampGrade)*smoothstep(config.ramp,.62,1);
    }
    // The pilot's own visor and the instrument panel stay readable. In
    // external view, power follows the wearer to the deployed vehicle.
    this.shipVision.update(f.thermal&&(f.third||f.onFoot),flying&&f.third?this.cloak:0,f.time);
    this.wake.update(f,ship,vx*velocity,f.vertical??climb,vz*velocity);
    const drive=attitude.drive;
    const lift=active?clamp(.42+climb*.014,.22,1)*smoothstep(agl,0,1):0;
    this.instruments.update(f,camera.aspect,Math.max(Math.abs(drive),lift),config.gear,attitude.brake);
    if(!ship.visible||flying&&!f.third) this.effects.hide();
    else {
      // Match the projected ring to the local terrain gradient without
      // querying the global elevation layer for every vertex in every frame.
      const fix=flying?f:f.ship!;
      if(agl<80&&(!this.fix||this.fix.lat!==fix.lat||this.fix.lon!==fix.lon||this.fix.heading!==fix.heading)){
        const {project}=tangent(fix.lat,fix.lon);
        const dx=(project(7,0).y-project(-7,0).y)/14;
        const dz=(project(0,7).y-project(0,-7).y)/14;
        this.grade=(x,z)=>this.ground.y+(x-this.ground.x)*dx+(z-this.ground.z)*dz;
        const {lat,lon,heading}=fix;
        const wet=surfaceWet(lat,lon);
        this.fix={lat,lon,heading,wet,clear:!wet&&landingPad(fix)?.block===null};
      }
      this.effects.update({
        time:f.time,dust:this.ground,
        environment:{density:1.225*Math.exp(-Math.max(0,f.altitude)/8100),gravity:9.81,
          vacuum:f.altitude>100000,ground:this.fix?.wet?'#99cad0':'#b59972'},
        ship:{model:ship,thrust:lift,cruise:flying?drive:0,brake:flying?attitude.brake:0,
          velocity:{x:vx*velocity,y:climb,z:vz*velocity}},
        landing:agl<80?{ground:this.ground,height:this.grade!,clearance:agl,size:7.95,
          active:active&&!!this.fix?.clear}:undefined,
      });
      // The ground's coordinates change in the floating frame even with a
      // stationary hull. Keep the cached footprint centred on the same fix.
      this.footprint.position.set(this.ground.x,this.ground.y+.028,this.ground.z);
    }
    this.previous={...position,altitude:f.altitude,time:f.time,heading:f.heading,onFoot:f.onFoot};
  }

  dispose() {
    this.root.removeFromParent();
    this.effects.dispose();
    this.shipVision.dispose();
    this.hunterVision.dispose();
    this.observer.view.clear();
    this.root.traverse(object=>{
      if(object instanceof T.Mesh){
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.root.clear();
  }
}
