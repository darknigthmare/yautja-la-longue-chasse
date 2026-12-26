import * as T from 'three';

export type FlightMotion={
  /** Metres per second, relative to the same reference as the speedometer. */
  velocity:{x:number;y:number;z:number};
  /** Optional rotation from the camera's scene to the velocity's frame. */
  basis?:T.Quaternion;
  brake?:boolean;
  cockpit?:boolean;
  reduced?:boolean;
};

/** Optical speed is compressed, but the direction and perspective are exact.
 * Keep enough parallax to read a slow drift without blurring the distant sky. */
export function opticalRate(speed:number){
  // Subtraction of two heliocentric velocities leaves tiny residuals at rest.
  if(!Number.isFinite(speed)||speed<1e-5)return 0;
  return Math.min(1.2,.021+.049*Math.log1p(speed));
}

/** Seed a volume, not a screen overlay. The camera moves through a repeating
 * cube of side two. The spherical fade makes wrapping invisible on every axis. */
const driftVertex=`
  attribute vec4 phase;
  uniform mat4 toEye;
  uniform vec3 travel,velocity;
  uniform float power,surge,aspect,pulse,jump;
  varying vec2 uvLine;
  varying vec4 color;
  void main(){
    vec3 local=mod(phase.xyz*2.-travel+1.,2.)-1.;
    vec3 point=mat3(toEye)*local;
    float depth=-point.z;
    float range=length(local);
    if(depth<.068 || range>=1.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vec2 ray=point.xy/depth;
    vec2 ndc=ray*focal;
    // d(x/-z)/dt for a fixed point viewed from a translating eye. This
    // expands on forward motion and contracts when flying backwards.
    vec3 flow=mat3(toEye)*velocity;
    vec2 drift=-(flow.xy+ray*flow.z)*focal.y/depth;
    float rate=length(drift);
    vec2 axis=rate>.0001?drift/rate:vec2(1.,0.);
    float nearEye=1.-smoothstep(.10,.82,depth);
    float radius=(.0027+.0020*phase.w)*(1.+nearEye*.42+.18*pulse);
    float streak=min(.037+.074*pulse,rate*(.011+.012*pulse));
    vec2 tail=axis*(position.x*radius-(1.-position.x)*streak);
    vec2 side=vec2(-axis.y,axis.x)*position.y*radius;
    gl_Position=vec4(ndc+(tail+side)/vec2(aspect,1.),0.,1.);
    uvLine=position.xy;
    float fade=smoothstep(.068,.165,depth)*(1.-smoothstep(.74,1.,range));
    float edge=max(abs(ndc.x),abs(ndc.y));
    fade*=smoothstep(.11,.41,edge);
    float light=(.39+.61*phase.w)*fade*power*(1.+.22*abs(surge)+.58*pulse)*(1.-.88*jump);
    vec3 tint=mix(vec3(.39,.84,1.),vec3(.46,1.,.89),max(0.,surge));
    tint=mix(tint,vec3(1.,.68,.37),max(0.,-surge));
    color=vec4(tint,light);
  }`;
const driftFragment=`
  varying vec2 uvLine;
  varying vec4 color;
  void main(){
    float core=1.-smoothstep(.0,1.,abs(uvLine.y));
    float tip=smoothstep(-1.,.44,uvLine.x)*(1.-smoothstep(.46,1.,uvLine.x));
    gl_FragColor=vec4(color.rgb,color.a*core*tip);
  }`;

export class SpaceTrails {
  private readonly origin=new T.Vector3();
  private readonly rotation=new T.Quaternion();
  private readonly travel=new T.Vector3();
  private readonly velocity=new T.Vector3();
  private readonly preference=typeof window!=='undefined'?window.matchMedia?.('(prefers-reduced-motion: reduce)'):undefined;
  private readonly uniforms={origin:{value:this.origin},aspect:{value:1},axial:{value:1},time:{value:0},pulse:{value:0},jump:{value:0},
    travel:{value:this.travel},velocity:{value:this.velocity},toEye:{value:new T.Matrix4()},power:{value:0},surge:{value:0}};
  private priorTime=-Infinity;
  private priorSpeed=0;
  private readonly dust;
  private readonly rays;
  private readonly halo;
  constructor(){
    const geo=new T.InstancedBufferGeometry();
    geo.setIndex([0,1,2,2,1,3]);
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
    geo.instanceCount=1152;
    const seed=new Float32Array(geo.instanceCount*4);
    let r=0x75b138;
    for(let i=0;i<seed.length;i++){
      r=Math.imul(r,1664525)+1013904223;
      seed[i]=(r>>>0)/4294967296;
    }
    geo.setAttribute('phase',new T.InstancedBufferAttribute(seed,4));
    const shared={uniforms:this.uniforms,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false};
    this.dust=new T.Mesh(geo,new T.ShaderMaterial({
      ...shared,side:T.DoubleSide,vertexShader:driftVertex,fragmentShader:driftFragment,
    }));
    this.dust.material.forceSinglePass=true;
    this.dust.frustumCulled=false;
    this.rays=new T.Mesh(geo,new T.ShaderMaterial({
      ...shared,side:T.DoubleSide,
      vertexShader:`
        attribute vec4 phase;
        varying vec2 uvLine;
        varying vec4 color;
        uniform vec3 origin;
        uniform float aspect,time,pulse,jump;
        void main(){
          float t=fract(phase.z+time*(.54+.43*phase.w));
          float angle=6.283185*phase.x;
          vec2 dir=vec2(cos(angle),sin(angle));
          float radius=.07+t*t*(2.5+aspect);
          float extent=(.016+.165*jump)*(.42+phase.y)*radius;
          float width=(.00065+.002*phase.w*phase.w)*(.6+.32*radius+.37*jump);
          vec2 offset=dir*(radius+position.x*extent)+vec2(-dir.y,dir.x)*position.y*width;
          vec2 p=origin.xy+offset/vec2(aspect,1.);
          gl_Position=vec4(p,0.,1.);
          uvLine=position.xy;
          vec3 tone=mix(vec3(.18,.60,1.),vec3(.39,1.,.86),phase.w);
          if(phase.w<.11)tone=vec3(1.,.63,.32);
          float power=pulse*.54*step(.61,phase.y)+jump;
          color=vec4(tone,power*phase.y*smoothstep(.12,.7,radius)*(.42+.51*phase.w));
        }`,
      fragmentShader:`
        varying vec2 uvLine;
        varying vec4 color;
        void main(){
          gl_FragColor=color*vec4(vec3(1.),(1.-abs(uvLine.y))*(1.-uvLine.x*uvLine.x));
        }`,
    }));
    this.rays.material.forceSinglePass=true;
    this.halo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      ...shared,vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
      fragmentShader:`
        varying vec2 p;
        uniform vec3 origin;
        uniform float aspect,time,jump,pulse,axial;
        void main(){
          vec2 d=(p-origin.xy)*vec2(aspect,1.);
          float a=atan(d.y,d.x);
          float r=length(d);
          float waves=sin(21.*log(.1+r)-time*17.+.38*sin(a*7.+time*2.));
          float rays=.5+.3*sin(49.*a)+.15*sin(117.*a)+.05*sin(307.*a);
          float veil=smoothstep(.11,1.66,r)*(.56+.37*rays+.07*waves);
          vec3 hue=mix(vec3(.04,.39,.62),vec3(.33,.19,.59),.5+.5*cos(a*3.));
          gl_FragColor=vec4(hue,veil*(jump*.76+pulse*.11*axial));
        }`,
    }));
    this.halo.frustumCulled=this.rays.frustumCulled=false;
  }

  private drift(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,time:number,motion:FlightMotion){
    const u=this.uniforms;
    const speed=this.velocity.copy(motion.velocity).length();
    const rate=opticalRate(speed);
    const dt=time-this.priorTime;
    this.priorTime=time;
    if(!rate){
      this.priorSpeed=u.surge.value=0;
      return false;
    }
    this.velocity.multiplyScalar(rate/speed);
    this.rotation.copy(c.quaternion);
    if(motion.basis)this.rotation.premultiply(motion.basis);
    u.toEye.value.makeRotationFromQuaternion(this.rotation.invert());
    if(u.jump.value>.001||u.pulse.value>.001){
      // On an interstellar return the nose may point away from the path.
      // Reverse the tunnel behind the eye, and fade to lateral streaks
      // before its vanishing point reaches the plane of the camera.
      const axis=this.origin.copy(this.velocity).transformDirection(u.toEye.value);
      const axial=T.MathUtils.smoothstep(Math.abs(axis.z),.56,.90);
      u.axial.value=axial;
      u.pulse.value=Math.max(u.pulse.value,u.jump.value*(1-axial));
      u.jump.value*=axial;
      if(axial){
        if(axis.z>0)u.time.value*=-1;
        axis.applyMatrix4(c.projectionMatrix);
      }else axis.set(0,0,0);
    }
    // Use the simulation clock. Pausing, restoring a save or changing scene
    // must not fling the whole field through the cockpit on the next frame.
    if(dt>0&&dt<=.25){
      this.travel.addScaledVector(this.velocity,dt);
      this.travel.set(this.travel.x%2,this.travel.y%2,this.travel.z%2);
      const change=(speed-this.priorSpeed)/(dt*Math.max(15,speed*.9));
      const target=motion.brake?-1:T.MathUtils.clamp(change,-1,1);
      u.surge.value=T.MathUtils.damp(u.surge.value,target,10,dt);
    }else if(dt!==0)u.surge.value=motion.brake?-1:0;
    this.priorSpeed=speed;
    u.power.value=(motion.cockpit?.88:1)*(.67+.28*Math.min(1,rate*1.7));
    renderer.render(this.dust,c);
    return true;
  }

  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,attitude:T.Quaternion,time:number,pulse:number,jump:number,
    motion?:FlightMotion){
    if(motion?.reduced||this.preference?.matches){
      this.priorTime=-Infinity;
      return;
    }
    const u=this.uniforms;
    u.axial.value=1;u.aspect.value=c.aspect;u.time.value=time;u.jump.value=jump;u.pulse.value=pulse;
    if(motion&&!this.drift(renderer,c,time,motion))return;
    if(pulse+jump<=.001)return;
    if(!motion)this.origin.set(0,0,-1).applyQuaternion(attitude).add(c.position).project(c);
    renderer.render(this.halo,c);
    // The radial tunnel belongs to a jump. Under impulse the ship can
    // still skid sideways, so the velocity field alone supplies streaks.
    if(!motion||u.jump.value>.001)renderer.render(this.rays,c);
  }
  dispose(){
    this.dust.material.dispose();
    for(const node of [this.halo,this.rays]){
      node.material.dispose();
      node.geometry.dispose();
    }
  }
}
