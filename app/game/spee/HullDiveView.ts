import * as T from 'three';
import {Panels} from './Panels';
import {hullSurface} from './carrierContact';
import {linePoints,panels,soles,suitAttitude,suitSight,panelChecked} from './hullDive';
import {speedOf} from './hullWalk';
import type {SpeeState} from './simulation';
import type {SuitHarness} from './SuitHarness';
import type {ShipParts} from './starDamage';

const green=0x75eddf,brass=0xb88d50,amber=0xffac55,steel=0x4a5963;
const up=new T.Vector3(0,1,0);

function fitting(i:number){
  const panel=new Panels();
  // Low-profile clamp ring. The dark central recess remains walkable.
  panel.add(new T.CylinderGeometry(1.37,1.55,.18,12),0x111921,0,-.045,0);
  panel.add(new T.CylinderGeometry(1.15,1.27,.14,12),steel,0,.03,0);
  panel.add(new T.CylinderGeometry(.76,.87,.1,12),0x18272b,0,.085,0);
  for(let n=0;n<12;n++){
    const a=n*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
    panel.add(new T.BoxGeometry(.37,.13,.28).rotateY(a),n%3===0?brass:0x273440,1.26*x,.12,1.26*z);
    panel.add(new T.BoxGeometry(.047,.06,.37).rotateY(a),brass,.58*x,.14,.58*z);
  }
  for(let j=0;j<3;j++)if((i+1)&(1<<j))panel.box(green,(j-1)*.18,.16,0,.093,.05,.43,true);
  const group=panel.build(panels[i].name),port=panels[i];
  const face=new T.Vector3().fromArray(port.axis).normalize();
  group.position.fromArray(port.site);
  group.quaternion.setFromUnitVectors(up,face);
  const lamp=new T.Mesh(new T.TorusGeometry(.92,.048,6,40).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:amber,toneMapped:false}));
  lamp.position.y=.17;
  const post=new T.Mesh(new T.OctahedronGeometry(.35),new T.MeshBasicMaterial({color:amber,toneMapped:false,wireframe:true}));
  post.position.y=2.65;
  group.add(lamp,post);
  return {group,lamp,post};
}
function curtain(){
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
    void main(){
      vec2 edge=min(st,1.-st);
      float rim=exp(-44.*min(edge.x,edge.y));
      float line=step(.94,fract(st.y*56.))*.12;
      gl_FragColor=vec4(.17,.8,.82,.055+rim*.48+line);
    }`});
  const door=new T.Mesh(new T.PlaneGeometry(30,15.6),mat);
  door.name='Rideau de pression · sortie sur coque';
  door.position.set(0,6.6-81.4,-132.35);
  return door;
}

export class HullDiveView{
  readonly root=new T.Group();
  readonly stations=panels.map((_,i)=>fitting(i));
  private readonly cable=new T.InstancedMesh(new T.CylinderGeometry(.012,.012,1,6),
    new T.MeshBasicMaterial({color:0xb88954,toneMapped:false}),1153);
  private readonly piece=new T.Object3D();
  private readonly dir=new T.Vector3();
  private readonly previous=new T.Vector3();
  private readonly dest=new T.Vector3();
  private readonly offset=new T.Vector3();
  private readonly light=new T.PointLight(0xc6f8ff,5.3,10,1.75);
  constructor(){
    this.root.name='Sortie libre · coque intégrale';
    this.cable.name='Grande longe';
    this.cable.count=0;this.cable.frustumCulled=false;
    this.cable.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.root.add(this.cable,curtain(),this.light,...this.stations.map(q=>q.group));
  }
  update(s:SpeeState,actor:T.Group,harness:SuitHarness,c:T.PerspectiveCamera,parts?:ShipParts){
    const p=s.hullWalk!,d=p.dive!,body=suitAttitude(p);
    for(const [i,{lamp,post}] of this.stations.entries()){
      const remaining=parts?.[panels[i].part]??100;
      const tint=remaining<60?0xff5842:remaining<100?0xff8935:panelChecked(s.shipLife!,i)?green:amber;
      lamp.material.color.setHex(tint);
      lamp.scale.setScalar(p.check===i?1+.075*Math.sin(s.time*9):1);
      post.material.color.setHex(tint);
      post.visible=d.target===i&&!p.reel&&post.parent!.position.distanceToSquared(p)>24;
      post.rotation.y=s.time*1.1;post.rotation.x=Math.PI/5;
    }
    const floor=up.clone().applyQuaternion(body);
    actor.position.copy(p).addScaledVector(floor,.065-soles);
    actor.quaternion.copy(body).multiply(new T.Quaternion().setFromEuler(new T.Euler(
      p.boots?0:-.12-Math.min(.28,speedOf(p)*.02),-s.yaw,0,'YXZ')));
    harness.update(p,s.time);
    actor.updateMatrix();actor.children[0].updateMatrix();
    const ring=this.offset.set(.164,.292,.467).applyMatrix4(actor.children[0].matrix).applyMatrix4(actor.matrix);
    const route=linePoints(p),cable=this.cable,part=this.piece;
    route[route.length-1]=ring.toArray();
    this.previous.fromArray(route[0]);
    cable.count=0;
    for(let i=1;i<route.length;i++){
      const to=this.dest.fromArray(route[i]),dir=this.dir.subVectors(to,this.previous);
      const length=dir.length();
      if(length>.005){
        part.position.lerpVectors(this.previous,to,.5);
        part.scale.set(1,length,1);
        part.quaternion.setFromUnitVectors(up,dir.multiplyScalar(1/length));
        part.updateMatrix();
        cable.setMatrixAt(cable.count++,part.matrix);
      }
      this.previous.copy(to);
    }
    cable.instanceMatrix.needsUpdate=true;
    c.position.copy(p).addScaledVector(floor,.7);
    this.light.position.copy(c.position).addScaledVector(floor,.36);
    c.quaternion.copy(suitSight(s));
    if(s.third){
      // Try progressively shorter booms before hiding the body. Neither
      // the eye nor the sight line may pass through the hull behind it.
      const offset=this.offset.set(0,.8,4.9).applyQuaternion(c.quaternion);
      let clear=false;
      for(const f of [1,.75,.5,.31]){
        const to=this.dest.copy(c.position).addScaledVector(offset,f);
        if(hullSurface().clear(c.position,to,.22,24)){
          c.position.copy(to);clear=true;break;
        }
      }
      if(clear)c.rotateX(-.11);
      else actor.visible=false;
    }
  }
}
