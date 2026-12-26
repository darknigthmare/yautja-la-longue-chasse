import * as T from 'three';
import type {Weather} from './weather.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {Chart} from './planetGrid.ts';

// Fixed seeds in a periodic metre-scale cube. Advect them relative to
// the moving camera, outside the projection, so banking turns the streaks.
const count=1024,side=32;
export class PlanetPrecipitation {
  readonly mesh;
  private previous=new T.Vector3();
  private eye=new T.Vector3();
  private motion=new T.Vector3();
  private rotation=new T.Matrix3();
  private drift=new T.Vector3();
  private last=NaN;

  constructor(){
    const geo=new T.InstancedBufferGeometry();
    geo.setIndex([0,1,2,2,3,0]);
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
    const seeds=new Float32Array(count*4);
    let state=0x5ca1ab1e;
    for(let i=0;i<seeds.length;i++){
      state=Math.imul(state,1664525)+1013904223>>>0;
      seeds[i]=state/4294967296;
    }
    geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
    const mat=new T.ShaderMaterial({
      uniforms:{drift:{value:this.drift},motion:{value:this.motion},snow:{value:0},
        opacity:{value:0},floorY:{value:0},light:{value:0},clockTime:{value:0}},
      vertexShader:`
        attribute vec4 seed;
        uniform vec3 drift,motion;
        uniform float snow,opacity,floorY,light,clockTime;
        varying vec2 uvDrop;
        varying float alpha;
        void main(){
          vec3 q=(fract(seed.xyz+drift/${side}.)-.5)*${side}.;
          q.xz+=snow*.13*vec2(sin(clockTime+seed.w*12.),cos(clockTime+seed.w*22.));
          float d=length(q);
          float fade=smoothstep(.85,2.1,d)*(1.-smoothstep(9.,15.,d))*smoothstep(-.06,.22,q.y-floorY);
          vec3 trail=mat3(viewMatrix)*motion;
          vec3 p=mat3(viewMatrix)*q;
          vec2 dir=trail.xy-trail.z*p.xy/min(-.08,p.z);
          float len=length(dir);
          dir=len>.001?dir/len:vec2(0.,1.);
          vec2 right=vec2(dir.y,-dir.x);
          // Keep distant streaks wider than a subsample on small screens.
          float size=mix(max(.012,-.0026*p.z),.028,snow)*(.76+seed.w*.54);
          float stretch=(1.-snow)*min(.32,len*.011);
          p.xy+=position.x*right*size+position.y*dir*(size+stretch);
          uvDrop=position.xy;
          alpha=opacity*fade*(.51+.42*seed.w)*(.43+.57*light);
          gl_Position=projectionMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float snow;
        varying vec2 uvDrop;
        varying float alpha;
        void main(){
          float drop=1.-smoothstep(.15,1.,dot(uvDrop,uvDrop));
          gl_FragColor=vec4(mix(vec3(.69,.831,.96),vec3(.964,.99,1.),snow),drop*alpha);
        }`,
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,
    });
    this.mesh=new T.Mesh(geo,mat);
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.renderOrder=505;
    this.mesh.name='Précipitations · couche locale';
  }

  update(frame:PlanetFrame,c:T.PerspectiveCamera,chart:Chart,w:Weather|undefined,tier:number,day:number,sheltered:boolean){
    const mesh=this.mesh,u=mesh.material.uniforms;
    const floor=frame.altitude-frame.agl;
    const wet=w?w.precipitation*(1-T.MathUtils.smoothstep(c.position.y,3900,6360))*
      (1-T.MathUtils.smoothstep(Math.hypot(frame.speed,frame.vertical??0),65,195)):0;
    mesh.visible=!!w&&wet>.012&&!frame.thermal&&!sheltered;
    if(!mesh.visible||!w){this.last=NaN;return;}
    const snow=1-T.MathUtils.smoothstep(w.temperature-frame.agl*.0065,272,274);
    const dt=(frame.jd-this.last)*86400;
    this.last=frame.jd;
    const eye=this.eye.copy(c.position).applyMatrix4(chart.matrix);
    if(dt>0&&dt<1.5&&eye.distanceToSquared(this.previous)<10000){
      this.motion.subVectors(eye,this.previous).applyMatrix3(this.rotation.setFromMatrix4(chart.inverse));
      this.drift.sub(this.motion);
      this.motion.multiplyScalar(-1/dt);
      if(this.motion.length()>125)this.motion.setLength(125);
    }else this.motion.set(0,0,0);
    this.previous.copy(eye);
    const fall=-11+9.6*snow;
    this.motion.x+=w.windX;
    this.motion.y+=fall;
    this.motion.z+=w.windZ;
    if(dt>0&&dt<1.5)this.drift.set((this.drift.x+w.windX*dt)%side,
      (this.drift.y+fall*dt)%side,(this.drift.z+w.windZ*dt)%side);
    else if(dt!==0)this.drift.set(0,0,0);
    u.snow.value=snow;
    u.floorY.value=floor-c.position.y;
    u.opacity.value=Math.sqrt(wet)*(.61+snow*.31);
    u.light.value=day;
    u.clockTime.value=(frame.time*.81)%(Math.PI*2);
    mesh.geometry.instanceCount=Math.ceil((tier===2?count:tier===1?768:384)*Math.sqrt(wet));
  }

  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
