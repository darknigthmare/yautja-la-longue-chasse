import * as T from 'three';
import {SuitHarness} from './SuitHarness';
import {platform} from './serviceDeck';
import {animateHunter,createHunter} from './models';
import {speedOf,stations} from './hullWalk';
import {dorsalHeight,railFloor,railPose} from './hullRail';
import type {ShipParts} from './starDamage';
import {HullDiveView} from './HullDiveView';
import {primeHull} from './carrierContact';
import {HullRailView} from './HullRailView';
import type {SpeeState} from './simulation';

const amber=0xffac55,mint=0x6ee5dc;
const {PI,cos,sin}=Math;
export class HullWalkView{
  readonly root=new T.Group();
  private actor=createHunter(true);
  private rails=new HullRailView();
  private normal=new T.Vector3();
  private cable=new T.Mesh(new T.CylinderGeometry(.026,.026,1,7),
    new T.MeshBasicMaterial({color:amber,toneMapped:false}));
  private beacons=stations.map(()=>new T.Mesh(new T.TorusGeometry(.92,.04,5,36),
    new T.MeshBasicMaterial({color:amber,toneMapped:false})));
  private axes=new T.Vector3(0,1,0);
  private away=new T.Vector3();
  private tetherEnd=new T.Vector3();
  private exterior?:HullDiveView;
  private readonly harness:SuitHarness;
  constructor(ship?:T.Object3D,id?:string){
    this.harness=new SuitHarness(this.actor,id);
    // The raised service ribs reach 80.7 m above the carrier origin.
    // Bed the drum in the spine and keep the walking surface clear.
    this.root.position.set(0,dorsalHeight,120);
    const deck=platform();
    if(ship)primeHull(ship,deck,this.rails.root);
    this.root.add(deck,this.rails.root,this.actor,this.cable,...this.beacons);
  }
  update(s:SpeeState,c:T.PerspectiveCamera,attitude:T.Quaternion,parts?:ShipParts){
    const p=s.hullWalk!;
    this.root.visible=true;this.actor.visible=s.third;
    for(const [i,b] of this.beacons.entries()){
      const q=stations[i];
      b.rotation.x=-PI/2;
      b.position.set(q.x,q.y+.19,q.z);
      b.material.color.setHex(((s.shipLife?.aligned??0)&(1<<i))?mint:amber);
      b.scale.setScalar(!p.dive&&!p.rail&&p.check===i?1+.18*sin(s.time*7):1);
    }
    this.harness.update(p,s.time);
    if(p.dive){
      if(!this.exterior){this.exterior=new HullDiveView();this.root.add(this.exterior.root);}
      this.exterior.root.visible=true;this.cable.visible=false;
      c.fov=65;
      this.exterior.update(s,this.actor,this.harness,c,parts);
      c.position.add(this.root.position).applyQuaternion(attitude);
      c.quaternion.premultiply(attitude);
      c.updateProjectionMatrix();c.updateMatrixWorld();
      return;
    }
    if(this.exterior)this.exterior.root.visible=false;
    const pose=p.rail?railPose(p.x):p;
    const angle='angle' in pose?pose.angle:0;
    this.normal.set(-sin(angle),cos(angle),0);
    const altitude=p.rail?p.y:0;
    this.actor.position.set(pose.x,pose.y,p.z).addScaledVector(this.normal,altitude+.08);
    this.actor.rotation.set(p.boots?0:-.18,-s.yaw,angle,'ZYX');
    this.rails.update(s,parts);
    animateHunter(this.actor,s.time,p.boots&&speedOf(p)>.2,false,speedOf(p));
    const a=this.tetherEnd.set(p.x,p.y,p.z);
    // The wing reel travels beneath the harness. A straight line from
    // the dorsal origin would cut through the pressure hull on descent.
    const anchor=p.rail&&p.rail.anchor!==undefined?railPose(p.rail.anchor):pose;
    if(p.rail)a.copy(this.normal).multiplyScalar(altitude+1.02).setZ(p.z)
      .add(this.away.set(pose.x-anchor.x,pose.y-anchor.y,0));
    const length=a.length();
    this.cable.visible=length>.31;
    if(this.cable.visible){
      this.cable.position.copy(a).multiplyScalar(.5);
      if(p.rail){this.cable.position.x+=anchor.x;this.cable.position.y+=anchor.y;}
      else this.cable.position.y+=1.02;
      this.cable.scale.y=length;
      this.cable.quaternion.setFromUnitVectors(this.axes,a.normalize());
    }
    c.fov=65;
    c.quaternion.setFromEuler(new T.Euler(s.pitch,-s.yaw,angle,'ZYX'));
    c.position.set(pose.x,pose.y,p.z).addScaledVector(this.normal,altitude+1.86);
    if(s.third){
      const offset=this.away.set(0,.65,4.8).applyQuaternion(c.quaternion);
      // The trailing camera must respect the local slope, especially
      // when looking back uphill over the outer wing roll.
      if(p.rail){
        const below=-1-offset.dot(this.normal);
        if(below>0)offset.addScaledVector(this.normal,below);
      }
      c.position.add(offset);
      c.position.y=Math.max((p.rail?railFloor(c.position.x):0)+.65,c.position.y);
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
