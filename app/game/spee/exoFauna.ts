import * as T from 'three';
import type {FloraUniforms} from './exoFlora';

/** Anatomy of the distant fauna. Every part fits in [-1, 1] on each axis and looks towards -z, so the
 * same scale draws the lit part and its heat. `shade` holds the hollow (x), then skin 0, bone 1 or crest -1 (y). */
type Ring=readonly [at:number,width:number,height:number,rise?:number];
type Shape=(at:number,angle:number)=>number;

const spline=(a:number,b:number,c:number,d:number,t:number)=>
  b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function at(rings:readonly Ring[],u:number){
  let i=0;while(i<rings.length-2&&u>rings[i+1][0])i++;
  const pick=(n:number)=>rings[Math.max(0,Math.min(rings.length-1,n))],a=pick(i),b=pick(i+1);
  const t=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0])));
  return [1,2,3].map(k=>spline(pick(i-1)[k]??0,a[k]??0,b[k]??0,pick(i+2)[k]??0,t));
}
class Clay{
  private readonly p:number[]=[];private readonly s:number[]=[];private readonly index:number[]=[];
  /** Smooth body lofted through a few sections, forward along -z or upward along y. */
  loft(rings:readonly Ring[],{steps=22,sides=18,shape=(()=>1) as Shape,hollow=(()=>1) as Shape,upright=false,bone=0}={}){
    const first=this.p.length/3,from=rings[0][0],to=rings[rings.length-1][0];
    for(let i=0;i<=steps;i++){
      const u=from+(to-from)*i/steps,[w,h,rise]=at(rings,u);
      for(let j=0;j<sides;j++){
        const a=2*Math.PI*j/sides,k=shape(u,a),x=Math.sin(a)*Math.max(0,w)*k,y=Math.cos(a)*Math.max(0,h)*k;
        if(upright)this.p.push(x,u,rise-y);else this.p.push(x,rise+y,-u);
        this.s.push(hollow(u,a),bone);
      }
      if(i)for(let j=0;j<sides;j++){
        const n=(j+1)%sides,a=first+(i-1)*sides+j,b=first+(i-1)*sides+n,c=a+sides,d=b+sides;
        if(upright)this.index.push(a,c,b,b,c,d);else this.index.push(a,b,c,b,d,c);
      }
    }
    return this;
  }
  /** Tooth, claw or spine: a bent cone from a root to a tip. */
  spike(root:readonly number[],tip:readonly number[],r:number,bone=1){
    const first=this.p.length/3,a=new T.Vector3(...root as [number,number,number]),b=new T.Vector3(...tip as [number,number,number]);
    const axis=b.clone().sub(a),x=new T.Vector3(axis.y,-axis.x,.01).cross(axis).normalize(),y=new T.Vector3().crossVectors(axis,x).normalize();
    for(let j=0;j<5;j++){
      const v=a.clone().addScaledVector(x,Math.cos(j*1.2566)*r).addScaledVector(y,Math.sin(j*1.2566)*r);
      this.p.push(v.x,v.y,v.z);this.s.push(.6,bone);
    }
    this.p.push(b.x,b.y,b.z);this.s.push(1,bone);
    for(let j=0;j<5;j++)this.index.push(first+j,first+(j+1)%5,first+5);
    return this;
  }
  done(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(this.s,2));
    g.setIndex(this.index);g.computeVertexNormals();
    return g;
  }
}
const bump=(x:number,c:number,w:number)=>Math.exp(-((x-c)**2)/(w*w));
/** 1 on the back, 0 under the belly. */
const back=(a:number)=>.5+.5*Math.cos(a);
const flank=(a:number)=>Math.abs(Math.sin(a));

/** Lean hunter: narrow waist, deep chest, shoulder blades and a line of ribs. */
export const hunterTorso=()=>new Clay().loft([
  [-1,.02,.02,.1],[-.9,.34,.36,.12],[-.62,.72,.66,.08],[-.3,.6,.55,.04],[0,.66,.68,-.02],[.38,.84,.88,-.08],[.68,.76,.8,.02],[.9,.46,.5,.12],[1,.02,.02,.16]],{
  steps:34,sides:24,
  shape:(u,a)=>1+.16*bump(u,.5,.2)*flank(a)*back(a)+.15*bump(u,-.6,.2)*flank(a)+.1*Math.max(0,Math.cos(a))**14-.022*Math.sin(u*46)*bump(u,.12,.24)*flank(a)**3,
  hollow:(u,a)=>(.58+.42*back(a))*(1-.2*bump(u,-.22,.16)*flank(a)),
}).done();
/** Heavy grazer: a barrel under a fat hump. */
export const grazerTorso=()=>new Clay().loft([
  [-1,.02,.02,.05],[-.88,.5,.48,.02],[-.5,.86,.8,-.04],[-.05,.98,.88,-.1],[.36,.9,.9,.02],[.66,.7,.82,.16],[.9,.42,.5,.2],[1,.02,.02,.2]],{
  steps:30,sides:24,
  shape:(u,a)=>1+.2*bump(u,.42,.3)*back(a)**4+.08*bump(u,-.55,.24)*flank(a)-.05*bump(u,0,.5)*Math.max(0,-Math.cos(a))**6,
  hollow:(_,a)=>.55+.45*back(a),
}).done();
export const neckGeometry=()=>new Clay().loft([[-1,1,.95,.1],[-.5,.86,.84,.04],[.1,.68,.7,-.06],[.6,.64,.68,-.04],[1,.6,.62,.06]],
  {upright:true,steps:12,sides:16,shape:(u,a)=>1+.1*Math.max(0,Math.cos(a+Math.PI))**6+.02*Math.sin(u*30),hollow:(u)=>.8+.2*bump(u,.2,.6)}).done();

/** Long skull, heavy brow, eyes set forward. The jaw is a part of its own and opens. */
export function hunterHead(){
  const c=new Clay().loft([[-1,.3,.34,.1],[-.72,.78,.72,.12],[-.34,.96,.86,.1],[-.02,.8,.7,.04],[.34,.52,.46,-.08],[.72,.44,.36,-.14],[.94,.34,.24,-.18],[1,.02,.02,-.2]],{
    steps:26,sides:20,
    shape:(u,a)=>1+.16*bump(u,-.1,.12)*bump(Math.abs(Math.sin(a)),.75,.25)*back(a)*2-.24*bump(u,.12,.1)*bump(Math.abs(Math.sin(a)),.85,.22)*back(a)*2,
    hollow:(u,a)=>(.62+.38*back(a))*(1-.5*bump(u,.12,.11)*flank(a)**3*back(a)*1.6),
  });
  for(let i=0;i<6;i++)for(const s of [-1,1]){const u=.36+i*.105,w=.4-.03*i;c.spike([s*w,-.36,-u],[s*w*.92,-.36-(i===4?.42:.2+.06*(i%2)),-u-.03],.045);}
  return c.done();
}
export function hunterJaw(){
  const c=new Clay().loft([[-1,.6,.5,.2],[-.4,.66,.42,0],[.3,.5,.3,-.05],[.85,.34,.26,.02],[1,.02,.02,.1]],{steps:14,sides:14,hollow:(_,a)=>.5+.3*back(a)});
  for(let i=0;i<5;i++)for(const s of [-1,1]){const u=.05+i*.19,w=.44-.04*i;c.spike([s*w,.2,-u],[s*w*.95,.62+(i===4?.35:.1*(i%2)),-u-.02],.05);}
  return c.done();
}
/** Broad muzzle for cropping, eyes on the sides, two short horns turned back. */
export function grazerHead(){
  const c=new Clay().loft([[-1,.34,.4,.12],[-.66,.76,.8,.12],[-.24,.8,.84,.06],[.2,.62,.66,-.08],[.6,.6,.56,-.2],[.88,.54,.46,-.24],[1,.04,.04,-.24]],{
    steps:22,sides:18,
    shape:(u,a)=>1-.16*bump(u,-.05,.12)*bump(Math.abs(Math.sin(a)),.95,.2)+.1*bump(u,.72,.16)*flank(a)-.12*bump(u,.94,.05)*back(a),
    hollow:(u,a)=>(.6+.4*back(a))*(1-.4*bump(u,-.05,.12)*flank(a)**4)*(1-.35*bump(u,.95,.06)),
  });
  for(const s of [-1,1]){c.spike([s*.5,.62,.5],[s*.98,.96,.94],.13,.75);}
  return c.done();
}
/** Upper limb: a mass of muscle at the top, a narrow joint below. */
export const thighGeometry=()=>new Clay().loft([[-1,.4,.44,0],[-.62,.5,.52,0],[0,.8,.86,.06],[.5,1,1,.1],[.86,.8,.84,0],[1,.3,.3,0]],
  {upright:true,steps:12,sides:14,hollow:u=>.72+.28*bump(u,.2,.7)}).done();
export const shankGeometry=()=>new Clay().loft([[-1,.52,.56,0],[-.7,.46,.5,0],[-.1,.6,.72,.08],[.5,.88,.98,.14],[.86,.8,.8,.02],[1,.5,.5,0]],
  {upright:true,steps:12,sides:12,hollow:u=>.62+.3*bump(u,.4,.8)}).done();
export function footGeometry(){
  const c=new Clay().loft([[-1,.02,.02,0],[-.7,.5,.8,.1],[-.2,.72,.86,.1],[.3,.8,.5,-.25],[.6,.5,.24,-.5],[.7,.02,.02,-.6]],{steps:12,sides:12,hollow:(_,a)=>.5+.35*back(a)});
  for(const s of [-1,0,1])c.spike([s*.5,-.45,-.5+.12*Math.abs(s)],[s*.68,-.95,-1+.16*Math.abs(s)],.2,.85);
  return c.done();
}
/** From the hips (towards -z) to a fine tip that droops, then lifts. */
export const tailGeometry=()=>new Clay().loft([[-1,.03,.03,.3],[-.7,.2,.22,-.1],[-.2,.42,.46,-.34],[.3,.7,.74,-.2],[.8,1,1,.1],[1,.5,.5,.2]],
  {steps:20,sides:12,shape:(u,a)=>1+.16*Math.max(0,Math.cos(a))**10*(1+.5*Math.sin(u*34)),hollow:(_,a)=>.6+.4*back(a)}).done();
/** Plate or horn standing on the back. It leans towards +z. */
export const crestGeometry=()=>new Clay().loft([[-1,1,.9,-.2],[-.4,.7,.74,-.1],[.2,.42,.5,.16],[.7,.2,.24,.5],[1,.01,.01,.8]],
  {upright:true,steps:12,sides:10,hollow:u=>.55+.45*(u*.5+.5),bone:-1}).done();

/** Living skin: scales near the eye, coat pattern from the body itself, pale belly, sheen when wet. */
export function hideMaterial(uniforms:FloraUniforms){
  const m=new T.MeshLambertMaterial();
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='attribute vec2 shade;varying vec2 vShade;varying vec3 hide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vShade=shade;
      // Metres on the body: the skin follows the limb, whatever its size.
      hide=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`);
    shader.fragmentShader=`varying vec2 vShade;varying vec3 hide;uniform sampler2D grainMap;uniform float wet;
      float hideHeight,hideGloss;
      float hideNoise(vec3 p){
        vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        vec2 a=mod(i.xy+vec2(37.,17.)*i.z,256.),b=a+vec2(37.,17.);
        return mix(textureLod(grainMap,(a+u.xy+.5)/256.,0.).r,textureLod(grainMap,(b+u.xy+.5)/256.,0.).r,u.z);
      }
      // Distance to the nearest scale border, on the plane the surface faces.
      float hideScale(vec2 p,float blur){
        p.x+=.5*mod(floor(p.y),2.);
        vec2 c=fract(p)-.5;
        return mix(1.-smoothstep(.26,.66,length(c*vec2(1.,1.12))),.55,smoothstep(.25,.8,blur));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float hideFar=length(vViewPosition),hideNear=1.-smoothstep(5.,17.,hideFar);
      vec3 hideFace=abs(normalize(cross(dFdx(hide),dFdy(hide))));
      vec2 hidePlane=hideFace.x>max(hideFace.y,hideFace.z)?hide.zy:hideFace.y>hideFace.z?hide.xz:hide.xy;
      float hideWide=hideNoise(hide*3.+7.),hideMid=hideNoise(hide*11.),hideFine=.5,hideCell=.55;
      // Rows are bent by the skin under them: no two plates share a line.
      vec2 hideAt=hidePlane*30.+1.7*vec2(hideMid,hideWide);
      float hideBlur=length(fwidth(hideAt));
      if(hideNear>0.){
        hideFine=hideNoise(hide*46.);
        hideCell=mix(.55,hideScale(hideAt+.5*hideFine,hideBlur),hideNear);
      }
      vec3 coat=diffuseColor.rgb;
      // Bands broken by noise across the back, a pale throat and belly.
      float band=smoothstep(.42,.6,.5+.5*sin(hide.z*8.5+hideWide*5.))*smoothstep(.62,.95,vShade.x);
      coat*=mix(1.12,.5,band*.75);
      coat=mix(coat,vec3(dot(coat,vec3(.33)))*vec3(1.4,1.28,1.1)+.03,.5*(1.-smoothstep(.55,.8,vShade.x)));
      coat*=(.62+.42*hideMid+.3*hideFine*hideNear)*(.8+.26*hideCell)*(.62+.38*vShade.x);
      vec3 horn=vec3(.52,.44,.31)*(.55+.5*hideMid)*(.5+.5*vShade.x);
      // A crest keeps its own colour, with fibres instead of scales.
      if(vShade.y<0.)coat=diffuseColor.rgb*(.45+.7*hideNoise(hide*vec3(60.,9.,60.)))*(.4+.75*vShade.x);
      diffuseColor.rgb=mix(coat,horn,max(0.,vShade.y))*(1.-.3*wet);
      hideHeight=(.0024*hideCell*step(abs(vShade.y),.1)+.009*hideMid)*hideNear;
      hideGloss=.05+.06*hideCell*hideNear+.3*wet+.18*abs(vShade.y);`)
    .replace('#include <normal_fragment_maps>',`{
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
      float det=dot(sx,r1);
      normal=normalize(abs(det)*normal-sign(det)*(dFdx(hideHeight)*r1+dFdy(hideHeight)*r2));
    }`)
    .replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
      {
        vec3 toEye=normalize(vViewPosition),between=normalize(toEye+directionalLights[0].direction);
        float rim=pow(1.-max(0.,dot(normal,toEye)),4.);
        outgoingLight+=directionalLights[0].color*exoSunShade*hideGloss*(pow(max(0.,dot(normal,between)),26.)+.12*rim);
      }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'exo-hide';
  return m;
}

const straight=new T.Vector3(0,1,0),axis=new T.Vector3(),spin=new T.Quaternion();
/** Places a part of length 2 between two joints. */
export function bone(o:T.Object3D,a:T.Vector3,b:T.Vector3,width:number,yaw=0){
  axis.subVectors(a,b);
  const length=axis.length();
  o.position.addVectors(a,b).multiplyScalar(.5);o.scale.set(width,length*.5,width);
  // Only the swing comes from the joints: the twist stays with the body.
  o.quaternion.setFromUnitVectors(straight,axis.multiplyScalar(1/Math.max(1e-6,length)).applyAxisAngle(straight,-yaw)).premultiply(spin.setFromAxisAngle(straight,yaw));
}
const mid=new T.Vector3(),line=new T.Vector3(),out=new T.Vector3();
/** Knee between a hip and a foot for two equal bones, bent towards `side`. */
export function knee(hip:T.Vector3,foot:T.Vector3,reach:number,side:T.Vector3,target:T.Vector3){
  line.subVectors(foot,hip);mid.addVectors(hip,foot).multiplyScalar(.5);
  const half=line.length()*.5,rise=Math.sqrt(Math.max(0,reach*reach-half*half));
  line.normalize();
  out.copy(side).addScaledVector(line,-side.dot(line)).normalize();
  return target.copy(mid).addScaledVector(out,rise);
}
