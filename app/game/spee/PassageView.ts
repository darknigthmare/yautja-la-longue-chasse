import * as T from 'three';
import {groundECEF} from './earthDatum.ts';
import {tangent,type Chart} from './planetGrid.ts';
import {linkAt} from './tunnelSurvey.ts';
import {passageLevel,type Crossing,type Underground} from './planetPassage.ts';

type Section=[number,number];

/** One continuous strip of precast rings in double precision, expressed in
 * the tangent frame of the entry. Only the local transform changes on foot. */
export function lining(c:Crossing){
  const {path,start,end}=c;
  const walk=path.kind==='walk',rail=!walk&&path.kind!=='road';
  const w=path.width/2,h=walk?3.22:rail?5.65:5.15,r=Math.min(w*.63,h*.26);
  const section:Section[]=[[-w,0],[w,0],[w,h-r]];
  for(let i=1;i<=5;i++){
    const t=i*Math.PI/10;
    section.push([w-r+r*Math.cos(t),h-r+r*Math.sin(t)]);
  }
  section.push([r-w,h]);
  for(let i=1;i<=5;i++){
    const t=i*Math.PI/10;
    section.push([r-w-r*Math.sin(t),h-r+r*Math.cos(t)]);
  }
  // The curb, the rail head and the conduit stand proud of the wall.
  const surfaces:{a:Section;b:Section;face:number}[]=[];
  const span=(a:Section,b:Section,face:number)=>surfaces.push({a,b,face});
  for(let i=0;i<section.length;i++)span(section[i],section[(i+1)%section.length],i===0?0:1);
  function strip(a:number,b:number,y:number,high:number,face:number){
    span([a,y],[a,y+high],face);
    span([a,y+high],[b,y+high],face+.1);
    span([b,y+high],[b,y],face);
    if(y>0)span([a,y],[b,y],face);
  }
  for(const sign of [-1,1]){
    if(rail)strip(sign*.7175,sign*.7975,.015,.15,4);
    if(!walk)strip(sign*(w-.43),sign*w,-.03,.185,3);
    strip(sign*(w-.10),sign*w,h*.69,.085,5);
    strip(sign*(w-.08),sign*w,h*.65,.056,5);
    const x=sign*(w-r*.76);
    strip(x-.105,x+.105,h-.24,.215,2);
  }
  const pos:number[]=[],local:number[]=[],faces:number[]=[],index:number[]=[];
  const base=tangent(start.lat,start.lon);
  let rows=0;
  function ring(d:number){
    const p=linkAt(path,d);
    let angle=p.heading;
    const node=path.points[p.index];
    let stretch=1;
    if(p.index>0&&Math.abs(d-node.distance)<.00001){
      const last=path.points[p.index-1].heading;
      const half=Math.atan2(Math.sin(last-angle),Math.cos(last-angle))*.5;
      angle+=half;stretch=Math.min(1.35,1/Math.cos(half));
    }
    const altitude=passageLevel(c,d);
    const m=tangent(p.lat,p.lon).matrix.premultiply(base.inverse);
    const put=([x,y]:Section,face:number)=>{
      const v=new T.Vector3(x*Math.cos(angle)*stretch,y+altitude,x*Math.sin(angle)*stretch).applyMatrix4(m);
      pos.push(v.x,v.y,v.z);local.push(x,y,d);faces.push(face);
    };
    for(const {a,b,face} of surfaces){
      const next=faces.length,prev=next-surfaces.length*2;
      if(rows)index.push(prev,prev+1,next,next,next+1,prev+1);
      put(a,face);put(b,face);
    }
    rows++;
  }
  // Sampling the parabola keeps a short cut-and-cover trench from
  // cutting across a walker's feet. Keep an upper bound on ring count.
  const step=Math.max(2,Math.min(16,path.length/14),path.length/512);
  let last=start.d-.12;ring(last);
  for(const endPoint of [...path.points.slice(1,-1).map(p=>p.distance),end.d+.12]){
    const n=Math.max(1,Math.ceil((endPoint-last)/step));
    for(let i=1;i<=n;i++)ring(last+(endPoint-last)*i/n);
    last=endPoint;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('way',new T.Float32BufferAttribute(local,3));
  geometry.setAttribute('faceKind',new T.Float32BufferAttribute(faces,1));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return {geometry,base,w,h,rail,walk};
}

const vertexShader=`
  attribute vec3 way;
  attribute float faceKind;
  varying vec3 vWay;
  varying float vFace,vRange;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vWay=way; vFace=faceKind; vRange=length(p.xyz);
    gl_Position=projectionMatrix*p;
  }
`;

const fragmentShader=`
  varying vec3 vWay;
  varying float vFace,vRange;
  uniform float halfSpan,ceiling,metres,sun;
  uniform bool walk,rail,thermal;
  float noise2(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float line(float d,float halfWidth){
    float aa=max(.0005,fwidth(d)*.5);
    return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
  }
  float tile(float d,float pitch,float halfWidth){
    return line(abs(fract(d/pitch+.5)-.5)*pitch,halfWidth);
  }
  void main(){
    float x=abs(vWay.x),y=vWay.y,d=vWay.z;
    float wall=halfSpan-x,lip=ceiling-y;
    float mouth=max(0.,min(d,metres-d));
    float period=walk?7.:14.;
    float bulb=period*abs(fract((d-2.)/period+.5)-.5);
    float stripX=wall-min(halfSpan*.63,ceiling*.26)*.76;
    float scatter=1./(1.+bulb*bulb*.19+stripX*stripX*.44+lip*lip*.14);
    float day=exp(-mouth*.12)*sun;
    float seal=tile(d,3.2,.017);
    vec3 paint=vec3(.25,.26,.25),emission=vec3(0.);
    vec2 grid=vec2(d,y);
    vec3 lamp=rail?vec3(.93,.65,.36):walk?vec3(.69,.87,1.):vec3(1.,.80,.53);
    if(vFace<.5){
      grid=vec2(d,x);
      if(rail){
        float wood=tile(d,.6,.112)*step(x,1.3);
        paint=mix(vec3(.115,.096,.081),vec3(.181,.153,.127),wood);
        paint*=1.-.6*line(x-.76,.114);
      }else if(walk){
        paint=vec3(.21,.24,.25)*(1.-.64*max(tile(d,.55,.009),tile(x,.55,.009)));
        paint=mix(paint,vec3(.95,.75,.32),line(wall-.44,.135)*(.8+.2*sin(d*60.)));
      }else{
        paint=vec3(.091,.099,.111);
        float edge=line(wall-.71,.066);
        float lanes=halfSpan>=3.3?tile(x,3.36,.063)*tile(d,6.,1.66)*smoothstep(.85,1.1,wall):0.;
        paint=mix(paint,vec3(.88,.85,.77),max(edge,lanes));
        paint+=vec3(.23,.223,.207)*scatter*max(.0,1.-abs(stripX));
      }
      paint*=.52+.48*smoothstep(.04,.67,wall);
    }else if(vFace<1.5){
      if(lip<.1)grid=vec2(d,x);
      float joint=max(tile(y,.34,.005),tile(d+mod(floor(y/.34),2.)*.43,.86,.006));
      paint=mix(vec3(.20,.202,.193),vec3(.53,.57,.53),1.-smoothstep(.54,.65,y/ceiling));
      paint*=1.-.34*joint-.46*seal;
      paint=mix(paint,vec3(.021,.107,.116),line(y-1.10,.137));
      paint=mix(paint,vec3(.71,.48,.13),line(y-.88,.036));
      float plate=tile(d,21.,.55)*line(y-1.84,.245);
      paint=mix(paint,vec3(.025,.35,.21),plate);
      float arrowDir=sign(d-metres*.5);
      float arrow=(fract(d/21.+.5)-.5)*21.*arrowDir;
      emission+=vec3(.49,1.,.66)*plate*max(line(y-1.84,.028)*line(arrow,.31),line(arrow-.29+abs(y-1.84),.038)*line(y-1.84,.159));
      emission+=tile(d,5.,.077)*line(y-.52,.044)*vec3(1.,.64,.15);
    }else if(vFace<2.5){
      paint=vec3(.057,.062,.059);
      float lit=line(bulb,.79)*line(stripX,.088)*step(.235,lip);
      emission+=lamp*lit*3.2;
    }else if(vFace<3.5){
      paint=mix(vec3(.24,.238,.222),vec3(.59,.51,.22),step(.5,fract(d*.56)));
      paint*=1.-.5*tile(d,1.86,.015);
    }else if(vFace<4.5){
      paint=vFace>4.05?vec3(.72,.74,.73):vec3(.14,.099,.074);
    }else{
      paint=mix(vec3(.06,.085,.097),vec3(.40,.39,.33),tile(d,2.4,.046));
    }
    paint*=1.+.21*(noise2(floor(grid*32.))-.5)*(1.-smoothstep(3.,21.,vRange))
      +.072*(noise2(floor(grid*4.))-.5);
    vec3 light=vec3(.068,.086,.102)+lamp*(.128+1.42*scatter)+vec3(.91,.97,1.)*day*1.12;
    vec3 color=paint*light+emission;
    float glow=1./(1.+stripX*stripX*8.+lip*lip*8.+max(0.,bulb-.85)*max(0.,bulb-.85)*4.);
    color+=lamp*.16*glow;
    color=mix(color,vec3(.033,.046,.053),smoothstep(29.,184.,vRange)*.84);
    if(thermal){
      float heat=dot(color,vec3(.2126,.7152,.0722));
      color=mix(vec3(.018,.04,.16),vec3(.07,.55,.78),smoothstep(.02,.48,heat))
        +vec3(.98,.57,.12)*smoothstep(.6,2.,heat);
    }
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Draw the world beyond the exit first, then the open-ended tube with
 * its own depth buffer. The surface never hides the inside of a passage. */
export class PassageView {
  private readonly scene=new T.Scene();
  private readonly material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{
    halfSpan:{value:1},ceiling:{value:1},metres:{value:1},sun:{value:1},walk:{value:false},rail:{value:false},thermal:{value:false},
  }});
  private mesh?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  private base?:Chart;
  private crossing?:Crossing;
  private plane=new T.Plane();

  prepare(u:Underground,here:Chart,camera:T.PerspectiveCamera,sun:number,thermal:boolean){
    const c=u.crossing;
    const uniforms=this.material.uniforms;
    if(c!==this.crossing){
      this.clear();
      const {geometry,base,w,h,rail,walk}=lining(c);
      this.base=base;this.crossing=c;
      this.mesh=new T.Mesh(geometry,this.material);
      this.mesh.name='Galerie · '+c.path.kind;
      this.mesh.matrixAutoUpdate=false;
      this.scene.add(this.mesh);
      uniforms.halfSpan.value=w;uniforms.ceiling.value=h;
      uniforms.metres.value=c.path.length;
      uniforms.rail.value=rail;uniforms.walk.value=walk;
    }
    this.mesh!.matrix.multiplyMatrices(here.inverse,this.base!.matrix);
    this.mesh!.matrixWorldNeedsUpdate=true;
    uniforms.sun.value=sun;uniforms.thermal.value=thermal;
    const heading=linkAt(c.path,u.distance).heading;
    const back=Math.cos(-camera.rotation.y-heading)<0;
    const exit=back?c.start:c.end;
    const point=linkAt(c.path,exit.d);
    const {x,y,z}=groundECEF({...point,altitude:exit.altitude});
    const origin=new T.Vector3(x,y,z).applyMatrix4(here.inverse);
    const normal=new T.Vector3(Math.sin(point.heading),0,-Math.cos(point.heading)).multiplyScalar(back?-1:1);
    this.plane.setFromNormalAndCoplanarPoint(normal,origin);
    return Math.abs(exit.d-u.distance)<168?this.plane:undefined;
  }
  draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,exterior:boolean){
    const clear=renderer.autoClear;
    const color=new T.Color(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(color);
    try{
      renderer.autoClear=false;
      if(!exterior){
        renderer.setClearColor(0x26373e,1);
        renderer.clear();
      }else renderer.clearDepth();
      renderer.render(this.scene,camera);
    }finally{
      renderer.autoClear=clear;
      renderer.setClearColor(color,alpha);
    }
  }
  clear(){
    if(!this.mesh)return;
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh=undefined;this.crossing=undefined;this.base=undefined;
  }
  dispose(){this.clear();this.material.dispose();}
}
