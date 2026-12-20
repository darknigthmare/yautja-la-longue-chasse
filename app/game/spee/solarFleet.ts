import * as T from 'three';
import { WGS84 } from './geo';
import { BODY, J2000 } from './solar';

const RAD = Math.PI/180;
const MUT = 3.986004418e14;
const north = new T.Vector3(0,0,1);

// Fictional demonstration objects. No TLEs or real-time tracking.
export const FLEET = [
  { id:'station', name:'Station habitée · 420 km', height:420_000, inclination:51.64, node:39, phase:1.55, width:110, color:'#a9eaff' },
  { id:'clan-ship', name:'Clan Ship · 408 km', height:408_000, inclination:28.5, node:-65, phase:3.74, width:600, color:'#73ffce' },
  { id:'geo-relay', name:'Relais GEO · 35 786 km', height:35_786_000, inclination:0, node:0, phase:2.47, width:30, color:'#ffce7b' },
] as const;
type Definition = typeof FLEET[number];

export function earthTrack(body:Definition) {
  const radius=WGS84.a+body.height;
  const period=body.id==='geo-relay'?86164.0905:2*Math.PI*Math.sqrt(radius**3/MUT);
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),BODY.earth.tilt*RAD);
  const plane=tilt.multiply(new T.Quaternion().setFromAxisAngle(north,body.node*RAD))
    .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),body.inclination*RAD));
  const frame=new T.Quaternion();
  const offset=new T.Vector3();
  function update(jd:number) {
    const angle=body.phase+2*Math.PI*(((jd-J2000)*86400/period)%1);
    frame.setFromAxisAngle(north,angle).premultiply(plane);
    offset.set(radius,0,0).applyQuaternion(frame);
  }
  return {body,radius,period,plane,frame,offset,update};
}

function spacecraft(body:Definition) {
  const craft=new T.Group();
  const steel=new T.MeshLambertMaterial({color:0xc4d6df});
  const copper=new T.MeshLambertMaterial({color:0xa87239});
  const graphite=new T.MeshLambertMaterial({color:0x304353});
  const cells=new T.MeshLambertMaterial({color:0x224d95,emissive:0x07152e});
  const glow=new T.MeshBasicMaterial({color:body.color});
  const cube=new T.BoxGeometry(1,1,1);
  const barrel=new T.CylinderGeometry(1,1,1,20);
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,shape:T.BufferGeometry=cube)=>{
    const part=new T.Mesh(shape,mat);
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    craft.add(part);
    return part;
  };
  if(body.id==='clan-ship'){
    // Dimensions in metres. Smooth crescent silhouette with opposing nacelles.
    const hull=new T.SphereGeometry(1,32,14);
    box(0,0,0,178,132,48,graphite,hull);
    box(0,32,31,86,75,27,copper,hull);
    for(const side of [-1,1]){
      box(side*186,0,0,114,64,32,graphite,hull);
      box(side*252,46,0,43,122,25,copper,hull);
      box(side*252,-71,0,26,8,19,glow,hull);
      for(let i=0;i<5;i++) box(side*(48+i*28),-102+i*8,18,8,4,4,glow);
    }
  } else {
    const station=body.id==='station';
    const arm=station?54:15;
    box(0,0,0,arm*2,station?1.8:.6,station?1.8:.6,steel);
    box(0,0,0,station?3:2,station?31:5,station?3:2,steel,barrel);
    for(const side of [-1,1]){
      const pairs=station?4:1;
      for(let j=0;j<pairs;j++){
        const span=station?8:11,width=station?16:2.7;
        const x=side*(station?21+j*10:9.5);
        for(const half of [-1,1]){
          const y=half*(width/2+(station?2:.6));
          box(x,y,0,span+.4,width+.4,.22,copper);
          box(x,y,0,span,width,.32,cells);
          for(let k=-1;k<=1;k++) box(x+k*span/4,y,0,.18,width,.46,graphite);
        }
      }
      if(station){
        box(side*8,0,0,2.4,11,2.4,steel,barrel).rotation.z=Math.PI/2;
        box(side*5,-8,0,2.2,11,2.2,copper,barrel);
        box(0,side*12,0,3.2,2.5,3.2,graphite,barrel);
        box(0,side*15.3,0,1.8,1.6,1.8,glow,barrel);
      }
    }
    const dish=new T.SphereGeometry(1,18,12);
    box(0,0,station?4:2,station?4:2.6,station?4:2.6,.9,copper,dish);
  }
  const size=new T.Box3().setFromObject(craft).getSize(new T.Vector3());
  craft.scale.setScalar(body.width/size.x);
  // The repeated frames and panel ribs share one draw per material.
  for(const mat of [steel,copper,graphite,cells,glow]){
    const parts=craft.children.filter(obj=>obj instanceof T.Mesh&&obj.geometry===cube&&obj.material===mat);
    if(parts.length<2) continue;
    const batch=new T.InstancedMesh(cube,mat,parts.length);
    parts.forEach((obj,i)=>batch.setMatrixAt(i,obj.matrix));
    craft.remove(...parts);
    craft.add(batch);
  }
  if(body.id==='station') craft.rotation.z=-.66;
  return {craft,dispose(){
    for(const mat of [steel,copper,graphite,cells,glow]) mat.dispose();
    const geometries=new Set<T.BufferGeometry>([cube,barrel]);
    craft.traverse(node=>{
      if(node instanceof T.InstancedMesh) node.dispose();
      if(node instanceof T.Mesh) geometries.add(node.geometry);
    });
    for(const shape of geometries) shape.dispose();
  }};
}

export class SolarFleet {
  readonly root=new T.Group();
  private sun=new T.DirectionalLight(0xffefd8,2.55);
  readonly entries=FLEET.map(def=>{
    const track=earthTrack(def);
    const points=Array.from({length:256},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/128),Math.sin(i*Math.PI/128),0));
    const orbit=new T.LineLoop(new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({color:def.color,transparent:true,opacity:.66,depthWrite:false}));
    orbit.quaternion.copy(track.plane);
    const model=spacecraft(def);
    const group=new T.Group();
    group.add(model.craft);
    return {...track,orbit,group,dispose:model.dispose};
  });

  constructor(){
    this.root.add(this.sun,new T.HemisphereLight(0xe4efff,0x697087,1.5));
    for(const entry of this.entries) this.root.add(entry.orbit,entry.group);
  }

  update(jd:number,earth:T.Vector3){
    this.sun.position.copy(earth).negate().normalize();
    for(const entry of this.entries) entry.update(jd);
  }

  dispose(){
    for(const entry of this.entries){
      entry.orbit.geometry.dispose();
      entry.orbit.material.dispose();
      entry.dispose();
    }
    this.root.clear();
  }
}
