import * as T from 'three';
import {outerM} from './regionalLand';
import {tintCountry} from './regionalClimate';
import {pavedAt,depositAt,materialOf} from './regionalRelief';
import {buildGallery,galleryOpenings,releaseGallery} from './GalleryMesh';
import type {Gallery} from './gallery';
import {rangeTo,surfaceFrame,surfacePoint,travel,CUT_RADIUS,shadeSoil,spatialHash,type ExoPoint,type ExoTerrain,type ExoGallery} from './exoTerrain';
import type {FloraUniforms} from './exoFlora';
import {bindField,fieldUniforms,fieldDefinitions,fieldColour} from './FieldSoil';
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

/** Surface actually drawn beneath a small object. One angular sector is
 * enough. Barycentric probes use the final Float32 positions, including
 * excavations, height and curvature, without raycasting 28,000 triangles. */
export function discFloor(points:ArrayLike<number>,x:number,z:number){
  const {spokes,rings}=LOD.near;
  const j=(Math.floor(Math.atan2(x,-z)*spokes/(2*Math.PI))+spokes)%spokes;
  function triangle(a:number,b:number,c:number){
    const u=points[b]-points[a],v=points[b+2]-points[a+2],s=points[c]-points[a],t=points[c+2]-points[a+2];
    const d=u*t-v*s;
    if(Math.abs(d)<1e-14)return;
    const dx=x-points[a],dz=z-points[a+2],l=(dx*t-dz*s)/d,m=(u*dz-v*dx)/d;
    if(l<-.00001||m<-.00001||l+m>1.00001)return;
    return points[a+1]+l*(points[b+1]-points[a+1])+m*(points[c+1]-points[a+1]);
  }
  for(let row=0;row<rings;row++){
    const a=3*(1+row*spokes+j),b=3*(1+row*spokes+(j+1)%spokes);
    const y=row?triangle(a-spokes*3,b,a)??triangle(a-spokes*3,b-spokes*3,b):triangle(0,b,a);
    if(y!==undefined)return y;
  }
}

/** Two nested meshes. The near one follows the walker; the far one covers the horizon, moves rarely
 * and is rebuilt a slice at a time while the previous one stays on screen. */
export const LOD={near:{spokes:176,rings:80,reach:190},far:{spokes:216,rings:104,from:140,to:46000},slice:5,drift:44,skirt:26};
const sin=Float64Array.from({length:LOD.near.spokes},(_,i)=>Math.sin(i*(2*Math.PI/LOD.near.spokes)));
const cos=Float64Array.from({length:LOD.near.spokes},(_,i)=>Math.cos(i*(2*Math.PI/LOD.near.spokes)));
const farSin=Float64Array.from({length:LOD.far.spokes},(_,i)=>Math.sin(i*(2*Math.PI/LOD.far.spokes)));
const farCos=Float64Array.from({length:LOD.far.spokes},(_,i)=>Math.cos(i*(2*Math.PI/LOD.far.spokes)));
const discVertices=1+LOD.near.spokes*LOD.near.rings;

function samples(size:number){
  return {pos:new Float32Array(3*size),color:new Float32Array(3*size),flow:new Float32Array(size),bed:new Uint8Array(4*size)};
}
function closeSamples(){
  return {...samples(discVertices),base:new Float64Array(discVertices),tint:new Float32Array(3*discVertices),cut:new Float32Array(discVertices)};
}
type ReliefWork={chart:ExoChart;next:number;put:(index:number,u:number,v:number,t:number)=>void};

/** Same face order and area weighting as BufferGeometry.computeVertexNormals.
 * Include the triangles just beyond the two affected rings. All positions are
 * indexed and the polar fan at the centre shares one vertex. */
function radialNormals(geo:T.BufferGeometry,first:number,last:number){
  const n=geo.getAttribute('normal'),normals=n.array as Float32Array;
  const p=geo.getAttribute('position').array as Float32Array,tri=geo.index!.array;
  const {spokes}=LOD.near;
  const lo=first<=1?0:3*(1+(first-1)*spokes),hi=3*(1+(last+2)*spokes);
  const a=first<=1?0:3*spokes+6*(first-2)*spokes,b=3*spokes+6*(last+2)*spokes;
  faceNormals(p,tri,normals,lo,hi,a,b);
  n.needsUpdate=true;
}
function faceNormals(p:Float32Array,tri:ArrayLike<number>,normals:Float32Array,lo:number,hi:number,a:number,b:number){
  normals.fill(0,lo,hi);
  for(let i=a;i<b;i+=3){
    const u=tri[i]*3,v=tri[i+1]*3,w=tri[i+2]*3;
    const x=p[w]-p[v],y=p[w+1]-p[v+1],z=p[w+2]-p[v+2];
    const m=p[u]-p[v],q=p[u+1]-p[v+1],r=p[u+2]-p[v+2];
    const nx=y*r-z*q,ny=z*m-x*r,nz=x*q-y*m;
    if(u>=lo&&u<hi){normals[u]+=nx;normals[u+1]+=ny;normals[u+2]+=nz;}
    if(v>=lo&&v<hi){normals[v]+=nx;normals[v+1]+=ny;normals[v+2]+=nz;}
    if(w>=lo&&w<hi){normals[w]+=nx;normals[w+1]+=ny;normals[w+2]+=nz;}
  }
  for(let i=lo;i<hi;i+=3){
    const s=1/(Math.sqrt(normals[i]**2+normals[i+1]**2+normals[i+2]**2)||1);
    normals[i]*=s;normals[i+1]*=s;normals[i+2]*=s;
  }
}
const nearRing=(i:number)=>i<34?(i+1)*.5:17*Math.pow(LOD.near.reach/17,(i-33)/(LOD.near.rings-34));
const farRing=(i:number,scale:number)=>{
  const from=LOD.far.from*scale;
  return from*Math.pow(Math.max(LOD.far.to,from*4)/from,i/(LOD.far.rings-1));
};
function blank(count:number){
  const geo=new T.BufferGeometry();
  for(const name of ['position','color','normal'])
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('soilBands',new T.BufferAttribute(new Uint8Array(count*4),4,true).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('stream',new T.BufferAttribute(new Float32Array(count).fill(9),1).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('excavated',new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage));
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
  visibleFloor(x:number,z:number){
    if(this.chart)return discFloor(this.geo.getAttribute('position').array,x,z);
  }
  private readonly natural=new Float64Array(discVertices);
  private readonly tint=new Float32Array(3*discVertices);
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
  private work?:ReliefWork&{site:ExoPoint};
  private approach?:ReliefWork;
  private previous?:ExoPoint;
  private readonly coarse=samples(LOD.far.rings*LOD.far.spokes);
  private readonly coarseNormal=new Float32Array(3*LOD.far.rings*LOD.far.spokes);
  private readonly draft=closeSamples();
  /** Counts refer to completed ground meshes, not to the render rate. */
  readonly scheduling={started:0,adopted:0,discarded:0,direct:0};

  private readonly origin=new T.Vector3();
  private readonly galleries=new T.Group();
  private readonly openings:ReturnType<typeof galleryOpenings>;
  private readonly resident=new Map<ExoGallery,{root:T.Group;sections:number;blocked:boolean;volume?:ExoGallery['volume'];link?:number;wings?:number[];ties?:ExoGallery['ties'];slide?:number}>();
  private readonly basis=new T.Matrix3();
  /** Turf colour and amount, wet ground, loose cover (snow, ash, sand) and its colour. */
  readonly soil={turf:{value:new T.Color()},turfAmount:{value:0},wet:{value:0},loose:{value:0},looseTint:{value:new T.Color()},ripples:{value:0},streamDeep:{value:new T.Color()},streamLit:{value:new T.Color()},streamGlow:{value:0},
    paving:{value:0},paveEast:{value:new T.Vector3()},paveNorth:{value:new T.Vector3()}};
  /** From the anchor of each mesh to the middle of the paved country. */
  private readonly nearField=fieldUniforms();private readonly farField=fieldUniforms();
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
      shader.vertexShader='attribute vec4 soilBands;varying vec4 exoBands;attribute float stream;attribute float excavated;varying float exoDig;varying float exoStream;varying float exoHigh;varying vec3 rock;uniform vec3 exoOrigin;uniform mat3 exoBasis;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nrock=exoOrigin+exoBasis*position;exoHigh=position.y;exoBands=soilBands;exoStream=stream;exoDig=excavated;');
      shader.fragmentShader='varying vec3 rock;uniform sampler2D grainMap;\n'+fieldDefinitions+SOIL_GLSL+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          ${SOIL_COLOR.replace('diffuseColor.rgb=c;',fieldColour+'diffuseColor.rgb=c;')}
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          ${SOIL_NORMAL}
        `).replace('#include <opaque_fragment>',`
          ${SOIL_SHEEN}
          #include <opaque_fragment>
        `);
    };};
    dress(this.mesh.material,{...this.nearField,paveAt:{value:this.paveNear}});
    this.mesh.add(this.galleries);
    this.openings=galleryOpenings(this.mesh.material);
    dress(this.far.material,{...this.farField,exoOrigin:{value:this.farOrigin},exoBasis:{value:this.farBasis},exoRim:this.rim,paveAt:{value:this.paveFar}});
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
    bindField(origin===this.origin?this.nearField:this.farField,chart);
    this.soil.paving.value=paved?1:0;
    if(paved){
      const at=surfaceFrame(paved.point(0,0)),m=mul(at.up,chart.terrain.radius);this.soil.paveEast.value.copy(at.east);this.soil.paveNorth.value.copy(at.north);
      (origin===this.origin?this.paveNear:this.paveFar).set(centre.x-m.x-centre.x%256,centre.y-m.y-centre.y%256,centre.z-m.z-centre.z%256);
    }
    origin.set(centre.x%256,centre.y%256,centre.z%256);
    basis.set(east.x,up.x,-north.x,east.y,up.y,-north.y,east.z,up.z,-north.z);
  }
  /** Position and tint of the ground at a point of the tangent frame of a chart. */
  private painter(chart:ExoChart,body:StarNode,far:boolean){
    const {pos,color:tint,flow,bed}=far?this.coarse:this.draft,draft=this.draft;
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
      const ix=index*4;
      bed[ix]=bed[ix+1]=bed[ix+2]=bed[ix+3]=0;
      if(step&&step.far<town!.edge){
        const substance=materialOf(depositAt(step.x,step.z));
        if(substance)bed[ix+substance-1]=255;
      }
      // Streets and squares travel in the same number, far above any distance to a river.
      if(step&&Math.abs(flow[index])>4){
        flow[index]=step.far<town!.edge?20+10*Math.max(town!.calm(step.x,step.z),pavedAt(step.x,step.z)):9;
      }
      color.copy(dark).lerp(light,shadeSoil(base)+.132*(grit-.5));
      if(step&&step.far>142&&step.far<outerM+105)tintCountry(step.x,step.z,color,grit);
      if(!far){
        draft.base[index]=base;draft.cut[index]=cut;
        draft.tint[n]=color.r;draft.tint[n+1]=color.g;draft.tint[n+2]=color.b;
      }
      color.multiplyScalar(1-.32*Math.min(1,cut*1.6));
      tint[n]=color.r;tint[n+1]=color.g;tint[n+2]=color.b;
    };
  }
  /** Distant relief. `all` fills it at once: arrival, a new world, or a jump further than the margin. */
  private horizon(e:ExoPoint,body:StarNode,chart:ExoChart,fresh:boolean){
    const {terrain}=chart,{spokes,rings}=LOD.far,step=LOD.drift*this.scale;
    if(fresh){this.farSite=undefined;this.work=undefined;}
    const drift=this.farSite?rangeTo(this.farSite,e,terrain.radius).distance:Infinity;
    if(this.work&&rangeTo(this.work.site,e,terrain.radius).distance>step)this.work=undefined;
    if(!this.work&&drift>step*.5){
      const nextChart=localChart(e,terrain);
      this.work={site:{lat:e.lat,lon:e.lon},chart:nextChart,next:0,put:this.painter(nextChart,body,true)};
    }
    const {work}=this;
    if(work){
      // Check the two mesh origins themselves. A low pass can be moving
      // obliquely to the axis along which the next disc was predicted.
      const offset=this.farSite?rangeTo(this.farSite,surfacePoint(chart.axes.up),terrain.radius).distance:Infinity;
      const all=offset>(LOD.near.reach-LOD.far.from-2)*this.scale;
      const slice=this.scale===1?LOD.slice:LOD.slice*3;
      const begin=work.next,end=all?rings:Math.min(rings,work.next+slice),r=terrain.radius;
      for(;work.next<end;work.next++){
        const d=farRing(work.next,this.scale),u=r*Math.sin(d/r),v=r*Math.cos(d/r);
        for(let j=0;j<spokes;j++)work.put(work.next*spokes+j,farSin[j]*u,farCos[j]*u,v);
      }
      // Only normals for complete fans. The final row waits for the
      // next slice so adjacent triangles have exactly the same weight.
      const {geometry:geo}=this.far;
      const lo=Math.max(0,begin-1),hi=end===rings?rings:end-1;
      faceNormals(this.coarse.pos,geo.index!.array,this.coarseNormal,3*spokes*lo,3*spokes*hi,
        6*spokes*Math.max(0,lo-1),6*spokes*Math.min(hi,rings-1));
      if(work.next===rings){
        (geo.getAttribute('position').array as Float32Array).set(this.coarse.pos);
        (geo.getAttribute('color').array as Float32Array).set(this.coarse.color);
        (geo.getAttribute('stream').array as Float32Array).set(this.coarse.flow);
        (geo.getAttribute('soilBands').array as Uint8Array).set(this.coarse.bed);
        (geo.getAttribute('normal').array as Float32Array).set(this.coarseNormal);
        for(const n of ['position','color','stream','soilBands','normal'])geo.getAttribute(n).needsUpdate=true;
        this.farSite=work.site;this.anchor(work.chart,this.farOrigin,this.farBasis);
        this.work=undefined;
      }
    }
    if(this.farSite){alignFrame(this.farSite,chart,this.far.matrix);this.far.matrixWorldNeedsUpdate=true;}
  }
  /** A local crater does not change the horizon. Reuse the tangent frame
   * and repaint only the affected near vertices, including both sides of
   * the spoke seam. Nothing else is evicted from the 360° neighbourhood. */
  private patch(terrain:ExoTerrain,sites:readonly ExoPoint[]){
    const chart=localChart(surfacePoint(this.chart!.axes.up),terrain);
    const pos=this.geo.getAttribute('position'),tints=this.geo.getAttribute('color'),excavated=this.geo.getAttribute('excavated');
    const r=terrain.radius,at=pos.array as Float32Array,colors=tints.array as Float32Array;
    const marks=sites.map(p=>chart.project(mul(surfaceFrame(p).up,r),0));
    const {spokes,rings}=LOD.near;
    const {east,north,up}=chart.axes;
    const paint=(i:number,u:number,v:number,t:number)=>{
      let near=false;
      for(let j=0;j<marks.length;j++){
        const p=marks[j];
        if((u-p.x)**2+(v+p.z)**2<=CUT_RADIUS**2+.0001){near=true;break;}
      }
      if(!near)return;
      // Preserve the undeformed rock once per chart. No climate,
      // settlement or detailed noise resampling is needed here.
      const cut=terrain.cut(east.x*u+north.x*v+up.x*t,east.y*u+north.y*v+up.y*t,east.z*u+north.z*v+up.z*t);
      const n=3*i,k=1+(this.natural[i]-cut)/r;
      at[n]=u*k;at[n+1]=t*k-r;at[n+2]=-v*k;
      excavated.array[i]=cut;
      const shade=1-.32*Math.min(1,cut*1.6);
      colors[n]=this.tint[n]*shade;colors[n+1]=this.tint[n+1]*shade;colors[n+2]=this.tint[n+2]*shade;
    };
    paint(0,0,0,r);
    const lo=Math.min(...marks.map(p=>Math.hypot(p.x,p.z)))-CUT_RADIUS;
    const hi=Math.max(...marks.map(p=>Math.hypot(p.x,p.z)))+CUT_RADIUS;
    let first=rings,last=0;
    for(let i=0;i<rings;i++){
      const d=nearRing(i);
      if(d<lo-.001)continue;
      if(d>hi+.001)break;
      first=Math.min(i,first);last=i;
      const horizontal=r*Math.sin(d/r),vertical=r*Math.cos(d/r);
      for(let j=0;j<spokes;j++)paint(1+i*spokes+j,sin[j]*horizontal,cos[j]*horizontal,vertical);
    }
    pos.needsUpdate=tints.needsUpdate=excavated.needsUpdate=true;
    radialNormals(this.geo,first,last);
    this.terrain=terrain;this.chart=chart;
    return chart;
  }
  private prepare(site:ExoPoint,body:StarNode,terrain:ExoTerrain){
    const chart=localChart(site,terrain);
    const put=this.painter(chart,body,false);
    put(0,0,0,terrain.radius);
    return {chart,put,next:0};
  }
  private drawNear(work:ReliefWork,rows:number){
    const {rings,spokes}=LOD.near,end=Math.min(rings,work.next+rows),r=work.chart.terrain.radius;
    for(;work.next<end;work.next++){
      const d=nearRing(work.next)*this.scale,horizontal=r*Math.sin(d/r),vertical=r*Math.cos(d/r);
      for(let j=0;j<spokes;j++){
        work.put(1+work.next*spokes+j,sin[j]*horizontal,cos[j]*horizontal,vertical);
      }
    }
  }
  /** Predict the next tangent frame from displacement, not camera bearing.
   * Keep all draft arrays private until the last ring has been painted.
   * A reversal, jump, change of scale or excavation invalidates the draft. */
  private walk(chart:ExoChart,e:ExoPoint,previous:ExoPoint,body:StarNode,drift:number,limit:number){
    const r=chart.terrain.radius;
    if(drift<.48||drift>limit+2){
      this.cancel();
      return;
    }
    const motion=rangeTo(e,previous,r);
    if(motion.distance>.0001){
      // Project the velocity to the exit circle in the tangent plane.
      // Using only the last mesh origin amplifies any lateral error at
      // every rebase, even along a perfectly straight polar trajectory.
      const back=rangeTo(e,surfacePoint(chart.axes.up),r);
      const along=drift*Math.cos(motion.bearing-back.bearing);
      const distance=drift>=limit?0:Math.sqrt(along*along+limit*limit-drift*drift)-along;
      const goal=travel(e,motion.bearing+Math.PI,distance,r);
      if(this.approach&&rangeTo(goal,surfacePoint(this.approach.chart.axes.up),r).distance>2.8)this.cancel();
      if(!this.approach&&drift<limit){
        this.scheduling.started++;
        this.approach=this.prepare(goal,body,chart.terrain);
      }
    }
    const draft=this.approach;
    if(!draft)return;
    // At 30 Hz a sprint of 9 m/s leaves at least 18 updates between
    // anchors. Progress steadily even when the frame rate fluctuates.
    if(draft.next<LOD.near.rings)this.drawNear(draft,LOD.slice);
    if(drift>=limit){
      if(draft.next<LOD.near.rings&&drift<limit+1.6)return;
      this.drawNear(draft,LOD.near.rings);
      this.approach=undefined;
      this.scheduling.adopted++;
      return draft.chart;
    }
  }
  private cancel(){
    if(!this.approach)return;
    this.scheduling.discarded++;
    this.approach=undefined;
  }
  private install(chart:ExoChart){
    this.terrain=chart.terrain;this.chart=chart;
    this.anchor(chart,this.origin,this.basis);
    const {spokes,rings}=LOD.near;
    const pos=this.geo.getAttribute('position'),tints=this.geo.getAttribute('color'),flows=this.geo.getAttribute('stream'),
      cuts=this.geo.getAttribute('excavated');
    const at=pos.array as Float32Array,tint=tints.array as Float32Array,flow=flows.array as Float32Array;
    const draft=this.draft;
    at.set(draft.pos);tint.set(draft.color);flow.set(draft.flow);
    const bands=this.geo.getAttribute('soilBands'),bed=bands.array as Uint8Array;
    bed.set(draft.bed);bands.needsUpdate=true;
    (cuts.array as Float32Array).set(draft.cut);
    this.natural.set(draft.base);this.tint.set(draft.tint);
    // The skirt hangs from the last ring.
    const last=(1+(rings-1)*spokes)*3,hang=(1+rings*spokes)*3;
    at.copyWithin(hang,last,hang);tint.copyWithin(hang,last,hang);flow.copyWithin(hang/3,last/3,hang/3);
    bed.copyWithin(4*hang/3,4*last/3,4*hang/3);
    for(let j=0;j<spokes;j++)at[hang+j*3+1]-=LOD.skirt*this.scale;
    cuts.needsUpdate=pos.needsUpdate=tints.needsUpdate=flows.needsUpdate=true;
    radialNormals(this.geo,0,rings-2);
    // Its own slope must not darken the rim.
    const normal=this.geo.getAttribute('normal').array as Float32Array,inner=(1+(rings-2)*spokes)*3;
    normal.copyWithin(last,inner,last);normal.copyWithin(hang,inner,last);
  }
  update(e:ExoPoint,body:StarNode,terrain:ExoTerrain,altitude:number,sites?:readonly ExoPoint[]){
    const r=body.radius,center=mul(surfaceFrame(e).up,r),wide=altitude/60;
    const scale=wide<=1?1:wide>this.scale||wide<this.scale*.4?2**Math.ceil(Math.log2(wide)):this.scale;
    const fresh=this.terrain!==terrain||scale!==this.scale;
    const drift=this.chart?new T.Vector3().copy(center).distanceTo(this.chart.centre):Infinity;
    const limit=Math.max(6,altitude*.33);
    const previous=this.previous;
    this.previous={lat:e.lat,lon:e.lon};
    if(fresh||scale!==1||altitude>20)this.cancel();
    if(sites?.length&&fresh&&this.terrain?.seed===terrain.seed&&this.terrain.radius===r&&scale===1&&this.scale===1&&
      this.chart&&drift<8&&sites.every(p=>rangeTo(e,p,r).distance<32)){
      const chart=this.patch(terrain,sites);
      this.horizon(e,body,chart,false);
      return chart;
    }
    this.scale=scale;this.rim.value=(LOD.near.reach*scale-1)**2;
    let chart:ExoChart|undefined;
    if(!fresh&&this.chart){
      if(previous&&scale===1&&altitude<=20)chart=this.walk(this.chart,e,previous,body,drift,limit);
      if(!chart&&(drift<limit||this.approach)){
        this.horizon(e,body,this.chart,false);
        return this.chart;
      }
    }
    if(!chart){
      const direct=this.prepare(e,body,terrain);
      this.drawNear(direct,LOD.near.rings);
      chart=direct.chart;
      this.scheduling.direct++;
    }
    this.install(chart);
    this.horizon(e,body,chart,fresh);
    this.tunnels(chart,e,body.biome);
    return chart;
  }
}
