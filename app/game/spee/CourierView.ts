import * as T from 'three';
import {Panels} from './Panels';
import {patina} from './flagshipPlates';
import {tugShip} from './yautjaFleet';
import {courier,towDistance,towTime} from './wreckOrbit';
import type {SpaceLog} from './space';
import {Slim} from './Slim';

const iron=0x202c32,slate=0x3e5962,alloy=0x839297,bright=0xcee0de;
const bronze=0x98603f,amber=0xff9947,ember=0xb84729,dark=0x101920,mint=0x79ffe2;
const {sin,cos,PI}=Math;
const both=[-1,1];
type Point=[number,number,number];
const unit=(u:number)=>Math.sign(u)*Math.abs(u)**.44;

/** The real 16.9 × 29 m habitable volume fits between the two longitudinal
 * spars. The pressure tube extends 4.55 m aft and ends in a folding collar.
 * Nothing is rescaled when crossing the orbital camera origin. */
export function buildCourier(){
  const b=new Panels();
  const stations=[
    [-21,.3,3.8,.74],[-18,1.3,8.5,2.52],[-15.3,1.62,10.4,4],
    [-11,1.45,11.16,4.45],[-2,1.1,11.74,4.84],[9,1.54,10.96,4.2],
    [14.2,1.25,10.45,4.32],[15.4,1.48,9.3,3.92],[16.65,1.7,7.83,2.74],
  ];
  const section=([z,y,w,h]:number[],raise:number)=>Array.from({length:36},(_,i):Point=>{
    const a=PI*i/18;
    return [(w+raise)*unit(cos(a)),y+(h+raise)*unit(sin(a)),z];
  });
  const slice=(t:number)=>{
    const i=Math.min(stations.length-2,Math.floor(t)),p=stations[i];
    return p.map((a,n)=>a+(stations[i+1][n]-a)*(t-i));
  };
  b.loft(iron,stations.map(q=>section(q,0)));
  for(let i=0;i<20;i++){
    const a=.03+i*.395,z=a+.37,parts=[section(slice(a),.067),section(slice(z),.13)];
    b.loft([slate,0x344a54,iron,0x334651,0x415358][i%5],parts);
    if(i%3===0)for(let k=0;k<36;k++)b.beam(i===0?bright:bronze,parts[1][k],parts[1][(k+1)%36],.105);
  }
  // Observatory windows, reinforced running boards and two external
  // coolant manifolds. One bank is dark and shows the torn vanes.
  for(const s of both){
    const x=12.52*s;
    b.shell(slate,[[-16,x*.72,1.5,.4,.6],[-8,x,1.4,2.02,2.3],[7,x,1,2.64,2.6],[14,x,1,2.36,2.34],[17,x,1,2.2,2.2]]);
    b.shell(iron,[[-10,x,1,.21,.23],[2,14.7*s,1.5,1.68,1.1],[12,17.1*s,2.7,.58,1.65],[13,17.2*s,2.77,.5,1.38]]);
    b.beam(steelTone(s),[9*s,3.05,-14],[14*s,3.6,4],.56);
    for(let i=0;i<10;i++){
      const z=4+i*.99;
      b.add(new T.TorusGeometry(2.42-i*.014,.19,7,18),i===2?bronze:iron,x,1,z);
      b.add(new T.BoxGeometry(.8,2.54,.48).rotateZ(-s*.34),i%2?alloy:slate,x*1.13,2.53,z);
    }
    b.add(new T.TorusGeometry(2.09,.24,7,24),alloy,x,1,17.11);
    b.add(new T.CircleGeometry(1.95,24),dark,x,1,17.2);
    b.add(new T.TorusGeometry(1.19,.11,6,24),s<0?ember:amber,x,1,17.25,s>0);
    for(let j=0;j<20;j++){
      const a=PI*j/10;
      if(s<0&&j>2&&j<7)continue;
      b.add(new T.BoxGeometry(.146,1.35,.27).rotateZ(a+.44),j%3?slate:iron,x-sin(a)*1.13,1+cos(a)*1.13,17.42);
    }
    b.box(dark,s*5.61,1.57,16.79,4.9,1.1,.68);
    for(let i=0;i<11;i++)b.box(i===2||i===8?amber:bronze,(3.54+.42*i)*s,1.6,17.16,.22,.52,.11,i===2||i===8);
    b.beam(iron,[s*4,5.32,-8],[s*7,6.17,11],.67);
    for(let i=0;i<12;i++){
      const z=-10+i*1.85;
      b.box(i%2?steelTone(s):slate,s*6.8,5.42+.2*sin(i*.36),z,2.65,.41,1.53);
      b.box(dark,s*6.8,5.64+.2*sin(i*.36),z,2.26,.11,.44);
    }
    b.beam(bronze,[s*7,-1.7,-8],[s*3,-3.3,7],.51);
    b.beam(iron,[s*3,-3.3,7],[s*2.35,-4.04,13],.94);
    b.box(ember,s*7,-1,16.33,1.88,.5,.75);
    for(let j=0;j<6;j++){
      b.beam(j%2?bronze:slate,[s*(3.25+j*.84),4.3,12],[s*(3.11+j*.8),3.7,16.5],.26);
      b.box(mint,s*(.63+j*1.22),1.53,-18.54+j*.16,.92,.35,.13,true);
    }
  }
  for(let i=0;i<15;i++){
    const z=-11.2+i*1.55,y=5.8+.35*sin(i*.22);
    b.box(i%4?iron:bronze,0,y,z,5-i*.036,.56,1.4);
    b.box(slate,0,y+.34,z,2.45,.31,1.29);
    for(const s of both)b.box(i%2?bronze:alloy,s*1.98,y+.41,z,.15,.25,1.21);
  }
  // Starboard radiator torn during the incident.
  for(let i=0;i<21;i++){
    const a=i*.97;
    b.add(new T.BoxGeometry(.23,.72,.56+i*.054).rotateX(a).rotateY(a*.7),
      i%3?iron:ember,-12+1.6*cos(a),1.9+1.42*sin(a),17.22);
  }
  const port=new Panels();
  port.add(new T.CylinderGeometry(2.64,3.25,3,20,1,true).rotateX(PI/2),iron,0,1.58,18.16);
  for(let i=0;i<6;i++)port.add(new T.TorusGeometry(2.38+.104*(5-i),.18,7,26),i%2?bronze:slate,0,1.58,17.1+i*.56);
  port.add(new T.CircleGeometry(2.45,28),dark,0,1.58,20);
  port.add(new T.TorusGeometry(2.25,.076,7,34),mint,0,1.58,20.2,true);
  for(const s of both){
    port.box(slate,s*.72,1.58,20.07,1.39,3.1,.135);
    port.box(amber,s*.36,2.74,20.15,.62,.105,.04,true);
    for(let i=0;i<4;i++)port.box(i%2?bronze:iron,s*1.34,.66+i*.62,20.15,.35,.38,.08);
    for(let i=0;i<3;i++)port.beam(mint,[s*(3.35+i*.67),-.22,18.5],[s*(3.03+i*.67),.36,18.5],.096,true);
  }
  const hull=b.build('courier-hull',{roughness:.5,metalness:.39,onBeforeCompile:patina});
  hull.add(port.build('stern-coupling'));
  return hull;
}
const steelTone=(s:number)=>s<0?0x43565a:0x788589;

export class CourierView{
  private readonly scene=new T.Scene();
  private readonly root=new T.Group();
  private readonly hull=buildCourier();
  private readonly light=new T.DirectionalLight(0xffecc8,3.25);
  private readonly lamp=new T.Mesh(new T.SphereGeometry(.31,10,7),new T.MeshBasicMaterial({color:amber}));
  private readonly small=new Slim();
  private readonly rope=new T.Mesh(new T.CylinderGeometry(.13,.13,1,8).rotateX(PI/2),new T.MeshBasicMaterial({color:0xb5c9cc}));
  private tug?:T.Group;
  constructor(){
    const rim=new T.DirectionalLight(0x9be5ff,2.82);rim.position.set(-1,1,1);
    this.scene.add(this.root,this.light,rim,new T.HemisphereLight(0xd7e9ef,0x795b47,1.42));
    this.root.add(this.hull,this.lamp,this.rope);
  }
  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,eye:T.Vector3,log:SpaceLog,sun:T.Vector3){
    const w=courier(log),f=log.interstellar;
    if(!w||!f||w.tender>=towTime)return;
    const r=this.root;
    r.position.copy(w.position).sub(eye);
    const metres=r.position.length();
    if(metres>85000)return;
    this.light.position.copy(sun);
    r.up.copy(w.up);
    r.lookAt(r.position.x-w.forward.x,r.position.y-w.forward.y,r.position.z-w.forward.z);
    const t=w.tender,hooked=w.settled&&w.on.includes('tow');
    const travel=towDistance(w);
    this.hull.position.z=-travel;
    this.lamp.position.set(0,5.46,15.1-travel);
    this.lamp.scale.setScalar(Math.max(1,metres/405)*(.85+.7*Math.max(0,sin(f.time*4.12))));
    this.lamp.material.color.setHex(w.settled?mint:amber);
    this.rope.visible=hooked&&t>=7;
    if(hooked){
      if(!this.tug)r.add(this.tug=tugShip());
      const a=Math.max(0,1-t/7);
      this.tug.position.set(84*a*a,1.27+18*a,-travel-56-139*a*a);
      this.tug.visible=true;
      this.rope.position.set(0,1.29,-travel-32.5);
      this.rope.scale.z=26;
    }else if(this.tug)this.tug.visible=false;
    this.small.update(c,renderer.domElement.height,[this.scene]);
    renderer.render(this.scene,c);
  }
  dispose(){
    this.scene.traverse(n=>{
      if(n instanceof T.Mesh){n.geometry.dispose();for(const m of [n.material].flat())m.dispose();}
    });
    this.scene.clear();
  }
}
