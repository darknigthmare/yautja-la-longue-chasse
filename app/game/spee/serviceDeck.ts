import * as T from 'three';
import {Panels} from './Panels';
import {stations,tether} from './hullWalk';
import {railPose,railPost,railSurface} from './hullRail';

const coal=0x172129,alloy=0x586673,brass=0xc7a065,amber=0xffac55,mint=0x6ee5dc;
const sides=[-1,1] as const;
const {PI,cos,sin}=Math;
export function platform(){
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

// The walkable faces and the suit share the very same arc-length samples.
// Build the strips once instead of allocating a mesh per section.
export function ways(){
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
