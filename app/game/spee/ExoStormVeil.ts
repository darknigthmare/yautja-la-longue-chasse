import * as T from 'three';
import type {ExoWeather} from './exoWeather';

/** Four sheets of blown matter around the eye. The ground, the rocks and the beasts stand
 * between them, so that a storm swallows what is far before what is near. */
const RANGES=[7,16,36,80];

export class ExoStormVeil{
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  private readonly tone=new T.Color();
  constructor(){
    // Far sheets first: each one covers the next.
    const sphere=new T.SphereGeometry(1,40,20),n=sphere.attributes.position.count,at=new Float32Array(n*4*3),range=new Float32Array(n*4),index:number[]=[];
    [...RANGES].reverse().forEach((r,k)=>{
      at.set(sphere.attributes.position.array,k*n*3);range.fill(r,k*n,(k+1)*n);
      for(const i of sphere.index!.array)index.push(i+k*n);
    });
    sphere.dispose();
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('range',new T.BufferAttribute(range,1));geo.setIndex(index);
    this.mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,
      uniforms:{tint:{value:new T.Color()},force:{value:0},blow:{value:new T.Vector2(1,0)},run:{value:0},time:{value:0},floorY:{value:0}},
      vertexShader:`
        attribute float range;uniform vec2 blow;varying vec3 way;varying float far,high;uniform float floorY;
        void main(){
          vec3 p=cameraPosition+position*range;
          // Along, across and above the wind: the cloth of the storm runs with it.
          way=vec3(dot(position.xz,blow),position.y,dot(position.xz,vec2(-blow.y,blow.x)))*range;
          far=range;high=p.y-floorY;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform vec3 tint;uniform float force,run,time;varying vec3 way;varying float far,high;
        float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float noise(vec3 p){
          vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          vec2 e=vec2(0.,1.);
          return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e.xyx),hash(i+e.yyx),f.x),f.y),
            mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+e.yyy),f.x),f.y),f.z);
        }
        void main(){
          vec3 p=vec3((way.x-run)*.055,way.y*.3,way.z*.13)+far*3.1;
          float gust=noise(p)*.6+noise(p*vec3(2.3,2.7,2.1)+vec3(0.,time*.07,0.))*.4;
          float cloth=smoothstep(.34,.78,gust);
          // Nothing marks the line where a sheet meets the soil; the zenith stays thinner.
          float low=smoothstep(-.4,1.6+far*.05,high),up=1.-.55*smoothstep(.25,.95,way.y/far);
          float a=force*(.1+.62*cloth)*low*up*(far<10.?.5:1.);
          gl_FragColor=vec4(tint*(.82+.36*cloth),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));
    this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=3;
  }
  /** `tint` belongs to the climate; `light` is what the sky leaves of it at this hour. */
  update(w:ExoWeather,tint:string,bearingYaw:number,floor:number,light:T.Color,time:number,dt:number,show:boolean){
    const u=this.mesh.material.uniforms,force=w.fury*Math.min(1,.35+w.grit+w.fog*.5+(w.falling==='snow'?.4:0));
    this.mesh.visible=show&&force>.02;
    if(!this.mesh.visible)return;
    u.tint.value.copy(this.tone.set(tint)).lerp(this.tone.setRGB(.6,.6,.6),.45).multiply(light);
    u.force.value=force;(u.blow.value as T.Vector2).set(Math.sin(bearingYaw),-Math.cos(bearingYaw));
    u.run.value=(u.run.value+w.wind*dt)%4000;u.time.value=time%1000;u.floorY.value=floor;
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
