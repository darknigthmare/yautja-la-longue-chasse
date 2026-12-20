import * as T from 'three';
import type { World } from './World';
import { missionJD, type SpeeState } from './simulation';
import { helm, speed, type Helm, type SpaceLog } from './space';
import { geoToENU } from './geo';
import { Hangar } from './Hangar';
import { createShip, Panels, setShipFlying } from './models';
import { PilotSeat } from './PilotSeat';
import { Deployment } from './Deployment';
import { chaseArm } from './launch';
import { dockingCamera, dockingPose } from './docking';

const {clamp,smoothstep,lerp}=T.MathUtils;
const home=dockingPose(0);
const sides=[-1,1];
const bronze=0xac7852,iron=0x203546,steel=0x52667a,ice=0x76fff0,amber=0xffb160;

// A wide, armoured canopy for the command bridge. The skiff retains its
// original canopy and articulated controls. Both have a live orbital dial.
function bridge(){
  const b=new Panels();
  for(const s of sides){
    b.beam(iron,[s*1.73,-1,-1.92],[s*1.38,.88,-1.92],.18);
    b.beam(bronze,[s*1.63,-1,-1.84],[s*1.28,.88,-1.84],.071);
    b.beam(ice,[s*1.59,-1,-1.82],[s*1.49,-.46,-1.82],.019,true);
    b.beam(steel,[s*1.38,.88,-1.92],[s*.68,1.14,-1.92],.14);
    b.beam(bronze,[s*.85,-.83,-1.72],[s*1.66,-.42,-1.86],.13);
    b.beam(iron,[s*.72,-.83,-1.72],[s*1.61,-.57,-1.86],.29);
    for(let i=0;i<8;i++){
      b.box(i%4?ice:amber,s*(1.07+i*.063),-.655+i*.022,-1.64,.031,.042,.02,true);
    }
    b.box(steel,s*1.65,-.79,-1.72,.22,.33,.32);
    b.box(iron,s*1.65,-.78,-1.55,.18,.28,.05);
  }
  b.box(iron,0,-.96,-1.76,3.8,.29,.45);
  return b.build('carrier-bridge');
}

function panel(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=192;
  const g=canvas.getContext('2d',{alpha:false})!;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;
  map.generateMipmaps=false;
  const slab=new Panels();
  slab.box(iron,0,0,-.06,1.32,.293,.096);
  slab.box(bronze,0,.142,-.02,1.32,.012,.018);
  const root=slab.build('space-console');
  const display=new T.Mesh(new T.PlaneGeometry(1.25,.2344),new T.MeshBasicMaterial({map,toneMapped:false}));
  root.add(display);
  root.rotation.x=-.315;
  let previous=-Infinity;
  function update(s:SpeeState,h:Helm,shuttle:boolean,aspect:number,power:number){
    root.visible=!s.third;
    if(!root.visible)return;
    const compact=Math.min(shuttle?.84:1,aspect*.92);
    root.scale.set(compact,.78+.22*compact,1);
    root.position.set(0,shuttle?-.493:-.652,shuttle?-1.17:-1.43);
    if(s.time>=previous&&s.time-previous<1/20)return;
    previous=s.time;
    g.fillStyle='#061219';g.fillRect(0,0,1024,192);
    g.strokeStyle='#2d6270';g.lineWidth=3;g.strokeRect(4,4,1016,184);
    const heading=(Math.round(h.heading*180/Math.PI)%360+360)%360;
    const group=(x:number,name:string,value:string)=>{
      g.fillStyle='#7ed6d0';g.font='600 25px sans-serif';g.fillText(name,x,45);
      g.fillStyle='#defff9';g.font='bold 54px monospace';g.fillText(value,x,110);
    };
    group(33,'ALTITUDE · KM',(h.altitude/1000).toFixed(1));
    group(394,'CAP',String(heading).padStart(3,'0')+'°');
    group(690,'VITESSE · M/S',String(Math.round(speed(h))));
    for(let i=0;i<48;i++){
      g.fillStyle=i/48<power?i<37?'#7bfff1':'#ffc178':'#21404c';
      g.fillRect(33+20*i,140,15,20);
    }
    map.needsUpdate=true;
  }
  return {root,update,map};
}

/** Metres around the active helm. The globe and both vehicle passes share
 * one viewing direction, with independent depth ranges for each scale. */
export class SpaceView {
  private readonly camera=new T.PerspectiveCamera(64,1,.05,1600);
  private readonly size=new T.Vector2();
  private readonly bayScene=new T.Scene();
  private readonly carrier=new T.Group();
  private readonly room:Hangar;
  private readonly scene=new T.Scene();
  private readonly skiff=createShip();
  private readonly seat=new PilotSeat(this.skiff);
  private readonly drive=new Deployment(this.scene);
  private readonly cockpit=bridge();
  private readonly dial=panel();
  private readonly attitude=new T.Quaternion();
  private readonly angles=new T.Euler();
  private readonly world:World;

  constructor(world:World){
    this.world=world;
    const deck=new T.Scene();
    this.room=new Hangar(deck,world.orbit.bayMaps);
    this.room.departure(0,0,false,0);
    this.carrier.add(...deck.children);
    // Keep the hangar rim lights aimed at their deck as it recedes from
    // the floating origin. Three's default target stays at the world origin.
    const targets:T.Object3D[]=[];
    this.carrier.traverse(node=>{if(node instanceof T.DirectionalLight)targets.push(node.target);});
    for(const target of targets)this.carrier.add(target);
    this.bayScene.add(this.carrier);
    const key=new T.DirectionalLight(0xffdcc0,2.1);
    key.position.set(-5,4,9);
    const rim=new T.DirectionalLight(0x9fe0ff,2.7);
    rim.position.set(6,9,-8);
    this.camera.add(this.cockpit,this.dial.root);
    this.scene.add(this.camera,this.skiff,key,rim,new T.HemisphereLight(0xc9dfff,0x737289,1.36));
  }

  private aimCamera(log:SpaceLog,h:Helm,third:boolean,fast:number,distance:number){
    const c=this.camera,shuttle=!!log.skiff;
    const dock=shuttle&&(log.order==='return'||log.order==='align');
    const align=dock?1-smoothstep(distance,855,1220):0;
    this.attitude.setFromEuler(this.angles.set(h.pitch,-h.heading,0,'YXZ'));
    this.skiff.quaternion.copy(this.attitude);
    this.cockpit.visible=!third&&!shuttle;
    this.cockpit.scale.x=clamp(c.aspect/1.76,.23,1.6);
    if(!third){
      c.fov=64+fast*4;
      c.position.set(0,shuttle?2.67:46,shuttle?0:20).applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      c.rotateX(-.075);
    }else if(shuttle){
      // Start on the same arm as the launch shot. On return, converge
      // to dockingCamera(0) before the autopilot hands back to the bay.
      const arm=chaseArm(c.aspect,1,h.altitude,h.altitude,0);
      const lens=dockingCamera(0,c.aspect);
      const back=lerp(arm.length*Math.cos(arm.elevation),home.z-lens.z,align);
      const rise=lerp(2+arm.length*Math.sin(arm.elevation),lens.y-home.y,align);
      const look=lerp(2+arm.aim,lens.lookY-home.y,align);
      c.position.set(0,rise,back).applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      c.rotateX(-Math.atan2(rise-look,back));
      c.fov=lerp(64+fast*9,lens.fov,align);
    }else{
      c.fov=50+6*fast;
      const back=Math.max(650,185+342/(Math.tan(c.fov*Math.PI/360)*c.aspect));
      const rise=130+(back-650)*.24;
      c.position.set(0,rise,back).applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      c.rotateX(-Math.atan2(rise-15,back-103));
    }
    c.updateProjectionMatrix();
    // The cockpit is parented to this camera in the near scene. Refresh
    // its world transform before rendering the separate carrier scene.
    c.updateMatrixWorld();
  }

  render(s:SpeeState,dt:number){
    const log=s.space;
    if(!log||!this.world.fit(dt))return;
    const {renderer,orbit}=this.world;
    const c=this.camera,size=renderer.getSize(this.size);
    c.aspect=size.x/Math.max(1,size.y);
    const h=helm(log),shuttle=!!log.skiff;
    const velocity=speed(h),fast=smoothstep(velocity,45,shuttle?11500:8300);
    const power=log.order==='brake'?0:clamp(.06+.55*smoothstep(velocity,0,180)+fast*.39,0,1);
    const fix=geoToENU(log.carrier,h);
    this.carrier.position.set(fix.east,fix.up,-fix.north);
    this.carrier.rotation.set(shuttle?0:h.pitch,-log.carrier.heading,0,'YXZ');
    const distance=this.carrier.position.length();
    const jd=missionJD(s);
    this.world.firstPerson=!s.third;
    this.aimCamera(log,h,s.third,fast,distance);
    const range=this.carrier.position.distanceTo(c.position);
    const visible=(s.third||shuttle)&&range<150000;
    if(visible)this.room.update(s.time,jd,log.carrier,shuttle,shuttle?.1:power);
    this.skiff.visible=shuttle;
    if(shuttle){
      const brake=Number(log.order==='brake');
      setShipFlying(this.skiff,true,false,true,undefined,s.time*(3+8*power));
      this.seat.update(!s.third,!s.third,c.aspect,power,0,brake);
      this.drive.update({time:s.time,ship:{model:this.skiff,thrust:power*.16,cruise:power,brake,
        velocity:{x:h.east,y:h.up,z:-h.north}}});
    }else this.drive.hide();
    this.dial.update(s,h,shuttle,c.aspect,power);

    const reset=renderer.info.autoReset,clear=renderer.autoClear;
    renderer.info.autoReset=false;
    renderer.info.reset();
    try{
      orbit.render(dt,h.altitude,h,jd,c);
      renderer.autoClear=false;
      if(visible){
        c.near=clamp(range/230,.12,500);
        c.far=range+1000;
        c.updateProjectionMatrix();
        renderer.clearDepth();
        renderer.render(this.bayScene,c);
      }
      if(shuttle||!s.third){
        c.near=.04;c.far=160;
        c.updateProjectionMatrix();
        renderer.clearDepth();
        renderer.render(this.scene,c);
      }
    }finally{
      renderer.autoClear=clear;
      renderer.info.autoReset=reset;
    }
  }

  dispose(){
    this.room.dispose();
    this.drive.dispose();
    this.dial.map.dispose();
    this.scene.traverse(node=>{
      if(node instanceof T.Mesh){
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    this.scene.clear();
    this.bayScene.clear();
  }
}
