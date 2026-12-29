import * as T from 'three';
import {Panels} from './Panels';
import {patina} from './flagshipPlates';
import {climbOf,launchTime,smooth,transportPad,travelOf,type Visit} from './guestPath';
import type {BannedFrame} from './ExoBannedView';
import type {ReserveCountry} from './exoReserve';

const bronze=0x9a6139,black=0x171b1e,steel=0x657876,stone=0x3f5154,light=0xb6fff1,ember=0xff994a;
const mostlyMetal={metalness:.48,roughness:.43,onBeforeCompile:patina};
function body(){
  const p=new Panels();
  p.box(black,0,1.08,-1,10.3,.46,20.2);
  for(let i=0;i<26;i++){
    const z=8.61-i*.72;
    p.box(i%2?stone:0x394244,0,1.3,z,9.87,.065,.69);
    for(const s of [-1,1])p.box(i%4?bronze:light,s*3.1,1.34,z,.075,.035,.61,i%4===0);
  }
  p.box(black,0,4.37,-7.42,10.1,6.52,.47);
  p.box(steel,0,7.63,-.44,10.44,.34,19.36);
  // A wedge-shaped flight deck ahead of the passenger enclosure.
  p.shell(stone,[[-15.7,0,2.1,1.2,.35],[-13.8,0,2.28,4.12,1.13],
    [-10.2,0,3.55,5.22,2.82],[-7.16,0,4.37,5.34,3.52]]);
  for(let i=0;i<11;i++)p.box(i%2?bronze:steel,0,7.83,-7.2+i*1.52,10.9,.13,1.37);
  for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const z=8.58-i*1.53;
      p.box(black,s*5.12,4.35,z,.52,6.2,.43);
      p.box(bronze,s*4.85,4.35,z,.15,6,.29);
      p.box(i%3?steel:light,s*4.84,5.27,z-.73,.13,.2,1.29,i%3===0);
      p.beam(stone,[s*4.45,7.52,z],[s*5.14,6.14,z],.41);
      p.beam(stone,[s*5.06,2.1,z],[s*4.35,1.32,z],.34);
      p.box(ember,s*4.83,1.82,z+.225,.27,.12,.08,true);
    }
    const x=s*6.77;
    p.shell(black,[[-13.5,x*.76,3.12,.1,.24],[-8,x,3.38,1.96,2.64],[3,x,3.52,1.74,2.91],[9.4,x,4.36,1.64,1.97]]);
    for(let i=0;i<14;i++){
      p.add(new T.BoxGeometry(1.37,3.48,.89).rotateZ(-s*.23),i%4?stone:bronze,x*1.18,3.98,-8.6+i*1.25);
      p.box(steel,x,5.92,-8.6+i*1.25,2.05,.41,1.11);
    }
    for(const z of [-6.28,5.63]){
      p.add(new T.CylinderGeometry(1.36,1.67,1.24,18),steel,x,1.6,z);
      p.add(new T.TorusGeometry(1.26,.12,7,24).rotateX(Math.PI/2),bronze,x,.97,z);
      p.box(black,s*4.85,.64,z,.79,1.28,1.21);
      p.box(stone,s*4.85,.14,z,1.27,.28,2.21);
    }
    for(let i=0;i<3;i++)p.add(new T.TorusGeometry(1.35-i*.11,.115,7,26),i===2?ember:bronze,x,4.37,9.31+i*.31,i===2);
    p.box(black,s*4.75,4.25,8.94,.39,6.21,.32);
    p.box(light,s*4.61,4.33,9.14,.12,5.31,.1,true);
    p.beam(light,[s*.22,4.65,-13],[s*3.5,4.62,-12.1],.18,true);
  }
  for(let i=0;i<5;i++){
    p.box(bronze,0,3.7+.37*i,-7.13,7.28,.14,.12);
    p.box(ember,-3.3+i*1.65,7.36,9.14,.92,.16,.07,true);
  }
  return p.build('nef-du-retour',mostlyMetal);
}
function ramp(){
  const p=new Panels();
  p.box(black,0,-.17,2.86,8.8,.34,5.72);
  for(let j=0;j<18;j++){
    p.box(j%3?stone:steel,0,.03,.13+j*.314,8.64,.06,.265);
    for(const s of [-1,1])p.box(j%2?light:bronze,s*4.11,.07,.13+j*.314,.23,.04,.22,!!(j%2));
  }
  return p.build('rampe-passagers',mostlyMetal);
}
function jet(){
  const geometry=new T.ConeGeometry(1,1,18,1,true).translate(0,.5,0);
  const material=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;void main(){float a=pow(clamp(1.-q.y,0.,1.),1.4);
      gl_FragColor=vec4(mix(vec3(.12,.43,.92),vec3(.62,1.,.89),a),a*.68);}`});
  return new T.Mesh(geometry,material);
}

/** A rescue tender lands at the second berth, opens its rear wall, and
 * raises the same ramp after the passenger has crossed its threshold. */
export class GuestFerry{
  readonly root=new T.Group();
  private hull?:T.Group;
  private door?:T.Group;
  private exhausts:T.Mesh[]=[];
  update(v:Visit|undefined|null,k:ReserveCountry,frame:BannedFrame){
    this.root.visible=false;
    if(!v||!['leave','quay','aboard'].includes(v.stage))return;
    const ground=k.point(transportPad.x,transportPad.z),at=frame.at(ground);
    const t=launchTime(v),flight=travelOf(t),incoming=v.stage==='leave'?Math.max(0,7-v.time):0;
    at.y+=climbOf(t)+2.4*incoming*incoming;
    const q=frame.yaw(ground,0);
    at.x+=Math.sin(q)*flight;at.z-=Math.cos(q)*flight;
    if(at.distanceTo(frame.camera.position)>1250)return;
    if(!this.hull){
      this.hull=body();this.door=ramp();this.door.position.set(0,1.28,8.88);
      this.root.add(this.hull,this.door);
      for(const s of [-1,1]){
        for(const z of [-6.28,5.63]){
          const m=jet();m.position.set(s*6.77,.96,z);m.rotation.z=Math.PI;this.exhausts.push(m);this.root.add(m);
        }
        const m=jet();m.position.set(s*6.77,4.37,9.93);m.rotation.x=Math.PI/2;this.exhausts.push(m);this.root.add(m);
      }
    }
    const closed=v.stage==='leave'?1-smooth((v.time-7)/1.8):v.stage==='aboard'?smooth((v.time-5.22)/1.95):0;
    this.root.position.copy(at);this.root.rotation.set(0,-q,0);this.root.visible=true;
    this.door!.rotation.x=.219-closed*1.78;
    this.exhausts.forEach((m,i)=>{
      const power=i%3===2?smooth((t-1.6)/1.3):smooth(t/.84)+smooth(incoming/.7);
      m.visible=power>.003;
      m.scale.set(1.1,power*(5.2+.65*Math.sin(frame.time*27+i)),1.1);
    });
  }
  dispose(){
    this.root.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();n.material.dispose();}});
    this.root.removeFromParent();
  }
}
