import {coverRevision} from './earthPaving.ts';
import * as T from 'three';
import type { PlanetFrame } from './planetFrame.ts';
import {fieldKit} from './fieldKit.ts';
import { tangent, GroundRing, type Chart } from './planetGrid.ts';
import type {PlanetClouds} from './PlanetClouds.ts';
import {updateSwell} from './planetOcean.ts';
import {earthHabitats} from './earthEcoregions.ts';
import { EarthWoods } from './EarthWoods.ts';
import {EarthCrops} from './EarthCrops.ts';
import {farmDay,farmPlants} from './farmland.ts';
import {EarthBeds} from './EarthBeds.ts';
import { EarthGrass } from './EarthGrass.ts';
import { soilShader, type ShoreTile } from './planetSoil.ts';
import { geoToECEF } from './geo.ts';
import { cutRevision } from './earthCuts.ts';
import { planetDemRevision } from './planetDEM.ts';
import { portEdges } from './planetBanks.ts';
import type { Visibility } from './Visibility.ts';
import { Woodland } from './planetWoodland.ts';
import { SurveyMeshes } from './planetScans.ts';
import { GroundCover } from './planetCover.ts';


// One local mesh follows the actual OSM edges. Cover the oblique triangles
// of the ground rings with a narrow cap and a vertical retaining face.
function quayMesh(lat:number,lon:number,chart:Chart) {
  const edges=portEdges(lat,lon);
  if(!edges.length)return;
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const color=new T.Color();
  const project=(lat:number,lon:number)=>{
    const p=geoToECEF({lat,lon,altitude:0});
    return new T.Vector3(p.x,p.y,p.z).applyMatrix4(chart.inverse);
  };
  function face(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,hex:number) {
    const start=positions.length/3;
    color.setHex(hex);
    for(const p of [a,b,c,d]){
      positions.push(p.x,p.y,p.z);
      colors.push(color.r,color.g,color.b);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  for(const edge of edges) {
    const a=project(edge.lat,edge.lon),b=project(edge.endLat,edge.endLon);
    const length=a.distanceTo(b);
    if(length<.1)continue;
    const ux=(b.x-a.x)/length,uz=(b.z-a.z)/length;
    const n=Math.ceil(length/5),step=length/n;
    for(let i=0;i<n;i++){
      const centre=(i+.5)*step,x=a.x+ux*centre,z=a.z+uz*centre;
      if(x*x+z*z>88*88)continue;
      const left=chart.project(x-uz*.25,z+ux*.25);
      const right=chart.project(x+uz*.25,z-ux*.25);
      if(left.wet===right.wet)continue;
      const land=left.wet?right:left;
      if(!land.harbour||land.harbour<.998||Math.abs(land.height-2.2)>.1)continue;
      const sign=left.wet?1:-1;
      const point=(u:number,v:number,h:number)=>new T.Vector3(
        x+ux*u-uz*sign*v,land.y-land.height+h,z+uz*u+ux*sign*v);
      const section=(v:number,bottom:number,width:number,top:number,hex:number)=>{
        const d=step*.5+.005;
        face(point(-d,v,bottom),point(d,v,bottom),point(d,width,top),point(-d,width,top),hex);
      };
      section(.18,-.2,.18,.52,0x414644);
      section(.18,.52,.18,2.1,i%2?0x827d72:0x878477);
      section(.22,2.08,.22,2.28,0xb7af97);
      section(.22,2.28,-.48,2.28,0xccc6ae);
      section(-.48,2.28,-.48,1.99,0x847c6a);
      if(step<3)continue;
      // Iron fenders and short amber reflectors are fixed to the wet
      // side, leaving the full pedestrian footprint clear.
      const slab=(r:number,h:number,top:number,col:number,v:number)=>{
        face(point(-r,v,h),point(r,v,h),point(r,v,top),point(-r,v,top),col);
        face(point(-r,.16,top),point(r,.16,top),point(r,v,top),point(-r,v,top),col);
        for(const u of [-r,r])face(point(u,.16,h),point(u,v,h),point(u,v,top),point(u,.16,top),col);
      };
      slab(.14,.28,2.13,0x303235,.32);
      slab(.13,1.66,1.87,0xe3aa45,.33);
    }
  }
  if(!indices.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

// Ground triangles cover both the dry deck and the basin. Behind a close
// retaining face the shader clips their submerged half. Fill this sliver at
// sea level with the same wave, thermal, light and fog code as the ocean.
function basin(matrix:T.Matrix4) {
  const geo=new T.BufferGeometry();
  const positions:number[]=[],coarse:number[]=[];
  for(const [x,z] of [[-72,-72],[72,-72],[72,72],[-72,72]]){
    const p=new T.Vector3(x,-.018,z).applyMatrix4(matrix);
    positions.push(p.x,p.y,p.z);
    coarse.push(p.x,p.y,p.z,-6);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('coarser',new T.Float32BufferAttribute(coarse,4));
  geo.setAttribute('groundData',new T.Float32BufferAttribute(Array(4).fill([1,-6]).flat(),2));
  geo.setAttribute('soilFlags',new T.Uint8BufferAttribute(new Uint8Array(8),2,true));
  for(const name of ['fineNormal','parentNormal']){
    geo.setAttribute(name,new T.Int8BufferAttribute(Array(4).fill([0,127,0]).flat(),3,true));
  }
  for(const key of ['stream','coarseStream','harbour','tint','gridPoint']){
    geo.setAttribute(key,new T.Float32BufferAttribute(new Float32Array(16),key==='gridPoint'?2:4));
  }
  geo.setIndex([0,2,1,0,3,2]);
  return geo;
}

// Count typed arrays exactly. The estimate for a prefetched surface point
// also reserves space for the map entry and optional river fields.
const sampleBytes=256,MiB=1048576;
function groundScale(agl:number,speed:number,detail:number){
  const bias=1+(detail-1)*T.MathUtils.smoothstep(agl,35,135);
  return bias*Math.max(.5,agl/110,Math.min(agl/30,Math.abs(speed)*.016));
}

export class PlanetGround {
  readonly root=new T.Group();
  readonly stats={resident:0,active:0,tiles:0,drawn:0,triangles:0,submitted:0,
    reused:0,sampled:0,compacted:0,prefetched:0,evicted:0,budget:192,budgetMs:.75,
    cpuBytes:0,gpuBytes:0,cpuLimit:0,gpuLimit:0,warm:0,landing:0,lead:0,peakCPU:0,peakGPU:0};
  private lastUsed=new Map<number,number>();
  private first=0;
  private clock=0;
  private chart?:Chart;
  get coverStats(){return this.cover.stats;}

  private account(){
    const s=this.stats;
    s.resident=this.rings.size;
    s.cpuBytes=s.gpuBytes=s.warm=0;
    for(const ring of this.rings.values()){
      s.cpuBytes+=ring.cpuBytes;s.gpuBytes+=ring.gpuBytes;s.warm+=ring.warmCount;
    }
    s.cpuBytes+=s.warm*sampleBytes;
    s.peakCPU=Math.max(s.peakCPU,s.cpuBytes);s.peakGPU=Math.max(s.peakGPU,s.gpuBytes);
  }
  private retire(landing?:number){
    const sample=this.rings.values().next().value;
    const s=this.stats;
    const limit=sample?Math.min(s.active+2,Math.floor(s.cpuLimit/sample.cpuBytes),
      Math.floor(s.gpuLimit/sample.gpuBytes)):0;
    if(this.rings.size>this.stats.active){
      // Keep at most two idle buffers. Prefer the landing ring during a
      // brief altitude excursion, then the most recently active levels.
      const idle=[...this.lastUsed].filter(([,last])=>last!==this.clock)
        .sort(([a,t],[b,u])=>Number(b===landing)-Number(a===landing)||Number(b===-1)-Number(a===-1)||u-t||a-b);
      let retained=0;
      for(const [index,last] of idle){
        const ring=this.rings.get(index)!;
        if(index!==landing)ring.cancelForecast();
        if(this.clock-last<45&&retained++<limit-s.active)continue;
        ring.dispose();
        ring.mesh.removeFromParent();
        this.rings.delete(index);this.lastUsed.delete(index);
        this.stats.evicted++;
      }
    }
    // Never evict an active ring. A reduced allowance cancels speculation first.
    let available=s.cpuLimit;
    for(const ring of this.rings.values())available-=ring.cpuBytes;
    for(const ring of this.rings.values()){
      const bytes=sampleBytes*ring.warmCount;
      if(bytes>available)ring.cancelForecast();else available-=bytes;
    }
    this.account();
  }

  private rings=new Map<number,GroundRing>();
  private material:T.ShaderMaterial;
  private eye=new T.Vector3();
  private cover=new GroundCover();
  readonly grass=new EarthGrass();
  readonly beds:EarthBeds;
  bedLimit=2;
  readonly crops=new EarthCrops();
  readonly woods=new EarthWoods();
  private relief='';
  readonly woodland=new Woodland(true);
  private scans=new SurveyMeshes();
  /** The surveyed trees of the towns and the woods of the open country. */
  get woodlandStats(){const town=this.woodland.stats,wild=this.woods.stats;return {...town,trees:town.trees+wild.trees,drawn:town.drawn+wild.drawn};}
  private details=new T.Group();
  get scanStats(){return this.scans.stats;}
  private quayMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  private quay?:T.Mesh;
  private basin?:T.Mesh;
  private anchor?:T.Vector3;

  private clearQuay(){
    this.material.uniforms.dockCenter.value.z=0;
    this.basin?.geometry.dispose();
    this.basin?.removeFromParent();
    this.basin=undefined;
    this.quay?.geometry.dispose();
    this.quay?.removeFromParent();
    this.quay=undefined;this.anchor=undefined;
  }
  private docks(frame:PlanetFrame,here:Chart,chart:Chart){
    this.quayMaterial.emissive.setHex(frame.thermal?0x052a46:0);
    if(this.anchor&&this.eye.distanceToSquared(this.anchor)<24**2)return;
    this.clearQuay();
    this.anchor=this.eye.clone();
    const geometry=quayMesh(frame.lat,frame.lon,here);
    if(!geometry)return;
    this.quay=new T.Mesh(geometry,this.quayMaterial);
    this.quay.name='OSM · couronnement des quais';
    this.quay.matrixAutoUpdate=false;
    this.quay.matrix.multiplyMatrices(chart.inverse,here.matrix);
    this.quay.matrixWorldNeedsUpdate=true;
    this.basin=new T.Mesh(basin(this.quay.matrix),this.material);
    this.basin.name='OSM · bassin au niveau marin';
    this.basin.renderOrder=-49;
    this.material.uniforms.dockCenter.value.set(this.eye.x,this.eye.z,62);
    this.root.add(this.quay,this.basin);
  }

  constructor(day?:T.Texture,night?:T.Texture,shore?:ShoreTile,weather?:PlanetClouds['shared']) {
    this.material=soilShader(this.cover.contacts,this.cover.center,day,night,shore,weather);
    this.beds=new EarthBeds(this.material);
    this.root.name='Terre · relief WGS84';
    this.root.matrixAutoUpdate=false;
    this.details.name='Terre · détails locaux';
    this.details.add(this.grass.root,this.crops.root,this.woods.root,this.woodland.root,this.scans.root);
    this.root.add(this.cover.root,this.details);
  }

  /** The ground takes the shadow of what stands on it. */
  shade(key:T.DirectionalLight){
    const {uniforms,defines}=this.material,map=key.castShadow?key.shadow.map?.depthTexture:null,on=!!map?.compareFunction;
    uniforms.sunShadow.value=map??null;uniforms.sunShadowAt.value=key.shadow.matrix;
    // An empty shadow reader is refused by the card: without a map the shader has none.
    if('SUN_SHADOW' in defines!==on){if(on)defines.SUN_SHADOW='';else delete defines.SUN_SHADOW;this.material.needsUpdate=true;}
  }

  private place(chart:Chart,lat:number,lon:number):[number,number]{
    const p=new T.Vector3().copy(geoToECEF({lat,lon,altitude:0})).applyMatrix4(chart.inverse);
    return [p.x,p.z];
  }

  update(frame:PlanetFrame,sun:T.Vector3,time=frame.time,visibility?:Visibility) {
    this.clock++;
    const stats=this.stats;
    stats.active=stats.tiles=stats.drawn=stats.triangles=stats.submitted=0;
    stats.prefetched=stats.reused=stats.sampled=stats.compacted=0;
    const priority=Math.max(visibility?.stats.pressure??0,
      ((globalThis.navigator as Navigator & {deviceMemory?:number})?.deviceMemory??8)<=4?1:0);
    stats.budget=192-priority*64;stats.budgetMs=.75-priority*.25;
    stats.cpuLimit=(4.5-priority*.5)*MiB;
    stats.gpuLimit=(3.5-priority*.35)*MiB;
    stats.landing=stats.lead=0;
    const agl=Math.max(0,frame.agl);
    if(agl>=105)this.clearQuay();
    this.root.visible=agl<110000;
    if(!this.root.visible){
      this.beds.clear();
      this.cover.root.visible=this.grass.root.visible=this.crops.root.visible=this.woods.root.visible=false;
      if(this.woodland.stats.sectors)this.woodland.reset();
      if(this.scans.stats.resident||this.scans.stats.loading)this.scans.dispose();
      this.retire();return;
    }
    // The seasons go by in the fields: their colours are laid again when the date moves.
    if(farmPlants(this.crops.reach>0)||Math.abs(this.grass.day-frame.jd)>3){farmDay(this.grass.day=frame.jd);this.grass.uproot();this.invalidate();}
    const here=tangent(frame.lat,frame.lon);
    const eye=this.eye.setFromMatrixPosition(here.matrix);
    if(this.chart) eye.applyMatrix4(this.chart.inverse);
    // This 3D test also catches jumps to the opposite side of the planet.
    if(!this.chart || eye.lengthSq()>65536**2) {
      this.clearQuay();
      this.chart=here;
      eye.set(0,0,0);
    }
    const chart=this.chart;
    this.root.matrix.multiplyMatrices(here.inverse,chart.matrix);
    this.root.matrixWorldNeedsUpdate=true;
    // Finer relief just arrived, the ground was dug, or a place was built: what grows is set on it again.
    const yards=fieldKit().snapshot().sites,relief=planetDemRevision()+':'+cutRevision()+':'+coverRevision()+':'+earthHabitats.revision()+yards.map(y=>','+y.lat+y.lon+!!y.base).join('');this.grass.yards=this.woods.yards=this.crops.yards=yards;
    if(this.relief!==relief){this.relief=relief;this.grass.uproot();this.crops.uproot();this.woods.uproot();this.cover.invalidate();}
    this.cover.update(chart,eye.x,eye.z,agl,time,frame.thermal,visibility?.camera);
    const hull=frame.ship?chart.project(...this.place(chart,frame.ship.lat,frame.ship.lon)):!frame.onFoot&&agl<42?eye:null;
    this.woodland.handover=agl<900?this.woods.reach*.84:0;
    this.woodland.update(frame,chart,visibility);
    this.woods.update(chart,eye.x,eye.z,agl,time,frame.dt,frame.thermal,hull,visibility?.camera,this.woodland.guests);
    this.grass.update(chart,eye.x,eye.z,agl,time,frame.thermal,frame.onFoot,visibility?.camera,frame.ship?hull:null);
    this.crops.update(chart,eye.x,eye.z,agl,time,frame.jd,frame.thermal,frame.onFoot,hull,visibility?.camera);
    this.scans.update(frame,chart);
    if(agl<105)this.docks(frame,here,chart);
    if(agl>=25&&agl<105&&!frame.thermal&&this.quay?.visible)visibility?.surface?.quays?.push(this.quay);
    // Never trade away the near terrain during touchdown or a walk.
    // The existing morph and the ring promotion use the same scale.
    const detail=visibility?.detailScale??1;
    const scale=groundScale(agl,frame.speed,detail);
    const fade=T.MathUtils.clamp(agl*6.5,65000,655000);
    const level=Math.floor(Math.log2(scale)),last=Math.ceil(Math.log2(1.42*fade/17));
    // During ascent retain the finest ring for another 12% after all its
    // vertices have completely morphed. On descent the matching coarse
    // triangles are still present when the finer mesh is restored.
    if(!this.rings.size||level<this.first||scale>=2**(this.first+1)*1.12)this.first=level;
    const first=this.first;
    const u=this.material.uniforms;
    u.earthBasis.value.copy(chart.matrix);
    u.center.value.set(eye.x,eye.z);
    u.sunlight.value.copy(sun);
    u.hasMap.value=Number(u.earthDay.value!==u.noiseMap.value && !!u.earthDay.value.image);
    u.hasNight.value=Number(u.earthNight.value!==u.noiseMap.value && !!u.earthNight.value.image);
    u.heightScale.value=scale;
    u.clockTime.value=time;
    updateSwell(u.swell.value,here.matrix,time);
    u.thermal.value=frame.thermal?1:0;
    u.fadeStart.value=fade;
    u.opacity.value=1-T.MathUtils.smoothstep(agl,55000,110000);
    for(const ring of this.rings.values()) ring.mesh.visible=false;
    // Keep fine geometry first in scene and buffer traversal. Preparing
    // lighting in reverse must not reorder the ground under the camera.
    for(let i=first;i<=last;i++)if(!this.rings.has(i)){
      const ring=new GroundRing(2**i,this.material);
      this.root.add(ring.mesh);
      this.rings.set(i,ring);
    }
    // Each child interpolates the normals of its already prepared parent.
    let parent:GroundRing|undefined;
    for(let i=last;i>=first;i--) {
      const ring=this.rings.get(i)!;
      this.lastUsed.set(i,this.clock);
      ring.update(chart,eye.x,eye.z,i===first,visibility,this.root.matrix,parent);
      parent=ring;
      visibility?.buffer(ring.geometry,ring.mesh.visible);
      if(ring.iceMesh)visibility?.buffer(ring.iceMesh.geometry,ring.mesh.visible&&ring.iceMesh.visible);
      const counters=ring.stats;
      stats.active++;
      stats.tiles+=counters.tiles;stats.drawn+=counters.drawn;
      stats.triangles+=counters.triangles;stats.submitted+=counters.submitted;
      stats.reused+=counters.reused;stats.sampled+=counters.sampled;
      stats.compacted+=counters.compacted;
    }
    this.beds.update(this.rings,first,eye.x,eye.z,agl,frame.dt??1/60,this.bedLimit);
    if(visibility)this.forecast(frame,chart,first,last,detail);
    else this.retire();
  }

  private forecast(frame:PlanetFrame,chart:Chart,first:number,last:number,detail:number){
    const s=this.stats,eye=this.eye;
    const deadline=performance.now()+s.budgetMs;
    const course=frame.course??frame.heading,fall=frame.vertical??0;
    const x=frame.speed*Math.sin(course),z=-frame.speed*Math.cos(course);
    // Convert current east/south back to the resident chart, even near a pole.
    const m=this.root.matrix.elements;
    const vx=x*m[0]+z*m[2],vz=x*m[8]+z*m[10];
    const dt=T.MathUtils.clamp(frame.dt||1/60,1/120,.1);
    const jobs=[];
    for(let i=first;i<=last;i++){
      const ring=this.rings.get(i)!;
      const step=ring.forecast(eye.x,eye.z,vx,vz,dt);
      if(step)jobs.push({ring,...step});else ring.cancelForecast();
    }
    jobs.sort((a,b)=>a.eta-b.eta||a.ring.step-b.ring.step);
    // The finer footprint becomes visible on descent at the actual morph
    // threshold. Solve for its centre in flight time, independent of gaze.
    const next=first-1,threshold=2**first,reference=this.rings.get(first)!;
    if(fall<-.25&&next>=-1&&groundScale(Math.max(0,frame.agl+3*fall),frame.speed,detail)<threshold){
      let lo=0,hi=3;
      for(let i=0;i<10;i++){
        const mid=(lo+hi)/2;
        if(groundScale(Math.max(0,frame.agl+mid*fall),frame.speed,detail)<threshold)hi=mid;
        else lo=mid;
      }
      if(!this.rings.has(next)&&this.rings.size<s.active+2&&
        (this.rings.size+1)*reference.gpuBytes<=s.gpuLimit&&
        (this.rings.size+1)*reference.cpuBytes<=s.cpuLimit){
        const ring=new GroundRing(2**next,this.material);
        ring.mesh.visible=false;
        this.root.add(ring.mesh);this.rings.set(next,ring);
      }
      if(this.rings.has(next)){
        this.lastUsed.set(next,this.clock-1);
        s.lead=hi;
      }
    }
    this.retire(s.lead?next:undefined);
    let remaining=Math.min(s.budget,Math.floor((s.cpuLimit-s.cpuBytes)/sampleBytes));
    if(remaining<=0)return;
    const landing=s.lead?this.rings.get(next):undefined;
    if(landing){
      // Leave room for an imminent scroll during a diagonal approach.
      const n=jobs.length&&jobs[0].eta<s.lead?Math.ceil(remaining/2):remaining;
      s.landing=landing.prime(chart,eye.x+vx*s.lead,eye.z+vz*s.lead,n,deadline);
      remaining-=s.landing;s.prefetched=s.landing;
    }
    for(const {ring,dx,dz} of jobs){
      if(remaining<=0||performance.now()>=deadline)break;
      const count=ring.anticipateStep(dx,dz,remaining,deadline);
      remaining-=count;s.prefetched+=count;
    }
    if(s.prefetched||s.warm)this.account();
  }

  invalidate(){this.chart=undefined;}

  dispose() {
    this.root.removeFromParent();
    this.beds.dispose();this.material.dispose();
    this.clearQuay();this.quayMaterial.dispose();
    this.cover.dispose();
    this.grass.dispose();this.crops.dispose();
    this.woods.dispose();
    this.woodland.dispose();this.scans.dispose();
    for(const ring of this.rings.values()) ring.dispose();
    this.rings.clear();this.lastUsed.clear();this.stats.active=0;this.account();
    this.root.clear();
  }
}
