import * as T from 'three';
import {splitIce} from './iceFront.ts';
import {parcelAt,parcelTint} from './farmland.ts';
import type { Visibility } from './Visibility.ts';
import {undulation} from './earthDatum.ts';
import { geoToECEF, WGS84 } from './geo.ts';
import { surfacePoint, surfaceBiome } from './planetSurface.ts';
import {bedAt,bedCode} from './earthFloor.ts';
import {earthHabitats} from './earthEcoregions.ts';
import {paving,coverRevision} from './earthPaving.ts';
import {groundAt,type Ground} from './streamedRegions.ts';

const rad=Math.PI/180;
const a=WGS84.a,b=WGS84.b,flatten=a*a/(b*b)-1;
const swatch={
  grass:0x9ca05b, forest:0x566a3c, wetland:0x5d7048, ice:0xd9ecf4,
  desert:0xe1b379, mountain:0x777e81, ocean:0xc9bd92,
};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function pigment(c:number,d:number,t:number) {
  const channel=(shift:number)=>Math.round(mix((c>>shift)&255,(d>>shift)&255,t))<<shift;
  return channel(16)|channel(8)|channel(0);
}

const mapped:Record<Exclude<Ground,''>,number>={forest:0x3d4f2b,orchard:0x6d7a42,scrub:0x737a48,park:0x64803f,grass:0x74894a,field:0xa39660,vineyard:0x8a7f56,wetland:0x5d6b43,sand:0xd3bd8e,rock:swatch.mountain,ice:swatch.ice,built:0x938e85,water:0x547577};
// The cover atlas is categorical. Feather its land colours across adjacent
// cell centres, preserving the height and shoreline masks independently.
type GroundSample=Pick<ReturnType<Chart['project']>,'lat'|'lon'|'height'|'wet'|'shore'|'biome'>;
function landColor(p:GroundSample) {
  if(p.biome==='ocean'||p.biome==='ice'||p.biome==='mountain') return swatch[p.biome];
  const x=p.lon*4-.5,y=p.lat*4-.5;
  const u=Math.floor(x),v=Math.floor(y);
  const lookup=(i:number,j:number)=>swatch[surfaceBiome((j+.5)/4,(i+.5)/4,p.height,p.wet)];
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
  // Solve the reference ellipsoid in binary64, then move the local
  // coordinate origin along its normal to N. An altitude of zero in this
  // chart means sea level, even in a region with negative undulation.
  const geoidHeight=undulation(lat,lon);
  const matrix=new T.Matrix4().set(
    -sl,cp*cl,sp*cl,c.x+cp*cl*geoidHeight,
     cl,cp*sl,sp*sl,c.y+cp*sl*geoidHeight,
      0,   sp,  -cp,c.z+sp*geoidHeight,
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
    const offset=undulation(lat,lon);
    const up=(linear+A*y)/length,south=(r*sp-gz*cp)/length;
    return {lat,lon,length,linear,r,gz,offset,up,south,y:y+offset*up-geoidHeight};
  }
  function project(x:number,z:number) {
    const {lat,lon,length,offset,up,south,y}=foot(x,z);
    const {height,wet,shore,harbour,inland,flow,width,lateral,polar}=surfacePoint(lat,lon);
    const h=height+offset;
    return {x:x+x*h/length,y:y+height*up,z:z+south*h,
      lat,lon,height,wet,shore,harbour,inland,flow,width,lateral,polar,biome:surfaceBiome(lat,lon,height,wet)};
  }
  return {matrix,inverse,project,foot,geoidHeight};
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
  // The first byte holds the sand bit and the local material. The
  // second holds ice. The ring still uses two bytes per vertex.
  private data=new T.BufferAttribute(new Float32Array(2*capacity),2);
  private flags=new T.BufferAttribute(new Uint8Array(2*capacity),2,true);
  private fineNormal=new T.BufferAttribute(new Int8Array(3*capacity),3,true);
  private parentNormal=new T.BufferAttribute(new Int8Array(3*capacity),3,true);
  private indices=new T.BufferAttribute(new Uint16Array(6*(size-1)**2),1);
  // Keep the full tessellation in CPU memory. A mask change compacts
  // only the index stream, preserving one draw and one set of vertices.
  private complete=new Uint16Array(this.indices.array.length);
  private tiles=Array.from({length:16},()=>({
    box:new T.Box3(),world:new T.Box3(),key:{},start:0,end:0,
  }));
  private mask=-1;
  private warm=new Map<number,{i:number;j:number;p:ReturnType<Chart['project']>}>();
  private warmX=0;
  private warmZ=0;
  private cursor=0;
  private priming=false;
  readonly stats={tiles:0,drawn:0,triangles:0,submitted:0,reused:0,sampled:0,compacted:0};
  private readonly coreGPU:number;
  private readonly coreCPU:number;
  private front?:ReturnType<typeof splitIce>;
  private hasIce=false;
  get gpuBytes(){return this.coreGPU+(this.front?.gpu??0);}
  get cpuBytes(){return this.coreCPU+(this.front?.cpu??0);}
  get iceMesh(){return this.front?.mesh;}
  dispose(){
    this.front?.dispose();this.front=undefined;
    this.geometry.dispose();
  }
  get warmCount(){return this.warm.size;}
  cancelForecast(){
    this.warm.clear();this.warmX=Infinity;this.cursor=0;this.priming=false;
  }
  private coverRevision=-1;
  private refresh=capacity;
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
    geo.setAttribute('soilFlags',this.flags);
    geo.setAttribute('fineNormal',this.fineNormal);
    geo.setAttribute('parentNormal',this.parentNormal);
    geo.setIndex(this.indices);
    this.coreGPU=Object.values(geo.attributes).reduce((n,a)=>n+a.array.byteLength,this.indices.array.byteLength);
    this.coreCPU=this.coreGPU+this.complete.byteLength;
    this.indices.setUsage(T.DynamicDrawUsage);
    for(const attr of Object.values(geo.attributes)){
      if(attr instanceof T.BufferAttribute)attr.setUsage(T.DynamicDrawUsage);
    }
    this.mesh=new T.Mesh(geo,material);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=-50;
    this.mesh.name='WGS84-'+step;
  }

  // Predict the next quantised step on the actual course. The nearer
  // boundary wins unless both axes scroll during the same display frame.
  forecast(east:number,south:number,vx:number,vz:number,dt:number){
    const t=(p:number,o:number,v:number)=>Math.abs(v)<.001?Infinity:
      Math.max(0,((o+2*Math.sign(v))*this.step-p)/v);
    const tx=t(east,this.originX,vx),tz=t(south,this.originZ,vz);
    const eta=Math.min(tx,tz);
    if(eta>2.5)return;
    const dx=tx<=eta+dt?4*Math.sign(vx):0,dz=tz<=eta+dt?4*Math.sign(vz):0;
    return {eta,dx,dz};
  }

  // While descending the next finer level has no current vertices yet.
  // Fill its future footprint in small slices, never adding a draw call.
  prime(chart:Chart,east:number,south:number,allowance:number,deadline:number){
    const x=4*Math.round(east/(4*this.step)),z=4*Math.round(south/(4*this.step));
    if(chart!==this.chart){this.cancelForecast();this.chart=chart;this.originX=Infinity;}
    if(!this.priming||x!==this.warmX||z!==this.warmZ){
      this.priming=true;
      this.cursor=0;this.warmX=x;this.warmZ=z;this.warm.clear();
    }
    let sampled=0;
    while(this.cursor<capacity&&sampled<allowance){
      if(!(sampled%8)&&performance.now()>=deadline)break;
      const k=this.cursor++,i=x-radius+k%size,j=z-radius+Math.floor(k/size);
      this.warm.set(address(i,j),{i,j,p:chart.project(i*this.step,j*this.step)});
      sampled++;
    }
    return sampled;
  }

  // Four-cell movement is the clipmap's scroll quantum. Sample at most
  // the exposed strips, never the existing interior or a speculative GPU mesh.
  anticipate(vx:number,vz:number,allowance:number,deadline:number){
    const dx=Math.abs(vx)>.15*this.step?4*Math.sign(vx):0;
    const dz=Math.abs(vz)>.15*this.step?4*Math.sign(vz):0;
    return this.anticipateStep(dx,dz,allowance,deadline);
  }

  anticipateStep(dx:number,dz:number,allowance:number,deadline:number){
    if(!this.chart||(!dx&&!dz)||allowance<=0)return 0;
    if(this.priming)this.cancelForecast();
    const x=this.originX+dx,z=this.originZ+dz;
    if(x!==this.warmX||z!==this.warmZ){
      this.cursor=0;this.warmX=x;this.warmZ=z;this.warm.clear();
    }
    const columns=dx?4*size:0;
    const total=columns+(dz?4*(size-Math.abs(dx)):0);
    let sampled=0;
    while(this.cursor<total&&sampled<allowance){
      if(!(sampled%8)&&performance.now()>=deadline)break;
      const k=this.cursor++,row=k-columns;
      const i=k<columns?x+Math.sign(dx)*(radius-k%4):x-radius+Math.max(0,-dx)+Math.floor(row/4);
      const j=k<columns?z-radius+Math.floor(k/4):z+Math.sign(dz)*(radius-row%4);
      this.warm.set(address(i,j),{i,j,p:this.chart.project(i*this.step,j*this.step)});
      sampled++;
    }
    return sampled;
  }

  update(chart:Chart,east:number,south:number,solid:boolean,visibility?:Visibility,world?:T.Matrix4,parent?:GroundRing) {
    this.stats.reused=this.stats.sampled=this.stats.compacted=0;
    const next=coverRevision()+(this.step<=16?earthHabitats.revision():0);
    if(chart!==this.chart){
      this.hasIce=false;
      this.cancelForecast();
      this.refresh=capacity;
    }else if(this.coverRevision!==next)this.refresh=0;
    this.coverRevision=next;
    this.rebuild(chart,east,south,solid,parent);
    // Refresh only the surface colours and flags in bounded slices. These
    // readings cannot invalidate the mesh, its spatial index or its DEM.
    if(this.refresh<capacity&&this.step<=1024){
      const end=Math.min(capacity,this.refresh+96);
      for(let k=this.refresh;k<end;k++){
        const {lat,lon}=chart.foot(this.grid.getX(k),this.grid.getY(k));
        const height=this.harbour.getX(k),shore=this.data.getY(k),wet=shore<0;
        this.color(k,{lat,lon,wet,shore,height,biome:surfaceBiome(lat,lon,height,wet)});
      }
      this.refresh=end;
      this.tint.needsUpdate=this.data.needsUpdate=this.flags.needsUpdate=true;
    }
    if(this.priming)this.cancelForecast();
    this.select(visibility,world);
  }

  private color(k:number,p:GroundSample){
    const s=this.step;
    const lies=p.wet||s>128?undefined:groundAt(p.lat,p.lon)?.kind;
    const urban=p.wet||s>1024?0:paving(p.lat,p.lon,lies??'');
    const farm=!p.wet&&(!lies||lies==='field'||lies==='vineyard')?parcelAt(p.lat,p.lon):undefined;
    const land=farm?parcelTint(farm,p.lat,s):lies?mapped[lies]:landColor(p);
    const c=urban?pigment(land,0x8a8882,urban):land;
    this.tint.setXYZW(k,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,(lies?lies==='rock':p.biome==='mountain')?1:0);
    this.data.setXY(k,s,p.shore);
    const id=s<=16?bedAt(p,lies??'',urban,!!farm):0;
    this.flags.setXY(k,bedCode(id,lies?lies==='sand':p.biome==='desert')/255,(lies?lies==='ice':p.biome==='ice')?1:0);
  }

  // Derive the lighting from the same toroidal samples as the collision
  // surface. A scroll touches the new strips, one neighbouring strip and
  // the perimeter. The coarse normal comes from the actual parent ring, so
  // both sides light the same edge even while the finer level disappears.
  private gradients(left:number,right:number,top:number,bottom:number,ox:number,oz:number,parent?:GroundRing){
    const p=this.position.array,fine=this.fineNormal.array,low=this.parentNormal.array;
    const source=parent?.fineNormal.array;
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      if(i!==left&&i!==right&&j!==top&&j!==bottom&&Math.abs(i-ox)<radius&&Math.abs(j-oz)<radius)continue;
      const a=3*address(Math.max(left,i-1),j),b=3*address(Math.min(right,i+1),j);
      const c=3*address(i,Math.max(top,j-1)),d=3*address(i,Math.min(bottom,j+1));
      const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
      const vx=p[d]-p[c],vy=p[d+1]-p[c+1],vz=p[d+2]-p[c+2];
      const x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux;
      const m=127/Math.sqrt(x*x+y*y+z*z);
      const k=3*address(i,j);
      fine[k]=Math.round(x*m);fine[k+1]=Math.round(y*m);fine[k+2]=Math.round(z*m);
      if(source){
        const l=3*address(Math.floor(i/2),Math.floor(j/2));
        const r=3*address(Math.ceil(i/2),Math.ceil(j/2));
        for(let q=0;q<3;q++)low[k+q]=Math.round((source[l+q]+source[r+q])*.5);
      }else{
        low[k]=fine[k];low[k+1]=fine[k+1];low[k+2]=fine[k+2];
      }
    }
  }

  private rebuild(chart:Chart,east:number,south:number,solid:boolean,parent?:GroundRing) {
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
        const k=address(i,j),cached=this.warm.get(k);
        const hit=cached&&cached.i===i&&cached.j===j;
        const p=hit?cached.p:chart.project(i*s,j*s);
        if(hit)this.stats.reused++;else this.stats.sampled++;
        this.position.setXYZ(k,p.x,p.y,p.z);
        this.grid.setXY(k,i*s,j*s);
        const shelf=(p.polar??0)>1;
        if(shelf)this.hasIce=true;
        this.harbour.setXY(k,p.height,shelf?-1:p.harbour??0);
        this.color(k,p);
        // Encode the centreline in normal form. Interpolating a common
        // intercept rather than unrelated endpoint distances lets one
        // valid edge carry a narrow channel across a coarse triangle.
        if(p.inland==='river'&&p.width&&p.flow!==undefined&&p.lateral!==undefined) {
          const dx=Math.sin(p.flow),dz=-Math.cos(p.flow);
          const intercept=p.lateral+p.x*dz-p.z*dx;
          this.stream.setXYZW(k,intercept,p.width*.5,dx,dz);
        } else this.stream.setXYZW(k,0,p.inland==='river'?2:p.inland?1:0,0,0); // 2: silt of a river without a known current
      }
      // Preserve the same diagonal as the coarser cell during the transition.
      const pos=this.position.array,coarse=this.coarser.array;
      const shore=this.data.array,river=this.stream.array,lowRiver=this.coarseStream.array;
      for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++) {
        if(Math.abs(i-ox)<=radius && Math.abs(j-oz)<=radius) continue;
        const dx=i&1,dz=j&1;
        const k=address(i,j),a=address(i-dx,j-dz),b=address(i+dx,j+dz);
        for(let n=0;n<3;n++) coarse[4*k+n]=(pos[3*a+n]+pos[3*b+n])*.5;
        coarse[4*k+3]=(shore[2*a+1]+shore[2*b+1])*.5;
        const banks=this.harbour.array;
        banks[4*k+2]=(banks[4*a]+banks[4*b])*.5;
        banks[4*k+3]=(banks[4*a+1]+banks[4*b+1])*.5;
        for(let n=0;n<4;n++) lowRiver[4*k+n]=(river[4*a+n]+river[4*b+n])*.5;
      }
      this.gradients(left,right,top,bottom,ox,oz,parent);
      for(const field of Object.values(this.geometry.attributes))field.needsUpdate=true;
      this.geometry.boundingSphere=null;
      this.geometry.boundingBox=null;
    }

    // Collapse odd outer-edge vertices onto their neighbours. Both sides
    // of the join then reference identical points, with no vertical skirts.
    const vertex=(i:number,j:number)=>address(
      i-((j===top||j===bottom)?i&1:0),
      j-((i===left||i===right)?j&1:0));
    const index=this.complete;
    const vertexPoint=new T.Vector3();
    this.mask=-1;
    let count=0,tileIndex=0;
    for(let v=top;v<bottom;v+=10)for(let u=left;u<right;u+=10){
      const tile=this.tiles[tileIndex++];
      tile.start=count;
      for(let j=v;j<v+10;j++)for(let i=u;i<u+10;i++){
        if(i>=hx-radius/2 && i<hx+radius/2 && j>=hz-radius/2 && j<hz+radius/2) continue;
        const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
        if(a!==d && d!==c) {index[count++]=a;index[count++]=d;index[count++]=c;}
        if(a!==b && b!==c) {index[count++]=a;index[count++]=c;index[count++]=b;}
      }
      tile.end=count;
      // Both endpoints of the vertex shader's morph must fit the box.
      // Moving the toroidal slot invalidates outstanding occlusion results.
      if(moved){
        tile.box.makeEmpty();
        tile.key={};
        for(let j=v;j<=v+10;j++)for(let i=u;i<=u+10;i++){
          const k=address(i,j);
          tile.box.expandByPoint(vertexPoint.fromBufferAttribute(this.position,k));
          tile.box.expandByPoint(vertexPoint.fromBufferAttribute(this.coarser,k));
        }
        // Include the ±0.35 m visual sea displacement.
        tile.box.expandByScalar(.40);
      }
    }
    this.front?.dispose();
    this.front=this.hasIce&&s<=128?splitIce(this.geometry,index,this.tiles,this.mesh.material as T.Material):undefined;
    if(this.front)this.mesh.add(this.front.mesh);
    this.stats.triangles=this.front?this.front.remaining+this.front.triangles:count/3;
    if(moved)this.cancelForecast();
  }

  private select(visibility?:Visibility,world?:T.Matrix4){
    let mask=0;
    const stats=this.stats;
    stats.tiles=stats.drawn=0;
    for(let i=0;i<this.tiles.length;i++){
      const tile=this.tiles[i];
      const face=this.front?.spans[i];
      if(tile.end===tile.start&&(!face||face.end===face.start))continue;
      stats.tiles++;
      if(visibility&&world&&!visibility.staticBox(tile.key,tile.world.copy(tile.box).applyMatrix4(world)))continue;
      stats.drawn++;mask|=1<<i;
    }
    this.mesh.visible=!!mask;
    if(mask===this.mask)return;
    this.mask=mask;
    let count=0;
    for(let i=0;i<this.tiles.length;i++)if(mask&(1<<i)){
      const {start,end}=this.tiles[i];
      this.indices.array.set(this.complete.subarray(start,end),count);
      count+=end-start;
    }
    this.geometry.setDrawRange(0,count);
    stats.submitted=count/3+(this.front?.select(mask)??0);
    if(count){
      this.indices.clearUpdateRanges();
      this.indices.addUpdateRange(0,count);
      this.indices.needsUpdate=true;
      stats.compacted=1;
    }
  }
}
