import * as T from 'three';
import {COAT,type Morph,type V} from './exoMorph.ts';
import {MATTER,type Mason} from './monumentMason.ts';

const {stone,metal,glass,plain}=MATTER,paint=(hex:number)=>new T.Color(hex);
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]] as const;
/** A draped standing figure in stone or bronze, `h` metres tall, facing +z. */
function person(m:Morph,at:V,h:number,hex:number,arm=0,yaw=0,wings=false){
  const from=m.mark,c=paint(hex),o={paint:c,coat:COAT.stone,sides:10},s=h/1.8;
  m.turned([0,0,0],[[.3*s,0],[.26*s,.3*s],[.2*s,.75*s],[.16*s,1*s],[.21*s,1.3*s],[.2*s,1.42*s],[.07*s,1.5*s]],{...o,shape:(t,a)=>1+.1*(1-t)*Math.sin(a*7+t*4)});
  m.ball([0,1.64*s,.02*s],[.1*s,.13*s,.11*s],{...o,steps:7});
  for(const k of [-1,1]){const up=k*arm>0;m.tube([[k*.2*s,1.38*s,0],[k*(up?.34:.3)*s,(up?1.6:1.08)*s,.06*s],[k*(up?.36:.14)*s,(up?1.95:1.02)*s,.2*s]],[[0,.065*s],[1,.04*s]],{...o,sides:7,steps:5});}
  if(wings)for(const k of [-1,1])m.tube([[k*.08*s,1.3*s,-.14*s],[k*.5*s,1.8*s,-.3*s],[k*.62*s,1.1*s,-.36*s],[k*.5*s,.5*s,-.3*s]],[[0,.06*s,.12*s],[.4,.04*s,.24*s],[1,.02*s,.06*s]],{...o,sides:8,steps:8});
  m.lay(from,new T.Matrix4().makeRotationY(yaw).setPosition(...at));
}
function horse(m:Morph,at:V,h:number,hex:number){
  const from=m.mark,o={paint:paint(hex),coat:COAT.stone,sides:10},s=h/2.3;
  m.tube([[0,1.35*s,-.9*s],[0,1.38*s,0],[0,1.5*s,.7*s]],[[0,.27*s],[.5,.31*s],[1,.27*s]],{...o,steps:7});
  m.tube([[0,1.5*s,.65*s],[0,1.95*s,1*s],[0,2.2*s,1.15*s]],[[0,.25*s,.28*s],[1,.12*s,.17*s]],{...o,steps:6});m.tube([[0,2.27*s,1.08*s],[0,2.02*s,1.55*s]],[[0,.13*s],[1,.07*s]],{...o,steps:4});
  for(const x of [-.17,.17])for(const [z,b] of [[.62,.26],[-.78,-.16]]){const up=x*b>0&&z>0;m.tube([[x*s,1.25*s,z*s],[x*s,(up?1.05:.68)*s,(z+(up?.5:b*.2))*s],[x*s,(up?.65:0)*s,(z+(up?.42:0))*s]],[[0,.13*s],[.5,.07*s],[1,.055*s]],{...o,sides:7,steps:5});}
  m.tube([[0,1.55*s,-1.05*s],[0,1.4*s,-1.3*s],[0,.75*s,-1.35*s]],[[0,.05*s],[.5,.09*s],[1,.03*s]],{...o,sides:6,steps:5});
  m.lay(from,new T.Matrix4().setPosition(...at));
}

/** A carved face looking at +z: brow, sunken eyes, cheeks, lips, chin. Sizes are half extents of the head. */
function face(m:Morph,[x,y,z]:V,[w,h,d]:V,light:T.Color,dark:T.Color,o:{nose?:number;beard?:boolean}={}){
  const g=(v:number,c:number,k:number)=>Math.exp(-(((v-c)/k)**2)),stone={paint:light,coat:COAT.stone},shade={paint:dark,coat:COAT.stone};
  m.ball([x,y,z],[w,h,d],{...stone,sides:40,steps:30,shape:v=>{
    if(v.z<.1)return 1;const s=Math.abs(v.x);
    return 1-.1*g(v.y,.1,.11)*g(s,.38,.22)+.05*g(v.y,.3,.09)*g(s,.34,.34)+.05*g(v.y,-.22,.18)*g(s,.46,.2)-.05*g(v.y,-.42,.07)*g(s,.2,.3)+.05*g(v.y,-.78,.16)*g(s,0,.3)-.07*g(s,.75,.18)*g(v.y,-.5,.3);
  }});
  for(const k of [-1,1]){
    m.ball([x+k*.37*w,y+.1*h,z+.8*d],[.19*w,.07*h,.09*d],{...stone,sides:14,steps:8});
    m.tube([[x+k*.16*w,y+.12*h,z+.87*d],[x+k*.37*w,y+.19*h,z+.88*d],[x+k*.58*w,y+.11*h,z+.74*d]],[[0,.02*h],[.5,.035*h],[1,.015*h]],{...shade,sides:7,steps:7});
    m.tube([[x+k*.12*w,y+.27*h,z+.92*d],[x+k*.36*w,y+.34*h,z+.88*d],[x+k*.64*w,y+.25*h,z+.7*d]],[[0,.03*h],[.5,.045*h],[1,.02*h]],{...shade,sides:7,steps:7});
  }
  const n=o.nose??1;m.tube([[x,y+.24*h,z+.9*d],[x,y,z+(.95+.1*n)*d],[x,y-.2*h,z+(.93+.24*n)*d],[x,y-.27*h,z+.92*d]],[[0,.07*w,.05*d],[.65,.12*w,.09*d],[1,.15*w,.05*d]],{...stone,sides:12,steps:10});
  m.tube([[x-.27*w,y-.46*h,z+.86*d],[x,y-.43*h,z+.98*d],[x+.27*w,y-.46*h,z+.86*d]],[[0,.012*h],[.5,.045*h],[1,.012*h]],{...shade,sides:8,steps:8});
  m.tube([[x-.24*w,y-.49*h,z+.85*d],[x,y-.54*h,z+.96*d],[x+.24*w,y-.49*h,z+.85*d]],[[0,.012*h],[.5,.05*h],[1,.012*h]],{...stone,sides:8,steps:8});
  if(o.beard){
    m.ball([x,y-.8*h,z+.42*d],[.72*w,.42*h,.56*d],{...shade,sides:24,steps:14,shape:v=>1+.05*Math.sin(v.x*18+v.y*9)});
    m.tube([[x-.42*w,y-.52*h,z+.78*d],[x,y-.36*h,z+.97*d],[x+.42*w,y-.52*h,z+.78*d]],[[0,.03*h],[.5,.05*h],[1,.03*h]],{...shade,sides:8,steps:8});
  }
}

/** 44.82 m wide, 22.21 m deep, 49.54 m high; the great vault 14.62 by 29.19 m, the small ones 8.44 by 18.68 m. */
export function arch(m:Mason){
  const W=44.82,D=22.21,a=14.62,A=29.19,b=8.44,B=18.68,pale=0xcfc2a4,top=35.4;
  m.use(0x9a9484,stone);m.box(0,-1,.25,0,W+9,D+9);
  m.use(pale,stone,.35);
  const px=(W-a)/2,pz=(D-b)/2;
  for(const [x,z] of corners){m.box(x*(a+px)/2,0,top,z*(b+pz)/2,px,pz);m.box(x*(a+px)/2,0,2.6,z*(b+pz)/2,px+.9,pz+.9);}
  // Each vault is cut through its lintel: the wall starts where the arch springs.
  const lintel=(w:number,h:number,deep:number,place:()=>void)=>{const spring=h-w/2,n=m.fine?18:9,at=m.mark;for(let i=0;i<n;i++){const u=(k:number)=>-Math.cos(k/n*Math.PI)*w/2,v=(k:number)=>Math.sin(k/n*Math.PI)*w/2;
    for(const f of [0,-deep])m.quad([u(i),v(i),f],[u(i+1),v(i+1),f],[u(i+1),top-spring,f],[u(i),top-spring,f]);m.quad([u(i),v(i),0],[u(i),v(i),-deep],[u(i+1),v(i+1),-deep],[u(i+1),v(i+1),0]);
    // Coffers of the vault.
    if(m.fine&&i%2===0)for(let j=0;j<Math.floor(deep/2);j++){const k=i+.5,r=.985,z=-j*2-1;m.beam([u(k)*r,v(k)*r,z-.7],[u(k)*r,v(k)*r,z+.7],.5,.12);}}
    place();void at;return spring;};
  let at=m.mark;lintel(a,A,D,()=>m.lay(at,0,A-a/2,D/2));
  for(const s of [-1,1]){at=m.mark;lintel(b,B,px,()=>m.lay(at,s*(W/2),B-b/2,0,s*Math.PI/2));}
  // Archivolts and keystones, impost, frieze and cornice, attic with its thirty shields.
  for(const f of [0,Math.PI]){at=m.mark;const n=m.fine?26:12,q=(i:number,r:number):V=>[-Math.cos(i/n*Math.PI)*r,A-a/2+Math.sin(i/n*Math.PI)*r,D/2+.15];for(let i=0;i<n;i++)m.beam(q(i,a/2+.6),q(i+1,a/2+.6),1.1,.4);m.box(0,A-.3,A+2.2,D/2+.3,1.7,1.1,1.25);for(const s of [-1,1])m.box(s*(a+px)/2,A-a/2-.9,A-a/2,D/2,px+.7,.7);m.lay(at,0,0,0,f);}
  for(const s of [-1,1]){m.box(s*W/2,A-a/2-.9,A-a/2,0,.7,D+.7);}
  m.box(0,top,top+2.4,0,W+.6,D+.6);m.box(0,top+2.4,top+3,0,W+3.2,D+3.2);m.box(0,top+3,top+3.7,0,W+4.6,D+4.6);
  m.box(0,top+3.7,47.4,0,W+.4,D+.4);m.box(0,47.4,48.1,0,W+2,D+2);m.box(0,48.1,49.54,0,W+.8,D+.8);
  const along=(n:number,w:number,z:number,yaw:number)=>{for(let i=0;i<n;i++){const u=-w/2+w*(i+.5)/n,p=m.mark;m.use(pale,stone,.35);m.lathe(0,0,[[1.35,0],[1.2,.3],[.4,.42],[.001,.42]],m.fine?16:8);m.apply(p,new T.Matrix4().makeRotationX(Math.PI/2).setPosition(u,43.6,z));m.box(u-w/n/2,40.2,47,z+.1,.55,.5);
      if(m.fine)for(let k=0;k<3;k++){m.box(u-w/n/3+k*w/n/3,top+.35,top+2.1,z+.35,.7,.35);}m.lay(p,0,0,0,yaw);}};
  for(const y of [0,Math.PI])along(11,W,D/2+.2,y);for(const y of [Math.PI/2,-Math.PI/2])along(4,D,W/2+.2,y);
  // Four groups against the piers, and the reliefs over them.
  for(const f of [0,Math.PI])for(const s of [-1,1]){
    at=m.mark;const x=s*(a+px)/2;m.use(pale,stone,.35);m.box(x,2.6,7.4,D/2+1.1,7.6,2.4);m.box(x,7.4,8,D/2+1.1,8.2,2.9);
    m.box(x,22.4,28,D/2+.12,10.4,.24);m.use(0xb9ab8b,stone,.35);m.box(x,22.8,27.6,D/2+.2,9.8,.24);m.use(0xc6b897,plain,.35);
    m.figure(g=>{const hex=0xc6b897;for(let i=0;i<(m.fine?7:3);i++)person(g,[x-2.6+i*.87,8+(i%2)*.5,D/2+1.2+(i%3)*.45],4.4+(i*37%10)*.12,hex,i%3-1,(i-3)*.18);person(g,[x,12.6,D/2+.95],6.4,hex,1,0,true);
      for(let i=0;i<(m.fine?11:4);i++)person(g,[x-4.3+i*.86,22.9,D/2+.42],3.7+(i*29%10)*.07,0xc2b493,i%3-1,(i%5-2)*.2);});
    m.lay(at,0,0,0,f);
  }
  m.use(0x6b6a63,stone);m.box(0,.25,.45,0,4,4);m.use(0xffa53c,glass,5);m.lathe(0,0,[[.35,.45],[.25,.8],[.001,1.3]],8);
}

/** Glass pyramid: 21.6 m on a side of 34 m, eighteen rows of lozenges a face; three small ones around. */
export function louvre(m:Mason,small:readonly (readonly [number,number])[]){
  const one=(cx:number,cz:number,half:number,h:number,rows:number)=>{
    const at=m.mark,top:V=[0,h,0];
    m.use(0x8d887d,stone);m.box(0,-.6,.25,0,half*2+.8,half*2+.8);
    for(let k=0;k<4;k++){
      const f=m.mark,p=(i:number,j:number):V=>{const y=j/rows,u=-half+2*half*i/rows;return [u*1+(j/rows)*half,.25+y*(h-.25),half*(1-y)];};
      m.use(0x587078,glass,.9);m.tri(p(0,0),p(rows,0),top);
      m.use(0xb9c0c0,metal,.4);
      const w=.09;for(let i=1;i<rows;i++){const step=m.fine||i%3===0;if(!step)continue;m.beam(p(i,0),p(i,rows-i),w);m.beam(p(i,0),p(0,i),w);}
      m.beam(p(0,0),top,.24);m.beam(p(0,0),p(rows,0),.2);
      m.lay(f,0,0,0,k*Math.PI/2);
    }
    m.lay(at,cx,0,cz);
  };
  one(0,0,17,21.6,18);
  // The way in, under a canopy of steel.
  m.use(0x25292b,glass,1);m.box(0,.25,3.3,16.2,5.4,2.6);m.use(0xb9c0c0,metal,.4);m.box(0,3.3,3.5,16.4,6,3);
  for(const [x,z] of small)one(x,z,4,5,m.fine?5:3);
}

/** 135 m high, 120 m across, 32 capsules. The wheel turns apart: its hub is at `hub`. */
export const eyeHub:V=[0,75,0];
export function eye(m:Mason){
  const white=0xe6e8ea;
  // Two legs planted 35.6 m inland, 24.4 m apart, lean over the river and hold the axle from one side.
  m.use(white,metal,.5);
  for(const s of [-1,1]){const a:V=[s*12.4,0,-38],b:V=[s*1.6,73,-6.5];m.beam(a,b,2.7);m.box(a[0],-1,2.4,a[2],7,7);}
  m.beam([-6.5,40,-20.8],[6.5,40,-20.8],1.2);
  const from=m.mark;m.lathe(0,0,[[1.05,-14],[1.05,9]],16);m.lathe(0,0,[[2.1,-4.6],[2.6,-4],[2.6,4],[2.1,4.6]],20);m.apply(from,new T.Matrix4().makeRotationX(Math.PI/2).setPosition(0,75,0));
  m.use(0x9fa6aa,metal,.3);for(const s of [-1,1])for(const k of [0,1])m.beam([s*(.6+k*.5),75,-13],[s*(3+k*3),0,-74],.16);m.use(0x8f8b82,stone);m.box(0,-1,1.4,-74,16,6);
  m.use(0xc9cac6,stone);m.box(0,-1.5,2,-3,50,7);m.box(0,2,2.5,1.5,42.5,4.1);m.use(white,metal,.5);for(const x of [-14,-7,7,14])m.beam([x,2,-5],[x*.8,9.4,-1],.5);
}
export function eyeWheel(m:Mason){
  const n=m.fine?64:32,on=(i:number,r:number,z:number):V=>[Math.sin(i/n*Math.PI*2)*r,Math.cos(i/n*Math.PI*2)*r,z];
  for(let i=0;i<n;i++){
    m.use(0xe6e8ea,metal,.7);m.beam(on(i,59.4,-2.6),on(i+1,59.4,-2.6),.42);m.beam(on(i,59.4,2.6),on(i+1,59.4,2.6),.42);m.beam(on(i,55.6,0),on(i+1,55.6,0),.42);
    m.beam(on(i,55.6,0),on(i,59.4,-2.6),.2);m.beam(on(i,55.6,0),on(i,59.4,2.6),.2);m.beam(on(i,59.4,-2.6),on(i,59.4,2.6),.2);
    if(m.fine){m.beam(on(i,55.6,0),on(i+1,59.4,-2.6),.13);m.beam(on(i,55.6,0),on(i+1,59.4,2.6),.13);}
    m.use(0xb4bbc0,metal,.25);m.beam(on(i,55.6,0),on(i+(i%2?.4:-.4),2.5,i%2?3.8:-3.8),.09);
  }
}
/** One capsule, hung at the rim and always upright. */
export function eyeCapsule(m:Mason){
  m.use(0x6b8794,glass,1.6);const from=m.mark;m.lathe(0,0,[[.001,-4],[1.1,-3.6],[1.75,-2.4],[2,0],[1.75,2.4],[1.1,3.6],[.001,4]],m.fine?18:8);m.apply(from,new T.Matrix4().makeRotationX(Math.PI/2));
  m.use(0xe6e8ea,metal,.6);for(const z of [-1.7,1.7])for(let i=0;i<(m.fine?16:8);i++){const c=m.fine?16:8,q=(k:number):V=>[Math.sin(k/c*Math.PI*2)*2.02,Math.cos(k/c*Math.PI*2)*2.02,z];m.beam(q(i),q(i+1),.2);}
  m.box(0,-1.9,-1.25,0,2.6,6);
}

/** Outer ellipse 189 by 156 m, 48 m high where the wall still stands (the north side), eighty bays to a storey. */
export function colosseum(m:Mason){
  const tan=0xc8ab84,worn=0xb3946c,A=94.5,B=78,bays=80,at=(k:number,a:number,b:number)=>{const t=k/bays*Math.PI*2;return [Math.cos(t)*a,Math.sin(t)*b] as const;};
  /** One ring of arcades between bays; +x is the long axis, −z the side that stands. */
  const ring=(a:number,b:number,from:number,to:number,y:number,h:number,open:'arch'|'window',cap:number)=>{
    for(let k=from;k<to;k++){
      const [x0,z0]=at(k,a,b),[x1,z1]=at(k+1,a,b),w=Math.hypot(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2;let yaw=Math.atan2(z1-z0,-(x1-x0))+Math.PI;
      if(Math.sin(yaw)*mx+Math.cos(yaw)*mz<0)yaw+=Math.PI;
      const p=m.mark;m.use(k*31%7<2?worn:tan,stone,.4);
      m.wall(w+.1,h,2.4,open==='arch'?[{x:0,w:4.2,top:h-2.6,head:'round'}]:k%2?[{x:0,w:1.6,top:7.4,foot:5,head:'flat'}]:[]);
      m.use(tan,stone,.4);m.box(-w/2,0,h-1.4,.25,cap,open==='arch'?.9:.4);m.box(0,h-1.4,h-.5,.18,w+.1,.5);m.box(0,h-.5,h,.4,w+.1,1.2);
      if(m.fine){m.box(-w/2,h-2.1,h-1.4,.4,cap*1.4,1.2);if(open==='window')for(const u of [-w/4,0,w/4])m.box(u,h-3.2,h-2.5,.5,.45,1);}
      m.lay(p,mx,y,mz,yaw);
    }
  };
  // Standing part: from a little north of the western end to the eastern end.
  const [f,t]=[42,76];ring(A,B,f,t,0,12.9,'arch',1);ring(A,B,f,t,12.9,11.8,'arch',.95);ring(A,B,f,t,24.7,11.6,'arch',.9);ring(A,B,f,t,36.3,11.7,'window',.8);
  // The brick buttresses that hold its two broken ends.
  for(const [k,s] of [[f,-1],[t,1]] as const)for(let i=0;i<4;i++){const [x,z]=at(k+s*(i+.5),A-1.2,B-1.2);m.use(0xa87857,stone,.4);m.box(x,0,44-i*11.5,z,5.6,5.6,.98);}
  // The inner wall goes all the way round, broken at its crest.
  ring(A-11,B-11,0,bays,0,12.9,'arch',.9);ring(A-11,B-11,0,bays,12.9,10.8,'arch',.8);
  m.use(worn,stone,.3);for(let k=0;k<bays;k++){const hidden=k>=f&&k<t,h=hidden?31+3*Math.sin(k*2.3):23.7+2.6*Math.max(0,Math.sin(k*1.7)+Math.sin(k*.61)),[x,z]=at(k+.5,A-14.5,B-14.5);const t0=Math.atan2(z,x);const p=m.mark;m.box(0,23.7,h+.2,0,5.4,5.5);m.lay(p,x,0,z,Math.PI/2-t0);}
  // Radial walls and the ruined slope of the seats, down to the arena, 86 by 54 m.
  const steps=m.fine?13:6,seg=m.fine?bays:40;
  for(let i=0;i<steps;i++){
    const u=i/steps,v=(i+1)/steps,r=(q:number)=>[43+(A-16-43)*q,27+(B-16-27)*q] as const,y=4.6+18.6*u,y1=4.6+18.6*v;
    for(let k=0;k<seg;k++){
      const p=(q:number,j:number,h:number):V=>{const [a,b]=r(q),g=(k+j)/seg*Math.PI*2;return [Math.cos(g)*a,h,Math.sin(g)*b];},rough=((k*53+i*97)%11)/11,drop=u>.25?rough*2.1:rough*.7;
      m.use([0xb69a76,0xa88c69,0xc2a784][(k*7+i*3)%3],stone,.3);m.quad(p(u,0,y1-drop),p(u,1,y1-drop),p(v,1,y1-drop),p(v,0,y1-drop));m.quad(p(u,0,y-2.6),p(u,1,y-2.6),p(u,1,y1-drop),p(u,0,y1-drop));m.quad(p(u,0,y-2.6),p(u,0,y1-drop),p(v,0,y1-drop),p(v,0,y-2.6));
    }
  }
  // The podium, the bare cells under the arena and the strip of floor laid back at one end.
  for(let k=0;k<seg;k++){const p=(j:number,h:number):V=>{const g=(k+j)/seg*Math.PI*2;return [Math.cos(g)*43,h,Math.sin(g)*27];};m.use(worn,stone,.3);m.quad(p(0,-.5),p(1,-.5),p(1,4.6),p(0,4.6));}
  m.use(0x9c805e,stone);m.prism(Array.from({length:40},(_,k)=>[Math.cos(k/20*Math.PI)*43,Math.sin(k/20*Math.PI)*27] as [number,number]),-.6,.12);
  for(let i=-5;i<=5;i++){const z=i*4.1,l=Math.sqrt(Math.max(0,1-(z/27)**2))*41;m.use(worn,stone,.3);m.box(-3,.1,1.9+(i*i%3)*.4,z,l*1.75,1);if(m.fine)for(let x=-l*.85;x<l*.7;x+=5.4)m.box(x,.1,1.6,z+2,.8,3);}
  m.use(0xb79d78,plain);m.prism(Array.from({length:17},(_,k)=>{const g=-.62+k/16*1.24;return [Math.cos(g)*42.8,Math.sin(g)*26.8] as [number,number];}),2.1,2.6);
}

/** Courses of limestone, worn back to their steps. `base` in metres, `whole` its first height, `now` its height today. */
export function pyramid(m:Mason,o:{base:readonly [number,number];whole:number;now:number;course:number;casing?:number;granite?:number;hex?:number}){
  const n=Math.max(4,Math.round(o.now/(m.fine?o.course:o.course*4))),hex=o.hex??0xc3a673;
  for(let i=0;i<n;i++){
    const y0=o.now*i/n,y1=o.now*(i+1)/n,k=(y:number)=>1-y/o.whole,smooth=o.casing!==undefined&&y0>=o.casing,red=o.granite!==undefined&&y1<=o.granite;
    m.use(red?0x9c6a55:smooth?0xd8c9a4:i%3?hex:new T.Color(hex).multiplyScalar(.93).getHex(),stone,.12);
    const s=smooth?1+.9/(o.base[0]*Math.max(.02,k(y0))):1,w=o.base[0]*k(y0)*s,d=o.base[1]*k(y0)*s,t=smooth||red?k(y1)/k(y0):.997;
    m.box(0,i?y0:-14,y1,0,w,d,t);
    // Broken and fallen blocks keep the courses from being ruled lines.
    if(m.fine&&!smooth&&!red)for(let q=0;q<4;q++)for(let j=0;j<9;j++){const e=Math.sin(i*12.9+j*78.2+q*37.7)*43758.5,f=e-Math.floor(e);if(f>.6)continue;const u=(f/.6-.5)*(q%2?d:w)*.96,from=m.mark,size=.7+1.6*((f*37)%1);m.box(u,y0,y0+(y1-y0)*(.5+f*.7),(q%2?w:d)/2+size*.3,size*1.5,size);m.lay(from,0,0,0,q*Math.PI/2);}
  }
}

/** 73 m from paws to tail, 20 m high, 19 m across the haunches, facing east. */
export function sphinx(m:Mason){
  m.use(0xb99a68,stone,.2);m.box(0,-2,.3,0,30,80);
  const c=paint(0xc0a06c),d=paint(0xa88956),bands=(t:number,a:number)=>c.clone().lerp(d,.5+.5*Math.sin(Math.cos(a)*24+t*4)),o={paint:bands,coat:COAT.stone};
  // Head of soft stone over a body worn in beds.
  m.use(0xb99a68,plain);
  m.figure(g=>{
    const beds=(t:number,a:number)=>1+.035*Math.sin(Math.cos(a)*26+t*3);
    g.tube([[0,5,-35],[0,6,-26],[0,6.4,-8],[0,6.9,6],[0,7.4,12]],[[0,4,3.4],[.2,8.8,6.4],[.55,7,6],[.85,6.6,6.4],[1,5,5.4]],{...o,sides:30,steps:26,shape:beds});
    for(const s of [-1,1]){g.tube([[s*6.6,3.6,-30],[s*7.6,4.6,-23],[s*8,2.6,-15],[s*8.2,1.3,-8]],[[0,2.4,3.2],[.4,2.2,4.2],[1,1.6,1.3]],{...o,sides:16,steps:12,shape:beds});
      g.tube([[s*4.8,3.5,8],[s*4.9,2.6,18],[s*4.9,1.9,30],[s*4.9,1.6,36.6]],[[0,2.6,3.4],[.4,2,2.3],[.9,2,1.7],[1,1.6,1.2]],{...o,sides:14,steps:12});
      for(let i=0;i<4;i++)g.ball([s*4.9+(i-1.5)*.95,1.1,36.6],[.55,.9,1.2],{...o,sides:8,steps:5});}
    g.tube([[0,9.5,9.6],[0,12.5,10.4],[0,14,10.8]],[[0,4.4,4.2],[1,2.5,2.6]],{...o,sides:20,steps:8});
    // The headcloth, folded wide behind the ears, open on the face, a worn block of it on each shoulder.
    g.turned([0,10.2,9.6],[[4.6,0],[5,1.7],[4.75,4.2],[4,6.6],[2.9,8.6],[1.5,9.6],[.01,9.8]],{...o,sides:48,shape:(t,a)=>{const f=Math.max(0,-Math.cos(a));return (1+.12*Math.abs(Math.sin(a))**4*(1-t))*(1-.42*f**1.5*(1-t*.75))+.012*Math.sin(t*64);}});
    face(g,[0,15.1,11.9],[2.75,3.55,2.75],c,d,{nose:.12});
    for(const s of [-1,1]){g.tube([[s*2.75,16.3,11.4],[s*3.15,15.6,11.2],[s*2.75,14.4,11.5]],[[0,.2,.4],[.5,.3,.6],[1,.18,.3]],{...o,sides:9,steps:7});g.tube([[s*3.4,15.4,10.8],[s*3.3,12.8,11.7],[s*2.9,10.6,12.6],[s*2.5,8.9,12.9]],[[0,.8,.7],[.5,1.25,.8],[.9,1.15,.55],[1,.8,.3]],{...o,sides:12,steps:8,shape:t=>1+.05*Math.sin(t*40)});}
    g.tube([[-2.7,17.2,12.6],[-1.6,17.9,13.55],[0,18.1,13.95],[1.6,17.9,13.55],[2.7,17.2,12.6]],[[0,.16],[.5,.26],[1,.16]],{...o,sides:8,steps:10});
  });
  m.use(0x9a7a62,stone);m.box(0,.3,3.9,13.6,2.2,.7);
}

/** 30 m of soapstone on a pedestal of 8 m, arms 28 m from hand to hand, facing east over the bay. */
export function redeemer(m:Mason){
  m.use(0x8b877d,stone);m.box(0,-2,.4,0,24,24);m.use(0x4b4a47,stone,.5);m.box(0,.4,8,0,8.4,8.4,.86);m.box(0,7.4,8,0,8,8);
  m.use(0xc9c8bd,plain,.75);const c=paint(0xc9c8bd),d=paint(0xb4b3a8),o={paint:c,coat:COAT.stone};
  m.figure(g=>{
    const fold=(t:number,a:number)=>1+(1-t*.55)*(.05*Math.sin(a*9+1.2*Math.sin(t*3))+.025*Math.sin(a*17+t*5));
    g.turned([0,8,0],[[3.3,0],[3.15,2],[2.75,8],[2.45,14],[2.5,18],[2.75,21.4],[2.3,23.4],[1.1,24.6]],{paint:(t,a)=>c.clone().lerp(d,.5-.5*Math.sin(a*9)),coat:COAT.stone,sides:54,shape:(t,a)=>fold(t,a)*(1+.18*Math.abs(Math.sin(a))**2*(t>.6?1:0))});
    for(const s of [-1,1]){
      g.tube([[s*1.6,30.4,0],[s*5,30.7,.05],[s*9,30.5,.1],[s*12.1,30.4,.2]],[[0,1.35,1.5],[.3,1.15,1.25],[.8,.95,.95],[1,.85,.8]],{...o,sides:18,steps:14});
      // Wide sleeves fall from the arms.
      g.tube([[s*1.4,28.4,-.1],[s*6,28.9,-.1],[s*10.6,29.5,0]],[[0,.8,2.2],[.5,.62,1.9],[1,.5,.7]],{...o,sides:16,steps:12,shape:(t,a)=>1+.05*Math.sin(a*6+t*20)});
      g.ball([s*12.75,30.4,.3],[.95,.34,.62],{...o,sides:12,steps:7});for(let i=0;i<4;i++)g.tube([[s*13.3,30.4,.75-i*.3],[s*(14-(i===3?.25:0)),30.42,.8-i*.32]],[[0,.14],[1,.1]],{...o,sides:6,steps:2});
      g.tube([[s*13,30.45,.8],[s*13.3,30.75,1.2]],[[0,.15],[1,.11]],{...o,sides:6,steps:2});
    }
    g.tube([[0,31.6,0],[0,33.8,.15]],[[0,1.25],[1,.9]],{...o,sides:18,steps:5});for(const s of [-1,1])g.tube([[s*3.4,31.4,0],[s*1.9,31.9,.75],[s*.6,30.9,1.95],[0,30.2,2.3]],[[0,.35],[.5,.42],[1,.2]],{...o,sides:9,steps:9});
    face(g,[0,35.5,.35],[1.4,2.05,1.55],c,d,{beard:true});
    g.ball([0,35.75,-.3],[1.72,2,1.6],{paint:d,coat:COAT.stone,sides:36,steps:20,shape:v=>v.z>.35&&v.y<.62?.62:1+.03*Math.sin(v.x*18+v.y*6)});
    for(const s of [-1,1])g.tube([[s*.25,37.45,.55],[s*1.35,36.6,.55],[s*1.62,35,.15],[s*1.55,33.4,-.1],[s*1.75,31.9,.35]],[[0,.18],[.3,.42,.55],[.75,.42,.6],[1,.16,.25]],{paint:(t,a)=>d.clone().lerp(c,.5+.5*Math.sin(a*5+t*12)),coat:COAT.stone,sides:16,steps:18,shape:(t,a)=>1+.07*Math.sin(a*5+t*12)});
    g.ball([0,28.8,2.3],[.4,.5,.25],{...o,sides:10,steps:6});
  });
}

/** Plinth 95.5 m square, tomb 57.3 m with cut corners, bays 33 m high, 73 m to the finial; four minarets. */
export function taj(m:Mason){
  const white=0xefebe2,shade=0xd9d2c5,H=28.65,cut=8.3,red=0xa65b45;
  m.use(red,stone);m.box(0,-2,1,0,150,112);m.use(white,stone,.3);m.box(0,1,6,0,95.5,95.5);m.use(shade,stone,.3);m.box(0,5.6,6.1,0,96.4,96.4);
  const eight:[number,number][]=[[-H+cut,-H],[H-cut,-H],[H,-H+cut],[H,H-cut],[H-cut,H],[-H+cut,H],[-H,H-cut],[-H,-H+cut]];
  m.use(white,stone,.3);m.prism(eight.map(([x,z])=>[x*.93,z*.93]),6,30);
  const niche=(x:number,y:number,z:number,w:number,h:number,deep:number)=>{const at=m.mark,n=m.fine?12:6;m.use(shade,stone,.45);for(let i=0;i<n;i++){const g=(k:number)=>[-w/2*Math.cos(k/n*Math.PI),-deep*Math.sin(k/n*Math.PI)];const [a,b]=[g(i),g(i+1)];m.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],h*.66,b[1]],[a[0],h*.66,a[1]]);m.tri([a[0],h*.66,a[1]],[b[0],h*.66,b[1]],[0,h,-.1]);}m.use(0x574f45,plain,.5);m.box(0,0,h*.4,-deep*.96,w*.28,.12);m.lay(at,x,y,z);m.use(white,stone,.3);};
  for(let k=0;k<4;k++){
    const f=m.mark;
    // Great bay, framed high above the walls beside it.
    m.use(white,stone,.3);let at=m.mark;m.wall(19.4,33,4,[{x:0,w:12.4,top:25.2,head:'pointed'}]);m.lay(at,0,6,H+.55);niche(0,6,H-2.6,12.6,25.6,5.4);
    m.use(0x5c5148,plain,.2);for(const s of [-1,1]){m.box(s*7.4,6.4,33.4,H+.58,.55,.08);m.box(s*8.7,6.4,37.6,H+.58,.16,.08);}m.box(0,33.2,33.9,H+.58,15.4,.08);m.use(0xb06a4a,plain,.3);if(m.fine)for(const s of [-1,1])for(let i=0;i<5;i++)m.box(s*(6-i*.9),28.6+i*.9,29+i*.9,H+.6,1.6-i*.2,.06);
    m.use(white,stone,.3);for(const s of [-1,1]){m.lathe(s*9.9,H+.4,[[.55,6],[.5,39],[.8,39.4],[.8,40],[.35,41],[.05,42.6]],8);
      at=m.mark;m.wall(10.8,24.6,2.2,[{x:0,w:6.2,top:11,head:'pointed'},{x:0,w:6.2,top:22.6,foot:12.6,head:'pointed'}]);m.lay(at,s*(9.7+5.35),6,H);niche(s*15.05,6,H-1.9,6.3,11.1,3);niche(s*15.05,18.6,H-1.9,6.3,10,3);}
    m.lay(f,0,0,0,k*Math.PI/2);
    const g=m.mark;m.use(white,stone,.3);at=m.mark;m.wall(11.9,24.6,2.2,[{x:0,w:6.2,top:11,head:'pointed'},{x:0,w:6.2,top:22.6,foot:12.6,head:'pointed'}]);m.lay(at,0,6,(2*H-cut)/Math.SQRT2);niche(0,6,(2*H-cut)/Math.SQRT2-1.9,6.3,11.1,3);niche(0,18.6,(2*H-cut)/Math.SQRT2-1.9,6.3,10,3);
    for(const s of [-1,1])m.lathe(s*5.9,(2*H-cut)/Math.SQRT2,[[.45,6],[.42,32.4],[.65,32.8],[.3,33.8],[.04,35]],8);m.lay(g,0,0,0,k*Math.PI/2+Math.PI/4);
  }
  m.prism(eight.map(([x,z])=>[x*1.005,z*1.005]),29.8,31.4);
  // Drum, swelling dome 26.65 m across, lotus and gilded finial.
  const dome=(x:number,z:number,y:number,r:number,h:number)=>{const rows=[[.93,0],[.985,.1],[1,.2],[.985,.32],[.92,.46],[.8,.6],[.62,.74],[.4,.86],[.2,.94],[.1,1]].map(([a,b])=>[a*r,y+b*h] as [number,number]);m.lathe(x,z,rows,m.fine?48:20);};
  m.use(white,stone,.45);m.lathe(0,0,[[12.3,31],[12.3,40.6],[12.9,41],[12.9,41.8],[12.5,42]],m.fine?48:20);dome(0,0,42,13.325,21.4);m.use(shade,stone,.45);m.lathe(0,0,[[3.4,61.8],[2.1,63],[1,63.8],[.5,64.2]],m.fine?24:12);
  m.use(0xc89b3c,metal,.6);m.lathe(0,0,[[.4,63.4],[1.05,64.8],[.35,66],[.75,67.2],[.22,68.2],[.45,69.2],[.1,70.4],[.03,73]],12);
  for(const [x,z] of corners){
    m.use(white,stone,.4);const cx=x*17.3,cz=z*17;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;m.lathe(cx+Math.sin(a)*4.6,cz+Math.cos(a)*4.6,[[.42,31],[.34,31.6],[.34,35.8],[.6,36.2]],8);}
    m.lathe(cx,cz,[[5.1,30.8],[5.1,31.4],[.1,31.4]],8);m.lathe(cx,cz,[[4.6,36],[5.9,36.1],[5.9,36.4],[4.4,36.9],[4.4,37.8]],24);dome(cx,cz,37.8,4.75,6.6);m.use(0xc89b3c,metal,.6);m.lathe(cx,cz,[[.3,44],[.4,44.8],[.08,45.6],[.02,47.4]],8);
    // The minarets lean a hair outward.
    const f=m.mark;m.use(white,stone,.4);m.lathe(0,0,[[3.9,5],[3.9,6.6],[3.2,6.8],[2.95,17],[4.1,17.6],[4.1,18.6],[2.85,18.6],[2.7,28.6],[3.9,29.2],[3.9,30.2],[2.6,30.2],[2.4,39],[3.6,39.6],[3.6,40.4],[.1,40.4]],m.fine?24:12);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;m.lathe(Math.sin(a)*2.1,Math.cos(a)*2.1,[[.22,40.4],[.2,43.4]],6);}m.lathe(0,0,[[3,43.4],[3,43.7],[2.1,44]],16);dome(0,0,44,2.2,3.2);m.use(0xc89b3c,metal,.6);m.lathe(0,0,[[.2,47],[.03,49]],6);
    m.apply(f,new T.Matrix4().makeTranslation(x*47.9,0,z*47.4).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(z*.012,0,-x*.012))));
  }
}

/** 62.5 m with its wings, 11 m deep; twelve columns 13.5 m high and 1.73 m thick; passages of 5.65 and 3.80 m; 26 m to the quadriga. */
export function brandenburg(m:Mason){
  const sand=0xc9b48c,at=[-14.1,-8.62,-3.14+.0,3.14,8.62,14.1].map(x=>x*1);
  // Axes of the six walls: a middle way of 5.65 m, the others 3.80 m, columns of 1.73 m.
  const half=5.65/2+1.73/2,next=3.8+1.73,axes=[-half-2*next,-half-next,-half,half,half+next,half+2*next];void at;
  m.use(0x9d978a,stone);m.box(0,-1,.4,0,36,14.5);m.box(0,-1,.2,0,64,16);
  for(const x of axes){
    m.use(sand,stone,.5);m.box(x,.4,14.6,0,1.45,6.6);
    for(const z of [-4.5,4.5]){m.use(sand,stone,.5);m.lathe(x,z,[[1.22,.4],[1.22,.7],[1.05,.85],[.95,1]],20);
      const n=m.fine?20:10,f=m.fine?40:10,r=(j:number,y:number):V=>{const a=j/f*Math.PI*2,k=(.865-.1*(y-1)/12)*(m.fine&&j%2?.93:1);return [x+Math.sin(a)*k,y,z+Math.cos(a)*k];};void n;for(let j=0;j<f;j++)m.quad(r(j,1),r(j+1,1),r(j+1,13.2),r(j,13.2));
      m.lathe(x,z,[[.76,13.2],[.8,13.4],[1.1,13.8],[1.1,13.9]],20);m.box(x,13.9,14.3,z,2.25,2.25);}
  }
  const L=axes[5]*2+3.2;m.use(sand,stone,.5);m.box(0,14.3,15.4,0,L,11);m.box(0,15.4,16.9,0,L-.2,10.8);m.box(0,16.9,17.5,0,L+1.4,12.4);
  for(const f of [0,Math.PI]){const p=m.mark,n=m.fine?16:8;for(let i=0;i<=n;i++){m.use(sand,stone,.5);m.box(-L/2+.6+(L-1.2)*i/n,15.4,16.8,5.5,.75,.22);if(m.fine&&i<n){m.use(0xb39f78,stone,.4);m.box(-L/2+.6+(L-1.2)*(i+.5)/n,15.6,16.7,5.43,.9,.12);}}m.lay(p,0,0,0,f);}
  m.use(sand,stone,.5);m.box(0,17.5,18,0,L-2,10.4);m.box(0,18,18.5,0,L-6,9.6);m.box(0,18.5,19,0,L-9,8.9);m.box(0,17.5,20.3,0,12.1,9.1);m.box(0,20.3,20.7,0,12.8,9.8);
  m.use(0xb39f78,stone,.45);m.box(0,17.9,20,4.6,11.2,.2);m.use(0xc0ab82,plain,.45);if(m.fine)m.figure(g=>{for(let i=0;i<13;i++)person(g,[-5+i*.83,17.95,4.72],1.85,0xc0ab82,i%3-1,(i%5-2)*.25);});
  m.use(0x5f8f7c,plain,.5);m.figure(g=>{const c=0x5f8f7c,o={paint:paint(c),coat:COAT.stone};for(const x of [-2.55,-.85,.85,2.55])horse(g,[x,20.7,1.6],3.77,c);
    g.box([0,21.9,-2.3],[1.3,.55,.95],o);for(const s of [-1,1]){g.turned([s*1.55,21.6,-2.3],[[.01,-.1],[.9,-.1],[.9,.1],[.01,.1]],{...o,sides:18});}
    person(g,[0,22.1,-2.5],3.1,c,1,0,true);g.tube([[.62,22.6,-2.15],[.62,26.1,-2.15]],[[0,.06],[1,.05]],{...o,sides:6,steps:2});g.ball([.62,25.9,-2.15],[.42,.42,.1],{...o,sides:14,steps:6});g.tube([[.05,26.3,-2.15],[.62,26.15,-2.15],[1.19,26.3,-2.15]],[[0,.02,.2],[.5,.09,.14],[1,.02,.2]],{...o,sides:6,steps:6});});
  // The two guard houses, columned like the gate.
  for(const s of [-1,1]){m.use(sand,stone,.4);m.box(s*24.8,0,10,-1,12.4,17);m.box(s*24.8,10,11.2,-1,13.2,18);m.box(s*24.8,11.2,14,-1,12.6,17.4,.99,.05);for(let i=0;i<4;i++){m.lathe(s*24.8-5+i*3.33,8.4,[[.75,.2],[.62,.6],[.52,8.6],[.75,9]],m.fine?16:8);}m.box(s*24.8,9,10,8.2,12.6,2);m.box(s*24.8,10,11.2,7.8,13.2,3);m.use(0x3a3c3a,glass,.6);for(const z of [-6,-1,4])m.box(s*31.02,2,6,z,.1,1.6);}
}

/** 92.99 m from the ground to the flame: a star fort, a pedestal, and 46.05 m of green copper. `fort` is the surveyed outline. */
export function liberty(m:Mason,fort:readonly (readonly [number,number])[]){
  const granite=0xb9a98d;m.use(0x958a77,stone,.2);m.prism(fort,-2,9.4);m.use(0x857b69,stone,.2);m.prism(fort.map(([x,z])=>[x*.965,z*.965]),9.4,9.9);
  m.use(0x7f8b58,plain);m.prism(fort.map(([x,z])=>[x*.94,z*.94]),9.6,10.05);
  m.use(granite,stone,.45);m.box(0,9.5,14,0,40,40,.76);m.box(0,14,17.4,0,29.3,29.3,.9);m.box(0,17.4,19.81,0,25.5,25.5,.95);
  m.box(0,19.81,26,0,19.2,19.2,.93);m.box(0,26,27.2,0,19.4,19.4);m.box(0,27.2,42.6,0,16,16,.9);m.box(0,42.6,44,0,17,17);m.box(0,44,46.2,0,15.2,15.2);m.box(0,46.2,46.94,0,14.2,14.2);
  for(let k=0;k<4;k++){const f=m.mark;m.use(0x4a443a,plain,.5);m.box(0,30,39.6,7.35,8.6,.5);m.use(granite,stone,.45);for(const x of [-3.2,-1.05,1.05,3.2])m.box(x,30,39.6,7.6,.8,.7);m.box(0,39.6,41,7.7,10.4,1);m.box(0,29,30,7.8,10.4,1.2);for(let i=0;i<10;i++){m.lathe(-7.2+1.6*i,9.35,[[.5,23.2],[.5,23.4],[.001,23.5]],10);}m.use(0x4a443a,plain,.3);m.box(0,20.2,23.4,9.5,2.2,.2);m.lay(f,0,0,0,k*Math.PI/2);}
  const c=paint(0x77a892),d=paint(0x568772),l=paint(0x8fbda6),o={paint:c,coat:COAT.stone},y=46.94;
  m.use(0x77a892,plain,.8);
  m.figure(g=>{
    // Robe and cloak: long folds, gathered at the waist, thrown over the left arm.
    const fold=(t:number,a:number)=>1+(1-t*.6)*(.06*Math.sin(a*8+2*Math.sin(t*2.6))+.035*Math.sin(a*15-t*7));
    g.turned([0,y,0],[[5.3,0],[5.2,1.2],[4.9,6],[4.65,12],[4.3,17],[3.9,20.4],[4.1,23.4],[3.7,26],[2.2,27.6],[1.4,28.4]],{paint:(t,a)=>d.clone().lerp(l,.5+.5*Math.sin(a*8+2*Math.sin(t*2.6))),coat:COAT.stone,sides:72,shape:(t,a)=>fold(t,a)*(1-.12*Math.abs(Math.cos(a))**2)});
    g.tube([[3.4,y+26.4,.2],[4.6,y+20,1.6],[4.4,y+12,2.4],[3.9,y+5,2.6]],[[0,1,1.4],[.4,1.5,2],[1,.7,1.1]],{paint:(t,a)=>d.clone().lerp(l,.5+.5*Math.sin(a*6+t*8)),coat:COAT.stone,sides:22,steps:18,shape:(t,a)=>1+.09*Math.sin(a*7+t*6)});
    g.tube([[-2.6,y+25.6,1.9],[0,y+22.5,3.7],[2.8,y+19,3.4],[4.2,y+16,2]],[[0,.8,1],[.5,1,.8],[1,.7,.9]],{paint:(t,a)=>d.clone().lerp(l,.5+.5*Math.sin(a*5)),coat:COAT.stone,sides:16,steps:14,shape:(t,a)=>1+.08*Math.sin(a*6+t*9)});
    // Head, 3.05 m wide, 5.26 m from chin to crown.
    g.tube([[0,y+27.6,0],[0,y+29.6,.2]],[[0,1.5],[1,1.2]],{...o,sides:18,steps:4});
    g.ball([0,y+31.4,.35],[1.5,2.4,1.7],{...o,sides:30,steps:22,shape:v=>1-.07*Math.exp(-((v.y-.1)**2)/.01-((Math.abs(v.x)-.36)**2)/.04)+.05*Math.exp(-((v.y+.7)**2)/.05)*Math.max(0,v.z)});
    g.tube([[0,y+32.2,1.95],[0,y+31.3,2.35],[0,y+31.05,2.1]],[[0,.13],[.7,.24],[1,.2]],{...o,sides:8,steps:6});g.ball([0,y+30.35,1.9],[.45,.16,.22],{paint:d,coat:COAT.stone,sides:10,steps:5});for(const s of [-1,1])g.ball([s*.56,y+31.75,1.75],[.33,.16,.14],{paint:d,coat:COAT.stone,sides:10,steps:5});
    g.ball([0,y+32,-.35],[1.85,2.1,1.7],{paint:d,coat:COAT.stone,sides:24,steps:14,shape:v=>v.z>.5?.8:1+.035*Math.sin(v.y*22)});g.ball([0,y+31,-1.9],[.7,.75,.6],{paint:d,coat:COAT.stone,sides:12,steps:8});
    // Diadem and its seven rays.
    g.tube(Array.from({length:9},(_,i):V=>{const a=(i/8-.5)*2.9;return [Math.sin(a)*1.9,y+33.1+Math.cos(a)*.35,.1+Math.cos(a)*1.65];}),[[0,.16,.45],[1,.16,.45]],{...o,sides:8,steps:16});
    for(let i=0;i<7;i++){const a=(i/6-.5)*2.6;g.spike([Math.sin(a)*1.7,y+33.6+Math.cos(a)*.2,.1+Math.cos(a)*.7],[Math.sin(a)*4.4,y+34.5+Math.cos(a)*2.3,.1+Math.cos(a)*1.3],.24,{paint:c,coat:COAT.stone,sides:7});}
    // The right arm, 12.8 m, lifts the torch.
    g.tube([[-2.7,y+26.2,0],[-4.1,y+29.4,.3],[-4.5,y+34,.6],[-4.6,y+38.2,.8]],[[0,1.75],[.35,1.35],[.8,.9],[1,.72]],{...o,sides:20,steps:16,shape:(t,a)=>1+(t<.45?.08*Math.sin(a*6+t*18):0)});
    g.ball([-4.6,y+38.8,.85],[.85,.95,.85],{...o,sides:14,steps:9});for(let i=0;i<4;i++)g.tube([[-5.3,y+38.3+i*.36,.5],[-4.9,y+38.35+i*.36,1.65],[-4.1,y+38.4+i*.36,1.6]],[[0,.2],[1,.16]],{...o,sides:7,steps:6});
    g.turned([-4.6,y+36.4,.85],[[.02,0],[.28,.4],[.36,3.8],[.7,4.4],[1.7,4.9],[1.85,5.3],[1.85,5.45],[.9,5.5],[.9,6.1],[1.05,6.3]],{...o,sides:22});
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;g.tube([[-4.6+Math.sin(a)*1.78,y+41.8,.85+Math.cos(a)*1.78],[-4.6+Math.sin(a)*1.78,y+42.6,.85+Math.cos(a)*1.78]],[[0,.05],[1,.05]],{...o,sides:5,steps:1});}
    // The left arm holds the tablet, 7.19 by 4.14 by 0.61 m.
    g.tube([[2.9,y+26,0],[4.5,y+22.6,.5],[4.2,y+20.6,2.4],[3.3,y+20.4,3.7]],[[0,1.6],[.45,1.35],[1,.7]],{...o,sides:18,steps:14,shape:(t,a)=>1+(t<.6?.07*Math.sin(a*6+t*16):0)});
    g.box([4.1,y+23.4,3],[2.07,3.6,.305],{paint:l,coat:COAT.stone,turn:[-.2,-.3,-.22]});for(let i=0;i<4;i++)g.tube([[2.9+i*.42,y+19.8,3.4],[3+i*.42,y+20.4,3.95],[3.1+i*.42,y+21.3,3.75]],[[0,.24],[1,.17]],{...o,sides:7,steps:5});
    for(const s of [-1,1])g.ball([s*1.8,y+.3,4.6],[1,.45,1.8],{...o,sides:12,steps:6});
  });
  m.use(0xe9b64a,metal,2.2);m.lathe(-4.6,.85,[[.95,y+42.6],[1.25,y+43.4],[.95,y+44.6],[.45,y+45.5],[.02,y+46.05]],m.fine?18:9);
}
