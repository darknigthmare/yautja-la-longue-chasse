import * as T from 'three';
import {TURF_GLSL} from './exoSoil';

/** World anchor, soil state and wind of the frame, shared by reference with grass, leaves and stones. */
export type FloraUniforms=Record<string,T.IUniform>;
const golden=2.399963;
const hash=(n:number)=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);};

function mesh(positions:number[],normals:number[],shade:number[],index:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('shade',new T.Float32BufferAttribute(shade,2));
  g.setIndex(index);
  return g;
}
/** Crown of folded leaves on a unit ball. Normals point outwards, so the crown is lit as one volume. */
export function crownGeometry(leaves=92,scale=1){
  const p:number[]=[],n:number[]=[],s:number[]=[],index:number[]=[];
  const out=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),at=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<leaves;i++){
    const y=1-1.72*(i+.5)/leaves,r=Math.sqrt(1-y*y),a=i*golden;
    out.set(r*Math.cos(a),y,r*Math.sin(a));
    const reach=.68+.34*hash(i),size=(.22+.15*hash(i+.4))*scale;
    along.set(hash(i+.1)-.5,-.35-.5*hash(i+.2),hash(i+.3)-.5).addScaledVector(out,.75).normalize();
    side.crossVectors(along,out).normalize();
    at.copy(out).multiplyScalar(reach-size*.4);
    const base=p.length/3,light=.62+.38*(reach-.68)/.34;
    // Root, two edges lifted into a fold, tip.
    for(const [u,w,h,t] of [[-.2,0,0,0],[.75,-.52,.13,.55],[.75,.52,.13,.55],[1.75,0,-.12,1]]){
      v.copy(at).addScaledVector(along,u*size).addScaledVector(side,w*size).addScaledVector(out,h*size);
      p.push(v.x,v.y,v.z);n.push(out.x,out.y,out.z);s.push(light*(.7+.3*t)*(.72+.28*y),t);
    }
    index.push(base,base+1,base+3,base,base+3,base+2);
  }
  return mesh(p,n,s,index);
}
/** One arched frond from y=-1 to 1, folded along its rib and bowed towards +z. */
export function frondGeometry(){
  const p:number[]=[],n:number[]=[],s:number[]=[],index:number[]=[],rows=5;
  for(let i=0;i<=rows;i++){
    const t=i/rows,w=Math.sin(Math.PI*Math.min(1,.12+.88*t))*(1-.35*t),y=-1+2*t,z=1.5*t*t-.4;
    for(const side of [-1,0,1]){
      p.push(side*w,y,z+(side?.35*w:0));n.push(side*.45,.55,.7);s.push(.55+.45*t,t);
    }
    if(i)for(let j=0;j<2;j++){const a=3*(i-1)+j,b=a+1,c=a+3,d=a+4;index.push(a,b,d,a,d,c);}
  }
  const g=mesh(p,n,s,index);g.normalizeNormals();
  return g;
}
function shaded(g:T.BufferGeometry){
  const p=g.getAttribute('position'),s=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++)s[2*i]=1;
  g.setAttribute('shade',new T.BufferAttribute(s,2));
  return g;
}
/** Broken boulder: a ball cut by a few planes, then roughened. */
export function boulderGeometry(){
  const g=new T.IcosahedronGeometry(1,4),p=g.getAttribute('position'),v=new T.Vector3();
  const cuts=Array.from({length:9},(_,i)=>{const y=1-2*(i+.5)/9,r=Math.sqrt(1-y*y);
    return {n:new T.Vector3(r*Math.cos(i*golden),y,r*Math.sin(i*golden)),d:.7+.2*hash(i+7)};});
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    for(const c of cuts){const over=v.dot(c.n)-c.d;if(over>0)v.addScaledVector(c.n,-over*.92);}
    v.multiplyScalar(1+.035*Math.sin(v.x*9+v.y*5)*Math.cos(v.z*8-v.y*6));
    p.setXYZ(i,v.x,v.y,v.z);
  }
  // Weld the corners: a boulder is worn, its light must run over the edges.
  const sums=new Map<string,T.Vector3>(),key=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>n.toFixed(4)).join();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normals=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
    const face=b.cross(c).clone();
    for(let j=i;j<i+3;j++){const k=key(j),sum=sums.get(k);if(sum)sum.add(face);else sums.set(k,face.clone());}
  }
  for(let i=0;i<p.count;i++)sums.get(key(i))!.clone().normalize().toArray(normals,i*3);
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  return shaded(g);
}
/** Trunk with spreading roots and a slight bend, from y=-.5 to .5 like a plain cylinder. */
export function trunkGeometry(){
  const g=new T.CylinderGeometry(.6,1,1,9,6),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=y+.5,a=Math.atan2(z,x);
    const flare=1+1.1*Math.max(0,1-t*5)**2*(1+.5*Math.cos(a*5))+.07*Math.cos(a*7+t*9);
    p.setXYZ(i,x*flare+.7*Math.sin(t*3.1),y,z*flare+.45*Math.sin(t*5.2));
  }
  g.computeVertexNormals();
  return shaded(g);
}
/** Succulent column: eight ribs and a rounded head, from y=-.5 to .5. */
export function columnGeometry(){
  const profile=[[.72,-.5],[.95,-.3],[1,0],[.96,.25],[.8,.4],[.48,.48],[.02,.5]].map(([x,y])=>new T.Vector2(x,y));
  const g=new T.LatheGeometry(profile,32),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){const r=1+.17*Math.cos(8*Math.atan2(p.getZ(i),p.getX(i)));p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r);}
  g.computeVertexNormals();
  return shaded(g);
}
/** Mushroom cap: a domed top, a rolled rim and a hollow underside. */
export function capGeometry(){
  const profile=[[.06,-.28],[.5,-.36],[.86,-.52],[.99,-.5],[1,-.32],[.9,.08],[.68,.55],[.38,.87],[0,1]].map(([x,y])=>new T.Vector2(x,y));
  const g=new T.LatheGeometry(profile,18),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=1+.05*Math.sin(a*3)+.03*Math.sin(a*7+1);p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r);}
  g.normalizeNormals();
  return shaded(g);
}

const anchor=`
uniform vec3 exoOrigin;uniform mat3 exoBasis;uniform sampler2D grainMap;
varying vec3 rock;varying vec2 vShade;
`;
/** Leaves tremble in the wind and glow against the light; bark and stone get grain, moss and snow. */
export function floraMaterial(kind:'leaf'|'solid',uniforms:FloraUniforms){
  const leaf=kind==='leaf',m=new T.MeshLambertMaterial({side:leaf?T.DoubleSide:T.FrontSide});
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=anchor+'attribute vec2 shade;uniform float exoClock,exoGust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vShade=shade;
      rock=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      ${leaf?`float beat=exoClock*(2.1+exoGust*.16)+rock.x*1.3+rock.z*1.7+position.x*3.;
      transformed+=vec3(sin(beat),.5*sin(beat*1.31),cos(beat*.83))*shade.y*min(.13,.018+exoGust*.007);`:''}
      rock=exoOrigin+exoBasis*rock;`);
    shader.fragmentShader=anchor+TURF_GLSL+`
      uniform vec3 turf,looseTint;uniform float turfAmount,wet,loose;
      float floraHeight;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float floraNear=1.-smoothstep(10.,45.,length(vViewPosition));
      vec3 floraUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      ${leaf?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.05,1.,.62),.24)*vShade.x*(.72+.5*exoSmooth(grainMap,rock*1.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,looseTint,.55*loose*smoothstep(.2,.8,dot(normalize(vNormal),floraUp)));`:`
      float floraWide=exoSmooth(grainMap,rock*2.),floraFine=mix(.5,exoSmooth(grainMap,rock*vec3(16.,8.,16.)),floraNear);
      float floraCrack=mix(1.,smoothstep(.0,.13,abs(exoSmooth(grainMap,rock*vec3(4.,2.,4.)+9.)-.5)),floraNear*.55);
      diffuseColor.rgb*=(.5+.5*floraWide+.45*floraFine)*(.45+.55*floraCrack);
      float floraTop=smoothstep(.35,.85,dot(normalize(vNormal),floraUp)+.5*(floraWide-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,turf*(.4+.6*floraFine),.7*floraTop*turfAmount*step(.2,turfAmount));
      diffuseColor.rgb=mix(diffuseColor.rgb,looseTint*(.85+.2*floraFine),floraTop*loose);
      floraHeight=(.05*floraWide+.018*floraFine+.05*floraCrack)*floraNear;`}
      diffuseColor.rgb*=1.-.35*wet;`)
    .replace('#include <normal_fragment_maps>',leaf?'normal=normalize(vNormal);':`
      {
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(floraHeight)*r1+dFdy(floraHeight)*r2));
      }`)
    .replace('#include <opaque_fragment>',leaf?`
      // Light through the blade when the sun stands behind it.
      outgoingLight*=1.+.75*vShade.y*pow(max(0.,dot(normalize(exoFrom),exoKey)),3.)*exoSunShade;
      #include <opaque_fragment>`:'#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>'exo-flora-'+kind;
  return m;
}
