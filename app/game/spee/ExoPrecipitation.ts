import * as T from 'three';
import {spatialHash} from './exoTerrain';
import type {ExoWeather,Fall} from './exoWeather';

const LIMIT=3600,BOX=30;
/** What a storm throws besides the rain or the snow of the world. */
export type Grain='shard'|'dust'|'ember'|'meteor'|'frost'|'mote'|'ray';
/** Fall speed, streak, size and tint of what comes down on each kind of world. */
const kinds:Record<Fall|Grain,{fall:number;round:number;size:number;tint:number;alpha:number;swirl:number}>={
  rain:{fall:13,round:0,size:.009,tint:0xbfd6e4,alpha:.42,swirl:0},
  snow:{fall:1.5,round:1,size:.026,tint:0xffffff,alpha:.85,swirl:.35},
  ash:{fall:.9,round:1,size:.024,tint:0x5b5454,alpha:.8,swirl:.5},
  spore:{fall:-.25,round:1,size:.028,tint:0xffc9e4,alpha:.7,swirl:.9},
  sand:{fall:.2,round:0,size:.012,tint:0xe2b27c,alpha:.3,swirl:.2},
  shard:{fall:2.4,round:0,size:.011,tint:0xeafcff,alpha:.75,swirl:.3},
  dust:{fall:.4,round:0,size:.014,tint:0xb9a68e,alpha:.4,swirl:.4},
  ember:{fall:1.1,round:1,size:.02,tint:0xffa050,alpha:.95,swirl:.8},
  meteor:{fall:46,round:0,size:.012,tint:0xffe2b0,alpha:.8,swirl:0},
  frost:{fall:3.2,round:0,size:.012,tint:0xf3fbff,alpha:.7,swirl:.3},
  mote:{fall:.3,round:1,size:.02,tint:0xd2ee86,alpha:.65,swirl:1.1},
  ray:{fall:-1.4,round:1,size:.013,tint:0xd9a8ff,alpha:.9,swirl:.3},
};

/** What falls around the eye wraps in world space: only the wind and the eye move it. */
export class ExoPrecipitation{
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  private readonly speed=new T.Vector3();
  constructor(){
    const geo=new T.InstancedBufferGeometry(),offsets=new Float32Array(LIMIT*3);
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,1,0,1,1,0,-1,-1,0,1,-1,0],3));
    geo.setIndex([0,2,1,2,3,1]);
    for(let i=0;i<offsets.length;i++)offsets[i]=spatialHash(i,6,1,4021)*BOX;
    geo.setAttribute('offset',new T.InstancedBufferAttribute(offsets,3));
    this.mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{motion:{value:new T.Vector3()},velocity:{value:new T.Vector3()},light:{value:new T.Color()},
        look:{value:new T.Vector4()},time:{value:0},floorY:{value:0}},
      vertexShader:`
        attribute vec3 offset;uniform vec3 motion,velocity;uniform vec4 look;uniform float time,floorY;
        varying vec2 at;varying float strength;
        void main(){
          vec3 p=mod(offset+motion-cameraPosition+${BOX/2}.,${BOX}.)-${BOX/2}.;
          p.xz+=look.w*vec2(sin(time*1.3+offset.y*2.),cos(time*1.1+offset.x*2.));
          vec3 world=cameraPosition+p,v=mat3(viewMatrix)*velocity;
          vec2 axis=normalize(v.xy+vec2(.0001)),side=vec2(-axis.y,axis.x);
          at=position.xy;
          float range=length(p);
          strength=(1.-smoothstep(${BOX*.34},${BOX/2}.,range))*smoothstep(.5,2.4,range)*step(floorY-1.5,world.y);
          vec4 eye=viewMatrix*vec4(world,1.);
          float width=look.y*(1.+range*.05),span=mix(.02*length(v.xy)+width,width,look.x);
          eye.xy+=axis*position.y*span+side*position.x*width;
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        uniform vec3 light;uniform vec4 look;varying vec2 at;varying float strength;
        void main(){
          gl_FragColor=vec4(light,look.z*strength*(1.-smoothstep(.05,1.,dot(at,at))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));
    this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=4;
  }
  update(w:ExoWeather,bearingYaw:number,floor:number,light:T.Color,time:number,dt:number,show:boolean,eco:boolean,grain?:Grain){
    // Spores float all day over their forests; the other kinds follow the front.
    const amount=grain?w.fury*.8:w.falling==='spore'?Math.max(.22,w.fall):w.fall;
    this.mesh.visible=show&&amount>.02;
    if(!this.mesh.visible)return;
    const k=kinds[grain??w.falling],u=this.mesh.material.uniforms;
    this.mesh.geometry.instanceCount=Math.floor(LIMIT*amount*(eco?.35:1));
    this.speed.set(Math.sin(bearingYaw)*w.wind,-k.fall,-Math.cos(bearingYaw)*w.wind);
    u.velocity.value.copy(this.speed);
    (u.motion.value as T.Vector3).addScaledVector(this.speed,dt);
    for(const a of ['x','y','z'] as const)u.motion.value[a]%=BOX;
    // Embers, burning grains and charged motes carry their own light.
    const own=grain==='ember'||grain==='meteor'||grain==='ray';
    u.light.value.setHex(k.tint);if(own)u.light.value.multiplyScalar(1.6);else u.light.value.multiply(light);
    u.look.value.set(k.round,k.size,k.alpha,k.swirl);
    u.time.value=time%1000;u.floorY.value=floor;
  }
}
