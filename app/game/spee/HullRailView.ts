import * as T from 'three';
import {Panels} from './Panels';
import {animateHunter,createHunter} from './models';
import {checkedSocket,railPose,railPost,railSurface,recovered,socket,stranded} from './hullRail';
import type {ShipParts} from './starDamage';
import type {SpeeState} from './simulation';

const coal=0x172129,alloy=0x586673,brass=0xc7a065,amber=0xffac55,mint=0x6ee5dc;
const sides=[-1,1] as const;
const {PI,sin,cos}=Math;

// The walkable faces and the suit share the very same arc-length samples.
// Build the strips once instead of allocating a mesh per section.
function ways(){
  const p=new Panels();
  const vertices:number[]=[],tints:number[]=[];
  const color=new T.Color();
  function strip(i:number,z:number,far:number,height:number,tint:number){
    const a=railSurface[i],b=railSurface[i+1];
    color.setHex(tint);
    for(const side of sides){
      const u=side<0?b:a,v=side<0?a:b;
      const x=u.x*side,y=u.y+height,w=v.x*side,h=v.y+height;
      vertices.push(x,y,z,x,y,far,w,h,far,x,y,z,w,h,far,w,h,z);
      for(let j=0;j<6;j++)tints.push(color.r,color.g,color.b);
    }
  }
  for(let i=4;i<railSurface.length-1;i++){
    if(i>=40){
      strip(i,-2.25,4,0,i%9===0?coal:i%9===1?0x45535d:0x384551);
      strip(i,-2.25,-2.1,.017,brass);
      strip(i,3.85,4,.017,brass);
      strip(i,-.86,-.8,.019,alloy);
      strip(i,.8,.86,.019,alloy);
      strip(i,2.85,2.96,.019,coal);
    }
    strip(i,-.09,.09,.029,coal);
    strip(i,-.035,.035,.032,brass);
    strip(i,1.53,1.62,.029,alloy);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geo.computeVertexNormals();
  p.add(geo,alloy,0,0,0);
  for(const side of sides){
    for(let i=5;i<railSurface.length;i+=8){
      const {x,y,a}=railSurface[i];
      for(const d of sides){
        // Lit chevrons, outwards toward each wing.
        p.beam(i%32===5?amber:mint,[x*side,y+.055,d*.17],
          [(x-.4*cos(a))*side,y+.055-.4*sin(a),d*.58],.063,true);
      }
      if(x<21)continue;
      if(i%16===5){
        for(const z of [-1.76,3.5]){
          p.box(coal,x*side,y-5.3,z,.41,10,.53);
          p.box(brass,x*side,y-1.42,z,.54,.2,.65);
          p.box(amber,x*side,y+.065,z,.26,.064,.23,true);
        }
      }
      const b=railSurface[Math.min(railSurface.length-1,i+8)];
      for(const z of [-2.13,3.88]){
        p.beam(alloy,[side*x,y-.22,z],[side*b.x,b.y-.22,z],.41);
      }
    }
    for(const i of [1,2]){
      const {x,y,angle}=railPose(side*railPost(side,i));
      for(const z of [-1.58,1.41]){
        p.add(new T.BoxGeometry(1.48,.55,.57).rotateZ(angle),coal,x,y+.26,z);
        for(let j=0;j<i+1;j++){
          const d=(j-i*.5)*.37;
          p.add(new T.BoxGeometry(.185,.58,.6).rotateZ(angle),brass,x+d*cos(angle),y+.32+d*sin(angle),z);
        }
      }
    }
  }
  return p.build('Chemins de maintenance · flancs');
}

function medic(){
  const suit=createHunter(true);
  suit.name='Secouriste';
  const p=new Panels();
  p.box(mint,0,.62,.34,.45,.095,.07,true);
  for(const side of sides)p.box(mint,.33*side,.61,.09,.115,.1,.49,true);
  suit.children[0].add(p.build('Bandes du secouriste'));
  return suit;
}
function stretcher(){
  const g=new T.Group(),p=new Panels();
  g.name='Traîneau de secours';
  p.box(coal,0,.106,0,.91,.16,2.14);
  for(const side of sides){
    p.box(brass,side*.44,.24,0,.06,.24,2.05);
    p.box(amber,side*.44,.36,0,.065,.09,1.88,true);
  }
  const rider=createHunter(true);
  // A supine casualty, legs resting on the long spine of the rescue sled.
  rider.rotation.x=PI/2;
  rider.position.set(0,.63,-.99);
  g.add(p.build('Patins'),rider);
  return g;
}

/** All poses are carrier-local. Track positions never derive from the camera. */
export class HullRailView {
  readonly root=ways();
  private escort=medic();
  private litter=stretcher();
  private coupling=new T.Mesh(new T.BoxGeometry(.12,.12,1.48),new T.MeshBasicMaterial({color:mint}));
  private sockets=sides.flatMap(side=>[0,1,2].map(i=>{
    const mesh=new T.Mesh(new T.TorusGeometry(1,.052,6,40).rotateX(-PI/2),
      new T.MeshBasicMaterial({color:amber,toneMapped:false}));
    const pose=railPose(side*railPost(side,i));
    mesh.position.set(pose.x,pose.y+.095,0);
    mesh.rotation.z=pose.angle;
    return {side,i,mesh};
  }));
  constructor(){
    this.root.add(this.escort,this.litter,this.coupling,...this.sockets.map(q=>q.mesh));
  }
  update(s:SpeeState,parts?:ShipParts){
    const p=s.hullWalk!,r=p.rail,h=s.shipLife!;
    for(const {side,i,mesh} of this.sockets){
      const clear=i===0?recovered(h,side):checkedSocket(h,side,i);
      const remaining=i===0?100:parts?.[socket(side,i)]??100;
      mesh.material.color.setHex(remaining<60?0xff5945:remaining<100?0xff8935:clear?mint:amber);
      mesh.scale.setScalar(r?.side===side&&p.check===i?1+.14*sin(s.time*7):1);
    }
    const show=r&&!recovered(h,r.side);
    this.escort.visible=this.litter.visible=!!show;
    this.coupling.visible=!!r?.tow;
    if(!r||!show)return;
    const dest=stranded(r.side),out=r.medic<dest,heading=(p.reel||r.tow)?-r.side:r.side;
    const actor=this.escort,pose=railPose(r.side*r.medic);
    actor.position.set(pose.x,pose.y+.04,1.57);
    actor.rotation.set(0,out||p.reel||r.tow?-heading*PI/2:PI,pose.angle,'ZYX');
    animateHunter(actor,s.time,out&&!r.tow,false);
    if(!out&&!r.tow&&p.check===0){
      actor.children[0].rotation.x=-.37;
      for(const i of sides)actor.children[0].getObjectByName('shoulder'+i)!.rotation.x=1.05;
    }
    const bed=r.tow?pose:railPose(r.side*dest);
    this.litter.position.set(bed.x,bed.y+.05,2.94);
    this.litter.rotation.set(0,-r.side*PI/2,bed.angle,'ZYX');
    this.coupling.position.set(pose.x,pose.y+.45,2.28);
    this.coupling.rotation.z=pose.angle;
  }
}
