import * as T from 'three';
import {Panels} from './Panels';
import {animateHunter,createHunter} from './models';
import {speedOf,stations,tether} from './hullWalk';
import type {SpeeState} from './simulation';

const coal=0x172129,alloy=0x586673,brass=0xc7a065,amber=0xffac55,mint=0x6ee5dc;
const {PI,cos,sin}=Math;
function platform(){
  const p=new Panels();
  const drum=(r:number,h:number,n:number)=>new T.CylinderGeometry(r,r*.96,h,n);
  const ring=(r:number)=>new T.TorusGeometry(r,.039,5,64).rotateX(-PI/2);
  p.add(drum(21,5,48),coal,0,-2.53,0);
  p.add(drum(20.8,.28,48),alloy,0,-.15,0);
  for(const r of [2,6,12,17,tether,20.5])p.add(ring(r),r===tether?amber:coal,0,0,0,r===tether);
  for(let i=0;i<48;i++){
    const a=PI*i/24;
    p.beam(coal,[sin(a)*2,0,cos(a)*2],[sin(a)*20.5,0,cos(a)*20.5],.035);
    for(let k=0;k<4;k++){
      const r=5+k*4.4;
      p.add(new T.BoxGeometry(.22,.017,.65).rotateY(a),i%4?brass:mint,sin(a)*r,.018,cos(a)*r,i%4===0);
    }
    p.add(new T.BoxGeometry(1.95,.09,.38).rotateY(a),i%3?coal:amber,sin(a)*20,.04,cos(a)*20,i%3===0);
  }
  p.add(drum(1.45,.07,24),coal,0,.03,0);
  p.add(ring(1.44),mint,0,.08,0,true);
  for(let j=-2;j<=2;j++)p.box(brass,j*.32,.085,0,.19,.04,1.52);
  for(const [i,q] of stations.entries()){
    p.add(drum(1.75,.09,16),coal,q.x,.036,q.z);
    p.add(ring(1.65),brass,q.x,.09,q.z);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      p.add(new T.BoxGeometry(.3,.06,.52).rotateY(a),alloy,q.x+sin(a)*1.21,.1,q.z+cos(a)*1.21);
    }
    for(let j=0;j<=i;j++)p.box(mint,q.x+(j-i/2)*.24,.104,q.z,.12,.033,.78,true);
    if(q.y)for(const d of [-1,1])p.beam(brass,[q.x+d*1.52,.1,q.z],[q.x+d*1.52,q.y+.12,q.z],.064);
  }
  return p.build('Dorsale · accès de maintenance');
}

export class HullWalkView{
  readonly root=new T.Group();
  private actor=createHunter(true);
  private cable=new T.Mesh(new T.CylinderGeometry(.026,.026,1,7),
    new T.MeshBasicMaterial({color:amber,toneMapped:false}));
  private beacons=stations.map(()=>new T.Mesh(new T.TorusGeometry(.92,.04,5,36),
    new T.MeshBasicMaterial({color:amber,toneMapped:false})));
  private axes=new T.Vector3(0,1,0);
  private away=new T.Vector3();
  private tetherEnd=new T.Vector3();
  constructor(){
    // The raised service ribs reach 80.7 m above the carrier origin.
    // Bed the drum in the spine and keep the walking surface clear.
    this.root.position.set(0,81.4,120);
    this.root.add(platform(),this.actor,this.cable,...this.beacons);
  }
  update(s:SpeeState,c:T.PerspectiveCamera,attitude:T.Quaternion){
    const p=s.hullWalk!;
    this.root.visible=true;this.actor.visible=s.third;
    this.actor.position.set(p.x,p.y+.08,p.z);
    this.actor.rotation.set(p.boots?0:-.18,-s.yaw,0,'YXZ');
    animateHunter(this.actor,s.time,p.boots&&speedOf(p)>.2,false,speedOf(p));
    const a=this.tetherEnd.set(p.x,p.y,p.z),length=a.length();
    this.cable.visible=length>.31;
    if(this.cable.visible){
      this.cable.position.copy(a).multiplyScalar(.5);this.cable.position.y+=1.02;
      this.cable.scale.y=length;
      this.cable.quaternion.setFromUnitVectors(this.axes,a.normalize());
    }
    for(const [i,b] of this.beacons.entries()){
      const q=stations[i];
      b.rotation.x=-PI/2;
      b.position.set(q.x,q.y+.19,q.z);
      b.material.color.setHex(((s.shipLife?.aligned??0)&(1<<i))?mint:amber);
      b.scale.setScalar(p.check===i?1+.18*sin(s.time*7):1);
    }
    c.fov=65;
    c.quaternion.setFromEuler(new T.Euler(s.pitch,-s.yaw,0,'YXZ'));
    c.position.set(p.x,p.y+1.86,p.z);
    if(s.third){
      const offset=this.away.set(0,.65,4.8).applyQuaternion(c.quaternion);
      c.position.add(offset);c.position.y=Math.max(.4,c.position.y);
      c.rotateX(-.13);
    }
    c.position.add(this.root.position).applyQuaternion(attitude);
    c.quaternion.premultiply(attitude);
    c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  dispose(){
    this.root.removeFromParent();
    this.root.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.Mesh){
        o.geometry.dispose();
        for(const m of [o.material].flat())m.dispose();
      }
    });
  }
}
