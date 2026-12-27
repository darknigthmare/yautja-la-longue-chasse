import * as T from 'three';
import {buildGallery,galleryOpenings,releaseGallery} from './GalleryMesh';
import type {Gallery} from './gallery';
import {rangeTo,surfaceFrame,shadeSoil,spatialHash,type ExoPoint,type ExoTerrain,type ExoGallery} from './exoTerrain';
import type {FloraUniforms} from './exoFlora';
import {SOIL_COLOR,SOIL_GLSL,SOIL_NORMAL,SOIL_SHEEN} from './exoSoil';
import {add,dot,mul,sub,type StarNode} from './starCatalog';
import {identityOf,tonesAt} from './exoIdentity';
import type {Vec3} from './solar';

/** Soil, crests, atmosphere, foliage, flowers of a world, read at a place: `where` is its province, 0 to 2. */
export const palette=(b:StarNode,where=1)=>tonesAt(identityOf(b),where);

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

/** Two nested meshes. The near one follows the walker; the far one covers the horizon, moves rarely
 * and is rebuilt a slice at a time while the previous one stays on screen. */
export const LOD={near:{spokes:176,rings:80,reach:190},far:{spokes:216,rings:104,from:140,to:46000},slice:2700,drift:44,skirt:26};
const nearRing=(i:number)=>i<34?(i+1)*.5:17*Math.pow(LOD.near.reach/17,(i-33)/(LOD.near.rings-34));
const farRing=(i:number,scale:number)=>{
  const from=LOD.far.from*scale;
  return from*Math.pow(Math.max(LOD.far.to,from*4)/from,i/(LOD.far.rings-1));
};
function blank(count:number){
  const geo=new T.BufferGeometry();
  for(const name of ['position','color','normal'])
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('stream',new T.BufferAttribute(new Float32Array(count).fill(9),1).setUsage(T.DynamicDrawUsage));
  return geo;
}
/** Closed disc: centre, rings, then one more ring that hangs down to hide the seam. */
function geometry(){
  const {spokes,rings}=LOD.near,geo=blank((rings+1)*spokes+1),indices=[];
  for(let i=0;i<=rings;i++)for(let j=0;j<spokes;j++){
    const a=1+i*spokes+j,b=1+i*spokes+(j+1)%spokes;
    if(i===0)indices.push(0,b,a);
    else indices.push(a-spokes,b,a,a-spokes,b-spokes,b);
  }
  geo.setIndex(indices);
  return geo;
}
function annulus(){
  const {spokes,rings}=LOD.far,geo=blank(rings*spokes),indices=[];
  for(let i=1;i<rings;i++)for(let j=0;j<spokes;j++){
    const a=i*spokes+j,b=i*spokes+(j+1)%spokes;
    indices.push(a-spokes,b,a,a-spokes,b-spokes,b);
  }
  geo.setIndex(indices);
  return geo;
}

/** Concentric, welded rings provide sub-metre samples around the pilot,
 * then expand geometrically to cover the horizon without T-junctions. */
export class ExoGround{
  private readonly geo=geometry();
  readonly mesh=new T.Mesh(this.geo,new T.MeshLambertMaterial({vertexColors:true}));
  readonly far=new T.Mesh(annulus(),new T.MeshLambertMaterial({vertexColors:true}));
  chart?:ExoChart;
  private terrain?:ExoTerrain;
  /** In flight both meshes grow by powers of two: same cost, wider cells. */
  private scale=1;
  private readonly rim={value:(LOD.near.reach-1)**2};
  private readonly farOrigin=new T.Vector3();
  private readonly farBasis=new T.Matrix3();
  /** Where the far mesh on screen was sampled, and the one being prepared. */
  private farSite?:ExoPoint;
  private work?:{site:ExoPoint;chart:ExoChart;next:number;pos:Float32Array;tint:Float32Array;flow:Float32Array};

  private readonly origin=new T.Vector3();
  private readonly galleries=new T.Group();
  private readonly openings:ReturnType<typeof galleryOpenings>;
  private readonly resident=new Map<ExoGallery,{root:T.Group;sections:number;blocked:boolean;volume?:ExoGallery['volume'];link?:number;wings?:number[];ties?:ExoGallery['ties'];slide?:number}>();
  private readonly basis=new T.Matrix3();
  /** Turf colour and amount, wet ground, loose cover (snow, ash, sand) and its colour. */
  readonly soil={turf:{value:new T.Color()},turfAmount:{value:0},wet:{value:0},loose:{value:0},looseTint:{value:new T.Color()},ripples:{value:0},streamDeep:{value:new T.Color()},streamLit:{value:new T.Color()},streamGlow:{value:0},
    paving:{value:0},paveEast:{value:new T.Vector3()},paveNorth:{value:new T.Vector3()}};
  /** From the anchor of each mesh to the middle of the paved country. */
  private readonly paveNear=new T.Vector3();private readonly paveFar=new T.Vector3();
  /** World anchor, soil and wind, for everything that grows on this ground. */
  readonly flora:FloraUniforms;
  constructor(noise:T.Texture){
    this.flora={exoOrigin:{value:this.origin},exoBasis:{value:this.basis},grainMap:{value:noise},...this.soil,
      exoCrown:{value:0},exoClock:{value:0},exoGust:{value:0},exoWindTo:{value:new T.Vector2(0,1)},exoDrift:{value:new T.Vector3()}};
    this.mesh.frustumCulled=false;
    // Keep detail anchored in body coordinates when the chart is rebased.
    const dress=(material:T.MeshLambertMaterial,anchor:Record<string,T.IUniform>)=>{material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.flora,anchor);
      shader.vertexShader='attribute float stream;varying float exoStream;varying float exoHigh;varying vec3 rock;uniform vec3 exoOrigin;uniform mat3 exoBasis;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nrock=exoOrigin+exoBasis*position;exoHigh=position.y;exoStream=stream;');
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
    };};
    dress(this.mesh.material,{paveAt:{value:this.paveNear}});
    this.mesh.add(this.galleries);
    this.openings=galleryOpenings(this.mesh.material);
    dress(this.far.material,{exoOrigin:{value:this.farOrigin},exoBasis:{value:this.farBasis},exoRim:this.rim,paveAt:{value:this.paveFar}});
    this.far.material.customProgramCacheKey=()=>'exo-far';
    // The near disc owns its circle: the coarse mesh is cut there, never blended through it.
    const under=this.far.material.onBeforeCompile;
    this.far.material.onBeforeCompile=(shader,renderer)=>{
      under.call(this.far.material,shader,renderer);
      shader.vertexShader='varying vec2 farXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfarXZ=(modelMatrix*vec4(position,1.)).xz;');
      shader.fragmentShader='varying vec2 farXZ;uniform float exoRim;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        'if(dot(farXZ,farXZ)<exoRim)discard;\n#include <color_fragment>');
    };
    this.far.frustumCulled=false;this.far.matrixAutoUpdate=false;
    this.mesh.add(this.far);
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
      if(!saved||saved.sections!==site.sections||saved.blocked!==site.blocked||saved.volume!==site.volume||saved.link!==site.link||saved.wings!==site.wings||saved.ties!==site.ties||saved.slide!==site.slide){
        if(saved){this.galleries.remove(saved.root);releaseGallery(saved.root);}
        // Bake once in the entrance's tangent frame. The vertices remain
        // valid until an extension, collapse or removal of the rubble.
        const root=buildGallery(g.local,localChart(site,chart.terrain).surface,kind);
        root.matrixAutoUpdate=false;
        this.galleries.add(root);
        saved={root,sections:site.sections,blocked:site.blocked,volume:site.volume,link:site.link,wings:site.wings,ties:site.ties,slide:site.slide};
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
  private anchor(chart:ExoChart,origin:T.Vector3,basis:T.Matrix3){
    const {axes:{east,north,up},centre}=chart,k=chart.terrain.country,paved=k?.world.settled?k:null;
    this.soil.paving.value=paved?1:0;
    if(paved){
      const at=surfaceFrame(paved.point(0,0)),m=mul(at.up,chart.terrain.radius);this.soil.paveEast.value.copy(at.east);this.soil.paveNorth.value.copy(at.north);
      (origin===this.origin?this.paveNear:this.paveFar).set(centre.x-m.x-centre.x%256,centre.y-m.y-centre.y%256,centre.z-m.z-centre.z%256);
    }
    origin.set(centre.x%256,centre.y%256,centre.z%256);
    basis.set(east.x,up.x,-north.x,east.y,up.y,-north.y,east.z,up.z,-north.z);
  }
  /** Position and tint of the ground at a point of the tangent frame of a chart. */
  private painter(chart:ExoChart,body:StarNode,pos:Float32Array,tint:Float32Array,flow:Float32Array,far:boolean){
    const {terrain,axes:{east,north,up}}=chart,r=terrain.radius,town=terrain.country?.world.settled?terrain.country:null;
    const lands=[0,1,2].map(w=>palette(body,w).slice(0,2).map(c=>new T.Color(c))),light=new T.Color(),dark=new T.Color(),color=new T.Color();
    return (index:number,u:number,v:number,t:number)=>{
      const x=east.x*u+north.x*v+up.x*t,y=east.y*u+north.y*v+up.y*t,z=east.z*u+north.z*v+up.z*t;
      const step=town?town.local(x,y,z):null,base=terrain.base(x,y,z,far)-(step&&step.far<town!.reach?town!.under(step.x,step.z):0),cut=far?0:terrain.cut(x,y,z),h=base-cut,k=1+h/r,n=index*3;
      pos[n]=u*k;pos[n+1]=t*k-r;pos[n+2]=-v*k;
      const grit=far?.5:spatialHash(Math.floor(x*1.6),Math.floor(y*1.6),Math.floor(z*1.6),terrain.seed);
      const w=terrain.province(x,y,z),from=Math.min(1,Math.floor(w)),[soil,crest]=lands[from],[soil2,crest2]=lands[from+1];
      dark.copy(soil).lerp(soil2,w-from);light.copy(crest).lerp(crest2,w-from);
      flow[index]=terrain.stream(x,y,z);
      // Streets and squares travel in the same number, far above any distance to a river.
      if(step&&Math.abs(flow[index])>4)flow[index]=step.far<town!.edge?20+10*town!.calm(step.x,step.z):9;
      color.copy(dark).lerp(light,shadeSoil(base)+.132*(grit-.5)).multiplyScalar(1-.72*Math.min(1,cut*1.6));
      tint[n]=color.r;tint[n+1]=color.g;tint[n+2]=color.b;
    };
  }
  /** Distant relief. `all` fills it at once: arrival, a new world, or a jump further than the margin. */
  private horizon(e:ExoPoint,body:StarNode,chart:ExoChart,fresh:boolean){
    const {terrain}=chart,{spokes,rings}=LOD.far,count=spokes*rings,step=LOD.drift*this.scale;
    if(fresh){this.farSite=undefined;this.work=undefined;}
    const drift=this.farSite?rangeTo(this.farSite,e,terrain.radius).distance:Infinity;
    if(this.work&&rangeTo(this.work.site,e,terrain.radius).distance>step*2)this.work=undefined;
    if(!this.work&&drift>step*.5)this.work={site:{lat:e.lat,lon:e.lon},chart:localChart(e,terrain),next:0,
      pos:new Float32Array(count*3),tint:new Float32Array(count*3),flow:new Float32Array(count)};
    const {work}=this;
    if(work){
      // The coarse mesh must reach the near disc from wherever it was sampled.
      const all=drift>(LOD.near.reach-LOD.far.from)*this.scale-6,end=all?count:Math.min(count,work.next+LOD.slice);
      const put=this.painter(work.chart,body,work.pos,work.tint,work.flow,true),r=terrain.radius;
      for(;work.next<end;work.next++){
        const i=Math.floor(work.next/spokes),angle=(work.next%spokes)*2*Math.PI/spokes,d=farRing(i,this.scale);
        const horizontal=r*Math.sin(d/r);
        put(work.next,Math.sin(angle)*horizontal,Math.cos(angle)*horizontal,r*Math.cos(d/r));
      }
      if(work.next===count){
        const {geometry:geo}=this.far;
        (geo.getAttribute('position').array as Float32Array).set(work.pos);
        (geo.getAttribute('color').array as Float32Array).set(work.tint);
        (geo.getAttribute('stream').array as Float32Array).set(work.flow);
        for(const n of ['position','color','stream'])geo.getAttribute(n).needsUpdate=true;
        geo.computeVertexNormals();
        this.farSite=work.site;this.anchor(work.chart,this.farOrigin,this.farBasis);
        this.work=undefined;
      }
    }
    if(this.farSite){alignFrame(this.farSite,chart,this.far.matrix);this.far.matrixWorldNeedsUpdate=true;}
  }
  update(e:ExoPoint,body:StarNode,terrain:ExoTerrain,altitude:number){
    const r=body.radius,center=mul(surfaceFrame(e).up,r),wide=altitude/60;
    const scale=wide<=1?1:wide>this.scale||wide<this.scale*.4?2**Math.ceil(Math.log2(wide)):this.scale;
    const fresh=this.terrain!==terrain||scale!==this.scale;
    this.scale=scale;this.rim.value=(LOD.near.reach*scale-1)**2;
    if(!fresh&&this.chart&&
        new T.Vector3().copy(center).distanceTo(this.chart.centre)<Math.max(6,altitude*.33)){
      this.horizon(e,body,this.chart,false);
      return this.chart;
    }
    this.terrain=terrain;
    const chart=this.chart=localChart(e,terrain),{spokes,rings}=LOD.near;
    this.anchor(chart,this.origin,this.basis);
    const pos=this.geo.getAttribute('position'),tints=this.geo.getAttribute('color');
    const at=pos.array as Float32Array,tint=tints.array as Float32Array,flows=this.geo.getAttribute('stream'),flow=flows.array as Float32Array,put=this.painter(chart,body,at,tint,flow,false);
    put(0,0,0,r);
    for(let i=0;i<rings;i++){
      const d=nearRing(i)*scale,horizontal=r*Math.sin(d/r),vertical=r*Math.cos(d/r);
      for(let j=0;j<spokes;j++){
        const angle=j*(2*Math.PI/spokes);
        put(1+i*spokes+j,Math.sin(angle)*horizontal,Math.cos(angle)*horizontal,vertical);
      }
    }
    // The skirt hangs from the last ring.
    const last=(1+(rings-1)*spokes)*3,hang=(1+rings*spokes)*3;
    at.copyWithin(hang,last,hang);tint.copyWithin(hang,last,hang);flow.copyWithin(hang/3,last/3,hang/3);
    for(let j=0;j<spokes;j++)at[hang+j*3+1]-=LOD.skirt*scale;
    pos.needsUpdate=tints.needsUpdate=flows.needsUpdate=true;
    this.geo.computeVertexNormals();
    // Its own slope must not darken the rim.
    const normal=this.geo.getAttribute('normal').array as Float32Array,inner=(1+(rings-2)*spokes)*3;
    normal.copyWithin(last,inner,last);normal.copyWithin(hang,inner,last);
    this.horizon(e,body,chart,fresh);
    this.tunnels(chart,e,body.biome);
    return chart;
  }
}
