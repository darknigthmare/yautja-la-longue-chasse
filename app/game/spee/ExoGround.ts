import * as T from 'three';
import {buildGallery,galleryOpenings,releaseGallery} from './GalleryMesh';
import type {Gallery} from './gallery';
import {surfaceFrame,shadeSoil,spatialHash,type ExoPoint,type ExoTerrain,type ExoGallery} from './exoTerrain';
import type {FloraUniforms} from './exoFlora';
import {SOIL_COLOR,SOIL_GLSL,SOIL_NORMAL,SOIL_SHEEN} from './exoSoil';
import {add,dot,mul,sub,type StarNode} from './starCatalog';
import type {Vec3} from './solar';

// Soil, crests, atmosphere, foliage, flowers. The body determines both
// the habitat and the terrain seed independently of the observer.
const palettes:Record<string,number[]>={
  jungle:[0x374a2e,0xb3b963,0x83cbd3,0x28966c,0xfea557],
  fungal:[0x432952,0xaa7b8d,0xc680c8,0x6860d4,0xfd96cd],
  desert:[0x915535,0xffcb87,0xeeb26e,0x4d9b8a,0xff6d42],
  ice:[0x426081,0xd3f6f7,0x8acff4,0x387585,0x60ffe8],
  volcano:[0x362d39,0x93685f,0xeb8358,0x964a58,0xff9858],
  ocean:[0x19526d,0xa1d8be,0x78bafb,0x19867d,0xfd7f61],
  swamp:[0x414126,0x9eae61,0xafdcbd,0x66823f,0xddf682],
  ruins:[0x554240,0xc4a785,0x79bad4,0x467268,0xace47f],
};
export const palette=(b:StarNode)=>palettes[b.biome]??palettes.ruins;

/** Tangent chart in double precision. Only these small differences are
 * converted to Float32 for WebGL. Heights are relative to the geoid. */
export function localChart(origin:ExoPoint,terrain:ExoTerrain){
  const axes=surfaceFrame(origin),centre=mul(axes.up,terrain.radius);
  function project(p:Vec3,h:number){
    const from=sub(add(p,p,h/terrain.radius),centre);
    return new T.Vector3(dot(from,axes.east),dot(from,axes.up),-dot(from,axes.north));
  }
  function position(p:ExoPoint){
    return project(mul(surfaceFrame(p).up,terrain.radius),terrain.sample(p));
  }
  function yaw(p:ExoPoint,heading:number){
    const f=surfaceFrame(p),forward=add(mul(f.north,Math.cos(heading)),f.east,Math.sin(heading));
    return Math.atan2(dot(forward,axes.east),dot(forward,axes.north));
  }
  function surface(x:number,z:number){
    const r=terrain.radius,r2=x*x+z*z;
    const axis=mul(axes.up,Math.sqrt(r*r-r2));
    const a=add(add(axis,axes.east,x),axes.north,-z);
    const h=terrain.base(a.x,a.y,a.z)-terrain.cut(a.x,a.y,a.z);
    return Math.sqrt((r+h)**2-r2)-r;
  }
  return {axes,centre,project,position,yaw,terrain,surface};
}
export type ExoChart=ReturnType<typeof localChart>;

/** Exact rigid change from the tangent frame of a fixed site to the floating chart,
 * including curvature and poles. */
export function alignFrame(site:ExoPoint,chart:ExoChart,matrix:T.Matrix4){
  const a=surfaceFrame(site),b=chart.axes,q=chart.project(mul(a.up,chart.terrain.radius),0);
  return matrix.set(
     dot(a.east,b.east), dot(a.up,b.east),-dot(a.north,b.east),q.x,
     dot(a.east,b.up),   dot(a.up,b.up),  -dot(a.north,b.up),  q.y,
    -dot(a.east,b.north),-dot(a.up,b.north),dot(a.north,b.north),q.z,
    0,0,0,1);
}

const spokes=112,rings=129;
function geometry(){
  const geo=new T.BufferGeometry();
  const indices=[];
  for(let i=0;i<rings;i++)for(let j=0;j<spokes;j++){
    const a=1+i*spokes+j,b=1+i*spokes+(j+1)%spokes;
    if(i===0)indices.push(0,b,a);
    else indices.push(a-spokes,b,a,a-spokes,b-spokes,b);
  }
  geo.setIndex(indices);
  for(const name of ['position','color','normal']){
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array((rings*spokes+1)*3),3).setUsage(T.DynamicDrawUsage));
  }
  return geo;
}

/** Concentric, welded rings provide sub-metre samples around the pilot,
 * then expand geometrically to cover the horizon without T-junctions. */
export class ExoGround{
  private readonly geo=geometry();
  readonly mesh=new T.Mesh(this.geo,new T.MeshLambertMaterial({vertexColors:true}));
  chart?:ExoChart;
  private terrain?:ExoTerrain;

  private readonly origin=new T.Vector3();
  private readonly galleries=new T.Group();
  private readonly openings:ReturnType<typeof galleryOpenings>;
  private readonly resident=new Map<ExoGallery,{root:T.Group;sections:number;blocked:boolean}>();
  private readonly basis=new T.Matrix3();
  /** Turf colour and amount, wet ground, loose cover (snow, ash, sand) and its colour. */
  readonly soil={turf:{value:new T.Color()},turfAmount:{value:0},wet:{value:0},loose:{value:0},looseTint:{value:new T.Color()},ripples:{value:0}};
  /** World anchor, soil and wind, for everything that grows on this ground. */
  readonly flora:FloraUniforms;
  constructor(noise:T.Texture){
    this.flora={exoOrigin:{value:this.origin},exoBasis:{value:this.basis},grainMap:{value:noise},...this.soil,
      exoClock:{value:0},exoGust:{value:0},exoWindTo:{value:new T.Vector2(0,1)},exoDrift:{value:new T.Vector3()}};
    this.mesh.frustumCulled=false;
    // Keep detail anchored in body coordinates when the chart is rebased.
    this.mesh.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.flora);
      shader.vertexShader='varying vec3 rock;uniform vec3 exoOrigin;uniform mat3 exoBasis;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nrock=exoOrigin+exoBasis*position;');
      shader.fragmentShader='varying vec3 rock;uniform sampler2D grainMap;\n'+SOIL_GLSL+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          ${SOIL_COLOR}
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          ${SOIL_NORMAL}
        `).replace('#include <opaque_fragment>',`
          ${SOIL_SHEEN}
          #include <opaque_fragment>
        `);
    };
    this.mesh.add(this.galleries);
    this.openings=galleryOpenings(this.mesh.material);
  }
  private tunnels(chart:ExoChart,origin:ExoPoint,biome:string){
    const keep=new Set<ExoGallery>();
    const visible:Gallery[]=[];
    const kind=biome==='ice'||biome==='volcano'?biome:
      ['jungle','fungal','swamp'].includes(biome)?'organic':'rock';
    for(const g of chart.terrain.passages){
      const site=g.site;
      let saved=this.resident.get(site);
      if(g.project(origin).range>(saved?245:220))continue;
      keep.add(site);
      if(!saved||saved.sections!==site.sections||saved.blocked!==site.blocked){
        if(saved){this.galleries.remove(saved.root);releaseGallery(saved.root);}
        // Bake once in the entrance's tangent frame. The vertices remain
        // valid until an extension, collapse or removal of the rubble.
        const root=buildGallery(g.local,localChart(site,chart.terrain).surface,kind);
        root.matrixAutoUpdate=false;
        this.galleries.add(root);
        saved={root,sections:site.sections,blocked:site.blocked};
        this.resident.set(site,saved);
      }
      alignFrame(site,chart,saved.root.matrix);
      saved.root.matrixWorldNeedsUpdate=true;
      const p=chart.position(site);
      visible.push({...g.local,x:p.x,z:p.z,heading:chart.yaw(site,site.heading)});
    }
    for(const [site,saved] of this.resident)if(!keep.has(site)){
      this.galleries.remove(saved.root);
      releaseGallery(saved.root);
      this.resident.delete(site);
    }
    this.openings(visible);
  }
  private readonly gale=new T.Vector3();
  /** The wind blows towards `bearing` in the chart; gusts travel over the ground, not over the screen. */
  breeze(bearing:number,speed:number,gust:number,time:number,dt:number){
    const {exoClock,exoGust,exoWindTo,exoDrift}=this.flora;
    exoClock.value=time%4096;exoGust.value=gust;
    (exoWindTo.value as T.Vector2).set(Math.sin(bearing),-Math.cos(bearing));
    const d=exoDrift.value as T.Vector3,go=this.gale.set(Math.sin(bearing),0,-Math.cos(bearing)).applyMatrix3(this.basis).multiplyScalar(speed*dt/8);
    d.add(go);d.set(d.x%256,d.y%256,d.z%256);
  }
  update(e:ExoPoint,body:StarNode,terrain:ExoTerrain,altitude:number){
    const r=body.radius,center=mul(surfaceFrame(e).up,r);
    if(this.terrain===terrain&&this.chart&&
        new T.Vector3().copy(center).distanceTo(this.chart.centre)<Math.max(6,altitude*.33))return this.chart;
    this.terrain=terrain;
    const chart=this.chart=localChart(e,terrain),{east,north,up}=chart.axes;
    this.origin.set(center.x%256,center.y%256,center.z%256);
    this.basis.set(east.x,up.x,-north.x,east.y,up.y,-north.y,east.z,up.z,-north.z);
    const pos=this.geo.getAttribute('position'),tints=this.geo.getAttribute('color');
    const [soil,crest]=palette(body),light=new T.Color(crest),dark=new T.Color(soil),color=new T.Color();
    const update=(index:number,u:number,v:number,t:number)=>{
      const x=east.x*u+north.x*v+up.x*t,y=east.y*u+north.y*v+up.y*t,z=east.z*u+north.z*v+up.z*t;
      const base=terrain.base(x,y,z),cut=terrain.cut(x,y,z),h=base-cut,k=1+h/r;
      pos.setXYZ(index,u*k,t*k-r,-v*k);
      const grit=spatialHash(Math.floor(x*1.6),Math.floor(y*1.6),Math.floor(z*1.6),terrain.seed);
      color.copy(dark).lerp(light,shadeSoil(base)+.132*(grit-.5)).multiplyScalar(1-.72*Math.min(1,cut*1.6));
      tints.setXYZ(index,color.r,color.g,color.b);
    };
    update(0,0,0,r);
    for(let i=0;i<rings;i++){
      const d=i<38?(i+1)*.5:19*Math.pow(1.09,i-37);
      const horizontal=r*Math.sin(d/r),vertical=r*Math.cos(d/r);
      for(let j=0;j<spokes;j++){
        const angle=j*(2*Math.PI/spokes);
        update(1+i*spokes+j,Math.sin(angle)*horizontal,Math.cos(angle)*horizontal,vertical);
      }
    }
    pos.needsUpdate=tints.needsUpdate=true;
    this.geo.computeVertexNormals();
    this.tunnels(chart,e,body.biome);
    return chart;
  }
}
