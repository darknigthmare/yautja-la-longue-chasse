import * as T from 'three';
import { geoToECEF, WGS84 } from './geo.ts';
import { surfacePoint, surfaceBiome } from './planetSurface.ts';

const rad=Math.PI/180;
const a=WGS84.a,b=WGS84.b,flatten=a*a/(b*b)-1;
const swatch={
  grass:0x9ca05b, forest:0x477648, wetland:0x51775a, ice:0xd9ecf4,
  desert:0xe1b379, mountain:0x777e81, ocean:0xc9bd92,
};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function pigment(c:number,d:number,t:number) {
  const channel=(shift:number)=>Math.round(mix((c>>shift)&255,(d>>shift)&255,t))<<shift;
  return channel(16)|channel(8)|channel(0);
}

// The cover atlas is categorical. Feather its land colours across adjacent
// cell centres, preserving the height and shoreline masks independently.
function landColor(p:ReturnType<Chart['project']>) {
  if(p.biome==='ocean'||p.biome==='ice'||p.biome==='mountain') return swatch[p.biome];
  const x=p.lon*4-.5,y=p.lat*4-.5;
  const u=Math.floor(x),v=Math.floor(y);
  const lookup=(i:number,j:number)=>swatch[surfaceBiome((j+.5)/4,(i+.5)/4,p.height)];
  const a=lookup(u,v),b=lookup(u+1,v),c=lookup(u,v+1),d=lookup(u+1,v+1);
  if(a===b&&b===c&&c===d) return a;
  const t=T.MathUtils.smoothstep(x-u,.16,.84);
  return pigment(pigment(a,b,t),pigment(c,d,t),T.MathUtils.smoothstep(y-v,.16,.84));
}

// A single tangent chart holds all the rings. Reproject its origin and basis
// in doubles each frame, never sending absolute ECEF positions to the GPU.
export function tangent(lat:number,lon:number) {
  const phi=lat*rad,lambda=lon*rad;
  const cp=Math.cos(phi),sp=Math.sin(phi),cl=Math.cos(lambda),sl=Math.sin(lambda);
  const c=geoToECEF({lat,lon,altitude:0});
  const matrix=new T.Matrix4().set(
    -sl,cp*cl,sp*cl,c.x,
     cl,cp*sl,sp*sl,c.y,
      0,   sp,  -cp,c.z,
      0,    0,    0,  1);
  const inverse=matrix.clone().invert();
  // Intersect a line parallel to the anchor's up axis with the ellipsoid.
  // Solve the quadratic using its conjugate to retain centimetres near zero.
  const A=1+flatten*sp*sp;
  const radial=c.x*cl+c.y*sl;
  const B=cp*radial+sp*c.z*(1+flatten);
  function foot(x:number,z:number) {
    const linear=B-z*sp*cp*flatten;
    const square=x*x+z*z*(1+flatten*cp*cp);
    const y=-square/(linear+Math.sqrt(linear*linear-A*square));
    const r=radial+sp*z+cp*y, dz=c.z-cp*z+sp*y;
    const gx=r*cl-sl*x,gy=r*sl+cl*x,gz=dz*(1+flatten);
    const length=Math.sqrt(gx*gx+gy*gy+gz*gz);
    const lat=Math.atan2(gz,Math.sqrt(gx*gx+gy*gy))/rad;
    const lon=Math.atan2(gy,gx)/rad;
    return {lat,lon,length,linear,r,gz,y};
  }
  function project(x:number,z:number) {
    const {lat,lon,length,linear,r,gz,y}=foot(x,z);
    const {height,wet,shore,harbour,inland,flow,width,lateral}=surfacePoint(lat,lon);
    const scale=height/length;
    return {x:x+x*scale,y:y+scale*(linear+A*y),z:z+(r*sp-gz*cp)*scale,
      lat,lon,height,wet,shore,harbour,inland,flow,width,lateral,biome:surfaceBiome(lat,lon,wet?0:height)};
  }
  return {matrix,inverse,project,foot};
}

export type Chart=ReturnType<typeof tangent>;
const radius=20,size=2*radius+1,capacity=size*size;
const address=(i:number,j:number)=>((i%size+size)%size)+size*((j%size+size)%size);

// Fixed GPU storage, toroidal addresses. Advancing four cells replaces only
// the newly uncovered rows, even when crossing longitude ±180°.
export class GroundRing {
  readonly geometry=new T.BufferGeometry();
  readonly mesh:T.Mesh;
  private position=new T.BufferAttribute(new Float32Array(3*capacity),3);
  private grid=new T.BufferAttribute(new Float32Array(2*capacity),2);
  private coarser=new T.BufferAttribute(new Float32Array(4*capacity),4);
  private stream=new T.BufferAttribute(new Float32Array(4*capacity),4);
  private coarseStream=new T.BufferAttribute(new Float32Array(4*capacity),4);
  private harbour=new T.BufferAttribute(new Float32Array(4*capacity),4);
  private tint=new T.BufferAttribute(new Uint8Array(4*capacity),4,true);
  private data=new T.BufferAttribute(new Float32Array(4*capacity),4);
  private indices=new T.BufferAttribute(new Uint16Array(6*(size-1)**2),1);
  private originX=Infinity;
  private originZ=Infinity;
  private chart?:Chart;
  private holeX=NaN;
  private holeZ=NaN;
  readonly step:number;

  constructor(step:number,material:T.Material) {
    this.step=step;
    const geo=this.geometry;
    geo.setAttribute('position',this.position);
    geo.setAttribute('gridPoint',this.grid);
    geo.setAttribute('coarser',this.coarser);
    geo.setAttribute('stream',this.stream);
    geo.setAttribute('coarseStream',this.coarseStream);
    geo.setAttribute('harbour',this.harbour);
    geo.setAttribute('tint',this.tint);
    geo.setAttribute('groundData',this.data);
    geo.setIndex(this.indices);
    for(const a of [this.indices,this.position,this.grid,this.coarser,this.stream,this.coarseStream,this.tint,this.data,this.harbour]) a.setUsage(T.DynamicDrawUsage);
    this.mesh=new T.Mesh(geo,material);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=-50;
    this.mesh.name='WGS84-'+step;
  }

  update(chart:Chart,east:number,south:number,solid:boolean) {
    const s=this.step;
    const x=4*Math.round(east/(4*s)),z=4*Math.round(south/(4*s));
    const hx=solid?Infinity:2*Math.round(east/(2*s));
    const hz=solid?Infinity:2*Math.round(south/(2*s));
    const ox=this.chart===chart?this.originX:Infinity,oz=this.originZ;
    const moved=x!==ox||z!==oz;
    if(!moved && hx===this.holeX && hz===this.holeZ) return;
    this.originX=x;this.originZ=z;this.holeX=hx;this.holeZ=hz;this.chart=chart;
    const left=x-radius,right=x+radius,top=z-radius,bottom=z+radius;
    if(moved) {
      for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++) {
        if(Math.abs(i-ox)<=radius && Math.abs(j-oz)<=radius) continue;
        const p=chart.project(i*s,j*s);
        const k=address(i,j);
        const c=landColor(p);
        this.position.setXYZ(k,p.x,p.y,p.z);
        this.grid.setXY(k,i*s,j*s);
        this.harbour.setXY(k,p.height,p.harbour??0);
        this.tint.setXYZW(k,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,p.biome==='mountain'?1:0);
        this.data.setXYZW(k,s,p.shore,p.biome==='desert'?1:0,p.biome==='ice'?1:0);
        // Encode the centreline in normal form. Interpolating a common
        // intercept rather than unrelated endpoint distances lets one
        // valid edge carry a narrow channel across a coarse triangle.
        if(p.inland==='river'&&p.width&&p.flow!==undefined&&p.lateral!==undefined) {
          const dx=Math.sin(p.flow),dz=-Math.cos(p.flow);
          const intercept=p.lateral+p.x*dz-p.z*dx;
          this.stream.setXYZW(k,intercept,p.width*.5,dx,dz);
        } else this.stream.setXYZW(k,0,p.inland?1:0,0,0);
      }
      // Preserve the same diagonal as the coarser cell during the transition.
      const pos=this.position.array,coarse=this.coarser.array;
      const shore=this.data.array,river=this.stream.array,lowRiver=this.coarseStream.array;
      for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++) {
        if(Math.abs(i-ox)<=radius && Math.abs(j-oz)<=radius) continue;
        const dx=i&1,dz=j&1;
        const k=address(i,j),a=address(i-dx,j-dz),b=address(i+dx,j+dz);
        for(let n=0;n<3;n++) coarse[4*k+n]=(pos[3*a+n]+pos[3*b+n])*.5;
        coarse[4*k+3]=(shore[4*a+1]+shore[4*b+1])*.5;
        const banks=this.harbour.array;
        banks[4*k+2]=(banks[4*a]+banks[4*b])*.5;
        banks[4*k+3]=(banks[4*a+1]+banks[4*b+1])*.5;
        for(let n=0;n<4;n++) lowRiver[4*k+n]=(river[4*a+n]+river[4*b+n])*.5;
      }
      for(const field of [this.position,this.grid,this.coarser,this.stream,this.coarseStream,this.tint,this.data,this.harbour]) field.needsUpdate=true;
      this.geometry.boundingSphere=null;
      this.geometry.boundingBox=null;
    }

    // Collapse odd outer-edge vertices onto their neighbours. Both sides
    // of the join then reference identical points, with no vertical skirts.
    const vertex=(i:number,j:number)=>address(
      i-((j===top||j===bottom)?i&1:0),
      j-((i===left||i===right)?j&1:0));
    const index=this.indices.array;
    let count=0;
    for(let j=top;j<bottom;j++) for(let i=left;i<right;i++) {
      if(i>=hx-radius/2 && i<hx+radius/2 && j>=hz-radius/2 && j<hz+radius/2) continue;
      const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
      if(a!==d && d!==c) {index[count++]=a;index[count++]=d;index[count++]=c;}
      if(a!==b && b!==c) {index[count++]=a;index[count++]=c;index[count++]=b;}
    }
    this.indices.needsUpdate=true;
    this.geometry.setDrawRange(0,count);
  }
}
