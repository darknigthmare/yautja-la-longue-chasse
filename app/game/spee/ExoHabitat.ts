import * as T from 'three';
import {Visibility} from './Visibility';
import {FrustumBatch} from './FrustumBatch';
import {palette,type ExoChart} from './ExoGround';
import {habitatSites,plotIndex,regionKey,regionOf} from './habitatCells';
import {MATURITY,SENSE_RANGE,localHabitats,residentPose,type Biosphere,type Plot,type Resident} from './biosphere';
import {plantSite,surfaceFrame} from './exoTerrain';
import type {ExoSurface} from './exoSurface';
import type {StarNode} from './starCatalog';
import type {Vec3} from './solar';
export {habitatSites} from './habitatCells';
export {graze} from './biosphere';

const detail=[33,83,SENSE_RANGE];
type Plant={p:T.Vector3;size:number;seed:number;region:string;plot:number;tufts:T.Vector3[]};

function pool(geometry:T.BufferGeometry,capacity:number,glow=false){
  const draw=new T.InstancedMesh(geometry,glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),capacity);
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
  draw.frustumCulled=false;
  draw.count=0;
  return draw;
}
export class ExoHabitat{
  readonly root=new T.Group();
  private readonly stone=pool(new T.IcosahedronGeometry(1,0),2600);
  private readonly stem=pool(new T.CylinderGeometry(.56,1,1,6),1800);
  private readonly blade=pool(new T.OctahedronGeometry(1),3100);
  private readonly skin=pool(new T.IcosahedronGeometry(1,1),700);
  private readonly glow=pool(new T.OctahedronGeometry(1),1400,true);
  private readonly shadow=pool(new T.CircleGeometry(1,10).rotateX(-Math.PI/2),1500,true);
  private readonly pools=[this.stone,this.stem,this.blade,this.skin,this.glow,this.shadow];
  private readonly object=new T.Object3D();
  private readonly tint=new T.Color();
  private readonly identity=new T.Matrix4();
  private readonly batch=new FrustumBatch();
  private readonly visibility=new Visibility();
  private readonly bounds=new Float32Array(4*1600);
  private chart?:ExoChart;
  private plants:Plant[]=[];
  private revision=0;

  constructor(){
    this.root.add(...this.pools);
    const m=this.shadow.material;
    m.transparent=true;m.opacity=.28;m.depthWrite=false;
  }
  private plant(seed:number,p:T.Vector3,size:number,pos:Vec3,chart:ExoChart){
    const i=this.plants.length;
    const tufts:T.Vector3[]=[];
    // The small growth is attached to the same geocentric parent cell.
    // Ground probing is done on chart changes, never during the draw loop.
    if(p.x*p.x+p.z*p.z<76*76){
      const terrain=chart.terrain;
      for(let j=0;j<5;j++){
        const angle=seed*468+j*2.4,r=1.1+j*.68;
        const {x,y,z}=plantSite(pos.x+r*Math.sin(angle),pos.y+r*Math.cos(angle),
          pos.z+r*Math.sin(1.7*angle),terrain.radius);
        if(!terrain.cut(x,y,z)&&!terrain.opening(x,y,z))tufts.push(chart.project({x,y,z},terrain.base(x,y,z)));
      }
    }
    this.plants.push({seed,p,size,region:regionKey(regionOf(pos)),plot:plotIndex(pos),tufts});
    this.bounds.set([p.x,p.y+size*.5,p.z,Math.max(size*1.6,tufts.length?7:0)],i*4);
  }
  private load(chart:ExoChart,body:StarNode){
    this.chart=chart;this.revision++;
    const {centre,terrain}=chart;
    this.plants=[];
    const lush=['jungle','fungal','swamp'].includes(body.biome);
    for(const {position,seed} of habitatSites(centre,terrain.radius,terrain.seed)){
      const {x,y,z}=position;
      if(seed>=.038&&!terrain.cut(x,y,z)&&!terrain.opening?.(x,y,z)&&this.plants.length<1600){
        const p=chart.project(position,terrain.base(x,y,z));
        const size=.7+(seed*119%1)**2*(lush?7:3.7);
        this.plant(seed,p,size,position,chart);
      }
    }
  }

  private part(mesh:T.InstancedMesh,color:number,x:number,y:number,z:number,
    sx:number,sy:number,sz:number,yaw=0,tilt=0,roll=0){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const o=this.object;
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(tilt,yaw,roll,'YXZ');
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count,o.matrix);
    mesh.setColorAt(mesh.count++,this.tint.setHex(color));
  }
  private flora(plant:Plant,lod:number,tints:number[],biome:string,plot:Plot|null|undefined,time:number){
    const {seed,p:{x,y,z}}=plant,phase=seed*97;
    const vigor=plot?plot.food*(1-.64*plot.stress):.85;
    if(lod===0)for(let j=0;j<plant.tufts.length;j++){
      const origin=plant.tufts[j],angle=phase+j*2.4;
      const size=(.26+.5*((seed*57+j*.61)%1))*vigor;
      if(size<.09)continue;
      for(let k=0;k<4;k++){
        const a=angle+k*2.4;
        this.part(this.blade,k===3&&j%2?tints[4]:tints[3],origin.x+.17*Math.sin(a),origin.y+.37*size,
          origin.z+.17*Math.cos(a),.12*size,.68*size,.18*size,a,.32+.1*k+.13*Math.cos(time*2+phase));
      }
    }
    let h=plant.size;
    if(seed<.26){
      this.part(this.stone,tints[0],x,y,z,h*.42,h*.34,h*.68,phase,.13);
      if(!lod)this.part(this.stone,tints[1],x+.6*h,y,z-.3*h,h*.25,h*.2,h*.2,phase,.4);
      return;
    }
    h*=.34+.66*vigor;
    const variant=seed*253%1,flowering=variant<vigor;
    const leaves=vigor<.27?tints[0]:seed>.6?tints[3]:tints[4];
    const fungus=biome==='fungal'||biome==='swamp'&&variant<.35||biome==='ruins'&&variant<.25;
    const thorn=biome==='desert'||biome==='volcano'||biome==='ice'&&variant<.7||biome==='ruins'&&variant>.65;
    const sway=lod?0:Math.sin(time*1.35+phase)*h*.028;
    if(thorn){
      this.part(this.stem,leaves,x,y+.31*h,z,.16*h,h*.83,.16*h,phase,.13);
      if(lod===2)return;
      for(let i=0;i<(lod?3:6);i++){
        const a=i*2.4+phase,dx=Math.sin(a)*h,dz=Math.cos(a)*h;
        this.part(this.blade,tints[3],x+.21*dx,y+.32*h,z+.21*dz,.106*h,.38*h,.13*h,a,.78);
      }
      if(flowering)this.part(this.glow,tints[4],x,y+.77*h,z,.11*h,.12*h,.11*h,phase);
      return;
    }
    const crown=y+h*.79;
    this.part(this.stem,0x523d3a,x,y+.29*h,z,h*.094,h*.96,h*.094,phase);
    this.part(this.stone,leaves,x+sway,crown,z,(fungus?.63:.42)*h,(fungus?.17:.32)*h,(fungus?.62:.49)*h,phase);
    if(!lod)this.part(this.shadow,0x08131d,x,y+.054,z,h*.65,1,h*.5,phase);
    if(lod>=2)return;
    if(fungus){
      this.part(this.blade,tints[3],x+sway,crown-.12*h,z,.51*h,.1*h,.51*h,phase);
      if(!lod&&flowering)for(let i=0;i<5;i++){
        const a=phase+i*1.257;
        this.part(this.glow,tints[4],x+sway+Math.sin(a)*h*.35,crown+.13*h,z+Math.cos(a)*h*.35,
          h*.065,h*.055,h*.06,a);
      }
      return;
    }
    const count=lod?3:7;
    for(let i=0;i<count;i++){
      const a=i*2.4+phase;
      const dx=Math.cos(a)*h,dz=Math.sin(a)*h;
      const k=.48+i*.043;
      this.part(this.blade,tints[3],x+sway+.21*dx,y+h*k,z+.21*dz,h*.39,h*.058,h*.127,-a,0,i%2?.28:-.24);
      if(!lod&&flowering&&i%2===0)this.part(this.glow,tints[4],x+.36*dx,y+h*(k+.12),z+.36*dz,h*.046,h*.084,h*.04,-a);
    }
    if(!lod&&flowering)this.part(this.blade,tints[4],x+sway,y+h*1.01,z,h*.112,h*.22,h*.11,phase);
  }
  private animal(entity:Resident,chart:ExoChart,tints:number[],fraction:number){
    // Reject far residents before evaluating local relief and cuts. Their
    // motion and interactions have already advanced on the fixed clock.
    const up=surfaceFrame(entity).up,r=chart.terrain.radius,c=chart.centre;
    if((up.x*r-c.x)**2+(up.y*r-c.y)**2+(up.z*r-c.z)**2>206**2)return;
    const g=residentPose(entity,fraction),alarm=entity.activity==='flee';
    const {hunter,age,activity}=entity;
    const p=chart.position(g);
    if(!this.visibility.sphereVisible(p.x,p.y+1,p.z,3.8))return;
    const lod=this.visibility.lod(entity,this.visibility.camera.position.distanceTo(p),detail);
    if(lod>=3)return;
    const a=chart.yaw(g,g.heading),dx=Math.sin(a),dz=-Math.cos(a);
    const scale=(.8+(entity.seed*527%1)*.52)*(.48+.52*Math.min(1,age/MATURITY))*(hunter?1.12:1);
    const x=p.x,y=p.y,z=p.z,hip=y+((hunter?.89:1.08)+Math.sin(g.stride*2)*.046)*scale;
    const coat=hunter?0x304559:entity.seed*37%1<.52?0xa6603b:0x58526a;
    const crest=alarm?0xff9f37:activity==='hunt'?0xfe6755:hunter?0x89e2db:tints[4];
    const head=alarm?.72:activity==='graze'?-.25:hunter?.1:.42;
    this.part(this.skin,coat,x,hip,z,.42*scale,.45*scale,(hunter?1.28:1.04)*scale,-a);
    this.part(this.skin,0x352e40,x+dx*scale,hip+head*scale,z+dz*scale,.28*scale,.27*scale,.48*scale,-a);
    if(lod===2)return;
    this.part(this.shadow,0x08131d,x,y+.08,z,.71*scale,1,1.3*scale,-a);
    this.part(this.skin,coat,x+dx*.74*scale,hip+head*.46*scale,z+dz*.74*scale,.23*scale,.52*scale,.27*scale,-a,-.62);
    if(hunter)for(const side of [-1,1]){
      const v=side*.18*scale;
      this.part(this.blade,0xceb997,x+1.23*dx*scale+dz*v,hip-.12*scale,z+1.23*dz*scale-dx*v,
        .066*scale,.23*scale,.08*scale,-a,.39);
      this.part(this.blade,crest,x+.7*dx*scale+dz*v,hip+.41*scale,z+.7*dz*scale-dx*v,
        .08*scale,.23*scale,.31*scale,-a,-.7);
    }
    this.part(this.blade,coat,x-dx*1.25*scale,hip,z-dz*1.25*scale,.11*scale,.14*scale,.82*scale,-a+.18*Math.cos(g.stride),.17);
    for(let i=0;i<3;i++){
      const m=(i-1)*.59*scale;
      this.part(this.blade,crest,x+m*dx,hip+.43*scale,z+m*dz,.124*scale,.34*scale,.14*scale,-a,.52);
      for(const side of [-1,1]){
        const v=side*.29*scale;
        this.part(this.stem,coat,x+dx*m+dz*v,y+.55*scale,z+dz*m-dx*v,.094*scale,(hunter?.96:1.16)*scale,.094*scale,
          -a,Math.sin(g.stride+i*Math.PI)*side*.37,side*.13);
      }
    }
    if(!lod)this.part(this.glow,crest,x+dx*1.2*scale,hip+(head+.06)*scale,z+dz*1.2*scale,.31*scale,.05,.11,-a);
  }

  update(e:ExoSurface,body:StarNode,chart:ExoChart,camera:T.PerspectiveCamera,ship:T.Vector3,time:number,life?:Biosphere){
    this.root.visible=e.altitude<180&&!e.underground;
    if(!this.root.visible)return;
    if(this.chart!==chart)this.load(chart,body);
    for(const m of this.pools)m.count=0;
    this.visibility.begin(camera);
    const mask=this.batch.mask(camera,this.identity,this.bounds,this.plants.length,this.revision);
    const tints=palette(body);
    const regions=localHabitats(life,e,body);
    const plots=new Map(regions.map(h=>[regionKey(h),h.plots]));
    for(let i=0;i<this.plants.length;i++){
      if(!mask[i])continue;
      const plant=this.plants[i],p=plant.p;
      if(p.distanceToSquared(ship)<95||p.distanceToSquared(camera.position)<5)continue;
      const lod=this.visibility.lod(plant,p.distanceTo(camera.position),detail);
      if(lod<3)this.flora(plant,lod,tints,body.biome,plots.get(plant.region)?.[plant.plot],time);
    }
    for(const region of regions)for(const animal of region.animals){
      this.animal(animal,chart,tints,life!.fraction);
    }
    this.visibility.finish();
    for(const m of this.pools){
      if(!m.count)continue;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0,m.count*16);
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor){
        m.instanceColor.clearUpdateRanges();
        m.instanceColor.addUpdateRange(0,m.count*3);
        m.instanceColor.needsUpdate=true;
      }
    }
  }
  dispose(){this.batch.dispose();this.visibility.dispose();}
}
