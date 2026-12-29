import * as T from 'three';
import {Panels,block} from './Panels';

const amber=0xffd173,glass=0xbbf9ae,white=0xe5ffdd,clay=0x5a4b41,bronze=0xb08a57,
  stone=0x37343a,night=0x171719;
type V=[number,number,number];

export function landing(stage:'city'|'village'){
  const p=new Panels();
  const color=stage==='city'?amber:glass;
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const dz=(i-2.5)*1.007;
      p.box(i%2?stone:clay,s*2.83,.012,dz,.85,.063,1);
      p.box(bronze,s*2.483,.049,dz,.04,.021,.9);
      p.box(color,s*2.62,.052,dz,.031,.011,.59,true);
    }
    const x=s*2.82,z=stage==='city'?2.44:-2.44;
    for(const [w,h,y,tone] of [[.72,.17,.1,stone],[.56,.19,.255,clay],[.61,.05,.367,bronze],
      [.35,1.3,1.034,clay],[.42,.09,1.653,bronze],[.36,.189,1.797,night]]){
      p.box(tone,x,y,z,w,h,w);
    }
    p.add(new T.OctahedronGeometry(.2),color,x,1.978,z,true);
    for(const i of [-1,1]){
      const zz=z+i*.215;
      p.beam(bronze,[x-s*.18,.41,zz],[x-s*.18,1.47,zz],.045);
      for(let j=0;j<(stage==='city'?1:2);j++){
        const a=1.392-j*.273;
        p.beam(color,[x-.113,a-.1,zz],[x,a,zz],.035,true);
        p.beam(color,[x+.113,a-.1,zz],[x,a,zz],.035,true);
      }
    }
    for(const sign of [-1,1])p.add(block(.082,.27,.12).rotateX(sign*.37),bronze,x,.485,z+sign*.229);
    for(const q of [-1,1])p.beam(clay,[s*1.98,.025,q*2.58],[s*1.65,.025,q*2.936],.063);
  }
  return p.build('Quai · '+(stage==='city'?'Parvis':'Veillée'),{roughness:.7,metalness:.27});
}
/** Physical obstacle on the forbidden side of each ford. The branches
 * stop at the edge of the passable half, even on the sloping second ford. */
export function rootSnag(pass:number){
  const p=new Panels();
  const curve=(a:V[],r:number,color:number)=>{
    const line=new T.CatmullRomCurve3(a.map(v=>new T.Vector3(-pass*v[0],v[1],v[2])));
    p.add(new T.TubeGeometry(line,a.length*3,r,7,false),color,0,0,0);
  };
  for(let i=0;i<6;i++){
    const z=(i%3-1)*.231,base=i*.053;
    curve([[.245,-.12,z],[.361,.428,z],[.777,1.17+base,z*.39],
      [1.515,1.32+base,z],[2.125,.668+base,z],[2.45,.32,z*.3],[3.1,-.2,z-.09]],
      .169-i*.011,i%2?0x4f3026:0x71503a);
    if(i<3)curve([[1.697,.838,z],[1.953,1.266+base,z+.156],[2.54,1.686+base,z*.45],[2.993,2.13,z]],.115-i*.013,0x56372e);
    curve([[.165,.225,z],[.7,.297,z+.238],[1.872,.425,z+.164],[2.341,.188,z-.08]],.115,clay);
  }
  for(const s of [-1,1]){
    const z=s*.41;
    curve([[.256,.309,z],[.6,1.103,z],[1.39,1.36,z],[1.9,1.16,z],[2.492,1.712,z]],.021,0xe29d3c);
    const x=-pass*.86;
    p.beam(amber,[x-pass*.145,.734,z],[x,.959,z],.05,true);
    p.beam(amber,[x-pass*.145,1.181,z],[x,.959,z],.05,true);
    for(let i=0;i<12;i++){
      const u=i*.192;
      p.add(new T.IcosahedronGeometry(.039+.013*Math.sin(i),0),i%3?glass:white,-pass*(.347+u),.418+.103*Math.sin(3*u),z,true);
    }
  }
  const g=p.build('Racine de crue',{roughness:.95,metalness:.03});
  return g;
}

/** Ankle-deep water on the original slabs. Mirror the signed-distance
 * test of flood() so the edge of a visible ford also slows a walker. */
export function fordWater(half:number,time:T.IUniform<number>){
  const geo=new T.PlaneGeometry(34,2*half,24,24).rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    uniforms:{waveClock:time,span:{value:half}},depthWrite:false,transparent:true,side:T.DoubleSide,
    vertexShader:`
      uniform float waveClock;
      varying vec2 pos;
      void main(){
        pos=position.xz;
        float y=.146+.018*sin(pos.x*3.1+waveClock*2.)*cos(pos.y*5.2+waveClock*1.9);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos.x,y,pos.y,1.);
      }`,
    fragmentShader:`
      varying vec2 pos;
      uniform float span;
      uniform float waveClock;
      void main(){
        float d=length(vec2(max(0.,abs(pos.x)-4.)/13.,pos.y/span));
        if(d>1.) discard;
        vec2 st=pos+vec2(waveClock*.42,.068*waveClock);
        float a=sin(st.x*3.2+sin(pos.y*5.65+waveClock*.17));
        float b=sin(st.y*13.97+1.6*a+cos(st.x*7.9));
        float c=sin(st.y*17.65+st.x*4.78+1.9*a);
        float foam=smoothstep(.91,1.,b)*smoothstep(.68,.95,c);
        float rim=smoothstep(.85,.96,d);
        vec3 water=mix(vec3(.012,.087,.083),vec3(.047,.285,.23),.36+.19*(a+b*.31+c*.59));
        vec3 shade=water+vec3(.45,.87,.61)*(foam*.65+rim*(.17+.08*a));
        gl_FragColor=vec4(shade,(.60+foam*.36)*smoothstep(0.,.04,1.-d));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Rive inondée';
  return mesh;
}
