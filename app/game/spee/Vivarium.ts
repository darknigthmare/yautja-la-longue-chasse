import * as T from 'three';
import {WardBodies} from './BayBodies';
import type {Bay} from './wildCargo';
import {Panels} from './Panels';
import {paddocks,vivarium} from './vivariumPlan';
import {patina} from './flagshipPlates';

const {left:L,right:R,front:F,back:B,height:H,mouth:M,half:W,entry:E,mid:Z,track,care,nest}=vivarium;
const ink=0x141b20,iron=0x2d3e43,steel=0x536162,copper=0x935933,brass=0xe0a963;
const line=0x67debd,pale=0xd2fcff,red=0xff8052;
const {sin,cos,PI}=Math;
const finish={metalness:.43,roughness:.5,onBeforeCompile:patina};

/** The loading spine opens off the hold and runs behind the pressure lock.
 * It remains lit all the way from the service wing. */
export function deliveryWay(){
  const p=new Panels(),box=p.box.bind(p);
  const x=M-W,d=L-x,c=x+d/2,zin=Z-W,high=3.76;
  for(const s of [-1,1]){
    const y=s===-1?-.12:high+.12;
    box(iron,c,y,Z,d,.24,2*W);
    box(iron,M,y,(zin+E)/2,W*2,.24,zin-E);
  }
  box(ink,x,high/2,(E+Z+W)/2,.18,high,Z+W-E);
  box(ink,c,high/2,Z+W,d,.16+high,.18);
  box(ink,c+W,high/2,zin,d-2*W,high,.18);
  box(ink,M+W,high/2,(zin+E)/2,.18,high,zin-E);
  for(const s of [-1,1]){
    box(steel,M+s*(W-.03),1.83,E,.2,3.8,.56);
    box(line,M+s*(W-.15),1.65,E-.28,.095,2.77,.048,true);
    for(let i=0;i<18;i++){
      const xi=M+i*1.25,z=Z+s*W;
      if(s>0||i>1){
        box(i%2?steel:iron,xi,1.8,z-s*.11,1.21,3.55,.14);
        box(copper,xi-.51,1.8,z-s*.2,.12,3.55,.11);
        box(line,xi-.2,.58,z-s*.22,.72,.034,.045,true);
        p.beam(iron,[xi-.51,2.65,z-s*.15],[xi-.51,3.64,z-s*.67],.13);
      }
      box(steel,xi,3.68,Z,1.23,.14,2.76);
      box(pale,xi,3.594,Z+s*.63,.82,.04,.05,true);
      box(ink,xi,.01,Z+s*.72,1.2,.03,1.4);
      if(i%2===0)p.beam(line,[xi-.34,.034,Z+s*.35],[xi+.14,.034,Z],.046,true);
    }
  }
  // Three rising strokes over the door to distinguish it from the airlocks.
  box(ink,M,3.7,E,W*2,.8,.29);
  for(let i=0;i<3;i++)box(line,M+(i-1)*.23,3.64,E-.19,.068,.25+i*.12,.07,true);
  return p.build('passage-vivier',finish);
}

function shell(){
  const p=new Panels(),box=p.box.bind(p),cx=(L+R)/2,cz=(F+B)/2;
  for(const top of [false,true])box(iron,cx,top?H+.1:-.12,cz,R-L,.24,B-F);
  for(const z of [F,B])box(ink,cx,H/2,z,R-L,H,.32);
  box(ink,R,H/2,cz,.4,H,B-F);
  for(const [a,b] of [[F,Z-W],[Z+W,B]])box(ink,L,H/2,(a+b)/2,.38,H,b-a);
  box(ink,L,(H+3.76)/2,Z,.38,H-3.76,2*W+.42);
  for(let i=0;i<12;i++){
    const x=L+(i+.5)*(R-L)/12;
    box(steel,x,H-.38,cz,.46,.74,B-F);
    box(ink,x,H-.69,cz,.59,.22,B-F);
    for(const s of [-1,1]){
      const z=cz+s*23;
      p.beam(steel,[x,H-1,z-s*3],[x,H-4,z],.78);
      box(iron,x,4.38,z,1.27,8.77,1.14);
      box(copper,x,5,z-s*.56,.6,9.33,.16);
      box(s>0?brass:line,x,H-.89,z-s*10,.14,.12,16,true);
    }
  }
  for(const x of [L+.43,R-.43])for(let i=0;i<14;i++){
    const z=F+2+i*3.71;
    if(x<L+1&&Math.abs(z-Z)<3.15)continue;
    box(iron,x,H*.48,z,.53,H*.94,3.57);
    box(steel,x,H*.52,z+1.6,.89,H,.43);
    box(copper,x,H*.25,z,.79,4.9,1.83);
    for(let q=0;q<7;q++)box(ink,x,1.2+q*.5,z,.9,.13,1.62);
    box(line,x,H*.74,z,1.16,.082,2.91,true);
  }
  for(let i=0;i<18;i++)for(let j=0;j<10;j++){
    const x=L+(i+.5)*3,z=55+(j+.5)*3;
    box((i+j)%3?iron:steel,x,.003,z,2.975,.026,2.975);
  }
  for(const s of [-1,1])for(let i=0;i<34;i++){
    const x=L+1.4+i*1.55,z=cz+s*11.87;
    box(ink,x,.024,z,1.53,.022,.7);
    box(s<0?line:brass,x,.048,z,1.3,.018,.05,true);
  }
  // Two galleries for the watch. The western one spans the entrance.
  for(const s of [-1,1]){
    const x=s>0?90:43;
    box(iron,x,6.01,cz,4.6,.31,14.7);
    box(copper,x-s*2.26,6.11,cz,.17,.48,14.64);
    box(line,x-s*2.36,6.12,cz,.03,.046,14.56,true);
    for(const z of [-6.4,0,6.4]){
      box(steel,x-s*1.6,6.63,cz+z,.09,1,.09);
      p.beam(steel,[x+s*1.58,4.15,cz+z],[x-s*2.16,5.91,cz+z],.15);
    }
    box(brass,x-s*1.6,7.14,cz,.1,.047,13.8);
    box(iron,x+s*.73,6.4,cz,.82,.5,13.77);
  }
  // Non-lethal course. A low retaining wall keeps sightlines clear.
  for(let i=0;i<80;i++){
    const a=PI*i/40,s=sin(a),c=cos(a),x=track.x+s*(track.r-.18),z=track.z+c*(track.r-.18);
    p.add(new T.BoxGeometry(.729,i%5?.6:.86,.3).rotateY(a),i%5?iron:copper,x,.35,z);
    p.add(new T.BoxGeometry(.64,.065,.37).rotateY(a),i%5?line:pale,x,.69,z,true);
    p.add(new T.BoxGeometry(.043,.027,i%5?.36:1.04).rotateY(a),brass,x-s*.89,.066,z-c*.89,true);
  }
  p.add(new T.CylinderGeometry(9.4,9.4,.06,88),0x6a4836,track.x,.037,track.z);
  for(const r of [2.4,2.77,6.6,8.7])p.add(new T.TorusGeometry(r,.037,5,92).rotateX(PI/2),brass,track.x,.07,track.z,true);
  for(const r of [3.7,4.8,5.1])p.add(new T.TorusGeometry(r,r===4.8?.27:.08,8,72).rotateX(PI/2),
    r===4.8?iron:pale,track.x,H-1.6,track.z,r!==4.8);
  return p.build('salle-du-vivier',finish);
}

function pen(i:number){
  const {w,d}=paddocks[i],p=new Panels(),box=p.box.bind(p);
  const W=w/2,D=d/2;
  box(ink,0,.14,0,w,.28,d);
  box(0x47493b,0,.32,0,w-.56,.1,d-.6);
  for(const s of [-1,1]){
    box(iron,s*(W-.19),4.8,0,.38,9.6,d);
    for(let k=0;k<8;k++){
      const z=5.1-1.42*k;
      box(steel,s*(W-.39),5,z,.38,9.7,.32);
      box(copper,s*(W-.53),2,z,.17,3.8,.52);
      box(k%2?pale:brass,s*(W-.58),8.36,z,.16,1.51,.082,true);
    }
    const a=s*(W-.46);
    box(copper,a,4.41,D-.23,.86,8.82,.78);
    p.beam(steel,[a,7,D-.3],[a-s*2,9,D-.3],.53);
    box(line,a-s*.37,3.98,D+.16,.087,6.1,.07,true);
    box(ink,a-s,4.35,-D+.7,2.1,8.6,1);
    for(let v=0;v<3;v++)box(line,a-s*.78,3.65+v*.49,-D+1.23,.94,.13,.12,true);
    box(steel,s*5.7,.56,-3.95,2.12,.8,2.08);
    p.add(new T.CylinderGeometry(.91,.8,.42,14),0x255c59,s*5.7,1.04,-3.95);
  }
  for(const y of [.34,8.94]){
    box(iron,0,y,D-.17,w,.68,.46);
    box(copper,0,y+.34,D-.17,w,.14,.56);
  }
  // The number of lit segments agrees with the number in the register.
  for(let n=0;n<6;n++)box(n<=i?pale:steel,(n-2.5)*.49,.37,D+.1,.33,.15,.035,n<=i);
  box(iron,0,9.23,0,w,.33,d);
  for(let k=0;k<7;k++){
    const x=(k-3)*2.1;
    box(steel,x,8.9,0,1.7,.28,d-.32);
    box(k%2?line:pale,x,8.74,.22,.21,.08,d-2.2,true);
  }
  return p.build('abri-'+(i+1),finish);
}

function surgery(){
  const p=new Panels(),box=p.box.bind(p);
  const {x,z,w,d}=care;
  box(iron,x,.55,z,w,1.1,d);
  box(steel,x,1.12,z,w+.12,.18,d+.08);
  for(let i=0;i<5;i++){
    box(ink,x-2.43+i*1.22,.55,z-d/2,.98,.85,.11);
    box(line,x-2.43+i*1.22,.64,z-d/2-.06,.6,.046,.045,true);
    p.add(new T.BoxGeometry(.98,.15,.83).rotateX(-.36),ink,x-2.43+i*1.22,1.36,z-.6);
    for(let q=0;q<4;q++)box(q===0?red:line,x-2.43+i*1.22,1.36+.056*q,z-.92+.14*q,.29+q*.087,.02,.036,true);
  }
  for(let i=0;i<3;i++){
    const z=nest.z+(i-1)*4.2;
    for(const y of [.38,5.25])p.add(new T.CylinderGeometry(1.7,1.56,.76,18),iron,nest.x,y,z);
    for(let k=0;k<7;k++){
      const a=k*2*PI/7;
      box(steel,nest.x+cos(a)*1.47,2.78,z+sin(a)*1.47,.12,5.05,.14);
    }
    for(const y of [.96,1.24,4.7])p.add(new T.TorusGeometry(1.54,.047,6,36).rotateX(PI/2),brass,nest.x,y,z,true);
  }
  return p.build('soins-et-veille',finish);
}

/** Light curtain without depth writes. The deck lights are shared with the
 * rest of the ship to keep the shader variants stable while walking. */
function curtain(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},tint:{value:new T.Color(line)}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time;uniform vec3 tint;
      void main(){
        vec2 st=min(v,1.-v);
        float edge=min(st.x*14.75,st.y*7.94);
        float a=.04+.25*exp(-4.*edge)+.056*pow(.5+.5*cos(v.y*112.+time*.35),9.);
        a+=.032*exp(-45.*abs(fract(time*.06+v.y)-.5));
        gl_FragColor=vec4(tint,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
export class Vivarium{
  readonly root=new T.Group();
  private cages:T.Group[]=[];
  private fields:T.ShaderMaterial[]=[];
  private bodies?:WardBodies;
  constructor(private noise?:T.Texture){
    this.root.add(shell(),surgery());
    for(const [i,p] of paddocks.entries()){
      const chamber=pen(i),material=curtain();
      const pane=new T.Mesh(new T.PlaneGeometry(p.w-1.1,8.4),material);
      pane.position.set(0,4.63,p.d/2-.05);
      chamber.add(pane);chamber.position.set(p.x,0,p.z);
      chamber.rotation.y=i<3?0:PI;
      this.cages.push(chamber);this.fields.push(material);this.root.add(chamber);
    }
  }
  update(time:number,camera:T.PerspectiveCamera,b?:Bay){
    if(!this.bodies&&b?.residents.length){
      this.bodies=new WardBodies(this.noise);
      this.root.add(this.bodies.root);
    }
    this.bodies?.update(time,camera.position,b);
    for(const [i,e] of this.fields.entries()){
      e.uniforms.time.value=time+i;
      const m=b?.residents.find(v=>v.stall===i&&v.bed==='pen');
      e.uniforms.tint.value.setHex(!m?steel:m.health<40?red:m.quarantine?brass:line);
      const p=camera.position;
      this.cages[i].visible=i<3?p.z>F:p.z<B;
    }
  }
  dispose(){this.bodies?.dispose();}
}
