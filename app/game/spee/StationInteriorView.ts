import {kindle,type Finish,type FinishTier} from './Finish';
import * as T from 'three';
import {Panels,createHunter,animateHunter} from './models';
import {become} from './yautjaHunter';
import {voyageBasis} from './VoyageSky';
import {seedOf} from './starCatalog';
import {starInfo} from './starflight';
import type {StarView} from './StarView';
import type {SpaceLog} from './space';
import {cartZ,cargoSide,deckElevation,deckObjects,doorZ,loadTime,stationBlocked,stops,
  type StationInterior} from './stationInterior';

const steel=0x6a8292,hull=0x344c60,iron=0x172731,dark=0x08121e,brass=0xb57a42,
  ice=0x81f1ff,gold=0xffaf54,cream=0xe6ded0;
const sides=[-1,1];

function sign(text:string,color:number,w:number,x:number,y:number,z:number,reverse=false){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=96;
  const g=canvas.getContext('2d')!;
  g.fillStyle='#061320';g.fillRect(0,0,512,96);
  g.fillStyle='#'+new T.Color(color).getHexString();
  g.fillRect(0,0,8,96);g.fillRect(504,0,8,96);
  g.font='bold 56px system-ui';g.textAlign='center';
  g.fillText(text.toUpperCase(),256,69,450);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(w,w*96/512),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  plate.position.set(x,y,z);
  if(reverse)plate.rotation.y=Math.PI;
  return plate;
}

function terminal(p:Panels,x:number,y:number,z:number,w:number,d:number,tint:number){
  p.box(iron,x,y+.51,z,w,1.02,d);
  p.box(steel,x,y+.72,z,w+.02,.11,d+.025);
  p.box(brass,x,y+.21,z,w+.04,.28,d+.03);
  p.box(tint,x,y+.93,z,w+.03,.031,d+.035,true);
  p.box(hull,x,y+1.07,z,w+.08,.11,d+.06);
  for(const a of [-1,0,1]){
    const u=x+a*w*.31;
    p.box(dark,u,y+1.139,z,w*.28,.033,d*.82);
    for(let i=0;i<5;i++){
      p.box(i===2?cream:tint,u,y+1.16,z+d*(i-2)*.135,w*(.085+.15*Math.abs(Math.sin(i+a))),.016,.031,true);
    }
    p.box(iron,u,y+.51,z+d/2,w*.277,.22,.05);
    p.box(tint,u,y+.51,z+d/2+.033,w*.12,.028,.02,true);
  }
}

function concourse(s:StationInterior,name:string){
  const rim=[0x57f9eb,0xe29d55,0x829aff][seedOf(s.station)%3];
  const root=new T.Group(),p=new Panels();
  const floor=(x:number,z:number,width:number,depth:number,y:number)=>{
    p.box(iron,x,y-.16,z,width,.29,depth);
    const cols=Math.floor(width/2),rows=Math.floor(depth/2);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      p.box((i+j)%3?hull:0x405769,x+((i+.5)/cols-.5)*width,y-.04,z+((j+.5)/rows-.5)*depth,
        width/cols-.018,.08,depth/rows-.018);
    }
  };
  floor(0,.75,24,15.5,0);
  floor(0,-11.475,24,3.95,.8);
  floor(0,10.975,4.72,4.95,0);
  const slope=Math.atan(.32);
  p.add(new T.BoxGeometry(24,.18,Math.hypot(2.5,.8)+.06).rotateX(slope),hull,0,.305,-8.25);
  for(let i=1;i<12;i++){
    const z=-7-i*2.5/12;
    p.box(steel,0,deckElevation(z),z,24,.022,.038);
  }
  p.box(iron,0,3.3,13.55,4.82,6.6,.2);
  // Overhead loading gantries sit above both sidings.
  for(const a of sides){
    for(const z of [cartZ-.74,cartZ+.74]){
      p.box(brass,a*10.4,4.81,z,3.2,.51,.22);
      p.box(gold,a*10.4,4.56,z,2.4,.05,.22,true);
    }
    p.box(iron,a*10.4,4.97,cartZ,1.8,.78,1.4);
    for(let i=0;i<5;i++){
      const x=a*(3.25+1.93*i);
      p.box(steel,x,2.14,8.48,1.82,3.78,.086);
      p.box(iron,x,2.41,8.41,1.64,2.92,.1);
      p.box(brass,x,1.12,8.33,1.66,.35,.095);
      p.box(rim,x,3.58,8.32,1.38,.05,.09,true);
      for(let j=0;j<5;j++)p.box(hull,x,1.86+.25*j,8.31,1.36,.096,.1);
    }
  }
  p.box(iron,0,6.48,0,24,.24,27);
  p.box(iron,0,5.25,doorZ,24,2.4,.4);
  p.box(iron,0,4.19,11,4.72,.28,5);
  p.box(hull,0,1.01,-13.55,24,2.02,.22);
  p.box(ice,0,2.02,-13.39,24,.04,.05,true);
  p.box(brass,0,6.14,-13.39,24,.45,.22);
  for(const i of [-3,-2,-1,1,2,3]){
    p.beam(steel,[i*3.97,1.87,-13.47],[i*3.35,6.28,-13.47],.23);
    p.beam(rim,[i*3.97,1.87,-13.337],[i*3.35,6.28,-13.337],.034,true);
  }
  for(const a of sides){
    p.box(hull,a*12.16,3.2,-2.5,.32,6.4,22);
    p.box(hull,a*7.18,3.2,8.65,9.64,6.4,.3);
    p.box(hull,a*2.54,2.05,11,.36,4.1,5);
    p.box(brass,a*2.26,2,13.35,.18,4,.21);
    p.box(rim,a*2.26,.34,11,.08,.056,4.94,true);
    p.box(rim,a*2.26,3.86,11,.08,.056,4.94,true);
    p.box(brass,a*2.28,2,doorZ,.16,4,.54);
    for(let k=0;k<6;k++){
      const z=7.85-k*3.94;
      p.box(iron,11.91*a,3.2,z,.17,6.4,.5);
      p.box(steel,0,6.14,z,24,.33,.5);
      p.beam(brass,[a*11.74,4,z],[a*9.39,6.22,z],.41);
      p.beam(ice,[a*11.65,3.84,z],[a*9.27,6.12,z],.041,true);
      p.box(rim,11.8*a,2.55,z,.061,2.53,.1,true);
      p.box(cream,a*3.58,5.96,z,5.42,.09,.16,true);
    }
    for(const x of [1.32,4.52,8.7]){
      p.box(dark,a*x,6.02,-2.5,.3,.22,21.5);
      p.box(x===4.52?rim:ice,a*x,5.88,-2.5,.072,.052,21.5,true);
      p.beam(rim,[a*x,.013,-7],[a*x,.813,-9.5],.034,true);
    }
    p.box(dark,0,.01,cartZ+a*.52,24,.025,.14);
    p.box(steel,0,.026,cartZ+a*.52,24,.016,.046);
    for(let i=-16;i<=16;i++){
      p.add(new T.BoxGeometry(.23,.015,.11).rotateY(a*.46),gold,i*.72,.012,cartZ+a*.92,true);
    }
    const freight=cargoSide(s)===a,color=freight?gold:ice,z=freight?2.86:.36;
    p.box(color,a*4.44,.012,z,6.31,.016,.052,true);
    p.box(color,a*1.29,.012,(8.48+z)/2,.049,.016,8.48-z,true);
    p.add(new T.TorusGeometry(.68,.031,5,32).rotateX(Math.PI/2),color,a*7.6,.018,z,true);
    p.box(dark,a*7.6,2.77,-1.62,4.82,1,.41);
    for(const x of [6,9.2])p.box(steel,x*a,4.6,-1.62,.14,3.12,.14);
    root.add(sign(freight?stops.cargo:stops.market,color,4.68,a*7.6,2.77,-1.4));
  }
  for(const b of deckObjects){
    const {x,z,w,d}=b,y=deckElevation(z);
    p.box(dark,x,y+.002,z,w+.225,.009,d+.225);
    if(b.kind==='counter'||b.kind==='console')terminal(p,x,y,z,w,d,b.kind==='console'?rim:Math.sign(x)===cargoSide(s)?gold:ice);
    if(b.kind==='bench'){
      p.box(iron,x,y+.24,z,w,.48,d);
      p.box(brass,x,y+.56,z,w,.18,d+.01);
    }
    if(b.kind==='column'){
      p.box(iron,x,3,z,w,6,d);
      for(const h of [.3,1.77,4.44,5.57]){
        p.box(steel,x,h,z,w+.05,.27,d+.05);
        p.box(rim,x,h+.19,z,w+.016,.041,d+.016,true);
      }
    }
    if(b.kind==='rack'){
      for(let j=0;j<3;j++){
        p.box(j===1?brass:steel,x,.52+j*1.1,z,w,1,d);
        p.box(iron,x,.52+j*1.1,z,w+.04,.49,d+.04);
        p.box(gold,x,.52+j*1.1,z,w+.05,.039,d+.05,true);
      }
    }
  }
  root.add(p.build('quai'),sign(name,rim,3.55,0,3.18,8.82),sign(stops.home,ice,3.45,0,2.35,13.42,true),
    sign(stops.home,ice,3.55,0,4.59,8.27,true),sign(stops.scope,rim,3.12,0,1.48,-11.55));
  return root;
}

function shutter(a:number){
  const p=new Panels();
  p.box(steel,a*1.18,2,0,2.36,4,.3);
  p.box(hull,a*1.24,2,0,1.78,3.64,.34);
  p.box(iron,a*1.24,2,0,1.72,2.62,.36);
  p.box(ice,a*.077,2,0,.06,3.85,.38,true);
  for(const side of sides){
    for(let i=0;i<7;i++){
      p.add(new T.BoxGeometry(.14,.26,.05).rotateZ(-a*.31),i%2===0?brass:dark,
        a*1.83,.8+i*.35,.205*side);
    }
    for(const y of [.8,3.06]){
      p.box(steel,a*1.15,y,.203*side,.78,.28,.09);
      p.box(gold,a*1.15,y,.25*side,.55,.03,.021,true);
    }
    for(const y of [.44,3.56])p.box(brass,1.1*a,y,.18*side,2,.22,.12);
    for(const r of [.88,1.03,1.22]){
      p.add(new T.TorusGeometry(r,r===1.03?.084:.022,6,24,Math.PI).rotateZ(-a*Math.PI/2),
        r===1.03?brass:ice,0,1.92,.212*side,r!==1.03);
    }
  }
  return p.build('sas');
}

function loader(){
  const p=new Panels();
  p.box(iron,0,.24,0,2.18,.38,1.26);
  p.box(brass,0,.47,0,2.11,.16,1.18);
  for(const side of sides){
    p.box(gold,0,.28,.633*side,1.77,.066,.042,true);
    p.box(steel,.97*side,.88,0,.2,.81,1.04);
    p.box(ice,.97*side,1.32,0,.15,.1,.76,true);
  }
  return p.build('navette');
}

export class StationInteriorView{
  private scene=new T.Scene();private kindled:unknown;
  private camera=new T.PerspectiveCamera(73,1,.04,66);
  private window=new T.PerspectiveCamera();
  private shutters=sides.map(shutter);
  private cart=loader();
  private parcel=new T.Mesh(new T.BoxGeometry(1.59,.78,1.03),new T.MeshStandardMaterial());
  private actor?:T.Group;
  private port='';
  private clipping=new T.Frustum();
  private clip=new T.Matrix4();
  private pane=new T.Box3(new T.Vector3(-12,2,-13.55),new T.Vector3(12,6.4,-13.36));
  private back=new T.Vector3();
  private lamp=new T.PointLight(gold,7,5);
  private offset=new T.Vector3();
  constructor(){
    const light=new T.DirectionalLight(0xffe6ce,2.04);
    light.position.set(-5,7,-4);
    const lockLight=new T.PointLight(ice,15,7);
    lockLight.position.set(0,2.98,10.36);
    this.lamp.position.set(0,1.64,0);
    this.scene.add(light,lockLight,new T.HemisphereLight(0xe0f3ff,0xa1adbc,1.69),
      ...this.shutters,this.cart);
    this.cart.add(this.parcel,this.lamp);
    const straps=new Panels();
    for(const x of [-.61,.61]){
      straps.box(brass,x,0,0,.104,.82,1.068);
      straps.box(gold,x,0,0,.032,.83,1.082,true);
    }
    straps.box(brass,0,.31,0,1.598,.093,1.052);
    straps.box(ice,0,.05,-.52,.38,.07,.03,true);
    this.parcel.add(straps.build('sangles'));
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
    this.lamp.intensity=8+3*Math.sin(s.time*6);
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
        if(stationBlocked(s,x,z,.22)||h<deckElevation(z)+.28||h>(z>8.1?3.75:5.52))break;
        boom=i;
      }
    }
    if(boom>1.16&&!this.actor)this.scene.add(this.actor=createHunter(false,hunter));
    if(this.actor)this.actor.visible=boom>1.16;
    if(this.actor?.visible){
      become(this.actor,hunter);
      c.position.addScaledVector(back,boom);c.position.y+=.38;
      this.actor.position.set(s.x,y,s.z);this.actor.rotation.y=-s.yaw;
      animateHunter(this.actor,s.motion>.01?s.stride*.1:s.time,s.motion>.01,false);
    }
    const auto=renderer.autoClear;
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
    }finally{last?.finish.drop(renderer);renderer.autoClear=auto;}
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
