import * as T from 'three';
import {isFlexibleCanopySupportV112} from '../systems/canopyTraversalV112';
import {shoreHeight,type Lanes} from './fieldLanes';
import type {FieldSite} from './fieldAtlas';
import type {ExoSurface} from './exoSurface';

/** One sheet for the union of all channels. Intersecting tides must
 * not darken each other. Close the coast by depth, not a hard alpha edge. */
function water(l:Lanes,clear:boolean){
  const vertices:number[]=[],triangles:number[]=[],seen=new Map<number,number>();
  const point=(x:number,z:number)=>{
    const key=x*512+z,prior=seen.get(key);
    if(prior!==undefined)return prior;
    const i=vertices.length/3;
    vertices.push(x,Math.max(0,-shoreHeight(l,x,z)),z);
    seen.set(key,i);return i;
  };
  const max=Math.ceil(Math.max(...l.channels.map(c=>c.hi)));
  for(let x=Math.floor(Math.min(...l.channels.map(c=>c.lo)));x<max;x++){
    for(let z=-4;z<35;z++){
      if(!l.channels.some(s=>s.lo<x+1&&s.hi>x&&s.near<z+1&&s.far>z))continue;
      const a=point(x,z),b=point(x+1,z),c=point(x,z+1),d=point(x+1,z+1);
      triangles.push(a,c,b,b,c,d);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(triangles);
  const surface=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    uniforms:{clock:{value:0},lagoon:{value:new T.Color(clear?0x0b5972:0x244237)},
      crest:{value:new T.Color(clear?0x9ae6d2:0x96a872)},sun:{value:.55}},
    vertexShader:`
    uniform float clock;
    varying vec4 reach;
    varying vec3 viewDir;
    void main(){
      vec2 p=position.xz;
      float tide=sin(1.63*p.x+.58*p.y+clock*1.52)+.62*cos(p.x-p.y*2.7+clock*2.13)+.29*sin(4.14*p.x+p.y*.46-clock*3.06);
      vec3 v=vec3(p.x,.052+smoothstep(.0,.75,position.y)*tide*.042,p.y);
      vec4 at=modelMatrix*vec4(v,1.);
      viewDir=cameraPosition-at.xyz;
      reach=vec4(p,position.y,tide);
      gl_Position=projectionMatrix*viewMatrix*at;
    }`,
    fragmentShader:`
    uniform float clock,sun;
    uniform vec3 crest,lagoon;
    varying vec4 reach;
    varying vec3 viewDir;
    void main(){
      if(reach.z<.004)discard;
      vec2 p=reach.xy;
      float k=.5+.5*sin(p.x*11.+cos(p.y*8.+clock*2.2)+cos(p.x*3.+clock)-clock*4.);
      float m=.5+.5*cos(p.y*14.+sin(p.x*6.+clock)+.81*cos(p.y*4.-clock)+clock*3.3);
      float froth=(1.-smoothstep(.0,.29,reach.z))*(.23+.6*k*m+.18*reach.w);
      float ripple=abs(reach.w+.52*k*m);
      float glint=pow(k*m,7.)*(.46+.47*max(0.,reach.w));
      float fresnel=pow(1.-abs(normalize(viewDir).y),3.7);
      float gleam=smoothstep(.86,1.,ripple)*.082;
      vec3 deep=mix(crest,lagoon,.64+.34*smoothstep(.06,3.8,reach.z));
      vec3 col=mix(deep,crest,clamp(froth+.42*fresnel+gleam,0.,1.))*(.24+.88*sun)+glint*sun;
      gl_FragColor=vec4(col,clamp(.24+.54*fresnel+froth+reach.z*.066,.23,.91)*smoothstep(.004,.044,reach.z));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  surface.name='Chenal · écume et houle';surface.renderOrder=3;
  return surface;
}
const rope=new T.Matrix4(),turn=new T.Quaternion(),axis=new T.Vector3(),full=new T.Vector3();
const up=new T.Vector3(0,1,0),mid=new T.Vector3();
export class LaneWater{
  readonly root=new T.Group();
  private pool?:ReturnType<typeof water>;
  private ropes?:T.InstancedMesh<T.CylinderGeometry,T.MeshStandardMaterial>;
  private lines:Lanes['grips']=[];
  constructor(site:FieldSite){
    const l=site.lanes!;
    if(l.channels.length){
      this.pool=water(l,site.terrain==='tidal');
      this.root.add(this.pool);
    }
    this.lines=l.grips.filter(g=>isFlexibleCanopySupportV112(g.source));
    if(this.lines.length){
      this.ropes=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),
        new T.MeshStandardMaterial({roughness:.71}),this.lines.length*2);
      this.ropes.name='Amarres, chaînes et lianes';
      this.ropes.frustumCulled=false;
      for(const [i,g] of this.lines.entries()){
        this.ropes.setColorAt(i*2,new T.Color(g.source.kind==='vine'?0x668442:0x9c7658));
        this.ropes.setColorAt(i*2+1,new T.Color(g.source.kind==='chain'?0x637681:0x7d703b));
      }
      this.root.add(this.ropes);
    }
  }
  light(day:number){if(this.pool)this.pool.material.uniforms.sun.value=day;}
  update(e:ExoSurface,time:number,d:number){
    if(this.pool)this.pool.material.uniforms.clock.value=time%4096;
    if(!this.ropes)return;
    this.ropes.visible=d<175;
    if(!this.ropes.visible)return;
    for(const [i,g] of this.lines.entries()){
      const {x,y,z,h}=g;
      const hook=e.perch?.swing;
      const held=hook?.supportId===g.source.id?hook:undefined;
      const a=held?.angle??.026*Math.sin(time*1.41+x);
      const n=held?held.length/60:h;
      const dx=n*Math.sin(a),dy=n*Math.cos(a);
      turn.setFromUnitVectors(up,axis.set(-dx,dy,0).normalize());
      mid.set(x+dx*.5,y-dy*.5,z);
      this.ropes.setMatrixAt(i*2,rope.compose(mid,turn,full.set(.048,n,.048)));
      mid.set(x+dx,y-dy-(h-n)*.5,z);
      this.ropes.setMatrixAt(i*2+1,rope.makeScale(.055,Math.max(.115,h-n),.055).setPosition(mid));
    }
    this.ropes.instanceMatrix.needsUpdate=true;
  }
}
