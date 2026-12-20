import * as T from 'three';

/** Optical streaks at the margin of the pilot's field of view. The focal
 * point is the actual forward axis, including the offset of a chase arm.
 * No camera animation, input handling, time stepping or random state. */
export class SpaceTrails {
  private readonly origin=new T.Vector3();
  private readonly uniforms={origin:{value:this.origin},aspect:{value:1},time:{value:0},pulse:{value:0},jump:{value:0}};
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
        uniform float aspect,time,jump,pulse;
        void main(){
          vec2 d=(p-origin.xy)*vec2(aspect,1.);
          float a=atan(d.y,d.x);
          float r=length(d);
          float waves=sin(21.*log(.1+r)-time*17.+.38*sin(a*7.+time*2.));
          float rays=.5+.3*sin(49.*a)+.15*sin(117.*a)+.05*sin(307.*a);
          float veil=smoothstep(.11,1.66,r)*(.56+.37*rays+.07*waves);
          vec3 hue=mix(vec3(.04,.39,.62),vec3(.33,.19,.59),.5+.5*cos(a*3.));
          gl_FragColor=vec4(hue,veil*(jump*.76+pulse*.11));
        }`,
    }));
    this.halo.frustumCulled=this.rays.frustumCulled=false;
  }
  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,attitude:T.Quaternion,time:number,pulse:number,jump:number){
    if(pulse+jump<=.001)return;
    this.origin.set(0,0,-1).applyQuaternion(attitude).add(c.position).project(c);
    const u=this.uniforms;
    u.aspect.value=c.aspect;u.time.value=time;u.jump.value=jump;u.pulse.value=pulse;
    renderer.render(this.halo,c);
    renderer.render(this.rays,c);
  }
  dispose(){
    for(const node of [this.halo,this.rays]){
      node.material.dispose();
      node.geometry.dispose();
    }
  }
}
