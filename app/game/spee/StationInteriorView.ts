import {kindle,type Finish,type FinishTier} from './Finish';
import * as T from 'three';
import {createHunter,animateHunter} from './models';
import {block} from './Panels';
import {clad} from './matter';
import {concourse,loader,roof,shutter,straps,tones} from './stationHall';
import {become} from './yautjaHunter';
import {voyageBasis} from './VoyageSky';
import {starInfo} from './starflight';
import type {StarView} from './StarView';
import type {SpaceLog} from './space';
import {cartZ,deckElevation,doorZ,loadTime,stationBlocked} from './stationInterior';

const {steel,iron,gold,warm}=tones,sides=[-1,1];

export class StationInteriorView{
  private scene=new T.Scene();private kindled:unknown;
  private camera=new T.PerspectiveCamera(73,1,.04,66);
  private window=new T.PerspectiveCamera();
  private shutters=sides.map(shutter);
  private cart=loader();
  private parcel=new T.Mesh(block(1.52,.78,1,.02),clad(new T.MeshStandardMaterial({roughness:.6,metalness:.25}),'metal',.7,.35));
  private actor?:T.Group;
  private port='';
  private clipping=new T.Frustum();
  private clip=new T.Matrix4();
  private pane=new T.Box3(new T.Vector3(-12,2,-13.55),new T.Vector3(12,6.4,-13.36));
  private back=new T.Vector3();
  private lamp=new T.PointLight(gold,7,5);
  private offset=new T.Vector3();
  constructor(){
    // Starlight from the window, a lamp over each table, one above the lock.
    const star=new T.DirectionalLight(0xcfe0ff,.9),lamp=(color:number,power:number,far:number,x:number,y:number,z:number)=>{
      const l=new T.PointLight(color,power,far,1.6);l.position.set(x,y,z);return l;};
    star.position.set(-3,6,-9);
    // The lamp troughs together: one light from the roof, that every table and crate cuts.
    const troughs=new T.DirectionalLight(warm,1.35),eye=troughs.shadow.camera;
    troughs.position.set(2.4,12,1.5);troughs.target.position.set(0,0,-.5);troughs.castShadow=true;
    eye.left=-13;eye.right=13;eye.top=14.5;eye.bottom=-14.5;eye.near=2;eye.far=16;
    troughs.shadow.mapSize.set(2048,2048);troughs.shadow.bias=-.0006;troughs.shadow.normalBias=.03;
    for(const o of [...this.shutters,this.cart])o.traverse(m=>{m.castShadow=m.receiveShadow=true;});
    this.lamp.position.set(0,1.64,0);
    this.scene.add(star,new T.HemisphereLight(0xc3d0da,0x4a3f35,.95),troughs,troughs.target,lamp(warm,26,13,-7.6,2.9,-.4),lamp(warm,26,13,7.6,2.9,-.4),
      lamp(warm,34,17,0,4.6,5.6),lamp(0xbfd8ff,20,14,0,4.4,-9),lamp(warm,8,6,0,3.4,11),...this.shutters,this.cart);
    this.cart.add(this.parcel,this.lamp);
    this.parcel.add(straps());
  }
  render(renderer:T.WebGLRenderer,log:SpaceLog,sky?:StarView,hunter?:string,last?:{finish:Finish;tier:FinishTier}){
    const s=log.interior,f=log.interstellar;
    if(!s||!f)return;
    if(this.port!==s.station){
      const hall=this.scene.getObjectByName('hall');
      if(hall){this.release(hall);this.scene.remove(hall);}
      const room=concourse(s,starInfo(f).target.name);
      room.name='hall';this.scene.add(room);this.port=s.station;
    }
    this.shutters.forEach((g,i)=>g.position.set(sides[i]*2.36*s.gate,0,doorZ));
    this.cart.position.set(s.cart,.04*Math.sin(s.time*3)+.04,cartZ);
    this.parcel.visible=!!s.loading;
    this.lamp.intensity=3+Math.sin(s.time*6);
    this.parcel.material.color.setHex(s.order==='iron'?steel:s.order==='carbon'?iron:0xc9a3ff);
    this.parcel.position.y=.95+(1-s.loading/loadTime)*3;
    const c=this.camera,canvas=renderer.domElement;
    c.aspect=canvas.width/Math.max(1,canvas.height);c.updateProjectionMatrix();
    c.rotation.set(s.pitch,-s.yaw,0,'YXZ');
    const y=deckElevation(s.z),bob=.026*Math.sin(s.stride*2)*Math.min(s.motion/3,1);
    c.position.set(s.x,y+1.86+bob,s.z);
    const back=this.back.set(0,0,1).applyQuaternion(c.quaternion);
    let boom=0;
    if(s.third){
      for(let i=.1;i<=3.81;i+=.1){
        const x=s.x+back.x*i,z=s.z+back.z*i,h=c.position.y+back.y*i+.38;
        if(stationBlocked(s,x,z,.22)||h<deckElevation(z)+.28||h>(z>8.1?3.75:Math.min(5.3,roof(x)-.5)))break;
        boom=i;
      }
    }
    if(boom>1.16&&!this.actor){this.scene.add(this.actor=createHunter(false,hunter));this.actor.traverse(o=>{o.castShadow=true;});}
    if(this.actor)this.actor.visible=boom>1.16;
    if(this.actor?.visible){
      become(this.actor,hunter);
      c.position.addScaledVector(back,boom);c.position.y+=.38;
      this.actor.position.set(s.x,y,s.z);this.actor.rotation.y=-s.yaw;
      animateHunter(this.actor,s.motion>.01?s.stride*.1:s.time,s.motion>.01,false);
    }
    const auto=renderer.autoClear,shades=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=last?.tier!=='eco';
    if(this.kindled!==this.port){this.kindled=this.port;kindle(this.scene);}
    const framed=last?.finish.begin(renderer,last.tier);
    try{
      renderer.autoClear=true;
      c.updateMatrixWorld();
      this.clip.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
      const windowVisible=this.clipping.setFromProjectionMatrix(this.clip).intersectsBox(this.pane);
      if(sky&&windowVisible&&(s.gate>.001||c.position.z<doorZ)){
        // The panorama looks out of the axial end opposite the berths.
        // Transfer the eye to that end without moving the player's hull.
        const basis=voyageBasis(f).invert();
        const port=voyageBasis({forward:this.offset.copy(f.gate).negate(),up:f.up});
        this.window.aspect=c.aspect;this.window.fov=c.fov;
        this.window.quaternion.copy(basis).multiply(port).multiply(c.quaternion);
        this.window.position.copy(c.position).applyQuaternion(port)
          .addScaledVector(f.gate,-145).sub(f.position).applyQuaternion(basis);
        sky.render(renderer,this.window,f);
        renderer.clearDepth();renderer.autoClear=false;
      }
      renderer.render(this.scene,c);
      if(framed)last!.finish.end(renderer,{camera:c,tier:last!.tier,time:s.time,lens:false,dry:true});
    }finally{renderer.shadowMap.enabled=shades;last?.finish.drop(renderer);renderer.autoClear=auto;}
  }
  private release(group:T.Object3D){
    group.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose();
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          m.map?.dispose();m.dispose();
        }
      }
    });
  }
  dispose(){this.release(this.scene);this.scene.clear();}
}
